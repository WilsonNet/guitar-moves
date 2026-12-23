/** Pitch classes run 0 (C) to 11 (B). Degrees are written against the major scale: '1', 'b3', '#4'. */

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11] as const;
const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;

export const mod = (n: number, m: number): number => ((n % m) + m) % m;

export type Degree = string;

const accidental = (s: string): number =>
  [...s].reduce((sum, c) => sum + (c === '#' ? 1 : c === 'b' ? -1 : 0), 0);

const degreeNumber = (d: Degree): number => Number(d.replace(/[#b]/g, ''));

/** Semitones above the root, folded into one octave. */
export const degreeSemitones = (d: Degree): number =>
  mod(MAJOR[mod(degreeNumber(d) - 1, 7)]! + accidental(d), 12);

/** 1 to 7: the interval family that decides a note's colour. */
export const degreeFamily = (d: Degree): number => mod(degreeNumber(d) - 1, 7) + 1;

/** A spelled note such as { letter: 6, acc: -1 } for B flat. */
export interface Spelled {
  readonly letter: number;
  readonly acc: number;
}

export const ROOTS = [
  ['C'], ['C#', 'Db'], ['D'], ['Eb', 'D#'], ['E'], ['F'],
  ['F#', 'Gb'], ['G'], ['Ab', 'G#'], ['A'], ['Bb', 'A#'], ['B'],
] as const;

export function parseNote(name: string): Spelled {
  return {
    letter: LETTERS.indexOf(name.charAt(0).toUpperCase() as (typeof LETTERS)[number]),
    acc: accidental(name.slice(1)),
  };
}

export const notePc = (n: Spelled): number => mod(LETTER_PC[n.letter]! + n.acc, 12);

const accText = (acc: number, sharp: string, flat: string): string =>
  acc > 0 ? sharp.repeat(acc) : flat.repeat(-acc);

export const plainName = (n: Spelled): string => LETTERS[n.letter]! + accText(n.acc, '#', 'b');
export const noteName = (n: Spelled): string => LETTERS[n.letter]! + accText(n.acc, '♯', '♭');
export const degreeName = (d: Degree): string => d.replaceAll('b', '♭').replaceAll('#', '♯');

export function spell(root: Spelled, d: Degree): Spelled {
  const letter = mod(root.letter + degreeNumber(d) - 1, 7);
  const pc = mod(notePc(root) + degreeSemitones(d), 12);
  return { letter, acc: mod(pc - LETTER_PC[letter]! + 6, 12) - 6 };
}

/** The root spelling that gives the fewest accidentals: D flat major, but C sharp minor. */
export function spellRoot(pc: number, degrees: readonly Degree[]): Spelled {
  const cost = (root: Spelled): number =>
    degrees.reduce((sum, d) => {
      const a = Math.abs(spell(root, d).acc);
      return sum + a + (a > 1 ? 4 : 0);
    }, 0);
  return ROOTS[mod(pc, 12)]!.map(parseNote).reduce((best, n) => (cost(n) < cost(best) ? n : best));
}

const INTERVAL_NAMES: Readonly<Record<Degree, string>> = {
  '1': 'root', b2: 'minor 2nd', '2': 'major 2nd', '#2': 'augmented 2nd', b3: 'minor 3rd',
  '3': 'major 3rd', '4': 'perfect 4th', '#4': 'augmented 4th', b5: 'diminished 5th',
  '5': 'perfect 5th', '#5': 'augmented 5th', b6: 'minor 6th', '6': 'major 6th',
  bb7: 'diminished 7th', b7: 'minor 7th', '7': 'major 7th', '9': 'major 9th',
};
export const intervalName = (d: Degree): string => INTERVAL_NAMES[d] ?? d;

export interface Shape {
  readonly id: string;
  readonly name: string;
  readonly group: 'Scales' | 'Modes' | 'Arpeggios' | 'Intervals';
  readonly degrees: readonly Degree[];
  readonly about: string;
}

const shape = (
  group: Shape['group'], id: string, name: string, degrees: string, about: string,
): Shape => ({ id, name, group, degrees: degrees.split(' '), about });

export const SHAPES: readonly Shape[] = [
  shape('Scales', 'major', 'major', '1 2 3 4 5 6 7', 'The reference scale. Every interval number is measured against it.'),
  shape('Scales', 'minor', 'natural minor', '1 2 b3 4 5 b6 b7', 'Major with a lowered 3rd, 6th and 7th.'),
  shape('Scales', 'minor-pentatonic', 'minor pentatonic', '1 b3 4 5 b7', 'Natural minor without the 2nd and 6th. Two notes on every string in standard tuning.'),
  shape('Scales', 'major-pentatonic', 'major pentatonic', '1 2 3 5 6', 'Major without the 4th and 7th, so it has no semitones.'),
  shape('Scales', 'blues', 'blues', '1 b3 4 b5 5 b7', 'Minor pentatonic plus the flat 5th, usually played as a passing note.'),
  shape('Scales', 'harmonic-minor', 'harmonic minor', '1 2 b3 4 5 b6 7', 'Natural minor with a raised 7th that pulls up to the root.'),
  shape('Scales', 'melodic-minor', 'melodic minor', '1 2 b3 4 5 6 7', 'A major scale with a minor 3rd. This is the ascending form.'),
  shape('Modes', 'dorian', 'Dorian', '1 2 b3 4 5 6 b7', 'Natural minor with a major 6th.'),
  shape('Modes', 'phrygian', 'Phrygian', '1 b2 b3 4 5 b6 b7', 'Natural minor with a minor 2nd.'),
  shape('Modes', 'lydian', 'Lydian', '1 2 3 #4 5 6 7', 'Major with a raised 4th.'),
  shape('Modes', 'mixolydian', 'Mixolydian', '1 2 3 4 5 6 b7', 'Major with a minor 7th. It fits a dominant 7th chord.'),
  shape('Modes', 'locrian', 'Locrian', '1 b2 b3 4 b5 b6 b7', 'Natural minor with a minor 2nd and a diminished 5th.'),
  shape('Arpeggios', 'arp-major', 'major arpeggio', '1 3 5', 'The three notes of a major chord.'),
  shape('Arpeggios', 'arp-minor', 'minor arpeggio', '1 b3 5', 'The three notes of a minor chord.'),
  shape('Arpeggios', 'arp-dim', 'diminished arpeggio', '1 b3 b5', 'Two minor 3rds stacked.'),
  shape('Arpeggios', 'arp-aug', 'augmented arpeggio', '1 3 #5', 'Two major 3rds stacked.'),
  shape('Arpeggios', 'arp-maj7', 'major 7 arpeggio', '1 3 5 7', 'Major chord plus the major 7th.'),
  shape('Arpeggios', 'arp-7', 'dominant 7 arpeggio', '1 3 5 b7', 'Major chord plus the minor 7th.'),
  shape('Arpeggios', 'arp-m7', 'minor 7 arpeggio', '1 b3 5 b7', 'Minor chord plus the minor 7th.'),
  shape('Arpeggios', 'arp-m7b5', 'half-diminished arpeggio', '1 b3 b5 b7', 'Diminished chord plus the minor 7th.'),
  shape('Intervals', 'intervals', 'intervals', '1 b2 2 b3 3 4 b5 5 b6 6 b7 7', 'Every note on the neck, named by its distance from the root.'),
];

export const shapeById = (id: string): Shape => SHAPES.find((s) => s.id === id) ?? SHAPES[1]!;

export interface Quality {
  readonly id: string;
  /** Suffix after the root: 'm7' in Am7. */
  readonly symbol: string;
  readonly name: string;
  readonly degrees: readonly Degree[];
  /** Tones a voicing may leave out. */
  readonly optional: readonly Degree[];
}

const quality = (id: string, symbol: string, name: string, degrees: string, optional = ''): Quality => ({
  id, symbol, name, degrees: degrees.split(' '), optional: optional ? optional.split(' ') : [],
});

export const QUALITIES: readonly Quality[] = [
  quality('major', '', 'major', '1 3 5'),
  quality('minor', 'm', 'minor', '1 b3 5'),
  quality('7', '7', 'dominant 7', '1 3 5 b7', '5'),
  quality('maj7', 'maj7', 'major 7', '1 3 5 7', '5'),
  quality('m7', 'm7', 'minor 7', '1 b3 5 b7', '5'),
  quality('sus2', 'sus2', 'suspended 2nd', '1 2 5'),
  quality('sus4', 'sus4', 'suspended 4th', '1 4 5'),
  quality('add9', 'add9', 'added 9th', '1 9 3 5', '5'),
  quality('6', '6', 'major 6', '1 3 5 6', '5'),
  quality('m6', 'm6', 'minor 6', '1 b3 5 6', '5'),
  quality('9', '9', 'dominant 9', '1 9 3 5 b7', '5'),
  quality('dim', 'dim', 'diminished', '1 b3 b5'),
  quality('aug', 'aug', 'augmented', '1 3 #5'),
  quality('m7b5', 'm7♭5', 'half-diminished', '1 b3 b5 b7'),
  quality('dim7', 'dim7', 'diminished 7', '1 b3 b5 bb7'),
];

export const qualityById = (id: string): Quality => QUALITIES.find((q) => q.id === id) ?? QUALITIES[0]!;

export interface ScaleChord {
  readonly numeral: string;
  readonly root: Spelled;
  readonly quality: Quality;
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Triads built by stacking thirds on each note of a seven-note scale. */
export function scaleChords(root: Spelled, degrees: readonly Degree[]): ScaleChord[] {
  if (degrees.length !== 7) return [];
  return degrees.map((d, i) => {
    const base = degreeSemitones(d);
    const third = mod(degreeSemitones(degrees[(i + 2) % 7]!) - base, 12);
    const fifth = mod(degreeSemitones(degrees[(i + 4) % 7]!) - base, 12);
    const id = third === 4 ? (fifth === 8 ? 'aug' : 'major') : fifth === 6 ? 'dim' : 'minor';
    const roman = third === 4 ? NUMERALS[i]! : NUMERALS[i]!.toLowerCase();
    return {
      numeral: degreeName(d.replace(/\d/, '')) + roman + (id === 'dim' ? '°' : id === 'aug' ? '+' : ''),
      root: spell(root, d),
      quality: qualityById(id),
    };
  });
}
