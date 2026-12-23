import { Container, Graphics } from 'pixi.js';
import type { Atlas } from '../atlas';
import type { Sound } from '../audio';
import type { Hazard } from '../crowd';
import { type Palette, shade } from '../palettes';
import { type Look, Person, type Role } from '../person';
import { mulberry32, range, type Rng } from '../rng';

export const WORLD = { w: 1000, h: 1800 };

/** Blocks walking. A circle of radius `r` on the ground, or a box when `a` and `b` are set. */
export interface Obstacle {
  x: number; y: number; r: number;
  a?: number; b?: number;
  /** Height that can hide someone behind it. */
  h: number;
  /** Half the width that it hides, when that is wider than its base. */
  w?: number;
}

/** What a scene may do to the world while a round runs. */
export interface Host {
  readonly atlas: Atlas;
  readonly rng: Rng;
  readonly people: Person[];
  /** Things that stand among the crowd, drawn in order of zIndex. */
  readonly sorted: Container;
  /** Things that pass over everyone. */
  readonly sky: Container;
  join(look: Look, role: Role, x: number, y: number): Person;
  /** Makes someone run along one of the walking axes, if the way is clear. */
  dash(p: Person, sx: number, sy: number, distance: number): boolean;
}

export interface Scene {
  ground: Container;
  props: Container[];
  obstacles: Obstacle[];
  /** Lights and shade drawn over the crowd. */
  overlay?: Container;
  /** Ground that nobody can walk on, apart from the obstacles. */
  blocked?: (x: number, y: number) => boolean;
  /** Suggests where someone might stand, for crowds that gather in one place. */
  spot?: (rng: Rng) => { x: number; y: number };
  update?: (dt: number, host: Host) => void;
  /** Ground that something big is about to cross. People there run aside. */
  hazards?: () => Hazard[];
  /** Runs the scene's own distraction. */
  event?: (host: Host) => void;
}

export interface SceneDef {
  name: string;
  palette: Palette;
  /** What Barry's hat and top are called here. */
  hat: string;
  top: string;
  /** Played with the scene's own distraction. */
  sound: Sound;
  /** Changes an outfit to suit the scene. It must not add a yellow hat, a teal top or a moustache. */
  dress?: (look: Look, rng: Rng, p: Palette) => Look;
  /** Replaces the usual crowd. Everyone it makes counts as a fake Barry. */
  crowd?: (rng: Rng, p: Palette) => Look;
  build(p: Palette): Scene;
}

/** Isometric axes on screen: u runs down-right, v runs down-left. */
export const corner = (x: number, y: number, a: number, b: number): [number, number] => [x + a - b, y + (a + b) / 2];

/** True when a point is on the tile centred on (cx, cy). */
export const onTile = (x: number, y: number, cx: number, cy: number, a: number, b: number) =>
  Math.abs((x - cx) / 2 + y - cy) < a && Math.abs(y - cy - (x - cx) / 2) < b;

export function tile(g: Graphics, x: number, y: number, a: number, b: number, color: number) {
  return g.poly([...corner(x, y, -a, -b), ...corner(x, y, a, -b), ...corner(x, y, a, b), ...corner(x, y, -a, b)]).fill(color);
}

/** A block with three flat shaded faces, standing on z above (x, y). */
export function block(g: Graphics, x: number, y: number, a: number, b: number, h: number, color: number, z = 0) {
  const base = y - z;
  const left = corner(x, base, -a, b), front = corner(x, base, a, b), right = corner(x, base, a, -b);
  g.poly([left[0], left[1], front[0], front[1], front[0], front[1] - h, left[0], left[1] - h]).fill(shade(color, 0.88));
  g.poly([front[0], front[1], right[0], right[1], right[0], right[1] - h, front[0], front[1] - h]).fill(shade(color, 0.76));
  return tile(g, x, base - h, a, b, color);
}

/** A panel on a block's left face. `from` and `to` run along u, `lo` and `hi` are heights. */
export function leftPanel(g: Graphics, b: number, from: number, to: number, lo: number, hi: number, color: number) {
  const p = corner(0, 0, from, b), q = corner(0, 0, to, b);
  return g.poly([p[0], p[1] - lo, q[0], q[1] - lo, q[0], q[1] - hi, p[0], p[1] - hi]).fill(color);
}

