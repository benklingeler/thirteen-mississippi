import { DurableObject, exports } from "cloudflare:workers";
import { type BotLevel, chooseMove, finishTurn, sightOf } from "../shared/bot.ts";
import {
  applyMove,
  type GameEvent,
  type GameState,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Move,
  startGame,
} from "../shared/engine.ts";
import {
  AVATARS,
  type ChatLine,
  CLOSE_LEFT,
  CLOSE_NOT_FOUND,
  type ClientMessage,
  type Notice,
  type Phase,
  PING,
  PONG,
  PRIVATE_SETTINGS,
  type Profile,
  type SeatView,
  type ServerMessage,
  type TableSettings,
  type TableView,
} from "../shared/protocol.ts";
import { viewFor } from "../shared/view.ts";
import { secureRandom } from "./random.ts";
import { RateLimiter } from "./rate-limiter.ts";
import { parseMessage } from "./validate.ts";

const SECOND = 1_000;
const MINUTE = 60 * SECOND;

const BOT_FIRST_MOVE_MS = { normal: 1_300, slow: 2_200 };
const BOT_NEXT_MOVE_MS = { normal: 850, slow: 2_200 };
/** A move that was on its way when the clock ran out still counts. */
const LATE_MOVE_MS = 700;
const MISSED_TURNS_TO_AUTOPILOT = 2;
const OFFLINE_TO_AUTOPILOT_MS = 45 * SECOND;
const OFFLINE_SEAT_MS = { private: 5 * MINUTE, public: 20 * SECOND };
const EMPTY_TABLE_MS = { private: 120 * MINUTE, public: 10 * MINUTE };
const START_COUNTDOWN_MS = 20 * SECOND;
const FULL_TABLE_COUNTDOWN_MS = 4 * SECOND;
/** The matchmaker forgets tables it has not heard of for three minutes. */
const REPORT_EVERY_MS = 2 * MINUTE;
const MAX_SOCKETS = 24;
const CHAT_LINES_KEPT = 40;

const BOT_NAMES = [
  "Levee Lou",
  "Muddy Marge",
  "Bayou Bea",
  "Delta Dot",
  "Paddle Pete",
  "Skipper Sue",
];

interface Seat extends Profile {
  kind: "human" | "bot";
  /** The secret of the person in this seat, null for bots. */
  token: string | null;
  level: BotLevel;
  offlineSince: number | null;
  autopilot: boolean;
  missedTurns: number;
  wantsRematch: boolean;
  wins: number;
  /** Left during a game: a bot finishes it, the seat is gone in the next one. */
  left: boolean;
}

interface TableState {
  code: string;
  isPublic: boolean;
  phase: Phase;
  settings: TableSettings;
  seats: Seat[];
  hostToken: string | null;
  removedTokens: string[];
  game: GameState | null;
  dealer: number | null;
  chat: ChatLine[];
  chatCount: number;
  turnEndsAt: number | null;
  botMovesAt: number | null;
  startsAt: number | null;
  emptySince: number | null;
  /** What the matchmaker was told last, and when. */
  reported: { players: number | null; at: number } | null;
}

interface Visitor {
  token: string;
  profile: Profile;
}

type Handler<T extends ClientMessage["type"]> = Extract<ClientMessage, { type: T }>;

export class Table extends DurableObject<Env> {
  private table: TableState | null;
  private readonly messageLimits = new RateLimiter(15, 6);
  private readonly chatLimits = new RateLimiter(4, 0.5);

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.table = ctx.storage.kv.get<TableState>("table") ?? null;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  /** False when this code is already in use. */
  async open(
    code: string,
    isPublic: boolean,
    settings: TableSettings = PRIVATE_SETTINGS,
  ): Promise<boolean> {
    if (this.table) return false;
    this.table = {
      code,
      isPublic,
      phase: "lobby",
      settings,
      seats: [],
      hostToken: null,
      removedTokens: [],
      game: null,
      dealer: null,
      chat: [],
      chatCount: 0,
      turnEndsAt: null,
      botMovesAt: null,
      startsAt: null,
      emptySince: Date.now(),
      reported: null,
    };
    await this.save(this.table);
    return true;
  }

