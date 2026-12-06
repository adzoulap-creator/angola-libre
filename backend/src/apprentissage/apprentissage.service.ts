import { Injectable, Logger } from '@nestjs/common';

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
  source?: string;
}

export interface Illustration {
  id: string;
  titre: string;
  miniature: string;
  lien: string;
  auteur: string;
}

export interface PageVideos {
  videos: Video[];
  suivant: string | null;
}

export interface Sujet {
  cle: string;
  label: string;
  requete: string;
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

const SUJETS: Record<string, Sujet[]> = {
  PRESCOLAIRE: [
    { cle: 'tout', label: 'Tout', requete: 'apprentissage maternelle enfants' },
    { cle: 'alphabet', label: 'Alphabet', requete: "apprendre l'alphabet maternelle" },
    { cle: 'chiffres', label: 'Chiffres', requete: 'apprendre les chiffres maternelle' },
    { cle: 'comptines', label: 'Comptines', requete: 'comptines maternelle enfants' },
    { cle: 'couleurs', label: 'Couleurs et formes', requete: 'apprendre les couleurs et les formes maternelle' },
  ],
  PRIMAIRE: [
    { cle: 'tout', label: 'Tout', requete: 'cours école primaire CP CE1 CE2 CM1 CM2' },
    { cle: 'maths', label: 'Maths', requete: 'cours de mathématiques primaire' },
    { cle: 'francais', label: 'Français', requete: 'cours de français primaire' },
    { cle: 'sciences', label: 'Sciences', requete: 'cours de sciences primaire' },
    { cle: 'histoire', label: 'Histoire-géo', requete: 'cours histoire géographie primaire' },
  ],
  COLLEGE: [
    { cle: 'tout', label: 'Tout', requete: 'cours collège 6ème 5ème 4ème 3ème' },
    { cle: 'maths', label: 'Maths', requete: 'cours de maths collège' },
    { cle: 'francais', label: 'Français', requete: 'cours de français collège' },
    { cle: 'sciences', label: 'Sciences', requete: 'cours de physique chimie SVT collège' },
    { cle: 'histoire', label: 'Histoire-géo', requete: 'cours histoire géographie collège' },
    { cle: 'anglais', label: 'Anglais', requete: 'cours anglais collège' },
  ],
  LYCEE: [
    { cle: 'tout', label: 'Tout', requete: 'cours lycée seconde première terminale' },
    { cle: 'maths', label: 'Maths', requete: 'cours de maths lycée' },
    { cle: 'physique', label: 'Physique-chimie', requete: 'cours de physique chimie lycée' },
    { cle: 'svt', label: 'SVT', requete: 'cours de SVT lycée' },
    { cle: 'francais', label: 'Français', requete: 'cours de français lycée' },
    { cle: 'histoire', label: 'Histoire-géo', requete: 'cours histoire géographie lycée' },
    { cle: 'philosophie', label: 'Philosophie', requete: 'cours de philosophie terminale' },
    { cle: 'anglais', label: 'Anglais', requete: 'cours anglais lycée' },
  ],
};

export const EXAMENS = ['BAC', 'BEPC'] as const;
export const TYPES_EXAMEN = ['tout', 'videos', 'documents'] as const;

export interface PageDocuments {
  documents: Livre[];
  suivant: string | null;
}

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
  private journal = new Logger('Apprentissage');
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
      const adresse = new URL(url);
      this.journal.warn(`${adresse.host}${adresse.pathname} -> HTTP ${res.status}`);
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

