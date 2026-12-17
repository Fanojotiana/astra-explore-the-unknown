import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import SpaceCanvas from '../components/SpaceCanvas.jsx'
import SplitTitle from '../components/SplitTitle.jsx'
import Starfield from '../three/Starfield.jsx'
import Planet from '../three/Planet.jsx'
import { NebulaBackdrop } from '../three/Nebula.jsx'
import { useExperience } from '../context/Experience.jsx'
import { ROUTES } from '../components/Nav.jsx'

const HERO = {
  painter: 'gas',
  options: {
    palette: ['#121433', '#1f2460', '#33308a', '#5545A9', '#7465d6', '#9B8CFF', '#bfb6ff', '#dfe6ff'],
    seed: 42,
    bands: 5,
    turbulence: 0.32,
    storm: { x: 0.6, y: 0.32, z: 0.72, r: 0.16, color: '#e8ecff' },
  },
  rings: { inner: 2.25, outer: 3.6, palette: ['#2a2466', '#9B8CFF', '#D9E4FF', '#5545A9'], tilt: 0, id: 'astra', opacity: 0.85 },
}
const MOON = { palette: ['#1b1d33', '#4a4d6e', '#8a8fb5', '#c9cfee'], seed: 77, scale: 3 }

/** Camera rig: intro dolly, mouse parallax and warp push. */
function Rig({ warp, motion }) {
  const { camera, size } = useThree()
  const intro = useRef({ v: motion ? 1 : 0 })
  const look = useMemo(() => new THREE.Vector3(0, 0.2, 0), [])

  useLayoutEffect(() => {
    if (!motion) return
    const t = gsap.to(intro.current, { v: 0, duration: 3.2, ease: 'expo.out', delay: 0.2 })
    return () => t.kill()
  }, [motion])

  useFrame((state, delta) => {
    const portrait = size.width / size.height < 0.9
    const baseZ = portrait ? 12.5 : 8.4
    const k = 1 - Math.exp(-delta * 2.2)
    const px = motion ? state.pointer.x : 0
    const py = motion ? state.pointer.y : 0
    const z = baseZ + intro.current.v * 10 - warp.current.push * (baseZ - 2.6)
    camera.position.x += (px * 0.9 - camera.position.x) * k
    camera.position.y += (0.4 + py * 0.55 - camera.position.y) * k
    camera.position.z = z
    camera.lookAt(look)
    camera.updateProjectionMatrix()
  })
  return null
}

function HeroWorld({ lite, motion, warp }) {
  const group = useRef()
  const moonPivot = useRef()

  useFrame((state, delta) => {
    if (!motion) return
    // Planet leans gently against the pointer for depth
    group.current.rotation.x += (-state.pointer.y * 0.12 - group.current.rotation.x) * 0.03
    group.current.rotation.z += (state.pointer.x * 0.08 - group.current.rotation.z) * 0.03
    moonPivot.current.rotation.y += delta * 0.18 * (1 + warp.current.push * 6)
  })

  return (
    <group ref={group} position={[0, 0.2, 0]}>
      <Planet
        id="astra-hero"
        painter={HERO.painter}
        options={HERO.options}
        radius={1.75}
        textureSize={lite ? 512 : 1024}
        segments={lite ? 48 : 96}
        spin={0.06}
        animate={motion}
        axialTilt={-0.32}
        rotation={[0.36, 0, 0]}
        atmosphere={{ color: '#9B8CFF', intensity: 1.35, halo: 1.22 }}
        rings={HERO.rings}
      />
      <group ref={moonPivot} rotation={[0.35, 0.8, 0.18]}>
        <Planet id="astra-moon" painter="rocky" options={MOON} radius={0.2} position={[4.6, 0, 0]} spin={0.2} animate={motion} atmosphere={{ color: '#D9E4FF', intensity: 0.5, halo: 1.1 }} />
      </group>
    </group>
  )
}

