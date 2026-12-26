import { DurableObject } from "cloudflare:workers";
import { MAX_PLAYERS } from "../shared/engine.ts";
import { PUBLIC_SETTINGS } from "../shared/protocol.ts";
import { randomCode } from "./random.ts";

/** An entry without news for this long belongs to a table that is gone. */
const STALE_MS = 3 * 60_000;
/** A new table counts as taken by the person it was opened for until they sit down. */
const EXPECTED_PLAYERS = 1;

interface OpenTable {
  players: number;
  seenAt: number;
}

/** One object for everybody: knows which public tables still have a free seat. */
export class Matchmaker extends DurableObject<Env> {
  /** Code of the fullest public table with a free seat, or of a new one. */
  async findTable(): Promise<string> {
    const now = Date.now();
    const open: [code: string, table: OpenTable][] = [];
    for (const [code, table] of this.ctx.storage.kv.list<OpenTable>()) {
      if (now - table.seenAt > STALE_MS) this.ctx.storage.kv.delete(code);
      else if (table.players < MAX_PLAYERS) open.push([code, table]);
    }
    open.sort(([, a], [, b]) => b.players - a.players);
    const [best] = open;
    if (best) {
      const [code, table] = best;
      this.ctx.storage.kv.put(code, { players: table.players + 1, seenAt: now });
      return code;
    }
    const code = await createTable(this.env, true);
    this.ctx.storage.kv.put(code, { players: EXPECTED_PLAYERS, seenAt: now });
    return code;
  }

  /** `players` is null once the table no longer takes people in. */
  report(code: string, players: number | null): void {
    if (players === null) this.ctx.storage.kv.delete(code);
    else this.ctx.storage.kv.put(code, { players, seenAt: Date.now() });
  }
}

export async function createTable(env: Env, isPublic: boolean): Promise<string> {
  for (;;) {
    const code = randomCode();
    const settings = isPublic ? PUBLIC_SETTINGS : undefined;
    if (await env.TABLES.getByName(code).open(code, isPublic, settings)) return code;
  }
}
