export default function Loader({ label = 'Calibrating instruments' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="css-stars fixed inset-0 z-30 flex flex-col items-center justify-center gap-8 bg-void"
    >
      <div className="relative h-16 w-16" aria-hidden="true">
        <span className="pulse-ring absolute inset-0 rounded-full border border-glow/60" />
        <span className="pulse-ring absolute inset-0 rounded-full border border-glow/40 [animation-delay:1.2s]" />
        <span className="absolute inset-[38%] rounded-full bg-glow shadow-[0_0_24px_#9B8CFF]" />
      </div>
      <p className="eyebrow">{label}…</p>
    </div>
  )
}
