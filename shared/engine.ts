import {
  ACE,
  type CardId,
  fullDeck,
  isJoker,
  KING,
  type Random,
  rankOf,
  shuffle,
} from "./cards.ts";

export const HAND_SIZE = 6;
export const BUILD_PILES = 4;
export const AUX_PILES = 4;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
/** Without this limit a table where nobody can play would borrow the same cards forever. */
export const IDLE_BORROWS_TO_DRAW = 5;

export interface HouseRules {
  /** Cards in each stockpile at the start. */
  stockSize: number;
  /** Players may look through their own stockpile (rulebook section 9). */
  openStock: boolean;
  /** Nothing left to draw: borrow from all stockpiles, or end in a draw (section 10). */
  emptyDeck: "borrow" | "draw";
  /** A joker as last stockpile card wins only once it is covered (section 10). */
  coverLastJoker: boolean;
}

export const DEFAULT_RULES: HouseRules = {
  stockSize: 13,
  openStock: false,
  emptyDeck: "borrow",
  coverLastJoker: true,
};

/** In every pile the last card is the top card. */
export interface PlayerCards {
  stock: CardId[];
  hand: CardId[];
  aux: CardId[][];
}

export interface GameState {
  rules: HouseRules;
  players: PlayerCards[];
  draw: CardId[];
  builds: CardId[][];
  completed: CardId[];
  dealer: number;
  turn: number;
  turnCount: number;
  /** Turns that ended, and borrows from the stockpiles, since somebody last played a card. */
  idleTurns: number;
  idleBorrows: number;
  /** The building pile holding the joker that emptied a stockpile and still needs its cover. */
  winningPile: number | null;
  result: GameResult | null;
}

export type GameResult = { kind: "win"; winner: number } | { kind: "draw" };

export type Source =
  { zone: "hand"; card: CardId } | { zone: "stock" } | { zone: "aux"; pile: number };

export type DiscardTarget = { zone: "aux"; pile: number } | { zone: "stock" };

export type Move =
  { type: "play"; from: Source; to: number } | { type: "discard"; card: CardId; to: DiscardTarget };

export type GameEvent =
  | { type: "deal"; dealer: number }
  | { type: "turn"; player: number }
  | { type: "draw"; player: number; count: number }
  | {
      type: "play";
      player: number;
      card: CardId;
      as: number;
      from: Source["zone"];
      aux: number | null;
      to: number;
    }
  | { type: "complete"; player: number; pile: number }
  /** `card` is null when it went face-down beneath the stockpile. */
  | { type: "discard"; player: number; card: CardId | null; aux: number | null }
  | { type: "recycle"; count: number }
  | { type: "borrow"; each: number }
  | { type: "over"; result: GameResult };

/** What one player can see and use. The browser builds the same from its view of the table. */
export interface Bench {
  hand: readonly CardId[];
  stockTop: CardId | null;
  stockCount: number;
  aux: readonly (readonly CardId[])[];
  coverLastJoker: boolean;
}

export type PlayProblem = "no-card" | "wrong-rank" | "double-joker" | "no-cover" | "cover-needed";
export type DiscardProblem = "no-card" | "open-joker" | "wrong-pile";

export function top<T>(pile: readonly T[]): T | null {
  return pile.at(-1) ?? null;
}

/** The rank a building pile waits for. A joker as King waits for the Ace of the next pile. */
export function nextRank(pile: readonly CardId[]): number {
  return pile.length >= KING ? ACE : pile.length + 1;
}

/** A joker is only ever on top of a building pile while its cover is still owed. */
export function hasOpenJoker(pile: readonly CardId[]): boolean {
  const card = top(pile);
  return card !== null && isJoker(card);
}

/** The rank an auxiliary pile collects, or null while any rank may go there. */
export function auxRank(pile: readonly CardId[]): number | null {
  const natural = pile.find((card) => !isJoker(card));
  return natural === undefined ? null : rankOf(natural);
}

export function benchOf(state: GameState, player: number): Bench {
  const cards = playerCards(state, player);
  return {
    hand: cards.hand,
    stockTop: top(cards.stock),
    stockCount: cards.stock.length,
    aux: cards.aux,
    coverLastJoker: state.rules.coverLastJoker,
  };
}

export function sourceCard(bench: Bench, from: Source): CardId | null {
  switch (from.zone) {
    case "hand":
      return bench.hand.includes(from.card) ? from.card : null;
    case "stock":
      return bench.stockTop;
    case "aux":
      return top(bench.aux[from.pile] ?? []);
  }
}

