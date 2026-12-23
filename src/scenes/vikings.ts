import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { randomLook } from '../person';
import { pick, range } from '../rng';
import { block, corner, gable, hats, Kit, leftPanel, rightPanel, type SceneDef, tile } from './kit';
import { sheep } from './creatures';
import { hull } from './ships';

const SHORE = { x: 500, y: 1360 };
const dressed = hats('horned', 'horned', 'beanie');

export const vikings: SceneDef = {
  name: 'The Viking harbour',
  palette: {
    ...PICNIC, ground: 0xb5c7a8, groundAlt: 0xaabd9d, path: 0xd5c7ab, water: 0x7a9fc0, waterLight: 0xa9c4da, stone: 0xb8bfc9, wood: 0x8f6450, accent: 0xc8553d,
    leaf: [0x54846f, 0x67957c, 0x457360], clothes: [0xc8553d, 0xeee6d6, 0x4a5a86, 0xb98560, 0x8c6a7e, 0x7c5a4a],
  },
  hat: 'Yellow horned helmet', top: 'Teal cloak', sound: 'wave',
  dress: look => ({ ...dressed(look), dress: true, sash: true, glasses: false, beard: look.beard || (!look.moustache && look.hair === 'short') }),
  build(p) {
    const kit = new Kit(p, 261);
    const { g, rng } = kit;
    kit.patches(46);
    tile(g, ...corner(SHORE.x, SHORE.y, -60, 0), 60, 3000, p.path);
    const wet = kit.sea(SHORE.x, SHORE.y, 'u');
    tile(g, 500, 800, 30, 1900, p.path);
    tile(g, 500, 800, 900, 30, p.path);

    const longhouse = (x: number, y: number, a = 62) => kit.box(x, y, a, 40, 96, q => {
      block(q, 0, 0, a - 4, 36, 30, p.wood);
      for (let s = -a + 10; s < a - 8; s += 13) leftPanel(q, 36, s, s + 2, 0, 30, shade(p.wood, 0.7));
      leftPanel(q, 36, -12, 8, 0, 27, 0x4a3b48); rightPanel(q, a - 4, -9, 9, 0, 28, 0x4a3b48);
      gable(q, a + 4, 44, 26, 58, shade(p.leaf[1], 1.05), p.wood);
      for (const s of [-1, 1]) { const t = corner(0, -84, s * (a + 4), 0); q.moveTo(t[0] - 3, t[1] + 7).lineTo(t[0] + 9, t[1] - 16).moveTo(t[0] + 3, t[1] + 7).lineTo(t[0] - 9, t[1] - 16).stroke({ color: shade(p.wood, 0.8), width: 4 }); }
      for (let i = 0; i < 3; i++) { const [cx, cy] = corner(0, -14, a - 4, -26 + i * 26); if (i !== 1) q.ellipse(cx, cy, 7, 9).fill(i ? p.accent : p.paper).circle(cx, cy, 2.6).fill(p.ink); }
    });
    for (const [x, y] of [[190, 330], [420, 260], [690, 300], [890, 430], [250, 610], [760, 560], [140, 1010], [480, 1040]]) longhouse(x, y);

    // A standing stone with a spiral, and racks of drying fish.
    const rune = (x: number, y: number) => kit.prop(x, y, 18, 74, q => { q.poly([-19, 3, -17, -58, 0, -76, 16, -60, 19, 1, 0, 9]).fill(p.stone).poly([16, -60, 19, 1, 0, 9, 4, -70]).fill(shade(p.stone, 0.82)); q.moveTo(-8, -50).lineTo(-8, -14).moveTo(-8, -46).lineTo(0, -38).lineTo(-8, -30).moveTo(-13, -22).lineTo(-3, -18).stroke({ color: p.accent, width: 2.8 }); });
    for (const [x, y] of [[560, 640], [330, 850], [860, 780]]) rune(x, y);
    const fish = (x: number, y: number) => kit.prop(x, y, 24, 46, q => { q.moveTo(-26, 0).lineTo(-20, -44).moveTo(26, 0).lineTo(20, -44).moveTo(-24, -40).lineTo(24, -40).stroke({ color: p.wood, width: 3 }); for (let i = 0; i < 5; i++) q.ellipse(-16 + i * 8, -28, 3, 9).fill(p.stone).poly([-19 + i * 8, -16, -13 + i * 8, -16, -16 + i * 8, -22]).fill(shade(p.stone, 0.8)); });
    for (const [x, y] of [[300, 1190], [640, 1130], [110, 1250], [880, 990]]) fish(x, y);

    kit.pen(620, 850, 50, 50, 0xa8c08f, p.wood);
    for (const [x, y] of [[590, 850], [625, 830], [650, 862], [615, 876]]) { const q = sheep(); if (rng() < 0.5) q.scale.x = -1; kit.sit(q, x, y); }

    const jetty = (v: number) => {
      for (let i = 0; i < 9; i++) kit.sit((() => { const q = new Graphics(); block(q, 0, 0, 13, 22, 5, p.wood, 2); for (const s of [-19, 19]) q.rect(corner(0, 0, 12, s)[0] - 2, corner(0, 0, 12, s)[1] - 14, 4, 18).fill(shade(p.wood, 0.7)); return q; })(), ...corner(SHORE.x, SHORE.y, -4 + i * 27, v));
    };
    jetty(-330); jetty(60);

    const longship = (sail: number) => {
      const q = new Graphics();
      const at = hull(q, 118, 27, 20, p.wood, shade(p.wood, 1.25), 'u');
      for (let i = 0; i < 7; i++) q.ellipse(...at(-66 + i * 22, 27, 17), 8, 9.4).fill([p.accent, p.paper, p.clothes[2]][i % 3]).circle(...at(-66 + i * 22, 27, 17), 2.6).fill(p.ink);
      const [bx, by] = at(-116, 0, 20);
      q.moveTo(bx + 4, by + 4).quadraticCurveTo(bx - 16, by - 22, bx - 2, by - 46).quadraticCurveTo(bx - 10, by - 58, bx - 24, by - 50).stroke({ color: p.wood, width: 8, cap: 'round' }).circle(bx - 15, by - 55, 2).fill(p.paper);
      const [ex, ey] = at(114, 0, 20);
      q.moveTo(ex - 3, ey + 3).quadraticCurveTo(ex + 14, ey - 16, ex + 2, ey - 34).stroke({ color: p.wood, width: 7, cap: 'round' });
      q.rect(-2.4, -152, 4.8, 134).fill(shade(p.wood, 0.7));
      const s = (b: number, h: number): [number, number] => { const [x, y] = at(-6, b, h); return [x, y]; };
      for (let i = 0; i < 6; i++) { const b1 = -48 + i * 16, b2 = b1 + 16; q.poly([...s(b1, 144), ...s(b2, 144), ...s(b2 * 0.9, 56), ...s(b1 * 0.9, 56)]).fill(i % 2 ? p.paper : sail); }
      return q;
    };
    const moored = [[230, -420, p.clothes[2]], [260, 170, p.accent]] as const;
    const ships: { q: Container; y: number }[] = moored.map(([u, v, c]) => { const [x, y] = corner(SHORE.x, SHORE.y, u, v); return { q: kit.sit(longship(c), x, y), y }; });
    const raider = kit.sit(longship(p.clothes[4]), -3000, 0);

    const busy = (x: number, y: number) => wet(x, y) || wet(x + 60, y + 30) || kit.near(x, y, 20);
    const pine = (x: number, y: number) => kit.pine(x, y, range(rng, 0.8, 1.2), pick(rng, p.leaf));
    kit.scatter(9, 34, (x, y) => kit.barrel(x, y), busy); kit.scatter(8, 34, (x, y) => kit.crate(x, y, p.stone), busy);
    kit.scatter(13, 44, pine, busy); kit.scatter(7, 34, (x, y) => kit.rock(x, y, range(rng, 0.8, 1.3)), busy);
    kit.campfire(400, 720);
    kit.outskirts(360, pine, (x, y) => wet(x, y) || wet(x + 40, y + 20) || kit.near(x, y, 30));

    let time = 0, sail = Infinity, landed = true, crews = 0;
    return kit.scene({
      blocked: wet,
      update(dt, host) {
        time += dt; sail += dt;
        ships.forEach((s, i) => { s.q.y = s.y + Math.sin(time * 1.4 + i * 2) * 3; });
        // In at speed, a short stop on the sand, then out again.
        const u = sail < 3 ? 820 - 700 * (1 - (1 - sail / 3) ** 2) : sail < 9 ? 120 : 120 + (sail - 9) ** 2 * 60;
        const [x, y] = u < 1000 ? corner(SHORE.x, SHORE.y, u, -130) : [-3000, 0];
        raider.position.set(x, y + Math.sin(time * 1.6) * 2); raider.zIndex = y;
        if (sail > 3 && !landed) {
          landed = true;
          if (crews++ < 2) for (let i = 0; i < 12; i++) {
            const look = vikings.dress!({ ...randomLook(rng, p), hat: 'cap' }, rng, p);
            const [px, py] = corner(SHORE.x, SHORE.y, -30 - (i % 3) * 12, -130 + (Math.floor(i / 3) - 1.5) * 24);
            if (px < 40 || px > 960) continue;
            const person = host.join(look, 'crowd', px, py);
            person.wait = 0.1;
            for (const run of [200, 120, 60]) if (host.dash(person, -1, -1, run)) break;
          }
        }
      },
      event(host) {
        sail = 0; landed = false;
        const [x, y] = corner(SHORE.x, SHORE.y, -40, -130);
        for (const person of host.people) if (Math.hypot(person.x - x, (person.y - y) * 2) < 260) host.dash(person, -1, -1, 110);
      },
    });
  },
};
