export interface Level {
  title: string;
  hint: string;
  people: number;
  seconds: number;
  /** People who share one or two of Barry's three features. */
  lookalikes: number;
  /** People in Barry's hat and jumper, but without the moustache. */
  fakes: number;
  /** Seconds between bird flocks. Zero means none. */
  flockEvery: number;
  /** Barry runs for a new spot while the birds pass over. */
  barryRuns: boolean;
}

export const WRONG_TAP_PENALTY = 5;

export const LEVELS: Level[] = [
  { title: 'Quiet morning', hint: 'Pinch to zoom. Tap Barry when you spot him.', people: 40, seconds: 45, lookalikes: 0, fakes: 0, flockEvery: 0, barryRuns: false },
  { title: 'Lunch rush', hint: 'Some people have borrowed bits of his outfit.', people: 110, seconds: 60, lookalikes: 14, fakes: 0, flockEvery: 24, barryRuns: false },
  { title: 'Bank holiday', hint: 'Fake Barrys have no moustache. The real one runs when the birds fly.', people: 220, seconds: 75, lookalikes: 30, fakes: 7, flockEvery: 18, barryRuns: true },
];
