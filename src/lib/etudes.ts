import { tuningById } from './fretboard';

export interface EtudeNote {
  /** Guitar string number, 1 (thinnest) to 6, with its fret. */
  readonly places: readonly { readonly string: number; readonly fret: number }[];
  /** Length in quarter notes. */
  readonly beats: number;
  /** Position from the start of the piece, in quarter notes. */
  readonly start: number;
  readonly bar: number;
  readonly marks: Marks;
}

/** Guitar markings printed with a note. Most notes have none: they appear only where a reader needs help. */
export interface Marks {
  /** Fretting-hand finger for each place, lowest string first; 0 is an open string. */
  readonly fingers: readonly number[];
  /** Print the circled string number. */
  readonly string: boolean;
  /** Picking hand: thumb, index, middle or ring. */
  readonly pick: 'p' | 'i' | 'm' | 'a' | null;
}

export interface Etude {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly credit: string | null;
  readonly time: readonly [number, number];
  /** Quarter notes per minute. */
  readonly tempo: number;
  /** Let each note ring to the end of the bar. */
  readonly ring: boolean;
  /** Bars (from 0) that spell accidentals as flats. */
  readonly flatBars: readonly number[];
  readonly focus: readonly string[];
  readonly bars: readonly (readonly EtudeNote[])[];
}

const LENGTHS: Readonly<Record<string, number>> = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };

/**
 * One token per note: string, fret, length. `53q` is string 5, fret 3, a quarter note.
 * `+` stacks notes, `.` dots the length, `|` ends the bar.
 * Markings follow a slash: digits are fretting fingers, `s` circles the string number, and p, i, m, a name the picking finger.
 */
export function parseBars(source: string): EtudeNote[][] {
  let start = 0;
  return source.split('|').map((barText, bar) =>
    barText.trim().split(/\s+/).map((token) => {
      const match = /^(\d\d(?:\+\d\d)*)([whqes])(\.?)(?:\/([0-4]*)(s?)([pima]?))?$/.exec(token);
      if (!match) throw new Error(`Bad etude token: ${token}`);
      const beats = LENGTHS[match[2]!]! * (match[3] ? 1.5 : 1);
      const note: EtudeNote = {
        places: match[1]!.split('+').map((p) => ({ string: Number(p[0]), fret: Number(p[1]) })),
        beats, start, bar,
        marks: {
          fingers: [...(match[4] ?? '')].map(Number),
          string: match[5] === 's',
          pick: (match[6] || null) as Marks['pick'],
        },
      };
      start += beats;
      return note;
    }),
  );
}

interface Source extends Partial<Pick<Etude, 'credit' | 'ring' | 'flatBars'>>,
  Pick<Etude, 'slug' | 'title' | 'summary' | 'time' | 'tempo' | 'focus'> {
  readonly score: string;
}

const etude = ({ score, ...rest }: Source): Etude => ({
  credit: null, ring: false, flatBars: [], ...rest, bars: parseBars(score),
});

