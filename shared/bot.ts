import { type CardId, isJoker, KING, type Random, rankOf } from "./cards.ts";
import {
  auxRank,
  type Bench,
  benchAfter,
  buildsAfter,
  type DiscardTarget,
  discardProblem,
  type GameState,
  hasOpenJoker,
  legalPlays,
  type Move,
  nextRank,
  sourceCard,
} from "./engine.ts";
import { type GameView, ownBench, viewFor } from "./view.ts";

export const BOT_LEVELS = ["easy", "medium", "hard"] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

/** Everything a bot may know: its own bench, the shared piles and the open stockpile cards. */
export interface BotSight {
  builds: readonly (readonly CardId[])[];
  bench: Bench;
  /** Top stockpile cards of the other players, next player first. */
  rivals: readonly (CardId | null)[];
  /** Nobody played a card for a whole round: time to stop holding cards back. */
  isStalled: boolean;
}

/** Why a move is a good one. The coach turns it into a sentence. */
export type Reason =
  | { kind: "win" }
  | { kind: "stock" }
  | { kind: "cover" }
  /** The ranks to play one after the other until the stockpile card fits. */
  | { kind: "towards"; ranks: number[]; goal: number }
  | { kind: "empty-hand" }
  /** Steps over the rank that the stockpile of this rival is waiting for. */
  | { kind: "block"; rival: number; rank: number }
  | { kind: "free-pile" }
  | { kind: "side-card" }
  | { kind: "hand-card" }
  | {
      kind: "discard";
      how: "same-rank" | "new-pile" | "tuck";
      /** A play that was left out on purpose, because it would help this rival. */
      held: { rank: number; rival: number; opens: number } | null;
    };

export interface Advice {
  move: Move;
  reason: Reason;
}

type Play = Extract<Move, { type: "play" }>;

/** The table as the person looking at it knows it, or null for somebody who only watches. */
export function sightFrom(view: GameView): BotSight | null {
  const bench = ownBench(view);
  if (!bench || !view.own) return null;
  const { player } = view.own;
  const count = view.players.length;
  return {
    builds: view.builds,
    bench,
    rivals: Array.from(
      { length: count - 1 },
      (_, step) => view.players[(player + step + 1) % count]?.stockTop ?? null,
    ),
    isStalled: view.isStalled,
  };
}

export function sightOf(state: GameState): BotSight {
  const sight = sightFrom(viewFor(state, state.turn));
  if (!sight) throw new Error("Nobody is to move");
  return sight;
}

export function chooseMove(sight: BotSight, level: BotLevel, random: Random): Move {
  if (level === "hard") return advise(sight).move;
  // Medium plans its own cards well but never looks at what it opens for others.
  if (level === "medium" || random() < EASY_BOT_PLANS) return advise({ ...sight, rivals: [] }).move;
  return chooseCarelessly(sight, random);
}

/** How often an easy bot thinks before it moves. Without this it hardly ever wins a game. */
const EASY_BOT_PLANS = 0.4;

/** The best move this module knows, with the thought behind it. */
export function advise(sight: BotSight): Advice {
  const { builds, bench } = sight;
  const plays = legalPlays(builds, bench);

  const covers = plays.filter((play) => hasOpenJoker(builds[play.to] ?? []));
  if (covers.length > 0) {
    return {
      move: bestOf(covers, (play) => valueAfter(sight, play)),
      reason: { kind: bench.stockCount === 0 ? "win" : "cover" },
    };
  }

  const fromStock = plays.filter((play) => play.from.zone === "stock");
  if (fromStock.length > 0) {
    return {
      move: bestOf(fromStock, (play) => valueAfter(sight, play)),
      reason: { kind: bench.stockCount === 1 ? "win" : "stock" },
    };
  }

  const line = bestLine(sight);
  const last = line.at(-1);
  if (last?.from.zone === "stock" && bench.stockTop !== null) {
    // Other useful plays can wait: the way to the stockpile card stays easy to follow.
    const way = line.filter((play) => play.to === last.to);
    const first = way.find((play) => plays.some((legal) => isSamePlay(legal, play))) ?? line[0];
    if (first) {
      const start = nextRank(builds[last.to] ?? []);
      const ranks = way.slice(0, -1).map((_, step) => ((start - 1 + step) % KING) + 1);
      return { move: first, reason: { kind: "towards", ranks, goal: rankOf(bench.stockTop) } };
    }
  }
  const first = line[0];
  if (first) return { move: first, reason: reasonForPlay(sight, first, line) };
  const spare = sight.isStalled ? plays[0] : undefined;
  if (spare) return { move: spare, reason: reasonForPlay(sight, spare, [spare]) };
  return chooseDiscard(sight, plays);
}

