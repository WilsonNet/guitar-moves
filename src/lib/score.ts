import VexFlow, {
  Accidental, BarlineType, Beam, Formatter, Fraction, FretHandFinger, Modifier,
  Renderer, Stave, StaveNote, Voice, type RenderContext,
} from 'vexflow/bravura';
import { placeMidi, type Etude, type EtudeNote } from './etudes';

export interface ScoreMap {
  /** Horizontal centre of each note, in playing order. */
  readonly notes: readonly { readonly x: number; readonly system: number }[];
  readonly bars: readonly { readonly x: number; readonly width: number; readonly system: number }[];
  readonly systemHeight: number;
  readonly barHeight: number;
}

const SHARP = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const FLAT = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
// In notation units; the whole score is enlarged so it reads from a music stand.
const SYSTEM = 176;
const BAR = 166;
const STAFF_Y = 20;

function duration(beats: number): { name: string; dots: number } {
  for (const [name, length] of [['w', 4], ['h', 2], ['q', 1], ['8', 0.5], ['16', 0.25]] as const) {
    if (beats === length) return { name, dots: 0 };
    if (beats === length * 1.5) return { name, dots: 1 };
  }
  throw new Error(`No notation for ${beats} beats`);
}

function keys(note: EtudeNote, flats: boolean): string[] {
  return note.places
    .map((p) => placeMidi(p) + 12)
    .sort((a, b) => a - b)
    .map((written) => `${(flats ? FLAT : SHARP)[written % 12]}/${Math.floor(written / 12) - 1}`);
}

/** Chord fingerings sit beside their notes; every other marking gets a row outside the staff. */
function markChord(note: StaveNote, source: EtudeNote): void {
  if (source.places.length < 2) return;
  source.marks.fingers.forEach((finger, i) => {
    note.addModifier(new FretHandFinger(String(finger)).setPosition(Modifier.Position.LEFT), i);
  });
}

function drawMarks(ctx: RenderContext, staff: Stave, note: StaveNote, source: EtudeNote): void {
  const { fingers, string, pick } = source.marks;
  const { topY, baseY } = note.getStemExtents();
  const heads = note.getYs();
  const x = note.getAbsoluteX() + 6;
  let above = Math.min(staff.getYForLine(0), topY, baseY, ...heads.map((y) => y - 6)) - 7;
  const below = Math.max(staff.getYForLine(4), topY, baseY, ...heads.map((y) => y + 6)) + 17;
  const text = (label: string, y: number): void => {
    ctx.fillText(label, x - ctx.measureText(label).width / 2, y);
  };
  ctx.save();
  if (fingers.length === 1) {
    ctx.setFont('Academico', 11, 'bold');
    text(String(fingers[0]), above);
    above -= 15;
  }
  if (string) {
    ctx.setFont('Academico', 9, 'bold');
    text(String(source.places[0]!.string), above - 3);
    ctx.setLineWidth(1.1);
    ctx.beginPath();
    ctx.arc(x, above - 6.2, 7.6, 0, Math.PI * 2, false);
    ctx.stroke();
  }
  if (pick) {
    ctx.setFont('Academico', 12, 'normal', 'italic');
    text(pick, below);
  }
  ctx.restore();
}

export async function drawScore(host: HTMLDivElement, etude: Etude, width: number, colours: { ink: string; line: string }): Promise<ScoreMap> {
  await VexFlow.loadFonts('Bravura', 'Academico');
  const scale = width > 700 ? 1.25 : 1.1;
  const wide = width / scale;
  const longest = Math.max(...etude.bars.map((b) => b.length));
  const fit = Math.floor((wide - 60) / Math.max(120, longest * 32));
  const perSystem = [4, 3, 2, 1].find((n) => n <= fit) ?? 1;
  const systems = Math.ceil(etude.bars.length / perSystem);

  host.replaceChildren();
  const renderer = new Renderer(host, Renderer.Backends.SVG);
  renderer.resize(width, systems * SYSTEM * scale);
  const ctx = renderer.getContext();
  ctx.scale(scale, scale);
  const { ink, line } = colours;
  ctx.setFillStyle(ink);
  ctx.setStrokeStyle(ink);

  const notes: ScoreMap['notes'][number][] = [];
  const bars: ScoreMap['bars'][number][] = [];
  const [count, unit] = etude.time;

  etude.bars.forEach((bar, i) => {
    const system = Math.floor(i / perSystem);
    const column = i % perSystem;
    const lead = system === 0 ? 84 : 48;
    const plain = (wide - lead - 2) / perSystem;
    const x = column === 0 ? 0 : lead + column * plain;
    const w = column === 0 ? lead + plain : plain;

    const staff = new Stave(x, system * SYSTEM + STAFF_Y, w);
    staff.setStyle({ strokeStyle: line, fillStyle: ink });
    if (column === 0) {
      staff.addClef('treble');
      if (system === 0) staff.addTimeSignature(`${count}/${unit}`);
    }
    if (i === etude.bars.length - 1) staff.setEndBarType(BarlineType.END);
    staff.setContext(ctx).draw();
    const begin = staff.getNoteStartX();

    const flats = etude.flatBars.includes(i);
    const staffNotes = bar.map((n) => {
      const d = duration(n.beats);
      const note = new StaveNote({ keys: keys(n, flats), duration: d.name, dots: d.dots, autoStem: true });
      if (d.dots) VexFlow.Dot.buildAndAttach([note], { all: true });
      markChord(note, n);
      return note;
    });
    const voice = new Voice({ numBeats: count, beatValue: unit }).addTickables(staffNotes);
    Accidental.applyAccidentals([voice], 'C');
    const beams = Beam.generateBeams(staffNotes, { groups: [unit === 8 ? new Fraction(3, 8) : new Fraction(1, 4)] });
    new Formatter().joinVoices([voice]).format([voice], x + w - begin - 24);
    voice.draw(ctx, staff);
    for (const b of beams) b.setContext(ctx).draw();
    staffNotes.forEach((n, k) => drawMarks(ctx, staff, n, bar[k]!));

    for (const n of staffNotes) notes.push({ x: (n.getAbsoluteX() + 6) * scale, system });
    const left = column === 0 ? begin - 2 : x;
    bars.push({ x: left * scale, width: (x + w - left) * scale, system });
  });
  return { notes, bars, systemHeight: SYSTEM * scale, barHeight: BAR * scale };
}
