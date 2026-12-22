import { useState } from 'react';
import { exercises } from '../domain/catalogue';
import { blankPlan, draftProblem, MAX_PLANS, type ProgramDraft } from '../domain/program';
import type { CustomPlan, PlanId, WeightSteps } from '../domain/types';
import { ExercisePicker } from './ExercisePicker';
import { Icon } from './icons';

interface Props {
  initial: ProgramDraft;
  onSave: (draft: ProgramDraft) => void;
  onClose: () => void;
}

/** Monday first. `day` is `Date.getDay()`. */
const DAYS = [
  { day: 1, letter: 'M', name: 'Monday' },
  { day: 2, letter: 'T', name: 'Tuesday' },
  { day: 3, letter: 'W', name: 'Wednesday' },
  { day: 4, letter: 'T', name: 'Thursday' },
  { day: 5, letter: 'F', name: 'Friday' },
  { day: 6, letter: 'S', name: 'Saturday' },
  { day: 0, letter: 'S', name: 'Sunday' },
];

const STEPS: { value: WeightSteps; label: string }[] = [
  { value: 'kg', label: '1 kg at a time' },
  { value: 'machines', label: 'Preset machine stacks' },
];

function moveUp<T>(list: readonly T[], i: number): T[] {
  const next = [...list];
  next.splice(i - 1, 0, ...next.splice(i, 1));
  return next;
}

export function PlanEditor({ initial, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(initial);
  const [picking, setPicking] = useState<PlanId | null>(null);
  const problem = draftProblem(draft);
  const pickingPlan = draft.plans.find((p) => p.id === picking);

  const edit = (id: PlanId, patch: (p: CustomPlan) => Partial<CustomPlan>) =>
    setDraft((d) => ({ ...d, plans: d.plans.map((p) => (p.id === id ? { ...p, ...patch(p) } : p)) }));
  const toggleDay = (id: PlanId, day: number) =>
    setDraft((d) => ({ ...d, week: d.week.map((p, i) => (i !== day ? p : p === id ? null : id)) }));
  const remove = (plan: CustomPlan) => {
    if (plan.exercises.length > 0 && !confirm(`Delete ${plan.name}? Workouts you logged with it are kept.`)) return;
    setDraft((d) => ({
      ...d,
      plans: d.plans.filter((p) => p.id !== plan.id),
      week: d.week.map((p) => (p === plan.id ? null : p)),
    }));
  };
  const close = () => {
    if (draft === initial || confirm('Leave without saving your changes?')) onClose();
  };

  if (pickingPlan) {
    return (
      <main className="screen overlay">
        <ExercisePicker
          planName={pickingPlan.name}
          chosen={pickingPlan.exercises}
          onToggle={(id) =>
            edit(pickingPlan.id, ({ exercises: ids }) => ({
              exercises: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
            }))
          }
          onBack={() => setPicking(null)}
        />
      </main>
    );
  }

  return (
    <main className="screen overlay">
      <header className="editor-head">
        <button className="icon-btn" onClick={close} aria-label="Close without saving">
          <Icon name="close" />
        </button>
        <h1>Your plans</h1>
      </header>
      <div className="scroll">
        {draft.plans.map((plan) => (
          <section key={plan.id} className="card plan-card">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <label className="field" style={{ flex: 1 }}>
                <input
                  value={plan.name}
                  onChange={(e) => edit(plan.id, () => ({ name: e.target.value }))}
                  aria-label="Plan name"
                  placeholder="Plan name"
                  maxLength={24}
                />
              </label>
              {draft.plans.length > 1 && (
                <button className="btn-text" onClick={() => remove(plan)} aria-label={`Delete ${plan.name}`}>Delete</button>
              )}
            </div>
            <div className="days" role="group" aria-label={`Days for ${plan.name}`}>
              {DAYS.map(({ day, letter, name }) => {
                const on = draft.week[day] === plan.id;
                return (
                  <button key={day} className={on ? 'on' : ''} aria-pressed={on} aria-label={name} onClick={() => toggleDay(plan.id, day)}>
                    {letter}
                  </button>
                );
              })}
            </div>
            <div>
              {plan.exercises.map((id, i) => (
                <div key={id} className="edit-row">
                  <span>{exercises[id].name}</span>
                  <button
                    className="icon-btn"
                    disabled={i === 0}
                    aria-label={`Move ${exercises[id].name} up`}
                    onClick={() => edit(plan.id, (p) => ({ exercises: moveUp(p.exercises, i) }))}
                  >
                    <span style={{ display: 'grid', transform: 'rotate(90deg)' }}><Icon name="back" size={18} /></span>
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Remove ${exercises[id].name}`}
                    onClick={() => edit(plan.id, (p) => ({ exercises: p.exercises.filter((x) => x !== id) }))}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
              ))}
            </div>
            <button className="btn-secondary" style={{ padding: 12 }} onClick={() => setPicking(plan.id)}>Add exercises</button>
          </section>
        ))}
        {draft.plans.length < MAX_PLANS && (
          <button
            className="btn-secondary"
            style={{ flex: 'none' }}
            onClick={() => setDraft((d) => ({ ...d, plans: [...d.plans, blankPlan(d.plans.length + 1)] }))}
          >
            Add another plan
          </button>
        )}
        <section className="card plan-card">
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Weight steps</h2>
          <div className="seg" role="group" aria-label="Weight steps">
            {STEPS.map(({ value, label }) => (
              <button
                key={value}
                className={draft.steps === value ? 'on' : ''}
                aria-pressed={draft.steps === value}
                onClick={() => setDraft((d) => ({ ...d, steps: value }))}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
            {draft.steps === 'kg'
              ? 'Every weight goes up or down by 1 kg. If your machine has bigger gaps, log the weight you used.'
              : 'Weights follow the plates and stacks measured at one gym. Yours may differ.'}
          </p>
        </section>
      </div>
      {problem && <p className="muted" role="status" style={{ margin: 0, textAlign: 'center' }}>{problem}</p>}
      <button
        className="btn-primary"
        disabled={problem !== null}
        onClick={() => onSave({ ...draft, plans: draft.plans.map((p) => ({ ...p, name: p.name.trim() })) })}
      >
        Save plans
      </button>
    </main>
  );
}
