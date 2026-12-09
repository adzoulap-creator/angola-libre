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

  const natif = useRef(false)

  const verrou = () => screen.orientation as unknown as { lock?: (o: string) => Promise<void>; unlock?: () => void }

  const agrandir = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await playerRef.current?.requestFullscreen()
    } catch {
      return
    }
  }

  const quitterPaysage = useCallback(() => {
    natif.current = false
    try {
      verrou().unlock?.()
    } catch {
      natif.current = false
    }
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    setPaysage(false)
  }, [])

  const tourner = async () => {
    if (paysage) {
      quitterPaysage()
      return
    }
    setPaysage(true)
    try {
      if (playerRef.current && document.fullscreenEnabled && !document.fullscreenElement) {
        await playerRef.current.requestFullscreen()
        natif.current = true
      }
    } catch {
      natif.current = false
    }
    try {
      const o = verrou()
      if (!o.lock) throw new Error('lock')
      await o.lock('landscape')
    } catch {
      if (natif.current && document.fullscreenElement) {
        natif.current = false
        await document.exitFullscreen().catch(() => undefined)
      }
    }
  }

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && natif.current) quitterPaysage()
    }
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [quitterPaysage])

  useEffect(() => {
    if (!lecteur) quitterPaysage()
  }, [lecteur, quitterPaysage])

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
        <div className="ap-modal ap-modal-video" role="dialog" aria-modal="true" aria-label={lecteur.titre}>
          <div className="ap-modal-box ap-box-video" ref={boite}>
            <div className="ap-stage">
              <div className="ap-vbar">
                <button type="button" className="ap-back" onClick={() => setLecteur(null)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Retour
                </button>
                <div className="ap-vbar-actions">
                  <button type="button" className="ap-act ap-act-rotate" onClick={tourner} aria-label="Pivoter la vidéo">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="3" y="7" width="13" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                      <path d="M19 6a5 5 0 0 1 2 4M21 10l-2.2-.4M21 10l.6-2.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button type="button" className="ap-act" onClick={agrandir} aria-label="Plein écran">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className={`ap-player${paysage ? ' is-land' : ''}`} ref={playerRef}>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(lecteur.id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1&hl=fr`}
                  title={lecteur.titre}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
                {paysage && (
                  <button type="button" className="ap-land-exit" onClick={quitterPaysage} aria-label="Revenir en vertical">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
            <div className="ap-modal-info ap-vinfo">
              <b>{lecteur.titre}</b>
              <small>{lecteur.chaine}</small>
            </div>
            <div className="ap-similar ap-vsimilar">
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
