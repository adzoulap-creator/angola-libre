export type CycleCode = 'PRESCOLAIRE' | 'PRIMAIRE' | 'COLLEGE' | 'LYCEE'

export interface CycleInfo {
  code: CycleCode
  slug: string
  nom: string
  desc: string
}

export const cycles: CycleInfo[] = [
  { code: 'PRESCOLAIRE', slug: 'prescolaire', nom: 'Préscolaire', desc: 'Maternelle' },
  { code: 'PRIMAIRE', slug: 'primaire', nom: 'Primaire', desc: 'Du CP au CM2' },
  { code: 'COLLEGE', slug: 'college', nom: 'Collège', desc: 'De la 6e à la 3e' },
  { code: 'LYCEE', slug: 'lycee', nom: 'Lycée', desc: 'De la 2nde à la terminale' },
]

export const cycleBySlug = (slug?: string) => cycles.find((c) => c.slug === slug)

export const cycleByCode = (code?: string | null) => cycles.find((c) => c.code === code)
