import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { AIR_FLOW, breathAt, RESTING_GAP, vibration, type FoldMode } from './voice-motion';

/*
 * One body, drawn as stacked contour lines with solid working parts inside.
 * One unit is about 10 cm: the waist is y = 0 and the top of the head y = 7.6.
 * The larynx is its own group, modelled large and scaled into the neck.
 */

export type Anchor =
  | 'diaphragm' | 'tendon' | 'lungs' | 'belly' | 'windpipe' | 'larynx' | 'throat' | 'mouth' | 'tongue'
  | 'folds' | 'gap' | 'falseFolds' | 'epiglottis' | 'below';

export interface StageLabel {
  readonly at: Anchor;
  readonly text: string;
  readonly side: 'left' | 'right';
  /** Moves the text up or down, in 800ths of the picture height, to keep labels apart. */
  readonly dy?: number;
}

export interface Pose {
  readonly look: readonly [number, number, number];
  /** Width and height that must stay in view, in units. */
  readonly size: readonly [number, number];
  /** Degrees around the body (0 is the front) and above it. */
  readonly turn: number;
  readonly tilt: number;
  /** Opacity of the body outline and lungs. */
  readonly body: number;
  /** 1 slices the front half off the folds to show their profile. */
  readonly cut: number;
  /** Opacity of the false folds. */
  readonly upper: number;
  readonly mode: FoldMode;
  readonly mouth: number;
  readonly labels: readonly StageLabel[];
}

const LARYNX = new THREE.Vector3(0, 5, 0.06);
const LARYNX_SCALE = 0.13;
/** Pose positions inside the larynx are easier to write in its own units. */
export const inLarynx = (x: number, y: number, z: number): [number, number, number] =>
  [LARYNX.x + x * LARYNX_SCALE, LARYNX.y + y * LARYNX_SCALE, LARYNX.z + z * LARYNX_SCALE];
export const larynxSize = (w: number, h: number): [number, number] => [w * LARYNX_SCALE, h * LARYNX_SCALE];

const COLOUR = {
  outline: 0x7e93c8, outlineBack: 0x2c3654, lungs: 0x6f93e6, muscle: 0xd9803f, tendon: 0xf0e4cf,
  folds: 0xf0dcc0, foldsCut: 0xfff4e2, upper: 0x8f6fe8, upperCut: 0xc4b0ff, cartilage: 0x8a97b8, tongue: 0xa67a93, plate: 0x4d5a80, plateCut: 0x7f8db5, air: 0xa9c8ff,
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, low = 0, high = 1): number => Math.min(high, Math.max(low, v));
const bell = (v: number, middle: number, width: number): number => Math.exp(-(((v - middle) / width) ** 2));

/** Height, half width, front and back depth of the figure. */
const FIGURE: readonly (readonly [number, number, number, number])[] = [
  [-0.6, 1.5, 0.92, 0.95], [0.3, 1.27, 0.88, 0.78], [1.5, 1.42, 0.98, 0.86], [2.6, 1.58, 1.08, 0.96], [3.5, 1.78, 1.02, 0.98],
  [4.0, 2.02, 0.84, 0.88], [4.28, 1.86, 0.64, 0.76], [4.5, 1.16, 0.5, 0.68], [4.72, 0.7, 0.45, 0.62], [5.1, 0.57, 0.44, 0.57],
  [5.42, 0.58, 0.55, 0.6], [5.6, 0.62, 0.86, 0.68], [5.95, 0.7, 0.93, 0.84], [6.4, 0.77, 0.94, 0.97], [6.85, 0.78, 0.93, 1.0],
  [7.2, 0.69, 0.78, 0.88], [7.45, 0.46, 0.5, 0.6], [7.58, 0.16, 0.18, 0.22],
];

function figureAt(y: number): [number, number, number] {
  let i = 0;
  while (i < FIGURE.length - 2 && FIGURE[i + 1]![0] < y) i++;
  const [p0, p1, p2, p3] = [FIGURE[Math.max(0, i - 1)]!, FIGURE[i]!, FIGURE[i + 1]!, FIGURE[Math.min(FIGURE.length - 1, i + 2)]!];
  const h = p2[0] - p1[0];
  const t = clamp((y - p1[0]) / h);
  const at = (k: 1 | 2 | 3): number => {
    const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0])) * h;
    const m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0])) * h;
    return (2 * t ** 3 - 3 * t * t + 1) * p1[k] + (t ** 3 - 2 * t * t + t) * m1 + (3 * t * t - 2 * t ** 3) * p2[k] + (t ** 3 - t * t) * m2;
  };
  return [at(1), at(2), at(3)];
}

/** How far the nose, lips and chin stand out from the head. */
const face = (y: number): number =>
  0.25 * bell(y, 6.2, 0.1) + 0.12 * bell(y, 6.36, 0.14) + 0.075 * bell(y, 6.0, 0.045) + 0.07 * bell(y, 5.88, 0.045) + 0.04 * bell(y, 5.66, 0.07) - 0.04 * bell(y, 6.52, 0.07);