/** A panel on a block's right face. `from` and `to` run along v. */
export function rightPanel(g: Graphics, a: number, from: number, to: number, lo: number, hi: number, color: number) {
  const p = corner(0, 0, a, from), q = corner(0, 0, a, to);
  return g.poly([p[0], p[1] - lo, q[0], q[1] - lo, q[0], q[1] - hi, p[0], p[1] - hi]).fill(color);
}

export function pyramid(g: Graphics, x: number, y: number, a: number, h: number, color: number, z = 0) {
  const base = y - z;
  const left = corner(x, base, -a, a), front = corner(x, base, a, a), right = corner(x, base, a, -a);
  g.poly([left[0], left[1], front[0], front[1], x, base - h]).fill(color);
  return g.poly([front[0], front[1], right[0], right[1], x, base - h]).fill(shade(color, 0.82));
}

/** A round column standing on z above (x, y). */
export function column(g: Graphics, x: number, y: number, r: number, h: number, color: number, z = 0) {
  const base = y - z;
  g.rect(x - r, base - h, r, h).fill(shade(color, 0.95)).rect(x, base - h, r, h).fill(shade(color, 0.82));
  g.ellipse(x, base, r, r / 2).fill(shade(color, 0.82));
  return g.ellipse(x, base - h, r, r / 2).fill(color);
}

const softShadow = (g: Graphics, x: number, y: number, r: number) => g.ellipse(x + 5, y + 2, r, r / 2).fill({ color: 0x141432, alpha: 0.12 });

/** Collects a scene's ground, props and obstacles, and holds the props that several scenes share. */
export class Kit {
  readonly ground = new Container();
  readonly g = new Graphics();
  readonly props: Container[] = [];
  readonly obstacles: Obstacle[] = [];
  readonly rng: Rng;

  constructor(readonly p: Palette, seed: number) {
    this.rng = mulberry32(seed);
    this.ground.addChild(this.g);
    this.g.rect(-3000, -2000, 7000, 6000).fill(p.ground);
  }

  scene(extra: Partial<Scene> = {}): Scene {
    return { ground: this.ground, props: this.props, obstacles: this.obstacles, ...extra };
  }

  patches(count: number, lo = 30, hi = 90) {
    const { rng, g, p } = this;
    for (let i = 0; i < count; i++) tile(g, range(rng, -100, 1100), range(rng, -50, 1850), range(rng, lo, hi), range(rng, lo, hi), p.groundAlt);
  }

  prop(x: number, y: number, r: number, h: number, draw: (q: Graphics) => void, more: Partial<Obstacle> = {}) {
    const q = new Graphics();
    if (!more.a) softShadow(q, 0, 0, r);
    draw(q);
    q.position.set(x, y);
    q.zIndex = y;
    this.props.push(q);
    if (r > 0 && x > -90 && x < WORLD.w + 90) this.obstacles.push({ x, y, r: r + 9, h, ...more });
    return q;
  }

  /** A box-shaped prop. Keep a and b close to equal, so that people sort correctly around it. */
  box(x: number, y: number, a: number, b: number, h: number, draw: (q: Graphics) => void) {
    return this.prop(x, y, Math.max(a, b), h, draw, { a, b });
  }

  /** Tries random spots in the playable area until `count` have been used. */
  scatter(count: number, gap: number, place: (x: number, y: number) => void, avoid: (x: number, y: number) => boolean = () => false) {
    let placed = 0;
    for (let i = 0; i < 900 && placed < count; i++) {
      const x = range(this.rng, 20, 980), y = range(this.rng, 90, 1790);
      if (avoid(x, y) || this.near(x, y, gap)) continue;
      place(x, y); placed++;
    }
  }

  near(x: number, y: number, gap: number) {
    return this.obstacles.some(o => o.a
      ? onTile(x, y, o.x, o.y, o.a + gap / 2, o.b! + gap / 2)
      : Math.hypot(o.x - x, (o.y - y) * 2) < o.r + gap);
  }

  /** Fills the land beyond the playable area, seen on wide or tall screens. */
  outskirts(count: number, place: (x: number, y: number) => void, avoid: (x: number, y: number) => boolean = () => false) {
    for (let i = 0; i < count; i++) {
      const x = range(this.rng, -1300, 2300), y = range(this.rng, -500, 2350);
      if ((x > -70 && x < WORLD.w + 70 && y > -40 && y < WORLD.h + 110) || avoid(x, y)) continue;
      place(x, y);
    }
  }

