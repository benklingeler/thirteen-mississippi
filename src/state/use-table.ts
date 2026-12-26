import { useCallback, useEffect, useRef, useState } from "react";
import type { GameEvent } from "../../shared/engine.ts";
import {
  CLOSE_LEFT,
  CLOSE_NOT_FOUND,
  type ClientMessage,
  type Notice,
  PING,
  PONG,
  type Profile,
  type Reaction,
  type ServerMessage,
  type TableView,
} from "../../shared/protocol.ts";
import { currentTexts } from "../i18n/index.ts";
import { inOrder, morph } from "./motion.ts";
import { soloPlanFor } from "./solo.ts";
import { playerToken, preferences } from "./store.ts";

export type ConnectionStatus = "connecting" | "open" | "lost" | "missing" | "left" | "removed";

export interface TableEvent {
  id: number;
  event: GameEvent;
}

export interface ShownReaction {
  id: number;
  seat: number;
  reaction: Reaction;
}

/** The profile as the others see it. */
export function withName(profile: Profile): Profile {
  return { ...profile, name: profile.name.trim() || currentTexts().common.guest };
}

export interface Connection {
  status: ConnectionStatus;
  table: TableView | null;
  /** On the clock of `performance.now()`. */
  receivedAt: number;
  events: TableEvent[];
  reactions: ShownReaction[];
  notice: { id: number; notice: Notice } | null;
  send: (message: ClientMessage) => void;
}

type Snapshot = Omit<Connection, "send">;

const EVENTS_KEPT = 80;
const PING_EVERY_MS = 15_000;
const ANSWER_WITHIN_MS = 4_000;
/** A phone between two networks can leave an attempt hanging for minutes. */
const CONNECT_WITHIN_MS = 6_000;
export const REACTION_MS = 2_600;
const RETRY_MS = [200, 600, 1_500, 3_000, 5_000];
/** Codes after which another try cannot help. */
const FINAL_STATUS: Record<number, ConnectionStatus> = {
  [CLOSE_NOT_FOUND]: "missing",
  [CLOSE_LEFT]: "left",
};

const EMPTY: Snapshot = {
  status: "connecting",
  table: null,
  receivedAt: 0,
  events: [],
  reactions: [],
  notice: null,
};

/** What a move changes for the person who makes it. The same before and after: it never arrived. */
function ownCards({ game }: TableView): string {
  return JSON.stringify([game?.turnCount, game?.own, game?.own && game.players[game.own.player]]);
}

/** From loading to the lobby, from there to the game and back. The result lies over the game. */
function isNewScene(code: string, before: TableView | null, after: TableView): boolean {
  // Somebody who plays alone never sees the lobby that the cards are dealt from.
  if (after.phase === "lobby" && soloPlanFor(code)?.isDealt === false) return false;
  return before === null || (before.phase !== after.phase && after.phase !== "over");
}

/** Holds the line to one table and mends it by itself for as long as the page is open. */
class TableLine {
  private socket: WebSocket | null = null;
  private attempts = 0;
  private isClosed = false;
  private retryTimer = 0;
  private answerTimer = 0;
  private readonly pingTimer: number;
  private table: TableView | null = null;
  private unanswered: { message: ClientMessage; cards: string } | null = null;
  /** Written while the line was down. */
  private readonly waiting: ClientMessage[] = [];
  private readonly code: string;
  private readonly onMessage: (message: ServerMessage) => void;
  private readonly onStatus: (status: ConnectionStatus) => void;

  constructor(
    code: string,
    onMessage: (message: ServerMessage) => void,
    onStatus: (status: ConnectionStatus) => void,
  ) {
    this.code = code;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.pingTimer = window.setInterval(this.check, PING_EVERY_MS);
    document.addEventListener("visibilitychange", this.wake);
    window.addEventListener("online", this.wake);
    window.addEventListener("pageshow", this.wake);
    this.connect();
  }

  send(message: ClientMessage): void {
    if (message.type === "move" && this.table) {
      this.unanswered = { message, cards: ownCards(this.table) };
    }
    if (this.socket?.readyState !== WebSocket.OPEN) {
      if (message.type !== "move" && message.type !== "react") this.waiting.push(message);
      return;
    }
    this.socket.send(JSON.stringify(message));
    if (message.type === "move") this.expectAnswer();
  }

  close(): void {
    this.isClosed = true;
    window.clearInterval(this.pingTimer);
    window.clearTimeout(this.retryTimer);
    window.clearTimeout(this.answerTimer);
    document.removeEventListener("visibilitychange", this.wake);
    window.removeEventListener("online", this.wake);
    window.removeEventListener("pageshow", this.wake);
    this.socket?.close(1000);
    this.socket = null;
  }

