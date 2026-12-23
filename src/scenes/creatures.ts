import { Graphics } from 'pixi.js';
import { shade } from '../palettes';

/** Side-on creatures, all facing right with (0, 0) on the ground beneath them. */
const INK = 0x2d3142;
const shadow = (w: number) => new Graphics().ellipse(0, 0, w, w * 0.34).fill({ color: 0x141432, alpha: 0.15 });

export const penguin = () => shadow(8)
  .ellipse(-3, -1, 4, 2).ellipse(4, -1, 4, 2).fill(0xf08a4b)
  .ellipse(0, -13, 8, 12).fill(INK).ellipse(2.6, -11, 5.4, 9).fill(0xfff8ea)
  .circle(1, -26, 6.4).fill(INK).ellipse(3.6, -25, 3.6, 3.8).fill(0xfff8ea).circle(4, -26, 1).fill(INK)
  .poly([6, -26, 11.5, -24, 6, -23]).fill(0xf08a4b);

export function elephant(color = 0x9aa0b5) {
  const dark = shade(color, 0.84);
  return shadow(34)
    .roundRect(-26, -22, 10, 22, 3).roundRect(8, -22, 10, 22, 3).fill(dark)
    .roundRect(-18, -22, 10, 23, 3).roundRect(16, -22, 10, 23, 3).fill(color)
    .ellipse(-2, -36, 30, 20).fill(color).circle(27, -46, 15).fill(color)
    .moveTo(40, -46).quadraticCurveTo(48, -26, 41, -8).quadraticCurveTo(50, -8, 52, -14).stroke({ color, width: 7, cap: 'round' })
    .ellipse(19, -45, 10, 14).fill(dark).circle(33, -50, 1.8).fill(INK)
    .poly([36, -38, 48, -33, 36, -33]).fill(0xfff8ea);
}

export function giraffe() {
  const coat = 0xe0a95a, spot = 0xa86a3a;
  return shadow(20)
    .rect(-14, -36, 4, 36).rect(8, -36, 4, 36).fill(shade(coat, 0.82)).rect(-8, -36, 4, 37).rect(13, -36, 4, 37).fill(coat)
    .roundRect(-17, -54, 36, 21, 8).fill(coat).poly([8, -50, 19, -46, 27, -98, 19, -100]).fill(coat)
    .roundRect(17, -108, 19, 10, 4).fill(coat).rect(20, -114, 2, 7).rect(25, -114, 2, 7).fill(spot).circle(28, -104, 1.4).fill(INK)
    .circle(-9, -47, 4).circle(1, -44, 3.6).circle(10, -49, 3.6).circle(17, -62, 2.8).circle(20, -75, 2.8).circle(22, -88, 2.4).fill(spot);
}

export function lion() {
  const coat = 0xdba65e, mane = 0x9c5a34;
  return shadow(20)
    .roundRect(-16, -13, 5, 13, 2).roundRect(6, -13, 5, 13, 2).fill(shade(coat, 0.82)).roundRect(-11, -13, 5, 14, 2).roundRect(11, -13, 5, 14, 2).fill(coat)
    .moveTo(-17, -22).quadraticCurveTo(-29, -20, -28, -32).stroke({ color: coat, width: 2.6 }).circle(-28, -33, 3.4).fill(mane)
    .roundRect(-19, -28, 36, 17, 8).fill(coat).circle(18, -30, 13).fill(mane).circle(20, -29, 8).fill(coat).circle(23, -31, 1.3).fill(INK).ellipse(27, -27, 2.4, 1.8).fill(INK);
}

export const flamingo = () => shadow(8)
  .moveTo(0, 0).lineTo(0, -18).moveTo(3, -18).lineTo(6, -10).lineTo(2, -8).stroke({ color: 0xd9727f, width: 1.6 })
  .ellipse(0, -22, 11, 7).fill(0xf29aa5).moveTo(8, -24).bezierCurveTo(18, -28, 4, -38, 11, -43).stroke({ color: 0xf29aa5, width: 3.6 })
  .circle(12, -43, 3.8).fill(0xf29aa5).poly([14, -44, 19, -39, 13, -41]).fill(INK);

