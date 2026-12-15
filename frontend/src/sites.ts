export interface Site {
  id: string
  nom: string
}

export const sites: Site[] = []

export const nomSite = (id: string | null | undefined) =>
  sites.find((s) => s.id === id)?.nom ?? ''
