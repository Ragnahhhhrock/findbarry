import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, column, corner, Kit, leftPanel, pyramid, type SceneDef, tile } from './kit';

/** Distance from the waterline, measured along u. Positive is out at sea. */
const depth = (x: number, y: number) => (x - 500) / 2 + (y - 1500);
/** Height of the boardwalk's middle line at x. */
const walk = (x: number) => 300 - 0.5 * (x - 500);
const WAVE_SECONDS = 6.5, WAVE_REACH = 230;

export const beach: SceneDef = {
  name: 'The beach',
  palette: {
    ...PICNIC, ground: 0xf0deb8, groundAlt: 0xead4a8, path: 0xd3ad86, water: 0x6bbcd4, waterLight: 0xb5e2ea,
    leaf: [0x5fa777, 0x77b77f, 0x4b9070], clothes: [0xe8705a, 0xf7f3ea, 0x4a5a86, 0xeba6a0, 0x8c6a9e, 0xb5533f],
  },
  hat: 'Yellow bucket hat',
  top: 'Teal jumper',
  sound: 'wave',
  dress(look, rng, p) {
    if (look.dress) return look;
    const swim = { ...look };
    if (rng() < 0.65) { swim.shorts = look.legs; swim.legs = look.skin; }
    if (rng() > 0.68 && look.top !== p.barryTop) swim.top = look.skin;
    return swim;
  },
  build(p) {
    const kit = new Kit(p, 21);
    const { g, rng } = kit;
    kit.patches(40, 20, 80);

    // Boardwalk, with a plank every so often.
    tile(g, 500, 300, 46, 1900, p.path);
    for (let v = -1900; v < 1900; v += 22) tile(g, ...corner(500, 300, 0, v), 46, 1.2, shade(p.path, 0.9));

    // Wet sand stays put while the sea slides over it.
    tile(g, ...corner(500, 1500, 760, 0), 800, 3000, shade(p.ground, 0.92));
    const sea = new Graphics();
    kit.ground.addChild(sea);
    tile(sea, ...corner(500, 1500, 1500, 0), 1509, 3000, p.paper);
    tile(sea, ...corner(500, 1500, 1500, 0), 1500, 3000, p.waterLight);
    tile(sea, ...corner(500, 1500, 1500, 0), 1462, 3000, p.water);
    for (let i = 0; i < 150; i++) tile(sea, ...corner(500, 1500, range(rng, 70, 900), range(rng, -1500, 1500)), 2.4, range(rng, 14, 46), p.waterLight);

    // Swimmers and boats bob along with the sea.
    const floats: { q: Graphics; y: number; phase: number }[] = [];
    const float = (u: number, v: number, draw: (q: Graphics) => void) => {
      const q = new Graphics();
      draw(q);
      const [x, y] = corner(500, 1500, u, v);
      q.position.set(x, y);
      sea.addChild(q);
      floats.push({ q, y, phase: rng() * 6 });
    };
    for (const [u, v] of [[80, -330], [120, -180], [70, -40], [150, 40], [90, 170], [190, -270], [230, -90], [110, -450], [140, 330]]) {
      const ring = pick(rng, [p.accent, p.clothes[3], p.clothes[4]]), skin = pick(rng, [0xf3cdaa, 0xe0a97c, 0xb97a50, 0x7d4e33]);
      float(u, v, q => {
        q.ellipse(0, 0, 17, 9).fill(ring).ellipse(0, -1, 10, 5).fill(shade(p.water, 0.9));
        q.roundRect(-6, -13, 12, 13, 4).fill(skin).circle(0, -19, 7.4).fill(skin).ellipse(0, -23, 7.6, 5).fill(0x3a2a25);
      });
    }
    for (const [u, v, color] of [[330, -190, p.accent], [420, 260, p.clothes[4]], [520, -620, p.clothes[2]], [380, 700, p.accent]]) float(u, v, q => {
      q.poly([-34, -8, 34, -8, 22, 8, -22, 8]).fill(p.wood).rect(-1.5, -86, 3, 78).fill(p.ink);
      q.poly([4, -84, 4, -16, 38, -16]).fill(p.paper).poly([-4, -74, -4, -16, -28, -16]).fill(color);
    });

    const hut = (x: number, color: number) => kit.box(x, walk(x) - 104, 27, 27, 62, q => {
      block(q, 0, 0, 27, 27, 44, color);
      for (const s of [-18, 0, 18]) leftPanel(q, 27, s - 4, s + 4, 0, 44, p.paper);
      rightPanelDoor(q);
      pyramid(q, 0, 0, 32, 30, p.paper, 42);
    });
    const rightPanelDoor = (q: Graphics) => {
      const a = corner(0, 0, 27, -9), b = corner(0, 0, 27, 9);
      q.poly([a[0], a[1], b[0], b[1], b[0], b[1] - 30, a[0], a[1] - 30]).fill(shade(p.wood, 0.9));
    };
    const colors = [p.accent, p.clothes[2], p.clothes[3], p.clothes[4]];
    for (let i = -14; i < 20; i++) hut(40 + i * 84, colors[(i + 40) % 4]);

    const palm = (x: number, y: number, s = 1) => kit.prop(x, y, 12 * s, 96 * s, q => {
      for (let i = 0; i < 6; i++) q.rect((-4 + i * 1.6) * s, (-14 - i * 13) * s, (8 - i * 0.6) * s, 14 * s).fill(shade(p.wood, i % 2 ? 1 : 0.9));
      const [tx, ty] = [7 * s, -82 * s];
      for (const [dx, dy, tone] of [[-40, -6, 0], [38, -10, 1], [-26, -26, 1], [24, -28, 0], [-32, 18, 2], [34, 14, 2]]) {
        q.moveTo(tx, ty).quadraticCurveTo(tx + dx * 0.6 * s, ty + (dy - 20) * s, tx + dx * s, ty + dy * s).quadraticCurveTo(tx + dx * 0.4 * s, ty + (dy * 0.3 + 2) * s, tx, ty).fill(p.leaf[tone]);
      }
      q.circle(tx - 3 * s, ty + 4 * s, 3.4 * s).circle(tx + 4 * s, ty + 5 * s, 3.4 * s).fill(shade(p.wood, 0.7));
    }, { w: 34 * s });

    kit.box(300, 560, 40, 26, 62, q => { // ice cream van
      block(q, 0, 0, 40, 26, 48, p.paper, 7);
      leftPanel(q, 26, -40, 40, 7, 20, p.clothes[3]);
      leftPanel(q, 26, -26, 12, 28, 46, p.ink);
      leftPanel(q, 26, -30, 16, 46, 51, p.accent);
      const a = corner(0, 0, 40, -20), b = corner(0, 0, 40, 20);
      q.poly([a[0], a[1] - 28, b[0], b[1] - 28, b[0], b[1] - 48, a[0], a[1] - 48]).fill(shade(p.water, 0.95));
      for (const u of [-24, 24]) q.ellipse(...corner(0, -4, u, 26), 7, 8).fill(p.ink);
      q.poly([-7, -78, 7, -78, 0, -54]).fill(p.wood).circle(0, -84, 10).fill(p.clothes[3]);
    });
    kit.prop(640, 1240, 30, 96, q => { // lifeguard tower
      for (const [a, b] of [[-18, -18], [-18, 18], [18, -18], [18, 18]]) { const [x, y] = corner(0, 0, a, b); q.rect(x - 2, y - 38, 4, 38).fill(shade(p.wood, 0.85)); }
      block(q, 0, 0, 23, 23, 5, p.wood, 36);
      block(q, 0, 0, 17, 17, 24, p.accent, 41);
      leftPanel(q, 17, -11, 11, 48, 60, p.paper);
      pyramid(q, 0, 0, 25, 22, p.paper, 64);
    }, { w: 46 });
    kit.prop(470, 890, 12, 40, q => { // volleyball net
      const [ax, ay] = corner(0, 0, -62, 0), [bx, by] = corner(0, 0, 62, 0);
      q.rect(ax - 2, ay - 44, 4, 44).rect(bx - 2, by - 44, 4, 44).fill(p.ink);
      q.poly([ax, ay - 42, bx, by - 42, bx, by - 24, ax, ay - 24]).fill({ color: p.paper, alpha: 0.75 });
    }, { a: 66, b: 6 });

    const umbrella = (x: number, y: number, color: number) => {
      tile(g, x + 34, y + 20, 11, 27, pick(rng, [p.paper, p.clothes[3], p.accent, p.clothes[4]]));
      kit.prop(x, y, 6, 78, q => {
        q.ellipse(6, 4, 40, 19).fill({ color: 0x141432, alpha: 0.1 });
        q.rect(-1.6, -70, 3.2, 70).fill(p.paper);
        const n = 8, top = -86, rim = (i: number) => [Math.cos(i / n * Math.PI * 2) * 42, -54 + Math.sin(i / n * Math.PI * 2) * 17];
        for (let i = 4; i < 12; i++) {
          const [x1, y1] = rim(i), [x2, y2] = rim(i + 1);
          q.poly([0, top, x1, y1, x2, y2]).fill(shade(i % 2 ? color : p.paper, i >= 8 ? 0.86 : 0.94));
        }
        for (let i = 0; i < 4; i++) {
          const [x1, y1] = rim(i), [x2, y2] = rim(i + 1);
          q.poly([0, top, x1, y1, x2, y2]).fill(shade(i % 2 ? color : p.paper, i < 2 ? 0.86 : 1));
        }
        q.circle(0, top, 3).fill(p.paper);
      }, { w: 38 });
    };
    const castle = (x: number, y: number) => kit.prop(x, y, 17, 20, q => {
      const sand = shade(p.ground, 0.9);
      block(q, 0, 0, 14, 14, 9, sand);
      for (const [a, b] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) column(q, ...corner(0, 0, a, b), 4.5, 17, sand);
      q.rect(-0.7, -30, 1.4, 17).fill(p.ink).poly([0.7, -30, 10, -27, 0.7, -23]).fill(p.accent);
    });
    const ball = (x: number, y: number) => kit.prop(x, y, 7, 14, q => { q.circle(0, -8, 8).fill(p.paper).ellipse(0, -8, 3.4, 8).fill(p.accent); });

    const dry = (x: number, y: number) => depth(x, y) > -70 || y < walk(x) + 80;
    for (const [x, y] of [[90, 700], [905, 330], [560, 480], [60, 1130]]) palm(x, y);
    for (let i = 0; i < 6; i++) kit.bench(70 + i * 170, walk(70 + i * 170) - 24);
    kit.scatter(24, 46, (x, y) => umbrella(x, y, pick(rng, [p.accent, p.clothes[4], p.clothes[2], p.clothes[3]])), dry);
    kit.scatter(7, 26, castle, dry);
    kit.scatter(5, 22, ball, dry);

    const avoid = (x: number, y: number) => depth(x, y) > -60 || Math.abs(y - walk(x) + 50) < 130;
    kit.outskirts(150, (x, y) => (rng() < 0.45 || y < walk(x) ? palm(x, y, range(rng, 0.9, 1.3)) : umbrella(x, y, pick(rng, colors))), avoid);

    let time = 0, wave = Infinity;
    return kit.scene({
      blocked: (x, y) => depth(x, y) > -26,
      update(dt) {
        time += dt; wave += dt;
        const surge = wave < WAVE_SECONDS ? Math.sin(wave / WAVE_SECONDS * Math.PI) ** 1.5 * WAVE_REACH : 0;
        const slide = Math.sin(time * 0.7) * 7 + surge;
        sea.position.set(-slide, -slide / 2);
        for (const f of floats) f.q.y = f.y + Math.sin(time * 1.6 + f.phase) * 2.2;
      },
      event(host) {
        wave = 0;
        for (const person of host.people) {
          const gap = -depth(person.x, person.y);
          if (gap > WAVE_REACH + 30) continue;
          const away = WAVE_REACH + 40 - gap;
          for (const run of [away, away * 0.6, 60]) if (host.dash(person, -1, -1, run)) break;
        }
      },
    });
  },
};