export default function Home() {
  const { go, motion, lite } = useExperience()
  const warp = useRef({ speed: 1, push: 0 })
  const root = useRef(null)

  // Editorial intro choreography
  useLayoutEffect(() => {
    if (!motion) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.5 })
      tl.from('[data-char]', { yPercent: 115, rotate: 6, duration: 1.3, ease: 'expo.out', stagger: 0.025 })
        .from('[data-fade]', { opacity: 0, y: 18, duration: 1.1, ease: 'power3.out', stagger: 0.1 }, '-=0.9')
        .from('[data-line]', { scaleX: 0, transformOrigin: 'left', duration: 1.4, ease: 'expo.inOut' }, '-=1.2')
    }, root)
    return () => ctx.revert()
  }, [motion])

  const start = () => {
    if (!motion) return go('/solar-system')
    const tl = gsap.timeline()
    tl.to(warp.current, { speed: 70, duration: 1.4, ease: 'power3.in' }, 0)
      .to(warp.current, { push: 1, duration: 1.4, ease: 'power3.in' }, 0)
      .to('[data-ui]', { opacity: 0, y: -12, duration: 0.6, stagger: 0.04, ease: 'power2.in' }, 0)
      .add(() => go('/solar-system'), 0.75)
  }

  return (
    <section ref={root} className="relative h-[100svh] min-h-[560px] w-full overflow-hidden" aria-labelledby="home-title">
      <SpaceCanvas camera={{ position: [0, 0.4, 18], fov: 42, near: 0.1, far: 1000 }} label="A violet ringed gas giant floating among drifting stars">
        <NebulaBackdrop animate={motion} intensity={1} />
        <Starfield count={lite ? 2500 : 9000} flow speedRef={warp} size={1} />
        <ambientLight intensity={0.06} />
        <directionalLight position={[-6, 3, 5]} intensity={2.6} color="#eef2ff" />
        <pointLight position={[6, -2, -6]} intensity={40} color="#5545A9" />
        <HeroWorld lite={lite} motion={motion} warp={warp} />
        <Rig warp={warp} motion={motion} />
      </SpaceCanvas>

      {/* Gradient veils for legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-void via-void/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-void/80 to-transparent" />

      {/* Side metadata */}
      <aside data-ui className="absolute right-10 top-1/2 hidden -translate-y-1/2 xl:block" aria-label="Object data">
        <dl data-fade className="data space-y-3 text-[0.68rem] uppercase tracking-[0.18em]">
          {[
            ['Object', 'Astra·01'],
            ['Class', 'Gas giant'],
            ['Rings', '3,600 km'],
            ['Status', 'Artistic render'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-10 border-b border-star/10 pb-2">
              <dt className="text-muted">{k}</dt>
              <dd className="text-star">{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
      <p data-ui data-fade className="data absolute left-10 top-1/2 hidden -translate-y-1/2 -rotate-90 origin-left text-[0.62rem] uppercase tracking-[0.35em] text-muted xl:block">
        RA 05h 35m 17s — Dec −05° 23′ 28″
      </p>

      {/* Hero copy */}
      <div className="absolute inset-x-0 bottom-0 px-5 pb-20 md:px-10 md:pb-14">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div data-ui>
            <p data-fade className="eyebrow mb-5">ASTRA — Explore the Unknown</p>
            <SplitTitle
              id="home-title"
              lines={['Discover the', 'Infinite Universe']}
              className="display text-[clamp(2.6rem,8.4vw,8.2rem)] font-medium uppercase"
              lineClassName="last:text-glow"
            />
          </div>

          <div data-ui className="flex max-w-sm flex-col items-start gap-6 lg:items-end lg:pb-3 lg:text-right">
            <div data-line className="hairline w-40" />
            <p data-fade className="font-display text-xl font-light text-star/80 md:text-2xl">
              A journey beyond the visible.
            </p>
            <button data-fade type="button" onClick={start} className="btn-cosmic">
              <span>Start exploring</span>
              <svg width="18" height="10" viewBox="0 0 18 10" fill="none" aria-hidden="true">
                <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1" />
              </svg>
            </button>
          </div>
        </div>

        {/* Chapter rail */}
        <nav data-ui aria-label="Chapters" className="no-scrollbar mt-10 hidden gap-8 overflow-x-auto border-t border-star/10 pt-5 md:flex">
          {ROUTES.slice(1).map((r, i) => (
            <a
              key={r.to}
              data-fade
              href={r.to}
              onClick={(e) => {
                e.preventDefault()
                go(r.to)
              }}
              className="btn-ghost flex shrink-0 items-baseline gap-2"
            >
              <span className="text-glow/70">0{i + 2}</span> {r.label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  )
}
