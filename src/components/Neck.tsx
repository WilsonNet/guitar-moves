import { useEffect, useRef, useState } from 'react';
import { FRETS } from '@/lib/fretboard';

export interface NeckMark {
  readonly string: number;
  readonly fret: number;
  readonly label: string;
  /** Spoken description, such as "C, minor 3rd". */
  readonly title: string;
  readonly family: number;
  readonly dim?: boolean;
  readonly active?: boolean;
}

interface Props {
  readonly label: string;
  readonly strings: readonly string[];
  readonly marks: readonly NeckMark[];
  readonly frets?: number;
  readonly colours: 'root' | 'each';
  readonly leftHanded: boolean;
  readonly muted?: readonly number[];
  /** Fret to bring into view on narrow screens. */
  readonly focusFret?: number | null;
  readonly onPick: (mark: NeckMark) => void;
}

const INLAYS = [3, 5, 7, 9, 15];
const id = (m: { string: number; fret: number }): string => `${m.string}:${m.fret}`;

export function Neck({
  label, strings, marks, frets = FRETS, colours, leftHanded, muted = [], focusFret = null, onPick,
}: Props): React.ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const tabStop = marks.some((m) => id(m) === focused) ? focused : marks[0] ? id(marks[0]) : null;

  useEffect(() => {
    const box = scroller.current;
    if (!box || focusFret === null || box.scrollWidth <= box.clientWidth) return;
    const cell = box.querySelector<HTMLElement>(`[data-number="${focusFret}"]`);
    if (!cell) return;
    if (focusFret <= 1) {
      box.scrollTo({ left: 0 });
      return;
    }
    const by = leftHanded
      ? cell.getBoundingClientRect().right - box.getBoundingClientRect().right + 64
      : cell.getBoundingClientRect().left - box.getBoundingClientRect().left - 64;
    box.scrollBy({ left: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [focusFret, leftHanded]);

  const move = (event: React.KeyboardEvent, from: NeckMark): void => {
    const side = leftHanded ? -1 : 1;
    const step = ({ ArrowRight: [0, side], ArrowLeft: [0, -side], ArrowUp: [1, 0], ArrowDown: [-1, 0] } as const)[event.key as 'ArrowUp'];
    if (!step) return;
    event.preventDefault();
    const [ds, df] = step as readonly [number, number];
    const next = marks
      .filter((m) => (df ? m.string === from.string && (m.fret - from.fret) * df > 0 : (m.string - from.string) * ds > 0))
      .sort((a, b) =>
        Math.abs(a.string - from.string) * 100 + Math.abs(a.fret - from.fret)
        - Math.abs(b.string - from.string) * 100 - Math.abs(b.fret - from.fret))[0];
    if (!next) return;
    setFocused(id(next));
    scroller.current?.querySelector<HTMLElement>(`[data-note="${id(next)}"]`)?.focus();
  };

  return (
    <div className="neck-scroll" ref={scroller}>
      <div className="neck" role="group" aria-label={label} data-colours={colours} data-hand={leftHanded ? 'left' : 'right'}
        style={{ '--frets': frets } as React.CSSProperties}>
        <div className="neck-wood" aria-hidden="true">
          {Array.from({ length: frets }, (_, i) => i + 1).map((f) => (
            <span key={f} className="neck-fret" data-inlay={f === 12 ? 'double' : INLAYS.includes(f) ? 'single' : undefined} />
          ))}
        </div>
        {strings.map((_, i) => strings.length - 1 - i).map((s) => (
          <div key={s} className="neck-string" style={{ '--gauge': `${1 + (strings.length - 1 - s) * 0.5}px` } as React.CSSProperties}>
            <span className="neck-name" aria-hidden="true"><bdi dir="ltr">{strings[s]}</bdi></span>
            {muted.includes(s) && <span className="neck-muted" role="img" aria-label={`${strings[s]} string not played`} />}
            {marks.filter((m) => m.string === s).map((m) => (
              <button key={m.fret} type="button" className="note" data-note={id(m)} data-family={m.family}
                data-dim={m.dim || undefined} data-active={m.active || undefined}
                style={{ gridColumn: m.fret + 2 }} tabIndex={id(m) === tabStop ? 0 : -1}
                aria-label={`${m.title}, ${m.fret === 0 ? 'open' : `fret ${m.fret}`}, string ${strings.length - s}`}
                onClick={() => { setFocused(id(m)); onPick(m); }} onKeyDown={(e) => move(e, m)}>
                {m.label}
              </button>
            ))}
          </div>
        ))}
        <div className="neck-numbers" aria-hidden="true">
          <span className="neck-name" />
          {Array.from({ length: frets }, (_, i) => i + 1).map((f) => (
            <span key={f} data-number={f} style={{ gridColumn: f + 2 }}>{f}</span>
          ))}
          <span data-number={0} style={{ gridColumn: 2 }} />
        </div>
      </div>
    </div>
  );
}
