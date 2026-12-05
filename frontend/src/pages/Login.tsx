import { useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import api from '../api/client'
import './Login.css'

export default function Login() {
  const savedEmail = localStorage.getItem('savedEmail') ?? ''
  const [email, setEmail] = useState(savedEmail)
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(Boolean(savedEmail))
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const sceneRef = useRef<HTMLDivElement>(null)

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
    setInfo('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email, password })
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('role', data.role)
      localStorage.setItem('cycle', data.cycle ?? '')
      if (remember) {
        localStorage.setItem('savedEmail', email)
      } else {
        localStorage.removeItem('savedEmail')
      }
      navigate('/tableau-de-bord')
    } catch (err) {
      if (axios.isAxiosError(err) && !err.response) {
        setError('Serveur injoignable. Vérifiez que le backend est lancé.')
      } else {
        setError('Email ou mot de passe incorrect')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login" onMouseMove={handleMove} onMouseLeave={handleLeave}>
      <div className="lg-orb lg-orb-a" />
      <div className="lg-orb lg-orb-b" />

      <button type="button" className="lg-back" onClick={() => navigate('/')}>
        ← Accueil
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

            <h1>Connexion</h1>
            <p className="lg-sub">Complexe scolaire Angola Libre</p>

            <form onSubmit={handleSubmit}>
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

              <label className="lg-field">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                <input
                  type="password"
                  placeholder="Mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>

              <div className="lg-row">
                <label className="lg-check">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  Se souvenir de moi
                </label>
                <button
                  type="button"
                  className="lg-link"
                  onClick={() => setInfo("Contactez l'administration de l'établissement pour réinitialiser votre mot de passe.")}
                >
                  Mot de passe oublié ?
                </button>
              </div>

              {error && <div className="lg-msg lg-error">{error}</div>}
              {info && <div className="lg-msg lg-info">{info}</div>}

              <button type="submit" className="lg-submit" disabled={loading}>
                {loading ? 'CONNEXION...' : 'SE CONNECTER'}
              </button>
            </form>

            <p className="lg-switch">
              Pas encore de compte ?{' '}
              <button type="button" onClick={() => navigate('/inscription')}>
                Créer un compte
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
