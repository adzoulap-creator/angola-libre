import type { ReactElement } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Classes from './pages/Classes'
import Dashboard from './pages/Dashboard'
import Install from './pages/Install'

function Private({ children, roles }: { children: ReactElement; roles?: string[] }) {
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role') ?? ''
  if (!token) return <Navigate to="/login" replace />
  if (roles && !roles.includes(role)) return <Navigate to="/tableau-de-bord" replace />
  return children
}

export default function App() {
  return (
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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