/** The cards of a player once one of them has been played. */
export function benchAfter(bench: Bench, from: Source): Bench {
  switch (from.zone) {
    case "hand":
      return { ...bench, hand: bench.hand.filter((card) => card !== from.card) };
    case "stock":
      // The next stockpile card is still hidden, so nobody can count on it.
      return { ...bench, stockTop: null, stockCount: bench.stockCount - 1 };
    case "aux":
      return {
        ...bench,
        aux: bench.aux.map((pile, index) => (index === from.pile ? pile.slice(0, -1) : pile)),
      };
  }
}

export function buildsAfter(
  builds: readonly (readonly CardId[])[],
  card: CardId,
  to: number,
): CardId[][] {
  return builds.map((pile, index) => {
    if (index !== to) return [...pile];
    if (pile.length >= KING) return [card];
    const grown = [...pile, card];
    return grown.length === KING && !isJoker(card) ? [] : grown;
  });
}

/** How many cards of a rank could be played right now. */
function readyCards(bench: Bench, rank: number): number {
  let count = bench.hand.filter((card) => rankOf(card) === rank).length;
  if (bench.stockTop !== null && rankOf(bench.stockTop) === rank) count++;
  for (const pile of bench.aux) {
    for (let i = pile.length - 1; i >= 0 && rankOf(pile[i] as CardId) === rank; i--) count++;
  }
  return count;
}

function canCoverJokers(builds: readonly (readonly CardId[])[], bench: Bench): boolean {
  const owed = new Map<number, number>();
  for (const pile of builds) {
    if (hasOpenJoker(pile)) owed.set(nextRank(pile), (owed.get(nextRank(pile)) ?? 0) + 1);
  }
  return [...owed].every(([rank, count]) => readyCards(bench, rank) >= count);
}

function winsAtOnce(bench: Bench, from: Source, card: CardId): boolean {
  return (
    from.zone === "stock" && bench.stockCount === 1 && !(isJoker(card) && bench.coverLastJoker)
  );
}

/**
 * Null when the play is legal. A joker is only playable with its cover at hand, and a card that an
 * open joker depends on cannot leave: this way a turn can always be finished.
 */
export function playProblem(
  builds: readonly (readonly CardId[])[],
  bench: Bench,
  from: Source,
  to: number,
): PlayProblem | null {
  const pile = builds[to];
  const card = sourceCard(bench, from);
  if (!pile || card === null) return "no-card";
  if (isJoker(card)) {
    if (hasOpenJoker(pile)) return "double-joker";
  } else if (rankOf(card) !== nextRank(pile)) {
    return "wrong-rank";
  }
  if (winsAtOnce(bench, from, card)) return null;
  if (canCoverJokers(buildsAfter(builds, card, to), benchAfter(bench, from))) return null;
  return isJoker(card) ? "no-cover" : "cover-needed";
}

export function discardProblem(
  builds: readonly (readonly CardId[])[],
  bench: Bench,
  card: CardId,
  to: DiscardTarget,
): DiscardProblem | null {
  if (!bench.hand.includes(card)) return "no-card";
  if (builds.some(hasOpenJoker)) return "open-joker";
  if (to.zone === "stock") return null;
  const pile = bench.aux[to.pile];
  if (!pile) return "wrong-pile";
  const rank = auxRank(pile);
  return isJoker(card) || rank === null || rank === rankOf(card) ? null : "wrong-pile";
}

export function legalPlays(
  builds: readonly (readonly CardId[])[],
  bench: Bench,
): Extract<Move, { type: "play" }>[] {
  const sources: Source[] = [
    { zone: "stock" },
    ...bench.aux.map((_, pile): Source => ({ zone: "aux", pile })),
    ...bench.hand.map((card): Source => ({ zone: "hand", card })),
  ];
  return sources.flatMap((from) =>
    builds.flatMap((_, to) =>
      playProblem(builds, bench, from, to) === null ? [{ type: "play" as const, from, to }] : [],
    ),
  );
}

function playerCards(state: GameState, player: number): PlayerCards {
  const cards = state.players[player];
  if (!cards) throw new Error(`No player ${player}`);
  return cards;
}

export interface Step {
  state: GameState;
  events: GameEvent[];
}

export function startGame(
  playerCount: number,
  rules: HouseRules,
  dealer: number,
  random: Random,
): Step {
  if (playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
    throw new Error(`Cannot deal for ${playerCount} players`);
  }
  const draw = shuffle(fullDeck(), random);
  const players = Array.from({ length: playerCount }, () => ({
    stock: draw.splice(-rules.stockSize),
    hand: [],
    aux: Array.from({ length: AUX_PILES }, (): CardId[] => []),
  }));
  const state: GameState = {
    rules,
    players,
    draw,
    builds: Array.from({ length: BUILD_PILES }, () => []),
    completed: [],
    dealer,
    turn: dealer,
    turnCount: 0,
    idleTurns: 0,
    idleBorrows: 0,
    winningPile: null,
    result: null,
  };
  const events: GameEvent[] = [{ type: "deal", dealer }];
  passTurn(state, events, random);
  return { state, events };
}

