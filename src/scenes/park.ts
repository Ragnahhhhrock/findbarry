import { Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, corner, Kit, type SceneDef, tile } from './kit';

export const park: SceneDef = {
  name: 'The park',
  palette: PICNIC,
  hat: 'Yellow bucket hat',
  top: 'Teal jumper',
  sound: 'birds',
  build,
};

function build(p: SceneDef['palette']) {
  const kit = new Kit(p, 7);
  const { g, rng } = kit;
  const prop = kit.prop.bind(kit);
  kit.patches(46);

  // Two long paths cross at the bandstand plaza, with a third near the top.
  tile(g, 500, 900, 1900, 42, p.path);
  tile(g, 500, 900, 42, 1900, p.path);
  tile(g, 500, 330, 1900, 26, p.path);
  tile(g, 500, 1500, 26, 1900, p.path);
  g.ellipse(500, 900, 210, 105).fill(p.path);
  g.ellipse(500, 900, 176, 88).fill(shade(p.path, 0.95));

  const pond = { x: 720, y: 1290, r: 165 };
  g.ellipse(pond.x, pond.y, pond.r + 13, (pond.r + 13) / 2).fill(p.stone);
  g.ellipse(pond.x, pond.y, pond.r, pond.r / 2).fill(shade(p.water, 0.88));
  g.ellipse(pond.x, pond.y + 5, pond.r - 3, pond.r / 2 - 5).fill(p.water);
  for (const [dx, dy, w] of [[-60, -20, 44], [30, 18, 60], [70, -28, 30], [-30, 42, 36]]) g.roundRect(pond.x + dx, pond.y + dy, w, 4, 2).fill(p.waterLight);
  kit.obstacles.push({ x: pond.x, y: pond.y, r: pond.r + 22, h: 0 });

  const tree = (x: number, y: number) => kit[rng() < 0.55 ? 'cubeTree' : 'pine'](x, y, range(rng, 0.85, 1.25), pick(rng, p.leaf));

  prop(500, 900, 74, 150, q => { // bandstand
    q.ellipse(0, 6, 78, 39).fill(shade(p.stone, 0.8));
    q.ellipse(0, 0, 78, 39).fill(p.stone);
    for (const [x, y] of [[-52, -14], [52, -14], [0, -30]]) q.rect(x - 2.5, y - 72, 5, 72).fill(shade(p.wood, 0.85));
    for (const [x, y] of [[-40, 20], [40, 20]]) q.rect(x - 2.5, y - 82, 5, 82).fill(p.wood);
    q.ellipse(0, -72, 80, 38).fill(shade(p.accent, 0.72));
    q.moveTo(-80, -74).lineTo(0, -138).lineTo(0, -36).arcToSvg(80, 38, 0, 0, 1, -80, -74).fill(p.accent);
    q.moveTo(80, -74).lineTo(0, -138).lineTo(0, -36).arcToSvg(80, 38, 0, 0, 0, 80, -74).fill(shade(p.accent, 0.86));
    q.circle(0, -140, 5).fill(p.paper);
  });

  prop(215, 1130, 46, 92, q => { // ice cream kiosk
    block(q, 0, 0, 32, 32, 52, p.paper);
    q.poly([-26, -16, -8, -7, -8, -29, -26, -38]).fill(p.ink);
    q.poly([8, -7, 26, -16, 26, -38, 8, -29]).fill(shade(p.accent, 0.9));
    block(q, 0, 0, 38, 38, 8, p.accent, 52);
    q.poly([-7, -74, 7, -74, 0, -54]).fill(p.wood);
    q.circle(0, -80, 10).fill(p.paper);
  });

  prop(790, 560, 62, 14, q => { // sandpit
    block(q, 0, 0, 50, 50, 9, p.wood);
    tile(q, 0, -9, 43, 43, p.path);
    block(q, -6, -12, 9, 9, 12, shade(p.path, 0.95));
    block(q, 14, -4, 6, 6, 9, p.accent);
  });

  for (const [x, y] of [[330, 720], [690, 1100], [180, 860], [830, 850], [420, 1200], [620, 420]]) kit.bench(x, y);

  const blanket = (x: number, y: number, color: number) => {
    tile(g, x, y, 30, 30, color);
    tile(g, x, y, 30, 6, p.paper);
    tile(g, x, y, 6, 30, p.paper);
    prop(x, y, 9, 10, q => { block(q, 0, 0, 8, 6, 9, p.wood); });
  };
  blanket(250, 520, p.accent); blanket(380, 1420, p.clothes[4]); blanket(840, 1000, p.accent); blanket(560, 160, p.clothes[3]);

  const bed = (x: number, y: number) => prop(x, y, 34, 12, q => {
    block(q, 0, 0, 30, 14, 7, p.stone);
    tile(q, 0, -7, 27, 11, p.leaf[0]);
    for (let i = 0; i < 11; i++) {
      const [fx, fy] = corner(0, -10, range(rng, -24, 24), range(rng, -8, 8));
      q.circle(fx, fy, 2.6).fill(pick(rng, [p.accent, p.paper, p.clothes[3]]));
    }
  });
  bed(300, 1000); bed(690, 800); bed(150, 1560); bed(470, 1640);

  for (const [x, y] of [[372, 890], [628, 890], [250, 730], [770, 1080], [110, 210], [900, 1690]]) kit.lamp(x, y);

  // Trees fill what's left, keeping off the paths and away from other props.
  const onPath = (x: number, y: number) => {
    const near = (cx: number, cy: number, slope: number, w: number) => Math.abs((y - cy) - slope * (x - cx)) < w;
    return near(500, 900, 0.5, 66) || near(500, 900, -0.5, 66) || near(500, 330, 0.5, 48) || near(500, 1500, -0.5, 48);
  };
  kit.scatter(40, 58, tree, onPath);
  kit.outskirts(520, tree, onPath);

  const ducks = Array.from({ length: 5 }, () => {
    const duck = new Graphics();
    duck.ellipse(0, 0, 8, 4.5).fill(p.paper);
    duck.circle(6, -6, 3.8).fill(p.paper);
    duck.poly([9, -7, 13.5, -5.5, 9, -4.5]).fill(p.accent);
    kit.ground.addChild(duck);
    return { duck, angle: Math.random() * 6.3, r: range(Math.random, 45, 125), speed: range(Math.random, 0.08, 0.2) * pick(Math.random, [-1, 1]) };
  });
  return kit.scene({
    update(dt) {
      for (const d of ducks) {
        d.angle += d.speed * dt;
        d.duck.position.set(pond.x + Math.cos(d.angle) * d.r, pond.y + Math.sin(d.angle) * d.r / 2);
        d.duck.scale.x = Math.sin(d.angle) * d.speed > 0 ? -1 : 1;
      }
    },
  });
}
