import { Injectable, Logger } from '@nestjs/common';

export const CYCLES_APPRENTISSAGE = ['PRESCOLAIRE', 'PRIMAIRE', 'COLLEGE', 'LYCEE'] as const;
export const MODES_CONTENU = ['cours', 'examen'] as const;
export const EXAMENS = ['BAC', 'BEPC'] as const;
export const TYPES_CONTENU = ['tout', 'videos', 'documents', 'images'] as const;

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
  source: string;
  lecteur: string;
}

export interface Illustration {
  id: string;
  titre: string;
  miniature: string;
  auteur: string;
}

export interface PageVideos {
  videos: Video[];
  suivant: string | null;
}

export interface PageDocuments {
  documents: Livre[];
  suivant: string | null;
}

export interface PageImages {
  images: Illustration[];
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

const IMAGES_DEFAUT: Record<string, string> = {
  PRESCOLAIRE: 'alphabet chiffres',
  PRIMAIRE: 'géométrie fractions',
  COLLEGE: 'géométrie théorème',
  LYCEE: 'fonction mathématiques',
};

const MOTS_NIVEAU = /^(seconde|premi[eè]re|terminale|2nde|1[eè]re|tle|[3-6](e|[eè]me)|cm[12]|ce[12]|cp|cycle|coll[eè]ge|lyc[eé]e|primaire|cours|exercices?)$/i;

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

