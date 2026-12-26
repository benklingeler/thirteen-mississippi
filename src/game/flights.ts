import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import type { GameEvent } from "../../shared/engine.ts";
import { isMorphing, MORPH_MS, wantsLessMotion } from "../state/motion.ts";
import type { TableEvent } from "../state/use-table.ts";
import { SETTLE_MS } from "./use-drag.ts";

interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Spot extends Place {
  element: HTMLElement;
}

type Places = ReadonlyMap<string, Spot>;

/** A card that was let go over a pile and hangs there until the server answers. */
interface Drop {
  key: string;
  place: Spot;
  until: number;
}

const DRAW_STEP_MS = 70;
const DEAL_STEP_MS = 36;
/** How many cards show that a whole stockpile is dealt. */
const DEAL_ROUNDS = 4;
/** The next player starts a moment after the card that ended the turn. */
const TURN_PAUSE_MS = 180;
const ROLL_MS = 700;
/** Cards that show that the finished piles or the stockpiles fill the deck again. */
const REFILL_CARDS = 7;
const REFILL_STEP_MS = 55;

const FRAMES = 20;
/** The part of a flight in which a card turns over. */
const TURNING = 0.7;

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
  return { x, y, width: element.offsetWidth, height: element.offsetHeight };
}

function measure(root: HTMLElement): Map<string, Spot> {
  const places = new Map<string, Spot>();
  for (const element of root.querySelectorAll<HTMLElement>("[data-card], [data-anchor]")) {
    const key = element.dataset.card ?? element.dataset.anchor;
    if (key) places.set(key, { ...placeOf(element, root), element });
  }
  return places;
}

function middle({ x, y, width, height }: Place) {
  return { x: x + width / 2, y: y + height / 2 };
}

function distance(from: Place, to: Place): number {
  const start = middle(from);
  const end = middle(to);
  return Math.hypot(start.x - end.x, start.y - end.y);
}

/** A long way takes longer, but never so long that somebody has to wait for it. */
function flightTime(from: Place, to: Place): number {
  return 300 + Math.min(distance(from, to), 700) * 0.4;
}

const limit = (value: number, most: number) => Math.max(-most, Math.min(most, value));

/**
 * The way of a card through the air: it starts softly, rises, leans into the direction of its
 * flight, and gives a little when it lands. A hidden card turns its face up on the way.
 */
function flightFrames(from: Place, to: Place, isTurning: boolean): Keyframe[] {
  const start = middle(from);
  const end = middle(to);
  const dx = start.x - end.x;
  const dy = start.y - end.y;
  const size = to.width > 0 ? from.width / to.width : 1;
  const isFar = distance(from, to) > to.width * 1.5;
  const lift = isFar ? Math.min(38, 10 + distance(from, to) * 0.07) : isTurning ? 12 : 0;
  const lean = isFar ? limit(-dx / 26, 12) : 0;
  const growth = isFar || isTurning ? 0.12 : 0;
  return Array.from({ length: FRAMES + 1 }, (_, frame) => {
    const time = frame / FRAMES;
    const way = 1 - (1 - time ** 1.4) ** 3;
    const height = Math.sin(Math.PI * (isFar ? way : time));
    const landing = isFar && time > 0.8 ? Math.sin((Math.PI * (time - 0.8)) / 0.2) : 0;
    const scale = (size * (1 - way) + way) * (1 + growth * height - 0.05 * landing);
    const turn = Math.min(1, time / TURNING);
    const angle = isTurning ? 180 * (1 - turn * turn * (3 - 2 * turn)) : 0;
    return {
      transform: [
        `translate(${dx * (1 - way)}px, ${dy * (1 - way) - lift * height}px)`,
        `perspective(900px) rotateY(${angle}deg)`,
        `rotate(${lean * height}deg) scale(${scale})`,
      ].join(" "),
    };
  });
}

interface FlightOptions {
  delay?: number;
  /** Shows its back until it is halfway round. */
  isTurning?: boolean;
}

