import { Injectable } from '@nestjs/common';

export const CYCLES_APPRENTISSAGE = ['PRESCOLAIRE', 'PRIMAIRE', 'COLLEGE', 'LYCEE'] as const;
export const TYPES_RECHERCHE = ['tout', 'livres', 'images', 'videos'] as const;

export interface Video {
  id: string;
  titre: string;
  chaine: string;
  vignette: string;
  source?: 'EAD' | 'Autre';
}

export interface Livre {
  id: string;
  titre: string;
  auteurs: string;
  couverture: string | null;
  lien: string;
}

export interface Illustration {
  id: string;
  titre: string;
  miniature: string;
  lien: string;
  auteur: string;
}

export interface Programme {
  titre: string;
  niveau: string;
  requete: string;
}

const PROGRAMMES: Record<string, Programme[]> = {
  PRESCOLAIRE: [
    { titre: "Apprendre l'alphabet", niveau: 'Petite section', requete: "apprendre l'alphabet maternelle enfants" },
    { titre: 'Compter jusqu\'à 10', niveau: 'Petite section', requete: 'apprendre à compter jusqu\'à 10 maternelle' },
    { titre: 'Les couleurs et les formes', niveau: 'Moyenne section', requete: 'apprendre les couleurs et les formes maternelle' },
    { titre: 'Comptines pour enfants', niveau: 'Grande section', requete: 'comptines pour enfants maternelle' },
  ],
  PRIMAIRE: [
    { titre: 'Cours de maths', niveau: 'CP', requete: 'cours de mathématiques CP' },
    { titre: 'Cours de français', niveau: 'CE2', requete: 'cours de français CE2' },
    { titre: 'Cours de maths', niveau: 'CM1', requete: 'cours de mathématiques CM1' },
    { titre: 'Cours de sciences', niveau: 'CM2', requete: 'cours de sciences CM2' },
  ],
  COLLEGE: [
    { titre: 'Cours de maths', niveau: '6e', requete: 'cours de maths 6ème' },
    { titre: 'Cours de maths', niveau: '5e', requete: 'cours de maths 5ème' },
    { titre: 'Cours de maths', niveau: '4e', requete: 'cours de maths 4ème' },
    { titre: 'Cours de maths', niveau: '3e', requete: 'cours de maths 3ème' },
  ],
  LYCEE: [
    { titre: 'Cours de maths', niveau: 'Seconde C', requete: 'cours de maths seconde C' },
    { titre: 'Cours de maths', niveau: 'Première', requete: 'cours de maths première' },
    { titre: 'Cours de maths', niveau: 'Terminale', requete: 'cours de maths terminale' },
    { titre: 'Cours de physique-chimie', niveau: 'Seconde', requete: 'cours de physique chimie seconde' },
  ],
};

export interface Erreurs {
  videos?: string;
  livres?: string;
  images?: string;
}

const TTL_MS = 24 * 60 * 60 * 1000;
const EST_EAD = /\bEAD\b|EADTV|[ée]cole à domicile|ecole a domicile/i;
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

function sansBalises(texte: string) {
  return decoder(texte.replace(/<[^>]*>/g, '')).trim();
}

