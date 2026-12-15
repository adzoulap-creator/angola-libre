import type { CSSProperties, ReactNode } from 'react'

const traits = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

const formes: Record<string, ReactNode> = {
  crayon: (
    <g {...traits}>
      <path d="M10 54 L14 41 L41 14 L50 23 L23 50 Z" />
      <path d="M14 41 L23 50" />
      <path d="M37 18 L46 27" />
      <path d="M10 54 L17 52" />
      <path d="M45 10 L52 3 L61 12 L54 19" />
    </g>
  ),
  stylo: (
    <g {...traits}>
      <path d="M16 48 L20 38 L46 12 L54 20 L28 46 Z" />
      <path d="M16 48 L12 56 L22 52" />
      <path d="M46 12 L52 6 Q56 4 58 8 L58 14 L54 20" />
      <path d="M26 34 L32 40" />
    </g>
  ),
  livre: (
    <g {...traits}>
      <path d="M6 16 Q19 11 32 17 Q45 11 58 16 V48 Q45 43 32 49 Q19 43 6 48 Z" />
      <path d="M32 17 V49" />
      <path d="M12 24 Q19 22 26 25" />
      <path d="M12 32 Q19 30 26 33" />
      <path d="M38 25 Q45 22 52 24" />
      <path d="M38 33 Q45 30 52 32" />
    </g>
  ),
  sac: (
    <g {...traits}>
      <path d="M17 26 Q17 13 32 13 Q47 13 47 26 V51 Q47 55 43 55 H21 Q17 55 17 51 Z" />
      <path d="M25 13 Q25 7 32 7 Q39 7 39 13" />
      <path d="M21 38 H43 V51 H21 Z" />
      <path d="M17 30 H47" />
      <path d="M32 38 V43" />
    </g>
  ),
  ordinateur: (
    <g {...traits}>
      <path d="M12 14 H52 V40 H12 Z" />
      <path d="M5 45 H59 L54 52 H10 Z" />
      <path d="M26 22 L19 27 L26 32" />
      <path d="M38 22 L45 27 L38 32" />
      <path d="M34 20 L30 34" />
    </g>
  ),
  toque: (
    <g {...traits}>
      <path d="M32 12 L59 25 L32 38 L5 25 Z" />
      <path d="M15 32 V44 Q32 54 49 44 V32" />
      <path d="M59 25 V40" />
      <circle cx="59" cy="43" r="2.6" />
    </g>
  ),
  regle: (
    <g {...traits}>
      <path d="M8 40 L40 8 L56 24 L24 56 Z" />
      <path d="M16 38 L20 42" />
      <path d="M22 32 L27 37" />
      <path d="M28 26 L32 30" />
      <path d="M34 20 L39 25" />
      <path d="M40 14 L44 18" />
    </g>
  ),
  cahier: (
    <g {...traits}>
      <path d="M14 8 H50 V56 H14 Z" />
      <path d="M8 16 H20" />
      <path d="M8 26 H20" />
      <path d="M8 36 H20" />
      <path d="M8 46 H20" />
      <path d="M28 20 H44" />
      <path d="M28 28 H44" />
      <path d="M28 36 H38" />
    </g>
  ),
  pile: (
    <g {...traits}>
      <path d="M8 44 H56 V54 H8 Z" />
      <path d="M13 33 H51 V44 H13 Z" />
      <path d="M18 22 H46 V33 H18 Z" />
      <path d="M14 49 H30" />
      <path d="M20 38 H34" />
    </g>
  ),
  compas: (
    <g {...traits}>
      <circle cx="32" cy="10" r="4" />
      <path d="M32 14 L16 54" />
      <path d="M32 14 L48 54" />
      <path d="M24 34 H40" />
      <path d="M16 54 L13 58" />
    </g>
  ),
  ampoule: (
    <g {...traits}>
      <path d="M22 40 Q12 32 14 22 Q17 10 32 10 Q47 10 50 22 Q52 32 42 40 V46 H22 Z" />
      <path d="M24 52 H40" />
      <path d="M27 58 H37" />
      <path d="M26 24 Q32 18 38 24" />
    </g>
  ),
  etoile: (
    <g {...traits}>
      <path d="M32 6 L37 26 L58 32 L37 38 L32 58 L27 38 L6 32 L27 26 Z" />
    </g>
  ),
}

interface Placement {
  forme: keyof typeof formes
  x: number
  y: number
  taille: number
  angle: number
  opacite: number
  delai: number
}