  cubeTree(x: number, y: number, s: number, color: number) {
    return this.prop(x, y, 17 * s, 84 * s, q => {
      block(q, 0, 0, 4 * s, 4 * s, 24 * s, this.p.wood);
      block(q, 0, 0, 18 * s, 18 * s, 38 * s, color, 20 * s);
      block(q, 0, 0, 10 * s, 10 * s, 14 * s, color, 58 * s);
    });
  }

  pine(x: number, y: number, s: number, color: number) {
    return this.prop(x, y, 17 * s, 88 * s, q => {
      block(q, 0, 0, 4 * s, 4 * s, 16 * s, this.p.wood);
      pyramid(q, 0, 0, 20 * s, 44 * s, color, 12 * s);
      pyramid(q, 0, 0, 15 * s, 42 * s, color, 38 * s);
    });
  }

  bench(x: number, y: number, color = this.p.wood) {
    return this.prop(x, y, 25, 24, q => {
      block(q, 0, 0, 24, 6, 9, color);
      block(q, 4, -4, 24, 1.5, 11, color, 9);
    });
  }

  lamp(x: number, y: number) {
    return this.prop(x, y, 5, 62, q => {
      q.rect(-1.6, -58, 3.2, 58).fill(this.p.ink);
      block(q, 0, 0, 5, 5, 9, this.p.paper, 56);
    });
  }

