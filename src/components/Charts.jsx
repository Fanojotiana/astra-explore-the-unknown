import { useState } from 'react'

/*
 * Lightweight, accessible SVG charts for the editorial pages.
 * Single-series charts use one hue; text always uses text tokens, never series color.
 */

function Tooltip({ x, y, children }) {
  return (
    <div
      className="data pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-lg border border-star/15 bg-void/95 px-3 py-2 text-[0.7rem] text-star shadow-xl"
      style={{ left: x, top: y }}
      role="status"
    >
      {children}
    </div>
  )
}

function TableToggle({ show, onToggle }) {
  return (
    <button type="button" onClick={onToggle} className="btn-ghost text-[0.6rem]" aria-pressed={show}>
      {show ? 'View as chart' : 'View as table'}
    </button>
  )
}

function DataTable({ caption, head, rows }) {
  return (
    <table className="data w-full text-left text-xs">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-star/15 text-muted">
          {head.map((h) => (
            <th key={h} scope="col" className="py-2 font-normal uppercase tracking-wider">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-star/5">
            {r.map((c, i) => (
              <td key={i} className="py-2 text-star">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Horizontal bars: magnitude comparison (planet diameters). */
export function BarChart({ data, unit = 'km', caption, color = '#9B8CFF' }) {
  const [hover, setHover] = useState(null)
  const [table, setTable] = useState(false)
  const max = Math.max(...data.map((d) => d[1]))
  const rowH = 34
  const labelW = 86
  const W = 640
  const H = data.length * rowH
  const maxIndex = data.findIndex((d) => d[1] === max)

  return (
    <figure className="relative">
      <div className="mb-4 flex items-center justify-between">
        <figcaption className="data text-[0.65rem] uppercase tracking-[0.2em] text-muted">{caption}</figcaption>
        <TableToggle show={table} onToggle={() => setTable((t) => !t)} />
      </div>
      {table ? (
        <DataTable caption={caption} head={['Planet', `Diameter (${unit})`]} rows={data.map(([n, v]) => [n, v.toLocaleString('en')])} />
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={caption}>
            {[0.25, 0.5, 0.75, 1].map((g) => (
              <line key={g} x1={labelW + (W - labelW - 70) * g} x2={labelW + (W - labelW - 70) * g} y1={0} y2={H} stroke="#D9E4FF" strokeOpacity="0.06" />
            ))}
            {data.map(([name, v], i) => {
              const w = Math.max(4, ((W - labelW - 70) * v) / max)
              const y = i * rowH + rowH / 2
              const active = hover === i
              return (
                <g
                  key={name}
                  tabIndex={0}
                  aria-label={`${name}: ${v.toLocaleString('en')} ${unit}`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className="cursor-default outline-none"
                >
                  <rect x={0} y={i * rowH} width={W} height={rowH} fill="transparent" />
                  <text x={0} y={y + 4} className="font-sans" fontSize="12" fill={active ? '#D9E4FF' : '#8F97C2'}>
                    {name}
                  </text>
                  <rect x={labelW} y={y - 5} width={w} height={10} rx={4} fill={color} fillOpacity={hover === null || active ? 1 : 0.35} />
                  {(i === maxIndex || active) && (
                    <text x={labelW + w + 8} y={y + 4} fontSize="11" fill="#D9E4FF" className="font-mono">
                      {v.toLocaleString('en')} {unit}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>
      )}
    </figure>
  )
}

/** Log-scale dot strip: how long light takes to reach us. */
export function LightTravelChart({ points, caption }) {
  const [hover, setHover] = useState(null)
  const [table, setTable] = useState(false)
  const minL = 0
  const maxL = 18
  const W = 1000
  const H = 170
  const x = (s) => 20 + ((Math.log10(s) - minL) / (maxL - minL)) * (W - 40)
  const ticks = [
    [1, '1 s'],
    [60, '1 min'],
    [3600, '1 h'],
    [86400, '1 day'],
    [3.156e7, '1 yr'],
    [3.156e10, '1,000 yr'],
    [3.156e13, '1 M yr'],
    [3.156e16, '1 B yr'],
  ]

  return (
    <figure className="relative">
      <div className="mb-4 flex items-center justify-between">
        <figcaption className="data text-[0.65rem] uppercase tracking-[0.2em] text-muted">{caption}</figcaption>
        <TableToggle show={table} onToggle={() => setTable((t) => !t)} />
      </div>
      {table ? (
        <DataTable caption={caption} head={['Object', 'Light travel time']} rows={points.map((p) => [p.name, p.label])} />
      ) : (
        <div className="no-scrollbar relative overflow-x-auto">
          <div className="relative min-w-[680px]">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={caption}>
              <line x1={20} x2={W - 20} y1={90} y2={90} stroke="#D9E4FF" strokeOpacity="0.2" />
              {ticks.map(([s, l]) => (
                <g key={l}>
                  <line x1={x(s)} x2={x(s)} y1={86} y2={94} stroke="#D9E4FF" strokeOpacity="0.3" />
                  <text x={x(s)} y={160} textAnchor="middle" fontSize="11" fill="#8F97C2" className="font-mono">
                    {l}
                  </text>
                </g>
              ))}
              {points.map((p, i) => {
                const cx = x(p.seconds)
                const up = i % 2 === 0
                const active = hover === i
                return (
                  <g
                    key={p.name}
                    tabIndex={0}
                    aria-label={`${p.name}: ${p.label}`}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="outline-none"
                  >
                    <circle cx={cx} cy={90} r={16} fill="transparent" />
                    <line x1={cx} x2={cx} y1={up ? 56 : 98} y2={up ? 82 : 122} stroke="#9B8CFF" strokeOpacity="0.4" />
                    <circle cx={cx} cy={90} r={active ? 7 : 5} fill="#9B8CFF" stroke="#070916" strokeWidth="2" />
                    <text x={cx} y={up ? 46 : 138} textAnchor="middle" fontSize="12" fill={active ? '#D9E4FF' : '#B8BFE0'} className="font-sans">
                      {p.name}
                    </text>
                  </g>
                )
              })}
            </svg>
            {hover !== null && (
              <Tooltip x={`${(x(points[hover].seconds) / W) * 100}%`} y={(90 / H) * 100 + '%'}>
                <span className="text-muted">{points[hover].name}</span> · {points[hover].label}
              </Tooltip>
            )}
          </div>
        </div>
      )}
    </figure>
  )
}

/** Part-to-whole bar (cosmic composition) — direct-labelled, 2px gaps between segments. */
export function CompositionBar({ parts, caption }) {
  const [hover, setHover] = useState(null)
  return (
    <figure>
      <figcaption className="data mb-4 text-[0.65rem] uppercase tracking-[0.2em] text-muted">{caption}</figcaption>
      <div className="flex h-3 w-full gap-[2px]" role="list" aria-label={caption}>
        {parts.map((p, i) => (
          <div
            key={p.name}
            role="listitem"
            tabIndex={0}
            aria-label={`${p.name}: ${p.value}%`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="h-full rounded-[4px] outline-none transition-opacity"
            style={{ width: `${p.value}%`, background: p.color, opacity: hover === null || hover === i ? 1 : 0.4 }}
          />
        ))}
      </div>
      <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {parts.map((p) => (
          <li key={p.name} className="flex items-start gap-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden="true" />
            <span>
              <span className="data block text-2xl text-star">{p.value}%</span>
              <span className="text-sm text-muted">{p.name}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
