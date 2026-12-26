import { CODE_LENGTH, CODE_LETTERS } from "../shared/protocol.ts";

/** Uniform in [0, 1) from the cryptographic source: nobody can predict the shuffle. */
export function secureRandom(): number {
  const [value = 0] = crypto.getRandomValues(new Uint32Array(1));
  return value / 2 ** 32;
}

export function randomCode(): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_LETTERS[Math.floor(secureRandom() * CODE_LETTERS.length)],
  ).join("");
}
