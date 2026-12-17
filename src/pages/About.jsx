import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Backdrop from '../components/Backdrop.jsx'
import SplitTitle from '../components/SplitTitle.jsx'
import { useExperience } from '../context/Experience.jsx'

gsap.registerPlugin(ScrollTrigger)

const PRINCIPLES = [
  ['Wonder first', 'Science is the material, emotion is the medium. Every scene is composed like an image before it is explained like a lesson.'],
  ['The object is the interface', '3D bodies are the protagonists: you select a planet by touching it, travel by flying, create by sculpting light.'],
  ['Restraint', 'Negative space, few words, a strict palette. The universe is loud enough.'],
  ['Open to everyone', 'Keyboard navigation, reduced-motion support, a lite rendering mode and data tables behind every chart.'],
]

const STACK = [
  ['React', 'Application architecture, code-split routes'],
  ['Three.js · React Three Fiber', 'Real-time 3D scenes and custom GLSL shaders'],
  ['GSAP', 'Cinematic transitions, camera flights, scroll choreography'],
  ['Tailwind CSS', 'Design tokens and responsive layout'],
  ['Procedural generation', 'Planet surfaces, rings and nebulae painted in code — zero image assets'],
  ['Blender (next step)', 'Procedural bodies are isolated components, ready to be swapped for GLTF models exported from Blender'],
]

const SOURCES = [
  ['NASA Planetary Fact Sheet', 'nssdc.gsfc.nasa.gov/planetary/factsheet'],
  ['NASA Science — Solar System & Universe', 'science.nasa.gov'],
  ['ESA — Planck & Gaia missions', 'esa.int'],
  ['NASA/ESA Hubble & James Webb Space Telescopes', 'esahubble.org · webbtelescope.org'],
  ['European Southern Observatory', 'eso.org'],
  ['Event Horizon Telescope Collaboration', 'eventhorizontelescope.org'],
  ['International Astronomical Union', 'iau.org'],
]

export default function About() {
  const { motion } = useExperience()
  const root = useRef(null)

  useLayoutEffect(() => {
    if (!motion) return
    const ctx = gsap.context(() => {
      gsap.from('[data-char]', { yPercent: 115, duration: 1.3, ease: 'expo.out', stagger: 0.02, delay: 0.4 })
      gsap.from('[data-hero]', { opacity: 0, y: 30, duration: 1.2, ease: 'expo.out', delay: 1 })
      gsap.utils.toArray('.reveal').forEach((el) =>
        gsap.from(el, { opacity: 0, y: 40, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
      )
    }, root)
    return () => ctx.revert()
  }, [motion])

  return (
    <div ref={root} className="relative">
      <Backdrop colorB="#3a2f86" />
      <div className="relative z-10 mx-auto max-w-6xl px-5 md:px-10">
        <header className="flex min-h-[90svh] flex-col justify-end pb-20 pt-32">
          <p className="eyebrow">06 — About</p>
          <SplitTitle lines={['A museum', 'with no walls.']} className="display mt-6 text-[clamp(3rem,10vw,9rem)] font-medium" lineClassName="last:text-glow" />
          <p data-hero className="mt-10 max-w-xl font-display text-xl font-light leading-snug text-star/80 md:text-2xl">
            ASTRA is an experimental web experience at the meeting point of graphic design, interactive technology and astronomy — a place to feel the scale
            of the cosmos before measuring it.
          </p>
        </header>

        <section className="border-t border-star/10 py-24" aria-labelledby="phil">
          <div className="grid gap-12 md:grid-cols-[200px_1fr]">
            <h2 id="phil" className="eyebrow reveal">
              Philosophy
            </h2>
            <ol className="grid gap-x-14 gap-y-14 sm:grid-cols-2">
              {PRINCIPLES.map(([t, d], i) => (
                <li key={t} className="reveal">
                  <span className="data text-xs text-glow">0{i + 1}</span>
                  <h3 className="display mt-2 text-3xl">{t}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-star/10 py-24" aria-labelledby="art">
          <div className="grid gap-12 md:grid-cols-[200px_1fr]">
            <h2 id="art" className="eyebrow reveal">
              Artistic aim
            </h2>
            <blockquote className="reveal display text-[clamp(1.8rem,4vw,3.4rem)] font-light leading-[1.08] text-star/90">
              “To turn astronomical data into something you can <span className="text-glow">feel</span> — a contemporary digital museum, a science-fiction
              voyage and a generative artwork at once.”
            </blockquote>
          </div>
        </section>

        <section className="border-t border-star/10 py-24" aria-labelledby="tech">
          <div className="grid gap-12 md:grid-cols-[200px_1fr]">
            <h2 id="tech" className="eyebrow reveal">
              Technology
            </h2>
            <dl className="divide-y divide-star/10">
              {STACK.map(([k, v]) => (
                <div key={k} className="reveal grid gap-2 py-5 sm:grid-cols-[280px_1fr]">
                  <dt className="font-display text-lg text-star">{k}</dt>
                  <dd className="text-sm text-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="border-t border-star/10 py-24" aria-labelledby="src">
          <div className="grid gap-12 md:grid-cols-[200px_1fr]">
            <h2 id="src" className="eyebrow reveal">
              Scientific sources
            </h2>
            <ul className="divide-y divide-star/10">
              {SOURCES.map(([k, v]) => (
                <li key={k} className="reveal flex flex-col justify-between gap-1 py-5 sm:flex-row sm:items-baseline">
                  <span className="text-star">{k}</span>
                  <span className="data text-xs text-muted">{v}</span>
                </li>
              ))}
            </ul>
            <p className="reveal text-xs leading-relaxed text-muted md:col-start-2">
              Scales, distances and colours in the 3D scenes are artistically compressed so that everything fits on one screen. Figures in the data panels
              follow the sources above and are rounded for a general audience.
            </p>
          </div>
        </section>

        <footer className="flex flex-col gap-4 border-t border-star/10 py-16 pb-28 md:flex-row md:items-center md:justify-between">
          <p className="font-display text-sm tracking-[0.42em] text-star">ASTRA</p>
          <p className="data text-xs text-muted">Explore the Unknown — a digital art direction project · 2026</p>
        </footer>
      </div>
    </div>
  )
}
