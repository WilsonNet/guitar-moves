import type { FoldMode } from './voice-motion';

export type Voice = 'hum' | 'fry' | 'scream';
export type Vowel = 'ah' | 'eh' | 'oo';

/** Resonances of the throat and mouth in Hz, with rough bandwidths. */
const VOWELS: Record<Vowel, readonly (readonly [number, number])[]> = {
  ah: [[730, 90], [1120, 110], [2500, 170], [3500, 260]],
  eh: [[560, 80], [1800, 120], [2550, 170], [3600, 260]],
  oo: [[320, 70], [820, 100], [2250, 170], [3300, 260]],
};

const SETTINGS: Record<Voice, { hz: number; wobble: number; breath: number; drive: number }> = {
  hum: { hz: 118, wobble: 0.006, breath: 0.004, drive: 1 },
  fry: { hz: 34, wobble: 0.22, breath: 0.004, drive: 1 },
  scream: { hz: 82, wobble: 0.42, breath: 0.34, drive: 3.4 },
};

/** Start times of each puff of air, in seconds. */
export function pulses(voice: Voice, seconds: number): number[] {
  const { hz, wobble } = SETTINGS[voice];
  const random = seeded(voice.length * 7919);
  const times: number[] = [];
  for (let t = 0.005; t < seconds; t += (1 + (random() * 2 - 1) * wobble) / hz) times.push(t);
  return times;
}

function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * A teaching sketch, not a recording: puffs of air plus breath noise, sent
 * through four resonances. It shows how the three sounds differ.
 */
export function renderVoice(voice: Voice, sampleRate: number, seconds = 1.8, vowel: Vowel = 'ah'): Float32Array<ArrayBuffer> {
  const { breath, drive } = SETTINGS[voice];
  const out = new Float32Array(Math.floor(sampleRate * seconds));
  const random = seeded(4242);
  const length = 0.0042;
  const starts = pulses(voice, seconds);
  for (const start of starts) {
    const size = voice === 'scream' ? 0.45 + random() * 0.55 : 1;
    const from = Math.floor(start * sampleRate);
    const count = Math.floor(length * sampleRate);
    for (let i = 0; i < count && from + i < out.length; i++) {
      const x = i / count;
      // Opens slowly, snaps shut: the snap carries the bright part of the sound.
      out[from + i]! += size * (x < 0.75 ? 0.35 * Math.sin((Math.PI * x) / 0.75) : -1.6 * Math.sin((Math.PI * (x - 0.75)) / 0.25));
    }
  }
  let next = 0;
  let level = 0;
  for (let i = 0; i < out.length; i++) {
    if (starts[next] !== undefined && i >= starts[next]! * sampleRate) { level = 1; next++; }
    level *= 1 - 90 / sampleRate;
    out[i]! += (random() * 2 - 1) * breath * (0.35 + level);
  }
  for (const [hz, width] of VOWELS[vowel]) {
    const r = Math.exp((-Math.PI * width) / sampleRate);
    const a = 2 * r * Math.cos((2 * Math.PI * hz) / sampleRate);
    const gain = 1 - a + r * r;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < out.length; i++) {
      const y = gain * out[i]! + a * y1 - r * r * y2;
      y2 = y1;
      y1 = y;
      // Leaving part of the source in keeps the upper resonances audible.
      out[i] = y + 0.12 * out[i]!;
    }
  }
  normalise(out, 1);
  if (drive > 1) for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i]! * drive);
  normalise(out, 0.7);
  const fade = Math.floor(sampleRate * 0.06);
  for (let i = 0; i < out.length; i++) out[i]! *= Math.min(1, i / fade, (out.length - 1 - i) / fade);
  return out;
}

function normalise(data: Float32Array, to: number): void {
  let mean = 0;
  for (const v of data) mean += v / data.length;
  let peak = 1e-9;
  for (const v of data) peak = Math.max(peak, Math.abs(v - mean));
  for (let i = 0; i < data.length; i++) data[i] = ((data[i]! - mean) / peak) * to;
}

/** SVG path of a short stretch of the sound, 0 to `width` by -1 to 1 scaled to `height`. */
export function waveform(voice: Voice, width: number, height: number, seconds = 0.16): string {
  const rate = 8000;
  const data = renderVoice(voice, rate, 0.6);
  const from = Math.floor(0.2 * rate);
  return trace(data, from, Math.floor(seconds * rate), width, height);
}

