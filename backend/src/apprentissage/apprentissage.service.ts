import { Injectable, Logger } from '@nestjs/common';

export const CYCLES_APPRENTISSAGE = ['PRESCOLAIRE', 'PRIMAIRE', 'COLLEGE', 'LYCEE'] as const;
export const MODES_CONTENU = ['cours', 'examen'] as const;
export const EXAMENS = ['BAC', 'BEPC'] as const;
export const TYPES_CONTENU = ['tout', 'videos'] as const;

export interface Video {
  id: string;
  titre: string;
  chaine: string;
  vignette: string;
  source?: 'EAD' | 'Autre';
}

export interface PageVideos {
  videos: Video[];
  suivant: string | null;
}

export interface ParametresContenu {
  mode: string;
  cycle?: string;
  examen?: string;
  q?: string;
  annee?: string;
  type: string;
  page?: string;
}

const CHAINE_EAD_DEFAUT = 'UCdBQfm4truef3mDSYHDS0ig';

const REQUETES_DEFAUT: Record<string, string> = {
  PRESCOLAIRE: 'apprentissage maternelle enfants',
  PRIMAIRE: 'cours école primaire',
  COLLEGE: 'cours collège',
  LYCEE: 'cours lycée',
};

const MOTS_NIVEAU = /^(seconde|premi[eè]re|terminale|2nde|1[eè]re|tle|[3-6](e|[eè]me)|cm[12]|ce[12]|cp|cycle|coll[eè]ge|lyc[eé]e|primaire|cours|exercices?)$/i;

const NIVEAUX: Record<string, string> = {
  PRESCOLAIRE: 'maternelle',
  PRIMAIRE: 'primaire',
  COLLEGE: 'collège',
  LYCEE: 'lycée',
};

const MOTS_BLOQUES =
  /discours|musique|music|clip|chanson|clips|pri[eè]re|sermon|football|match|gameplay|prank|trailer|bande.annonce|asmr|vlog|com[eé]die|humour|sketch|animaux|dessin anim|cartoon/;

const INDICES_COURS =
  /cours|le[cç]on|exercice|correct|corrig|sujet|r[eé]vision|m[eé]thode|apprendre|d[eé]monstration|th[eé]or[eè]me|chapitre|programme|tutoriel|explication|expliqu|bac|bepc|brevet|examen|epreuve|[eé]preuve|annale|enseign|[eé]cole|classe|maths|math[eé]matiques|physique|chimie|svt|fran[cç]ais|anglais|philo|histoire|g[eé]o|[eé]conomie|calcul|lecture|dict[eé]e/;

const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTREES = 500;

function decoder(texte: string) {
  return texte
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)));
}

