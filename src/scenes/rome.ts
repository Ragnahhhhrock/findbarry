import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, column, corner, Kit, leftPanel, pyramid, type SceneDef, tile } from './kit';

const TRACK = { x: 500, y: 960, outer: 470, inner: 330 };
/** How far out from the middle of the circus a point is, where the ground is seen at half height. */
const reach = (x: number, y: number) => Math.hypot(x - TRACK.x, (y - TRACK.y) * 2);
const RACE_SECONDS = 11;

export const rome: SceneDef = {
  name: 'Ancient Rome',
  palette: {
    ...PICNIC, ground: 0xd9c6a6, groundAlt: 0xd1bc99, path: 0xeae0cd, stone: 0xf3eee3, wood: 0xa9764f, accent: 0xc8553d,
    leaf: [0x7f9b6b, 0x6b8a5e, 0x92a878], clothes: [0xc8553d, 0xf6f1e6, 0x8c6a9e, 0xb98560, 0xe0a59a, 0x7c5a4a],
  },
  hat: 'Yellow laurel wreath',
  top: 'Teal toga',
  sound: 'chariots',
  dress: look => ({
    ...look, dress: true, sash: true, glasses: false, bag: null, balloon: null,
    hat: look.hat === 'bucket' ? 'wreath' : look.hat === 'none' ? 'none' : 'helmet',
    hair: look.hat === 'bucket' ? 'short' : look.hair,
  }),
  build(p) {
    const kit = new Kit(p, 58);
    const { g, rng } = kit;
    kit.patches(44);
    tile(g, 500, 260, 1900, 44, p.path);
    tile(g, 500, 1610, 44, 1900, p.path);
    // Paving stones along the roads.
    for (let i = 0; i < 150; i++) {
      const along = range(rng, -1500, 1500), across = pick(rng, [-26, 0, 26]);
      if (i % 2) tile(g, ...corner(500, 260, along, across), 15, 9, shade(p.path, 0.95)); else tile(g, ...corner(500, 1610, across, along), 9, 15, shade(p.path, 0.95));
    }

    // The circus: a ring of sand with a low wall on each side.
    const sand = 0xe3b98d;
    g.ellipse(TRACK.x, TRACK.y, TRACK.outer + 16, (TRACK.outer + 16) / 2).fill(shade(p.stone, 0.84));
    g.ellipse(TRACK.x, TRACK.y - 7, TRACK.outer + 16, (TRACK.outer + 16) / 2).fill(p.stone);
    g.ellipse(TRACK.x, TRACK.y, TRACK.outer, TRACK.outer / 2).fill(sand);
    for (const r of [365, 400, 435]) g.ellipse(TRACK.x, TRACK.y, r, r / 2).stroke({ color: shade(sand, 0.93), width: 2.5 });
    g.ellipse(TRACK.x, TRACK.y, TRACK.inner, TRACK.inner / 2).fill(shade(p.stone, 0.84));
    g.ellipse(TRACK.x, TRACK.y - 7, TRACK.inner, TRACK.inner / 2).fill(p.stone);
    g.ellipse(TRACK.x, TRACK.y - 7, TRACK.inner - 14, TRACK.inner / 2 - 7).fill(p.groundAlt);

    kit.prop(500, 960, 34, 170, q => { // obelisk on the island
      block(q, 0, 0, 30, 30, 10, p.stone); block(q, 0, 0, 22, 22, 14, p.stone, 10);
      block(q, 0, 0, 10, 10, 104, p.accent, 24);
      for (const h of [44, 66, 88, 108]) leftPanel(q, 10, -6, 6, h, h + 6, p.stone);
      pyramid(q, 0, 0, 10, 22, p.stone, 128);
    });
    const statue = (x: number, y: number) => kit.prop(x, y, 17, 78, q => {
      const marble = shade(p.stone, 0.98);
      block(q, 0, 0, 14, 14, 24, p.stone);
      q.poly([-9, -26, 9, -26, 6, -52, -6, -52]).fill(marble).poly([1, -26, 9, -26, 6, -52, 1, -52]).fill(shade(marble, 0.86));
      q.circle(0, -59, 7).fill(marble).moveTo(5, -48).lineTo(16, -64).stroke({ color: marble, width: 4.5, cap: 'round' });
    });
    statue(330, 960); statue(670, 960); statue(430, 890); statue(570, 1030);

    const temple = (x: number, y: number, n: number) => kit.box(x, y, 78, 78, 128, q => {
      block(q, 0, 0, 78, 78, 7, p.stone); block(q, 0, 0, 70, 70, 7, p.stone, 7);
      block(q, 0, 0, 44, 44, 62, shade(p.accent, 1.06), 14);
      for (let i = 0; i < n; i++) {
        const s = -58 + i * 116 / (n - 1);
        if (i < n - 1) column(q, ...corner(0, 0, 58, s), 6, 62, p.stone, 14);
        column(q, ...corner(0, 0, s, 58), 6, 62, p.stone, 14);
      }
      block(q, 0, 0, 68, 68, 11, p.stone, 76);
      // Roof, with the pediment facing front-left.
      const l = corner(0, -87, -68, 68), f = corner(0, -87, 68, 68), r = corner(0, -87, 68, -68), t = corner(0, -125, 0, 68), back = corner(0, -125, 0, -68);
      q.poly([...t, ...f, ...r, ...back]).fill(shade(p.accent, 0.84));
      q.poly([...l, ...f, ...t]).fill(shade(p.stone, 0.94));
      q.poly([l[0] + 26, l[1] + 7, f[0] - 26, f[1] - 19, t[0], t[1] + 11]).fill(p.accent);
    });
    temple(215, 480, 5); temple(800, 1500, 5);

    const awnings = [p.accent, p.clothes[2], p.clothes[4]];
    for (const [i, [x, y]] of [[560, 420], [690, 490], [860, 560], [190, 1330], [330, 1395], [450, 1480]].entries()) kit.stall(x, y, awnings[i % 3], pick(rng, [p.leaf[0], p.accent, p.clothes[2]]));

    const jars = (x: number, y: number) => kit.prop(x, y, 14, 26, q => {
      for (const [dx, dy] of [[-11, -5], [11, -3], [0, 4]]) q.poly([dx - 6, dy - 15, dx + 6, dy - 15, dx + 2, dy, dx - 2, dy]).ellipse(dx, dy - 15, 6, 5).fill(shade(p.wood, dx > 0 ? 1 : 1.15)).rect(dx - 2, dy - 25, 4, 7).fill(p.wood).rect(dx - 3.6, dy - 27, 7.2, 2.6).fill(p.stone);
    });
    const banner = (x: number, y: number) => kit.prop(x, y, 5, 88, q => {
      q.rect(-1.8, -86, 3.6, 86).fill(p.wood).rect(-15, -84, 30, 3.4).fill(p.wood);
      q.poly([-13, -80, 13, -80, 13, -42, 0, -50, -13, -42]).fill(p.accent).circle(0, -65, 5.5).fill(p.stone);
    });
    const ruin = (x: number, y: number) => kit.prop(x, y, 12, 70, q => {
      const h = pick(rng, [34, 60, 72]);
      block(q, 0, 0, 11, 11, 6, p.stone); column(q, 0, 0, 7, h, p.stone, 6);
      if (h > 60) block(q, 0, 0, 10, 10, 6, p.stone, h + 6);
    });
    const cypress = (x: number, y: number, s = range(rng, 0.9, 1.25)) => kit.prop(x, y, 12 * s, 100 * s, q => {
      const color = pick(rng, p.leaf);
      block(q, 0, 0, 3, 3, 10, p.wood);
      q.ellipse(0, -52 * s, 13 * s, 46 * s).fill(color);
      q.moveTo(0, -98 * s).bezierCurveTo(17 * s, -80 * s, 17 * s, -24 * s, 0, -6 * s).fill(shade(color, 0.85));
    });

    const busy = (x: number, y: number) => {
      const r = reach(x, y);
      return (r > TRACK.inner - 40 && r < TRACK.outer + 60) || Math.abs(y - 260 - 0.5 * (x - 500)) < 62 || Math.abs(y - 1610 + 0.5 * (x - 500)) < 62;
    };
    let n = 0;
    kit.scatter(40, 38, (x, y) => [cypress, jars, banner, ruin, cypress][n++ % 5](x, y), busy);
    kit.outskirts(330, (x, y) => (rng() < 0.72 ? cypress(x, y) : ruin(x, y)), busy);

    const teams = [p.accent, p.clothes[2], p.leaf[1], p.stone].map((color, i) => new Chariot(color, 350 + i * 34, i * 0.42, p));
    for (const t of teams) kit.props.push(t);
    let race = Infinity;
    return kit.scene({
      blocked: (x, y) => { const r = reach(x, y); return r > TRACK.inner - 12 && r < TRACK.outer + 24; },
      update(dt) {
        race += dt;
        // They trot between races and gallop during one.
        const pace = race < RACE_SECONDS ? 1 + 3.4 * Math.sin(race / RACE_SECONDS * Math.PI) : 1;
        for (const t of teams) t.drive(dt, pace);
      },
      event() { race = 0; },
    });
  },
};