/** The shortest legal way to end a turn: cover what is owed, then discard. */
export function finishTurn(sight: BotSight): Move {
  const plays = legalPlays(sight.builds, sight.bench);
  const cover = plays.find((play) => hasOpenJoker(sight.builds[play.to] ?? []));
  return cover ?? chooseDiscard(sight, plays).move;
}

function bestOf<T>(options: readonly T[], value: (option: T) => number): T {
  const ranked = options.map((option) => ({ option, value: value(option) }));
  return ranked.reduce((best, next) => (next.value > best.value ? next : best)).option;
}

function isSamePlay(a: Play, b: Play): boolean {
  if (a.to !== b.to || a.from.zone !== b.from.zone) return false;
  if (a.from.zone === "hand" && b.from.zone === "hand") return a.from.card === b.from.card;
  return a.from.zone !== "aux" || b.from.zone !== "aux" || a.from.pile === b.from.pile;
}

const STOCK_PLAYED = 100;
const HAND_EMPTIED = 14;
/** Enough for every hand seen in simulated games, and a bound for the unlucky rest. */
const MAX_POSITIONS = 600;

interface Line {
  value: number;
  plays: Play[];
}

/** The most useful run of plays for this turn. Empty when it is better to stop. */
function bestLine(sight: BotSight): Play[] {
  return explore(sight, new Map(), { left: MAX_POSITIONS }).plays;
}

function explore(sight: BotSight, known: Map<string, Line>, budget: { left: number }): Line {
  const { builds, bench } = sight;
  const key = keyOf(sight);
  const seen = known.get(key);
  if (seen) return seen;
  let best: Line = {
    value: builds.some(hasOpenJoker) ? Number.NEGATIVE_INFINITY : rate(sight),
    plays: [],
  };
  if (budget.left-- > 0) {
    for (const play of distinctPlays(sight, legalPlays(builds, bench))) {
      const after = sightAfter(sight, play);
      let rest: Line;
      if (play.from.zone === "stock") rest = { value: STOCK_PLAYED + rate(after), plays: [] };
      else if (after.bench.hand.length === 0 && !after.builds.some(hasOpenJoker))
        rest = { value: HAND_EMPTIED + rate(after), plays: [] };
      else rest = explore(after, known, budget);
      if (rest.value > best.value) best = { value: rest.value, plays: [play, ...rest.plays] };
    }
  }
  known.set(key, best);
  return best;
}

function sightAfter(sight: BotSight, play: Play): BotSight {
  const card = sourceCard(sight.bench, play.from) as CardId;
  return {
    ...sight,
    builds: buildsAfter(sight.builds, card, play.to),
    bench: benchAfter(sight.bench, play.from),
  };
}

function valueAfter(sight: BotSight, play: Play): number {
  return explore(sightAfter(sight, play), new Map(), { left: MAX_POSITIONS }).value;
}

function keyOf({ builds, bench }: BotSight): string {
  const piles = builds.map((pile) => `${nextRank(pile)}${hasOpenJoker(pile) ? "j" : ""}`);
  const hand = bench.hand.map(rankOf).sort((a, b) => a - b);
  return `${piles}|${hand}|${bench.aux.map((pile) => pile.length)}`;
}

