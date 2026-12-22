import { renewSkyEdge } from '../skyEdge';
import { blendColumn, canvas, loadPaint, picture, skylines, type Light, type Tone } from './paint';
import { Spring } from './spring';

export interface SceneLift {
  id: string;
  /** One flag per set: logged or not. */
  done: boolean[];
  /** How strong each past session was, oldest first. */
  past: number[];
  /** How strong today's targets are, or null on a lift's first day. */
  target: number | null;
  /** Today beat the last session, which flies a red flag instead of a white one. */
  raised: boolean;
}

export interface SceneModel {
  /** `range` shows every lift, `lift` the one at `at`, `finish` the whole range at dusk. */
  view: 'range' | 'lift' | 'finish';
  /** Changes when the lifts belong to a different plan or session. */
  key: string;
  at: number;
  /** 0 is dawn and 1 is dusk. */
  hour: number;
  lifts: SceneLift[];
}

interface Mountain {
  left: number;
  /** Canvas px from the top of the painting to the mountain's foot. */
  up: number;
  height: number;
  ridge: (s: number) => number;
  /** Where along the ridge each past session sits. */
  marks: number[];
  paint: (light: Light, tone: Tone) => HTMLCanvasElement | null;
  /** Clear above and solid below a soft wavy edge. Sliding it up the mountain lets the green through. */
  veil: HTMLCanvasElement;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const scatter = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The big paintings, measured in screen widths: summit position, painted width and foot. */
const SUMMIT = 0.68;
const PAINTED_SUMMIT = 0.92;
const PAINTED_WIDTH = 1.5;
const PAINTED_HEIGHT = 0.92;
const PAINTED_FOOT = 0.88;
const PAINTED_TALLEST = 0.8;
const TRAIL_START = 0.05;
const TRAIL_END = 0.36;
const SESSIONS_SHOWN = 7;
const LEFT = SUMMIT - PAINTED_SUMMIT;
/** A lift whose strength has moved by this share or more shapes its ridge fully. Smaller changes barely show. */
const FULL_SWING = 0.15;

/** The ice-to-green edge, in mountain heights: how deep the blend is and how far its wave reaches. */
const BLEND = 0.4;
const WAVE = 0.05;
const VEIL_HEIGHT = 1.1 + BLEND + WAVE * 2;
/** The veil is a blur, so it is painted small and stretched. */
const VEIL_PX = 256;

const RED = ['#cf4a35', '#c94530', '#d6543d'];
const PALE = ['#fffaf0', '#f6eee0', '#fffdf7'];
/** The colour along the top edge of each sky. iOS paints the area behind its clock with it. */
const SKY_TOP: Record<Light, readonly [number, number, number]> = { Dawn: [93, 129, 168], Day: [68, 137, 176], Dusk: [16, 49, 78] };
const GROUND: Record<Light, readonly [number, number, number]> = { Dawn: [51, 58, 88], Day: [72, 112, 78], Dusk: [18, 21, 46] };

/** Clouds and flags keep drifting for this long after the last touch, at a slower frame rate, to save battery. */
const DRIFT_MS = 12_000;
const DRIFT_FRAME_MS = 45;

/** Dusk starts to fall about 40% of the way through a workout. */
const TURNS: readonly (readonly [number, Light])[] = [[0, 'Dawn'], [0.14, 'Day'], [0.38, 'Day'], [0.75, 'Dusk'], [1, 'Dusk']];

function lightAt(hour: number): { from: Light; to: Light; t: number } {
  const i = Math.max(1, TURNS.findIndex(([h]) => h >= hour));
  const [h0, from] = TURNS[i - 1]!;
  const [h1, to] = TURNS[i] ?? TURNS.at(-1)!;
  return { from, to, t: from === to ? 0 : clamp((hour - h0) / (h1 - h0), 0, 1) };
}

function average(values: readonly number[], radius: number): number[] {
  return values.map((_, i) => {
    const near = values.slice(Math.max(0, i - radius), i + radius + 1);
    return near.reduce((a, b) => a + b, 0) / near.length;
  });
}

const sample = (values: readonly number[], at: number) => {
  const x = clamp(at, 0, values.length - 1);
  const i = Math.floor(x);
  const a = values[i] ?? 0;
  return mix(a, values[i + 1] ?? a, x - i);
};

/** Mountains are taller for lifts that have gained more since their first session. */
function heights(lifts: readonly SceneLift[]): number[] {
  const gains = lifts.map(({ past, target }) => (past[0] ? (target ?? past.at(-1) ?? past[0]) / past[0] - 1 : 0));
  const lo = Math.min(...gains);
  const hi = Math.max(...gains);
  return gains.map((g) => mix(0.74, 1.2, hi > lo ? (g - lo) / (hi - lo) : 0.5));
}

class Scene {
  readonly element: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private model: SceneModel = { view: 'range', key: '', at: 0, hour: 0, lifts: [] };
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  private w = 0;
  private h = 0;
  private dpr = 1;
  private ceiling = 0;
  private placed = false;
  private light = lightAt(0);
  private skyTop = '';

