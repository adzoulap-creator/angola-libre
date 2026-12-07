import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import api from '../api/client'
import Apprentissage from '../components/Apprentissage'
import CycleIcon from '../components/CycleIcon'
import MobileMenu from '../components/MobileMenu'
import { cycleByCode, cycleBySlug, cycles } from '../cycles'
import './Dashboard.css'
import './Cycle.css'

interface Publication {
  id: number
  titre: string
  contenu: string
  image: string | null
  createdAt: string
  auteur: { nomUtilisateur: string | null; role: string; enLigne: boolean }
  peutSupprimer: boolean
}

const roleLabels: Record<string, string> = {
  ADMIN: 'Administration',
  PROFESSEUR: 'Professeur',
  PARENT: 'Parents',
  ELEVE: 'Élève',
}

const formatter = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

function timeAgo(iso: string) {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return "à l'instant"
  if (abs < 3600) return formatter.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return formatter.format(Math.round(seconds / 3600), 'hour')
  if (abs < 86400 * 30) return formatter.format(Math.round(seconds / 86400), 'day')
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

async function compress(file: File) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  let quality = 0.72
  let data = canvas.toDataURL('image/jpeg', quality)
  while (data.length > 450000 && quality > 0.4) {
    quality -= 0.1
    data = canvas.toDataURL('image/jpeg', quality)
  }
  return data
}

function messageFrom(err: unknown, fallback: string) {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Serveur injoignable.'
    const m = err.response.data?.message
    if (Array.isArray(m)) return String(m[0])
    if (typeof m === 'string') return m
  }
  return fallback
}

