import { useEffect, useRef, useState } from 'react'

type Joueur = {
  playVideo: () => void
  pauseVideo: () => void
  seekTo: (s: number, a: boolean) => void
  getCurrentTime: () => number
  getDuration: () => number
  destroy: () => void
}

type Evenement = { data: number }

type ApiYT = {
  Player: new (
    el: HTMLElement,
    opts: {
      width: string
      height: string
      videoId: string
      host: string
      playerVars: Record<string, string | number>
      events: { onReady: () => void; onStateChange: (e: Evenement) => void }
    },
  ) => Joueur
}

declare global {
  interface Window {
    YT?: ApiYT
    onYouTubeIframeAPIReady?: () => void
  }
}

let chargement: Promise<ApiYT> | null = null

function chargerApi(): Promise<ApiYT> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!chargement) {
    chargement = new Promise<ApiYT>((ok, ko) => {
      const avant = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        avant?.()
        if (window.YT) ok(window.YT)
        else ko(new Error('yt'))
      }
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.onerror = () => {
        chargement = null
        ko(new Error('yt'))
      }
      document.head.appendChild(s)
    })
  }
  return chargement
}

const heure = (t: number) => {
  const s = Math.max(0, Math.floor(t))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export default function LecteurYT({ id, titre, vignette }: { id: string; titre: string; vignette?: string }) {
  const cadre = useRef<HTMLDivElement>(null)
  const joueur = useRef<Joueur | null>(null)
  const [pret, setPret] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [temps, setTemps] = useState(0)
  const [duree, setDuree] = useState(0)
  const [secours, setSecours] = useState(false)

  useEffect(() => {
    let vivant = true
    const hote = document.createElement('div')
    cadre.current?.appendChild(hote)
    chargerApi()
      .then((YT) => {
        if (!vivant) return
        joueur.current = new YT.Player(hote, {
          width: '100%',
          height: '100%',
          videoId: id,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0,
            playsinline: 1,
            modestbranding: 1,
            hl: 'fr',
            cc_load_policy: 0,
            iv_load_policy: 3,
            disablekb: 1,
            fs: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => vivant && setPret(true),
            onStateChange: (e) => vivant && setEnCours(e.data === 1 || e.data === 3),
          },
        })
      })
      .catch(() => vivant && setSecours(true))
    return () => {
      vivant = false
      try {
        joueur.current?.destroy()
      } catch {
        joueur.current = null
      }
      joueur.current = null
      hote.remove()
    }
  }, [id])

  useEffect(() => {
    if (!pret) return
    const t = window.setInterval(() => {
      const j = joueur.current
      if (!j) return
      try {
        setTemps(j.getCurrentTime() || 0)
        setDuree(j.getDuration() || 0)
      } catch {
        return
      }
    }, 500)
    return () => window.clearInterval(t)
  }, [pret])

  const basculer = () => {
    const j = joueur.current
    if (!j) return
    if (enCours) j.pauseVideo()
    else j.playVideo()
  }

  const aller = (v: number) => {
    setTemps(v)
    joueur.current?.seekTo(v, true)
  }

  if (secours) {
    return (
      <div className="yt">
        <iframe
          className="yt-secours"
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1&cc_load_policy=0&hl=fr`}
          title={titre}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    )
  }

  return (
    <div className="yt">
      <div className="yt-frame">
        <div className="yt-hote" ref={cadre} />
        {enCours && temps < 5 && <div className="yt-masque" />}
        {enCours ? (
          <button type="button" className="yt-bouclier" onClick={basculer} aria-label="Pause" />
        ) : (
          <button type="button" className="yt-affiche" onClick={basculer} disabled={!pret} aria-label="Lecture">
            {vignette && <img src={vignette} alt="" />}
            <span className="yt-gros">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5l11 7-11 7z" fill="currentColor" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <div className="yt-ctrl">
        <button type="button" className="yt-play" onClick={basculer} disabled={!pret} aria-label={enCours ? 'Pause' : 'Lecture'}>
          {enCours ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5l11 7-11 7z" fill="currentColor" />
            </svg>
          )}
        </button>
        <input
          className="yt-seek"
          type="range"
          min={0}
          max={Math.max(duree, 1)}
          step={1}
          value={Math.min(temps, Math.max(duree, 1))}
          onChange={(e) => aller(Number(e.target.value))}
          disabled={!pret || !duree}
          aria-label="Position dans la vidéo"
        />
        <span className="yt-time">
          {heure(temps)} / {heure(duree)}
        </span>
      </div>
    </div>
  )
}
