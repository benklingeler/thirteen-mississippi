/** Spades, hearts, clubs, diamonds: black and red take turns. */
const SHAPES = [
  "M12 1.5c4 5.500 9.500 8.700 9.500 13.200 0 2.900-2.200 4.800-4.700 4.800-1.600 0-2.900-.7-3.800-1.900.2 2 .9 3.600 2.300 4.900H8.700c1.400-1.300 2.100-2.900 2.300-4.900-.9 1.200-2.200 1.900-3.800 1.900-2.500 0-4.700-1.900-4.700-4.800C2.500 10.200 8 7 12 1.500Z",
  "M12 21.800C5 16 1.500 12.200 1.500 7.900c0-3.100 2.400-5.300 5.200-5.300 2.200 0 4.100 1.200 5.300 3.300 1.200-2.100 3.100-3.300 5.300-3.300 2.800 0 5.200 2.200 5.200 5.300 0 4.300-3.500 8.100-10.500 13.900Z",
  "M12 1.500a4.900 4.900 0 0 1 3.900 7.900 4.900 4.900 0 1 1-2.900 7.900c.2 2.200.9 3.900 2.300 5.200H8.700c1.400-1.300 2.100-3 2.300-5.200a4.900 4.900 0 1 1-2.900-7.900A4.900 4.900 0 0 1 12 1.500Z",
  "M12 .8c2.300 4.200 5 7.700 8.300 11.200-3.300 3.500-6 7-8.300 11.200-2.300-4.200-5-7.700-8.300-11.200C7 8.500 9.700 5 12 .8Z",
];

export function isRed(suit: number): boolean {
  return suit % 2 === 1;
}

export function Suit({ suit, className }: { suit: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d={SHAPES[suit]} />
    </svg>
  );
}

/* The pips keep clear of the large numbers in the corners. */
const COLUMN = 11;
const COLUMN_OF_TEN = 8.5;
const MIDDLE = 50;
const TOP = 25;
const HEIGHT = 90;

/** Rows of the two outer columns and places in the middle one, from 0 at the top to 1. */
const LAYOUTS: Record<number, { outer: number[]; middle: number[] }> = {
  2: { outer: [], middle: [0, 1] },
  3: { outer: [], middle: [0, 0.5, 1] },
  4: { outer: [0, 1], middle: [] },
  5: { outer: [0, 1], middle: [0.5] },
  6: { outer: [0, 0.5, 1], middle: [] },
  7: { outer: [0, 0.5, 1], middle: [0.25] },
  8: { outer: [0, 0.5, 1], middle: [0.25, 0.75] },
  9: { outer: [0, 1 / 3, 2 / 3, 1], middle: [0.5] },
  10: { outer: [0, 1 / 3, 2 / 3, 1], middle: [1 / 6, 5 / 6] },
};

/** As many suits as the card counts, laid out like on every deck. */
export function Pips({ rank, suit }: { rank: number; suit: number }) {
  const layout = LAYOUTS[rank];
  const isTen = rank === 10;
  const column = isTen ? COLUMN_OF_TEN : COLUMN;
  const places = layout
    ? [
        ...layout.outer.flatMap((row) => [
          { x: MIDDLE - column, row },
          { x: MIDDLE + column, row },
        ]),
        ...layout.middle.map((row) => ({ x: MIDDLE, row })),
      ]
    : [{ x: MIDDLE, row: 0.5 }];
  const size = !layout ? 2 : isTen ? 0.6 : 0.7;
  return (
    <svg viewBox="0 0 100 140" className="card-picture" fill="currentColor" aria-hidden="true">
      {places.map(({ x, row }) => (
        <path
          key={`${x}-${row}`}
          d={SHAPES[suit]}
          transform={`translate(${x} ${TOP + row * HEIGHT}) rotate(${row > 0.5 ? 180 : 0}) scale(${size}) translate(-12 -12)`}
        />
      ))}
    </svg>
  );
}
