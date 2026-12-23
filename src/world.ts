import { Container, Graphics } from 'pixi.js';
import type { Atlas } from './atlas';
import { type Body, Crowd, GAP, type Hazard, inHazard } from './crowd';
import { Dog } from './dog';
import type { Distraction, Level } from './levels';
import { type Palette, shade } from './palettes';
import { bandLook, barryLook, disguisedLook, fakeLook, type Look, lookalikeLook, Person, randomLook, type Role, type Swap } from './person';
import { pick, range, type Rng } from './rng';
import { type Host, type Obstacle, onTile, type Scene, type SceneDef, WORLD } from './scenes/kit';

const MARGIN = { x: 34, top: 80, bottom: 26 };

/** The two clear paths that the band can march along, as [x, y] ends. */
const BAND_ROUTES = [[[-70, 45], [1070, 615]], [[-70, 1785], [1070, 1215]]];

/** Everything that lives in the scene: the park, its crowd, the animals and the distractions. */
export class World extends Container implements Host {
  readonly people: Person[] = [];
  /** Every real Barry in this round. */
  readonly barrys: Person[] = [];
  private found = new Map<Person, Graphics>();
  /** What Barry has changed about his outfit, if anything. */
  readonly swap: Swap | null;
  onDistraction: (kind: Distraction) => void = () => {};
  private scene: Scene;
  readonly sorted = new Container({ sortableChildren: true });
  readonly sky = new Container();
  private flock: { g: Graphics; phase: number }[] = [];
  private balloons: { g: Graphics; speed: number; sway: number }[] = [];
  private dogs: Dog[] = [];
  private crowd = new Crowd<Body>((x, y) => this.inBounds(x, y) && !this.blocked(x, y));
  private hazards: Hazard[] = [];
  private squares = new Map<number, Obstacle[]>();
  private distractTimer: number;
  private distractCount = 0;

  private readonly palette: Palette;

  constructor(readonly atlas: Atlas, private def: SceneDef, private level: Level, readonly rng: Rng) {
    super();
    const palette = this.palette = def.palette;
    this.scene = def.build(palette);
    this.addChild(this.scene.ground, this.sorted);
    if (this.scene.overlay) this.addChild(this.scene.overlay);
    this.addChild(this.sky);
    for (const p of this.scene.props) this.sorted.addChild(p);

    const spawn = (look: Look, role: Role) => {
      this.crowd.index(this.people);
      const spot = this.freeSpot(role === 'barry');
      const person = this.join(this.dressed(look, role), role, spot.x, spot.y);
      person.face(rng() < 0.5 ? 1 : -1, role !== 'barry' && rng() < 0.35);
      return person;
    };
    const crowd = level.people - level.lookalikes - level.fakes - level.barrys;
    for (let i = 0; i < crowd; i++) def.crowd ? spawn(def.crowd(rng, palette), 'fake') : spawn(randomLook(rng, palette), 'crowd');
    for (let i = 0; i < level.lookalikes; i++) spawn(lookalikeLook(rng, palette, level.disguised), 'lookalike');
    for (let i = 0; i < level.fakes; i++) spawn(fakeLook(rng, palette), 'fake');
    this.swap = level.disguised ? pick<Swap>(rng, ['hat', 'top']) : null;
    for (let i = 0; i < level.barrys; i++) this.barrys.push(spawn(this.swap ? disguisedLook(rng, palette, this.swap) : barryLook(palette), 'barry'));

    for (let i = 0; i < level.dogs; i++) {
      const spot = this.freeSpot(false);
      const dog = new Dog(pick(rng, [palette.wood, palette.paper, palette.ink]), palette.accent, spot.x, spot.y);
      this.dogs.push(dog);
      this.sorted.addChild(dog);
    }
    this.distractTimer = level.distractEvery || Infinity;
  }

  /** Barry's outfit has no luck in it, so he always matches his portrait. */
  private dressed(look: Look, role: Role) {
    return this.def.dress?.(look, role === 'barry' ? () => 0 : this.rng, this.palette) ?? look;
  }

  join(look: Look, role: Role, x: number, y: number) {
    const person = new Person(this.atlas, look, role);
    person.position.set(x, y);
    person.tx = x; person.ty = y;
    person.wait = range(this.rng, 0, 4);
    person.speed = range(this.rng, 16, 30);
    this.people.push(person);
    this.sorted.addChild(person);
    return person;
  }

  dash(p: Person, sx: number, sy: number, distance: number) {
    if (p.march || this.found.has(p)) return false;
    const x = p.x + sx * distance, y = p.y + sy * distance / 2;
    if (!this.inBounds(x, y) || !this.clear(p, sx, sy, distance) || (p.role === 'barry' && this.hidden(x, y))) return false;
    p.tx = x; p.ty = y; p.wait = 0; p.boost = 2.5;
    p.face(sx, sy < 0);
    p.setWalking(true);
    return true;
  }

