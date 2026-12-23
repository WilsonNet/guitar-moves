import { useEffect, useRef, useState } from 'react';
import type { Etude } from '@/lib/etudes';
import type { ScoreMap } from '@/lib/score';

interface Props {
  readonly etude: Etude;
  /** Index of the sounding note, or null when stopped. */
  readonly current: number | null;
  readonly loop: readonly [number, number] | null;
  readonly onBar: (bar: number) => void;
}

export function Score({ etude, current, loop, onBar }: Props): React.ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<ScoreMap | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let width = 0;
    let cancelled = false;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.floor(entry!.contentRect.width);
      if (next === width || next === 0) return;
      width = next;
      const css = getComputedStyle(box.current!);
      const token = (name: string): string => css.getPropertyValue(name).trim();
      import('@/lib/score')
        .then((m) => (cancelled || next !== width ? null
          : m.drawScore(sheet.current!, etude, next, { ink: token('--text'), line: token('--staff') })))
        .then((drawn) => { if (drawn && !cancelled) setMap(drawn); })
        .catch((error: unknown) => {
          console.error(error);
          if (!cancelled) setFailed(true);
        });
    });
    observer.observe(box.current!);
    return () => { cancelled = true; observer.disconnect(); };
  }, [etude]);

  const at = current === null ? undefined : map?.notes[current];
  const system = at?.system;
  useEffect(() => {
    if (system === undefined) return;
    cursor.current?.scrollIntoView({
      block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [system]);

  return (
    <div className="score" ref={box} data-ready={map !== null || undefined}>
      <div ref={sheet} className="score-sheet" aria-hidden="true" />
      {!map && !failed && <p className="score-note" role="status">Drawing the score…</p>}
      {failed && <p className="score-note" role="alert">The score could not be drawn. Reload the page to try again. Playback still works.</p>}
      {map?.bars.map((b, i) => (
        <button key={i} type="button" className="score-bar" aria-label={`Go to bar ${i + 1}`}
          data-loop={(loop && i >= loop[0] && i <= loop[1]) || undefined}
          style={{ left: b.x, top: b.system * map.systemHeight, width: b.width, height: map.barHeight }}
          onClick={() => onBar(i)}>
          <span>{i + 1}</span>
        </button>
      ))}
      {at && map && (
        <div ref={cursor} className="score-cursor" style={{ left: at.x, top: at.system * map.systemHeight, height: map.barHeight }} />
      )}
    </div>
  );
}