  private async chercherPage(requete: string, limite: number, page?: string): Promise<PageVideos> {
    const cle = process.env.YOUTUBE_API_KEY;
    if (!cle) throw new Error('CLE_MANQUANTE');
    return this.avecCache(`v|${limite}|${page ?? ''}|${requete.toLowerCase()}`, async () => {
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

  private async chercherVideos(requete: string, limite: number): Promise<Video[]> {
    return (await this.chercherPage(requete, limite)).videos;
  }

  private async chercherLivres(requete: string, limite: number, debut = 0): Promise<Livre[]> {
    return this.avecCache(`l|${limite}|${debut}|${requete.toLowerCase()}`, async () => {
      const params = new URLSearchParams({
        q: requete,
        maxResults: String(limite),
        startIndex: String(debut),
        printType: 'books',
        langRestrict: 'fr',
      });
      const adresse = (cle?: string) => {
        const p = new URLSearchParams(params);
        if (cle) p.set('key', cle);
        return `https://www.googleapis.com/books/v1/volumes?${p}`;
      };
      const cle = process.env.YOUTUBE_API_KEY;
      let brut: unknown;
      try {
        brut = await this.json(adresse(cle));
      } catch (e) {
        if (cle && (e as { statut?: number }).statut === 403) brut = await this.json(adresse());
        else throw e;
      }
      const data = brut as {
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
          source: 'Google Livres',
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

  sujets(cycle: string) {
    return (SUJETS[cycle] ?? []).map(({ cle, label }) => ({ cle, label }));
  }

  async flux(cycle: string, sujet: string | undefined, page?: string) {
    const liste = SUJETS[cycle] ?? [];
    const choisi = liste.find((x) => x.cle === sujet) ?? liste[0];
    if (!choisi) return { videos: [] as Video[], suivant: null as string | null, sujet: sujet ?? 'tout' };
    try {
      const resultat = await this.chercherPage(choisi.requete, 12, page);
      return { ...resultat, sujet: choisi.cle };
    } catch (e) {
      return { videos: [] as Video[], suivant: null as string | null, sujet: choisi.cle, erreur: this.messageErreur(e, 'videos') };
    }
  }

  async similaires(titre: string, exclure: string | undefined, page?: string) {
    const requete = titre
      .replace(/[|#()"“”«»[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    try {
      const resultat = await this.chercherPage(requete, 12, page);
      return { videos: resultat.videos.filter((v) => v.id !== exclure), suivant: resultat.suivant };
    } catch (e) {
      return { videos: [] as Video[], suivant: null as string | null, erreur: this.messageErreur(e, 'videos') };
    }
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

  private async chercherArchives(requete: string, limite: number, page: number): Promise<Livre[]> {
    return this.avecCache(`a|${limite}|${page}|${requete.toLowerCase()}`, async () => {
      const params = new URLSearchParams({
        q: `(${requete}) AND mediatype:texts`,
        rows: String(limite),
        page: String(page),
        output: 'json',
      });
      for (const champ of ['identifier', 'title', 'creator']) params.append('fl[]', champ);
      const data = (await this.json(`https://archive.org/advancedsearch.php?${params}`)) as {
        response?: { docs?: { identifier?: string; title?: string | string[]; creator?: string | string[] }[] };
      };
      const texte = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(', ') : (v ?? ''));
      const documents: Livre[] = [];
      for (const doc of data.response?.docs ?? []) {
        const id = doc.identifier;
        const titre = texte(doc.title).trim();
        if (!id || !titre || !/^[A-Za-z0-9._-]+$/.test(id)) continue;
        documents.push({
          id: `ia-${id}`,
          titre,
          auteurs: texte(doc.creator),
          couverture: `https://archive.org/services/img/${id}`,
          lien: `https://archive.org/details/${id}`,
          source: 'Internet Archive',
        });
      }
      return documents;
    });
  }

  private async chercherDocuments(
    requeteLivres: string,
    requeteArchives: string,
    limite: number,
    numero: number,
  ): Promise<PageDocuments> {
    const [livres, archives] = await Promise.allSettled([
      this.chercherLivres(requeteLivres, limite, numero * limite),
      this.chercherArchives(requeteArchives, limite, numero + 1),
    ]);
    const a = livres.status === 'fulfilled' ? livres.value : [];
    const b = archives.status === 'fulfilled' ? archives.value : [];
    if (a.length + b.length === 0) {
      if (livres.status === 'rejected') throw livres.reason;
      if (archives.status === 'rejected') throw archives.reason;
    }
    const documents: Livre[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (a[i]) documents.push(a[i]);
      if (b[i]) documents.push(b[i]);
    }
    const encore = (a.length >= limite || b.length >= limite) && numero < 4;
    return { documents, suivant: encore ? String(numero + 1) : null };
  }

  async examens(examen: string, q: string | undefined, annee: string | undefined, type: string, page?: string) {
    const mots = (q ?? '')
      .replace(/[^\p{L}\p{N} '-]/gu, ' ')
      .split(/\s+/)
      .filter((m) => m.length > 0)
      .slice(0, 6);
    const libre = mots.join(' ');
    const reperes = [libre, annee].filter(Boolean).join(' ');
    const requeteVideos = `${examen} Congo Brazzaville ${reperes} sujet corrigé`.replace(/\s+/g, ' ').trim();
    const requeteLivres = `annales ${examen} ${reperes} corrigés`.replace(/\s+/g, ' ').trim();
    const motsExamen = examen === 'BAC' ? '(bac OR baccalauréat OR baccalaureat)' : '(bepc OR brevet)';
    const termesArchives = [...mots, ...(annee ? [annee] : [])].map((m) => `"${m}"`);
    const requeteArchives = [`(annales OR sujets OR corrigés OR épreuves OR examen)`, motsExamen, ...termesArchives].join(' AND ');
    const numero = page && /^\d+$/.test(page) ? Number(page) : 0;
    const unique = type !== 'tout';
    const [videos, documents] = await Promise.allSettled([
      type === 'tout' || type === 'videos'
        ? this.chercherPage(requeteVideos, unique ? 12 : 4, type === 'videos' ? page : undefined)
        : Promise.resolve({ videos: [], suivant: null } as PageVideos),
      type === 'tout'
        ? this.chercherDocuments(requeteLivres, requeteArchives, 3, 0)
        : type === 'documents'
          ? this.chercherDocuments(requeteLivres, requeteArchives, 10, numero)
          : Promise.resolve({ documents: [], suivant: null } as PageDocuments),
    ]);
    const erreurs: { videos?: string; documents?: string } = {};
    if (videos.status === 'rejected') erreurs.videos = this.messageErreur(videos.reason, 'videos');
    if (documents.status === 'rejected') erreurs.documents = this.messageErreur(documents.reason, 'livres');
    return {
      videos: videos.status === 'fulfilled' ? videos.value.videos : [],
      suiviVideos: videos.status === 'fulfilled' ? videos.value.suivant : null,
      documents: documents.status === 'fulfilled' ? documents.value.documents : [],
      suiviDocuments: documents.status === 'fulfilled' ? documents.value.suivant : null,
      erreurs,
    };
  }

  async recherche(q: string, type: string, page?: string) {
    const unique = type !== 'tout';
    const demande = {
      videos: type === 'tout' || type === 'videos',
      livres: type === 'tout' || type === 'livres',
      images: type === 'tout' || type === 'images',
    };
    const [videos, livres, images] = await Promise.allSettled([
      demande.videos ? this.chercherPage(q, unique ? 12 : 4, unique ? page : undefined) : Promise.resolve({ videos: [], suivant: null } as PageVideos),
      demande.livres ? this.chercherLivres(q, unique ? 16 : 4) : Promise.resolve([] as Livre[]),
      demande.images ? this.chercherImages(q, unique ? 18 : 6) : Promise.resolve([] as Illustration[]),
    ]);
    const erreurs: Erreurs = {};
    if (videos.status === 'rejected') erreurs.videos = this.messageErreur(videos.reason, 'videos');
    if (livres.status === 'rejected') erreurs.livres = this.messageErreur(livres.reason, 'livres');
    if (images.status === 'rejected') erreurs.images = this.messageErreur(images.reason, 'images');
    return {
      videos: videos.status === 'fulfilled' ? videos.value.videos : [],
      suivant: videos.status === 'fulfilled' ? videos.value.suivant : null,
      livres: livres.status === 'fulfilled' ? livres.value : [],
      images: images.status === 'fulfilled' ? images.value : [],
      erreurs,
    };
  }
}