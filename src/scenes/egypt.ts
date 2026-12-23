import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { type Person, randomLook } from '../person';
import { pick, range } from '../rng';
import { actor, block, clearLane, corner, hats, Kit, lane, leftPanel, Parade, pyramid, rightPanel, type SceneDef, tile } from './kit';
import { grazer } from './creatures';

const RAMP = { x: 500, y: 1090 };

export const egypt: SceneDef = {
  name: 'Ancient Egypt',
  palette: {
    ...PICNIC, ground: 0xeccf9c, groundAlt: 0xe5c58e, path: 0xf3deb6, stone: 0xe9c98f, wood: 0xb07a50, accent: 0xc8553d, water: 0x74b9c9, waterLight: 0xa5d6de,
    leaf: [0x6f9f66, 0x86b073, 0x5a8a5a], clothes: [0xf7f2e6, 0xf7f2e6, 0xc8553d, 0x4a6fa0, 0xe0a59a, 0xa5623f],
  },
  hat: 'Yellow headdress', top: 'Teal tunic', sound: 'rumble',
  dress: look => ({ ...hats('headdress', 'headdress', 'none')(look), dress: true, sash: true, glasses: false, hair: look.hat === 'none' ? look.hair : 'none' }),
  build(p) {
    const kit = new Kit(p, 247);
    const { g, rng } = kit;
    kit.patches(46);
    tile(g, RAMP.x, RAMP.y, 1900, 58, p.path);
    for (let u = -1800; u < 1800; u += 54) tile(g, ...corner(RAMP.x, RAMP.y, u, 0), 4, 50, p.wood);

    // Pyramids across the top, the middle one still going up.
    const big = (x: number, y: number, a: number, h: number) => kit.box(x, y, a, a, h, q => { pyramid(q, 0, 0, a, h, p.stone); });
    big(-60, 210, 190, 230); big(1040, 230, 200, 240); big(-560, 60, 260, 300); big(1600, 80, 260, 300);
    kit.box(490, 330, 178, 178, 170, q => {
      for (let i = 0; i < 6; i++) block(q, 0, 0, 176 - i * 24, 176 - i * 24, 25, i % 2 ? p.stone : shade(p.stone, 1.05), i * 25);
      for (const [a, b] of [[-20, 10], [8, -18], [20, 22]]) block(q, ...corner(0, 0, a, b), 13, 13, 16, shade(p.stone, 1.08), 150);
      q.moveTo(0, -150).lineTo(34, -226).stroke({ color: p.wood, width: 5 }).moveTo(-30, -166).lineTo(74, -240).stroke({ color: p.wood, width: 4 }).moveTo(74, -240).lineTo(74, -190).stroke({ color: p.ink, width: 1.6 });
      block(q, 74, -180, 11, 11, 13, p.stone);
    });

    kit.prop(740, 700, 80, 100, q => { // sphinx
      const c = shade(p.stone, 0.98);
      block(q, 0, 0, 92, 34, 12, shade(p.stone, 0.86)); block(q, ...corner(0, 0, -20, 0), 62, 24, 38, c, 12);
      for (const v of [-15, 15]) block(q, ...corner(0, 0, 60, v), 28, 8, 14, c, 12);
      const [hx, hy] = corner(0, 0, 34, 0);
      q.poly([hx - 32, hy - 44, hx - 22, hy - 108, hx + 22, hy - 108, hx + 32, hy - 44]).fill(p.clothes[3]);
      for (let i = 0; i < 4; i++) q.poly([hx - 24 - i * 2, hy - 92 + i * 13, hx + 24 + i * 2, hy - 92 + i * 13, hx + 25 + i * 2, hy - 86 + i * 13, hx - 25 - i * 2, hy - 86 + i * 13]).fill(p.paper);
      q.roundRect(hx - 16, hy - 98, 32, 40, 9).fill(c).ellipse(hx - 7, hy - 82, 3.4, 2).ellipse(hx + 7, hy - 82, 3.4, 2).fill(p.ink).roundRect(hx - 6, hy - 70, 12, 3, 1.5).fill(shade(c, 0.7));
    }, { a: 96, b: 38 });

    const obelisk = (x: number, y: number) => kit.prop(x, y, 16, 140, q => {
      block(q, 0, 0, 17, 17, 9, shade(p.stone, 0.9)); block(q, 0, 0, 10, 10, 106, p.stone, 9); pyramid(q, 0, 0, 10, 17, 0xe09a4f, 115);
      for (let i = 0; i < 5; i++) { leftPanel(q, 10, -5, 5, 24 + i * 17, 32 + i * 17, i % 2 ? p.accent : p.clothes[3]); rightPanel(q, 10, -4, 4, 28 + i * 17, 34 + i * 17, shade(p.stone, 0.6)); }
    });
    for (const [x, y] of [[200, 560], [330, 625], [600, 860], [850, 860]]) obelisk(x, y);
    const statue = (x: number, y: number) => kit.prop(x, y, 20, 92, q => { // seated cat
      block(q, 0, 0, 20, 20, 14, p.stone); const c = 0x4a4152;
      q.ellipse(0, -30, 13, 18).fill(c).circle(0, -56, 11).fill(c).poly([-10, -60, -9, -76, -1, -66]).poly([10, -60, 9, -76, 1, -66]).fill(c).roundRect(-8, -47, 16, 4.6, 2).fill(0xe09a4f).circle(-4, -57, 1.8).circle(4, -57, 1.8).fill(0xe09a4f);
    });
    for (const [x, y] of [[120, 760], [430, 800], [900, 1230], [120, 1420]]) statue(x, y);

    // An oasis at the bottom.
    g.ellipse(330, 1540, 176, 88).fill(shade(p.leaf[1], 1.05)).ellipse(330, 1540, 150, 75).fill(p.waterLight).ellipse(330, 1544, 134, 65).fill(p.water);
    kit.obstacles.push({ x: 330, y: 1540, r: 180, h: 0 });
    for (const [x, y] of [[150, 1520], [200, 1610], [500, 1500], [470, 1600], [330, 1645], [370, 1440]]) kit.palm(x, y, range(rng, 0.85, 1.1));
    for (const [x, y] of [[270, 1540], [360, 1560], [400, 1530]]) g.ellipse(x, y, 11, 5.4).fill(p.leaf[0]).circle(x + 3, y - 2, 3.4).fill(0xf0a7c0);

    const camel = (x: number, y: number) => { const q = grazer(0xc9935c, { hump: true, neck: 14 }); if (rng() < 0.5) q.scale.x = -1; kit.obstacles.push({ x, y, r: 30, h: 40 }); return kit.sit(q, x, y, 1.05); };
    const stone = (x: number, y: number) => kit.box(x, y, 17, 17, 28, q => { block(q, 0, 0, 17, 17, 20, shade(p.stone, 1.03)); if (rng() < 0.4) block(q, 0, 0, 12, 12, 12, p.stone, 20); });
    const jars = (x: number, y: number) => kit.prop(x, y, 16, 26, q => { for (const [dx, dy] of [[-9, -3], [9, -2], [0, 5]]) q.ellipse(dx, dy - 9, 7, 9.6).fill(dx ? p.accent : p.wood).ellipse(dx, dy - 19, 4, 2).fill(p.ink); });
    const path = lane(RAMP.x, RAMP.y, 'u', 92), avoid = (x: number, y: number) => path(x, y) || Math.hypot(x - 330, (y - 1540) * 2) < 220;
    kit.scatter(6, 50, camel, avoid); kit.scatter(15, 40, stone, avoid); kit.scatter(9, 36, jars, avoid);
    kit.scatter(4, 60, (x, y) => kit.stall(x, y, pick(rng, [p.accent, p.clothes[3]]), p.wood), avoid);
    kit.scatter(4, 50, (x, y) => kit.palm(x, y), avoid);
    kit.outskirts(130, (x, y) => (rng() < 0.4 ? kit.palm(x, y) : stone(x, y)), (x, y) => path(x, y) || y < 330 || kit.near(x, y, 40));

    // Teams drag blocks up the track to the pyramid.
    const haul = new Parade(corner(RAMP.x, RAMP.y, 1000, 0), corner(RAMP.x, RAMP.y, -1000, 0), 150, 0);
    const pullers: Person[] = [];
    for (let i = 0; i < 3; i++) {
      const q = new Graphics();
      block(q, 0, 0, 44, 30, 7, p.wood); block(q, 0, 0, 34, 26, 40, shade(p.stone, 1.05), 7);
      q.scale.x = -1; // the parade turns it round, and light must stay on the left
      kit.props.push(haul.add(q, 210 + i * 380));
    }
    return kit.scene({
      update(dt, host) {
        if (!pullers.length) for (let i = 0; i < 24; i++) {
          const puller = actor(host, { ...randomLook(rng, p), hat: 'none', hair: 'short', top: p.paper, dress: true, sash: true, beard: false, glasses: false, bag: null, balloon: null });
          puller.setWalking(true);
          pullers.push(haul.add(puller, Math.floor(i / 8) * 380 + Math.floor(i % 8 / 2) * 32 + 30, i % 2 ? 14 : -14) as Person);
        }
        haul.update(dt);
        if (haul.running) for (const puller of pullers) puller.animate(dt);
      },
      event(host) { haul.start(); clearLane(host, RAMP.x, RAMP.y, 'u', 78); },
    });
  },
};
