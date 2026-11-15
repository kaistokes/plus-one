import { describe, expect, it } from 'vitest';
import { alternativeOf } from './catalogue';
import { exerciseHistory, newEntry, nextPlan, startSession } from './schedule';
import type { AppData, Session } from './types';
import { emptyData } from './types';

const finish = (s: Session, reps: number): Session => ({
  ...s,
  status: 'finished',
  entries: s.entries.map((e) => ({
    ...e,
    sets: e.sets.map((set) => ({ ...set, actual: { weight: set.target?.weight ?? 20, reps } })),
  })),
});

const day = (n: number) => new Date(2026, 9, n, 7, 0);

describe('schedule', () => {
  const nov = (n: number) => new Date(2026, 10, n, 7, 0);
  const done = (plan: Session['plan'], n: number, id = `${plan}${n}`) => finish(startSession(emptyData, plan, nov(n), id), 8);

  it('follows the week: Upper A Monday, Lower A Tuesday, Upper B Thursday, Lower B Friday', () => {
    expect([16, 17, 19, 20].map((n) => nextPlan(emptyData, nov(n)))).toEqual([
      { plan: 'A', day: 'planned' },
      { plan: 'C', day: 'planned' },
      { plan: 'B', day: 'planned' },
      { plan: 'D', day: 'planned' },
    ]);
  });

  it('on a rest day offers the plan after the last one finished', () => {
    expect(nextPlan(emptyData, nov(15))).toEqual({ plan: 'A', day: 'rest' });
    expect(nextPlan({ version: 1, sessions: [done('A', 16), done('C', 17)] }, nov(18))).toEqual({ plan: 'B', day: 'rest' });
    expect(nextPlan({ version: 1, sessions: [done('D', 20)] }, nov(21))).toEqual({ plan: 'A', day: 'rest' });
  });

  it("moves on once today's plan is logged", () => {
    expect(nextPlan({ version: 1, sessions: [done('A', 16)] }, nov(16))).toEqual({ plan: 'C', day: 'done' });
  });

  it('keeps a missed day missed, so Tuesday is still Lower A', () => {
    expect(nextPlan({ version: 1, sessions: [done('D', 13)] }, nov(17))).toEqual({ plan: 'C', day: 'planned' });
  });

  it('ignores active and discarded sessions when picking the next plan', () => {
    const active = startSession(emptyData, 'A', nov(16), 'b');
    const discarded: Session = { ...startSession(emptyData, 'A', nov(16), 'c'), status: 'discarded' };
    expect(nextPlan({ version: 1, sessions: [active, discarded] }, nov(16))).toEqual({ plan: 'A', day: 'planned' });
  });

  it('reads sessions logged under the old two-plan rotation', () => {
    expect(nextPlan({ version: 1, sessions: [done('B', 14)] }, nov(15))).toEqual({ plan: 'D', day: 'rest' });
  });

  it('carries the cable pushdown across Upper A and Upper B', () => {
    const a = finish(startSession(emptyData, 'A', day(1), 'a'), 6);
    const afterA: AppData = { version: 1, sessions: [a] };
    const b = startSession(afterA, 'B', day(3), 'b');
    const pushdown = b.entries.find((e) => e.exercise === 'cable-pushdown');
    expect(pushdown?.sets.map((s) => s.target)).toEqual([
      { weight: 20, reps: 7 },
      { weight: 20, reps: 7 },
    ]);
    const press = b.entries.find((e) => e.exercise === 'shoulder-press');
    expect(press?.sets.every((s) => s.target === null)).toBe(true);
    expect(exerciseHistory(afterA, 'cable-pushdown')).toHaveLength(1);
  });

  it('swaps a busy station for its pair and back, keeping each history separate', () => {
    expect(alternativeOf('bench-press')).toBe('incline-press');
    expect(alternativeOf('incline-press')).toBe('bench-press');
    expect(alternativeOf('high-row')).toBeUndefined();
    expect(alternativeOf('machine-preacher-curl')).toBe('db-curl');
    expect(alternativeOf('db-lateral-raise')).toBe('machine-lateral-raise');
    expect(alternativeOf('cable-pushdown')).toBeUndefined();
    const a = finish(startSession(emptyData, 'A', day(1), 'a'), 6);
    const swapped = newEntry({ version: 1, sessions: [a] }, 'incline-press');
    expect(swapped.sets.map((s) => s.target)).toEqual([
      { weight: 20, reps: 7 },
      { weight: 20, reps: 7 },
      { weight: 20, reps: 7 },
    ]);
  });

  it('records the local calendar date for the future streak counter', () => {
    expect(startSession(emptyData, 'A', new Date(2026, 9, 17, 23, 30), 'x').date).toBe('2026-10-17');
  });
});
