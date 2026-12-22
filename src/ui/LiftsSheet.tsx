import { alternativeOf, exercises } from '../domain/catalogue';
import type { AppData, ExerciseId, Session } from '../domain/types';
import { hasIllustration, Illustration } from '../illustrations';
import { planOfSession } from '../domain/program';
import { Sheet } from './Sheet';

interface Props {
  data: AppData;
  session: Session;
  lift: number;
  onLift: (lift: number) => void;
  onSwap: (exercise: ExerciseId) => void;
  onFinish: () => void;
  onClose: () => void;
}

/** Every lift in the workout, with a drawing and a swap for the one you are on. */
export function LiftsSheet({ data, session, lift, onLift, onSwap, onFinish, onClose }: Props) {
  const { entries } = session;
  const here = entries[lift]!;
  const pair = alternativeOf(here.exercise);
  const swap = entries.some((e) => e.exercise === pair) ? undefined : pair;

  return (
    <Sheet label={planOfSession(data, session).name} onClose={onClose}>
      <div>
        {entries.map((e, i) => {
          const done = e.sets.filter((s) => s.actual).length;
          return (
            <button key={i} className="row" aria-pressed={i === lift} onClick={() => onLift(i)}>
              <b>{exercises[e.exercise].name}</b>
              <span className="num">{done === e.sets.length ? 'Done' : `${done} of ${e.sets.length}`}</span>
            </button>
          );
        })}
      </div>
      {hasIllustration(here.exercise) && (
        <div className="card art"><Illustration id={here.exercise} label={exercises[here.exercise].name} /></div>
      )}
      {swap && (
        <button
          className="btn-secondary"
          onClick={() => {
            const logged = here.sets.some((s) => s.actual);
            if (!logged || confirm(`Swap to ${exercises[swap].name}? Sets logged here will be cleared.`)) onSwap(swap);
          }}
        >
          Taken? Swap to {exercises[swap].name}
        </button>
      )}
      <button className="btn-secondary" onClick={onFinish}>Finish workout</button>
    </Sheet>
  );
}
