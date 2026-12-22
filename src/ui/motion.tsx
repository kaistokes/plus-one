import { useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Longest wait for the browser to start a cross-fade before changing the screen without one. */
const FADE_START_MS = 350;

/** Changes screen with a cross-fade where the browser has one. */
export function changeScreen(change: () => void) {
  if (!document.startViewTransition || isCalm() || document.hidden) return change();
  let changed = false;
  const run = () => {
    if (changed) return;
    changed = true;
    flushSync(change);
  };
  setTimeout(run, FADE_START_MS);
  const fade = document.startViewTransition(run);
  fade.ready.catch(() => {});
  fade.finished.catch(() => {});
}

/** Text that rolls up when its number rises and down when it falls. */
export function Roll({ text, value = 0 }: { text: string; value?: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const before = useRef({ text, value });
  useLayoutEffect(() => {
    const prev = before.current;
    before.current = { text, value };
    if (prev.text === text || isCalm()) return;
    const from = value < prev.value ? '-38%' : '38%';
    el.current?.animate([{ translate: `0 ${from}`, opacity: 0 }, { translate: '0 0', opacity: 1 }], {
      duration: 340,
      easing: 'cubic-bezier(.2,1.2,.3,1)',
    });
  }, [text, value]);
  return <span ref={el} className="roll">{text}</span>;
}

const SPARKS = 12;

/** A burst of dots out of a set as it is logged. */
export function sparkle(from: Element | null | undefined) {
  if (!from || isCalm()) return;
  const box = from.getBoundingClientRect();
  for (let i = 0; i < SPARKS; i++) {
    const dot = document.createElement('i');
    dot.className = 'spark';
    dot.style.left = `${box.left + box.width / 2}px`;
    dot.style.top = `${box.top + box.height / 2}px`;
    document.body.append(dot);
    const angle = ((i * 360) / SPARKS + 12) * (Math.PI / 180);
    const far = i % 2 ? 46 : 62;
    const at = (x: number, y: number, scale: number) =>
      `translate(calc(-50% + ${Math.cos(angle) * far * x}px), calc(-50% + ${Math.sin(angle) * far * y}px)) scale(${scale})`;
    dot.animate([{ transform: at(0, 0, 1) }, { transform: at(1.3, 0.7, 1), offset: 0.4 }, { transform: at(1.5, 0.8, 0) }], {
      duration: 620,
      easing: 'cubic-bezier(.1,.8,.3,1)',
    }).onfinish = () => dot.remove();
  }
}
