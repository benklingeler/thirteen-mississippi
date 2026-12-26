import { type CardId, rankOf } from "../../shared/cards.ts";
import {
  auxRank,
  type DiscardProblem,
  type GameEvent,
  type Move,
  nextRank,
  type PlayProblem,
  sourceCard,
} from "../../shared/engine.ts";
import { type GameView, ownBench } from "../../shared/view.ts";
import type { MoveInWords, Texts } from "../i18n/en.ts";

export function playProblemText(
  t: Texts,
  problem: PlayProblem,
  card: CardId | null,
  pile: readonly CardId[],
): string {
  return t.game.problems(problem, card === null ? null : rankOf(card), nextRank(pile), pile.length);
}

export function discardProblemText(
  t: Texts,
  problem: DiscardProblem,
  pile: readonly CardId[],
): string {
  return t.game.discardProblems(problem, auxRank(pile));
}

/** What just happened as a sentence, or null for events nobody needs to read. */
export function eventText(
  t: Texts,
  event: GameEvent,
  nameOf: (player: number) => string | null,
): string | null {
  const name = "player" in event ? nameOf(event.player) : null;
  const card = "card" in event ? event.card : null;
  return t.game.event(event, name, card === null ? null : rankOf(card));
}

export function moveInWords(view: GameView, move: Move): MoveInWords | null {
  const bench = ownBench(view);
  if (move.type === "discard") {
    const pile = move.to.zone === "aux" ? move.to.pile + 1 : 0;
    return { rank: rankOf(move.card), as: null, from: "hand", to: move.to.zone, pile };
  }
  const card = bench && sourceCard(bench, move.from);
  if (card === null) return null;
  return {
    rank: rankOf(card),
    as: nextRank(view.builds[move.to] ?? []),
    from: move.from.zone,
    to: "build",
    pile: move.to + 1,
  };
}
