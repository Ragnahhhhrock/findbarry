export interface Palette {
  id: string;
  name: string;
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

/** Barry's yellow and teal are kept out of every `clothes` list, so only decoys share them. */
export const PALETTES: Palette[] = [
  {
    id: 'picnic', name: 'Picnic',
    ground: 0xa9cf9a, groundAlt: 0x9dc58e, path: 0xf1e3c6, water: 0x86c5da, waterLight: 0xa6d8e7,
    leaf: [0x5fa777, 0x77b77f, 0x4b9070], wood: 0xb98560, stone: 0xe6e0d4, accent: 0xe8705a,
    paper: 0xfff8ea, ink: 0x2d3142, barryHat: 0xf6c445, barryTop: 0x1f8a86,
    clothes: [0xe8705a, 0xf4f0e6, 0x4a5a86, 0xeba6a0, 0x8c6a9e, 0xb5533f],
  },
  {
    id: 'dusk', name: 'Dusk',
    ground: 0x5d6a94, groundAlt: 0x56628b, path: 0xd9b9b4, water: 0x3b4675, waterLight: 0x5462a0,
    leaf: [0x434f80, 0x7a6a9c, 0x374270], wood: 0x8a6272, stone: 0xb9b3cc, accent: 0xf08a6c,
    paper: 0xfdf0e6, ink: 0x252a48, barryHat: 0xffcb4d, barryTop: 0x2aa39b,
    clothes: [0xf08a6c, 0xf3e6e2, 0x2f3763, 0xe7a1ae, 0xa78bc4, 0xb0525e],
  },
  {
    id: 'paper', name: 'Paper',
    ground: 0xf2e6d3, groundAlt: 0xeadcc6, path: 0xfffaf0, water: 0xb9d3d6, waterLight: 0xd2e4e4,
    leaf: [0xb7c4a1, 0xa3b48f, 0xcbd3b4], wood: 0xc79c78, stone: 0xddd0bd, accent: 0xd9664a,
    paper: 0xfffaf0, ink: 0x33302e, barryHat: 0xf2b92f, barryTop: 0x24807c,
    clothes: [0xd9664a, 0xffffff, 0x5a5a66, 0xe5aa93, 0x9b8579, 0x9c4a38],
  },
];

export function shade(color: number, amount: number): number {
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * amount)));
  return (f((color >> 16) & 255) << 16) | (f((color >> 8) & 255) << 8) | f(color & 255);
}

export const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
