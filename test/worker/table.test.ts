import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import { version } from "../../package.json" with { type: "json" };
import { advise, sightFrom } from "../../shared/bot.ts";
import { PRIVATE_SETTINGS } from "../../shared/protocol.ts";
import { api, newTable, Player } from "./player.ts";

const stubOf = (code: string) => exports.Table.getByName(code);

/** Moves every stored time into the past, then lets the alarm act on it. */
async function passTime(code: string, ms: number): Promise<void> {
  await runInDurableObject(stubOf(code), (instance) => {
    // biome-ignore lint/suspicious/noExplicitAny: the test reaches into private state on purpose
    const table = (instance as any).table;
    for (const key of ["turnEndsAt", "botMovesAt", "startsAt", "emptySince"]) {
      if (table[key] !== null) table[key] -= ms;
    }
    for (const seat of table.seats) if (seat.offlineSince !== null) seat.offlineSince -= ms;
  });
  await runDurableObjectAlarm(stubOf(code));
}

async function startedTable(): Promise<{ code: string; players: [Player, Player] }> {
  const code = await newTable();
  const host = await new Player("Host").connect(code);
  await host.sees(({ seats }) => seats.length === 1);
  const guest = await new Player("Guest").connect(code);
  await host.sees(({ seats }) => seats.length === 2);
  host.send({ type: "start" });
  await guest.sees(({ phase }) => phase === "playing");
  await host.sees(({ phase }) => phase === "playing");
  return { code, players: [host, guest] };
}

function activeAndWaiting([host, guest]: [Player, Player]): [Player, Player] {
  return host.table?.game?.turn === host.table?.you ? [host, guest] : [guest, host];
}

function anyMove(player: Player) {
  const game = player.table?.game;
  const sight = game && sightFrom(game);
  if (!game || !sight) throw new Error("Not playing");
  return { type: "move" as const, turn: game.turnCount, move: advise(sight).move };
}

describe("the API", () => {
  it("tells anybody which version runs", async () => {
    const health = await api("/api/health", { method: "GET", headers: {} });
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ version });
  });

  it("opens tables only for its own pages", async () => {
    const foreign = await api("/api/tables", { headers: { Origin: "https://evil.test" } });
    expect(foreign.status).toBe(403);
    expect((await api("/api/tables", { headers: {} })).status).toBe(403);
  });

  it("answers unknown paths, wrong methods and plain requests with an error", async () => {
    expect((await api("/api/nothing")).status).toBe(404);
    expect((await api("/api/tables", { method: "GET" })).status).toBe(405);
    expect((await api(`/api/tables/${await newTable()}`, { method: "GET" })).status).toBe(426);
  });

  it("stops an address that opens table after table", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await api("/api/tables", {}, "one")).status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(10);
    expect(statuses.at(-1)).toBe(429);
  });

  it("closes the socket of a table that does not exist with its own code", async () => {
    const lost = await new Player("Lost").connect("BCDFG");
    await vi.waitFor(() => expect(lost.closeCode).toBe(4404));
  });
});

describe("the lobby", () => {
  it("seats people in order, makes the first one host and lets only the host decide", async () => {
    const code = await newTable();
    const host = await new Player("Host").connect(code);
    await host.sees(({ you, host: seat }) => you === 0 && seat === 0);
    const guest = await new Player("Guest").connect(code);
    await guest.sees(({ you, host: seat }) => you === 1 && seat === 0);
    guest.send({ type: "start" });
    guest.send({ type: "settings", settings: { ...PRIVATE_SETTINGS, stockSize: 5 } });
    await vi.waitFor(() => expect(guest.notices).toEqual(["not-allowed", "not-allowed"]));
    host.send({ type: "settings", settings: { ...PRIVATE_SETTINGS, stockSize: 5 } });
    await guest.sees(({ settings }) => settings.stockSize === 5);
  });

  it("fills seats with bots, up to four, and the fifth person watches", async () => {
    const code = await newTable();
    const host = await new Player("Host").connect(code);
    await host.sees(({ seats }) => seats.length === 1);
    for (let i = 0; i < 3; i++) host.send({ type: "add-bot", level: "easy" });
    const { seats } = await host.sees((table) => table.seats.length === 4);
    expect(new Set(seats.map(({ name }) => name)).size).toBe(4);
    const watcher = await new Player("Watcher").connect(code);
    await watcher.sees(({ you, watchers }) => you === null && watchers === 1);
    host.send({ type: "remove-seat", seat: 3 });
    await watcher.sees((table) => table.seats.length === 3);
    watcher.send({ type: "sit" });
    await watcher.sees(({ you }) => you === 3);
  });

  it("removes people for good and hands the host role on", async () => {
    const code = await newTable();
    const host = await new Player("Host").connect(code);
    await host.sees(({ seats }) => seats.length === 1);
    const guest = await new Player("Guest").connect(code);
    const other = await new Player("Other").connect(code);
    await host.sees(({ seats }) => seats.length === 3);
    host.send({ type: "remove-seat", seat: 1 });
    await vi.waitFor(() => expect(guest.closeCode).toBe(4410));
    guest.closeCode = null;
    await guest.connect(code);
    await vi.waitFor(() => expect(guest.closeCode).toBe(4410));
    host.send({ type: "leave" });
    await other.sees(({ you, host: seat }) => you === 0 && seat === 0);
  });

  it("cleans names, ignores nonsense and limits the message rate", async () => {
    const code = await newTable();
    const player = await new Player("  A\u202Every   long name that goes on  ").connect(code);
    const { seats } = await player.sees((table) => table.seats.length === 1);
    expect(seats[0]?.name).toBe("Avery long name");
    player.sendRaw("{");
    player.sendRaw('{"type":"move"}');
    for (let i = 0; i < 20; i++) player.send({ type: "react", reaction: "clap" });
    await vi.waitFor(() => expect(player.notices).toContain("slow-down"));
    expect(player.reactions.length).toBeLessThan(16);
  });

  it("carries chat on private tables", async () => {
    const { players } = await startedTable();
    players[0].send({ type: "chat", text: "hello\u0000 there" });
    const { chat } = await players[1].sees((table) => table.chat.length === 1);
    expect(chat[0]).toMatchObject({ name: "Host", text: "hello there" });
  });
});

