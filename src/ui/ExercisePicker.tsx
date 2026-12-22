import { useState } from 'react';
import { exercises } from '../domain/catalogue';
import { MUSCLES, type ExerciseId, type Muscle } from '../domain/types';
import { Icon } from './icons';

interface Props {
  planName: string;
  chosen: readonly ExerciseId[];
  onToggle: (id: ExerciseId) => void;
  onBack: () => void;
}

const all = Object.values(exercises).sort((a, b) => a.name.localeCompare(b.name));

export function ExercisePicker({ planName, chosen, onToggle, onBack }: Props) {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = all.filter((e) => {
    const text = `${e.name} ${e.muscle}`.toLowerCase();
    return (!muscle || e.muscle === muscle) && words.every((w) => text.includes(w));
  });

  return (
    <>
      <header className="editor-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back to plans">
          <Icon name="back" />
        </button>
        <h1>{planName || 'Exercises'}</h1>
      </header>
      <label className="field">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exercises"
          aria-label="Search exercises"
          autoCorrect="off"
        />
      </label>
      <div className="filters" role="group" aria-label="Muscle">
        {[null, ...MUSCLES].map((m) => (
          <button key={m ?? 'all'} className={m === muscle ? 'on' : ''} aria-pressed={m === muscle} onClick={() => setMuscle(m)}>
            {m ?? 'All'}
          </button>
        ))}
      </div>
      <div className="scroll">
        {MUSCLES.map((m) => {
          const group = matches.filter((e) => e.muscle === m);
          return (
            group.length > 0 && (
              <section key={m} className="card">
                <h2 className="muted" style={{ margin: '0 0 4px', fontWeight: 600 }}>{m}</h2>
                {group.map((e) => {
                  const on = chosen.includes(e.id);
                  return (
                    <button key={e.id} className="pick-row" role="checkbox" aria-checked={on} onClick={() => onToggle(e.id)}>
                      <span>{e.name}</span>
                      <span className={`pick-mark${on ? ' on' : ''}`}>{on && <Icon name="check" size={16} />}</span>
                    </button>
                  );
                })}
              </section>
            )
          );
        })}
        {matches.length === 0 && <p className="muted" style={{ textAlign: 'center' }}>No exercises match that search.</p>}
      </div>
      <button className="btn-primary" onClick={onBack}>
        Done, {chosen.length} {chosen.length === 1 ? 'exercise' : 'exercises'}
      </button>
    </>
  );
}
