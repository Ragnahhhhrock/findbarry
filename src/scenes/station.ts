import { Container, Graphics } from 'pixi.js';
import type { Hazard } from '../crowd';
import { PICNIC, shade } from '../palettes';
import { randomLook } from '../person';
import { pick, range, type Rng } from '../rng';
import { block, column, corner, type Host, Kit, leftPanel, pyramid, rightPanel, type SceneDef, tile } from './kit';

const TRACKS = [640, 1300];
const HALF = 34;
/** Height at x of a line that runs down-right through (500, c). */
const line = (x: number, c: number) => c + 0.5 * (x - 500);
const WALL = 40;

const CARS = 4, PIECES = 4, PIECE = 40;
const LENGTH = CARS * (PIECES * PIECE * 2 + 14);

export const station: SceneDef = {
  name: 'The station',
  palette: {
    ...PICNIC, ground: 0xd8d6d0, groundAlt: 0xd0cdc6, path: 0xe9e6de, stone: 0xf0ede6, wood: 0xa97b5b,
    clothes: [0xb5533f, 0xf4f0e6, 0x4a5a86, 0xc98f86, 0x75648f, 0x6b7185],
  },
  hat: 'Yellow bucket hat',
  top: 'Teal jumper',
  sound: 'train',
  dress: (look, rng, p) => rng() > 0.74 ? { ...look, bag: null, balloon: null, suitcase: pick(rng, p.clothes) } : { ...look, balloon: null },
  build(p) {
    const kit = new Kit(p, 33);
    const { g, rng } = kit;
    // Large floor tiles, laid on the walking axes.
    for (let i = 0; i < 90; i++) tile(g, ...corner(500, 900, Math.round(range(rng, -14, 14)) * 60, Math.round(range(rng, -14, 14)) * 60), 29, 29, rng() < 0.5 ? p.groundAlt : p.path);

    for (const c of TRACKS) {
      tile(g, 500, c, 1900, HALF + 13, p.paper);
      tile(g, 500, c, 1900, HALF + 6, 0x858896);
      tile(g, 500, c, 1900, HALF, 0x5f6374);
      for (let u = -1900; u < 1900; u += 26) tile(g, ...corner(500, c, u, 0), 5, 23, 0x7c6a62);
      for (const v of [-14, 14]) tile(g, ...corner(500, c, 0, v), 1900, 1.8, 0xc9ccd6);
    }

    // The street behind the station, then the building that hides most of it.
    tile(g, ...corner(500, WALL, 0, -330), 1900, 280, 0x8d909e);
    for (let u = -1900; u < 1900; u += 90) tile(g, ...corner(500, WALL, u, -190), 22, 2.5, p.paper);
    const wall = (u: number, i: number) => {
      const [x, y] = corner(500, WALL, u, 0);
      kit.box(x, y, 40, 40, 128, q => {
        block(q, 0, 0, 40, 40, 112, p.accent);
        leftPanel(q, 40, -40, 40, 0, 10, shade(p.stone, 0.8));
        if (i % 3 === 0) { leftPanel(q, 40, -22, 22, 0, 62, p.ink); leftPanel(q, 40, -27, 27, 62, 68, p.stone); }
        else for (const s of [-19, 19]) { leftPanel(q, 40, s - 12, s + 12, 28, 82, p.stone); leftPanel(q, 40, s - 9, s + 9, 31, 79, p.water); }
        block(q, 0, 0, 43, 43, 9, p.stone, 112);
        if (i % 6 === 3) pyramid(q, 0, 0, 40, 56, shade(p.clothes[2], 1.1), 121);
      });
    };
    for (let i = -14; i <= 16; i++) wall(i * 80, i + 30);
    kit.prop(...corner(500, WALL, 0, 58), 14, 104, q => { // big clock
      column(q, 0, 0, 4, 82, p.ink);
      q.circle(0, -92, 21).fill(p.ink).circle(0, -92, 17).fill(p.paper);
      q.moveTo(0, -92).lineTo(0, -104).moveTo(0, -92).lineTo(8, -88).stroke({ color: p.ink, width: 2.6 });
    });

    // Lamp columns and benches line each platform.
    const pillar = (x: number, y: number) => kit.prop(x, y, 9, 112, q => {
      column(q, 0, 0, 6, 100, p.clothes[2]);
      block(q, 0, 0, 7, 7, 8, p.stone);
      for (const s of [-1, 1]) q.moveTo(0, -84).lineTo(s * 26, -100).stroke({ color: p.clothes[2], width: 3 });
      block(q, 0, 0, 30, 9, 5, p.stone, 100);
    }, { w: 30 });
    for (const c of TRACKS) for (let i = -9; i < 13; i++) {
      const u = i * 116;
      pillar(...corner(500, c, u, -HALF - 62));
      if (i % 2) kit.bench(...corner(500, c, u + 58, -HALF - 66), p.clothes[2]);
    }

    const board = (x: number, y: number) => kit.prop(x, y, 16, 92, q => { // departures
      const [ax, ay] = corner(0, 0, -34, 0), [bx, by] = corner(0, 0, 34, 0);
      q.rect(ax - 2, ay - 86, 4, 86).rect(bx - 2, by - 86, 4, 86).fill(p.ink);
      q.poly([ax - 5, ay - 90, bx + 5, by - 90, bx + 5, by - 42, ax - 5, ay - 42]).fill(p.ink);
      for (let i = 0; i < 5; i++) {
        leftPanel(q, 0, -34, -22, 80 - i * 8, 84 - i * 8, p.accent);
        leftPanel(q, 0, -18, range(rng, 6, 20), 80 - i * 8, 84 - i * 8, p.paper);
        leftPanel(q, 0, 25, 35, 80 - i * 8, 84 - i * 8, p.waterLight);
      }
    }, { a: 38, b: 6 });
    board(360, 410); board(640, 1010); board(330, 1590);

    const kiosk = (x: number, y: number, color: number) => kit.box(x, y, 32, 32, 82, q => {
      block(q, 0, 0, 32, 32, 58, p.stone);
      leftPanel(q, 32, -25, 25, 22, 46, p.ink); leftPanel(q, 32, -29, 29, 14, 21, p.wood);
      rightPanel(q, 32, -22, 22, 12, 48, p.water);
      block(q, 0, 0, 38, 38, 9, color, 58);
      for (const s of [-24, 0, 24]) tile(q, ...corner(0, -67, s, 0), 6, 38, p.paper);
    });
    kiosk(660, 380, p.accent); kiosk(250, 900, p.clothes[4]); kiosk(560, 1560, p.accent); kiosk(790, 1180, p.clothes[2]);

    const machine = (x: number, y: number) => kit.box(x, y, 13, 11, 52, q => {
      const color = pick(rng, [p.accent, p.clothes[2], p.clothes[4]]);
      block(q, 0, 0, 13, 11, 50, color);
      leftPanel(q, 11, -10, 4, 18, 44, p.waterLight); leftPanel(q, 11, 6, 10, 28, 40, p.ink);
    });
    const luggage = (x: number, y: number) => kit.prop(x, y, 22, 34, q => {
      block(q, 0, 0, 22, 13, 4, p.ink, 4);
      block(q, -5, -2, 13, 11, 11, p.wood, 8); block(q, 9, 5, 9, 10, 8, p.clothes[4], 8);
      block(q, -4, -2, 10, 8, 8, p.accent, 19);
    });
    const planter = (x: number, y: number) => kit.prop(x, y, 17, 44, q => {
      block(q, 0, 0, 15, 15, 12, p.stone); block(q, 0, 0, 12, 12, 24, pick(rng, p.leaf), 12);
    });
    const barrier = (x: number, y: number) => { for (let i = -3; i <= 3; i++) kit.box(...corner(x, y, i * 27, 0), 4, 13, 20, q => { block(q, 0, 0, 4, 13, 19, p.clothes[2]); tile(q, 0, -19, 4, 5, p.accent); }); };
    barrier(200, 400); barrier(690, 1590);

    const nearTrack = (x: number, y: number) => TRACKS.some(c => Math.abs(y - line(x, c)) < HALF + 100) || y < line(x, WALL) + 90;
    let n = 0;
    kit.scatter(34, 40, (x, y) => [machine, luggage, planter, planter][n++ % 4](x, y), nearTrack);
    kit.outskirts(240, (x, y) => (rng() < 0.7 ? planter(x, y) : luggage(x, y)), nearTrack);

    const trains = TRACKS.map((c, i) => new Train(c, i ? p.clothes[2] : p.accent, p));
    for (const t of trains) kit.props.push(...t.pieces);
    let turn = 0;
    return kit.scene({
      blocked: (x, y) => TRACKS.some(c => Math.abs(y - line(x, c)) < HALF + 14) || y < line(x, WALL) + 48,
      update(dt, host) { for (const t of trains) t.update(dt, host); },
      // People step back from the edge while a train is moving.
      hazards: () => trains.flatMap(t => t.hazards()),
      event() { trains[turn++ % trains.length].arrive(); },
    });
  },
};

