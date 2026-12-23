import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { exercises } from '../domain/catalogue';
import { planOfSession, plansOf } from '../domain/program';
import { activeSession, localDate, nextPlan, targetsFor, type Day } from '../domain/schedule';
import { currentStreak } from '../domain/streak';
import type { AppData, ExerciseId, PlanId } from '../domain/types';
import { describeSets, longDate } from './format';
import { Icon } from './icons';
import { PlanNames } from './PlanNames';
import { Landscape } from './scene/Landscape';
import { liftsOfPlan, liftsOfSession, loggedShare } from './scene/model';
import type { SyncStatus } from './useStore';

interface Props {
  data: AppData;
  status: SyncStatus;
  unsynced: boolean;
  lift: number;
  onLift: (lift: number) => void;
  onStart: (plan: PlanId) => void;
  onResume: () => void;
  onDiscard: (id: string) => void;
  onSettings: () => void;
  onCalendar: () => void;
  onProgress: () => void;
}

function unsyncedNote(s: SyncStatus): string | null {
  switch (s.kind) {
    case 'off':
      return 'Backup is off. Your sessions are only on this phone.';
    case 'offline':
      return "You're offline. Your latest session backs up when you're back online.";
    case 'error':
      return "Your latest session isn't backed up. Open Settings to see why.";
    default:
      return null;
  }
}

const TODAY: Record<Day, string> = { planned: 'Next up', rest: 'Rest day', done: 'Done for today' };

export function HomeScreen({ data, status, unsynced, lift, onLift, onStart, onResume, onDiscard, onSettings, onCalendar, onProgress }: Props) {
  const next = nextPlan(data, new Date());
  const [chosen, setChosen] = useState<PlanId | null>(null);
  const plans = useMemo(() => plansOf(data), [data]);
  const plan = plans.find((p) => p.id === (chosen ?? next.plan)) ?? plans[0]!;
  const active = activeSession(data);
  const activePlan = active && planOfSession(data, active);
  const streak = currentStreak(data, localDate(new Date()));
  const note = unsynced ? unsyncedNote(status) : null;
  const lifts = useMemo(() => (active ? liftsOfSession(data, active) : liftsOfPlan(data, plan)), [data, active, plan]);
  const restLine = data.program ? 'Nothing planned today, but you can still train.' : 'Rest, or 45 to 60 minutes of cardio.';

  const rows = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    rows.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }, []);

  const targetOf = (id: ExerciseId) => {
    const targets = targetsFor(data, id);
    return targets.reason === 'baseline' ? 'First time' : describeSets(targets.sets);
  };
  const progressOf = (done: boolean[]) => (done.every(Boolean) ? 'Done' : `${done.filter(Boolean).length} of ${done.length}`);

  return (
    <main className="screen home">
      <Landscape model={{ view: 'range', key: active?.id ?? plan.id, at: lift, hour: loggedShare(lifts), lifts }} />
      <div className="sky">
        <header className="bar">
          <p>
            {longDate(new Date())}
            <br />
            {active ? 'In progress' : TODAY[next.day]}
            {streak > 0 && `, ${streak} day streak`}
          </p>
          <button className="icon-btn" onClick={onProgress} aria-label="Progress"><Icon name="chart" /></button>
          <button className="icon-btn" onClick={onCalendar} aria-label="Calendar"><Icon name="calendar" /></button>
          <button className="icon-btn" onClick={onSettings} aria-label="Settings"><Icon name="settings" /></button>
        </header>
        {activePlan ? (
          <h1 className="names-one">{activePlan.name}</h1>
        ) : (
          <PlanNames
            plans={plans}
            chosen={plan.id}
            onChoose={(id) => {
              setChosen(id);
              onLift(0);
            }}
          />
        )}
        {!active && next.day === 'rest' && <p className="aside">{restLine}</p>}
      </div>

      <div className="page">
        <div className="card list">
          <div className="rows" ref={rows} key={active?.id ?? plan.id}>
            {lifts.map((l, i) => {
              const id = l.id as ExerciseId;
              return (
                <button key={id} className="row" style={{ animationDelay: `${Math.min(i, 8) * 32}ms` }} aria-pressed={i === lift} onClick={() => onLift(i)}>
                  <b>{exercises[id].name}</b>
                  <span className="num">{active ? progressOf(l.done) : targetOf(id)}</span>
                </button>
              );
            })}
            {active && (
              <button className="btn-text danger" onClick={() => onDiscard(active.id)}>Discard this session</button>
            )}
          </div>
        </div>
        {note && <p className={`note${status.kind === 'error' ? ' danger' : ''}`} role="status">{note}</p>}
        {active ? (
          <button className="btn-primary" onClick={onResume}>Resume {activePlan?.name}</button>
        ) : (
          <button className="btn-primary" onClick={() => onStart(plan.id)}>Start {plan.name}</button>
        )}
      </div>
    </main>
  );
}
