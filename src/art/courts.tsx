import { isRed } from "./suits.tsx";

const INK = "#1b2422";
const RED = "#c8281e";
const GOLD = "#f4b62c";
const GREEN = "#24785a";
const SKIN = "#f6d3ad";
const WHITE = "#ffffff";

const LINE = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round" } as const;

function Face({ y }: { y: number }) {
  return (
    <>
      <ellipse cx="50" cy={y} rx="10.500" ry="12" fill={SKIN} {...LINE} />
      <circle cx="45.800" cy={y - 1.5} r="1.300" fill={INK} />
      <circle cx="54.200" cy={y - 1.5} r="1.300" fill={INK} />
      <path d={`M50 ${y - 1}v4.500h-1.600`} fill="none" {...LINE} strokeWidth="1.100" />
    </>
  );
}

function Robe({ main, trim }: { main: string; trim: string }) {
  return (
    <>
      <path
        d="M22 70V64C25 55 33 51.500 42 50.500H58C67 51.500 75 55 78 64V70Z"
        fill={main}
        {...LINE}
      />
      <path d="M41 50.500 50 70 59 50.500Z" fill={trim} {...LINE} />
      <path
        d="M31 53.500 40.500 70M69 53.500 59.500 70"
        fill="none"
        stroke={GOLD}
        strokeWidth="3"
      />
    </>
  );
}

function King({ main }: { main: string }) {
  return (
    <>
      <Robe main={main} trim={WHITE} />
      <path d="M36.500 33C33 40 35 48 39 52H61C65 48 67 40 63.500 33Z" fill={INK} />
      <Face y={38} />
      <path
        d="M39.500 40C39.500 54 46 59.500 50 60.500 54 59.500 60.500 54 60.500 40 57.500 43.500 54 43 50 43S42.500 43.500 39.500 40Z"
        fill={INK}
      />
      <path
        d="M46.500 47.500Q50 49.500 53.500 47.500"
        fill="none"
        stroke={SKIN}
        strokeWidth="1.600"
      />
      <path d="M36 30 33 14.500 42 22 50 11.500 58 22 67 14.500 64 30Z" fill={GOLD} {...LINE} />
      <path d="M36 30H64V26.500H36Z" fill={main} {...LINE} />
      <circle cx="50" cy="20.500" r="2.200" fill={main} />
    </>
  );
}

function Queen({ main }: { main: string }) {
  return (
    <>
      <path
        d="M50 21C36 21 32.500 31 33 42 33.300 50 31 54 29 58H71C69 54 66.700 50 67 42 67.500 31 64 21 50 21Z"
        fill={GOLD}
        {...LINE}
      />
      <Robe main={main} trim={SKIN} />
      <Face y={38} />
      <path
        d="M39 35C42 29 46 28 50 27 54 28 58 29 61 35 62 27 56 23.500 50 23.500S38 27 39 35Z"
        fill={GOLD}
        {...LINE}
      />
      <path d="M47 44.500Q50 47 53 44.500Q50 43.500 47 44.500Z" fill={RED} />
      <path
        d="M40 23.500 38 14.500 45 18.500 50 12 55 18.500 62 14.500 60 23.500Z"
        fill={WHITE}
        {...LINE}
      />
      <circle cx="50" cy="19.500" r="1.900" fill={main} />
      <path d="M43.500 53.500Q50 60 56.500 53.500" fill="none" stroke={WHITE} strokeWidth="2.200" />
    </>
  );
}

function Jack({ main }: { main: string }) {
  return (
    <>
      <path
        d="M37 29C33.500 38 35 46 34 50.500H66C65 46 66.500 38 63 29Z"
        fill="#8a4b20"
        {...LINE}
      />
      <Robe main={main} trim={GREEN} />
      <Face y={38} />
      <path d="M47 45Q50 47 53 45" fill="none" {...LINE} strokeWidth="1.300" />
      <path
        d="M33.500 30C34 19.500 42 16.500 51 17 61 17.500 66 22 66.500 30Z"
        fill={main}
        {...LINE}
      />
      <path d="M32.500 30H67.500V26H32.500Z" fill={GOLD} {...LINE} />
      <path d="M60 25C61 16 66 12 74 11.500 74 18 70 24 60 25Z" fill={WHITE} {...LINE} />
    </>
  );
}

const FIGURES: Record<number, typeof King> = { 11: Jack, 12: Queen, 13: King };

/** Jack, Queen or King: one figure on small cards, the pair in a frame on large ones. */
export function Court({ rank, suit }: { rank: number; suit: number }) {
  const Figure = FIGURES[rank] ?? King;
  const main = isRed(suit) ? RED : INK;
  return (
    <>
      <svg viewBox="21 10 58 60.500" className="card-figure" aria-hidden="true">
        <Figure main={main} />
      </svg>
      <svg viewBox="-3.500 -4.900 107 149.800" className="card-picture" aria-hidden="true">
        <Figure main={main} />
        <g transform="rotate(180 50 70)">
          <Figure main={main} />
        </g>
        <rect
          x="21"
          y="8"
          width="58"
          height="124"
          rx="2"
          fill="none"
          stroke={main}
          strokeWidth="1.400"
        />
      </svg>
    </>
  );
}

/** The jester with his cap and bells. */
export function Jester({ className }: { className?: string }) {
  return (
    <svg viewBox="14 8 72 78" className={className} aria-hidden="true">
      <path d="M30 70 25 84 38 77 50 86 62 77 75 84 70 70Z" fill={GOLD} {...LINE} />
      <path d="M36 40C35 60 42 72 50 73 58 72 65 60 64 40Z" fill={SKIN} {...LINE} />
      <path
        d="M36 44C30 24 20 26 18 42 14 26 24 14 38 20 44 23 47 30 50 42Z"
        fill={RED}
        {...LINE}
      />
      <path
        d="M64 44C70 24 80 26 82 42 86 26 76 14 62 20 56 23 53 30 50 42Z"
        fill={GREEN}
        {...LINE}
      />
      <path
        d="M36 44C40 28 44 20 50 12 56 20 60 28 64 44 55 39 45 39 36 44Z"
        fill={GOLD}
        {...LINE}
      />
      <circle cx="18.500" cy="43" r="3.800" fill={GOLD} {...LINE} />
      <circle cx="81.500" cy="43" r="3.800" fill={GOLD} {...LINE} />
      <circle cx="50" cy="12.500" r="3.800" fill={RED} {...LINE} />
      <circle cx="44" cy="50" r="2" fill={INK} />
      <circle cx="56" cy="50" r="2" fill={INK} />
      <path d="M50 51v6" fill="none" {...LINE} />
      <path d="M41.500 59Q50 71 58.500 59Q50 63 41.500 59Z" fill={WHITE} {...LINE} />
    </svg>
  );
}
