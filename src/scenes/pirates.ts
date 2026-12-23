import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, Burst, corner, gable, hats, Kit, leftPanel, rightPanel, scare, type SceneDef, tile } from './kit';
import { hull } from './ships';

const QUAY = { x: 500, y: 1330 };

export const pirates: SceneDef = {
  name: 'The pirate port',
  palette: {
    ...PICNIC, ground: 0xf0c79a, groundAlt: 0xe9bc8c, path: 0xd9a478, water: 0x6d8fb8, waterLight: 0xf0b6a0, stone: 0xe6cdb8, wood: 0x96604a, accent: 0xd2553f,
    leaf: [0x5f9470, 0x74a67c, 0x4d8064], clothes: [0xd2553f, 0xf6ecdc, 0x44527e, 0xb98560, 0x84608f, 0x7c4a3c],
  },
  hat: 'Yellow bandana', top: 'Teal coat', sound: 'boom',
  dress: look => ({ ...hats('bandana', 'bandana', 'bandana')(look), sash: true, glasses: false }),
  build(p) {
    const kit = new Kit(p, 291);
    const { g, rng } = kit;
    kit.patches(44);
    tile(g, ...corner(QUAY.x, QUAY.y, 0, -62), 3000, 62, p.path);
    for (let u = -1900; u < 1900; u += 26) tile(g, ...corner(QUAY.x, QUAY.y, u, -62), 1.3, 62, shade(p.path, 0.9));
    const wet = kit.sea(QUAY.x, QUAY.y, 'v');
    tile(g, ...corner(QUAY.x, QUAY.y, 0, -4), 3000, 8, shade(p.path, 0.75));

    const paint = [p.paper, 0xe8a88f, 0x9fb6cf, 0xf3d7b0, p.accent];
    const house = (x: number, y: number, i: number, tall = 66) => kit.box(x, y, 42, 40, tall + 44, q => {
      const wall = paint[i % 5];
      block(q, 0, 0, 40, 38, tall, wall);
      for (const s of [-26, 12]) { leftPanel(q, 38, s, s + 15, tall - 26, tall - 8, p.ink); leftPanel(q, 38, s - 4, s, tall - 27, tall - 7, p.wood); leftPanel(q, 38, s + 15, s + 19, tall - 27, tall - 7, p.wood); rightPanel(q, 40, s, s + 15, tall - 26, tall - 8, p.ink); }
      leftPanel(q, 38, -10, 8, 0, 30, p.wood); rightPanel(q, 40, -24, 10, 8, 26, 0xffd9a0);
      gable(q, 46, 44, tall - 3, 44, shade(p.accent, 0.82 + (i % 3) * 0.08), wall);
    });
    for (let i = -14; i <= 14; i++) house(...corner(500, 110, i * 96, 0), i + 30);
    for (const [x, y, i] of [[130, 530, 0], [330, 640, 1], [560, 560, 2], [780, 700, 3], [930, 960, 4], [170, 860, 2]] as const) house(x, y, i, 46);

    kit.box(520, 850, 58, 54, 110, q => {
      block(q, 0, 0, 56, 52, 56, shade(p.wood, 1.15));
      for (const s of [-44, -16, 26]) leftPanel(q, 52, s, s + 18, 22, 42, 0xffd9a0); leftPanel(q, 52, 6, 22, 0, 36, p.ink);
      for (const s of [-36, 10]) rightPanel(q, 56, s, s + 22, 20, 42, 0xffd9a0);
      gable(q, 62, 58, 52, 54, p.clothes[5], p.wood);
      const [sx, sy] = corner(0, 0, -52, 60); q.rect(sx, sy - 74, 3, 22).fill(p.ink).roundRect(sx - 18, sy - 56, 38, 24, 3).fill(p.ink).circle(sx + 1, sy - 46, 6).fill(p.paper).rect(sx - 3, sy - 41, 8, 4).fill(p.paper);
    });

    // The ship is tied up along the quay.
    const ship = new Container(), body = new Graphics();
    const at = hull(body, 230, 62, 62, p.wood, shade(p.wood, 1.35), 'u');
    for (let i = 0; i < 7; i++) { const [x, y] = at(-108 + i * 36, 62, 34); body.poly([x - 8, y - 12, x + 8, y - 4, x + 8, y + 10, x - 8, y + 2]).fill(p.ink).circle(x - 1, y + 1, 4.4).fill(0x6a6f8e); }
    for (let i = 0; i < 12; i++) body.circle(...at(-140 + i * 25, 62, 56), 3).fill(0xffd9a0);
    const [cx, cy] = at(-168, 0, 62); block(body, cx, cy, 34, 40, 34, p.wood); block(body, cx, cy, 37, 43, 5, p.accent, 34); for (const s of [-24, 0, 24]) body.roundRect(cx - 34 + s * 0.9 + 6, cy + 4 + s * 0.45, 12, 14, 3).fill(0xffd9a0);
    for (const [a, tall, w] of [[-84, 230, 58], [30, 270, 70], [136, 210, 50]]) {
      const [x, y] = at(a, 0, 62);
      body.rect(x - 4, y - tall, 8, tall).fill(shade(p.wood, 0.72));
      const s = (b: number, h: number): [number, number] => at(a + 6, b, 62 + h);
      for (const [lo, hi, k] of [[tall * 0.3, tall * 0.58, 1], [tall * 0.62, tall * 0.88, 0.74]]) body.poly([...s(-w * k, hi), ...s(w * k, hi), ...s(w * k * 1.12, lo), ...s(-w * k * 1.12, lo)]).fill(p.paper).poly([...s(0, hi), ...s(w * k, hi), ...s(w * k * 1.12, lo), ...s(0, lo)]).fill(shade(p.paper, 0.93));
      if (a === 30) { const [m, n] = s(0, tall * 0.44); body.circle(m, n - 4, 11).fill(p.ink).rect(m - 6, n + 4, 12, 7).fill(p.ink).circle(m - 4, n - 4, 3).circle(m + 4, n - 4, 3).fill(p.paper); }
      body.poly([x + 3, y - tall, x + 36, y - tall + 6, x + 3, y - tall + 18]).fill(p.ink);
    }
    const [nx, ny] = at(228, 0, 62); body.moveTo(nx - 8, ny).lineTo(nx + 62, ny + 4).stroke({ color: shade(p.wood, 0.72), width: 6, cap: 'round' });
    ship.addChild(body);
    const berth = corner(QUAY.x, QUAY.y, 40, 96);
    kit.sit(ship, ...berth);
    kit.obstacles.push({ x: berth[0], y: berth[1], r: 1, h: 220, w: 190 }); // the sails hide part of the quay
    const boat = (u: number, v: number) => { const q = new Graphics(); hull(q, 40, 13, 11, p.accent, p.wood, 'u'); return kit.sit(q, ...corner(QUAY.x, QUAY.y, u, v)); };
    const boats = [boat(-330, 60), boat(-280, 170), boat(380, 90), boat(180, 330), boat(-60, 280)];

    const cannon = (x: number, y: number) => kit.prop(x, y, 17, 26, q => {
      block(q, 0, 0, 13, 9, 8, p.wood, 3); const [ax, ay] = corner(0, -15, 4, -12), [bx, by] = corner(0, -18, -3, 20);
      q.moveTo(ax, ay).lineTo(bx, by).stroke({ color: p.ink, width: 11, cap: 'round' }).circle(bx, by, 3.4).fill(0x6a6f8e); q.circle(-7, 2, 5).circle(8, 3, 5).fill(shade(p.wood, 0.6));
    });
    const guns: [number, number][] = [corner(QUAY.x, QUAY.y, -300, -34), corner(QUAY.x, QUAY.y, -230, -34), corner(QUAY.x, QUAY.y, 290, -34)];
    for (const [x, y] of guns) cannon(x, y);

    const avoid = (x: number, y: number) => wet(x, y) || wet(x - 30, y + 15) || y < 300 + 0.5 * (x - 500);
    const chest = (x: number, y: number) => kit.prop(x, y, 14, 24, q => { block(q, 0, 0, 13, 9, 10, p.wood); block(q, 0, 0, 13, 9, 6, shade(p.wood, 0.8), 10); leftPanel(q, 9, -2, 3, 6, 14, 0xe6a75a); });
    kit.scatter(12, 34, (x, y) => kit.barrel(x, y), avoid); kit.scatter(10, 34, (x, y) => kit.crate(x, y, pick(rng, [0xf08a4b, undefined])), avoid);
    kit.scatter(4, 40, chest, avoid); kit.scatter(9, 40, (x, y) => kit.palm(x, y, range(rng, 0.85, 1.15)), avoid);
    kit.scatter(4, 60, (x, y) => kit.stall(x, y, pick(rng, [p.accent, p.clothes[2]]), 0xf08a4b), avoid);
    kit.outskirts(150, (x, y) => (rng() < 0.6 ? kit.palm(x, y, range(rng, 0.9, 1.3)) : kit.barrel(x, y)), (x, y) => wet(x, y) || (y < 260 + 0.5 * (x - 500) && y > 20 + 0.5 * (x - 500)) || kit.near(x, y, 30));

    const smoke = new Burst(), shots: { q: Graphics; x: number; y: number; t: number }[] = [];
    let time = 0;
    return kit.scene({
      blocked: (x, y) => wet(x, y) || y < 190 + 0.5 * (x - 500),
      update(dt, host) {
        time += dt;
        ship.y = berth[1] + Math.sin(time * 1.1) * 3; ship.rotation = Math.sin(time * 0.8) * 0.008;
        boats.forEach((b, i) => { b.pivot.y = Math.sin(time * 1.5 + i) * 2.4; });
        smoke.update(dt);
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i]; s.t += dt;
          s.q.position.set(s.x - s.t * 330, s.y + s.t * 165 - Math.sin(Math.min(1, s.t / 1.2) * Math.PI) * 120);
          if (s.t < 1.2) continue;
          smoke.throw(host, 16, () => new Graphics().circle(0, 0, range(rng, 3, 6)).fill(p.paper), s.q.x, s.q.y, { spread: 60, up: 260, drop: [0, 20], life: [0.8, 1.5] });
          s.q.destroy(); shots.splice(i, 1);
        }
      },
      event(host) {
        for (const [x, y] of guns) {
          const [mx, my] = [x - 24, y - 8];
          smoke.throw(host, 22, () => new Graphics().circle(0, 0, range(rng, 8, 20)).fill({ color: p.paper, alpha: 0.8 }), mx, my - 10, { spread: 120, up: 110, drop: [-50, 10], life: [1.4, 3] });
          const q = new Graphics().circle(0, 0, 6).fill(p.ink); q.position.set(mx, my); host.sky.addChild(q); shots.push({ q, x: mx, y: my, t: 0 });
          scare(host, x, y, 210, 100);
        }
      },
    });
  },
};
