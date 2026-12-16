import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import IconeStat from './IconeStat'
import { nomSite, sites } from '../sites'
import './SitesStats.css'

interface Membre {
  role: string
  site: string | null
  enLigne: boolean
}

interface Props {
  site: string
  onSite: (id: string) => void
}

const compter = (membres: Membre[], site: string) => {
  const liste = site ? membres.filter((m) => m.site === site) : membres.filter((m) => m.site)
  return {
    eleves: liste.filter((m) => m.role === 'ELEVE').length,
    profs: liste.filter((m) => m.role === 'PROFESSEUR').length,
    parents: liste.filter((m) => m.role === 'PARENT').length,
    enLigne: liste.filter((m) => m.enLigne).length,
    total: liste.length,
  }
}

export default function SitesStats({ site, onSite }: Props) {
  const navigate = useNavigate()
  const role = localStorage.getItem('role') ?? ''
  const monSite = localStorage.getItem('site') ?? ''
  const isAdmin = role === 'ADMIN'
  const [membres, setMembres] = useState<Membre[]>([])
  const [chargement, setChargement] = useState(isAdmin)
  const [erreur, setErreur] = useState(false)

  useEffect(() => {
    if (!isAdmin) return
    api
      .get<{ membres: Membre[] }>('/membres')
      .then(({ data }) => setMembres(data.membres))
      .catch(() => setErreur(true))
      .finally(() => setChargement(false))
  }, [isAdmin])

  const parSite = useMemo(
    () => Object.fromEntries(sites.map((s) => [s.id, compter(membres, s.id)])),
    [membres],
  )
  const vue = useMemo(() => compter(membres, site), [membres, site])

  if (sites.length === 0) return null

  if (!isAdmin) {
    if (!monSite) return null
    return (
      <section className="st">
        <div className="st-mine db-card">
          <span className="st-mine-icon">
            <IconeStat nom="classes" />
          </span>
          <div>
            <p className="st-mine-label">Votre site</p>
            <p className="st-mine-name">{nomSite(monSite) || monSite}</p>
          </div>
        </div>
      </section>
    )
  }

  const titre = site ? nomSite(site) : 'Tous les sites'

  return (
    <section className="st">
      <div className="db-cycle-head">
        <span className="db-cycle-badge">Sites</span>
        <h2>Choisissez un site</h2>
      </div>

      <div className="st-sites" role="group" aria-label="Choisir un site">
        <button
          type="button"
          className={`st-site${site === '' ? ' is-active' : ''}`}
          aria-pressed={site === ''}
          onClick={() => onSite('')}
        >
          <b>Tous les sites</b>
          <small>{chargement ? '…' : `${compter(membres, '').total} comptes`}</small>
        </button>
        {sites.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`st-site${site === s.id ? ' is-active' : ''}`}
            aria-pressed={site === s.id}
            onClick={() => onSite(s.id)}
          >
            <b>{s.nom}</b>
            <small>{chargement ? '…' : `${parSite[s.id]?.eleves ?? 0} élèves · ${parSite[s.id]?.enLigne ?? 0} en ligne`}</small>
          </button>
        ))}
      </div>

      {erreur && <div className="db-error">Impossible de charger les statistiques des sites.</div>}

      <h3 className="st-titre">{titre}</h3>
      <div className="st-stats">
        <article className="db-card db-stat">
          <div className="db-stat-icon">
            <IconeStat nom="eleves" />
          </div>
          <div>
            <p className="db-stat-label">Élèves</p>
            <p className="db-stat-value">{chargement ? '–' : vue.eleves}</p>
            <p className="db-stat-hint">comptes inscrits</p>
          </div>
        </article>
        <article className="db-card db-stat">
          <div className="db-stat-icon">
            <IconeStat nom="profs" />
          </div>
          <div>
            <p className="db-stat-label">Professeurs</p>
            <p className="db-stat-value">{chargement ? '–' : vue.profs}</p>
            <p className="db-stat-hint">enseignants</p>
          </div>
        </article>
        <article className="db-card db-stat">
          <div className="db-stat-icon">
            <IconeStat nom="parents" />
          </div>
          <div>
            <p className="db-stat-label">Parents</p>
            <p className="db-stat-value">{chargement ? '–' : vue.parents}</p>
            <p className="db-stat-hint">comptes parents</p>
          </div>
        </article>
        <article className="db-card db-stat">
          <div className="db-stat-icon">
            <IconeStat nom="ligne" />
          </div>
          <div>
            <p className="db-stat-label">En ligne</p>
            <p className="db-stat-value">{chargement ? '–' : vue.enLigne}</p>
            <p className="db-stat-hint">connectés maintenant</p>
          </div>
        </article>
      </div>

      <button type="button" className="st-lien" onClick={() => navigate('/membres')}>
        Voir tous les membres →
      </button>
    </section>
  )
}
