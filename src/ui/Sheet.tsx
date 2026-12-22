import { useEffect, type ReactNode } from 'react';
import { renewSkyEdge } from './skyEdge';

interface Props {
  label: string;
  /** Replaces the label as the heading, for a back button. */
  heading?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

export function Sheet({ label, heading, onClose, children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    renewSkyEdge(true);
    return () => renewSkyEdge(false);
  }, []);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          {heading ?? <h2>{label}</h2>}
          <button className="btn-text" onClick={onClose}>Done</button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