  crate(x: number, y: number, goods?: number, s = 1) {
    return this.prop(x, y, 13 * s, 18 * s, q => {
      block(q, 0, 0, 11 * s, 11 * s, 13 * s, this.p.wood);
      if (goods === undefined) return;
      for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5], [0, 0]]) q.circle(...corner(0, -14 * s, a * s, b * s), 4 * s).fill(goods);
    });
  }

  barrel(x: number, y: number) {
    return this.prop(x, y, 11, 26, q => {
      q.ellipse(0, 0, 9, 4.5).fill(shade(this.p.wood, 0.7)).roundRect(-10, -23, 20, 23, 5).fill(this.p.wood).roundRect(0, -23, 10, 23, 5).fill(shade(this.p.wood, 0.85));
      q.rect(-10, -19, 20, 2.4).rect(-10, -7, 20, 2.4).fill(shade(this.p.wood, 0.55)).ellipse(0, -22, 9, 4).fill(shade(this.p.wood, 1.12));
    });
  }

  rock(x: number, y: number, s = 1, color = this.p.stone) {
    return this.prop(x, y, 17 * s, 20 * s, q => {
      q.poly([-18, 0, -14, -13, -3, -19, 9, -15, 17, -4, 12, 6, -8, 7].map(n => n * s)).fill(shade(color, 0.84));
      q.poly([-14, -13, -3, -19, 9, -15, 2, -7].map(n => n * s)).fill(color);
    });
  }

  table(x: number, y: number, cloth: number) {
    return this.prop(x, y, 24, 24, q => {
      column(q, 0, 0, 3, 18, this.p.ink);
      q.ellipse(0, -18, 20, 10).fill(shade(cloth, 0.8)).ellipse(0, -21, 20, 10).fill(cloth);
      q.ellipse(-6, -22, 4, 2).ellipse(7, -20, 4, 2).fill(this.p.paper);
    });
  }

  /** An area with a low fence round it. Nobody can walk in. Add what lives there with `sit`. */
  pen(x: number, y: number, a: number, b: number, floor: number, fence: number) {
    tile(this.g, x, y, a + 5, b + 5, shade(floor, 0.88));
    tile(this.g, x, y, a, b, floor);
    this.obstacles.push({ x, y, r: Math.max(a, b), a: a + 4, b: b + 4, h: 0 });
    const run = (fx: number, fy: number, tx: number, ty: number) => {
      const n = Math.max(1, Math.round(Math.abs(tx - fx) / 26));
      for (let i = 0; i < n; i++) {
        const q = new Graphics(), dx = (tx - fx) / n, dy = (ty - fy) / n;
        for (const h of [6, 13]) q.poly([0, -h, dx, dy - h, dx, dy - h - 2.6, 0, -h - 2.6]).fill(shade(fence, 0.9));
        q.rect(-1.8, -18, 3.6, 19).fill(fence);
        q.position.set(fx + dx * i, fy + dy * i);
        q.zIndex = q.y + Math.max(0, dy);
        this.props.push(q);
      }
    };
    const [l, f, r, t] = [corner(x, y, -a, b), corner(x, y, a, b), corner(x, y, a, -b), corner(x, y, -a, -b)];
    run(...t, ...l); run(...t, ...r); run(...l, ...f); run(...f, ...r);
  }

  /** Puts a drawing among the crowd without blocking anyone. */
  sit<T extends Container>(q: T, x: number, y: number, scale = 1) {
    q.position.set(x, y);
    q.scale.set(scale * (q.scale.x < 0 ? -1 : 1), scale);
    q.zIndex = y;
    this.props.push(q);
    return q;
  }

  palm(x: number, y: number, s = 1) {
    return this.prop(x, y, 12 * s, 96 * s, q => {
      for (let i = 0; i < 6; i++) q.rect((-4 + i * 1.6) * s, (-14 - i * 13) * s, (8 - i * 0.6) * s, 14 * s).fill(shade(this.p.wood, i % 2 ? 1 : 0.9));
      const [tx, ty] = [7 * s, -82 * s];
      for (const [dx, dy, tone] of [[-40, -6, 0], [38, -10, 1], [-26, -26, 1], [24, -28, 0], [-32, 18, 2], [34, 14, 2]]) {
        q.moveTo(tx, ty).quadraticCurveTo(tx + dx * 0.6 * s, ty + (dy - 20) * s, tx + dx * s, ty + dy * s).quadraticCurveTo(tx + dx * 0.4 * s, ty + (dy * 0.3 + 2) * s, tx, ty).fill(this.p.leaf[tone]);
      }
      q.circle(tx - 3 * s, ty + 4 * s, 3.4 * s).circle(tx + 4 * s, ty + 5 * s, 3.4 * s).fill(shade(this.p.wood, 0.7));
    }, { w: 34 * s });
  }

  campfire(x: number, y: number) {
    return this.prop(x, y, 24, 34, q => {
      for (let i = 0; i < 9; i++) q.ellipse(Math.cos(i * 0.7) * 24, Math.sin(i * 0.7) * 12, 6, 4.4).fill(this.p.stone);
      q.poly([-13, 0, 13, -7, 15, -3, -11, 4]).poly([13, 2, -13, -7, -15, -3, 11, 5]).fill(this.p.wood);
      q.poly([-10, -2, -13, -17, -5, -12, 0, -34, 6, -14, 13, -20, 10, -2]).fill(this.p.accent).poly([-5, -2, -6, -11, 0, -20, 6, -10, 5, -2]).fill(0xffe9a8);
    });
  }

  flag(x: number, y: number, color: number, tall = 98) {
    return this.prop(x, y, 5, tall, q => {
      q.rect(-1.5, -tall, 3, tall).fill(this.p.ink).moveTo(1.5, -tall).bezierCurveTo(16, -tall - 6, 20, -tall + 10, 34, -tall + 4).lineTo(34, -tall + 26).bezierCurveTo(20, -tall + 32, 16, -tall + 16, 1.5, -tall + 22).fill(color);
    });
  }

  /** Open water past a line through (x, y). Returns a test for being in it. */
  sea(x: number, y: number, axis: 'u' | 'v') {
    const { g, p, rng } = this;
    const strip = (from: number, half: number, color: number) => axis === 'u' ? tile(g, ...corner(x, y, from + half, 0), half, 3000, color) : tile(g, ...corner(x, y, 0, from + half), 3000, half, color);
    strip(-12, 1500, p.paper); strip(0, 1500, p.waterLight); strip(34, 1500, p.water);
    for (let i = 0; i < 150; i++) {
      const out = range(rng, 60, 900), along = range(rng, -1500, 1500), long = range(rng, 14, 46);
      if (axis === 'u') tile(g, ...corner(x, y, out, along), 2.4, long, p.waterLight); else tile(g, ...corner(x, y, along, out), long, 2.4, p.waterLight);
    }
    return axis === 'u' ? (px: number, py: number) => (px - x) / 2 + py - y > -24 : (px: number, py: number) => py - y - (px - x) / 2 > -24;
  }

  /** A square stall with a counter and a striped awning. */
  stall(x: number, y: number, color: number, goods: number) {
    return this.prop(x, y, 34, 74, q => {
      block(q, 0, 0, 22, 22, 18, this.p.wood);
      for (let i = 0; i < 6; i++) q.circle(...corner(0, -21, -14 + (i % 3) * 14, i < 3 ? -7 : 9), 4.5).fill(goods);
      for (const [a, b] of [[-22, 22], [22, 22], [22, -22]]) { const [px, py] = corner(0, 0, a, b); q.rect(px - 1.5, py - 58, 3, 58).fill(shade(this.p.wood, 0.8)); }
      block(q, 0, 0, 27, 27, 7, color, 56);
      for (const s of [-18, 0, 18]) tile(q, ...corner(0, -63, 0, s), 27, 4.5, this.p.paper);
    }, { w: 54 });
  }
}

