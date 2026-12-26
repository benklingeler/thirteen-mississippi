import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type CardId, KING } from "../../shared/cards.ts";
import {
  type Bench,
  type DiscardTarget,
  discardProblem,
  type GameEvent,
  hasOpenJoker,
  type Move,
  nextRank,
  playProblem,
  type Source,
  sourceCard,
} from "../../shared/engine.ts";
import type { Reaction } from "../../shared/protocol.ts";
import { type GameView, isStockPlayable, ownBench } from "../../shared/view.ts";
import { Water } from "../art/river.tsx";
import { useTexts } from "../i18n/index.ts";
import { playSound, vibrate } from "../state/sound.ts";
import { preferences } from "../state/store.ts";
import { useSecondsLeft } from "../state/use-seconds-left.ts";
import type { TableEvent } from "../state/use-table.ts";
import { CardBack } from "../ui/card.tsx";
import { ReactionBubble } from "../ui/reactions.tsx";
import type { Hint } from "./coach.tsx";
import { useFlights } from "./flights.ts";
import { Opponent, type SeatInfo } from "./opponent.tsx";
import { AuxPile, BuildPile, DrawPile, Hand, type Raft, Stockpile, type Touch } from "./piles.tsx";
import { TurnWheel } from "./turn-wheel.tsx";
import { useDrag } from "./use-drag.ts";
import { discardProblemText, eventText, playProblemText } from "./words.ts";

interface GameTableProps {
  view: GameView;
  seats: readonly SeatInfo[];
  events: readonly TableEvent[];
  endsAt: number | null;
  isLocked?: boolean;
  /** Keeps room for longer messages. */
  isCoached?: boolean;
  hint?: Hint | null;
  /** Replaces the usual status text. */
  message?: ReactNode;
  reactionOf?: (seat: number) => Reaction | null;
  onMove: (move: Move) => void;
  onInspect?: (() => void) | null;
}

type Problem = { id: number; place: string; text: string };

const PROBLEM_MS = 3_200;
const NO_REACTION = () => null;

function isSame(a: Source | null, b: Source | null): boolean {
  if (a === null || b === null || a.zone !== b.zone) return false;
  if (a.zone === "hand") return a.card === (b as typeof a).card;
  return a.zone === "stock" || a.pile === (b as typeof a).pile;
}

/**
 * Finished piles leave the table in the same moment as their last card arrives, so they are found
 * by playing the new events on the piles of the last render.
 */
function finishedPiles(
  builds: readonly (readonly CardId[])[],
  events: readonly TableEvent[],
): Raft[] {
  const piles = builds.map((pile) => [...pile]);
  const rafts: Raft[] = [];
  for (const { id, event } of events) {
    if (event.type === "play") {
      piles[event.to]?.push(event.card);
    } else if (event.type === "complete") {
      rafts.push({ id, pile: event.pile, cards: piles[event.pile] ?? [] });
      piles[event.pile] = [];
    }
  }
  return rafts;
}

/** The finished piles that still float away. */
function useRafts(view: GameView, events: readonly TableEvent[]) {
  const last = events.at(-1)?.id ?? 0;
  const [seen, setSeen] = useState({ last, builds: view.builds });
  const [rafts, setRafts] = useState<readonly Raft[]>([]);
  if (seen.last !== last || seen.builds !== view.builds) {
    const fresh = events.filter(({ id }) => id > seen.last);
    const isDeal = fresh.some(({ event }) => event.type === "deal");
    const finished = isDeal ? [] : finishedPiles(seen.builds, fresh);
    setSeen({ last, builds: view.builds });
    if (finished.length > 0) setRafts([...rafts, ...finished]);
  }
  const forget = (id: number) => setRafts((before) => before.filter((raft) => raft.id !== id));
  return { rafts, forget };
}

