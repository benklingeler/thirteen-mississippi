import type { ReactNode } from "react";
import type { Reaction } from "../../shared/protocol.ts";

export const DARK = "#14312c";
const SKIN = "#ffcf4d";
export const WATER = "#8fd3ea";
const FOAM = "#e6f7fc";
const RED = "#e2473a";

const line = {
  fill: "none",
  stroke: DARK,
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const HEART = "M24 41C10 31 5 24 5 16.500 5 10.500 9.500 7 14 7c4 0 7.500 2 10 6 2.500-4 6-6 10-6 ";
const HEART_END = "4.500 0 9 3.500 9 9.500C43 24 38 31 24 41Z";
/** Around the origin, 10 wide and 15 high. */
export const DROP = "M0-7C3-2.500 5 0 5 3A5 5 0 0 1-5 3C-5 0-3-2.500 0-7Z";

function Face({ children }: { children: ReactNode }) {
  return (
    <>
      <circle cx="24" cy="24" r="19" fill={SKIN} stroke={DARK} strokeWidth="2.400" />
      {children}
    </>
  );
}

/** One open hand, seen from the side it claps with. */
function Palm({ sleeve }: { sleeve: string }) {
  return (
    <>
      <rect x="-6.500" y="-3" width="13" height="8" rx="2" fill={sleeve} {...{ stroke: DARK }} />
      <path
        d="M-6-3v-19a2.600 2.600 0 0 1 5-1 2.600 2.600 0 0 1 5 1l2 4V-3Z"
        fill={SKIN}
        stroke={DARK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M-1-21v8" {...line} strokeWidth="1.600" />
    </>
  );
}

/** Drawn at rest. The classes `rx-…` move in reactions.css. */
const PICTURES: Record<Reaction, ReactNode> = {
  splash: (
    <>
      <ellipse className="rx-ring" cx="24" cy="40" rx="19" ry="4" fill={FOAM} />
      <path
        className="rx-crown"
        d="M9 40C10 33 9 28 5 23c6 1 10 4 12 9 0-6 2-11 7-16 5 5 7 10 7 16 2-5 6-8 12-9-4 5-5 10-4 17-6 3-24 3-30 0Z"
        fill={WATER}
        stroke={DARK}
        strokeWidth="2.400"
        strokeLinejoin="round"
      />
      <g transform="translate(24 9)">
        <path className="rx-drop" d={DROP} fill={WATER} stroke={DARK} strokeWidth="2" />
      </g>
      <g transform="translate(9 14) scale(.62)">
        <path className="rx-drop rx-left" d={DROP} fill={FOAM} stroke={DARK} strokeWidth="3" />
      </g>
      <g transform="translate(39 14) scale(.62)">
        <path className="rx-drop rx-right" d={DROP} fill={FOAM} stroke={DARK} strokeWidth="3" />
      </g>
    </>
  ),
  clap: (
    <>
      <path className="rx-spark" d="M24 3v6M13 5l3 5M35 5l-3 5" {...line} stroke={FOAM} />
      <g transform="translate(16 40) rotate(9)">
        <g className="rx-hand rx-left">
          <Palm sleeve="#3f8f6a" />
        </g>
      </g>
      <g transform="translate(32 40) scale(-1 1) rotate(9)">
        <g className="rx-hand rx-left">
          <Palm sleeve={RED} />
        </g>
      </g>
    </>
  ),
  laugh: (
    <g className="rx-shake">
      <Face>
        <path
          d="M11 20c1.500-3.500 6-3.500 7.500 0M29.500 20c1.500-3.500 6-3.500 7.500 0"
          {...line}
        />
        <g className="rx-mouth">
          <path d="M12.500 26h23c0 7-5 11.500-11.500 11.500S12.500 33 12.500 26Z" fill={DARK} />
          <path d="M17 34c4-3 10-3 14 0-4 4-10 4-14 0Z" fill={RED} />
        </g>
      </Face>
      <g transform="translate(6 25) scale(.7)">
        <path className="rx-tear rx-left" d={DROP} fill={WATER} stroke={DARK} strokeWidth="2.600" />
      </g>
      <g transform="translate(42 25) scale(.7)">
        <path
          className="rx-tear rx-right"
          d={DROP}
          fill={WATER}
          stroke={DARK}
          strokeWidth="2.600"
        />
      </g>
    </g>
  ),
  gasp: (
    <g className="rx-jump">
      <Face>
        <g className="rx-brows">
          <path d="M11 12.500c2-2 4.500-2.500 7-2M37 12.500c-2-2-4.500-2.500-7-2" {...line} />
        </g>
        <circle cx="16" cy="20" r="4.800" fill="#fff" stroke={DARK} strokeWidth="1.800" />
        <circle cx="32" cy="20" r="4.800" fill="#fff" stroke={DARK} strokeWidth="1.800" />
        <circle cx="16" cy="20" r="1.800" fill={DARK} />
        <circle cx="32" cy="20" r="1.800" fill={DARK} />
        <ellipse className="rx-gape" cx="24" cy="33" rx="5" ry="6" fill={DARK} />
      </Face>
    </g>
  ),
  hurry: (
    <g className="rx-ring-bell">
      <path d="M20 4h8M24 4v6M38 11l3 3" {...line} strokeWidth="3.400" />
      <circle cx="24" cy="27" r="17" fill="#fff" stroke={DARK} strokeWidth="2.400" />
      <path d="M24 27V13A14 14 0 0 1 38 27Z" fill={RED} />
      <path d="M24 13v2M38 27h-2M24 41v-2M10 27h2" {...line} />
      <path className="rx-pointer" d="M24 27V16" {...line} strokeWidth="3" />
      <circle cx="24" cy="27" r="2.400" fill={DARK} />
    </g>
  ),
  heart: (
    <>
      <g transform="translate(5 2) scale(.24)">
        <path className="rx-rise rx-left" d={HEART + HEART_END} fill={RED} />
      </g>
      <g transform="translate(33 -1) scale(.3)">
        <path className="rx-rise rx-right" d={HEART + HEART_END} fill={RED} />
      </g>
      <g className="rx-beat">
        <path d={HEART + HEART_END} fill={RED} stroke={DARK} strokeWidth="2.400" />
        <path d="M12 18c0-3 1.500-4.500 4-5" {...line} stroke="#fff" />
      </g>
    </>
  ),
};

export function ReactionArt({ name }: { name: Reaction }) {
  return (
    <svg viewBox="0 0 48 48" className="rx" aria-hidden="true">
      {PICTURES[name]}
    </svg>
  );
}
