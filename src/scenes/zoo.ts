import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, corner, Kit, Parade, type SceneDef, tile } from './kit';
import { elephant, flamingo, giraffe, lion, monkey, penguin } from './creatures';

export const zoo: SceneDef = {
  name: 'The zoo',
  palette: { ...PICNIC, ground: 0xb9d08f, groundAlt: 0xaec683, path: 0xf0e2c4, leaf: [0x6fa35f, 0x86b56b, 0x578f5c] },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'chime',
  dress: (look, rng, p) => rng() > 0.86 ? { ...look, bag: null, balloon: p.accent } : look,
  build(p) {
    const kit = new Kit(p, 104);
    const { g, rng } = kit;
    kit.patches(46);
    for (const y of [330, 1500]) tile(g, 500, y, 1900, 34, p.path);
    tile(g, 500, 900, 44, 1900, p.path);
    g.ellipse(500, 900, 120, 60).fill(p.path);

    const sway: { q: Graphics; phase: number }[] = [];
    const live = (q: Graphics, x: number, y: number, s = 1) => { q.scale.x = rng() < 0.5 ? 1 : -1; sway.push({ q: kit.sit(q, x, y, s), phase: rng() * 6 }); };
    kit.pen(220, 620, 92, 92, 0xd9c08a, p.wood);
    live(elephant(), 170, 615, 1.15); live(elephant(0x8d93a8), 270, 660, 0.85);
    kit.pen(790, 640, 88, 88, 0xc9d494, p.wood);
    live(giraffe(), 745, 640, 1.05); live(giraffe(), 830, 665, 0.9);
    kit.pen(210, 1190, 84, 84, 0xe2c795, p.wood);
    kit.sit(new Graphics().poly([-40, 6, -30, -14, -6, -22, 22, -14, 36, 4, 10, 14]).fill(shade(p.stone, 0.88)), 180, 1170);
    live(lion(), 240, 1210, 1.05); live(lion(), 180, 1155, 0.95);
    kit.pen(800, 1170, 92, 92, p.stone, p.clothes[2]);
    tile(g, ...corner(800, 1170, 26, 0), 56, 80, p.water); tile(g, ...corner(800, 1170, 40, 20), 5, 26, p.waterLight);
    for (const [x, y] of [[715, 1150], [745, 1125], [760, 1170], [740, 1195], [790, 1110], [775, 1140]]) live(penguin(), x, y);
    kit.pen(500, 1330, 66, 66, 0xa8d3d8, p.wood);
    for (const [x, y] of [[455, 1325], [490, 1300], [520, 1345], [545, 1320], [500, 1365]]) live(flamingo(), x, y);
    kit.pen(560, 540, 58, 58, 0xb7c98a, p.wood);
    kit.sit(new Graphics().rect(-4, -70, 8, 72).fill(p.wood).moveTo(0, -56).lineTo(34, -70).moveTo(0, -36).lineTo(-32, -52).stroke({ color: p.wood, width: 5 }).circle(0, -76, 18).fill(p.leaf[0]), 560, 530);
    live(monkey(), 535, 555); live(monkey(), 590, 560); live(monkey(), 565, 580);

    // Entrance arch at the top.
    kit.prop(500, 190, 12, 120, q => {
      const [ax, ay] = corner(0, 0, -76, 0), [bx, by] = corner(0, 0, 76, 0);
      for (const [x, y] of [[ax, ay], [bx, by]]) { block(q, x, y, 12, 12, 90, p.stone); block(q, x, y, 15, 15, 8, p.accent, 90); }
      q.poly([ax, ay - 112, bx, by - 112, bx, by - 76, ax, ay - 76]).fill(p.leaf[2]);
      for (let i = 0; i < 7; i++) q.circle(...corner(0, -94, -48 + i * 16, 0), 5).fill(i % 2 ? p.paper : p.accent);
    }, { a: 80, b: 10 });
    kit.stall(300, 850, p.accent, p.clothes[3]); kit.stall(670, 890, p.clothes[2], p.accent);
    for (const [x, y] of [[90, 860], [900, 900], [380, 1080], [640, 1010], [330, 330], [700, 1480], [160, 1530]]) kit.bench(x, y);
    const sign = (x: number, y: number) => kit.prop(x, y, 6, 50, q => { q.rect(-2, -46, 4, 46).fill(p.wood); for (const [h, d] of [[44, 1], [31, -1]]) q.poly([-14 * d, -h, 10 * d, -h, 18 * d, -h + 5, 10 * d, -h + 10, -14 * d, -h + 10]).fill(h > 40 ? p.accent : p.leaf[2]); });
    for (const [x, y] of [[420, 870], [590, 960], [80, 420], [880, 1390]]) sign(x, y);

    const onPath = (x: number, y: number) => [330, 1500].some(c => Math.abs(y - c - 0.5 * (x - 500)) < 56) || Math.abs(y - 900 + 0.5 * (x - 500)) < 66 || Math.hypot(x - 500, (y - 900) * 2) < 170;
    const tree = (x: number, y: number) => kit.cubeTree(x, y, range(rng, 0.8, 1.2), pick(rng, p.leaf));
    kit.scatter(30, 50, tree, onPath);
    kit.outskirts(430, tree, onPath);

    const escape = new Parade([-80, 1190], [1080, 610], 105);
    for (let i = 0; i < 14; i++) kit.props.push(escape.add(penguin(), i * 24 + range(rng, 0, 8), i % 2 ? 12 : -12));
    let time = 0;
    return kit.scene({
      hazards: () => escape.hazards(42),
      update(dt) {
        time += dt;
        escape.update(dt);
        for (const { q, phase } of sway) q.skew.x = Math.sin(time * 1.2 + phase) * 0.03;
      },
      event() { escape.start(); },
    });
  },
};
