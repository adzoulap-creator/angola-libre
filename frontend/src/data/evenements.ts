export type TypeEvenement = 'examen' | 'reunion' | 'vacances' | 'evenement'

export interface Evenement {
  id: number
  titre: string
  date: string
  type: TypeEvenement
}

export const typeLabels: Record<TypeEvenement, string> = {
  examen: 'Examen',
  reunion: 'Réunion',
  vacances: 'Vacances',
  evenement: 'Événement',
}

export const evenements: Evenement[] = [
  { id: 1, titre: 'Conseil pédagogique', date: '2026-12-02', type: 'reunion' },
  { id: 2, titre: 'Compositions du 1er trimestre', date: '2026-12-07', type: 'examen' },
  { id: 3, titre: 'Réunion parents-professeurs', date: '2026-12-12', type: 'reunion' },
  { id: 4, titre: 'Remise des bulletins', date: '2026-12-19', type: 'evenement' },
  { id: 5, titre: "Début des vacances de fin d'année", date: '2026-12-21', type: 'vacances' },
  { id: 6, titre: 'Reprise des cours', date: '2027-01-11', type: 'evenement' },
  { id: 7, titre: 'Journée portes ouvertes', date: '2027-02-06', type: 'evenement' },
  { id: 8, titre: 'Compositions du 2e trimestre', date: '2027-03-15', type: 'examen' },
]
