import { useEffect, useRef, useState, type FormEvent } from 'react'
import api from '../api/client'
import type { CycleCode } from '../cycles'
import './Apprentissage.css'

type Onglet = 'tout' | 'livres' | 'images' | 'videos'

interface Video {
  id: string
  titre: string
  chaine: string
  vignette: string
  source?: 'EAD' | 'Autre'
}

interface Livre {
  id: string
  titre: string
  auteurs: string
  couverture: string | null
  lien: string
}

interface Illustration {
  id: string
  titre: string
  miniature: string
  lien: string
  auteur: string
}

interface Cours {
  titre: string
  niveau: string
  video: Video | null
}

interface Resultats {
  videos: Video[]
  livres: Livre[]
  images: Illustration[]
  erreurs: { videos?: string; livres?: string; images?: string }
}

const onglets: { key: Onglet; label: string }[] = [
  { key: 'tout', label: 'Tout' },
  { key: 'livres', label: 'Livres' },
  { key: 'images', label: 'Images' },
  { key: 'videos', label: 'Vidéos' },
]

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />
    </svg>
  )
}

function VideoCard({ video, badge, titre, onOpen }: { video: Video; badge?: string; titre?: string; onOpen: (v: Video) => void }) {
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

function BookCard({ livre }: { livre: Livre }) {
  return (
    <a className="ap-book" href={livre.lien} target="_blank" rel="noopener noreferrer">
      <span className="ap-cover">
        {livre.couverture ? <img src={livre.couverture} alt="" loading="lazy" /> : <span className="ap-nocover">📖</span>}
      </span>
      <span className="ap-book-text">
        <b>{livre.titre}</b>
        {livre.auteurs && <small>{livre.auteurs}</small>}
        <em>Consulter ↗</em>
      </span>
    </a>
  )
}

export default function Apprentissage({ cycle }: { cycle: CycleCode }) {
  const [saisie, setSaisie] = useState('')
  const [requete, setRequete] = useState('')
  const [onglet, setOnglet] = useState<Onglet>('tout')
  const [cours, setCours] = useState<Cours[] | null>(null)
  const [coursErreur, setCoursErreur] = useState('')
  const [resultats, setResultats] = useState<Resultats | null>(null)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')
  const [lecteur, setLecteur] = useState<Video | null>(null)
  const [photo, setPhoto] = useState<Illustration | null>(null)
  const memo = useRef(new Map<string, Resultats>())

  useEffect(() => {
    let actif = true
    setCours(null)
    setCoursErreur('')
    api
      .get<{ cours: Cours[]; erreur?: string }>('/apprentissage/cours', { params: { cycle } })
      .then(({ data }) => {
        if (!actif) return
        setCours(data.cours)
        setCoursErreur(data.erreur ?? '')
      })
      .catch(() => {
        if (!actif) return
        setCours([])
        setCoursErreur('Impossible de charger les cours. Vérifiez votre connexion.')
      })
    return () => {
      actif = false
    }
  }, [cycle])

  useEffect(() => {
    if (!requete) {
      setResultats(null)
      setErreur('')
      return
    }
    const cle = `${onglet}|${requete}`
    const connu = memo.current.get(cle)
    if (connu) {
      setResultats(connu)
      setErreur('')
      setChargement(false)
      return
    }
    let actif = true
    setChargement(true)
    setErreur('')
    api
      .get<Resultats>('/apprentissage/recherche', { params: { q: requete, type: onglet } })
      .then(({ data }) => {
        if (!actif) return
        memo.current.set(cle, data)
        setResultats(data)
      })
      .catch(() => {
        if (!actif) return
        setResultats(null)
        setErreur('La recherche a échoué. Vérifiez votre connexion et réessayez.')
      })
      .finally(() => {
        if (actif) setChargement(false)
      })
    return () => {
      actif = false
    }
  }, [requete, onglet])

  useEffect(() => {
    if (!lecteur && !photo) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLecteur(null)
        setPhoto(null)
      }
    }
    const precedent = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = precedent
      window.removeEventListener('keydown', onKey)
    }
  }, [lecteur, photo])

  const lancer = (e: FormEvent) => {
    e.preventDefault()
    const terme = saisie.trim()
    if (terme.length < 2) return
    setOnglet('tout')
    setRequete(terme)
  }

  const effacer = () => {
    setSaisie('')
    setRequete('')
    setOnglet('tout')
  }

  const vide = resultats && !resultats.videos.length && !resultats.livres.length && !resultats.images.length
  const erreurs = resultats ? Object.values(resultats.erreurs).filter(Boolean) : []

  const sectionVideos = (liste: Video[]) => (
    <div className="ap-grid ap-grid-videos">
      {liste.map((v) => (
        <VideoCard key={v.id} video={v} onOpen={setLecteur} />
      ))}
    </div>
  )

  const sectionLivres = (liste: Livre[]) => (
    <div className="ap-grid ap-grid-books">
      {liste.map((l) => (
        <BookCard key={l.id} livre={l} />
      ))}
    </div>
  )

  const sectionImages = (liste: Illustration[]) => (
    <div className="ap-grid ap-grid-images">
      {liste.map((i) => (
        <button type="button" key={i.id} className="ap-image" onClick={() => setPhoto(i)}>
          <img src={i.miniature} alt={i.titre} loading="lazy" />
        </button>
      ))}
    </div>
  )

  return (
    <section className="ap">
      <div className="ap-hero">
        <span className="ap-hero-kicker">Apprentissage</span>
        <h2>L'école continue à tout moment</h2>
        <p>Cours en vidéo, livres et images, où que vous soyez.</p>
      </div>

      <form className="ap-search" role="search" onSubmit={lancer}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ap-search-icon">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder="Cours, livres, images..."
          maxLength={100}
          aria-label="Rechercher"
        />
        {saisie && (
          <button type="button" className="ap-clear" onClick={effacer} aria-label="Effacer la recherche">
            ✕
          </button>
        )}
        <button type="submit" className="ap-go" disabled={saisie.trim().length < 2}>
          Rechercher
        </button>
      </form>

      {requete ? (
        <>
          <div className="ap-tabs" role="tablist">
            {onglets.map((o) => (
              <button
                key={o.key}
                type="button"
                role="tab"
                aria-selected={onglet === o.key}
                className={`ap-tab${onglet === o.key ? ' is-active' : ''}`}
                onClick={() => setOnglet(o.key)}
              >
                {o.label}
              </button>
            ))}
          </div>

          {chargement && <p className="ap-state">Recherche en cours...</p>}
          {erreur && <div className="ap-error">{erreur}</div>}
          {!chargement && erreurs.map((m) => <div className="ap-error" key={m}>{m}</div>)}
          {!chargement && vide && erreurs.length === 0 && (
            <div className="ap-empty">Aucun résultat pour « {requete} ». Essayez d'autres mots.</div>
          )}

          {!chargement && resultats && onglet === 'tout' && (
            <>
              {resultats.videos.length > 0 && (
                <div className="ap-block">
                  <div className="ap-block-head">
                    <h2>Vidéos</h2>
                    <button type="button" onClick={() => setOnglet('videos')}>Voir tout</button>
                  </div>
                  {sectionVideos(resultats.videos)}
                </div>
              )}
              {resultats.livres.length > 0 && (
                <div className="ap-block">
                  <div className="ap-block-head">
                    <h2>Livres</h2>
                    <button type="button" onClick={() => setOnglet('livres')}>Voir tout</button>
                  </div>
                  {sectionLivres(resultats.livres)}
                </div>
              )}
              {resultats.images.length > 0 && (
                <div className="ap-block">
                  <div className="ap-block-head">
                    <h2>Images</h2>
                    <button type="button" onClick={() => setOnglet('images')}>Voir tout</button>
                  </div>
                  {sectionImages(resultats.images)}
                </div>
              )}
            </>
          )}

          {!chargement && resultats && onglet === 'videos' && sectionVideos(resultats.videos)}
          {!chargement && resultats && onglet === 'livres' && sectionLivres(resultats.livres)}
          {!chargement && resultats && onglet === 'images' && sectionImages(resultats.images)}
        </>
      ) : (
        <div className="ap-block">
          <div className="ap-block-head">
            <h2>Cours en vidéo</h2>
          </div>
          {coursErreur && <div className="ap-error">{coursErreur}</div>}
          {cours === null && <p className="ap-state">Chargement des cours...</p>}
          <div className="ap-grid ap-grid-videos">
            {cours
              ?.filter((c) => c.video)
              .map((c) => (
                <VideoCard
                  key={`${c.titre}-${c.niveau}`}
                  video={c.video as Video}
                  badge={c.niveau}
                  titre={`${c.titre} · ${c.niveau}`}
                  onOpen={setLecteur}
                />
              ))}
          </div>
        </div>
      )}

      {lecteur && (
        <div className="ap-modal" role="dialog" aria-modal="true" aria-label={lecteur.titre} onClick={() => setLecteur(null)}>
          <div className="ap-modal-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ap-modal-close" onClick={() => setLecteur(null)} aria-label="Fermer">
              ✕
            </button>
            <div className="ap-player">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(lecteur.id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1&hl=fr`}
                title={lecteur.titre}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <div className="ap-modal-info">
              <b>{lecteur.titre}</b>
              <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(lecteur.id)}`} target="_blank" rel="noopener noreferrer">
                Problème de lecture ? Ouvrir sur YouTube ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {photo && (
        <div className="ap-modal" role="dialog" aria-modal="true" aria-label={photo.titre} onClick={() => setPhoto(null)}>
          <div className="ap-modal-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ap-modal-close" onClick={() => setPhoto(null)} aria-label="Fermer">
              ✕
            </button>
            <img className="ap-photo" src={photo.miniature} alt={photo.titre} />
            <div className="ap-modal-info">
              <b>{photo.titre}</b>
              {photo.auteur && <small>{photo.auteur}</small>}
              <a href={photo.lien} target="_blank" rel="noopener noreferrer">
                Source : Wikimedia Commons ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}