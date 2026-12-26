import { type CardId, isJoker, type Random, rankOf } from "./cards.ts";
import {
  auxRank,
  type Bench,
  benchOf,
  discardProblem,
  type GameState,
  hasOpenJoker,
  legalPlays,
  type Move,
  nextRank,
  playProblem,
  type Source,
  sourceCard,
  top,
} from "./engine.ts";

export type BotLevel = "easy" | "sharp";

/** Everything a bot may know: its own bench, the shared piles and the open stockpile cards. */
export interface BotSight {
  builds: readonly (readonly CardId[])[];
  bench: Bench;
  /** Top stockpile cards of the other players, next player first. */
  rivals: readonly (CardId | null)[];
  /** Nobody played a card for a whole round: time to stop holding cards back. */
  stalled: boolean;
}

export function sightOf(state: GameState): BotSight {
  const count = state.players.length;
  return {
    builds: state.builds,
    bench: benchOf(state, state.turn),
    rivals: Array.from({ length: count - 1 }, (_, step) =>
      top(state.players[(state.turn + step + 1) % count]?.stock ?? []),
    ),
    stalled: state.idleTurns > count,
  };
}

type Play = Extract<Move, { type: "play" }>;

export function chooseMove(sight: BotSight, level: BotLevel, random: Random): Move {
  const { builds, bench } = sight;
  const plays = legalPlays(builds, bench);

  const cover = plays.find((play) => hasOpenJoker(builds[play.to] ?? []));
  if (cover) return cover;

  const fromStock = plays.find((play) => play.from.zone === "stock");
  if (fromStock) return fromStock;
  if (sight.stalled && plays[0]) return plays[0];

  if (level === "easy") {
    const plain = plays.filter((play) => !playsJoker(bench, play));
    const pick = plain[Math.floor(random() * plain.length)];
    if (pick && random() < 0.8) return pick;
  } else {
    const step = stepTowardsStock(sight);
    if (step) return step;
    const pick = bestSpareCard(sight, plays);
    if (pick) return pick;
  }
  return chooseDiscard(sight);
}

/** The shortest legal way to end a turn: cover what is owed, then discard. */
export function finishTurn(sight: BotSight): Move {
  const cover = legalPlays(sight.builds, sight.bench).find((play) =>
    hasOpenJoker(sight.builds[play.to] ?? []),
  );
  return cover ?? chooseDiscard(sight);
}

function playsJoker(bench: Bench, play: Play): boolean {
  const card = sourceCard(bench, play.from);
  return card !== null && isJoker(card);
}

/** First step of the shortest run of ready cards that makes the own stockpile card playable. */
function stepTowardsStock({ builds, bench }: BotSight): Play | null {
  if (bench.stockTop === null || isJoker(bench.stockTop)) return null;
  const goal = rankOf(bench.stockTop);
  const ways = builds
    .map((pile, to) => ({ to, ranks: ranksBetween(nextRank(pile), goal) }))
    .sort((a, b) => a.ranks.length - b.ranks.length);
  for (const { to, ranks } of ways) {
    const first = planRun(bench, ranks);
    if (first && playProblem(builds, bench, first, to) === null) {
      return { type: "play", from: first, to };
    }
  }
  return null;
}

function ranksBetween(from: number, goal: number): number[] {
  return Array.from({ length: (goal - from + 13) % 13 }, (_, step) => ((from - 1 + step) % 13) + 1);
}

function planRun(bench: Bench, ranks: readonly number[]): Source | null {
  const hand = [...bench.hand];
  const aux = bench.aux.map((pile) => [...pile]);
  let first: Source | null = null;
  let lastWasJoker = false;
  const take = (matches: (card: CardId) => boolean): Source | null => {
    const pile = aux.findIndex((cards) => cards.length > 0 && matches(cards.at(-1) as CardId));
    if (pile >= 0) {
      aux[pile]?.pop();
      return { zone: "aux", pile };
    }
    const index = hand.findIndex(matches);
    if (index < 0) return null;
    return { zone: "hand", card: hand.splice(index, 1)[0] as CardId };
  };
  for (const rank of ranks) {
    let source = take((card) => rankOf(card) === rank);
    const natural = source !== null;
    if (!source && !lastWasJoker) source = take(isJoker);
    if (!source) return null;
    lastWasJoker = !natural;
    first ??= source;
  }
  return first;
}

/** A card worth playing although it does not lead to the own stockpile card. */
function bestSpareCard({ builds, bench, rivals }: BotSight, plays: readonly Play[]): Play | null {
  const helpsRival = (play: Play): boolean => {
    const pile = builds[play.to] ?? [];
    const leaves = (nextRank(pile) % 13) + 1;
    return rivals.some((card) => card !== null && !isJoker(card) && rankOf(card) === leaves);
  };
  const score = (play: Play): number => {
    let value = 0;
    if (play.from.zone === "aux") value += (bench.aux[play.from.pile]?.length ?? 0) === 1 ? 3 : 2;
    if (play.from.zone === "hand") value += bench.hand.length <= 3 ? 3 : 1;
    if (helpsRival(play)) value -= 3;
    return value;
  };
  const ranked = plays
    .filter((play) => !playsJoker(bench, play))
    .map((play) => ({ play, value: score(play) }))
    .sort((a, b) => b.value - a.value);
  const best = ranked[0];
  return best && best.value > 0 ? best.play : null;
}

function chooseDiscard({ builds, bench }: BotSight): Move {
  const goal = bench.stockTop === null ? 0 : rankOf(bench.stockTop);
  /** Plays until some building pile wants this rank: what is wanted soon should stay at hand. */
  const wait = (rank: number): number =>
    Math.min(...builds.map((pile) => (rank - nextRank(pile) + 13) % 13));
  const copies = (rank: number): number =>
    bench.hand.filter((card) => rankOf(card) === rank).length;
  const options = bench.hand.flatMap((card) => {
    const rank = rankOf(card);
    const piles = bench.aux.flatMap((pile, index) =>
      discardProblem(builds, bench, card, { zone: "aux", pile: index }) === null
        ? [{ pile: index, matches: pile.length > 0 && auxRank(pile) === rank }]
        : [],
    );
    const target = piles.find(({ matches }) => matches) ?? piles[0];
    if (!target) return [];
    let value = target.matches ? 8 : 0;
    value += wait(rank) + 2 * copies(rank);
    if (rank < goal) value -= 3;
    if (isJoker(card)) value -= 50;
    return [{ card, pile: target.pile, value }];
  });
  const best = options.sort((a, b) => b.value - a.value)[0];
  if (best) return { type: "discard", card: best.card, to: { zone: "aux", pile: best.pile } };
  const burden = (card: CardId): number => wait(rankOf(card)) + 4 * copies(rankOf(card));
  const worst = [...bench.hand].sort((a, b) => burden(b) - burden(a))[0];
  if (worst === undefined) throw new Error("A turn cannot end without a hand card");
  return { type: "discard", card: worst, to: { zone: "stock" } };
}
