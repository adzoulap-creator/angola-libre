import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/client'
import { FluxVideos, type Illustration, type Livre, type PageVideos, type Video } from './ApprentissageParts'
import Contenu from './Contenu'
import type { CycleCode } from '../cycles'
import './Apprentissage.css'

function Similaires({ video, onOpen }: { video: Video; onOpen: (v: Video) => void }) {
  const charger = useCallback(
    (page?: string) =>
      api
        .get<PageVideos>('/apprentissage/similaires', { params: { titre: video.titre, exclure: video.id, page } })
        .then((r) => r.data),
    [video.id, video.titre],
  )
  return <FluxVideos key={video.id} charger={charger} onOpen={onOpen} />
}

export default function Apprentissage({ cycle }: { cycle: CycleCode }) {
  const [mode, setMode] = useState<'cours' | 'examen'>('cours')
  const [lecteur, setLecteur] = useState<Video | null>(null)
  const [lecture, setLecture] = useState<Livre | null>(null)
  const [photo, setPhoto] = useState<Illustration | null>(null)
  const boite = useRef<HTMLDivElement>(null)
  const playerRef = useRef<HTMLDivElement>(null)
  const [paysage, setPaysage] = useState(false)

  const agrandir = async () => {
    if (!playerRef.current) return

    if (!document.fullscreenElement) {
      await playerRef.current.requestFullscreen()
    } else {
      await document.exitFullscreen()
    }
  }

  const tourner = async () => {
    try {
      if (!paysage) {
        await screen.orientation.lock('landscape')
      } else {
        screen.orientation.unlock()
      }
      setPaysage(!paysage)
    } catch {
      alert("La rotation n'est pas prise en charge par ce navigateur.")
    }
  }

  const examen = cycle === 'LYCEE' ? 'BAC' : cycle === 'COLLEGE' ? 'BEPC' : undefined

  useEffect(() => {
    setMode('cours')
  }, [cycle])

  const ouvrir = useCallback((v: Video) => {
    setLecteur(v)
    boite.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    if (!lecteur && !photo && !lecture) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLecteur(null)
        setPhoto(null)
        setLecture(null)
      }
    }
    const precedent = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = precedent
      window.removeEventListener('keydown', onKey)
    }
  }, [lecteur, photo, lecture])

  return (
    <section className="ap">
      <div className="ap-hero">
        <span className="ap-hero-kicker">Apprentissage</span>
        <h2>L'école continue à tout moment</h2>
        <p>Cours en vidéo, documents et images, sans quitter l'application.</p>
      </div>

      {examen && (
        <div className="ap-mode" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'cours'}
            className={`ap-mode-btn${mode === 'cours' ? ' is-active' : ''}`}
            onClick={() => setMode('cours')}
          >
            Cours
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'examen'}
            className={`ap-mode-btn${mode === 'examen' ? ' is-active' : ''}`}
            onClick={() => setMode('examen')}
          >
            Examens {examen}
          </button>
        </div>
      )}

      <Contenu
        key={`${mode}|${cycle}`}
        mode={mode}
        cycle={cycle}
        examen={mode === 'examen' ? examen : undefined}
        onOpenVideo={ouvrir}
        onRead={setLecture}
        onPhoto={setPhoto}
      />

      {lecteur && (
        <div className="ap-modal" role="dialog" aria-modal="true" aria-label={lecteur.titre} onClick={() => setLecteur(null)}>
          <div className="ap-modal-box" ref={boite} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ap-modal-close" onClick={() => setLecteur(null)} aria-label="Fermer">
              ✕
            </button>
           <div className="ap-player" ref={playerRef}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(lecteur.id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1&hl=fr`}
                title={lecteur.titre}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />

              <div className="ap-player-actions">
                <button type="button" onClick={agrandir} title="Plein écran">
                  ⛶
                </button>

                <button type="button" onClick={tourner} title="Rotation">
                  ↻
                </button>
              </div>

            </div>
            <div className="ap-modal-info">
              <b>{lecteur.titre}</b>
              <small>{lecteur.chaine}</small>
            </div>
            <div className="ap-similar">
              <h3>Vidéos similaires</h3>
              <Similaires video={lecteur} onOpen={ouvrir} />
            </div>
          </div>
        </div>
      )}

      {lecture && /^https:\/\/(books\.google\.com|archive\.org)\//.test(lecture.lecteur) && (
        <div className="ap-modal" role="dialog" aria-modal="true" aria-label={lecture.titre} onClick={() => setLecture(null)}>
          <div className="ap-modal-box ap-modal-doc" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ap-modal-close" onClick={() => setLecture(null)} aria-label="Fermer">
              ✕
            </button>
            <div className="ap-doc">
              <iframe
                src={lecture.lecteur}
                title={lecture.titre}
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                allowFullScreen
              />
            </div>
            <div className="ap-modal-info">
              <b>{lecture.titre}</b>
              {lecture.auteurs && <small>{lecture.auteurs}</small>}
              <small>Source : {lecture.source}</small>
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
              {photo.auteur && <small>Auteur : {photo.auteur}</small>}
              <small>Source : Wikimedia Commons</small>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
