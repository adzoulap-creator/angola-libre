import { useNavigate } from 'react-router-dom'
import MobileMenu from './MobileMenu'
import { etablissement } from '../etablissement'
import './TopBar.css'

export default function TopBar() {
  const navigate = useNavigate()
  const role = localStorage.getItem('role') ?? ''

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('cycle')
    navigate('/')
  }

  return (
    <header className="tb">
      <div className="tb-inner">
        <button type="button" className="tb-brand" onClick={() => navigate('/tableau-de-bord')}>
          🎓 {etablissement.nom}
        </button>
        <MobileMenu role={role} onLogout={logout} variant="dark" />
      </div>
    </header>
  )
}
