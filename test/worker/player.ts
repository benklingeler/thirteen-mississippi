import { exports } from "cloudflare:workers";
import { expect, vi } from "vitest";
import type { GameEvent } from "../../shared/engine.ts";
import type { ClientMessage, ServerMessage, TableView } from "../../shared/protocol.ts";

const HOST = "https://game.test";

/** Every call comes from a new address unless one is given, so the rate limits stay apart. */
export function api(
  path: string,
  { method = "POST", headers = { Origin: HOST } }: { method?: string; headers?: HeadersInit } = {},
  address: string = crypto.randomUUID(),
): Promise<Response> {
  const request = new Request(`${HOST}${path}`, { method, headers });
  request.headers.set("CF-Connecting-IP", address);
  return exports.default.fetch(request);
}

export async function newTable(path = "/api/tables"): Promise<string> {
  const response = await api(path);
  expect(response.status).toBe(201);
  return (await response.json<{ code: string }>()).code;
}

/** A person at the table, talking to the real socket. */
export class Player {
  readonly token: string;
  readonly name: string;
  table: TableView | null = null;
  events: GameEvent[] = [];
  notices: string[] = [];
  reactions: string[] = [];
  closeCode: number | null = null;
  private socket: WebSocket | null = null;

  constructor(name: string) {
    this.name = name;
    this.token = crypto.randomUUID().replaceAll("-", "");
  }

  async connect(code: string): Promise<this> {
    const response = await api(`/api/tables/${code}`, {
      method: "GET",
      headers: { Origin: HOST, Upgrade: "websocket" },
    });
    const socket = response.webSocket;
    if (!socket) throw new Error(`No socket: ${response.status}`);
    socket.accept();
    socket.addEventListener("message", ({ data }) => this.receive(JSON.parse(String(data))));
    socket.addEventListener("close", ({ code: closeCode }) => {
      this.closeCode = closeCode;
    });
    this.socket = socket;
    this.send({ type: "join", token: this.token, profile: { name: this.name, avatar: "frog" } });
    return this;
  }

  send(message: ClientMessage): void {
    this.sendRaw(JSON.stringify(message));
  }

  sendRaw(text: string): void {
    this.socket?.send(text);
  }

  disconnect(): void {
    this.socket?.close(1000);
  }

  async sees(check: (table: TableView) => boolean): Promise<TableView> {
    return vi.waitFor(() => {
      if (!this.table || !check(this.table)) {
        throw new Error(`${this.name} still sees ${JSON.stringify(this.table)?.slice(0, 400)}`);
      }
      return this.table;
    });
  }

  private receive(message: ServerMessage): void {
    if (message.type === "table") {
      this.table = message.table;
      this.events.push(...message.events);
    } else if (message.type === "notice") {
      this.notices.push(message.notice);
    } else {
      this.reactions.push(`${message.seat}:${message.reaction}`);
    }
  }
}
