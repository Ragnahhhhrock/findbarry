/**
 * Keeps people from walking through each other, and out of the way of anything big.
 * Distances here are on the ground, where the screen shows y at half its length.
 */
export interface Body { x: number; y: number }

/** A stretch of ground that something big is about to cross: `half` to each side of a line. */
export interface Hazard {
  /** A point on the line, on screen. */
  x: number; y: number;
  /** Which way it moves, as a unit vector on the ground. */
  dx: number; dy: number;
  /** How far the closed stretch reaches along the line, on the ground. */
  from: number; to: number;
  half: number;
}

/** How close the middles of two people may be. */
export const GAP = 26;
const LOOK = 52;
const CELL = 54;
const COLS = 24, ROWS = 72;

export class Crowd<T extends Body> {
  private heads = new Int32Array(COLS * ROWS);
  private next: number[] = [];
  private bodies: T[] = [];
  private near: T[] = [];

  constructor(private open: (x: number, y: number) => boolean) {}

  private cell(x: number, y: number) {
    const c = Math.max(0, Math.min(COLS - 1, Math.floor((x + 100) / CELL))), r = Math.max(0, Math.min(ROWS - 1, Math.floor((y * 2 + 100) / CELL)));
    return r * COLS + c;
  }

  /** Call once a frame, before anyone moves. */
  index(...groups: T[][]) {
    this.heads.fill(-1);
    this.bodies.length = this.next.length = 0;
    for (const group of groups) for (const b of group) {
      const c = this.cell(b.x, b.y);
      this.next.push(this.heads[c]);
      this.heads[c] = this.bodies.length;
      this.bodies.push(b);
    }
  }

  private around(x: number, y: number, self: T | null) {
    const { near } = this;
    near.length = 0;
    const home = this.cell(x, y);
    for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) {
      const at = home + r * COLS + c;
      if (at < 0 || at >= this.heads.length) continue;
      for (let i = this.heads[at]; i >= 0; i = this.next[i]) if (this.bodies[i] !== self) near.push(this.bodies[i]);
    }
    return near;
  }

  /** True when nobody else stands within `gap` of a point. */
  free(x: number, y: number, gap = GAP, self: T | null = null) {
    return this.around(x, y, self).every(b => Math.hypot(b.x - x, (b.y - y) * 2) >= gap);
  }

  /**
   * Moves `me` up to `step` in the direction (dx, dy), going round whoever is in the way.
   * Returns how far it got. `squeeze` lets someone in a hurry press closer than usual.
   */
  walk(me: T, dx: number, dy: number, step: number, squeeze = 0): number {
    const near = this.around(me.x, me.y, me);
    let sx = 0, sy = 0;
    for (const b of near) {
      const rx = b.x - me.x, ry = (b.y - me.y) * 2, d = Math.hypot(rx, ry);
      const ahead = rx * dx + ry * dy;
      if (d > LOOK || ahead <= 0) continue;
      // Positive when the other person is to the right. Everyone keeps right when meeting head on.
      const side = ry * dx - rx * dy;
      if (Math.abs(side) > GAP) continue;
      const turn = (side > 3 ? -1 : 1) * (1 - (d - GAP) / (LOOK - GAP + 1)) * 1.3;
      sx += -dy * turn; sy += dx * turn;
    }
    let vx = dx + sx, vy = dy + sy;
    const len = Math.hypot(vx, vy) || 1;
    vx = vx / len * step; vy = vy / len * step;
    // Take out any movement that would bring two people too close together.
    const gap = GAP - squeeze;
    for (let pass = 0; pass < 2; pass++) for (const b of near) {
      const rx = b.x - me.x, ry = (b.y - me.y) * 2, d = Math.hypot(rx, ry) || 1;
      const into = (vx * rx + vy * ry) / d;
      if (into <= 0 || Math.hypot(rx - vx, ry - vy) >= gap) continue;
      vx -= rx / d * into; vy -= ry / d * into;
    }
    const from = { x: me.x, y: me.y };
    if (!this.shift(me, vx, vy) && !this.shift(me, dx * step, dy * step, gap)) return 0;
    return (me.x - from.x) * dx + (me.y - from.y) * 2 * dy;
  }

  /** Moves someone if the ground there is open. */
  private shift(me: T, vx: number, vy: number, gap = 0) {
    const x = me.x + vx, y = me.y + vy / 2;
    if (!this.open(x, y) || (gap && !this.free(x, y, gap, me))) return false;
    me.x = x; me.y = y;
    return true;
  }

  /** Eases apart anyone who ended up too close, such as people pressed back by a parade. */
  separate(most: number, fixed: (b: T) => boolean) {
    for (const a of this.bodies) {
      if (fixed(a)) continue;
      let px = 0, py = 0;
      for (const b of this.around(a.x, a.y, a)) {
        let rx = a.x - b.x, ry = (a.y - b.y) * 2, d = Math.hypot(rx, ry);
        if (d >= GAP) continue;
        if (d < 0.01) { rx = this.bodies.indexOf(a) < this.bodies.indexOf(b) ? 1 : -1; ry = 0.3; d = 1; }
        const push = (GAP - d) * (fixed(b) ? 1 : 0.5);
        px += rx / d * push; py += ry / d * push;
      }
      const len = Math.hypot(px, py);
      if (len < 0.05) continue;
      const k = Math.min(1, most / len);
      if (!this.shift(a, px * k, py * k) && !this.shift(a, px * k, 0)) this.shift(a, 0, py * k);
    }
  }
}

/** Where a point is on a hazard: `side` is how far it is from the line, or null when it is clear of it. */
export function inHazard(h: Hazard, x: number, y: number): number | null {
  const rx = x - h.x, ry = (y - h.y) * 2, along = rx * h.dx + ry * h.dy;
  if (along < h.from || along > h.to) return null;
  const side = ry * h.dx - rx * h.dy;
  return Math.abs(side) < h.half ? side : null;
}
