import { useMemo } from 'react';
import type { AppData, Session } from '../domain/types';
import { count } from './format';
import { Landscape } from './scene/Landscape';
import { liftsOfSession } from './scene/model';

interface Props {
  data: AppData;
  session: Session;
  onDone: () => void;
}

export function FinishScreen({ data, session, onDone }: Props) {
  const lifts = useMemo(() => liftsOfSession(data, session), [data, session]);
  const sets = lifts.flatMap((l) => l.done);
  const up = lifts.filter((l) => l.raised).length;
  const isFirst = lifts.every((l) => l.past.length === 0);

  return (
    <main className="screen finish">
      <Landscape model={{ view: 'finish', key: session.id, at: 0, hour: 1, lifts }} />
      <div className="sky">
        <div className="headline">
          <h1>{up > 0 ? `${count(up, 'lift')} went up` : 'Workout done'}</h1>
          <p>
            {sets.filter(Boolean).length} of {count(sets.length, 'set')} logged.
            {up > 0 && ' Red flags mark the lifts that beat last time.'}
            {isFirst && ' Next time, every set you logged has a target to beat.'}
          </p>
        </div>
      </div>
      <button className="btn-primary" onClick={onDone}>Done</button>
    </main>
  );
}