/** Returns when the card has landed. */
function fly(
  element: HTMLElement,
  from: Place,
  to: Place,
  { delay = 0, isTurning = false }: FlightOptions = {},
): number {
  if (distance(from, to) < 2 && !isTurning) return delay;
  const duration = flightTime(from, to) + (isTurning ? 90 : 0);
  const timing = { duration, delay };
  element.animate(flightFrames(from, to, isTurning), { ...timing, fill: "backwards" });
  if (isTurning) {
    const halfway = TURNING / 2;
    element.animate(
      [{ opacity: 1 }, { opacity: 1, offset: halfway }, { opacity: 0, offset: halfway }, {}],
      { ...timing, fill: "backwards", pseudoElement: "::after" },
    );
  }
  const build = element.closest(".build");
  if (from !== to) {
    // Above the piles that it crosses on its way, and above the river when it comes from there.
    (build ?? element.closest(".pile"))?.animate({ zIndex: [5, 5] }, timing);
    element.closest(".near-bank")?.animate({ zIndex: [4, 4] }, { duration: delay + duration });
  }
  build?.animate(
    [
      { opacity: 0.9, transform: "none" },
      { opacity: 0, transform: "scale(1.32, 1.24)" },
    ],
    {
      pseudoElement: "::before",
      duration: 800,
      delay: delay + duration * 0.72,
      easing: "ease-out",
    },
  );
  return delay + duration;
}

/**
 * Moves a card that stays in its pile, for example when the others in the hand close a gap. It
 * adds to whatever moves the card already, so a flight that is still on its way goes on.
 */
function slide(element: HTMLElement, from: Place, to: Place): void {
  if (distance(from, to) < 1) return;
  const start = middle(from);
  const end = middle(to);
  element.animate(
    { translate: [`${start.x - end.x}px ${start.y - end.y}px`, "0px 0px"] },
    {
      duration: flightTime(from, to),
      easing: "cubic-bezier(0.2, 0.75, 0.3, 1)",
      composite: "add",
    },
  );
}

/** Things that only fly and do not lie anywhere: cards seen from behind and the wheel. */
class Sky {
  private readonly layer: HTMLElement;
  private readonly back: Element | null;

  constructor(layer: HTMLElement) {
    this.layer = layer;
    this.back = layer.firstElementChild;
  }

  add(model: Element, place: Place): HTMLElement {
    const copy = model.cloneNode(true) as HTMLElement;
    delete copy.dataset.anchor;
    copy.style.left = `${place.x}px`;
    copy.style.top = `${place.y}px`;
    copy.style.width = `${place.width}px`;
    copy.style.setProperty("--cw", `${place.width}px`);
    this.layer.append(copy);
    return copy;
  }

  /** A card that nobody may see. Returns when it has landed. */
  flyBack(from: Place, to: Place, delay: number): number {
    if (!this.back) return delay;
    const card = this.add(this.back, to);
    const duration = flightTime(from, to);
    const frames = flightFrames(from, to, false);
    const last = frames.length - 1;
    const flight = card.animate(
      frames.map((frame, index) => ({ ...frame, opacity: index === 0 || index === last ? 0 : 1 })),
      { duration, delay, fill: "both" },
    );
    flight.onfinish = () => card.remove();
    return delay + duration;
  }
}

function hideUntil(element: Element, time: number): void {
  element.animate({ opacity: [0, 0] }, { duration: time });
}

/** The stockpiles come from the deck in rounds, like at a real table. Returns when they are done. */
function dealStocks(root: HTMLElement, sky: Sky, places: Places, start: number): number {
  const deck = places.get("draw");
  const stocks = [...root.querySelectorAll<HTMLElement>("[data-stock]")];
  if (!deck) return start;
  let end = start;
  stocks.forEach((stock, seat) => {
    const place = placeOf(stock, root);
    const landings = Array.from({ length: DEAL_ROUNDS }, (_, round) =>
      sky.flyBack(deck, place, start + (round * stocks.length + seat) * DEAL_STEP_MS),
    );
    const landed = Math.max(...landings);
    hideUntil(stock, Math.min(...landings) - 40);
    const top = stock.querySelector<HTMLElement>("[data-card]");
    if (top) fly(top, place, place, { delay: landed, isTurning: true });
    const chip = stock.parentElement?.querySelector(".chip");
    chip?.animate([{ opacity: 0, scale: 0.3 }, {}], {
      duration: 320,
      delay: landed,
      easing: "cubic-bezier(0.3, 1.6, 0.5, 1)",
      fill: "backwards",
    });
    end = Math.max(end, landed);
  });
  return end - 200;
}

