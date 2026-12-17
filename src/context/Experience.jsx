import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'

const ExperienceContext = createContext(null)

const read = (key, fallback) => {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : v === 'true'
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, String(value))
  } catch {
    /* storage unavailable — preference lives for this session only */
  }
}

/** Heuristic for devices that should start in the simplified ("lite") experience. */
function detectLowEnd() {
  if (typeof navigator === 'undefined') return false
  const memory = navigator.deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
  return memory <= 4 || cores <= 4 || (mobile && cores <= 6)
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

export function ExperienceProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()

  const systemReduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  )
  const [motion, setMotionState] = useState(() => read('astra:motion', !systemReduced))
  const [lite, setLiteState] = useState(() => read('astra:lite', detectLowEnd()))
  const [notice, setNotice] = useState(null)
  const [webgl] = useState(webglAvailable)

  const setMotion = useCallback((v) => {
    setMotionState(v)
    write('astra:motion', v)
  }, [])
  const setLite = useCallback((v) => {
    setLiteState(v)
    write('astra:lite', v)
  }, [])

  // Follow live changes of the OS-level setting, unless the visitor chose explicitly.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => {
      try {
        if (localStorage.getItem('astra:motion') !== null) return
      } catch {
        /* ignore */
      }
      setMotionState(!e.matches)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Called by the adaptive performance monitor inside 3D scenes.
  const autoDowngrade = useCallback(() => {
    setLiteState((prev) => {
      if (!prev) {
        setNotice('Simplified mode enabled for smoother performance.')
        setTimeout(() => setNotice(null), 5000)
      }
      return true
    })
  }, [])

  // Cinematic page transition: an iris of light opens, the route swaps behind it, then it dissolves.
  const overlayRef = useRef(null)
  const busy = useRef(false)
  const go = useCallback(
    (to) => {
      if (busy.current || to === location.pathname) return
      const el = overlayRef.current
      if (!motion || !el) {
        navigate(to)
        window.scrollTo(0, 0)
        return
      }
      busy.current = true
      gsap
        .timeline({ onComplete: () => (busy.current = false) })
        .set(el, { display: 'block', opacity: 1, '--r': '0%' })
        .to(el, { '--r': '150%', duration: 0.85, ease: 'power3.in' })
        .add(() => {
          navigate(to)
          window.scrollTo(0, 0)
        })
        .to(el, { opacity: 0, duration: 1.1, ease: 'power2.out', delay: 0.35 })
        .set(el, { display: 'none' })
    },
    [location.pathname, motion, navigate]
  )

  // Move focus to the main region on route change for keyboard & screen-reader users.
  useEffect(() => {
    const main = document.getElementById('main')
    main?.focus({ preventScroll: true })
  }, [location.pathname])

  const value = useMemo(
    () => ({ motion, setMotion, lite, setLite, go, autoDowngrade, webgl, notice }),
    [motion, setMotion, lite, setLite, go, autoDowngrade, webgl, notice]
  )

  return (
    <ExperienceContext.Provider value={value}>
      {children}
      <div ref={overlayRef} className="warp-overlay" aria-hidden="true" />
    </ExperienceContext.Provider>
  )
}

export const useExperience = () => useContext(ExperienceContext)
