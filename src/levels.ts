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
  { scene: 'stoneage', title: 'First Barry', hint: 'He has gone back in time, and dressed for it.', people: 130, barrys: 1, seconds: 65, lookalikes: 16, fakes: 0, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 18, barryRuns: false },
  { scene: 'market', title: 'Market morning', hint: 'Watch the fruit carts. They tip over.', people: 150, barrys: 1, seconds: 70, lookalikes: 20, fakes: 0, disguised: false, dogs: 1, distractions: ['own'], distractEvery: 18, barryRuns: false },
  { scene: 'station', title: 'Rush hour', hint: 'Fake Barrys are about. They have no moustache.', people: 180, barrys: 1, seconds: 75, lookalikes: 22, fakes: 6, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 17, barryRuns: false },
  { scene: 'egypt', title: 'Block party', hint: 'Yellow headdress, teal tunic. Stay clear of the blocks.', people: 180, barrys: 1, seconds: 75, lookalikes: 22, fakes: 6, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 19, barryRuns: false },
  { scene: 'zoo', title: 'Barry twins', hint: 'There are two of him today. Find both.', people: 190, barrys: 2, seconds: 85, lookalikes: 20, fakes: 4, disguised: false, dogs: 0, distractions: ['own', 'balloons'], distractEvery: 19, barryRuns: false },
  { scene: 'vikings', title: 'Raiders', hint: 'A longship is coming in. More people, one Barry.', people: 200, barrys: 1, seconds: 80, lookalikes: 26, fakes: 6, disguised: false, dogs: 1, distractions: ['own'], distractEvery: 20, barryRuns: false },
  { scene: 'ski', title: 'Snow day', hint: 'Skiers cannot stop. Barry will not ski.', people: 210, barrys: 1, seconds: 85, lookalikes: 30, fakes: 8, disguised: false, dogs: 1, distractions: ['own'], distractEvery: 17, barryRuns: false },
  { scene: 'west', title: 'High noon', hint: 'The cattle are loose. Look for the yellow hat.', people: 210, barrys: 1, seconds: 85, lookalikes: 30, fakes: 8, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 19, barryRuns: false },
  { scene: 'supermarket', title: 'Big shop', hint: 'He is somewhere in the aisles.', people: 220, barrys: 1, seconds: 85, lookalikes: 30, fakes: 8, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 17, barryRuns: false },
  { scene: 'rome', title: 'Race day', hint: 'Another trip back in time. Look for the wreath.', people: 230, barrys: 1, seconds: 85, lookalikes: 30, fakes: 8, disguised: false, dogs: 1, distractions: ['own'], distractEvery: 20, barryRuns: false },
  { scene: 'stadium', title: 'Family day out', hint: 'Five Barrys, one match. Find the whole family.', people: 280, barrys: 5, seconds: 120, lookalikes: 36, fakes: 10, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 20, barryRuns: false },
  { scene: 'castle', title: 'The joust', hint: 'Hoods up. Only one is yellow with a moustache.', people: 230, barrys: 1, seconds: 85, lookalikes: 32, fakes: 8, disguised: false, dogs: 1, distractions: ['own', 'birds'], distractEvery: 18, barryRuns: false },
  { scene: 'airport', title: 'Last call', hint: 'He has swapped part of his outfit.', people: 240, barrys: 1, seconds: 90, lookalikes: 30, fakes: 8, disguised: true, dogs: 0, distractions: ['own'], distractEvery: 18, barryRuns: false },
  { scene: 'pirates', title: 'Fire at will', hint: 'The cannons scare everyone, Barry too.', people: 240, barrys: 1, seconds: 90, lookalikes: 34, fakes: 8, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 17, barryRuns: true },
  { scene: 'carnival', title: 'Masks on', hint: 'Masks hide eyes, not moustaches.', people: 270, barrys: 1, seconds: 90, lookalikes: 38, fakes: 10, disguised: false, dogs: 0, distractions: ['own', 'balloons'], distractEvery: 17, barryRuns: false },
  { scene: 'rocket', title: 'Lift-off', hint: 'Three Barrys work here. Find them all.', people: 270, barrys: 3, seconds: 110, lookalikes: 36, fakes: 10, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 20, barryRuns: false },
  { scene: 'xmas', title: 'Secret Santa', hint: 'The Santas are not Barry. He is in disguise.', people: 280, barrys: 1, seconds: 95, lookalikes: 40, fakes: 10, disguised: true, dogs: 1, distractions: ['own'], distractEvery: 18, barryRuns: false },
  { scene: 'jazz', title: 'All that jazz', hint: 'When the band picks up, everyone hits the floor.', people: 280, barrys: 1, seconds: 95, lookalikes: 40, fakes: 10, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 16, barryRuns: true },
  { scene: 'festival', title: 'Main stage', hint: 'When the lights go out, Barry runs.', people: 320, barrys: 1, seconds: 100, lookalikes: 40, fakes: 10, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 15, barryRuns: true },
  { scene: 'disco', title: 'Roller Barry', hint: 'He is on wheels now, so he is quick.', people: 300, barrys: 1, seconds: 100, lookalikes: 42, fakes: 10, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 15, barryRuns: true },
  { scene: 'crossing', title: 'Rainy rush', hint: 'He is in disguise, and he crosses with everyone else.', people: 320, barrys: 1, seconds: 100, lookalikes: 44, fakes: 10, disguised: true, dogs: 0, distractions: ['own'], distractEvery: 15, barryRuns: true },
  { scene: 'arcade', title: 'High score', hint: 'In disguise again, among the flashing machines.', people: 320, barrys: 1, seconds: 100, lookalikes: 46, fakes: 12, disguised: true, dogs: 0, distractions: ['own'], distractEvery: 15, barryRuns: true },
  { scene: 'moon', title: 'Zero gravity', hint: 'Everyone wears a helmet. When gravity goes, hold on.', people: 330, barrys: 1, seconds: 110, lookalikes: 50, fakes: 12, disguised: false, dogs: 0, distractions: ['own'], distractEvery: 16, barryRuns: true },
  { scene: 'convention', title: 'Barry convention', hint: 'Everyone is dressed as Barry. Only one gets it all right.', people: 360, barrys: 1, seconds: 120, lookalikes: 0, fakes: 0, disguised: false, dogs: 1, distractions: ['own', 'band'], distractEvery: 17, barryRuns: true },
];
