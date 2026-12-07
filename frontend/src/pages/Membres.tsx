import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import MobileMenu from '../components/MobileMenu'
import { cycleByCode } from '../cycles'
import './Dashboard.css'
import './Membres.css'

interface Membre {
  id: number
  nomUtilisateur: string
  role: string
  cycle: string | null
  creeLe: string
  derniereActivite: string | null
  enLigne: boolean
}

interface Reponse {
  total: number
  enLigne: number
  membres: Membre[]
}

const roleLabels: Record<string, string> = {
  ADMIN: 'Administration',
  PROFESSEUR: 'Professeur',
  PARENT: 'Parent',
  ELEVE: 'Élève',
}

const filtres: { cle: string; label: string }[] = [
  { cle: '', label: 'Tous' },
  { cle: 'ELEVE', label: 'Élèves' },
  { cle: 'PROFESSEUR', label: 'Professeurs' },
  { cle: 'PARENT', label: 'Parents' },
  { cle: 'ADMIN', label: 'Administration' },
]

const relatif = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

function vuIl(iso: string | null) {
  if (!iso) return 'Jamais connecté'
  const secondes = Math.round((new Date(iso).getTime() - Date.now()) / 1000)
  const abs = Math.abs(secondes)
  if (abs < 3600) return `Vu ${relatif.format(Math.round(secondes / 60), 'minute')}`
  if (abs < 86400) return `Vu ${relatif.format(Math.round(secondes / 3600), 'hour')}`
  if (abs < 86400 * 30) return `Vu ${relatif.format(Math.round(secondes / 86400), 'day')}`
  return `Vu le ${new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`
}

export default function Membres() {
  const navigate = useNavigate()
  const role = localStorage.getItem('role') ?? ''
  const [data, setData] = useState<Reponse | null>(null)
  const [erreur, setErreur] = useState('')
  const [filtre, setFiltre] = useState('')
  const [saisie, setSaisie] = useState('')

  const charger = useCallback(() => {
    api
      .get<Reponse>('/membres')
      .then(({ data: d }) => {
        setData(d)
        setErreur('')
      })
      .catch(() => setErreur('Impossible de charger la liste des membres.'))
  }, [])

  useEffect(() => {
    charger()
    const timer = window.setInterval(() => {
      if (!document.hidden) charger()
    }, 30000)
    return () => window.clearInterval(timer)
  }, [charger])

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('cycle')
    navigate('/')
  }

  const liste = useMemo(() => {
    const terme = saisie.trim().toLowerCase()
    return (data?.membres ?? []).filter(
      (m) => (!filtre || m.role === filtre) && (!terme || m.nomUtilisateur.toLowerCase().includes(terme)),
    )
  }, [data, filtre, saisie])

  return (
    <div className="db">
      <div className="db-orb db-orb-a" />
      <div className="db-orb db-orb-b" />

      <header className="db-nav">
        <div className="db-nav-top">
          <button className="db-brand" onClick={() => navigate('/')}>
            🎓 Angola Libre
          </button>
          <div className="db-nav-right">
            <span className="db-role">{roleLabels[role] ?? role}</span>
            <button className="db-logout" onClick={logout}>
              Déconnexion
            </button>
            <MobileMenu current="membres" role={role} onLogout={logout} variant="dark" />
          </div>
        </div>
        <nav className="db-tabs">
          <button className="db-tab" onClick={() => navigate('/tableau-de-bord')}>
            Tableau de bord
          </button>
          <button className="db-tab db-tab-active">Membres</button>
        </nav>
      </header>

      <main className="db-main mb-main">
        <h1 className="mb-title">Membres</h1>

        <div className="mb-stats">
          <div className="db-card mb-stat">
            <b>{data?.total ?? '–'}</b>
            <span>Comptes</span>
          </div>
          <div className="db-card mb-stat">
            <b className="mb-green">{data?.enLigne ?? '–'}</b>
            <span>En ligne</span>
          </div>
        </div>

        <div className="mb-chips" role="group" aria-label="Filtrer par type de compte">
          {filtres.map((f) => (
            <button
              key={f.cle}
              type="button"
              aria-pressed={filtre === f.cle}
              className={`mb-chip${filtre === f.cle ? ' is-active' : ''}`}
              onClick={() => setFiltre(f.cle)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <input
          className="mb-search"
          type="search"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder="Chercher un nom d'utilisateur"
          maxLength={30}
          aria-label="Chercher un membre"
        />

        {erreur && <div className="db-error">{erreur}</div>}
        {!data && !erreur && <p className="mb-state">Chargement...</p>}
        {data && liste.length === 0 && <div className="db-card mb-empty">Aucun membre trouvé.</div>}

        <ul className="mb-list">
          {liste.map((m) => (
            <li key={m.id} className="db-card mb-item">
              <span className="mb-avatar">
                {m.nomUtilisateur.charAt(0).toUpperCase()}
                <i className={`mb-dot${m.enLigne ? ' is-on' : ''}`} aria-label={m.enLigne ? 'En ligne' : 'Hors ligne'} />
              </span>
              <div className="mb-info">
                <b>{m.nomUtilisateur}</b>
                <small>
                  {roleLabels[m.role] ?? m.role}
                  {m.cycle ? ` · ${cycleByCode(m.cycle)?.nom ?? m.cycle}` : ''}
                </small>
              </div>
              <div className="mb-meta">
                <span className={m.enLigne ? 'mb-green' : ''}>{m.enLigne ? 'En ligne' : vuIl(m.derniereActivite)}</span>
                <small>Inscrit le {new Date(m.creeLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
