import './style.css';
import './tutorial.css';
import { Application } from 'pixi.js';
import { startAnalytics, track } from './analytics';
import { buildAtlas } from './atlas';
import { GameAudio } from './audio';
import { Camera } from './camera';
import { type Level, LEVELS, WRONG_TAP_PENALTY } from './levels';
import { css, PICNIC as palette } from './palettes';
import { barryLook, type Look, Person } from './person';
import { mulberry32 } from './rng';
import { STEPS, tutorialScene } from './tutorial';
import { World } from './world';

/** Named for the number of rounds, so times from shorter versions aren't compared. */
const COFFEE_URL = 'https://donate.stripe.com/14A6oz9ihfcxaFiauMaAw0u';
const BEST_KEY = `fb-best-${LEVELS.length}`;

/** Set once someone has seen or skipped the tutorial. */
const TAUGHT_KEY = 'fb-taught';
/** A livelier park to drift over behind the menu. */
const MENU_LEVEL: Level = { ...LEVELS[0], people: 150, lookalikes: 14, dogs: 2, distractions: ['balloons', 'birds'], distractEvery: 11 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

type State = 'menu' | 'tutorial' | 'briefing' | 'playing' | 'paused' | 'won' | 'lost';

const stage = document.getElementById('stage')!;
const ui = document.getElementById('ui')!;
const app = new Application();
await app.init({ resizeTo: window, antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 2), background: palette.ground });
stage.appendChild(app.canvas);

const atlas = buildAtlas();
const audio = new GameAudio();
const camera = new Camera(stage);

const stored = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } };

let state: State = 'menu';
let step = 0;
let levelIndex = 0;
let timeLeft = 0;
let total = 0;
let lastTick = 0;
let world: World;
let foundBefore = 0;
/** True when the tutorial leads into round 1, false when it was opened from the menu. */
let starting = false;
const thanked = new URLSearchParams(location.search).get('thanks') === 'coffee';

ui.innerHTML = `
  <div class="hud" hidden>
    <div class="wanted" role="img" aria-label="You are looking for Barry"></div>
    <div class="count" role="status" hidden></div>
    <div class="clock" role="timer"><div class="bar"></div><div class="time"></div></div>
    <button data-act="pause" aria-label="Pause"><svg width="18" height="18" fill="currentColor"><rect x="2" y="1" width="5" height="16" rx="1.5"/><rect x="11" y="1" width="5" height="16" rx="1.5"/></svg></button>
  </div>
  <div class="zoom" hidden><button data-act="zoomin" aria-label="Zoom in">+</button><button data-act="zoomout" aria-label="Zoom out">−</button></div>
  <div class="toast" role="status"></div>
  <div class="screen"><div class="card"></div></div>`;
const $ = <T extends HTMLElement>(sel: string) => ui.querySelector<T>(sel)!;
const hud = $('.hud'), zoom = $('.zoom'), clock = $('.clock'), bar = $('.bar'), timeText = $('.time'), count = $('.count');
const toast = $('.toast'), screen = $('.screen'), card = $('.card');

const portrait = () => figure(barryLook(palette));

function figure(look: Look): HTMLCanvasElement {
  const person = new Person(atlas, look, 'crowd');
  person.animate(0);
  const canvas = app.renderer.extract.canvas({ target: person, resolution: 6 }) as HTMLCanvasElement;
  person.destroy();
  return trim(canvas);
}

/** Atlas cells have empty space around each part, so crop to what is drawn. */
function trim(source: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = source;
  const copy = document.createElement('canvas');
  copy.width = w; copy.height = h;
  const c = copy.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(source, 0, 0);
  const d = c.getImageData(0, 0, w, h).data;
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const out = document.createElement('canvas');
  out.width = Math.max(1, x1 - x0 + 1); out.height = Math.max(1, y1 - y0 + 1);
  out.getContext('2d')!.drawImage(copy, -x0, -y0);
  return out;
}

