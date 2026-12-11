export interface VueExterne {
  id: string;
  titre: string;
  cycle: string;
  matiere: string;
  type: string;
  examen: string | null;
  annee: number | null;
  format: string;
  pages: number;
  modele: string;
  couverture: string;
  auteur: string;
  peutSupprimer: boolean;
  externe: true;
  source: string;
}

export interface RechercheExterne {
  q?: string;
  matiere?: string;
  cycle?: string;
  examen?: string;
  annee?: number;
  type?: string;
}

const NIVEAUX: Record<string, string> = {
  PRESCOLAIRE: 'maternelle',
  PRIMAIRE: 'primaire',
  COLLEGE: 'collège',
  LYCEE: 'lycée',
};

const MOTS_IMAGES_REFUSES = /\b(chat|chien|animal|animaux|oiseau|fleur|paysage|portrait|logo|drapeau|carte|map|locomotive|train|avion|voiture|statue|monument)\b/i;

function termes(r: RechercheExterne, mot: string) {
  const base = [r.q, r.matiere, r.examen === 'BAC' ? 'baccalauréat' : r.examen === 'BEPC' ? 'BEPC' : '', r.annee ? String(r.annee) : '']
    .filter(Boolean)
    .join(' ')
    .trim();
  const niveau = r.cycle ? NIVEAUX[r.cycle] ?? '' : '';
  return `${base || ''} ${mot} ${r.q ? '' : niveau}`.replace(/\s+/g, ' ').trim();
}

async function json(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'AngolaLibre/1.0 (ecole)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<unknown>;
}

export async function documentsExternes(r: RechercheExterne): Promise<VueExterne[]> {
  const mots = termes(r, 'cours exercices').replace(/["()]/g, ' ');
  const requete = `(${mots}) AND mediatype:texts AND language:(fre OR french) AND licenseurl:* AND -access-restricted-item:true`;
  const url =
    'https://archive.org/advancedsearch.php?' +
    new URLSearchParams({ q: requete, rows: '8', output: 'json', 'sort[]': 'downloads desc' }).toString() +
    '&fl[]=identifier&fl[]=title&fl[]=imagecount&fl[]=year';
  const data = (await json(url)) as {
    response?: { docs?: { identifier?: string; title?: string; imagecount?: number | string; year?: number | string }[] };
  };
  const docs = data.response?.docs ?? [];
  return docs
    .filter((d) => d.identifier && d.title && Number(d.imagecount) > 0)
    .map((d) => {
      const id = d.identifier as string;
      const annee = Number(d.year);
      return {
        id: `ia:${id}`,
        titre: String(d.title).slice(0, 140),
        cycle: r.cycle ?? 'LYCEE',
        matiere: r.matiere ?? 'Autre',
        type: r.type ?? 'LIVRE',
        examen: null,
        annee: Number.isFinite(annee) && annee > 1500 ? annee : null,
        format: 'pdf',
        pages: Math.min(Number(d.imagecount), 400),
        modele: `https://archive.org/download/${id}/page/n{m}_w{w}.jpg`,
        couverture: `https://archive.org/download/${id}/page/n0_w420.jpg`,
        auteur: 'Internet Archive',
        peutSupprimer: false,
        externe: true as const,
        source: 'Internet Archive',
      };
    });
}

export async function imagesExternes(r: RechercheExterne): Promise<VueExterne[]> {
  const mots = termes(r, 'exercice corrigé sujet');
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      format: 'json',
      generator: 'search',
      gsrnamespace: '6',
      gsrlimit: '10',
      gsrsearch: `${mots} filetype:bitmap`,
      prop: 'imageinfo',
      iiprop: 'url|mime',
      iiurlwidth: '1400',
    }).toString();
  const data = (await json(url)) as {
    query?: { pages?: Record<string, { pageid: number; title: string; imageinfo?: { thumburl?: string; mime?: string }[] }> };
  };
  const pages = Object.values(data.query?.pages ?? {});
  return pages
    .filter((p) => {
      const info = p.imageinfo?.[0];
      return !!info?.thumburl && (info.mime === 'image/jpeg' || info.mime === 'image/png') && !MOTS_IMAGES_REFUSES.test(p.title);
    })
    .map((p) => {
      const lien = p.imageinfo?.[0]?.thumburl as string;
      return {
        id: `wm:${p.pageid}`,
        titre: p.title.replace(/^(File|Fichier):/i, '').replace(/\.[a-z]+$/i, '').replace(/_/g, ' ').slice(0, 140),
        cycle: r.cycle ?? 'LYCEE',
        matiere: r.matiere ?? 'Autre',
        type: r.type ?? 'SUJET',
        examen: null,
        annee: null,
        format: 'jpg',
        pages: 1,
        modele: lien,
        couverture: lien,
        auteur: 'Wikimedia Commons',
        peutSupprimer: false,
        externe: true as const,
        source: 'Wikimedia Commons',
      };
    });
}