/** Leaves out plays that only differ in the picture of the card or in equal piles. */
function distinctPlays({ builds, bench }: BotSight, plays: readonly Play[]): Play[] {
  const seen = new Set<string>();
  return plays.filter((play) => {
    const pile = builds[play.to] ?? [];
    const source =
      play.from.zone === "aux"
        ? `aux${play.from.pile}`
        : `${play.from.zone}${rankOf(sourceCard(bench, play.from) as CardId)}`;
    const key = `${source}>${nextRank(pile)}${hasOpenJoker(pile)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Plays a building pile still needs before it takes this rank. */
function distance(pile: readonly CardId[], rank: number): number {
  return (rank - nextRank(pile) + KING) % KING;
}

/** How good it is to stop here. Only differences between two positions of a turn matter. */
function rate({ builds, bench, rivals }: BotSight): number {
  const hand = bench.hand;
  const jokers =
    hand.filter(isJoker).length + bench.aux.flat().filter((card) => isJoker(card)).length;
  let value = jokers * 9;
  // Every card gone from the hand is a new one next turn, and side piles run out quickly.
  value -= hand.length * 1.5;
  for (const pile of bench.aux) value -= pile.length === 0 ? 0 : 2 + pile.length * 0.6;
  if (bench.stockTop !== null && !isJoker(bench.stockTop)) {
    const goal = rankOf(bench.stockTop);
    value -= Math.min(...builds.map((pile) => distance(pile, goal))) * 0.8;
  }
  rivals.forEach((card, step) => {
    if (card === null || isJoker(card)) return;
    const near = Math.min(...builds.map((pile) => distance(pile, rankOf(card))));
    const weight = step === 0 ? 1 : 0.6;
    if (near === 0) value -= 9 * weight;
    else if (near === 1) value -= 2.5 * weight;
  });
  return value;
}

/** The rival whose stockpile card fits on a pile that waits for this rank. */
function rivalWaitingFor(rivals: BotSight["rivals"], rank: number): number {
  return rivals.findIndex((card) => card !== null && !isJoker(card) && rankOf(card) === rank);
}

function reasonForPlay(sight: BotSight, play: Play, line: readonly Play[]): Reason {
  const { builds, bench, rivals } = sight;
  const rank = nextRank(builds[play.to] ?? []);
  const handPlays = line.filter(({ from }) => from.zone === "hand").length;
  if (handPlays === bench.hand.length) return { kind: "empty-hand" };
  const rival = rivalWaitingFor(rivals, rank);
  if (rival >= 0) return { kind: "block", rival, rank };
  if (play.from.zone === "aux") {
    const isLast = bench.aux[play.from.pile]?.length === 1;
    return { kind: isLast ? "free-pile" : "side-card" };
  }
  return { kind: "hand-card" };
}

function chooseDiscard(sight: BotSight, plays: readonly Play[]): Advice {
  const { builds, bench } = sight;
  const goal = bench.stockTop === null ? 0 : rankOf(bench.stockTop);
  /** Plays until some building pile wants this rank: what is wanted soon should stay at hand. */
  const wait = (rank: number): number => Math.min(...builds.map((pile) => distance(pile, rank)));
  const copies = (rank: number): number =>
    bench.hand.filter((card) => rankOf(card) === rank).length;
  const options = bench.hand.flatMap((card) => {
    const rank = rankOf(card);
    const piles = discardPiles(sight, card);
    const target = piles.find(({ isMatch }) => isMatch) ?? piles[0];
    if (!target) return [];
    let value = target.isMatch ? 8 : 0;
    value += wait(rank) + 2 * copies(rank);
    if (rank < goal) value -= 3;
    if (isJoker(card)) value -= 50;
    return [{ card, ...target, value }];
  });
  const held = heldPlay(sight, plays);
  if (options.length > 0) {
    const { card, pile, isMatch } = bestOf(options, ({ value }) => value);
    return {
      move: { type: "discard", card, to: { zone: "aux", pile } },
      reason: { kind: "discard", how: isMatch ? "same-rank" : "new-pile", held },
    };
  }
  const card = bestOf(bench.hand, (held) => wait(rankOf(held)) + 4 * copies(rankOf(held)));
  return {
    move: { type: "discard", card, to: { zone: "stock" } },
    reason: { kind: "discard", how: "tuck", held },
  };
}

function discardPiles({ builds, bench }: BotSight, card: CardId) {
  return bench.aux.flatMap((cards, pile) =>
    discardProblem(builds, bench, card, { zone: "aux", pile }) === null
      ? [{ pile, isMatch: cards.length > 0 && auxRank(cards) === rankOf(card) }]
      : [],
  );
}

/** A card that would fit, but opens a pile for the stockpile of somebody else. */
function heldPlay({ builds, bench, rivals }: BotSight, plays: readonly Play[]) {
  for (const play of plays) {
    const card = sourceCard(bench, play.from);
    if (card === null || isJoker(card)) continue;
    const opens = (nextRank(builds[play.to] ?? []) % KING) + 1;
    const rival = rivalWaitingFor(rivals, opens);
    if (rival >= 0) return { rank: rankOf(card), rival, opens };
  }
  return null;
}

/** Easy bots see what fits, but they do not plan, and they put aside whatever comes to hand. */
function chooseCarelessly(sight: BotSight, random: Random): Move {
  const { builds, bench } = sight;
  const pick = <T>(items: readonly T[]): T | undefined =>
    items[Math.floor(random() * items.length)];
  const plays = legalPlays(builds, bench);
  const cover = plays.find((play) => hasOpenJoker(builds[play.to] ?? []));
  if (cover) return cover;
  const fromStock = plays.find((play) => play.from.zone === "stock");
  if (fromStock) return fromStock;
  const natural = plays.filter((play) => !isJoker(sourceCard(bench, play.from) as CardId));
  const play = pick(natural);
  if (play && (sight.isStalled || random() < 0.65)) return play;
  if (sight.isStalled && plays[0]) return plays[0];

  const spare = bench.hand.filter((card) => !isJoker(card) && discardPiles(sight, card).length > 0);
  const card = pick(spare);
  if (card === undefined) return chooseDiscard(sight, plays).move;
  const piles = discardPiles(sight, card);
  const pile = (piles.find(({ isMatch }) => isMatch) ?? piles[0])?.pile ?? 0;
  const to: DiscardTarget = { zone: "aux", pile };
  return { type: "discard", card, to };
}
