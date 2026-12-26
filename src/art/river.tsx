/** The wavy bank of the river. One 120 px wave that repeats over any width. */
function Edge({ side }: { side: "far" | "near" }) {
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

/** The moving water of a river: both banks and the light on its surface. Goes in first. */
export function Water() {
  return (
    <>
      <Edge side="far" />
      <Edge side="near" />
      <svg className="river-light" aria-hidden="true">
        <defs>
          <pattern id="light" width="480" height="132" patternUnits="userSpaceOnUse">
            <path
              d="M30 22q12 -7 24 0t24 0M262 40q10 -6 20 0t20 0t20 0M136 78q9 -5 18 0t18 0M392 92q12 -7 24 0t24 0M52 116q10 -6 20 0t20 0M250 118q8 -5 16 0t16 0"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#light)" />
      </svg>
    </>
  );
}