/** Another player takes cards. They land in the hand one by one. */
function drawHidden(
  root: HTMLElement,
  sky: Sky,
  places: Places,
  { player, count }: { player: number; count: number },
  start: number,
): void {
  const deck = places.get("draw");
  const held = [...root.querySelectorAll<HTMLElement>(`[data-anchor="hand-${player}"] > *`)];
  if (!deck) return;
  held.slice(-count).forEach((card, index) => {
    const landed = sky.flyBack(deck, placeOf(card, root), start + index * DRAW_STEP_MS);
    hideUntil(card, landed - 60);
  });
}

/** Finished piles come back up the river. Returns when the deck can be used again. */
function recycle(root: HTMLElement, sky: Sky, places: Places, start: number): number {
  const deck = places.get("draw");
  if (!deck) return start;
  const from = { ...deck, x: root.clientWidth + deck.width };
  for (let i = 0; i < REFILL_CARDS; i++) sky.flyBack(from, deck, start + i * REFILL_STEP_MS);
  return start + REFILL_CARDS * REFILL_STEP_MS + 200;
}

/** Every stockpile gives cards to the deck. Returns when the deck can be used again. */
function borrow(root: HTMLElement, sky: Sky, places: Places, each: number, start: number): number {
  const deck = places.get("draw");
  if (!deck) return start;
  for (const stock of root.querySelectorAll<HTMLElement>("[data-stock]")) {
    const place = placeOf(stock, root);
    for (let i = 0; i < each; i++) sky.flyBack(place, deck, start + i * REFILL_STEP_MS);
  }
  return start + each * REFILL_STEP_MS + 350;
}

