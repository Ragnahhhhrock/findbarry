import { Container, Graphics } from 'pixi.js';
import type { Atlas } from './atlas';
import { Dog } from './dog';
import type { Distraction, Level } from './levels';
import { type Palette, shade } from './palettes';
import { buildPark, type Scene, WORLD } from './park';
import { bandLook, barryLook, disguisedLook, fakeLook, type Look, lookalikeLook, Person, randomLook, type Role, type Swap } from './person';
import { pick, range, type Rng } from './rng';

const MARGIN = { x: 34, top: 80, bottom: 26 };

/** The two clear paths that the band can march along, as [x, y] ends. */
const BAND_ROUTES = [[[-70, 45], [1070, 615]], [[-70, 1785], [1070, 1215]]];

/** Everything that lives in the scene: the park, its crowd, the animals and the distractions. */
export class World extends Container {
  readonly people: Person[] = [];
  /** Every real Barry in this round. */
  readonly barrys: Person[] = [];
  private found = new Map<Person, Graphics>();
  /** What Barry has changed about his outfit, if anything. */
  readonly swap: Swap | null;
  onDistraction: (kind: Distraction) => void = () => {};
  private scene: Scene;
  private sorted = new Container({ sortableChildren: true });
  private sky = new Container();
  private ducks: { g: Graphics; angle: number; r: number; speed: number }[] = [];
  private flock: { g: Graphics; phase: number }[] = [];
  private balloons: { g: Graphics; speed: number; sway: number }[] = [];
  private dogs: Dog[] = [];
  private distractTimer: number;
  private distractCount = 0;

  constructor(private atlas: Atlas, private palette: Palette, private level: Level, private rng: Rng) {
    super();
    this.scene = buildPark(palette);
    this.addChild(this.scene.ground, this.sorted, this.sky);
    for (const p of this.scene.props) this.sorted.addChild(p);

    const spawn = (look: Look, role: Role) => {
      const person = new Person(atlas, look, role);
      const spot = this.freeSpot(role === 'barry');
      person.position.set(spot.x, spot.y);
      person.tx = spot.x; person.ty = spot.y;
      person.wait = range(rng, 0, 4);
      person.speed = range(rng, 16, 30);
      person.face(rng() < 0.5 ? 1 : -1, role !== 'barry' && rng() < 0.35);
      this.people.push(person);
      this.sorted.addChild(person);
      return person;
    };
    const crowd = level.people - level.lookalikes - level.fakes - level.barrys;
    for (let i = 0; i < crowd; i++) spawn(randomLook(rng, palette), 'crowd');
    for (let i = 0; i < level.lookalikes; i++) spawn(lookalikeLook(rng, palette, level.disguised), 'lookalike');
    for (let i = 0; i < level.fakes; i++) spawn(fakeLook(rng, palette), 'fake');
    this.swap = level.disguised ? pick<Swap>(rng, ['hat', 'top']) : null;
    for (let i = 0; i < level.barrys; i++) this.barrys.push(spawn(this.swap ? disguisedLook(rng, palette, this.swap) : barryLook(palette), 'barry'));

    for (let i = 0; i < 5; i++) this.addDuck();
    for (let i = 0; i < level.dogs; i++) {
      const spot = this.freeSpot(false);
      const dog = new Dog(pick(rng, [palette.wood, palette.paper, palette.ink]), palette.accent, spot.x, spot.y);
      this.dogs.push(dog);
      this.sorted.addChild(dog);
    }
    this.distractTimer = level.distractEvery || Infinity;
  }

  private inBounds(x: number, y: number) {
    return x > MARGIN.x && x < WORLD.w - MARGIN.x && y > MARGIN.top && y < WORLD.h - MARGIN.bottom;
  }

  private blocked(x: number, y: number) {
    return this.scene.obstacles.some(o => Math.hypot(o.x - x, (o.y - y) * 2) < o.r);
  }

  /** True when a prop in front would cover someone standing here. */
  private hidden(x: number, y: number) {
    return this.scene.obstacles.some(o => o.h > 30 && o.y > y && Math.abs(o.x - x) < o.r + 4 && y > o.y - o.h);
  }

  /** Keeps several Barrys from starting next to each other. */
  private nearBarry(x: number, y: number) {
    return this.barrys.some(b => Math.hypot(b.x - x, b.y - y) < 260);
  }