  private camera = new Spring(0, 42, 12.5);
  private wide = new Spring(1, 38, 12.4);
  private hour = new Spring(0, 12, 7);
  private climb = new Spring(0, 34, 10.5);
  private shore = new Spring(300, 60, 15);
  private walk = new Spring(0, 40, 12);
  private sets: Spring[][] = [];
  private flags: Spring[] = [];
  private tall: number[] = [];
  private timers: number[] = [];

  private mountains = new Map<string, Mountain>();
  private column = blendColumn();
  private smallVeil = this.veil(0);
  private layer = canvas(1, 1);

  private running = false;
  private last = 0;
  private drawn = 0;
  private driftUntil = 0;

  constructor() {
    const [c, g] = canvas(1, 1);
    this.element = c;
    this.g = g;
    c.setAttribute('aria-hidden', 'true');
    void loadPaint(() => this.wake());
    addEventListener('pointerdown', () => this.wake());
    document.addEventListener('visibilitychange', () => this.wake());
  }

  /** `shore` is where the painting meets the page. `ceiling` is the bottom of any text over the sky. */
  measure(width: number, height: number, shore: number, ceiling: number) {
    if (!width || !height) return;
    const resized = width !== this.w || height !== this.h;
    this.w = width;
    this.h = height;
    this.ceiling = ceiling;
    this.shore.target = shore;
    if (!this.placed || resized) this.shore.snap(shore);
    if (!this.placed || resized) this.walk.snap(this.spot(this.model.at));
    this.placed = true;
    this.wake();
  }

  show(next: SceneModel) {
    const prev = this.model;
    this.model = next;
    const same = prev.key === next.key && this.fits(prev, next);
    const entered = prev.view !== next.view || prev.key !== next.key;
    const lift = next.lifts[next.at];

    if (!same) {
      this.sets = next.lifts.map((l) => l.done.map((d) => new Spring(d ? 1 : 0, 150, 11)));
      this.flags = next.lifts.map((l) => new Spring(l.done.length > 0 && l.done.every(Boolean) ? 1 : 0, 120, 10));
    }
    this.tall = heights(next.lifts);
    this.wide.target = next.view === 'lift' ? 0 : 1;
    // A longer jump starts next door, so the mountains in between are never painted.
    if (Math.abs(next.at - this.camera.value) > 1) this.camera.snap(next.at - Math.sign(next.at - this.camera.value));
    this.camera.target = next.at;
    this.hour.target = next.hour;
    this.walk.target = this.spot(next.at);

    if (entered) {
      this.cancelTimers();
      if (next.view === 'lift') this.camera.snap(next.at);
      if (next.view === 'finish') this.raiseFlags(next);
    }
    if (next.view !== 'finish') {
      next.lifts.forEach((l, i) => {
        l.done.forEach((d, j) => (this.sets[i]![j]!.target = d ? 1 : 0));
        this.flags[i]!.target = l.done.length > 0 && l.done.every(Boolean) ? 1 : 0;
      });
    }
    if (next.view === 'lift' && lift) {
      this.climb.target = this.stand(next.at);
      if (entered || prev.at !== next.at || prev.lifts[prev.at]?.id !== lift.id) this.climb.snap(this.climb.target);
    }
    this.wake();
  }

