import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playSamples } from '@/lib/audio';
import { PARTS, SOURCES, sourceNumber, STEPS, type Claim, type Step } from '@/lib/fry-scream';
import { breathAt, type FoldMode } from '@/lib/voice-motion';
import type { VoiceStage } from '@/lib/voice-scene';
import { GAP_SOUNDS, gapWaveform, renderGap, renderVoice, waveform, type GapSound, type Voice, type Vowel } from '@/lib/voice-sound';
import { PauseIcon, PlayIcon, StopIcon } from './icons';

const GAPS: readonly (readonly [GapSound, string, string])[] = [
  ['open', 'Open', 'silent breath'], ['airy', 'Airy', '“haaa”'], ['hum', 'Buzzing', '“mmm”'], ['shut', 'Shut', '“uh-oh”'], ['slide', 'Slide', '“haaa-mmm-haaa”'],
];
const SQUEEZES: typeof GAPS = [['loose', 'Too loose', 'air leaks'], ['held', 'Held gently', 'clear pops'], ['choked', 'Too tight', 'it chokes off']];
const MODE_NAMES: Record<FoldMode, string> = {
  open: 'Open: silent breath', airy: 'Airy: a soft sigh', hum: 'Buzzing: a hum', shut: 'Shut: the catch in “uh-oh”', leaky: 'Too loose: air leaks', fry: 'Vocal fry', tight: 'Too tight: no air gets through', scream: 'Fry scream',
};
const VOICE_NAMES: Record<Voice, string> = { hum: 'Hum', fry: 'Vocal fry', scream: 'Fry scream' };
const VOWELS: readonly (readonly [Vowel, string, number])[] = [['oo', '“oo”', 0.08], ['eh', '“eh”', 0.55], ['ah', '“ah”', 1]];

function Cite({ claim }: { claim: Claim }) {
  return (
    <sup>
      {claim.sources.map((id, i) => {
        const n = sourceNumber(id);
        return <span key={id}>{i > 0 && ' '}<a href={`#source-${n}`} aria-label={`Source ${n}: ${SOURCES[n - 1]!.title}`}>{n}</a></span>;
      })}
    </sup>
  );
}

