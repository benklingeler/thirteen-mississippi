import { type PointerEvent as ReactPointerEvent, useCallback, useRef } from "react";
import { wantsLessMotion } from "../state/motion.ts";

interface DragHandlers<T> {
  onStart: (source: T) => void;
  /** `place` names the pile under the finger. True when the card was accepted there. */
  onDrop: (source: T, place: string | null, dx: number, dy: number) => boolean;
}

const START_DISTANCE = 7;
/** The accepted card waits here for the answer of the server. */
export const SETTLE_MS = 500;
/** How far a card swings behind the finger, in degrees. */
const MOST_SWING = 16;
const SWING_REST_MS = 70;

function pileAt({ clientX, clientY }: PointerEvent): HTMLElement | null {
  const target = document.elementFromPoint(clientX, clientY);
  return target?.closest<HTMLElement>("[data-drop]") ?? null;
}

/** Drags the card inside the pressed element with mouse, finger or pen. */
export function useDrag<T>({ onStart, onDrop }: DragHandlers<T>) {
  const wasDragged = useRef(false);

  const startDrag = useCallback(
    (press: ReactPointerEvent<HTMLElement>, source: T) => {
      wasDragged.current = false;
      const cards = press.currentTarget.querySelectorAll<HTMLElement>("[data-card]");
      const element = cards[cards.length - 1];
      if (press.button !== 0 || !element) return;
      const { pointerId, clientX, clientY } = press;
      let isDragging = false;
      let dx = 0;
      let dy = 0;
      let swing = 0;
      let restTimer = 0;
      let over: HTMLElement | null = null;

      const hover = (pile: HTMLElement | null) => {
        if (pile === over) return;
        over?.removeAttribute("data-over");
        pile?.setAttribute("data-over", "");
        over = pile;
      };
      const release = () => {
        element.classList.remove("is-dragged");
        element.style.translate = "";
        element.style.rotate = "";
        if (!isDragging || wantsLessMotion()) return;
        element.animate(
          [
            { translate: `${dx}px ${dy}px`, rotate: `${swing}deg`, scale: 1.06 },
            { translate: "0 0", rotate: "0deg", scale: 1 },
          ],
          { duration: 380, easing: "cubic-bezier(0.3, 1.25, 0.4, 1)" },
        );
      };
      const stop = () => {
        hover(null);
        window.clearTimeout(restTimer);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", drop);
        window.removeEventListener("pointercancel", cancel);
      };
      const turnTo = (angle: number) => {
        swing = Math.max(-MOST_SWING, Math.min(MOST_SWING, angle));
        element.style.rotate = `${swing}deg`;
      };
      const move = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        const step = event.clientX - clientX - dx;
        dx = event.clientX - clientX;
        dy = event.clientY - clientY;
        if (!isDragging && Math.hypot(dx, dy) >= START_DISTANCE) {
          isDragging = true;
          wasDragged.current = true;
          element.classList.add("is-dragged");
          onStart(source);
        }
        if (!isDragging) return;
        element.style.translate = `${dx}px ${dy}px`;
        hover(pileAt(event));
        if (wantsLessMotion()) return;
        turnTo(swing * 0.75 + step * 0.5);
        window.clearTimeout(restTimer);
        restTimer = window.setTimeout(() => turnTo(0), SWING_REST_MS);
      };
      const drop = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        stop();
        if (!isDragging) return;
        const place = pileAt(event)?.dataset.drop ?? null;
        if (onDrop(source, place, dx, dy)) window.setTimeout(release, SETTLE_MS);
        else release();
      };
      const cancel = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        stop();
        release();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", drop);
      window.addEventListener("pointercancel", cancel);
    },
    [onStart, onDrop],
  );

  /** A drag that ends over its own pile also counts as a click: this tells them apart. */
  const isClick = useCallback(() => {
    const click = !wasDragged.current;
    wasDragged.current = false;
    return click;
  }, []);

  return { startDrag, isClick };
}
