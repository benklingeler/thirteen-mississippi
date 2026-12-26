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
const PING_EVERY_MS = 20_000;
const PONG_WITHIN_MS = 8_000;
const REACTION_MS = 2_600;
const RETRY_MS = [300, 1_000, 2_000, 4_000, 8_000];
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

export function useTable(code: string): Connection {
  const [snapshot, setSnapshot] = useState(EMPTY);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let isActive = true;
    let attempts = 0;
    let nextId = 1;
    let retryTimer = 0;
    let pongTimer = 0;
    const update = (change: (before: Snapshot) => Snapshot) => {
      if (isActive) setSnapshot(change);
    };

    const receive = (message: ServerMessage) => {
      if (message.type === "table") {
        const added = message.events.map((event) => ({ id: nextId++, event }));
        update((before) => ({
          ...before,
          status: "open",
          table: message.table,
          receivedAt: performance.now(),
          events: [...before.events, ...added].slice(-EVENTS_KEPT),
        }));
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

    const connect = () => {
      window.clearTimeout(retryTimer);
      const url = new URL(`/api/tables/${code}`, location.href);
      url.protocol = url.protocol.replace("http", "ws");
      const socket = new WebSocket(url);
      socketRef.current = socket;
      socket.addEventListener("open", () => {
        attempts = 0;
        const profile = withName(preferences.get().profile);
        const join: ClientMessage = { type: "join", token: playerToken(), profile };
        socket.send(JSON.stringify(join));
      });
      socket.addEventListener("message", ({ data }) => {
        window.clearTimeout(pongTimer);
        if (data !== PONG) receive(JSON.parse(String(data)));
      });
      socket.addEventListener("close", ({ code: closeCode }) => {
        if (!isActive || socketRef.current !== socket) return;
        socketRef.current = null;
        const final = FINAL_STATUS[closeCode];
        if (final) {
          update((before) => ({
            ...before,
            status: before.status === "removed" ? "removed" : final,
          }));
          return;
        }
        update((before) => ({ ...before, status: before.table ? "lost" : "connecting" }));
        retryTimer = window.setTimeout(connect, RETRY_MS[Math.min(attempts, RETRY_MS.length - 1)]);
        attempts++;
      });
    };

    const ping = () => {
      const socket = socketRef.current;
      if (socket?.readyState !== WebSocket.OPEN) return;
      socket.send(PING);
      window.clearTimeout(pongTimer);
      pongTimer = window.setTimeout(() => {
        // The phone changed networks: this socket will never report its own end.
        if (socketRef.current !== socket) return;
        socketRef.current = null;
        socket.close();
        update((before) => ({ ...before, status: "lost" }));
        connect();
      }, PONG_WITHIN_MS);
    };

    /** Back from another app or tab: check the line at once instead of waiting for the timer. */
    const wake = () => {
      if (document.visibilityState !== "visible") return;
      if (socketRef.current) ping();
      else if (retryTimer) connect();
    };

    connect();
    const pingTimer = window.setInterval(ping, PING_EVERY_MS);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      isActive = false;
      window.clearInterval(pingTimer);
      window.clearTimeout(retryTimer);
      window.clearTimeout(pongTimer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      socketRef.current?.close(1000);
      socketRef.current = null;
    };
  }, [code]);

  const send = useCallback((message: ClientMessage) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(message));
    }
  }, []);

  return { ...snapshot, send };
}
