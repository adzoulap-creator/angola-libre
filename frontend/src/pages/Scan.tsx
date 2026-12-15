import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useLocation } from 'react-router-dom'
import jsQR from 'jsqr'
import { extractKey, unlock, verifyKey } from '../access'
import InstallFab from '../components/InstallFab'
import FondMarbre from '../components/FondMarbre'
import { etablissement } from '../etablissement'
import './Scan.css'
import './ScanMarbre.css'

type Status = 'idle' | 'camera' | 'checking' | 'invalid' | 'network' | 'denied' | 'unsupported'

interface Props {
  onUnlocked: () => void
}

export default function Scan({ onUnlocked }: Props) {
  const location = useLocation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const unlockedRef = useRef(onUnlocked)
  const autoRef = useRef(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [lastKey, setLastKey] = useState<string | null>(null)
  const [hint, setHint] = useState('')

  useEffect(() => {
    unlockedRef.current = onUnlocked
  })

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  const check = useCallback(
    async (key: string) => {
      stopCamera()
      setLastKey(key)
      setStatus('checking')
      const result = await verifyKey(key)
      if (result === 'ok') {
        unlock()
        unlockedRef.current()
      } else {
        setStatus(result === 'invalid' ? 'invalid' : 'network')
      }
    },
    [stopCamera],
  )

  useEffect(() => {
    if (autoRef.current) return
    autoRef.current = true
    const key = new URLSearchParams(location.search).get('k')
    if (key) check(key)
  }, [location.search, check])

  useEffect(() => stopCamera, [stopCamera])

  const startCamera = async () => {
    setHint('')
    setLastKey(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported')
      return
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      setStatus('camera')
    } catch {
      setStatus('denied')
    }
  }

  useEffect(() => {
    if (status !== 'camera') return
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) return
    video.srcObject = stream
    video.play().catch(() => undefined)

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    let stopped = false
    let raf = 0
    let last = 0

    const tick = (time: number) => {
      if (stopped || !context) return
      if (time - last > 90 && video.readyState >= 2 && video.videoWidth > 0) {
        last = time
        const scale = Math.min(1, 640 / video.videoWidth)
        canvas.width = Math.round(video.videoWidth * scale)
        canvas.height = Math.round(video.videoHeight * scale)
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        const image = context.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })
        if (code) {
          const key = extractKey(code.data)
          if (key) {
            check(key)
            return
          }
          setHint("Ce QR code n'est pas celui de la carte scolaire.")
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
    }
  }, [status, check])

  const importImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setHint('')
    setLastKey(null)
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('canvas')
      let found: string | null = null
      let readable = false
      for (const largest of [1000, 1600, 500]) {
        const scale = Math.min(1, largest / Math.max(bitmap.width, bitmap.height))
        canvas.width = Math.max(1, Math.round(bitmap.width * scale))
        canvas.height = Math.max(1, Math.round(bitmap.height * scale))
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        const data = context.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(data.data, data.width, data.height, { inversionAttempts: 'attemptBoth' })
        if (code) {
          readable = true
          found = extractKey(code.data)
          break
        }
      }
      bitmap.close()
      if (found) {
        check(found)
      } else {
        setStatus('idle')
        setHint(
          readable
            ? "Ce QR code n'est pas celui de la carte scolaire."
            : "Aucun QR code lisible dans cette image. Choisissez une photo nette de la carte.",
        )
      }
    } catch {
      setStatus('idle')
      setHint("Cette image ne peut pas être lue. Essayez une autre photo (JPG ou PNG).")
    }
  }

  const cancel = () => {
    stopCamera()
    setHint('')
    setStatus('idle')
  }

  const retry = () => {
    if (lastKey) check(lastKey)
    else startCamera()
  }

  return (
    <div className="sc sc-split">
      <FondMarbre />

      <main className="sc-main">
        <section className="sc-card">
          <img className="sc-icon" src="/icons/icon-192.png" alt={etablissement.nom} />
          <h1>Scannez votre carte</h1>
          <p className="sc-sub">
            Scannez le QR code situé au dos de votre carte scolaire pour accéder à la plateforme.
          </p>

          {status === 'camera' && (
            <>
              <div className="sc-view">
                <video ref={videoRef} playsInline muted />
                <span className="sc-frame" />
                <span className="sc-line" />
              </div>
              <p className="sc-help">{hint || 'Placez le QR code dans le cadre.'}</p>
              <button className="sc-ghost" onClick={cancel}>
                Annuler
              </button>
            </>
          )}

          {status === 'checking' && (
            <div className="sc-status sc-wait" role="status">
              <span className="sc-spin" />
              <div>
                Vérification en cours…
                <small>Le serveur peut mettre jusqu'à une minute à se réveiller.</small>
              </div>
            </div>
          )}

          {status === 'invalid' && (
            <>
              <div className="sc-status sc-error" role="alert">
                QR code invalide. Scannez le QR code situé au dos de votre carte scolaire.
              </div>
              <button className="sc-primary" onClick={startCamera}>
                Scanner à nouveau
              </button>
            </>
          )}

          {status === 'network' && (
            <>
              <div className="sc-status sc-error" role="alert">
                Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.
              </div>
              <button className="sc-primary" onClick={retry}>
                Réessayer
              </button>
            </>
          )}

          {status === 'denied' && (
            <>
              <div className="sc-status sc-error" role="alert">
                L'accès à la caméra est refusé. Autorisez-le dans votre navigateur, ou scannez le QR
                code avec l'appareil photo de votre téléphone.
              </div>
              <button className="sc-primary" onClick={startCamera}>
                Réessayer
              </button>
            </>
          )}

          {status === 'unsupported' && (
            <div className="sc-status sc-error" role="alert">
              La caméra n'est pas disponible dans ce navigateur. Scannez le QR code avec l'appareil
              photo de votre téléphone.
            </div>
          )}

          {status === 'idle' && (
            <>
              <button className="sc-primary" onClick={startCamera}>
                Scanner le QR code
              </button>
              <p className="sc-help">
                Vous pouvez aussi utiliser l'appareil photo de votre téléphone : l'application
                s'ouvre toute seule.
              </p>
            </>
          )}


          {status !== 'camera' && status !== 'checking' && (
            <>
              {status === 'idle' && hint && (
                <div className="sc-status sc-error" role="alert">
                  {hint}
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/*" onChange={importImage} hidden />
              <button type="button" className="sc-link" onClick={() => fileRef.current?.click()}>
                Importer une photo du QR code
              </button>
            </>
          )}
        </section>
      </main>
      {status !== 'camera' && status !== 'checking' && <InstallFab />}
    </div>
  )
}
