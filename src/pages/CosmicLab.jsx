import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import SpaceCanvas from '../components/SpaceCanvas.jsx'
import Starfield from '../three/Starfield.jsx'
import { GalaxyPoints, generateGalaxy } from '../three/Galaxy.jsx'
import { NebulaClouds } from '../three/Nebula.jsx'
import { glowTexture } from '../three/textures.js'
import { useExperience } from '../context/Experience.jsx'

const PALETTES = [
  { id: 'violet', name: 'Violet Drift', stars: ['#fff1dc', '#9B8CFF', '#171B40'], nebula: ['#5545A9', '#9B8CFF', '#2a2f7a'], core: '#ffd9b8' },
  { id: 'ember', name: 'Solar Ember', stars: ['#fff4d6', '#ff8a4c', '#5a1030'], nebula: ['#ff5a3c', '#ffb36b', '#7a1d4a'], core: '#ffd28a' },
  { id: 'aurora', name: 'Aurora', stars: ['#e9fff6', '#4ff0c0', '#1b2a8a'], nebula: ['#2fd6a8', '#3a5bff', '#7a4dff'], core: '#d6fff2' },
  { id: 'ice', name: 'Glacier', stars: ['#ffffff', '#8fb6ff', '#0f1a4a'], nebula: ['#4d7bff', '#9cc4ff', '#1c2f80'], core: '#e6f0ff' },
  { id: 'rose', name: 'Nova Rose', stars: ['#fff0f6', '#ff6fb5', '#3a1470'], nebula: ['#ff4f9a', '#a35bff', '#ff9bc8'], core: '#ffd6ea' },
  { id: 'mono', name: 'Silver Ink', stars: ['#ffffff', '#b8bfd9', '#3a3f5c'], nebula: ['#6b7194', '#d9e4ff', '#2b2f45'], core: '#ffffff' },
]

const DEFAULTS = { palette: 'violet', count: 60000, arms: 4, spin: 1.1, randomness: 0.4, speed: 0.25, nebula: 0.55, glow: 1, size: 1, tilt: 0.45, seed: 7 }

