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
  const count = Math.floor(seconds * rate);
  let path = '';
  for (let x = 0; x < width; x++) {
    let low = 1;
    let high = -1;
    for (let i = Math.floor((x / width) * count); i <= ((x + 1) / width) * count; i++) {
      low = Math.min(low, data[from + i]!);
      high = Math.max(high, data[from + i]!);
    }
    const y = (v: number): string => ((0.5 - v * 0.68) * height).toFixed(1);
    path += `${x ? 'L' : 'M'}${x} ${y(high)}L${x} ${y(low)}`;
  }
  return path;
}