  private fits(prev: SceneModel, next: SceneModel) {
    return (
      this.sets.length === next.lifts.length &&
      next.lifts.every((l, i) => l.id === prev.lifts[i]?.id && l.done.length === this.sets[i]?.length)
    );
  }

  /** The mountains turn green and raise their flags one after another. */
  private raiseFlags({ lifts }: SceneModel) {
    let delay = 450;
    lifts.forEach((lift, i) => {
      const sets = this.sets[i]!;
      const flag = this.flags[i]!;
      const start = delay;
      const later = (ms: number, spring: Spring) => {
        spring.snap(0);
        if (this.calm.matches) spring.snap(1);
        else this.timers.push(window.setTimeout(() => ((spring.target = 1), this.wake()), start + ms));
      };
      lift.done.forEach((d, j) => (d ? later(j * 100, sets[j]!) : sets[j]!.snap(0)));
      if (lift.done.some(Boolean)) later(330, flag);
      else flag.snap(0);
      delay += Math.min(330, 2400 / lifts.length);
    });
  }

  private cancelTimers() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  private springs() {
    return [this.camera, this.wide, this.hour, this.climb, this.shore, this.walk, ...this.flags, ...this.sets.flat()];
  }

  wake() {
    if (this.calm.matches) {
      for (const s of this.springs()) s.snap(s.target);
      this.draw(0);
      return;
    }
    this.driftUntil = performance.now() + DRIFT_MS;
    if (this.running || document.hidden) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = clamp((now - this.last) / 1000, 0, 0.032);
    this.last = now;
    let moving = false;
    for (const s of this.springs()) moving = s.step(dt) || moving;
    if (moving || now - this.drawn >= DRIFT_FRAME_MS) {
      this.drawn = now;
      this.draw(now);
    }
    this.running = this.element.isConnected && !document.hidden && (moving || now < this.driftUntil);
    if (this.running) requestAnimationFrame(this.frame);
  };

  private get scale() {
    return this.w / 390;
  }

  private spot = (i: number) => this.w * (0.02 + (0.96 * (i + 0.5)) / Math.max(1, this.model.lifts.length));

  private share(i: number) {
    const sets = this.sets[i] ?? [];
    return sets.length ? sets.reduce((n, s) => n + clamp(s.value, 0, 1), 0) / sets.length : 0;
  }

  private groundAt(x: number) {
    const u = x / this.w;
    return (16 + 8 * Math.sin(u * 5.1 + 0.8) + 4 * Math.sin(u * 12.3 + 2)) * this.scale;
  }

