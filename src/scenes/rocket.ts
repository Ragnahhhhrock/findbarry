import { Container, Graphics } from 'pixi.js';
import { PICNIC, shade } from '../palettes';
import { pick, range } from '../rng';
import { block, Burst, column, corner, hats, Kit, leftPanel, onTile, rightPanel, type SceneDef, tile } from './kit';

const PAD = { x: 500, y: 560, half: 130 };

export const rocket: SceneDef = {
  name: 'The rocket launch',
  palette: { ...PICNIC, ground: 0xbccfa6, groundAlt: 0xb1c69a, path: 0xd3d5da, stone: 0xe9e9ea, leaf: [0x6c9f6c, 0x82b27c, 0x5a8d62], clothes: [0xe8705a, 0xf4f0e6, 0x4a5a86, 0xeba6a0, 0x8c6a9e, 0xf08f4f] },
  hat: 'Yellow hard hat', top: 'Teal overalls', sound: 'rumble',
  dress: (look, _rng, p) => ({ ...hats('hardhat', 'hardhat', 'hardhat')(look), legs: look.top === p.barryTop ? p.barryTop : look.legs }),
  build(p) {
    const kit = new Kit(p, 331);
    const { g, rng } = kit;
    kit.patches(44);
    tile(g, PAD.x, PAD.y, PAD.half + 60, PAD.half + 60, p.path);
    tile(g, ...corner(PAD.x, PAD.y, 0, 900), 46, 1000, p.path); tile(g, 500, 1290, 1900, 40, p.path);
    for (let v = 200; v < 1700; v += 60) tile(g, ...corner(PAD.x, PAD.y, 0, v), 2, 15, p.paper);
    for (let u = -1500; u < 1500; u += 60) tile(g, ...corner(500, 1290, u, 0), 15, 2, p.paper);
    for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { tile(g, ...corner(PAD.x, PAD.y, (i - 10.5) * 16.6, s * 180), 8.3, 6, i % 2 ? p.ink : 0xf0a24f); tile(g, ...corner(PAD.x, PAD.y, s * 180, (i - 10.5) * 16.6), 6, 8.3, i % 2 ? p.ink : 0xf0a24f); }

    kit.box(PAD.x, PAD.y, PAD.half, PAD.half, 30, q => { block(q, 0, 0, PAD.half, PAD.half, 22, 0xa9adbb); tile(q, 0, -22, 62, 62, 0x6b7088); q.ellipse(0, -22, 46, 23).fill(p.ink); });
    const gantry = new Graphics();
    for (let i = 0; i < 9; i++) { block(gantry, 0, -i * 34, 24, 24, 4, p.accent, 30); for (const [a, b] of [[-22, 22], [22, 22], [22, -22]]) { const [x, y] = corner(0, -i * 34, a, b); gantry.rect(x - 2, y - 30, 4, 34).fill(p.accent); } const [x1, y1] = corner(0, -i * 34, -22, 22), [x2, y2] = corner(0, -i * 34, 22, 22); gantry.moveTo(x1, y1).lineTo(x2, y2 - 30).stroke({ color: shade(p.accent, 0.8), width: 2.4 }); }
    for (const h of [120, 220]) block(gantry, 44, -h + 22, 34, 6, 7, p.paper);
    kit.sit(gantry, ...corner(PAD.x, PAD.y - 22, -84, -18)).zIndex = PAD.y + 1;

    // The rocket stands on the pad until its countdown ends.
    const ship = new Container(), body = new Graphics(), flame = new Graphics();
    flame.poly([-22, 0, 22, 0, 12, 60, 0, 110, -12, 60]).fill(0xf08a4b).poly([-12, 0, 12, 0, 6, 40, 0, 66, -6, 40]).fill(0xffe9a8);
    for (const s of [-1, 1]) body.poly([s * 24, -62, s * 54, -6, s * 54, 10, s * 24, -8]).fill(s < 0 ? p.accent : shade(p.accent, 0.8));
    body.poly([-15, 0, -20, 12, 20, 12, 15, 0]).fill(p.ink);
    column(body, 0, 0, 28, 100, p.paper); column(body, 0, 0, 28, 16, p.accent, 100); column(body, 0, 0, 28, 78, p.paper, 116); column(body, 0, 0, 28, 12, p.clothes[2], 194);
    body.moveTo(-28, -206).bezierCurveTo(-26, -250, -10, -276, 0, -290).bezierCurveTo(10, -276, 26, -250, 28, -206).quadraticCurveTo(0, -190, -28, -206).fill(p.accent);
    body.moveTo(6, -198).bezierCurveTo(12, -240, 6, -270, 0, -290).bezierCurveTo(10, -276, 26, -250, 28, -206).quadraticCurveTo(18, -199, 6, -198).fill(shade(p.accent, 0.82));
    body.circle(-6, -160, 11).fill(p.ink).circle(-6, -160, 7.6).fill(p.waterLight).poly([-22, -60, -4, -53, -4, -36, -22, -43]).fill(p.clothes[2]);
    ship.addChild(flame, body); flame.visible = false;
    const home = { x: PAD.x + 10, y: PAD.y - 26 };
    kit.sit(ship, home.x, home.y).zIndex = PAD.y + 2;
    kit.obstacles.push({ x: PAD.x, y: PAD.y, r: 30, h: 300, w: 50 });

    const control = (x: number, y: number) => kit.box(x, y, 62, 50, 92, q => {
      block(q, 0, 0, 62, 50, 48, p.stone); leftPanel(q, 50, -54, 54, 22, 38, p.ink); rightPanel(q, 62, -42, 42, 22, 38, p.ink); leftPanel(q, 50, -54, 54, 8, 13, p.clothes[2]);
      block(q, ...corner(0, 0, -20, -10), 24, 24, 22, p.stone, 48); const [x1, y1] = corner(0, -70, -20, -10);
      q.rect(x1 - 1.6, y1 - 34, 3.2, 34).fill(p.ink).ellipse(x1 + 6, y1 - 36, 19, 13).fill(p.stone).ellipse(x1 + 10, y1 - 38, 13, 9).fill(shade(p.stone, 0.8)).circle(x1 + 14, y1 - 42, 3).fill(p.accent);
    });
    control(170, 860); control(850, 880);
    kit.box(120, 400, 84, 80, 190, q => { // assembly hall
      block(q, 0, 0, 84, 80, 170, p.stone); leftPanel(q, 80, -34, 34, 0, 144, p.clothes[2]); for (let z = 20; z < 144; z += 20) leftPanel(q, 80, -34, 34, z, z + 2, shade(p.clothes[2], 1.3));
      rightPanel(q, 84, -60, 60, 118, 146, p.accent); rightPanel(q, 84, -60, 60, 100, 108, p.clothes[2]); block(q, 0, 0, 40, 40, 12, p.stone, 170);
    });
    const stand = (x: number, y: number) => { for (let i = 0; i < 3; i++) kit.box(...corner(x, y, i * 60 - 60, 0), 30, 28, 40, q => { for (let k = 0; k < 4; k++) block(q, ...corner(0, 0, 0, 21 - k * 14), 30, 7, 8 + k * 9, k % 2 ? p.clothes[2] : p.accent); }); };
    stand(280, 1130); stand(700, 1550); stand(230, 1530);
    const tank = (x: number, y: number) => kit.prop(x, y, 34, 70, q => { for (const dx of [-20, 20]) q.rect(dx - 2, -20, 4, 22).fill(p.ink); q.circle(0, -38, 33).fill(p.stone).ellipse(6, -34, 25, 27).fill(shade(p.stone, 0.92)).circle(-10, -50, 7).fill(p.paper).rect(-33, -40, 66, 4).fill(p.accent); });
    tank(800, 470); tank(880, 520); tank(930, 1150);
    const truck = (x: number, y: number, c: number) => kit.box(x, y, 34, 18, 40, q => { block(q, ...corner(0, 0, -8, 0), 26, 17, 24, p.paper, 7); block(q, ...corner(0, 0, 27, 0), 9, 16, 19, c, 6); rightPanel(q, 36, -12, 12, 15, 23, p.ink); leftPanel(q, 17, -28, 12, 14, 19, c); for (const u of [-20, 22]) q.ellipse(...corner(0, -4, u, 18), 6, 7).fill(p.ink); });
    truck(620, 1060, p.accent); truck(420, 1440, p.clothes[2]); truck(850, 1390, p.clothes[5]);
    const cam = (x: number, y: number) => kit.prop(x, y, 13, 48, q => { q.moveTo(-12, 3).lineTo(0, -30).lineTo(12, 3).moveTo(0, -30).lineTo(2, 6).stroke({ color: p.ink, width: 2.4 }); block(q, 0, 0, 9, 6, 11, p.ink, 30); q.circle(9, -40, 4).fill(p.waterLight); });
    const cone = (x: number, y: number) => kit.prop(x, y, 6, 18, q => { q.ellipse(0, 0, 8, 4).poly([-6, 0, 0, -18, 6, 0]).fill(0xf08a4b).poly([-3.8, -7, 3.8, -7, 2.4, -11, -2.4, -11]).fill(p.paper); });
    const avoid = (x: number, y: number) => onTile(x, y, PAD.x, PAD.y, 230, 230) || y < 200;
    kit.scatter(9, 30, cam, avoid); kit.scatter(12, 26, cone, avoid); kit.scatter(8, 40, (x, y) => kit.flag(x, y, pick(rng, [p.accent, p.clothes[2]]), 70), avoid);
    kit.scatter(9, 40, (x, y) => kit.palm(x, y, range(rng, 0.8, 1.1)), avoid);
    kit.outskirts(230, (x, y) => kit.palm(x, y, range(rng, 0.8, 1.3)), (x, y) => Math.abs(y - 1290 - (x - 500) / 2) < 50 || kit.near(x, y, 30));

    const smoke = new Burst();
    let fly = Infinity, puff = 0;
    return kit.scene({
      update(dt, host) {
        fly += dt;
        smoke.update(dt);
        if (fly < 9) {
          const up = Math.max(0, fly - 1.4);
          ship.position.set(home.x + (up ? 0 : Math.sin(fly * 60) * 1.6), home.y - up * up * 46);
          flame.visible = fly > 0.4; flame.scale.set(1, 0.85 + Math.random() * 0.4);
          puff -= dt;
          if (fly < 3.4 && puff <= 0) { puff = 0.09; smoke.throw(host, 5, () => new Graphics().circle(0, 0, range(rng, 13, 32)).fill({ color: p.paper, alpha: 0.9 }), PAD.x, PAD.y - 6, { spread: 330, up: 60, drop: [-40, 50], life: [1.6, 3.4] }); }
        } else if (fly < 11) { // the next one is wheeled out
          flame.visible = false; ship.position.set(home.x, home.y); ship.alpha = Math.min(1, (fly - 9) / 1.5);
        }
      },
      event(host) {
        if (fly < 11) return;
        fly = 0;
        for (const person of host.people) {
          if (Math.hypot(person.x - PAD.x, (person.y - PAD.y) * 2) < 520) host.dash(person, person.x < PAD.x ? -1 : 1, person.y < PAD.y ? -1 : 1, 90);
          else if (host.rng() < 0.6) person.cheer = range(host.rng, 3, 5.5);
        }
      },
    });
  },
};
