import { useExperience } from '../context/Experience.jsx'

/** Persistent accessibility & performance switches, bottom-right of every page. */
export default function Settings() {
  const { motion, setMotion, lite, setLite, notice } = useExperience()
  return (
    <>
      <div
        role="group"
        aria-label="Experience settings"
        className="fixed bottom-6 right-8 z-50 hidden items-center gap-1 rounded-full border border-star/10 bg-void/60 px-2 py-1 backdrop-blur-md lg:flex"
      >
        <button
          type="button"
          className="btn-ghost rounded-full px-3 py-1.5 text-[0.6rem]"
          aria-pressed={motion}
          onClick={() => setMotion(!motion)}
          title="Toggle animations"
        >
          Motion {motion ? 'On' : 'Off'}
        </button>
        <span className="h-3 w-px bg-star/15" aria-hidden="true" />
        <button
          type="button"
          className="btn-ghost rounded-full px-3 py-1.5 text-[0.6rem]"
          aria-pressed={lite}
          onClick={() => setLite(!lite)}
          title="Simplified rendering for slower devices"
        >
          {lite ? 'Lite' : 'High'} Quality
        </button>
      </div>
      <div aria-live="polite" className="pointer-events-none fixed left-4 right-4 top-20 z-50 flex justify-center lg:bottom-16 lg:left-auto lg:right-8 lg:top-auto">
        {notice && (
          <p className="data rounded-full border border-glow/30 bg-void/80 px-4 py-2 text-[0.65rem] tracking-wider text-star backdrop-blur">
            {notice}
          </p>
        )}
      </div>
    </>
  )
}
