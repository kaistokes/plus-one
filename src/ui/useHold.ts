import { useEffect, useRef } from 'react';

const DELAY_MS = 400;
const REPEAT_MS = 70;

/** Button props that run `fn` once on a tap and keep running it while held. */
export function useHold(fn: () => void) {
  const latest = useRef(fn);
  latest.current = fn;
  const timer = useRef(0);
  const repeated = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  const repeat = () => {
    repeated.current = true;
    latest.current();
    timer.current = window.setTimeout(repeat, REPEAT_MS);
  };
  return {
    onPointerDown: () => {
      stop();
      repeated.current = false;
      timer.current = window.setTimeout(repeat, DELAY_MS);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    onClick: () => {
      if (!repeated.current) latest.current();
      repeated.current = false;
    },
  };
}
