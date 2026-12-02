import { useState } from 'react'
import { ExerciseAnim } from '../components/ExerciseAnim'
import { Icon } from '../components/Icon'
import { SessionStrip, TimerRing } from '../components/Progress'
import { Sheet } from '../components/Sheet'
import { Stepper } from '../components/Stepper'
import { completeSet, giveFeedback, nextStep, setLoad, swapCurrent } from '../lib/actions'
import { dateKey } from '../lib/dates'
import { alertDone, formatClock, unlockAudio, useCountdown, useWakeLock } from '../lib/device'
import type { Need } from '../data/equipment'
import { PHASE_NAME, cardioStage, exercise, isAvailable, missingAt, phaseOf } from '../lib/plan'
import { currentLoad } from '../lib/progression'
import type { AppState, Feedback, Step } from '../lib/state'

type Update = (fn: (s: AppState) => AppState) => void

type Props = {
  state: AppState
  update: Update
  onPause: () => void
  onInfo: (id: string) => void
}

export function Run({ state, update, onPause, onInfo }: Props) {
  useWakeLock()
  const a = state.active!
  const step = a.steps[a.stepIndex]

  return (
    <main className="screen run">
      <header className="run-head">
        <button type="button" className="icon-btn" aria-label="Pause workout" onClick={onPause}>
          <Icon name="close" />
        </button>
        <SessionStrip steps={a.steps} current={a.stepIndex} />
        <span className="run-count" aria-label={`Step ${a.stepIndex + 1} of ${a.steps.length}`}>
          {a.stepIndex + 1}<span className="muted">/{a.steps.length}</span>
        </span>
      </header>

      {/* Keyed so timers and local UI reset on every new step or swap */}
      <StepView key={`${a.stepIndex}-${step.exerciseId}`} step={step} state={state} update={update} onInfo={onInfo} />
    </main>
  )
}

function StepView({ step, state, update, onInfo }: { step: Step; state: AppState; update: Update; onInfo: (id: string) => void }) {
  const def = exercise(step.exerciseId)
  const [swapOpen, setSwapOpen] = useState(false)
  const today = dateKey()
  const missing = state.settings ? missingAt(state.active!.place, state.settings) : []
  const options = swapOptions(step, missing)

  return (
    <>
      <button type="button" className="anim-btn" onClick={() => onInfo(def.id)} aria-label="How to do it">
        <ExerciseAnim id={def.id} />
      </button>

      <section className={`run-body is-${step.type}`}>
        <div className="title">
          <p className="phase-name">{PHASE_NAME[phaseOf(step)]}</p>
          <h1>{def.name}</h1>
          {'unavailable' in step && step.unavailable && (
            <p className="muted small">Instead of {exercise(step.unavailable).name.toLowerCase()}</p>
          )}
        </div>
        <div className="tools">
          <button type="button" className="tool" onClick={() => onInfo(def.id)}>
            <Icon name="info" size={18} /> How
          </button>
          {options.length > 0 && (
            <button type="button" className="tool" onClick={() => setSwapOpen(true)}>
              <Icon name="swap" size={18} /> Swap
            </button>
          )}
          <button type="button" className="tool" onClick={() => update((s) => nextStep(s, today))}>
            <Icon name="skip" size={18} /> Skip
          </button>
        </div>

        {step.type === 'cardio' && <CardioStep step={step} state={state} update={update} />}
        {step.type === 'strength' && <StrengthStep step={step} state={state} update={update} />}
        {step.type === 'stretch' && <StretchStep step={step} update={update} />}
      </section>

      {swapOpen && (
        <SwapSheet
          step={step}
          options={options}
          onClose={() => setSwapOpen(false)}
          onPick={(id, always) => update((s) => swapCurrent(s, id, always))}
        />
      )}
    </>
  )
}

