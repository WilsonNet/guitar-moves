/** How the vocal folds are being used. */
export type FoldMode = 'open' | 'airy' | 'hum' | 'shut' | 'leaky' | 'fry' | 'tight' | 'scream';

export const BREATH_IN = 4;
export const BREATH_OUT = 8;

export interface Breath {
  /** 0 is empty, 1 is a comfortable full breath. */
  readonly full: number;
  readonly phase: 'in' | 'out';
  /** Seconds into this phase, counted from 1. */
  readonly count: number;
}

export function breathAt(time: number): Breath {
  const t = ((time % (BREATH_IN + BREATH_OUT)) + BREATH_IN + BREATH_OUT) % (BREATH_IN + BREATH_OUT);
  if (t < BREATH_IN) {
    return { full: 0.5 - 0.5 * Math.cos((Math.PI * t) / BREATH_IN), phase: 'in', count: Math.floor(t) + 1 };
  }
  const out = (t - BREATH_IN) / BREATH_OUT;
  // Nearly even all the way down: the point of the exercise is a steady release.
  return { full: 1 - out * out * (3 - 2 * out) * 0.35 - out * 0.65, phase: 'out', count: Math.floor(t - BREATH_IN) + 1 };
}

const noise = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** How far apart the folds rest at the back, 0 to 1, before any vibration. */
export const RESTING_GAP: Record<FoldMode, number> = { open: 1, airy: 0.3, hum: 0, shut: 0, leaky: 0.16, fry: 0, tight: 0, scream: 0.08 };

/** Relative air speed through the larynx. Fry uses little, the scream a lot. */
export const AIR_FLOW: Record<FoldMode, number> = { open: 1, airy: 0.9, hum: 0.5, shut: 0, leaky: 0.6, fry: 0.17, tight: 0, scream: 1.1 };

/** Vibration opening, 0 (touching) to 1, in slow motion. */
export function vibration(mode: FoldMode, t: number): number {
  switch (mode) {
    case 'open':
    case 'shut':
    case 'tight':
      return 0;
    case 'airy':
      return 0.3 + 0.3 * Math.sin(t * 9);
    case 'hum':
      return Math.max(0, Math.sin(t * 9));
    case 'leaky':
      // Slow like fry, but the folds never quite meet.
      return 0.22 + 0.16 * Math.sin(t * 4.6);
    case 'fry': {
      // One short pop, then a long closed wait. Each wait is a different length.
      const cycle = 1.35;
      const n = Math.floor(t / cycle);
      const start = n * cycle + noise(n) * 0.5;
      const x = (t - start) / 0.34;
      return x > 0 && x < 1 ? Math.sin(Math.PI * x) * (0.6 + 0.3 * noise(n + 50)) : 0;
    }
    case 'scream':
      // Three speeds that never line up, so no two openings match.
      return Math.min(1, Math.max(0, 0.42 + 0.34 * Math.sin(t * 13.1) + 0.3 * Math.sin(t * 21.7 + 1) + 0.24 * Math.sin(t * 34.9 + 2)));
  }
}
