import { epley } from '../../domain/progression';
import { exerciseOf } from '../../domain/program';
import { exerciseHistory, targetsFor } from '../../domain/schedule';
import type { AppData, ExerciseId, Load, Plan, Session } from '../../domain/types';
import type { SceneLift } from './scene';

/** Stands in for bodyweight, so a pull-up with nothing added still counts for something. */
const BODY_KG = 70;

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / (values.length || 1);

function strengthIn(data: AppData, id: ExerciseId) {
  const body = exerciseOf(data, id).unit === 'kg added' ? BODY_KG : 0;
  return ({ weight, reps }: Load) => epley({ weight: weight + body, reps });
}

/** The best set decides, then the average, so dropping reps on a later set is not called a gain. */
function beats(now: number[], before: number[]): boolean {
  if (now.length === 0 || before.length === 0) return false;
  const best = Math.max(...now) - Math.max(...before);
  return Math.abs(best) > 1e-9 ? best > 0 : mean(now) > mean(before) + 1e-9;
}

function liftOf(data: AppData, id: ExerciseId, sets: (Load | null)[]): SceneLift {
  const strength = strengthIn(data, id);
  const past = exerciseHistory(data, id).map((s) => s.map(strength));
  const targets = targetsFor(data, id);
  const now = sets.flatMap((s) => (s ? [strength(s)] : []));
  return {
    id,
    done: sets.map(Boolean),
    past: past.map(mean),
    target: targets.reason === 'baseline' ? null : mean(targets.sets.map(strength)),
    raised: beats(now, past.at(-1) ?? []),
  };
}

export const liftsOfPlan = (data: AppData, plan: Plan): SceneLift[] =>
  plan.exercises.map((id) => liftOf(data, id, Array.from({ length: exerciseOf(data, id).sets }, () => null)));

/** The session itself is left out of the history, so a finished one is still compared with the time before. */
export function liftsOfSession(data: AppData, session: Session): SceneLift[] {
  const before = { ...data, sessions: data.sessions.filter((s) => s.id !== session.id) };
  return session.entries.map((e) => liftOf(before, e.exercise, e.sets.map((s) => s.actual)));
}

export const loggedShare = (lifts: SceneLift[]) => {
  const sets = lifts.flatMap((l) => l.done);
  return sets.length ? sets.filter(Boolean).length / sets.length : 0;
};
