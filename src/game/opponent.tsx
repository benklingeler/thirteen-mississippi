import type { CSSProperties } from "react";
import { rankOf } from "../../shared/cards.ts";
import { top } from "../../shared/engine.ts";
import type { Avatar as AvatarName, Reaction } from "../../shared/protocol.ts";
import type { PlayerView } from "../../shared/view.ts";
import { Avatar } from "../art/avatar.tsx";
import { useTexts } from "../i18n/index.ts";
import { CardPlace } from "../ui/card.tsx";
import { Counter } from "../ui/counter.tsx";
import { ReactionBubble } from "../ui/reactions.tsx";
import { depth, StockCards, TopCards } from "./piles.tsx";
import { TurnWheel } from "./turn-wheel.tsx";

/** How a player is shown: the table knows only numbers. */
export interface SeatInfo {
  name: string;
  avatar: AvatarName;
  connected: boolean;
  autopilot: boolean;
}

interface OpponentProps {
  player: number;
  seat: SeatInfo;
  cards: PlayerView;
  isTurn: boolean;
  endsAt: number | null;
  reaction: Reaction | null;
}

/** The hand from behind: how many cards, but not which. Played cards fly from here. */
function HeldCards({ player, count }: { player: number; count: number }) {
  return (
    <span className="held" data-anchor={`hand-${player}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: nobody can tell these cards apart
          key={index}
          className="held-card"
          style={{ "--place": index, "--turn": index - (count - 1) / 2 } as CSSProperties}
        />
      ))}
    </span>
  );
}

export function Opponent({ player, seat, cards, isTurn, endsAt, reaction }: OpponentProps) {
  const t = useTexts();
  const state = !seat.connected ? t.game.away : seat.autopilot ? t.game.autopilot : null;
  return (
    <article className={`opponent${isTurn ? " is-turn" : ""}`} aria-label={seat.name}>
      <span className="turn-light" data-anchor={isTurn ? "light" : undefined} />
      <header>
        <Avatar name={seat.avatar} seat={player} />
        <span className="opponent-name">
          <strong title={seat.name}>{seat.name}</strong>
          <span className="opponent-held">
            <HeldCards player={player} count={cards.handCount} />
            {state && <small>{state}</small>}
          </span>
          <span className="visually-hidden">{t.game.inHand(cards.handCount)}</span>
        </span>
        {isTurn && <TurnWheel endsAt={endsAt} />}
        <ReactionBubble reaction={reaction} />
      </header>
      <div className="opponent-cards">
        <span className="opponent-stock stack" style={depth(cards.stockCount)} data-stock={player}>
          {cards.stockTop === null ? (
            <CardPlace small />
          ) : (
            <StockCards topCard={cards.stockTop} count={cards.stockCount} small />
          )}
          {cards.stockCount > 0 && (
            <span className="chip" aria-hidden="true">
              <Counter value={cards.stockCount} />
            </span>
          )}
          <span className="visually-hidden">
            {cards.stockTop !== null && `${t.rankName(rankOf(cards.stockTop))}, `}
            {t.result.left(cards.stockCount)}
          </span>
        </span>
        <ul className="opponent-aux" aria-label={t.game.sidePiles}>
          {cards.aux.map((pile, index) => {
            const card = top(pile);
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a side pile is its place
              <li key={index} className="stack" style={depth(pile.length)}>
                {pile.length < 2 && <CardPlace small />}
                <TopCards pile={pile} small />
                {card !== null && (
                  <span className="visually-hidden">
                    {t.game.sideContents(pile.length, rankOf(card))}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
