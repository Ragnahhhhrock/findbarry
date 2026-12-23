import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { Person, randomLook } from '../person';
import { pick, range } from '../rng';
import { block, column, corner, type Host, Kit, leftPanel, pyramid, type SceneDef, tile, WORLD } from './kit';

const STAGE = { x: 500, y: 360 };
const BLACKOUT = 3.4;

export const festival: SceneDef = {
  name: 'The festival',
  palette: {
    ...PICNIC, ground: 0x545b8c, groundAlt: 0x4d5484, path: 0x6d6e9f, stone: 0xa7a6c6, wood: 0x8a6272,
    leaf: [0x3d4a78, 0x46548a, 0x35416c], clothes: [0xf08a6c, 0xf3e6e2, 0x343c68, 0xe7a1ae, 0xa78bc4, 0xc05d68],
  },
  hat: 'Yellow bucket hat',
  top: 'Teal jumper',
  sound: 'blackout',
  dress: (look, rng) => rng() > 0.7 ? { ...look, balloon: null, glow: pick(rng, [0xff9fb5, 0x9fe8ff, 0xfff3c9]) } : { ...look, balloon: null },
  build(p) {
    const kit = new Kit(p, 77);
    const { g, rng } = kit;
    kit.patches(46);
    // Trampled ground in front of the stage, and a path through the campsite.
    g.ellipse(STAGE.x, STAGE.y + 270, 440, 220).fill(p.path);
    g.ellipse(STAGE.x, STAGE.y + 270, 390, 195).fill(shade(p.path, 0.95));
    tile(g, 500, 1260, 1900, 34, p.path);
    tile(g, 500, 1260, 34, 1900, p.path);

    // The stage is a square block, seen corner on, with its two front edges facing the crowd.
    const neon = [0xff9fb5, 0x9fe8ff, 0xfff3c9, 0xc7a6ff];
    kit.box(STAGE.x, STAGE.y, 112, 112, 190, q => {
      block(q, 0, 0, 112, 112, 26, p.ink);
      for (let i = 0; i < 9; i++) { leftPanel(q, 112, -108 + i * 24, -98 + i * 24, 8, 18, neon[i % 4]); }
      for (let i = 0; i < 9; i++) { const a = corner(0, 0, 112, -108 + i * 24), b = corner(0, 0, 112, -98 + i * 24); q.poly([a[0], a[1] - 8, b[0], b[1] - 8, b[0], b[1] - 18, a[0], a[1] - 18]).fill(shade(neon[(i + 2) % 4], 0.85)); }
      tile(q, 0, -26, 104, 104, 0x6a5a92);
      // Two walls of screens at the back.
      const wall = (side: number) => {
        const o = corner(0, -26, -104, -104), e = side < 0 ? corner(0, -26, -104, 104) : corner(0, -26, 104, -104);
        q.poly([o[0], o[1], e[0], e[1], e[0], e[1] - 118, o[0], o[1] - 118]).fill(shade(p.ink, side < 0 ? 0.9 : 1.1));
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
          const t = (i + 0.2) / 6.2, u = (i + 0.95) / 6.2, h = 16 + j * 24;
          const x1 = o[0] + (e[0] - o[0]) * t, y1 = o[1] + (e[1] - o[1]) * t, x2 = o[0] + (e[0] - o[0]) * u, y2 = o[1] + (e[1] - o[1]) * u;
          q.poly([x1, y1 - h, x2, y2 - h, x2, y2 - h - 19, x1, y1 - h - 19]).fill(shade(neon[(i + j * 2 + (side > 0 ? 1 : 0)) % 4], side < 0 ? 0.8 : 0.92));
        }
      };
      wall(-1); wall(1);
      for (const [a, b] of [[-60, 72], [72, -60]]) { block(q, ...corner(0, -26, a, b), 13, 13, 46, shade(p.ink, 0.85)); for (const h of [13, 32]) q.ellipse(...corner(0, -26 - h, a, b + 13), 6, 7).fill(0x6a6f8e); }
    });
    // The band plays on for the whole round.
    const band: Person[] = [];
    const lamps: Graphics[] = [];

    const crew = (atlas: Host['atlas'], host: Host) => {
      for (const [a, b, i] of [[10, 10, 0], [56, 6, 1], [6, 56, 2], [-34, -34, 3]]) {
        const look = randomLook(rng, p);
        const player = new Person(atlas, { ...look, balloon: null, bag: null, moustache: false, drum: i === 3 ? p.accent : undefined }, 'crowd');
        const [x, y] = corner(STAGE.x, STAGE.y - 26, a, b);
        player.position.set(x, y);
        player.scale.set(1.25);
        player.zIndex = STAGE.y + 1 + i / 10 - (i === 3 ? 0.5 : 0);
        player.setWalking(true);
        host.sorted.addChild(player);
        band.push(player);
      }
    };

    const tent = (x: number, y: number) => {
      const color = pick(rng, [p.accent, p.clothes[3], p.clothes[4], 0x6f9fc4, p.clothes[5]]);
      kit.prop(x, y, 27, 44, q => {
        const l = corner(0, 0, -27, 22), f = corner(0, 0, 27, 22), r = corner(0, 0, 27, -22), t1 = corner(0, -40, -27, 0), t2 = corner(0, -40, 27, 0);
        q.poly([...l, ...f, ...t2, ...t1]).fill(color);
        q.poly([...f, ...r, ...t2]).fill(shade(color, 0.76));
        const m = corner(0, 0, 27, 7), k = corner(0, 0, 27, -7);
        q.poly([...m, ...k, t2[0], t2[1] + 10]).fill(rng() < 0.4 ? 0xffe9a8 : p.ink);
      }, { w: 44 });
    };
    const truck = (x: number, y: number, color: number) => kit.box(x, y, 38, 26, 66, q => {
      block(q, 0, 0, 38, 26, 50, color, 7);
      leftPanel(q, 26, -30, 20, 26, 48, 0xffe9a8); leftPanel(q, 26, -33, 23, 22, 26, p.wood);
      const a = corner(0, 0, -33, 26), b = corner(0, 0, 23, 26), c = corner(0, 0, 23, 40), d = corner(0, 0, -33, 40);
      q.poly([a[0], a[1] - 54, b[0], b[1] - 54, c[0], c[1] - 47, d[0], d[1] - 47]).fill(p.paper);
      for (const u of [-24, 24]) q.ellipse(...corner(0, -4, u, 26), 6.6, 8).fill(p.ink);
    });
    truck(150, 1000, p.accent); truck(270, 1060, p.clothes[4]); truck(850, 1010, p.clothes[3]); truck(730, 1070, 0x6f9fc4);

    kit.prop(500, 1460, 24, 34, q => { // campfire
      for (let i = 0; i < 9; i++) q.ellipse(Math.cos(i * 0.7) * 24, Math.sin(i * 0.7) * 12, 6, 4.4).fill(p.stone);
      q.poly([-13, 0, 13, -7, 15, -3, -11, 4]).poly([13, 2, -13, -7, -15, -3, 11, 5]).fill(p.wood);
      q.poly([-10, -2, -13, -17, -5, -12, 0, -34, 6, -14, 13, -20, 10, -2]).fill(p.accent).poly([-5, -2, -6, -11, 0, -20, 6, -10, 5, -2]).fill(0xffe9a8);
    });
    const flag = (x: number, y: number) => kit.prop(x, y, 5, 100, q => {
      const color = pick(rng, neon);
      q.rect(-1.5, -98, 3, 98).fill(p.stone).moveTo(1.5, -98).bezierCurveTo(16, -104, 20, -88, 34, -94).lineTo(34, -72).bezierCurveTo(20, -66, 16, -82, 1.5, -76).fill(color);
    });
    const loo = (x: number, y: number) => kit.box(x, y, 13, 13, 52, q => { block(q, 0, 0, 13, 13, 48, 0x6f9fc4); leftPanel(q, 13, -9, 9, 2, 42, shade(0x6f9fc4, 0.75)); pyramid(q, 0, 0, 14, 8, p.stone, 48); });
    for (let i = 0; i < 5; i++) loo(...corner(880, 1420, 0, i * 27 - 54));

    // Poles with a string of bulbs between each pair.
    const string = (x1: number, y1: number, x2: number, y2: number) => {
      for (const [x, y] of [[x1, y1], [x2, y2]]) kit.prop(x, y, 5, 90, q => { column(q, 0, 0, 2.4, 90, p.wood); });
      const wire = new Graphics();
      const at = (t: number): [number, number] => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - 88 + Math.sin(t * Math.PI) * 26];
      wire.moveTo(...at(0));
      for (let i = 1; i <= 12; i++) wire.lineTo(...at(i / 12));
      wire.stroke({ color: p.ink, width: 1.4 });
      for (let i = 1; i < 12; i++) wire.circle(at(i / 12)[0], at(i / 12)[1] + 3, 3.4).fill(i % 2 ? 0xfff3c9 : 0xffc9d3);
      overlay.addChild(wire);
      lamps.push(wire);
    };
    const overlay = new Container();
    const dark = new Graphics().rect(-3000, -2000, 7000, 6000).fill(0x10122e);
    dark.alpha = 0;
    overlay.addChild(dark);
    string(80, 1130, 330, 1250); string(670, 1250, 930, 1120); string(330, 1250, 670, 1250);

    const busy = (x: number, y: number) => y < 860 || Math.abs(y - 1260) - 0.5 * Math.abs(x - 500) < 62 && Math.abs(Math.abs(y - 1260) - 0.5 * Math.abs(x - 500)) < 56;
    kit.scatter(26, 34, tent, busy);
    kit.scatter(9, 28, flag, (x, y) => y < 230 || (Math.hypot(x - STAGE.x, (y - STAGE.y - 270) * 2) < 470));
    kit.scatter(8, 40, (x, y) => kit.pine(x, y, range(rng, 0.9, 1.2), pick(rng, p.leaf)), (x, y) => Math.hypot(x - STAGE.x, (y - STAGE.y - 270) * 2) < 480 || (busy(x, y) && y > 860));
    kit.outskirts(420, (x, y) => (rng() < 0.4 && y > 700 ? tent(x, y) : kit.pine(x, y, range(rng, 0.9, 1.35), pick(rng, p.leaf))));

    // Beams that sweep the crowd from the top of the stage.
    const beams = [-130, -45, 45, 130].map((dx, i) => {
      const beam = new Graphics().poly([-7, 0, 7, 0, 92, 900, -92, 900]).fill({ color: neon[i], alpha: 0.17 });
      beam.position.set(STAGE.x + dx, STAGE.y - 175 + Math.abs(dx) * 0.4);
      overlay.addChild(beam);
      return beam;
    });

    let time = 0, out = Infinity;
    return kit.scene({
      overlay,
      // Most of the crowd gathers in front of the stage.
      spot: r => {
        if (r() < 0.42) return { x: range(r, 34, WORLD.w - 34), y: range(r, 880, WORLD.h - 26) };
        const angle = r() * Math.PI * 2, far = Math.sqrt(r()) * 430;
        return { x: STAGE.x + Math.cos(angle) * far, y: STAGE.y + 280 + Math.sin(angle) * far / 2 };
      },
      update(dt, host) {
        if (!band.length) crew(host.atlas, host);
        time += dt; out += dt;
        for (const player of band) player.animate(dt * 0.9);
        const shade01 = out < BLACKOUT ? Math.min(1, out * 5, (BLACKOUT - out) * 2.5) : 0;
        dark.alpha = shade01 * 0.72;
        for (const wire of lamps) wire.alpha = 1 - shade01 * 0.85;
        beams.forEach((beam, i) => {
          beam.rotation = Math.sin(time * (0.5 + i * 0.09) + i * 1.7) * 0.62;
          beam.alpha = 1 - shade01;
        });
      },
      event() { out = 0; },
    });
  },
};