function https(url: string | undefined | null) {
  return url ? url.replace(/^http:\/\//, 'https://') : null;
}

@Injectable()
export class ApprentissageService {
  private memoire = new Map<string, { expire: number; valeur: unknown }>();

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
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const erreur = new Error(`HTTP ${res.status}`) as Error & { statut: number };
      erreur.statut = res.status;
      throw erreur;
    }
    return (await res.json()) as unknown;
  }

  private messageErreur(e: unknown, source: string) {
    const statut = (e as { statut?: number }).statut;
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

  private async chercherVideos(requete: string, limite: number): Promise<Video[]> {
    const cle = process.env.YOUTUBE_API_KEY;
    if (!cle) throw new Error('CLE_MANQUANTE');
    return this.avecCache(`v|${limite}|${requete.toLowerCase()}`, async () => {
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
      const data = (await this.json(`https://www.googleapis.com/youtube/v3/search?${params}`)) as {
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
      return videos;
    });
  }

  private async chercherLivres(requete: string, limite: number): Promise<Livre[]> {
    return this.avecCache(`l|${limite}|${requete.toLowerCase()}`, async () => {
      const params = new URLSearchParams({
        q: requete,
        maxResults: String(limite),
        printType: 'books',
        langRestrict: 'fr',
      });
      const data = (await this.json(`https://www.googleapis.com/books/v1/volumes?${params}`)) as {
        items?: {
          id?: string;
          volumeInfo?: {
            title?: string;
            authors?: string[];
            imageLinks?: { thumbnail?: string; smallThumbnail?: string };
            infoLink?: string;
            previewLink?: string;
          };
        }[];
      };
      const livres: Livre[] = [];
      for (const item of data.items ?? []) {
        const info = item.volumeInfo;
        const lien = https(info?.infoLink ?? info?.previewLink);
        if (!item.id || !info?.title || !lien) continue;
        livres.push({
          id: item.id,
          titre: info.title,
          auteurs: (info.authors ?? []).join(', '),
          couverture: https(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
          lien,
        });
      }
      return livres;
    });
  }

  private async chercherImages(requete: string, limite: number): Promise<Illustration[]> {
    return this.avecCache(`i|${limite}|${requete.toLowerCase()}`, async () => {
      const params = new URLSearchParams({
        action: 'query',
        format: 'json',
        generator: 'search',
        gsrsearch: `${requete} filetype:bitmap`,
        gsrnamespace: '6',
        gsrlimit: String(limite),
        prop: 'imageinfo',
        iiprop: 'url|mime|extmetadata',
        iiurlwidth: '640',
      });
      const data = (await this.json(`https://commons.wikimedia.org/w/api.php?${params}`, {
        'User-Agent': 'AngolaLibre/1.0 (plateforme scolaire)',
      })) as {
        query?: {
          pages?: Record<
            string,
            {
              pageid?: number;
              index?: number;
              title?: string;
              imageinfo?: {
                thumburl?: string;
                descriptionurl?: string;
                mime?: string;
                extmetadata?: { Artist?: { value?: string } };
              }[];
            }
          >;
        };
      };
      const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
      const images: Illustration[] = [];
      for (const page of pages) {
        const info = page.imageinfo?.[0];
        if (!info?.thumburl || !info.descriptionurl || !page.pageid) continue;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(info.mime ?? '')) continue;
        images.push({
          id: String(page.pageid),
          titre: (page.title ?? '').replace(/^Fichier:|^File:/, '').replace(/\.[a-zA-Z]+$/, '').replace(/_/g, ' '),
          miniature: info.thumburl,
          lien: info.descriptionurl,
          auteur: sansBalises(info.extmetadata?.Artist?.value ?? ''),
        });
      }
      return images;
    });
  }

  private async videoDuCours(requete: string): Promise<Video | null> {
    let candidats: Video[] = [];
    try {
      candidats = await this.chercherVideos(`EADTV école à domicile ${requete}`, 8);
    } catch (e) {
      if (e instanceof Error && e.message === 'CLE_MANQUANTE') throw e;
      const statut = (e as { statut?: number }).statut;
      if (statut === 403 || statut === 429) throw e;
    }
    const ead = candidats.find((v) => EST_EAD.test(v.titre) || EST_EAD.test(v.chaine));
    if (ead) return { ...ead, source: 'EAD' };
    const autres = await this.chercherVideos(requete, 1);
    return autres[0] ? { ...autres[0], source: 'Autre' } : null;
  }

  async cours(cycle: string) {
    const programme = PROGRAMMES[cycle] ?? [];
    let erreur: string | undefined;
    const cours = await Promise.all(
      programme.map(async (p) => {
        try {
          return { titre: p.titre, niveau: p.niveau, video: await this.videoDuCours(p.requete) };
        } catch (e) {
          erreur = this.messageErreur(e, 'videos');
          return { titre: p.titre, niveau: p.niveau, video: null };
        }
      }),
    );
    return { cours, ...(erreur ? { erreur } : {}) };
  }

  async recherche(q: string, type: string) {
    const unique = type !== 'tout';
    const demande = {
      videos: type === 'tout' || type === 'videos',
      livres: type === 'tout' || type === 'livres',
      images: type === 'tout' || type === 'images',
    };
    const [videos, livres, images] = await Promise.allSettled([
      demande.videos ? this.chercherVideos(q, unique ? 12 : 4) : Promise.resolve([] as Video[]),
      demande.livres ? this.chercherLivres(q, unique ? 16 : 4) : Promise.resolve([] as Livre[]),
      demande.images ? this.chercherImages(q, unique ? 18 : 6) : Promise.resolve([] as Illustration[]),
    ]);
    const erreurs: Erreurs = {};
    if (videos.status === 'rejected') erreurs.videos = this.messageErreur(videos.reason, 'videos');
    if (livres.status === 'rejected') erreurs.livres = this.messageErreur(livres.reason, 'livres');
    if (images.status === 'rejected') erreurs.images = this.messageErreur(images.reason, 'images');
    return {
      videos: videos.status === 'fulfilled' ? videos.value : [],
      livres: livres.status === 'fulfilled' ? livres.value : [],
      images: images.status === 'fulfilled' ? images.value : [],
      erreurs,
    };
  }
}