import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import SpaceCanvas from '../components/SpaceCanvas.jsx'
import Backdrop from '../components/Backdrop.jsx'
import BlackHole from '../three/BlackHole.jsx'
import { BarChart, CompositionBar, LightTravelChart } from '../components/Charts.jsx'
import { PLANET_DIAMETERS } from '../data/planets.js'
import { useExperience } from '../context/Experience.jsx'

gsap.registerPlugin(ScrollTrigger)

const LIGHT_TRAVEL = [
  { name: 'Moon', seconds: 1.28, label: '1.3 seconds' },
  { name: 'Sun', seconds: 499, label: '8 min 19 s' },
  { name: 'Neptune', seconds: 15000, label: '~4.2 hours' },
  { name: 'Proxima Centauri', seconds: 1.338e8, label: '4.24 years' },
  { name: 'Galactic centre', seconds: 8.2e11, label: '~26,000 years' },
  { name: 'Andromeda', seconds: 7.9e13, label: '~2.5 million years' },
  { name: 'Most distant galaxies', seconds: 4.2e17, label: '~13.4 billion years' },
]

const COMPOSITION = [
  { name: 'Dark energy', value: 68.3, color: '#8F7CFF' },
  { name: 'Dark matter', value: 26.8, color: '#2898B4' },
  { name: 'Ordinary matter — everything we see', value: 4.9, color: '#C47E45' },
]

const SPECTRAL = [
  ['O', '> 30,000 K', '#9bb0ff'],
  ['B', '10–30,000 K', '#aabfff'],
  ['A', '7.5–10,000 K', '#cad7ff'],
  ['F', '6–7,500 K', '#f8f7ff'],
  ['G', '5.2–6,000 K', '#fff4ea'],
  ['K', '3.7–5,200 K', '#ffd2a1'],
  ['M', '< 3,700 K', '#ffb07a'],
]

const LIFECYCLE = {
  start: [
    ['Nebula', 54, 'radial-gradient(circle, rgba(155,140,255,.7), rgba(85,69,169,.25) 50%, transparent 70%)'],
    ['Protostar', 22, 'radial-gradient(circle, #fff3d6, #ff9a5c 60%, transparent 72%)'],
    ['Main sequence', 28, 'radial-gradient(circle, #fffbea, #ffd27a 55%, transparent 72%)'],
  ],
  low: [
    ['Red giant', 46, 'radial-gradient(circle, #ffcfa0, #e0532a 55%, transparent 72%)'],
    ['Planetary nebula', 50, 'radial-gradient(circle, #fff 4%, transparent 10%, rgba(79,240,192,.6) 34%, rgba(155,140,255,.35) 52%, transparent 70%)'],
    ['White dwarf', 12, 'radial-gradient(circle, #ffffff, #cfe0ff 55%, transparent 75%)'],
  ],
  high: [
    ['Red supergiant', 60, 'radial-gradient(circle, #ffb27a, #b0261a 55%, transparent 72%)'],
    ['Supernova', 64, 'radial-gradient(circle, #fff 8%, #ffe08a 22%, rgba(255,100,60,.6) 42%, rgba(155,140,255,.3) 58%, transparent 70%)'],
    ['Neutron star or black hole', 14, 'radial-gradient(circle, #000 40%, #9B8CFF 55%, transparent 75%)'],
  ],
}

const GALAXY_TYPES = [
  {
    name: 'Spiral',
    text: 'Rotating discs with arms of young blue stars. The Milky Way is a barred spiral.',
    svg: (
      <g>
        <ellipse cx="60" cy="60" rx="9" ry="9" fill="url(#core)" />
        {[0, 180].map((r) => (
          <path key={r} d="M60 60 C 75 40, 100 50, 98 70 C 96 88, 70 98, 46 90" fill="none" stroke="#9B8CFF" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" filter="url(#blur)" transform={`rotate(${r} 60 60)`} />
        ))}
      </g>
    ),
  },
  {
    name: 'Elliptical',
    text: 'Smooth, ancient star swarms with little gas left to make new stars.',
    svg: <ellipse cx="60" cy="60" rx="42" ry="28" fill="url(#ell)" filter="url(#blur)" />,
  },
  {
    name: 'Lenticular',
    text: 'A bright bulge and a flat disc — but no spiral arms.',
    svg: (
      <g filter="url(#blur)">
        <ellipse cx="60" cy="60" rx="50" ry="7" fill="#9B8CFF" fillOpacity=".5" />
        <ellipse cx="60" cy="60" rx="16" ry="12" fill="url(#core)" />
      </g>
    ),
  },
  {
    name: 'Irregular',
    text: 'Chaotic shapes, often torn by gravity — like the Magellanic Clouds.',
    svg: (
      <g filter="url(#blur)">
        {[
          [40, 50, 14],
          [66, 42, 10],
          [72, 70, 16],
          [48, 78, 9],
          [88, 54, 7],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#5545A9' : '#9B8CFF'} fillOpacity=".7" />
        ))}
      </g>
    ),
  },
]

