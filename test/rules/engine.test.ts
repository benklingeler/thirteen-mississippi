import { describe, expect, it } from "vitest";
import { isJoker, rankOf, TOTAL_CARDS } from "../../shared/cards.ts";
import {
  applyMove,
  benchOf,
  DEFAULT_RULES,
  type DiscardTarget,
  discardProblem,
  type GameState,
  playProblem,
  type Source,
  startGame,
} from "../../shared/engine.ts";
import { seeded, table, upTo } from "./helpers.ts";

const random = seeded(1);

function handCard(state: GameState, rank: number, nth = 0): Extract<Source, { zone: "hand" }> {
  const card = state.players[0]?.hand.filter((held) => rankOf(held) === rank)[nth];
  if (card === undefined) throw new Error(`No ${rank} in the hand`);
  return { zone: "hand", card };
}

function problem(state: GameState, from: Source, to = 0) {
  return playProblem(state.builds, benchOf(state, 0), from, to);
}

function play(state: GameState, from: Source, to = 0) {
  return applyMove(state, { type: "play", from, to }, random);
}

function discard(state: GameState, rank: number, to: DiscardTarget) {
  return applyMove(state, { type: "discard", card: handCard(state, rank).card, to }, random);
}

function ranks(cards: readonly number[] | undefined): number[] {
  return (cards ?? []).map(rankOf);
}

describe("dealing (section 1)", () => {
  it("uses 108 cards with four jokers", () => {
    const { state } = startGame(4, DEFAULT_RULES, 0, seeded(3));
    const all = [...state.draw, ...state.players.flatMap(({ stock, hand }) => [...stock, ...hand])];
    expect(new Set(all).size).toBe(TOTAL_CARDS);
    expect(all.filter(isJoker)).toHaveLength(4);
  });

  it("deals 13 stockpile cards each and lets the player after the dealer draw six and start", () => {
    const { state } = startGame(3, DEFAULT_RULES, 2, seeded(3));
    expect(state.players.map(({ stock }) => stock.length)).toEqual([13, 13, 13]);
    expect(state.turn).toBe(0);
    expect(state.players.map(({ hand }) => hand.length)).toEqual([6, 0, 0]);
  });
});

describe("building piles (section 4)", () => {
  it("start with an Ace only", () => {
    const state = table({ hand: [1, 5] });
    expect(problem(state, handCard(state, 1))).toBeNull();
    expect(problem(state, handCard(state, 5))).toBe("wrong-rank");
  });

  it("grow by exactly one rank", () => {
    const state = table({ builds: [upTo(4)], hand: [4, 5, 6] });
    expect(problem(state, handCard(state, 5))).toBeNull();
    expect(problem(state, handCard(state, 6))).toBe("wrong-rank");
    expect(problem(state, handCard(state, 4))).toBe("wrong-rank");
  });

  it("leave the table when the King arrives", () => {
    const state = table({ builds: [upTo(12)], hand: [13, 2], completed: [] });
    const after = play(state, handCard(state, 13));
    expect(after.state.builds[0]).toEqual([]);
    expect(after.state.completed).toHaveLength(13);
    expect(after.events.map(({ type }) => type)).toEqual(["play", "complete"]);
  });
});

