import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { exercises } from '../domain/catalogue';
import { nextDown, nextUp } from '../domain/ladder';
import { epley } from '../domain/progression';
import { exerciseOf } from '../domain/program';
import { exerciseHistory, targetsFor } from '../domain/schedule';
import type { AppData, ExerciseId, Load, Session } from '../domain/types';
import { coachLine, count, describeSets, isBelow, kg, unitName } from './format';
import { Icon } from './icons';
import { LiftsSheet } from './LiftsSheet';
import { Roll, sparkle } from './motion';
import { Landscape } from './scene/Landscape';
import { liftsOfSession, loggedShare } from './scene/model';
import { useHold } from './useHold';

type Field = 'weight' | 'reps';

interface Props {
  data: AppData;
  session: Session;
  lift: number;
  onLift: (lift: number) => void;
  onSet: (entry: number, set: number, actual: Load | null) => void;
  onStep: (entry: number, set: number, field: Field, dir: 1 | -1, fallback: Load) => void;
  onSwap: (entry: number, exercise: ExerciseId) => void;
  onFinish: () => void;
  onLeave: () => void;
}

/** A second tap this soon after the first is the same tap, so it can't log two sets or skip a lift. */
const DOUBLE_TAP_MS = 350;

/** Keeps clearing a set from looking like logging one. */
const CLEAR_COLOR = { '--mark': 'var(--well)' } as CSSProperties;

function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const acquire = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen');
      } catch {}
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release();
    };
  }, []);
}

