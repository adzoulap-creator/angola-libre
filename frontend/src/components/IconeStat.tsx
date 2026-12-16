import type { ReactElement } from 'react'

export type NomIcone =
  | 'eleves'
  | 'classes'
  | 'calendrier'
  | 'horloge'
  | 'profs'
  | 'parents'
  | 'ligne'
  | 'apprentissage'
  | 'publications'

const traits: Record<NomIcone, ReactElement> = {
  eleves: (
    <>
      <path d="M12 4 2 9l10 5 10-5z" />
      <path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5" />
      <path d="M22 9v5" />
    </>
  ),
  classes: (
    <>
      <path d="M3 21h18" />
      <path d="M5 21V9l7-5 7 5v12" />
      <path d="M9 21v-6h6v6" />
    </>
  ),
  calendrier: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  horloge: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  profs: (
    <>
      <rect x="3" y="4" width="18" height="11" rx="2" />
      <path d="M8 19.5h8M12 15v4.5" />
    </>
  ),
  parents: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <circle cx="17" cy="9.5" r="2.4" />
      <path d="M3 19.5c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <path d="M15.5 14c3 0 5.5 2.2 5.5 5" />
    </>
  ),
  ligne: (
    <>
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" />
    </>
  ),
  apprentissage: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5z" />
      <path d="M12 6.5v13" />
    </>
  ),
  publications: (
    <>
      <path d="M4 5.5h16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1H10l-4.5 3.5V17H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z" />
      <path d="M7.5 10h9M7.5 13h5.5" />
    </>
  ),
}

export default function IconeStat({ nom }: { nom: NomIcone }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {traits[nom]}
    </svg>
  )
}
