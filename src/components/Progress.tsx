import type { ReactNode } from 'react'
import { stepMinutes } from '../lib/plan'
import type { Step } from '../lib/state'

// The workout's shape. Each step is a segment as long as the time it takes, coloured by
// kind: cardio, strength or stretch. During a workout, steps still to come are faded.
export function SessionStrip({ steps, current }: { steps: Step[]; current?: number }) {
  const status = (i: number) => (current === undefined ? '' : i < current ? 'past' : i === current ? 'now' : 'next')
  return (
    <div className="strip" aria-hidden>
      {steps.map((s, i) => (
        <span key={i} className={`is-${s.type} ${status(i)}`} style={{ flexGrow: stepMinutes(s) }} />
      ))}
    </div>
  )
}

// The same strip closed into a ring, for a finished workout.
export function SessionRing({ steps, size, children }: { steps: Step[]; size: number; children?: ReactNode }) {
  const stroke = 10
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const lengths = steps.map(stepMinutes)
  const total = lengths.reduce((sum, m) => sum + m, 0) || 1
  const gap = steps.length > 1 ? 3 : 0
  // Where each segment starts along the ring
  const starts = lengths.map((_, i) => (lengths.slice(0, i).reduce((sum, m) => sum + m, 0) / total) * c)
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {steps.length === 0 && <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />}
          {steps.map((s, i) => {
            const dash = Math.max((lengths[i] / total) * c - gap, 1)
            return (
              <circle key={i} className={`is-${s.type}`} cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke}
                strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-starts[i]} />
            )
          })}
          {/* Wipes away clockwise on load, so the ring draws itself */}
          <circle className="ring-cover" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke + 2}
            strokeDasharray={c} style={{ ['--c' as string]: c }} />
        </g>
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}

// Countdown ring: full when the timer starts, empty when it ends.
export function TimerRing({ left, total, size, children }: { left: number; total: number; size: number; children: ReactNode }) {
  const stroke = 6
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const frac = total > 0 ? Math.min(1, left / total) : 0
  return (
    <div className="ring timer" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
          <circle className="ring-fill" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke}
            strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
        </g>
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}

// Signal bars, filled up to `level` (1-4): training experience, or the stage you're on.
export function Bars({ level }: { level: number }) {
  return (
    <span className="bars" aria-hidden>
      {[1, 2, 3, 4].map((b) => (
        <span key={b} className={b <= level ? 'on' : ''} />
      ))}
    </span>
  )
}
