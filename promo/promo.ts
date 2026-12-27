/**
 * The promo video, played by the game's own scenes, characters and music.
 * Nothing here runs on a clock: render.mjs steps through the frames with
 * `promo.frame(n)` and takes a picture of each one.
 */
import { Application, Container } from 'pixi.js';
import * as art from '../src/atlas';
import { GameAudio, type Sound } from '../src/audio';
import { type Level, LEVELS } from '../src/levels';
import { css } from '../src/palettes';
import { barryLook, Person } from '../src/person';
import { mulberry32 } from '../src/rng';
import { SCENES, type SceneId } from '../src/scenes';
import { World } from '../src/world';

/** `?wide` films the landscape version. Both sizes are filmed at 2.5x. */
const WIDE = new URLSearchParams(location.search).has('wide');
document.body.classList.toggle('wide', WIDE);
const [W, H] = WIDE ? [768, 432] : [432, 768];
const FPS = 30;
/** The parts of the layout that differ between the two shapes. `eye` is the height on screen of whoever the camera is on. */
const VIEW = WIDE
  ? { fit: 0.768, crowdY: 500, crowdEnd: 700, intro: { eye: 255, scale: 4.9 }, tour: 250, chase: 272, say: 78, title: 40, end: { scale: 0.95, y: 800 } }
  : { fit: 0.432, crowdY: 900, crowdEnd: 760, intro: { eye: 422, scale: 5 }, tour: 407, chase: 422, say: 184, title: 170, end: { scale: 0.8, y: 760 } };
/** The music's beat, so that every cut lands on it. */
const BEAT = 60 / 74;
const BEATS = 28;
const LENGTH = BEATS * BEAT + 2.8;