const ARRIVE = 2.6, WAIT = 5, LEAVE = 3, TRAVEL = 2300;

/** A train built from short pieces, so that people can stand both in front of it and behind it. */
class Train {
  readonly pieces: Container[] = [];
  private offsets: number[] = [];
  private time = Infinity;
  private opened = true;

  constructor(private c: number, color: number, private p: SceneDef['palette']) {
    let u = -LENGTH / 2;
    for (let car = 0; car < CARS; car++) {
      for (let i = 0; i < PIECES; i++) {
        const q = new Graphics();
        block(q, 0, 0, PIECE + 0.3, 27, 62, color, 7);
        leftPanel(q, 27, -PIECE, PIECE, 7, 16, shade(color, 0.7));
        leftPanel(q, 27, -PIECE, PIECE, 62, 69, p.paper);
        if (i % 2) for (const s of [-10, 10]) leftPanel(q, 27, s - 9, s + 9, 9, 54, p.paper);
        else leftPanel(q, 27, -32, 32, 32, 54, p.ink);
        if (car === CARS - 1 && i === PIECES - 1) { rightPanel(q, PIECE, -20, 20, 34, 58, p.ink); for (const s of [-19, 19]) rightPanel(q, PIECE, s - 4, s + 4, 16, 23, p.paper); }
        tile(q, 0, -69, PIECE - 8, 14, shade(color, 1.12));
        q.visible = false;
        this.pieces.push(q);
        this.offsets.push(u + PIECE);
        u += PIECE * 2;
      }
      u += 14;
    }
  }