export const monkey = () => shadow(9)
  .moveTo(-7, -6).quadraticCurveTo(-18, -6, -15, -18).stroke({ color: 0x8a5b41, width: 2.4 })
  .ellipse(0, -10, 8, 10).fill(0x8a5b41).ellipse(2, -9, 5, 6.6).fill(0xd9a884).circle(1, -24, 7.6).fill(0x8a5b41).circle(-6, -25, 3).fill(0xd9a884)
  .ellipse(3.4, -23, 5, 5).fill(0xd9a884).circle(2, -25, 1.1).circle(6, -25, 1.1).fill(INK);

/** Cattle, horses, camels and other four-legged things share this body. */
export function grazer(coat: number, o: { horns?: number; patches?: number; hump?: boolean; neck?: number; rider?: { top: number; trim: number; lance?: number } } = {}) {
  const dark = shade(coat, 0.8), neck = o.neck ?? 0;
  const q = shadow(26)
    .rect(-19, -20, 5, 20).rect(9, -20, 5, 20).fill(dark).rect(-13, -20, 5, 21).rect(15, -20, 5, 21).fill(coat)
    .roundRect(-23, -40, 45, 23, 9).fill(coat);
  if (o.hump) q.ellipse(-2, -41, 13, 10).fill(coat);
  if (o.patches !== undefined) q.ellipse(-10, -33, 8, 6).ellipse(9, -29, 6, 5).fill(o.patches);
  q.poly([12, -36, 22, -28, 34, -44 - neck, 25, -50 - neck]).fill(coat).roundRect(22, -54 - neck, 21, 11, 5).fill(coat).circle(33, -49 - neck, 1.5).fill(INK).roundRect(38, -51 - neck, 6, 7, 3).fill(dark);
  if (o.horns !== undefined) q.moveTo(24, -53 - neck).quadraticCurveTo(18, -64 - neck, 27, -66 - neck).moveTo(30, -54 - neck).quadraticCurveTo(38, -60 - neck, 35, -67 - neck).stroke({ color: o.horns, width: 2.6 });
  if (!o.horns && !o.hump) q.poly([14, -40, 24, -58 - neck, 28, -56 - neck, 20, -36]).fill(shade(coat, 0.6));
  q.moveTo(-22, -36).quadraticCurveTo(-31, -30, -28, -16).stroke({ color: shade(coat, 0.6), width: 3 });
  if (o.rider) {
    q.roundRect(-13, -44, 25, 14, 3).fill(o.rider.trim).roundRect(-7, -64, 14, 24, 5).fill(o.rider.top).circle(0, -70, 7.6).fill(0xe0a97c)
      .arc(0, -71, 8.4, Math.PI, 0).fill(0xc7cad6).roundRect(-1.6, -86, 3.4, 9, 1.6).fill(o.rider.trim);
    if (o.rider.lance !== undefined) q.poly([-26, -48, 66, -62, 66, -60, -26, -44]).fill(o.rider.lance).circle(4, -52, 7).fill(o.rider.trim);
  }
  return q;
}

export function mammoth() {
  const coat = 0x7a5140, dark = shade(coat, 0.82);
  return shadow(44)
    .roundRect(-34, -28, 13, 28, 4).roundRect(12, -28, 13, 28, 4).fill(dark).roundRect(-23, -28, 13, 29, 4).roundRect(22, -28, 13, 29, 4).fill(coat)
    .ellipse(-3, -48, 40, 28).fill(coat).ellipse(-8, -72, 18, 11).fill(coat).circle(36, -64, 20).fill(coat).ellipse(32, -84, 12, 8).fill(dark)
    .poly([-38, -40, -34, -18, -26, -30, -18, -14, -8, -28, 2, -14, 12, -28, 20, -16, 30, -34]).fill(dark)
    .moveTo(52, -60).quadraticCurveTo(62, -34, 53, -10).stroke({ color: coat, width: 9, cap: 'round' })
    .moveTo(46, -50).quadraticCurveTo(56, -20, 76, -40).stroke({ color: 0xfff8ea, width: 5, cap: 'round' })
    .circle(43, -68, 2).fill(INK).ellipse(24, -62, 8, 11).fill(dark);
}

export const sheep = () => shadow(13)
  .rect(-8, -8, 3, 8).rect(5, -8, 3, 8).fill(INK).circle(-7, -14, 7).circle(0, -17, 8).circle(7, -14, 7).circle(0, -11, 8).fill(0xfff8ea).ellipse(14, -17, 5, 4.4).fill(INK);
