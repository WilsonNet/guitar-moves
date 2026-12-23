import { degreeSemitones, mod, type Degree } from './theory';

export const FRETS = 15;

export interface Tuning {
  readonly id: string;
  readonly name: string;
  /** Open strings as sounding MIDI numbers, string 6 (lowest) first. */
  readonly strings: readonly number[];
  readonly labels: readonly string[];
}

const tuning = (id: string, name: string, strings: number[], labels: string): Tuning => ({
  id, name, strings, labels: labels.split(' '),
});

export const TUNINGS: readonly Tuning[] = [
  tuning('standard', 'Standard tuning', [40, 45, 50, 55, 59, 64], 'E A D G B E'),
  tuning('drop-d', 'Drop D', [38, 45, 50, 55, 59, 64], 'D A D G B E'),
  tuning('half-step', 'Half step down', [39, 44, 49, 54, 58, 63], 'E♭ A♭ D♭ G♭ B♭ E♭'),
  tuning('dadgad', 'DADGAD', [38, 45, 50, 55, 57, 62], 'D A D G A D'),
  tuning('open-g', 'Open G', [38, 43, 50, 55, 59, 62], 'D G D G B D'),
  tuning('open-d', 'Open D', [38, 45, 50, 54, 57, 62], 'D A D F♯ A D'),
];
export const tuningById = (id: string): Tuning => TUNINGS.find((t) => t.id === id) ?? TUNINGS[0]!;

export interface NeckNote {
  /** 0 is the lowest string. */
  readonly string: number;
  readonly fret: number;
  readonly midi: number;
  readonly degree: Degree;
}

export const noteKey = (n: { string: number; fret: number }): string => `${n.string}:${n.fret}`;

export function neckNotes(strings: readonly number[], rootPc: number, degrees: readonly Degree[]): NeckNote[] {
  const byPc = new Map(degrees.map((d) => [mod(rootPc + degreeSemitones(d), 12), d]));
  return strings.flatMap((open, string) =>
    Array.from({ length: FRETS + 1 }, (_, fret) => fret).flatMap((fret) => {
      const degree = byPc.get(mod(open + fret, 12));
      return degree === undefined ? [] : [{ string, fret, midi: open + fret, degree }];
    }),
  );
}

export interface Position {
  readonly id: string;
  readonly label: string;
  /** Ascending in pitch, one place per pitch. */
  readonly notes: readonly NeckNote[];
}

const SPAN = 4;

/** One place per pitch, taking the lowest fret when two strings offer the same note. */
function onePerPitch(notes: readonly NeckNote[]): NeckNote[] {
  const best = new Map<number, NeckNote>();
  for (const n of notes) {
    const held = best.get(n.midi);
    if (!held || n.fret < held.fret) best.set(n.midi, n);
  }
  return [...best.values()].sort((a, b) => a.midi - b.midi);
}

/**
 * Hand positions: one five-fret window per scale note on the lowest string.
 * A note a semitone above another scale note shares its neighbour's window,
 * which leaves the five familiar boxes for major, minor and pentatonic scales.
 */
export function positions(notes: readonly NeckNote[]): Position[] {
  if (new Set(notes.map((n) => n.degree)).size > 8) return [];
  const has = (string: number, fret: number): boolean => notes.some((n) => n.string === string && n.fret === fret);
  const starts: number[] = [];
  for (let fret = 0; fret < 12; fret++) {
    if (has(0, fret) && starts.at(-1) !== fret - 1) starts.push(fret);
  }
  return starts.map((anchor) => {
    const reachBack = anchor > 0 && notes.some((n) => n.string > 0 && n.fret === anchor - 1);
    const from = reachBack ? anchor - 1 : anchor;
    const inWindow = onePerPitch(notes.filter((n) => n.fret >= from && n.fret <= from + SPAN));
    const frets = inWindow.map((n) => n.fret);
    const low = Math.min(...frets);
    return {
      id: String(anchor),
      label: low === 0 ? 'Open position' : `Frets ${low}–${Math.max(...frets)}`,
      notes: inWindow,
    };
  });
}

/** The lowest root-to-root octave, for hearing a shape when no position is chosen. */
export function lowestOctave(notes: readonly NeckNote[]): NeckNote[] {
  const all = onePerPitch(notes);
  const start = all.findIndex((n) => n.degree === '1');
  if (start < 0) return all;
  const first = all[start]!;
  return all.slice(start).filter((n) => n.midi <= first.midi + 12);
}