  /** A big mountain whose left ridge follows the lift's own sessions. */
  private mountain(i: number): Mountain | null {
    const lift = this.model.lifts[i];
    const line = skylines[i % skylines.length];
    if (!lift || !line) return null;
    const foot = this.shore.target;
    const height = clamp(foot - this.ceiling - 74 * this.scale, 90, this.w * 0.86);
    const key = [i % skylines.length, this.w, this.dpr, Math.round(height), lift.target, ...lift.past].join();
    const kept = this.mountains.get(key);
    if (kept) return kept;

    const perWidth = (line.length - 1) / PAINTED_WIDTH;
    const at = (values: readonly number[], s: number) => sample(values, (s - LEFT) * perWidth);
    const broad = average(line, 10);
    const base = height / PAINTED_TALLEST;
    const past = lift.past.slice(-SESSIONS_SHOWN);
    const levels = [...lift.past, ...(lift.target === null ? [] : [lift.target])];
    const lo = Math.min(...levels);
    const hi = Math.max(...levels);
    const swing = clamp((hi - lo) / (hi * FULL_SWING || 1), 0, 1);
    const marks = past.map((_, j) => mix(TRAIL_START, TRAIL_END, past.length > 1 ? j / (past.length - 1) : 0));
    const stretch: [number, number][] = [[-0.3, base]];
    past.forEach((strength, j) => {
      const s = marks[j]!;
      const painted = at(broad, s);
      const wanted = PAINTED_TALLEST * (0.14 + 0.66 * (hi > lo ? (strength - lo) / (hi - lo) : 0));
      stretch.push([s, base * clamp(mix(painted, wanted, 0.72 * swing) / painted, 1 - 0.45 * swing, 1 + 0.6 * swing)]);
    });
    stretch.push([SUMMIT - 0.05, base], [2, base]);
    const ratio = (s: number) => {
      const j = Math.max(1, stretch.findIndex(([x]) => x >= s));
      const [x0, r0] = stretch[j - 1]!;
      const [x1, r1] = stretch[j]!;
      return mix(r0, r1, smooth(x0, x1, s));
    };

    const painted = new Map<string, HTMLCanvasElement>();
    const up = Math.ceil(height * 1.25 * this.dpr);
    const made: Mountain = {
      left: LEFT,
      up: up / this.dpr,
      height,
      ridge: (s) => at(line, s) * ratio(s),
      marks,
      veil: this.veil(i),
      paint: (light, tone) => {
        const id = tone + light;
        const done = painted.get(id);
        if (done) return done;
        const image = picture(`Peak${i % skylines.length}${id}`);
        if (!image) return null;
        const width = Math.round(PAINTED_WIDTH * this.w * this.dpr);
        const [c, g] = canvas(width, up + Math.ceil(50 * this.dpr));
        const column = image.width / width;
        for (let x = 0; x < width; x += 2) {
          const r = ratio(LEFT + x / this.dpr / this.w) * this.dpr;
          g.drawImage(image, x * column, 0, Math.max(1, 2 * column), image.height, x, up - PAINTED_FOOT * r, 2.4, PAINTED_HEIGHT * r);
        }
        painted.set(id, c);
        return c;
      },
    };
    this.mountains.set(key, made);
    if (this.mountains.size > 3) this.mountains.delete(this.mountains.keys().next().value!);
    return made;
  }

  /** Where set `n` (from 1) of the current lift waits on the ridge. */
  private post(n: number, count: number, m: Mountain) {
    const start = (m.marks.at(-1) ?? 0.12) + 0.055;
    const end = SUMMIT - 0.05;
    return count > 1 ? mix(start, end, (n - 1) / (count - 1)) : end;
  }

  /** Where the climber stands: past the logged sets, or on the summit once they are all done. */
  private stand(i: number): number {
    const m = this.mountain(i);
    const done = this.model.lifts[i]?.done ?? [];
    const logged = done.filter(Boolean).length;
    if (!m || logged === 0) return (m?.marks.at(-1) ?? 0.12) + 0.012;
    if (logged === done.length) return SUMMIT - 0.004;
    return (this.post(logged, done.length, m) + this.post(logged + 1, done.length, m)) / 2 - 0.006;
  }

  /** Two hours laid over each other. The brush strokes match, so only the light moves. */
  private blend(name: string, x: number, y: number, w: number, h: number, g = this.g) {
    const { from, to, t } = this.light;
    const a = picture(name + from);
    const b = picture(name + to);
    if (!a || !b) return;
    const alpha = g.globalAlpha;
    g.drawImage(a, x, y, w, h);
    if (t > 0) {
      g.globalAlpha = alpha * t;
      g.drawImage(b, x, y, w, h);
      g.globalAlpha = alpha;
    }
  }

  private draw(now: number) {
    const { g, element: c, w, h, model } = this;
    if (!w || !h) return;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.round(w * this.dpr);
    const ch = Math.round(h * this.dpr);
    if (c.width !== cw || c.height !== ch) {
      c.width = cw;
      c.height = ch;
    }
    const k = this.scale;
    const seconds = now / 1000;
    const base = this.shore.value;
    const wide = clamp(this.wide.value, 0, 1);
    const near = 1 - wide;
    const pan = this.camera.value / Math.max(1, model.lifts.length - 1);
    const hour = clamp(this.hour.value, 0, 1);
    this.light = lightAt(hour);

    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.globalAlpha = 1;
    const { from, to, t } = this.light;
    const between = (c: typeof GROUND) => `rgb(${c[from].map((v, i) => Math.round(mix(v, c[to][i]!, t))).join()})`;
    const top = between(SKY_TOP);
    if (top !== this.skyTop) this.tintEdge(top);
    g.fillStyle = between(GROUND);
    g.fillRect(0, 0, w, h);

    const skyHeight = base - 10;
    const skyWidth = Math.max(skyHeight * 1.625, w * 1.25);
    this.blend('Sky', -pan * (skyWidth - w) * 0.8, 0, skyWidth, skyHeight);
    this.drawSun(hour, wide, base);
    g.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) {
      const lane = w + 300;
      const drift = i * 190 + seconds * (5 + i * 2) - this.camera.value * 26;
      this.blend(`Cloud${i + 1}`, (((drift % lane) + lane) % lane) - 280, base * [0.2, 0.4, 0.3][i]!, 250 + i * 34, 58);
    }
    g.globalAlpha = 1;