export const ETUDES: readonly Etude[] = [
  etude({
    slug: 'open-strings',
    title: 'Open strings',
    summary: 'Right hand only. Read where each string sits on the staff.',
    time: [4, 4], tempo: 72, ring: true,
    focus: [
      'Alternate two fingers, or strict down and up strokes with a pick.',
      'The circled numbers name the strings the first time each one appears. After that, read on your own.',
      'Match the volume of the thin strings to the thick ones.',
      'In bars 4 to 6 the bass note changes while the top three strings stay the same.',
    ],
    score: `60q/s 50q/s 40q/s 30q/s | 20q/s 10q/s 20q 30q | 40q 50q 60h |
      60q/p 30q/i 20q/m 10q/a | 50q 30q 20q 10q | 40q 30q 20q 10q | 10q 20q 30q 40q | 60w`,
  }),
  etude({
    slug: 'c-major-scale',
    title: 'C major scale',
    summary: 'Every natural note from low C up to high G, then back down.',
    time: [4, 4], tempo: 66,
    focus: [
      'One finger per fret: first finger plays fret 1, second plays 2, third plays 3.',
      'Hold each finger down until the next note sounds.',
      'The scale runs past the octave to G, then dips to B before it lands on C.',
    ],
    score: `53e/3 40e/0 42e/2 43e/3 30e/0 32e/2 20e/0 21e/1 | 23e/3 10e/0 11e/1 13e/3 11e 10e 23e 21e |
      20e 32e 30e 43e 42e 40e 53e 52e | 53w`,
  }),
  etude({
    slug: 'aura-lee',
    title: 'Aura Lee',
    summary: 'A slow melody on the top three strings. Make it sing.',
    credit: 'George R. Poulton, 1861',
    time: [4, 4], tempo: 84,
    focus: [
      'Give half notes and whole notes their full length.',
      'Bars 1 to 4 repeat as bars 5 to 8. Play the second time softer.',
      'Breathe where a singer would: at the end of every fourth bar.',
    ],
    score: `30q/0 21q/1 20q/0 21q | 23q/3 32q/2 23h | 21q 20q 32q 20q | 21w |
      30q 21q 20q 21q | 23q 32q 23h | 21q 20q 32q 20q | 21w |
      10q 10q 10h | 10q 10q 10h | 10q 23q 21q 23q | 10w |
      10q 10q 11q/1 10q | 23q 32q 23h | 21q 20q 32q 20q | 21w`,
  }),
  etude({
    slug: 'chromatic-fingers',
    title: 'Chromatic fingers',
    summary: 'Four fingers, four frets, all six strings.',
    time: [4, 4], tempo: 60, flatBars: [3, 4, 5],
    focus: [
      'Fingers 1, 2, 3, 4 play frets 1, 2, 3, 4 going up, then the same frets in reverse.',
      'Keep unused fingers close to the strings.',
      'Raise the tempo only after three clean passes.',
    ],
    score: `61e/1 62e/2 63e/3 64e/4 51e/1s 52e 53e 54e | 41e/1s 42e 43e 44e 31e/1s 32e 33e 34e |
      21e/1s 22e 23e 24e 11e/1s 12e 13e 14e | 14e/4 13e/3 12e/2 11e/1 24e/4s 23e 22e 21e |
      34e/4s 33e 32e 31e 44e/4s 43e 42e 41e | 54e/4s 53e 52e 51e 64e/4s 63e 62e 61e | 60w`,
  }),
  etude({
    slug: 'arpeggios-in-c',
    title: 'Arpeggios in C',
    summary: 'Broken chords in 6/8: C, Am, Dm and G7.',
    time: [6, 8], tempo: 72, ring: true,
    focus: [
      'Place the whole chord before the bar begins.',
      'Thumb plays the bass. Index, middle and ring take the three strings above it.',
      'Let every note ring until the chord changes.',
    ],
    score: `53e/3p 30e/0i 21e/1m 10e/0a 21e/m 30e/i | 50e/0p 32e/3i 21e/1m 10e 21e 32e |
      40e/0 32e/2 23e/3 11e/1 23e 32e | 63e/3 30e 20e 11e/1 20e 30e |
      53e 30e 21e 10e 21e 30e | 50e 32e 21e 10e 21e 32e |
      63e 30e 20e 11e 20e 30e | 53+42+30+21+10h./32010`,
  }),
  etude({
    slug: 'first-position-study',
    title: 'First position study',
    summary: 'Scale runs, broken chords and a final chord in one short piece.',
    credit: 'Written for Wil Handbook',
    time: [4, 4], tempo: 80,
    focus: [
      'Look for the chord inside each bar: C, Am, G7, C, then F, Dm, G, C.',
      'Quarter notes at the end of a bar are the place to prepare the next shape.',
      'Read it through once without stopping, then loop the bars that slowed you down.',
    ],
    score: `53e/3 40e 42e/2 43e/3 30q 21q/1 | 50e 42e/2 32e/3 21e 10q 21q |
      11e/1 10e 23e/3 21e 20q 30q | 53e 42e 30e 21e 10h |
      11e/1 21e/1 32e/2 43e/3 21q 32q | 40e 32e/2 23e/3 11e 23h |
      63e/3 52e/2 40e 30e 20q 23q | 53+42+30+21w/3201`,
  }),
];

export const barBeats = (e: Pick<Etude, 'time'>): number => (e.time[0] * 4) / e.time[1];
export const totalBeats = (e: Etude): number => e.bars.length * barBeats(e);

const OPEN = tuningById('standard').strings;
/** Sounding pitch. Guitar music is written one octave higher. */
export const placeMidi = (p: { string: number; fret: number }): number => OPEN[6 - p.string]! + p.fret;

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
