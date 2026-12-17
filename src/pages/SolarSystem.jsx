import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Billboard, Html, Line, OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import SpaceCanvas from '../components/SpaceCanvas.jsx'
import Starfield from '../three/Starfield.jsx'
import Planet from '../three/Planet.jsx'
import Sun from '../three/Sun.jsx'
import { mulberry32 } from '../three/noise.js'
import { PLANETS } from '../data/planets.js'
import { useExperience } from '../context/Experience.jsx'

const TAU = Math.PI * 2
const angularSpeed = (period) => TAU / (Math.pow(period, 0.6) * 14)

function OrbitPath({ radius, active }) {
  const points = useMemo(
    () => Array.from({ length: 181 }, (_, i) => [Math.cos((i / 180) * TAU) * radius, 0, Math.sin((i / 180) * TAU) * radius]),
    [radius]
  )
  return <Line points={points} color={active ? '#9B8CFF' : '#5545A9'} lineWidth={active ? 1.4 : 0.8} transparent opacity={active ? 0.9 : 0.32} />
}

function AsteroidBelt({ count, inner = 12.6, outer = 14, clock }) {
  const ref = useRef()
  const geometry = useMemo(() => {
    const rand = mulberry32(9)
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const a = rand() * TAU
      const r = inner + rand() * (outer - inner)
      pos.set([Math.cos(a) * r, (rand() - 0.5) * 0.35, Math.sin(a) * r], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [count, inner, outer])
  useFrame(() => {
    ref.current.rotation.y = clock.current.t * 0.05
  })
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial size={0.045} color="#8f97c2" transparent opacity={0.6} sizeAttenuation depthWrite={false} />
    </points>
  )
}

function SelectionHalo({ radius }) {
  const ref = useRef()
  useFrame((state) => {
    const s = 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.04
    ref.current.scale.setScalar(s)
  })
  return (
    <Billboard>
      <mesh ref={ref}>
        <ringGeometry args={[radius * 1.32, radius * 1.335, 128]} />
        <meshBasicMaterial color="#9B8CFF" transparent opacity={0.55} depthWrite={false} />
      </mesh>
    </Billboard>
  )
}

function OrbitingPlanet({ planet, index, clock, selected, hovered, onSelect, onHover, register, lite, motion }) {
  const group = useRef()
  const offset = useMemo(() => mulberry32(index + 3)() * TAU, [index])
  const { orbit, radius, period, spin, tilt = 0.4 } = planet.scene
  const isSel = selected === index
  const isHover = hovered === index

  useLayoutEffect(() => register(index, group.current), [index, register])

  useFrame(() => {
    const a = offset + clock.current.t * angularSpeed(period)
    group.current.position.set(Math.cos(a) * orbit, 0, -Math.sin(a) * orbit)
  })

  return (
    <>
      <OrbitPath radius={orbit} active={isSel || isHover} />
      <group ref={group}>
        <Planet
          id={planet.id}
          painter={planet.painter}
          options={planet.options}
          radius={radius}
          textureSize={lite ? 256 : 512}
          segments={lite ? 32 : 64}
          spin={spin}
          axialTilt={tilt}
          animate={motion}
          atmosphere={planet.atmosphere}
          rings={planet.rings && { ...planet.rings, inner: planet.rings.inner * radius, outer: planet.rings.outer * radius }}
        />
        {/* Generous invisible hit target so small worlds are easy to pick on touch screens */}
        <mesh
          visible={false}
          onClick={(e) => {
            e.stopPropagation()
            onSelect(index)
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            onHover(index)
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            onHover(null)
            document.body.style.cursor = ''
          }}
        >
          <sphereGeometry args={[Math.max(radius * 1.8, 0.55), 16, 16]} />
        </mesh>
        {isSel && <SelectionHalo radius={radius} />}
        {(!lite || isHover || isSel) && selected === null && (
          <Html position={[0, radius + 0.45, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <span
              className={`data whitespace-nowrap text-[0.6rem] uppercase tracking-[0.25em] transition-colors ${
                isHover ? 'text-star' : 'text-muted/80'
              }`}
            >
              {planet.name}
            </span>
          </Html>
        )}
      </group>
    </>
  )
}

/** Cinematic camera: flies to the selected planet, then follows it while letting the visitor orbit. */
function CameraDirector({ selected, planets, controls, motion, overview }) {
  const { camera, invalidate } = useThree()
  const flying = useRef(true)
  const prev = useMemo(() => new THREE.Vector3(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const desired = useMemo(() => new THREE.Vector3(), [])
  const ORIGIN = useMemo(() => new THREE.Vector3(), [])
  const aim = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const { size } = useThree()

  useEffect(() => {
    flying.current = true
    invalidate()
    const c = controls.current
    const stop = () => (flying.current = false)
    c?.addEventListener('start', stop)
    return () => c?.removeEventListener('start', stop)
  }, [selected, controls, invalidate, overview])

  useFrame((_, delta) => {
    const c = controls.current
    if (!c) return
    const k = motion ? 1 - Math.exp(-delta * 2.4) : 1

    if (selected === null) {
      if (flying.current) {
        camera.position.lerp(overview, k)
        c.target.lerp(ORIGIN, k)
        if (camera.position.distanceTo(overview) < 0.05) flying.current = false
        else invalidate()
      }
    } else {
      const planet = PLANETS[selected]
      const obj = planets.current[selected]
      if (!obj) return
      obj.getWorldPosition(p)
      if (flying.current) {
        // Sit on the day side (between Sun and planet, slightly off-axis) for a 3/4-lit portrait
        const r = planet.scene.radius * (planet.rings ? 2.3 : 1)
        const dist = r * 6 + 1.4
        const out = p.clone().normalize()
        const side = new THREE.Vector3(-out.z, 0, out.x)
        desired
          .copy(p)
          .addScaledVector(out, -dist * 0.62)
          .addScaledVector(side, dist * 0.72)
          .add(new THREE.Vector3(0, dist * 0.3, 0))
        // Frame the planet away from the info panel (left on desktop, upper half on mobile)
        const forward = look.subVectors(p, desired).normalize()
        const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize()
        const portrait = size.width / size.height < 0.9
        if (portrait) aim.copy(camera.up).multiplyScalar(-dist * 0.22)
        else aim.copy(right).multiplyScalar(dist * 0.3)
        camera.position.lerp(desired, k)
        c.target.lerp(look.copy(p).add(aim), k)
        if (camera.position.distanceTo(desired) < 0.03) flying.current = false
        invalidate()
      } else {
        // Follow mode: carry the camera along the planet's orbit
        camera.position.add(desired.subVectors(p, prev))
        c.target.copy(p).add(aim)
      }
      prev.copy(p)
    }
    c.update()
  })
  return null
}

function SolarScene({ selected, setSelected, playing, lite, motion }) {
  const controls = useRef()
  const planets = useRef([])
  const clock = useRef({ t: 0, scale: playing ? 1 : 0 })
  const [hovered, setHovered] = useState(null)
  const { size } = useThree()
  const portrait = size.width / size.height < 0.9
  const overview = useMemo(() => (portrait ? new THREE.Vector3(0, 52, 74) : new THREE.Vector3(0, 27, 50)), [portrait])
  const register = useCallback((i, obj) => (planets.current[i] = obj), [])

  useFrame((_, delta) => {
    const target = playing ? (selected !== null ? 0.15 : 1) : 0
    const c = clock.current
    c.scale += (target - c.scale) * Math.min(1, delta * 2)
    c.t += Math.min(delta, 0.1) * c.scale
  })

  return (
    <>
      <Starfield count={lite ? 2500 : 7000} radius={420} />
      <ambientLight intensity={0.18} color="#8f97c2" />
      <Sun radius={2.4} animate={motion} onClick={() => setSelected(null)} />
      {PLANETS.map((planet, i) => (
        <OrbitingPlanet
          key={planet.id}
          planet={planet}
          index={i}
          clock={clock}
          selected={selected}
          hovered={hovered}
          onSelect={setSelected}
          onHover={setHovered}
          register={register}
          lite={lite}
          motion={motion}
        />
      ))}
      <AsteroidBelt count={lite ? 600 : 2200} clock={clock} />
      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.2}
        maxDistance={110}
        maxPolarAngle={Math.PI * 0.85}
        rotateSpeed={0.6}
      />
      <CameraDirector selected={selected} planets={planets} controls={controls} motion={motion} overview={overview} />
    </>
  )
}

function InfoPanel({ index, onClose, onStep, motion }) {
  const ref = useRef(null)
  const planet = PLANETS[index]
  useLayoutEffect(() => {
    if (!motion || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.from('[data-in]', { opacity: 0, y: 24, duration: 0.9, ease: 'expo.out', stagger: 0.05, delay: 0.15 })
      gsap.from('[data-name] [data-char]', { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.03 })
    }, ref)
    return () => ctx.revert()
  }, [index, motion])

  return (
    <aside
      ref={ref}
      aria-live="polite"
      aria-label={`${planet.name} details`}
      className="pointer-events-auto absolute inset-x-0 bottom-28 max-h-[48svh] overflow-y-auto px-5 md:bottom-auto md:left-auto md:right-8 md:top-28 md:max-h-[calc(100svh-15rem)] md:w-[380px] md:px-0"
    >
      <div className="rounded-3xl border border-star/10 bg-void/55 p-6 backdrop-blur-xl md:bg-transparent md:p-0 md:backdrop-blur-0 md:border-0">
        <div data-in className="flex items-center justify-between">
          <p className="eyebrow">
            Planet {String(index + 1).padStart(2, '0')} / 08
          </p>
          <button type="button" onClick={onClose} className="btn-ghost" aria-label="Close details and return to overview">
            Close ✕
          </button>
        </div>
        <h2 data-name className="display mt-3 text-[clamp(3rem,7vw,5.5rem)] font-medium" aria-label={planet.name}>
          <span aria-hidden="true">
            {[...planet.name].map((c, i) => (
              <span key={i} className="mask">
                <span data-char>{c}</span>
              </span>
            ))}
          </span>
        </h2>
        <p data-in className="mt-2 max-w-xs font-display text-lg font-light text-star/75">
          {planet.tagline}
        </p>
        <div data-in className="hairline my-6" />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          {Object.entries(planet.data).map(([k, v]) => (
            <div data-in key={k}>
              <dt className="data text-[0.6rem] uppercase tracking-[0.2em] text-muted">{k}</dt>
              <dd className="data mt-1 text-sm text-star">{v}</dd>
            </div>
          ))}
        </dl>
        <p data-in className="mt-6 border-l border-glow/60 pl-4 text-sm leading-relaxed text-star/80">
          {planet.fact}
        </p>
        <div data-in className="mt-6 flex gap-6">
          <button type="button" className="btn-ghost" onClick={() => onStep(-1)}>
            ← Prev
          </button>
          <button type="button" className="btn-ghost" onClick={() => onStep(1)}>
            Next →
          </button>
        </div>
      </div>
    </aside>
  )
}

export default function SolarSystem() {
  const { lite, motion } = useExperience()
  const [selected, setSelected] = useState(null)
  const [playing, setPlaying] = useState(motion)
  const intro = useRef(null)

  const step = useCallback((d) => setSelected((s) => ((s ?? (d > 0 ? -1 : 0)) + d + PLANETS.length) % PLANETS.length), [])

  // Keyboard navigation — the whole system is explorable without a mouse.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select')) return
      if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Escape') setSelected(null)
      else if (/^[1-8]$/.test(e.key)) setSelected(Number(e.key) - 1)
      else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault()
        setPlaying((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step])

  useLayoutEffect(() => {
    if (!motion) return
    const ctx = gsap.context(() => {
      gsap.from('[data-intro]', { opacity: 0, y: 30, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.6 })
    }, intro)
    return () => ctx.revert()
  }, [motion])

  return (
    <section ref={intro} className="relative h-[100svh] min-h-[560px] w-full overflow-hidden" aria-labelledby="solar-title">
      <SpaceCanvas
        camera={{ position: [0, 60, 90], fov: 45, near: 0.05, far: 2000 }}
        frameloop={motion || playing ? 'always' : 'demand'}
        label="Interactive 3D model of the Sun and the eight planets on their orbits"
      >
        <SolarScene selected={selected} setSelected={setSelected} playing={playing} lite={lite} motion={motion} />
      </SpaceCanvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-void to-transparent" />

      {/* Heading */}
      <div
        className={`pointer-events-none absolute left-5 top-24 max-w-md transition-opacity duration-700 md:left-10 md:top-32 ${
          selected !== null ? 'opacity-0' : ''
        }`}
      >
        <p data-intro className="eyebrow">
          02 — Solar System
        </p>
        <h1 id="solar-title" data-intro className="display mt-4 text-[clamp(2.2rem,5vw,4.2rem)] font-medium">
          Eight worlds,
          <br />
          <span className="text-glow">one star.</span>
        </h1>
        <p data-intro className="mt-4 hidden text-sm leading-relaxed text-muted md:block">
          Drag to orbit · Scroll to zoom · Select a planet
          <br />
          <span className="data text-[0.65rem] tracking-wider">Keys: ← → · 1–8 · Esc · Space</span>
        </p>
      </div>

      {selected !== null && <InfoPanel key={selected} index={selected} onClose={() => setSelected(null)} onStep={step} motion={motion} />}

      {/* Planet rail */}
      <div className="absolute inset-x-0 bottom-0 px-5 pb-16 md:px-10 md:pb-8">
        <div className="flex items-end justify-between gap-6">
          <nav aria-label="Planets" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
            {PLANETS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(selected === i ? null : i)}
                aria-pressed={selected === i}
                className={`group flex shrink-0 flex-col items-start gap-2 rounded-2xl px-3 py-2 text-left transition-colors ${
                  selected === i ? 'bg-star/10' : 'hover:bg-star/5'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: p.color, boxShadow: `0 0 10px ${p.color}` }} />
                  <span className="data text-[0.6rem] text-muted">0{i + 1}</span>
                </span>
                <span className={`font-display text-sm tracking-wide ${selected === i ? 'text-star' : 'text-star/60 group-hover:text-star'}`}>
                  {p.name}
                </span>
              </button>
            ))}
          </nav>
          <div className="hidden shrink-0 items-center gap-5 pb-2 md:flex">
            <button type="button" className="btn-ghost" aria-pressed={!playing} onClick={() => setPlaying((p) => !p)}>
              {playing ? '❚❚ Pause orbits' : '▶ Play orbits'}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setSelected(null)} disabled={selected === null}>
              ◎ Overview
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