    if (wide > 0.01) this.drawRange(wide, seconds, base);
    this.drawHill('HillFar', pan * 0.35, base - 130 * k, 190 * k);
    if (near > 0.01) this.drawLift(near, seconds, now, base);
    this.drawHill('HillNear', pan * 0.55, base - 130 * k, 190 * k);
    this.drawHill('Ground', pan * 0.75, base - 90 * k, 200 * k);

    if (model.view === 'range' && wide > 0.5 && model.lifts.length > 0) {
      const x = this.walk.value;
      g.globalAlpha = smooth(0.5, 1, wide);
      this.drawClimber(x, base - this.groundAt(x) + 26 * k, now, Math.abs(this.walk.velocity) > 6, this.walk.target < x - 1);
      g.globalAlpha = 1;
    }
    if (model.view === 'finish') this.drawCamp(now, base);
  }

  private tintEdge(color: string) {
    this.skyTop = color;
    document.documentElement.style.setProperty('--sky-top', color);
    renewSkyEdge();
  }

  private drawSun(hour: number, wide: number, base: number) {
    const k = this.scale;
    const arc = 0.07 + 0.86 * (1 - Math.pow(1 - hour, 1.6));
    const low = base - 74;
    const high = Math.min(base - 120, mix(base * 0.42, base * 0.34, wide));
    const x = this.w * (0.08 + 0.84 * arc);
    const y = low - Math.sin(arc * Math.PI) * (low - high);
    this.blend('Halo', x - 160 * k, y - 160 * k, 320 * k, 320 * k);
    this.blend('Disc', x - 29 * k, y - 29 * k, 58 * k, 58 * k);
  }

  private drawHill(name: string, shift: number, y: number, h: number) {
    const image = picture(`${name}Day`);
    if (image) this.blend(name, -shift * this.w, y, (image.width / 780) * this.w, h);
  }

  private drawRange(wide: number, seconds: number, base: number) {
    const { g, w, model, tall } = this;
    const k = this.scale;
    const near = 1 - wide;
    const crowd = clamp(5.2 / model.lifts.length, 0.55, 1.25);
    g.globalAlpha = wide;
    const byHeight = [...tall.keys()].sort((a, b) => tall[b]! - tall[a]!);
    for (const i of byHeight) {
      const size = tall[i]! * w * crowd * (1 + near * 0.8);
      const x = this.spot(i) + (this.spot(i) - this.spot(model.at)) * near * 2.4;
      const box = [x - size * 0.23, base - 52 * k - size * 0.4, size * 0.46, size * 0.42] as const;
      const share = this.share(i);
      const name = `Small${i % 4}`;
      if (share < 1) this.blend(`${name}Ice`, ...box);
      if (share >= 1) this.blend(`${name}Green`, ...box);
      else if (share > 0) this.drawPartGreen(name, box, share);
      const lift = model.lifts[i]!;
      this.drawFlag(x + 1, base - 48 * k - 0.36 * tall[i]! * w * crowd, 30 * k, this.flags[i]!.value, lift.raised, seconds + i);
    }
    g.globalAlpha = 1;
  }

