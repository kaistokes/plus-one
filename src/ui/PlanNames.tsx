import { useEffect, useRef } from 'react';
import type { Plan, PlanId } from '../domain/types';

interface Props {
  plans: readonly Plan[];
  chosen: PlanId;
  onChoose: (id: PlanId) => void;
}

const SETTLE_MS = 90;
const LONG_NAME = 14;

/** Plan names in a row you can tap, or swipe until the one you want is on the left. */
export function PlanNames({ plans, chosen, onChoose }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const settle = useRef(0);
  const swiping = useRef(false);
  const settled = useRef(false);

  const inset = () => (row.current ? parseFloat(getComputedStyle(row.current).paddingLeft) : 0);
  const names = () => [...(row.current?.children ?? [])] as HTMLElement[];

  useEffect(() => {
    const name = names()[plans.findIndex((p) => p.id === chosen)];
    if (name && !swiping.current) {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      row.current?.scrollTo({ left: name.offsetLeft - inset(), behavior: settled.current && !calm ? 'smooth' : 'instant' });
    }
    settled.current = true;
  }, [chosen, plans]);
  useEffect(() => () => clearTimeout(settle.current), []);

  const startSwipe = () => (swiping.current = true);
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      if (!swiping.current || !row.current) return;
      const at = row.current.scrollLeft + inset();
      const gaps = names().map((n) => Math.abs(n.offsetLeft - at));
      const plan = plans[gaps.indexOf(Math.min(...gaps))];
      if (plan && plan.id !== chosen) onChoose(plan.id);
    }, SETTLE_MS);
  };

  return (
    <div className="names" role="group" aria-label="Plan" ref={row} onPointerDown={startSwipe} onTouchStart={startSwipe} onWheel={startSwipe} onScroll={onScroll}>
      {plans.map((p) => (
        <button
          key={p.id}
          className={p.name.length > LONG_NAME ? 'long' : ''}
          aria-pressed={p.id === chosen}
          onClick={() => {
            swiping.current = false;
            onChoose(p.id);
          }}
        >
          {p.name}
        </button>
      ))}
    </div>
  );
}
