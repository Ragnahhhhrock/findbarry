import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { type Person, randomLook } from '../person';
import { pick, range } from '../rng';
import { actor, block, bulbs, column, corner, gable, Kit, leftPanel, Parade, pyramid, type SceneDef, tile } from './kit';

const GLOW = 0xffe3a0;

export const xmas: SceneDef = {
  name: 'The Christmas market',
  palette: { ...PICNIC, ground: 0xa9b4d6, groundAlt: 0x9eaacf, path: 0xc3cce6, stone: 0xdde3f2, wood: 0x9a6a55, leaf: [0x3f7a6b, 0x4c8a78, 0x356a5e], accent: 0xd9534a },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'chime',
  dress: (look, rng, p) => ({ ...look, balloon: null, scarf: rng() > 0.65 ? pick(rng, [p.accent, p.paper, p.clothes[4]]) : undefined, hat: look.hat === 'beanie' && rng() > 0.4 ? 'santa' : look.hat }),
  build(p) {
    const kit = new Kit(p, 203);
    const { g, rng } = kit;
    kit.patches(44);
    const C = { x: 500, y: 850 };
    tile(g, C.x, C.y, 1900, 40, p.path); tile(g, C.x, C.y, 40, 1900, p.path);
    g.ellipse(C.x, C.y, 190, 95).fill(p.path);

    const colors = [p.accent, 0xf3c78a, 0x9fd0e8, p.paper, 0xf0a7c0];
    kit.prop(C.x, C.y, 64, 270, q => {
      column(q, 0, 0, 40, 16, p.accent); block(q, 0, 0, 9, 9, 24, p.wood, 14);
      for (const [a, h, z] of [[64, 96, 32], [52, 90, 84], [39, 82, 136], [26, 70, 184]]) pyramid(q, 0, 0, a, h, p.leaf[1], z);
      for (let i = 0; i < 46; i++) { const h = range(rng, 0, 1), w = (1 - h) * 52 + 4; q.circle(range(rng, -w, w), -36 - h * 190 + (1 - h) * 14, 4.2).fill(colors[i % 5]); }
      const star: number[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 17, t = -Math.PI / 2 + i * Math.PI / 5; star.push(Math.cos(t) * r, -262 + Math.sin(t) * r); }
      q.poly(star).fill(GLOW);
      for (const [a, b, c] of [[-46, 44, 0], [-20, 58, 2], [20, 60, 4], [50, 40, 1]]) { block(q, a, b * 0.62, 9, 9, 12, colors[c]); tile(q, a, b * 0.62 - 12, 9, 2, p.paper); }
    }, { w: 64 });

    let n = 0;
    const hut = (x: number, y: number) => kit.box(x, y, 30, 28, 76, q => {
      const roof = colors[n++ % 5];
      block(q, 0, 0, 28, 26, 40, p.wood);
      leftPanel(q, 26, -21, 21, 15, 35, GLOW); leftPanel(q, 26, -24, 24, 10, 15, shade(p.wood, 0.7));
      for (let i = 0; i < 5; i++) q.circle(...corner(0, -18, -16 + i * 8, 27), 3).fill(colors[(i + n) % 5]);
      gable(q, 33, 31, 38, 32, p.paper, p.wood);
      for (let i = 0; i < 7; i++) q.circle(...corner(0, -34, -30 + i * 10, 32), 2.8).fill(i % 2 ? roof : GLOW);
    });
    for (const [u, v] of [[-400, -90], [-300, -90], [-200, -90], [200, -90], [300, -90], [400, -90], [-460, 90], [-360, 90], [-260, 90], [240, 90], [340, 90], [440, 90],
      [-90, -430], [-90, -330], [-90, -230], [90, -480], [90, -380], [-90, 260], [-90, 460], [-90, 640], [90, 220], [90, 420], [90, 600], [90, 700], [330, 430], [430, 430], [-330, -330], [-430, -330]]) {
      const [x, y] = corner(C.x, C.y, u, v);
      if (x > 20 && x < 980 && y > 120 && y < 1770) hut(x, y);
    }

    // A small carousel, with horses that go round.
    const ride = { x: 230, y: 1240 };
    kit.prop(ride.x, ride.y, 74, 40, q => { column(q, 0, 0, 74, 8, p.accent); q.ellipse(0, -8, 66, 33).fill(p.paper); });
    kit.sit(new Graphics().rect(-7, -110, 14, 104).fill(p.accent), ride.x, ride.y);
    const horses = Array.from({ length: 7 }, (_, i) => {
      const color = colors[i % 5];
      return kit.sit(new Graphics().rect(-1, -92, 2, 74).fill(GLOW).roundRect(-13, -30, 24, 11, 5).fill(p.paper).poly([6, -28, 14, -44, 21, -38, 12, -24]).fill(p.paper).rect(-10, -21, 3, 12).rect(5, -21, 3, 12).fill(p.stone).roundRect(-5, -33, 9, 6, 2).fill(color), ride.x, ride.y);
    });
    const roof = new Graphics();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6; if (Math.sin(a + 0.26) < -0.3) continue; roof.poly([0, -140, Math.cos(a) * 76, -92 + Math.sin(a) * 36, Math.cos(b) * 76, -92 + Math.sin(b) * 36]).fill(i % 2 ? p.accent : p.paper); }
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; if (Math.sin(a) > -0.2) roof.circle(Math.cos(a) * 76, -90 + Math.sin(a) * 36, 3.4).fill(GLOW); }
    kit.sit(roof, ride.x, ride.y).zIndex = ride.y + 40;

    const avoid = (x: number, y: number) => Math.hypot(x - C.x, (y - C.y) * 2) < 300 || Math.abs(Math.abs(y - C.y) - Math.abs(x - C.x) / 2) < 60;
    const tree = (x: number, y: number) => kit.pine(x, y, range(rng, 0.8, 1.2), pick(rng, p.leaf));
    kit.scatter(16, 40, tree, avoid);
    kit.scatter(7, 40, (x, y) => kit.table(x, y, p.accent), avoid);
    kit.scatter(6, 34, (x, y) => kit.lamp(x, y), avoid);
    kit.outskirts(380, (x, y) => (rng() < 0.25 ? hut(x, y) : tree(x, y)), (x, y) => kit.near(x, y, 30));

    const overlay = new Container(), lights = new Graphics(), snow = new Graphics();
    for (const [x, y] of [[90, 640], [930, 560], [70, 1180], [940, 1150]]) bulbs(lights, C.x, C.y - 236, x, y - 90, colors, p.ink, 60);
    for (let i = 0; i < 260; i++) snow.circle(range(rng, -900, 1900), range(rng, -500, 2300), range(rng, 1.6, 3.6));
    snow.fill({ color: p.paper, alpha: 0.75 });
    overlay.addChild(lights, snow);

    const [from, to] = [corner(C.x, C.y + 330, -900, 0), corner(C.x, C.y + 330, 900, 0)];
    const walk = new Parade(from, to, 95, 0);
    const santas: Person[] = [];
    let time = 0;
    return kit.scene({
      hazards: () => walk.hazards(46),
      overlay,
      update(dt, host) {
        time += dt;
        if (!santas.length) for (let i = 0; i < 22; i++) {
          const santa = actor(host, { ...randomLook(rng, p), hair: 'none', hat: 'santa', hatColor: p.accent, top: p.accent, legs: p.accent, dress: false, beard: true, hairColor: p.paper, glasses: false, bag: null, balloon: null });
          santa.setWalking(true);
          santas.push(walk.add(santa, Math.floor(i / 2) * 34, i % 2 ? 13 : -13) as Person);
        }
        walk.update(dt);
        if (walk.running) for (const santa of santas) santa.animate(dt);
        snow.y = time * 34 % 200 - 100; snow.x = Math.sin(time * 0.6) * 14;
        horses.forEach((h, i) => {
          const a = time * 0.7 + i * Math.PI * 2 / 7;
          h.position.set(ride.x + Math.cos(a) * 50, ride.y - 4 + Math.sin(a) * 25 - Math.sin(time * 2 + i) * 4);
          h.scale.x = Math.sin(a) > 0 ? -1 : 1;
          h.zIndex = ride.y + Math.sin(a) * 25 + 1;
        });
      },
      event() { walk.start(); },
    });
  },
};