  override async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    if (!this.table || this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      // A browser cannot read the status of a refused socket, but it can read a close code.
      server.accept();
      server.close(CLOSE_NOT_FOUND, "not found");
    } else {
      this.ctx.acceptWebSocket(server);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const table = this.table;
    if (!table) return;
    if (!this.messageLimits.allow(socket)) return this.notify(socket, "slow-down");
    const message = parseMessage(raw);
    if (!message) return;
    if (message.type === "join") return this.join(table, socket, message);
    const visitor = visitorOf(socket);
    if (visitor) await this.handle(table, socket, visitor, message);
  }

  override async webSocketClose(socket: WebSocket): Promise<void> {
    await this.disconnected(socket);
  }

  override async webSocketError(socket: WebSocket): Promise<void> {
    await this.disconnected(socket);
  }

  override async alarm(): Promise<void> {
    if (this.table) await this.tick(this.table);
  }

  private async join(
    table: TableState,
    socket: WebSocket,
    { token, profile }: Handler<"join">,
  ): Promise<void> {
    if (table.removedTokens.includes(token)) {
      this.notify(socket, "removed");
      socket.close(CLOSE_LEFT, "removed");
      return;
    }
    socket.serializeAttachment({ token, profile } satisfies Visitor);
    const wasEmpty = table.emptySince !== null;
    table.emptySince = null;
    const seat = seatOf(table, token);
    if (seat) {
      Object.assign(seat, profile, { offlineSince: null, missedTurns: 0 });
      const wasAutopilot = seat.autopilot;
      seat.autopilot = false;
      if (wasAutopilot && isTurnOf(table, seat)) this.startTurnClock(table);
    } else if (table.phase === "lobby") {
      this.sit(table, { token, profile });
    }
    if (wasEmpty) this.startTurnClock(table);
    await this.changed(table);
  }

  private async handle(
    table: TableState,
    socket: WebSocket,
    visitor: Visitor,
    message: ClientMessage,
  ): Promise<void> {
    const seat = seatOf(table, visitor.token);
    const isHost = seat !== undefined && table.hostToken === visitor.token;
    const isBetweenGames = table.phase !== "playing";
    const refuse = () => this.notify(socket, "not-allowed");

    switch (message.type) {
      case "join":
        return;
      case "profile":
        socket.serializeAttachment({ ...visitor, profile: message.profile } satisfies Visitor);
        if (seat) Object.assign(seat, message.profile);
        break;
      case "sit":
        if (seat || !isBetweenGames || !this.sit(table, visitor)) return refuse();
        break;
      case "stand":
        if (!seat || table.phase !== "lobby") return refuse();
        table.seats.splice(table.seats.indexOf(seat), 1);
        break;
      case "settings":
        if (!isHost || !isBetweenGames || table.isPublic) return refuse();
        table.settings = message.settings;
        break;
      case "add-bot":
        if (!isHost || !isBetweenGames || !addBot(table, message.level)) return refuse();
        break;
      case "remove-seat":
        if (!isHost || !isBetweenGames || !this.removeSeat(table, message.seat, visitor.token)) {
          return refuse();
        }
        break;
      case "start":
        if (!isHost || !isBetweenGames || !this.canStart(table)) return refuse();
        return this.begin(table);
      case "lobby":
        if (!isHost || table.phase !== "over") return refuse();
        returnToLobby(table);
        break;
      case "rematch":
        if (!seat || table.phase !== "over") return refuse();
        seat.wantsRematch = true;
        if (this.everybodyWantsRematch(table) && this.canStart(table)) return this.begin(table);
        break;
      case "resume":
        if (!seat?.autopilot) return;
        seat.autopilot = false;
        seat.missedTurns = 0;
        if (isTurnOf(table, seat)) this.startTurnClock(table);
        break;
      case "move":
        return this.move(table, socket, seat, message);
      case "leave":
        if (seat) leaveSeat(table, seat);
        if (seat && isTurnOf(table, seat)) this.startTurnClock(table);
        socket.serializeAttachment(null);
        socket.close(CLOSE_LEFT, "left");
        break;
      case "react":
        if (!seat) return refuse();
        this.send({
          type: "reaction",
          seat: table.seats.indexOf(seat),
          reaction: message.reaction,
        });
        return;
      case "chat":
        // Strangers only get reactions: nobody moderates the text on public tables.
        if (table.isPublic) return refuse();
        if (!this.chatLimits.allow(socket)) return this.notify(socket, "slow-down");
        table.chatCount++;
        table.chat = [
          ...table.chat,
          { id: table.chatCount, ...visitor.profile, text: message.text },
        ].slice(-CHAT_LINES_KEPT);
        break;
    }
    await this.changed(table);
  }

