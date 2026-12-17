import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import SpaceCanvas from '../components/SpaceCanvas.jsx'
import Starfield from '../three/Starfield.jsx'
import Sun from '../three/Sun.jsx'
import { GalaxyPoints, StarCluster, generateGalaxy } from '../three/Galaxy.jsx'
import { NebulaClouds } from '../three/Nebula.jsx'
import { glowTexture } from '../three/textures.js'
import { DEEP_SPACE } from '../data/deepspace.js'
import { useExperience } from '../context/Experience.jsx'

function GlowStar({ color = '#ffffff', scale = 1, ...props }) {
  const map = useMemo(() => glowTexture(), [])
  return (
    <group {...props}>
      <sprite scale={scale}>
        <spriteMaterial map={map} color={color} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite scale={scale * 4}>
        <spriteMaterial map={map} color={color} transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  )
}

const ORION_COLORS = ['#ff5f97', '#ff9a76', '#8a6bff', '#46c6d6', '#ff6f6f']
const PLEIADES_DUST = ['#5b7bff', '#8fb2ff', '#3a4fd0']
const PLEIADES_STARS = ['#e6efff', '#cfe0ff', '#bcd2ff']
const OMEGA_COLORS = ['#fff1d1', '#ffd79a', '#ffc27a', '#dfe8ff']
const BETELGEUSE = ['#4a0905', '#c2361a', '#ffa357']

function Andromeda({ lite, motion, ...props }) {
  const data = useMemo(
    () =>
      generateGalaxy({
        count: lite ? 22000 : 80000,
        radius: 7,
        arms: 2,
        spin: 0.85,
        randomness: 0.5,
        thickness: 0.3,
        colors: ['#ffe4bd', '#b7a6ff', '#25296e'],
        seed: 31,
      }),
    [lite]
  )
  return (
    <group {...props} rotation={[0.55, 0.3, 0.2]}>
      <GalaxyPoints data={data} size={2.6} speed={0.05} animate={motion} />
      <GlowStar color="#ffd9a8" scale={3.2} />
      <NebulaClouds count={lite ? 8 : 18} spread={[12, 0.6, 12]} scale={[3, 6]} colors={['#5545A9', '#2a2f7a', '#ffcf9a']} opacity={0.22} seed={4} animate={motion} />
    </group>
  )
}

function Orion({ lite, motion, ...props }) {
  return (
    <group {...props}>
      <NebulaClouds count={lite ? 18 : 46} spread={[12, 7, 5]} scale={[3, 9]} colors={ORION_COLORS} opacity={0.55} seed={8} animate={motion} />
      {[
        [0.4, 0.3, 1],
        [-0.3, 0.1, 1.2],
        [0.1, -0.35, 0.9],
        [-0.1, 0.5, 1.1],
      ].map((p, i) => (
        <GlowStar key={i} position={p} color="#dfe8ff" scale={0.9} />
      ))}
      <StarCluster count={lite ? 400 : 1200} radius={6} concentration={1.4} colors={PLEIADES_STARS} size={2.4} seed={12} animate={motion} />
    </group>
  )
}

function Pleiades({ lite, motion, ...props }) {
  const sisters = [
    [-2.4, 1.2, 0],
    [-0.8, 1.8, -1],
    [0.6, 1.1, 0.5],
    [1.9, 0.4, -0.4],
    [0.2, -0.6, 1],
    [-1.6, -0.5, -0.6],
    [2.6, -1.3, 0.2],
  ]
  return (
    <group {...props}>
      <NebulaClouds count={lite ? 10 : 26} spread={[9, 6, 4]} scale={[3, 7]} colors={PLEIADES_DUST} opacity={0.3} seed={21} animate={motion} />
      {sisters.map((p, i) => (
        <GlowStar key={i} position={p} color="#cfe0ff" scale={1.1 + (i % 3) * 0.25} />
      ))}
      <StarCluster count={lite ? 300 : 900} radius={6} concentration={1.2} colors={PLEIADES_STARS} size={2.2} seed={5} animate={motion} />
    </group>
  )
}

function Betelgeuse({ motion, ...props }) {
  return (
    <group {...props}>
      <Sun radius={3} colors={BETELGEUSE} corona="#ff4a1f" coronaScale={4.2} light={false} animate={motion} />
    </group>
  )
}

function Omega({ lite, motion, ...props }) {
  return (
    <group {...props}>
      <StarCluster count={lite ? 14000 : 60000} radius={5.5} concentration={2.8} colors={OMEGA_COLORS} size={1.8} seed={2} animate={motion} />
      <GlowStar color="#ffe2b0" scale={4} />
    </group>
  )
}

const COMPONENTS = { andromeda: Andromeda, orion: Orion, pleiades: Pleiades, betelgeuse: Betelgeuse, omega: Omega }