  private freeSpot(mustBeVisible: boolean) {
    for (let i = 0; i < 400; i++) {
      const x = range(this.rng, MARGIN.x, WORLD.w - MARGIN.x);
      const y = range(this.rng, MARGIN.top, WORLD.h - MARGIN.bottom);
      if (!this.blocked(x, y) && this.inBounds(x, y) && !(mustBeVisible && (this.hidden(x, y) || this.nearBarry(x, y)))) return { x, y };
    }
    return { x: 500, y: 1010 };
  }

  /** People walk along the two isometric axes, and only where the way is clear. */
  private clearWalk(from: { x: number; y: number }, maxDist: number, mustBeVisible = false) {
    for (let i = 0; i < 14; i++) {
      const sx = this.rng() < 0.5 ? 1 : -1, sy = this.rng() < 0.5 ? 1 : -1;
      const dist = range(this.rng, 40, maxDist);
      const x = from.x + sx * dist, y = from.y + sy * dist / 2;
      if (!this.inBounds(x, y)) continue;
      if (mustBeVisible && this.hidden(x, y)) continue;
      let clear = true;
      for (let d = 12; d <= dist + 11 && clear; d += 12) {
        const t = Math.min(d, dist);
        clear = !this.blocked(from.x + sx * t, from.y + sy * t / 2);
      }
      if (clear) return { x, y, sx, sy };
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
    for (const p of this.people) {
      if (p.boost > 0) p.boost -= dt;
      if (p.march) {
        p.x += p.march.x * dt; p.y += p.march.y * dt;
      } else if (this.found.has(p)) {
        // A found Barry stays where he was spotted.
      } else if (p.wait > 0) {
        p.wait -= dt;
        if (p.wait <= 0) this.chooseTarget(p);
      } else {
        const dx = p.tx - p.x, dy = p.ty - p.y;
        const left = Math.abs(dx);
        const step = p.speed * (p.boost > 0 ? 3.4 : 1) * dt;
        if (left <= step) {
          p.position.set(p.tx, p.ty);
          p.setWalking(false);
          p.wait = p.boost > 0 ? 0.01 : range(this.rng, 0.6, 5);
          if (p.boost <= 0 && this.rng() < (p.role === 'barry' ? 0.8 : 0.4)) p.face(this.rng() < 0.5 ? 1 : -1, false);
        } else {
          p.x += Math.sign(dx) * step;
          p.y += dy / left * step;
        }
      }
      p.zIndex = p.y;
      p.animate(dt);
    }
    this.updateDucks(dt);
    for (const dog of this.dogs) dog.update(dt, () => this.clearWalk(dog, 380));
    this.updateDistractions(dt);
  }

  private addDuck() {
    const g = new Graphics();
    g.ellipse(0, 0, 8, 4.5).fill(this.palette.paper);
    g.circle(6, -6, 3.8).fill(this.palette.paper);
    g.poly([9, -7, 13.5, -5.5, 9, -4.5]).fill(this.palette.accent);
    this.scene.ground.addChild(g);
    this.ducks.push({ g, angle: this.rng() * 6.3, r: range(this.rng, 45, 125), speed: range(this.rng, 0.08, 0.2) * pick(this.rng, [-1, 1]) });
  }

  private updateDucks(dt: number) {
    for (const d of this.ducks) {
      d.angle += d.speed * dt;
      const { x, y } = this.scene.pond;
      d.g.position.set(x + Math.cos(d.angle) * d.r, y + Math.sin(d.angle) * d.r / 2);
      d.g.scale.x = Math.sin(d.angle) * d.speed > 0 ? -1 : 1;
    }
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
    else this.startBand();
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
    for (let i = 0; i < 18; i++) {
      const p = new Person(this.atlas, bandLook(this.rng, this.palette), 'band');
      const back = Math.floor(i / 2) * 30, side = i % 2 ? 11 : -11;
      p.position.set(from[0] - dir.x * back + side, from[1] - dir.y * back - side * dir.y * dir.x);
      p.march = { x: dir.x * 92, y: dir.y * 92 };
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
      const dy = Math.max(0, Math.abs(p.y - 23 - y) - 23);
      if (Math.hypot(dx, dy) > slack) continue;
      const score = Math.hypot(p.x - x, (p.y - 23 - y) * 0.6);
      if (score < bestScore) { best = p; bestScore = score; }
    }
    return best;
  }
}
