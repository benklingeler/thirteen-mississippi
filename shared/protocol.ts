import type { BotLevel } from "./bot.ts";
import { DEFAULT_RULES, type GameEvent, type HouseRules, type Move } from "./engine.ts";
import type { GameView } from "./view.ts";

export const AVATARS = ["frog", "catfish", "turtle", "raccoon", "heron", "gator"] as const;
export type Avatar = (typeof AVATARS)[number];

export const REACTIONS = ["splash", "clap", "laugh", "gasp", "hurry", "heart"] as const;
export type Reaction = (typeof REACTIONS)[number];

export const STOCK_SIZES = [5, 9, 13, 18] as const;
export const TURN_SECONDS = [0, 30, 60, 120] as const;
export const NAME_LENGTH = 16;
export const CHAT_LENGTH = 140;
export const CODE_LENGTH = 5;
/** No vowels and no look-alikes, so a code never spells a word and is easy to read out. */
export const CODE_LETTERS = "BCDFGHJKLMNPQRSTVWXZ";

export interface TableSettings extends HouseRules {
  /** Seconds to think per move, 0 for no limit. */
  turnSeconds: number;
  /** Players may let the coach mark and explain the best move on their own screen. */
  coach: boolean;
  /** Bots leave enough time to follow what they do. */
  slowBots: boolean;
}

export const PRIVATE_SETTINGS: TableSettings = {
  ...DEFAULT_RULES,
  turnSeconds: 0,
  coach: false,
  slowBots: false,
};
export const PUBLIC_SETTINGS: TableSettings = {
  ...PRIVATE_SETTINGS,
  stockSize: 9,
  turnSeconds: 60,
};

export interface Profile {
  name: string;
  avatar: Avatar;
}

export interface SeatView extends Profile {
  kind: "human" | "bot";
  level: BotLevel | null;
  connected: boolean;
  /** The table plays for this person until they are back. */
  autopilot: boolean;
  wantsRematch: boolean;
  wins: number;
}

export interface ChatLine {
  id: number;
  name: string;
  avatar: Avatar;
  text: string;
}

export type Phase = "lobby" | "playing" | "over";

export interface TableView {
  code: string;
  isPublic: boolean;
  phase: Phase;
  settings: TableSettings;
  seats: SeatView[];
  /** Seat numbers, null for somebody who only watches. */
  you: number | null;
  host: number | null;
  watchers: number;
  game: GameView | null;
  /** Milliseconds left, measured when the message was sent, so clocks need not agree. */
  turnMsLeft: number | null;
  startMsLeft: number | null;
  chat: ChatLine[];
}

export type ClientMessage =
  | { type: "join"; token: string; profile: Profile }
  | { type: "profile"; profile: Profile }
  | { type: "sit" }
  | { type: "stand" }
  | { type: "settings"; settings: TableSettings }
  | { type: "add-bot"; level: BotLevel }
  | { type: "remove-seat"; seat: number }
  | { type: "start" }
  | { type: "move"; turn: number; move: Move }
  | { type: "resume" }
  | { type: "rematch" }
  | { type: "lobby" }
  | { type: "leave" }
  | { type: "react"; reaction: Reaction }
  | { type: "chat"; text: string };

export type Notice = "illegal-move" | "not-allowed" | "slow-down" | "removed";

export type ServerMessage =
  | { type: "table"; table: TableView; events: GameEvent[] }
  | { type: "reaction"; seat: number; reaction: Reaction }
  | { type: "notice"; notice: Notice };

/** Close codes of the table socket: the browser must not reconnect after these. */
export const CLOSE_NOT_FOUND = 4404;
export const CLOSE_LEFT = 4410;

export const PING = "ping";
export const PONG = "pong";
