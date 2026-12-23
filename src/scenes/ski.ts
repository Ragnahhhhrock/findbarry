import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { Person, randomLook } from '../person';
import { pick, range } from '../rng';
import { block, Burst, corner, Kit, leftPanel, type SceneDef, tile } from './kit';

/** The piste is a wide strip that runs down-left, and only skiers go on it. */
const PISTE = { c: 1010, half: 92 };
const across = (x: number, y: number) => y - PISTE.c + 0.5 * (x - 500);

export const ski: SceneDef = {
  name: 'The ski slope',
  palette: { ...PICNIC, ground: 0xe6eef4, groundAlt: 0xdbe6ef, path: 0xf6fafc, leaf: [0x4f8a7c, 0x5f9c8a, 0x3f7770], stone: 0xc9d3de },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'crash',
  dress: (look, rng, p) => ({ ...look, balloon: null, dress: false, glasses: false, goggles: rng() > 0.62, skis: rng() > 0.6 ? pick(rng, p.clothes) : undefined }),
  build(p) {
    const kit = new Kit(p, 143);
    const { g, rng } = kit;
    kit.patches(50);
    tile(g, 500, PISTE.c, PISTE.half, 1900, p.path);
    for (let i = 0; i < 26; i++) tile(g, ...corner(500, PISTE.c, range(rng, -80, 80), range(rng, -1500, 1500)), 1.6, range(rng, 40, 130), p.groundAlt);

    const snowPine = (x: number, y: number, s = range(rng, 0.85, 1.3)) => {
      const q = kit.pine(x, y, s, pick(rng, p.leaf));
      const cap = (h: number, a: number, top: number) => q.poly([-a * 0.9, -h + a * 0.42, 0, -h + a * 0.95, a * 0.9, -h + a * 0.42, 0, -top].map(n => n * s)).fill(p.paper);
      cap(58, 17, 81);
      return q;
    };
    kit.box(230, 480, 62, 62, 112, q => { // lodge
      block(q, 0, 0, 62, 62, 54, p.wood);
      for (const h of [12, 24, 36]) { leftPanel(q, 62, -62, 62, h, h + 1.6, shade(p.wood, 0.7)); }
      leftPanel(q, 62, -48, -20, 16, 40, 0xffe3a0); leftPanel(q, 62, 16, 46, 16, 40, 0xffe3a0); leftPanel(q, 62, -11, 8, 0, 38, p.accent);
      const l = corner(0, -50, -70, 70), f = corner(0, -50, 70, 70), r = corner(0, -50, 70, -70), t1 = corner(0, -104, -70, 0), t2 = corner(0, -104, 70, 0);
      q.poly([...f, ...r, ...t2]).fill(shade(p.wood, 0.72)).poly([...l, ...f, ...t2, ...t1]).fill(p.paper).poly([l[0], l[1], f[0], f[1], f[0], f[1] + 6, l[0], l[1] + 6]).fill(p.stone);
      block(q, ...corner(0, -76, -30, 20), 8, 8, 34, p.accent);
    });
    for (const [x, y] of [[420, 600], [130, 690], [330, 740]]) kit.table(x, y, p.accent);

    const snowman = (x: number, y: number) => kit.prop(x, y, 14, 46, q => {
      q.circle(0, -11, 13).fill(p.paper).circle(0, -28, 10).fill(p.paper).circle(0, -42, 7.6).fill(p.paper);
      q.poly([2, -43, 13, -40, 2, -39]).fill(0xf08a4b).circle(-1, -45, 1.2).circle(4, -45, 1.2).circle(1, -30, 1.3).circle(1, -24, 1.3).fill(p.ink);
      q.roundRect(-9, -37, 18, 4, 2).fill(p.accent).rect(-6, -60, 12, 11).rect(-10, -51, 20, 3).fill(p.ink);
    });
    const gate = (x: number, y: number, color: number) => kit.sit(new Graphics().rect(-15, -34, 2.4, 34).rect(13, -34, 2.4, 34).fill(color).rect(-13, -32, 26, 14).fill(color), x, y);
    for (let i = -5; i < 6; i++) gate(...corner(500, PISTE.c, i % 2 ? 38 : -38, i * 95), i % 2 ? p.accent : p.clothes[2]);

    // The chairlift runs beside the piste. Its chairs pass over people's heads.
    const cable = 1260;
    const overlay = new Container();
    const wire = new Graphics();
    for (const off of [-12, 12]) { const a = corner(500, cable - 96, off, -1900), b = corner(500, cable - 96, off, 1900); wire.moveTo(...a).lineTo(...b); }
    wire.stroke({ color: p.ink, width: 1.6 });
    overlay.addChild(wire);
    for (let i = -7; i < 8; i++) kit.prop(...corner(500, cable, 0, i * 190), 7, 100, q => { block(q, 0, 0, 5, 5, 98, p.stone); block(q, 0, 0, 24, 4, 5, p.ink, 95); });
    const chairs = Array.from({ length: 22 }, (_, i) => {
      const color = i % 2 ? p.accent : p.clothes[2];
      const q = new Graphics().rect(-1, 0, 2, 26).fill(p.ink).roundRect(-13, 24, 26, 14, 4).fill(shade(color, 0.85)).roundRect(-13, 36, 26, 6, 3).fill(color);
      if (i % 3) q.roundRect(-8, 14, 14, 20, 5).fill(p.clothes[(i * 2) % 6]).circle(-1, 9, 6.6).fill(0xf3cdaa).arc(-1, 7.4, 7, Math.PI, 0).fill(p.clothes[(i + 3) % 6]).rect(-7, 40, 4, 9).rect(1, 40, 4, 9).fill(p.ink);
      overlay.addChild(q);
      return { q, side: i % 2 ? 1 : -1, at: Math.floor(i / 2) * 340 };
    });

    const busy = (x: number, y: number) => Math.abs(across(x, y)) < PISTE.half + 40 || Math.abs(y - cable + 0.5 * (x - 500)) < 46;
    kit.scatter(4, 40, snowman, busy);
    kit.scatter(34, 40, (x, y) => snowPine(x, y), busy);
    kit.scatter(5, 26, (x, y) => kit.rock(x, y, range(rng, 0.8, 1.2)), busy);
    kit.outskirts(480, (x, y) => snowPine(x, y), busy);

    // Skiers glide down the piste all day.
    const skiers: { person: Person; lane: number; at: number; speed: number }[] = [];
    const balls = new Burst();
    let time = 0;
    return kit.scene({
      overlay,
      blocked: (x, y) => Math.abs(across(x, y)) < PISTE.half + 6,
      update(dt, host) {
        time += dt;
        if (!skiers.length) for (let i = 0; i < 9; i++) {
          const person = new Person(host.atlas, { ...randomLook(rng, p), balloon: null, dress: false, goggles: true, skis: pick(rng, p.clothes) }, 'crowd');
          host.sorted.addChild(person);
          person.face(-1, false);
          skiers.push({ person, lane: range(rng, -50, 50), at: i * 290 - 1300, speed: range(rng, 130, 190) });
        }
        for (const s of skiers) {
          s.at += s.speed * dt;
          if (s.at > 1300) s.at = -1300;
          const [x, y] = corner(500, PISTE.c, s.lane + Math.sin(s.at / 70) * 26, s.at);
          s.person.position.set(x, y);
          s.person.rotation = Math.cos(s.at / 70) * 0.14;
          s.person.zIndex = y;
        }
        for (const c of chairs) {
          const at = ((c.at + c.side * time * 46) % 3740 + 3740) % 3740 - 1870;
          c.q.position.set(...corner(500, cable - 97, c.side * 12, at));
        }
        balls.update(dt);
      },
      event(host) {
        for (const [x, y] of [[300, 1500], [760, 620], [620, 1500]]) {
          balls.throw(host, 36, () => new Graphics().circle(0, 0, range(host.rng, 3.4, 6)).fill(p.paper).stroke({ color: p.stone, width: 1 }), x, y - 30, { spread: 240, up: 380, drop: [-80, 130], life: [1.6, 3.2] });
          for (const person of host.people) if (Math.hypot(person.x - x, (person.y - y) * 2) < 220) { if (rng() < 0.5) person.cheer = 3; else host.dash(person, person.x < x ? -1 : 1, person.y < y ? -1 : 1, 80); }
        }
      },
    });
  },
};