/** The diaphragm: rim fixed to the ribs, dome moving with the breath. */
const RIM_X = 1.3;
const RIM_Z = 0.86;
function domeY(x: number, z: number, full: number): number {
  const r = Math.min(1, Math.hypot(x / RIM_X, z / RIM_Z));
  const front = r > 0.001 ? z / RIM_Z / r : 0;
  const rim = 1.72 + front * 0.42;
  const top = mix(3.02, 2.32, full);
  const rise = (1 - r * r) ** 0.62;
  const humps = 0.13 * (bell(x, -0.6, 0.38) * 1.25 + bell(x, 0.6, 0.38)) * (1 - r * r);
  return mix(rim, top, rise) + humps;
}

interface Sheet {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  readonly lines: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  readonly position: THREE.BufferAttribute;
  readonly group: THREE.Group;
}

/** A rows x columns surface whose contour lines share its moving points. */
function sheet(rows: number, cols: number, closed: boolean, material: THREE.MeshStandardMaterial, line: THREE.LineBasicMaterial, lineRows: number, lineCols: number): Sheet {
  const position = new THREE.BufferAttribute(new Float32Array(rows * cols * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const faces: number[] = [];
  const edges: number[] = [];
  const last = closed ? cols : cols - 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < last; c++) {
      const a = r * cols + c;
      const b = r * cols + ((c + 1) % cols);
      if (r < rows - 1) faces.push(a, b, a + cols, b, b + cols, a + cols);
      if (lineRows && r % lineRows === 0) edges.push(a, b);
    }
    for (let c = 0; lineCols && r < rows - 1 && c < cols; c += lineCols) edges.push(r * cols + c, (r + 1) * cols + c);
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', position).setIndex(faces);
  const contour = new THREE.BufferGeometry().setAttribute('position', position).setIndex(edges);
  const mesh = new THREE.Mesh(geometry, material);
  const lines = new THREE.LineSegments(contour, line);
  mesh.frustumCulled = lines.frustumCulled = false;
  const group = new THREE.Group().add(mesh, lines);
  return { mesh, lines, position, group };
}

const solid = (color: number, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...extra });
const thin = (color: number, opacity: number): THREE.LineBasicMaterial => new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

