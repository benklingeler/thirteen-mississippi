import type { PointerEvent, ReactNode } from "react";
import { type CardId, isJoker, KING, rankOf } from "../../shared/cards.ts";
import { hasOpenJoker, nextRank, type Source, top } from "../../shared/engine.ts";
import { useTexts } from "../i18n/index.ts";
import { Card, CardBack, CardPlace } from "../ui/card.tsx";

/** What the piles need from the table to be pressed, dragged and marked. */
export interface Touch {
  press: (event: PointerEvent<HTMLElement>, source: Source) => void;
  isSelected: (source: Source) => boolean;
}

interface BuildPileProps {
  index: number;
  pile: readonly CardId[];
  isTarget: boolean;
  isWrong: boolean;
  isHinted: boolean;
  /** The last card of a finished sequence while it drifts away. */
  leaving: { id: number; card: CardId } | null;
  onLeft: (id: number) => void;
  onPress: () => void;
}

const RANKS = Array.from({ length: KING }, (_, index) => index + 1);

export function BuildPile(props: BuildPileProps) {
  const { index, pile, isTarget, isWrong, isHinted, leaving, onLeft, onPress } = props;
  const t = useTexts();
  const card = top(pile);
  const needed = nextRank(pile);
  const shown =
    card === null
      ? t.game.empty
      : isJoker(card)
        ? t.game.jokerAs(pile.length)
        : t.rankName(rankOf(card));
  return (
    <div className="build">
      <button
        type="button"
        className={classes(
          "pile",
          isTarget && "is-target",
          isWrong && "is-wrong",
          isHinted && "is-hinted",
        )}
        data-drop={`build-${index}`}
        aria-label={t.game.sharedPile(index + 1, shown, needed)}
        onClick={onPress}
      >
        {card === null ? (
          <CardPlace label="A" />
        ) : (
          <Card key={card} card={card} standsFor={hasOpenJoker(pile) ? pile.length : null} />
        )}
      </button>
      <span className="gauge" aria-hidden="true">
        {RANKS.map((rank) => (
          <i key={rank} className={rank <= pile.length ? "is-full" : ""} />
        ))}
      </span>
      <span className="pile-label" aria-hidden="true">
        {t.game.next(needed)}
      </span>
      {leaving && (
        <span className="leaving" key={leaving.id} onAnimationEnd={() => onLeft(leaving.id)}>
          <Card card={leaving.card} />
          <b>{t.countWord(KING)}!</b>
        </span>
      )}
    </div>
  );
}

interface AuxPileProps {
  index: number;
  pile: readonly CardId[];
  touch: Touch;
  isTarget: boolean;
  isWrong: boolean;
  isHinted: boolean;
  onPress: () => void;
}

const FAN_LIMIT = 4;

export function AuxPile({
  index,
  pile,
  touch,
  isTarget,
  isWrong,
  isHinted,
  onPress,
}: AuxPileProps) {
  const t = useTexts();
  const card = top(pile);
  const source: Source = { zone: "aux", pile: index };
  const contents = card === null ? t.game.empty : t.game.sideContents(pile.length, rankOf(card));
  return (
    <div className="aux">
      <button
        type="button"
        className={classes(
          "pile",
          touch.isSelected(source) && "is-selected",
          isTarget && "is-discard",
          isWrong && "is-wrong",
          isHinted && "is-hinted",
        )}
        data-drop={`aux-${index}`}
        aria-label={t.game.sidePile(index + 1, contents)}
        onPointerDown={(event) => touch.press(event, source)}
        onClick={onPress}
      >
        <CardPlace />
        {pile.slice(-FAN_LIMIT).map((shown, position) => (
          <span key={shown} className="fanned" style={{ top: `calc(var(--fan) * ${position})` }}>
            <Card card={shown} />
          </span>
        ))}
        {isTarget && <span className="end-tag">{t.game.endHere}</span>}
      </button>
      <span className="pile-label" aria-hidden="true">
        {pile.length > 1 ? t.game.cards(pile.length) : ""}
      </span>
    </div>
  );
}

interface StockpileProps {
  topCard: CardId | null;
  count: number;
  touch: Touch;
  isPlayable: boolean;
  isWrong: boolean;
  isHinted: boolean;
  canTuck: boolean;
  onPress: () => void;
  onTuck: () => void;
  onInspect: (() => void) | null;
}

export function Stockpile(props: StockpileProps) {
  const { topCard, count, touch, isPlayable, isWrong, isHinted, canTuck } = props;
  const t = useTexts();
  const source: Source = { zone: "stock" };
  return (
    <div className="stock">
      <button
        type="button"
        className={classes(
          "pile",
          "stock-pile",
          touch.isSelected(source) && "is-selected",
          isPlayable && "is-playable",
          isWrong && "is-wrong",
          isHinted && "is-hinted",
        )}
        style={{ "--depth": Math.min(count - 1, 8) } as React.CSSProperties}
        data-drop="stock"
        aria-label={t.game.stockpile(count, topCard === null ? null : rankOf(topCard))}
        onPointerDown={(event) => touch.press(event, source)}
        onClick={props.onPress}
      >
        {topCard === null ? <CardPlace /> : <Card key={topCard} card={topCard} />}
      </button>
      {canTuck ? (
        <button type="button" className="tuck" onClick={props.onTuck}>
          {t.game.tuck}
        </button>
      ) : (
        <span className="pile-label stock-label">
          <b>{count}</b> {t.common.left}
          {props.onInspect && (
            <button type="button" className="text-button" onClick={props.onInspect}>
              {t.game.look}
            </button>
          )}
        </span>
      )}
    </div>
  );
}

export function DrawPile({ count }: { count: number }) {
  const t = useTexts();
  return (
    <div className="draw">
      <span className="pile" data-anchor="draw">
        {count > 0 ? <CardBack /> : <CardPlace />}
      </span>
      <span className="pile-label">
        <span className="visually-hidden">{t.game.deck}: </span>
        {count}
      </span>
    </div>
  );
}

interface HandProps {
  cards: readonly CardId[];
  touch: Touch;
  hinted: CardId | null;
  onPress: (card: CardId) => void;
  children?: ReactNode;
}

export function Hand({ cards, touch, hinted, onPress }: HandProps) {
  const t = useTexts();
  const sorted = [...cards].sort((a, b) => rankOf(a) - rankOf(b) || a - b);
  return (
    <fieldset className="hand" data-zone="hand">
      <legend className="visually-hidden">{t.game.hand}</legend>
      {sorted.map((card) => {
        const source: Source = { zone: "hand", card };
        return (
          <button
            key={card}
            type="button"
            className={classes(
              "pile",
              touch.isSelected(source) && "is-selected",
              hinted === card && "is-hinted",
            )}
            aria-label={t.game.handCard(rankOf(card))}
            aria-pressed={touch.isSelected(source)}
            onPointerDown={(event) => touch.press(event, source)}
            onClick={() => onPress(card)}
          >
            <Card card={card} />
          </button>
        );
      })}
    </fieldset>
  );
}

export function classes(...names: (string | false)[]): string {
  return names.filter(Boolean).join(" ");
}
