import { type CardId, isJoker, rankOf, suitOf } from "../../shared/cards.ts";
import { Court, Jester } from "../art/courts.tsx";
import { isRed, Pips, Suit } from "../art/suits.tsx";
import { Wheel } from "../art/wheel.tsx";
import { useTexts } from "../i18n/index.ts";

interface CardProps {
  card: CardId;
  /** The rank a joker on a building pile stands for. */
  standsFor?: number | null;
  small?: boolean;
}

export function Card({ card, standsFor = null, small = false }: CardProps) {
  const { rankLabel } = useTexts();
  const size = small ? " card-small" : "";
  if (isJoker(card)) {
    return (
      <span className={`card card-joker${size}`} data-card={card}>
        <Jester className="card-jester" />
        {!small && <span className="card-word">JOKER</span>}
        {standsFor !== null && <span className="card-as">{rankLabel(standsFor)}</span>}
      </span>
    );
  }
  const rank = rankOf(card);
  const suit = suitOf(card);
  const corner = (
    <>
      <span className={`card-rank${rank === 10 ? " is-wide" : ""}`}>{rankLabel(rank)}</span>
      <Suit suit={suit} className="card-suit" />
    </>
  );
  return (
    <span className={`card${isRed(suit) ? " card-red" : ""}${size}`} data-card={card}>
      <span className="card-corner">{corner}</span>
      {!small && (
        <>
          <span className="card-corner card-corner-low" aria-hidden="true">
            {corner}
          </span>
          {rank > 10 ? (
            <Court rank={rank} suit={suit} />
          ) : (
            <>
              <Pips rank={rank} suit={suit} />
              <Suit suit={suit} className="card-symbol" />
            </>
          )}
        </>
      )}
    </span>
  );
}

export function CardBack() {
  return (
    <span className="card card-back">
      <Wheel className="card-wheel" />
    </span>
  );
}

/** The free place of a pile. */
export function CardPlace({ label }: { label?: string }) {
  return <span className="card card-place">{label}</span>;
}
