import type { CSSProperties, PointerEvent } from "react";
import { type CardId, isJoker, rankOf } from "../../shared/cards.ts";
import { nextRank, type Source, top } from "../../shared/engine.ts";
import { Icon } from "../art/icon.tsx";
import { DARK, DROP, WATER } from "../art/reaction-art.tsx";
import { useTexts } from "../i18n/index.ts";
import { Card, CardBack, CardPlace } from "../ui/card.tsx";
import { Counter } from "../ui/counter.tsx";

/** What the piles need from the table to be pressed, dragged and marked. */
export interface Touch {
  press: (event: PointerEvent<HTMLElement>, source: Source) => void;
  isSelected: (source: Source) => boolean;
}

/** The cards below show as edges, so a pile looks as high as it is. */
export function depth(count: number, cardsPerEdge = 1): CSSProperties {
  const edges = Math.max(0, Math.min(8, Math.ceil((count - 1) / cardsPerEdge)));
  return { "--depth": edges } as CSSProperties;
}

interface TopCardsProps {
  pile: readonly CardId[];
  small?: boolean;
  /** On a shared pile a joker shows the rank it stands for. */
  isCounted?: boolean;
}

/** The top card and the one below, which shows while the top card is still on its way. */
export function TopCards({ pile, small = false, isCounted = false }: TopCardsProps) {
  const first = Math.max(0, pile.length - 2);
  return pile.slice(first).map((card, position) => (
    <span key={card} className="layer">
      <Card card={card} small={small} standsFor={isCounted ? first + position + 1 : null} />
    </span>
  ));
}

/** A stockpile turns its next card over. Until then the pile below shows its back. */
export function StockCards({
  topCard,
  count,
  small = false,
}: {
  topCard: CardId;
  count: number;
  small?: boolean;
}) {
  return (
    <>
      {count > 1 && (
        <span className="layer">
          <CardBack />
        </span>
      )}
      <span key={topCard} className="layer">
        <Card card={topCard} small={small} />
      </span>
    </>
  );
}

/** A finished pile on its way down the river. */
export interface Raft {
  id: number;
  pile: number;
  cards: readonly CardId[];
}

/** How high each drop of the splash jumps, from the left to the right. */
const DROPS = [0.55, 0.95, 0.7, 1.2, 0.8, 1.05, 0.6, 1.1, 0.65];

/** The King goes first and the Ace last, one behind the other. */
function RaftCards({ raft, onLeft }: { raft: Raft; onLeft: (id: number) => void }) {
  const last = raft.cards.length - 1;
  return (
    <span className="raft" aria-hidden="true">
      {raft.cards.map((card, index) => (
        <span
          key={card}
          className="raft-card"
          style={{ "--i": last - index } as CSSProperties}
          onAnimationEnd={index === 0 ? () => onLeft(raft.id) : undefined}
        >
          <Card card={card} standsFor={index + 1} />
        </span>
      ))}
      {DROPS.map((height, index) => (
        <svg
          key={height}
          className="drop"
          viewBox="-7 -9 14 19"
          aria-hidden="true"
          style={{ "--way": index / (DROPS.length - 1) - 0.5, "--height": height } as CSSProperties}
        >
          <path d={DROP} fill={WATER} stroke={DARK} strokeWidth="1.8" />
        </svg>
      ))}
    </span>
  );
}

interface BuildPileProps {
  index: number;
  pile: readonly CardId[];
  isTarget: boolean;
  isWrong: boolean;
  isHinted: boolean;
  rafts: readonly Raft[];
  onLeft: (id: number) => void;
  onPress: () => void;
}

export function BuildPile(props: BuildPileProps) {
  const { index, pile, isTarget, isWrong, isHinted, rafts, onLeft, onPress } = props;
  const t = useTexts();
  const card = top(pile);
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
          "stack",
          isTarget && "is-target",
          isWrong && "is-wrong",
          isHinted && "is-hinted",
        )}
        style={depth(pile.length, 2)}
        data-drop={`build-${index}`}
        aria-label={t.game.sharedPile(index + 1, shown, nextRank(pile))}
        onClick={onPress}
      >
        {pile.length < 2 && <CardPlace label="A" />}
        <TopCards pile={pile} isCounted />
      </button>
      {rafts.map((raft) => (
        <RaftCards key={raft.id} raft={raft} onLeft={onLeft} />
      ))}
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
    <button
      type="button"
      className={classes(
        "pile",
        "aux",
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
    </button>
  );
}

interface StockpileProps {
  player: number;
  topCard: CardId | null;
  count: number;
  touch: Touch;
  isWrong: boolean;
  isHinted: boolean;
  canTuck: boolean;
  onPress: () => void;
  onTuck: () => void;
  onInspect: (() => void) | null;
}

export function Stockpile(props: StockpileProps) {
  const { player, topCard, count, touch, isWrong, isHinted, canTuck, onInspect } = props;
  const t = useTexts();
  const source: Source = { zone: "stock" };
  return (
    <div className="stock">
      <button
        type="button"
        className={classes(
          "pile",
          "stack",
          touch.isSelected(source) && "is-selected",
          isWrong && "is-wrong",
          isHinted && "is-hinted",
        )}
        style={depth(count)}
        data-drop="stock"
        data-stock={player}
        aria-label={t.game.stockpile(count, topCard === null ? null : rankOf(topCard))}
        onPointerDown={(event) => touch.press(event, source)}
        onClick={props.onPress}
      >
        {topCard === null ? <CardPlace /> : <StockCards topCard={topCard} count={count} />}
      </button>
      {canTuck ? (
        <button type="button" className="chip chip-button chip-words" onClick={props.onTuck}>
          {t.game.tuck}
        </button>
      ) : onInspect ? (
        <button
          type="button"
          className="chip chip-button"
          aria-label={t.game.look}
          title={t.game.look}
          onClick={onInspect}
        >
          <Counter value={count} />
          <Icon name="look" />
        </button>
      ) : (
        count > 0 && (
          <span className="chip" aria-hidden="true">
            <Counter value={count} />
          </span>
        )
      )}
    </div>
  );
}

/** One edge for every eight cards: the full deck looks full, the last cards look few. */
export function DrawPile({ count }: { count: number }) {
  const t = useTexts();
  return (
    <span className="pile stack" style={depth(count, 8)} data-anchor="draw">
      <span className="visually-hidden">{`${t.game.deck}: ${count}`}</span>
      {count > 0 ? <CardBack /> : <CardPlace />}
    </span>
  );
}

interface HandProps {
  cards: readonly CardId[];
  touch: Touch;
  hinted: CardId | null;
  onPress: (card: CardId) => void;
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
