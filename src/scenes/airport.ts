import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, column, corner, Kit, leftPanel, onTile, rightPanel, type SceneDef, tile } from './kit';

const GLASS = 230;
const BELTS = [{ x: 250, y: 1330 }, { x: 740, y: 1240 }];
const GATE = { x: 610, y: 470 };

export const airport: SceneDef = {
  name: 'The airport',
  palette: { ...PICNIC, ground: 0xdfe3e8, groundAlt: 0xd5dae1, path: 0xeef0f3, stone: 0xf5f5f3, clothes: [0xe8705a, 0xf4f0e6, 0x4a5a86, 0xeba6a0, 0x8c6a9e, 0x6b7185] },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'chime',
  dress: (look, rng, p) => rng() > 0.45 ? { ...look, balloon: null, bag: null, suitcase: pick(rng, p.clothes) } : { ...look, balloon: null },
  build(p) {
    const kit = new Kit(p, 171);
    const { g, rng } = kit;
    for (let i = 0; i < 130; i++) tile(g, ...corner(500, 900, Math.round(range(rng, -14, 14)) * 64, Math.round(range(rng, -14, 14)) * 64), 31, 31, rng() < 0.5 ? p.groundAlt : p.path);

    // Runway and planes, seen through the glass wall at the top.
    tile(g, ...corner(500, GLASS, 0, -1000), 2600, 1000, 0x9fb7a2);
    tile(g, ...corner(500, GLASS, 0, -260), 2600, 90, 0x7d8292);
    for (let u = -1800; u < 1900; u += 110) tile(g, ...corner(500, GLASS, u, -260), 30, 3, p.paper);
    const plane = (u: number, v: number, color: number) => {
      const q = new Graphics();
      const at = (a: number, b: number, h: number): [number, number] => { const [x, y] = corner(0, 0, a, b); return [x, y - h]; };
      q.poly([...at(-10, -8, 20), ...at(30, -8, 20), ...at(-24, -120, 24), ...at(-44, -120, 24)]).fill(shade(p.stone, 0.8));
      block(q, 0, 0, 118, 15, 28, p.paper, 12);
      leftPanel(q, 15, -118, 118, 12, 19, color);
      for (let i = 0; i < 12; i++) leftPanel(q, 15, -88 + i * 15, -81 + i * 15, 25, 33, p.ink);
      rightPanel(q, 118, -11, 11, 26, 36, p.ink);
      q.poly([...at(-118, 0, 40), ...at(-84, 0, 40), ...at(-108, 0, 86), ...at(-126, 0, 86)]).fill(color);
      q.poly([...at(-10, 15, 18), ...at(30, 15, 18), ...at(-20, 116, 22), ...at(-40, 116, 22)]).fill(shade(p.stone, 0.95));
      const [x, y] = corner(500, GLASS, u, v);
      q.position.set(x, y); q.zIndex = -5000 + y;
      kit.props.push(q);
      return q;
    };
    plane(-190, -130, p.accent); plane(240, -135, p.clothes[2]); plane(-640, -135, p.clothes[4]); plane(680, -130, p.accent);
    const taxi = plane(0, -290, p.clothes[4]);
    for (let i = -17; i <= 18; i++) kit.box(...corner(500, GLASS, i * 60, 0), 30, 6, 90, q => {
      const l = corner(0, 0, -30, 0), r = corner(0, 0, 30, 0);
      q.poly([l[0], l[1], r[0], r[1], r[0], r[1] - 86, l[0], l[1] - 86]).fill({ color: p.waterLight, alpha: 0.42 });
      q.poly([l[0], l[1] - 86, r[0], r[1] - 86, r[0], r[1] - 93, l[0], l[1] - 93]).fill(p.clothes[2]);
      q.poly([l[0], l[1], r[0], r[1], r[0], r[1] - 8, l[0], l[1] - 8]).fill(p.clothes[2]);
      q.rect(l[0] - 1.6, l[1] - 88, 3.2, 88).fill(p.clothes[2]);
    });

    // Gate desk, with a queue rope.
    kit.box(GATE.x, GATE.y - 40, 24, 13, 38, q => { block(q, 0, 0, 24, 13, 26, p.clothes[2]); leftPanel(q, 13, -20, 20, 6, 20, p.paper); block(q, -4, -2, 6, 3, 12, p.ink, 26); });
    const desk = (x: number, y: number, i: number) => {
      kit.box(x, y, 24, 14, 62, q => {
        block(q, 0, 0, 24, 14, 24, p.stone); leftPanel(q, 14, -24, 24, 0, 8, i % 2 ? p.accent : p.clothes[2]);
        block(q, ...corner(0, 0, -6, -6), 7, 3, 12, p.ink, 24);
        const l = corner(0, -40, -24, -14), r = corner(0, -40, 24, -14);
        q.poly([l[0], l[1], r[0], r[1], r[0], r[1] - 17, l[0], l[1] - 17]).fill(p.ink);
        q.poly([l[0] + 6, l[1] - 3, l[0] + 22, l[1] + 5, l[0] + 22, l[1] - 4, l[0] + 6, l[1] - 12]).fill(0xfff3c9);
      });
    };
    for (let i = 0; i < 6; i++) desk(...corner(300, 700, (i - 3) * 62, 0), i);
    for (let i = 0; i < 4; i++) desk(...corner(760, 860, (i - 1) * 62, 0), i + 1);

    // Baggage belts that go round and round.
    const bags: { q: Graphics; belt: typeof BELTS[number]; at: number }[] = [];
    for (const belt of BELTS) {
      tile(g, belt.x, belt.y, 104, 58, shade(p.stone, 0.8)); tile(g, belt.x, belt.y - 5, 104, 58, p.ink);
      tile(g, belt.x, belt.y - 5, 74, 28, shade(p.stone, 0.92));
      kit.obstacles.push({ x: belt.x, y: belt.y, r: 104, a: 106, b: 60, h: 0 });
      kit.sit((() => { const q = new Graphics(); block(q, 0, 0, 40, 14, 34, p.clothes[2]); leftPanel(q, 14, -30, 30, 10, 26, 0xfff3c9); return q; })(), belt.x, belt.y - 5);
      for (let i = 0; i < 11; i++) {
        const q = new Graphics(), color = pick(rng, p.clothes);
        block(q, 0, 0, 10, 7, pick(rng, [9, 13, 16]), color);
        kit.props.push(q); bags.push({ q, belt, at: i / 11 });
      }
    }
    const around = (t: number): [number, number] => {
      const a = 89, b = 43, total = 4 * (a + b), d = t * total;
      if (d < 2 * a) return [-a + d, -b];
      if (d < 2 * a + 2 * b) return [a, -b + d - 2 * a];
      if (d < 4 * a + 2 * b) return [a - (d - 2 * a - 2 * b), b];
      return [-a, b - (d - 4 * a - 2 * b)];
    };

    const board = (x: number, y: number) => kit.prop(x, y, 14, 96, q => {
      const [ax, ay] = corner(0, 0, -40, 0), [bx, by] = corner(0, 0, 40, 0);
      q.rect(ax, ay - 90, 4, 90).rect(bx - 4, by - 90, 4, 90).fill(p.ink).poly([ax - 5, ay - 98, bx + 5, by - 98, bx + 5, by - 44, ax - 5, ay - 44]).fill(p.ink);
      for (let i = 0; i < 5; i++) { leftPanel(q, 0, -40, -28, 84 - i * 9, 89 - i * 9, 0xf3c78a); leftPanel(q, 0, -23, range(rng, 0, 18), 84 - i * 9, 89 - i * 9, p.paper); leftPanel(q, 0, 28, 40, 84 - i * 9, 89 - i * 9, i % 3 ? 0x8fd0a0 : p.accent); }
    }, { a: 44, b: 6 });
    board(470, 960); board(200, 1010); board(620, 1560);
    const seats = (x: number, y: number) => kit.box(x, y, 34, 11, 26, q => {
      block(q, 0, 0, 34, 4, 8, p.ink);
      for (const s of [-24, -8, 8, 24]) { block(q, ...corner(0, 0, s, -7), 6.6, 2, 24, p.clothes[2]); block(q, ...corner(0, 0, s, 2), 6.6, 7, 5, p.clothes[2], 8); }
    });
    const seatSpots = [[400, 330], [520, 390], [800, 530], [300, 390], [90, 1130], [470, 1420], [860, 1450], [380, 1640], [560, 1730]];
    for (const [x, y] of seatSpots) seats(x, y);
    const plant = (x: number, y: number) => kit.prop(x, y, 13, 46, q => { block(q, 0, 0, 10, 10, 13, p.paper); for (const [dx, h] of [[-9, 32], [9, 34], [0, 44]]) q.moveTo(0, -12).quadraticCurveTo(dx - 5, -h * 0.7, dx, -h - 6).quadraticCurveTo(dx + 6, -h * 0.6, 0, -12).fill(p.leaf[0]); });
    const trolley = (x: number, y: number) => kit.prop(x, y, 17, 34, q => { block(q, 0, 0, 16, 10, 3, p.ink, 4); block(q, 0, 0, 12, 8, 10, pick(rng, p.clothes), 7); block(q, -2, -1, 9, 7, 8, pick(rng, p.clothes), 17); const l = corner(0, 0, -16, 10); q.rect(l[0], l[1] - 28, 2.4, 26).fill(p.ink); });
    const pillar = (x: number, y: number) => kit.prop(x, y, 9, 118, q => { column(q, 0, 0, 8, 116, p.stone); column(q, 0, 0, 10, 8, p.clothes[2]); }, { w: 10 });
    const above = (x: number, y: number) => y < GLASS + 50 + 0.5 * (x - 500);
    for (const [x, y] of [[120, 420], [380, 560], [900, 730], [60, 860], [540, 1140], [930, 1080], [420, 1540], [110, 1600]]) pillar(x, y);
    kit.scatter(24, 30, (x, y) => (rng() < 0.45 ? plant : trolley)(x, y), above);
    kit.outskirts(150, (x, y) => (rng() < 0.6 ? plant : trolley)(x, y), (x, y) => y < GLASS + 120 + 0.5 * (x - 500));

    let time = 0;
    return kit.scene({
      blocked: (x, y) => above(x, y) || BELTS.some(b => onTile(x, y, b.x, b.y, 112, 66)),
      update(dt) {
        time += dt;
        for (const bag of bags) {
          bag.at = (bag.at + dt * 0.028) % 1;
          const [x, y] = corner(bag.belt.x, bag.belt.y, ...around(bag.at));
          bag.q.position.set(x, y - 5); bag.q.zIndex = y;
        }
        const u = ((time * 60 + 1500) % 3600) - 1800;
        taxi.position.set(...corner(500, GLASS, u, -270));
        taxi.zIndex = -6000;
      },
      event(host) {
        // The last call for a flight: anyone who can get closer to the gate runs for it.
        for (const person of host.people) {
          if (person.role === 'barry' || host.rng() < 0.35) continue;
          const sx = person.x < GATE.x ? 1 : -1, sy = person.y < GATE.y ? 1 : -1;
          for (const run of [230, 140, 70]) if (host.dash(person, sx, sy, run)) break;
        }
      },
    });
  },
};
