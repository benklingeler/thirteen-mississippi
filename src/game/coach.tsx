import { useMemo } from "react";
import { type Advice, advise, sightFrom } from "../../shared/bot.ts";
import type { Move, Source } from "../../shared/engine.ts";
import type { GameView } from "../../shared/view.ts";
import { useTexts } from "../i18n/index.ts";
import type { SeatInfo } from "./opponent.tsx";
import { moveInWords } from "./words.ts";

/** Points at one card and one place. */
export interface Hint {
  source: Source;
  place: string;
}

/** The best move for the person looking at this table, null while it is not their turn. */
export function useAdvice(view: GameView | null, isOn: boolean): Advice | null {
  return useMemo(() => {
    if (!isOn || !view?.own || view.result || view.turn !== view.own.player) return null;
    const sight = sightFrom(view);
    return sight && advise(sight);
  }, [view, isOn]);
}

export function hintOf(move: Move): Hint {
  if (move.type === "play") return { source: move.from, place: `build-${move.to}` };
  const place = move.to.zone === "aux" ? `aux-${move.to.pile}` : "stock";
  return { source: { zone: "hand", card: move.card }, place };
}

interface CoachTextProps {
  view: GameView;
  seats: readonly SeatInfo[];
  advice: Advice;
}

export function CoachText({ view, seats, advice }: CoachTextProps) {
  const t = useTexts();
  const move = moveInWords(view, advice.move);
  if (!move || !view.own) return null;
  const { player } = view.own;
  const nameOf = (rival: number) =>
    seats[(player + rival + 1) % view.players.length]?.name ?? t.game.somebody;
  const what = t.coach.move(move);
  const why = t.coach.why(advice.reason, move.rank, nameOf);
  return (
    <span key={`${what}${why}`} className="coach-text">
      <strong>{what}</strong> {why}
    </span>
  );
}