/** GSAP-driven flights between objects; the visitor can still orbit around each one. */
function Voyage({ index, motion }) {
  const { camera, invalidate } = useThree()
  const controls = useRef()
  const first = useRef(true)

  useEffect(() => {
    const obj = DEEP_SPACE[index]
    const target = new THREE.Vector3(...obj.position)
    const dest = target.clone().add(new THREE.Vector3(...obj.view))
    const c = controls.current
    if (!c) return
    if (first.current || !motion) {
      first.current = false
      camera.position.copy(dest)
      c.target.copy(target)
      c.update()
      invalidate()
      return
    }
    c.enabled = false
    const tl = gsap.timeline({ onComplete: () => (c.enabled = true), onUpdate: () => c.update() })
    tl.to(camera.position, { x: dest.x, y: dest.y, z: dest.z, duration: 2.8, ease: 'power3.inOut' }, 0)
      .to(c.target, { x: target.x, y: target.y, z: target.z, duration: 2.8, ease: 'power3.inOut' }, 0)
      .to(camera, { fov: 70, duration: 1.4, ease: 'power2.in', onUpdate: () => camera.updateProjectionMatrix() }, 0)
      .to(camera, { fov: 50, duration: 1.4, ease: 'power2.out', onUpdate: () => camera.updateProjectionMatrix() }, 1.4)
    return () => {
      tl.kill()
      c.enabled = true
    }
  }, [index, motion, camera, invalidate])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      minDistance={5}
      maxDistance={40}
      autoRotate={motion}
      autoRotateSpeed={0.25}
    />
  )
}

export default function DeepSpace() {
  const { lite, motion } = useExperience()
  const [index, setIndex] = useState(0)
  const root = useRef(null)
  const obj = DEEP_SPACE[index]

  const step = useCallback((d) => setIndex((i) => (i + d + DEEP_SPACE.length) % DEEP_SPACE.length), [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1)
      else if (/^[1-5]$/.test(e.key)) setIndex(Number(e.key) - 1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step])

  // Text choreography on each arrival
  useLayoutEffect(() => {
    if (!motion) return
    const ctx = gsap.context(() => {
      gsap.from('[data-swap]', { opacity: 0, y: 30, filter: 'blur(8px)', duration: 1.2, ease: 'expo.out', stagger: 0.07, delay: 0.9 })
    }, root)
    return () => ctx.revert()
  }, [index, motion])

  return (
    <section ref={root} className="relative h-[100svh] min-h-[560px] w-full overflow-hidden" aria-labelledby="deep-title">
      <SpaceCanvas camera={{ position: [6, 7, 16], fov: 50, near: 0.1, far: 3000 }} label={`3D view of ${obj.name}, ${obj.kind}`}>
        <Starfield count={lite ? 3000 : 9000} radius={700} position={[135, 0, -45]} size={1.2} />
        {DEEP_SPACE.map((o) => {
          const C = COMPONENTS[o.id]
          return <C key={o.id} position={o.position} lite={lite} motion={motion} />
        })}
        <Voyage index={index} motion={motion} />
      </SpaceCanvas>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(7,9,22,0.85)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-void via-void/50 to-transparent md:h-1/2" />

      <p className="eyebrow absolute left-5 top-24 md:left-10 md:top-32">03 — Deep Space</p>

      {/* Object story */}
      <article className="absolute inset-x-0 bottom-0 px-5 pb-20 md:bottom-8 md:left-10 md:max-w-xl md:px-0 md:pb-10" aria-live="polite">
        <p data-swap className="data text-xs uppercase tracking-[0.25em] text-glow">
          {String(index + 1).padStart(2, '0')} · {obj.kind} · {obj.catalog}
        </p>
        <h1 id="deep-title" data-swap className="display mt-3 text-[clamp(2.6rem,7vw,6rem)] font-medium">
          {obj.name}
        </h1>
        <p data-swap className="mt-4 max-w-lg text-sm leading-relaxed text-star/75 md:text-base">
          {obj.text}
        </p>
        <dl data-swap className="mt-6 grid grid-cols-2 gap-4 border-t border-star/10 pt-5 sm:grid-cols-4">
          {Object.entries(obj.data).map(([k, v]) => (
            <div key={k}>
              <dt className="data text-[0.58rem] uppercase tracking-[0.2em] text-muted">{k}</dt>
              <dd className="data mt-1 text-[0.8rem] text-star">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex items-center gap-6 md:hidden">
          <button type="button" className="btn-ghost" onClick={() => step(-1)}>
            ← Prev
          </button>
          <button type="button" className="btn-ghost" onClick={() => step(1)}>
            Next →
          </button>
        </div>
      </article>

      {/* Waypoint index */}
      <nav aria-label="Deep space destinations" className="absolute right-10 top-1/2 hidden -translate-y-1/2 md:block">
        <ol className="space-y-1">
          {DEEP_SPACE.map((o, i) => (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index ? 'true' : undefined}
                className="group flex w-full items-center justify-end gap-4 py-2 text-right"
              >
                <span className={`font-display text-sm transition-colors ${i === index ? 'text-star' : 'text-star/40 group-hover:text-star/80'}`}>
                  {o.name}
                </span>
                <span className="data w-5 text-[0.6rem] text-muted">0{i + 1}</span>
                <span
                  className={`block h-px transition-all duration-700 ${i === index ? 'w-12 bg-glow' : 'w-4 bg-star/30 group-hover:w-8'}`}
                />
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex justify-end gap-6">
          <button type="button" className="btn-ghost" onClick={() => step(-1)} aria-label="Previous destination">
            ← Prev
          </button>
          <button type="button" className="btn-ghost" onClick={() => step(1)} aria-label="Next destination">
            Next →
          </button>
        </div>
        <p className="data mt-6 text-right text-[0.6rem] tracking-wider text-muted">Drag to orbit · ← → to travel</p>
      </nav>
    </section>
  )
}
