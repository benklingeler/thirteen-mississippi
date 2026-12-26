import { rankOf } from "../../shared/cards.ts";
import { top } from "../../shared/engine.ts";
import type { Avatar as AvatarName, Reaction } from "../../shared/protocol.ts";
import type { PlayerView } from "../../shared/view.ts";
import { Avatar } from "../art/avatar.tsx";
import { useTexts } from "../i18n/index.ts";
import { Card } from "../ui/card.tsx";
import { ReactionBubble } from "../ui/reactions.tsx";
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

export function Opponent({ player, seat, cards, isTurn, endsAt, reaction }: OpponentProps) {
  const t = useTexts();
  const state = !seat.connected ? t.game.away : seat.autopilot ? t.game.autopilot : null;
  return (
    <article className={`opponent${isTurn ? " is-turn" : ""}`} aria-label={seat.name}>
      <header data-anchor={`hand-${player}`}>
        <Avatar name={seat.avatar} />
        <span className="opponent-name">
          <strong title={seat.name}>{seat.name}</strong>
          <small>{state ?? t.game.inHand(cards.handCount)}</small>
        </span>
        {isTurn && <TurnWheel endsAt={endsAt} />}
        <ReactionBubble reaction={reaction} />
      </header>
      <div className="opponent-cards">
        <span className="opponent-stock">
          {cards.stockTop === null ? (
            <span className="card card-small card-place" />
          ) : (
            <Card key={cards.stockTop} card={cards.stockTop} small />
          )}
          <span>
            <b>{cards.stockCount}</b> {t.common.left}
          </span>
        </span>
        <ul className="opponent-aux" aria-label={t.game.sidePiles}>
          {cards.aux.map((pile, index) => {
            const card = top(pile);
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a side pile is its place
              <li key={index}>
                {card === null ? (
                  <span className="card card-small card-place" />
                ) : (
                  <>
                    <Card key={card} card={card} small />
                    <span className="visually-hidden">
                      {t.game.ofRank(pile.length, rankOf(card))}
                    </span>
                    {pile.length > 1 && (
                      <i title={t.game.sideContents(pile.length, rankOf(card))}>{pile.length}</i>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
