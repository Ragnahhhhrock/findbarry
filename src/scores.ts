/** Talks to the shared scoreboard. The game plays on as normal when it can't be reached. */
export interface Stats { found: number; scores: { name: string; score: number; round: number }[] }

let latest: Stats | null = null;
export const stats = () => latest;

export async function loadStats() {
  try {
    const response = await fetch('/api/stats');
    if (response.ok) latest = await response.json();
  } catch { /* offline */ }
  return latest;
}

export function countFound() {
  if (latest) latest.found++;
  fetch('/api/found', { method: 'POST' }).catch(() => { /* offline */ });
}

/** Resolves to the player's place in the table, or to a message saying what went wrong. */
export async function submitScore(entry: { run: string; name: string; score: number; round: number }): Promise<number | string> {
  try {
    const response = await fetch('/api/scores', { method: 'POST', body: JSON.stringify(entry) });
    const body = await response.json();
    if (!response.ok) return body.error;
    latest = { found: body.found, scores: body.scores };
    return body.rank;
  } catch { return 'No connection. Try again.'; }
}
