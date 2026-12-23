import { describe, expect, it } from 'bun:test';
import { SOURCES, STEPS } from '../src/lib/fry-scream';
import { AIR_FLOW, BREATH_IN, BREATH_OUT, breathAt, vibration } from '../src/lib/voice-motion';
import { CATCH, CHOKE, GAP_SOUNDS, pulses, renderGap, renderVoice, type GapSound, type Voice } from '../src/lib/voice-sound';

const openShare = (mode: Parameters<typeof vibration>[0]): number => {
  let open = 0;
  for (let i = 0; i < 6000; i++) if (vibration(mode, i / 100) > 0.02) open++;
  return open / 6000;
};

describe('breathing', () => {
  it('fills, then empties, without jumps', () => {
    expect(breathAt(0).full).toBeCloseTo(0);
    expect(breathAt(BREATH_IN).full).toBeCloseTo(1);
    expect(breathAt(BREATH_IN + BREATH_OUT - 1e-6).full).toBeCloseTo(0);
    for (let t = 0; t < 24; t += 0.05) expect(Math.abs(breathAt(t + 0.05).full - breathAt(t).full)).toBeLessThan(0.03);
  });
  it('counts 1 to 4 in and 1 to 8 out', () => {
    expect([0, 3.9, 4, 11.9].map((t) => `${breathAt(t).phase} ${breathAt(t).count}`)).toEqual(['in 1', 'in 4', 'out 1', 'out 8']);
  });
});

describe('vocal folds', () => {
  it('stay still when open or shut', () => expect([vibration('open', 1), vibration('shut', 1)]).toEqual([0, 0]));
  it('are mostly closed in fry and mostly open in a scream', () => {
    expect(openShare('fry')).toBeLessThan(0.35);
    expect(openShare('hum')).toBeCloseTo(0.5, 1);
    expect(openShare('scream')).toBeGreaterThan(0.6);
  });
  it('pass about a third of normal air in fry, as measured', () => expect(AIR_FLOW.hum / AIR_FLOW.fry).toBeCloseTo(3, 0));
});

describe('example sounds', () => {
  it.each(['hum', 'fry', 'scream'] as Voice[])('%s is clean audio', (voice) => {
    const data = renderVoice(voice, 44100, 1);
    let peak = 0;
    let sum = 0;
    for (const v of data) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    expect(peak).toBeLessThanOrEqual(0.71);
    expect(Math.sqrt(sum / data.length)).toBeGreaterThan(0.02);
    expect(Math.abs(data[0]!) + Math.abs(data.at(-1)!)).toBeLessThan(0.001);
  });
  it('gives fry far fewer pulses than a hum', () => expect(pulses('hum', 1).length / pulses('fry', 1).length).toBeGreaterThan(3));
});

describe('the sounds of the gap', () => {
  const rate = 16000;
  const loud = (d: Float32Array, from: number, to: number): number => {
    let sum = 0;
    for (let i = Math.floor(from * rate); i < to * rate; i++) sum += d[i]! ** 2;
    return Math.sqrt(sum / ((to - from) * rate));
  };
  /** 1 for a pure repeating buzz, near 0 for plain air. */
  const buzz = (d: Float32Array, from: number): number => {
    const [start, n] = [Math.floor(from * rate), 1600];
    let best = 0;
    for (let lag = 95; lag < 200; lag++) {
      let [xy, xx, yy] = [0, 0, 0];
      for (let i = start; i < start + n; i++) { xy += d[i]! * d[i + lag]!; xx += d[i]! ** 2; yy += d[i + lag]! ** 2; }
      best = Math.max(best, xy / Math.sqrt(xx * yy));
    }
    return best;
  };
  it.each(Object.keys(GAP_SOUNDS) as GapSound[])('%s stays in range and ends quietly', (g) => {
    const d = renderGap(g, rate);
    expect(d.every((v) => Math.abs(v) <= GAP_SOUNDS[g].level + 1e-6)).toBe(true);
    expect(Math.abs(d[0]!) + Math.abs(d.at(-1)!)).toBeLessThan(0.001);
  });
  it('open is air, far quieter than a hum', () => {
    expect(buzz(renderGap('open', rate), 0.6)).toBeLessThan(0.6);
    expect(loud(renderGap('hum', rate), 0.4, 1.4) / loud(renderGap('open', rate), 0.4, 1.4)).toBeGreaterThan(6);
  });
  it('airy leaks air that a hum does not', () => {
    expect(buzz(renderGap('hum', rate), 0.6)).toBeGreaterThan(0.95);
    expect(buzz(renderGap('airy', rate), 0.6)).toBeLessThan(0.9);
  });
  it('uh-oh goes silent in the catch', () => {
    const d = renderGap('shut', rate);
    expect(loud(d, CATCH[0] + 0.06, CATCH[1])).toBeLessThan(loud(d, 0.05, 0.25) / 100);
    expect(loud(d, CATCH[1] + 0.05, 1.1)).toBeGreaterThan(0.05);
  });
});

describe('the sounds of the squeeze', () => {
  const rate = 16000;
  const loud = (d: Float32Array, from: number, to: number): number =>
    Math.sqrt(d.slice(from * rate, to * rate).reduce((sum, v) => sum + v * v, 0) / ((to - from) * rate));
  /** Sound left between pops, against the pops themselves, in 3 ms slices. Near 0 for a clean creak. */
  const leak = (d: Float32Array): number => {
    const slices = Array.from({ length: 330 }, (_, i) => loud(d, 0.3 + i * 0.003, 0.303 + i * 0.003)).sort((x, y) => x - y);
    return slices[66]! / slices[313]!;
  };
  it('a gentle hold is quiet between pops, a loose one hisses', () => {
    expect(leak(renderGap('held', rate))).toBeLessThan(0.1);
    expect(leak(renderGap('loose', rate))).toBeGreaterThan(0.2);
  });
  it('too much squeeze stops the sound', () => {
    const d = renderGap('choked', rate);
    expect(loud(d, CHOKE + 0.1, 1.5)).toBeLessThan(loud(d, 0.1, 0.4) / 50);
  });
  it('lets no air through when clamped', () => expect([vibration('tight', 1), AIR_FLOW.tight]).toEqual([0, 0]));
});

describe('fry scream guide', () => {
  it('backs every step with a source, and uses every source', () => {
    const used = new Set(STEPS.flatMap((s) => s.claims.flatMap((c) => c.sources)));
    for (const s of STEPS) expect(s.claims.length, s.id).toBeGreaterThan(0);
    expect(SOURCES.filter((s) => !used.has(s.id)).map((s) => s.id)).toEqual([]);
  });
  it('keeps step ids unique', () => expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length));
});
