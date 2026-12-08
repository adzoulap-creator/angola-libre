import { useEffect } from 'react'
import './Fab.css'

interface Props {
  label: string
  onClick: () => void
  icon?: 'plus' | 'download'
}

export default function Fab({ label, onClick, icon = 'plus' }: Props) {
  useEffect(() => {
    document.body.classList.add('has-fab')
    return () => document.body.classList.remove('has-fab')
  }, [])

  return (
    <button type="button" className="fab" onClick={onClick}>
      <svg className="fab-icon" viewBox="0 0 24 24" aria-hidden="true">
        {icon === 'plus' ? (
          <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <path
            d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span>{label}</span>
    </button>
  )
}
