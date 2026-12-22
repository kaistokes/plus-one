import { exercises } from '../domain/catalogue';
import type { Targets } from '../domain/progression';
import type { ExerciseId, Load, LoadUnit, SetLog } from '../domain/types';

export const kg = (w: number) => String(Math.round(w * 100) / 100);

/** Sets at the same weight share it, e.g. "25 × 5 then 22.5 × 8, 8". */
export function describeSets(sets: Load[]): string {
  const runs: Load[][] = [];
  for (const s of sets) {
    const run = runs.at(-1);
    if (run?.[0]?.weight === s.weight) run.push(s);
    else runs.push([s]);
  }
  return runs.map((run) => `${kg(run[0]?.weight ?? 0)} × ${run.map((s) => s.reps).join(', ')}`).join(' then ');
}

export const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;

export const unitName: Record<LoadUnit, string> = {
  'kg added': 'kg added',
  'kg/side': 'kg per side',
  'kg/hand': 'kg per hand',
  'kg bar': 'kg with the bar',
  'kg stack': 'kg',
  'kg plate': 'kg plate',
};

/** Why today's targets differ from last time by more than a rep. */
export function coachLine(id: ExerciseId, t: Targets): string | null {
  switch (t.reason) {
    case 'baseline':
      return 'First time. Pick a weight that is hard to finish.';
    case 'weight':
      return `You hit ${exercises[id].repRange.max}, so the weight goes up.`;
    case 'deload':
      return 'Three sessions without progress, so today is lighter.';
    case 'reps':
      return null;
  }
}

export const isBelow = (s: SetLog) =>
  s.actual !== null && s.target !== null && (s.actual.reps < s.target.reps || s.actual.weight < s.target.weight);

export const longDate = (d: Date) =>
  d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

export const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });

export const dayMonth = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