const app = new Application();
await document.fonts.load('900 40px Nunito', 'Barry');
await document.fonts.load('800 40px Nunito', 'Barry');
await app.init({ width: W, height: H, antialias: true, autoDensity: true, resolution: devicePixelRatio, autoStart: false, preserveDrawingBuffer: true });
document.getElementById('stage')!.appendChild(app.canvas);
const atlas = art.buildAtlas();
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Overshoots a little, then settles. */
const pop = (v: number) => { const t = clamp(v) - 1; return 1 + 2.6 * t * t * t + 1.6 * t * t; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Spot = { x: number; y: number };
interface Shot { world: World; barry: Person; def: (typeof SCENES)[SceneId] }

function shot(id: SceneId, seed: number, warm = 2, area = { x: 250, top: 480, bottom: 1320 }, change: Partial<Level> = {}): Shot {
  const level = { ...LEVELS.find(l => l.scene === id)!, distractEvery: 0, disguised: false, barrys: 1, ...change };
  const def = SCENES[id];
  const world = new World(atlas, def, level, mulberry32(seed));
  const barry = world.barrys[0];
  // Stand Barry in the thick of the crowd, near the middle, where nothing hides him.
  const inside = world as unknown as { freeSpot(visible: boolean): Spot };
  let best = -1;
  barry.position.set(-999, -999);
  for (let i = 0; i < 240; i++) {
    const s = inside.freeSpot(true);
    if (Math.abs(s.x - 500) > area.x || s.y < area.top || s.y > area.bottom) continue;
    let near = world.people.filter(p => Math.hypot(p.x - s.x, p.y - s.y) < 130).length;
    // In the wide opening there is room for a fake beside him, which would spoil the introduction.
    if (WIDE && id === 'festival' && world.people.some(p => p.role === 'fake' && Math.hypot(p.x - s.x, p.y - s.y) < 200)) near = 0;
    if (near > best) { best = near; barry.position.set(s.x, s.y); }
  }
  hold(barry);
  const shot = { world, barry, def };
  for (let i = 0; i < warm * FPS; i++) step(shot);
  return shot;
}

function hold(p: Person) {
  p.wait = 1e9; p.boost = 0; p.tx = p.x; p.ty = p.y;
  p.setWalking(false);
  p.face(1, false);
}

function step({ world, barry, def }: Shot) {
  world.update(1 / FPS);
  hold(barry);
  makeRoom(world, barry, def === SCENES.festival ? 34 : 23, def === SCENES.festival ? -26 : -3);
}

/** Keeps people from standing in front of someone. */
function makeRoom(world: World, star: Person, room: number, behind: number) {
  for (const p of world.people) {
    if (p === star || p.march) continue;
    const dx = p.x - star.x, dy = p.y - star.y;
    if (dy > behind && dy < 46 && Math.abs(dx) < room) p.x += Math.sign(dx || 1) * Math.min(2.2, room - Math.abs(dx));
  }
}

/** Night scenes have their shade drawn over everyone, which dulls Barry's colours in a close-up. */
const shadeOver = (s: Shot, alpha: number) => { const o = (s.world as unknown as { scene: { overlay?: Container } }).scene.overlay; if (o) o.alpha = alpha; };

/** Runs the scene's own big moment. */
const event = (s: Shot) => (s.world as unknown as { scene: { event?(h: World): void } }).scene.event?.(s.world);

/** Everyone but Barry changes from cut to cut. The last one gets a whole beat. */
const PLACES: [SceneId, string, number, number, number, number][] = [
  // scene, label, first beat, seed, seconds of warm-up, seconds of its big moment before the cut
  ['beach', 'The beach', 8, 5, 2, 0],
  ['egypt', 'Ancient Egypt', 9, 6, 2, 1],
  ['rome', 'Ancient Rome', 10, 7, 2, 0],
  ['ski', 'The snow', 11, 8, 3, 1],
  ['pirates', 'Pirate port', 12, 9, 2, 0.4],
  ['west', 'Wild West', 12.5, 10, 2, 0],
  ['castle', 'The castle', 13, 11, 2, 0],
  ['vikings', 'With Vikings', 13.5, 12, 2, 0],
  ['jazz', 'Jazz club', 14, 13, 2, 1],
  ['disco', 'Roller disco', 14.5, 14, 2, 1],
  ['moon', 'The moon', 15, 15, 2, 1],
];

interface Say { text: string; from: number; to: number; y: number; kind: string; x?: number; tilt?: number }
const SAY: Say[] = [
  { text: 'This is Barry.', from: 0, to: 4, y: VIEW.title, kind: 'big' },
  { text: 'Yellow hat', from: 1, to: 4, y: VIEW.intro.eye - 104, x: W / 2 - 114, kind: 'tag', tilt: -4 },
  { text: 'Teal jumper', from: 2, to: 4, y: VIEW.intro.eye + 48, x: W / 2 + 122, kind: 'tag', tilt: 4 },
  { text: 'Moustache', from: 3, to: 4, y: VIEW.intro.eye - 10, x: W / 2 - 120, kind: 'tag hot', tilt: -3 },
  { text: 'Now find him.', from: 4.6, to: 6.6, y: VIEW.say, kind: 'big' },
  { text: 'He gets around.', from: 8, to: 16, y: WIDE ? 40 : 150, kind: 'big' },
  ...PLACES.map(([, text, from], i): Say => ({ text, from, to: PLACES[i + 1]?.[2] ?? 16, y: VIEW.tour + 113, kind: 'mid tag' })),
  { text: 'And he has fans.', from: 16, to: 18, y: VIEW.say, kind: 'big' },
  { text: 'Fake Barry! −5s', from: 18, to: 19.8, y: VIEW.say, kind: 'big hot' },
  { text: 'Quick!', from: 19.8, to: 22, y: VIEW.say, kind: 'big' },
  { text: 'Found him!', from: 22, to: 24, y: VIEW.say, kind: 'big' },
];
const labels = SAY.map(s => {
  const el = document.createElement('div');
  el.className = `say ${s.kind}`;
  el.textContent = s.text;
  el.style.top = `${s.y}px`;
  el.style.left = `${s.x ?? W / 2}px`;
  $('#labels').appendChild(el);
  return el;
});

const SOUNDS: [Sound, number][] = [
  ['click', 1], ['click', 2], ['click', 3], ['go', 4.6],
  ...PLACES.map(([, , at]): [Sound, number] => ['click', at]),
  ['wrong', 18], ['found', 22], ['confetti', 22.5],
];

function portrait(look = barryLook(SCENES.park.palette)) {
  const person = new Person(atlas, look, 'crowd');
  person.animate(0);
  (person.children[0] as Container).visible = false; // no shadow
  const canvas = app.renderer.extract.canvas({ target: person, resolution: 12 }) as HTMLCanvasElement;
  const c = document.createElement('canvas');
  // Person bounds include each part's empty margins: 36 by 80, with the feet 6 from the bottom.
  c.width = 25 * 12; c.height = 50 * 12;
  c.getContext('2d')!.drawImage(canvas, -(canvas.width - c.width) / 2, -(canvas.height - c.height - 5.6 * 12));
  return c;
}

const open = shot('festival', 3, 3, { x: 300, top: 610, bottom: VIEW.crowdEnd });
const places = PLACES.map(([id, , , seed, warm, early]) => {
  const s = shot(id, seed, warm);
  event(s);
  for (let i = 0; i < early * FPS; i++) step(s);
  shadeOver(s, 0.45);
  return s;
});
const con = shot('convention', 21, 2);
const finale = shot('park', 4, 1, undefined, { people: 150, lookalikes: 14, dogs: 2 });
const shots = [open, ...places, con, finale];
const rig = new Container();
app.stage.addChild(rig);

// Someone in the hat and the jumper, but with no moustache, in plain sight, in a crowd, and a good way from Barry.
const covered = (p: Person) => (con.world as unknown as { hidden(x: number, y: number): boolean }).hidden(p.x, p.y)
  || con.world.people.some(o => o !== p && o.y > p.y && o.y - p.y < 44 && Math.abs(o.x - p.x) < 18);
const crowding = (p: Person) => con.world.people.filter(o => Math.hypot(o.x - p.x, o.y - p.y) < 130).length;
const mark = con.world.people
  .filter(p => p.look.hat === 'bucket' && p.look.hatColor === con.def.palette.barryHat && p.look.top === con.def.palette.barryTop && !p.look.moustache
    && Math.abs(p.x - 500) < 340 && Math.abs(p.y - 900) < 600 && Math.abs(p.y - con.barry.y) > 330 && !covered(p))
  .sort((a, b) => crowding(b) - crowding(a))[0];
hold(mark);

$('.wanted').replaceChildren(portrait());
const giant = portrait();
$('.peekbox').replaceChildren(giant);
$('.logo').innerHTML = [...'Find Barry'].map(c => `<span>${c}</span>`).join('');

let current: Shot | null = null;
let done = -1;
let secondsShown = 0;

function look(s: Shot, x: number, y: number, scale: number, cy = VIEW.tour) {
  if (current !== s) {
    rig.removeChildren();
    rig.addChild(s.world);
    current = s;
    const p = s.def.palette, root = document.documentElement.style;
    app.renderer.background.color = p.ground;
    for (const k of ['paper', 'ink', 'accent', 'ground'] as const) root.setProperty(`--${k}`, css(p[k]));
  }
  s.world.scale.set(scale);
  s.world.position.set(W / 2 - x * scale, cy - y * scale);
}

/** Which shot a beat belongs to. */
function shotAt(b: number) {
  if (b < 8) return open;
  if (b < 16) return places[PLACES.findLastIndex(p => b >= p[2])];
  return b < 24 ? con : finale;
}

function clockAt(b: number) {
  if (b < 8) return 45 - Math.max(0, b - 4.6) * BEAT;
  return 13.4 - Math.min(b - 16, 6) * BEAT - (b >= 18 ? 5 : 0);
}

function advance(n: number) {
  const b = n / FPS / BEAT, before = (n - 1) / FPS / BEAT;
  const at = (beat: number) => before < beat && b >= beat;
  const s = shotAt(b);
  if (at(18)) mark.shake = 0.45;
  if (at(22)) {
    con.world.ring(con.barry);
    for (const p of con.world.people) if (Math.hypot(p.x - con.barry.x, p.y - con.barry.y) < 260) { p.cheer = 2; p.wait = 5; p.setWalking(false); }
  }
  if (at(22.4)) event(con);
  step(s);
  if (b >= 16 && b < 24) { hold(mark); makeRoom(con.world, mark, 26, -3); }
}

function draw(n: number) {
  const t = n / FPS, b = t / BEAT, s = shotAt(b);
  if (s === open) {
    const { x, y } = open.barry;
    const out = smooth((b - 4) / 2.1);
    const near = VIEW.intro.scale, scale = Math.exp(mix(Math.log(near + b * 0.09), Math.log(VIEW.fit), out));
    shadeOver(s, mix(0.2, 1, out));
    // Follow the zoom, so that Barry drifts from the middle to his real place.
    const k = clamp((1 / scale - 1 / near) / (1 / VIEW.fit - 1 / near));
    look(s, mix(x, 500, k), mix(y - 24, VIEW.crowdY, k), scale, mix(VIEW.intro.eye, H / 2, out));
  } else if (s === con) {
    const a = mark, z = con.barry;
    const go = smooth((b - 18.9) / 2.3);
    const x = mix(a.x + 70 * (1 - smooth((b - 16) / 1.7)), z.x, go), y = mix(a.y - 24 + 90 * (1 - smooth((b - 16) / 1.7)), z.y - 24, go);
    const scale = mix(1.35, 2.1, smooth((b - 16) / 1.8)) - Math.sin(go * Math.PI) * 0.7 + 1.1 * smooth((b - 21.9) / 0.7);
    look(s, x, y, scale, VIEW.chase);
    con.world.pulseRings(t);
  } else if (s === finale) {
    look(s, 500 + 60 * Math.sin(b * 0.12), VIEW.end.y + (b - 24) * 9, VIEW.end.scale, H / 2);
  } else {
    const since = b - PLACES[places.indexOf(s)][2];
    look(s, s.barry.x, s.barry.y - 24, 2.55 + since * 0.12);
  }

  SAY.forEach((say, i) => {
    const el = labels[i], on = b >= say.from && b < say.to;
    el.hidden = !on;
    if (!on) return;
    // The first caption starts half-way in, so the opening frame works as a cover.
    const grow = i === 0 ? 1 : say.kind === 'mid tag' ? mix(0.85, 1, pop((b - say.from) * BEAT / 0.14)) : pop((b - say.from) * BEAT / 0.26);
    el.style.transform = `translateX(-50%) rotate(${say.tilt ?? 0}deg) scale(${Math.max(0.001, grow)})`;
  });

  const clock = (b >= 4.6 && b < 8) || (b >= 16 && b < 24);
  $('.hud').hidden = !clock;
  if (clock) {
    const left = clockAt(b);
    secondsShown = Math.ceil(left);
    $('.time').textContent = String(secondsShown);
    $('.bar').style.transform = `scaleX(${left / (b < 8 ? 45 : 20)})`;
    $('.clock').classList.toggle('low', secondsShown <= 10);
    const hit = (b - 18) * BEAT;
    $('.clock').style.transform = hit >= 0 && hit < 0.35 ? `translateX(${Math.sin(hit * 40) * 7}px)` : '';
  }

  const taps = [18, 22], tap = taps.find(beat => b > beat - 0.9 && b < beat + 0.6);
  $('#finger').hidden = tap === undefined;
  if (tap !== undefined) {
    const p = tap === 18 ? mark : con.barry, w = con.world;
    const come = smooth((b - tap + 0.9) / 0.75);
    const x = w.x + p.x * w.scale.x + (1 - come) * 170, y = w.y + (p.y - 24) * w.scale.y + (1 - come) * 220;
    const [dot, ripple] = $('#finger').children as unknown as HTMLElement[];
    $('#finger').style.transform = `translate(${x}px, ${y}px)`;
    const after = (b - tap) / 0.6;
    dot.style.transform = `scale(${1 - 0.3 * smooth((b - tap + 0.15) / 0.15)})`;
    dot.style.opacity = String(after > 0 ? 1 - after : 1);
    ripple.style.transform = `scale(${1 + 2.4 * clamp(after)})`;
    ripple.style.opacity = String(after > 0 ? 1 - after : 0);
  }

  $('#end').hidden = b < 24;
  if (b >= 24) {
    const e = (b - 24) * BEAT;
    $('.endcard').style.transform = `translateY(${(1 - pop(e / 0.4)) * 460}px)`;
    [...$('.logo').children].forEach((c, i) => {
      const d = (e - 0.12 - i * 0.045) / 0.4;
      (c as HTMLElement).style.transform = `translateY(${(1 - pop(d)) * -46}px)`;
      (c as HTMLElement).style.opacity = String(clamp(d * 3));
    });
    // Barry peeks, looks both ways, then stands up.
    const up = b < 25.6 ? mix(1.02, 0.52, smooth((b - 24.6) / 0.4)) : mix(0.52, 0.02, pop((b - 25.6) * BEAT / 0.35));
    giant.style.transform = `translateY(${up * 100}%) scaleX(${b > 25.25 && b < 25.6 ? -1 : 1})`;
    const late = (el: string, beat: number) => { $(el).style.transform = `scale(${Math.max(0.001, pop((b - beat) * BEAT / 0.26))})`; };
    late('.line', 25); late('.url', 26); late('.free', 27);
  }
  app.render();
}

/** Plays forward to frame n, then draws it. */
function frame(n: number) {
  while (done < n) advance(++done);
  draw(n);
}

/** Runs the game's own synthesiser offline, and returns the soundtrack as 16-bit stereo samples in base64. */
async function soundtrack() {
  const rate = 48000;
  let now = 0;
  const ctx = new OfflineAudioContext(2, Math.ceil(LENGTH * rate), rate);
  Object.defineProperty(ctx, 'currentTime', { get: () => now });
  Object.defineProperty(ctx, 'resume', { value: async () => {} });
  const real = { AudioContext: window.AudioContext, random: Math.random };
  window.AudioContext = function () { return ctx; } as unknown as typeof AudioContext;
  Math.random = mulberry32(12);
  const audio = new GameAudio();
  audio.musicOn = audio.soundOn = true;
  audio.unlock();
  const player = audio as unknown as { playStep(step: number, t: number): void };
  // Starting on the fourth chord makes the last bar land on C, so the tune comes home.
  const sixteenth = BEAT / 4;
  for (let i = 0; i <= BEATS * 4; i++) player.playStep((i + 48) % 128, 0.02 + i * sixteenth + (i % 2 ? sixteenth * 0.3 : 0));
  for (const [name, beat] of SOUNDS) { now = beat * BEAT; audio.play(name); }
  let last = 99;
  for (let b = 18; b < 22; b += 0.01) { const s = Math.ceil(clockAt(b)); if (s < last && last !== 99) { now = b * BEAT; audio.play('tick'); } last = s; }
  Object.assign(window, { AudioContext: real.AudioContext });
  Math.random = real.random;
  const out = await ctx.startRendering();
  const l = out.getChannelData(0), r = out.getChannelData(1), pcm = new Int16Array(l.length * 2);
  for (let i = 0; i < l.length; i++) { pcm[i * 2] = l[i] * 32767; pcm[i * 2 + 1] = r[i] * 32767; }
  const bytes = new Uint8Array(pcm.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
}

/** Barry drawn straight from the game's shapes, so he stays sharp at any size, with a cut-out edge like a sticker. */
function sticker(height: number, units: number) {
  // render.mjs exports PARTS from the atlas for this.
  const parts = (art as unknown as { PARTS: Record<string, (c: CanvasRenderingContext2D) => void> }).PARTS;
  const look = barryLook(SCENES.park.palette);
  const layers: [string, number][] = [['legL', look.legs], ['legR', look.legs], ['armL', look.top], ['armR', look.top], ['torso', look.top], ['torsoShade', 0],
    ['head', look.skin], ['eyes', 0], ['moustache', 0x4a3328], ['bucket', look.hatColor], ['bucketShade', 0]];
  const scale = height * devicePixelRatio / units, edge = 9 * devicePixelRatio;
  const make = () => { const c = document.createElement('canvas'); c.width = 30 * scale; c.height = height * devicePixelRatio; return c; };
  const barry = make(), c = barry.getContext('2d')!;
  c.translate(barry.width / 2, edge * 1.5); c.scale(scale, scale); c.translate(0, 50);
  for (const [name, color] of layers) { c.fillStyle = css(color); parts[name](c); }
  const flat = make(), f = flat.getContext('2d')!;
  f.drawImage(barry, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = css(SCENES.park.palette.paper); f.fillRect(0, 0, flat.width, flat.height);
  const out = make(), o = out.getContext('2d')!;
  for (let a = 0; a < 48; a++) o.drawImage(flat, Math.cos(a * Math.PI / 24) * edge, Math.sin(a * Math.PI / 24) * edge);
  o.drawImage(barry, 0, 0);
  out.style.height = `${height}px`;
  return out;
}

function thumb() {
  frame(Math.round(6 * BEAT * FPS));
  if (WIDE) look(open, 560, 560, 1.15, H / 2); else look(open, 500, 640, 0.95, H / 2);
  for (const el of document.querySelectorAll<HTMLElement>('#labels, .hud, #end, #finger')) el.hidden = true;
  $('#thumb').hidden = false;
  $('#thumb').prepend(WIDE ? sticker(418, 36) : sticker(462, 37));
  app.render();
}

Object.assign(window, { promo: { frame, thumb, soundtrack, frames: Math.round(LENGTH * FPS), fps: FPS, shots, stage: (i: number) => { look(shots[i], 500, VIEW.crowdY, VIEW.fit, H / 2); $('#labels').hidden = true; $('.hud').hidden = true; $('#end').hidden = true; app.render(); } } });