  hazards(): Hazard[] {
    if (this.time > ARRIVE + WAIT + LEAVE * 0.7 || (this.time > ARRIVE && this.time < ARRIVE + WAIT - 1)) return [];
    const d = Math.SQRT1_2;
    return [{ x: 500, y: this.c, dx: d, dy: d, from: -3000, to: 3000, half: HALF * Math.SQRT2 + 48 }];
  }

  arrive() { this.time = 0; this.opened = false; }

  update(dt: number, host: Host) {
    this.time += dt;
    const { time } = this;
    const running = time < ARRIVE + WAIT + LEAVE;
    let shift = 0;
    if (time < ARRIVE) shift = -TRAVEL * (1 - time / ARRIVE) ** 2;
    else if (time > ARRIVE + WAIT) shift = TRAVEL * ((time - ARRIVE - WAIT) / LEAVE) ** 2;
    this.pieces.forEach((q, i) => {
      q.visible = running;
      q.position.set(...corner(500, this.c, this.offsets[i] + shift, 0));
      q.zIndex = q.y;
    });
    if (!this.opened && time >= ARRIVE) { this.opened = true; this.unload(host); }
  }

  /** Passengers step out of the doors and spread along the platform. */
  private unload(host: Host) {
    const { rng } = host;
    for (let i = 0; i < 16; i++) {
      const piece = pick(rng, this.pieces.filter((q, j) => j % PIECES % 2 && q.x > 60 && q.x < 940));
      const [x, y] = corner(piece.x, piece.y, range(rng, -14, 14), HALF + 17);
      const person = host.join(passenger(rng, this.p), 'crowd', x, y);
      person.wait = range(rng, 0, 1.6);
      if (rng() < 0.75) host.dash(person, -1, 1, range(rng, 40, 170));
    }
  }
}

const passenger = (rng: Rng, p: SceneDef['palette']) => station.dress!(randomLook(rng, p), rng, p);