describe("jokers (section 5)", () => {
  it("stand in for the needed rank when the next natural card is at hand", () => {
    const state = table({ builds: [upTo(1)], hand: [0, 3, 9] });
    const joker = play(state, handCard(state, 0)).state;
    expect(ranks(play(joker, handCard(joker, 3)).state.builds[0])).toEqual([1, 0, 3]);
  });

  it("are not playable without a cover", () => {
    const state = table({ builds: [upTo(5)], hand: [0, 8] });
    expect(problem(state, handCard(state, 0))).toBe("no-cover");
  });

  it("cannot cover another joker", () => {
    const state = table({ builds: [upTo(5)], hand: [0, 0, 7] });
    const after = play(state, handCard(state, 0)).state;
    expect(problem(after, handCard(after, 0))).toBe("double-joker");
  });

  it("may start a pile as Ace", () => {
    const state = table({ hand: [0, 2, 9] });
    const after = play(state, handCard(state, 0)).state;
    expect(problem(after, handCard(after, 2))).toBeNull();
  });

  it("find their cover on the stockpile and on auxiliary piles too", () => {
    const stock = table({ builds: [upTo(5)], hand: [0, 9], stock: [9, 7] });
    expect(problem(stock, handCard(stock, 0))).toBeNull();
    const aux = table({ builds: [upTo(5)], hand: [0, 9], aux: [[7]] });
    expect(problem(aux, handCard(aux, 0))).toBeNull();
    const buried = table({ builds: [upTo(5)], hand: [0, 9], aux: [[7, 0]] });
    expect(problem(buried, handCard(buried, 0))).toBe("no-cover");
  });

  it("allow other moves before the cover, but the cover may not be used elsewhere", () => {
    const state = table({ builds: [upTo(5), upTo(6), upTo(1)], hand: [0, 7, 2, 9] });
    const after = play(state, handCard(state, 0)).state;
    expect(problem(after, handCard(after, 2), 2)).toBeNull();
    expect(problem(after, handCard(after, 7), 1)).toBe("cover-needed");
  });

  it("block the end of the turn until covered", () => {
    const state = table({ builds: [upTo(5)], hand: [0, 7, 9] });
    const open = play(state, handCard(state, 0)).state;
    const nine = handCard(open, 9).card;
    expect(discardProblem(open.builds, benchOf(open, 0), nine, { zone: "stock" })).toBe(
      "open-joker",
    );
    const covered = play(open, handCard(open, 7)).state;
    expect(discardProblem(covered.builds, benchOf(covered, 0), nine, { zone: "stock" })).toBeNull();
  });

  it("as King need a real Ace, which opens the next pile in the same place", () => {
    const without = table({ builds: [upTo(12)], hand: [0, 5] });
    expect(problem(without, handCard(without, 0))).toBe("no-cover");
    const state = table({ builds: [upTo(12)], hand: [0, 1, 5] });
    const king = play(state, handCard(state, 0)).state;
    const after = play(king, handCard(king, 1));
    expect(ranks(after.state.builds[0])).toEqual([1]);
    expect(after.state.completed).toHaveLength(13);
  });
});

describe("the hand (section 3)", () => {
  it("is refilled to six at once when the last card is played", () => {
    const state = table({ builds: [upTo(4)], hand: [5] });
    const after = play(state, handCard(state, 5)).state;
    expect(after.players[0]?.hand).toHaveLength(6);
    expect(after.turn).toBe(0);
  });

  it("stays empty when the last card is discarded, and the turn passes", () => {
    const state = table({ hand: [5] });
    const after = discard(state, 5, { zone: "aux", pile: 0 }).state;
    expect(after.players[0]?.hand).toHaveLength(0);
    expect(after.turn).toBe(1);
    expect(after.players[1]?.hand).toHaveLength(6);
  });
});

describe("auxiliary piles (section 6)", () => {
  const legal = (state: GameState, rank: number, pile: number) =>
    discardProblem(state.builds, benchOf(state, 0), handCard(state, rank).card, {
      zone: "aux",
      pile,
    }) === null;

  it("collect one rank, take jokers anywhere and any rank on jokers alone", () => {
    const state = table({ hand: [5, 0, 9], aux: [[5], [9, 0], [0]] });
    expect(legal(state, 5, 0)).toBe(true);
    expect(legal(state, 9, 0)).toBe(false);
    expect(legal(state, 0, 0)).toBe(true);
    expect(legal(state, 9, 1)).toBe(true);
    expect(legal(state, 5, 1)).toBe(false);
    expect(legal(state, 5, 2)).toBe(true);
    expect(legal(state, 9, 3)).toBe(true);
  });

  it("give only their top card", () => {
    const state = table({ builds: [upTo(1)], hand: [9, 3], aux: [[1, 0, 1]] });
    expect(problem(state, { zone: "aux", pile: 0 }, 1)).toBeNull();
    const next = play(state, { zone: "aux", pile: 0 }, 1).state;
    expect(ranks(next.players[0]?.aux[0])).toEqual([1, 0]);
    expect(problem(next, { zone: "aux", pile: 0 }, 0)).toBeNull();
  });
});

