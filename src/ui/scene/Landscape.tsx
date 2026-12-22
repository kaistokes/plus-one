import { useEffect, useLayoutEffect, useRef } from 'react';
import { scene, type SceneModel } from './scene';

interface Props {
  model: SceneModel;
  onSwipe?: (dir: 1 | -1) => void;
}

const SWIPE_PX = 45;
/** The page's torn top edge overlaps the painting by this much. */
const SHORE_PX = 22;

/** The painted scene behind a screen. It meets the screen's `.page` and stays clear of its `.headline`. */
export function Landscape({ model, onSwipe }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const downAt = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = host.current;
    const screen = el?.parentElement;
    if (!el || !screen) return;
    el.append(scene().element);
    const measure = () => {
      const box = screen.getBoundingClientRect();
      const page = screen.querySelector('.page')?.getBoundingClientRect();
      const headline = screen.querySelector('.headline')?.getBoundingClientRect();
      scene().measure(
        box.width,
        box.height,
        page ? page.top - box.top - SHORE_PX : box.height * 0.8,
        headline ? headline.bottom - box.top : 0,
      );
    };
    measure();
    const watcher = new ResizeObserver(measure);
    for (const node of [screen, ...screen.querySelectorAll('.page, .headline')]) watcher.observe(node);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => scene().show(model));

  return (
    <div
      className="land"
      ref={host}
      onPointerDown={(e) => (downAt.current = e.clientX)}
      onPointerUp={(e) => {
        const moved = e.clientX - (downAt.current ?? e.clientX);
        downAt.current = null;
        if (Math.abs(moved) > SWIPE_PX) onSwipe?.(moved < 0 ? 1 : -1);
      }}
    />
  );
}
