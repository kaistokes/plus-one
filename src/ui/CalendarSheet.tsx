import { useState } from 'react';
import { planOfSession } from '../domain/program';
import { finishedSessions, localDate } from '../domain/schedule';
import { currentStreak } from '../domain/streak';
import type { AppData, Plan } from '../domain/types';
import { count } from './format';
import { Icon } from './icons';
import { Sheet } from './Sheet';

interface Props {
  data: AppData;
  onClose: () => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Always six weeks, so the month arrows stay put. */
function monthCells(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: 42 }, (_, i) => (i < lead || i >= lead + length ? null : new Date(year, month, i - lead + 1)));
}

export function CalendarSheet({ data, onClose }: Props) {
  const now = new Date();
  const today = localDate(now);
  const [offset, setOffset] = useState(0);
  const shown = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const planOn = new Map<string, Plan>(finishedSessions(data).map((s) => [s.date, planOfSession(data, s)]));
  const streak = currentStreak(data, today);
  const cells = monthCells(shown.getFullYear(), shown.getMonth());
  const visits = cells.filter((d) => d && planOn.has(localDate(d))).length;

  return (
    <Sheet label="Calendar" onClose={onClose}>
      <div className="card streak">
        <span className="num">{streak}</span>
        <span>
          day streak
          <span className="muted">Every gym day adds one. Three rest days in a row resets it.</span>
        </span>
      </div>
      <div className="month">
        <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label="Previous month">
          <Icon name="back" />
        </button>
        <div>
          <b>{shown.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</b>
          <div className="muted">{count(visits, 'session')}</div>
        </div>
        <button
          className="icon-btn"
          onClick={() => setOffset(offset + 1)}
          disabled={offset >= 0}
          aria-label="Next month"
        >
          <Icon name="forward" />
        </button>
      </div>
      <div className="cal-grid">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="muted">{d}</span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={i} className="cal-day" />;
          const date = localDate(d);
          const plan = planOn.get(date);
          return (
            <span
              key={i}
              className={`cal-day num${plan ? ` cal-${plan.region}` : ''}${date === today ? ' today' : ''}`}
              aria-label={plan ? `${date}, ${plan.name}` : date}
            >
              {d.getDate()}
            </span>
          );
        })}
      </div>
      <div className="muted legend">
        <span><span className="cal-dot cal-upper" /> Upper</span>
        <span><span className="cal-dot cal-lower" /> Lower</span>
      </div>
    </Sheet>
  );
}
