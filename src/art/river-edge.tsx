/** The wavy bank of the river. One 120 px wave that repeats over any width. */
export function RiverEdge({ side }: { side: "far" | "near" }) {
  const id = `wave-${side}`;
  return (
    <svg className={`river-edge river-edge-${side}`} aria-hidden="true">
      <defs>
        <pattern id={id} width="120" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 8C20 -2 40 -2 60 8S100 18 120 8V20H0Z" fill="var(--river)" />
        </pattern>
      </defs>
      <rect width="100%" height="16" fill={`url(#${id})`} />
    </svg>
  );
}
