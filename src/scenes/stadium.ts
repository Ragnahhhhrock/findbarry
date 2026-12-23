import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { Person, randomLook } from '../person';
import { pick, range } from '../rng';
import { block, Burst, column, corner, Kit, leftPanel, onTile, type SceneDef, spread, throwConfetti, tile } from './kit';

const PITCH = { x: 500, y: 930, a: 262, b: 186 };

export const stadium: SceneDef = {
  name: 'The stadium',
  palette: { ...PICNIC, ground: 0xb9bdca, groundAlt: 0xafb4c3, path: 0xcdd0da, stone: 0xe4e6ec, leaf: [0x5fa777, 0x6fb383, 0x4b9070], clothes: [0xe8705a, 0xf4f0e6, 0x4a5a86, 0xeba6a0, 0x8c6a9e, 0xb5533f] },
  hat: 'Yellow bucket hat', top: 'Teal jumper', sound: 'cheer',
  dress: (look, rng, p) => ({ ...look, balloon: null, scarf: rng() > 0.4 ? pick(rng, [p.accent, p.clothes[2]]) : undefined }),
  build(p) {
    const kit = new Kit(p, 159);
    const { g, rng } = kit;
    // Terraces: rows of seats in club colours, running round the ground.
    for (let row = 0; row < 26; row++) {
      const d = 60 + row * 46;
      for (const [cx, cy, a, b] of [[...corner(PITCH.x, PITCH.y, 0, -PITCH.b - d), 1900, 15], [...corner(PITCH.x, PITCH.y, 0, PITCH.b + d), 1900, 15], [...corner(PITCH.x, PITCH.y, -PITCH.a - d, 0), 15, PITCH.b + d], [...corner(PITCH.x, PITCH.y, PITCH.a + d, 0), 15, PITCH.b + d]]) tile(g, cx, cy, a, b, row % 6 < 3 ? p.groundAlt : p.path);
    }
    for (let i = 0; i < 620; i++) {
      const x = range(rng, -900, 1900), y = range(rng, -300, 2200);
      if (onTile(x, y, PITCH.x, PITCH.y, PITCH.a + 60, PITCH.b + 60)) continue;
      tile(g, x, y, 7, 7, rng() < 0.5 ? shade(p.accent, 1.05) : p.clothes[2]);
    }
    // The pitch, mown in stripes.
    tile(g, PITCH.x, PITCH.y, PITCH.a + 34, PITCH.b + 34, shade(p.accent, 0.95));
    tile(g, PITCH.x, PITCH.y, PITCH.a + 14, PITCH.b + 14, p.leaf[0]);
    for (let i = 0; i < 8; i++) tile(g, ...corner(PITCH.x, PITCH.y, -PITCH.a + (i + 0.5) * PITCH.a / 4, 0), PITCH.a / 8, PITCH.b, i % 2 ? p.leaf[0] : p.leaf[1]);
    const line = (u: number, v: number, a: number, b: number) => tile(g, ...corner(PITCH.x, PITCH.y, u, v), a, b, p.paper);
    for (const s of [-1, 1]) {
      line(0, s * PITCH.b, PITCH.a, 1.6); line(s * PITCH.a, 0, 1.6, PITCH.b);
      line(s * (PITCH.a - 60), 0, 1.6, 70); for (const v of [-70, 70]) line(s * (PITCH.a - 30), v, 30, 1.6);
    }
    line(0, 0, 1.6, PITCH.b);
    g.ellipse(PITCH.x, PITCH.y, 72, 36).stroke({ color: p.paper, width: 3 });
    for (const s of [-1, 1]) for (const v of [-20, 0, 20]) kit.sit((() => {
      const q = new Graphics();
      block(q, 0, 0, 7, 10.2, 32, p.paper);
      return Object.assign(q, { alpha: 0.72 });
    })(), ...corner(PITCH.x, PITCH.y, s * (PITCH.a + 6), v));

    const light = (x: number, y: number) => kit.prop(x, y, 14, 190, q => {
      column(q, 0, 0, 5, 150, p.stone); block(q, 0, 0, 10, 10, 8, p.ink);
      q.poly([-34, -196, 34, -162, 34, -124, -34, -158]).fill(p.ink);
      for (let i = 0; i < 8; i++) q.circle(-25 + (i % 4) * 17, -184 + (i % 4) * 8.5 + (i > 3 ? 18 : 0), 6).fill(0xfff3c9);
    }, { w: 36 });
    light(70, 620); light(930, 560); light(80, 1430); light(930, 1500);
    kit.prop(500, 330, 20, 150, q => { // scoreboard
      const [ax, ay] = corner(0, 0, -66, 0), [bx, by] = corner(0, 0, 66, 0);
      q.rect(ax + 14, ay - 60, 6, 66).rect(bx - 20, by - 70, 6, 66).fill(p.ink);
      block(q, 0, 0, 70, 7, 74, p.ink, 58);
      leftPanel(q, 7, -54, -14, 76, 116, p.accent); leftPanel(q, 7, 14, 54, 76, 116, p.clothes[2]);
      for (const s of [-34, 34]) leftPanel(q, 7, s - 3, s + 3, 82, 110, p.paper);
    }, { a: 72, b: 12 });
    const kiosk = (x: number, y: number, color: number) => kit.stall(x, y, color, p.wood);
    kiosk(170, 480, p.accent); kiosk(830, 1420, p.clothes[2]); kiosk(250, 1500, p.accent); kiosk(740, 420, p.clothes[2]);
    const flag = (x: number, y: number) => kit.prop(x, y, 5, 80, q => { q.rect(-1.5, -80, 3, 80).fill(p.ink).poly([1.5, -80, 34, -72, 1.5, -56]).fill(rng() < 0.5 ? p.accent : p.clothes[2]); });
    const onPitch = (x: number, y: number) => onTile(x, y, PITCH.x, PITCH.y, PITCH.a + 60, PITCH.b + 60);
    kit.scatter(15, 34, flag, onPitch);
    kit.scatter(9, 40, (x, y) => kit.bench(x, y, p.clothes[2]), onPitch);
    kit.outskirts(70, flag);

    // Two teams chase one ball.
    const players: { person: Person; home: [number, number] }[] = [];
    const ball = kit.sit(new Graphics().circle(0, -5, 5).fill(p.paper).circle(1, -5, 2).fill(p.ink), PITCH.x, PITCH.y);
    let u = 0, v = 0, goalU = 90, goalV = 60, celebrate = 0;
    const confetti = new Burst();
    return kit.scene({
      blocked: (x, y) => onTile(x, y, PITCH.x, PITCH.y, PITCH.a + 36, PITCH.b + 36),
      update(dt, host) {
        if (!players.length) for (let i = 0; i < 14; i++) {
          const red = i % 2 === 0, look = randomLook(rng, p);
          const person = new Person(host.atlas, { ...look, hat: 'none', hair: 'short', dress: false, beard: false, bag: null, balloon: null, glasses: false, top: red ? p.accent : p.clothes[2], shorts: p.paper, legs: look.skin }, 'crowd');
          const home: [number, number] = [(red ? -1 : 1) * range(rng, 10, 220), range(rng, -150, 150)];
          person.position.set(...corner(PITCH.x, PITCH.y, ...home));
          host.sorted.addChild(person);
          players.push({ person, home });
        }
        celebrate -= dt;
        const du = goalU - u, dv = goalV - v, far = Math.hypot(du, dv);
        if (far < 6 && celebrate <= 0) { goalU = range(rng, -210, 210); goalV = range(rng, -150, 150); }
        const step = Math.min(far, 150 * dt);
        if (far > 1) { u += du / far * step; v += dv / far * step; }
        ball.position.set(...corner(PITCH.x, PITCH.y, u, v)); ball.zIndex = ball.y;
        for (const { person, home } of players) {
          const [tx, ty] = corner(PITCH.x, PITCH.y, home[0] * 0.45 + u * 0.6, home[1] * 0.6 + v * 0.5);
          const dx = tx - person.x, dy = ty - person.y, d = Math.hypot(dx, dy);
          person.setWalking(d > 4);
          if (d > 4) { person.x += dx / d * 52 * dt; person.y += dy / d * 52 * dt; person.face(dx > 0 ? 1 : -1, dy < -Math.abs(dx) * 0.3); }
          person.zIndex = person.y;
          person.animate(dt);
        }
        spread(players.map(q => q.person));
        confetti.update(dt);
      },
      event(host) {
        goalU = (rng() < 0.5 ? -1 : 1) * (PITCH.a + 4); goalV = 0; celebrate = 4;
        for (const person of host.people) if (host.rng() < 0.8) person.cheer = range(host.rng, 2.5, 4.5);
        for (const { person } of players) person.cheer = 3;
        for (const [x, y] of [[180, 700], [820, 700], [500, 1450]]) throwConfetti(confetti, host, p, x, y, 40);
      },
    });
  },
};