function dot(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const g = canvas.getContext('2d')!;
  const fill = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  fill.addColorStop(0, '#fff');
  fill.addColorStop(0.45, '#fff');
  fill.addColorStop(1, '#fff0');
  g.fillStyle = fill;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

/** Profile of each fold from the wall, round the free edge, back to the wall: [towards the middle 0-1, height]. */
const TRUE_FOLD = [[0, -0.8], [0.45, -0.58], [0.82, -0.32], [1, -0.13], [1, 0.03], [0.9, 0.12], [0.45, 0.15], [0, 0.16]] as const;
const FALSE_FOLD = [[0, 0.44], [0.5, 0.47], [0.88, 0.52], [1, 0.66], [0.92, 0.82], [0.5, 0.96], [0, 1.08]] as const;
/** The cartilage plate both pairs grow from. */
const PLATE = [[0, -1.5], [1, -1.5], [1, 0], [1, 1.5], [0, 1.5], [0, 0]] as const;
const FOLD_ROWS = 34;
const FOLD_COLS = 22;

class Fold {
  readonly group = new THREE.Group();
  readonly #sheet: Sheet;
  readonly #cap: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  readonly #capPosition: THREE.BufferAttribute;
  readonly #profile: readonly (readonly [number, number])[];
  readonly #side: -1 | 1;

  constructor(side: -1 | 1, profile: readonly (readonly [number, number])[], color: number, cutColor: number, turn: 1 | -1 = 1) {
    this.#side = side;
    this.#profile = profile;
    this.#sheet = sheet(FOLD_ROWS, FOLD_COLS, false, solid(color, { transparent: true, roughness: 0.34 }), thin(0x000000, 0.16), 0, 3);
    const faces: number[] = [];
    for (let c = 0; c < FOLD_COLS; c++) {
      const next = (c + 1) % FOLD_COLS;
      // Both cut faces must point at the viewer, or one side is lit from behind.
      faces.push(FOLD_COLS, ...(side * turn > 0 ? [next, c] : [c, next]));
    }
    this.#capPosition = new THREE.BufferAttribute(new Float32Array((FOLD_COLS + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const normal = new Float32Array((FOLD_COLS + 1) * 3).map((_, i) => (i % 3 === 2 ? 1 : 0));
    const geometry = new THREE.BufferGeometry().setAttribute('position', this.#capPosition).setAttribute('normal', new THREE.BufferAttribute(normal, 3)).setIndex(faces);
    this.#cap = new THREE.Mesh(geometry, solid(cutColor, { transparent: true, roughness: 0.8 }));
    this.#cap.frustumCulled = false;
    this.group.add(this.#sheet.group, this.#cap);
  }

  /** `edge` gives the distance of the free edge from the midline at a depth and height. */
  update(front: number, opacity: number, edge: (z: number, y: number) => number): void {
    this.group.visible = opacity > 0.01;
    if (!this.group.visible) return;
    const p = this.#profile;
    const position = this.#sheet.position;
    for (let r = 0; r < FOLD_ROWS; r++) {
      const z = mix(-1.02, front, r / (FOLD_ROWS - 1));
      const wall = wallX(z);
      for (let c = 0; c < FOLD_COLS; c++) {
        const f = (c / (FOLD_COLS - 1)) * (p.length - 1);
        const i = Math.min(p.length - 2, Math.floor(f));
        const t = f - i;
        const a = p[Math.max(0, i - 1)]!;
        const b = p[i]!;
        const d = p[i + 1]!;
        const e = p[Math.min(p.length - 1, i + 2)]!;
        const curve = (k: 0 | 1): number =>
          0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3);
        const y = curve(1);
        const inward = clamp(curve(0));
        const x = this.#side * mix(wall, edge(z, y), inward);
        position.setXYZ(r * FOLD_COLS + c, x, y, z);
        if (r === FOLD_ROWS - 1) this.#capPosition.setXYZ(c, x, y, z);
      }
    }
    let [mx, my] = [0, 0];
    for (let c = 0; c < FOLD_COLS; c++) {
      mx += this.#capPosition.getX(c) / FOLD_COLS;
      my += this.#capPosition.getY(c) / FOLD_COLS;
    }
    this.#capPosition.setXYZ(FOLD_COLS, mx, my, front);
    this.#capPosition.needsUpdate = position.needsUpdate = true;
    this.#sheet.mesh.geometry.computeVertexNormals();
    this.#sheet.mesh.material.opacity = this.#cap.material.opacity = opacity;
    this.#sheet.lines.material.opacity = 0.16 * opacity;
  }
}

const wallX = (z: number): number => 1.18 * Math.sqrt(Math.max(0.03, 1 - (z / 1.34) ** 2));

const BODY_AIR = 260;
const FOLD_AIR = 320;

export interface StageOptions {
  readonly canvas: HTMLCanvasElement;
  readonly labels: HTMLElement;
  readonly pose: Pose;
  /** Skip camera travel and show each view at once. */
  readonly still: boolean;
  /** Called with the breathing clock every frame. */
  readonly onTime: (time: number) => void;
}

/** The pose on screen right now, partway between two steps. */
interface View {
  readonly look: THREE.Vector3;
  readonly size: THREE.Vector2;
  turn: number; tilt: number; body: number; cut: number; upper: number; mouth: number;
  /** How far apart the true folds rest, and how far the false folds move in. */
  gap: number; close: number;
}

export class VoiceStage {
  readonly #o: StageOptions;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera(26, 1, 0.01, 100);
  readonly #outline: LineMaterial;
  readonly #profile = new LineMaterial({ color: 0xa9b8e4, linewidth: 2, transparent: true, depthWrite: false });
  readonly #figure = new THREE.Group();
  readonly #rings: { line: Line2; y: number }[] = [];
  readonly #lungs: Sheet[] = [];
  readonly #diaphragm: Sheet;
  readonly #airways = new THREE.Group();
  readonly #airwayMaterial = solid(COLOUR.cartilage, { transparent: true });
  readonly #lips: THREE.Mesh[] = [];
  readonly #tongue: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  readonly #larynx = new THREE.Group();
  readonly #folds: Fold[];
  readonly #upper: Fold[];
  readonly #plates: Fold[];
  readonly #arytenoids: THREE.Mesh[] = [];
  readonly #epiglottis: Sheet;
  readonly #larynxWall = thin(COLOUR.outline, 0.4);
  readonly #paths: THREE.Vector3[][];
  readonly #bodyAir: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  readonly #foldAir: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  readonly #seeds: Float32Array;
  readonly #bodyAt: Float32Array;
  readonly #foldY: Float32Array;

  #pose: Pose;
  #now: View;
  #time = 0;
  #last = 0;
  #frame = 0;
  #playing = true;
  #visible = true;
  #width = 1;
  #height = 1;
  #tags: { label: StageLabel; text: HTMLElement; line: SVGLineElement; dot: SVGCircleElement; width: number }[] = [];
  readonly #svg: SVGSVGElement;

  constructor(options: StageOptions) {
    this.#o = options;
    this.#pose = options.pose;
    this.#now = this.#target();
    this.#renderer = new THREE.WebGLRenderer({ canvas: options.canvas, antialias: true, alpha: true });
    this.#scene.add(this.#figure, this.#larynx, new THREE.HemisphereLight(0xdfe8ff, 0x1c2030, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(3, 9, 7);
    const rim = new THREE.DirectionalLight(0x7ea4ff, 1.6);
    rim.position.set(-5, 4, -6);
    this.#scene.add(key, rim);

    this.#outline = new LineMaterial({ vertexColors: true, linewidth: 1.35, transparent: true, depthWrite: false });
    this.#buildFigure();
    this.#buildProfile();

    const lungLine = thin(COLOUR.lungs, 0.55);
    for (let i = 0; i < 2; i++) {
      const s = sheet(29, 40, true, solid(COLOUR.lungs, { transparent: true, opacity: 0.2, depthWrite: false }), lungLine, 4, 0);
      this.#lungs.push(s);
      this.#figure.add(s.group);
    }
    this.#diaphragm = sheet(22, 72, true, solid(0xffffff, { vertexColors: true, roughness: 0.55 }), thin(0x4a2208, 0.4), 0, 2);
    const paint = new Float32Array(22 * 72 * 3);
    const muscle = new THREE.Color(COLOUR.muscle);
    const tendon = new THREE.Color(COLOUR.tendon);
    for (let r = 0; r < 22; r++) {
      const c = tendon.clone().lerp(muscle, THREE.MathUtils.smoothstep(r / 21, 0.36, 0.5));
      for (let k = 0; k < 72; k++) c.toArray(paint, (r * 72 + k) * 3);
    }
    this.#diaphragm.mesh.geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
    this.#figure.add(this.#diaphragm.group);

    this.#paths = [-1, 1].map((s) => new THREE.CatmullRomCurve3([
      [s * 0.82, 2.95, 0], [s * 0.66, 3.4, 0], [s * 0.3, 3.78, 0], [0, 4.02, 0.02], [0, 4.5, 0.05], [0, 5, 0.06], [0, 5.4, -0.08],
      [0, 5.74, -0.1], [0, 5.98, 0.16], [0, 5.97, 0.6], [0, 5.94, 1.05], [0, 5.94, 1.7],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal').getSpacedPoints(240));
    this.#buildAirways();
    this.#tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), solid(COLOUR.tongue, { transparent: true }));
    this.#figure.add(this.#airways, this.#tongue);

    this.#larynx.position.copy(LARYNX);
    this.#larynx.scale.setScalar(LARYNX_SCALE);
    this.#folds = ([-1, 1] as const).map((s) => new Fold(s, TRUE_FOLD, COLOUR.folds, COLOUR.foldsCut));
    this.#upper = ([-1, 1] as const).map((s) => new Fold(s, FALSE_FOLD, COLOUR.upper, COLOUR.upperCut));
    this.#plates = ([-1, 1] as const).map((s) => new Fold(s, PLATE, COLOUR.plate, COLOUR.plateCut, -1));
    this.#larynx.add(...[...this.#folds, ...this.#upper, ...this.#plates].map((f) => f.group));
    for (let i = 0; i < 2; i++) {
      const lump = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), solid(COLOUR.cartilage));
      lump.scale.set(0.17, 0.34, 0.2);
      this.#arytenoids.push(lump);
      this.#larynx.add(lump);
    }
    this.#epiglottis = sheet(16, 17, false, solid(COLOUR.cartilage, { transparent: true }), thin(0x000000, 0.18), 3, 0);
    this.#larynx.add(this.#epiglottis.group);
    this.#buildLarynxWall();

    this.#seeds = Float32Array.from({ length: Math.max(BODY_AIR, FOLD_AIR) * 3 }, () => Math.random());
    this.#bodyAt = Float32Array.from({ length: BODY_AIR }, () => Math.random());
    this.#foldY = Float32Array.from({ length: FOLD_AIR }, () => mix(-2.4, 2.6, Math.random()));
    const texture = dot();
    const points = (n: number, size: number): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> => {
      const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const p = new THREE.Points(geometry, new THREE.PointsMaterial({ color: COLOUR.air, size, map: texture, sizeAttenuation: false, transparent: true, depthWrite: false }));
      p.frustumCulled = false;
      p.renderOrder = 2;
      return p;
    };
    this.#bodyAir = points(BODY_AIR, 4.5);
    this.#foldAir = points(FOLD_AIR, 5);
    this.#figure.add(this.#bodyAir);
    this.#larynx.add(this.#foldAir);

    this.#svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    options.labels.append(this.#svg);
    this.#setLabels();
    this.resize();
    this.#loop(performance.now());
  }

  setPose(pose: Pose): void {
    const labels = pose.labels !== this.#pose.labels;
    this.#pose = pose;
    if (labels) this.#setLabels();
    if (this.#o.still || !this.#playing) this.#now = this.#target();
    if (!this.#playing) this.#draw(0);
  }

  setPlaying(playing: boolean): void {
    this.#playing = playing;
    this.#wake();
  }

  /** Off-screen or hidden: stop drawing altogether. */
  setVisible(visible: boolean): void {
    this.#visible = visible;
    this.#wake();
  }

  restartBreath(): void {
    this.#time = 0;
  }

  resize(): void {
    const { clientWidth, clientHeight } = this.#o.labels;
    this.#width = Math.max(1, clientWidth);
    this.#height = Math.max(1, clientHeight);
    this.#renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    this.#renderer.setSize(this.#width, this.#height, false);
    for (const tag of this.#tags) tag.width = tag.text.offsetWidth;
    this.#draw(0);
  }

  dispose(): void {
    cancelAnimationFrame(this.#frame);
    this.#visible = false;
    this.#scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Points) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.#renderer.dispose();
    this.#o.labels.replaceChildren();
  }

  #wake(): void {
    cancelAnimationFrame(this.#frame);
    this.#last = performance.now();
    if (this.#visible) this.#loop(this.#last);
  }

  #loop = (at: number): void => {
    const dt = Math.min(0.1, (at - this.#last) / 1000);
    this.#last = at;
    this.#draw(this.#playing ? dt : 0);
    if (this.#playing && this.#visible) this.#frame = requestAnimationFrame(this.#loop);
  };

  #target(): View {
    const p = this.#pose;
    return {
      look: new THREE.Vector3(...p.look), size: new THREE.Vector2(...p.size), turn: p.turn, tilt: p.tilt, body: p.body,
      cut: p.cut, upper: p.upper, mouth: p.mouth, gap: RESTING_GAP[p.mode], close: p.mode === 'scream' || p.mode === 'tight' ? 1 : p.mode === 'shut' ? 0.55 : 0,
    };
  }

  #ease(dt: number): void {
    const to = this.#target();
    const now = this.#now;
    const slow = 1 - Math.exp(-dt * 2.6);
    const fast = 1 - Math.exp(-dt * 7);
    now.look.lerp(to.look, slow);
    // Zoom in even ratios, so flying from the chest into the throat keeps one pace.
    now.size.set(now.size.x * (to.size.x / now.size.x) ** slow, now.size.y * (to.size.y / now.size.y) ** slow);
    for (const k of ['turn', 'tilt', 'body', 'cut', 'upper'] as const) now[k] = mix(now[k], to[k], slow);
    for (const k of ['mouth', 'gap', 'close'] as const) now[k] = mix(now[k], to[k], fast);
  }

  #draw(dt: number): void {
    this.#time += dt;
    this.#ease(dt);
    const breath = breathAt(this.#time);
    this.#drawBody(breath.full);
    this.#drawLarynx();
    this.#moveBodyAir(dt, breath.phase === 'in' ? -1 : 1);
    this.#moveFoldAir(dt, breath.phase === 'in' ? -1 : 1);
    this.#placeCamera();
    this.#renderer.render(this.#scene, this.#camera);
    this.#placeLabels(breath.full);
    this.#o.onTime(this.#time);
  }

  #placeCamera(): void {
    const { look, size, turn, tilt } = this.#now;
    const aspect = this.#width / this.#height;
    const half = Math.tan(THREE.MathUtils.degToRad(this.#camera.fov / 2));
    const distance = Math.max(size.y / 2 / half, size.x / 2 / half / aspect);
    const a = THREE.MathUtils.degToRad(turn);
    const b = THREE.MathUtils.degToRad(tilt);
    this.#camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(distance).add(look);
    this.#camera.aspect = aspect;
    this.#camera.near = distance * 0.08;
    this.#camera.far = distance * 6 + 6;
    this.#camera.lookAt(look);
    this.#camera.updateProjectionMatrix();
    this.#camera.updateMatrixWorld();
  }

  // Building

  #buildFigure(): void {
    const near = new THREE.Color(COLOUR.outline);
    const far = new THREE.Color(COLOUR.outlineBack);
    for (let y = -0.6; y < 7.6; y += y > 5.5 ? 0.075 : y > 4.3 ? 0.1 : 0.15) {
      const [width, front, back] = figureAt(y);
      const position: number[] = [];
      const colour: number[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        // Slightly squared, as a ribcage is, except round the head and neck.
        const power = y > 4.4 ? 1 : 0.88;
        const nose = s > 0 ? face(y) * bell(c, 0, 0.17) : 0;
        position.push(Math.sign(c) * Math.abs(c) ** power * width, 0, Math.sign(s) * Math.abs(s) ** power * (s > 0 ? front : back) + nose);
        const shade = far.clone().lerp(near, THREE.MathUtils.smoothstep(s, -0.5, 0.75));
        colour.push(shade.r, shade.g, shade.b);
      }
      const line = new Line2(new LineGeometry().setPositions(position).setColors(colour), this.#outline);
      line.position.y = y;
      line.frustumCulled = false;
      this.#rings.push({ line, y });
      this.#figure.add(line);
    }
  }

  /** The outline of the face from the side, which the rings alone only hint at. */
  #buildProfile(): void {
    const points: number[] = [];
    for (let y = 4.72; y <= 7.56; y += 0.02) points.push(0, y, figureAt(y)[1] + face(y));
    const line = new Line2(new LineGeometry().setPositions(points), this.#profile);
    line.frustumCulled = false;
    this.#figure.add(line);
  }

  #buildAirways(): void {
    const ring = (at: THREE.Vector3, along: THREE.Vector3, radius: number, tube: number, arc = Math.PI * 2): THREE.Mesh => {
      const geometry = new THREE.TorusGeometry(radius, tube, 8, 40, arc);
      // Open rings leave their gap at the back, as windpipe cartilage does.
      geometry.rotateZ(-Math.PI / 2 - arc / 2 + Math.PI);
      const mesh = new THREE.Mesh(geometry, this.#airwayMaterial);
      mesh.position.copy(at);
      mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(along, new THREE.Vector3(), new THREE.Vector3(0, 0, -1)));
      this.#airways.add(mesh);
      return mesh;
    };
    const path = this.#paths[1]!;
    const along = (list: THREE.Vector3[], i: number): THREE.Vector3 => list[i + 1]!.clone().sub(list[i]!);
    for (let i = 0; i < path.length - 1; i++) {
      const p = path[i]!;
      if (p.y > 4.08 && p.y < 4.68 && p.z < 0.1 && i % 4 === 0) ring(p, new THREE.Vector3(0, 1, 0), 0.15, 0.022, Math.PI * 1.55);
      const tract = p.y > 5.36 && p.z < 0.98;
      if (tract && i % 6 === 0) {
        const mesh = ring(p, along(path, i), mix(0.13, 0.2, clamp((p.z - 0.1) / 0.4)), 0.008);
        if (p.z > 0.25) this.#lips.push(mesh);
      }
    }
    for (const list of this.#paths) {
      for (let i = 22; i < 62; i += 6) ring(list[i]!, along(list, i), mix(0.07, 0.115, (i - 22) / 40), 0.016);
    }
  }

  #buildLarynxWall(): void {
    for (let y = -3; y <= 2.4; y += 0.24) {
      const points: THREE.Vector3[] = [];
      const wide = y < -0.7 ? 1.02 : 1.2 + 0.12 * clamp(y);
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const bump = Math.sin(a) > 0 ? 0.22 * bell(Math.cos(a), 0, 0.35) * bell(y, 0.4, 0.9) : 0;
        points.push(new THREE.Vector3(Math.cos(a) * wide, y, Math.sin(a) * (wide * 1.12 + bump)));
      }
      this.#larynx.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), this.#larynxWall));
    }
    const leaf = this.#epiglottis.position;
    for (let r = 0; r < 16; r++) {
      const v = r / 15;
      const width = 0.16 + 0.6 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.02)) ** 0.8;
      for (let c = 0; c < 17; c++) {
        const u = c / 8 - 1;
        leaf.setXYZ(r * 17 + c, u * width, 1.02 + v * 1.55 - 0.12 * u * u * v, 1.12 - 0.5 * v + 0.45 * v * v - 0.32 * u * u * width);
      }
    }
    this.#epiglottis.mesh.geometry.computeVertexNormals();
  }

  // Moving parts

  #drawBody(full: number): void {
    const { body, mouth } = this.#now;
    this.#figure.visible = body > 0.04;
    if (!this.#figure.visible) return;
    this.#outline.opacity = (body - 0.04) * 0.88;
    this.#profile.opacity = this.#outline.opacity * THREE.MathUtils.smoothstep(Math.abs(Math.sin(THREE.MathUtils.degToRad(this.#now.turn))), 0.45, 0.85);
    for (const { line, y } of this.#rings) {
      const belly = bell(y, 1.1, 0.95) * full;
      const ribs = bell(y, 2.7, 0.9) * full;
      line.scale.set(1 + 0.03 * belly + 0.055 * ribs, 1, 1 + 0.1 * belly + 0.045 * ribs);
      line.position.z = 0.11 * belly;
    }
    const d = this.#diaphragm.position;
    for (let r = 0; r < 22; r++) {
      for (let c = 0; c < 72; c++) {
        const a = (c / 72) * Math.PI * 2;
        const x = Math.cos(a) * RIM_X * (r / 21);
        const z = Math.sin(a) * RIM_Z * (r / 21);
        d.setXYZ(r * 72 + c, x, domeY(x, z, full), z);
      }
    }
    d.needsUpdate = true;
    this.#diaphragm.mesh.geometry.computeVertexNormals();
    this.#lungs.forEach((lung, i) => {
      const s = i ? 1 : -1;
      const p = lung.position;
      for (let r = 0; r < 29; r++) {
        const v = r / 28;
        const swell = 1 + 0.07 * full;
        const size = (0.1 + 0.9 * Math.sin((Math.PI / 2) * Math.min(1, v * 1.5)) ** 0.75) * swell;
        // The last rows close the underside, which rests on the diaphragm.
        const under = v > 0.86 ? 1 - ((v - 0.86) / 0.14) ** 2 : 1;
        for (let c = 0; c < 40; c++) {
          const a = (c / 40) * Math.PI * 2;
          const cos = Math.cos(a) * s;
          const x = s * 0.68 + Math.cos(a) * 0.5 * size * under * (cos < 0 ? 0.82 : 1);
          const z = Math.sin(a) * 0.66 * size * under;
          p.setXYZ(r * 40 + c, x, mix(4.12, domeY(x, z, full) + 0.05, Math.min(1, v / 0.86)), z);
        }
      }
      p.needsUpdate = true;
      lung.mesh.geometry.computeVertexNormals();
      lung.mesh.material.opacity = 0.2 * body;
      lung.lines.material.opacity = 0.5 * body;
    });
    const chest = clamp((body - 0.5) * 2.5);
    this.#diaphragm.group.visible = chest > 0.05;
    this.#airwayMaterial.opacity = clamp((body - 0.04) * 1.3);
    this.#lips.forEach((m, i) => m.scale.set(1 + 0.2 * mouth, mix(0.3, 1.15, mouth * mix(0.55, 1, i / this.#lips.length)), 1));
    this.#tongue.scale.set(0.27, mix(0.2, 0.15, mouth), 0.42);
    this.#tongue.position.set(0, mix(5.74, 5.62, mouth), 0.4);
    this.#tongue.material.opacity = clamp((body - 0.04) * 1.4);
    this.#bodyAir.material.opacity = 0.9 * clamp(body * 1.2);
  }

  /** Distance from the midline to the edge of a true fold. */
  #edge(z: number, y: number): number {
    const { mode } = this.#pose;
    const depth = (z + 1) / 2;
    const reach = Math.sin(Math.PI * clamp(depth)) ** 0.8;
    // The lower lip leads and the upper lip follows: a wave runs up the edge.
    const lag = clamp((y + 0.2) / 0.3) * (mode === 'fry' ? 0.05 : 0.09);
    return 0.004 + this.#now.gap * 0.62 * (1 - depth) + 0.2 * reach * vibration(mode, this.#time - lag);
  }

  #drawLarynx(): void {
    const { cut, upper, gap, close, body } = this.#now;
    // From across the room the larynx is small; its fine lines would only add clutter.
    const near = 1 - clamp((this.#now.size.y - 1.6) / 3);
    this.#larynxWall.opacity = 0.34 * near;
    this.#foldAir.visible = near > 0.05 && body < 0.6;
    const front = mix(1, 0.05, cut);
    const seen = near > 0.02 ? 1 : 0.9;
    for (const fold of this.#folds) fold.update(front, seen, (z, y) => this.#edge(z, y));
    const t = this.#time;
    for (const [i, fold] of this.#upper.entries()) {
      fold.update(front, upper, (z) => {
        const reach = Math.sin(Math.PI * clamp((z + 1.15) / 2.3)) ** 0.7;
        const shiver = (this.#pose.mode === 'tight' ? 0 : close) * 0.055 * (Math.sin(t * 17 + z * 5 + i * 2) + Math.sin(t * 27.3 + z * 8 + i));
        return Math.max(0.03, mix(0.46, 0.17, close) * reach + shiver * reach);
      });
    }
    for (const plate of this.#plates) plate.update(front, clamp(cut * 1.4 - 0.4) * near, (z) => wallX(z) + 0.17);
    this.#arytenoids.forEach((m, i) => m.position.set((i ? 1 : -1) * (0.15 + gap * 0.3), 0.26, -1.1 + gap * 0.05));
    const leaf = clamp(1 - cut * 1.6);
    this.#epiglottis.group.visible = leaf > 0.02;
    this.#epiglottis.mesh.material.opacity = leaf * 0.92;
    this.#epiglottis.lines.material.opacity = leaf * 0.2;
  }

  #moveBodyAir(dt: number, way: 1 | -1): void {
    if (!this.#figure.visible) return;
    const p = this.#bodyAir.geometry.getAttribute('position') as THREE.BufferAttribute;
    const speed = way < 0 ? 0.3 : 0.15;
    for (let i = 0; i < BODY_AIR; i++) {
      this.#bodyAt[i] = (this.#bodyAt[i]! + way * speed * dt * (0.7 + 0.6 * this.#seeds[i * 3]!) + 1) % 1;
      const s = this.#bodyAt[i]!;
      const at = this.#paths[i % 2]![Math.floor(s * 240)]!;
      const spread = s < 0.2 ? mix(0.42, 0.07, s / 0.2) : s > 0.85 ? mix(0.08, 0.34, (s - 0.85) / 0.15) : 0.07;
      const [a, b, c] = [this.#seeds[i * 3]! - 0.5, this.#seeds[i * 3 + 1]! - 0.5, this.#seeds[i * 3 + 2]! - 0.5];
      p.setXYZ(i, at.x + a * 2 * spread, at.y + b * 2 * spread, at.z + c * 2 * spread);
    }
    p.needsUpdate = true;
  }

  #moveFoldAir(dt: number, breathing: 1 | -1): void {
    if (!this.#foldAir.visible) return;
    const { mode } = this.#pose;
    const p = this.#foldAir.geometry.getAttribute('position') as THREE.BufferAttribute;
    const way = mode === 'open' ? breathing : 1;
    const flow = AIR_FLOW[mode] * 2.3 * way;
    // Fewer specks where less air moves, so fry and scream look as different as they are.
    this.#foldAir.geometry.setDrawRange(0, Math.round(FOLD_AIR * { open: 0.7, airy: 0.8, hum: 0.6, shut: 0.5, leaky: 0.6, fry: 0.28, tight: 0.5, scream: 1 }[mode]));
    const rough = mode === 'scream' ? 1 : mode === 'airy' || mode === 'leaky' ? 0.45 : 0.12;
    for (let i = 0; i < FOLD_AIR; i++) {
      const [a, b, c] = [this.#seeds[i * 3]!, this.#seeds[i * 3 + 1]!, this.#seeds[i * 3 + 2]!];
      const z = (b * 2 - 1) * 0.85;
      let y = this.#foldY[i]!;
      const edge = this.#edge(z, 0);
      const blocked = edge < 0.03 && y > -0.62 - c * 0.7 && y < -0.1;
      if (!blocked) y += flow * dt * (0.7 + c * 0.6);
      if (y > 2.6) y = -2.4;
      if (y < -2.4) y = 2.6;
      this.#foldY[i] = y;
      const squeeze = Math.max(clamp(1 - Math.abs(y + 0.05) / 0.75), y > 0 ? clamp(1 - y / 2.6) * 0.72 : 0);
      const reach = mix(0.86, edge * 0.8, squeeze ** 0.6);
      const swirl = rough * clamp(y * 1.4) * 0.24 * Math.sin(this.#time * (9 + c * 16) + a * 40);
      // Air held under closed folds is out of sight between them, never inside the tissue.
      p.setXYZ(i, (a * 2 - 1) * reach + swirl, blocked ? Math.min(y, -0.5) : y, z);
    }
    p.needsUpdate = true;
    this.#foldAir.material.opacity = 0.95 * (1 - clamp(this.#now.body * 1.7));
  }

  // Labels

  #setLabels(): void {
    this.#o.labels.replaceChildren(this.#svg);
    this.#svg.replaceChildren();
    this.#tags = this.#pose.labels.map((label) => {
      const text = document.createElement('span');
      text.textContent = label.text;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const mark = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      mark.setAttribute('r', '3.5');
      this.#svg.append(line, mark);
      this.#o.labels.append(text);
      return { label, text, line, dot: mark, width: text.offsetWidth };
    });
  }

  #anchor(at: Anchor, full: number): THREE.Vector3 {
    const { cut, gap } = this.#now;
    const z = mix(0, 0.05, cut);
    switch (at) {
      case 'diaphragm': return new THREE.Vector3(0.98, domeY(0.98, 0.35, full), 0.35);
      case 'tendon': return new THREE.Vector3(-0.1, domeY(-0.1, 0.2, full), 0.2);
      case 'lungs': return new THREE.Vector3(-0.85, 3.6, 0.35);
      case 'belly': return new THREE.Vector3(0.3, 1, 0.98 + 0.2 * full);
      case 'windpipe': return new THREE.Vector3(0, 4.4, 0.18);
      case 'larynx': return LARYNX.clone();
      case 'throat': return new THREE.Vector3(0, 5.62, -0.1);
      case 'mouth': return new THREE.Vector3(0, 5.96, 0.92);
      case 'tongue': return this.#tongue.position.clone();
      case 'folds': return new THREE.Vector3(...inLarynx(0.12 + gap * 0.3 + 0.25, 0.14, z));
      case 'gap': return new THREE.Vector3(...inLarynx(0, 0, mix(-0.45, 0.05, cut)));
      case 'falseFolds': return new THREE.Vector3(...inLarynx(-0.75, 0.86, z));
      case 'epiglottis': return new THREE.Vector3(...inLarynx(0.1, 2.3, 1.05));
      case 'below': return new THREE.Vector3(...inLarynx(-0.4, -1.5, 0));
    }
  }

  #placeLabels(full: number): void {
    const [w, h] = [this.#width, this.#height];
    for (const tag of this.#tags) {
      const v = this.#anchor(tag.label.at, full).project(this.#camera);
      const x = ((v.x + 1) / 2) * w;
      const y = ((1 - v.y) / 2) * h;
      const right = tag.label.side === 'right';
      const reach = Math.max(36, w * 0.13);
      const tx = right ? Math.min(w - tag.width - 12, Math.max(x + reach, w * 0.7)) : Math.max(12, Math.min(x - reach, w * 0.3) - tag.width);
      const ty = clamp(y + ((tag.label.dy ?? 0) * h) / 800, 24, h - 88);
      tag.text.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) translateY(-50%)`;
      const edge = right ? tx - 6 : tx + tag.width + 6;
      for (const [k, value] of [['x1', x], ['y1', y], ['x2', edge], ['y2', ty]] as const) tag.line.setAttribute(k, value.toFixed(1));
      tag.dot.setAttribute('cx', x.toFixed(1));
      tag.dot.setAttribute('cy', y.toFixed(1));
    }
  }
}
