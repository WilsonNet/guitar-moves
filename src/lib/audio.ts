import { pluck } from './pluck';

let context: AudioContext | null = null;
let output: AudioNode | null = null;
const buffers = new Map<number, AudioBuffer>();

/** Created on first use, because browsers only allow sound after a click or key press. */
function audio(): { ctx: AudioContext; out: AudioNode } {
  if (!context || !output) {
    context = new AudioContext();
    const body = new BiquadFilterNode(context, { type: 'peaking', frequency: 210, Q: 0.8, gain: 4 });
    const top = new BiquadFilterNode(context, { type: 'lowpass', frequency: 5200 });
    const limit = new DynamicsCompressorNode(context, { threshold: -14, ratio: 5 });
    body.connect(top).connect(limit).connect(context.destination);
    output = body;
  }
  if (context.state !== 'running') void context.resume();
  return { ctx: context, out: output };
}

function note(midi: number, at: number, length: number, level = 0.55): AudioScheduledSourceNode {
  const { ctx, out } = audio();
  let buffer = buffers.get(midi);
  if (!buffer) {
    const data = pluck(midi, ctx.sampleRate);
    buffer = new AudioBuffer({ length: data.length, sampleRate: ctx.sampleRate });
    buffer.copyToChannel(data, 0);
    buffers.set(midi, buffer);
  }
  const source = new AudioBufferSourceNode(ctx, { buffer });
  const gain = new GainNode(ctx, { gain: level });
  gain.gain.setValueAtTime(level, at + length);
  gain.gain.setTargetAtTime(0, at + length, 0.05);
  source.connect(gain).connect(out);
  source.start(at);
  source.stop(at + length + 0.4);
  return source;
}

function click(at: number, accent: boolean): AudioScheduledSourceNode {
  const { ctx } = audio();
  const osc = new OscillatorNode(ctx, { frequency: accent ? 1760 : 1175 });
  const gain = new GainNode(ctx, { gain: 0 });
  gain.gain.setValueAtTime(accent ? 0.22 : 0.13, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + 0.06);
  return osc;
}

export const playNote = (midi: number): void => {
  note(midi, audio().ctx.currentTime + 0.01, 2.4);
};

export const strum = (midis: readonly number[]): void => {
  const { ctx } = audio();
  midis.forEach((m, i) => note(m, ctx.currentTime + 0.02 + i * 0.035, 2.4, 0.4));
};

export interface SequenceEvent {
  readonly start: number;
  readonly beats: number;
  readonly midis: readonly number[];
}

export interface SequenceOptions {
  readonly events: readonly SequenceEvent[];
  /** Quarter notes per minute. */
  readonly tempo: number;
  readonly from: number;
  readonly to: number;
  readonly startAt?: number;
  readonly loop?: boolean;
  readonly metronome?: boolean;
  /** Metronome pulse and bar length, in quarter notes. */
  readonly pulse?: number;
  readonly bar?: number;
  readonly countIn?: boolean;
  /** Called every frame with the current beat; negative relative to the start during the count-in. */
  readonly onBeat: (beat: number, countingIn: boolean) => void;
  readonly onEnd: () => void;
}

interface Anchor {
  readonly time: number;
  readonly beat: number;
  readonly perBeat: number;
  readonly countIn: boolean;
}

const AHEAD = 0.15;

/** Schedules notes slightly ahead on the audio clock, so timing does not depend on the page. */
export class Sequence {
  #o: SequenceOptions;
  #anchors: Anchor[];
  /** Everything before this beat, on the newest anchor, is already scheduled. */
  #done: number;
  #timer: ReturnType<typeof setInterval>;
  #frame = 0;
  #live = new Set<AudioScheduledSourceNode>();

  constructor(options: SequenceOptions) {
    this.#o = options;
    const begin = options.startAt ?? options.from;
    const lead = options.countIn ? (options.bar ?? 4) : 0;
    this.#anchors = [{
      time: audio().ctx.currentTime + 0.08, beat: begin - lead, perBeat: 60 / options.tempo, countIn: lead > 0,
    }];
    this.#done = begin - lead;
    this.#begin = begin;
    this.#schedule();
    this.#timer = setInterval(() => this.#schedule(), 30);
    this.#paint();
  }
  #begin: number;

  update(change: Partial<Pick<SequenceOptions, 'tempo' | 'loop' | 'metronome'>>): void {
    if (change.tempo !== undefined && change.tempo !== this.#o.tempo) {
      const last = this.#anchors.at(-1)!;
      this.#anchors.push({
        time: last.time + (this.#done - last.beat) * last.perBeat,
        beat: this.#done, perBeat: 60 / change.tempo, countIn: last.countIn,
      });
    }
    this.#o = { ...this.#o, ...change };
  }

  stop(): void {
    clearInterval(this.#timer);
    cancelAnimationFrame(this.#frame);
    for (const node of this.#live) node.stop();
    this.#live.clear();
  }

  #hold(node: AudioScheduledSourceNode): void {
    this.#live.add(node);
    node.onended = () => this.#live.delete(node);
  }

  #schedule(): void {
    const horizon = audio().ctx.currentTime + AHEAD;
    const { events, to, from, loop, metronome, pulse = 1, bar = 4 } = this.#o;
    for (let guard = 0; guard < 64; guard++) {
      const a = this.#anchors.at(-1)!;
      const until = Math.min(to, a.beat + (horizon - a.time) / a.perBeat);
      if (until <= this.#done) return;
      const at = (beat: number): number => a.time + (beat - a.beat) * a.perBeat;
      for (const e of events) {
        if (e.start >= Math.max(this.#done, this.#begin) && e.start < until) {
          for (const m of e.midis) this.#hold(note(m, at(e.start), e.beats * a.perBeat));
        }
      }
      for (let p = Math.ceil(this.#done / pulse - 1e-6); p * pulse < until - 1e-6; p++) {
        const beat = p * pulse;
        if (metronome || beat < this.#begin - 1e-6) this.#hold(click(at(beat), Math.abs(beat % bar) < 1e-6));
      }
      this.#done = until;
      if (until < to || !loop) return;
      this.#anchors.push({ time: at(to), beat: from, perBeat: a.perBeat, countIn: false });
      this.#done = from;
      this.#begin = from;
    }
  }

  #paint = (): void => {
    const now = audio().ctx.currentTime;
    while (this.#anchors.length > 1 && this.#anchors[1]!.time <= now) this.#anchors.shift();
    const a = this.#anchors[0]!;
    const beat = Math.max(a.beat, a.beat + (now - a.time) / a.perBeat);
    if (this.#anchors.length === 1 && beat >= this.#o.to) {
      clearInterval(this.#timer);
      this.#o.onEnd();
      return;
    }
    this.#o.onBeat(beat, a.countIn && beat < this.#begin);
    this.#frame = requestAnimationFrame(this.#paint);
  };
}

/** Plays generated samples once. Returns a function that stops them early. */
export function playSamples(render: (sampleRate: number) => Float32Array<ArrayBuffer>, onEnd: () => void): () => void {
  const { ctx } = audio();
  const data = render(ctx.sampleRate);
  const buffer = new AudioBuffer({ length: data.length, sampleRate: ctx.sampleRate });
  buffer.copyToChannel(data, 0);
  const source = new AudioBufferSourceNode(ctx, { buffer });
  const gain = new GainNode(ctx, { gain: 0.45 });
  source.connect(gain).connect(ctx.destination);
  source.onended = onEnd;
  source.start();
  return () => {
    source.onended = null;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    source.stop(ctx.currentTime + 0.12);
  };
}