  private connect(): void {
    window.clearTimeout(this.retryTimer);
    const url = new URL(`/api/tables/${this.code}`, location.href);
    url.protocol = url.protocol.replace("http", "ws");
    const socket = new WebSocket(url);
    this.socket = socket;
    this.expectAnswer(CONNECT_WITHIN_MS);
    socket.addEventListener("open", () => {
      if (this.socket !== socket) return;
      const profile = withName(preferences.get().profile);
      const join: ClientMessage = { type: "join", token: playerToken(), profile };
      socket.send(JSON.stringify(join));
    });
    socket.addEventListener("message", ({ data }) => {
      if (this.socket !== socket) return;
      window.clearTimeout(this.answerTimer);
      if (data !== PONG) this.receive(JSON.parse(String(data)));
    });
    socket.addEventListener("close", ({ code }) => {
      if (this.socket !== socket) return;
      const final = FINAL_STATUS[code];
      if (final) {
        this.close();
        this.onStatus(final);
      } else {
        this.reconnect();
      }
    });
  }

  private receive(message: ServerMessage): void {
    this.onMessage(message);
    if (message.type !== "table") return;
    const isBack = this.attempts > 0;
    this.attempts = 0;
    this.table = message.table;
    const { unanswered } = this;
    this.unanswered = null;
    if (isBack && unanswered && ownCards(message.table) === unanswered.cards) {
      this.send(unanswered.message);
    }
    for (const waiting of this.waiting.splice(0)) this.send(waiting);
  }

  private reconnect(): void {
    // The old socket may still believe it is alive, so it is left behind before it is closed.
    const old = this.socket;
    this.socket = null;
    old?.close();
    window.clearTimeout(this.answerTimer);
    if (this.isClosed) return;
    this.onStatus("lost");
    const wait = RETRY_MS[Math.min(this.attempts, RETRY_MS.length - 1)];
    this.attempts++;
    window.clearTimeout(this.retryTimer);
    this.retryTimer = window.setTimeout(() => this.connect(), wait);
  }

  private expectAnswer(within = ANSWER_WITHIN_MS): void {
    window.clearTimeout(this.answerTimer);
    this.answerTimer = window.setTimeout(() => this.reconnect(), within);
  }

  private readonly check = (): void => {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    this.socket.send(PING);
    this.expectAnswer();
  };

  /** Back from another app or network: try at once instead of waiting for a timer. */
  private readonly wake = (): void => {
    if (this.isClosed || document.visibilityState !== "visible") return;
    if (this.socket) this.check();
    else this.connect();
  };
}

export function useTable(code: string): Connection {
  const [snapshot, setSnapshot] = useState(EMPTY);
  const lineRef = useRef<TableLine | null>(null);

  useEffect(() => {
    let isActive = true;
    let nextId = 1;
    let shown: TableView | null = null;
    const update = (change: (before: Snapshot) => Snapshot, show = inOrder) =>
      show(() => {
        if (isActive) setSnapshot(change);
      });

    const receive = (message: ServerMessage) => {
      if (message.type === "table") {
        const added = message.events.map((event) => ({ id: nextId++, event }));
        const receivedAt = performance.now();
        const isMorph = isNewScene(code, shown, message.table);
        shown = message.table;
        update(
          (before) => ({
            ...before,
            status: "open",
            table: message.table,
            receivedAt,
            events: [...before.events, ...added].slice(-EVENTS_KEPT),
          }),
          isMorph ? morph : inOrder,
        );
      } else if (message.type === "notice") {
        const id = nextId++;
        update((before) => ({
          ...before,
          status: message.notice === "removed" ? "removed" : before.status,
          notice: { id, notice: message.notice },
        }));
      } else {
        const shown = { id: nextId++, seat: message.seat, reaction: message.reaction };
        update((before) => ({ ...before, reactions: [...before.reactions, shown] }));
        window.setTimeout(() => {
          update((before) => ({
            ...before,
            reactions: before.reactions.filter(({ id }) => id !== shown.id),
          }));
        }, REACTION_MS);
      }
    };

    const line = new TableLine(code, receive, (status) =>
      update(
        (before) => {
          if (before.status === "removed") return before;
          return { ...before, status: status === "lost" && !before.table ? "connecting" : status };
        },
        status === "lost" ? inOrder : morph,
      ),
    );
    lineRef.current = line;
    return () => {
      isActive = false;
      line.close();
      lineRef.current = null;
    };
  }, [code]);

  const send = useCallback((message: ClientMessage) => lineRef.current?.send(message), []);

  return { ...snapshot, send };
}