function normaliser(texte: string) {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function racines(mots: string[]) {
  const sortie = new Set<string>();
  for (const mot of mots) {
    for (const part of normaliser(mot).split(/[^a-z0-9]+/)) {
      if (part.length < 3 || /^\d+$/.test(part) || MOTS_NIVEAU.test(part) || /^(bac|bepc)$/.test(part)) continue;
      sortie.add(part.length > 4 ? part.slice(0, 4) : part);
    }
  }
  return [...sortie];
}

function pertinente(video: Video, cles: string[], general: boolean) {
  const titre = normaliser(video.titre);
  if (MOTS_BLOQUES.test(titre)) return false;
  if (cles.length > 0 && !cles.some((c) => titre.includes(c))) return false;
  if (general && !INDICES_COURS.test(titre)) return false;
  return true;
}

@Injectable()
export class ApprentissageService {
  private journal = new Logger('Apprentissage');
  private memoire = new Map<string, { expire: number; valeur: unknown }>();

  private get chaineEad() {
    return process.env.EAD_CHANNEL_ID || CHAINE_EAD_DEFAUT;
  }

  private async avecCache<T>(cle: string, charger: () => Promise<T>): Promise<T> {
    const trouve = this.memoire.get(cle);
    if (trouve && trouve.expire > Date.now()) return trouve.valeur as T;
    const valeur = await charger();
    if (this.memoire.size >= MAX_ENTREES) {
      const premiere = this.memoire.keys().next().value;
      if (premiere !== undefined) this.memoire.delete(premiere);
    }
    this.memoire.set(cle, { expire: Date.now() + TTL_MS, valeur });
    return valeur;
  }

  private async json(url: string, entetes?: Record<string, string>) {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', ...entetes },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const adresse = new URL(url);
      this.journal.warn(`${adresse.host}${adresse.pathname} -> HTTP ${res.status}`);
      const erreur = new Error(`HTTP ${res.status}`) as Error & { statut: number };
      erreur.statut = res.status;
      throw erreur;
    }
    return (await res.json()) as unknown;
  }

  private statut(e: unknown) {
    return (e as { statut?: number }).statut;
  }

  private messageErreur(e: unknown, source: string) {
    const statut = this.statut(e);
    if (e instanceof Error && e.message === 'CLE_MANQUANTE') {
      return "La recherche de vidéos n'est pas configurée sur le serveur.";
    }
    if (statut === 403 || statut === 429) {
      return source === 'videos'
        ? 'La limite de recherche vidéo est atteinte pour aujourd’hui. Réessayez demain.'
        : 'Trop de recherches pour le moment. Réessayez dans quelques minutes.';
    }
    return 'Source momentanément indisponible. Réessayez plus tard.';
  }

  private async chercherPage(requete: string, limite: number, page?: string, chaine?: string): Promise<PageVideos> {
    const cle = process.env.YOUTUBE_API_KEY;
    if (!cle) throw new Error('CLE_MANQUANTE');
    return this.avecCache(`v|${chaine ?? ''}|${limite}|${page ?? ''}|${requete.toLowerCase()}`, async () => {
      const params = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        maxResults: String(limite),
        q: requete,
        key: cle,
        safeSearch: 'strict',
        videoEmbeddable: 'true',
        relevanceLanguage: 'fr',
      });
      if (page) params.set('pageToken', page);
      if (chaine) params.set('channelId', chaine);
      const data = (await this.json(`https://www.googleapis.com/youtube/v3/search?${params}`)) as {
        nextPageToken?: string;
        items?: {
          id?: { videoId?: string };
          snippet?: { title?: string; channelTitle?: string; thumbnails?: { medium?: { url?: string }; default?: { url?: string } } };
        }[];
      };
      const videos: Video[] = [];
      for (const item of data.items ?? []) {
        const id = item.id?.videoId;
        if (!id || !item.snippet) continue;
        videos.push({
          id,
          titre: decoder(item.snippet.title ?? ''),
          chaine: decoder(item.snippet.channelTitle ?? ''),
          vignette:
            item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url ?? `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
        });
      }
      return { videos, suivant: data.nextPageToken ?? null };
    });
  }

  private async videosPreferees(requeteEad: string, requeteGenerale: string, limite: number, jeton: string | undefined, cles: string[]): Promise<PageVideos> {
    const phaseGenerale = jeton?.startsWith('a:') ?? false;
    const reste = jeton ? jeton.slice(2) || undefined : undefined;
    if (!phaseGenerale) {
      try {
        const page = await this.chercherPage(requeteEad, limite, reste, this.chaineEad);
        const utiles = page.videos.filter((v) => pertinente(v, cles, false));
        if (utiles.length > 0) {
          return {
            videos: utiles.map((v) => ({ ...v, source: 'EAD' as const })),
            suivant: page.suivant ? `e:${page.suivant}` : 'a:',
          };
        }
      } catch (e) {
        const statut = this.statut(e);
        if ((e instanceof Error && e.message === 'CLE_MANQUANTE') || statut === 403 || statut === 429) throw e;
      }
    }
    const page = await this.chercherPage(requeteGenerale, limite, phaseGenerale ? reste : undefined);
    return {
      videos: page.videos.filter((v) => pertinente(v, cles, true)).map((v) => ({ ...v, source: 'Autre' as const })),
      suivant: page.suivant ? `a:${page.suivant}` : null,
    };
  }

  async contenu(p: ParametresContenu) {
    const mots = (p.q ?? '')
      .replace(/[^\p{L}\p{N} '-]/gu, ' ')
      .split(/\s+/)
      .filter((m) => m.length > 0)
      .slice(0, 6);
    const libre = mots.join(' ');
    const annee = p.annee;
    const cles = racines(mots);

    let requeteEad: string;
    let requeteVideos: string;

    if (p.mode === 'examen') {
      const examen = p.examen ?? 'BAC';
      const reperes = [libre, annee].filter(Boolean).join(' ');
      requeteEad = `${examen} ${reperes}`.replace(/\s+/g, ' ').trim();
      requeteVideos = `${examen} Congo Brazzaville ${reperes} sujet corrigé`.replace(/\s+/g, ' ').trim();
    } else {
      const base = libre || REQUETES_DEFAUT[p.cycle ?? 'LYCEE'] || 'cours';
      const niveau = NIVEAUX[p.cycle ?? 'LYCEE'] ?? '';
      requeteEad = base;
      requeteVideos = libre
        ? `${libre} ${/cours|le[cç]on|exercice|sujet|corrig/i.test(libre) ? '' : 'cours'} ${niveau}`.replace(/\s+/g, ' ').trim()
        : base;
    }

    const tout = p.type === 'tout';
    try {
      const videos = await this.videosPreferees(requeteEad, requeteVideos, tout ? 4 : 12, p.type === 'videos' ? p.page : undefined, cles);
      return { videos: videos.videos, suiviVideos: videos.suivant, erreurs: {} as { videos?: string } };
    } catch (e) {
      return { videos: [] as Video[], suiviVideos: null as string | null, erreurs: { videos: this.messageErreur(e, 'videos') } };
    }
  }
}
