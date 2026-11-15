import { exercises, plans, rotation, week } from './catalogue';
import { nextTargets, type Targets } from './progression';
import type { AppData, Entry, ExerciseId, Load, PlanId, Session } from './types';

const byStart = (a: Session, b: Session) => a.startedAt.localeCompare(b.startedAt);

export const finishedSessions = (data: AppData) =>
  data.sessions.filter((s) => s.status === 'finished').sort(byStart);

export const activeSession = (data: AppData): Session | undefined =>
  data.sessions.filter((s) => s.status === 'active').sort(byStart).at(-1);

export type Day = 'planned' | 'rest' | 'done';

export interface NextUp {
  plan: PlanId;
  day: Day;
}

const afterInRotation = (plan: PlanId | undefined): PlanId =>
  rotation[plan === undefined ? 0 : (rotation.indexOf(plan) + 1) % rotation.length] ?? 'A';

/** Today's plan from the week. On a rest day, or once today's plan is done, the plan after the last one finished. */
export function nextPlan(data: AppData, now: Date): NextUp {
  const today = localDate(now);
  const finished = finishedSessions(data);
  const planned = week[now.getDay()] ?? null;
  if (planned && !finished.some((s) => s.date === today && s.plan === planned)) return { plan: planned, day: 'planned' };
  return {
    plan: afterInRotation(finished.at(-1)?.plan),
    day: finished.some((s) => s.date === today) ? 'done' : 'rest',
  };
}

export function exerciseHistory(data: AppData, id: ExerciseId): Load[][] {
  return finishedSessions(data)
    .flatMap((s) => s.entries.filter((e) => e.exercise === id))
    .map((e) => e.sets.flatMap((set) => (set.actual ? [set.actual] : [])))
    .filter((sets) => sets.length > 0);
}

export const targetsFor = (data: AppData, id: ExerciseId): Targets =>
  nextTargets(exercises[id], exerciseHistory(data, id));

export function startSession(data: AppData, plan: PlanId, now: Date, id: string): Session {
  const iso = now.toISOString();
  return {
    id,
    plan,
    date: localDate(now),
    startedAt: iso,
    updatedAt: iso,
    status: 'active',
    entries: plans[plan].exercises.map((exercise) => newEntry(data, exercise)),
  };
}

export function newEntry(data: AppData, exercise: ExerciseId): Entry {
  const targets = targetsFor(data, exercise);
  return {
    exercise,
    sets: Array.from({ length: exercises[exercise].sets }, (_, i) => ({
      target: targets.reason === 'baseline' ? null : (targets.sets[i] ?? null),
      actual: null,
    })),
  };
}

export function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const dayNumber = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1) / 86_400_000;
};

export const addDays = (date: string, days: number) =>
  new Date((dayNumber(date) + days) * 86_400_000).toISOString().slice(0, 10);
