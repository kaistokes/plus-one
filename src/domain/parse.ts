import { isExerciseId } from './catalogue';
import type { AppData, CustomPlan, Entry, ExerciseId, Load, Program, Session, SetLog } from './types';

const fail = (path: string): never => {
  throw new Error(`Invalid data at ${path}`);
};

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown, path: string) => (typeof v === 'string' ? v : fail(path));
const num = (v: unknown, path: string) => (typeof v === 'number' && Number.isFinite(v) ? v : fail(path));

function load(v: unknown, path: string): Load | null {
  if (v === null) return null;
  if (!isObj(v)) return fail(path);
  return { weight: num(v.weight, `${path}.weight`), reps: num(v.reps, `${path}.reps`) };
}

function setLog(v: unknown, path: string): SetLog {
  if (!isObj(v)) return fail(path);
  return { target: load(v.target, `${path}.target`), actual: load(v.actual, `${path}.actual`) };
}

function exerciseId(v: unknown, path: string): ExerciseId {
  const id = str(v, path);
  return isExerciseId(id) ? id : fail(path);
}

function entry(v: unknown, path: string): Entry {
  if (!isObj(v) || !Array.isArray(v.sets)) return fail(path);
  return {
    exercise: exerciseId(v.exercise, `${path}.exercise`),
    sets: v.sets.map((s, i) => setLog(s, `${path}.sets[${i}]`)),
  };
}

function session(v: unknown, path: string): Session {
  if (!isObj(v) || !Array.isArray(v.entries)) return fail(path);
  const status =
    v.status === 'active' || v.status === 'finished' || v.status === 'discarded' ? v.status : fail(`${path}.status`);
  return {
    id: str(v.id, `${path}.id`),
    plan: str(v.plan, `${path}.plan`),
    date: str(v.date, `${path}.date`),
    startedAt: str(v.startedAt, `${path}.startedAt`),
    updatedAt: str(v.updatedAt, `${path}.updatedAt`),
    status,
    entries: v.entries.map((e, i) => entry(e, `${path}.entries[${i}]`)),
  };
}

function customPlan(v: unknown, path: string): CustomPlan {
  if (!isObj(v) || !Array.isArray(v.exercises)) return fail(path);
  return {
    id: str(v.id, `${path}.id`),
    name: str(v.name, `${path}.name`),
    exercises: v.exercises.map((e, i) => exerciseId(e, `${path}.exercises[${i}]`)),
  };
}

function program(v: unknown, path: string): Program {
  if (!isObj(v) || !Array.isArray(v.plans) || v.plans.length === 0) return fail(path);
  if (!Array.isArray(v.week) || v.week.length !== 7) return fail(`${path}.week`);
  const plans = v.plans.map((p, i) => customPlan(p, `${path}.plans[${i}]`));
  return {
    updatedAt: str(v.updatedAt, `${path}.updatedAt`),
    steps: v.steps === 'kg' || v.steps === 'machines' ? v.steps : fail(`${path}.steps`),
    plans,
    week: v.week.map((id, i) => (id === null || plans.some((p) => p.id === id) ? id : fail(`${path}.week[${i}]`))),
  };
}

export function parseAppData(v: unknown): AppData {
  if (!isObj(v) || v.version !== 1 || !Array.isArray(v.sessions)) return fail('root');
  return {
    version: 1,
    sessions: v.sessions.map((s, i) => session(s, `sessions[${i}]`)),
    ...(v.program === undefined ? {} : { program: program(v.program, 'program') }),
  };
}
