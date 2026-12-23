import { CanvasSource, Rectangle, Texture } from 'pixi.js';

/**
 * Every body part is drawn once, in white, into one shared texture and then
 * tinted. The whole crowd therefore renders in very few draw calls.
 * All parts share one coordinate system: (0, 0) is the ground between the feet.
 */
const LEFT = -18, TOP = -74, WIDTH = 36, HEIGHT = 80;
const SCALE = 5;
const COLUMNS = 11;

type Draw = (c: CanvasRenderingContext2D) => void;
const INK = '#2d3142';
const SHADE = 'rgba(20,20,50,.16)';

const fillRound = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
};
const dot = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx) => {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
};
const poly = (c: CanvasRenderingContext2D, pts: number[]) => {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
};
const HEAD_Y = -34;

const PARTS = {
  shadow: c => { c.fillStyle = 'rgba(20,20,50,.17)'; dot(c, 0, 0, 10, 4.6); },
  legL: c => fillRound(c, -5.4, -13, 4.6, 13.4, 2),
  legR: c => fillRound(c, 0.8, -13, 4.6, 13.4, 2),
  torso: c => fillRound(c, -7.5, -28, 15, 18, 5),
  torsoShade: c => { c.fillStyle = SHADE; c.beginPath(); c.roundRect(1.5, -28, 6, 18, [0, 5, 5, 0]); c.fill(); },
  dress: c => { c.beginPath(); c.moveTo(-5, -28); c.lineTo(5, -28); c.quadraticCurveTo(7, -28, 7.4, -25); c.lineTo(10, -7); c.lineTo(-10, -7); c.lineTo(-7.4, -25); c.quadraticCurveTo(-7, -28, -5, -28); c.fill(); },
  dressShade: c => { c.fillStyle = SHADE; poly(c, [2, -28, 6, -28, 10, -7, 3, -7]); },
  armL: c => fillRound(c, -10.4, -26.5, 4.4, 13, 2.2),
  armR: c => fillRound(c, 6, -26.5, 4.4, 13, 2.2),
  head: c => dot(c, 0, HEAD_Y, 7.6),
  eyes: c => { c.fillStyle = INK; dot(c, -0.9, HEAD_Y + 0.3, 1); dot(c, 4.6, HEAD_Y + 0.3, 1); },
  glasses: c => { c.strokeStyle = INK; c.lineWidth = 0.9; for (const x of [-1.1, 4.7]) { c.beginPath(); c.arc(x, HEAD_Y + 0.3, 2.3, 0, 7); c.stroke(); } },
  moustache: c => { c.beginPath(); c.moveTo(1.9, HEAD_Y + 2.4); c.quadraticCurveTo(-1.6, HEAD_Y + 1.6, -3.4, HEAD_Y + 5.2); c.quadraticCurveTo(0, HEAD_Y + 6, 1.9, HEAD_Y + 4.4); c.quadraticCurveTo(4, HEAD_Y + 6, 7, HEAD_Y + 5.2); c.quadraticCurveTo(5.4, HEAD_Y + 1.6, 1.9, HEAD_Y + 2.4); c.fill(); },
  beard: c => { c.beginPath(); c.arc(0, HEAD_Y, 7.7, 0.25, Math.PI - 0.25); c.quadraticCurveTo(1.5, HEAD_Y + 2.5, 7.4, HEAD_Y + 1.9); c.fill(); },
  hairShort: c => { c.beginPath(); c.arc(0, HEAD_Y, 8, Math.PI * 0.93, Math.PI * 1.95); c.quadraticCurveTo(1, HEAD_Y - 5.5, -8, HEAD_Y + 1.6); c.fill(); },
  hairBack: c => dot(c, 0, HEAD_Y - 0.4, 8),
  hairLong: c => fillRound(c, -8.8, HEAD_Y - 8.4, 17.6, 19, 8.4),
  hairPuff: c => dot(c, 0, HEAD_Y - 3.4, 11, 10),
  bun: c => dot(c, -1, HEAD_Y - 9.6, 4),
  bucket: c => { poly(c, [-6.4, HEAD_Y - 14, 6.4, HEAD_Y - 14, 8.4, HEAD_Y - 5.4, -8.4, HEAD_Y - 5.4]); dot(c, 0, HEAD_Y - 14, 6.4, 1.8); dot(c, 0, HEAD_Y - 5.4, 11.4, 3.5); },
  bucketShade: c => { c.fillStyle = SHADE; poly(c, [2, HEAD_Y - 14, 6.4, HEAD_Y - 14, 8.4, HEAD_Y - 5.8, 3, HEAD_Y - 5]); c.lineWidth = 1.2; c.strokeStyle = SHADE; c.beginPath(); c.ellipse(0, HEAD_Y - 6.3, 8.6, 2.5, 0, 0.1, Math.PI - 0.1); c.stroke(); },
  cap: c => { c.beginPath(); c.arc(0, HEAD_Y - 1.6, 8, Math.PI, 0); c.fill(); fillRound(c, 2, HEAD_Y - 3.2, 11, 2.8, 1.4); },
  capBack: c => { c.beginPath(); c.arc(0, HEAD_Y - 1.2, 8.1, Math.PI, 0); c.fill(); },
  beanie: c => { c.beginPath(); c.arc(0, HEAD_Y - 2.4, 8, Math.PI, 0); c.fill(); fillRound(c, -8.6, HEAD_Y - 4.4, 17.2, 3.8, 1.9); },
  backpack: c => fillRound(c, -5.8, -26.5, 11.6, 13, 3.4),
  bagSide: c => fillRound(c, -11.6, -26, 7, 12.5, 3),
  balloon: c => { c.strokeStyle = 'rgba(45,49,66,.6)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(8.6, -15); c.lineTo(10.6, -56); c.stroke(); dot(c, 10.6, -63, 6.6, 7.8); poly(c, [9, -54, 12.2, -54, 10.6, -57]); },
  drum: c => { fillRound(c, -3.5, -20, 13, 8, 1.5); dot(c, 3, -12, 6.5, 2.2); },
  shorts: c => { fillRound(c, -5.8, -14, 11.6, 5, 1.5); fillRound(c, -5.8, -12, 5.2, 6, 1.2); fillRound(c, 0.6, -12, 5.2, 6, 1.2); },
  wreath: c => {
    for (const [x, y, turn] of [[-7.4, -4, -1.2], [-6, -7, -0.8], [-3, -8.8, -0.35], [0.8, -9, 0.1], [4.4, -7.8, 0.6], [7, -5, 1.1]]) {
      c.beginPath(); c.ellipse(x, HEAD_Y + y, 3.5, 2.2, turn, 0, Math.PI * 2); c.fill();
    }
    fillRound(c, -8, HEAD_Y - 5.2, 16, 2.6, 1.3);
  },
  helmet: c => { c.beginPath(); c.arc(0, HEAD_Y - 1.6, 8.6, Math.PI, 0); c.fill(); fillRound(c, -8.8, HEAD_Y - 3, 5, 9, 2); fillRound(c, -1.6, HEAD_Y - 15, 3.2, 7, 1.5); },
  sash: c => { c.fillStyle = 'rgba(255,248,234,.55)'; poly(c, [-6.5, -27.5, -2, -28, 8, -11, 9.6, -7, 5, -7]); },
  suitcase: c => { fillRound(c, -17, -14, 8, 13, 1.8); c.fillStyle = SHADE; c.fillRect(-17, -10, 8, 1.4); c.fillStyle = INK; c.fillRect(-14.6, -20, 1, 6); c.fillRect(-11.6, -20, 1, 6); fillRound(c, -15, -21, 4.8, 1.6, 0.8); dot(c, -15.2, -0.6, 1.1); dot(c, -10.8, -0.6, 1.1); },
  glow: c => { c.save(); c.translate(9, -26); c.rotate(0.35); fillRound(c, -1.3, -13, 2.6, 14, 1.3); c.restore(); },
  drumTop: c => { c.fillStyle = '#fff8ea'; dot(c, 3, -20, 6.5, 2.4); },
} satisfies Record<string, Draw>;

export type Part = keyof typeof PARTS;
export type Atlas = Record<Part, Texture>;

export const PART_ANCHOR = { x: -LEFT / WIDTH, y: -TOP / HEIGHT };

export function buildAtlas(): Atlas {
  const names = Object.keys(PARTS) as Part[];
  const cw = WIDTH * SCALE, ch = HEIGHT * SCALE;
  const canvas = document.createElement('canvas');
  canvas.width = cw * COLUMNS;
  canvas.height = ch * Math.ceil(names.length / COLUMNS);
  const c = canvas.getContext('2d')!;
  names.forEach((name, i) => {
    c.save();
    c.translate((i % COLUMNS) * cw, Math.floor(i / COLUMNS) * ch);
    c.scale(SCALE, SCALE);
    c.translate(-LEFT, -TOP);
    c.fillStyle = '#fff';
    PARTS[name](c);
    c.restore();
  });
  const source = new CanvasSource({ resource: canvas, resolution: SCALE, autoGenerateMipmaps: true, scaleMode: 'linear' });
  const atlas = {} as Atlas;
  names.forEach((name, i) => {
    atlas[name] = new Texture({
      source,
      frame: new Rectangle((i % COLUMNS) * WIDTH, Math.floor(i / COLUMNS) * HEIGHT, WIDTH, HEIGHT),
    });
  });
  return atlas;
}
