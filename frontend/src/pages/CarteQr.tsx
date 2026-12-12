import { useEffect, useState } from 'react'
import axios from 'axios'
import QRCode from 'qrcode'
import api from '../api/client'
import TopBar from '../components/TopBar'
import './Install.css'
import { etablissement } from '../etablissement'
import { etiquetteQr } from '../etiquette'

function composer(adresse: string, etiquette: string, encre: string) {
  return new Promise<string>((ok, ko) => {
    const img = new Image()
    img.onload = () => {
      const bandeau = 190
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height + bandeau
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        ko(new Error('canvas'))
        return
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
      ctx.fillStyle = encre
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      let taille = 150
      ctx.font = `800 ${taille}px Arial, Helvetica, sans-serif`
      while (ctx.measureText(etiquette).width > canvas.width - 120 && taille > 40) {
        taille -= 6
        ctx.font = `800 ${taille}px Arial, Helvetica, sans-serif`
      }
      ctx.fillText(etiquette, canvas.width / 2, img.height + bandeau / 2 - 10)
      ok(canvas.toDataURL('image/png'))
    }
    img.onerror = () => ko(new Error('image'))
    img.src = adresse
  })
}

export default function CarteQr() {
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
        const brut = await QRCode.toDataURL(link, {
          width: 1024,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: etablissement.couleurs.encre, light: '#ffffff' },
        })
        setQr(await composer(brut, etiquetteQr, etablissement.couleurs.encre))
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

      <TopBar />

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
            <a className="ins-primary ins-download" href={qr} download={`qr-carte-${etiquetteQr.toLowerCase()}.png`}>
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
