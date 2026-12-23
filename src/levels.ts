import type { SceneId } from './scenes/ids';

/** The first three can happen anywhere. Each of the others belongs to one scene. */
export type Distraction = 'birds' | 'balloons' | 'band' | 'wave' | 'train' | 'chariots' | 'blackout' | 'confetti';

export interface Level {
  scene: SceneId;
  title: string;
  hint: string;
  people: number;
  /** How many real Barrys there are. All of them must be found. */
  barrys: number;
  seconds: number;
  /** People who share some of Barry's three features, but never all of them. */
  lookalikes: number;
  /** People in Barry's hat and jumper, but without the moustache. */
  fakes: number;
  /** Barry swaps either his hat or his jumper. He always keeps the moustache and the other one. */
  disguised: boolean;
  dogs: number;
  /** These take turns, one every `distractEvery` seconds. */
  distractions: Distraction[];
  distractEvery: number;
  /** Barry runs for a new spot during each distraction. */
  barryRuns: boolean;
}

export const WRONG_TAP_PENALTY = 5;

/** No place comes up twice in a row. */
export const LEVELS: Level[] = [
  { scene: 'park', title: 'Quiet morning', hint: 'Pinch to zoom. Tap Barry when you spot him.', people: 60, barrys: 1, seconds: 45, lookalikes: 0, fakes: 0, disguised: false, dogs: 0, distractions: [], distractEvery: 0, barryRuns: false },
  { scene: 'beach', title: 'Beach day', hint: 'Mind the big wave. It sends everyone up the sand.', people: 130, barrys: 1, seconds: 65, lookalikes: 16, fakes: 0, disguised: false, dogs: 1, distractions: ['wave', 'birds'], distractEvery: 18, barryRuns: false },
  { scene: 'station', title: 'Rush hour', hint: 'Fake Barrys are about. They have no moustache.', people: 190, barrys: 1, seconds: 75, lookalikes: 22, fakes: 6, disguised: false, dogs: 0, distractions: ['train'], distractEvery: 17, barryRuns: false },
  { scene: 'rome', title: 'Race day', hint: 'He has gone back in time, and dressed for it.', people: 230, barrys: 1, seconds: 85, lookalikes: 30, fakes: 8, disguised: false, dogs: 1, distractions: ['chariots'], distractEvery: 20, barryRuns: false },
  { scene: 'festival', title: 'Main stage', hint: 'When the lights go out, Barry runs.', people: 300, barrys: 1, seconds: 95, lookalikes: 38, fakes: 10, disguised: false, dogs: 0, distractions: ['blackout'], distractEvery: 15, barryRuns: true },
  { scene: 'beach', title: 'Barry twins', hint: 'There are two of him today. Find both.', people: 210, barrys: 2, seconds: 85, lookalikes: 18, fakes: 3, disguised: false, dogs: 1, distractions: ['wave', 'balloons'], distractEvery: 20, barryRuns: false },
  { scene: 'station', title: 'Costume change', hint: 'He has swapped part of his outfit.', people: 230, barrys: 1, seconds: 85, lookalikes: 28, fakes: 6, disguised: true, dogs: 1, distractions: ['train'], distractEvery: 17, barryRuns: false },
  { scene: 'rome', title: 'Family reunion', hint: 'Five Barrys, one race. Find the whole family.', people: 300, barrys: 5, seconds: 120, lookalikes: 40, fakes: 10, disguised: false, dogs: 1, distractions: ['chariots', 'birds'], distractEvery: 20, barryRuns: false },
  { scene: 'convention', title: 'Barry convention', hint: 'Everyone is dressed as Barry. Only one gets it all right.', people: 240, barrys: 1, seconds: 100, lookalikes: 0, fakes: 0, disguised: false, dogs: 0, distractions: ['confetti'], distractEvery: 20, barryRuns: false },
  { scene: 'festival', title: 'Encore', hint: 'He is in disguise, and he moves in the dark.', people: 360, barrys: 1, seconds: 100, lookalikes: 48, fakes: 12, disguised: true, dogs: 0, distractions: ['blackout', 'balloons'], distractEvery: 14, barryRuns: true },
  { scene: 'convention', title: 'Best Barry contest', hint: 'The final. Check the hat, the jumper and the moustache.', people: 380, barrys: 1, seconds: 120, lookalikes: 0, fakes: 0, disguised: false, dogs: 1, distractions: ['band', 'confetti'], distractEvery: 17, barryRuns: true },
];
