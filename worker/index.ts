import { DurableObject } from 'cloudflare:workers';
import { LEVELS } from '../src/levels';
import { best } from '../src/points';
import { cleanName } from './names';

interface Env { ASSETS: Fetcher; SCOREBOARD: DurableObjectNamespace<Scoreboard> }

const TOP = 10;
/** The most requests one address may make in a minute. */
const LIMITS = { found: 60, score: 12 };

/** Holds the shared high score table and the running total of Barrys found. */
export class Scoreboard extends DurableObject<Env> {
  /** Recent request counts by address. Kept in memory only, and cleared each minute. */
  private recent = new Map<string, number>();
  private minute = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS scores (run TEXT PRIMARY KEY, name TEXT NOT NULL, score INTEGER NOT NULL, round INTEGER NOT NULL, at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS by_score ON scores (score DESC, at);
      CREATE TABLE IF NOT EXISTS totals (name TEXT PRIMARY KEY, value INTEGER NOT NULL);
      INSERT OR IGNORE INTO totals VALUES ('found', 0);`);
  }

  private allowed(kind: keyof typeof LIMITS, address: string) {
    const minute = Math.floor(Date.now() / 60000);
    if (minute !== this.minute) { this.minute = minute; this.recent.clear(); }
    const key = `${kind} ${address}`, count = (this.recent.get(key) ?? 0) + 1;
    this.recent.set(key, count);
    return count <= LIMITS[kind];
  }

  stats() {
    const { sql } = this.ctx.storage;
    return {
      found: sql.exec<{ value: number }>("SELECT value FROM totals WHERE name = 'found'").one().value,
      scores: sql.exec<{ name: string; score: number; round: number }>('SELECT name, score, round FROM scores ORDER BY score DESC, at LIMIT ?', TOP).toArray(),
    };
  }

  addFound(address: string) {
    if (!this.allowed('found', address)) return false;
    this.ctx.storage.sql.exec("UPDATE totals SET value = value + 1 WHERE name = 'found'");
    return true;
  }

  /** Each run has one row, which keeps its best score. */
  addScore(address: string, run: string, name: string, score: number, round: number) {
    if (!this.allowed('score', address)) return null;
    const { sql } = this.ctx.storage;
    sql.exec(`INSERT INTO scores VALUES (?, ?, ?, ?, ?) ON CONFLICT (run) DO UPDATE
      SET name = excluded.name, score = excluded.score, round = excluded.round, at = excluded.at WHERE excluded.score >= score`, run, name, score, round, Date.now());
    const rank = sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM scores WHERE score > (SELECT score FROM scores WHERE run = ?)', run).one().n + 1;
    // Only the leaders are ever shown, so the table doesn't need to grow for ever.
    sql.exec('DELETE FROM scores WHERE run NOT IN (SELECT run FROM scores ORDER BY score DESC, at LIMIT 1000)');
    return { rank, ...this.stats() };
  }
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const board = env.SCOREBOARD.get(env.SCOREBOARD.idFromName('main'));
    if (request.method === 'GET' && url.pathname === '/api/stats') return json(await board.stats());
    if (request.method !== 'POST') return json({ error: 'Not found' }, 404);

    // Only the game itself may write.
    if (request.headers.get('Origin') !== url.origin) return json({ error: 'Not allowed' }, 403);
    const address = request.headers.get('CF-Connecting-IP') ?? 'local';
    if (url.pathname === '/api/found') return await board.addFound(address) ? json({ ok: true }) : json({ error: 'Slow down' }, 429);
    if (url.pathname !== '/api/scores') return json({ error: 'Not found' }, 404);

    const text = await request.text();
    if (text.length > 500) return json({ error: 'Too long' }, 413);
    let body: Record<string, unknown> | null;
    try { body = JSON.parse(text); } catch { body = null; }
    const { run, score, round } = body ?? {};
    const valid = typeof run === 'string' && /^[0-9a-f-]{36}$/.test(run)
      && Number.isInteger(round) && (round as number) >= 1 && (round as number) <= LEVELS.length
      && Number.isInteger(score) && (score as number) > 0 && (score as number) <= best(round as number);
    if (!valid) return json({ error: 'That score is not possible' }, 400);
    const name = cleanName(body!.name);
    if (!name) return json({ error: 'Please pick another name' }, 422);
    const result = await board.addScore(address, run as string, name, score as number, round as number);
    return result ? json(result) : json({ error: 'Slow down' }, 429);
  },
} satisfies ExportedHandler<Env>;
