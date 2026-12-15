export interface Site {
  id: string
  nom: string
}

export const sites: Site[] = [
  { id: 'A', nom: 'Brazza A' },
  { id: 'B', nom: 'Brazza B' },
]

export const nomSite = (id: string | null | undefined) =>
  sites.find((s) => s.id === id)?.nom ?? ''
