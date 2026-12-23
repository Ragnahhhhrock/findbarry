import type { SceneId } from './scenes/ids';

/** The first three can happen anywhere. `own` is the one that belongs to the scene. */
export type Distraction = 'birds' | 'balloons' | 'band' | 'own';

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
  { scene: 'beach', title: 'Beach day', hint: 'Mind the big wave. It sends everyone up the sand.', people: 130, barrys: 1, seconds: 65, lookalikes: 16, fakes: 0, disguised: false, dogs: 1, distractions: ['own', 'birds'], distractEvery: 18, barryRuns: false },
  { scene: 'market', title: 'Market morning', hint: 'Watch the fruit carts. They tip over.', people: 150, barrys: 1, seconds: 70, lookalikes: 20, fakes: 0, disguised: false, dogs: 1, distractions: ['own'], distractEvery: 18, barryRuns: false },
  { scene: 'station', title: 'Rush hour', hint: 'Fake Barrys are about. They have no moustache.', people: 190, barrys: 1, seconds: 75, lookalikes: 22, fakes: 6, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 17, barryRuns: false },
  { scene: 'zoo', title: 'Barry twins', hint: 'There are two of him today. Find both.', people: 190, barrys: 2, seconds: 85, lookalikes: 20, fakes: 4, disguised: false, dogs: 0, distractions: ['own', 'balloons'], distractEvery: 19, barryRuns: false },
  { scene: 'rome', title: 'Race day', hint: 'He has gone back in time, and dressed for it.', people: 230, barrys: 1, seconds: 85, lookalikes: 30, fakes: 8, disguised: false, dogs: 1, distractions: ['own'], distractEvery: 20, barryRuns: false },
  { scene: 'supermarket', title: 'Big shop', hint: 'He is somewhere in the aisles.', people: 220, barrys: 1, seconds: 85, lookalikes: 30, fakes: 8, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 17, barryRuns: false },
  { scene: 'ski', title: 'Snow day', hint: 'Skiers cannot stop. Barry will not ski.', people: 210, barrys: 1, seconds: 85, lookalikes: 32, fakes: 8, disguised: false, dogs: 1, distractions: ['own'], distractEvery: 17, barryRuns: false },
  { scene: 'stadium', title: 'Family day out', hint: 'Five Barrys, one match. Find the whole family.', people: 290, barrys: 5, seconds: 120, lookalikes: 36, fakes: 10, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 20, barryRuns: false },
  { scene: 'airport', title: 'Last call', hint: 'He has swapped part of his outfit.', people: 240, barrys: 1, seconds: 90, lookalikes: 30, fakes: 8, disguised: true, dogs: 0, distractions: ['own'], distractEvery: 18, barryRuns: false },
  { scene: 'festival', title: 'Main stage', hint: 'When the lights go out, Barry runs.', people: 320, barrys: 1, seconds: 100, lookalikes: 40, fakes: 10, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 15, barryRuns: true },
  { scene: 'crossing', title: 'Rainy rush', hint: 'He is in disguise, and he crosses with everyone else.', people: 320, barrys: 1, seconds: 100, lookalikes: 44, fakes: 10, disguised: true, dogs: 0, distractions: ['own'], distractEvery: 15, barryRuns: true },
  { scene: 'convention', title: 'Barry convention', hint: 'Everyone is dressed as Barry. Only one gets it all right.', people: 360, barrys: 1, seconds: 120, lookalikes: 0, fakes: 0, disguised: false, dogs: 1, distractions: ['own', 'band'], distractEvery: 17, barryRuns: true },
];
