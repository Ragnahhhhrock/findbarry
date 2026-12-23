import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, column, corner, hats, Kit, lane, leftPanel, Parade, type SceneDef, tile } from './kit';
import { grazer, sheep } from './creatures';

const LISTS = { x: 500, y: 960, long: 330, half: 74 };

export const castle: SceneDef = {
  name: 'The castle fair',
  palette: {
    ...PICNIC, ground: 0xaecb8b, groundAlt: 0xa3c180, path: 0xe5d3ad, stone: 0xcfd0d6, wood: 0xa9764f, accent: 0xc9473f,
    clothes: [0xc9473f, 0xf0e8d8, 0x4a5a9a, 0xb98560, 0x8a5c96, 0x7d6a52],
  },
  hat: 'Yellow hood', top: 'Teal tabard', sound: 'cheer',
  dress: look => ({ ...hats('hood', 'hood', 'hood')(look), sash: true, glasses: false }),
  build(p) {
    const kit = new Kit(p, 277);
    const { g, rng } = kit;
    kit.patches(46);
    const L = LISTS;

    // The castle fills the top.
    g.poly([...corner(500, 250, -1900, 60), ...corner(500, 250, 1900, 60), ...corner(500, 250, 1900, 104), ...corner(500, 250, -1900, 104)]).fill(p.water);
    const wall = (u: number) => kit.box(...corner(500, 230, u, 0), 34, 18, 96, q => {
      block(q, 0, 0, 34, 16, 76, p.stone); for (const s of [-24, 0, 24]) block(q, ...corner(0, 0, s, 0), 8, 16, 13, p.stone, 76);
      leftPanel(q, 16, -16, -6, 22, 27, shade(p.stone, 0.82)); leftPanel(q, 16, 8, 20, 46, 51, shade(p.stone, 0.82)); leftPanel(q, 16, -26, -16, 56, 61, shade(p.stone, 0.82));
    });
    const tower = (u: number, h: number, r: number, color: number) => kit.prop(...corner(500, 230, u, 0), r, h, q => {
      column(q, 0, 0, r, h, p.stone); column(q, 0, 0, r + 6, 14, shade(p.stone, 1.06), h - 4);
      q.poly([-r - 8, -h - 10, 0, -h - 10 - r * 2, r + 8, -h - 10]).ellipse(0, -h - 10, r + 8, (r + 8) / 2).fill(color).poly([0, -h - 10 - r * 2, r + 8, -h - 10, 3, -h - 10 + (r + 8) / 2]).fill(shade(color, 0.8));
      q.rect(-1.4, -h - 40 - r * 2, 2.8, 32).fill(p.ink).poly([1.4, -h - 40 - r * 2, 24, -h - 33 - r * 2, 1.4, -h - 25 - r * 2]).fill(p.accent);
      for (const [x, y] of [[-r * 0.4, h * 0.65], [r * 0.3, h * 0.42]]) q.roundRect(x - 4, -y, 8, 18, 4).fill(p.ink);
    });
    for (let i = -26; i <= 26; i++) if (Math.abs(i) > 1) wall(i * 68);
    for (const [u, h, r, c] of [[-960, 150, 40, p.clothes[2]], [-420, 170, 44, p.accent], [420, 170, 44, p.accent], [960, 150, 40, p.clothes[2]], [-1500, 150, 40, p.accent], [1500, 150, 40, p.accent]] as const) tower(u, h, r, c);
    kit.box(500, 226, 98, 26, 150, q => { // gatehouse
      block(q, 0, 0, 98, 26, 128, shade(p.stone, 1.04)); for (let s = -88; s <= 88; s += 22) block(q, ...corner(0, 0, s, 0), 7, 26, 14, p.stone, 128);
      leftPanel(q, 26, -30, 30, 0, 74, 0x4a3b48); for (let s = -24; s <= 24; s += 12) leftPanel(q, 26, s - 1.5, s + 1.5, 14, 74, p.wood); for (const z of [26, 44, 62]) leftPanel(q, 26, -30, 30, z, z + 3, p.wood);
      for (const [s, c] of [[-66, p.accent], [66, p.clothes[2]]]) { leftPanel(q, 26, s - 13, s + 13, 38, 104, c); leftPanel(q, 26, s - 4, s + 4, 60, 88, p.paper); }
    });
    const bridge = corner(500, 230, 0, 82); tile(g, ...bridge, 30, 66, p.wood); for (let i = -5; i <= 5; i++) tile(g, ...corner(...bridge, 0, i * 12), 30, 1.2, shade(p.wood, 0.8));
    tile(g, ...corner(500, 230, 0, 1000), 28, 860, p.path);

    // The lists, with a rail down the middle and a stand on the far side.
    const inYard = (x: number, y: number, extra = 0) => lane(L.x, L.y, 'u', L.half + extra)(x, y) && Math.abs((x - L.x) / 2 + y - L.y) < L.long + 60 + extra;
    tile(g, L.x, L.y, L.long + 66, L.half + 6, p.wood); tile(g, L.x, L.y, L.long + 60, L.half, 0xdcc08c);
    for (let i = 0; i < 60; i++) g.ellipse(...corner(L.x, L.y, range(rng, -340, 340), range(rng, -60, 60)), 7, 3.5).fill(0xd2b47d);
    for (let i = -5; i <= 5; i++) kit.sit((() => { const q = new Graphics(); block(q, 0, 0, 24, 2, 16, i % 2 ? p.accent : p.paper, 3); return q; })(), ...corner(L.x, L.y, i * 48, 0));
    const knight = (coat: number, top: number, trim: number, dir: 1 | -1, v: number) => {
      const ride = new Parade(corner(L.x, L.y, -dir * L.long, v), corner(L.x, L.y, dir * L.long, v), 180, 9);
      const q = grazer(coat, { rider: { top, trim, lance: p.paper } }); q.scale.set(1.2);
      kit.props.push(ride.add(q, 0));
      const wait = grazer(coat, { rider: { top, trim } }); wait.scale.x = dir;
      kit.sit(wait, ...corner(L.x, L.y, -dir * L.long, v), 1.2);
      return { ride, wait };
    };
    const knights = [knight(0x6b4a3c, p.clothes[2], p.paper, 1, -34), knight(0xe9e2d6, p.accent, p.ink, -1, 34)];
    for (let i = -3; i <= 3; i++) kit.box(...corner(L.x, L.y, i * 74, -L.half - 40), 37, 22, 84, q => {
      block(q, 0, 0, 37, 22, 10, p.wood); block(q, ...corner(0, 0, 0, -8), 37, 13, 10, p.wood, 10);
      for (let s = -28; s <= 28; s += 14) { const [x, y] = corner(0, -16, s, 0); q.roundRect(x - 5, y - 15, 10, 15, 4).fill(pick(rng, p.clothes)).circle(x, y - 19, 5.4).fill(pick(rng, [0xf3cdaa, 0xe0a97c, 0xb97a50])); }
      for (const [a, b] of [[-35, 20], [35, 20]]) { const [x, y] = corner(0, 0, a, b); q.rect(x - 1.5, y - 62, 3, 62).fill(p.wood); }
      block(q, 0, 0, 39, 24, 5, i % 2 ? p.accent : p.clothes[2], 62);
    });

    const pavilion = (x: number, y: number, color: number) => kit.prop(x, y, 38, 104, q => {
      for (let i = 0; i < 6; i++) { const x1 = -36 + i * 12, dip = (v: number) => Math.sqrt(1 - (v / 36) ** 2) * 18; q.poly([x1, -46 + dip(x1), x1 + 12, -46 + dip(x1 + 12), x1 + 12, dip(x1 + 12), x1, dip(x1)]).fill(i % 2 ? p.paper : color); }
      for (let i = 0; i < 6; i++) { const x1 = -42 + i * 14, dip = (v: number) => Math.sqrt(Math.max(0, 1 - (v / 42) ** 2)) * 20; q.poly([0, -98, x1, -44 + dip(x1), x1 + 14, -44 + dip(x1 + 14)]).fill(i % 2 ? shade(color, 1.05) : shade(p.paper, 0.94)); }
      q.poly([-7, 18, 0, -26, 8, 18]).fill(p.ink).rect(-1.2, -122, 2.4, 26).fill(p.ink).poly([1, -122, 20, -116, 1, -110]).fill(color);
    });
    for (const [x, y, c] of [[150, 560, 0], [800, 640, 2], [130, 1270, 4], [330, 1420, 2], [700, 1490, 0], [880, 1360, 4], [490, 1640, 0]] as const) pavilion(x, y, p.clothes[c]);
    kit.pen(210, 1610, 56, 56, 0xa3bd7c, p.wood);
    for (const [x, y] of [[180, 1610], [215, 1590], [240, 1625], [205, 1640]]) kit.sit(sheep(), x, y);

    const avoid = (x: number, y: number) => inYard(x, y, 90) || y < 420 + 0.5 * (x - 500) || Math.abs(y - 230 + 0.5 * (x - 500)) < 50;
    const target = (x: number, y: number) => kit.prop(x, y, 16, 42, q => { q.moveTo(-14, 2).lineTo(0, -34).lineTo(14, 2).stroke({ color: p.wood, width: 3 }); for (const [r, c] of [[16, p.paper], [11, p.accent], [6, p.paper], [2.6, p.accent]]) q.circle(0, -25, r).fill(c); });
    kit.scatter(5, 60, (x, y) => kit.stall(x, y, pick(rng, [p.accent, p.clothes[2], p.clothes[4]]), pick(rng, [p.accent, p.wood])), avoid);
    kit.scatter(4, 40, target, avoid);
    kit.scatter(8, 34, (x, y) => kit.barrel(x, y), avoid);
    kit.scatter(8, 34, (x, y) => kit.flag(x, y, pick(rng, [p.accent, p.clothes[2], p.clothes[4]])), avoid);
    const tree = (x: number, y: number) => kit.cubeTree(x, y, range(rng, 0.8, 1.15), pick(rng, p.leaf));
    kit.scatter(11, 44, tree, avoid);
    kit.outskirts(330, tree, (x, y) => (y < 390 + 0.5 * (x - 500) && y > 110 + 0.5 * (x - 500)) || kit.near(x, y, 30));

    return kit.scene({
      blocked: (x, y) => inYard(x, y, 16) || (y < 352 + 0.5 * (x - 500) && Math.abs(y - 230 + 0.5 * (x - 500)) > 22) || y < 290 + 0.5 * (x - 500),
      update(dt) { for (const { ride, wait } of knights) { ride.update(dt); wait.visible = !ride.running; } },
      event(host) {
        for (const { ride } of knights) ride.start();
        for (const person of host.people) if (inYard(person.x, person.y, 170)) person.cheer = range(host.rng, 2, 4);
      },
    });
  },
};
