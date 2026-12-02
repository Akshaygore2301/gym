import { HOME_KIT, type HomeKitId } from '../data/equipment'
import { DAY_SHORT, WEEK_ORDER } from '../lib/dates'
import type { Experience, Place } from '../lib/state'
import { Icon } from './Icon'
import { Bars } from './Progress'
import { Stepper } from './Stepper'

export function DaysPicker({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  const toggle = (d: number) =>
    onChange(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b))
  return (
    <div className="days">
      {WEEK_ORDER.map((d) => (
        <button
          key={d}
          type="button"
          className={days.includes(d) ? 'chip on' : 'chip'}
          aria-pressed={days.includes(d)}
          onClick={() => toggle(d)}
        >
          {DAY_SHORT[d].slice(0, 2)}
        </button>
      ))}
    </div>
  )
}

// Drawn as signal bars: more training behind you, a later starting stage.
const EXPERIENCE: { value: Experience; name: string }[] = [
  { value: 'new', name: 'Never' },
  { value: 'returning', name: 'On a break' },
  { value: 'under1', name: 'Under a year' },
  { value: 'over1', name: 'Over a year' },
]

export function ExperiencePicker({ value, onChange }: { value?: Experience; onChange: (e: Experience) => void }) {
  return (
    <div className="experience">
      {EXPERIENCE.map(({ value: v, name }, i) => (
        <button key={v} type="button" className={value === v ? 'option on' : 'option'} aria-pressed={value === v}
          onClick={() => onChange(v)}>
          <Bars level={i + 1} />
          {name}
        </button>
      ))}
    </div>
  )
}

export function BodyInput({ label, unit, value, min, max, onChange }: {
  label: string
  unit: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div className="body-input">
      <span className="label">{label}</span>
      <Stepper value={value} step={1} min={min} max={max} suffix={unit} onChange={onChange} />
      <input type="range" min={min} max={max} step={1} value={value} aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

export function KitPicker({ value, onChange }: { value: HomeKitId[]; onChange: (kit: HomeKitId[]) => void }) {
  const toggle = (id: HomeKitId) => onChange(value.includes(id) ? value.filter((k) => k !== id) : [...value, id])
  return (
    <div className="toggles">
      {HOME_KIT.map((k) => (
        <button key={k.id} type="button" className={value.includes(k.id) ? 'toggle on' : 'toggle'}
          aria-pressed={value.includes(k.id)} onClick={() => toggle(k.id)}>
          {value.includes(k.id) && <Icon name="check" size={16} />}
          {k.name}
        </button>
      ))}
    </div>
  )
}

export function PlacePicker({ value, onChange }: { value: Place; onChange: (p: Place) => void }) {
  return (
    <div className="segmented" role="group" aria-label="Where">
      {(['gym', 'home'] as const).map((p) => (
        <button key={p} type="button" className={value === p ? 'on' : ''} aria-pressed={value === p}
          onClick={() => onChange(p)}>
          <Icon name={p} size={18} />
          {p === 'gym' ? 'Gym' : 'Home'}
        </button>
      ))}
    </div>
  )
}