export function GameTable(props: GameTableProps) {
  const { view, seats, events, endsAt, hint = null, message, onMove, onInspect = null } = props;
  const t = useTexts();
  const reactionOf = props.reactionOf ?? NO_REACTION;
  const rootRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Source | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<Move | null>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const { rafts, forget } = useRafts(view, events);
  const settleDrop = useFlights(rootRef, skyRef, events);

  const own = view.own;
  const bench = useMemo(() => ownBench(view), [view]);
  const isMyTurn = own !== null && view.turn === own.player && !view.result && !props.isLocked;
  const selectedCard = bench && selected ? sourceCard(bench, selected) : null;
  const active = isMyTurn && selectedCard !== null ? selected : null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new turn clears what was chosen
  useEffect(() => {
    setSelected(null);
    setUnconfirmed(null);
    setProblem(null);
  }, [view.turnCount]);

  useEffect(() => {
    if (!problem) return;
    const timer = window.setTimeout(() => setProblem(null), PROBLEM_MS);
    return () => window.clearTimeout(timer);
  }, [problem]);

  useEffect(() => {
    const deselect = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", deselect);
    return () => window.removeEventListener("keydown", deselect);
  }, []);

  const lastHandled = useRef(events.at(-1)?.id ?? 0);
  useEffect(() => {
    const fresh = events.filter(({ id }) => id > lastHandled.current);
    lastHandled.current = events.at(-1)?.id ?? lastHandled.current;
    for (const { event } of fresh) {
      if (event.type === "play" || event.type === "discard") {
        playSound("card");
      } else if (event.type === "complete") {
        playSound("splash");
      } else if (event.type === "turn" && event.player === own?.player) {
        playSound("turn");
        vibrate(40);
      }
    }
  }, [events, own?.player]);

  const refuse = useCallback((place: string, text: string) => {
    setProblem({ id: performance.now(), place, text });
    playSound("wrong");
    vibrate([20, 40, 20]);
  }, []);

  const submit = useCallback(
    (move: Move) => {
      setSelected(null);
      setUnconfirmed(null);
      setProblem(null);
      onMove(move);
    },
    [onMove],
  );

  /** Tries to bring a card to a place. True when the move was sent. */
  const attempt = useCallback(
    (bench: Bench, from: Source, place: string): boolean => {
      const [zone, number] = place.split("-");
      const index = Number(number);
      if (zone === "build") {
        const reason = playProblem(view.builds, bench, from, index);
        if (reason !== null) {
          const pile = view.builds[index] ?? [];
          refuse(place, playProblemText(t, reason, sourceCard(bench, from), pile));
          return false;
        }
        submit({ type: "play", from, to: index });
        return true;
      }
      if (from.zone !== "hand") {
        refuse(place, t.game.onlyHand);
        return false;
      }
      const to: DiscardTarget = zone === "aux" ? { zone, pile: index } : { zone: "stock" };
      const reason = discardProblem(view.builds, bench, from.card, to);
      if (reason !== null) {
        refuse(place, discardProblemText(t, reason, bench.aux[index] ?? []));
        return false;
      }
      const move: Move = { type: "discard", card: from.card, to };
      if (preferences.get().warnBeforeEnd && isStockPlayable(view)) {
        setUnconfirmed(move);
        return false;
      }
      submit(move);
      return true;
    },
    [view, t, refuse, submit],
  );

  const { startDrag, isClick } = useDrag<Source>({
    onStart: useCallback((source) => setSelected(source), []),
    onDrop: useCallback(
      (source, place, dx, dy) => {
        const card = bench && sourceCard(bench, source);
        if (!bench || card === null || place === null || isSame(source, sourceAt(place))) {
          setSelected(null);
          return false;
        }
        const wasSent = attempt(bench, source, place);
        if (wasSent) settleDrop(card, dx, dy);
        else setSelected(null);
        return wasSent;
      },
      [bench, attempt, settleDrop],
    ),
  });

  const touch: Touch = {
    press: (event, source) => {
      if (isMyTurn) startDrag(event, source);
    },
    isSelected: (source) => isSame(active, source),
  };

  /** Second tap on a chosen card plays it when there is a shared pile that takes it. */
  const choose = (source: Source) => {
    if (!isMyTurn || !bench || sourceCard(bench, source) === null) return;
    setUnconfirmed(null);
    if (!isSame(active, source)) {
      setSelected(source);
      setProblem(null);
      return;
    }
    const to = view.builds.findIndex((_, i) => playProblem(view.builds, bench, source, i) === null);
    if (to >= 0) submit({ type: "play", from: source, to });
    else setSelected(null);
  };

  const pressPlace = (place: string) => {
    if (!isClick() || !bench || !isMyTurn) return;
    const source = sourceAt(place);
    // The stockpile card is only ever chosen here. Tucking a card under it has its own button.
    if (source && (active?.zone !== "hand" || source.zone === "stock")) choose(source);
    else if (active) attempt(bench, active, place);
    else refuse(place, t.game.chooseFirst);
  };

  const isBuildTarget = (index: number) =>
    active !== null && bench !== null && playProblem(view.builds, bench, active, index) === null;
  const isDiscardTarget = (to: DiscardTarget) =>
    active?.zone === "hand" &&
    bench !== null &&
    discardProblem(view.builds, bench, active.card, to) === null;

  // First the card is marked, and once it is chosen the place it goes to.
  const isHintChosen = hint !== null && isSame(active, hint.source);
  const isHintedCard = (source: Source) => !isHintChosen && isSame(hint?.source ?? null, source);
  const isHintedPlace = (place: string) => isHintChosen && hint?.place === place;

  const others = view.players
    .map((cards, step) => ({ cards, step }))
    .map(({ step }) => ((own?.player ?? -1) + 1 + step) % view.players.length)
    .filter((player) => player !== own?.player);
  const ownCards = own ? view.players[own.player] : undefined;

  return (
    <div
      className="game"
      ref={rootRef}
      data-players={view.players.length}
      data-coached={props.isCoached || undefined}
    >
      <section className="far-bank" aria-label={t.game.others}>
        {others.map((player) => {
          const seat = seats[player];
          const cards = view.players[player];
          if (!seat || !cards) return null;
          return (
            <Opponent
              key={player}
              player={player}
              seat={seat}
              cards={cards}
              isTurn={view.turn === player && !view.result}
              endsAt={endsAt}
              reaction={reactionOf(player)}
            />
          );
        })}
      </section>

      <section className="river" aria-label={t.game.river}>
        <Water />
        <div className="row">
          {view.builds.map((pile, index) => (
            <BuildPile
              // biome-ignore lint/suspicious/noArrayIndexKey: a shared pile is its place
              key={index}
              index={index}
              pile={pile}
              isTarget={isBuildTarget(index)}
              isWrong={problem?.place === `build-${index}`}
              isHinted={isHintedPlace(`build-${index}`)}
              rafts={rafts.filter((raft) => raft.pile === index)}
              onLeft={forget}
              onPress={() => pressPlace(`build-${index}`)}
            />
          ))}
          <DrawPile count={view.drawCount} />
        </div>
      </section>

      {ownCards && own && bench && (
        <section className={`near-bank${isMyTurn ? " is-turn" : ""}`} aria-label={t.game.yours}>
          <div className="row">
            {ownCards.aux.map((pile, index) => (
              <AuxPile
                // biome-ignore lint/suspicious/noArrayIndexKey: a side pile is its place
                key={index}
                index={index}
                pile={pile}
                touch={touch}
                isTarget={isDiscardTarget({ zone: "aux", pile: index })}
                isWrong={problem?.place === `aux-${index}`}
                isHinted={
                  isHintedCard({ zone: "aux", pile: index }) || isHintedPlace(`aux-${index}`)
                }
                onPress={() => pressPlace(`aux-${index}`)}
              />
            ))}
            <Stockpile
              player={own.player}
              topCard={ownCards.stockTop}
              count={ownCards.stockCount}
              touch={touch}
              isWrong={problem?.place === "stock"}
              isHinted={isHintedCard({ zone: "stock" }) || isHintedPlace("stock")}
              canTuck={isDiscardTarget({ zone: "stock" })}
              onPress={() => pressPlace("stock")}
              onTuck={() => active && attempt(bench, active, "stock")}
              onInspect={own.stock ? onInspect : null}
            />
          </div>
          <div className="status-row">
            {isMyTurn && <TurnWheel endsAt={endsAt} />}
            {unconfirmed ? (
              <p className="status status-question" role="alert">
                <span>{t.game.stockWarning}</span>
                <button
                  type="button"
                  className="button button-small"
                  onClick={() => submit(unconfirmed)}
                >
                  {t.game.endTurn}
                </button>
                <button
                  type="button"
                  className="button button-small button-quiet"
                  onClick={() => setUnconfirmed(null)}
                >
                  {t.game.keepPlaying}
                </button>
              </p>
            ) : (
              // Every text has an element of its own: React cannot remove a bare text that a
              // translator has replaced.
              <div className={`status${problem ? " is-problem" : ""}`} aria-live="polite">
                {problem ? (
                  <p key={problem.id}>{problem.text}</p>
                ) : message ? (
                  <p key={typeof message === "string" ? message : undefined}>{message}</p>
                ) : (
                  <StatusText
                    view={view}
                    seats={seats}
                    events={events}
                    isMyTurn={isMyTurn}
                    endsAt={endsAt}
                  />
                )}
              </div>
            )}
            <ReactionBubble reaction={reactionOf(own.player)} />
          </div>
          <Hand
            cards={own.hand}
            touch={touch}
            hinted={hint?.source.zone === "hand" && !isHintChosen ? hint.source.card : null}
            onPress={(card) => {
              if (isClick()) choose({ zone: "hand", card });
            }}
          />
        </section>
      )}
      {!own && (
        <div className="status status-watching" aria-live="polite">
          <StatusText view={view} seats={seats} events={events} isMyTurn={false} endsAt={endsAt} />
        </div>
      )}
      <div className="sky" ref={skyRef} aria-hidden="true">
        <CardBack />
      </div>
    </div>
  );
}

