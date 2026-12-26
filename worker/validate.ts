import { BOT_LEVELS } from "../shared/bot.ts";
import { TOTAL_CARDS } from "../shared/cards.ts";
import {
  AUX_PILES,
  BUILD_PILES,
  type DiscardTarget,
  type Move,
  type Source,
} from "../shared/engine.ts";
import {
  AVATARS,
  CHAT_LENGTH,
  type ClientMessage,
  NAME_LENGTH,
  type Profile,
  REACTIONS,
  STOCK_SIZES,
  type TableSettings,
  TURN_SECONDS,
} from "../shared/protocol.ts";

type Fields = Record<string, unknown>;

const MAX_MESSAGE_LENGTH = 2_000;
const TOKEN = /^[0-9a-f]{32}$/;
// Control and format characters: they could hide or reorder text.
const HIDDEN_CHARACTERS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIndex(value: unknown, count: number): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < count;
}

function oneOf<T>(options: readonly T[], value: unknown): value is T {
  return options.includes(value as T);
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  const text = value.replace(HIDDEN_CHARACTERS, "").replace(/\s+/g, " ").trim();
  return [...text].slice(0, maxLength).join("").trim();
}

function parseProfile(value: unknown): Profile | null {
  if (!isFields(value) || !oneOf(AVATARS, value.avatar)) return null;
  return { name: cleanText(value.name, NAME_LENGTH) || "Guest", avatar: value.avatar };
}

function parseSettings(value: unknown): TableSettings | null {
  if (!isFields(value)) return null;
  const { stockSize, turnSeconds, openStock, emptyDeck, coverLastJoker, coach, slowBots } = value;
  if (!oneOf(STOCK_SIZES, stockSize) || !oneOf(TURN_SECONDS, turnSeconds)) return null;
  if (!oneOf(["borrow", "draw"] as const, emptyDeck)) return null;
  if (typeof openStock !== "boolean" || typeof coverLastJoker !== "boolean") return null;
  if (typeof coach !== "boolean" || typeof slowBots !== "boolean") return null;
  return { stockSize, turnSeconds, openStock, emptyDeck, coverLastJoker, coach, slowBots };
}

function parseSource(value: unknown): Source | null {
  if (!isFields(value)) return null;
  if (value.zone === "hand" && isIndex(value.card, TOTAL_CARDS)) {
    return { zone: "hand", card: value.card };
  }
  if (value.zone === "stock") return { zone: "stock" };
  if (value.zone === "aux" && isIndex(value.pile, AUX_PILES)) {
    return { zone: "aux", pile: value.pile };
  }
  return null;
}

function parseDiscardTarget(value: unknown): DiscardTarget | null {
  const target = parseSource(value);
  return target === null || target.zone === "hand" ? null : target;
}

function parseMove(value: unknown): Move | null {
  if (!isFields(value)) return null;
  if (value.type === "play" && isIndex(value.to, BUILD_PILES)) {
    const from = parseSource(value.from);
    return from && { type: "play", from, to: value.to };
  }
  if (value.type === "discard" && isIndex(value.card, TOTAL_CARDS)) {
    const to = parseDiscardTarget(value.to);
    return to && { type: "discard", card: value.card, to };
  }
  return null;
}

/** Null for anything a real client would not send. */
export function parseMessage(raw: string | ArrayBuffer): ClientMessage | null {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE_LENGTH) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isFields(value)) return null;
  switch (value.type) {
    case "join": {
      const profile = parseProfile(value.profile);
      if (!profile || typeof value.token !== "string" || !TOKEN.test(value.token)) return null;
      return { type: "join", token: value.token, profile };
    }
    case "profile": {
      const profile = parseProfile(value.profile);
      return profile && { type: "profile", profile };
    }
    case "settings": {
      const settings = parseSettings(value.settings);
      return settings && { type: "settings", settings };
    }
    case "add-bot":
      return oneOf(BOT_LEVELS, value.level) ? { type: "add-bot", level: value.level } : null;
    case "remove-seat":
      return isIndex(value.seat, 4) ? { type: "remove-seat", seat: value.seat } : null;
    case "move": {
      const move = parseMove(value.move);
      if (!move || typeof value.turn !== "number") return null;
      return { type: "move", turn: value.turn, move };
    }
    case "react":
      return oneOf(REACTIONS, value.reaction) ? { type: "react", reaction: value.reaction } : null;
    case "chat": {
      const text = cleanText(value.text, CHAT_LENGTH);
      return text ? { type: "chat", text } : null;
    }
    case "sit":
    case "stand":
    case "start":
    case "resume":
    case "rematch":
    case "lobby":
    case "leave":
      return { type: value.type };
    default:
      return null;
  }
}