function LabGalaxy({ params, lite, motion }) {
  const palette = PALETTES.find((p) => p.id === params.palette)
  const count = lite ? Math.min(params.count, 35000) : params.count
  const data = useMemo(
    () =>
      generateGalaxy({
        count,
        radius: 5,
        arms: params.arms,
        spin: params.spin,
        randomness: params.randomness,
        colors: palette.stars,
        seed: params.seed,
      }),
    [count, params.arms, params.spin, params.randomness, palette, params.seed]
  )
  const glow = useMemo(() => glowTexture(), [])
  const nebulaCount = Math.round(params.nebula * (lite ? 14 : 34))

  return (
    <group rotation={[params.tilt, 0, params.tilt * 0.3]}>
      <GalaxyPoints data={data} size={2.2 * params.size} speed={params.speed} brightness={0.55 + params.glow * 0.6} animate={motion} />
      {nebulaCount > 0 && (
        <NebulaClouds
          key={`${params.seed}-${palette.id}-${nebulaCount}`}
          count={nebulaCount}
          spread={[9, 1.2, 9]}
          scale={[2.5, 6.5]}
          colors={palette.nebula}
          opacity={0.08 + params.nebula * 0.3}
          seed={params.seed}
          animate={motion}
        />
      )}
      <sprite scale={1.5 + params.glow * 3.5}>
        <spriteMaterial map={glow} color={palette.core} transparent opacity={0.35 + params.glow * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite scale={4 + params.glow * 8}>
        <spriteMaterial map={glow} color={palette.nebula[0]} transparent opacity={0.08 + params.glow * 0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  )
}

function Slider({ label, value, min, max, step, onChange, format = (v) => v }) {
  const id = `s-${label.replace(/\s+/g, '-').toLowerCase()}`
  const fill = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="data text-[0.62rem] uppercase tracking-[0.2em] text-muted">
          {label}
        </label>
        <output htmlFor={id} className="data text-xs text-star">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="astra-range mt-2"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--fill': `${fill}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

const rand = (a, b) => a + Math.random() * (b - a)

export default function CosmicLab() {
  const { lite, motion } = useExperience()
  const [params, setParams] = useState(DEFAULTS)
  const deferred = useDeferredValue(params)
  const [panelOpen, setPanelOpen] = useState(false)
  const [status, setStatus] = useState('')
  const glRef = useRef(null)
  const root = useRef(null)
  const set = (k) => (v) => setParams((p) => ({ ...p, [k]: v }))
  const palette = PALETTES.find((p) => p.id === params.palette)

  useLayoutEffect(() => {
    if (!motion) return
    const ctx = gsap.context(() => {
      gsap.from('[data-intro]', { opacity: 0, x: -30, duration: 1.1, ease: 'expo.out', stagger: 0.04, delay: 0.5 })
    }, root)
    return () => ctx.revert()
  }, [motion])

  const compose = () => {
    setParams({
      palette: PALETTES[Math.floor(Math.random() * PALETTES.length)].id,
      count: Math.round(rand(30000, 120000) / 1000) * 1000,
      arms: Math.floor(rand(2, 7)),
      spin: +rand(-2.4, 2.4).toFixed(2),
      randomness: +rand(0.15, 0.9).toFixed(2),
      speed: +rand(0.05, 0.6).toFixed(2),
      nebula: +rand(0.2, 1).toFixed(2),
      glow: +rand(0.5, 1.8).toFixed(2),
      size: +rand(0.7, 1.5).toFixed(2),
      tilt: +rand(0.1, 1.1).toFixed(2),
      seed: Math.floor(Math.random() * 99999),
    })
    setStatus('New composition generated.')
  }

  const exportImage = () => {
    const state = glRef.current
    if (!state) return
    state.gl.render(state.scene, state.camera)
    const src = state.gl.domElement
    const out = document.createElement('canvas')
    out.width = src.width
    out.height = src.height
    const ctx = out.getContext('2d')
    ctx.drawImage(src, 0, 0)
    const s = out.width / 1600
    ctx.fillStyle = 'rgba(217,228,255,0.85)'
    ctx.font = `600 ${Math.round(26 * s)}px "Space Grotesk", sans-serif`
    ctx.letterSpacing = `${Math.round(10 * s)}px`
    ctx.fillText('ASTRA', 48 * s, out.height - 84 * s)
    ctx.letterSpacing = '0px'
    ctx.font = `${Math.round(15 * s)}px "IBM Plex Mono", monospace`
    ctx.fillStyle = 'rgba(155,140,255,0.9)'
    ctx.fillText(
      `COSMIC LAB · GALAXY #${params.seed} · ${palette.name.toUpperCase()} · ${params.arms} ARMS · ${params.count.toLocaleString('en')} STARS`,
      48 * s,
      out.height - 50 * s
    )
    out.toBlob((blob) => {
      if (!blob) return setStatus('Export failed — please try again.')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `astra-galaxy-${params.seed}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
      setStatus(`Saved astra-galaxy-${params.seed}.png`)
    }, 'image/png')
  }

  return (
    <section ref={root} className="relative h-[100svh] min-h-[560px] w-full overflow-hidden" aria-labelledby="lab-title">
      <SpaceCanvas
        camera={{ position: [0, 5, 11], fov: 45 }}
        gl={{ preserveDrawingBuffer: true }}
        onCreated={(state) => (glRef.current = state)}
        label="Your generated galaxy"
      >
        <Starfield count={lite ? 1500 : 4000} radius={300} />
        <LabGalaxy params={deferred} lite={lite} motion={motion} />
        <OrbitControls makeDefault enablePan={false} enableDamping minDistance={4} maxDistance={30} autoRotate={motion} autoRotateSpeed={0.35} />
      </SpaceCanvas>

      {/* Title */}
      <div className="pointer-events-none absolute right-5 top-24 text-right md:right-10 md:top-32">
        <p className="eyebrow">04 — Cosmic Lab</p>
        <h1 id="lab-title" className="display mt-3 text-[clamp(2rem,4.5vw,3.8rem)] font-medium">
          Compose
          <br />
          <span className="text-glow">your galaxy.</span>
        </h1>
        <p className="data mt-3 text-[0.65rem] tracking-wider text-muted">
          #{params.seed} · {palette.name}
        </p>
      </div>

      {/* Actions */}
      <div className="absolute bottom-16 right-5 flex flex-col items-end gap-3 md:bottom-20 md:right-10 md:flex-row md:items-center">
        <button type="button" onClick={compose} className="btn-cosmic">
          ✦ Generate composition
        </button>
        <button type="button" onClick={exportImage} className="btn-cosmic border-star/30">
          ↓ Export PNG
        </button>
      </div>
      <p aria-live="polite" className="data absolute bottom-6 left-5 text-[0.65rem] text-glow md:left-10">
        {status}
      </p>

      {/* Mobile toggle */}
      <button
        type="button"
        className="btn-ghost absolute left-5 top-24 rounded-full border border-star/20 px-4 py-2 md:hidden"
        aria-expanded={panelOpen}
        aria-controls="lab-panel"
        onClick={() => setPanelOpen((o) => !o)}
      >
        {panelOpen ? 'Hide controls' : 'Controls'}
      </button>

      {/* Control panel */}
      <form
        id="lab-panel"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Galaxy parameters"
        className={`absolute left-5 right-5 top-36 max-h-[52svh] overflow-y-auto rounded-3xl border border-star/10 bg-void/70 p-5 backdrop-blur-xl md:bottom-10 md:left-10 md:right-auto md:top-32 md:block md:max-h-none md:w-[300px] md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-0 ${
          panelOpen ? 'block' : 'hidden'
        }`}
      >
        <div data-intro>
          <p id="palette-label" className="data mb-3 text-[0.62rem] uppercase tracking-[0.2em] text-muted">
            Palette
          </p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby="palette-label">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={params.palette === p.id}
                onClick={() => set('palette')(p.id)}
                className={`group flex flex-col items-start gap-1.5 rounded-xl border p-2 text-left transition-colors ${
                  params.palette === p.id ? 'border-glow/80' : 'border-star/10 hover:border-star/30'
                }`}
              >
                <span className="block h-6 w-full rounded-md" style={{ background: `linear-gradient(110deg, ${p.stars[0]}, ${p.stars[1]} 45%, ${p.nebula[0]} 70%, ${p.stars[2]})` }} />
                <span className="data text-[0.55rem] uppercase tracking-wider text-star/70">{p.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-5">
          <div data-intro>
            <Slider label="Star density" value={params.count} min={5000} max={lite ? 35000 : 150000} step={1000} onChange={set('count')} format={(v) => v.toLocaleString('en')} />
          </div>
          <div data-intro>
            <Slider label="Spiral arms" value={params.arms} min={1} max={8} step={1} onChange={set('arms')} />
          </div>
          <div data-intro>
            <Slider label="Arm twist" value={params.spin} min={-3} max={3} step={0.05} onChange={set('spin')} format={(v) => v.toFixed(2)} />
          </div>
          <div data-intro>
            <Slider label="Chaos" value={params.randomness} min={0.05} max={1.2} step={0.01} onChange={set('randomness')} format={(v) => v.toFixed(2)} />
          </div>
          <div data-intro>
            <Slider label="Particle speed" value={params.speed} min={0} max={1.5} step={0.01} onChange={set('speed')} format={(v) => `${v.toFixed(2)}×`} />
          </div>
          <div data-intro>
            <Slider label="Nebula" value={params.nebula} min={0} max={1} step={0.01} onChange={set('nebula')} format={(v) => `${Math.round(v * 100)}%`} />
          </div>
          <div data-intro>
            <Slider label="Luminosity" value={params.glow} min={0} max={2} step={0.01} onChange={set('glow')} format={(v) => v.toFixed(2)} />
          </div>
          <div data-intro>
            <Slider label="Star size" value={params.size} min={0.4} max={2.5} step={0.01} onChange={set('size')} format={(v) => v.toFixed(2)} />
          </div>
          <div data-intro>
            <Slider label="Inclination" value={params.tilt} min={0} max={1.5} step={0.01} onChange={set('tilt')} format={(v) => `${Math.round((v * 180) / Math.PI)}°`} />
          </div>
          <div data-intro className="flex gap-5 pt-1">
            <button type="button" className="btn-ghost" onClick={() => set('seed')(Math.floor(Math.random() * 99999))}>
              ↻ New seed
            </button>
            <button type="button" className="btn-ghost" onClick={() => setParams(DEFAULTS)}>
              Reset
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
