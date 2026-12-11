import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

type Verrou = { lock?: (o: string) => Promise<void>; unlock?: () => void }

const verrou = () => screen.orientation as unknown as Verrou

export function usePaysage(cible: RefObject<HTMLElement | null>) {
  const [paysage, setPaysage] = useState(false)
  const natif = useRef(false)

  const quitter = useCallback(() => {
    natif.current = false
    try {
      verrou().unlock?.()
    } catch {
      natif.current = false
    }
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    setPaysage(false)
  }, [])

  const agrandir = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await cible.current?.requestFullscreen()
    } catch {
      return
    }
  }, [cible])

  const tourner = useCallback(async () => {
    if (paysage) {
      quitter()
      return
    }
    setPaysage(true)
    try {
      if (cible.current && document.fullscreenEnabled && !document.fullscreenElement) {
        await cible.current.requestFullscreen()
        natif.current = true
      }
    } catch {
      natif.current = false
    }
    try {
      const o = verrou()
      if (!o.lock) throw new Error('lock')
      await o.lock('landscape')
    } catch {
      if (natif.current && document.fullscreenElement) {
        natif.current = false
        await document.exitFullscreen().catch(() => undefined)
      }
    }
  }, [paysage, quitter, cible])

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && natif.current) quitter()
    }
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      quitter()
    }
  }, [quitter])

  return { paysage, tourner, quitter, agrandir }
}