interface Piece { q: Graphics; vx: number; vy: number; floor: number; spin: number; life: number; flip: boolean }

/** Small things thrown into the air: confetti, fruit, snow, smoke. */
export class Burst {
  private pieces: Piece[] = [];

  throw(host: Host, count: number, make: (i: number) => Graphics, x: number, y: number, o: { spread?: number; up?: number; drop?: [number, number]; life?: [number, number]; flip?: boolean } = {}) {
    const { spread = 200, up = 300, drop = [0, 120], life = [3, 5], flip = false } = o;
    for (let i = 0; i < count; i++) {
      const q = make(i);
      q.position.set(x, y);
      host.sky.addChild(q);
      this.pieces.push({ q, vx: range(host.rng, -spread, spread), vy: range(host.rng, -up, -up * 0.35), floor: y + range(host.rng, ...drop), spin: range(host.rng, -6, 6), life: range(host.rng, ...life), flip });
    }
  }

  update(dt: number) {
    this.pieces = this.pieces.filter(c => {
      c.life -= dt;
      if (c.life <= 0) { c.q.destroy(); return false; }
      if (c.q.y < c.floor || c.vy < 0) {
        c.vy = c.flip ? Math.min(75, c.vy + 420 * dt) : c.vy + 620 * dt;
        c.q.x += c.vx * dt; c.q.y += c.vy * dt;
        c.vx *= 1 - dt;
        c.q.rotation += c.spin * dt;
        if (c.flip) c.q.scale.y = Math.sin(c.life * 7 + c.spin);
      } else if (!c.flip && c.vy > 60) c.vy *= -0.35;
      c.q.alpha = Math.min(1, c.life);
      return true;
    });
  }
}

/** Things that cross the scene together along one of the walking axes, then leave. */
export class Parade {
  private marchers: { q: Container; back: number; side: number }[] = [];
  private travelled = Infinity;
  private phase = 0;

  /** `from` and `to` lie on a line that slopes half as much as it runs. */
  constructor(private from: [number, number], private to: [number, number], private speed: number, private bounce = 3) {}

  add(q: Container, back: number, side = 0) {
    q.visible = false;
    q.scale.x *= Math.sign(this.to[0] - this.from[0]);
    this.marchers.push({ q, back, side });
    return q;
  }

  get running() { return this.travelled < this.length; }
  private get length() { return Math.abs(this.to[0] - this.from[0]) + Math.max(0, ...this.marchers.map(m => m.back)); }

  start() { this.travelled = 0; }

  /** The ground it covers now and in the next two seconds, `half` to each side. */
  hazards(half: number): Hazard[] {
    if (!this.running) return [];
    const dir = Math.sign(this.to[0] - this.from[0]), rise = Math.sign(this.to[1] - this.from[1]);
    const back = Math.max(0, ...this.marchers.map(m => m.back)), long = Math.SQRT2;
    return [{ x: this.from[0], y: this.from[1], dx: dir / long, dy: rise / long, from: (this.travelled - back) * long - 70, to: (this.travelled + this.speed * 2) * long + 70, half }];
  }

