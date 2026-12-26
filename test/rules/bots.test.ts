import { describe, expect, it } from "vitest";
import { type BotLevel, chooseMove, sightOf } from "../../shared/bot.ts";
import { TOTAL_CARDS } from "../../shared/cards.ts";
import {
  applyMove,
  DEFAULT_RULES,
  type GameState,
  type HouseRules,
  hasOpenJoker,
  startGame,
} from "../../shared/engine.ts";
import { seeded } from "./helpers.ts";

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
    state = applyMove(
      state,
      chooseMove(sightOf(state), levels[state.turn] ?? "sharp", random),
      random,
    ).state;
    if (state.turnCount !== turnBefore) expect(jokersOpen).toBe(false);
    if (new Set(cardsInPlay(state)).size !== TOTAL_CARDS) throw new Error("A card went missing");
  }
  return state;
}

describe("whole games between bots", () => {
  it.each([2, 3, 4])(
    "end, keep all 108 cards and never strand a joker with %i players",
    (count) => {
      const levels = Array.from(
        { length: count },
        (_, seat): BotLevel => (seat % 2 ? "easy" : "sharp"),
      );
      const turns: number[] = [];
      let draws = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const end = playOut(levels, seed);
        turns.push(end.turnCount);
        if (end.result?.kind === "draw") draws++;
      }
      turns.sort((a, b) => a - b);
      console.warn(
        `${count} players, 40 games: turns min ${turns[0]}, median ${turns[20]}, max ${turns[39]}, draws ${draws}`,
      );
      expect(draws).toBeLessThan(10);
    },
  );

  it("are won more often by the sharp bot", () => {
    let sharp = 0;
    const games = 60;
    for (let seed = 1; seed <= games; seed++) {
      const seat = seed % 2;
      const levels: BotLevel[] = seat === 0 ? ["sharp", "easy"] : ["easy", "sharp"];
      const { result } = playOut(levels, seed);
      if (result?.kind === "win" && result.winner === seat) sharp++;
    }
    console.warn(`sharp bot won ${sharp} of ${games}`);
    expect(sharp).toBeGreaterThan(games * 0.6);
  });

  it.each([5, 9, 18])("end with a stockpile of %i cards", (stockSize) => {
    expect(playOut(["sharp", "sharp"], 7, { ...DEFAULT_RULES, stockSize }).result).not.toBeNull();
  });
});
