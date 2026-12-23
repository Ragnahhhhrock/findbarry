import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { type Person, randomLook } from '../person';
import { pick, range } from '../rng';
import { actor, block, column, corner, hats, Kit, onTile, rightPanel, type SceneDef, tile } from './kit';

const STAGE = { x: 500, y: 330 };
const FLOOR = { x: 500, y: 830, half: 190 };
const GLOW = 0xffdf9e;

export const jazz: SceneDef = {
  name: 'The jazz club',
  palette: {
    ...PICNIC, ground: 0x6b4a5e, groundAlt: 0x634357, path: 0x8a5f6c, stone: 0xd9c3b4, wood: 0x9c6650, accent: 0xd9604f, leaf: [0x4f8a72, 0x5f9a80, 0x417862],
    clothes: [0xd9604f, 0xf3e6da, 0x39406a, 0xe5a3a0, 0xa07ab8, 0xb87a5a],
  },
  hat: 'Yellow boater', top: 'Teal suit', sound: 'swing',
  dress: (look, rng, p) => ({ ...hats('boater', 'boater', 'headband')(look), sash: look.dress && rng() > 0.4, bag: null, legs: look.legs === p.ink ? 0x2a2438 : look.legs }),
  build(p) {
    const kit = new Kit(p, 317);
    const { g, rng } = kit;
    // A herringbone floor, then the dance floor in black and white.
    for (let i = -26; i < 26; i++) for (let j = -13; j < 13; j++) tile(g, ...corner(500, 900, i * 40 + (j % 2 ? 20 : 0), j * 80), 18, 38, (i + j) % 2 ? p.groundAlt : shade(p.ground, 1.05));
    const F = FLOOR;
    tile(g, F.x, F.y, F.half + 14, F.half + 14, 0xe0ab62);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) tile(g, ...corner(F.x, F.y, -F.half + 19 + i * 38, -F.half + 19 + j * 38), 19, 19, (i + j) % 2 ? p.paper : 0x39406a);

    // Fans of gold on two dark walls that meet behind the stage.
    const wall = (side: number) => { for (let i = 0; i < 18; i++) {
      const [x, y] = side < 0 ? corner(500, 60, 0, i * 92 + 46) : corner(500, 60, i * 92 + 46, 0), q = new Graphics();
      const a = side < 0 ? corner(0, 0, 0, 46) : corner(0, 0, -46, 0), b = side < 0 ? corner(0, 0, 0, -46) : corner(0, 0, 46, 0), [l, r] = a[0] < b[0] ? [a, b] : [b, a];
      const c = side < 0 ? 0x39406a : 0x434b78, pt = (t: number, h: number): [number, number] => [l[0] + (r[0] - l[0]) * t, l[1] + (r[1] - l[1]) * t - h];
      q.poly([...l, ...r, r[0], r[1] - 200, l[0], l[1] - 200]).fill(c).poly([...pt(0, 0), ...pt(1, 0), ...pt(1, 34), ...pt(0, 34)]).fill(p.wood);
      for (let k = 0; k < 5; k++) q.moveTo(...pt(0.5, 60)).lineTo(...pt(0.14 + k * 0.18, 140 - Math.abs(k - 2) * 14)).stroke({ color: 0xe0ab62, width: 3.4 });
      q.circle(...pt(0.5, 60), 7).fill(GLOW).poly([...pt(0, 186), ...pt(1, 186), ...pt(1, 194), ...pt(0, 194)]).fill(0xe0ab62);
      q.position.set(x, y); q.zIndex = -100; kit.props.push(q);
    } };
    wall(-1); wall(1);

    kit.box(STAGE.x, STAGE.y, 116, 116, 34, q => {
      block(q, 0, 0, 116, 116, 24, p.accent); block(q, 0, 0, 118, 118, 4, 0xe0ab62, 24);
      for (let i = 0; i < 9; i++) { const s = -104 + i * 26; q.circle(...corner(0, -14, s, 117), 4.4).circle(...corner(0, -14, 117, s), 4.4).fill(GLOW); }
      tile(q, 0, -28, 108, 108, p.path);
      const [px, py] = corner(0, -28, -50, 40); // piano
      for (const [a, b] of [[-24, 20], [24, 20], [24, -14]]) { const [x, y] = corner(px, py, a, b); q.rect(x - 2, y - 18, 4, 18).fill(p.ink); }
      block(q, px, py, 32, 24, 12, 0x2a2438, 16);
      const k = corner(px, py - 28, 0, 17); tile(q, ...k, 28, 6, p.paper);
      q.poly([...corner(px, py - 28, -32, -24), ...corner(px, py - 28, 32, -24), corner(px, py, 32, -24)[0] + 8, corner(px, py, 32, -24)[1] - 72, corner(px, py, -32, -24)[0] + 8, corner(px, py, -32, -24)[1] - 72]).fill(0x3a324c);
      for (let i = 0; i < 4; i++) { const [mx, my] = corner(0, -28, 84, -64 + i * 40); block(q, mx, my, 5, 15, 20, p.paper); q.circle(mx + 5, my - 10, 5).fill(p.accent); }
    });

    // The bar runs down the right-hand side.
    for (let i = 0; i < 6; i++) kit.box(...corner(860, 860, 0, i * 48 - 160), 18, 24, 46, q => {
      block(q, 0, 0, 16, 24, 32, p.wood); block(q, 0, 0, 20, 25, 4, 0xe0ab62, 32);
      rightPanel(q, 16, -16, 16, 6, 26, shade(p.wood, 0.7));
      for (let k = 0; k < 2; k++) { const [x, y] = corner(0, -36, 0, -10 + k * 20); q.roundRect(x - 3, y - 14, 6, 14, 2).fill(pick(rng, [p.accent, p.leaf[1], p.clothes[4]])).rect(x - 1.4, y - 19, 2.8, 6).fill(p.paper); }
    });
    const lamps: Graphics[] = [];
    const table = (x: number, y: number) => {
      kit.prop(x, y, 25, 46, q => {
        column(q, 0, 0, 4, 18, p.ink); q.ellipse(0, -16, 22, 11).fill(shade(p.paper, 0.85)).ellipse(0, -20, 22, 11).fill(p.paper);
        q.rect(-1.4, -36, 2.8, 16).fill(p.ink).poly([-9, -33, 9, -33, 5, -45, -5, -45]).fill(p.accent).ellipse(-12, -21, 3, 1.7).ellipse(11, -19, 3, 1.7).fill(p.accent);
      });
      for (const [dx, dy] of [[-34, 8], [34, 8]]) kit.prop(x + dx, y + dy, 9, 24, q => { column(q, 0, 0, 9, 12, p.wood); q.ellipse(0, -12, 9, 4.6).fill(p.accent); });
      lamps.push(new Graphics().ellipse(x, y - 14, 66, 36).fill({ color: GLOW, alpha: 0.12 }).ellipse(x, y - 18, 40, 22).fill({ color: GLOW, alpha: 0.14 }));
    };
    const onFloor = (x: number, y: number, more = 0) => onTile(x, y, F.x, F.y, F.half + more, F.half + more);
    for (const [x, y] of [[120, 640], [880, 620], [100, 830], [140, 1040], [280, 1130], [420, 1210], [590, 1200], [730, 1130], [130, 1260], [290, 1330], [460, 1400], [640, 1370], [810, 1290], [160, 1500], [340, 1560], [560, 1580], [740, 1520], [900, 1440], [220, 1700], [460, 1720], [680, 1700], [880, 1640]]) table(x, y);
    const palm = (x: number, y: number) => kit.prop(x, y, 14, 62, q => { block(q, 0, 0, 11, 11, 15, 0xe0ab62); for (const [dx, h] of [[-19, 40], [-10, 54], [2, 58], [13, 52], [21, 38]]) q.moveTo(-2, -14).quadraticCurveTo(dx * 0.3 - 5, -h, dx, -h).quadraticCurveTo(dx * 0.5 + 5, -h * 0.7, 2, -14).fill(p.leaf[dx > 0 ? 0 : 1]); });
    kit.scatter(10, 30, palm, (x, y) => onFloor(x, y, 50) || y < 300 + Math.abs(x - 500) / 2);
    kit.outskirts(120, (x, y) => (rng() < 0.6 ? table(x, y) : palm(x, y)), (x, y) => y < 200 + Math.abs(x - 500) / 2 || kit.near(x, y, 60));

    const overlay = new Container(), dim = new Graphics().rect(-3000, -2000, 7000, 6000).fill(0x1c1430), beams = new Graphics();
    dim.alpha = 0;
    beams.poly([420, -200, 580, -200, 790, 830, 500, 1010, 210, 830]).fill({ color: GLOW, alpha: 0.12 }).ellipse(F.x, F.y, 280, 140).fill({ color: GLOW, alpha: 0.16 });
    overlay.addChild(dim, ...lamps, beams);
    const band: Person[] = [];
    let time = 0, dance = Infinity;
    return kit.scene({
      overlay,
      blocked: (x, y) => y < 130 + Math.abs(x - 500) / 2,
      update(dt, host) {
        time += dt; dance += dt;
        if (!band.length) for (const [a, b, color] of [[-10, 78, p.paper], [66, -44, p.ink], [66, -4, p.ink], [66, 36, p.ink], [10, 0, p.accent]]) {
          const look = randomLook(rng, p);
          const player = actor(host, { ...look, hat: 'none', dress: false, beard: false, glasses: false, bag: null, balloon: null, top: color, legs: p.ink, drum: color === p.accent ? p.accent : undefined }, ...corner(STAGE.x, STAGE.y - 28, a, b));
          player.zIndex = STAGE.y + 1; player.setWalking(true); band.push(player);
        }
        for (const player of band) player.animate(dt * 0.9);
        const lit = dance < 7 ? Math.min(1, dance * 2, 7 - dance) : 0;
        dim.alpha = lit * 0.42; beams.alpha = 0.45 + lit * 0.9;
      },
      event(host) {
        dance = 0;
        // Everyone near the floor runs on to it, and those already there jump about.
        for (const person of host.people) {
          if (onFloor(person.x, person.y)) { person.cheer = range(host.rng, 3, 6); continue; }
          if (host.rng() < 0.25) continue;
          for (const run of [300, 200, 120]) if (host.dash(person, person.x < F.x ? 1 : -1, person.y < F.y ? 1 : -1, run)) break;
        }
      },
    });
  },
};
