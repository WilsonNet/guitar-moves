import { degreeSemitones, mod, type Degree, type Quality } from './theory';

export interface Voicing {
  /** Fret per string, lowest string first; null is muted. */
  readonly frets: readonly (number | null)[];
  /** Left-hand finger per string, 1 (index) to 4 (little); null when open or muted. */
  readonly fingers: readonly (number | null)[];
  readonly degrees: readonly (Degree | null)[];
  /** One finger flattened across neighbouring strings, with the first and last string it covers. */
  readonly barre: { readonly fret: number; readonly from: number; readonly to: number } | null;
}

/** Shapes players learn first, in standard tuning. Open chords are fixed; the others move with the root. */
const OPEN_CHORDS: Readonly<Record<string, readonly string[]>> = {
  major: ['x32010', 'x02220', '320003', '022100', 'xx0232'],
  minor: ['x02210', '022000', 'xx0231'],
  '7': ['x32310', 'x02020', '320001', '020100', 'xx0212', 'x21202'],
  maj7: ['x32000', 'x02120', '320002', '021100', 'xx0222', 'xx3210'],
  m7: ['x02010', '020000', 'xx0211'],
  sus2: ['x02200', 'xx0230', '024400', 'xx3011', '300033'],
  sus4: ['x02230', '022200', 'xx0233'],
  '6': ['x32210', 'x02222', '022120', '320000', 'xx0202'],
  m6: ['x02212', '022020', 'xx0201'],
  '9': ['x32330', '020102', '320201', 'x21222', 'x02423'],
  add9: ['x32030', 'x02420', '022102'],
  aug: ['x32110', 'xx0332'],
  m7b5: ['x20201', 'xx0111'],
};
const MOVABLE: Readonly<Record<string, readonly string[]>> = {
  major: ['022100', 'x02220'],
  minor: ['022000', 'x02210'],
  '7': ['020100', 'x02020'],
  maj7: ['021100', 'x02120'],
  m7: ['020000', 'x02010'],
  sus2: ['x02200'],
  sus4: ['022200', 'x02230'],
  '6': ['x02222'],
  '9': ['020102', 'x21222'],
  dim: ['x0121x', 'xx0131'],
  m7b5: ['x0101x', 'xx0111'],
  dim7: ['x2313x', 'xx0101'],
};
const STANDARD = '40,45,50,55,59,64';

/** The shape most players would reach for, or null when there is no common one. */
function familiar(strings: readonly number[], rootPc: number, id: string): string | null {
  if (strings.join() !== STANDARD) return null;
  const parse = (s: string): (number | null)[] => [...s].map((c) => (c === 'x' ? null : Number(c)));
  const bass = (frets: (number | null)[]): number => {
    const s = frets.findIndex((f) => f !== null);
    return mod(strings[s]! + frets[s]!, 12);
  };
  const open = (OPEN_CHORDS[id] ?? []).map(parse).find((f) => bass(f) === rootPc);
  if (open) return open.join();
  const moved = (MOVABLE[id] ?? []).map(parse).map((f) => {
    const up = mod(rootPc - bass(f), 12);
    return { top: up + Math.max(...f.map((x) => x ?? 0)), key: f.map((x) => (x === null ? null : x + up)).join() };
  });
  return moved.sort((a, b) => a.top - b.top)[0]?.key ?? null;
}

const HAND = 3;
const HIGHEST = 12;

interface Fingering {
  readonly fingers: (number | null)[];
  readonly barre: Voicing['barre'];
  readonly count: number;
}

/** Ring finger flat across the top strings, with index and middle free: the usual ninth-chord grip. */
function ringBarre(held: readonly { fret: number; string: number }[], fingers: (number | null)[]): Fingering | null {
  const top = held.at(-1)!;
  let from = top.string;
  while (held.some((n) => n.string === from - 1 && n.fret === top.fret)) from--;
  const rest = held.filter((n) => n.string < from);
  if (top.string - from < 1 || rest.length > 2 || rest.length + top.string - from + 1 !== held.length) return null;
  for (let s = from; s <= top.string; s++) fingers[s] = 3;
  rest.forEach((n, i) => { fingers[n.string] = i + 1; });
  return { fingers, barre: { fret: top.fret, from, to: top.string }, count: rest.length + 1 };
}

