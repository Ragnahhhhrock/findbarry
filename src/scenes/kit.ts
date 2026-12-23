import { Container, Graphics } from 'pixi.js';
import type { Atlas } from '../atlas';
import type { Distraction } from '../levels';
import { type Palette, shade } from '../palettes';
import type { Look, Person, Role } from '../person';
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
  /** Runs one of the scene's own distractions. */
  event?: (kind: Distraction, host: Host) => void;
}

export interface SceneDef {
  name: string;
  palette: Palette;
  /** What Barry's hat and top are called here. */
  hat: string;
  top: string;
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