  private inBounds(x: number, y: number) {
    return x > MARGIN.x && x < WORLD.w - MARGIN.x && y > MARGIN.top && y < WORLD.h - MARGIN.bottom;
  }

  private blocked(x: number, y: number) {
    if (this.scene.blocked?.(x, y)) return true;
    return this.obstaclesNear(x, y).some(o => o.a ? onTile(x, y, o.x, o.y, o.a + 9, o.b! + 9) : Math.hypot(o.x - x, (o.y - y) * 2) < o.r);
  }

  /** Everyone asks about the ground on every frame, so the obstacles are sorted into squares. */
  private obstaclesNear(x: number, y: number) {
    const col = Math.floor(x / 64), row = Math.floor(y / 64), key = row * 1000 + col;
    let list = this.squares.get(key);
    if (!list) {
      const cx = col * 64 + 32, cy = row * 64 + 32;
      list = this.scene.obstacles.filter(o => {
        const reach = o.a ? o.a + o.b! + 18 : o.r;
        return Math.abs(o.x - cx) < reach + 33 && Math.abs(o.y - cy) < reach + 33;
      });
      this.squares.set(key, list);
    }
    return list;
  }

  /** True when a prop in front would cover someone standing here. */
  private hidden(x: number, y: number) {
    return this.scene.obstacles.some(o => {
      const width = o.a ? o.a + o.b! : o.w ?? o.r;
      const top = o.y - o.h - (o.a ? (o.a + o.b!) / 2 : 0);
      return o.h > 30 && o.y > y && Math.abs(o.x - x) < width + 4 && y > top;
    });
  }

  /** Keeps several Barrys from starting next to each other. */
  private nearBarry(x: number, y: number) {
    return this.barrys.some(b => Math.hypot(b.x - x, b.y - y) < 260);
  }

  private freeSpot(mustBeVisible: boolean) {
    for (let i = 0; i < 400; i++) {
      const { x, y } = this.scene.spot?.(this.rng) ?? { x: range(this.rng, MARGIN.x, WORLD.w - MARGIN.x), y: range(this.rng, MARGIN.top, WORLD.h - MARGIN.bottom) };
      if (!this.blocked(x, y) && this.inBounds(x, y) && this.crowd.free(x, y, i < 200 ? GAP + 8 : GAP) && !(mustBeVisible && (this.hidden(x, y) || this.nearBarry(x, y)))) return { x, y };
    }
    return { x: 500, y: 1010 };
  }

  private clear(from: { x: number; y: number }, sx: number, sy: number, dist: number) {
    for (let d = 6; d < dist + 6; d += 6) {
      const t = Math.min(d, dist);
      if (this.blocked(from.x + sx * t, from.y + sy * t / 2)) return false;
    }
    return true;
  }

  /** People walk along the two isometric axes, and only where the way is clear. */
  private clearWalk(from: { x: number; y: number }, maxDist: number, mustBeVisible = false) {
    for (let i = 0; i < 14; i++) {
      const sx = this.rng() < 0.5 ? 1 : -1, sy = this.rng() < 0.5 ? 1 : -1;
      const dist = range(this.rng, 40, maxDist);
      const x = from.x + sx * dist, y = from.y + sy * dist / 2;
      if (!this.inBounds(x, y)) continue;
      if (mustBeVisible && this.hidden(x, y)) continue;
      if (this.closed(x, y) || !this.crowd.free(x, y)) continue;
      if (this.clear(from, sx, sy, dist)) return { x, y, sx, sy };
    }
    return null;
  }

  private chooseTarget(p: Person) {
    const walk = this.clearWalk(p, p.boost > 0 ? 420 : 240, p.role === 'barry');
    if (!walk) { p.wait = 0.4; return; }
    p.tx = walk.x; p.ty = walk.y;
    p.face(walk.sx, walk.sy < 0);
    p.setWalking(true);
  }

  update(dt: number) {
    this.hazards = this.scene.hazards?.() ?? [];
    for (const march of new Set(this.people.map(p => p.march))) if (march) this.hazards.push(this.bandHazard(march));
    this.crowd.index(this.people, this.dogs);
    for (const p of this.people) {
      if (p.boost > 0) p.boost -= dt;
      if (p.march) {
        p.x += p.march.x * dt; p.y += p.march.y * dt;
      } else if (!this.makeWay(p, dt) && !this.found.has(p)) this.stroll(p, dt);
    }
    for (const dog of this.dogs) dog.update(dt, () => this.clearWalk(dog, 380), (dx, dy, step) => this.crowd.walk(dog, dx, dy, step));
    this.crowd.index(this.people, this.dogs);
    this.crowd.separate(150 * dt, b => b instanceof Person && (b.march !== null || this.found.has(b)));
    for (const p of this.people) {
      p.zIndex = p.y;
      p.animate(dt);
    }
    for (const [barry, ring] of this.found) ring.position.copyFrom(barry.position);
    this.scene.update?.(dt, this);
    this.updateDistractions(dt);
  }

