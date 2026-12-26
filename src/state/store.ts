import { useSyncExternalStore } from "react";
import type { BotLevel } from "../../shared/bot.ts";
import { AVATARS, type Profile } from "../../shared/protocol.ts";

export const LANGUAGES = ["en", "de", "tr"] as const;
export type Language = (typeof LANGUAGES)[number];

/** How somebody played alone the last time. */
export interface SoloChoice {
  rivals: number;
  level: BotLevel;
  stockSize: number;
}

export interface Preferences {
  profile: Profile;
  language: Language;
  theme: "system" | "light" | "dark";
  sound: boolean;
  vibration: boolean;
  /** Ask before a turn ends while the own stockpile card could still be played. */
  warnBeforeEnd: boolean;
  /** Mark and explain the best move where the table allows it. */
  coach: boolean;
  solo: SoloChoice;
}

export interface Stats {
  played: number;
  won: number;
  streak: number;
  bestStreak: number;
  /** The last game counted, so that a reload does not count it twice. */
  lastGame: string | null;
}

/** A value in localStorage that React components can follow. */
function stored<T extends object>(key: string, initial: () => T) {
  const listeners = new Set<() => void>();
  const read = (): T => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      return typeof saved === "object" && saved !== null ? { ...initial(), ...saved } : initial();
    } catch {
      return initial();
    }
  };
  let value = read();
  const set = (change: Partial<T>): void => {
    value = { ...value, ...change };
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private windows can refuse storage: the value then lives as long as the page.
    }
    for (const listener of listeners) listener();
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    get: () => value,
    set,
    use: () => useSyncExternalStore(subscribe, () => value),
  };
}

export const preferences = stored<Preferences>("mississippi.preferences", () => ({
  profile: {
    name: "",
    avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)] ?? "frog",
  },
  language: preferredLanguage(),
  theme: "system",
  sound: true,
  vibration: true,
  warnBeforeEnd: true,
  coach: true,
  solo: { rivals: 1, level: "easy", stockSize: 9 },
}));

/** The first language of the browser that the game speaks. */
function preferredLanguage(): Language {
  const isSpoken = (tag: string): tag is Language => LANGUAGES.some((spoken) => spoken === tag);
  return navigator.languages.map((tag) => tag.slice(0, 2).toLowerCase()).find(isSpoken) ?? "en";
}

export const stats = stored<Stats>("mississippi.stats", () => ({
  played: 0,
  won: 0,
  streak: 0,
  bestStreak: 0,
  lastGame: null,
}));

export function countGame(game: string, isWin: boolean): void {
  const { played, won, streak, bestStreak, lastGame } = stats.get();
  if (lastGame === game) return;
  const nextStreak = isWin ? streak + 1 : 0;
  stats.set({
    played: played + 1,
    won: won + (isWin ? 1 : 0),
    streak: nextStreak,
    bestStreak: Math.max(bestStreak, nextStreak),
    lastGame: game,
  });
}

const identity = stored("mississippi.identity", () => ({
  token: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join(""),
}));

/** The secret that gives a person their seat back. Never shown to other players. */
export function playerToken(): string {
  const { token } = identity.get();
  identity.set({ token });
  return token;
}

export function applyLanguage(language: Language): void {
  document.documentElement.lang = language;
}

export function applyTheme(theme: Preferences["theme"]): void {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}