  private async videosPreferees(requeteEad: string, requeteGenerale: string, limite: number, jeton?: string): Promise<PageVideos> {
    const phaseGenerale = jeton?.startsWith('a:') ?? false;
    const reste = jeton ? jeton.slice(2) || undefined : undefined;
    if (!phaseGenerale) {
      try {
        const page = await this.chercherPage(requeteEad, limite, reste, this.chaineEad);
        if (page.videos.length > 0) {
          return {
            videos: page.videos.map((v) => ({ ...v, source: 'EAD' as const })),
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
      videos: page.videos.map((v) => ({ ...v, source: 'Autre' as const })),
      suivant: page.suivant ? `a:${page.suivant}` : null,
    };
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
        if (cle && this.statut(e) === 403) brut = await this.json(adresse());
        else throw e;
      }
      const data = brut as {
        items?: {
          id?: string;
          accessInfo?: { embeddable?: boolean };
          volumeInfo?: {
            title?: string;
            authors?: string[];
            imageLinks?: { thumbnail?: string; smallThumbnail?: string };
          };
        }[];
      };
      const livres: Livre[] = [];
      for (const item of data.items ?? []) {
        const info = item.volumeInfo;
        if (!item.id || !info?.title || !item.accessInfo?.embeddable || !/^[A-Za-z0-9_-]+$/.test(item.id)) continue;
        livres.push({
          id: item.id,
          titre: info.title,
          auteurs: (info.authors ?? []).join(', '),
          couverture: https(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
          source: 'Google Livres',
          lecteur: `https://books.google.com/books?id=${item.id}&printsec=frontcover&output=embed`,
        });
      }
      return livres;
    });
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
          source: 'Internet Archive',
          lecteur: `https://archive.org/embed/${id}`,
        });
      }
      return documents;
    });
  }

  private async chercherDocuments(requeteLivres: string, requeteArchives: string, limite: number, numero: number): Promise<PageDocuments> {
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
    const encore = (a.length > 0 || b.length > 0) && numero < 6;
    return { documents, suivant: encore ? String(numero + 1) : null };
  }

  private async imagesCommons(requete: string, type: string, limite: number, numero: number) {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      generator: 'search',
      gsrsearch: `${requete} filetype:${type}`,
      gsrnamespace: '6',
      gsrlimit: String(limite),
      gsroffset: String(numero * limite),
      prop: 'imageinfo',
      iiprop: 'url|mime|extmetadata',
      iiurlwidth: '400',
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
            imageinfo?: { thumburl?: string; mime?: string; extmetadata?: { Artist?: { value?: string } } }[];
          }
        >;
      };
    };
    const pages = Object.values(data.query?.pages ?? {}).sort((x, y) => (x.index ?? 0) - (y.index ?? 0));
    const images: Illustration[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info?.thumburl || !page.pageid) continue;
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(info.mime ?? '')) continue;
      images.push({
        id: String(page.pageid),
        titre: (page.title ?? '').replace(/^Fichier:|^File:/, '').replace(/\.[a-zA-Z]+$/, '').replace(/_/g, ' '),
        miniature: info.thumburl,
        auteur: sansBalises(info.extmetadata?.Artist?.value ?? ''),
      });
    }
    return { images, brut: pages.length };
  }

  private async chercherImages(requete: string, limite: number, numero: number): Promise<PageImages> {
    return this.avecCache(`i|${limite}|${numero}|${requete.toLowerCase()}`, async () => {
      let resultat = await this.imagesCommons(requete, 'drawing', limite, numero);
      if (resultat.images.length === 0) {
        resultat = await this.imagesCommons(requete, 'bitmap', limite, numero);
      }
      return { images: resultat.images, suivant: resultat.brut >= limite && numero < 8 ? String(numero + 1) : null };
    });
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

  async contenu(p: ParametresContenu) {
    const mots = (p.q ?? '')
      .replace(/[^\p{L}\p{N} '-]/gu, ' ')
      .split(/\s+/)
      .filter((m) => m.length > 0)
      .slice(0, 6);
    const libre = mots.join(' ');
    const annee = p.annee;

    let requeteEad: string;
    let requeteVideos: string;
    let requeteLivres: string;
    let requeteImages: string;
    let motsArchives: string[];
    let contexteArchives: string[];

    if (p.mode === 'examen') {
      const examen = p.examen ?? 'BAC';
      const reperes = [libre, annee].filter(Boolean).join(' ');
      requeteEad = `${examen} ${reperes}`.replace(/\s+/g, ' ').trim();
      requeteVideos = `${examen} Congo Brazzaville ${reperes} sujet corrigé`.replace(/\s+/g, ' ').trim();
      requeteLivres = `annales ${examen} ${reperes} corrigés`.replace(/\s+/g, ' ').trim();
      requeteImages = mots.filter((m) => !MOTS_NIVEAU.test(m)).join(' ') || (examen === 'BAC' ? 'fonction mathématiques' : 'géométrie');
      motsArchives = [...mots, ...(annee ? [annee] : [])];
      contexteArchives = [
        '(annales OR sujets OR corrigés OR épreuves OR examen)',
        examen === 'BAC' ? '(bac OR baccalauréat OR baccalaureat)' : '(bepc OR brevet)',
      ];
    } else {
      const base = libre || REQUETES_DEFAUT[p.cycle ?? 'LYCEE'] || 'cours';
      requeteEad = base;
      requeteVideos = base;
      requeteLivres = libre ? `${libre} cours exercices` : base;
      requeteImages = mots.filter((m) => !MOTS_NIVEAU.test(m)).join(' ') || IMAGES_DEFAUT[p.cycle ?? 'LYCEE'] || 'schéma';
      motsArchives = base.split(/\s+/);
      contexteArchives = [];
    }
    const requeteArchives = [...contexteArchives, ...motsArchives.map((m) => `"${m}"`)].join(' AND ');

    const tout = p.type === 'tout';
    const numero = p.page && /^\d+$/.test(p.page) ? Number(p.page) : 0;
    const [videos, documents, images] = await Promise.allSettled([
      tout || p.type === 'videos'
        ? this.videosPreferees(requeteEad, requeteVideos, tout ? 4 : 12, p.type === 'videos' ? p.page : undefined)
        : Promise.resolve({ videos: [], suivant: null } as PageVideos),
      tout
        ? this.chercherDocuments(requeteLivres, requeteArchives, 4, 0)
        : p.type === 'documents'
          ? this.chercherDocuments(requeteLivres, requeteArchives, 10, numero)
          : Promise.resolve({ documents: [], suivant: null } as PageDocuments),
      tout
        ? this.chercherImages(requeteImages, 5, 0)
        : p.type === 'images'
          ? this.chercherImages(requeteImages, 12, numero)
          : Promise.resolve({ images: [], suivant: null } as PageImages),
    ]);
    const erreurs: { videos?: string; documents?: string; images?: string } = {};
    if (videos.status === 'rejected') erreurs.videos = this.messageErreur(videos.reason, 'videos');
    if (documents.status === 'rejected') erreurs.documents = this.messageErreur(documents.reason, 'livres');
    if (images.status === 'rejected') erreurs.images = this.messageErreur(images.reason, 'images');
    return {
      videos: videos.status === 'fulfilled' ? videos.value.videos : [],
      suiviVideos: videos.status === 'fulfilled' ? videos.value.suivant : null,
      documents: documents.status === 'fulfilled' ? documents.value.documents : [],
      suiviDocuments: documents.status === 'fulfilled' ? documents.value.suivant : null,
      images: images.status === 'fulfilled' ? images.value.images : [],
      suiviImages: images.status === 'fulfilled' ? images.value.suivant : null,
      erreurs,
    };
  }
}