function trace(data: Float32Array, from: number, count: number, width: number, height: number): string {
  let path = '';
  for (let x = 0; x < width; x++) {
    let low = 1;
    let high = -1;
    for (let i = Math.floor((x / width) * count); i <= ((x + 1) / width) * count; i++) {
      const v = data[Math.min(data.length - 1, from + i)]!;
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
    const y = (v: number): string => ((0.5 - v * 0.68) * height).toFixed(1);
    path += `${x ? 'L' : 'M'}${x} ${y(high)}L${x} ${y(low)}`;
  }
  return path;
}

/** The sounds of steps 7 and 9, one for each way of holding the gap between the folds. */
export type GapSound = 'open' | 'airy' | 'hum' | 'shut' | 'slide' | 'loose' | 'held' | 'choked';

interface Key {
  /** Seconds from the start. */
  readonly t: number;
  readonly hz: number;
  /** Strength of the buzz and of the leaking air, 0 to 1. */
  readonly buzz: number;
  readonly air: number;
  /** 1 muffles the sound, as closed lips do. */
  readonly dark: number;
  readonly shape: readonly [number, number, number, number];
}

const AH = [730, 1120, 2500, 3500] as const;
const UH = [640, 1190, 2400, 3400] as const;
const OH = [450, 850, 2400, 3300] as const;
const MM = [260, 1050, 2250, 3300] as const;

interface Phrase {
  readonly seconds: number;
  /** Peak level. A silent breath must stay far quieter than a hum. */
  readonly level: number;
  /** How uneven the puffs are, 0 to 1. A clear note barely varies, a creak varies a lot. */
  readonly wobble?: number;
  readonly keys: readonly Key[];
  /** What the folds do and when, so the picture can follow the sound. */
  readonly folds: readonly (readonly [number, FoldMode])[];
}

const airy = { hz: 122, buzz: 0.16, air: 0.5, dark: 0, shape: AH };
const hum = { hz: 122, buzz: 1, air: 0, dark: 1, shape: MM };
const uh = { hz: 142, buzz: 1, air: 0.01, dark: 0, shape: UH };
const creak = { hz: 38, buzz: 1, air: 0.004, dark: 0, shape: UH };
const oh = { hz: 116, buzz: 1, air: 0.01, dark: 0.15, shape: OH };

/** Start and end of the silent catch in "uh-oh", held a little longer than in speech. */
export const CATCH = [0.32, 0.74] as const;

/** When too much squeeze stops the creak. */
export const CHOKE = 0.8;

export const GAP_SOUNDS: Record<GapSound, Phrase> = {
  open: { seconds: 2, level: 0.07, folds: [[0, 'open']], keys: [
    { t: 0, hz: 110, buzz: 0, air: 0, dark: 0.5, shape: AH }, { t: 0.5, hz: 110, buzz: 0, air: 1, dark: 0.5, shape: AH },
    { t: 2, hz: 110, buzz: 0, air: 0, dark: 0.5, shape: AH },
  ] },
  airy: { seconds: 1.8, level: 0.42, folds: [[0, 'airy']], keys: [
    { ...airy, t: 0, buzz: 0, air: 0.3 }, { ...airy, t: 0.25, hz: 134 }, { ...airy, t: 1.3, hz: 112 }, { ...airy, t: 1.8, hz: 98, buzz: 0, air: 0 },
  ] },
  hum: { seconds: 1.8, level: 0.55, folds: [[0, 'hum']], keys: [
    { ...hum, t: 0, buzz: 0 }, { ...hum, t: 0.15 }, { ...hum, t: 1.6 }, { ...hum, t: 1.8, buzz: 0 },
  ] },
  shut: { seconds: 1.4, level: 0.6, folds: [[0, 'hum'], [CATCH[0], 'shut'], [CATCH[1], 'hum'], [1.3, 'shut']], keys: [
    { ...uh, t: 0, buzz: 0 }, { ...uh, t: 0.03 }, { ...uh, t: CATCH[0] - 0.012, hz: 150 }, { ...uh, t: CATCH[0], buzz: 0, air: 0 },
    { ...oh, t: CATCH[1], hz: 124, buzz: 0, air: 0 }, { ...oh, t: CATCH[1] + 0.012, hz: 124 }, { ...oh, t: 1.2, hz: 100 }, { ...oh, t: 1.4, hz: 92, buzz: 0, air: 0 },
  ] },
  slide: { seconds: 3.6, level: 0.5, folds: [[0, 'airy'], [1.25, 'hum'], [2.45, 'airy']], keys: [
    { ...airy, t: 0, buzz: 0, air: 0.3 }, { ...airy, t: 0.25 }, { ...airy, t: 0.9 }, { ...hum, t: 1.5 }, { ...hum, t: 2.2 },
    { ...airy, t: 2.8 }, { ...airy, t: 3.3 }, { ...airy, t: 3.6, buzz: 0, air: 0 },
  ] },
  loose: { seconds: 1.8, level: 0.35, wobble: 0.4, folds: [[0, 'leaky']], keys: [
    { ...creak, t: 0, buzz: 0, air: 0 }, { ...creak, t: 0.15, buzz: 0.4, air: 0.4 }, { ...creak, t: 1.2, buzz: 0.25, air: 0.4 }, { ...creak, t: 1.8, buzz: 0, air: 0 },
  ] },
  held: { seconds: 2.2, level: 0.6, wobble: 0.4, folds: [[0, 'fry']], keys: [
    { ...creak, t: 0, buzz: 0 }, { ...creak, t: 0.08 }, { ...creak, t: 2 }, { ...creak, t: 2.2, buzz: 0, air: 0 },
  ] },
  choked: { seconds: 1.6, level: 0.6, wobble: 0.6, folds: [[0, 'fry'], [CHOKE, 'tight']], keys: [
    { ...creak, t: 0, buzz: 0 }, { ...creak, t: 0.08 }, { ...creak, t: 0.4, hz: 30 }, { ...creak, t: CHOKE, hz: 14, buzz: 0, air: 0 },
    { ...creak, t: 1.6, hz: 14, buzz: 0, air: 0 },
  ] },
};

/** Like `renderVoice`, but buzz, air and mouth shape change along the way. */
export function renderGap(sound: GapSound, sampleRate: number): Float32Array<ArrayBuffer> {
  const { seconds, level, keys, wobble = 0.016 } = GAP_SOUNDS[sound];
  const out = new Float32Array(Math.floor(sampleRate * seconds));
  const random = seeded(9176);
  const y1 = [0, 0, 0, 0];
  const y2 = [0, 0, 0, 0];
  const widths = [80, 110, 180, 260];
  let k = 0;
  let phase = 0;
  let step = 1;
  let muffled = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sampleRate;
    while (k < keys.length - 2 && keys[k + 1]!.t <= t) k++;
    const [a, b] = [keys[k]!, keys[k + 1]!];
    const x = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
    const at = (from: number, to: number): number => from + (to - from) * x;

    phase += (at(a.hz, b.hz) * step) / sampleRate;
    if (phase >= 1) {
      phase -= 1;
      // No real voice repeats itself exactly.
      step = 1 + (random() - 0.5) * wobble;
    }
    // Open for the first part of each cycle, with a sharp close.
    const puff = phase < 0.45 ? 0.35 * Math.sin((Math.PI * phase) / 0.45) : phase < 0.56 ? -1.4 * Math.sin((Math.PI * (phase - 0.45)) / 0.11) : 0;
    const hiss = (random() * 2 - 1) * at(a.air, b.air);
    let v = puff * at(a.buzz, b.buzz) + hiss * 0.55;
    for (let f = 0; f < 4; f++) {
      const r = Math.exp((-Math.PI * widths[f]!) / sampleRate);
      const c = 2 * r * Math.cos((2 * Math.PI * at(a.shape[f]!, b.shape[f]!)) / sampleRate);
      const y = (1 - c + r * r) * v + c * y1[f]! - r * r * y2[f]!;
      y2[f] = y1[f]!;
      y1[f] = y;
      v = y + 0.12 * v;
    }
    muffled += (1 - Math.exp((-2 * Math.PI * 600) / sampleRate)) * (v - muffled);
    out[i] = v + (muffled - v) * at(a.dark, b.dark);
  }
  normalise(out, level);
  const fade = Math.floor(sampleRate * 0.02);
  for (let i = 0; i < out.length; i++) out[i]! *= Math.min(1, i / fade, (out.length - 1 - i) / fade);
  return out;
}

/** The whole sound as one line, on the same scale for every sound. */
export const gapWaveform = (sound: GapSound, width: number, height: number): string => {
  const rate = 8000;
  const data = renderGap(sound, rate);
  return trace(data, 0, data.length, width, height);
};