function CardioStep({ step, state, update }: { step: Extract<Step, { type: 'cardio' }>; state: AppState; update: Update }) {
  const def = exercise(step.exerciseId)
  const settings = def.kind === 'cardio' ? def.settings(cardioStage(state.progress)) : []
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const left = useCountdown(endsAt, alertDone)
  const finished = endsAt !== null && left === 0

  return (
    <div className="target">
      {endsAt === null ? (
        <div className="stats">
          <Stat value={step.minutes} label="min" />
        </div>
      ) : (
        <TimerRing left={left} total={step.minutes * 60} size={200}>
          <span className="big">{finished ? 'Done' : formatClock(left)}</span>
        </TimerRing>
      )}
      <div className="settings-chips">
        {settings.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>

      {endsAt === null && (
        <button
          type="button"
          className="btn btn-block"
          onClick={() => {
            unlockAudio()
            setEndsAt(Date.now() + step.minutes * 60_000)
          }}
        >
          <Icon name="play" size={16} /> Start timer
        </button>
      )}

      <button type="button" className="btn btn-primary btn-block btn-xl" onClick={() => update((s) => nextStep(s, dateKey()))}>
        Next
      </button>
    </div>
  )
}

// Timed hold. For one-sided stretches the timer runs once per side, with a beep to switch.
function StretchStep({ step, update }: { step: Extract<Step, { type: 'stretch' }>; update: Update }) {
  const def = exercise(step.exerciseId)
  const seconds = def.kind === 'stretch' ? def.seconds : 30
  const sides = def.kind === 'stretch' && def.perSide ? 2 : 1
  const [side, setSide] = useState(0)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const left = useCountdown(endsAt, () => {
    alertDone()
    if (side + 1 < sides) {
      setSide(side + 1)
      setEndsAt(Date.now() + seconds * 1000)
    } else {
      setSide(sides)
      setEndsAt(null)
    }
  })
  const finished = side >= sides

  return (
    <div className="target">
      {endsAt === null ? (
        <div className="stats">
          <Stat value={seconds} label={sides > 1 ? 'sec each side' : 'sec'} />
        </div>
      ) : (
        <TimerRing left={left} total={seconds} size={200}>
          <span className="big">{formatClock(left)}</span>
          {sides > 1 && <span className="label">Side {side + 1}</span>}
        </TimerRing>
      )}

      {!finished && endsAt === null && (
        <button
          type="button"
          className="btn btn-block"
          onClick={() => {
            unlockAudio()
            setEndsAt(Date.now() + seconds * 1000)
          }}
        >
          <Icon name="play" size={16} /> Start timer
        </button>
      )}

      <button type="button" className="btn btn-primary btn-block btn-xl" onClick={() => update((s) => nextStep(s, dateKey()))}>
        Next
      </button>
    </div>
  )
}

function StrengthStep({ step, state, update }: { step: Extract<Step, { type: 'strength' }>; state: AppState; update: Update }) {
  const def = exercise(step.exerciseId)
  const load = currentLoad(def, state.loads[def.id])
  const setIndex = state.active!.setIndex
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null)
  const [editWeight, setEditWeight] = useState(false)

  if (def.kind === 'weighted' && load.weight === undefined) {
    return <FirstWeight start={def.start} step={def.step} min={def.min} perHand={!!def.perHand} reps={load.reps!}
      onPick={(weight) => update((s) => setLoad(s, def.id, { weight }))} />
  }

  if (setIndex >= step.sets) {
    return <FeedbackPicker onPick={(fb) => update((s) => giveFeedback(s, fb, dateKey()))} />
  }

  const restSeconds = 'rest' in def ? def.rest : 60
  const doneSet = () => {
    unlockAudio()
    update(completeSet)
    if (setIndex + 1 < step.sets) setRest({ endsAt: Date.now() + restSeconds * 1000, total: restSeconds })
  }

  return (
    <div className="target">
      <div className="stats">
        {def.kind === 'hold' ? <Stat value={load.seconds!} label="sec hold" /> : <Stat value={load.reps!} label="reps" />}
        {def.kind === 'weighted' && load.weight !== undefined && (
          <button type="button" className="stat" aria-expanded={editWeight} onClick={() => setEditWeight((v) => !v)}>
            <span className="big">{load.weight}</span>
            <span className="label">{def.perHand ? 'kg each hand' : 'kg'}</span>
            <Icon name="edit" size={16} />
          </button>
        )}
      </div>
      {def.kind === 'weighted' && load.weight !== undefined && editWeight && (
        <Stepper value={load.weight} step={def.step} min={def.min} suffix="kg"
          onChange={(weight) => update((s) => setLoad(s, def.id, { weight }))} />
      )}

      <ol className="set-dots" aria-label={`Set ${setIndex + 1} of ${step.sets}`}>
        {Array.from({ length: step.sets }, (_, i) => (
          <li key={i} className={i < setIndex ? 'done' : i === setIndex ? 'now' : ''}>
            {i < setIndex ? <Icon name="check" size={16} /> : i + 1}
          </li>
        ))}
      </ol>

      {def.kind === 'hold' ? (
        <HoldTimer seconds={load.seconds!} onDone={doneSet} />
      ) : (
        <button type="button" className="btn btn-primary btn-block btn-xl" onClick={doneSet}>
          Done with set {setIndex + 1}
        </button>
      )}

      {rest !== null && (
        <RestOverlay
          endsAt={rest.endsAt}
          total={rest.total}
          next={`Set ${setIndex + 1} of ${step.sets}`}
          onAdd={() => setRest((r) => r && { endsAt: r.endsAt + 15_000, total: r.total + 15 })}
          onClose={() => setRest(null)}
        />
      )}
    </div>
  )
}