/** Applies a move for the player whose turn it is. Throws on an illegal move. */
export function applyMove(before: GameState, move: Move, random: Random): Step {
  if (before.result) throw new Error("The game is over");
  const state = structuredClone(before);
  const events: GameEvent[] = [];
  if (move.type === "play") play(state, move, events, random);
  else discard(state, move, events, random);
  return { state, events };
}

function play(
  state: GameState,
  move: Extract<Move, { type: "play" }>,
  events: GameEvent[],
  random: Random,
): void {
  const player = state.turn;
  const bench = benchOf(state, player);
  const problem = playProblem(state.builds, bench, move.from, move.to);
  const card = sourceCard(bench, move.from);
  const pile = state.builds[move.to];
  if (problem !== null || card === null || !pile) throw new Error(`Illegal play: ${problem}`);
  state.idleTurns = 0;
  state.idleBorrows = 0;

  const cards = playerCards(state, player);
  if (move.from.zone === "hand") cards.hand.splice(cards.hand.indexOf(card), 1);
  else if (move.from.zone === "stock") cards.stock.pop();
  else cards.aux[move.from.pile]?.pop();

  const coversWinningJoker = state.winningPile === move.to;
  const as = nextRank(pile);
  if (pile.length >= KING) {
    state.completed.push(...pile);
    state.builds[move.to] = [card];
    events.push({ type: "complete", player, pile: move.to });
  } else {
    pile.push(card);
  }
  events.push({
    type: "play",
    player,
    card,
    as,
    from: move.from.zone,
    aux: move.from.zone === "aux" ? move.from.pile : null,
    to: move.to,
  });
  if (as === KING && !isJoker(card)) {
    state.completed.push(...pile);
    state.builds[move.to] = [];
    events.push({ type: "complete", player, pile: move.to });
  }

  if (coversWinningJoker || winsAtOnce(bench, move.from, card)) {
    finish(state, events, { kind: "win", winner: player });
    return;
  }
  if (move.from.zone === "stock" && cards.stock.length === 0) state.winningPile = move.to;
  if (cards.hand.length === 0) refill(state, player, events, random);
}

function discard(
  state: GameState,
  move: Extract<Move, { type: "discard" }>,
  events: GameEvent[],
  random: Random,
): void {
  const player = state.turn;
  const problem = discardProblem(state.builds, benchOf(state, player), move.card, move.to);
  if (problem !== null) throw new Error(`Illegal discard: ${problem}`);
  const cards = playerCards(state, player);
  cards.hand.splice(cards.hand.indexOf(move.card), 1);
  if (move.to.zone === "aux") {
    cards.aux[move.to.pile]?.push(move.card);
    events.push({ type: "discard", player, card: move.card, aux: move.to.pile });
  } else {
    cards.stock.unshift(move.card);
    events.push({ type: "discard", player, card: null, aux: null });
  }
  passTurn(state, events, random);
}

function passTurn(state: GameState, events: GameEvent[], random: Random): void {
  state.turn = (state.turn + 1) % state.players.length;
  state.turnCount++;
  state.idleTurns++;
  events.push({ type: "turn", player: state.turn });
  refill(state, state.turn, events, random);
}

function refill(state: GameState, player: number, events: GameEvent[], random: Random): void {
  const { hand } = playerCards(state, player);
  let drawn = 0;
  while (hand.length < HAND_SIZE) {
    if (state.draw.length === 0 && !restockDrawPile(state, HAND_SIZE - hand.length, events, random))
      break;
    hand.push(state.draw.pop() as CardId);
    drawn++;
  }
  if (drawn > 0) events.push({ type: "draw", player, count: drawn });
  else if (hand.length < HAND_SIZE) finish(state, events, { kind: "draw" });
}

function restockDrawPile(
  state: GameState,
  needed: number,
  events: GameEvent[],
  random: Random,
): boolean {
  if (state.completed.length > 0) {
    events.push({ type: "recycle", count: state.completed.length });
    state.draw = shuffle(state.completed, random);
    state.completed = [];
    return true;
  }
  if (state.rules.emptyDeck === "draw" || state.idleBorrows >= IDLE_BORROWS_TO_DRAW) return false;
  const spare = Math.min(...state.players.map(({ stock }) => stock.length)) - 1;
  const each = Math.min(Math.ceil(needed / state.players.length), spare);
  if (each < 1) return false;
  state.draw = shuffle(
    state.players.flatMap(({ stock }) => stock.splice(0, each)),
    random,
  );
  state.idleBorrows++;
  events.push({ type: "borrow", each });
  return true;
}

function finish(state: GameState, events: GameEvent[], result: GameResult): void {
  state.result = result;
  events.push({ type: "over", result });
}
