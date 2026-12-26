import { type Language, preferences } from "../state/store.ts";
import { de } from "./de.ts";
import { en, type Texts } from "./en.ts";
import { tr } from "./tr.ts";

const TEXTS: Record<Language, Texts> = { en, de, tr };

/** All texts of the interface in the language of this person. */
export function useTexts(): Texts {
  return TEXTS[preferences.use().language];
}

export function currentTexts(): Texts {
  return TEXTS[preferences.get().language];
}
