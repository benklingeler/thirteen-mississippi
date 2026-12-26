import { useTexts } from "../i18n/index.ts";
import { Card } from "./card.tsx";
import { Dialog } from "./dialog.tsx";

/** One card per rank of the first deck; the joker of a deck comes last. */
const card = (rank: number, suit = 0) => suit * 13 + rank - 1;
const JOKER_CARD = 52;

interface ExampleProps {
  cards: number[];
  isRight: boolean;
  text: string;
}

function Example({ cards, isRight, text }: ExampleProps) {
  const t = useTexts();
  return (
    <li className="example">
      <span className="example-cards">
        {cards.map((shown, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the examples never change
          <Card key={index} card={shown} small />
        ))}
      </span>
      <span>
        <b className={isRight ? "right" : "wrong"}>{isRight ? t.rules.yes : t.rules.no}</b> {text}
      </span>
    </li>
  );
}

export function RulesText() {
  const { rules } = useTexts();
  return (
    <div className="rules-text">
      <section>
        <h3>{rules.goal}</h3>
        <p>{rules.goalText}</p>
      </section>
      <section>
        <h3>{rules.river}</h3>
        <p>{rules.riverText}</p>
        <ul>
          <Example cards={[card(5), card(6, 1)]} isRight text={rules.riverRight} />
          <Example cards={[card(5), card(7, 2)]} isRight={false} text={rules.riverWrong} />
        </ul>
      </section>
      <section>
        <h3>{rules.turn}</h3>
        <ol>
          {rules.turnSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section>
        <h3>{rules.side}</h3>
        <p>{rules.sideText}</p>
      </section>
      <section>
        <h3>{rules.jokers}</h3>
        <p>{rules.jokersText}</p>
        <ul>
          <Example cards={[card(5), JOKER_CARD, card(7, 3)]} isRight text={rules.jokerRight} />
          <Example
            cards={[card(5), JOKER_CARD, JOKER_CARD + 54]}
            isRight={false}
            text={rules.jokerWrong}
          />
          <Example cards={[card(12), JOKER_CARD, card(1, 1)]} isRight text={rules.jokerKing} />
        </ul>
      </section>
      <section>
        <h3>{rules.deck}</h3>
        <p>{rules.deckText}</p>
      </section>
      <section>
        <h3>{rules.lastJoker}</h3>
        <p>{rules.lastJokerText}</p>
      </section>
      <p className="rules-note">{rules.note}</p>
    </div>
  );
}

export function RulesDialog({ onClose }: { onClose: () => void }) {
  const t = useTexts();
  return (
    <Dialog title={t.rules.title} onClose={onClose} className="dialog-wide">
      <RulesText />
    </Dialog>
  );
}
