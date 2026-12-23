import { Graphics, Text } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { costumeLook } from '../person';
import { pick, range } from '../rng';
import { block, column, corner, Kit, leftPanel, rightPanel, type SceneDef, tile } from './kit';

const LEAN = Math.atan(0.5);

export const convention: SceneDef = {
  name: 'The convention',
  palette: {
    ...PICNIC, ground: 0xc3bcdb, groundAlt: 0xbab2d4, path: 0xe2ddef, stone: 0xf1edf6, wood: 0xb98560,
    leaf: [0x6fae86, 0x5fa777, 0x4b9070],
  },
  hat: 'Yellow bucket hat',
  top: 'Teal jumper',
  crowd: costumeLook,
  build(p) {
    const kit = new Kit(p, 91);
    const { g, rng } = kit;
    for (let i = 0; i < 120; i++) tile(g, ...corner(500, 900, Math.round(range(rng, -16, 16)) * 56, Math.round(range(rng, -16, 16)) * 56), 27, 27, p.groundAlt);
    // Two aisles, wide enough for a marching band, and a red carpet up to the stage.
    tile(g, 500, 330, 1900, 40, p.path);
    tile(g, 500, 1500, 40, 1900, p.path);
    tile(g, ...corner(500, 860, 0, 260), 38, 270, shade(p.accent, 0.94));
    tile(g, ...corner(500, 860, 0, 260), 32, 270, p.accent);

    /** Writes along a block's left face, in the same slant as the face. */
    const sign = (q: Graphics, text: string, size: number, color: number, x: number, y: number, right = false) => {
      const t = new Text({ text, style: { fontFamily: 'system-ui, sans-serif', fontSize: size * 2, fontWeight: '900', fill: color } });
      t.anchor.set(0.5);
      t.scale.set(0.5);
      t.skew.y = right ? -LEAN : LEAN;
      t.position.set(x, y);
      q.addChild(t);
    };

    kit.box(500, 860, 92, 92, 168, q => { // main stage
      block(q, 0, 0, 92, 92, 20, p.clothes[4]);
      leftPanel(q, 92, -92, 92, 0, 5, p.ink); rightPanel(q, 92, -92, 92, 0, 5, p.ink);
      const back = (side: number) => {
        const o = corner(0, -20, -86, -86), e = side < 0 ? corner(0, -20, -86, 86) : corner(0, -20, 86, -86);
        q.poly([o[0], o[1], e[0], e[1], e[0], e[1] - 96, o[0], o[1] - 96]).fill(shade(p.barryTop, side < 0 ? 0.8 : 0.94));
      };
      back(-1); back(1);
      sign(q, 'BARRY', 30, p.barryHat, -84, -86, true);
      sign(q, 'CON', 34, p.barryHat, 88, -88);
      // Winners' podium.
      for (const [v, h, n] of [[-30, 14, '2'], [0, 24, '1'], [30, 9, '3']] as [number, number, string][]) {
        const [x, y] = corner(0, -20, 18, v);
        block(q, x, y, 14, 14, h, p.paper);
        sign(q, n, 9, p.accent, x + 14, y + 8 - h / 2, true);
      }
    });

    const statue = (x: number, y: number, s: number) => kit.prop(x, y, 30 * s, 150 * s, q => { // giant Barry
      block(q, 0, 0, 26 * s, 26 * s, 14 * s, p.stone);
      const z = -14 * s;
      q.roundRect(-17 * s, z - 34 * s, 14 * s, 34 * s, 5 * s).roundRect(3 * s, z - 34 * s, 14 * s, 34 * s, 5 * s).fill(p.ink);
      q.roundRect(-24 * s, z - 80 * s, 48 * s, 54 * s, 15 * s).fill(p.barryTop).roundRect(-33 * s, z - 76 * s, 13 * s, 40 * s, 6 * s).roundRect(20 * s, z - 76 * s, 13 * s, 40 * s, 6 * s).fill(shade(p.barryTop, 0.86));
      q.circle(0, z - 98 * s, 24 * s).fill(0xf3cdaa).circle(-3 * s, z - 97 * s, 3 * s).circle(14 * s, z - 97 * s, 3 * s).fill(p.ink);
      q.ellipse(-1 * s, z - 86 * s, 9 * s, 4.5 * s).ellipse(13 * s, z - 86 * s, 9 * s, 4.5 * s).fill(0x4a3328);
      q.poly([-20, -142, 20, -142, 26, -114, -26, -114].map(n => n * s).map((n, i) => i % 2 ? n + z : n)).fill(p.barryHat);
      q.ellipse(0, z - 142 * s, 20 * s, 6 * s).fill(shade(p.barryHat, 1.03)).ellipse(0, z - 114 * s, 36 * s, 10 * s).fill(shade(p.barryHat, 0.9));
    }, { w: 34 * s });
    statue(190, 610, 1.05); statue(815, 1130, 1.05);

    const booth = (x: number, y: number, color: number, text: string, goods: 'hats' | 'jumpers' | 'moustaches') => kit.box(x, y, 40, 40, 92, q => {
      tile(q, 0, 0, 44, 44, shade(color, 0.92));
      const o = corner(0, 0, -40, -40), l = corner(0, 0, -40, 40), r = corner(0, 0, 40, -40);
      q.poly([...o, ...l, l[0], l[1] - 70, o[0], o[1] - 70]).fill(shade(color, 0.8)).poly([...o, ...r, r[0], r[1] - 70, o[0], o[1] - 70]).fill(color);
      sign(q, text, 14, p.paper, 40, -68);
      block(q, ...corner(0, 0, 10, 24), 30, 9, 18, p.paper); block(q, ...corner(0, 0, 28, -10), 9, 25, 18, p.paper);
      for (let i = 0; i < 4; i++) {
        const [gx, gy] = i < 2 ? corner(0, -18, -8 + i * 22, 24) : corner(0, -18, 28, -26 + (i - 2) * 22);
        if (goods === 'hats') q.ellipse(gx, gy, 9, 3.6).fill(shade(p.barryHat, 0.92)).poly([gx - 6, gy - 1, gx + 6, gy - 1, gx + 4.5, gy - 8, gx - 4.5, gy - 8]).fill(p.barryHat);
        else if (goods === 'jumpers') block(q, gx, gy, 7, 6, 7, p.barryTop);
        else q.ellipse(gx - 4, gy - 3, 5, 2.6).ellipse(gx + 4, gy - 3, 5, 2.6).fill(0x4a3328);
      }
    });
    const colors = [p.accent, p.clothes[2], p.clothes[4], p.clothes[3]];
    const goods = [['HATS', 'hats'], ['KNITS', 'jumpers'], ['TASH', 'moustaches']] as const;
    for (const [i, [x, y]] of [[90, 330], [330, 440], [640, 590], [880, 720], [130, 1000], [640, 210], [860, 330], [130, 1440], [330, 1330], [620, 1200], [870, 1540], [660, 1650], [300, 1740]].entries()) {
      booth(x, y, colors[i % 4], ...(goods[i % 3] as [string, 'hats']));
    }

    const rope = (x: number, y: number) => { for (let i = 0; i < 4; i++) kit.prop(...corner(x, y, i * 30, 0), 5, 24, q => {
      column(q, 0, 0, 2.2, 22, p.barryHat); q.circle(0, -24, 3.4).fill(shade(p.barryHat, 0.95));
      if (i < 3) q.moveTo(0, -20).quadraticCurveTo(15, -1, 30, -5).stroke({ color: p.accent, width: 3 });
    }); };
    rope(390, 1100); rope(560, 740);
    const plant = (x: number, y: number) => kit.prop(x, y, 13, 50, q => {
      block(q, 0, 0, 10, 10, 13, p.paper);
      for (const [dx, h] of [[-9, 34], [9, 36], [0, 46], [-4, 26], [6, 26]]) q.moveTo(0, -12).quadraticCurveTo(dx - 5, -h * 0.7, dx, -h - 6).quadraticCurveTo(dx + 6, -h * 0.6, 0, -12).fill(pick(rng, p.leaf));
    });
    const poster = (x: number, y: number) => kit.prop(x, y, 10, 60, q => {
      q.rect(-15, -10, 3, 10).rect(12, 4, 3, 10).fill(p.ink);
      q.poly([-16, -58, 16, -42, 16, 2, -16, -14]).fill(p.paper).poly([-13, -53, 13, -40, 13, -2, -13, -15]).fill(pick(rng, colors));
      q.ellipse(-4, -28, 5, 2.8).ellipse(5, -24, 5, 2.8).fill(p.paper);
    }, { w: 18 });
    const aisle = (x: number, y: number) => Math.abs(y - 330 - 0.5 * (x - 500)) < 66 || Math.abs(y - 1500 + 0.5 * (x - 500)) < 66 || (Math.abs((x - 500) / 2 + y - 860) < 60 && y > 860 && y < 1160);
    let n = 0;
    kit.scatter(26, 30, (x, y) => (n++ % 2 ? plant : poster)(x, y), aisle);
    let k = 0;
    kit.outskirts(190, (x, y) => {
      if (kit.props.some(o => Math.hypot(o.x - x, (o.y - y) * 2) < 110)) return;
      if (k++ % 3) plant(x, y); else booth(x, y, pick(rng, colors), ...(goods[k % 3 === 1 ? 0 : 2] as [string, 'hats']));
    }, aisle);

    const paper: { q: Graphics; vx: number; vy: number; floor: number; spin: number; life: number }[] = [];
    return kit.scene({
      update(dt) {
        for (let i = paper.length - 1; i >= 0; i--) {
          const c = paper[i];
          c.life -= dt;
          if (c.life <= 0) { c.q.destroy(); paper.splice(i, 1); continue; }
          if (c.q.y < c.floor || c.vy < 0) {
            c.vy = Math.min(75, c.vy + 420 * dt);
            c.q.x += c.vx * dt; c.q.y += c.vy * dt; c.vx *= 1 - dt;
            c.q.rotation += c.spin * dt;
            c.q.scale.y = Math.sin(c.life * 7 + c.spin);
          }
          c.q.alpha = Math.min(1, c.life);
        }
      },
      event(_kind, host) {
        for (const [x, y] of [[500, 700], [220, 1240], [800, 1360]]) for (let i = 0; i < 60; i++) {
          const q = new Graphics().rect(-4, -2.6, 8, 5.2).fill(pick(host.rng, [p.accent, p.paper, p.clothes[4], p.clothes[2], p.clothes[3]]));
          q.position.set(x, y);
          host.sky.addChild(q);
          paper.push({ q, vx: range(host.rng, -260, 260), vy: range(host.rng, -430, -160), floor: y + range(host.rng, -40, 330), spin: range(host.rng, -6, 6), life: range(host.rng, 4.5, 7) });
        }
      },
    });
  },
};
