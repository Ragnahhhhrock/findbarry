import type { Container } from 'pixi.js';
import { WORLD } from './scenes/kit';

const HUD_TOP = 64;
const TAP_SLOP = 9;

/** Pan, pinch, wheel and tap handling for the scene. */
export class Camera {
  x = WORLD.w / 2;
  y = WORLD.h / 2;
  scale = 1;
  enabled = false;
  target: Container | null = null;
  onTap: (x: number, y: number) => void = () => {};
  private vw = 1;
  private vh = 1;
  private min = 1;
  private max = 2.4;
  private pointers = new Map<number, { x: number; y: number }>();
  private travelled = 0;
  private pinched = false;
  private goal: { x: number; y: number; scale: number } | null = null;

  constructor(el: HTMLElement) {
    el.addEventListener('pointerdown', e => {
      if (!this.enabled) return;
      el.setPointerCapture(e.pointerId);
      if (this.pointers.size === 0) { this.travelled = 0; this.pinched = false; }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size > 1) this.pinched = true;
    });
    el.addEventListener('pointermove', e => {
      const p = this.pointers.get(e.pointerId);
      if (!p || !this.enabled) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (this.pointers.size === 1) {
        this.travelled += Math.hypot(dx, dy);
        p.x = e.clientX; p.y = e.clientY;
        if (this.travelled > TAP_SLOP) { this.x -= dx / this.scale; this.y -= dy / this.scale; }
      } else {
        const other = [...this.pointers].find(([id]) => id !== e.pointerId)![1];
        const before = Math.hypot(p.x - other.x, p.y - other.y);
        const midBefore = { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 };
        p.x = e.clientX; p.y = e.clientY;
        const after = Math.hypot(p.x - other.x, p.y - other.y);
        const mid = { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 };
        this.x -= (mid.x - midBefore.x) / this.scale;
        this.y -= (mid.y - midBefore.y) / this.scale;
        if (before > 0) this.zoomAt(mid.x, mid.y, after / before);
      }
      this.clamp();
    });
    const end = (e: PointerEvent) => {
      if (!this.pointers.delete(e.pointerId)) return;
      const isTap = e.type === 'pointerup' && this.pointers.size === 0 && !this.pinched && this.travelled <= TAP_SLOP;
      if (isTap && this.enabled) { const w = this.toWorld(e.clientX, e.clientY); this.onTap(w.x, w.y); }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => {
      e.preventDefault();
      if (!this.enabled) return;
      this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
      this.clamp();
    }, { passive: false });
  }

  resize(w: number, h: number) {
    if (w === this.vw && h === this.vh) return;
    const wasFit = this.scale <= this.min * 1.01;
    this.vw = w; this.vh = h;
    this.min = Math.min(w / WORLD.w, (h - HUD_TOP) / WORLD.h);
    this.max = Math.max(2.4, this.min * 4);
    if (wasFit) this.fit();
    this.clamp();
  }

  release() { this.pointers.clear(); }

  fit() { this.goal = null; this.scale = this.min; this.x = WORLD.w / 2; this.y = WORLD.h / 2; this.clamp(); }

  flyTo(x: number, y: number, scale: number) { this.goal = { x, y, scale }; }

  /** A slow loop over the scene, for the menu. */
  wander(time: number) {
    this.goal = null;
    this.scale = this.min * 1.7;
    this.x = WORLD.w / 2 + Math.sin(time * 0.09) * WORLD.w * 0.22;
    this.y = WORLD.h / 2 + Math.cos(time * 0.065) * WORLD.h * 0.2;
    this.clamp();
  }

  zoomBy(f: number) { this.zoomAt(this.vw / 2, (this.vh + HUD_TOP) / 2, f); this.clamp(); }

  toWorld(sx: number, sy: number) {
    return { x: this.x + (sx - this.vw / 2) / this.scale, y: this.y + (sy - (this.vh + HUD_TOP) / 2) / this.scale };
  }

  private zoomAt(sx: number, sy: number, f: number) {
    const before = this.toWorld(sx, sy);
    this.scale = Math.max(this.min, Math.min(this.max, this.scale * f));
    const after = this.toWorld(sx, sy);
    this.x += before.x - after.x;
    this.y += before.y - after.y;
  }

  private clamp() {
    // Overscroll lets people pull the far corner out from under the zoom buttons.
    const axis = (v: number, size: number, view: number, overscroll: number) => {
      const half = view / this.scale / 2;
      return half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half + overscroll / this.scale, v));
    };
    this.x = axis(this.x, WORLD.w, this.vw, 64);
    this.y = axis(this.y, WORLD.h, this.vh - HUD_TOP, 40);
  }

  update(dt: number) {
    if (this.goal) {
      const k = 1 - Math.exp(-dt * 5);
      this.x += (this.goal.x - this.x) * k;
      this.y += (this.goal.y - this.y) * k;
      this.scale += (this.goal.scale - this.scale) * k;
    }
    if (!this.target) return;
    this.target.scale.set(this.scale);
    this.target.position.set(this.vw / 2 - this.x * this.scale, (this.vh + HUD_TOP) / 2 - this.y * this.scale);
  }
}