function buildWorld(level = LEVELS[levelIndex]) {
  if (world) { app.stage.removeChild(world); world.destroy({ children: true }); }
  world = new World(atlas, palette, level, mulberry32((Math.random() * 2 ** 32) >>> 0));
  world.onDistraction = kind => { if (state === 'playing') audio.play(kind); };
  app.stage.addChild(world);
  camera.target = world;
  camera.fit();
}

function showCount() {
  const all = world.barrys.length;
  count.hidden = all === 1;
  count.textContent = `${all - world.missing.length}/${all}`;
  count.setAttribute('aria-label', `${all - world.missing.length} of ${all} Barrys found`);
}

function applyPalette() {
  const root = document.documentElement.style;
  root.setProperty('--paper', css(palette.paper));
  root.setProperty('--ink', css(palette.ink));
  root.setProperty('--accent', css(palette.accent));
  root.setProperty('--ground', css(palette.ground));
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', css(palette.ground));
  app.renderer.background.color = palette.ground;
  $('.wanted').replaceChildren(portrait());
}

function setState(next: State) {
  state = next;
  camera.enabled = next === 'playing';
  if (next !== 'playing') camera.release();
  hud.hidden = zoom.hidden = next !== 'playing';
  screen.hidden = next === 'playing';
  screen.className = 'screen' + (next === 'paused' || next === 'briefing' || next === 'tutorial' ? ' cover' : next === 'won' || next === 'lost' ? ' low' : '');
  audio.duck(next === 'paused');
  if (next !== 'playing') renderCard();
}

const title = [...'Find Barry'].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('');

const trait = (name: string, swapped: boolean) => swapped ? `<span class="swapped"><s>${name}</s></span>` : `<span>${name}</span>`;

const coffee = (from: string) => `<a class="button" data-coffee="${from}" href="${COFFEE_URL}" target="_blank" rel="noopener">Buy Barry a coffee $5</a>`;

const toggles = () => `<div class="row">
  <button data-act="music" aria-pressed="${audio.musicOn}">Music ${audio.musicOn ? 'on' : 'off'}</button>
  <button data-act="sound" aria-pressed="${audio.soundOn}">Sounds ${audio.soundOn ? 'on' : 'off'}</button></div>`;

/** Updates the buttons in place, so the card's animations don't start again. */
function showToggles() {
  card.querySelector('.row')!.outerHTML = toggles();
}

