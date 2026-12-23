export type Distraction = 'birds' | 'balloons' | 'band';

export interface Level {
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

export const LEVELS: Level[] = [
  { title: 'Quiet morning', hint: 'Pinch to zoom. Tap Barry when you spot him.', people: 40, barrys: 1, seconds: 45, lookalikes: 0, fakes: 0, disguised: false, dogs: 0, distractions: [], distractEvery: 0, barryRuns: false },
  { title: 'Lunch rush', hint: 'Some people have borrowed bits of his outfit.', people: 100, barrys: 1, seconds: 60, lookalikes: 12, fakes: 0, disguised: false, dogs: 1, distractions: ['birds'], distractEvery: 22, barryRuns: false },
  { title: 'Barry twins', hint: 'There are two of him today. Find both.', people: 130, barrys: 2, seconds: 75, lookalikes: 14, fakes: 0, disguised: false, dogs: 1, distractions: ['birds', 'balloons'], distractEvery: 24, barryRuns: false },
  { title: 'Fan club', hint: 'Fake Barrys are about. They have no moustache.', people: 160, barrys: 1, seconds: 70, lookalikes: 18, fakes: 6, disguised: false, dogs: 1, distractions: ['balloons', 'birds'], distractEvery: 20, barryRuns: false },
  { title: 'Costume change', hint: 'He has swapped part of his outfit.', people: 220, barrys: 1, seconds: 80, lookalikes: 26, fakes: 6, disguised: true, dogs: 2, distractions: ['birds', 'balloons'], distractEvery: 20, barryRuns: false },
  { title: 'Marching band', hint: 'When something catches your eye, Barry runs.', people: 300, barrys: 1, seconds: 90, lookalikes: 38, fakes: 10, disguised: false, dogs: 2, distractions: ['band', 'birds'], distractEvery: 18, barryRuns: true },
  { title: 'Family reunion', hint: 'Five Barrys, one park. Find the whole family.', people: 320, barrys: 5, seconds: 120, lookalikes: 40, fakes: 10, disguised: false, dogs: 2, distractions: ['balloons', 'band', 'birds'], distractEvery: 22, barryRuns: false },
  { title: 'Bank holiday', hint: 'Everyone is here. He is in disguise, and he is on the move.', people: 400, barrys: 1, seconds: 100, lookalikes: 54, fakes: 14, disguised: true, dogs: 3, distractions: ['band', 'balloons', 'birds'], distractEvery: 16, barryRuns: true },
];
