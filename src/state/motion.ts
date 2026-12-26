import { flushSync } from "react-dom";

type Change = () => void;

/** As long as `--morph` in motion.css. */
export const MORPH_MS = 420;

/** Changes that go into the next picture, null while none is waiting. */
let waiting: Change[] | null = null;
let isRunning = false;
let last: Promise<unknown> = Promise.resolve();

export function wantsLessMotion(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** True while one page turns into the next, also for the first render of the new one. */
export function isMorphing(): boolean {
  return isRunning;
}

async function run(changes: Change[]): Promise<void> {
  const transition = document.startViewTransition(() => {
    waiting = null;
    isRunning = true;
    flushSync(() => {
      for (const change of changes) change();
    });
  });
  // A browser may skip the movement, for example in a hidden tab. The change still happens.
  transition.ready.catch(() => {});
  try {
    await transition.finished;
  } finally {
    isRunning = false;
  }
}

/**
 * Lets the page turn into its next state instead of jumping there. Parts with the same
 * `view-transition-name` in motion.css travel from their old place to the new one. A change that
 * comes while another one still moves waits for it.
 */
export function morph(change: Change): void {
  if (waiting) {
    waiting.push(change);
    return;
  }
  if (!("startViewTransition" in document) || document.hidden || wantsLessMotion()) {
    change();
    return;
  }
  const changes = [change];
  waiting = changes;
  // Marks the first visit as over, so the letters of the name rise only once.
  document.documentElement.dataset.moved = "";
  last = last.then(() => run(changes)).catch((error) => console.error(error));
}

/** For changes that need no movement, but must not overtake one that waits for its turn. */
export function inOrder(change: Change): void {
  if (waiting) waiting.push(change);
  else change();
}

/** Closes what lies on top of the page, because it would cover the parts that travel. */
export async function closeDialogs(): Promise<void> {
  const dialogs = [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")];
  for (const dialog of dialogs) dialog.close();
  await Promise.all(dialogs.map(settled));
}

/** Resolves when an element has finished its own transitions. */
export async function settled(element: Element): Promise<void> {
  await Promise.allSettled(element.getAnimations().map(({ finished }) => finished));
}
