import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import {
  detectPlatform,
  getDeferredPrompt,
  isStandalone,
  onPwaChange,
  promptInstall,
  wasInstalled,
} from '../pwa'
import './Install.css'

export default function Install() {
  const navigate = useNavigate()
  const [, setTick] = useState(0)
  const [qr, setQr] = useState('')
  const [alreadyInstalled, setAlreadyInstalled] = useState(false)
  const platform = detectPlatform()
  const host = window.location.hostname
  const isLocal = host === 'localhost' || host === '127.0.0.1'
  const url = `${window.location.origin}/installer`
  const canPrompt = getDeferredPrompt() !== null
  const justInstalled = wasInstalled()

  useEffect(() => {
    if (isStandalone()) navigate('/tableau-de-bord', { replace: true })
  }, [navigate])

  useEffect(() => onPwaChange(() => setTick((t) => t + 1)), [])

  useEffect(() => {
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> }
    nav
      .getInstalledRelatedApps?.()
      .then((apps) => setAlreadyInstalled(apps.length > 0))
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    QRCode.toDataURL(url, {
      width: 1024,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#071a4d', light: '#ffffff' },
    })
      .then(setQr)
      .catch(() => setQr(''))
  }, [url])

  const done = justInstalled || alreadyInstalled

  return (
    <div className="ins">
      <div className="ins-orb ins-orb-a" />
      <div className="ins-orb ins-orb-b" />

      <header className="ins-top">
        <button className="ins-back" onClick={() => navigate('/')}>
          ← Accueil
        </button>
      </header>

      <main className="ins-main">
        <section className="ins-card">
          <img className="ins-icon" src="/icons/icon-192.png" alt="Angola Libre" />
          <h1>Angola Libre</h1>
          <p className="ins-sub">Application de gestion scolaire</p>

          {done ? (
            <div className="ins-status ins-ok">
              ✅ L'application est installée. Ouvrez-la depuis l'icône « Angola Libre » de votre écran
              d'accueil.
            </div>
          ) : canPrompt ? (
            <button className="ins-primary" onClick={() => promptInstall()}>
              📲 Installer l'application
            </button>
          ) : platform === 'ios' ? (
            <ol className="ins-steps">
              <li>
                Ouvrez cette page dans <b>Safari</b>.
              </li>
              <li>
                Touchez le bouton <b>Partager</b> (le carré avec la flèche).
              </li>
              <li>
                Choisissez <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>.
              </li>
            </ol>
          ) : (
            <ol className="ins-steps">
              <li>
                Ouvrez le menu de votre navigateur (<b>⋮</b>).
              </li>
              <li>
                Choisissez <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.
              </li>
            </ol>
          )}

          <button className="ins-ghost" onClick={() => navigate('/')}>
            Continuer dans le navigateur
          </button>
        </section>

        <section className="ins-card ins-qr">
          <h2>Scannez pour ouvrir l'application</h2>
          <p className="ins-sub">
            Pointez l'appareil photo de votre téléphone vers ce code. Si l'application est déjà
            installée, elle s'ouvre. Sinon, vous pourrez l'installer.
          </p>
          <div className="ins-qr-box">{qr ? <img src={qr} alt="QR code de l'application" /> : null}</div>
          <p className="ins-url">{url}</p>
          {qr && (
            <a className="ins-ghost ins-download" href={qr} download="angola-libre-qr.png">
              ⬇ Télécharger le QR code
            </a>
          )}
          {isLocal && (
            <div className="ins-status ins-warn">
              Vous êtes sur « {host} » : un autre téléphone ne pourra pas ouvrir ce code. Il faut une
              adresse publique en HTTPS (mise en ligne de l'application).
            </div>
          )}
          {!isLocal && !window.isSecureContext && (
            <div className="ins-status ins-warn">
              Cette adresse n'est pas en HTTPS : l'installation de l'application est impossible.
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