class Chariot extends Container {
  private legs: Graphics[] = [];
  private horses = new Container();
  private phase = 0;

  constructor(color: number, private radius: number, private turn: number, p: SceneDef['palette']) {
    super();
    this.addChild(new Graphics().ellipse(0, 0, 46, 11).fill({ color: 0x141432, alpha: 0.13 }));
    const coat = pick(Math.random, [p.wood, 0x5b4037, 0xe9dfd0]);
    for (const dy of [-7, 0]) for (const x of [10, 16, 32, 38]) {
      const leg = new Graphics().roundRect(x, dy - 14, 4, 14.5, 1.6).fill(shade(coat, dy ? 0.72 : 0.84));
      this.legs.push(leg); this.addChild(leg);
    }
    for (const dy of [-7, 0]) this.horses.addChild(new Graphics()
      .poly([9, dy - 26, 1, dy - 15, 4, dy - 13, 13, dy - 22]).fill(shade(coat, 0.6))
      .roundRect(8, dy - 29, 36, 17, 7).fill(shade(coat, dy ? 0.88 : 1))
      .poly([35, dy - 26, 45, dy - 46, 53, dy - 42, 45, dy - 17]).fill(shade(coat, dy ? 0.88 : 1))
      .roundRect(43, dy - 47, 17, 9, 4).fill(shade(coat, dy ? 0.82 : 0.94))
      .poly([33, dy - 28, 43, dy - 49, 47, dy - 48, 38, dy - 25]).fill(shade(coat, 0.6))
      .circle(50, dy - 43, 1.3).fill(p.ink)
      .rect(20, dy - 29, 5, 17).fill(color));
    this.addChild(this.horses);
    // Driver, then the cart in front of the driver's legs.
    this.addChild(new Graphics()
      .roundRect(-32, -46, 14, 26, 5).fill(color).circle(-25, -53, 7.4).fill(0xe0a97c)
      .arc(-25, -54.5, 8.4, Math.PI, 0).fill(p.stone).roundRect(-27, -68, 4, 8, 2).fill(p.accent)
      .moveTo(-20, -38).lineTo(38, -30).stroke({ color: p.ink, width: 1.4 })
      .poly([-42, -30, -14, -34, -10, -10, -40, -10]).fill(color).poly([-42, -30, -14, -34, -13.5, -30, -41.7, -26]).fill(p.stone)
      .circle(-27, -9, 10).fill(p.wood).circle(-27, -9, 6.6).fill(shade(color, 0.8)).circle(-27, -9, 2.4).fill(p.stone));
    this.drive(0, 1);
  }

  drive(dt: number, pace: number) {
    this.turn += dt * pace * 75 / this.radius;
    this.phase += dt * pace * 7;
    this.position.set(TRACK.x + Math.cos(this.turn) * this.radius, TRACK.y + Math.sin(this.turn) * this.radius / 2);
    this.zIndex = this.y;
    this.scale.x = Math.sin(this.turn) > 0 ? -1 : 1;
    this.legs.forEach((leg, i) => { leg.y = -Math.max(0, Math.sin(this.phase + i * 1.9)) * 4; });
    this.horses.y = -Math.abs(Math.sin(this.phase / 2)) * 2;
  }
}
