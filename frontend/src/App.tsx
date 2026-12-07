import { useEffect, useState, type ReactElement } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { isUnlocked, renewSession } from './access'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Classes from './pages/Classes'
import Dashboard from './pages/Dashboard'
import Install from './pages/Install'
import Scan from './pages/Scan'
import CarteQr from './pages/CarteQr'
import Cycle from './pages/Cycle'
import Membres from './pages/Membres'
import api from './api/client'

function Private({ children, roles }: { children: ReactElement; roles?: string[] }) {
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role') ?? ''
  if (!token) return <Navigate to="/login" replace />
  if (roles && !roles.includes(role)) return <Navigate to="/tableau-de-bord" replace />
  return children
}

function Gate({ children }: { children: ReactElement }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [unlocked, setUnlocked] = useState(isUnlocked)
  const hasKey = new URLSearchParams(location.search).has('k')

  useEffect(() => {
    if (unlocked && hasKey) navigate('/', { replace: true })
  }, [unlocked, hasKey, navigate])

  useEffect(() => {
    if (unlocked) renewSession()
  }, [unlocked])

  const handleUnlocked = () => {
    setUnlocked(true)
    navigate('/', { replace: true })
  }

  if (!unlocked && location.pathname !== '/installer') {
    return <Scan onUnlocked={handleUnlocked} />
  }
  return children
}

function usePresence() {
  useEffect(() => {
    const ping = () => {
      if (document.hidden || !localStorage.getItem('token')) return
      api.post('/auth/presence').catch(() => undefined)
    }
    ping()
    const timer = window.setInterval(ping, 60000)
    document.addEventListener('visibilitychange', ping)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [])
}

export default function App() {
  usePresence()
  return (
    <Gate>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/inscription" element={<Register />} />
        <Route path="/installer" element={<Install />} />
        <Route
          path="/tableau-de-bord"
          element={
            <Private>
              <Dashboard />
            </Private>
          }
        />
        <Route
          path="/classes"
          element={
            <Private roles={['ADMIN']}>
              <Classes />
            </Private>
          }
        />
        <Route
          path="/cycle/:slug"
          element={
            <Private>
              <Cycle />
            </Private>
          }
        />
        <Route
          path="/membres"
          element={
            <Private roles={['ADMIN', 'PROFESSEUR']}>
              <Membres />
            </Private>
          }
        />
        <Route
          path="/qr-carte"
          element={
            <Private roles={['ADMIN']}>
              <CarteQr />
            </Private>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Gate>
  )
}