  private drawPartGreen(name: string, [x, y, w, h]: readonly [number, number, number, number], share: number) {
    const cw = Math.ceil(w * this.dpr);
    const ch = Math.ceil(h * this.dpr);
    const [c, g] = this.cleanLayer(cw, ch);
    this.blend(`${name}Green`, 0, 0, cw, ch, g);
    g.globalCompositeOperation = 'destination-in';
    const height = ch * 0.88;
    g.drawImage(this.smallVeil, 0, ch * 0.95 - height * (WAVE + (1.1 + BLEND) * share), cw, height * VEIL_HEIGHT + ch * 0.1);
    this.g.drawImage(c, 0, 0, cw, ch, x, y, w, h);
  }

  private drawLift(near: number, seconds: number, now: number, base: number) {
    const { g, w, model } = this;
    const k = this.scale;
    g.globalAlpha = near;
    model.lifts.forEach((lift, i) => {
      const x = (i - this.camera.value) * w * 1.2;
      if (Math.abs(x) > w * 1.15) return;
      const m = this.mountain(i);
      if (!m) return;
      const foot = base - 34 * k + (1 - near) * 150;
      const share = this.share(i);
      if (share < 1) this.drawFace(m, 'Ice', x + m.left * w, foot - m.up, g);
      if (share >= 1) this.drawFace(m, 'Green', x + m.left * w, foot - m.up, g);
      else if (share > 0) this.drawGreenSlopes(m, x + m.left * w, foot - m.up, share);

      const y = (s: number) => foot - m.ridge(s);
      this.drawTrail(m, x, y);
      if (i !== model.at) return;
      const count = lift.done.length;
      lift.done.forEach((done, j) => {
        const s = j === count - 1 ? SUMMIT - 0.012 : this.post(j + 1, count, m);
        this.drawDot(x + s * w, y(s) + 9 * k, '#fffaf0', 6.4 * k);
        this.drawDot(x + s * w, y(s) + 9 * k, done ? '#f5a93a' : '#a83c2a', 4.3 * k);
      });
      const pole = SUMMIT + 0.045;
      this.drawFlag(x + pole * w, y(pole) + 5, 42 * k, this.flags[i]!.value, lift.raised, seconds);
      this.drawClimber(x + this.climb.value * w, y(this.climb.value) + 5 * k, now, Math.abs(this.climb.velocity) > 0.007, false);
    });
    g.globalAlpha = 1;
  }

  private drawFace(m: Mountain, tone: Tone, x: number, y: number, g: CanvasRenderingContext2D) {
    const { from, to, t } = this.light;
    const a = m.paint(from, tone);
    if (!a) return;
    const alpha = g.globalAlpha;
    g.drawImage(a, x, y, a.width / this.dpr, a.height / this.dpr);
    const b = t > 0 && m.paint(to, tone);
    if (b) {
      g.globalAlpha = alpha * t;
      g.drawImage(b, x, y, b.width / this.dpr, b.height / this.dpr);
      g.globalAlpha = alpha;
    }
  }

  /** The green side of the mountain, fading into the ice along a soft wave that rises with each set. */
  private drawGreenSlopes(m: Mountain, x: number, y: number, share: number) {
    const size = m.paint(this.light.from, 'Green');
    if (!size) return;
    const width = size.width / this.dpr;
    const height = size.height / this.dpr;
    const top = m.up + 22 - m.height * (WAVE + (1.1 + BLEND) * share);
    const [layer, g] = this.cleanLayer(size.width, size.height);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawFace(m, 'Green', 0, 0, g);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(m.veil, 0, top, width, m.height * VEIL_HEIGHT + 40);
    this.g.drawImage(layer, 0, 0, size.width, size.height, x, y, width, height);
  }

  private veil(seed: number): HTMLCanvasElement {
    const [c, g] = canvas(VEIL_PX, VEIL_PX);
    const unit = VEIL_PX / VEIL_HEIGHT;
    for (let x = 0; x < VEIL_PX; x++) {
      const u = (x / VEIL_PX) * PAINTED_WIDTH;
      const top = Math.round((WAVE + 0.03 * Math.sin(u * 5.1 + seed * 2) + 0.016 * Math.sin(u * 11.7 + seed)) * unit);
      const band = Math.round(BLEND * unit);
      g.drawImage(this.column, 0, 0, 1, 256, x, top, 1, band);
      g.fillRect(x, top + band, 1, VEIL_PX);
    }
    return c;
  }