function StepText({ step, number, children }: { step: Step; number: number; children: React.ReactNode }) {
  return (
    <section className="voice-step" id={step.id} data-step={number - 1} aria-labelledby={`${step.id}-title`}>
      <h2 id={`${step.id}-title`}><span>{number}</span>{step.title}</h2>
      {step.text.map((t) => <p key={t}>{t}</p>)}
      {step.words && (
        <dl className="new-words">{step.words.map(([word, meaning]) => <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}</dl>
      )}
      {children}
      {step.todo && <><h3>Do this</h3><ol className="todo">{step.todo.map((t) => <li key={t}>{t}</li>)}</ol></>}
      {(step.right || step.wrong) && (
        <dl className="checks">
          {step.right && <div><dt>You have it when</dt><dd>{step.right}</dd></div>}
          {step.wrong && <div><dt>Watch out</dt><dd>{step.wrong}</dd></div>}
        </dl>
      )}
      <h3>How we know</h3>
      <ul className="claims">{step.claims.map((c) => <li key={c.text}>{c.text}<Cite claim={c} /></li>)}</ul>
    </section>
  );
}

export function VoiceGuide({ children }: { children?: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const stageBox = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLSpanElement>(null);
  const stage = useRef<VoiceStage | null>(null);
  const stopSound = useRef<(() => void) | null>(null);
  const cues = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [current, setCurrent] = useState(0);
  const [moving, setMoving] = useState(true);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [mode, setMode] = useState<FoldMode | null>(null);
  const [gap, setGap] = useState<GapSound>('airy');
  const [vowel, setVowel] = useState<Vowel>('eh');
  const [sounding, setSounding] = useState<string | null>(null);

  const step = STEPS[current]!;
  const pose = useMemo(() => ({
    ...step.pose,
    ...(mode && { mode }),
    ...(step.control === 'mouth' && { mouth: VOWELS.find(([v]) => v === vowel)![2] }),
  }), [step, mode, vowel]);
  const live = useRef({ step, pose });
  live.current = { step, pose };

  const onTime = useCallback((time: number) => {
    const el = caption.current;
    if (!el) return;
    const { step: s, pose: p } = live.current;
    let text = '';
    if (s.caption === 'breath') {
      const b = breathAt(time);
      text = `Breathe ${b.phase} ${b.count}`;
    } else if (s.caption === 'mode') text = MODE_NAMES[p.mode] + (['shut', 'open', 'tight'].includes(p.mode) ? '' : ', in slow motion');
    if (el.textContent !== text) el.textContent = text;
  }, []);

  useEffect(() => {
    let gone = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let undo = (): void => {};
    void (async () => {
      try {
        const { VoiceStage } = await import('@/lib/voice-scene');
        if (gone || !canvas.current || !labels.current) return;
        await document.fonts.ready;
        const made = new VoiceStage({ canvas: canvas.current, labels: labels.current, pose: live.current.pose, still, onTime });
        stage.current = made;
        if (still) { made.setPlaying(false); setMoving(false); }
        const size = new ResizeObserver(() => made.resize());
        size.observe(labels.current);
        const seen = new IntersectionObserver(([e]) => made.setVisible(e!.isIntersecting && !document.hidden));
        seen.observe(labels.current);
        const hidden = (): void => made.setVisible(!document.hidden);
        document.addEventListener('visibilitychange', hidden);
        undo = () => {
          size.disconnect();
          seen.disconnect();
          document.removeEventListener('visibilitychange', hidden);
          made.dispose();
          stage.current = null;
        };
        setState('ready');
      } catch {
        // No WebGL: the guide is still complete as text.
        if (!gone) setState('failed');
      }
    })();
    return () => { gone = true; undo(); cues.current.forEach(clearTimeout); stopSound.current?.(); };
  }, [onTime]);

  useEffect(() => { stage.current?.setPose(pose); }, [pose, state]);

  useEffect(() => {
    // The step crossing a line just under the picture (phone) or mid-screen (desktop) is the current one.
    const steps = [...document.querySelectorAll<HTMLElement>('.voice-step')];
    let frame = 0;
    const find = (): void => {
      frame = 0;
      const narrow = matchMedia('(max-width: 960px)').matches;
      const line = narrow ? innerHeight * 0.68 : innerHeight * 0.45;
      let index = 0;
      for (const [i, el] of steps.entries()) if (el.getBoundingClientRect().top < line) index = i;
      setCurrent(index);
    };
    const onScroll = (): void => { frame ||= requestAnimationFrame(find); };
    find();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
  }, []);

  const quiet = useCallback(() => { cues.current.forEach(clearTimeout); cues.current = []; stopSound.current?.(); stopSound.current = null; setSounding(null); }, []);
  useEffect(() => { setMode(null); setGap(STEPS[current]!.control === 'squeeze' ? 'held' : 'airy'); quiet(); }, [current, quiet]);

  const sound = (key: string, voice: Voice, shape: Vowel = 'ah'): void => {
    const again = sounding === key;
    quiet();
    if (again) return;
    stopSound.current = playSamples((rate) => renderVoice(voice, rate, voice === 'fry' ? 2.4 : 1.8, shape), () => setSounding(null));
    setSounding(key);
  };

  const playGap = (g: GapSound): void => {
    const again = sounding === g;
    quiet();
    setGap(g);
    const { folds } = GAP_SOUNDS[g];
    if (again) return;
    stopSound.current = playSamples((rate) => renderGap(g, rate), () => setSounding(null));
    setSounding(g);
    // The picture changes with the sound: buzz, catch, buzz.
    setMode(folds[0]![1]);
    cues.current = folds.slice(1).map(([at, m]) => setTimeout(() => setMode(m), at * 1000));
  };

  const compare = (voices: readonly Voice[]) => (
    <div className="sound-compare">
      {voices.map((v) => (
        <button key={v} type="button" aria-pressed={pose.mode === v} onClick={() => { setMode(v); sound(v, v); }}>
          {sounding === v ? <StopIcon /> : <PlayIcon />}
          <span>{VOICE_NAMES[v]}</span>
          <svg viewBox="0 0 320 56" preserveAspectRatio="none" aria-hidden="true"><path d={waveform(v, 320, 56)} /></svg>
        </button>
      ))}
      <p className="hint">Made by a computer to show the difference. A real voice sounds richer. Each line shows about a sixth of a second.</p>
    </div>
  );

  const gapSounds = (label: string, sounds: typeof GAPS, hint: string) => (
    <div className="sound-compare gap-sounds" role="group" aria-label={label}>
      {sounds.map(([g, name, say]) => (
        <button key={g} type="button" aria-pressed={gap === g} onClick={() => playGap(g)}>
          {sounding === g ? <StopIcon /> : <PlayIcon />}
          <span>{name} <small>{say}</small></span>
          <svg viewBox="0 0 320 56" preserveAspectRatio="none" aria-hidden="true"><path d={gapWaveform(g, 320, 56)} /></svg>
        </button>
      ))}
      <p className="hint">{hint}</p>
    </div>
  );

  const control = (s: Step): React.ReactNode => {
    switch (s.control) {
      case 'glottis':
        return gapSounds('Gap between the folds', GAPS, 'Made by a computer, so they sound a little robotic. The catch in “uh-oh” is held longer than you would say it, so you can hear the silence.');
      case 'squeeze':
        return gapSounds('Amount of squeeze', SQUEEZES, 'Made by a computer to show the difference. Copy the middle one. The last one is only there so you know when to let go.');
      case 'fry': return compare(['hum', 'fry']);
      case 'scream': return compare(['fry', 'scream']);
      case 'mouth':
        return (
          <div className="vowels" role="group" aria-label="Vowel">
            {VOWELS.map(([v, name]) => (
              <button key={v} type="button" className="button" aria-pressed={vowel === v} onClick={() => { setVowel(v); sound(`vowel-${v}`, 'scream', v); }}>
                {sounding === `vowel-${v}` ? <StopIcon /> : <PlayIcon />}{name}
              </button>
            ))}
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="voice-guide">
      <div className="voice-stage" ref={stageBox} data-state={state}>
        <canvas ref={canvas} role="img" aria-label={step.picture} />
        <div className="stage-labels" ref={labels} aria-hidden="true" />
        {state === 'loading' && <p className="stage-note">Drawing the voice…</p>}
        {state === 'failed' && <p className="stage-note">This browser cannot show the 3D picture. {step.picture}</p>}
        {state === 'ready' && (
          <div className="stage-bar">
            <button type="button" className="button icon-only" aria-label={moving ? 'Pause the picture' : 'Move the picture'}
              onClick={() => { stage.current?.setPlaying(!moving); setMoving(!moving); }}>
              {moving ? <PauseIcon /> : <PlayIcon />}
            </button>
            <span className="stage-caption" ref={caption} aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="voice-text">
        {children}
        <nav className="voice-contents" aria-label="Steps">
          {PARTS.map((part) => (
            <div key={part.name}>
              <h2>{part.name}</h2>
              <ol start={STEPS.indexOf(part.steps[0]!) + 1}>
                {part.steps.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
              </ol>
            </div>
          ))}
        </nav>
        {STEPS.map((s, i) => <StepText key={s.id} step={s} number={i + 1}>{control(s)}</StepText>)}
      </div>
    </div>
  );
}
