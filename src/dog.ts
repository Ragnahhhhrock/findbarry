import { Container, Graphics } from 'pixi.js';
import { shade } from './palettes';

interface Walk { x: number; y: number; sx: number; sy: number }

/** A loose dog that dashes about, pauses, then dashes again. */
export class Dog extends Container {
  private goal: Walk | null = null;
  private wait = 1;
  private stuck = 0;
  private phase = 0;
  private legs: Graphics[] = [];
  private bodyParts = new Container();

  constructor(coat: number, collar: number, x: number, y: number) {
    super();
    this.position.set(x, y);
    this.addChild(new Graphics().ellipse(0, 0, 12, 4).fill({ color: 0x141432, alpha: 0.17 }));
    for (const lx of [-8, -4, 4, 8]) {
      const leg = new Graphics().roundRect(lx - 1.4, -7, 2.8, 7.4, 1.2).fill(shade(coat, 0.82));
      this.legs.push(leg);
      this.addChild(leg);
    }
    this.bodyParts.addChild(new Graphics()
      .poly([-9, -13, -15, -20, -12.5, -20.5, -7, -14]).fill(coat)
      .roundRect(-11, -15, 21, 9.5, 4).fill(coat)
      .rect(6, -17, 4, 8).fill(collar)
      .roundRect(6, -23, 9, 9, 3.5).fill(coat)
      .roundRect(12, -19, 6.5, 4.6, 2).fill(shade(coat, 0.88))
      .poly([6, -22, 10, -23, 7, -15]).fill(shade(coat, 0.7))
      .circle(18, -18.4, 1.2).fill(0x2d3142));
    this.addChild(this.bodyParts);
  }

  update(dt: number, nextWalk: () => Walk | null, walk: (dx: number, dy: number, step: number) => number) {
    this.zIndex = this.y;
    if (!this.goal) {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.goal = nextWalk();
      if (!this.goal) { this.wait = 0.4; return; }
      this.scale.x = this.goal.sx;
    }
    const dx = this.goal.x - this.x, dy = (this.goal.y - this.y) * 2, left = Math.hypot(dx, dy);
    const step = 175 * dt;
    this.phase += dt * 20;
    this.legs.forEach((leg, i) => { leg.y = -Math.max(0, Math.sin(this.phase + i * 1.6)) * 3; });
    this.bodyParts.y = -Math.abs(Math.sin(this.phase / 2)) * 2;
    this.stuck = left > step && walk(dx / left, dy / left, step) < step * 0.3 ? this.stuck + dt : 0;
    if (left <= step || this.stuck > 0.3) {
      this.stuck = 0;
      this.goal = null;
      this.wait = Math.random() < 0.6 ? 0.05 : 1.6;
    }
  }
}