  /** The shared scratch canvas, emptied and at least this big. Resizing it every frame would be slow. */
  private cleanLayer(width: number, height: number) {
    const [c, g] = this.layer;
    if (c.width < width || c.height < height) {
      c.width = Math.max(c.width, width);
      c.height = Math.max(c.height, height);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, c.width, c.height);
    return this.layer;
  }

  /** Short brush touches, pale under rust so they read on snow and on rock. */
  private drawTrail(m: Mountain, x: number, y: (s: number) => number) {
    const { g, w } = this;
    const k = this.scale;
    const start = m.marks[0];
    const end = m.marks.at(-1);
    if (start === undefined || end === undefined) return;
    g.lineCap = 'round';
    for (const [color, width] of [['rgb(255 250 240 / 0.9)', 5.4], ['#a83c2a', 2.9]] as const) {
      g.strokeStyle = color;
      g.lineWidth = width * k;
      g.beginPath();
      for (let s = start; s < end; s += 0.021) {
        g.moveTo(x + s * w, y(s) + 8 * k);
        g.lineTo(x + (s + 0.0095) * w, y(s + 0.0095) + 8 * k);
      }
      g.stroke();
    }
  }

  private drawDot(x: number, y: number, color: string, r: number) {
    this.g.fillStyle = color;
    this.g.beginPath();
    this.g.arc(x, y, r, 0, 7);
    this.g.fill();
  }

  private drawClimber(x: number, y: number, now: number, walking: boolean, left: boolean) {
    const image = picture(`Climber${walking ? Math.floor(now / 130) % 4 : Math.floor(now / 520) % 2 ? 1 : 3}`);
    if (!image) return;
    const { g } = this;
    const h = 50 * this.scale;
    g.save();
    g.translate(x, y);
    if (left) g.scale(-1, 1);
    g.drawImage(image, -h * 0.36, -h * 0.965, (h * 170) / 240, h);
    g.restore();
  }

  private drawFlag(x: number, y: number, size: number, raised: number, red: boolean, seconds: number) {
    if (raised < 0.02) return;
    const { g } = this;
    const h = size * raised;
    g.lineCap = 'round';
    g.strokeStyle = '#4a3038';
    g.lineWidth = h * 0.065;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 1, y - h);
    g.stroke();
    const colors = red ? RED : PALE;
    for (let row = 0; row < 6; row++) {
      g.strokeStyle = colors[row % colors.length]!;
      g.lineWidth = h * 0.095;
      const length = h * 0.74 * (1 - Math.abs(row - 2.5) / 3.4) + h * 0.05 * scatter(row + 3);
      g.beginPath();
      for (let step = 0; step <= 5; step++) {
        const a = step / 5;
        const px = x + 1 + length * a;
        const py = y - h + h * 0.035 + row * h * 0.075 + Math.sin(seconds * 4.4 + a * 4.2) * h * 0.05 * a;
        if (step) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.stroke();
    }
  }

  private drawCamp(now: number, base: number) {
    const cabin = picture('CabinLit');
    if (!cabin) return;
    const { g, w } = this;
    const k = this.scale;
    const x = w * 0.8;
    const y = base - this.groundAt(x);
    const glow = g.createRadialGradient(x, y - 18 * k, 2, x, y - 18 * k, 64 * k);
    glow.addColorStop(0, 'rgb(255 210 122 / 0.6)');
    glow.addColorStop(1, 'rgb(255 210 122 / 0)');
    g.fillStyle = glow;
    g.fillRect(x - 70 * k, y - 90 * k, 140 * k, 140 * k);
    g.drawImage(cabin, x - 36 * k, y - 52 * k, 72 * k, 62 * k);
    this.drawClimber(w * 0.6, base - this.groundAt(w * 0.6) + 18 * k, now, false, false);
  }
}

let shared: Scene | undefined;

/** One scene for the whole app, so the camera moves from screen to screen instead of starting again. */
export const scene = () => (shared ??= new Scene());
