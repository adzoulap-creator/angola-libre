import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { etablissement } from '../etablissement'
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
  const [alreadyInstalled, setAlreadyInstalled] = useState(false)
  const platform = detectPlatform()
  const host = window.location.hostname
  const isLocal = host === 'localhost' || host === '127.0.0.1'
  const canPrompt = getDeferredPrompt() !== null
  const justInstalled = wasInstalled()

  useEffect(() => {
    if (isStandalone()) navigate('/', { replace: true })
  }, [navigate])

  useEffect(() => onPwaChange(() => setTick((t) => t + 1)), [])

  useEffect(() => {
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> }
    nav
      .getInstalledRelatedApps?.()
      .then((apps) => setAlreadyInstalled(apps.length > 0))
      .catch(() => undefined)
  }, [])

  const done = justInstalled || alreadyInstalled

  return (
    <div className="ins">
      <div className="ins-orb ins-orb-a" />
      <div className="ins-orb ins-orb-b" />

      <header className="ins-top">
        <button className="ins-back" onClick={() => navigate('/')}>
          ← Retour
        </button>
      </header>

      <main className="ins-main ins-main-one">
        <section className="ins-card">
          <img className="ins-icon" src="/icons/icon-192.png" alt={etablissement.nom} />
          <h1>{etablissement.nom}</h1>
          <p className="ins-sub">Application de gestion scolaire</p>

          {done ? (
            <div className="ins-status ins-ok">
              ✅ L'application est installée. Ouvrez-la depuis l'icône « {etablissement.nom} » de votre écran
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

          {!isLocal && !window.isSecureContext && (
            <div className="ins-status ins-warn">
              Cette adresse n'est pas en HTTPS : l'installation de l'application est impossible.
            </div>
          )}

          <button className="ins-ghost" onClick={() => navigate('/')}>
            Retour
          </button>
        </section>
      </main>
    </div>
  )
}
