import { PHASE_NAME, cardioStage, exercise, phaseOf, stepMinutes } from '../lib/plan'
import { currentLoad, targetSummary } from '../lib/progression'
import type { AppState, Step } from '../lib/state'
import { ExerciseAnim } from './ExerciseAnim'

function stepSummary(step: Step, state: AppState): string {
  const def = exercise(step.exerciseId)
  if (step.type === 'cardio') return def.kind === 'cardio' ? def.settings(cardioStage(state.progress)).join(', ') : ''
  const sets = step.type === 'strength' ? step.sets : 1
  return targetSummary(def, currentLoad(def, state.loads[step.exerciseId]), sets)
}

type Item = { step: Step; i: number }

// The workout grouped into its phases. Stretches are a row of photos; tap any step for how to do it.
export function StepList({ steps, state, current, onInfo }: {
  steps: Step[]
  state: AppState
  current?: number
  onInfo: (id: string) => void
}) {
  const groups: Item[][] = []
  steps.forEach((step, i) => {
    const last = groups.at(-1)
    if (last && phaseOf(last[0].step) === phaseOf(step)) last.push({ step, i })
    else groups.push([{ step, i }])
  })
  const status = (i: number) => (current === undefined ? '' : i < current ? 'past' : i === current ? 'now' : '')

  return (
    <div className="phases">
      {groups.map((items) => {
        const first = items[0].step
        const minutes = Math.max(1, Math.round(items.reduce((sum, { step }) => sum + stepMinutes(step), 0)))
        return (
          <section key={items[0].i} className={`phase is-${first.type}`}>
            <header>
              <h3>{PHASE_NAME[phaseOf(first)]}</h3>
              <span className="muted">{minutes} min</span>
            </header>
            {first.type === 'stretch' ? (
              <ul className="stretch-row">
                {items.map(({ step, i }) => (
                  <li key={i} className={status(i)}>
                    <button type="button" aria-label={exercise(step.exerciseId).name} onClick={() => onInfo(step.exerciseId)}>
                      <ExerciseAnim id={step.exerciseId} size="tile" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ol className="step-list">
                {items.map(({ step, i }) => (
                  <li key={i} className={status(i)}>
                    <button type="button" onClick={() => onInfo(step.exerciseId)}>
                      <ExerciseAnim id={step.exerciseId} size="thumb" />
                      <span className="text">
                        <span>{exercise(step.exerciseId).name}</span>
                        <span className="muted">{stepSummary(step, state)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )
      })}
    </div>
  )
}
