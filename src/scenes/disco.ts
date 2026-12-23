import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, column, corner, hats, Kit, leftPanel, onTile, rightPanel, type SceneDef, tile } from './kit';

const RINK = { x: 500, y: 900, half: 262 };
const NEON = [0xf08aa8, 0x8fc4f0, 0xf3b27a, 0xb79af0, 0xf6e4d0];

export const disco: SceneDef = {
  name: 'The roller disco',
  palette: {
    ...PICNIC, ground: 0x5a4a7e, groundAlt: 0x524375, path: 0x7a66a3, stone: 0xb7a6d6, wood: 0x9a6678, accent: 0xf0785f,
    clothes: [0xf0785f, 0xf6ead9, 0x3f4590, 0xf2a0b8, 0xb084d6, 0xc25a4a],
  },
  hat: 'Yellow headband', top: 'Teal flares', sound: 'swing',
  // Flares match the top, so the outfit reads as one colour.
  dress: (look, rng) => ({ ...hats('headband', 'headband', 'none')(look), skates: true, bag: null, hair: look.hat === 'none' || look.hat === 'beanie' ? (rng() > 0.5 ? 'puff' : look.hair) : 'short', legs: look.dress ? look.legs : look.top }),
  build(p) {
    const kit = new Kit(p, 347);
    const { g, rng } = kit;
    // Carpet with swirls.
    for (let i = 0; i < 150; i++) { const x = range(rng, -300, 1300), y = range(rng, -100, 1900); g.moveTo(x, y).bezierCurveTo(x + 22, y - 16, x + 30, y + 16, x + 52, y).stroke({ color: pick(rng, [0x7a5fb0, 0x8a5a94, 0x4b4f9a]), width: 5, cap: 'round' }); }

    const R = RINK, tiles: { q: Graphics; i: number; j: number }[] = [];
    tile(g, R.x, R.y, R.half + 22, R.half + 22, p.ink); tile(g, R.x, R.y, R.half + 14, R.half + 14, NEON[0]);
    tile(g, R.x, R.y, R.half + 6, R.half + 6, p.ink);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      const q = new Graphics();
      tile(q, 0, 0, 27, 27, 0xffffff);
      q.position.set(...corner(R.x, R.y, (i - 4) * 58, (j - 4) * 58));
      kit.ground.addChild(q); tiles.push({ q, i, j });
    }

    const wall = (side: number) => { for (let i = 0; i < 18; i++) {
      const q = new Graphics(), pos = side < 0 ? corner(500, 60, 0, i * 92 + 46) : corner(500, 60, i * 92 + 46, 0);
      const l = side < 0 ? corner(0, 0, 0, 46) : corner(0, 0, -46, 0), r = side < 0 ? corner(0, 0, 0, -46) : corner(0, 0, 46, 0);
      const band = (h1: number, h2: number, c: number) => q.poly([l[0], l[1] - h1, r[0], r[1] - h1, r[0], r[1] - h2, l[0], l[1] - h2]).fill(c);
      band(0, 190, side < 0 ? 0x3f3668 : 0x483e75); NEON.slice(0, 4).forEach((c, k) => band(58 + k * 17, 71 + k * 17, shade(c, side < 0 ? 0.86 : 0.95)));
      if (i % 2) { const x = (l[0] + r[0]) / 2, y = (l[1] + r[1]) / 2 - 154; q.circle(x, y, 16).fill(NEON[i % 5]).circle(x, y, 9).fill(0x3f3668); }
      q.position.set(...pos); q.zIndex = -100; kit.props.push(q);
    } };
    wall(-1); wall(1);

    kit.box(500, 320, 60, 60, 74, q => { // DJ booth
      block(q, 0, 0, 60, 60, 38, 0x3f4590); block(q, 0, 0, 62, 62, 5, NEON[0], 38);
      for (let i = 0; i < 5; i++) { leftPanel(q, 60, -50 + i * 21, -34 + i * 21, 8, 30, NEON[i]); rightPanel(q, 60, -50 + i * 21, -34 + i * 21, 8, 30, shade(NEON[(i + 2) % 5], 0.9)); }
      for (const s of [-24, 24]) q.ellipse(...corner(0, -44, s, 22), 17, 8.5).fill(p.ink).ellipse(...corner(0, -44, s, 22), 5, 2.5).fill(p.accent);
    });
    const speaker = (x: number, y: number) => kit.box(x, y, 19, 19, 74, q => { block(q, 0, 0, 19, 19, 70, p.ink); for (const h of [20, 50]) { q.ellipse(...corner(0, -h, 0, 19), 9, 11).fill(0x6a6f9e).ellipse(...corner(0, -h, 0, 19), 4, 5).fill(p.ink); q.ellipse(...corner(0, -h, 19, 0), 9, 11).fill(0x595e8b).ellipse(...corner(0, -h, 19, 0), 4, 5).fill(p.ink); } });
    speaker(370, 350); speaker(630, 350); speaker(70, 610); speaker(930, 610);
    const booth = (x: number, y: number, c: number) => kit.box(x, y, 34, 30, 36, q => { block(q, ...corner(0, 0, 0, -20), 34, 8, 32, c); block(q, 0, 0, 20, 10, 18, p.paper); block(q, ...corner(0, 0, 0, 22), 34, 8, 14, c); q.ellipse(...corner(0, -20, 6, 0), 4, 2.4).fill(p.accent); });
    for (const [x, y] of [[120, 1230], [250, 1300], [380, 1365], [620, 1365], [750, 1300], [880, 1230], [140, 1480], [300, 1560], [470, 1620], [660, 1580], [840, 1490], [230, 1720], [780, 1690]]) booth(x, y, pick(rng, [p.accent, 0x6f7fd0, 0xb084d6]));
    const juke = (x: number, y: number) => kit.box(x, y, 16, 14, 56, q => { block(q, 0, 0, 16, 14, 44, p.accent); leftPanel(q, 14, -11, 11, 6, 22, p.ink); leftPanel(q, 14, -12, 12, 26, 40, NEON[4]); block(q, 0, 0, 12, 10, 8, NEON[2], 44); });
    kit.scatter(6, 40, juke, (x, y) => onTile(x, y, R.x, R.y, R.half + 60, R.half + 60) || y < 300 + Math.abs(x - 500) / 2);
    const bar = (x: number, y: number) => kit.prop(x, y, 9, 24, q => { column(q, 0, 0, 4, 16, p.paper); q.ellipse(0, -18, 11, 5.4).fill(NEON[0]); });
    kit.scatter(15, 26, bar, (x, y) => onTile(x, y, R.x, R.y, R.half + 40, R.half + 40) || y < 290 + Math.abs(x - 500) / 2);
    kit.outskirts(150, (x, y) => (rng() < 0.6 ? booth(x, y, pick(rng, [p.accent, 0x6f7fd0, 0xb084d6])) : bar(x, y)), (x, y) => y < 220 + Math.abs(x - 500) / 2 || kit.near(x, y, 50));

    const overlay = new Container(), dim = new Graphics().rect(-3000, -2000, 7000, 6000).fill(0x14102e), dots = new Container(), ball = new Graphics();
    dim.alpha = 0;
    for (let i = 0; i < 90; i++) { const q = new Graphics().ellipse(0, 0, 17, 9).fill({ color: NEON[i % 5], alpha: 0.6 }); q.position.set(Math.cos(i * 2.4) * Math.sqrt(i) * 110, Math.sin(i * 2.4) * Math.sqrt(i) * 110); dots.addChild(q); }
    const spots = new Container(); spots.scale.set(1, 0.6); spots.position.set(R.x, R.y); spots.addChild(dots);
    ball.rect(-1.2, -900, 2.4, 880).fill(p.stone).circle(0, 0, 32).fill(p.stone);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) < 3.4) ball.rect(i * 8.6 - 3.7, j * 8.6 - 3.7, 7.4, 7.4).fill([p.paper, 0xd9cdf0, NEON[1], 0xcbb8ea][(i * 3 + j * 5 + 40) % 4]);
    ball.position.set(R.x, 505);
    overlay.addChild(dim, spots, ball);
    let time = 0, mirror = Infinity, beat = -1;
    return kit.scene({
      overlay,
      blocked: (x, y) => y < 150 + Math.abs(x - 500) / 2,
      spot: r => { if (r() < 0.5) return { x: range(r, 34, 966), y: range(r, 150, 1774) }; const a = range(r, -R.half, R.half), b = range(r, -R.half, R.half), [x, y] = corner(R.x, R.y, a, b); return { x, y }; },
      update(dt) {
        time += dt; mirror += dt;
        const now = Math.floor(time * 2);
        if (now !== beat) { beat = now; for (const { q, i, j } of tiles) q.tint = shade([0xc96a92, 0x6f8fd0, 0xc98a6a, 0x8f74cc, 0x5f5aa8][(i * 2 + j * 3 + now) % 5], 0.86); }
        const on = mirror < 8 ? Math.min(1, mirror * 2, 8 - mirror) : 0;
        dim.alpha = on * 0.5; spots.alpha = 0.16 + on * 0.84; dots.rotation = time * (0.12 + on * 0.3);
        ball.scale.x = 1 + Math.sin(time * 3) * 0.015;
      },
      event(host) {
        mirror = 0;
        for (const person of host.people) if (host.rng() < 0.6) for (const run of [280, 160, 80]) if (host.dash(person, host.rng() < 0.5 ? 1 : -1, host.rng() < 0.5 ? 1 : -1, run)) break;
      },
    });
  },
};