const NEBULAE = [
  ['Emission', 'Gas ionised by hot young stars glows in its own light — mostly the red of hydrogen.', 'Orion Nebula', '#ff6f9a'],
  ['Reflection', 'Dust that scatters the light of nearby stars, glowing blue like our sky.', 'Pleiades veil', '#7aa0ff'],
  ['Planetary', 'The shell a dying Sun-like star puffs off. Nothing to do with planets.', 'Ring Nebula', '#4ff0c0'],
  ['Dark', 'Cold, dense clouds of dust that block the light behind them.', 'Horsehead Nebula', '#5b6584'],
]

const PHENOMENA = [
  ['Solar eclipse', 'The Moon is 400 times smaller than the Sun — and 400 times closer. A cosmic coincidence lets it cover the disc exactly.'],
  ['Aurorae', 'Charged particles from the solar wind, channelled by Earth’s magnetic field, make oxygen and nitrogen glow green, red and violet.'],
  ['Meteor showers', 'Earth crosses trails of comet dust; grains the size of sand burn up at 70 km/s.'],
  ['Pulsars', 'Neutron stars that sweep beams of radio light across space — some spin over 700 times per second.'],
  ['Gravitational waves', 'Ripples in spacetime from colliding black holes, first detected by LIGO in 2015.'],
  ['Gamma-ray bursts', 'The most energetic explosions known: in seconds they release more energy than the Sun in its entire life.'],
]

function Chapter({ index, kicker, title, children, id }) {
  return (
    <section id={id} className="relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-36" aria-labelledby={`${id}-t`}>
      <div className="reveal mb-12 flex items-baseline gap-5 border-t border-star/10 pt-6">
        <span className="data text-xs text-glow">{index}</span>
        <span className="eyebrow text-muted">{kicker}</span>
      </div>
      <h2 id={`${id}-t`} className="reveal display max-w-4xl text-[clamp(2.2rem,6vw,5.2rem)] font-medium">
        {title}
      </h2>
      <div className="mt-14">{children}</div>
    </section>
  )
}

function CountUp({ to, decimals = 0, suffix = '' }) {
  const ref = useRef(null)
  const { motion } = useExperience()
  useLayoutEffect(() => {
    if (!motion) return
    const obj = { v: 0 }
    const t = gsap.to(obj, {
      v: to,
      duration: 2.2,
      ease: 'power3.out',
      scrollTrigger: { trigger: ref.current, start: 'top 85%' },
      onUpdate: () => ref.current && (ref.current.textContent = obj.v.toFixed(decimals) + suffix),
    })
    return () => t.kill()
  }, [to, decimals, suffix, motion])
  return (
    <span ref={ref}>
      {to.toFixed(decimals)}
      {suffix}
    </span>
  )
}

function InView({ children, className }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '200px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={className}>
      {visible && children}
    </div>
  )
}