const placements: Placement[] = [
  { forme: 'livre', x: 8, y: 10, taille: 78, angle: -12, opacite: 0.7, delai: 0 },
  { forme: 'crayon', x: 62, y: 6, taille: 70, angle: 18, opacite: 0.65, delai: 1.2 },
  { forme: 'toque', x: 36, y: 22, taille: 64, angle: 8, opacite: 0.6, delai: 2.1 },
  { forme: 'ordinateur', x: 72, y: 26, taille: 88, angle: -6, opacite: 0.7, delai: 0.6 },
  { forme: 'sac', x: 10, y: 38, taille: 76, angle: 10, opacite: 0.65, delai: 1.8 },
  { forme: 'stylo', x: 46, y: 42, taille: 66, angle: -20, opacite: 0.6, delai: 0.3 },
  { forme: 'cahier', x: 78, y: 52, taille: 70, angle: 12, opacite: 0.6, delai: 2.6 },
  { forme: 'regle', x: 24, y: 58, taille: 68, angle: -8, opacite: 0.6, delai: 1.4 },
  { forme: 'pile', x: 56, y: 64, taille: 78, angle: 6, opacite: 0.65, delai: 0.9 },
  { forme: 'compas', x: 6, y: 74, taille: 66, angle: -14, opacite: 0.6, delai: 2.3 },
  { forme: 'ampoule', x: 40, y: 80, taille: 62, angle: 10, opacite: 0.6, delai: 0.4 },
  { forme: 'livre', x: 76, y: 80, taille: 64, angle: -16, opacite: 0.55, delai: 1.6 },
  { forme: 'etoile', x: 30, y: 6, taille: 26, angle: 0, opacite: 0.6, delai: 1 },
  { forme: 'etoile', x: 90, y: 40, taille: 22, angle: 0, opacite: 0.55, delai: 2 },
  { forme: 'etoile', x: 54, y: 90, taille: 24, angle: 0, opacite: 0.55, delai: 0.2 },
  { forme: 'etoile', x: 18, y: 88, taille: 20, angle: 0, opacite: 0.5, delai: 1.4 },
]

export default function FondMarbre() {
  return (
    <div className="sc-fond" aria-hidden="true">
      <svg
        className="sc-marbre"
        viewBox="0 0 800 1000"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <filter id="sc-fluide" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.0028 0.0055"
              numOctaves="2"
              seed="11"
              result="bruit"
            />
            <feDisplacementMap in="SourceGraphic" in2="bruit" scale="300" />
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>
        <rect width="800" height="1000" style={{ fill: 'var(--c-dbeafe)' }} />
        <g filter="url(#sc-fluide)">
          <path
            d="M-720 1200 L480 -200"
            style={{ stroke: 'var(--c-bfdbfe)' }}
            strokeWidth="260"
            fill="none"
          />
          <path
            d="M-590 1200 L610 -200"
            style={{ stroke: 'var(--c-93c5fd)' }}
            strokeWidth="210"
            fill="none"
          />
          <path
            d="M-470 1200 L730 -200"
            style={{ stroke: 'var(--c-60a5fa)' }}
            strokeWidth="170"
            fill="none"
          />
          <path
            d="M-380 1200 L820 -200"
            style={{ stroke: 'var(--c-2563eb)' }}
            strokeWidth="120"
            fill="none"
          />
          <path
            d="M-310 1200 L890 -200"
            style={{ stroke: 'var(--c-1d4ed8)' }}
            strokeWidth="70"
            fill="none"
          />
          <path
            d="M-230 1200 L970 -200"
            style={{ stroke: 'var(--c-3b82f6)' }}
            strokeWidth="150"
            fill="none"
          />
          <path
            d="M-160 1200 L1040 -200"
            style={{ stroke: '#ffffff' }}
            strokeWidth="60"
            fill="none"
          />
          <path
            d="M-85 1200 L1115 -200"
            style={{ stroke: 'var(--c-93c5fd)' }}
            strokeWidth="170"
            fill="none"
          />
          <path
            d="M0 1200 L1200 -200"
            style={{ stroke: 'var(--jaune-teinte)' }}
            strokeWidth="90"
            fill="none"
          />
          <path
            d="M80 1200 L1280 -200"
            style={{ stroke: 'var(--c-60a5fa)' }}
            strokeWidth="160"
            fill="none"
          />
          <path
            d="M170 1200 L1370 -200"
            style={{ stroke: 'var(--c-2563eb)' }}
            strokeWidth="90"
            fill="none"
          />
          <path
            d="M270 1200 L1470 -200"
            style={{ stroke: 'var(--c-bfdbfe)' }}
            strokeWidth="240"
            fill="none"
          />
          <path
            d="M400 1200 L1600 -200"
            style={{ stroke: 'var(--c-93c5fd)' }}
            strokeWidth="200"
            fill="none"
          />
        </g>
        <rect width="800" height="1000" style={{ fill: 'var(--teinte-douce)' }} />
      </svg>

      <div className="sc-dessins">
        {placements.map((p, i) => (
          <svg
            key={i}
            className="sc-dessin"
            viewBox="0 0 64 64"
            style={
              {
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.taille,
                height: p.taille,
                opacity: p.opacite,
                '--angle': `${p.angle}deg`,
                animationDelay: `${p.delai}s`,
              } as CSSProperties
            }
          >
            {formes[p.forme]}
          </svg>
        ))}
      </div>
    </div>
  )
}
