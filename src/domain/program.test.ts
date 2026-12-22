import { describe, expect, it } from 'vitest';
import { exercises } from './catalogue';
import { mergeData } from './merge';
import { parseAppData } from './parse';
import { blankProgram, copyOfProgram, draftProblem, exerciseOf, planOfSession, plansOf, regionOf } from './program';
import { nextPlan, startSession, targetsFor } from './schedule';
import { emptyData, type AppData, type Program, type Session } from './types';

const program: Program = {
  updatedAt: '2026-12-22T00:00:00.000Z',
  steps: 'kg',
  plans: [
    { id: 'push', name: 'Push', exercises: ['db-bench-press', 'rope-pushdown'] },
    { id: 'legs', name: 'Legs', exercises: ['back-squat', 'cable-crunch'] },
  ],
  week: [null, 'push', null, null, 'legs', null, null],
};
const mine: AppData = { version: 1, sessions: [], program };
const on = (n: number) => new Date(2026, 11, n, 7, 0);

const finished = (data: AppData, plan: string, n: number, weight: number, reps: number): Session => {
  const s = startSession(data, plan, on(n), `${plan}${n}`);
  return { ...s, status: 'finished', entries: s.entries.map((e) => ({ ...e, sets: e.sets.map((x) => ({ ...x, actual: { weight, reps } })) })) };
};

describe('program', () => {
  it('leaves the built-in split and its stacks alone when there is no program', () => {
    expect(plansOf(emptyData).map((p) => p.name)).toEqual(['Upper A', 'Lower A', 'Upper B', 'Lower B']);
    expect(exerciseOf(emptyData, 'leg-extension')).toBe(exercises['leg-extension']);
  });

  it('follows a custom week and rotation', () => {
    expect(nextPlan(mine, on(21))).toEqual({ plan: 'push', day: 'planned' });
    expect(nextPlan({ ...mine, sessions: [finished(mine, 'push', 21, 20, 8)] }, on(22))).toEqual({ plan: 'legs', day: 'rest' });
    expect(startSession(mine, 'legs', on(24), 'x').entries.map((e) => e.exercise)).toEqual(['back-squat', 'cable-crunch']);
  });

  it('always offers the next plan when no days are set', () => {
    const noDays: AppData = { ...mine, program: { ...program, week: program.week.map(() => null) } };
    expect(nextPlan(noDays, on(22))).toEqual({ plan: 'push', day: 'planned' });
    expect(nextPlan({ ...noDays, sessions: [finished(noDays, 'push', 22, 20, 8)] }, on(22))).toEqual({ plan: 'legs', day: 'done' });
  });

  it('goes up 1 kg at a time, or by the stack when asked to', () => {
    const next = (data: AppData) => {
      const t = targetsFor({ ...data, sessions: [finished(mine, 'push', 21, 20, 8)] }, 'db-bench-press');
      return t.reason === 'baseline' ? null : t.sets[0]?.weight;
    };
    expect(next(mine)).toBe(21);
    expect(next({ ...mine, program: { ...program, steps: 'machines' } })).toBe(22.5);
  });

  it('names and colours sessions whose plan was deleted', () => {
    const s = finished(mine, 'legs', 21, 40, 6);
    expect(planOfSession({ ...mine, program: { ...program, plans: program.plans.slice(0, 1) } }, s)).toMatchObject({ name: 'Past plan', region: 'lower' });
    expect(planOfSession(mine, { ...s, plan: 'A' }).name).toBe('Upper A');
  });

  it('sorts plans into upper and lower by their lifts', () => {
    expect(regionOf(['back-squat', 'cable-crunch'])).toBe('lower');
    expect(regionOf(['db-bench-press', 'back-squat', 'pull-up'])).toBe('upper');
    expect(regionOf([])).toBe('upper');
  });

  it('survives a parse, and the newest edit wins a merge', () => {
    expect(parseAppData(JSON.parse(JSON.stringify(mine)))).toEqual(mine);
    const newer: AppData = { ...mine, program: { ...program, steps: 'machines', updatedAt: '2026-12-23T00:00:00.000Z' } };
    expect(mergeData(mine, newer)).toEqual(mergeData(newer, mine));
    expect(mergeData(mine, newer).program?.steps).toBe('machines');
    expect(mergeData(mine, emptyData).program).toEqual(program);
    expect(mergeData(emptyData, emptyData)).not.toHaveProperty('program');
  });

  it('rejects an exercise or a week day it does not know', () => {
    const bad = (patch: object) => () => parseAppData({ ...mine, program: { ...program, ...patch } });
    expect(bad({ plans: [{ id: 'x', name: 'X', exercises: ['toString'] }] })).toThrow('program.plans[0].exercises[0]');
    expect(bad({ week: [null, 'gone', null, null, null, null, null] })).toThrow('program.week[1]');
  });

  it('copies the built-in split to edit, keeping its ids so history stays attached', () => {
    const copy = copyOfProgram(emptyData);
    expect(copy.steps).toBe('machines');
    expect(copy.plans.map((p) => p.id)).toEqual(['A', 'C', 'B', 'D']);
    expect(draftProblem(copy)).toBeNull();
    expect(draftProblem(blankProgram())).toBe('Add at least one exercise to Day 1.');
  });
});
