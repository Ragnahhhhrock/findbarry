import { Container, Graphics } from 'pixi.js';
import { type Palette, shade } from './palettes';
import { mulberry32, pick, range } from './rng';

export const WORLD = { w: 1000, h: 1800 };

/** Blocks walking. Radius is measured across the ground, so y counts double. */
export interface Obstacle { x: number; y: number; r: number; /** Height that can hide someone behind it. */ h: number }

export interface Scene {
  ground: Container;
  props: Container[];
  obstacles: Obstacle[];
  pond: { x: number; y: number; r: number };
}

/** Isometric axes on screen: u runs down-right, v runs down-left. */
const corner = (x: number, y: number, a: number, b: number): [number, number] => [x + a - b, y + (a + b) / 2];

export function tile(g: Graphics, x: number, y: number, a: number, b: number, color: number) {
  return g.poly([...corner(x, y, -a, -b), ...corner(x, y, a, -b), ...corner(x, y, a, b), ...corner(x, y, -a, b)]).fill(color);
}

/** A block with three flat shaded faces, standing on z above (x, y). */
export function block(g: Graphics, x: number, y: number, a: number, b: number, h: number, color: number, z = 0) {
  const base = y - z;
  const left = corner(x, base, -a, b), front = corner(x, base, a, b), right = corner(x, base, a, -b);
  g.poly([left[0], left[1], front[0], front[1], front[0], front[1] - h, left[0], left[1] - h]).fill(shade(color, 0.88));
  g.poly([front[0], front[1], right[0], right[1], right[0], right[1] - h, front[0], front[1] - h]).fill(shade(color, 0.76));
  return tile(g, x, base - h, a, b, color);
}

function pyramid(g: Graphics, x: number, y: number, a: number, h: number, color: number, z = 0) {
  const base = y - z;
  const left = corner(x, base, -a, a), front = corner(x, base, a, a), right = corner(x, base, a, -a);
  g.poly([left[0], left[1], front[0], front[1], x, base - h]).fill(color);
  return g.poly([front[0], front[1], right[0], right[1], x, base - h]).fill(shade(color, 0.82));
}

const softShadow = (g: Graphics, x: number, y: number, r: number) => g.ellipse(x + 5, y + 2, r, r / 2).fill({ color: 0x141432, alpha: 0.12 });

export function buildPark(p: Palette): Scene {
  const rng = mulberry32(7);
  const ground = new Container();
  const props: Container[] = [];
  const obstacles: Obstacle[] = [];
  const g = new Graphics();
  ground.addChild(g);

  g.rect(-3000, -2000, 7000, 6000).fill(p.ground);
  for (let i = 0; i < 46; i++) tile(g, range(rng, -100, 1100), range(rng, -50, 1850), range(rng, 30, 90), range(rng, 30, 90), p.groundAlt);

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
  obstacles.push({ x: pond.x, y: pond.y, r: pond.r + 22, h: 0 });

  const prop = (x: number, y: number, r: number, h: number, draw: (q: Graphics) => void) => {
    const q = new Graphics();
    softShadow(q, 0, 0, r);
    draw(q);
    q.position.set(x, y);
    q.zIndex = y;
    props.push(q);
    if (r > 0 && x > -60 && x < WORLD.w + 60) obstacles.push({ x, y, r: r + 9, h });
  };

  const cubeTree = (x: number, y: number, s: number, color: number) => prop(x, y, 17 * s, 84 * s, q => {
    block(q, 0, 0, 4 * s, 4 * s, 24 * s, p.wood);
    block(q, 0, 0, 18 * s, 18 * s, 38 * s, color, 20 * s);
    block(q, 0, 0, 10 * s, 10 * s, 14 * s, color, 58 * s);
  });
  const pine = (x: number, y: number, s: number, color: number) => prop(x, y, 17 * s, 88 * s, q => {
    block(q, 0, 0, 4 * s, 4 * s, 16 * s, p.wood);
    pyramid(q, 0, 0, 20 * s, 44 * s, color, 12 * s);
    pyramid(q, 0, 0, 15 * s, 42 * s, color, 38 * s);
  });
  const tree = (x: number, y: number) => (rng() < 0.55 ? cubeTree : pine)(x, y, range(rng, 0.85, 1.25), pick(rng, p.leaf));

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

  const bench = (x: number, y: number) => prop(x, y, 25, 24, q => {
    block(q, 0, 0, 24, 6, 9, p.wood);
    block(q, 4, -4, 24, 1.5, 11, p.wood, 9);
  });
  for (const [x, y] of [[330, 720], [690, 1100], [180, 860], [830, 850], [420, 1200], [620, 420]]) bench(x, y);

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

  const lamp = (x: number, y: number) => prop(x, y, 5, 62, q => {
    q.rect(-1.6, -58, 3.2, 58).fill(p.ink);
    block(q, 0, 0, 5, 5, 9, p.paper, 56);
  });
  for (const [x, y] of [[372, 890], [628, 890], [250, 730], [770, 1080], [110, 210], [900, 1690]]) lamp(x, y);

  // Trees fill what's left, keeping off the paths and away from other props.
  const onPath = (x: number, y: number) => {
    const near = (cx: number, cy: number, slope: number, w: number) => Math.abs((y - cy) - slope * (x - cx)) < w;
    return near(500, 900, 0.5, 66) || near(500, 900, -0.5, 66) || near(500, 330, 0.5, 48) || near(500, 1500, -0.5, 48);
  };
  let placed = 0;
  for (let i = 0; i < 900 && placed < 40; i++) {
    const x = range(rng, 20, 980), y = range(rng, 90, 1790);
    if (onPath(x, y) || obstacles.some(o => Math.hypot(o.x - x, (o.y - y) * 2) < o.r + 58)) continue;
    tree(x, y); placed++;
  }
  // Woodland beyond the playable area, seen on wide or tall screens.
  for (let i = 0; i < 520; i++) {
    const x = range(rng, -1300, 2300), y = range(rng, -500, 2350);
    if ((x > -70 && x < WORLD.w + 70 && y > -40 && y < WORLD.h + 110) || onPath(x, y)) continue;
    tree(x, y);
  }
  return { ground, props, obstacles, pond };
}