describe("the stockpile (sections 7 and 8)", () => {
  it("takes a hand card at the bottom, so the top card stays", () => {
    const state = table({ hand: [5, 6], stock: [9, 10] });
    const after = discard(state, 5, { zone: "stock" });
    expect(ranks(after.state.players[0]?.stock)).toEqual([5, 9, 10]);
    expect(after.events[0]).toEqual({ type: "discard", player: 0, card: null, aux: null });
  });

  it("wins at once when it is empty, whatever is left elsewhere", () => {
    const state = table({ builds: [upTo(4)], hand: [9, 9], stock: [5], aux: [[3]] });
    expect(play(state, { zone: "stock" }).state.result).toEqual({ kind: "win", winner: 0 });
  });

  it("with a joker as last card wins only once it is covered", () => {
    const state = table({ builds: [upTo(4)], hand: [6, 9], stock: [0] });
    const open = play(state, { zone: "stock" }).state;
    expect(open.result).toBeNull();
    expect(play(open, handCard(open, 6)).state.result).toEqual({ kind: "win", winner: 0 });
  });

  it("with a joker as last card wins at once when the house rule is off", () => {
    const state = table({
      builds: [upTo(4)],
      hand: [9],
      stock: [0],
      rules: { coverLastJoker: false },
    });
    expect(play(state, { zone: "stock" }).state.result).toEqual({ kind: "win", winner: 0 });
  });

  it("does not let a hidden card count as cover", () => {
    const state = table({ builds: [upTo(4)], hand: [9], stock: [6, 0] });
    expect(problem(state, { zone: "stock" })).toBe("no-cover");
  });
});

describe("an empty draw pile (sections 4 and 10)", () => {
  it("is refilled from completed sequences first", () => {
    const state = table({ hand: [5], draw: [], completed: upTo(13) });
    const after = discard(state, 5, { zone: "aux", pile: 0 });
    expect(after.events).toContainEqual({ type: "recycle", count: 13 });
    expect(after.state.players[1]?.hand).toHaveLength(6);
    expect(after.state.draw).toHaveLength(7);
  });

  it("borrows equally from the bottom of every stockpile", () => {
    const state = table({
      hand: [5],
      draw: [],
      stock: [2, 3, 4, 9, 9],
      rivalStock: [2, 3, 4, 8, 8],
    });
    const after = discard(state, 5, { zone: "aux", pile: 0 });
    expect(after.events).toContainEqual({ type: "borrow", each: 3 });
    expect(after.state.players.map(({ stock }) => ranks(stock))).toEqual([
      [9, 9],
      [8, 8],
    ]);
    expect(after.state.players[1]?.hand).toHaveLength(6);
  });

  it("ends in a draw when a stockpile would be emptied", () => {
    const state = table({ hand: [5], draw: [], stock: [9], rivalStock: [8, 8] });
    const after = discard(state, 5, { zone: "aux", pile: 0 });
    expect(after.state.result).toEqual({ kind: "draw" });
    expect(after.state.players.map(({ stock }) => stock.length)).toEqual([1, 2]);
  });

  it("ends in a draw right away when the table chose that rule", () => {
    const state = table({ hand: [5], draw: [], rules: { emptyDeck: "draw" } });
    expect(discard(state, 5, { zone: "aux", pile: 0 }).state.result).toEqual({ kind: "draw" });
  });
});

describe("a table where nobody plays", () => {
  it("goes on while there are cards to draw", () => {
    let state = table({ hand: [5, 6, 7, 8, 9, 10] });
    for (let turn = 0; turn < 40; turn++) {
      const card = state.players[state.turn]?.hand[0] as number;
      state = applyMove(state, { type: "discard", card, to: { zone: "stock" } }, random).state;
    }
    expect(state.result).toBeNull();
  });

  it("ends in a draw after borrowing five times without a play", () => {
    let state = table({ hand: [5, 6, 7, 8, 9, 10], draw: [], rivalHand: [5, 6, 7, 8, 9, 10] });
    let borrows = 0;
    for (let turn = 0; turn < 30 && !state.result; turn++) {
      const card = state.players[state.turn]?.hand[0] as number;
      const step = applyMove(state, { type: "discard", card, to: { zone: "stock" } }, random);
      borrows += step.events.filter(({ type }) => type === "borrow").length;
      state = step.state;
    }
    expect(state.result).toEqual({ kind: "draw" });
    expect(borrows).toBe(5);
  });

  it("starts counting again when somebody plays", () => {
    const state = { ...table({ hand: [1, 6] }), idleBorrows: 4, idleTurns: 9 };
    expect(play(state, handCard(state, 1)).state).toMatchObject({ idleBorrows: 0, idleTurns: 0 });
  });
});

it("rejects moves after the end and moves with cards the player does not hold", () => {
  const state = table({ builds: [upTo(4)], hand: [9], stock: [5] });
  const over = play(state, { zone: "stock" }).state;
  expect(() => discard(over, 9, { zone: "stock" })).toThrow("over");
  const foreign = state.players[1]?.stock[0] as number;
  expect(() => play(state, { zone: "hand", card: foreign })).toThrow("no-card");
});
