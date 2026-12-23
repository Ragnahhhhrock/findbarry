import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, Burst, corner, Kit, leftPanel, pyramid, rightPanel, type SceneDef, tile } from './kit';

const FRUIT = [0xd9534a, 0xf08a4b, 0x7fae5c, 0x8c6a9e];

export const market: SceneDef = {
  name: 'The street market',
  palette: { ...PICNIC, ground: 0xdccbb6, groundAlt: 0xd4c1aa, path: 0xe9dcc9, stone: 0xf0e8da },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'crash',
  dress: (look, rng, p) => rng() > 0.6 ? { ...look, balloon: null, bag: pick(rng, [p.wood, p.leaf[0], p.clothes[1]]) } : { ...look, balloon: null },
  build(p) {
    const kit = new Kit(p, 117);
    const { g, rng } = kit;
    // Cobbles, laid in rows.
    for (let i = 0; i < 420; i++) tile(g, ...corner(500, 900, Math.round(range(rng, -40, 40)) * 26, Math.round(range(rng, -40, 40)) * 18), 11, 7, rng() < 0.6 ? p.groundAlt : p.path);

    // Town houses close off the top of the square.
    const paint = [p.accent, p.paper, p.clothes[3], p.water, p.clothes[4], p.stone];
    for (let i = -15; i <= 15; i++) {
      const [x, y] = corner(500, 90, 0, i * 92), color = paint[(i + 30) % 6], tall = 104 + ((i + 30) * 37 % 3) * 20;
      kit.box(x, y, 46, 46, tall + 40, q => {
        block(q, 0, 0, 46, 46, tall, color);
        for (let h = 44; h < tall - 20; h += 34) for (const s of [-22, 22]) { rightPanel(q, 46, s - 8, s + 8, h, h + 22, p.ink); leftPanel(q, 46, s - 8, s + 8, h, h + 22, p.ink); }
        rightPanel(q, 46, -40, 14, 5, 32, p.waterLight); rightPanel(q, 46, 20, 38, 0, 32, p.wood);
        rightPanel(q, 46, -44, 18, 32, 38, shade(p.accent, 0.8));
        pyramid(q, 0, 0, 50, 38, shade(p.accent, 0.8), tall);
      });
    }

    const awnings = [p.accent, p.clothes[2], p.clothes[4], p.leaf[2], p.clothes[3]];
    let n = 0;
    // Rows of stalls with lanes between them.
    for (const row of [390, 660, 930, 1200, 1470, 1740]) for (let i = -4; i <= 4; i++) {
      const [x, y] = corner(500, row, 0, i * 118 + (row % 540 ? 40 : 0));
      if (x < 40 || x > 970 || y < 330 - 0.5 * (x - 500) || y > 1770 || rng() < 0.16) continue;
      kit.stall(x, y, awnings[n++ % 5], pick(rng, FRUIT));
    }
    kit.scatter(16, 22, (x, y) => kit.crate(x, y, pick(rng, FRUIT)), (x, y) => y < 250 - 0.5 * (x - 500));
    kit.scatter(7, 22, (x, y) => kit.barrel(x, y), (x, y) => y < 250 - 0.5 * (x - 500));
    kit.scatter(5, 30, (x, y) => kit.lamp(x, y), (x, y) => y < 250 - 0.5 * (x - 500));

    const cart = (x: number, y: number) => {
      kit.prop(x, y, 30, 46, q => {
        block(q, 0, 0, 30, 17, 10, p.wood, 14);
        for (let i = 0; i < 12; i++) q.circle(...corner(0, -28 - (i > 7 ? 6 : 0), -22 + (i % 4) * 14, i > 7 ? 0 : i < 4 ? -8 : 8), 6).fill(FRUIT[i % 3]);
        for (const u of [-16, 16]) q.ellipse(...corner(0, -10, u, 18), 9, 11).fill(p.ink).ellipse(...corner(0, -10, u, 18), 5, 7).fill(p.wood);
      });
      return [x, y] as const;
    };
    const carts = [cart(290, 850), cart(720, 1090), cart(480, 1590)];
    const wall = (x: number, y: number) => y < 420 - 0.5 * (x - 500) && y > -200 - 0.5 * (x - 500);
    kit.outskirts(260, (x, y) => (rng() < 0.5 ? kit.stall(x, y, pick(rng, awnings), pick(rng, FRUIT)) : kit.crate(x, y, pick(rng, FRUIT))), (x, y) => wall(x, y) || kit.near(x, y, 40));

    const spill = new Burst();
    let turn = 0;
    return kit.scene({
      blocked: (x, y) => y < 175 - 0.5 * (x - 500),
      update(dt) { spill.update(dt); },
      event(host) {
        const [x, y] = carts[turn++ % carts.length];
        spill.throw(host, 60, i => new Graphics().circle(0, 0, 6).fill(FRUIT[i % 3]).ellipse(-2, -2, 2, 1.4).fill({ color: 0xffffff, alpha: 0.5 }), x, y - 26, { spread: 270, up: 330, drop: [-60, 150], life: [4, 6.5] });
        for (const person of host.people) if (Math.hypot(person.x - x, (person.y - y) * 2) < 210) host.dash(person, person.x < x ? -1 : 1, person.y < y ? -1 : 1, 90);
      },
    });
  },
};
