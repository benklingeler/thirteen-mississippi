const PADDLES = 13;

interface WheelProps {
  /** Paddles still standing, counted clockwise from the top. Used as a clock. */
  paddles?: number;
  className?: string;
}

/** The mark of the game: a paddle wheel with one paddle for each rank from Ace to King. */
export function Wheel({ paddles = PADDLES, className }: WheelProps) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
      <circle r="27" fill="none" stroke="currentColor" strokeWidth="7" />
      <circle r="8" fill="currentColor" />
      {Array.from({ length: PADDLES }, (_, index) => (
        <g
          // biome-ignore lint/suspicious/noArrayIndexKey: the paddles never change their order
          key={index}
          transform={`rotate(${(index * 360) / PADDLES})`}
          opacity={index < paddles ? 1 : 0.18}
        >
          <rect x="-5.5" y="-48" width="11" height="17" rx="2.5" fill="currentColor" />
          <rect x="-1.4" y="-26" width="2.8" height="20" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}
