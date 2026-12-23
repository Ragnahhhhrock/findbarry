import { Container, Graphics } from 'pixi.js';
import type { Atlas } from './atlas';
import type { Level } from './levels';
import { type Palette, shade } from './palettes';
import { buildPark, type Scene, WORLD } from './park';
import { barryLook, fakeLook, type Look, lookalikeLook, Person, randomLook, type Role } from './person';
import { pick, range, type Rng } from './rng';

const MARGIN = { x: 34, top: 80, bottom: 26 };

/** Everything that lives in the scene: the park, its crowd, the ducks and the birds. */
export class World extends Container {
  readonly people: Person[] = [];
  readonly barry: Person;
  onFlock: () => void = () => {};
  private scene: Scene;
  private sorted = new Container({ sortableChildren: true });
  private sky = new Container();
  private ducks: { g: Graphics; angle: number; r: number; speed: number }[] = [];
  private flock: { g: Graphics; phase: number }[] = [];
  private flockTimer: number;

  constructor(atlas: Atlas, private palette: Palette, private level: Level, private rng: Rng) {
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
    const crowd = level.people - level.lookalikes - level.fakes - 1;
    for (let i = 0; i < crowd; i++) spawn(randomLook(rng, palette), 'crowd');
    for (let i = 0; i < level.lookalikes; i++) spawn(lookalikeLook(rng, palette), 'lookalike');
    for (let i = 0; i < level.fakes; i++) spawn(fakeLook(rng, palette), 'fake');
    this.barry = spawn(barryLook(palette), 'barry');

    for (let i = 0; i < 5; i++) this.addDuck();
    this.flockTimer = level.flockEvery || Infinity;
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

  private freeSpot(mustBeVisible: boolean) {
    for (let i = 0; i < 400; i++) {
      const x = range(this.rng, MARGIN.x, WORLD.w - MARGIN.x);
      const y = range(this.rng, MARGIN.top, WORLD.h - MARGIN.bottom);
      if (!this.blocked(x, y) && this.inBounds(x, y) && !(mustBeVisible && this.hidden(x, y))) return { x, y };
    }
    return { x: 500, y: 1010 };
  }

  /** People walk along the two isometric axes, and only where the way is clear. */
  private chooseTarget(p: Person) {
    for (let i = 0; i < 14; i++) {
      const sx = this.rng() < 0.5 ? 1 : -1, sy = this.rng() < 0.5 ? 1 : -1;
      const dist = range(this.rng, 40, p.boost > 0 ? 420 : 240);
      const x = p.x + sx * dist, y = p.y + sy * dist / 2;
      if (!this.inBounds(x, y)) continue;
      if (p === this.barry && this.hidden(x, y)) continue;
      let clear = true;
      for (let d = 12; d <= dist + 11 && clear; d += 12) {
        const t = Math.min(d, dist);
        clear = !this.blocked(p.x + sx * t, p.y + sy * t / 2);
      }
      if (!clear) continue;
      p.tx = x; p.ty = y;
      p.face(sx, sy < 0);
      p.setWalking(true);
      return;
    }
    p.wait = 0.4;
  }

  update(dt: number) {
    for (const p of this.people) {
      if (p.boost > 0) p.boost -= dt;
      if (p.wait > 0) {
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
          if (p.boost <= 0 && this.rng() < (p === this.barry ? 0.8 : 0.4)) p.face(this.rng() < 0.5 ? 1 : -1, false);
        } else {
          p.x += Math.sign(dx) * step;
          p.y += dy / left * step;
        }
      }
      p.zIndex = p.y;
      p.animate(dt);
    }
    this.updateDucks(dt);
    this.updateFlock(dt);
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

  private updateFlock(dt: number) {
    this.flockTimer -= dt;
    if (this.flockTimer <= 0) {
      this.flockTimer = this.level.flockEvery;
      this.launchFlock();
    }
    this.flock = this.flock.filter(b => {
      b.phase += dt * 11;
      b.g.x += 330 * dt; b.g.y -= 165 * dt;
      b.g.scale.y = 0.55 + 0.45 * Math.abs(Math.sin(b.phase));
      if (b.g.x < WORLD.w + 300) return true;
      b.g.destroy();
      return false;
    });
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
    if (this.level.barryRuns) { this.barry.boost = 4.5; this.barry.wait = 0.01; }
    this.onFlock();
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
