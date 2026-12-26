const PATHS = {
  chat: "M4 5h16v11H10l-5 4v-4H4z",
  rules:
    "M12 6c-2-1.600-5-2-8-1.500V18c3-.5 6 0 8 1.500M12 6c2-1.600 5-2 8-1.500V18c-3-.5-6 0-8 1.500M12 6v13.500",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5",
  react:
    "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18ZM8.500 14c1.800 2.600 5.200 2.600 7 0M9 9.500v.5M15 9.500v.5",
  leave: "M10 4H5v16h5M9 12h11M16 8l4 4-4 4",
  close: "M6 6l12 12M18 6 6 18",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  share: "M12 15V3.500M8 7l4-3.500L16 7M5 12v8h14v-8",
  help: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18ZM9.500 9.500c.3-3 5-3 5 0 0 2-2.500 2-2.500 4M12 16.500v.5",
  coach:
    "M9 17.500h6M10 21h4M9 17.500c0-2.500-3.500-4-3.500-8a6.500 6.500 0 0 1 13 0c0 4-3.500 5.500-3.500 8",
  check: "M5 12.500 10 17.500 19.500 7",
  plus: "M12 5v14M5 12h14",
  look: "M2.500 12C5 7.500 8.500 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-6 6.500-9.500 6.500S5 16.500 2.500 12ZM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="icon"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.200"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