function renderCard() {
  const level = LEVELS[levelIndex];
  const last = levelIndex === LEVELS.length - 1;
  const best = Number(stored(BEST_KEY));
  const html: Record<Exclude<State, 'playing'>, () => string> = {
    menu: () => `<div class="peek" data-portrait></div><h1 class="title" aria-label="Find Barry">${title}</h1><p>${thanked ? 'Barry says thanks for the coffee! Now, where did he go?' : "He's in the crowd somewhere. Spot him before time runs out."}</p>
      <button class="primary" data-act="start">Play</button>
      <button data-act="howto">How to play</button>
      ${best ? `<p class="small">Best run: ${best.toFixed(1)}s</p>` : ''}
      ${toggles()}
      ${coffee('menu')}
      <p class="small"><a href="https://30products30days.com" target="_blank" rel="noopener">Part of 30 Products 30 Days</a> · <a href="/privacy">Privacy</a></p>`,
    tutorial: () => `<h2>${STEPS[step].title}</h2><div class="demo-slot"></div><p class="steptext">${STEPS[step].text}</p>
      <div class="dots" role="img" aria-label="Step ${step + 1} of ${STEPS.length}">${STEPS.map((_, i) => `<i${i === step ? ' class="on"' : ''}></i>`).join('')}</div>
      <button class="primary" data-act="step">${step < STEPS.length - 1 ? 'Next' : starting ? 'Start round 1' : 'Got it'}</button>
      ${step < STEPS.length - 1 ? '<button data-act="skip">Skip</button>' : ''}`,
    briefing: () => `<p class="small">Round ${levelIndex + 1} of ${LEVELS.length}</p><h2>${level.title}</h2><div data-portrait></div>
      <div class="traits">${trait('Yellow bucket hat', world.swap === 'hat')}${trait('Teal jumper', world.swap === 'top')}${trait('Moustache', false)}</div>
      <p>${level.hint}${world.swap ? ` He's changed his ${world.swap === 'hat' ? 'hat' : 'jumper'}, but kept the rest.` : ''}</p><p class="small">${level.people} people, ${level.seconds} seconds. A wrong tap costs ${WRONG_TAP_PENALTY} seconds.</p>
      <button class="primary" data-act="go">Go</button>`,
    paused: () => `<h2>Paused</h2><p class="small">Round ${levelIndex + 1}, ${Math.ceil(timeLeft)} seconds left</p>
      <button class="primary" data-act="resume">Resume</button>${toggles()}<button data-act="quit">Quit to menu</button>`,
    won: () => `<h2>${last ? 'You found every Barry!' : level.barrys === 1 ? 'Found him!' : level.barrys === 2 ? 'Found them both!' : `Found all ${level.barrys}!`}</h2>
      <p>${(level.seconds - timeLeft).toFixed(1)}s this round${last ? `, ${total.toFixed(1)}s in all` : ''}</p>
      ${last ? `<button class="primary" data-act="menu">Back to menu</button>${coffee('finish')}` : '<button class="primary" data-act="next">Next round</button><button data-act="quit">Quit to menu</button>'}`,
    lost: () => `<h2>Time's up</h2><p>${level.barrys === 1 ? 'Barry was right there.' : `You found ${foundBefore} of ${level.barrys} Barrys.`}</p>
      <button class="primary" data-act="retry">Try again</button><button data-act="quit">Quit to menu</button>`,
  };
  card.innerHTML = html[state as Exclude<State, 'playing'>]();
  card.querySelector('.demo-slot')?.replaceWith(tutorialScene(step, palette, figure));
  card.querySelector('[data-portrait]')?.replaceChildren(portrait());
}

let toastTimer = 0;
function showToast(text: string) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 1300);
}

function brief(index: number) {
  levelIndex = index;
  buildWorld();
  setState('briefing');
}

function finish(won: boolean, last = world.missing[0]) {
  const level = LEVELS[levelIndex];
  foundBefore = level.barrys - world.missing.length;
  if (won) {
    // Wrong-tap penalties count towards the run, because they come off the clock.
    total += level.seconds - timeLeft;
    if (levelIndex === LEVELS.length - 1) {
      const best = Number(stored(BEST_KEY));
      if (!best || total < best) store(BEST_KEY, total.toFixed(1));
      track('game_complete', { total_seconds: Math.round(total) });
    }
  }
  audio.play(won ? 'found' : 'lost');
  toast.classList.remove('show');
  track(won ? 'round_won' : 'round_lost', { ...round(), seconds_used: Math.round(level.seconds - timeLeft), found: foundBefore });
  for (const barry of world.missing) world.ring(barry);
  camera.flyTo(last.x, last.y + 45, 1.9);
  setState(won ? 'won' : 'lost');
}

camera.onTap = (x, y) => {
  if (state !== 'playing') return;
  const person = world.personAt(x, y, 14 / camera.scale);
  if (!person) return;
  if (world.isFound(person)) return;
  if (person.role === 'barry') {
    world.ring(person);
    showCount();
    const left = world.missing.length;
    track('barry_found', { ...round(), left, seconds_used: Math.round(LEVELS[levelIndex].seconds - timeLeft) });
    if (!left) { finish(true, person); return; }
    audio.play('found');
    showToast(`Found one! ${left} to go.`);
    return;
  }
  person.shake = 0.45;
  timeLeft = Math.max(0, timeLeft - WRONG_TAP_PENALTY);
  track('wrong_tap', { ...round(), tapped: person.role });
  audio.play('wrong');
  showToast(`${person.role === 'fake' ? 'Fake Barry!' : person.role === 'band' ? 'Just the band.' : 'Not Barry.'} −${WRONG_TAP_PENALTY}s`);
  clock.classList.remove('hit');
  void clock.offsetWidth;
  clock.classList.add('hit');
};

const round = () => ({ round: levelIndex + 1, round_name: LEVELS[levelIndex].title });

function menu() {
  levelIndex = 0; total = 0;
  buildWorld(MENU_LEVEL);
  setState('menu');
}

function begin() {
  total = 0;
  track('game_start');
  brief(0);
}

function teach(thenPlay: boolean) {
  step = 0;
  starting = thenPlay;
  track('tutorial_start', { from: thenPlay ? 'first_play' : 'menu' });
  setState('tutorial');
}

function taught() {
  store(TAUGHT_KEY, 'yes');
  if (starting) begin(); else setState('menu');
}

const actions: Record<string, () => void> = {
  start: () => { if (stored(TAUGHT_KEY)) begin(); else teach(true); },
  howto: () => teach(false),
  step: () => { if (++step < STEPS.length) renderCard(); else { track('tutorial_complete'); taught(); } },
  skip: () => { track('tutorial_skip', { step: step + 1 }); taught(); },
  go: () => { timeLeft = LEVELS[levelIndex].seconds; lastTick = 0; camera.fit(); showCount(); setState('playing'); audio.play('go'); track('round_start', round()); },
  next: () => brief(levelIndex + 1),
  retry: () => { track('round_retry', round()); brief(levelIndex); },
  pause: () => setState('paused'),
  resume: () => setState('playing'),
  quit: () => { track('game_quit', { ...round(), from: state }); menu(); },
  menu,
  music: () => { audio.toggleMusic(); track('music_toggle', { on: audio.musicOn }); showToggles(); },
  sound: () => { audio.toggleSound(); track('sound_toggle', { on: audio.soundOn }); showToggles(); },
  zoomin: () => camera.zoomBy(1.5),
  zoomout: () => camera.zoomBy(1 / 1.5),
};

ui.addEventListener('click', e => {
  const link = (e.target as Element).closest<HTMLElement>('[data-coffee]');
  if (link) track('coffee_click', { from: link.dataset.coffee! });
  const button = (e.target as Element).closest<HTMLElement>('button');
  if (!button) return;
  audio.unlock();
  const { act } = button.dataset;
  if (act) actions[act]();
  if (act !== 'go') audio.play('click');
});

addEventListener('keydown', e => {
  if (e.key !== 'Escape' && e.key !== 'p') return;
  if (state === 'playing') actions.pause(); else if (state === 'paused') actions.resume();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state === 'playing') setState('paused');
    audio.suspend();
  } else audio.resume();
});
// iOS Safari would otherwise zoom the page as well as the scene.
document.addEventListener('gesturestart', e => e.preventDefault());

app.ticker.add(({ deltaMS }) => {
  const dt = Math.min(deltaMS, 100) / 1000;
  camera.resize(app.screen.width, app.screen.height);
  const frozen = state === 'tutorial' || state === 'paused' || state === 'briefing' || state === 'won' || state === 'lost';
  if (!frozen) world.update(dt);
  if (state === 'menu' && !calm.matches) camera.wander(performance.now() / 1000);
  if (state === 'playing') {
    timeLeft -= dt;
    const seconds = Math.ceil(timeLeft);
    if (seconds <= 10 && seconds !== lastTick && seconds > 0) { lastTick = seconds; audio.play('tick'); }
    if (timeLeft <= 0) { timeLeft = 0; finish(false); }
    timeText.textContent = String(Math.max(0, seconds));
    bar.style.transform = `scaleX(${timeLeft / LEVELS[levelIndex].seconds})`;
    clock.classList.toggle('low', seconds <= 10);
  }
  world.pulseRings(performance.now() / 1000);
  camera.update(dt);
});

applyPalette();
buildWorld(MENU_LEVEL);
setState('menu');
startAnalytics();
if (thanked) {
  track('coffee_return');
  history.replaceState(null, '', location.pathname);
}

if (import.meta.env.DEV) Object.assign(window, { fb: { get world() { return world; }, camera, get state() { return state; }, get timeLeft() { return timeLeft; }, set timeLeft(v: number) { timeLeft = v; }, brief, app } });