  update(dt: number) {
    if (!this.running && this.travelled !== Infinity) { this.travelled = Infinity; for (const m of this.marchers) m.q.visible = false; }
    if (!this.running) return;
    this.travelled += this.speed * dt;
    this.phase += dt * 10;
    const dir = Math.sign(this.to[0] - this.from[0]), slope = (this.to[1] - this.from[1]) / (this.to[0] - this.from[0]);
    this.marchers.forEach(({ q, back, side }, i) => {
      const along = this.travelled - back;
      q.visible = along > 0 && along < Math.abs(this.to[0] - this.from[0]);
      const x = this.from[0] + dir * along + side, y = this.from[1] + dir * along * slope - side * slope;
      q.position.set(x, y - Math.abs(Math.sin(this.phase + i * 1.3)) * this.bounce);
      q.zIndex = y;
    });
  }
}

export function throwConfetti(burst: Burst, host: Host, p: Palette, x: number, y: number, count = 60) {
  const colors = [p.accent, p.paper, ...p.clothes.slice(2, 5)];
  burst.throw(host, count, i => new Graphics().rect(-4, -2.6, 8, 5.2).fill(colors[i % colors.length]), x, y, { spread: 260, up: 430, drop: [-40, 330], life: [4.5, 7], flip: true });
}

/** An outfit change that swaps Barry's bucket hat, caps and beanies for hats that suit the time or place. */
export const hats = (bucket: Look['hat'], cap: Look['hat'], beanie: Look['hat']) => (look: Look): Look =>
  ({ ...look, balloon: null, hat: look.hat === 'bucket' ? bucket : look.hat === 'cap' ? cap : look.hat === 'beanie' ? beanie : look.hat });

/** True within `half` of the straight lane along one of the walking axes through (x, y). */
export const lane = (x: number, y: number, axis: 'u' | 'v', half: number) => (px: number, py: number) =>
  Math.abs(py - y - (axis === 'u' ? 1 : -1) * (px - x) / 2) < half;

/** People near a point run away from it. */
export function scare(host: Host, x: number, y: number, reach: number, run = 90) {
  for (const person of host.people) if (Math.hypot(person.x - x, (person.y - y) * 2) < reach) host.dash(person, person.x < x ? -1 : 1, person.y < y ? -1 : 1, run);
}

/** Someone who belongs to the scene and is never one of the crowd. */
export function actor(host: Host, look: Look, x = -999, y = -999) {
  const person = new Person(host.atlas, look, 'crowd');
  person.position.set(x, y);
  person.zIndex = y;
  host.sorted.addChild(person);
  return person;
}

/** A pitched roof over a box, with its ridge along the u axis. `wall` fills the triangle at the end. */
export function gable(q: Graphics, a: number, b: number, z: number, rise: number, roof: number, wall: number) {
  const l = corner(0, -z, -a, b), f = corner(0, -z, a, b), r = corner(0, -z, a, -b), t1 = corner(0, -z - rise, -a, 0), t2 = corner(0, -z - rise, a, 0);
  q.poly([...f, ...r, ...t2]).fill(shade(wall, 0.74)).poly([...l, ...f, ...t2, ...t1]).fill(roof);
  return q.poly([l[0], l[1], f[0], f[1], f[0], f[1] + 5, l[0], l[1] + 5]).fill(shade(roof, 0.8));
}

/** Hangs a string of bulbs between two points. */
export function bulbs(q: Graphics, x1: number, y1: number, x2: number, y2: number, colors: number[], ink: number, sag = 26) {
  const n = Math.max(6, Math.round(Math.hypot(x2 - x1, y2 - y1) / 24));
  const at = (t: number): [number, number] => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag];
  q.moveTo(...at(0));
  for (let i = 1; i <= n; i++) q.lineTo(...at(i / n));
  q.stroke({ color: ink, width: 1.4 });
  for (let i = 1; i < n; i++) q.circle(at(i / n)[0], at(i / n)[1] + 3, 3.6).fill(colors[i % colors.length]);
}

/** Keeps a small group of actors from standing inside each other. */
export function spread(people: Person[], gap = 26) {
  people.forEach((a, i) => people.slice(i + 1).forEach(b => {
    const dx = b.x - a.x, dy = (b.y - a.y) * 2, d = Math.hypot(dx, dy) || 1, push = (gap - d) / 2;
    if (push <= 0) return;
    a.x -= dx / d * push; a.y -= dy / d * push / 2; b.x += dx / d * push; b.y += dy / d * push / 2;
  }));
}
