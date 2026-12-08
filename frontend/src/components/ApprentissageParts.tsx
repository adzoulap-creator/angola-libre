import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

export interface Video {
  id: string
  titre: string
  chaine: string
  vignette: string
  source?: 'EAD' | 'Autre'
}

export interface Livre {
  id: string
  titre: string
  auteurs: string
  couverture: string | null
  source: string
  lecteur: string
}

export interface Illustration {
  id: string
  titre: string
  miniature: string
  auteur: string
}

export interface PageVideos {
  videos: Video[]
  suivant: string | null
  erreur?: string
}

export interface PageListe<T> {
  items: T[]
  suivant: string | null
  erreur?: string
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />
    </svg>
  )
}

export function VideoCard({
  video,
  badge,
  titre,
  onOpen,
}: {
  video: Video
  badge?: string
  titre?: string
  onOpen: (v: Video) => void
}) {
  return (
    <button type="button" className="ap-video" onClick={() => onOpen(video)}>
      <span className="ap-thumb">
        <img src={video.vignette} alt="" loading="lazy" />
        <span className="ap-play">
          <PlayIcon />
        </span>
        {badge && <span className="ap-level">{badge}</span>}
        {video.source === 'EAD' && <span className="ap-ead">École à domicile</span>}
      </span>
      <span className="ap-video-title">{titre ?? video.titre}</span>
      <span className="ap-video-meta">{titre ? video.titre : video.chaine}</span>
    </button>
  )
}

export function BookCard({ livre, onRead }: { livre: Livre; onRead: (l: Livre) => void }) {
  return (
    <button type="button" className="ap-book ap-book-btn" onClick={() => onRead(livre)}>
      <span className="ap-cover">
        {livre.couverture ? <img src={livre.couverture} alt="" loading="lazy" /> : <span className="ap-nocover">Doc</span>}
      </span>
      <span className="ap-book-text">
        <b>{livre.titre}</b>
        {livre.auteurs && <small>{livre.auteurs}</small>}
        <span className="ap-source">{livre.source}</span>
        <em>Lire ici</em>
      </span>
    </button>
  )
}

export function ImageCard({ image, onOpen }: { image: Illustration; onOpen: (i: Illustration) => void }) {
  return (
    <button type="button" className="ap-image" onClick={() => onOpen(image)}>
      <img src={image.miniature} alt={image.titre} loading="lazy" />
    </button>
  )
}

export function FluxListe<T extends { id: string }>({
  charger,
  carte,
  grille,
  vide,
  attente,
}: {
  charger: (page?: string) => Promise<PageListe<T>>
  carte: (item: T) => ReactNode
  grille: string
  vide: string
  attente: string
}) {
  const [items, setItems] = useState<T[]>([])
  const [suivant, setSuivant] = useState<string | null>(null)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [fini, setFini] = useState(false)
  const enCours = useRef(false)
  const jeton = useRef<string | null>(null)
  const chargerRef = useRef(charger)
  const sentinelle = useRef<HTMLDivElement>(null)

  const charge = useCallback(async (page?: string) => {
    if (enCours.current) return
    enCours.current = true
    setChargement(true)
    setErreur('')
    try {
      const data = await chargerRef.current(page)
      setItems((prev) => {
        const vus = new Set(prev.map((v) => v.id))
        return [...prev, ...data.items.filter((v) => !vus.has(v.id))]
      })
      jeton.current = data.suivant
      setSuivant(data.suivant)
      if (data.erreur) setErreur(data.erreur)
    } catch {
      setErreur('Impossible de charger la liste. Vérifiez votre connexion.')
    } finally {
      enCours.current = false
      setChargement(false)
      setFini(true)
    }
  }, [])

  useEffect(() => {
    void charge()
  }, [charge])

  useEffect(() => {
    const cible = sentinelle.current
    if (!cible || !suivant || chargement || erreur) return
    const observateur = new IntersectionObserver(
      (entrees) => {
        if (entrees.some((e) => e.isIntersecting)) void charge(suivant)
      },
      { rootMargin: '300px' },
    )
    observateur.observe(cible)
    return () => observateur.disconnect()
  }, [suivant, chargement, erreur, charge])

  return (
    <div className="ap-flux">
      {items.length > 0 && <div className={`ap-grid ${grille}`}>{items.map((item) => carte(item))}</div>}
      <div ref={sentinelle} className="ap-sentinelle" />
      {chargement && <p className="ap-state">{attente}</p>}
      {erreur && (
        <div className="ap-error">
          {erreur}
          <button type="button" className="ap-retry" onClick={() => void charge(jeton.current ?? undefined)}>
            Réessayer
          </button>
        </div>
      )}
      {!chargement && !erreur && fini && items.length === 0 && <div className="ap-empty">{vide}</div>}
      {!chargement && !erreur && suivant && (
        <button type="button" className="ap-more" onClick={() => void charge(suivant)}>
          Voir plus
        </button>
      )}
    </div>
  )
}

export function FluxVideos({
  charger,
  onOpen,
}: {
  charger: (page?: string) => Promise<PageVideos>
  onOpen: (v: Video) => void
}) {
  const adapte = useCallback(
    (page?: string) => charger(page).then((d) => ({ items: d.videos, suivant: d.suivant, erreur: d.erreur })),
    [charger],
  )
  return (
    <FluxListe<Video>
      charger={adapte}
      carte={(v) => <VideoCard key={v.id} video={v} onOpen={onOpen} />}
      grille="ap-grid-videos"
      vide="Aucune vidéo trouvée."
      attente="Chargement des vidéos..."
    />
  )
}
