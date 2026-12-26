import { describe, expect, it } from "vitest";
import {
  type Advice,
  advise,
  BOT_LEVELS,
  type BotLevel,
  chooseMove,
  sightOf,
} from "../../shared/bot.ts";
import { rankOf, TOTAL_CARDS } from "../../shared/cards.ts";
import {
  applyMove,
  DEFAULT_RULES,
  type GameState,
  type HouseRules,
  hasOpenJoker,
  startGame,
} from "../../shared/engine.ts";
import { seeded, type TableRanks, table, upTo } from "./helpers.ts";

const MOVE_LIMIT = 20_000;

function cardsInPlay(state: GameState): number[] {
  return [
    ...state.draw,
    ...state.completed,
    ...state.builds.flat(),
    ...state.players.flatMap(({ stock, hand, aux }) => [...stock, ...hand, ...aux.flat()]),
  ];
}

function playOut(levels: BotLevel[], seed: number, rules: HouseRules = DEFAULT_RULES): GameState {
  const random = seeded(seed);
  let { state } = startGame(levels.length, rules, 0, random);
  for (let move = 0; !state.result; move++) {
    if (move > MOVE_LIMIT) throw new Error(`Seed ${seed} never ends`);
    const turnBefore = state.turnCount;
    const jokersOpen = state.builds.some(hasOpenJoker);
    const level = levels[state.turn] ?? "hard";
    state = applyMove(state, chooseMove(sightOf(state), level, random), random).state;
    if (state.turnCount !== turnBefore) expect(jokersOpen).toBe(false);
    if (new Set(cardsInPlay(state)).size !== TOTAL_CARDS) throw new Error("A card went missing");
  }
  return state;
}

/** Games won by the first bot, with both starting equally often. */
function winsOf(level: BotLevel, rival: BotLevel, games: number): number {
  let wins = 0;
  for (let seed = 1; seed <= games; seed++) {
    const seat = seed % 2;
    const { result } = playOut(seat === 0 ? [level, rival] : [rival, level], seed);
    if (result?.kind === "win" && result.winner === seat) wins++;
  }
  return wins;
}

describe("whole games between bots", () => {
  it.each([2, 3, 4])(
    "end, keep all 108 cards and never strand a joker with %i players",
    (count) => {
      const levels = Array.from(
        { length: count },
        (_, seat): BotLevel => BOT_LEVELS[seat % BOT_LEVELS.length] ?? "easy",
      );
      let draws = 0;
      for (let seed = 1; seed <= 40; seed++) {
        if (playOut(levels, seed).result?.kind === "draw") draws++;
      }
      expect(draws).toBeLessThan(5);
    },
  );

  it.each([
    { better: "medium", other: "easy", games: 80, least: 50 },
    { better: "hard", other: "easy", games: 80, least: 56 },
    { better: "hard", other: "medium", games: 160, least: 80 },
  ] as const)(
    "are won by $better more often than by $other",
    ({ better, other, games, least }) => {
      expect(winsOf(better, other, games)).toBeGreaterThan(least);
    },
    20_000,
  );

  it.each([5, 9, 18])("end with a stockpile of %i cards", (stockSize) => {
    expect(playOut(["hard", "medium"], 7, { ...DEFAULT_RULES, stockSize }).result).not.toBeNull();
  });
});

describe("the advice of the coach", () => {
  const adviceFor = (ranks: TableRanks): Advice & { state: GameState } => {
    const state = table(ranks);
    return { ...advise(sightOf(state)), state };
  };

  it("plays the stockpile card first", () => {
    const { move, reason } = adviceFor({ builds: [upTo(4)], hand: [5, 5, 9], stock: [9, 5] });
    expect(reason).toEqual({ kind: "stock" });
    expect(move).toEqual({ type: "play", from: { zone: "stock" }, to: 0 });
  });

  it("says so when the last card wins", () => {
    const { reason } = adviceFor({ builds: [upTo(4)], hand: [9, 9], stock: [5] });
    expect(reason).toEqual({ kind: "win" });
  });

  it("names the ranks on the way to the stockpile card", () => {
    const { move, reason, state } = adviceFor({
      builds: [upTo(3)],
      hand: [5, 9, 11],
      aux: [[4]],
      stock: [9, 6],
    });
    expect(reason).toEqual({ kind: "towards", ranks: [4, 5], goal: 6 });
    expect(move).toEqual({ type: "play", from: { zone: "aux", pile: 0 }, to: 0 });
    const next = advise(sightOf(applyMove(state, move, seeded(1)).state));
    expect(next.reason).toEqual({ kind: "towards", ranks: [5], goal: 6 });
  });

  it("counts on across the King to a new pile", () => {
    const { reason } = adviceFor({
      builds: [upTo(12), upTo(5), upTo(5), upTo(5)],
      hand: [13, 1, 9, 11],
      stock: [9, 2],
    });
    expect(reason).toEqual({ kind: "towards", ranks: [13, 1], goal: 2 });
  });

  it("covers an open joker", () => {
    const { move, reason, state } = adviceFor({
      builds: [upTo(4, "joker")],
      hand: [5, 9],
      stock: [9, 12],
    });
    expect(reason).toEqual({ kind: "cover" });
    expect(move.type === "play" && move.from.zone === "hand" && rankOf(move.from.card)).toBe(5);
    expect(state.turn).toBe(0);
  });

  it("holds a card back that would help the rival, and names it", () => {
    const { move, reason } = adviceFor({
      builds: [upTo(6), upTo(1), upTo(1), upTo(1)],
      hand: [7, 10, 10, 12, 12, 9],
      stock: [9, 12],
      rivalStock: [3, 8],
    });
    expect(move.type).toBe("discard");
    expect(reason).toMatchObject({ kind: "discard", held: { rank: 7, rival: 0, opens: 8 } });
  });

  it("takes the place that a rival is waiting for", () => {
    const { reason } = adviceFor({
      builds: [upTo(7), upTo(1), upTo(1), upTo(1)],
      hand: [8, 10, 10, 12, 12, 11],
      stock: [9, 6],
      rivalStock: [3, 8],
    });
    expect(reason).toEqual({ kind: "block", rival: 0, rank: 8 });
  });

  it("puts a card on the side pile of the same rank", () => {
    const { move, reason } = adviceFor({
      builds: [upTo(1), upTo(1), upTo(1), upTo(1)],
      hand: [10, 11, 12, 13, 8, 7],
      aux: [[5], [10]],
      stock: [9, 9],
    });
    expect(move).toMatchObject({ type: "discard", to: { zone: "aux", pile: 1 } });
    expect(reason).toEqual({ kind: "discard", how: "same-rank", held: null });
  });

  it("tucks a card under the stockpile only when no side pile takes any", () => {
    const { reason } = adviceFor({
      builds: [upTo(1), upTo(1), upTo(1), upTo(1)],
      hand: [10, 11, 12, 13],
      aux: [[5], [6], [7], [8]],
      stock: [9, 9],
    });
    expect(reason).toEqual({ kind: "discard", how: "tuck", held: null });
  });
});
