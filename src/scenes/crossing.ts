import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, corner, Kit, leftPanel, rightPanel, type SceneDef, tile } from './kit';

const C = { x: 500, y: 930 };
const ROAD = 120;

export const crossing: SceneDef = {
  name: 'The city crossing',
  palette: { ...PICNIC, ground: 0x9aa0b8, groundAlt: 0x9298b1, path: 0xb3b8cb, water: 0x7fa6c9, waterLight: 0xa9c7e0, stone: 0xd5d8e4, leaf: [0x54846f, 0x648f78, 0x477463] },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'chime',
  // Umbrellas are held high enough to leave every hat in view.
  dress: (look, rng, p) => ({ ...look, balloon: null, umbrella: rng() > 0.5 ? pick(rng, [p.accent, p.paper, p.clothes[2], p.clothes[3], p.clothes[4]]) : undefined }),
  build(p) {
    const kit = new Kit(p, 187);
    const { g, rng } = kit;
    for (let i = 0; i < 160; i++) tile(g, ...corner(500, 900, Math.round(range(rng, -20, 20)) * 44, Math.round(range(rng, -20, 20)) * 44), 21, 21, p.groundAlt);
    const tar = 0x5a607c;
    tile(g, C.x, C.y, 1900, ROAD + 9, p.stone); tile(g, C.x, C.y, ROAD + 9, 1900, p.stone);
    tile(g, C.x, C.y, 1900, ROAD, tar); tile(g, C.x, C.y, ROAD, 1900, tar);
    // Zebra stripes on all four sides, with lane marks beyond them.
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) {
      tile(g, ...corner(C.x, C.y, s * (ROAD - 30), i * 21), 26, 6.5, p.paper);
      tile(g, ...corner(C.x, C.y, i * 21, s * (ROAD - 30)), 6.5, 26, p.paper);
    }
    for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { tile(g, ...corner(C.x, C.y, s * (ROAD + 60 + i * 62), 0), 17, 2.4, p.paper); tile(g, ...corner(C.x, C.y, 0, s * (ROAD + 60 + i * 62)), 2.4, 17, p.paper); }
    for (let i = 0; i < 22; i++) { const x = range(rng, 0, 1000), y = range(rng, 250, 1750), r = range(rng, 18, 44); g.ellipse(x, y, r, r / 2).fill({ color: p.waterLight, alpha: 0.35 }); }

    const neon = [p.accent, 0xf3c78a, 0x9fe0e6, 0xf0a7c0, 0xb9a3e6];
    const tower = (x: number, y: number, a: number, h: number, i: number) => kit.box(x, y, a, a, h, q => {
      const wall = [p.clothes[2], shade(p.clothes[4], 0.8), 0x4f6a86, shade(p.clothes[5], 0.85)][i % 4];
      block(q, 0, 0, a, a, h, wall);
      for (let z = 46; z < h - 16; z += 26) for (let s = -a + 12; s < a - 8; s += 22) {
        if ((s * 7 + z * 3 + i * 5) % 5 < 2.4) { leftPanel(q, a, s, s + 13, z, z + 15, 0xffe3a0); } else leftPanel(q, a, s, s + 13, z, z + 15, shade(wall, 0.72));
        rightPanel(q, a, s, s + 13, z, z + 15, (s + z + i) % 3 < 1.2 ? shade(0xffe3a0, 0.92) : shade(wall, 0.62));
      }
      leftPanel(q, a, -a + 5, a - 5, 5, 32, 0xffe3a0); rightPanel(q, a, -a + 5, a - 5, 5, 32, shade(0xffe3a0, 0.92));
      leftPanel(q, a, -a, a, 32, 41, neon[i % 5]); rightPanel(q, a, -a, a, 32, 41, shade(neon[(i + 2) % 5], 0.92));
      block(q, 0, 0, a * 0.4, a * 0.4, 14, shade(wall, 1.2), h);
    });
    // Tall buildings stay in the top corner and at the edges, so they don't hide the crowd.
    let n = 0;
    for (const [u, v, a, h] of [[-250, -250, 74, 230], [-430, -250, 74, 180], [-250, -430, 74, 190], [-610, -250, 74, 250], [-250, -610, 74, 240], [-430, -430, 80, 280], [-790, -250, 74, 190], [-250, -790, 74, 200], [-970, -250, 74, 230], [-250, -970, 74, 180], [-620, -430, 74, 300], [-430, -620, 74, 300],
      [250, -560, 66, 120], [250, -730, 74, 170], [250, -910, 74, 210], [250, -1100, 74, 180], [-560, 250, 66, 120], [-730, 250, 74, 180], [-910, 250, 74, 210], [-1100, 250, 74, 170], [430, -910, 74, 230], [-910, 430, 74, 230], [430, -730, 70, 150], [-730, 430, 70, 150]]) tower(...corner(C.x, C.y, u, v), a, h, n++);

    const signal = (u: number, v: number) => kit.prop(...corner(C.x, C.y, u, v), 6, 84, q => {
      q.rect(-2, -78, 4, 78).fill(p.ink).roundRect(-7, -88, 14, 30, 4).fill(p.ink).circle(0, -80, 4.2).fill(p.accent).circle(0, -66, 4.2).fill(0x8fd0a0);
    });
    for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) signal(u * (ROAD + 24), v * (ROAD + 24));
    const box = (x: number, y: number) => kit.box(x, y, 12, 10, 48, q => { block(q, 0, 0, 12, 10, 46, neon[Math.floor(rng() * 5)]); leftPanel(q, 10, -9, 9, 18, 42, p.paper); });
    const planter = (x: number, y: number) => kit.prop(x, y, 17, 40, q => { block(q, 0, 0, 15, 15, 11, p.stone); block(q, 0, 0, 12, 12, 22, pick(rng, p.leaf), 11); });
    const onRoad = (x: number, y: number) => Math.abs((x - C.x) / 2 + y - C.y) < ROAD + 34 || Math.abs(y - C.y - (x - C.x) / 2) < ROAD + 34;
    let k = 0;
    kit.scatter(26, 34, (x, y) => [planter, box, (a: number, b: number) => kit.lamp(a, b), (a: number, b: number) => kit.bench(a, b, p.clothes[2])][k++ % 4](x, y), onRoad);
    kit.outskirts(170, (x, y) => (rng() < 0.7 ? planter(x, y) : kit.lamp(x, y)), (x, y) => onRoad(x, y) || kit.near(x, y, 40));

    const car = (color: number) => {
      const q = new Graphics();
      q.ellipse(0, 2, 44, 20).fill({ color: 0x141432, alpha: 0.16 });
      block(q, 0, 0, 34, 16, 15, color, 5); block(q, ...corner(0, 0, -5, 0), 20, 14, 13, shade(color, 1.08), 20);
      leftPanel(q, 14, -22, 12, 22, 31, p.ink); rightPanel(q, 34, -13, -6, 9, 15, 0xffe3a0); rightPanel(q, 34, 6, 13, 9, 15, 0xffe3a0);
      for (const u of [-20, 20]) q.ellipse(...corner(0, -4, u, 16), 6.4, 7.6).fill(p.ink);
      return q;
    };
    // Cars wait at the lights on the road from the left.
    for (let i = 0; i < 9; i++) {
      const [x, y] = corner(C.x, C.y, -ROAD - 66 - i * 104, 50);
      kit.sit(car(pick(rng, [p.accent, p.paper, p.clothes[2], p.clothes[4], 0xf3c78a])), x, y);
      kit.obstacles.push({ x, y, r: 36, a: 36, b: 18, h: 34 });
    }

    const rain = new Graphics();
    for (let i = 0; i < 260; i++) { const x = range(rng, -900, 1900), y = range(rng, -400, 2300); rain.moveTo(x, y).lineTo(x - 5, y + 22); }
    rain.stroke({ color: p.paper, width: 1.6, alpha: 0.4 });
    let time = 0;
    return kit.scene({
      overlay: rain,
      // Nobody goes behind the tall buildings.
      blocked: (x, y) => (x - C.x) / 2 + y - C.y < -180 && y - C.y - (x - C.x) / 2 < -180,
      update(dt) { time += dt; rain.position.set(-(time * 90 % 45), time * 400 % 200 - 100); },
      event(host) {
        for (const person of host.people) {
          if (host.rng() < 0.25) continue;
          const du = (person.x - C.x) / 2 + person.y - C.y, dv = person.y - C.y - (person.x - C.x) / 2;
          // Cross whichever road is nearer.
          const alongU = Math.abs(du) > Math.abs(dv);
          const s = -Math.sign(alongU ? du : dv);
          for (const run of [300, 200, 110]) if (host.dash(person, alongU ? s : -s, s, run)) break;
        }
      },
    });
  },
};