  private async move(
    table: TableState,
    socket: WebSocket,
    seat: Seat | undefined,
    { turn, move }: Handler<"move">,
  ): Promise<void> {
    // A second tap can arrive after the turn has passed. The newer table is already on its way.
    // It is sent again, because the page takes silence for a dead line.
    if (!table.game || !seat || !isTurnOf(table, seat) || turn !== table.game.turnCount) {
      return this.sendTable(table, socket, []);
    }
    seat.missedTurns = 0;
    seat.autopilot = false;
    let events: GameEvent[];
    try {
      events = this.advance(table, table.game, move);
    } catch {
      this.notify(socket, "illegal-move");
      return this.sendTable(table, socket, []);
    }
    await this.changed(table, events);
  }

  /** Applies a move and starts the next clock. */
  private advance(table: TableState, game: GameState, move: Move): GameEvent[] {
    const { state, events } = applyMove(game, move, secureRandom);
    table.game = state;
    if (state.result) {
      table.phase = "over";
      if (state.result.kind === "win") {
        const winner = table.seats[state.result.winner];
        if (winner) winner.wins++;
      }
    }
    this.startTurnClock(table, state.turnCount === game.turnCount);
    return events;
  }

  private startTurnClock(table: TableState, isSameTurn = false): void {
    table.turnEndsAt = null;
    table.botMovesAt = null;
    if (table.phase !== "playing" || !table.game) return;
    const seat = table.seats[table.game.turn];
    if (!seat || seat.kind === "bot" || seat.autopilot) {
      const pace = isSameTurn ? BOT_NEXT_MOVE_MS : BOT_FIRST_MOVE_MS;
      table.botMovesAt = Date.now() + (table.settings.slowBots ? pace.slow : pace.normal);
    } else if (table.settings.turnSeconds > 0) {
      table.turnEndsAt = Date.now() + table.settings.turnSeconds * SECOND;
    }
  }

  private canStart(table: TableState): boolean {
    return stayingSeats(table).length >= MIN_PLAYERS;
  }

  private async begin(table: TableState): Promise<void> {
    const dealerSeat = table.dealer === null ? undefined : table.seats[table.dealer];
    returnToLobby(table);
    const count = table.seats.length;
    const previous = dealerSeat ? table.seats.indexOf(dealerSeat) : -1;
    table.dealer =
      dealerSeat === undefined ? Math.floor(secureRandom() * count) : (previous + 1) % count;
    const { state, events } = startGame(count, table.settings, table.dealer, secureRandom);
    table.game = state;
    table.phase = "playing";
    table.startsAt = null;
    this.startTurnClock(table);
    await this.changed(table, events);
  }

  private sit(table: TableState, { token, profile }: Visitor): boolean {
    if (stayingSeats(table).length >= MAX_PLAYERS || table.seats.length >= MAX_PLAYERS)
      return false;
    table.seats.push({ ...newSeat(profile), kind: "human", token });
    return true;
  }