  private closed(x: number, y: number) { return this.hazards.some(h => inHazard(h, x, y) !== null); }

  /** Runs off to the side when something big is coming. True while running. */
  private makeWay(p: Person, dt: number) {
    for (const h of this.hazards) {
      const side = inHazard(h, p.x, p.y);
      if (side === null) continue;
      if (!p.flee) {
        // The nearer side, unless a wall or a stall is in the way.
        const near = side < 0 ? -1 : 1;
        const openTo = (s: number) => {
          for (let d = 12; d <= h.half + 8 - side * s; d += 12) if (this.blocked(p.x - h.dy * s * d, p.y + h.dx * s * d / 2)) return false;
          return true;
        };
        p.flee = !openTo(near) && openTo(-near) ? -near : near;
      }
      const dx = -h.dy * p.flee, dy = h.dx * p.flee;
      p.setWalking(true);
      if (Math.abs(dx) > 0.1) p.face(Math.sign(dx), dy < 0);
      if (this.crowd.walk(p, dx, dy, Math.max(150, p.speed * 5) * dt, 7) <= 0) this.crowd.walk(p, h.dx, h.dy, 120 * dt, 7);
      p.boost = Math.max(p.boost, 0.1);
      return true;
    }
    if (p.flee) { p.flee = 0; p.setWalking(false); p.wait = range(this.rng, 0.3, 1.5); p.stuck = 0; }
    return false;
  }

  private stroll(p: Person, dt: number) {
    if (p.wait > 0) {
      p.wait -= dt;
      if (p.wait <= 0) this.chooseTarget(p);
      return;
    }
    const dx = p.tx - p.x, dy = (p.ty - p.y) * 2, left = Math.hypot(dx, dy);
    // Walking speeds are measured across the screen, and the ground is a diagonal longer.
    const step = p.speed * (p.boost > 0 ? 3.4 : 1) * Math.SQRT2 * dt;
    if (left <= step) {
      this.rest(p, p.boost > 0 ? 0.01 : range(this.rng, 0.6, 5));
      if (p.boost <= 0 && this.rng() < (p.role === 'barry' ? 0.8 : 0.4)) p.face(this.rng() < 0.5 ? 1 : -1, false);
      return;
    }
    // Wait for something big to pass rather than step out in front of it.
    if (this.closed(p.x + dx / left * (step + 6), p.y + dy / left * (step + 6) / 2)) { this.rest(p, range(this.rng, 0.5, 1.4)); return; }
    const got = this.crowd.walk(p, dx / left, dy / left, step);
    p.stuck = got < step * 0.35 ? p.stuck + dt : Math.max(0, p.stuck - dt);
    if (p.stuck > (p.boost > 0 ? 0.3 : 0.7) || (p.stuck > 0.15 && left < GAP)) this.rest(p, range(this.rng, 0.1, 0.8));
  }

  private rest(p: Person, seconds: number) {
    p.stuck = 0;
    p.wait = seconds;
    p.setWalking(false);
  }

  /** The ground that the marching band is about to cover. */
  private bandHazard(march: { x: number; y: number }): Hazard {
    const band = this.people.filter(p => p.march === march);
    const { x, y } = band[0], len = Math.hypot(march.x, march.y * 2), dx = march.x / len, dy = march.y * 2 / len;
    const along = band.map(p => (p.x - x) * dx + (p.y - y) * 2 * dy);
    const mid = band.reduce((sum, p) => sum + (p.y - y) * 2 * dx - (p.x - x) * dy, 0) / band.length;
    return { x: x - dy * mid, y: y + dx * mid / 2, dx, dy, from: Math.min(...along) - 24, to: Math.max(...along) + 260, half: 46 };
  }

  private updateDistractions(dt: number) {
    this.distractTimer -= dt;
    if (this.distractTimer <= 0) {
      this.distractTimer = this.level.distractEvery;
      this.distract(this.level.distractions[this.distractCount++ % this.level.distractions.length]);
    }
    this.leaveBand();
    this.balloons = this.balloons.filter(b => {
      b.sway += dt * 1.6;
      b.g.y -= b.speed * dt;
      b.g.x += Math.sin(b.sway) * 16 * dt;
      if (b.g.y > -120) return true;
      b.g.destroy();
      return false;
    });
    this.flock = this.flock.filter(b => {
      b.phase += dt * 11;
      b.g.x += 330 * dt; b.g.y -= 165 * dt;
      b.g.scale.y = 0.55 + 0.45 * Math.abs(Math.sin(b.phase));
      if (b.g.x < WORLD.w + 300) return true;
      b.g.destroy();
      return false;
    });
  }

