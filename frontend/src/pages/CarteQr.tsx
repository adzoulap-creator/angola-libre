import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import QRCode from 'qrcode'
import api from '../api/client'
import './Install.css'

export default function CarteQr() {
  const navigate = useNavigate()
  const [qr, setQr] = useState('')
  const [error, setError] = useState('')
  const origin = window.location.origin
  const host = window.location.hostname
  const isLocal = host === 'localhost' || host === '127.0.0.1'

  useEffect(() => {
    api
      .get<{ cle: string }>('/auth/acces-cle')
      .then(async ({ data }) => {
        const link = `${window.location.origin}/?k=${encodeURIComponent(data.cle)}`
        setQr(
          await QRCode.toDataURL(link, {
            width: 1024,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark: '#071a4d', light: '#ffffff' },
          }),
        )
      })
      .catch((e: unknown) => {
        if (axios.isAxiosError(e) && e.response?.status === 503) {
          setError("La clé d'accès n'est pas configurée sur le serveur (variable ACCES_KEY).")
        } else if (axios.isAxiosError(e) && !e.response) {
          setError('Serveur injoignable.')
        } else {
          setError('Impossible de générer le QR code.')
        }
      })
  }, [])

  return (
    <div className="ins">
      <div className="ins-orb ins-orb-a" />
      <div className="ins-orb ins-orb-b" />

      <header className="ins-top">
        <button className="ins-back" onClick={() => navigate('/tableau-de-bord')}>
          ← Tableau de bord
        </button>
      </header>

      <main className="ins-main ins-main-one">
        <section className="ins-card ins-qr">
          <h2>QR code des cartes scolaires</h2>
          <p className="ins-sub">
            Ce QR code est le même pour toutes les cartes. Imprimez-le au dos de chaque carte : en le
            scannant, l'élève ouvre l'application.
          </p>

          <div className="ins-qr-box">{qr ? <img src={qr} alt="QR code des cartes scolaires" /> : null}</div>
          <p className="ins-url">{origin}</p>

          {qr && (
            <a className="ins-primary ins-download" href={qr} download="qr-carte-angola-libre.png">
              ⬇ Télécharger le QR code
            </a>
          )}

          {error && <div className="ins-status ins-warn">{error}</div>}

          {isLocal && (
            <div className="ins-status ins-warn">
              Ce QR code pointe vers « {host} » : il ne fonctionnera pas sur les téléphones. Ouvrez
              cette page depuis l'adresse en ligne du site pour générer le bon QR code.
            </div>
          )}

          <div className="ins-status ins-ok">
            Le lien contenu dans ce QR code est secret. Ne le publiez pas sur les réseaux sociaux.
          </div>
        </section>
      </main>
    </div>
  )
}
