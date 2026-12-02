import { nextGymDay, relativeDayName } from '../lib/dates'
import { Icon } from '../components/Icon'
import { Bars, SessionRing } from '../components/Progress'
import { MAX_STAGE, SESSIONS_PER_STAGE, nextWorkout, stageFor } from '../lib/plan'
import type { AppState, Settings } from '../lib/state'

export function Done({ state, settings, onHome }: { state: AppState; settings: Settings; onHome: () => void }) {
  const next = nextWorkout(state, settings)
  const day = nextGymDay(settings.days)
  const stage = stageFor(state.progress)
  const steppedUp = stage > stageFor(state.progress - 1)
  const inStage = state.progress % SESSIONS_PER_STAGE
  const when = day === null ? null : relativeDayName(day)
  return (
    <main className="screen done">
      <SessionRing steps={state.lastSession?.steps ?? []} size={208}>
        <Icon name="check" size={40} />
      </SessionRing>
      <h1>Workout done</h1>

      <div className="stage">
        <p className="meta">
          <span><Bars level={stage} />{steppedUp ? `Stage ${stage} unlocked` : `Stage ${stage}`}</span>
        </p>
        {stage < MAX_STAGE && (
          <>
            <ol className="stage-dots" aria-label={`${inStage} of ${SESSIONS_PER_STAGE} workouts to stage ${stage + 1}`}>
              {Array.from({ length: SESSIONS_PER_STAGE }, (_, i) => (
                <li key={i} className={i < inStage ? 'on' : ''} />
              ))}
            </ol>
            <p className="hint">{SESSIONS_PER_STAGE - inStage} more to stage {stage + 1}</p>
          </>
        )}
      </div>

      <p className="lead muted">
        Next: {next.name}{when && `, ${when === 'Today' || when === 'Tomorrow' ? when.toLowerCase() : when}`}
      </p>
      <footer className="actions">
        <button type="button" className="btn btn-primary btn-block btn-xl" onClick={onHome}>
          Close
        </button>
      </footer>
    </main>
  )
}
