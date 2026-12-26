import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import type { TableEvent } from "../state/use-table.ts";

interface Place {
  x: number;
  y: number;
  width: number;
}

const FLIGHT_MS = 300;
const DRAW_DELAY_MS = 55;
const EASING = "cubic-bezier(.2,.75,.3,1)";

/** Position inside the table without any running animation or drag. */
function placeOf(element: HTMLElement, root: HTMLElement): Place {
  let x = 0;
  let y = 0;
  let current: HTMLElement | null = element;
  while (current && current !== root) {
    x += current.offsetLeft;
    y += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return { x, y, width: element.offsetWidth };
}

function measure(root: HTMLElement): Map<string, Place> {
  const places = new Map<string, Place>();
  for (const element of root.querySelectorAll<HTMLElement>("[data-card], [data-anchor]")) {
    const key = element.dataset.card ?? element.dataset.anchor;
    if (key) places.set(key, placeOf(element, root));
  }
  return places;
}

/** Where a card that nobody could see before comes from. */
function originsOf(events: readonly TableEvent[]): Map<string, string> {
  const origins = new Map<string, string>();
  for (const { event } of events) {
    const isFromHand = (event.type === "play" && event.from === "hand") || event.type === "discard";
    if (isFromHand && event.card !== null) {
      origins.set(String(event.card), `hand-${event.player}`);
    }
  }
  return origins;
}

function glide(element: HTMLElement, from: Place, to: Place, delay: number): void {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
  const scale = to.width > 0 ? from.width / to.width : 1;
  element.animate(
    [{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: "none" }],
    { duration: FLIGHT_MS, delay, fill: "backwards", easing: EASING },
  );
}

function turnOver(element: HTMLElement): void {
  element.animate([{ transform: "rotateY(90deg)" }, { transform: "none" }], {
    duration: 220,
    delay: 120,
    fill: "backwards",
    easing: "ease-out",
  });
}

/**
 * Lets every card glide from where it was to where it is now. Returns a function that tells where
 * a dragged card was let go, so that it continues from there.
 */
export function useFlights(
  rootRef: RefObject<HTMLElement | null>,
  newEvents: readonly TableEvent[],
): (card: number, dx: number, dy: number) => void {
  const places = useRef(new Map<string, Place>());

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const before = places.current;
    const after = measure(root);
    places.current = after;
    if (before.size === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const origins = originsOf(newEvents);
    let drawn = 0;
    for (const element of root.querySelectorAll<HTMLElement>("[data-card]")) {
      const id = element.dataset.card ?? "";
      const to = after.get(id);
      const known = before.get(id);
      const player = after.get(origins.get(id) ?? "");
      const pile = after.get("draw");
      if (!to) continue;
      if (known) glide(element, known, to, 0);
      else if (player) glide(element, { ...player, width: to.width / 2 }, to, 0);
      else if (pile && element.closest("[data-zone=hand]")) {
        glide(element, pile, to, drawn++ * DRAW_DELAY_MS);
      } else turnOver(element);
    }
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(() => {
      places.current = measure(root);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef]);

  return useCallback((card, dx, dy) => {
    const place = places.current.get(String(card));
    if (place) {
      places.current.set(String(card), { ...place, x: place.x + dx, y: place.y + dy });
    }
  }, []);
}
