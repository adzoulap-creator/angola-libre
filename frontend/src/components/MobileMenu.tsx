import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { cycles } from '../cycles'
import { etablissement } from '../etablissement'
import './MobileMenu.css'

interface Props {
  role: string
  onLogout: () => void
  variant?: 'light' | 'dark'
}

const roleLabels: Record<string, string> = {
  ADMIN: 'Administration',
  PROFESSEUR: 'Professeur',
  PARENT: 'Parents',
  ELEVE: 'Élève',
}

export default function MobileMenu({ role, onLogout, variant = 'light' }: Props) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const isStaff = role === 'ADMIN' || role === 'PROFESSEUR'
  const isAdmin = role === 'ADMIN'

  const slugActuel = location.pathname.startsWith('/cycle/') ? location.pathname.split('/')[2] : ''
  const vueActuelle = new URLSearchParams(location.search).get('vue') === 'publications' ? 'publications' : 'apprentissage'
  const [cyclesOuverts, setCyclesOuverts] = useState(!!slugActuel)
  const [choisi, setChoisi] = useState<string>(slugActuel)

  useEffect(() => {
    if (open) {
      setCyclesOuverts(!!slugActuel)
      setChoisi(slugActuel)
    }
  }, [open, slugActuel])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const go = (path: string) => {
    setOpen(false)
    navigate(path)
  }

  const logout = () => {
    setOpen(false)
    onLogout()
  }

  const page = (path: string) => location.pathname === path
  const cycleUnique = cycles.length === 1 ? cycles[0] : null
  const vuesCycleUnique = [
    { cle: 'apprentissage', nom: 'Apprentissage' },
    { cle: 'publications', nom: 'Publications' },
  ]

  return (
    <>
      <button
        type="button"
        className={`mm-burger mm-${variant}`}
        aria-label="Ouvrir le menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span />
        <span />
        <span />
      </button>

      {createPortal(
        <div className={`mm-root${open ? ' is-open' : ''}`} aria-hidden={!open}>
          <div className="mm-backdrop" onClick={() => setOpen(false)} />
          <aside className="mm-panel" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="mm-head">
              <span className="mm-brand">{etablissement.nom}</span>
              <button type="button" className="mm-close" aria-label="Fermer le menu" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>

            {role && <span className="mm-role">{roleLabels[role] ?? role}</span>}

            <nav className="mm-scroll">
              <button
                type="button"
                className={`mm-item${page('/tableau-de-bord') ? ' is-current' : ''}`}
                onClick={() => go('/tableau-de-bord')}
              >
                Tableau de bord
              </button>

              {cycleUnique &&
                vuesCycleUnique.map((v) => (
                  <button
                    key={v.cle}
                    type="button"
                    className={`mm-item${slugActuel === cycleUnique.slug && vueActuelle === v.cle ? ' is-current' : ''}`}
                    onClick={() => go(`/cycle/${cycleUnique.slug}?vue=${v.cle}`)}
                  >
                    {v.nom}
                  </button>
                ))}

              {!cycleUnique && (
                <button
                  type="button"
                  className={`mm-item mm-toggle${slugActuel ? ' is-current-soft' : ''}`}
                  aria-expanded={cyclesOuverts}
                  onClick={() => setCyclesOuverts((v) => !v)}
                >
                  Cycles
                  <i className={`mm-chevron${cyclesOuverts ? ' is-up' : ''}`} aria-hidden="true" />
                </button>
              )}

              {!cycleUnique && cyclesOuverts && (
                <div className="mm-cycles">
                  {cycles.map((c) => {
                    const selection = choisi === c.slug
                    return (
                      <div key={c.code} className="mm-cycle-block">
                        <button
                          type="button"
                          className={`mm-cycle${selection ? ' is-selected' : ''}`}
                          aria-pressed={selection}
                          onClick={() => setChoisi(selection ? '' : c.slug)}
                        >
                          <i className="mm-dot" aria-hidden="true" />
                          {c.nom}
                        </button>
                        {selection && (
                          <div className="mm-tabs" role="tablist">
                            <button
                              type="button"
                              role="tab"
                              aria-selected={slugActuel === c.slug && vueActuelle === 'apprentissage'}
                              className={`mm-tab${slugActuel === c.slug && vueActuelle === 'apprentissage' ? ' is-current' : ''}`}
                              onClick={() => go(`/cycle/${c.slug}?vue=apprentissage`)}
                            >
                              Apprentissage
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={slugActuel === c.slug && vueActuelle === 'publications'}
                              className={`mm-tab${slugActuel === c.slug && vueActuelle === 'publications' ? ' is-current' : ''}`}
                              onClick={() => go(`/cycle/${c.slug}?vue=publications`)}
                            >
                              Publications
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {isStaff && <p className="mm-section">Gestion</p>}
              {isStaff && (
                <button
                  type="button"
                  className={`mm-item${page('/membres') ? ' is-current' : ''}`}
                  onClick={() => go('/membres')}
                >
                  Membres
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  className={`mm-item${page('/classes') ? ' is-current' : ''}`}
                  onClick={() => go('/classes')}
                >
                  Classes
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  className={`mm-item${page('/qr-carte') ? ' is-current' : ''}`}
                  onClick={() => go('/qr-carte')}
                >
                  QR des cartes
                </button>
              )}
            </nav>

            <div className="mm-bottom">
              <button type="button" className="mm-item mm-logout" onClick={logout}>
                Déconnexion
              </button>
              <p className="mm-foot">{etablissement.nomComplet}</p>
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </>
  )
}