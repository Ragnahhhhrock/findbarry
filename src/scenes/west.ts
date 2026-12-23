import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, clearLane, column, corner, hats, Kit, lane, Parade, rightPanel, type SceneDef, tile } from './kit';
import { grazer } from './creatures';

const STREET = { x: 500, y: 960 };

export const west: SceneDef = {
  name: 'The Wild West',
  palette: {
    ...PICNIC, ground: 0xe9bb8a, groundAlt: 0xe1b07d, path: 0xf2cfa3, stone: 0xd99a72, wood: 0xa66b4b, accent: 0xc9503a,
    leaf: [0x6f9a68, 0x82ab74, 0x5c8659], clothes: [0xc9503a, 0xf3e7d3, 0x4c5a86, 0xb98560, 0x9a6a86, 0x7a4c39],
  },
  hat: 'Yellow cowboy hat', top: 'Teal waistcoat', sound: 'moo',
  dress: (look, rng, p) => ({ ...hats('cowboy', 'cowboy', 'cowboy')(look), glasses: false, scarf: rng() > 0.7 ? p.accent : undefined }),
  build(p) {
    const kit = new Kit(p, 307);
    const { g, rng } = kit;
    kit.patches(48);
    const S = STREET;
    tile(g, S.x, S.y, 80, 1900, p.path);
    for (const s of [-24, 22]) tile(g, ...corner(S.x, S.y, s, 0), 3, 1900, shade(p.path, 0.94));

    // Mesas on the horizon.
    for (const [x, y, w, h] of [[80, 60, 170, 120], [420, 20, 130, 90], [800, 50, 210, 140], [-420, 90, 200, 130], [1300, 90, 230, 130], [1760, 140, 150, 100], [-860, 160, 170, 110]]) kit.sit(new Graphics().poly([-w, 0, -w * 0.78, -h, w * 0.7, -h, w, 0]).fill(p.stone).poly([w * 0.2, -h, w * 0.7, -h, w, 0, w * 0.36, 0]).fill(shade(p.stone, 0.85)).poly([-w * 0.85, -h * 0.66, w * 0.76, -h * 0.66, w * 0.82, -h * 0.5, -w * 0.89, -h * 0.5]).fill(shade(p.stone, 1.1)), x, y);

    // Shops with tall false fronts, facing the street from the far side.
    const paint = [p.accent, p.paper, 0x8fa3b8, p.clothes[4], 0xd8a066, p.wood];
    const shop = (v: number, i: number, kind = '') => kit.box(...corner(S.x, S.y, -210, v), 50, 48, 128, q => {
      const wall = paint[(i + 12) % 6];
      block(q, 0, 0, 48, 46, 66, shade(wall, 0.95));
      const front = (from: number, to: number, z1: number, z2: number, c: number) => rightPanel(q, 50, from, to, z1, z2, c);
      block(q, ...corner(0, 0, 48, 0), 3, 48, 98, wall);
      front(-20, 20, 98, 112, wall); front(-48, 48, 92, 97, p.paper);
      front(-38, 38, 70, 86, p.wood); if (!kind) for (let k = 0; k < 5; k++) front(-28 + k * 12, -21 + k * 12, 75, 81, p.paper);
      front(-12, 12, 0, 36, p.ink); front(-12, -1, 9, 28, p.wood); front(1, 12, 9, 28, p.wood);
      for (const s of [-40, 20]) front(s, s + 20, 14, 36, 0xffe0a6);
      const a = corner(0, -46, 50, 48), b = corner(0, -46, 50, -48), c = corner(0, -40, 78, -48), d = corner(0, -40, 78, 48);
      q.poly([...a, ...b, ...c, ...d]).fill(shade(p.accent, 0.85));
      for (const s of [-46, 0, 46]) { const [x, y] = corner(0, 0, 76, s); q.rect(x - 1.6, y - 40, 3.2, 40).fill(p.wood); }
    });
    for (let i = -13; i <= 12; i++) shop(i * 110 + 20, i);

    // Along the near side: a corral, a water tower, wagons and a windmill.
    kit.pen(740, 1390, 78, 78, 0xdba874, p.wood);
    for (const [x, y, c] of [[700, 1380, 0x7a4c39], [770, 1360, 0xe9dccb], [750, 1425, 0x9c6240]]) { const q = grazer(c); if (rng() < 0.5) q.scale.x = -1; kit.sit(q, x, y); }
    kit.prop(880, 980, 34, 150, q => {
      for (const [a, b] of [[-24, 24], [24, 24], [24, -24]]) { const [x, y] = corner(0, 0, a, b); q.moveTo(x, y).lineTo(x * 0.75, y * 0.75 - 78).stroke({ color: p.wood, width: 5 }); }
      column(q, 0, 0, 36, 48, p.wood, 76); q.rect(-36, -92, 72, 3).rect(-36, -112, 72, 3).fill(shade(p.wood, 0.7));
      q.poly([-41, -124, 0, -156, 41, -124]).ellipse(0, -124, 41, 19).fill(p.accent).poly([0, -156, 41, -124, 6, -105]).fill(shade(p.accent, 0.82));
    }, { w: 40 });
    const sails: Graphics[] = [];
    const mill = (x: number, y: number) => {
      kit.prop(x, y, 16, 130, q => { q.poly([-16, 0, -4, -116, 4, -116, 16, 0, 11, 0, 0, -100, -11, 0]).fill(p.wood); for (const h of [28, 58, 86]) q.rect(-14 + h * 0.11, -h, 28 - h * 0.22, 3).fill(p.wood); });
      const s = new Graphics();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.poly([0, 0, Math.cos(a - 0.18) * 34, Math.sin(a - 0.18) * 34, Math.cos(a + 0.18) * 34, Math.sin(a + 0.18) * 34]).fill(i % 2 ? p.paper : p.accent); }
      s.circle(0, 0, 5).fill(p.ink);
      const holder = kit.sit(new Graphics(), x, y + 1); s.y = -118; holder.addChild(s); sails.push(s);
    };
    mill(420, 1560); mill(930, 660);
    const wagon = (x: number, y: number) => kit.prop(x, y, 36, 62, q => {
      block(q, 0, 0, 40, 17, 12, p.wood, 11);
      for (let i = 0; i < 4; i++) { const [ax, ay] = corner(0, -23, -38 + i * 19, 17), [bx, by] = corner(0, -23, -38 + i * 19, -17), [cx, cy] = corner(0, -23, -19 + i * 19, 17), [dx, dy] = corner(0, -23, -19 + i * 19, -17); q.moveTo(ax, ay).bezierCurveTo(ax, ay - 42, bx, by - 42, bx, by).lineTo(dx, dy).bezierCurveTo(dx, dy - 42, cx, cy - 42, cx, cy).fill(i % 2 ? p.paper : shade(p.paper, 0.93)); }
      const [ex, ey] = corner(0, -23, 38, 17), [fx, fy] = corner(0, -23, 38, -17); q.moveTo(ex, ey).bezierCurveTo(ex, ey - 42, fx, fy - 42, fx, fy).fill(shade(p.wood, 0.6));
      for (const u of [-24, 24]) q.ellipse(...corner(0, -8, u, 18), 9, 11).stroke({ color: p.ink, width: 3 }).circle(...corner(0, -8, u, 18), 2.6).fill(p.ink);
    });
    wagon(590, 1180); wagon(840, 1180); wagon(560, 1420);

    const cactus = (x: number, y: number) => { const s = range(rng, 0.8, 1.25), c = pick(rng, p.leaf); return kit.prop(x, y, 9 * s, 56 * s, q => { q.moveTo(0, 0).lineTo(0, -50 * s).moveTo(0, -18 * s).lineTo(-15 * s, -18 * s).lineTo(-15 * s, -36 * s).moveTo(0, -26 * s).lineTo(15 * s, -26 * s).lineTo(15 * s, -44 * s).stroke({ color: c, width: 9 * s, cap: 'round', join: 'round' }); q.moveTo(2 * s, -2).lineTo(2 * s, -50 * s).stroke({ color: shade(c, 0.86), width: 4 * s, cap: 'round' }); }); };
    const road = lane(S.x, S.y, 'v', 100), shops = (x: number, y: number) => (x - S.x) / 2 + y - S.y < -110;
    const avoid = (x: number, y: number) => road(x, y) || shops(x, y);
    kit.scatter(16, 40, cactus, avoid);
    kit.scatter(9, 34, (x, y) => kit.barrel(x, y), avoid); kit.scatter(6, 34, (x, y) => kit.crate(x, y), avoid);
    kit.scatter(9, 40, (x, y) => kit.rock(x, y, range(rng, 0.7, 1.2)), (x, y) => road(x, y) || ((x - S.x) / 2 + y - S.y < -110 && (x - S.x) / 2 + y - S.y > -340));
    kit.scatter(9, 40, cactus, (x, y) => road(x, y) || (x - S.x) / 2 + y - S.y > -340);
    kit.outskirts(240, (x, y) => (rng() < 0.7 ? cactus(x, y) : kit.rock(x, y, range(rng, 0.8, 1.6))), (x, y) => road(x, y) || y < 130 || kit.near(x, y, 40));

    const herd = new Parade(corner(S.x, S.y, 0, -1000), corner(S.x, S.y, 0, 1000), 240, 6);
    for (let i = 0; i < 16; i++) kit.props.push(herd.add(grazer([0x8a5238, 0xf0e4d2, 0x6b4636][i % 3], { horns: p.paper, patches: i % 3 === 1 ? 0x8a5238 : undefined }), i * 48 + range(rng, 0, 20), i % 2 ? 24 : -24));
    let time = 0;
    return kit.scene({
      // The covered walk in front of the shops is part of the street, but nobody goes between the shops.
      blocked: (x, y) => { const u = (x - S.x) / 2 + y - S.y; return u < -128 && u > -275; },
      update(dt) { time += dt; herd.update(dt); for (const s of sails) s.rotation = time * 1.3; },
      event(host) { herd.start(); clearLane(host, S.x, S.y, 'v', 86); },
    });
  },
};
