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

/**
 * Letters drawn by the style sheet: a translator that rewrites the page cannot reach them. Screen
 * readers skip them too, so whoever shows a card also names it.
 */
function Print({ text, className }: { text: string; className: string }) {
  return <span className={`print ${className}`} data-text={text} />;
}

export function Card({ card, standsFor = null, small = false }: CardProps) {
  const { rankLabel } = useTexts();
  const size = small ? " card-small" : "";
  if (isJoker(card)) {
    return (
      <span className={`card card-joker${size}`} data-card={card}>
        <Jester className="card-jester" />
        {!small && <Print className="card-word" text="JOKER" />}
        {standsFor !== null && <Print className="card-as" text={rankLabel(standsFor)} />}
      </span>
    );
  }
  const rank = rankOf(card);
  const suit = suitOf(card);
  const isTen = rank === 10;
  const corner = (
    <>
      {/* The zero of the typeface has a slash, which no playing card has. Its O is a plain one. */}
      <Print
        className={`card-rank${isTen ? " is-wide" : ""}`}
        text={isTen ? "1O" : rankLabel(rank)}
      />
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
export function CardPlace({ label, small = false }: { label?: string; small?: boolean }) {
  return (
    <span className={`card card-place${small ? " card-small" : ""}`}>
      {label && <Print className="card-place-label" text={label} />}
    </span>
  );
}
