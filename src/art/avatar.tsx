import type { CSSProperties, ReactNode } from "react";
import type { Avatar as AvatarName } from "../../shared/protocol.ts";

const DARK = "#14312c";

/** The class lets it blink. */
function Eye({ x, y, r = 3 }: { x: number; y: number; r?: number }) {
  return (
    <g className="eye">
      <circle cx={x} cy={y} r={r} fill={DARK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.32} fill="#fff" />
    </g>
  );
}

const line = { fill: "none", stroke: DARK, strokeWidth: 2.2, strokeLinecap: "round" } as const;

const PICTURES: Record<AvatarName, ReactNode> = {
  frog: (
    <>
      <circle cx="13" cy="14" r="8.500" fill="#5da03f" />
      <circle cx="35" cy="14" r="8.500" fill="#5da03f" />
      <path d="M3 28C3 18 12 13 24 13s21 5 21 15-9 16-21 16S3 38 3 28Z" fill="#5da03f" />
      <path
        d="M8 32c4 6 10 9 16 9s12-3 16-9c-5 2.500-10 3.500-16 3.500S13 34.500 8 32Z"
        fill="#c6e08a"
      />
      <circle cx="13" cy="13.500" r="5" fill="#fff" />
      <circle cx="35" cy="13.500" r="5" fill="#fff" />
      <Eye x={13.5} y={13.8} />
      <Eye x={34.5} y={13.8} />
      <path d="M8 29.500c5 4 10 5.500 16 5.500s11-1.500 16-5.500" {...line} />
      <circle cx="21" cy="24" r="1.100" fill={DARK} />
      <circle cx="27" cy="24" r="1.100" fill={DARK} />
    </>
  ),
  catfish: (
    <>
      <path d="M24 3c3.500 3 5.500 6 6 9H18c.5-3 2.500-6 6-9Z" fill="#4d6b7d" />
      <path d="M4 27C4 16 13 10 24 10s20 6 20 17-8 16-20 16S4 38 4 27Z" fill="#6f91a4" />
      <path d="M9 32c3 6 8 9 15 9s12-3 15-9c-4-2-9-3-15-3s-11 1-15 3Z" fill="#dbe7ea" />
      <path d="M8 30c5-2.500 10-3.500 16-3.500S35 27.500 40 30" {...line} />
      <path
        d="M11 30C6 32 3 36 2 42M37 30c5 2 8 6 9 12M17 35c-1 4-3 7-6 9M31 35c1 4 3 7 6 9"
        {...line}
      />
      <Eye x={14} y={20} r={3.2} />
      <Eye x={34} y={20} r={3.2} />
    </>
  ),
  turtle: (
    <>
      <path d="M3 34C3 18 12 7 24 7s21 11 21 27c0 3-6 5-21 5S3 37 3 34Z" fill="#8a5a2b" />
      <path d="m24 7 7 8-3 8h-8l-3-8 7-8ZM9 18l8-3M39 18l-8-3" {...line} stroke="#5f3b18" />
      <path
        d="M12 32c0-8 5-12.500 12-12.500S36 24 36 32s-5 12.500-12 12.500S12 40 12 32Z"
        fill="#7fae4b"
      />
      <Eye x={18.5} y={29} />
      <Eye x={29.5} y={29} />
      <path d="M18 36.500c3.500 3 8.500 3 12 0" {...line} />
    </>
  ),
  raccoon: (
    <>
      <path
        d="M6 6c6 0 11 3 13 8L8 23C5 18 4 11 6 6ZM42 6c-6 0-11 3-13 8l11 9c3-5 4-12 2-17Z"
        fill="#6d7571"
      />
      <path d="M4 27c0-9 9-16 20-16s20 7 20 16c-3 8-11 17-20 17S7 35 4 27Z" fill="#a6aeaa" />
      <path
        d="M4 27c4-5 9-7 14-5 3 1.300 4 3.500 6 3.500s3-2.200 6-3.500c5-2 10 0 14 5-3 5-7 7-12 6-4-.8-5-4-8-4s-4 3.200-8 4c-5 1-9-1-12-6Z"
        fill="#2c3634"
      />
      <path d="M24 28c4 0 8 6 8 9s-4 7-8 7-8-4-8-7 4-9 8-9Z" fill="#eef1ee" />
      <circle cx="15.500" cy="27" r="3.200" fill="#fff" />
      <circle cx="32.500" cy="27" r="3.200" fill="#fff" />
      <Eye x={15.8} y={27.2} r={2.2} />
      <Eye x={32.2} y={27.2} r={2.2} />
      <path d="M20.500 34h7L24 38l-3.500-4Z" fill={DARK} />
    </>
  ),
  heron: (
    <>
      <path
        d="M14 47c0-9-2-12-4-17C6 19 11 8 22 8c9 0 14 6 14 13 0 6-4 9-8 11-4 2-4 7-3 15H14Z"
        fill="#8fb3bf"
      />
      <path d="M22 8C15 3 7 3 1 6c5 0 8 2 10 6l11-4Z" fill="#2f4f5b" />
      <path d="M32 14.500 47.500 25 33 25.500c2-3 2-7-1-11Z" fill="#e8a51c" />
      <path d="M20 13c5-2 11-1 14 3-4 3-9 3-14-3Z" fill="#2f4f5b" />
      <circle cx="28" cy="18.500" r="3.600" fill="#fff" />
      <Eye x={28.6} y={18.7} r={2.4} />
      <path d="M17 34c3 0 5-1 7-3" {...line} stroke="#5f8693" />
    </>
  ),
  gator: (
    <>
      <circle cx="14" cy="11" r="7.500" fill="#3f7d4e" />
      <circle cx="34" cy="11" r="7.500" fill="#3f7d4e" />
      <path
        d="M9 13c4-3 9-4 15-4s11 1 15 4c0 6-1 10-1 14 3 2 5 5 5 9 0 6-8 10-19 10S5 42 5 36c0-4 2-7 5-9 0-4-1-8-1-14Z"
        fill="#3f7d4e"
      />
      <circle cx="14" cy="10.500" r="4.300" fill="#f3e27a" />
      <circle cx="34" cy="10.500" r="4.300" fill="#f3e27a" />
      <path className="eye" d="M14 7v7M34 7v7" {...line} strokeWidth={2.6} />
      <path d="M8 36c5 3 10 4 16 4s11-1 16-4" {...line} />
      <path
        d="m11 37.500 2 4 2.600-3ZM19 39.500l2 3.500 2-3.200ZM25 39.800l2 3.200 2-3.500ZM32.400 38.500l2.600 3 2-4Z"
        fill="#fff"
      />
      <circle cx="19" cy="28" r="1.600" fill={DARK} />
      <circle cx="29" cy="28" r="1.600" fill={DARK} />
    </>
  ),
};

interface AvatarProps {
  name: AvatarName;
  /** Whose face it is. It travels along when the page changes. */
  seat?: number | "me";
}

export function Avatar({ name, seat }: AvatarProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={seat === undefined ? "avatar" : "avatar avatar-seat"}
      style={seat === undefined ? undefined : ({ "--seat": `seat-${seat}` } as CSSProperties)}
      aria-hidden="true"
    >
      {PICTURES[name]}
    </svg>
  );
}
