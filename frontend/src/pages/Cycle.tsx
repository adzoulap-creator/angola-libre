import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import api from '../api/client'
import Apprentissage from '../components/Apprentissage'
import CycleIcon from '../components/CycleIcon'
import Fab from '../components/Fab'
import TopBar from '../components/TopBar'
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
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const cycle = cycleBySlug(slug)
  const role = localStorage.getItem('role') ?? ''
  const myCycle = cycleByCode(localStorage.getItem('cycle'))
  const vue: 'apprendre' | 'publications' = params.get('vue') === 'publications' ? 'publications' : 'apprendre'
  const [composing, setComposing] = useState(false)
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
  const canPublish = !!cycle && (role !== 'ELEVE' || myCycle?.code === cycle.code)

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
    load()
  }, [load])

  if (!cycle) return null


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
        ...(role !== 'ELEVE' ? { cycle: code } : {}),
        ...(contenu.trim() ? { contenu: contenu.trim() } : {}),
        ...(image ? { image } : {}),
      })
      reset()
      setComposing(false)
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
      const { data } = await api.post<{ access_token: string; role: string; cycle: string | null; site?: string | null }>('/auth/cycle', { cycle: code })
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('role', data.role)
      localStorage.setItem('cycle', data.cycle ?? '')
      localStorage.setItem('site', data.site ?? '')
      setVersion((v) => v + 1)
      const cible = cycleByCode(data.cycle)
      if (cible) navigate(`/cycle/${cible.slug}?vue=publications`)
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
    <div className="db cy-page">

      <TopBar />

      <main className="db-main cy-main">
        <section className="cy-head">
          <span className="cy-badge">
            <CycleIcon code={cycle.code} />
          </span>
          <div>
            <h1>{cycle.nom}</h1>
            <p>
              {vue === 'publications' ? 'Publications' : 'Apprentissage'} · {cycle.desc}
            </p>
          </div>
        </section>

        {vue === 'apprendre' && <Apprentissage cycle={cycle.code} peutAjouter={role === 'ADMIN' || role === 'PROFESSEUR'} />}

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
            <button onClick={() => navigate(`/cycle/${myCycle.slug}?vue=publications`)}>Y aller</button>
          </div>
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
                <div className="cy-author-info">
                  <div className="cy-author-name">
                    <b>{p.auteur.nomUtilisateur ?? 'Membre'}</b>
                    <span className="cy-role-label">
                      {roleLabels[p.auteur.role] ?? p.auteur.role}
                    </span>
                  </div>
                  <small>{timeAgo(p.createdAt)}</small>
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

        {canPublish && <Fab label="Ajouter une publication" onClick={() => setComposing(true)} />}

        {canPublish && composing && (
          <div className="cy-sheet" role="dialog" aria-modal="true" aria-label="Nouvelle publication" onClick={() => setComposing(false)}>
            <form className="cy-sheet-box" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
              <div className="cy-sheet-head">
                <h2>Nouvelle publication</h2>
                <button type="button" className="cy-sheet-close" onClick={() => setComposing(false)}>
                  Fermer
                </button>
              </div>

              <textarea
                value={contenu}
                onChange={(e) => setContenu(e.target.value)}
                maxLength={3000}
                rows={4}
                placeholder="Quoi de neuf ? Écrivez quelque chose..."
                aria-label="Votre publication"
                autoFocus
              />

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
                  {image ? 'Changer la photo' : 'Photo / Galerie'}
                </button>
                <button type="submit" className="cy-publish" disabled={sending || (!contenu.trim() && !image)}>
                  {sending ? 'Publication...' : 'Publier'}
                </button>
              </div>
            </form>
          </div>
        )}
          </>
        )}

      </main>
    </div>
  )
}
