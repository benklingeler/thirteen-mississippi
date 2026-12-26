import { useSyncExternalStore } from "react";
import { CODE_LENGTH, CODE_LETTERS } from "../../shared/protocol.ts";

export type Route =
  | { page: "home" }
  | { page: "learn" }
  | { page: "rules" }
  | { page: "table"; code: string }
  | { page: "missing" };

const CODE = new RegExp(`^[${CODE_LETTERS}]{${CODE_LENGTH}}$`);

/** What somebody typed or pasted as a code: also a whole invite link. Null when it is none. */
export function readCode(text: string): string | null {
  const code = (text.trim().split("/").at(-1) ?? "").toUpperCase();
  return CODE.test(code) ? code : null;
}

export function tablePath(code: string): string {
  return `/t/${code}`;
}

function routeOf(path: string): Route {
  if (path === "/") return { page: "home" };
  if (path === "/learn") return { page: "learn" };
  if (path === "/rules") return { page: "rules" };
  const code = path.startsWith("/t/") ? readCode(path) : null;
  return code ? { page: "table", code } : { page: "missing" };
}

const listeners = new Set<() => void>();
const announce = () => {
  for (const listener of listeners) listener();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

export function useRoute(): Route {
  return routeOf(useSyncExternalStore(subscribe, () => location.pathname));
}

export function go(path: string, { replace = false } = {}): void {
  if (replace) history.replaceState(null, "", path);
  else history.pushState(null, "", path);
  window.scrollTo(0, 0);
  announce();
}