function sourceAt(place: string): Source | null {
  const [zone, number] = place.split("-");
  if (zone === "stock") return { zone: "stock" };
  return zone === "aux" ? { zone: "aux", pile: Number(number) } : null;
}

interface StatusTextProps {
  view: GameView;
  seats: readonly SeatInfo[];
  events: readonly TableEvent[];
  isMyTurn: boolean;
  endsAt: number | null;
}

/** What happens to all stockpiles or to the deck cannot be read from the flying cards. */
const SHOWN_EVENTS: readonly GameEvent["type"][] = ["borrow", "recycle"];

/** Says only what the table does not show. The moves of the others are there for screen readers. */
function StatusText({ view, seats, events, isMyTurn, endsAt }: StatusTextProps) {
  const t = useTexts();
  const seconds = useSecondsLeft(endsAt);
  const isCounting = seconds !== null && seconds > 0 && seconds <= KING;
  useEffect(() => {
    if (isMyTurn && isCounting && seconds <= 5) playSound("tick");
  }, [isMyTurn, isCounting, seconds]);

  if (isMyTurn) {
    if (isCounting) {
      return (
        <p key={seconds} className="count">
          {t.countWord(seconds)}
        </p>
      );
    }
    const open = view.builds.find(hasOpenJoker);
    if (open) return <p key="joker">{t.game.coverJoker(nextRank(open))}</p>;
    return <p key="turn">{t.game.yourTurn}</p>;
  }
  const nameOf = (player: number) =>
    player === view.own?.player ? null : (seats[player]?.name ?? t.game.somebody);
  const deal = events.findLastIndex(({ event }) => event.type === "deal");
  const last = events
    .slice(deal + 1)
    .map(({ event }) => ({ type: event.type, text: eventText(t, event, nameOf) }))
    .filter(({ text }) => text !== null)
    .at(-1);
  const isShown = last !== undefined && SHOWN_EVENTS.includes(last.type);
  return (
    <p className={isShown ? undefined : "visually-hidden"}>
      {last?.text ?? t.game.starts(nameOf(view.turn))}
    </p>
  );
}