function FirstWeight({ start, step, min, perHand, reps, onPick }: {
  start: number; step: number; min: number; perHand: boolean; reps: number; onPick: (w: number) => void
}) {
  const [weight, setWeight] = useState(start)
  return (
    <div className="target first-weight">
      <div className="center">
        <h2>Pick a light weight</h2>
        <p className="muted">One you could lift 15 times. You'll do {reps}.</p>
      </div>
      <Stepper value={weight} step={step} min={min} suffix={perHand ? 'kg each hand' : 'kg'} onChange={setWeight} />
      <button type="button" className="btn btn-primary btn-block btn-xl" onClick={() => onPick(weight)}>
        Use {weight} kg
      </button>
    </div>
  )
}

function HoldTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const left = useCountdown(endsAt, () => {
    alertDone()
    setEndsAt(null)
    onDone()
  })
  return endsAt === null ? (
    <button type="button" className="btn btn-primary btn-block btn-xl" onClick={() => { unlockAudio(); setEndsAt(Date.now() + seconds * 1000) }}>
      <Icon name="play" size={16} /> Start hold
    </button>
  ) : (
    <div className="overlay is-strength" role="dialog" aria-label="Hold">
      <TimerRing left={left} total={seconds} size={240}>
        <span className="big">{formatClock(left)}</span>
        <span className="label">Hold</span>
      </TimerRing>
      <div className="row">
        <button type="button" className="btn btn-xl" onClick={() => { setEndsAt(null); onDone() }}>
          Stop
        </button>
      </div>
    </div>
  )
}

function RestOverlay({ endsAt, total, next, onAdd, onClose }: {
  endsAt: number
  total: number
  next: string
  onAdd: () => void
  onClose: () => void
}) {
  const left = useCountdown(endsAt, () => {
    alertDone()
    onClose()
  })
  return (
    <div className="overlay is-strength" role="dialog" aria-label="Rest">
      <TimerRing left={left} total={total} size={240}>
        <span className="big">{formatClock(left)}</span>
        <span className="label">Rest</span>
      </TimerRing>
      <p className="muted">Next: {next}</p>
      <div className="row">
        <button type="button" className="btn btn-xl" onClick={onAdd}>
          +15 sec
        </button>
        <button type="button" className="btn btn-primary btn-xl" onClick={onClose}>
          Skip rest
        </button>
      </div>
    </div>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="stat">
      <span className="big">{value}</span>
      <span className="label">{label}</span>
    </div>
  )
}

const FEEDBACK: { fb: Feedback; label: string }[] = [
  { fb: 'easy', label: 'Easy' },
  { fb: 'right', label: 'Just right' },
  { fb: 'hard', label: 'Too hard' },
]

function FeedbackPicker({ onPick }: { onPick: (fb: Feedback) => void }) {
  return (
    <div className="target">
      <h2 className="center">How did that feel?</h2>
      <div className="feedback">
        {FEEDBACK.map(({ fb, label }) => (
          <button key={fb} type="button" className={`btn btn-xl fb-${fb}`} onClick={() => onPick(fb)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

// Alternatives for the current step that can be done here.
function swapOptions(step: Step, missing: readonly Need[]): string[] {
  const base = step.type === 'strength' ? step.baseId : step.exerciseId
  return [base, ...exercise(base).swaps, ...exercise(step.exerciseId).swaps].filter(
    (id, i, all) => id !== step.exerciseId && all.indexOf(id) === i && isAvailable(id, missing),
  )
}

function SwapSheet({ step, options, onClose, onPick }: {
  step: Step
  options: string[]
  onClose: () => void
  onPick: (id: string, always: boolean) => void
}) {
  const [always, setAlways] = useState(false)
  const base = step.type === 'strength' ? step.baseId : step.exerciseId

  return (
    <Sheet title="Swap" onClose={onClose}>
      <ul className="swap-list">
        {options.map((id) => (
          <li key={id}>
            <button type="button" onClick={() => { onPick(id, always); onClose() }}>
              <ExerciseAnim id={id} size="thumb" />
              <span>
                <strong>{exercise(id).name}</strong>
                {id === base && <span className="muted small"> (original)</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {step.type === 'strength' && (
        <label className="check">
          <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} />
          Always swap
        </label>
      )}
    </Sheet>
  )
}
