import { useState } from 'react'
import { ExerciseAnim } from '../components/ExerciseAnim'
import { BodyInput, DaysPicker, ExperiencePicker, KitPicker, PlacePicker } from '../components/Pickers'
import { Bars, SessionStrip } from '../components/Progress'
import { Icon } from '../components/Icon'
import type { HomeKitId } from '../data/equipment'
import { splitName } from '../data/workouts'
import { saveSettings } from '../lib/actions'
import { DAY_SHORT, WEEK_ORDER } from '../lib/dates'
import { defaultDays, estimateMinutes, exercise, lowImpact, stageFor } from '../lib/plan'
import { previewSession } from '../lib/schedule'
import { INITIAL_STATE, type Body, type Experience, type Place, type Settings } from '../lib/state'

const STEPS = 4

// One question per screen, then the plan those answers give. Picking experience moves on by itself.
export function Setup({ onDone, onInfo }: { onDone: (s: Settings) => void; onInfo: (id: string) => void }) {
  const [step, setStep] = useState(0)
  const [body, setBody] = useState<Body>({ kg: 70, cm: 170 })
  const [experience, setExperience] = useState<Experience>()
  const [days, setDays] = useState<number[]>([1, 3, 5])
  const [homeKit, setHomeKit] = useState<HomeKitId[]>([])
  const next = () => setStep((s) => s + 1)

  return (
    <main className="screen setup">
      <div className="setup-progress" aria-label={`Step ${step + 1} of ${STEPS}`}>
        {Array.from({ length: STEPS }, (_, i) => (
          <button key={i} type="button" aria-label={`Step ${i + 1}`} className={i <= step ? 'on' : ''}
            disabled={i > step} onClick={() => setStep(i)} />
        ))}
      </div>

      {step === 0 && (
        <>
          <h1>Your body</h1>
          <BodyInput label="Weight" unit="kg" value={body.kg} min={30} max={200} onChange={(kg) => setBody({ ...body, kg })} />
          <BodyInput label="Height" unit="cm" value={body.cm} min={120} max={220} onChange={(cm) => setBody({ ...body, cm })} />
          <footer className="actions">
            <button type="button" className="btn btn-primary btn-block btn-xl" onClick={next}>Next</button>
          </footer>
        </>
      )}

      {step === 1 && (
        <>
          <h1>Trained before?</h1>
          <ExperiencePicker value={experience} onChange={(e) => { setExperience(e); setDays(defaultDays(e)); next() }} />
        </>
      )}

      {step === 2 && (
        <>
          <h1>Which days?</h1>
          <DaysPicker days={days} onChange={setDays} />
          <div className="title">
            <p className="lead">{days.length === 0 ? splitName(0) : `${days.length} ${days.length === 1 ? 'day' : 'days'} a week`}</p>
            {days.length > 0 && <p className="muted">{splitName(days.length)}</p>}
          </div>
          {days.length === 1 && <p className="hint">2 or more days works best</p>}
          <footer className="actions">
            <button type="button" className="btn btn-primary btn-block btn-xl" disabled={days.length === 0} onClick={next}>
              Next
            </button>
          </footer>
        </>
      )}

      {step === 3 && experience && (
        <PlanPreview settings={{ days, experience, body, homeKit }} onKit={setHomeKit} onInfo={onInfo} onDone={onDone} />
      )}
    </main>
  )
}

// The first workout these answers give, as gym and home versions.
function PlanPreview({ settings, onKit, onInfo, onDone }: {
  settings: Settings
  onKit: (kit: HomeKitId[]) => void
  onInfo: (id: string) => void
  onDone: (s: Settings) => void
}) {
  const [place, setPlace] = useState<Place>('gym')
  const state = saveSettings(INITIAL_STATE, settings)
  const { workout, steps } = previewSession(state, settings, 0, place)
  const strength = steps.filter((s) => s.type === 'strength')
  const cardio = steps.reduce((sum, s) => sum + (s.type === 'cardio' ? s.minutes : 0), 0)
  const stretches = steps.filter((s) => s.type === 'stretch').length
  const stage = stageFor(state.progress)

  return (
    <>
      <h1>Your plan</h1>
      <div className="week-mini" aria-label="Workout days">
        {WEEK_ORDER.map((d) => (
          <span key={d} className={settings.days.includes(d) ? 'on' : ''}>{DAY_SHORT[d].slice(0, 2)}</span>
        ))}
      </div>

      <PlacePicker value={place} onChange={setPlace} />
      {place === 'home' && <KitPicker value={settings.homeKit} onChange={onKit} />}

      <section className="preview">
        <h2>{workout.name}</h2>
        <div className="meta">
          <span><Icon name="clock" size={16} />{estimateMinutes(steps)} min</span>
          <span><Bars level={stage} />Stage {stage}</span>
          {lowImpact(settings) && <span>Low impact</span>}
        </div>
        <SessionStrip steps={steps} />
        <ul className="ex-grid">
          {strength.map((s) => (
            <li key={s.exerciseId}>
              <button type="button" onClick={() => onInfo(s.exerciseId)}>
                <ExerciseAnim id={s.exerciseId} size="tile" />
                <span>{exercise(s.exerciseId).name}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="hint">Plus {cardio} min cardio and {stretches} stretches</p>
      </section>

      <footer className="actions">
        <button type="button" className="btn btn-primary btn-block btn-xl" onClick={() => onDone(settings)}>Start</button>
      </footer>
    </>
  )
}
