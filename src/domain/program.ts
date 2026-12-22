import { exercises, plans, rotation, week } from './catalogue';
import type { AppData, Exercise, ExerciseId, Muscle, Plan, PlanId, Program, Region, Session, WeightLadder, WeightSteps } from './types';

const ONE_KG: WeightLadder = { kind: 'step', step: 1 };
const LOWER: readonly Muscle[] = ['Quads', 'Hamstrings', 'Glutes', 'Calves'];

/** Whichever half of the body has more of the lifts. Core counts for neither, unless it is all there is. */
export function regionOf(ids: readonly ExerciseId[]): Region {
  const muscles = ids.map((id) => exercises[id].muscle);
  const lower = muscles.filter((m) => LOWER.includes(m)).length;
  const upper = muscles.filter((m) => !LOWER.includes(m) && m !== 'Core').length;
  return lower >= upper && muscles.length > 0 ? 'lower' : 'upper';
}

export const plansOf = (data: AppData): readonly Plan[] =>
  data.program
    ? data.program.plans.map((p) => ({ ...p, region: regionOf(p.exercises) }))
    : rotation.map((id) => plans[id]);

export const weekOf = (data: AppData): readonly (PlanId | null)[] => data.program?.week ?? week;

const isBuiltIn = (id: PlanId): id is keyof typeof plans => Object.hasOwn(plans, id);

/** A session outlives its plan, so a deleted plan still gets a name and a colour in the history. */
export function planOfSession(data: AppData, { plan, entries }: Session): Plan {
  const known = plansOf(data).find((p) => p.id === plan);
  if (known) return known;
  if (isBuiltIn(plan)) return plans[plan];
  const ids = entries.map((e) => e.exercise);
  return { id: plan, name: 'Past plan', region: regionOf(ids), exercises: ids };
}

export const exerciseOf = (data: AppData, id: ExerciseId): Exercise =>
  data.program?.steps === 'kg' ? { ...exercises[id], weights: ONE_KG } : exercises[id];

export type ProgramDraft = Omit<Program, 'updatedAt'>;

export const MAX_PLANS = 7;

export const blankPlan = (n: number) => ({ id: crypto.randomUUID(), name: `Day ${n}`, exercises: [] });

export const blankProgram = (): ProgramDraft => ({
  steps: 'kg',
  plans: [blankPlan(1)],
  week: Array.from({ length: 7 }, () => null),
});

/** The plans in use now, as a draft to edit. */
export const copyOfProgram = (data: AppData, steps?: WeightSteps): ProgramDraft => ({
  steps: steps ?? data.program?.steps ?? 'machines',
  plans: plansOf(data).map(({ id, name, exercises: ids }) => ({ id, name, exercises: [...ids] })),
  week: [...weekOf(data)],
});

/** Why a draft can't be saved yet, or null when it can. */
export function draftProblem(draft: ProgramDraft): string | null {
  if (draft.plans.some((p) => !p.name.trim())) return 'Give every plan a name.';
  const empty = draft.plans.find((p) => p.exercises.length === 0);
  return empty ? `Add at least one exercise to ${empty.name.trim()}.` : null;
}
