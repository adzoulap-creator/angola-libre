import { useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import api from '../api/client'
import ChampMotDePasse from '../components/ChampMotDePasse'
import { cycles, type CycleCode } from '../cycles'
import { etablissement } from '../etablissement'
import { sites } from '../sites'
import './Login.css'
import './Register.css'

type Role = 'PARENT' | 'ELEVE' | 'PROFESSEUR' | 'ADMIN'

const roles: { value: Role; label: string }[] = [
  { value: 'PARENT', label: 'Parents' },
  { value: 'ELEVE', label: 'Élève' },
  { value: 'PROFESSEUR', label: 'Professeur' },
  { value: 'ADMIN', label: 'Administration' },
]

const cycleUnique: CycleCode | '' = cycles.length === 1 ? (cycles[0].code as CycleCode) : ''

function messageFrom(err: unknown) {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Serveur injoignable. Vérifiez que le backend est lancé.'
    const m = err.response.data?.message
    if (Array.isArray(m)) return String(m[0])
    if (typeof m === 'string') return m
  }
  return 'Inscription impossible'
}

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [role, setRole] = useState<Role>('PARENT')
  const [username, setUsername] = useState('')
  const [cycle, setCycle] = useState<CycleCode | ''>(cycleUnique)
  const [site, setSite] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const sceneRef = useRef<HTMLDivElement>(null)
  const staff = role === 'ADMIN' || role === 'PROFESSEUR'
  const choisitSite = sites.length > 0 && role !== 'ADMIN'

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    sceneRef.current?.style.setProperty('--ry', `${x * 16}deg`)
    sceneRef.current?.style.setProperty('--rx', `${-y * 12}deg`)
  }

  const handleLeave = () => {
    sceneRef.current?.style.setProperty('--ry', '-8deg')
    sceneRef.current?.style.setProperty('--rx', '4deg')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas')
      return
    }
    if (role === 'ELEVE' && !cycle) {
      setError('Choisissez votre cycle')
      return
    }
    if (choisitSite && !site) {
      setError('Choisissez votre site')
      return
    }
    setLoading(true)
    try {
      await api.post('/auth/register', {
        email,
        password,
        role,
        nomUtilisateur: username.trim(),
        ...(role === 'ELEVE' ? { cycle } : {}),
        ...(choisitSite ? { site } : {}),
        ...(staff ? { code } : {}),
      })
      const { data } = await api.post('/auth/login', { email, password })
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('role', data.role)
      localStorage.setItem('cycle', data.cycle ?? '')
      localStorage.setItem('site', data.site ?? '')
      navigate('/tableau-de-bord')
    } catch (err) {
      setError(messageFrom(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login" onMouseMove={handleMove} onMouseLeave={handleLeave}>
      <div className="lg-orb lg-orb-a" />
      <div className="lg-orb lg-orb-b" />

      <button type="button" className="lg-back" onClick={() => navigate('/login')}>
        ← Connexion
      </button>

      <div className="lg-stage">
        <div className="lg-scene" ref={sceneRef}>
          <div className="lg-card">
            <div className="lg-avatar">
              <span className="lg-ring" />
              <svg className="lg-user" viewBox="0 0 100 100" fill="none" stroke="#fff" strokeWidth="2.6">
                <circle cx="50" cy="36" r="16" />
                <path d="M18 84c0-19 14-31 32-31s32 12 32 31z" />
              </svg>
            </div>

            <h1>Créer un compte</h1>
            <p className="lg-sub">{etablissement.nomComplet}</p>

            <form onSubmit={handleSubmit}>
              <p className="rg-label">Type de compte</p>
              <div className="rg-roles">
                {roles.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    className={`rg-role${role === r.value ? ' is-active' : ''}`}
                    onClick={() => setRole(r.value)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              {choisitSite && (
                <>
                  <p className="rg-label">Votre site</p>
                  <div className="rg-roles">
                    {sites.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`rg-role${site === s.id ? ' is-active' : ''}`}
                        onClick={() => setSite(s.id)}
                      >
                        {s.nom}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {role === 'ELEVE' && !cycleUnique && (
                <>
                  <p className="rg-label">Votre cycle</p>
                  <div className="rg-roles">
                    {cycles.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        className={`rg-role${cycle === c.code ? ' is-active' : ''}`}
                        onClick={() => setCycle(c.code)}
                      >
                        {c.nom}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <label className="lg-field">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
                </svg>
                <input
                  type="text"
                  placeholder="Nom d'utilisateur"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9._\-]{3,20}"
                  title="3 à 20 caractères : lettres, chiffres, point, tiret, tiret bas"
                  required
                />
              </label>
              <p className="rg-hint">Visible sur vos publications. 3 à 20 caractères, sans espace.</p>

              <label className="lg-field">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
                <input
                  type="email"
                  placeholder="Adresse email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </label>

              <ChampMotDePasse value={password} onChange={setPassword} placeholder="Mot de passe" autoComplete="new-password" minLength={8} />
              <p className="rg-hint">8 caractères minimum.</p>

              <ChampMotDePasse value={confirm} onChange={setConfirm} placeholder="Confirmer le mot de passe" autoComplete="new-password" />

              {staff && (
                <>
                  <ChampMotDePasse value={code} onChange={setCode} placeholder="Code d'inscription du personnel" autoComplete="off" icone="bouclier" />
                  <p className="rg-hint">Ce code est remis par la direction de l'établissement.</p>
                </>
              )}

              {error && <div className="lg-msg lg-error">{error}</div>}

              <button type="submit" className="lg-submit" disabled={loading}>
                {loading ? 'CRÉATION...' : 'CRÉER MON COMPTE'}
              </button>
            </form>

            <p className="lg-switch">
              Déjà un compte ?{' '}
              <button type="button" onClick={() => navigate('/login')}>
                Se connecter
              </button>
            </p>
          </div>

          <span className="lg-sphere lg-s1" />
          <span className="lg-sphere lg-s2" />
          <span className="lg-sphere lg-s3" />
        </div>
      </div>
    </div>
  )
}
