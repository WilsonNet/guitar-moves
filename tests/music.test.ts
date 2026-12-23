import { describe, expect, it } from 'bun:test';
import {
  degreeSemitones, noteName, parseNote, QUALITIES, qualityById, scaleChords, shapeById, SHAPES, spell, spellRoot,
} from '../src/lib/theory';
import { midiHz, pluck } from '../src/lib/pluck';
import { lowestOctave, neckNotes, positions, tuningById, TUNINGS } from '../src/lib/fretboard';
import { voicings } from '../src/lib/voicings';
import { barBeats, ETUDES, placeMidi } from '../src/lib/etudes';

const STD = tuningById('standard').strings;
const pc = (n: string) => ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].indexOf(n);
const spelled = (root: string, id: string) => {
  const { degrees } = shapeById(id);
  const r = spellRoot(pc(root), degrees);
  return degrees.map((d) => noteName(spell(r, d))).join(' ');
};

describe('spelling', () => {
  it.each([
    ['C', 'major', 'C D E F G A B'],
    ['C#', 'major', 'D♭ E♭ F G♭ A♭ B♭ C'],
    ['C#', 'minor', 'C♯ D♯ E F♯ G♯ A B'],
    ['Eb', 'minor-pentatonic', 'E♭ G♭ A♭ B♭ D♭'],
    ['F', 'lydian', 'F G A B C D E'],
    ['A', 'harmonic-minor', 'A B C D E F G♯'],
    ['Ab', 'minor', 'G♯ A♯ B C♯ D♯ E F♯'],
  ])('%s %s', (root, id, want) => expect(spelled(root, id)).toBe(want));

  it('never doubles an accidental in a seven-note scale', () => {
    for (const s of SHAPES.filter((x) => x.degrees.length === 7 && x.id !== 'harmonic-minor')) {
      for (let r = 0; r < 12; r++) {
        const root = spellRoot(r, s.degrees);
        for (const d of s.degrees) expect(Math.abs(spell(root, d).acc), `${r} ${s.id}`).toBeLessThan(2);
      }
    }
  });
  it('folds extensions', () => expect(degreeSemitones('9')).toBe(2));
  it('builds the chords of a key', () =>
    expect(scaleChords(parseNote('G'), shapeById('major').degrees).map((c) => c.numeral + ' ' + noteName(c.root) + c.quality.symbol))
      .toEqual(['I G', 'ii Am', 'iii Bm', 'IV C', 'V D', 'vi Em', 'vii° F♯dim']));
});

describe('positions', () => {
  const box = (root: string, id: string, anchor: string) =>
    [0, 1, 2, 3, 4, 5].map((s) =>
      positions(neckNotes(STD, pc(root), shapeById(id).degrees)).find((p) => p.id === anchor)!
        .notes.filter((n) => n.string === s).map((n) => n.fret).join('-'));

  it('finds the five pentatonic boxes', () => {
    expect(positions(neckNotes(STD, 9, shapeById('minor-pentatonic').degrees))).toHaveLength(5);
    expect(box('A', 'minor-pentatonic', '5')).toEqual(['5-8', '5-7', '5-7', '5-7', '5-8', '5-8']);
    expect(box('A', 'minor-pentatonic', '8')).toEqual(['8-10', '7-10', '7-10', '7-9', '8-10', '8-10']);
    expect(box('A', 'minor-pentatonic', '10')).toEqual(['10-12', '10-12', '10-12', '9-12', '10-13', '10-12']);
  });
  it('finds the familiar A minor position', () =>
    expect(box('A', 'minor', '5')).toEqual(['5-7-8', '5-7-8', '5-7', '4-5-7', '5-6-8', '5-7-8']));
  it('covers every scale note without gaps in standard tuning', () => {
    for (const s of SHAPES.filter((x) => x.id !== 'intervals')) for (let r = 0; r < 12; r++) {
      for (const p of positions(neckNotes(STD, r, s.degrees))) {
        const pcs = new Set(s.degrees.map((d) => (r + degreeSemitones(d)) % 12));
        const midis = p.notes.map((n) => n.midi);
        for (let m = midis[0]!; m <= midis.at(-1)!; m++) {
          expect(midis.includes(m), `${s.id} ${r} pos ${p.id} midi ${m}`).toBe(pcs.has(m % 12));
        }
      }
    }
  });
  it('plays one octave from the lowest root', () =>
    expect(lowestOctave(neckNotes(STD, 0, shapeById('major').degrees)).map((n) => n.midi))
      .toEqual([48, 50, 52, 53, 55, 57, 59, 60]));
});