describe("a game", () => {
  it("shows everybody their own hand only", async () => {
    const { players } = await startedTable();
    const [active, waiting] = activeAndWaiting(players);
    const view = active.table?.game;
    expect(view?.own?.hand).toHaveLength(6);
    expect(view?.own?.stock).toBeNull();
    expect(waiting.table?.game?.own?.hand).toHaveLength(0);
    const sent = JSON.stringify(waiting.table);
    expect(sent).not.toContain(JSON.stringify(view?.own?.hand));
    expect(waiting.table?.game?.players.map(({ handCount }) => handCount).sort()).toEqual([0, 6]);
  });

  it("accepts moves from the player whose turn it is and nobody else", async () => {
    const { players } = await startedTable();
    const [active, waiting] = activeAndWaiting(players);
    const before = active.table?.game?.turnCount as number;
    const card = active.table?.game?.own?.hand[0] as number;
    const discard = { type: "discard", card, to: { zone: "stock" } } as const;
    waiting.send({ type: "move", turn: before, move: discard });
    active.send({ type: "move", turn: before, move: { ...discard, card: (card + 1) % 108 } });
    active.send({ type: "move", turn: before, move: discard });
    active.send({ type: "move", turn: before, move: discard });
    const { game } = await waiting.sees((table) => table.game?.turnCount === before + 1);
    expect(game?.turn).toBe(waiting.table?.you);
    expect(waiting.events).toContainEqual({
      type: "discard",
      player: active.table?.you,
      card: null,
      aux: null,
    });
  });

  it("answers a move that comes too late with the table as it is now", async () => {
    const { players } = await startedTable();
    const [active, waiting] = activeAndWaiting(players);
    const late = anyMove(active);
    waiting.table = null;
    waiting.send({ ...late, turn: late.turn - 1 });
    const { game } = await waiting.sees(({ phase }) => phase === "playing");
    expect(game?.turnCount).toBe(late.turn);
    expect(waiting.notices).toEqual([]);
  });

  it("goes on for everybody else while one line is breaking", async () => {
    const { code, players } = await startedTable();
    const [active, waiting] = activeAndWaiting(players);
    await runInDurableObject(stubOf(code), (instance) => {
      // biome-ignore lint/suspicious/noExplicitAny: the test reaches into private state on purpose
      const table = instance as any;
      const [broken] = table.socketsOf(waiting.token) as WebSocket[];
      const [intact] = table.socketsOf(active.token) as WebSocket[];
      // The runtime can still list a socket that is about to close, but it refuses to send.
      const closing = {
        deserializeAttachment: () => broken?.deserializeAttachment(),
        send: () => {
          throw new TypeError("Can't call WebSocket send() after close().");
        },
      };
      table.ctx.getWebSockets = () => [closing, intact];
    });
    const turn = active.table?.game?.turnCount as number;
    const card = active.table?.game?.own?.hand[0] as number;
    active.send({ type: "move", turn, move: { type: "discard", card, to: { zone: "stock" } } });
    await active.sees(({ game }) => game?.turnCount === turn + 1);
    expect(active.notices).toEqual([]);
  });

  it("survives losing its memory and takes a returning player back", async () => {
    const { code, players } = await startedTable();
    const [host, guest] = players;
    const hands = [host, guest].map(({ table }) => table?.game?.own?.hand);
    guest.disconnect();
    await host.sees(({ seats }) => seats[1]?.connected === false);
    await evictDurableObject(stubOf(code));
    guest.table = null;
    await guest.connect(code);
    const table = await guest.sees(({ you }) => you === 1);
    expect(table.game?.own?.hand).toEqual(hands[1]);
    await host.sees(({ seats }) => seats[1]?.connected === true);
  });

  it("plays for people who are away until they return", async () => {
    const { code, players } = await startedTable();
    const [active, waiting] = activeAndWaiting(players);
    const seat = active.table?.you as number;
    active.disconnect();
    await waiting.sees(({ seats }) => seats[seat]?.connected === false);
    await passTime(code, 50_000);
    await waiting.sees(({ seats }) => seats[seat]?.autopilot === true);
    for (let i = 0; i < 40 && waiting.table?.game?.turn === seat; i++) {
      await passTime(code, 5_000);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    await waiting.sees(({ game }) => game?.turn !== seat);
    await active.connect(code);
    await waiting.sees(({ seats }) => seats[seat]?.autopilot === false);
  });

  it("ends the turn when the clock runs out", async () => {
    const code = await newTable();
    const host = await new Player("Host").connect(code);
    await host.sees(({ seats }) => seats.length === 1);
    const guest = await new Player("Guest").connect(code);
    await host.sees(({ seats }) => seats.length === 2);
    host.send({ type: "settings", settings: { ...PRIVATE_SETTINGS, turnSeconds: 30 } });
    host.send({ type: "start" });
    const { game, turnMsLeft } = await guest.sees(({ phase }) => phase === "playing");
    expect(turnMsLeft).toBeGreaterThan(29_000);
    await passTime(code, 31_000);
    await guest.sees((table) => table.game?.turnCount === (game?.turnCount ?? 0) + 1);
  });

  it("stands still while nobody is there and closes the table after two hours", async () => {
    const { code, players } = await startedTable();
    for (const player of players) player.disconnect();
    const emptySince = () =>
      runInDurableObject(
        stubOf(code),
        // biome-ignore lint/suspicious/noExplicitAny: the test reaches into private state on purpose
        (instance) => (instance as any).table?.emptySince,
      );
    await vi.waitFor(async () => expect(await emptySince()).toBeGreaterThan(0));
    await passTime(code, 121 * 60_000);
    expect(await emptySince()).toBeUndefined();
  });

  it("can be played to the end and again, with the next dealer", async () => {
    const code = await newTable();
    const host = await new Player("Host").connect(code);
    await host.sees(({ seats }) => seats.length === 1);
    host.send({ type: "settings", settings: { ...PRIVATE_SETTINGS, stockSize: 5 } });
    host.send({ type: "add-bot", level: "hard" });
    await host.sees(({ seats, settings }) => seats.length === 2 && settings.stockSize === 5);
    host.send({ type: "start" });
    await host.sees(({ phase }) => phase === "playing");
    const dealer = host.table?.game?.dealer as number;
    // The rate limit would slow the test down, so the moves of the person skip it.
    await runInDurableObject(stubOf(code), (instance) => {
      // biome-ignore lint/suspicious/noExplicitAny: the test reaches into private state on purpose
      (instance as any).messageLimits.allow = () => true;
    });
    for (let i = 0; i < 2_000 && host.table?.phase === "playing"; i++) {
      const { game } = host.table;
      const seen = host.events.length;
      if (game?.turn === host.table.you) host.send(anyMove(host));
      else await passTime(code, 5_000);
      await vi.waitFor(() => expect(host.events.length).toBeGreaterThan(seen), { interval: 1 });
    }
    const over = await host.sees(({ phase }) => phase === "over");
    const wins = over.seats.reduce((sum, seat) => sum + seat.wins, 0);
    expect(wins).toBe(over.game?.result?.kind === "win" ? 1 : 0);
    host.send({ type: "rematch" });
    const next = await host.sees(({ phase }) => phase === "playing");
    expect(next.game?.dealer).toBe((dealer + 1) % 2);
  }, 20_000);

  it("goes on with a bot when somebody leaves, and drops the seat afterwards", async () => {
    const { players } = await startedTable();
    const [host, guest] = players;
    host.send({ type: "leave" });
    await vi.waitFor(() => expect(host.closeCode).toBe(4410));
    const table = await guest.sees(({ seats }) => seats[0]?.autopilot === true);
    expect(table.seats).toHaveLength(2);
    expect(table.host).toBe(1);
  });
});

describe("quick play", () => {
  it("brings strangers together, starts by itself and keeps them from chatting", async () => {
    const code = await newTable("/api/quick");
    const first = await new Player("First").connect(code);
    await first.sees(({ isPublic, startMsLeft }) => isPublic && startMsLeft === null);
    await vi.waitFor(async () => expect(await newTable("/api/quick")).toBe(code));
    const second = await new Player("Second").connect(code);
    await second.sees(({ startMsLeft }) => startMsLeft !== null && startMsLeft > 15_000);
    first.send({ type: "chat", text: "hi" });
    await vi.waitFor(() => expect(first.notices).toEqual(["not-allowed"]));
    await passTime(code, 21_000);
    await second.sees(({ phase }) => phase === "playing");
    expect(await newTable("/api/quick")).not.toBe(code);
  });
});