export function WorkoutScreen({ data, session, lift, onLift, onSet, onStep, onSwap, onFinish, onLeave }: Props) {
  useWakeLock();
  const [picked, setPicked] = useState<number | null>(null);
  /** Loads changed before their set is logged, keyed by lift, exercise and set. */
  const [changed, setChanged] = useState<Record<string, Load>>({});
  const [listOpen, setListOpen] = useState(false);
  const setsRow = useRef<HTMLDivElement>(null);
  const pressedAt = useRef(0);
  const lifts = useMemo(() => liftsOfSession(data, session), [data, session]);

  const { entries } = session;
  const entry = entries[lift];
  if (!entry) return null;

  const exercise = exerciseOf(data, entry.exercise);
  const last = exerciseHistory(data, entry.exercise).at(-1);
  const coach = coachLine(entry.exercise, targetsFor(data, entry.exercise));
  const isDone = (i: number) => entries[i]!.sets.every((s) => s.actual);
  const open = entry.sets.findIndex((s) => !s.actual);
  const at = picked ?? open;
  const nextLift = entries.map((_, i) => (lift + 1 + i) % entries.length).find((i) => i !== lift && !isDone(i));
  const setsLeft = entries.flatMap((e) => e.sets).filter((s) => !s.actual).length;

  const keyOf = (i: number) => `${lift}/${entry.exercise}/${i}`;
  const loadOf = (i: number): Load => {
    const set = entry.sets[i];
    const chosen = set?.actual ?? changed[keyOf(i)] ?? set?.target;
    if (chosen) return chosen;
    return i > 0 ? loadOf(i - 1) : { weight: exercise.startWeight, reps: exercise.repRange.max };
  };

  const current = at < 0 ? undefined : entry.sets[at];
  const shown = loadOf(at < 0 ? entry.sets.length - 1 : at);

  const step = (field: Field, dir: 1 | -1) => {
    if (!current) return;
    if (current.actual) return onStep(lift, at, field, dir, shown);
    setChanged((all) => {
      const load = all[keyOf(at)] ?? shown;
      const next =
        field === 'reps'
          ? { ...load, reps: Math.max(0, load.reps + dir) }
          : { ...load, weight: dir > 0 ? nextUp(exercise.weights, load.weight) : nextDown(exercise.weights, load.weight) };
      return { ...all, [keyOf(at)]: next };
    });
  };

  const go = (i: number) => {
    setPicked(null);
    onLift(i);
  };
  const press = () => {
    const now = performance.now();
    if (now - pressedAt.current < DOUBLE_TAP_MS) return;
    pressedAt.current = now;
    if (!current) return nextLift === undefined ? onFinish() : go(nextLift);
    if (current.actual) {
      onSet(lift, at, null);
      setPicked(at);
      return;
    }
    // Stay on this lift once its last set is logged, instead of moving to the first unfinished one.
    onLift(lift);
    onSet(lift, at, shown);
    sparkle(setsRow.current?.children[at]);
    setPicked(null);
  };

  const action = !current
    ? nextLift === undefined
      ? 'Finish workout'
      : `Next: ${exercises[entries[nextLift]!.exercise].name}`
    : `${current.actual ? 'Clear' : 'Log'} set ${at + 1}`;

  return (
    <main className="screen">
      <Landscape
        model={{ view: 'lift', key: session.id, at: lift, hour: loggedShare(lifts), lifts }}
        onSwipe={(dir) => entries[lift + dir] && go(lift + dir)}
      />
      <div className="sky">
        <header className="bar">
          <button className="icon-btn" onClick={onLeave} aria-label="Back to home"><Icon name="close" /></button>
          <p className="num">{lift + 1} of {entries.length}</p>
          <button className="icon-btn" onClick={() => setListOpen(true)} aria-label="All exercises"><Icon name="list" /></button>
        </header>
        <div className="headline">
          <h1 key={`${lift}/${entry.exercise}`}>{exercise.name}</h1>
          {last && <p className="num">Last time {describeSets(last)}</p>}
          {coach && <p>{coach}</p>}
        </div>
      </div>

      <div className="page">
        <div className="sets" ref={setsRow} role="group" aria-label="Sets">
          {entry.sets.map((set, i) => {
            const load = loadOf(i);
            const state = set.actual ? (isBelow(set) && epley(set.actual) < epley(set.target!) ? ' miss' : ' hit') : '';
            return (
              <button
                key={i}
                className={`num${state}`}
                aria-pressed={i === at}
                aria-label={`Set ${i + 1}, ${kg(load.weight)} by ${load.reps}${set.actual ? ', logged' : ''}`}
                onClick={() => setPicked(i === picked ? null : i)}
              >
                {kg(load.weight)} × {load.reps}
              </button>
            );
          })}
        </div>
        <div className="dials" inert={!current}>
          <Dial name="weight" text={kg(shown.weight)} value={shown.weight} unit={unitName[exercise.unit]} onStep={(dir) => step('weight', dir)} />
          <Dial name="reps" text={String(shown.reps)} value={shown.reps} unit="reps" onStep={(dir) => step('reps', dir)} />
        </div>
        <button className="btn-primary" style={current?.actual ? CLEAR_COLOR : undefined} onClick={press}><Roll text={action} /></button>
      </div>

      {listOpen && (
        <LiftsSheet
          data={data}
          session={session}
          lift={lift}
          onLift={(i) => {
            go(i);
            setListOpen(false);
          }}
          onSwap={(exerciseId) => {
            onSwap(lift, exerciseId);
            setPicked(null);
            setListOpen(false);
          }}
          onFinish={() => {
            if (setsLeft === 0 || confirm(`Finish with ${count(setsLeft, 'set')} not logged?`)) onFinish();
          }}
          onClose={() => setListOpen(false)}
        />
      )}
    </main>
  );
}

interface DialProps {
  name: Field;
  text: string;
  value: number;
  unit: string;
  onStep: (dir: 1 | -1) => void;
}

function Dial({ name, text, value, unit, onStep }: DialProps) {
  const less = useHold(() => onStep(-1));
  const more = useHold(() => onStep(1));
  return (
    <div className="card dial">
      <p className="num" aria-live="polite">
        <b><Roll text={text} value={value} /></b>
        <small>{unit}</small>
      </p>
      <button {...less} className="round" aria-label={name === 'weight' ? 'Less weight' : 'Fewer reps'}><Icon name="minus" size={25} /></button>
      <button {...more} className="round" aria-label={name === 'weight' ? 'More weight' : 'More reps'}><Icon name="plus" size={25} /></button>
    </div>
  );
}