describe('voicings', () => {
  const list = (root: string, q: string) =>
    voicings(STD, pc(root), qualityById(q)).map((v) => v.frets.map((f) => f ?? 'x').join(''));
  it.each([
    ['C', 'major', 'x32010'], ['A', 'major', 'x02220'], ['G', 'major', '320003'], ['E', 'major', '022100'],
    ['D', 'major', 'xx0232'], ['F', 'major', '133211'], ['B', 'major', 'x24442'], ['A', 'minor', 'x02210'],
    ['E', 'minor', '022000'], ['D', 'minor', 'xx0231'], ['B', 'minor', 'x24432'], ['F', 'minor', '133111'],
    ['G', '7', '320001'], ['C', '7', 'x32310'], ['D', '7', 'xx0212'], ['E', '7', '020100'], ['A', '7', 'x02020'],
    ['B', '7', 'x21202'], ['C', 'maj7', 'x32000'], ['A', 'm7', 'x02010'], ['D', 'sus4', 'xx0233'], ['A', 'sus2', 'x02200'],
  ])('%s %s includes %s', (root, q, want) => expect(list(root, q)).toContain(want));

  it.each([
    ['B', 'minor', 'x24432'], ['B', 'major', 'x24442'], ['F#', 'minor', '244222'], ['C', 'minor', 'x35543'],
    ['C#', 'minor', 'x46654'], ['F', 'major', '133211'], ['Eb', 'major', 'x68886'], ['Ab', 'major', '466544'],
    ['Bb', 'major', 'x13331'], ['G', 'minor', '355333'], ['C', 'major', 'x32010'], ['D', 'major', 'xx0232'],
    ['G', 'major', '320003'], ['B', '7', 'x21202'], ['F#', '7', '242322'], ['B', 'm7', 'x24232'], ['D', 'm7', 'xx0211'],
  ])('%s %s opens on the shape players expect, %s', (root, q, want) => expect(list(root, q)[0]).toBe(want));

  it('never opens high on the neck, for any chord', () => {
    const high = QUALITIES.flatMap((q) => Array.from({ length: 12 }, (_, r) => {
      const v = voicings(STD, r, q)[0]!;
      const low = Math.min(...v.frets.filter((f): f is number => f !== null && f > 0));
      return low > 7 ? `${r} ${q.id} ${v.frets.join(' ')}` : null;
    })).filter((x) => x !== null);
    expect(high).toEqual([]);
  });
  it.each([['B', '9', 'x21222'], ['F', '9', '131213'], ['E', 'sus2', '024400'], ['G', 'sus2', '300033'], ['C', '6', 'x32210'],
    ['C', 'm7b5', 'x3434x'], ['B', 'dim7', 'x2313x']])('%s %s opens on %s', (root, q, want) => expect(list(root, q)[0]).toBe(want));

  it('offers something playable for every chord in every tuning', () => {
    for (const t of TUNINGS) for (const q of QUALITIES) for (let r = 0; r < 12; r++) {
      const found = voicings(t.strings, r, q);
      expect(found.length, `${t.id} ${r} ${q.id}`).toBeGreaterThan(0);
      for (const v of found) {
        const used = v.fingers.filter((f) => f !== null);
        expect(Math.max(0, ...used)).toBeLessThanOrEqual(4);
        if (!v.barre) expect(new Set(used).size).toBe(used.length);
      }
    }
  });
});

describe('etudes', () => {
  it.each(ETUDES.map((e) => [e.slug, e] as const))('%s has full bars in first position', (_, e) => {
    e.bars.forEach((bar, i) =>
      expect(bar.reduce((s, n) => s + n.beats, 0), `bar ${i + 1}`).toBe(barBeats(e)));
    for (const n of e.bars.flat()) for (const p of n.places) {
      expect(p.string).toBeGreaterThan(0);
      expect(p.string).toBeLessThan(7);
      expect(p.fret).toBeLessThan(5);
    }
  });
  it.each(ETUDES.map((e) => [e.slug, e] as const))('%s marks only some notes, and marks them correctly', (_, e) => {
    const all = e.bars.flat();
    const marked = all.filter((n) => n.marks.fingers.length || n.marks.string || n.marks.pick);
    expect(marked.length).toBeGreaterThan(0);
    expect(marked.length).toBeLessThan(all.length / 2);
    for (const n of marked.filter((x) => x.marks.fingers.length)) {
      expect(n.marks.fingers).toHaveLength(n.places.length);
      n.places.forEach((p, i) => expect(n.marks.fingers[i] === 0, `bar ${n.bar + 1}`).toBe(p.fret === 0));
    }
  });
  it('spells Aura Lee correctly', () => {
    const e = ETUDES.find((x) => x.slug === 'aura-lee')!;
    expect(e.bars.slice(0, 4).flat().map((n) => placeMidi(n.places[0]!))).toEqual([55, 60, 59, 60, 62, 57, 62, 60, 59, 57, 59, 60]);
  });
});

describe('plucked string', () => {
  it.each([40, 52, 64, 79])('midi %i is in tune within 5 cents', (midi) => {
    const rate = 48000;
    const wave = pluck(midi, rate, 1.2);
    const want = rate / midiHz(midi);
    const score = (lag: number) => {
      let sum = 0;
      for (let i = 9600; i < 33600; i++) {
        const at = i + lag; const f = Math.floor(at);
        sum += wave[i]! * (wave[f]! + (at - f) * (wave[f + 1]! - wave[f]!));
      }
      return sum;
    };
    // Ten periods, for resolution finer than one sample.
    let best = 0; let top = -Infinity;
    for (let lag = want * 10 * 0.985; lag < want * 10 * 1.015; lag += 0.1) {
      const s = score(lag);
      if (s > top) { top = s; best = lag; }
    }
    expect(Math.abs(1200 * Math.log2(best / (want * 10)))).toBeLessThan(5);
  });
});