  private removeSeat(table: TableState, index: number, hostToken: string): boolean {
    const seat = table.seats[index];
    if (!seat || seat.left || seat.token === hostToken) return false;
    if (seat.token) {
      table.removedTokens.push(seat.token);
      for (const socket of this.socketsOf(seat.token)) {
        this.notify(socket, "removed");
        socket.serializeAttachment(null);
        socket.close(CLOSE_LEFT, "removed");
      }
    }
    leaveSeat(table, seat);
    return true;
  }

  private everybodyWantsRematch(table: TableState): boolean {
    return table.seats.every(
      (seat) => seat.kind === "bot" || seat.left || seat.offlineSince !== null || seat.wantsRematch,
    );
  }

  private async disconnected(socket: WebSocket): Promise<void> {
    const visitor = visitorOf(socket);
    const table = this.table;
    if (!visitor || !table) return;
    const others = this.socketsOf(visitor.token).filter((other) => other !== socket);
    if (others.length === 0) {
      const seat = seatOf(table, visitor.token);
      if (seat) seat.offlineSince = Date.now();
    }
    socket.serializeAttachment(null);
    await this.changed(table);
  }

  private async tick(table: TableState): Promise<void> {
    const now = Date.now();
    if (table.emptySince !== null) {
      if (now >= table.emptySince + emptyTableMs(table)) await this.close(table);
      else await this.save(table);
      return;
    }
    let events: GameEvent[] = [];
    this.handleOfflineSeats(table, now);
    if (table.startsAt !== null && now >= table.startsAt) return this.begin(table);
    if (table.game && table.botMovesAt !== null && now >= table.botMovesAt) {
      const level = table.seats[table.game.turn]?.level ?? "medium";
      events = this.advance(
        table,
        table.game,
        chooseMove(sightOf(table.game), level, secureRandom),
      );
    } else if (table.game && table.turnEndsAt !== null && now >= table.turnEndsAt + LATE_MOVE_MS) {
      events = this.endTurnForSleeper(table, table.game);
    }
    await this.changed(table, events);
  }

  private endTurnForSleeper(table: TableState, game: GameState): GameEvent[] {
    const seat = table.seats[game.turn];
    if (seat && ++seat.missedTurns >= MISSED_TURNS_TO_AUTOPILOT) seat.autopilot = true;
    const events: GameEvent[] = [];
    while (table.phase === "playing" && table.game?.turnCount === game.turnCount) {
      events.push(...this.advance(table, table.game, finishTurn(sightOf(table.game))));
    }
    return events;
  }

  private handleOfflineSeats(table: TableState, now: number): void {
    for (const seat of [...table.seats]) {
      if (seat.offlineSince === null || seat.left) continue;
      const offlineFor = now - seat.offlineSince;
      if (table.phase === "playing") {
        if (seat.autopilot || offlineFor < OFFLINE_TO_AUTOPILOT_MS) continue;
        seat.autopilot = true;
        if (isTurnOf(table, seat)) this.startTurnClock(table);
      } else if (offlineFor >= offlineSeatMs(table)) {
        leaveSeat(table, seat);
      }
    }
  }

  /** Brings host, countdown and matchmaker in line with the seats, then stores and sends. */
  private async changed(table: TableState, events: GameEvent[] = []): Promise<void> {
    if (table.emptySince === null && this.visitors().length === 0) table.emptySince = Date.now();
    chooseHost(table);
    updateCountdown(table);
    this.reportToMatchmaker(table);
    await this.save(table);
    for (const socket of this.ctx.getWebSockets()) this.sendTable(table, socket, events);
  }

