import type { CardId } from "./cards.ts";
import {
  type Bench,
  type GameResult,
  type GameState,
  type HouseRules,
  playProblem,
  top,
} from "./engine.ts";

export interface PlayerView {
  stockTop: CardId | null;
  stockCount: number;
  handCount: number;
  aux: CardId[][];
}

/** The table as one person may see it: hidden cards appear as counts only. */
export interface GameView {
  rules: HouseRules;
  players: PlayerView[];
  builds: CardId[][];
  drawCount: number;
  completedCount: number;
  dealer: number;
  turn: number;
  turnCount: number;
  /** Nobody played a card for a whole round. */
  isStalled: boolean;
  result: GameResult | null;
  /** The viewer's own cards, or null for somebody who only watches. */
  own: { player: number; hand: CardId[]; stock: CardId[] | null } | null;
}

export function viewFor(state: GameState, player: number | null): GameView {
  const cards = player === null ? undefined : state.players[player];
  return {
    rules: state.rules,
    players: state.players.map(({ stock, hand, aux }) => ({
      stockTop: top(stock),
      stockCount: stock.length,
      handCount: hand.length,
      aux,
    })),
    builds: state.builds,
    drawCount: state.draw.length,
    completedCount: state.completed.length,
    dealer: state.dealer,
    turn: state.turn,
    turnCount: state.turnCount,
    isStalled: state.idleTurns > state.players.length,
    result: state.result,
    own:
      player === null || !cards
        ? null
        : { player, hand: cards.hand, stock: state.rules.openStock ? cards.stock : null },
  };
}

export function ownBench(view: GameView): Bench | null {
  const cards = view.own && view.players[view.own.player];
  if (!view.own || !cards) return null;
  return {
    hand: view.own.hand,
    stockTop: cards.stockTop,
    stockCount: cards.stockCount,
    aux: cards.aux,
    coverLastJoker: view.rules.coverLastJoker,
  };
}

export function isStockPlayable(view: GameView): boolean {
  const bench = ownBench(view);
  return (
    bench !== null &&
    view.builds.some((_, to) => playProblem(view.builds, bench, { zone: "stock" }, to) === null)
  );
}
