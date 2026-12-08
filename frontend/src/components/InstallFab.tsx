import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDeferredPrompt, isStandalone, onPwaChange, promptInstall, wasInstalled } from '../pwa'
import Fab from './Fab'

export default function InstallFab() {
  const navigate = useNavigate()
  const [, setTick] = useState(0)

  useEffect(() => onPwaChange(() => setTick((t) => t + 1)), [])

  if (isStandalone() || wasInstalled()) return null

  const handleClick = async () => {
    if (getDeferredPrompt()) {
      await promptInstall()
    } else {
      navigate('/installer')
    }
  }

  return <Fab icon="download" label="Installer l'application" onClick={handleClick} />
}