  private async save(table: TableState): Promise<void> {
    this.ctx.storage.kv.put("table", table);
    const next = nextDeadline(table);
    if (next === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(next);
  }

  private async close(table: TableState): Promise<void> {
    if (table.isPublic) await this.matchmaker().report(table.code, null);
    this.table = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  private matchmaker() {
    return exports.Matchmaker.getByName("matchmaker");
  }

  private reportToMatchmaker(table: TableState): void {
    if (!table.isPublic) return;
    const now = Date.now();
    const isOpen =
      table.phase === "lobby" && table.emptySince === null && table.seats.length < MAX_PLAYERS;
    const players = isOpen ? table.seats.length : null;
    const last = table.reported;
    const isNews = last?.players !== players || last === null;
    if (!isNews && (players === null || now - last.at < REPORT_EVERY_MS)) return;
    table.reported = { players, at: now };
    this.ctx.waitUntil(this.matchmaker().report(table.code, players));
  }

  private visitors(): WebSocket[] {
    return this.ctx.getWebSockets().filter((socket) => visitorOf(socket) !== null);
  }

  private socketsOf(token: string): WebSocket[] {
    return this.ctx.getWebSockets().filter((socket) => visitorOf(socket)?.token === token);
  }

  private notify(socket: WebSocket, notice: Notice): void {
    this.deliver(socket, { type: "notice", notice });
  }

  private send(message: ServerMessage): void {
    for (const socket of this.visitors()) this.deliver(socket, message);
  }

  /** A socket that is just closing refuses to send. That must not reach the other players. */
  private deliver(socket: WebSocket, message: ServerMessage): void {
    try {
      socket.send(JSON.stringify(message));
    } catch {
      // Its close event follows and marks the seat as away.
    }
  }

  private sendTable(table: TableState, socket: WebSocket, events: GameEvent[]): void {
    const visitor = visitorOf(socket);
    if (!visitor) return;
    const view = tableView(table, visitor.token, this.visitors());
    this.deliver(socket, { type: "table", table: view, events });
  }
}

function visitorOf(socket: WebSocket): Visitor | null {
  return (socket.deserializeAttachment() as Visitor | null | undefined) ?? null;
}

function seatOf(table: TableState, token: string): Seat | undefined {
  return table.seats.find((seat) => seat.token === token);
}

function stayingSeats(table: TableState): Seat[] {
  return table.seats.filter((seat) => !seat.left);
}

function isTurnOf(table: TableState, seat: Seat): boolean {
  return table.phase === "playing" && table.seats.indexOf(seat) === table.game?.turn;
}

function newSeat({ name, avatar }: Profile): Omit<Seat, "kind" | "token"> {
  return {
    name,
    avatar,
    level: "medium",
    offlineSince: null,
    autopilot: false,
    missedTurns: 0,
    wantsRematch: false,
    wins: 0,
    left: false,
  };
}

function addBot(table: TableState, level: BotLevel): boolean {
  if (table.seats.length >= MAX_PLAYERS) return false;
  const isFree = (key: "name" | "avatar") => (value: string) =>
    !table.seats.some((seat) => seat[key] === value);
  const names = BOT_NAMES.filter(isFree("name"));
  const avatars = AVATARS.filter(isFree("avatar"));
  const pick = <T>(items: readonly T[]) => items[Math.floor(secureRandom() * items.length)];
  const name = pick(names) ?? "Bot";
  const avatar = pick(avatars) ?? "frog";
  table.seats.push({ ...newSeat({ name, avatar }), kind: "bot", token: null, level });
  return true;
}

/** Outside the lobby the seat number is still in use by the cards, so a bot keeps the seat. */
function leaveSeat(table: TableState, seat: Seat): void {
  if (table.phase === "lobby") {
    table.seats.splice(table.seats.indexOf(seat), 1);
    return;
  }
  Object.assign(seat, { kind: "bot", token: null, left: true, offlineSince: null });
}

function returnToLobby(table: TableState): void {
  table.phase = "lobby";
  table.game = null;
  table.turnEndsAt = null;
  table.botMovesAt = null;
  table.seats = stayingSeats(table);
  for (const seat of table.seats) {
    seat.wantsRematch = false;
    seat.autopilot = false;
    seat.missedTurns = 0;
  }
}

/** The host keeps the role through short interruptions, afterwards the next person takes over. */
function chooseHost(table: TableState): void {
  const people = table.seats.filter((seat) => seat.token !== null);
  const host = people.find((seat) => seat.token === table.hostToken);
  const isAway =
    host?.offlineSince != null && Date.now() - host.offlineSince >= OFFLINE_TO_AUTOPILOT_MS;
  if (host && !isAway) return;
  const next = people.find((seat) => seat.offlineSince === null) ?? host;
  table.hostToken = next?.token ?? null;
}

/** Public tables start by themselves once two players sit down. */
function updateCountdown(table: TableState): void {
  if (!table.isPublic || table.phase !== "lobby" || table.seats.length < MIN_PLAYERS) {
    table.startsAt = null;
    return;
  }
  const isFull = table.seats.length === MAX_PLAYERS;
  const latest = Date.now() + (isFull ? FULL_TABLE_COUNTDOWN_MS : START_COUNTDOWN_MS);
  table.startsAt = Math.min(table.startsAt ?? latest, latest);
}

function offlineSeatMs(table: TableState): number {
  return table.isPublic ? OFFLINE_SEAT_MS.public : OFFLINE_SEAT_MS.private;
}

function emptyTableMs(table: TableState): number {
  return table.isPublic ? EMPTY_TABLE_MS.public : EMPTY_TABLE_MS.private;
}

/** The next moment something happens without anybody sending a message. */
function nextDeadline(table: TableState): number | null {
  // With nobody watching the game stands still until somebody returns or the table expires.
  if (table.emptySince !== null) return table.emptySince + emptyTableMs(table);
  const deadlines = [table.startsAt, table.botMovesAt];
  if (table.turnEndsAt !== null) deadlines.push(table.turnEndsAt + LATE_MOVE_MS);
  if (table.reported?.players != null) deadlines.push(table.reported.at + REPORT_EVERY_MS);
  const isPlaying = table.phase === "playing";
  for (const seat of table.seats) {
    if (seat.offlineSince === null || seat.left || (isPlaying && seat.autopilot)) continue;
    deadlines.push(
      seat.offlineSince + (isPlaying ? OFFLINE_TO_AUTOPILOT_MS : offlineSeatMs(table)),
    );
    const handover = seat.offlineSince + OFFLINE_TO_AUTOPILOT_MS;
    // Once it has passed without anybody to take over, there is nothing to wait for.
    if (seat.token === table.hostToken && handover > Date.now()) deadlines.push(handover);
  }
  const known = deadlines.filter((deadline) => deadline !== null);
  return known.length > 0 ? Math.min(...known) : null;
}

function tableView(table: TableState, token: string, visitors: readonly WebSocket[]): TableView {
  const now = Date.now();
  const seatIndex = table.seats.findIndex((seat) => seat.token === token);
  const hostIndex = table.seats.findIndex(
    (seat) => seat.token !== null && seat.token === table.hostToken,
  );
  const you = seatIndex < 0 ? null : seatIndex;
  const isPlayer = you !== null && table.game !== null && you < table.game.players.length;
  const seated = new Set(table.seats.map((seat) => seat.token));
  const watching = new Set(
    visitors.map((socket) => visitorOf(socket)?.token).filter((id) => id && !seated.has(id)),
  );
  const msLeft = (deadline: number | null) =>
    deadline === null ? null : Math.max(0, deadline - now);
  return {
    code: table.code,
    isPublic: table.isPublic,
    phase: table.phase,
    settings: table.settings,
    seats: table.seats.map(seatView),
    you,
    host: hostIndex < 0 ? null : hostIndex,
    watchers: watching.size,
    game: table.game && viewFor(table.game, isPlayer ? you : null),
    turnMsLeft: msLeft(table.turnEndsAt),
    startMsLeft: msLeft(table.startsAt),
    chat: table.chat,
  };
}

function seatView(seat: Seat): SeatView {
  return {
    kind: seat.kind,
    name: seat.name,
    avatar: seat.avatar,
    level: seat.kind === "bot" && !seat.left ? seat.level : null,
    connected: seat.offlineSince === null,
    autopilot: seat.autopilot || seat.left,
    wantsRematch: seat.wantsRematch,
    wins: seat.wins,
  };
}