export default function Cycle() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const cycle = cycleBySlug(slug)
  const role = localStorage.getItem('role') ?? ''
  const myCycle = cycleByCode(localStorage.getItem('cycle'))
  const [vue, setVue] = useState<'apprendre' | 'publications'>('apprendre')
  const [items, setItems] = useState<Publication[] | null>(null)
  const [error, setError] = useState('')
  const [contenu, setContenu] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [, setVersion] = useState(0)
  const [choixEnCours, setChoixEnCours] = useState(false)
  const [choixErreur, setChoixErreur] = useState('')

  const code = cycle?.code

  useEffect(() => {
    if (!cycle) navigate('/tableau-de-bord', { replace: true })
  }, [cycle, navigate])

  const load = useCallback(() => {
    if (!code) return
    setError('')
    api
      .get<Publication[]>('/publications', { params: { cycle: code } })
      .then(({ data }) => setItems(data))
      .catch(() => setError('Impossible de charger les publications.'))
  }, [code])

  useEffect(() => {
    setItems(null)
    setVue('apprendre')
    load()
  }, [load])

  if (!cycle) return null

  const canPublish = role === 'ELEVE' && myCycle?.code === cycle.code

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('cycle')
    navigate('/')
  }

  const reset = () => {
    setContenu('')
    setImage(null)
    setFormError('')
    if (fileRef.current) fileRef.current.value = ''
  }

  const pickImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFormError('')
    try {
      setImage(await compress(file))
    } catch {
      setImage(null)
      setFormError('Cette photo ne peut pas être lue. Essayez une autre image (JPG ou PNG).')
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')
    setSending(true)
    try {
      await api.post('/publications', {
        ...(contenu.trim() ? { contenu: contenu.trim() } : {}),
        ...(image ? { image } : {}),
      })
      reset()
      load()
    } catch (err) {
      setFormError(messageFrom(err, 'Publication impossible'))
    } finally {
      setSending(false)
    }
  }

  const choisirCycle = async (code: string) => {
    setChoixErreur('')
    setChoixEnCours(true)
    try {
      const { data } = await api.post<{ access_token: string; role: string; cycle: string | null }>('/auth/cycle', { cycle: code })
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('role', data.role)
      localStorage.setItem('cycle', data.cycle ?? '')
      setVersion((v) => v + 1)
      const cible = cycleByCode(data.cycle)
      if (cible) navigate(`/cycle/${cible.slug}`)
    } catch (err) {
      setChoixErreur(messageFrom(err, 'Impossible de choisir ce cycle'))
    } finally {
      setChoixEnCours(false)
    }
  }

  const remove = async (id: number) => {
    if (!window.confirm('Supprimer cette publication ?')) return
    try {
      await api.delete(`/publications/${id}`)
      setItems((list) => list?.filter((p) => p.id !== id) ?? null)
    } catch (err) {
      setError(messageFrom(err, 'Suppression impossible'))
    }
  }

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
            <MobileMenu current="apprentissage" role={role} onLogout={logout} variant="dark" />
          </div>
        </div>
        <nav className="db-tabs">
          <button className="db-tab" onClick={() => navigate('/tableau-de-bord')}>
            Tableau de bord
          </button>
          <button className="db-tab db-tab-active">{cycle.nom}</button>
        </nav>
      </header>

      <main className="db-main cy-main">
        <button className="cy-back" onClick={() => navigate('/tableau-de-bord')}>
          ← Tableau de bord
        </button>

        <section className="cy-head">
          <span className="cy-badge">
            <CycleIcon code={cycle.code} />
          </span>
          <div>
            <h1>{cycle.nom}</h1>
            <p>{cycle.desc}</p>
          </div>
        </section>

        <div className="cy-cycles" role="tablist" aria-label="Choisir un cycle">
          {cycles.map((c) => (
            <button
              key={c.code}
              type="button"
              role="tab"
              aria-selected={c.code === cycle.code}
              className={`cy-cycle${c.code === cycle.code ? ' is-active' : ''}`}
              onClick={() => navigate(`/cycle/${c.slug}`)}
            >
              {c.nom}
            </button>
          ))}
        </div>

        <div className="cy-switch" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={vue === 'apprendre'}
            className={`cy-switch-btn${vue === 'apprendre' ? ' is-active' : ''}`}
            onClick={() => setVue('apprendre')}
          >
            📚 Apprentissage
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={vue === 'publications'}
            className={`cy-switch-btn${vue === 'publications' ? ' is-active' : ''}`}
            onClick={() => setVue('publications')}
          >
            ✏️ Publications
          </button>
        </div>

        {vue === 'apprendre' && <Apprentissage cycle={cycle.code} />}

        {vue === 'publications' && (
          <>
        {role === 'ELEVE' && !myCycle && (
          <div className="db-card cy-choose">
            <h2>Complétez votre profil</h2>
            <p>Choisissez votre cycle pour pouvoir publier. Ce choix se fait une seule fois.</p>
            <div className="cy-choose-list">
              {cycles.map((c) => (
                <button key={c.code} type="button" disabled={choixEnCours} onClick={() => choisirCycle(c.code)}>
                  {c.nom}
                </button>
              ))}
            </div>
            {choixErreur && <div className="db-error">{choixErreur}</div>}
          </div>
        )}

        {role === 'ELEVE' && myCycle && myCycle.code !== cycle.code && (
          <div className="cy-info">
            Vous publiez dans votre cycle : <b>{myCycle.nom}</b>.{' '}
            <button onClick={() => navigate(`/cycle/${myCycle.slug}`)}>Y aller</button>
          </div>
        )}

        {canPublish && (
          <form className="db-card cy-form" onSubmit={submit}>
            <div className="cy-compose">
              <textarea
                value={contenu}
                onChange={(e) => setContenu(e.target.value)}
                maxLength={3000}
                rows={contenu ? 4 : 2}
                placeholder="Quoi de neuf ? Écrivez quelque chose..."
                aria-label="Votre publication"
              />
            </div>

            <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} hidden />
            {image && (
              <div className="cy-preview">
                <img src={image} alt="Aperçu de la photo" />
                <button
                  type="button"
                  onClick={() => {
                    setImage(null)
                    if (fileRef.current) fileRef.current.value = ''
                  }}
                >
                  Retirer la photo
                </button>
              </div>
            )}

            {formError && <div className="db-error">{formError}</div>}

            <div className="cy-actions">
              <button type="button" className="cy-add-photo" onClick={() => fileRef.current?.click()}>
                🖼️ {image ? 'Changer la photo' : 'Photo / Galerie'}
              </button>
              <button type="submit" className="cy-publish" disabled={sending || (!contenu.trim() && !image)}>
                {sending ? 'Publication...' : 'Publier'}
              </button>
            </div>
          </form>
        )}

        {error && <div className="db-error">{error}</div>}

        {items === null && !error && <p className="cy-state">Chargement...</p>}

        {items?.length === 0 && (
          <div className="db-card cy-empty">
            <span>{cycle.nom}</span>
            <p>Aucune publication pour le moment.</p>
            {canPublish && <small>Soyez le premier à publier !</small>}
          </div>
        )}

        <div className="cy-feed">
          {items?.map((p) => (
            <article className="db-card cy-post" key={p.id}>
              <header>
                <span className="cy-avatar">
                  {(p.auteur.nomUtilisateur ?? '?').charAt(0).toUpperCase()}
                  <i className={`cy-dot${p.auteur.enLigne ? ' is-on' : ''}`} aria-label={p.auteur.enLigne ? 'En ligne' : 'Hors ligne'} />
                </span>
                <div>
                  <b>{p.auteur.nomUtilisateur ?? 'Élève'}</b>
                  <small>
                    {roleLabels[p.auteur.role] ?? p.auteur.role}
                    {p.auteur.enLigne ? ' · en ligne' : ''} · {timeAgo(p.createdAt)}
                  </small>
                </div>
                {p.peutSupprimer && (
                  <button className="cy-del" onClick={() => remove(p.id)} aria-label="Supprimer la publication">
                    Supprimer
                  </button>
                )}
              </header>
              {p.titre && <h3>{p.titre}</h3>}
              {p.contenu && <p>{p.contenu}</p>}
              {p.image && <img src={p.image} alt={`Photo publiée par ${p.auteur.nomUtilisateur ?? 'un élève'}`} loading="lazy" />}
            </article>
          ))}
        </div>
          </>
        )}

      </main>
    </div>
  )
}
