import { type CSSProperties, useState } from "react";
import { isRed, Suit } from "../art/suits.tsx";

const CARDS = 28;
const between = (from: number, to: number) => from + Math.random() * (to - from);

/** Small cards that tumble over the table of a winner. */
export function CardRain() {
  const [cards] = useState(() =>
    Array.from({ length: CARDS }, (_, index) => ({
      suit: index % 4,
      style: {
        "--left": `${((index + Math.random()) / CARDS) * 100}vw`,
        "--drift": `${between(-14, 14)}vw`,
        "--spin": `${between(540, 1080)}deg`,
        "--lean": `${between(-70, 70)}deg`,
        "--wait": `${between(0, 1.5)}s`,
        "--fall": `${between(2.2, 3.6)}s`,
      } as CSSProperties,
    })),
  );
  return (
    <div className="card-rain" aria-hidden="true">
      {cards.map(({ suit, style }, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: the cards never change their order
          key={index}
          className={isRed(suit) ? "rain-card card-red" : "rain-card"}
          style={style}
        >
          <Suit suit={suit} />
        </span>
      ))}
    </div>
  );
}
