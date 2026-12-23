import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, column, corner, Kit, leftPanel, rightPanel, type SceneDef, tile } from './kit';

const FLOAT = 7;

export const moon: SceneDef = {
  name: 'The moon base',
  palette: {
    ...PICNIC, ground: 0xb3b1c9, groundAlt: 0xa9a7c1, path: 0xc6c4d8, stone: 0xe6e5ef, wood: 0x8d8bab, accent: 0xec7a5c, leaf: [0x67b08a, 0x7dc09b, 0x559a78],
    clothes: [0xf4f2f7, 0xf4f2f7, 0xec7a5c, 0x5a6399, 0xe9a5b4, 0x9a82c0],
  },
  hat: 'Yellow helmet', top: 'Teal spacesuit', sound: 'float',
  // Everyone needs a helmet up here, so the colour is the only clue.
  dress: look => ({ ...look, hat: 'dome', dress: false, legs: look.top, glasses: false, bag: look.bag ?? 0x7c7a9c, balloon: null, hair: look.hair === 'puff' || look.hair === 'bun' ? 'short' : look.hair }),
  build(p) {
    const kit = new Kit(p, 373);
    const { g, rng } = kit;
    kit.patches(40);
    const crater = (x: number, y: number, r: number) => { g.ellipse(x, y, r, r / 2).fill(shade(p.ground, 1.1)).ellipse(x, y + r * 0.04, r * 0.86, r * 0.42).fill(shade(p.ground, 0.8)).ellipse(x, y + r * 0.1, r * 0.76, r * 0.34).fill(shade(p.ground, 0.9)); };
    for (let i = 0; i < 70; i++) crater(range(rng, -900, 1900), range(rng, 210, 2300), range(rng, 12, 54));
    // Space, stars and the Earth above the horizon.
    g.moveTo(-3000, 130).lineTo(-3000, -2000).lineTo(4000, -2000).lineTo(4000, 130);
    for (let i = 24; i >= -24; i--) g.lineTo(500 + i * 90, 140 + Math.sin(i * 1.9) * 14 + Math.cos(i * 0.7) * 10);
    g.fill(0x2b2a52);
    for (let i = 0; i < 190; i++) g.circle(range(rng, -1100, 2100), range(rng, -900, 100), range(rng, 1, 2.8)); g.fill(p.paper);
    g.circle(790, 10, 62).fill(0x6fb3d6).poly([752, -20, 790, -42, 806, -14, 780, 4, 760, 2]).poly([800, 14, 834, 6, 838, 34, 812, 50]).poly([748, 24, 774, 24, 770, 44, 756, 40]).fill(0x7dc09b).ellipse(778, -34, 22, 5).ellipse(816, 0, 20, 4.4).fill(p.paper);

    const roads: [number, number, number, number][] = [[500, 700, 1900, 22], [500, 1300, 22, 1900], [500, 1300, 1900, 22]];
    for (const [x, y, a, b] of roads) tile(g, x, y, a, b, p.path);

    const dome = (x: number, y: number, r: number, inside: 'garden' | 'rooms') => kit.prop(x, y, r, r * 1.15, q => {
      column(q, 0, 0, r + 6, 12, p.stone);
      q.ellipse(0, -12, r, r / 2).fill(inside === 'garden' ? 0x9cc99a : 0xf0d9b8);
      if (inside === 'garden') for (const [a, b, s] of [[-0.4, -0.1, 1], [0.05, -0.22, 1.2], [0.42, -0.05, 0.9], [-0.12, 0.16, 0.9], [0.28, 0.2, 0.8]]) block(q, a * r, b * r - 12, 9 * s * r / 70, 9 * s * r / 70, 30 * s * r / 70, p.leaf[s > 1 ? 1 : 0]);
      else { block(q, -r * 0.3, -14, r * 0.16, r * 0.16, r * 0.4, p.accent); block(q, r * 0.25, -20, r * 0.2, r * 0.16, r * 0.28, p.clothes[3]); block(q, 0, 0, r * 0.14, r * 0.14, r * 0.2, p.paper); }
      q.moveTo(-r, -12).bezierCurveTo(-r, -r * 1.36, r, -r * 1.36, r, -12).bezierCurveTo(r * 0.9, r * 0.5 - 8, -r * 0.9, r * 0.5 - 8, -r, -12).fill({ color: 0xbfe0f2, alpha: 0.42 });
      for (const k of [-0.5, 0, 0.5]) q.moveTo(k * r * 1.5, r * 0.42 * (1 - Math.abs(k) * 0.5) - 10).quadraticCurveTo(k * r * 1.5, -r * 0.8, 0, -r * 0.99).stroke({ color: p.paper, width: 2.4, alpha: 0.8 });
      q.ellipse(-r * 0.42, -r * 0.66, r * 0.16, r * 0.09).fill({ color: 0xffffff, alpha: 0.8 });
      const [dx, dy] = corner(0, 0, 0, r * 0.74); block(q, dx, dy, 15, 13, 28, p.stone);
      const l = corner(dx, dy, -9, 13), f = corner(dx, dy, 9, 13); q.poly([...l, ...f, f[0], f[1] - 22, l[0], l[1] - 22]).fill(p.accent);
    });
    dome(200, 430, 104, 'garden'); dome(690, 440, 92, 'rooms'); dome(870, 1010, 88, 'garden'); dome(170, 1000, 84, 'rooms'); dome(480, 1590, 92, 'garden');

    // A lander, rovers, panels and dishes.
    kit.prop(500, 940, 48, 140, q => {
      for (const [a, b] of [[-44, 0], [44, 0], [0, 44], [0, -44]]) { const [x, y] = corner(0, 0, a, b); q.moveTo(x * 0.4, y * 0.4 - 40).lineTo(x, y).stroke({ color: p.ink, width: 4 }).ellipse(x, y, 9, 4.5).fill(p.stone); }
      block(q, 0, 0, 27, 27, 30, 0xf0a868, 24); block(q, 0, 0, 20, 20, 34, p.paper, 54); block(q, 0, 0, 13, 13, 10, p.stone, 88); leftPanel(q, 20, -11, 3, 66, 80, p.ink); rightPanel(q, 20, -9, 7, 66, 80, p.ink); leftPanel(q, 27, -10, 10, 26, 48, shade(0xf0a868, 0.7));
      q.rect(-1.4, -128, 2.8, 30).fill(p.ink).circle(0, -130, 4).fill(p.accent);
    }, { w: 40 });
    const rover = (x: number, y: number) => kit.prop(x, y, 32, 46, q => { block(q, 0, 0, 30, 15, 9, p.stone, 9); block(q, ...corner(0, 0, 12, 0), 8, 12, 14, p.accent, 18); block(q, ...corner(0, 0, -15, 0), 10, 12, 8, p.clothes[3], 18); for (const u of [-22, 0, 22]) q.ellipse(...corner(0, -7, u, 16), 7, 8.6).fill(p.ink).ellipse(...corner(0, -7, u, 16), 3, 3.6).fill(p.stone); const [x1, y1] = corner(0, 0, -20, -8); q.rect(x1, y1 - 46, 2, 28).fill(p.ink).circle(x1 + 1, y1 - 47, 3).fill(p.accent); });
    rover(320, 760); rover(720, 720); rover(720, 1400); rover(250, 1480);
    const panels = (x: number, y: number) => kit.box(x, y, 28, 18, 34, q => { q.rect(-2, -20, 4, 20).fill(p.ink); const at = (a: number, b: number, h: number): [number, number] => { const [m, n] = corner(0, 0, a, b); return [m, n - h]; }; q.poly([...at(-28, 16, 8), ...at(28, 16, 8), ...at(28, -12, 34), ...at(-28, -12, 34)]).fill(p.clothes[3]); for (let i = 1; i < 4; i++) q.moveTo(...at(-28 + i * 14, 16, 8)).lineTo(...at(-28 + i * 14, -12, 34)); q.moveTo(...at(-28, 2, 21)).lineTo(...at(28, 2, 21)).stroke({ color: 0x8fb8e0, width: 1.6 }); });
    for (const [x, y] of [[880, 640], [930, 700], [90, 700], [60, 1240], [900, 1250], [950, 1310], [820, 1610], [880, 1660], [150, 1660], [210, 1710]]) panels(x, y);
    const dish = (x: number, y: number) => kit.prop(x, y, 18, 74, q => { q.poly([-12, 0, -3, -40, 3, -40, 12, 0]).fill(p.stone).ellipse(-4, -54, 25, 20).fill(p.stone).ellipse(-9, -56, 18, 15).fill(shade(p.stone, 0.82)).moveTo(-9, -56).lineTo(-28, -68).stroke({ color: p.ink, width: 2.4 }).circle(-29, -69, 3.4).fill(p.accent); });
    for (const [x, y] of [[440, 330], [640, 1160], [370, 1220], [930, 420], [660, 1700]]) dish(x, y);
    const flag = (x: number, y: number) => kit.prop(x, y, 5, 56, q => { q.rect(-1.3, -56, 2.6, 56).fill(p.ink).rect(1.3, -56, 27, 17).fill(pick(rng, [p.accent, p.clothes[3], p.clothes[5]])).circle(14, -47.5, 4.6).fill(p.paper); });
    const crate = (x: number, y: number) => kit.prop(x, y, 14, 24, q => { block(q, 0, 0, 12, 12, 17, p.stone); leftPanel(q, 12, -12, 12, 6, 10, p.accent); rightPanel(q, 12, -12, 12, 6, 10, shade(p.accent, 0.85)); });
    const road = (x: number, y: number) => Math.abs(y - 700 - (x - 500) / 2) < 50 || Math.abs(Math.abs(y - 1300) - Math.abs(x - 500) / 2) < 50 || y < 230;
    kit.scatter(6, 40, flag, road); kit.scatter(11, 34, crate, road); kit.scatter(16, 36, (x, y) => kit.rock(x, y, range(rng, 0.7, 1.4), 0xa3a1bd), road);
    kit.outskirts(170, (x, y) => (rng() < 0.7 ? kit.rock(x, y, range(rng, 0.8, 1.9), 0xa3a1bd) : crate(x, y)), (x, y) => y < 190 || road(x, y));

    let out = Infinity;
    return kit.scene({
      blocked: (_x, y) => y < 185,
      update(dt, host) {
        if (out > FLOAT + 1) return;
        out += dt;
        const rise = out < FLOAT ? Math.sin(Math.PI * out / FLOAT) : 0;
        host.people.forEach((person, i) => { person.lift = rise * (34 + (i % 7) * 7 + Math.sin(out * 2 + i) * 5); person.rotation = rise * Math.sin(out * 1.1 + i * 1.7) * 0.3; });
      },
      event() { out = 0; },
    });
  },
};
