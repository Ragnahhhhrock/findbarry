import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, Burst, column, corner, Kit, leftPanel, rightPanel, type SceneDef, tile } from './kit';

export const supermarket: SceneDef = {
  name: 'The supermarket',
  palette: { ...PICNIC, ground: 0xe4e7e6, groundAlt: 0xd9dedd, path: 0xf3f4f1, stone: 0xf6f4ee },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'crash',
  dress: (look, rng, p) => ({ ...look, balloon: null, bag: rng() > 0.6 ? pick(rng, p.clothes) : look.bag }),
  build(p) {
    const kit = new Kit(p, 131);
    const { g, rng } = kit;
    for (let i = -22; i < 22; i++) for (let j = -22; j < 22; j++) if ((i + j) % 2 === 0) tile(g, ...corner(500, 900, i * 40, j * 40), 20, 20, p.groundAlt);
    const goods = [p.accent, p.clothes[2], p.clothes[3], p.clothes[4], 0x7fae5c, 0xf08a4b, p.waterLight];

    // Aisles of shelves, in short square pieces so people sort properly around them.
    const shelf = (x: number, y: number, end: number) => kit.box(x, y, 20, 15, 52, q => {
      block(q, 0, 0, 20, 15, 50, p.stone);
      for (const h of [4, 20, 36]) for (let i = 0; i < 4; i++) leftPanel(q, 15, -19 + i * 10, -11 + i * 10, h, h + range(rng, 8, 12), pick(rng, goods));
      if (end) for (const h of [4, 20, 36]) for (let i = 0; i < 3; i++) rightPanel(q, 20, -14 + i * 10, -6 + i * 10, h, h + 11, goods[end % goods.length]);
    });
    let n = 0;
    for (const row of [420, 590, 760, 930, 1100]) for (const [from, to] of [[-10, -2], [2, 10]]) for (let i = from; i < to; i++) {
      const [x, y] = corner(500, row, i * 40, 0);
      if (x > -40 && x < 1040) shelf(x, y, i === to - 1 ? ++n : 0);
    }
    // Banners over the aisles.
    for (const [i, row] of [420, 590, 760, 930, 1100].entries()) kit.prop(...corner(500, row + 6, 0, 0), 5, 100, q => {
      q.rect(-1.4, -88, 2.8, 88).fill(p.ink).circle(0, -98, 17).fill(goods[i]).circle(0, -98, 12).fill(p.paper);
      for (let k = 0; k <= i; k++) q.rect(-i * 2 - 1 + k * 4, -104, 2.4, 12).fill(p.ink);
    });

    const freezer = (x: number, y: number) => kit.box(x, y, 24, 18, 22, q => { block(q, 0, 0, 24, 18, 20, p.clothes[2]); tile(q, 0, -20, 20, 14, p.waterLight); tile(q, -4, -21, 3, 14, p.paper); });
    for (let i = 0; i < 6; i++) freezer(...corner(250, 1330, i * 48, 0));
    const fruit = (x: number, y: number) => kit.box(x, y, 26, 26, 30, q => {
      block(q, 0, 0, 26, 26, 14, p.wood);
      for (let i = 0; i < 25; i++) q.circle(...corner(0, -17, -20 + (i % 5) * 10, -20 + Math.floor(i / 5) * 10), 5.4).fill([p.accent, 0x7fae5c, 0xf08a4b][(Math.floor(i / 5) / 2 | 0) % 3]);
    });
    for (const [x, y] of [[620, 250], [740, 310], [860, 370], [120, 250], [240, 190], [390, 250]]) fruit(x, y);

    // Checkouts along the bottom.
    const till = (x: number, y: number, i: number) => {
      for (const v of [-24, 0, 24]) kit.box(...corner(x, y, 0, v), 13, 12, 22, q => { block(q, 0, 0, 13, 12, 19, p.stone); tile(q, 0, -19, 8, 12, v === 24 ? p.accent : p.ink); });
      kit.prop(...corner(x, y, -14, -34), 6, 74, q => { q.rect(-1.4, -62, 2.8, 62).fill(p.ink); block(q, 0, 0, 9, 9, 14, i % 3 ? p.accent : p.clothes[2], 58); });
    };
    for (let i = 0; i < 9; i++) { const [x, y] = corner(500, 1580, (i - 4) * 92, 0); if (x > 10 && x < 990 && y < 1740) till(x, y, i); }

    const trolley = (x: number, y: number) => kit.prop(x, y, 14, 28, q => {
      const c = 0x8d93a8, [a, b, d, e] = [corner(0, -12, -12, 8), corner(0, -12, 12, 8), corner(0, -12, 12, -8), corner(0, -12, -12, -8)];
      q.circle(a[0], a[1] + 11, 2).circle(b[0], b[1] + 11, 2).circle(d[0], d[1] + 11, 2).fill(p.ink);
      q.poly([...a, ...b, ...d, ...e]).fill(shade(c, 0.8));
      q.poly([a[0], a[1], b[0], b[1], b[0] + 2, b[1] - 13, a[0] - 2, a[1] - 13]).poly([b[0], b[1], d[0], d[1], d[0] + 2, d[1] - 13, b[0] + 2, b[1] - 13]).fill({ color: c, alpha: 0.75 });
      q.circle(-3, -20, 5).fill(pick(rng, goods)).circle(6, -18, 5).fill(pick(rng, goods));
      q.moveTo(a[0] - 2, a[1] - 13).lineTo(a[0] - 8, a[1] - 20).stroke({ color: p.accent, width: 3 });
    });
    const tins = (x: number, y: number) => kit.prop(x, y, 26, 64, q => {
      for (let layer = 0; layer < 4; layer++) for (let i = 0; i < 4 - layer; i++) for (let j = 0; j < 4 - layer; j++) {
        const o = (3 - layer) * 6.5, [cx, cy] = corner(0, 0, i * 13 - o, j * 13 - o);
        column(q, cx, cy, 6, 13, (layer + i + j) % 2 ? p.accent : p.clothes[2], layer * 13);
      }
    });
    const stacks: [number, number][] = [[500, 1250], [150, 1480], [820, 1330]];
    for (const [x, y] of stacks) tins(x, y);
    kit.scatter(18, 26, trolley);
    kit.outskirts(210, (x, y) => (rng() < 0.6 ? fruit(x, y) : trolley(x, y)), (x, y) => kit.near(x, y, 30));

    const tumble = new Burst();
    let turn = 0;
    return kit.scene({
      update(dt) { tumble.update(dt); },
      event(host) {
        const [x, y] = stacks[turn++ % stacks.length];
        tumble.throw(host, 60, i => new Graphics().roundRect(-5, -7, 10, 14, 2).fill(i % 2 ? p.accent : p.clothes[2]).rect(-5, -3, 10, 6).fill(p.paper), x, y - 40, { spread: 280, up: 300, drop: [-20, 170], life: [4, 6.5] });
        for (const person of host.people) if (Math.hypot(person.x - x, (person.y - y) * 2) < 230) host.dash(person, person.x < x ? -1 : 1, person.y < y ? -1 : 1, 80);
      },
    });
  },
};
