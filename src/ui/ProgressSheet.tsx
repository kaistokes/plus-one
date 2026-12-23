import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { exercises } from '../domain/catalogue';
import { progressOrder, rangeStart, RANGES, timeline, windowOf, type Range, type Window } from '../domain/progress';
import { regionOf } from '../domain/program';
import { addDays, dayNumber, localDate } from '../domain/schedule';
import type { AppData, ExerciseId } from '../domain/types';
import { dayMonth, kg, unitName } from './format';
import { Icon } from './icons';
import { Sheet } from './Sheet';
import { StepChart } from './StepChart';

interface Props {
  data: AppData;
  onClose: () => void;
}

const colorOf = (id: ExerciseId) => (regionOf([id]) === 'upper' ? 'var(--teal)' : 'var(--purple)');

const signed = (change: number) => (change > 0 ? `+${kg(change)}` : change < 0 ? `−${kg(-change)}` : '±0');

export function ProgressSheet({ data, onClose }: Props) {
  const today = localDate(new Date());
  const [range, setRange] = useState<Range>('All');
  const [open, setOpen] = useState<ExerciseId | null>(null);
  const body = useRef<Element | null>(null);
  const place = useRef(0);
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = open ? 0 : place.current;
  }, [open]);
  const lifts = progressOrder(data)
    .map((id) => ({ id, points: timeline(data, id) }))
    .filter((l) => l.points.length > 0);
  const first = lifts.map((l) => l.points[0]?.date ?? today).sort()[0];
  const from = rangeStart(range, today, first);
  const middle = addDays(from, Math.round((dayNumber(today) - dayNumber(from)) / 2));
  const lift = lifts.find((l) => l.id === open);

  const rangePicker = (
    <div className="seg" role="group" aria-label="Time range">
      {RANGES.map((r) => (
        <button key={r} className={r === range ? 'on' : ''} aria-pressed={r === range} onClick={() => setRange(r)}>
          {r}
        </button>
      ))}
    </div>
  );

  return (
    <Sheet
      label="Progress"
      heading={lift && (
        <button className="btn-text back" onClick={() => setOpen(null)}>
          <Icon name="back" size={18} /> Progress
        </button>
      )}
      onClose={onClose}
    >
      {lifts.length === 0 ? (
        <p className="muted">Finish a workout and each lift's weight shows up here.</p>
      ) : lift ? (
        <Detail id={lift.id} win={windowOf(lift.points, from, today)} rangePicker={rangePicker} />
      ) : (
        <>
          {rangePicker}
          <div className="muted num dates">
            <span>{dayMonth(from)}</span>
            <span>{dayMonth(middle)}</span>
            <span>{dayMonth(today)}</span>
          </div>
          <div className="tiles">
            {lifts.map(({ id, points }) => {
              const win = windowOf(points, from, today);
              return (
                <button key={id} className="card tile" onClick={(e) => {
                    body.current = e.currentTarget.closest('.sheet-body');
                    place.current = body.current?.scrollTop ?? 0;
                    setOpen(id);
                  }}>
                  <span className="muted tile-name">{exercises[id].name}</span>
                  <span className="reading num">
                    <b>{kg(win.current)}</b>
                    <span className={win.change > 0 ? 'gain' : ''}>{signed(win.change)}</span>
                  </span>
                  <StepChart window={win} color={colorOf(id)} />
                </button>
              );
            })}
          </div>
        </>
      )}
    </Sheet>
  );
}

function Detail({ id, win, rangePicker }: { id: ExerciseId; win: Window; rangePicker: ReactNode }) {
  const exercise = exercises[id];
  const stats: [string, string][] = [
    ['Start', kg(win.start)],
    ['Best set', win.best ? `${kg(win.best.weight)} × ${win.best.reps}` : '–'],
    ['Weight jumps', String(win.jumps.length)],
  ];
  return (
    <>
      <div>
        <h2>{exercise.name}</h2>
        <div className="reading big num">
          <b>{kg(win.current)}</b>
          <span>{unitName[exercise.unit]}</span>
          <span className={win.change > 0 ? 'gain' : ''}>{signed(win.change)} kg</span>
        </div>
      </div>
      {rangePicker}
      <div className="card">
        <StepChart window={win} color={colorOf(id)} detailed />
      </div>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <div className="muted">{label}</div>
            <div className="num">{value}</div>
          </div>
        ))}
      </div>
      {win.jumps.length > 0 && (
        <div>
          {[...win.jumps].reverse().map((j) => (
            <div key={j.date} className="jump">
              <span className="muted">{dayMonth(j.date)}</span>
              <span className="num">
                <span className="muted">{kg(j.from)} to</span> {kg(j.to)}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
