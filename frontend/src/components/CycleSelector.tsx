import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import CycleIcon from './CycleIcon'
import { cycleByCode, cycles, type CycleCode } from '../cycles'
import './CycleSelector.css'

const STEP = 360 / cycles.length
const AUTO_DELAY = 4800
const PAUSE_AFTER_TOUCH = 12000

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function CycleSelector() {
  const navigate = useNavigate()
  const initial = Math.max(0, cycles.findIndex((c) => c === cycleByCode(localStorage.getItem('cycle'))))
  const [index, setIndex] = useState(initial)
  const [counts, setCounts] = useState<Partial<Record<CycleCode, number>>>({})

  const ringRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const angleRef = useRef(-initial * STEP)
  const targetRef = useRef(-initial * STEP)
  const indexRef = useRef(initial)
  const rafRef = useRef(0)
  const lastRef = useRef(0)
  const pauseUntilRef = useRef(0)
  const hoverRef = useRef(false)
  const dragRef = useRef<number | null>(null)
  const swipedAtRef = useRef(0)

  const draw = useCallback((angle: number) => {
    const ring = ringRef.current
    if (!ring) return
    const width = ring.clientWidth
    const rx = Math.min(width * 0.4, 300)
    const rz = Math.min(width * 0.3, 200)
    itemRefs.current.forEach((el, i) => {
      if (!el) return
      const theta = ((i * STEP + angle) * Math.PI) / 180
      const depth = (Math.cos(theta) + 1) / 2
      const x = Math.sin(theta) * rx
      const z = Math.cos(theta) * rz
      const y = (1 - depth) * -34
      const scale = 0.78 + 0.22 * depth
      el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) scale(${scale})`
      el.style.opacity = String(0.3 + 0.7 * depth)
      el.style.zIndex = String(Math.round(depth * 100))
    })
  }, [])

  const loop = useCallback(
    (time: number) => {
      const dt = Math.min(0.05, (time - lastRef.current) / 1000 || 0.016)
      lastRef.current = time
      const diff = targetRef.current - angleRef.current
      if (Math.abs(diff) < 0.02) {
        angleRef.current = targetRef.current
        draw(angleRef.current)
        rafRef.current = 0
        return
      }
      angleRef.current += diff * (1 - Math.exp(-dt / 0.22))
      draw(angleRef.current)
      rafRef.current = requestAnimationFrame(loop)
    },
    [draw],
  )

  const select = useCallback(
    (next: number, manual = true) => {
      const n = cycles.length
      const target = ((next % n) + n) % n
      let delta = (((target - indexRef.current) % n) + n) % n
      if (delta === n - 1) delta = -1
      targetRef.current -= delta * STEP
      indexRef.current = target
      setIndex(target)
      if (manual) pauseUntilRef.current = Date.now() + PAUSE_AFTER_TOUCH
      if (reducedMotion()) {
        angleRef.current = targetRef.current
        draw(angleRef.current)
      } else if (!rafRef.current) {
        lastRef.current = performance.now()
        rafRef.current = requestAnimationFrame(loop)
      }
    },
    [draw, loop],
  )

  useLayoutEffect(() => {
    draw(angleRef.current)
    const ring = ringRef.current
    if (!ring || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => draw(angleRef.current))
    observer.observe(ring)
    return () => observer.disconnect()
  }, [draw])

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  useEffect(() => {
    if (reducedMotion()) return
    const id = window.setInterval(() => {
      if (document.hidden || hoverRef.current || Date.now() < pauseUntilRef.current) return
      select(indexRef.current + 1, false)
    }, AUTO_DELAY)
    return () => window.clearInterval(id)
  }, [select])

  useEffect(() => {
    api
      .get<Partial<Record<CycleCode, number>>>('/publications/resume')
      .then(({ data }) => setCounts(data))
      .catch(() => undefined)
  }, [])

  const current = cycles[index]
  const openCycle = (i: number) => navigate(`/cycle/${cycles[i].slug}`)

  const handleItem = (i: number) => {
    if (Date.now() - swipedAtRef.current < 350) return
    if (i === indexRef.current) openCycle(i)
    else select(i)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragRef.current = e.clientX
    pauseUntilRef.current = Date.now() + PAUSE_AFTER_TOUCH
  }

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragRef.current
    dragRef.current = null
    if (start === null) return
    const dx = e.clientX - start
    if (Math.abs(dx) > 40) {
      swipedAtRef.current = Date.now()
      select(indexRef.current + (dx < 0 ? 1 : -1))
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      select(indexRef.current + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      select(indexRef.current - 1)
    }
  }

  const count = counts[current.code]
  const countLabel =
    count === undefined ? ' ' : `${count} publication${count > 1 ? 's' : ''}`

  return (
    <section className="cs" aria-label="Choix du cycle">
      <div
        className="cs-stage"
        role="group"
        aria-label="Cycles scolaires"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (dragRef.current = null)}
        onMouseEnter={() => (hoverRef.current = true)}
        onMouseLeave={() => {
          hoverRef.current = false
          pauseUntilRef.current = Date.now() + 3000
        }}
      >
        <div className="cs-ring" ref={ringRef}>
          {cycles.map((c, i) => (
            <button
              key={c.code}
              type="button"
              ref={(el) => {
                itemRefs.current[i] = el
              }}
              className={`cs-item${i === index ? ' is-front' : ''}`}
              onClick={() => handleItem(i)}
              aria-label={i === index ? `Ouvrir le cycle ${c.nom}` : `Sélectionner ${c.nom}`}
            >
              <span className="cs-fill" />
              <CycleIcon code={c.code} />
            </button>
          ))}
        </div>

        <div className="cs-label" key={current.code} aria-live="polite">
          <strong>{current.nom}</strong>
          <span>{current.desc}</span>
          <em>{countLabel}</em>
        </div>
      </div>

      <svg className="cs-arc" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 2A50 44 0 0 0 100 2" vectorEffect="non-scaling-stroke" />
      </svg>

      <span className="cs-tri" aria-hidden="true" />
      <h2 className="cs-pick">Choisissez un cycle</h2>

      <div className="cs-dots">
        {cycles.map((c, i) => (
          <button
            key={c.code}
            type="button"
            className={`cs-dot${i === index ? ' is-on' : ''}`}
            onClick={() => select(i)}
            aria-pressed={i === index}
          >
            <span className="cs-dot-c">
              <CycleIcon code={c.code} />
            </span>
            <span className="cs-dot-t">{c.nom}</span>
          </button>
        ))}
      </div>

      <button type="button" className="cs-go" onClick={() => openCycle(index)}>
        Voir les publications · {current.nom}
      </button>
    </section>
  )
}
