import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import api from '../api/client'
import CycleSelector from '../components/CycleSelector'
import IconeStat from '../components/IconeStat'
import SitesStats from '../components/SitesStats'
import TopBar from '../components/TopBar'
import { cycles, type CycleCode, type CycleInfo } from '../cycles'
import { evenements, typeLabels, type Evenement } from '../data/evenements'
import { etablissement } from '../etablissement'
import './Dashboard.css'

interface Classe {
  id: number
  nom: string
  niveau: string
  site?: string | null
  eleves: unknown[]
}

const jours = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

const pad = (n: number) => String(n).padStart(2, '0')
const toKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const parseKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function useCountUp(target: number) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min((t - start) / 900, 1)
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return value
}

function CountUp({ value }: { value: number }) {
  return <>{useCountUp(value)}</>
}

function EntreesCycle({ cycle }: { cycle: CycleInfo }) {
  const navigate = useNavigate()
  const [nombre, setNombre] = useState<number | null>(null)

  useEffect(() => {
    api
      .get<Partial<Record<CycleCode, number>>>('/publications/resume')
      .then(({ data }) => setNombre(data[cycle.code] ?? 0))
      .catch(() => undefined)
  }, [cycle.code])

  const libelle =
    nombre === null ? 'Voir les publications' : `${nombre} publication${nombre > 1 ? 's' : ''}`

  return (
    <section className="db-entrees-bloc">
      <div className="db-cycle-head">
        <span className="db-cycle-badge">{cycle.nom}</span>
        <h2>{cycle.desc}</h2>
      </div>

      <div className="db-entrees">
        <button
          type="button"
          className="db-card db-entree"
          onClick={() => navigate(`/cycle/${cycle.slug}?vue=apprentissage`)}
        >
          <span className="db-entree-icone">
            <IconeStat nom="apprentissage" />
          </span>
          <span className="db-entree-texte">
            <strong>Apprentissage</strong>
            <small>Cours, vidéos, documents et sujets d'examens</small>
          </span>
          <i className="db-entree-fleche" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="db-card db-entree"
          onClick={() => navigate(`/cycle/${cycle.slug}?vue=publications`)}
        >
          <span className="db-entree-icone">
            <IconeStat nom="publications" />
          </span>
          <span className="db-entree-texte">
            <strong>Publications</strong>
            <small>{libelle}</small>
          </span>
          <i className="db-entree-fleche" aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const role = localStorage.getItem('role') ?? ''
  const isAdmin = role === 'ADMIN'
  const [classes, setClasses] = useState<Classe[]>([])
  const [siteVu, setSiteVu] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const now = useMemo(() => new Date(), [])
  const today = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [now])
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    api
      .get<Classe[]>('/classes')
      .then(({ data }) => setClasses(data))
      .catch((e: unknown) => {
        if (axios.isAxiosError(e) && e.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('role')
          localStorage.removeItem('cycle')
          navigate('/login')
        } else {
          setError('Impossible de charger les données. Vérifiez que le serveur est lancé.')
        }
      })
      .finally(() => setLoading(false))
  }, [navigate, isAdmin])

  const classesVue = siteVu ? classes.filter((c) => c.site === siteVu) : classes
  const totalEleves = classesVue.reduce((sum, c) => sum + c.eleves.length, 0)
  const maxEleves = Math.max(1, ...classesVue.map((c) => c.eleves.length))

  const mois = now.getMonth()
  const startYear = mois >= 9 ? now.getFullYear() : now.getFullYear() - 1
  const anneeScolaire = `${startYear}-${startYear + 1}`
  const trimestre =
    mois >= 9
      ? '1er trimestre'
      : mois <= 2
        ? '2e trimestre'
        : mois <= 5
          ? '3e trimestre'
          : 'Vacances'
  const debut = new Date(startYear, 9, 1).getTime()
  const fin = new Date(startYear + 1, 5, 30).getTime()
  const avancement = Math.round(
    Math.min(1, Math.max(0, (now.getTime() - debut) / (fin - debut))) * 100,
  )

  const aVenir = useMemo(
    () =>
      evenements
        .filter((e) => parseKey(e.date) >= today)
        .sort((a, b) => parseKey(a.date).getTime() - parseKey(b.date).getTime()),
    [today],
  )
  const prochain = aVenir[0]

  const eventsByDay = useMemo(() => {
    const map = new Map<string, Evenement[]>()
    evenements.forEach((e) => map.set(e.date, [...(map.get(e.date) ?? []), e]))
    return map
  }, [])

  const countdown = (e: Evenement) => {
    const n = Math.round((parseKey(e.date).getTime() - today.getTime()) / 86400000)
    return n === 0 ? "Aujourd'hui" : n === 1 ? 'Demain' : `J-${n}`
  }

  const shortDate = (e: Evenement) =>
    parseKey(e.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

  const y = cursor.getFullYear()
  const mo = cursor.getMonth()
  const offset = (new Date(y, mo, 1).getDay() + 6) % 7
  const nbJours = new Date(y, mo + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: nbJours }, (_, i) => i + 1),
  ]
  const moisLabel = cap(cursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))
  const todayKey = toKey(today.getFullYear(), today.getMonth(), today.getDate())
  const dateLabel = cap(
    now.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  )

  const changeMonth = (delta: number) => setCursor(new Date(y, mo + delta, 1))

  return (
    <div className="db">
      <div className="db-orb db-orb-a" />
      <div className="db-orb db-orb-b" />

      <TopBar />

      <main className="db-main">
        <section className="db-hero">
          <p className="db-date">{dateLabel}</p>
          <h1 className="db-title">
            <span className="db-t1">Votre</span>
            <span className="db-t2">établissement</span>
          </h1>
          <div className="db-underline" />
          <p className="db-school">{etablissement.nomComplet}</p>
        </section>

        <SitesStats site={siteVu} onSite={setSiteVu} />

        {cycles.length === 1 ? <EntreesCycle cycle={cycles[0]} /> : <CycleSelector />}

        <section>
          <div className="db-cycle-head">
            <span className="db-cycle-badge">Vue d'ensemble</span>
            <h2>Aperçu de l'année en cours</h2>
          </div>

          {error && <div className="db-error">{error}</div>}

          <div className={`db-stats${isAdmin ? '' : ' db-stats-few'}`}>
            {isAdmin && (
              <article className="db-card db-stat">
                <div className="db-stat-icon">
                  <IconeStat nom="eleves" />
                </div>
                <div>
                  <p className="db-stat-label">Élèves inscrits</p>
                  <p className="db-stat-value">{loading ? '–' : <CountUp value={totalEleves} />}</p>
                  <p className="db-stat-hint">
                    dans {classesVue.length} classe{classesVue.length > 1 ? 's' : ''}
                  </p>
                </div>
              </article>
            )}

            {isAdmin && (
              <article className="db-card db-stat">
                <div className="db-stat-icon">
                  <IconeStat nom="classes" />
                </div>
                <div>
                  <p className="db-stat-label">Classes</p>
                  <p className="db-stat-value">
                    {loading ? '–' : <CountUp value={classesVue.length} />}
                  </p>
                  <p className="db-stat-hint">
                    {new Set(classesVue.map((c) => c.niveau)).size} niveau(x)
                  </p>
                </div>
              </article>
            )}

            <article className="db-card db-stat">
              <div className="db-stat-icon">
                <IconeStat nom="calendrier" />
              </div>
              <div>
                <p className="db-stat-label">Année scolaire</p>
                <p className="db-stat-value db-stat-year">{anneeScolaire}</p>
                <p className="db-stat-hint">{trimestre}</p>
              </div>
            </article>

            <article className="db-card db-stat">
              <div className="db-stat-icon">
                <IconeStat nom="horloge" />
              </div>
              <div>
                <p className="db-stat-label">Prochain événement</p>
                <p className="db-stat-value db-stat-small">{prochain ? prochain.titre : 'Aucun'}</p>
                <p className="db-stat-hint">
                  {prochain ? `${countdown(prochain)} · ${shortDate(prochain)}` : 'Rien de prévu'}
                </p>
              </div>
            </article>
          </div>

          <div className="db-row">
            <article className="db-card">
              <div className="db-cal-head">
                <button aria-label="Mois précédent" onClick={() => changeMonth(-1)}>
                  ‹
                </button>
                <h3>{moisLabel}</h3>
                <button aria-label="Mois suivant" onClick={() => changeMonth(1)}>
                  ›
                </button>
              </div>
              <div className="db-cal-grid">
                {jours.map((j) => (
                  <span key={j} className="db-cal-dow">
                    {j}
                  </span>
                ))}
                {cells.map((d, i) => {
                  if (d === null) return <span key={`v${i}`} />
                  const key = toKey(y, mo, d)
                  const evs = eventsByDay.get(key) ?? []
                  const cls = `db-cal-day${key === todayKey ? ' is-today' : ''}${evs.length ? ' has-ev' : ''}`
                  return (
                    <span key={key} className={cls} title={evs.map((e) => e.titre).join(' · ')}>
                      {d}
                      {evs.length > 0 && <i className={`t-${evs[0].type}`} />}
                    </span>
                  )
                })}
              </div>
              <div className="db-legend">
                {Object.entries(typeLabels).map(([type, label]) => (
                  <span key={type}>
                    <i className={`t-${type}`} />
                    {label}
                  </span>
                ))}
              </div>
            </article>

            <article className="db-card">
              <h3 className="db-card-title">Événements à venir</h3>
              {aVenir.length === 0 ? (
                <p className="db-muted">Aucun événement à venir.</p>
              ) : (
                <ul className="db-events">
                  {aVenir.slice(0, 5).map((e) => {
                    const d = parseKey(e.date)
                    return (
                      <li key={e.id} className="db-ev">
                        <div className={`db-ev-date t-${e.type}`}>
                          <b>{d.getDate()}</b>
                          <span>{d.toLocaleDateString('fr-FR', { month: 'short' })}</span>
                        </div>
                        <div className="db-ev-body">
                          <p>{e.titre}</p>
                          <span className={`db-chip t-${e.type}`}>{typeLabels[e.type]}</span>
                        </div>
                        <span className="db-ev-count">{countdown(e)}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </article>
          </div>

          <div className={`db-row db-row-b${isAdmin ? '' : ' db-row-one'}`}>
            <article className="db-card">
              <h3 className="db-card-title">Avancement de l'année</h3>
              <p className="db-percent">{avancement}%</p>
              <div className="db-progress">
                <i style={{ width: `${avancement}%` }} />
              </div>
              <p className="db-muted">
                Oct. {startYear} → Juin {startYear + 1} · {trimestre}
              </p>
            </article>

            {isAdmin && (
              <article className="db-card">
                <h3 className="db-card-title">Élèves par classe</h3>
                {classesVue.length === 0 ? (
                  <div className="db-empty">
                    <p>{loading ? 'Chargement...' : 'Aucune classe pour le moment.'}</p>
                    {!loading && (
                      <button onClick={() => navigate('/classes')}>Créer une classe</button>
                    )}
                  </div>
                ) : (
                  <ul className="db-bars">
                    {[...classesVue]
                      .sort((a, b) => a.nom.localeCompare(b.nom))
                      .map((c) => (
                        <li key={c.id}>
                          <div className="db-bar-top">
                            <span>
                              {c.nom} <small>{c.niveau}</small>
                            </span>
                            <b>{c.eleves.length}</b>
                          </div>
                          <div className="db-bar">
                            <i style={{ width: `${(c.eleves.length / maxEleves) * 100}%` }} />
                          </div>
                        </li>
                      ))}
                  </ul>
                )}
              </article>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
