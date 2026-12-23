import { Container, Sprite } from 'pixi.js';
import { type Atlas, type Part, PART_ANCHOR } from './atlas';
import { HAIR, MOUSTACHE, type Palette, SKINS } from './palettes';
import { pick, type Rng } from './rng';

export type Hat = 'none' | 'bucket' | 'cap' | 'beanie' | 'wreath' | 'helmet'
  | 'hood' | 'cowboy' | 'boater' | 'hardhat' | 'headband' | 'visor' | 'bandana' | 'headdress' | 'fur' | 'dome' | 'horned' | 'santa';
export type Hair = 'none' | 'short' | 'long' | 'puff' | 'bun';

export interface Look {
  skin: number;
  hair: Hair;
  hairColor: number;
  hat: Hat;
  hatColor: number;
  top: number;
  legs: number;
  dress: boolean;
  moustache: boolean;
  beard: boolean;
  glasses: boolean;
  bag: number | null;
  balloon: number | null;
  drum?: number;
  /** Colour of a pair of shorts, worn over bare legs. */
  shorts?: number;
  sash?: boolean;
  suitcase?: number;
  glow?: number;
  goggles?: boolean;
  mask?: number;
  skis?: number;
  scarf?: number;
  umbrella?: number;
  skates?: boolean;
}

export function barryLook(p: Palette): Look {
  return {
    skin: SKINS[0], hair: 'none', hairColor: MOUSTACHE, hat: 'bucket', hatColor: p.barryHat, top: p.barryTop,
    legs: p.ink, dress: false, moustache: true, beard: false, glasses: false, bag: null, balloon: null,
  };
}

export function randomLook(rng: Rng, p: Palette): Look {
  const hat = pick<Hat>(rng, ['none', 'none', 'none', 'none', 'cap', 'beanie', 'bucket']);
  const top = pick(rng, p.clothes);
  return {
    skin: pick(rng, SKINS),
    hair: pick<Hair>(rng, hat === 'none' ? ['short', 'short', 'long', 'puff', 'bun', 'none'] : ['short', 'long']),
    hairColor: pick(rng, HAIR),
    hat,
    hatColor: pick(rng, p.clothes),
    top,
    legs: pick(rng, [p.ink, p.clothes[2], p.wood, p.stone]),
    dress: rng() < 0.22,
    moustache: false,
    beard: rng() < 0.12,
    glasses: rng() < 0.16,
    bag: rng() < 0.2 ? pick(rng, p.clothes) : null,
    balloon: rng() < 0.04 ? p.accent : null,
  };
}

export type Swap = 'hat' | 'top';

/** Barry with one item changed. The moustache and the other item always stay. */
export function disguisedLook(rng: Rng, p: Palette, swap: Swap): Look {
  const look = barryLook(p);
  if (swap === 'top') look.top = pick(rng, p.clothes);
  else {
    look.hat = pick<Hat>(rng, ['cap', 'beanie', 'none']);
    look.hatColor = pick(rng, p.clothes);
    look.hair = 'short';
  }
  look.glasses = rng() < 0.5;
  look.bag = rng() < 0.5 ? pick(rng, p.clothes) : null;
  return look;
}

/**
 * Shares some of Barry's three features (hat, jumper, moustache), never all three.
 * While Barry is disguised, a moustache with his hat or his jumper is what gives
 * him away, so nobody else may have either pair.
 */
export function lookalikeLook(rng: Rng, p: Palette, barryDisguised: boolean): Look {
  const look = randomLook(rng, p);
  const traits = pick(rng, barryDisguised ? ['hat', 'top', 'moustache', 'moustache'] : ['hat', 'top', 'moustache', 'hat+moustache', 'top+moustache']);
  if (traits.includes('hat')) { look.hat = 'bucket'; look.hatColor = p.barryHat; look.hair = 'none'; }
  if (traits.includes('top')) { look.top = p.barryTop; look.dress = false; }
  if (traits.includes('moustache')) { look.moustache = true; look.beard = false; look.dress = false; }
  return look;
}

/** Hat and jumper match, but there is no moustache. */
export function fakeLook(rng: Rng, p: Palette): Look {
  const look = barryLook(p);
  look.moustache = false;
  look.skin = pick(rng, SKINS);
  look.glasses = rng() < 0.4;
  look.beard = rng() < 0.3;
  return look;
}

/** Someone at the convention: nearly Barry, with exactly one thing wrong. */
export function costumeLook(rng: Rng, p: Palette): Look {
  const look = barryLook(p);
  look.skin = pick(rng, SKINS);
  look.glasses = rng() < 0.2;
  look.bag = rng() < 0.2 ? pick(rng, p.clothes) : null;
  const wrong = pick(rng, ['moustache', 'moustache', 'hat', 'hat colour', 'top', 'top']);
  if (wrong === 'moustache') { look.moustache = false; look.beard = rng() < 0.25; }
  if (wrong === 'hat') { look.hat = pick<Hat>(rng, ['none', 'cap', 'beanie']); look.hatColor = pick(rng, p.clothes); look.hair = 'short'; }
  if (wrong === 'hat colour') look.hatColor = pick(rng, p.clothes);
  if (wrong === 'top') look.top = pick(rng, p.clothes);
  return look;
}

/** A member of the marching band: matching hats and tops, so they read as one group. */
export function bandLook(rng: Rng, p: Palette): Look {
  return {
    skin: pick(rng, SKINS), hair: 'short', hairColor: pick(rng, HAIR), hat: 'beanie', hatColor: p.accent, top: p.paper,
    legs: p.accent, dress: false, moustache: false, beard: false, glasses: false, bag: null, balloon: null, drum: p.accent,
  };
}

