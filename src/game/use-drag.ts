import { type PointerEvent as ReactPointerEvent, useCallback, useRef } from "react";
import { EASING, wantsLessMotion } from "./flights.ts";

interface DragHandlers<T> {
  onStart: (source: T) => void;
  /** `place` names the pile under the finger. True when the card was accepted there. */
  onDrop: (source: T, place: string | null, dx: number, dy: number) => boolean;
}

const START_DISTANCE = 7;
/** The accepted card waits here for the answer of the server. */
const SETTLE_MS = 500;

/** Drags the card inside the pressed element with mouse, finger or pen. */
export function useDrag<T>({ onStart, onDrop }: DragHandlers<T>) {
  const wasDragged = useRef(false);

  const startDrag = useCallback(
    (press: ReactPointerEvent<HTMLElement>, source: T) => {
      wasDragged.current = false;
      const element = press.currentTarget.querySelector<HTMLElement>("[data-card]");
      if (press.button !== 0 || !element) return;
      const { pointerId, clientX, clientY } = press;
      let isDragging = false;
      let dx = 0;
      let dy = 0;

      const release = () => {
        element.classList.remove("is-dragged");
        element.style.translate = "";
        if (!isDragging || wantsLessMotion()) return;
        element.animate(
          [
            { translate: `${dx}px ${dy}px`, rotate: "3deg" },
            { translate: "0 0", rotate: "0deg" },
          ],
          { duration: 260, easing: EASING },
        );
      };
      const stop = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", drop);
        window.removeEventListener("pointercancel", cancel);
      };
      const move = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        dx = event.clientX - clientX;
        dy = event.clientY - clientY;
        if (!isDragging && Math.hypot(dx, dy) >= START_DISTANCE) {
          isDragging = true;
          wasDragged.current = true;
          element.classList.add("is-dragged");
          onStart(source);
        }
        if (isDragging) element.style.translate = `${dx}px ${dy}px`;
      };
      const drop = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        stop();
        if (!isDragging) return;
        const target = document.elementFromPoint(event.clientX, event.clientY);
        const place = target?.closest<HTMLElement>("[data-drop]")?.dataset.drop ?? null;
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
