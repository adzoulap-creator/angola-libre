import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { cycleByCode } from '../cycles'
import './MobileMenu.css'

type Page = 'dashboard' | 'apprentissage' | 'classes' | 'qr' | 'membres'

interface Props {
  current: Page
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

const allItems: { key: Page; label: string; icon: string; path: string; admin?: boolean; staff?: boolean }[] = [
  { key: 'dashboard', label: 'Tableau de bord', icon: '📊', path: '/tableau-de-bord' },
  { key: 'apprentissage', label: 'Apprentissage', icon: '📚', path: '/apprentissage' },
  { key: 'membres', label: 'Membres', icon: '👥', path: '/membres', staff: true },
  { key: 'classes', label: 'Classes', icon: '🏫', path: '/classes', admin: true },
  { key: 'qr', label: 'QR des cartes', icon: '🔳', path: '/qr-carte', admin: true },
]

export default function MobileMenu({ current, role, onLogout, variant = 'light' }: Props) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const items = allItems.filter(
    (item) => (!item.admin || role === 'ADMIN') && (!item.staff || role === 'ADMIN' || role === 'PROFESSEUR'),
  )

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onResize = () => {
      if (window.innerWidth >= 600) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const go = (path: string) => {
    setOpen(false)
    navigate(path === '/apprentissage' ? `/cycle/${cycleByCode(localStorage.getItem('cycle'))?.slug ?? 'lycee'}` : path)
  }

  const logout = () => {
    setOpen(false)
    onLogout()
  }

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
              <span className="mm-brand">🎓 Angola Libre</span>
              <button type="button" className="mm-close" aria-label="Fermer le menu" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>

            {role && <span className="mm-role">{roleLabels[role] ?? role}</span>}

            <ul className="mm-list">
              {items.map((item, i) => (
                <li key={item.key}>
                  <button
                    type="button"
                    className={`mm-item${item.key === current ? ' is-current' : ''}`}
                    style={{ ['--i' as string]: i }}
                    onClick={() => go(item.path)}
                  >
                    <span className="mm-icon">{item.icon}</span>
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>

            <div className="mm-bottom">
              <button
                type="button"
                className="mm-item mm-logout"
                style={{ ['--i' as string]: items.length }}
                onClick={logout}
              >
                <span className="mm-icon">🚪</span>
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
