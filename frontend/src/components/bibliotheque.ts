import type { CycleCode } from '../cycles'

export type TypeDocument = 'SUJET' | 'CORRIGE' | 'COURS' | 'LIVRE'

export interface Ressource {
  id: number | string
  titre: string
  cycle: CycleCode
  matiere: string
  type: TypeDocument
  examen: 'BAC' | 'BEPC' | null
  annee: number | null
  format: string
  pages: number
  modele: string
  couverture: string
  auteur: string
  peutSupprimer: boolean
  externe?: boolean
  source?: string
}

export interface PageRessources {
  elements: Ressource[]
  suivant: string | null
}

export const LIBELLES_TYPE: Record<TypeDocument, string> = {
  SUJET: 'Sujet',
  CORRIGE: 'Corrigé',
  COURS: 'Cours',
  LIVRE: 'Livre',
}

export const MATIERES_COURS: Record<CycleCode, string[]> = {
  PRESCOLAIRE: ['Alphabet', 'Chiffres', 'Comptines', 'Couleurs', 'Dessin', 'Éveil'],
  PRIMAIRE: ['Calcul', 'Français', 'Lecture', 'Dictée', 'Sciences', 'Histoire-Géo', 'Anglais'],
  COLLEGE: ['Maths', 'Physique-Chimie', 'SVT', 'Français', 'Histoire-Géo', 'Anglais', 'Éducation civique'],
  LYCEE: ['Maths', 'Physique-Chimie', 'SVT', 'Français', 'Philosophie', 'Histoire-Géo', 'Anglais', 'Économie'],
}

export const urlPage = (r: Ressource, n: number, largeur: number) =>
  r.modele.replace('{n}', String(n)).replace('{m}', String(n - 1)).replace('{w}', String(largeur))

export const infosRessource = (r: Ressource) =>
  [r.externe ? r.source ?? 'Internet' : r.matiere, r.externe ? '' : LIBELLES_TYPE[r.type], r.annee ? String(r.annee) : '', r.format === 'pdf' ? `${r.pages} page${r.pages > 1 ? 's' : ''}` : '']
    .filter(Boolean)
    .join(' · ')
