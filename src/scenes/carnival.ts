import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { Person, randomLook } from '../person';
import { pick, range } from '../rng';
import { actor, block, bulbs, Burst, column, corner, Kit, lane, leftPanel, pyramid, rightPanel, type SceneDef, throwConfetti, tile } from './kit';

const STREET = { x: 500, y: 960, half: 84 };

export const carnival: SceneDef = {
  name: 'The carnival',
  palette: { ...PICNIC, ground: 0xf0cdb4, groundAlt: 0xeac3a8, path: 0xd8a994, leaf: [0x6fae7c, 0x86bf88, 0x579a6e] },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'cheer',
  // Masks cover the eyes only, so moustaches still show.
  dress: (look, rng, p) => ({ ...look, glasses: false, mask: rng() > 0.45 ? pick(rng, [p.accent, p.clothes[4], p.clothes[2], p.paper]) : undefined }),
  build(p) {
    const kit = new Kit(p, 219);
    const { g, rng } = kit;
    kit.patches(48, 20, 60);
    const S = STREET, bright = [p.accent, 0xf0a7c0, 0x8fb8e0, p.clothes[4], 0xf3a05f, p.paper];
    tile(g, S.x, S.y, 1900, S.half + 10, p.paper); tile(g, S.x, S.y, 1900, S.half, p.path);
    for (let i = 0; i < 260; i++) tile(g, range(rng, -200, 1200), range(rng, 100, 1750), 3.4, 2, bright[i % 6]);
    for (const s of [-1, 1]) for (let i = -17; i <= 17; i++) kit.sit((() => { // crowd barriers
      const q = new Graphics(), a = corner(0, 0, -25, 0), b = corner(0, 0, 25, 0);
      q.poly([a[0], a[1] - 16, b[0], b[1] - 16, b[0], b[1] - 7, a[0], a[1] - 7]).fill(i % 2 ? p.accent : p.paper).rect(a[0], a[1] - 17, 2.6, 18).rect(b[0] - 2.6, b[1] - 17, 2.6, 18).fill(p.ink);
      return q;
    })(), ...corner(S.x, S.y, i * 56, s * (S.half + 14)));

    // Painted houses along the top.
    for (let i = -17; i <= 17; i++) kit.box(...corner(500, 100, i * 88, 0), 44, 44, 160, q => {
      const wall = bright[(i + 60) % 6], tall = 96 + ((i + 60) % 3) * 22;
      block(q, 0, 0, 44, 44, tall, wall);
      for (let h = 42; h < tall - 18; h += 30) for (const s of [-22, 6]) { leftPanel(q, 44, s, s + 16, h, h + 20, p.ink); leftPanel(q, 44, s - 3, s + 19, h - 4, h, p.paper); rightPanel(q, 44, s, s + 16, h, h + 20, p.ink); }
      leftPanel(q, 44, -34, -14, 0, 30, shade(wall, 0.6)); leftPanel(q, 44, -4, 34, 6, 28, p.waterLight);
      block(q, 0, 0, 47, 47, 6, p.paper, tall); pyramid(q, 0, 0, 40, 26, shade(p.accent, 0.85), tall + 6);
    });

    // Floats roll down the street all day.
    const float = (kind: number) => {
      const q = new Graphics(), color = bright[(kind + 3) % 5];
      block(q, 0, 0, 78, 46, 12, p.ink, 3); block(q, 0, 0, 82, 50, 20, color, 14);
      for (let i = 0; i < 9; i++) { q.circle(...corner(0, -24, -72 + i * 18, 50), 5.4).fill(bright[(i + kind + 1) % 6]); }
      for (let i = 0; i < 5; i++) q.circle(...corner(0, -24, 82, -38 + i * 19), 5.4).fill(bright[(i + kind + 2) % 6]);
      if (kind === 0) { // peacock
        for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9; i++) { const t = Math.PI * (1.02 + i * 0.12), r = 104 - ring * 34; q.moveTo(-6, -48).lineTo(-6 + Math.cos(t) * r, -48 + Math.sin(t) * r).stroke({ color: p.clothes[2], width: 5 }).circle(-6 + Math.cos(t) * r, -48 + Math.sin(t) * r, 11).fill(bright[(i + ring) % 5]).circle(-6 + Math.cos(t) * r, -48 + Math.sin(t) * r, 5).fill(p.paper); }
        q.ellipse(0, -56, 22, 26).fill(p.clothes[2]).roundRect(4, -104, 12, 50, 6).fill(p.clothes[2]).circle(11, -106, 11).fill(p.clothes[2]).poly([20, -109, 34, -104, 20, -100]).fill(0xf3a05f).circle(14, -108, 2.4).fill(p.paper);
      } else if (kind === 1) { // cake
        for (const [r, z] of [[44, 34], [32, 62], [20, 90]]) { column(q, 0, 0, r, 28, z === 62 ? 0xf0a7c0 : p.paper, z); for (let i = 0; i < 8; i++) q.circle(Math.cos(i * Math.PI / 7) * r, -z - 24 + Math.sin(i * Math.PI / 7) * r / 2, 4).fill(p.accent); }
        q.rect(-2.5, -146, 5, 24).fill(0x8fb8e0).poly([-5, -146, 0, -162, 5, -146]).fill(0xf3a05f);
      } else if (kind === 2) { // whale
        q.ellipse(0, -66, 62, 34).fill(0x8fb8e0).ellipse(8, -54, 50, 20).fill(p.paper).poly([-52, -72, -92, -104, -76, -76, -96, -62]).fill(0x8fb8e0).circle(38, -74, 4).fill(p.ink);
        q.moveTo(6, -100).quadraticCurveTo(0, -128, -18, -124).moveTo(6, -100).quadraticCurveTo(12, -128, 30, -124).stroke({ color: p.paper, width: 6, cap: 'round' });
      } else { // giant mask
        q.ellipse(0, -84, 48, 52).fill(p.paper).ellipse(-18, -92, 13, 9).ellipse(18, -92, 13, 9).fill(p.ink).moveTo(-20, -62).quadraticCurveTo(0, -42, 20, -62).stroke({ color: p.accent, width: 7, cap: 'round' });
        for (let i = 0; i < 7; i++) { const t = Math.PI * (1.12 + i * 0.127); q.ellipse(Math.cos(t) * 62, -84 + Math.sin(t) * 68, 13, 13).fill(bright[i % 5]); }
        q.poly([0, -90, -8, -70, 8, -70]).fill(shade(p.paper, 0.85));
      }
      return kit.sit(q, 0, 0);
    };
    const floats = [0, 1, 2, 3].map(float);
    const dancers: Person[] = [];

    const street = lane(S.x, S.y, 'u', S.half + 56);
    const houses = (x: number, y: number) => y < 235 + 0.5 * (x - 500);
    const planter = (x: number, y: number) => kit.prop(x, y, 17, 60, q => { block(q, 0, 0, 14, 14, 12, p.paper); q.circle(0, -30, 19).fill(pick(rng, p.leaf)); for (let i = 0; i < 6; i++) q.circle(range(rng, -13, 13), -30 + range(rng, -13, 13), 3.6).fill(bright[i % 5]); });
    kit.scatter(9, 60, (x, y) => kit.stall(x, y, pick(rng, bright), pick(rng, bright)), (x, y) => street(x, y) || houses(x, y));
    kit.scatter(14, 40, planter, (x, y) => street(x, y) || houses(x, y));
    kit.scatter(9, 40, (x, y) => kit.flag(x, y, pick(rng, bright)), (x, y) => street(x, y) || houses(x, y));
    kit.outskirts(170, planter, (x, y) => street(x, y) || kit.near(x, y, 40) || y < 235 + 0.5 * (x - 500));

    const overlay = new Container(), strings = new Graphics();
    for (const [x1, y1, x2, y2] of [[80, 560, 320, 1040], [430, 740, 660, 1210], [760, 900, 960, 1330]]) bulbs(strings, x1, y1 - 60, x2, y2 - 90, bright, p.ink, 40);
    overlay.addChild(strings);

    const confetti = new Burst();
    let time = 0;
    return kit.scene({
      overlay,
      blocked: (x, y) => houses(x, y) || lane(S.x, S.y, 'u', S.half + 20)(x, y),
      update(dt, host) {
        time += dt;
        if (!dancers.length) for (let i = 0; i < 24; i++) {
          const look = randomLook(rng, p);
          const dancer = actor(host, { ...look, hat: 'none', dress: true, beard: false, bag: null, balloon: null, glasses: false, top: bright[i % 5], sash: true, mask: p.paper });
          dancer.setWalking(true);
          dancers.push(dancer);
        }
        const loop = 2080, along = (at: number) => ((time * 46 + at) % loop) - loop / 2;
        floats.forEach((q, i) => { q.position.set(...corner(S.x, S.y, along(i * loop / 4), 0)); q.y += Math.sin(time * 5 + i) * 1.2; q.zIndex = q.y; });
        dancers.forEach((d, i) => {
          const group = Math.floor(i / 6), at = along(group * loop / 4 + loop / 8 + (i % 3 - 1) * 42);
          d.position.set(...corner(S.x, S.y, at, (i % 6 < 3 ? -1 : 1) * 30 + Math.sin(time * 2 + i) * 6));
          d.zIndex = d.y;
          d.animate(dt);
        });
        confetti.update(dt);
      },
      event(host) {
        for (const [x, y] of [[190, 640], [800, 930], [300, 1330], [760, 1560]]) throwConfetti(confetti, host, p, x, y, 55);
        for (const person of host.people) if (host.rng() < 0.45) person.cheer = range(host.rng, 2, 4);
      },
    });
  },
};
