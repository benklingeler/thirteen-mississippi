import { type CardId, fullDeck, type Random, rankOf } from "../../shared/cards.ts";
import { DEFAULT_RULES, type GameState, type HouseRules } from "../../shared/engine.ts";

/** Small seeded generator, so that every run of a test deals the same cards. */
export function seeded(seed: number): Random {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hands out real cards by rank, each card once. */
export function cardBox() {
  const left = fullDeck();
  const take = (rank: number): CardId => {
    const index = left.findIndex((card) => rankOf(card) === rank);
    if (index < 0) throw new Error(`No card of rank ${rank} left`);
    return left.splice(index, 1)[0] as CardId;
  };
  return { take, many: (...ranks: number[]) => ranks.map(take), rest: () => left.splice(0) };
}

export interface TableRanks {
  builds?: number[][];
  hand: number[];
  stock?: number[];
  aux?: number[][];
  rivalStock?: number[];
  rivalHand?: number[];
  draw?: number[];
  completed?: number[];
  rules?: Partial<HouseRules>;
}

/** A two player table where player 0 is to move. Piles are listed bottom to top, by rank. */
export function table(ranks: TableRanks): GameState {
  const box = cardBox();
  const four = (piles: number[][] = []) =>
    Array.from({ length: 4 }, (_, index) => box.many(...(piles[index] ?? [])));
  const state: GameState = {
    rules: { ...DEFAULT_RULES, ...ranks.rules },
    builds: four(ranks.builds),
    players: [
      {
        hand: box.many(...ranks.hand),
        stock: box.many(...(ranks.stock ?? [9, 9, 9])),
        aux: four(ranks.aux),
      },
      {
        hand: box.many(...(ranks.rivalHand ?? [])),
        stock: box.many(...(ranks.rivalStock ?? [8, 8, 8])),
        aux: four(),
      },
    ],
    draw: [],
    completed: box.many(...(ranks.completed ?? [])),
    dealer: 1,
    turn: 0,
    turnCount: 1,
    idleTurns: 0,
    idleBorrows: 0,
    winningPile: null,
    result: null,
  };
  state.draw = ranks.draw ? box.many(...ranks.draw) : box.rest();
  return state;
}

/** A building pile from Ace up to `rank`, optionally with a joker in the last place. */
export function upTo(rank: number, last: "natural" | "joker" = "natural"): number[] {
  const pile = Array.from({ length: rank }, (_, index) => index + 1);
  if (last === "joker") pile[rank - 1] = 0;
  return pile;
}
