import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { cycles } from '../cycles'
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
  const [ouvert, setOuvert] = useState<string>(slugActuel)

  useEffect(() => {
    if (open) setOuvert(slugActuel)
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
              <span className="mm-brand">Angola Libre</span>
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

              <p className="mm-section">Cycles</p>
              {cycles.map((c) => {
                const deplie = ouvert === c.slug
                return (
                  <div key={c.code} className="mm-group">
                    <button
                      type="button"
                      className={`mm-item mm-toggle${slugActuel === c.slug ? ' is-current-soft' : ''}`}
                      aria-expanded={deplie}
                      onClick={() => setOuvert(deplie ? '' : c.slug)}
                    >
                      {c.nom}
                      <i className={`mm-chevron${deplie ? ' is-up' : ''}`} aria-hidden="true" />
                    </button>
                    {deplie && (
                      <div className="mm-sub">
                        <button
                          type="button"
                          className={`mm-subitem${slugActuel === c.slug && vueActuelle === 'apprentissage' ? ' is-current' : ''}`}
                          onClick={() => go(`/cycle/${c.slug}?vue=apprentissage`)}
                        >
                          Apprentissage
                        </button>
                        <button
                          type="button"
                          className={`mm-subitem${slugActuel === c.slug && vueActuelle === 'publications' ? ' is-current' : ''}`}
                          onClick={() => go(`/cycle/${c.slug}?vue=publications`)}
                        >
                          Publications
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}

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
              <p className="mm-foot">Complexe scolaire Angola Libre</p>
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </>
  )
}
