import { useEffect, useMemo, useRef, useState } from 'react';
import { ChordLinks } from './ChordLinks';
import { RootPicker, TuningSelect, ViewOptions } from './controls';
import { PlayIcon, StopIcon } from './icons';
import { Neck } from './Neck';
import { playNote, Sequence } from '@/lib/audio';
import { lowestOctave, neckNotes, noteKey, positions, tuningById } from '@/lib/fretboard';
import { usePrefs, useQueryState } from '@/lib/state';
import {
  degreeFamily, degreeName, intervalName, noteName, notePc, parseNote, shapeById, SHAPES, spell, spellRoot,
} from '@/lib/theory';

const GROUPS = ['Scales', 'Modes', 'Arpeggios', 'Intervals'] as const;

export function Explorer({ shape: firstShape = 'minor', root: firstRoot = 'A' }: {
  readonly shape?: string; readonly root?: string;
}): React.ReactElement {
  const [query, setQuery] = useQueryState({ root: firstRoot, shape: firstShape, pos: '' });
  const [prefs, changePrefs] = usePrefs(firstShape === 'intervals' ? { colours: 'each' } : {});
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const sequence = useRef<Sequence | null>(null);
  const positionRow = useRef<HTMLDivElement>(null);

  const shape = shapeById(query.shape);
  const parsed = notePc(parseNote(query.root));
  const pc = Number.isNaN(parsed) ? 9 : parsed;
  const root = spellRoot(pc, shape.degrees);
  const tuning = tuningById(prefs.tuning);
  const notes = useMemo(() => neckNotes(tuning.strings, pc, shape.degrees), [tuning, pc, shape]);
  const boxes = useMemo(() => positions(notes), [notes]);
  const box = boxes.find((b) => b.id === query.pos);
  const inBox = useMemo(() => new Set(box?.notes.map(noteKey)), [box]);
  const title = `${noteName(root)} ${shape.name}`;

  const stop = (): void => {
    sequence.current?.stop();
    sequence.current = null;
    setPlaying(false);
    setActive(null);
  };
  useEffect(() => stop, [pc, shape, tuning, query.pos]);
  useEffect(() => { document.title = `${title} · Wil Handbook`; }, [title]);

  // On phones the row scrolls sideways; keep the chosen position visible without moving the page.
  useEffect(() => {
    const row = positionRow.current;
    const chosen = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !chosen) return;
    const [a, b] = [row.getBoundingClientRect(), chosen.getBoundingClientRect()];
    row.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2 });
  }, [query.pos, boxes]);

  const play = (): void => {
    if (playing) return stop();
    const run = (box?.notes ?? lowestOctave(notes)).filter((n) => !hidden.has(n.degree));
    if (run.length === 0) return;
    setPlaying(true);
    sequence.current = new Sequence({
      events: run.map((n, i) => ({ start: i, beats: i === run.length - 1 ? 3 : 1, midis: [n.midi] })),
      tempo: 200, from: 0, to: run.length + 2,
      onBeat: (beat) => setActive(noteKey(run[Math.min(run.length - 1, Math.floor(beat))]!)),
      onEnd: stop,
    });
  };

  const toggle = (degree: string): void => {
    const next = new Set(hidden);
    if (!next.delete(degree)) next.add(degree);
    setHidden(next);
  };

  return (
    <div className="tool">
      <TuningSelect prefs={prefs} change={changePrefs} />
      <div className="title-row">
        <h1>{title}</h1>
        <RootPicker value={pc} degrees={shape.degrees} onChange={(r) => setQuery({ root: r, pos: '' })} />
      </div>

      <div className="toolbar">
        <button type="button" className="button primary" onClick={play}>
          {playing ? <><StopIcon /> Stop</> : <><PlayIcon /> Play</>}
        </button>
        <select className="select" aria-label="Scale, mode or arpeggio" value={shape.id}
          onChange={(e) => { setHidden(new Set()); setQuery({ shape: e.target.value, pos: '' }); }}>
          {GROUPS.map((g) => (
            <optgroup key={g} label={g}>
              {SHAPES.filter((s) => s.group === g).map((s) => (
                <option key={s.id} value={s.id}>{s.id === 'intervals' ? 'All 12 intervals' : s.name.charAt(0).toUpperCase() + s.name.slice(1)}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="view-options"><ViewOptions prefs={prefs} change={changePrefs} /></div>

      <Neck label={`${title} on the neck, ${tuning.name}`} strings={tuning.labels} colours={prefs.colours}
        leftHanded={prefs.leftHanded} focusFret={box ? Math.min(...box.notes.map((n) => n.fret)) : null}
        marks={notes.filter((n) => !hidden.has(n.degree)).map((n) => ({
          ...n,
          family: degreeFamily(n.degree),
          label: prefs.labels === 'degrees' ? degreeName(n.degree) : noteName(spell(root, n.degree)),
          title: `${noteName(spell(root, n.degree))}, ${intervalName(n.degree)}`,
          dim: box !== undefined && !inBox.has(noteKey(n)),
          active: active === noteKey(n),
        }))}
        onPick={(m) => playNote(tuning.strings[m.string]! + m.fret)} />

      {boxes.length > 0 && (
        <div className="positions" ref={positionRow} role="group" aria-label="Position">
          <button type="button" className="button" aria-pressed={!box} onClick={() => setQuery({ pos: '' })}>Whole neck</button>
          {boxes.map((b) => (
            <button key={b.id} type="button" className="button" aria-pressed={b === box} onClick={() => setQuery({ pos: b.id })}>{b.label}</button>
          ))}
        </div>
      )}

      <section className="below-neck" aria-label="Notes in this shape">
        <div className="chips" data-colours={prefs.colours}>
          {shape.degrees.map((d) => (
            <button key={d} type="button" className="chip" aria-pressed={!hidden.has(d)} onClick={() => toggle(d)}
              title={hidden.has(d) ? 'Show on the neck' : 'Hide from the neck'}>
              <b className="swatch" data-family={degreeFamily(d)}>{degreeName(d)}</b>
              <span>{noteName(spell(root, d))}<small>{intervalName(d)}</small></span>
            </button>
          ))}
        </div>
        <p className="hint">{shape.about} Select an interval to hide it.</p>
      </section>

      <ChordLinks root={root} shape={shape} title={title} />
    </div>
  );
}
