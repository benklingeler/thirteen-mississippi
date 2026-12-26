import { type CardId, fullDeck, JOKER, KING, rankOf } from "../../shared/cards.ts";
import { DEFAULT_RULES, type GameState, type Move } from "../../shared/engine.ts";
import { type Hint, hintOf } from "../game/coach.tsx";

const QUEEN = 12;
const JACK = 11;

const left = fullDeck();
const take = (rank: number): CardId => {
  const index = left.findIndex((card) => rankOf(card) === rank);
  return left.splice(index, 1)[0] as CardId;
};
const takeAll = (...ranks: number[]) => ranks.map(take);

const two = take(2);
const joker = take(JOKER);
const nine = take(9);

/** A small game that is won in two turns and meets every rule on the way. */
export const LESSON_START: GameState = {
  rules: DEFAULT_RULES,
  players: [
    {
      stock: takeAll(KING, 5, 3, 1),
      hand: [two, joker, nine, ...takeAll(7, 10)],
      aux: [[], [], [], []],
    },
    {
      stock: takeAll(6, 2, 10, 4, 8, QUEEN),
      hand: takeAll(7, 8, 10, 11, 13, 4),
      aux: [takeAll(9, 9), takeAll(JACK), [], []],
    },
  ],
  builds: [[], takeAll(...Array.from({ length: JACK }, (_, index) => index + 1)), [], []],
  draw: left.splice(0).reverse(),
  completed: [],
  dealer: 1,
  turn: 0,
  turnCount: 1,
  idleTurns: 0,
  idleBorrows: 0,
  winningPile: null,
  result: null,
};

const stock = { zone: "stock" } as const;
const hand = (card: CardId) => ({ zone: "hand", card }) as const;

/** One card and place per step. The text of a step has the same number in `learn.steps`. */
export const LESSON_HINTS: Hint[] = [
  { source: stock, place: "build-0" },
  { source: hand(two), place: "build-0" },
  { source: stock, place: "build-0" },
  { source: hand(joker), place: "build-0" },
  { source: stock, place: "build-0" },
  { source: hand(nine), place: "aux-0" },
  { source: stock, place: "build-1" },
];

/** What the other player does after the turn of the learner. */
export function rivalMoves(state: GameState): Move[] {
  const card = state.players[1]?.hand.find((held) => rankOf(held) === JACK) as CardId;
  return [
    { type: "play", from: stock, to: 1 },
    { type: "discard", card, to: { zone: "aux", pile: 1 } },
  ];
}

export function isHintedMove({ source, place }: Hint, move: Move): boolean {
  const made = hintOf(move);
  if (made.place !== place || made.source.zone !== source.zone) return false;
  return made.source.zone !== "hand" || source.zone !== "hand" || made.source.card === source.card;
}
