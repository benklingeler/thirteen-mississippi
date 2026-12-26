/** A card is its number from 0 to 107: two decks of 52 cards and two jokers each. */
export type CardId = number;

export const DECK_COUNT = 2;
const CARDS_PER_DECK = 54;
export const TOTAL_CARDS = DECK_COUNT * CARDS_PER_DECK;

export const ACE = 1;
export const KING = 13;
export const JOKER = 0;

/** 1 for an Ace up to 13 for a King, 0 for a joker. */
export function rankOf(card: CardId): number {
  const inDeck = card % CARDS_PER_DECK;
  return inDeck >= 52 ? JOKER : (inDeck % 13) + 1;
}

/** 0 to 3. Suits never matter in this game, they only choose the picture. */
export function suitOf(card: CardId): number {
  return Math.floor((card % CARDS_PER_DECK) / 13) % 4;
}

export function isJoker(card: CardId): boolean {
  return rankOf(card) === JOKER;
}

export type Random = () => number;

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

export function fullDeck(): CardId[] {
  return Array.from({ length: TOTAL_CARDS }, (_, card) => card);
}