export type Role = 'crowd' | 'lookalike' | 'fake' | 'barry' | 'band';

export class Person extends Container {
  tx = 0;
  ty = 0;
  wait = 0;
  speed = 22;
  boost = 0;
  shake = 0;
  /** Seconds spent getting nowhere. */
  stuck = 0;
  /** Which side of a hazard this person is running to. */
  flee = 0;
  /** Seconds of jumping for joy left. */
  cheer = 0;
  /** Height above the ground. */
  lift = 0;
  /** Set for the band, who march straight across at this velocity. */
  march: { x: number; y: number } | null = null;
  private phase = 0;
  private walking = false;
  private parts: Partial<Record<Part, Sprite>> = {};
  private back = false;

  constructor(private atlas: Atlas, readonly look: Look, readonly role: Role) {
    super();
    const l = look;
    const shirt = l.top;
    this.add('shadow');
    if (l.umbrella !== undefined) this.add('umbrella', l.umbrella);
    if (l.skis !== undefined) this.add('skis', l.skis);
    if (l.bag !== null) this.add('bagSide', l.bag);
    if (l.hair === 'long') this.add('hairLong', l.hairColor);
    if (l.hair === 'puff') this.add('hairPuff', l.hairColor);
    this.add('legL', l.dress ? l.skin : l.legs);
    this.add('legR', l.dress ? l.skin : l.legs);
    this.add('armL', shirt);
    this.add('armR', shirt);
    if (l.shorts !== undefined) this.add('shorts', l.shorts);
    if (l.suitcase !== undefined) this.add('suitcase', l.suitcase);
    if (l.glow !== undefined) this.add('glow', l.glow);
    this.add(l.dress ? 'dress' : 'torso', shirt);
    if (l.sash) this.add('sash');
    if (l.skates) this.add('skates');
    if (l.scarf !== undefined) this.add('scarf', l.scarf);
    this.add(l.dress ? 'dressShade' : 'torsoShade');
    if (l.bag !== null) this.add('backpack', l.bag);
    if (l.hair === 'bun') this.add('bun', l.hairColor);
    if (l.drum !== undefined) { this.add('drum', l.drum); this.add('drumTop'); }
    this.add('head', l.skin);
    if (l.beard) this.add('beard', l.hairColor);
    this.add('eyes');
    if (l.glasses) this.add('glasses');
    if (l.goggles) this.add('goggles');
    if (l.mask !== undefined) this.add('mask', l.mask);
    if (l.moustache) this.add('moustache', MOUSTACHE);
    if (l.hair !== 'none') { this.add('hairShort', l.hairColor); this.add('hairBack', l.hairColor); }
    if (l.hat === 'bucket') { this.add('bucket', l.hatColor); this.add('bucketShade'); }
    if (l.hat === 'cap') { this.add('cap', l.hatColor); this.add('capBack', l.hatColor); }
    if (l.hat !== 'none' && l.hat !== 'bucket' && l.hat !== 'cap') this.add(l.hat, l.hatColor);
    if (l.hat === 'boater') this.add('hatBand');
    if (l.hat === 'headdress') this.add('headdressLines');
    if (l.hat === 'horned') this.add('horns');
    if (l.hat === 'santa') this.add('trim');
    if (l.balloon !== null) this.add('balloon', l.balloon);
    this.face(1, false);
  }

  private add(part: Part, tint = 0xffffff) {
    const s = new Sprite(this.atlas[part]);
    s.anchor.set(PART_ANCHOR.x, PART_ANCHOR.y);
    s.tint = tint;
    this.parts[part] = s;
    this.addChild(s);
  }

  /** dir: 1 faces right, -1 faces left. back: walking away from the camera. */
  face(dir: number, back: boolean) {
    this.back = back;
    this.scale.x = dir;
    const show = (part: Part, on: boolean) => { const s = this.parts[part]; if (s) s.visible = on; };
    for (const p of ['eyes', 'glasses', 'moustache', 'beard', 'hairShort', 'cap', 'goggles', 'mask', 'bagSide', 'drum', 'drumTop'] as Part[]) show(p, !back);
    for (const p of ['hairBack', 'capBack', 'backpack'] as Part[]) show(p, back);
  }

  get facingAway() { return this.back; }

  setWalking(on: boolean) { this.walking = on; }

  animate(dt: number) {
    this.phase += dt * (this.walking ? 9 * (this.boost > 0 ? 2 : 1) : 2);
    const s = Math.sin(this.phase);
    const amp = this.walking ? 1 : 0;
    const p = this.parts;
    if (this.cheer > 0) this.cheer -= dt;
    const up = this.lift + (this.cheer > 0 ? Math.abs(Math.sin(this.cheer * 8 + this.speed)) * 10 : 0);
    p.legL!.y = -Math.max(0, s) * 3 * amp - up;
    p.legR!.y = -Math.max(0, -s) * 3 * amp - up;
    p.armL!.y = s * 1.4 * amp - up - (this.cheer > 0 ? 7 : 0);
    p.armR!.y = -s * 1.4 * amp - up - (this.cheer > 0 ? 7 : 0);
    if (p.suitcase) p.suitcase.y = -up;
    const bob = -up + (this.walking ? -Math.abs(Math.cos(this.phase)) * 1.1 : s * 0.25);
    for (const child of this.children) {
      if (child === p.shadow || child === p.legL || child === p.legR || child === p.armL || child === p.armR || child === p.suitcase) continue;
      child.y = bob;
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.pivot.x = Math.sin(this.shake * 45) * 2.5;
    } else this.pivot.x = 0;
  }
}
