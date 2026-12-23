export const midiHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/**
 * Karplus-Strong plucked string. The averaging filter delays the loop by half a
 * sample, and the all-pass stage makes up the fraction so the pitch is exact.
 */
export function pluck(midi: number, sampleRate: number, seconds = 3): Float32Array<ArrayBuffer> {
  const hz = midiHz(midi);
  const out = new Float32Array(Math.floor(sampleRate * seconds));
  const period = sampleRate / hz - 0.5;
  // Keeps the all-pass delay between 0.1 and 1.1 samples, where it is stable.
  const size = Math.floor(period - 0.1);
  const frac = period - size;
  const allpass = (1 - frac) / (1 + frac);

  // Noise burst with a comb notch, as if picked one eighth along the string.
  let seed = 22222 + midi;
  const noise = Array.from({ length: size }, () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  });
  const pick = Math.max(1, Math.round(size / 8));
  const loop = new Float32Array(size);
  let smooth = 0;
  for (let i = 0; i < size; i++) {
    smooth += 0.55 * (noise[i]! - noise[(i + pick) % size]! - smooth);
    loop[i] = smooth;
  }
  const mean = loop.reduce((a, b) => a + b, 0) / size;
  for (let i = 0; i < size; i++) loop[i]! -= mean;

  const keep = 0.001 ** (1 / (hz * (4.2 - Math.min(2.6, hz / 260))));
  let previous = 0;
  let apIn = 0;
  let apOut = 0;
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    const at = i % size;
    const now = loop[at]!;
    out[i] = now;
    peak = Math.max(peak, Math.abs(now));
    const averaged = keep * 0.5 * (now + previous);
    previous = now;
    apOut = allpass * (averaged - apOut) + apIn;
    apIn = averaged;
    loop[at] = apOut;
  }
  const fade = Math.floor(sampleRate * 0.1);
  for (let i = 0; i < out.length; i++) {
    out[i]! *= (0.8 / peak) * Math.min(1, (out.length - i) / fade);
  }
  return out;
}