  /** The Barrys still to be found. */
  get missing() { return this.barrys.filter(b => !this.found.has(b)); }

  isFound(p: Person) { return this.found.has(p); }

  /** Stops a Barry on the spot and draws a ring round his feet. */
  ring(barry: Person) {
    if (this.found.has(barry)) return;
    const ring = new Graphics().ellipse(0, 0, 24, 12).stroke({ color: this.palette.paper, width: 4 });
    ring.position.copyFrom(barry.position);
    this.addChildAt(ring, 1);
    this.found.set(barry, ring);
    barry.boost = 0;
    barry.setWalking(false);
    barry.face(barry.scale.x, false);
  }

  /** Runs even while the round is frozen. */
  pulseRings(time: number) {
    for (const ring of this.found.values()) ring.scale.set(1 + 0.15 * Math.sin(time * 6));
  }

  distract(kind: Distraction) {
    if (kind === 'birds') this.launchFlock();
    else if (kind === 'balloons') this.releaseBalloons();
    else if (kind === 'band') this.startBand();
    else this.scene.event?.(this);
    if (this.level.barryRuns) for (const b of this.missing) { b.boost = 4.5; b.wait = 0.01; }
    this.onDistraction(kind);
  }

  private releaseBalloons() {
    const x = range(this.rng, 200, 800), y = range(this.rng, 1000, 1700);
    for (let i = 0; i < 34; i++) {
      const g = new Graphics();
      const color = pick(this.rng, [this.palette.accent, this.palette.clothes[3], this.palette.clothes[4], this.palette.paper]);
      g.moveTo(0, 12).lineTo(0, 44).stroke({ color: this.palette.ink, width: 1, alpha: 0.5 });
      g.ellipse(0, 0, 11, 13).fill(color);
      g.ellipse(4, 1, 6, 11).fill({ color: shade(color, 0.86), alpha: 0.6 });
      g.poly([-3, 16, 3, 16, 0, 11]).fill(color);
      g.position.set(x + range(this.rng, -150, 150), y + range(this.rng, -90, 90));
      this.sky.addChild(g);
      this.balloons.push({ g, speed: range(this.rng, 120, 210), sway: this.rng() * 6 });
    }
  }

  private startBand() {
    let [from, to] = pick(this.rng, BAND_ROUTES);
    if (this.rng() < 0.5) [from, to] = [to, from];
    const length = Math.abs(to[0] - from[0]);
    const dir = { x: (to[0] - from[0]) / length, y: (to[1] - from[1]) / length };
    const march = { x: dir.x * 92, y: dir.y * 92 };
    for (let i = 0; i < 18; i++) {
      const p = new Person(this.atlas, bandLook(this.rng, this.palette), 'band');
      const back = Math.floor(i / 2) * 30, side = i % 2 ? 11 : -11;
      p.position.set(from[0] - dir.x * back + side, from[1] - dir.y * back - side * dir.y * dir.x);
      p.march = march;
      p.face(dir.x, dir.y < 0);
      p.setWalking(true);
      this.people.push(p);
      this.sorted.addChild(p);
    }
  }

  private leaveBand() {
    for (let i = this.people.length - 1; i >= 0; i--) {
      const p = this.people[i];
      if (!p.march || (p.march.x > 0 ? p.x < WORLD.w + 90 : p.x > -90)) continue;
      this.people.splice(i, 1);
      p.destroy({ children: true });
    }
  }

  private launchFlock() {
    const y0 = range(this.rng, 700, 1700);
    for (let i = 0; i < 26; i++) {
      const g = new Graphics();
      g.poly([0, 0, -20, -13, -9, 3]).fill(this.palette.paper);
      g.poly([0, 0, 20, -13, 9, 3]).fill(shade(this.palette.paper, 0.88));
      g.position.set(range(this.rng, -430, -60), y0 + range(this.rng, -190, 190));
      this.sky.addChild(g);
      this.flock.push({ g, phase: this.rng() * 6 });
    }
  }

  /** Nearest person to a tap, measured from the middle of the body. */
  personAt(x: number, y: number, slack: number): Person | null {
    let best: Person | null = null, bestScore = Infinity;
    for (const p of this.people) {
      const dx = Math.max(0, Math.abs(p.x - x) - 9);
      const dy = Math.max(0, Math.abs(p.y - p.lift - 23 - y) - 23);
      if (Math.hypot(dx, dy) > slack) continue;
      const score = Math.hypot(p.x - x, (p.y - p.lift - 23 - y) * 0.6);
      if (score < bestScore) { best = p; bestScore = score; }
    }
    return best;
  }
}
