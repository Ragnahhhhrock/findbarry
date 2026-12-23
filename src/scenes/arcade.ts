import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, corner, hats, Kit, leftPanel, rightPanel, type SceneDef, tile } from './kit';

const NEON = [0xf08aa8, 0x7fd0f0, 0xf3b27a, 0xb79af0, 0x9fe0b0];

export const arcade: SceneDef = {
  name: 'The arcade',
  palette: {
    ...PICNIC, ground: 0x43427a, groundAlt: 0x3c3b70, path: 0x5a589a, stone: 0xa9a6d6, wood: 0x7a5a86, accent: 0xf0705f,
    clothes: [0xf0705f, 0xf4eee6, 0x5560b0, 0xf2a0b8, 0xb084d6, 0xc2604f],
  },
  hat: 'Yellow visor', top: 'Teal tracksuit', sound: 'arcade',
  dress: look => ({ ...hats('visor', 'visor', 'headband')(look), hair: look.hat === 'bucket' || look.hat === 'cap' ? 'short' : look.hair, legs: look.dress ? look.legs : look.top }),
  build(p) {
    const kit = new Kit(p, 359);
    const { g, rng } = kit;
    // Eighties carpet: loose shapes on dark blue.
    for (let i = 0; i < 260; i++) {
      const x = range(rng, -300, 1300), y = range(rng, -100, 1900), c = shade(NEON[i % 5], 0.62);
      if (i % 3 === 0) g.poly([x, y - 7, x + 11, y + 5, x - 11, y + 5]).stroke({ color: c, width: 2.6 });
      else if (i % 3 === 1) g.moveTo(x, y).lineTo(x + 8, y - 6).lineTo(x + 16, y).lineTo(x + 24, y - 6).lineTo(x + 32, y).stroke({ color: c, width: 2.6 });
      else tile(g, x, y, 5, 5, c);
    }
    const flashes = [new Graphics(), new Graphics(), new Graphics()];
    let n = 0;
    // Each cabinet has its screen on the left-hand face, towards the player.
    const cabinet = (x: number, y: number) => {
      const k = n++, color = [p.accent, 0x5560b0, 0xb084d6, 0x4c8fc0, 0xd9729a][(k * 3) % 5], glow = NEON[(k * 2) % 5];
      kit.box(x, y, 17, 16, 62, q => {
        block(q, 0, 0, 17, 16, 26, color); block(q, ...corner(0, 0, 0, -5), 17, 11, 32, color, 26);
        leftPanel(q, 6, -13, 13, 29, 47, 0x1d1b3a); leftPanel(q, 6, -11, 11, 31, 45, shade(glow, 0.8));
        for (let i = 0; i < 4; i++) leftPanel(q, 6, -9 + (i * 7 + k * 3) % 17, -6 + (i * 7 + k * 3) % 17, 32 + i * 3, 35 + i * 3, p.paper);
        leftPanel(q, 6, -16, 16, 50, 57, glow); tile(q, ...corner(0, -26, 0, 11), 15, 4.6, 0x1d1b3a);
        q.circle(...corner(0, -29, -7, 11), 2.6).fill(p.accent).circle(...corner(0, -27, 5, 11), 1.8).circle(...corner(0, -27, 10, 11), 1.8).fill(p.paper);
        leftPanel(q, 16, -6, 6, 6, 18, p.ink); rightPanel(q, 17, -10, 8, 8, 40, shade(glow, 0.85));
      });
      const f = flashes[k % 3];
      const at = (a: number, b: number, h: number): [number, number] => { const [px, py] = corner(x, y, a, b); return [px, py - h]; };
      f.poly([...at(-15, 6, 27), ...at(15, 6, 27), ...at(15, 6, 59), ...at(-15, 6, 59)]).fill({ color: glow, alpha: 0.75 }).ellipse(...at(0, 34, 0), 40, 20).fill({ color: glow, alpha: 0.3 });
    };
    for (const row of [330, 500, 670, 840, 1010, 1180]) for (const [from, to] of [[-11, -2], [2, 11]]) for (let i = from; i < to; i++) {
      const [x, y] = corner(500, row, i * 37, 0);
      if (x > 20 && x < 985 && y > 130 && !(row === 840 && Math.abs(i) < 5)) cabinet(x, y);
    }
    const machine = (x: number, y: number) => kit.box(x, y, 24, 24, 76, q => { // claw machine
      const c = pick(rng, [p.accent, 0xb084d6, 0x4c8fc0]);
      block(q, 0, 0, 24, 24, 22, c);
      for (let i = 0; i < 9; i++) q.circle(...corner(0, -25, -14 + (i % 3) * 14, -14 + Math.floor(i / 3) * 14), 7).fill(NEON[i % 5]);
      const l = corner(0, 0, -24, 24), f = corner(0, 0, 24, 24), r = corner(0, 0, 24, -24);
      q.poly([l[0], l[1] - 22, f[0], f[1] - 22, f[0], f[1] - 62, l[0], l[1] - 62]).fill({ color: 0xbfe6f6, alpha: 0.35 }).poly([f[0], f[1] - 22, r[0], r[1] - 22, r[0], r[1] - 62, f[0], f[1] - 62]).fill({ color: 0x9fd0ea, alpha: 0.35 });
      q.moveTo(0, -62).lineTo(0, -44).moveTo(-6, -36).lineTo(0, -44).lineTo(6, -36).stroke({ color: p.paper, width: 2.4 });
      block(q, 0, 0, 25, 25, 10, c, 62); leftPanel(q, 25, -18, 18, 64, 70, p.paper);
    });
    for (const [x, y] of [[130, 1200], [215, 1245], [300, 1290]]) machine(x, y);
    const airHockey = (x: number, y: number) => kit.box(x, y, 40, 28, 26, q => { block(q, 0, 0, 40, 28, 19, 0x5560b0, 3); tile(q, 0, -22, 35, 23, p.paper); tile(q, 0, -22, 1.4, 23, p.accent); q.ellipse(0, -22, 11, 5.4).stroke({ color: p.accent, width: 2 }).ellipse(...corner(0, -24, -22, 4), 5, 3).fill(p.accent).ellipse(...corner(0, -24, 22, -6), 5, 3).fill(0x5560b0).ellipse(6, -23, 3, 1.6).fill(p.ink); });
    for (const [x, y] of [[250, 1450], [480, 1500], [720, 1590], [160, 1620], [430, 1690]]) airHockey(x, y);
    const danceMat = (x: number, y: number) => { kit.box(...corner(x, y, 0, -30), 26, 10, 74, q => { block(q, 0, 0, 26, 9, 70, p.ink); leftPanel(q, 9, -18, 18, 34, 60, NEON[0]); leftPanel(q, 9, -6, 6, 40, 54, p.paper); for (const s of [-20, 20]) q.circle(...corner(0, -20, s, 10), 5).fill(NEON[1]); }); tile(g, x, y + 6, 26, 26, 0x1d1b3a); for (let i = 0; i < 9; i++) if (i % 2) tile(g, ...corner(x, y + 6, -16 + (i % 3) * 16, -16 + Math.floor(i / 3) * 16), 7, 7, NEON[i % 5]); };
    danceMat(620, 1400); danceMat(860, 1420);
    const stool = (x: number, y: number) => kit.prop(x, y, 8, 22, q => { q.rect(-1.6, -16, 3.2, 16).fill(p.stone).ellipse(0, -17, 9, 4.6).fill(p.accent); });
    kit.scatter(22, 20, stool);
    kit.outskirts(210, (x, y) => (rng() < 0.75 ? cabinet(x, y) : stool(x, y)), (x, y) => kit.near(x, y, 46));

    const overlay = new Container(), dim = new Graphics().rect(-3000, -2000, 7000, 6000).fill(0x100d2a);
    dim.alpha = 0;
    overlay.addChild(dim, ...flashes);
    let time = 0, party = Infinity;
    return kit.scene({
      overlay,
      update(dt) {
        time += dt; party += dt;
        const on = party < 6 ? Math.min(1, party * 3, 6 - party) : 0;
        dim.alpha = on * 0.45;
        // Slow enough to be comfortable: each bank of machines lights about once a second.
        flashes.forEach((f, i) => { f.alpha = 0.12 + on * 0.88 * Math.max(0, Math.sin(time * 5.6 + i * 2.1)); });
      },
      event(host) {
        party = 0;
        for (const person of host.people) if (host.rng() < 0.5) person.cheer = range(host.rng, 2, 4); else host.dash(person, host.rng() < 0.5 ? 1 : -1, host.rng() < 0.5 ? 1 : -1, 90);
      },
    });
  },
};
