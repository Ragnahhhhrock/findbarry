import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { clearLane, corner, hats, Kit, lane, Parade, type SceneDef, tile } from './kit';
import { mammoth } from './creatures';

const RUN = { x: 500, y: 1010 };

export const stoneage: SceneDef = {
  name: 'The Stone Age',
  palette: {
    ...PICNIC, ground: 0xe3b48c, groundAlt: 0xdba87e, path: 0xecc7a2, stone: 0xb9a6a0, wood: 0x96674c, accent: 0xd8653f,
    leaf: [0x8c9c62, 0x9fac70, 0x7a8b57], clothes: [0xb5673f, 0xf0e2cc, 0x6b5a6e, 0xd9a07a, 0x8c6a5a, 0x9c4f38],
  },
  hat: 'Yellow fur hat', top: 'Teal pelt', sound: 'rumble',
  dress: look => ({ ...hats('fur', 'fur', 'none')(look), dress: true, sash: true, glasses: false, bag: null }),
  build(p) {
    const kit = new Kit(p, 233);
    const { g, rng } = kit;
    kit.patches(50);
    tile(g, RUN.x, RUN.y, 1900, 70, p.path);
    for (let i = 0; i < 40; i++) g.ellipse(...corner(RUN.x, RUN.y, range(rng, -1500, 1500), pick(rng, [-26, 26]) + range(rng, -10, 10)), 9, 5).fill(shade(p.path, 0.9));

    // The cave, in a cliff across the top.
    const cliff = new Graphics();
    for (let i = -22; i <= 22; i++) {
      const x = 500 + i * 62, y = 210 + Math.sin(i * 1.7) * 16, h = 120 + ((i * 7919) % 5 + 5) % 5 * 16;
      cliff.poly([x - 50, y + 14, x - 44, y - h * 0.8, x - 14, y - h, x + 24, y - h * 0.9, x + 50, y - h * 0.5, x + 54, y + 12, x, y + 26]).fill(shade(p.stone, 0.78 + (i & 1) * 0.06));
      cliff.poly([x - 44, y - h * 0.8, x - 14, y - h, x + 24, y - h * 0.9, x + 6, y - h * 0.62]).fill(shade(p.stone, 1.04));
    }
    cliff.poly([330, 236, 342, 150, 400, 96, 500, 84, 590, 104, 640, 160, 652, 238, 500, 252]).fill(0x4a3b48);
    cliff.poly([420, 240, 440, 170, 500, 144, 556, 172, 572, 240, 500, 250]).fill(0xe08a4f).poly([462, 240, 476, 200, 500, 180, 524, 202, 534, 240, 500, 246]).fill(0xffd9a0);
    kit.sit(cliff, 0, 0).zIndex = 200;
    kit.obstacles.push({ x: 500, y: 180, r: 60, h: 0 });

    // Paintings on standing stones.
    const slab = (x: number, y: number, kind: number) => kit.prop(x, y, 26, 88, q => {
      q.poly([-28, 4, -25, -72, -6, -88, 20, -80, 27, 0, 6, 11]).fill(shade(p.stone, 0.88)).poly([20, -80, 27, 0, 6, 11, 8, -74]).fill(shade(p.stone, 0.72));
      const ink = 0x9c4f38;
      if (kind % 2) q.ellipse(-9, -46, 10, 6).fill(ink).circle(1, -52, 4).fill(ink).rect(-17, -43, 2.6, 11).rect(-11, -42, 2.6, 11).rect(-4, -43, 2.6, 11).fill(ink);
      else q.circle(-10, -60, 4).fill(ink).rect(-11.4, -57, 3, 15).fill(ink).moveTo(-18, -50).lineTo(-2, -55).moveTo(-10, -43).lineTo(-16, -32).moveTo(-10, -43).lineTo(-4, -32).stroke({ color: ink, width: 2.6 });
    });
    for (const [x, y, k] of [[150, 420, 0], [860, 520, 1], [90, 1240, 1], [900, 1500, 0], [480, 1690, 1]]) slab(x, y, k);

    const hut = (x: number, y: number, s = 1) => kit.prop(x, y, 42 * s, 86 * s, q => {
      const hide = pick(rng, [0xc58a5e, 0xb5764f, 0xd19c6e]);
      for (const [a, b] of [[-11, -92], [2, -96], [12, -90]]) q.moveTo(0, -66 * s).lineTo(a * s, b * s).stroke({ color: p.wood, width: 3.4 * s });
      q.moveTo(-44 * s, 4 * s).quadraticCurveTo(-34 * s, -56 * s, 0, -78 * s).quadraticCurveTo(34 * s, -56 * s, 44 * s, 4 * s).quadraticCurveTo(0, 28 * s, -44 * s, 4 * s).fill(hide);
      q.moveTo(8 * s, 16 * s).quadraticCurveTo(22 * s, -40 * s, 0, -78 * s).quadraticCurveTo(34 * s, -56 * s, 44 * s, 4 * s).quadraticCurveTo(30 * s, 13 * s, 8 * s, 16 * s).fill(shade(hide, 0.82));
      q.poly([-22, 15, -13, -34, -3, 17].map(n => n * s)).fill(0x4a3b48);
      for (const [cx, cy] of [[-26, -18], [17, -26], [27, -4]]) q.ellipse(cx * s, cy * s, 6 * s, 4 * s).fill(shade(hide, 0.68));
      q.moveTo(-30 * s, 8 * s).quadraticCurveTo(-44 * s, -30 * s, -16 * s, -44 * s).stroke({ color: p.paper, width: 4.4 * s, cap: 'round' });
    });
    for (const [x, y] of [[250, 610], [420, 520], [700, 660], [150, 830], [860, 830], [300, 1360], [620, 1330], [820, 1290], [180, 1560], [700, 1610]]) hut(x, y, range(rng, 0.9, 1.15));
    for (const [x, y] of [[500, 720], [480, 1460], [330, 370]]) kit.campfire(x, y);

    const bones = (x: number, y: number) => kit.prop(x, y, 20, 40, q => { for (let i = 0; i < 4; i++) q.moveTo(-18 + i * 11, 4 - i).quadraticCurveTo(-30 + i * 11, -34 + i * 3, -8 + i * 11, -38 + i * 4).stroke({ color: p.paper, width: 4, cap: 'round' }); });
    const rack = (x: number, y: number) => kit.prop(x, y, 20, 44, q => { q.moveTo(-22, 0).lineTo(-16, -42).moveTo(22, 0).lineTo(16, -42).moveTo(-20, -38).lineTo(20, -38).stroke({ color: p.wood, width: 3 }); for (const dx of [-11, 0, 11]) q.ellipse(dx, -27, 4, 10).fill(p.accent); });
    const bush = (x: number, y: number) => kit.prop(x, y, 14, 26, q => { q.circle(-8, -9, 10).circle(8, -9, 11).circle(0, -17, 11).fill(pick(rng, p.leaf)); for (const [a, b] of [[-7, -12], [6, -8], [1, -20]]) q.circle(a, b, 2.6).fill(p.accent); });
    const path = lane(RUN.x, RUN.y, 'u', 110), avoid = (x: number, y: number) => path(x, y) || y < 300;
    kit.scatter(4, 40, bones, avoid); kit.scatter(4, 40, rack, avoid);
    kit.scatter(14, 34, bush, avoid);
    kit.scatter(12, 34, (x, y) => kit.rock(x, y, range(rng, 0.8, 1.5)), avoid);
    kit.outskirts(300, (x, y) => (rng() < 0.4 ? kit.rock(x, y, range(rng, 0.9, 1.8)) : bush(x, y)), (x, y) => path(x, y) || (y > 40 && y < 250));

    const herd = new Parade(corner(RUN.x, RUN.y, -1000, 0), corner(RUN.x, RUN.y, 1000, 0), 210, 6);
    for (let i = 0; i < 6; i++) { const q = mammoth(); q.scale.set(i % 3 === 2 ? 0.7 : 1.05); kit.props.push(herd.add(q, i * 120, i % 2 ? 22 : -22)); }
    return kit.scene({
      blocked: (_x, y) => y < 262,
      update(dt) { herd.update(dt); },
      event(host) { herd.start(); clearLane(host, RUN.x, RUN.y, 'u', 100); },
    });
  },
};