export default function CosmicFacts() {
  const { motion } = useExperience()
  const root = useRef(null)

  useLayoutEffect(() => {
    if (!motion) return
    const ctx = gsap.context(() => {
      gsap.from('[data-hero]', { opacity: 0, y: 40, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.4 })
      gsap.utils.toArray('.reveal').forEach((el) => {
        gsap.from(el, { opacity: 0, y: 50, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
      })
      gsap.utils.toArray('[data-orb]').forEach((el, i) => {
        gsap.from(el, { scale: 0, opacity: 0, duration: 1.4, ease: 'expo.out', delay: (i % 3) * 0.12, scrollTrigger: { trigger: el, start: 'top 90%' } })
      })
      gsap.to('[data-parallax]', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: '[data-parallax]', scrub: true } })
    }, root)
    const id = setTimeout(() => ScrollTrigger.refresh(), 600)
    return () => {
      clearTimeout(id)
      ctx.revert()
    }
  }, [motion])

  return (
    <div ref={root} className="relative">
      <Backdrop />

      <div className="relative z-10">
        {/* Hero */}
        <header className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-24 pt-32 md:px-10">
          <p data-hero className="eyebrow">
            05 — Cosmic Facts
          </p>
          <h1 data-hero className="display mt-6 text-[clamp(3rem,10vw,9.5rem)] font-medium">
            The universe,
            <br />
            <span className="text-gradient">in numbers.</span>
          </h1>
          <dl data-hero className="mt-16 grid gap-10 border-t border-star/10 pt-8 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted">Age of the universe</dt>
              <dd className="data mt-2 text-4xl text-star md:text-5xl">
                <CountUp to={13.8} decimals={1} /> <span className="text-base text-muted">billion yrs</span>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Diameter of the observable universe</dt>
              <dd className="data mt-2 text-4xl text-star md:text-5xl">
                <CountUp to={93} /> <span className="text-base text-muted">billion ly</span>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Stars in the Milky Way</dt>
              <dd className="data mt-2 text-4xl text-star md:text-5xl">
                <CountUp to={100} />–400 <span className="text-base text-muted">billion</span>
              </dd>
            </div>
          </dl>
          <div data-hero className="mt-14">
            <CompositionBar parts={COMPOSITION} caption="What the universe is made of (Planck mission)" />
          </div>
        </header>

        {/* Planets */}
        <Chapter id="planets" index="01" kicker="Planets" title={<>Jupiter could hold 1,300 Earths.</>}>
          <div className="grid gap-16 lg:grid-cols-[1fr_1.3fr]">
            <p className="reveal max-w-md text-base leading-relaxed text-star/75">
              Our system splits in two: four small rocky worlds close to the Sun, and four giants of gas and ice beyond the asteroid belt. Mercury is barely
              larger than our Moon; Jupiter is more than twice as massive as all the other planets combined.
            </p>
            <div className="reveal">
              <BarChart data={PLANET_DIAMETERS} caption="Equatorial diameter (km)" />
            </div>
          </div>
        </Chapter>

        {/* Stars */}
        <Chapter id="stars" index="02" kicker="Stars" title={<>Every star is a slow explosion, held together by gravity.</>}>
          <p className="reveal max-w-xl text-base leading-relaxed text-star/75">
            A star’s whole life is written in its mass. Small stars sip their hydrogen for trillions of years; giants burn out in a few million — and die in
            spectacular fashion, forging the iron in your blood and the gold in your rings.
          </p>
          <div className="reveal mt-16 space-y-12" role="list" aria-label="Stellar life cycle">
            {[
              ['Sun-like stars', [...LIFECYCLE.start, ...LIFECYCLE.low]],
              ['Massive stars (> 8 Suns)', [...LIFECYCLE.start, ...LIFECYCLE.high]],
            ].map(([label, steps]) => (
              <div key={label} role="listitem">
                <p className="data mb-6 text-[0.65rem] uppercase tracking-[0.2em] text-muted">{label}</p>
                <ol className="no-scrollbar flex items-center gap-4 overflow-x-auto pb-2">
                  {steps.map(([name, size, bg], i) => (
                    <li key={name + i} className="flex shrink-0 items-center gap-4">
                      <div className="flex w-28 flex-col items-center gap-4 text-center">
                        <div className="flex h-20 items-center justify-center">
                          <div data-orb className="rounded-full" style={{ width: size * 1.3, height: size * 1.3, background: bg }} />
                        </div>
                        <span className="text-xs text-star/80">{name}</span>
                      </div>
                      {i < steps.length - 1 && <span className="hairline mb-8 block w-8 shrink-0" aria-hidden="true" />}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <figure className="reveal mt-20">
            <figcaption className="data mb-4 text-[0.65rem] uppercase tracking-[0.2em] text-muted">Spectral classes — colour reveals temperature</figcaption>
            <ol className="grid grid-cols-7 gap-[2px] overflow-hidden rounded-[4px]">
              {SPECTRAL.map(([cls, temp, c]) => (
                <li key={cls} className="flex flex-col">
                  <span className="h-14" style={{ background: c }} aria-hidden="true" />
                  <span className="display mt-3 text-2xl text-star">{cls}</span>
                  <span className="data text-[0.55rem] text-muted md:text-[0.65rem]">{temp}</span>
                </li>
              ))}
            </ol>
          </figure>
        </Chapter>

        {/* Black holes */}
        <section id="black-holes" className="relative py-24 md:py-36" aria-labelledby="bh-t">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:px-10 lg:grid-cols-2">
            <div>
              <div className="reveal mb-12 flex items-baseline gap-5 border-t border-star/10 pt-6">
                <span className="data text-xs text-glow">03</span>
                <span className="eyebrow text-muted">Black holes</span>
              </div>
              <h2 id="bh-t" className="reveal display text-[clamp(2.2rem,6vw,5.2rem)] font-medium">
                Where light
                <br />
                <span className="text-glow">forgets the way out.</span>
              </h2>
              <p className="reveal mt-8 max-w-md leading-relaxed text-star/75">
                When matter is squeezed past a critical density, its gravity curves spacetime so steeply that nothing — not even light — can climb out. Its
                boundary is the event horizon; the glowing ring around it is gas heated to millions of degrees as it spirals in.
              </p>
              <dl className="reveal mt-10 grid grid-cols-2 gap-6 border-t border-star/10 pt-6">
                {[
                  ['Sagittarius A*', '~4 million Suns', 'Centre of the Milky Way, 26,000 ly away'],
                  ['M87*', '6.5 billion Suns', 'First black hole ever imaged (EHT, 2019)'],
                ].map(([n, m, d]) => (
                  <div key={n}>
                    <dt className="font-display text-lg text-star">{n}</dt>
                    <dd className="data mt-1 text-sm text-glow">{m}</dd>
                    <dd className="mt-2 text-xs text-muted">{d}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <InView className="relative aspect-square w-full [mask-image:radial-gradient(circle,black_45%,transparent_70%)]">
              <div data-parallax className="absolute inset-0">
                <SpaceCanvas camera={{ position: [0, 0.9, 10], fov: 45 }} label="Animated illustration of a black hole and its accretion disk">
                  <BlackHole animate={motion} />
                </SpaceCanvas>
              </div>
            </InView>
          </div>
        </section>

        {/* Galaxies */}
        <Chapter id="galaxies" index="04" kicker="Galaxies" title={<>Islands of stars, adrift in the dark.</>}>
          <svg width="0" height="0" className="absolute" aria-hidden="true">
            <defs>
              <radialGradient id="core">
                <stop offset="0" stopColor="#fff6e6" />
                <stop offset="1" stopColor="#9B8CFF" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ell">
                <stop offset="0" stopColor="#fff1d9" />
                <stop offset=".4" stopColor="#ffc89a" stopOpacity=".6" />
                <stop offset="1" stopColor="#5545A9" stopOpacity="0" />
              </radialGradient>
              <filter id="blur">
                <feGaussianBlur stdDeviation="2.2" />
              </filter>
            </defs>
          </svg>
          <ul className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
            {GALAXY_TYPES.map((g, i) => (
              <li key={g.name} className="reveal">
                <svg viewBox="0 0 120 120" className="h-36 w-36" aria-hidden="true">
                  {g.svg}
                </svg>
                <p className="data mt-4 text-[0.6rem] text-glow">0{i + 1}</p>
                <h3 className="display mt-1 text-2xl">{g.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{g.text}</p>
              </li>
            ))}
          </ul>
        </Chapter>

        {/* Nebulae */}
        <Chapter id="nebulae" index="05" kicker="Nebulae" title={<>Clouds where stars are born — and where they die.</>}>
          <ul className="divide-y divide-star/10 border-y border-star/10">
            {NEBULAE.map(([name, text, ex, c]) => (
              <li key={name} className="reveal grid gap-3 py-8 md:grid-cols-[220px_1fr_200px] md:items-baseline">
                <h3 className="display flex items-center gap-4 text-3xl">
                  <span className="h-3 w-3 rounded-full" style={{ background: c, boxShadow: `0 0 20px ${c}` }} aria-hidden="true" />
                  {name}
                </h3>
                <p className="max-w-lg text-sm leading-relaxed text-star/75">{text}</p>
                <p className="data text-xs text-muted md:text-right">e.g. {ex}</p>
              </li>
            ))}
          </ul>
        </Chapter>

        {/* Phenomena + distances */}
        <Chapter id="phenomena" index="06" kicker="Phenomena" title={<>Looking up is looking back in time.</>}>
          <div className="reveal">
            <LightTravelChart points={LIGHT_TRAVEL} caption="How long light takes to reach Earth (log scale)" />
          </div>
          <ol className="mt-24 grid gap-x-16 gap-y-12 md:grid-cols-2">
            {PHENOMENA.map(([name, text], i) => (
              <li key={name} className="reveal flex gap-6">
                <span className="data pt-2 text-xs text-glow">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="display text-2xl">{name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Chapter>

        <p className="data mx-auto max-w-6xl px-5 pb-28 text-[0.65rem] text-muted md:px-10">
          Sources: NASA Planetary Fact Sheet · ESA Planck 2018 results · Event Horizon Telescope Collaboration · NASA/ESA Hubble & JWST · LIGO Scientific
          Collaboration. Values rounded for readability.
        </p>
      </div>
    </div>
  )
}
