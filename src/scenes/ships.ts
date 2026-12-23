import type { Graphics } from 'pixi.js';
import { shade } from '../palettes';
import { corner } from './kit';

/** A pointed hull that lies along one of the walking axes. Returns where a point on it is drawn. */
export function hull(q: Graphics, long: number, wide: number, high: number, color: number, deck: number, axis: 'u' | 'v') {
  const at = (a: number, b: number, h: number): [number, number] => { const [x, y] = axis === 'u' ? corner(0, 0, a, b) : corner(0, 0, b, a); return [x, y - h]; };
  const outline: [number, number][] = [[-long, 0], [-long * 0.62, wide], [long * 0.62, wide], [long, 0], [long * 0.62, -wide], [-long * 0.62, -wide]];
  const tones = [0.88, 0.94, 0.8, 0.72];
  for (let i = 0; i < 4; i++) {
    const [a, b] = outline[i], [c, d] = outline[i + 1];
    q.poly([...at(a * 0.86, b * 0.7, 0), ...at(c * 0.86, d * 0.7, 0), ...at(c, d, high), ...at(a, b, high)]).fill(shade(color, tones[i]));
  }
  q.poly(outline.flatMap(([a, b]) => at(a, b, high))).fill(shade(color, 1.12));
  q.poly(outline.flatMap(([a, b]) => at(a * 0.93, b * 0.8, high))).fill(deck);
  return at;
}
