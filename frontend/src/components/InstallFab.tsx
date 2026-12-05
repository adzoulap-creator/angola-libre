import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  detectPlatform,
  getDeferredPrompt,
  isStandalone,
  onPwaChange,
  promptInstall,
  wasInstalled,
} from '../pwa'
import './InstallFab.css'

export default function InstallFab() {
  const navigate = useNavigate()
  const [, setTick] = useState(0)

  useEffect(() => onPwaChange(() => setTick((t) => t + 1)), [])

  const installable = getDeferredPrompt() !== null
  const needsSteps = detectPlatform() === 'ios'
  const visible = !isStandalone() && !wasInstalled() && (installable || needsSteps)

  useEffect(() => {
    document.body.classList.toggle('has-ifab', visible)
    return () => document.body.classList.remove('has-ifab')
  }, [visible])

  if (!visible) return null

  const handleClick = async () => {
    if (getDeferredPrompt()) {
      await promptInstall()
    } else {
      navigate('/installer')
    }
  }

  return (
    <button type="button" className="ifab" onClick={handleClick}>
      <span className="ifab-icon">📲</span>
      Installer l'application
    </button>
  )
}
