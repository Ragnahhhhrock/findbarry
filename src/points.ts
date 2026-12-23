import { type Level, LEVELS } from './levels';

const PER_BARRY = 100, PER_SECOND = 10;

/** Points for a round. The time bonus is only for finding everyone on the first try. */
export const points = (level: Level, secondsLeft: number, firstTry: boolean) =>
  level.barrys * PER_BARRY + (firstTry ? Math.floor(secondsLeft) * PER_SECOND : 0);

/** The most points anyone could have after playing this many rounds. */
export const best = (rounds: number) => LEVELS.slice(0, rounds).reduce((sum, level) => sum + points(level, level.seconds, true), 0);
