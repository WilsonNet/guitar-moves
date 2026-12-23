import { useEffect, useMemo } from 'react';
import { ChordDiagram } from './ChordDiagram';
import { RootPicker, TuningSelect, ViewOptions } from './controls';
import { PlayIcon } from './icons';
import { Neck } from './Neck';
import { playNote, strum } from '@/lib/audio';
import { tuningById } from '@/lib/fretboard';
import { href, usePrefs, useQueryState } from '@/lib/state';
import {
  degreeFamily, degreeName, intervalName, noteName, notePc, parseNote, plainName, QUALITIES, qualityById, SHAPES, spell, spellRoot,
} from '@/lib/theory';
import { voicings, type Voicing } from '@/lib/voicings';

const place = (v: Voicing): string => {
  const held = v.frets.filter((f): f is number => f !== null && f > 0);
  if (v.frets.includes(0)) return 'Open';
  const low = Math.min(...held);
  return v.barre ? `Barre, fret ${v.barre.fret}` : `Fret ${low}`;
};
const text = (v: Voicing): string => v.frets.map((f) => f ?? 'x').join(' ');

export function Chords(): React.ReactElement {
  const [query, setQuery] = useQueryState({ root: 'C', type: 'major', shape: '' });
  const [prefs, changePrefs] = usePrefs({ colours: 'each' });
  const quality = qualityById(query.type);
  const parsed = notePc(parseNote(query.root));
  const pc = Number.isNaN(parsed) ? 0 : parsed;
  const root = spellRoot(pc, quality.degrees);
  const tuning = tuningById(prefs.tuning);
  const list = useMemo(() => voicings(tuning.strings, pc, quality), [tuning, pc, quality]);
  const chosen = list.find((v) => text(v) === query.shape) ?? list[0]!;
  const symbol = noteName(root) + quality.symbol;
  const title = `${noteName(root)} ${quality.name}`;
  const arpeggio = SHAPES.find((s) => s.group === 'Arpeggios' && s.degrees.join() === quality.degrees.join());
  useEffect(() => { document.title = `${title} chord · Wil Handbook`; }, [title]);

  const sound = (v: Voicing): void =>
    strum(v.frets.flatMap((f, s) => (f === null ? [] : [tuning.strings[s]! + f])));

  return (
    <div className="tool">
      <TuningSelect prefs={prefs} change={changePrefs} />
      <div className="title-row">
        <h1>{title}{quality.symbol && <span className="symbol">{symbol}</span>}</h1>
        <RootPicker value={pc} degrees={quality.degrees} onChange={(r) => setQuery({ root: r, shape: '' })} />
      </div>
      <div className="toolbar">
        <button type="button" className="button primary" onClick={() => sound(chosen)}><PlayIcon /> Strum</button>
        <select className="select" aria-label="Chord type" value={quality.id} onChange={(e) => setQuery({ type: e.target.value, shape: '' })}>
          {QUALITIES.map((q) => <option key={q.id} value={q.id}>{q.name.charAt(0).toUpperCase() + q.name.slice(1)}</option>)}
        </select>
      </div>
      <div className="view-options"><ViewOptions prefs={prefs} change={changePrefs} /></div>

      <Neck label={`${title} chord, ${text(chosen)}, ${tuning.name}`} strings={tuning.labels} colours={prefs.colours}
        leftHanded={prefs.leftHanded}
        focusFret={chosen.frets.includes(0) ? 0 : Math.min(...chosen.frets.filter((f): f is number => f !== null))}
        muted={chosen.frets.flatMap((f, s) => (f === null ? [s] : []))}
        marks={chosen.frets.flatMap((fret, string) => {
          const d = chosen.degrees[string];
          if (fret === null || !d) return [];
          const name = noteName(spell(root, d));
          return [{
            string, fret, family: degreeFamily(d),
            label: prefs.labels === 'degrees' ? degreeName(d) : name,
            title: `${name}, ${intervalName(d)}`,
          }];
        })}
        onPick={(m) => playNote(tuning.strings[m.string]! + m.fret)} />

      <section className="voicings-section">
        <h2>Ways to play {symbol}</h2>
        <div className="voicings" role="group" aria-label="Voicing" data-colours={prefs.colours}>
          {list.map((v) => (
            <button key={text(v)} type="button" className="voicing" aria-pressed={v === chosen}
              aria-label={`${place(v)}: ${text(v)}`}
              onClick={() => { setQuery({ shape: text(v) }); sound(v); }}>
              <ChordDiagram voicing={v} leftHanded={prefs.leftHanded}
                labelOf={(d) => (prefs.labels === 'degrees' ? degreeName(d) : noteName(spell(root, d)))} />
              <strong>{place(v)}</strong>
              <span>{text(v)}</span>
            </button>
          ))}
        </div>
        <p className="hint">The row under each diagram shows which finger to use: 1 is the index, 4 is the little finger.</p>
      </section>

      <section>
        <h2>Built from</h2>
        <div className="chips" data-colours={prefs.colours}>
          {quality.degrees.map((d) => (
            <span key={d} className="chip">
              <b className="swatch" data-family={degreeFamily(d)}>{degreeName(d)}</b>
              <span>{noteName(spell(root, d))}<small>{intervalName(d)}</small></span>
            </span>
          ))}
        </div>
        {arpeggio && (
          <p className="hint"><a href={`${href('')}?root=${encodeURIComponent(plainName(root))}&shape=${arpeggio.id}`}>See these notes across the whole neck</a></p>
        )}
      </section>
    </div>
  );
}