function finger(frets: readonly (number | null)[]): Fingering | null {
  const held = frets
    .map((fret, string) => ({ fret, string }))
    .filter((n): n is { fret: number; string: number } => n.fret !== null && n.fret > 0)
    .sort((a, b) => a.fret - b.fret || a.string - b.string);
  const fingers: (number | null)[] = frets.map(() => null);
  if (held.length === 0) return { fingers, barre: null, count: 0 };

  const base = held[0]!.fret;
  if (held.at(-1)!.fret - base > HAND) return null;

  let barre: Voicing['barre'] = null;
  let rest = held;
  if (held.length > 4) {
    const low = held.filter((n) => n.fret === base);
    if (low.length < 2) return ringBarre(held, fingers);
    const from = low[0]!.string;
    if (frets.slice(from).some((f) => f === 0)) return null;
    barre = { fret: base, from, to: low.at(-1)!.string };
    for (const n of low) fingers[n.string] = 1;
    rest = held.filter((n) => n.fret !== base);
    if (rest.length > 3) return null;
  }
  let last = barre ? 1 : 0;
  rest.forEach((n, i) => {
    const after = rest.length - 1 - i;
    last = Math.max(last + 1, Math.min(n.fret - base + 1, 4 - after));
    fingers[n.string] = last;
  });
  return { fingers, barre, count: rest.length + (barre ? 1 : 0) };
}

/** True when b plays the same notes as a with some strings left out. */
const isPartOf = (b: Voicing, a: Voicing): boolean => b.frets.every((f, i) => f === null || f === a.frets[i]);

/** Playable root-position voicings: the most familiar first, then the rest from the nut upward. */
export function voicings(strings: readonly number[], rootPc: number, quality: Quality, limit = 6): Voicing[] {
  const byPc = new Map(quality.degrees.map((d) => [mod(rootPc + degreeSemitones(d), 12), d]));
  const degreeAt = (string: number, fret: number): Degree | undefined => byPc.get(mod(strings[string]! + fret, 12));
  const required = quality.degrees.filter((d) => !quality.optional.includes(d));
  const found = new Map<string, { voicing: Voicing; score: number; at: number }>();

  for (let base = 1; base <= HIGHEST; base++) {
    const options = strings.map((_, s) => {
      const frets: (number | null)[] = [null];
      if (degreeAt(s, 0) !== undefined) frets.push(0);
      for (let f = base; f <= base + HAND; f++) if (degreeAt(s, f) !== undefined) frets.push(f);
      return frets;
    });
    const walk = (chosen: (number | null)[]): void => {
      if (chosen.length < strings.length) {
        for (const f of options[chosen.length]!) walk([...chosen, f]);
        return;
      }
      const key = chosen.join();
      if (found.has(key)) return;
      const first = chosen.findIndex((f) => f !== null);
      const last = chosen.findLastIndex((f) => f !== null);
      const sounded = last - first + 1;
      if (first < 0 || sounded < 4 || last < strings.length - 2) return;
      if (chosen.slice(first, last + 1).includes(null)) return;
      if (degreeAt(first, chosen[first]!) !== '1') return;
      const degrees = chosen.map((f, s) => (f === null ? null : degreeAt(s, f)!));
      if (!required.every((d) => degrees.includes(d))) return;
      const held = chosen.filter((f): f is number => f !== null && f > 0);
      const open = chosen.includes(0);
      if (open && Math.max(0, ...held) > 4) return;
      const hand = finger(chosen);
      if (!hand) return;
      const missing = quality.degrees.filter((d) => !degrees.includes(d)).length;
      const spread = held.length ? Math.max(...held) - Math.min(...held) : 0;
      found.set(key, {
        voicing: { frets: chosen, fingers: hand.fingers, barre: hand.barre, degrees },
        score: hand.count + spread * 0.8 + missing * 1.5 + (strings.length - sounded) * 0.7
          + (last < strings.length - 1 ? 1.2 : 0) + (hand.barre ? 0.5 : 0) - (open ? 1 : 0),
        at: open ? 0 : Math.min(...held),
      });
    };
    walk([]);
  }

  const ranked = [...found.values()].sort((a, b) => a.score - b.score || a.at - b.at);
  const nearNut = [...ranked].sort((a, b) => a.score + a.at * 0.6 - b.score - b.at * 0.6)[0];
  const usual = found.get(familiar(strings, rootPc, quality.id) ?? '');
  const first = usual && usual.at <= 7 ? usual : nearNut;
  if (!first) return [];
  const kept: { voicing: Voicing; at: number }[] = [first];
  for (const c of ranked) {
    if (kept.length === limit) break;
    if (kept.some((k) => Math.abs(k.at - c.at) < 2 && k.voicing.frets.findIndex((f) => f !== null) === c.voicing.frets.findIndex((f) => f !== null))) continue;
    if (kept.some((k) => isPartOf(c.voicing, k.voicing) || isPartOf(k.voicing, c.voicing))) continue;
    kept.push(c);
  }
  return [first, ...kept.slice(1).sort((a, b) => a.at - b.at)].map((k) => k.voicing);
}
