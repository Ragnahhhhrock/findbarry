export interface Palette {
  ground: number;
  groundAlt: number;
  path: number;
  water: number;
  waterLight: number;
  leaf: number[];
  wood: number;
  stone: number;
  accent: number;
  paper: number;
  ink: number;
  barryHat: number;
  barryTop: number;
  clothes: number[];
}

export const SKINS = [0xf3cdaa, 0xe0a97c, 0xb97a50, 0x7d4e33];
export const HAIR = [0x3a2a25, 0x6b4430, 0xb5733c, 0xd9c7a8];
export const MOUSTACHE = 0x4a3328;

/** Barry's yellow and teal are kept out of `clothes`, so only decoys share them. */
export const PICNIC: Palette = {
  ground: 0xa9cf9a, groundAlt: 0x9dc58e, path: 0xf1e3c6, water: 0x86c5da, waterLight: 0xa6d8e7,
  leaf: [0x5fa777, 0x77b77f, 0x4b9070], wood: 0xb98560, stone: 0xe6e0d4, accent: 0xe8705a,
  paper: 0xfff8ea, ink: 0x2d3142, barryHat: 0xf6c445, barryTop: 0x1f8a86,
  clothes: [0xe8705a, 0xf4f0e6, 0x4a5a86, 0xeba6a0, 0x8c6a9e, 0xb5533f],
};

export function shade(color: number, amount: number): number {
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * amount)));
  return (f((color >> 16) & 255) << 16) | (f((color >> 8) & 255) << 8) | f(color & 255);
}

export const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
