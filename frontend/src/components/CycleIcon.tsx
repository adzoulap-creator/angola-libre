import type { ReactElement } from 'react'
import type { CycleCode } from '../cycles'

const paths: Record<CycleCode, ReactElement> = {
  PRESCOLAIRE: (
    <>
      <circle cx="50" cy="57" r="25" />
      <circle cx="30" cy="31" r="9" />
      <circle cx="70" cy="31" r="9" />
      <circle cx="41" cy="52" r="2.4" fill="currentColor" />
      <circle cx="59" cy="52" r="2.4" fill="currentColor" />
      <ellipse cx="50" cy="65" rx="9" ry="6.5" />
      <path d="M46.5 63.5h7" />
    </>
  ),
  PRIMAIRE: (
    <>
      <path d="M31 42a19 19 0 0 1 38 0v38a8 8 0 0 1-8 8H39a8 8 0 0 1-8-8z" />
      <path d="M42 25v-3a8 8 0 0 1 16 0v3" />
      <rect x="40" y="57" width="20" height="17" rx="4" />
      <path d="M31 54h-7M69 54h7" />
    </>
  ),
  COLLEGE: (
    <>
      <path d="M50 30c-9-5-21-6-31-3v47c10-3 22-2 31 3 9-5 21-6 31-3V27c-10-3-22-2-31 3z" />
      <path d="M50 30v47" />
      <path d="M28 40c5-1 10 0 15 2M28 52c5-1 10 0 15 2" />
    </>
  ),
  LYCEE: (
    <>
      <path d="M50 27 13 45l37 18 37-18z" />
      <path d="M28 55v14c0 6 10 12 22 12s22-6 22-12V55" />
      <path d="M87 45v20" />
    </>
  ),
}

export default function CycleIcon({ code }: { code: CycleCode }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[code]}
    </svg>
  )
}
