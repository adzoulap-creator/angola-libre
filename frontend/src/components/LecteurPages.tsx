import { useEffect, useRef, useState } from 'react'
import { infosRessource, urlPage, type Ressource } from './bibliotheque'
import { usePaysage } from './usePaysage'
import './Lecteur.css'

const ZOOMS = [1, 1.5, 2, 3]

function Page({ ressource, numero, largeur }: { ressource: Ressource; numero: number; largeur: number }) {
  const [pret, setPret] = useState(false)
  const [erreur, setErreur] = useState(false)
  return (
    <div className={`lp-page${pret ? ' is-ready' : ''}`} data-page={numero}>
      {erreur ? (
        <p className="lp-page-err">Page {numero} indisponible</p>
      ) : (
        <img
          src={urlPage(ressource, numero, largeur)}
          alt={`Page ${numero}`}
          loading={numero <= 2 ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setPret(true)}
          onError={() => setErreur(true)}
        />
      )}
    </div>
  )
}

export default function LecteurPages({
  liste,
  index,
  onClose,
  onSupprime,
}: {
  liste: Ressource[]
  index: number
  onClose: () => void
  onSupprime: (r: Ressource) => Promise<void>
}) {
  const [courant, setCourant] = useState(index)
  const [zoom, setZoom] = useState(0)
  const [page, setPage] = useState(1)
  const [confirmer, setConfirmer] = useState(false)
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  const racine = useRef<HTMLDivElement>(null)
  const defile = useRef<HTMLDivElement>(null)
  const debut = useRef<number | null>(null)
  const { paysage, tourner, quitter, agrandir } = usePaysage(racine)

  const res = liste[courant] ?? liste[0]
  const estPdf = res.format === 'pdf'
  const facteur = ZOOMS[zoom]
  const largeur = facteur > 1.5 ? 2400 : 1400

  useEffect(() => {
    setPage(1)
    setZoom(0)
    setConfirmer(false)
    setErreur('')
    defile.current?.scrollTo({ top: 0, left: 0 })
  }, [courant])

  useEffect(() => {
    const zone = defile.current
    if (!zone || !estPdf) return
    const obs = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) {
          if (e.isIntersecting) setPage(Number((e.target as HTMLElement).dataset.page))
        }
      },
      { root: zone, rootMargin: '-45% 0px -45% 0px' },
    )
    zone.querySelectorAll('.lp-page').forEach((p) => obs.observe(p))
    return () => obs.disconnect()
  }, [res, estPdf, zoom])

  const aller = (pas: number) => {
    const suivant = courant + pas
    if (suivant >= 0 && suivant < liste.length) setCourant(suivant)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) onClose()
      if (!estPdf && e.key === 'ArrowRight') aller(1)
      if (!estPdf && e.key === 'ArrowLeft') aller(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const supprimer = async () => {
    setOccupe(true)
    setErreur('')
    try {
      await onSupprime(res)
    } catch {
      setErreur('Suppression impossible. Réessayez.')
      setOccupe(false)
      setConfirmer(false)
    }
  }

  return (
    <div
      className={`lp${paysage ? ' is-land' : ''}`}
      ref={racine}
      role="dialog"
      aria-modal="true"
      aria-label={res.titre}
      onTouchStart={(e) => {
        debut.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        if (estPdf || debut.current === null || facteur > 1) return
        const delta = e.changedTouches[0].clientX - debut.current
        debut.current = null
        if (Math.abs(delta) > 60) aller(delta < 0 ? 1 : -1)
      }}
    >
      <div className="lp-bar">
        <button type="button" className="lp-back" onClick={() => (paysage ? quitter() : onClose())}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Retour
        </button>
        <div className="lp-title">
          <b>{res.titre}</b>
          <small>
            {estPdf ? `Page ${page} / ${res.pages}` : liste.length > 1 ? `${courant + 1} / ${liste.length}` : infosRessource(res)}
          </small>
        </div>
        <div className="lp-actions">
          <button type="button" className="lp-act" onClick={() => setZoom((z) => Math.max(0, z - 1))} disabled={zoom === 0} aria-label="Réduire">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 12h12" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" className="lp-act" onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoom === ZOOMS.length - 1} aria-label="Agrandir">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 6v12M6 12h12" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" className="lp-act lp-act-rotate" onClick={() => void tourner()} aria-label="Pivoter">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="7" width="13" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M19 6a5 5 0 0 1 2 4M21 10l-2.2-.4M21 10l.6-2.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="lp-act" onClick={() => void agrandir()} aria-label="Plein écran">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {res.peutSupprimer && (
            <button type="button" className="lp-act lp-act-del" onClick={() => setConfirmer(true)} aria-label="Supprimer">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {confirmer && (
        <div className="lp-confirm" role="alertdialog">
          <span>Supprimer ce document pour tout le monde ?</span>
          <button type="button" className="lp-yes" onClick={() => void supprimer()} disabled={occupe}>
            {occupe ? 'Suppression...' : 'Oui, supprimer'}
          </button>
          <button type="button" onClick={() => setConfirmer(false)} disabled={occupe}>
            Annuler
          </button>
        </div>
      )}
      {erreur && <div className="lp-confirm lp-erreur">{erreur}</div>}

      <div className={`lp-scroll${estPdf ? '' : ' lp-single'}`} ref={defile}>
        <div className="lp-pages" style={{ ['--z' as string]: facteur }}>
          {estPdf ? (
            Array.from({ length: res.pages }, (_, i) => <Page key={`${res.id}-${i + 1}-${largeur}`} ressource={res} numero={i + 1} largeur={largeur} />)
          ) : (
            <Page key={`${res.id}-${largeur}`} ressource={res} numero={1} largeur={largeur} />
          )}
        </div>
        {!estPdf && liste.length > 1 && (
          <>
            <button type="button" className="lp-nav lp-prev" onClick={() => aller(-1)} disabled={courant === 0} aria-label="Précédent">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className="lp-nav lp-next" onClick={() => aller(1)} disabled={courant === liste.length - 1} aria-label="Suivant">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  )
}