/** The wheel rolls to the next player. In the yellow river it is dark, or nobody would see it. */
function rollWheel(root: HTMLElement, sky: Sky, from: Place, to: Place): void {
  const wheel = root.querySelector<HTMLElement>("[data-anchor=wheel]");
  if (!wheel || distance(from, to) < 8) return;
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const turns = Math.sign(-dx || 1) * Math.max(1, Math.round(distance(from, to) / 160)) * 360;
  const copy = sky.add(wheel, to);
  const timing = { duration: ROLL_MS, fill: "both" } as const;
  copy.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) rotate(${-turns}deg)` },
      { transform: "translate(0, 0) rotate(0deg)" },
    ],
    { ...timing, easing: "cubic-bezier(0.5, 0, 0.25, 1)" },
  );
  const river = root.querySelector<HTMLElement>(".river");
  const isCrossing = river !== null && from.y < river.offsetTop !== to.y < river.offsetTop;
  if (isCrossing) {
    const dark = getComputedStyle(river).color;
    copy.animate([{}, { color: dark, offset: 0.3 }, { color: dark, offset: 0.6 }, {}], timing);
  }
  hideUntil(wheel, ROLL_MS);
  window.setTimeout(() => copy.remove(), ROLL_MS);
}

/** The light behind the player whose turn it is slides over from the one before. */
function moveLight(root: HTMLElement, from: Place, to: Place): void {
  if (distance(from, to) < 8) return;
  const lights = root.querySelectorAll<HTMLElement>(".turn-light");
  for (const light of lights) {
    if (light.dataset.anchor === "light") {
      const start = middle(from);
      const end = middle(to);
      const size = `scale(${from.width / to.width}, ${from.height / to.height})`;
      light.animate(
        [
          {
            opacity: 1,
            transform: `translate(${start.x - end.x}px, ${start.y - end.y}px) ${size}`,
          },
          { opacity: 1, transform: "none" },
        ],
        { duration: 480, easing: "cubic-bezier(0.3, 1.2, 0.4, 1)" },
      );
    } else {
      hideUntil(light, 400);
    }
  }
}

interface Table {
  root: HTMLElement;
  sky: Sky;
  before: Places;
  after: Places;
}

/** Plays what cannot be seen from the cards alone, and returns when the own hand is dealt. */
function playEvents(events: readonly GameEvent[], table: Table, start: number): number {
  const { root, sky, before, after } = table;
  let time = start;
  for (const event of events) {
    switch (event.type) {
      case "deal":
        time = dealStocks(root, sky, after, time);
        break;
      case "recycle":
        time = recycle(root, sky, after, time);
        break;
      case "borrow":
        time = borrow(root, sky, after, event.each, time);
        break;
      case "turn": {
        time += events.some(({ type }) => type === "discard") ? TURN_PAUSE_MS : 0;
        break;
      }
      case "draw":
        drawHidden(root, sky, after, event, time);
        break;
      case "discard": {
        const stock = root.querySelector<HTMLElement>(`[data-stock="${event.player}"]`);
        const gone = [...before.keys()].find(
          (key) => !Number.isNaN(Number(key)) && !after.has(key),
        );
        const from = after.get(`hand-${event.player}`) ?? before.get(gone ?? "");
        if (event.card === null && stock && from) {
          const to = placeOf(stock, root);
          sky.flyBack({ ...from, width: Math.min(from.width, to.width) }, to, time);
        }
        break;
      }
    }
  }
  return time;
}

/** The hand of another player that a card comes from which nobody could see before. */
function originsOf(events: readonly GameEvent[]): Map<string, string> {
  const origins = new Map<string, string>();
  for (const event of events) {
    const isFromHand = (event.type === "play" && event.from === "hand") || event.type === "discard";
    if (isFromHand && event.card !== null) {
      origins.set(String(event.card), `hand-${event.player}`);
    }
  }
  return origins;
}

function moveCards(events: readonly GameEvent[], table: Table, drawAt: number): void {
  const { root, before, after } = table;
  const origins = originsOf(events);
  const isDeal = events.some(({ type }) => type === "deal");
  const deck = after.get("draw");
  let drawn = 0;
  for (const element of root.querySelectorAll<HTMLElement>("[data-card]")) {
    const id = element.dataset.card ?? "";
    const to = after.get(id);
    const known = isDeal ? undefined : before.get(id);
    const hand = after.get(origins.get(id) ?? "");
    if (!to) continue;
    if (known?.element === element) {
      slide(element, known, to);
    } else if (known) {
      fly(element, known, to);
    } else if (deck && element.closest("[data-zone=hand]")) {
      fly(element, deck, to, { delay: drawAt + drawn++ * DRAW_STEP_MS, isTurning: true });
    } else if (hand) {
      fly(element, { ...hand, width: to.width / 2 }, to, { isTurning: true });
    } else if (!isDeal && element.closest("[data-stock]")) {
      fly(element, to, to, { delay: 160, isTurning: true });
    }
  }
}

/** Where to start on a table that was not on the screen before: with its deal, if that is new. */
function firstEvent(events: readonly TableEvent[]): number {
  const deal = events.findLast(({ event }) => event.type === "deal");
  return deal ? deal.id - 1 : (events.at(-1)?.id ?? 0);
}

/**
 * Lets every card fly from where it was to where it is now, and deals, rolls and refills along
 * with it. Returns a function that tells where a dragged card was let go, so that it continues
 * from there.
 */
export function useFlights(
  rootRef: RefObject<HTMLElement | null>,
  skyRef: RefObject<HTMLElement | null>,
  events: readonly TableEvent[],
): (card: number, dx: number, dy: number) => void {
  const places = useRef(new Map<string, Spot>());
  const dropped = useRef<Drop | null>(null);
  const lastPlayed = useRef<number | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const layer = skyRef.current;
    if (!root || !layer) return;
    const before = places.current;
    const after = measure(root);
    places.current = after;
    const drop = dropped.current;
    if (drop && after.get(drop.key)?.element !== drop.place.element) {
      if (performance.now() < drop.until) before.set(drop.key, drop.place);
      dropped.current = null;
    }
    const played = lastPlayed.current ?? firstEvent(events);
    const fresh = events.filter(({ id }) => id > played).map(({ event }) => event);
    lastPlayed.current = events.at(-1)?.id ?? played;
    const isDeal = fresh.some(({ type }) => type === "deal");
    if ((before.size === 0 && !isDeal) || wantsLessMotion()) return;

    const table = { root, sky: new Sky(layer), before, after };
    const drawAt = playEvents(fresh, table, isMorphing() ? MORPH_MS : 0);
    moveCards(fresh, table, drawAt);
    const wheel = { from: before.get("wheel"), to: after.get("wheel") };
    if (wheel.from && wheel.to) {
      // With the same player it only makes room for a longer text.
      if (wheel.from.element === wheel.to.element) slide(wheel.to.element, wheel.from, wheel.to);
      else rollWheel(root, table.sky, wheel.from, wheel.to);
    }
    const light = { from: before.get("light"), to: after.get("light") };
    if (light.from && light.to) moveLight(root, light.from, light.to);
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
    if (!place) return;
    dropped.current = {
      key: String(card),
      place: { ...place, x: place.x + dx, y: place.y + dy },
      until: performance.now() + SETTLE_MS,
    };
  }, []);
}
