import { useRef, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import ecole from '../assets/ecole.jpg'
import './Home.css'

export default function Home() {
  const navigate = useNavigate()
  const sceneRef = useRef<HTMLDivElement>(null)
  const connected = Boolean(localStorage.getItem('token'))
  const goNext = () => navigate(connected ? '/tableau-de-bord' : '/login')

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    sceneRef.current?.style.setProperty('--ry', `${x * 24}deg`)
    sceneRef.current?.style.setProperty('--rx', `${-y * 18}deg`)
  }

  const handleLeave = () => {
    sceneRef.current?.style.setProperty('--ry', '-14deg')
    sceneRef.current?.style.setProperty('--rx', '6deg')
  }

  return (
    <div className="home">
      <div className="bg-orb orb-a" />
      <div className="bg-orb orb-b" />

      <header className="home-nav">
        <div className="brand">🎓 Angola Libre</div>
        <button className="btn-ghost" onClick={goNext}>
          {connected ? 'Ma plateforme' : 'Connexion'}
        </button>
      </header>

      <main className="hero">
        <section className="hero-text">
          <p className="eyebrow">Complexe scolaire · Lycée</p>
          <h1>
            La gestion scolaire,
            <br />
            <span>enfin simple.</span>
          </h1>
          <p className="lead">
            Classes, élèves, notes, absences et communication avec les parents : tout au même
            endroit, même quand internet coupe.
          </p>
          <button className="btn-primary" onClick={goNext}>
            {connected ? 'Ouvrir la plateforme' : 'Se connecter'}
          </button>
          <ul className="chips">
            <li>Web</li>
            <li>Android</li>
            <li>Windows</li>
            <li>Mode hors-ligne</li>
          </ul>
          <button className="btn-install" onClick={() => navigate('/installer')}>
            📲 Installer l'application
          </button>
        </section>

        <section className="hero-scene" onMouseMove={handleMove} onMouseLeave={handleLeave}>
          <div className="scene" ref={sceneRef}>
            <div className="ring ring-1" />
            <div className="ring ring-2" />

            <div className="card-main">
              <img src={ecole} alt="Complexe scolaire Angola Libre" />
              <div className="card-shine" />
            </div>

            <div className="float f1">
              <span>📚</span> Notes et bulletins
            </div>
            <div className="float f2">
              <span>🗓️</span> Absences
            </div>
            <div className="float f3">
              <span>💬</span> Parents
            </div>

            <div className="cube">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
