import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackIcon, LoopIcon, MetronomeIcon, NeckIcon, PauseIcon, PlayIcon } from './icons';
import { Neck, type NeckMark } from './Neck';
import { Score } from './Score';
import { playNote, Sequence } from '@/lib/audio';
import { barBeats, ETUDES, formatDuration, placeMidi, totalBeats, type Marks } from '@/lib/etudes';
import { tuningById } from '@/lib/fretboard';
import { usePrefs } from '@/lib/state';
import { noteName, parseNote } from '@/lib/theory';

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Explains only the kinds of marking this etude uses. */
function MarkingKey({ marks }: { readonly marks: readonly Marks[] }): React.ReactElement {
  return (
    <dl className="marking-key" aria-label="Markings in this score">
      {marks.some((m) => m.fingers.length) && <div><dt>0 1 2 3 4</dt><dd>fretting finger, 0 is open</dd></div>}
      {marks.some((m) => m.string) && <div><dt className="circled">1</dt><dd>string number</dd></div>}
      {marks.some((m) => m.pick) && <div><dt><i>p i m a</i></dt><dd>thumb, index, middle, ring</dd></div>}
    </dl>
  );
}

export function EtudePlayer({ slug, children }: {
  readonly slug: string; readonly children?: React.ReactNode;
}): React.ReactElement {
  const etude = ETUDES.find((e) => e.slug === slug)!;
  const bar = barBeats(etude);
  const pulse = etude.time[1] === 8 ? 1.5 : 1;
  const written = etude.tempo / pulse;
  const [prefs] = usePrefs();
  const [bpm, setBpm] = useState(written);
  const [playing, setPlaying] = useState(false);
  const [counting, setCounting] = useState(false);
  const [metronome, setMetronome] = useState(false);
  const [looping, setLooping] = useState(false);
  const [range, setRange] = useState<readonly [number, number]>([0, etude.bars.length - 1]);
  const [current, setCurrent] = useState<number | null>(null);
  const [resume, setResume] = useState(0);
  const sequence = useRef<Sequence | null>(null);
  const beat = useRef(0);
  const neckHome = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);
  /** Off by default: seeing the notes on the neck defeats sight-reading. */
  const [showNeck, setShowNeck] = useState(false);
  useEffect(() => {
    if (!neckHome.current) return;
    const watch = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting && e!.boundingClientRect.top < 0), { threshold: 0.6 });
    watch.observe(neckHome.current);
    return () => watch.disconnect();
  }, [showNeck]);

  const notes = useMemo(() => etude.bars.flat(), [etude]);
  const events = useMemo(() => notes.map((n) => ({
    start: n.start,
    beats: etude.ring ? (n.bar + 1) * bar - n.start : n.beats,
    midis: n.places.map(placeMidi).sort((a, b) => a - b),
  })), [notes, etude, bar]);
  const end = totalBeats(etude);
  const from = looping ? range[0] * bar : 0;
  const to = looping ? (range[1] + 1) * bar : end;

  const halt = useCallback(() => {
    sequence.current?.stop();
    sequence.current = null;
    setPlaying(false);
    setCounting(false);
  }, []);
  useEffect(() => halt, [halt]);

  const indexAt = (b: number): number => Math.max(0, notes.findLastIndex((n) => n.start <= b + 1e-6));

  const start = (at: number): void => {
    halt();
    const begin = at >= from && at < to ? at : from;
    setPlaying(true);
    sequence.current = new Sequence({
      events, tempo: bpm * pulse, from, to, startAt: begin, loop: looping, metronome, pulse, bar, countIn: true,
      onBeat: (b, countingIn) => {
        setCounting(countingIn);
        beat.current = countingIn ? begin : b;
        setCurrent(indexAt(beat.current));
      },
      onEnd: () => { halt(); setCurrent(null); setResume(0); beat.current = 0; },
    });
  };
  const toggle = (): void => {
    if (!playing) return start(resume);
    const n = notes[indexAt(beat.current)]!;
    setResume(n.start);
    halt();
  };
  const goTo = (i: number): void => {
    const was = playing;
    halt();
    setResume(i * bar);
    setCurrent(notes.findIndex((n) => n.bar === i));
    if (was) start(i * bar);
  };
  /** The loop edges are fixed when playback starts, so a change restarts it. */
  const changeLoop = (on: boolean, next: readonly [number, number]): void => {
    if (playing) {
      setResume(notes[indexAt(beat.current)]!.start);
      halt();
    }
    setLooping(on);
    setRange(next);
  };

  const toggleRef = useRef(toggle);
  useEffect(() => { toggleRef.current = toggle; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== ' ' || (e.target as HTMLElement).closest('button, a, input, select')) return;
      e.preventDefault();
      toggleRef.current();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const now = notes[current ?? 0]!;
  const marks = useMemo((): NeckMark[] => {
    const inBar = new Map<string, NeckMark>();
    const names = etude.flatBars.includes(now.bar) ? FLATS : SHARPS;
    for (const n of [...notes.filter((x) => x.bar === now.bar), now]) for (const p of n.places) {
      const name = noteName(parseNote(names[placeMidi(p) % 12]!));
      inBar.set(`${p.string}:${p.fret}`, {
        string: 6 - p.string, fret: p.fret, label: name, title: name, family: 5,
        dim: current !== null && n !== now, active: current !== null && n === now,
      });
    }
    return [...inBar.values()];
  }, [notes, now, current, etude]);

  const bars = etude.bars.map((_, i) => i);
  return (
    <>
      <div className="lesson-top" data-neck={showNeck || undefined}>
        {showNeck && (
          <div ref={neckHome} className="lesson-neck" data-pinned={(away && current !== null) || undefined}>
            <Neck label={`Notes in bar ${now.bar + 1}`} strings={tuningById('standard').labels} marks={marks} frets={5}
              colours="root" leftHanded={prefs.leftHanded} onPick={(m) => playNote(placeMidi({ string: 6 - m.string, fret: m.fret }))} />
          </div>
        )}
        {children}
      </div>

      <Score etude={etude} current={current} loop={looping ? range : null} onBar={goTo} />
      <MarkingKey marks={notes.map((n) => n.marks)} />

      <div className="transport" role="group" aria-label="Playback">
        <button type="button" className="button icon-only" aria-label="Back to the start" onClick={() => goTo(looping ? range[0] : 0)}><BackIcon /></button>
        <button type="button" className="button primary" onClick={toggle}>
          {playing ? <><PauseIcon /> {counting ? 'Count-in' : 'Pause'}</> : <><PlayIcon /> Play</>}
        </button>
        <label className="tempo">
          <span>Tempo</span>
          <input type="range" min={30} max={Math.round(written * 1.75)} value={bpm} aria-valuetext={`${bpm} beats per minute`}
            onChange={(e) => {
              const next = Number(e.target.value);
              setBpm(next);
              sequence.current?.update({ tempo: next * pulse });
            }} />
          <output>{bpm} bpm</output>
        </label>
        <button type="button" className="button" aria-pressed={metronome} aria-label="Metronome"
          onClick={() => { setMetronome(!metronome); sequence.current?.update({ metronome: !metronome }); }}>
          <MetronomeIcon /> <span className="wide-only">Metronome</span>
        </button>
        <button type="button" className="button" aria-pressed={looping} aria-label="Loop" onClick={() => changeLoop(!looping, range)}><LoopIcon /> <span className="wide-only">Loop</span></button>
        <button type="button" className="button" aria-pressed={showNeck} aria-label="Show on neck" onClick={() => setShowNeck(!showNeck)}>
          <NeckIcon /> <span className="wide-only">Show on neck</span>
        </button>
        {looping && (
          <div className="loop-range">
            <label>Bars <select className="select" value={range[0]} aria-label="Loop from bar"
              onChange={(e) => { const a = Number(e.target.value); changeLoop(true, [a, Math.max(a, range[1])]); }}>
              {bars.map((i) => <option key={i} value={i}>{i + 1}</option>)}
            </select></label>
            <label>to <select className="select" value={range[1]} aria-label="Loop to bar"
              onChange={(e) => { const b = Number(e.target.value); changeLoop(true, [Math.min(b, range[0]), b]); }}>
              {bars.map((i) => <option key={i} value={i}>{i + 1}</option>)}
            </select></label>
          </div>
        )}
        <span className="running-time">{formatDuration((to - from) * 60 / (bpm * pulse))}</span>
      </div>
    </>
  );
}
