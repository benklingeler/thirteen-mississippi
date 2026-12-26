import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { rankOf } from "../../shared/cards.ts";
import type { Move } from "../../shared/engine.ts";
import { CHAT_LENGTH, type ChatLine, type TableView } from "../../shared/protocol.ts";
import { Avatar } from "../art/avatar.tsx";
import { Icon } from "../art/icon.tsx";
import { Water } from "../art/river.tsx";
import { Wheel } from "../art/wheel.tsx";
import { CoachText, hintOf, useAdvice } from "../game/coach.tsx";
import { GameTable } from "../game/game-table.tsx";
import { useTexts } from "../i18n/index.ts";
import { closeDialogs } from "../state/motion.ts";
import { go } from "../state/router.ts";
import { carryOut, soloPlanFor } from "../state/solo.ts";
import { playSound } from "../state/sound.ts";
import { countGame, preferences } from "../state/store.ts";
import { useTable, withName } from "../state/use-table.ts";
import { Card } from "../ui/card.tsx";
import { CardRain } from "../ui/card-rain.tsx";
import { Dialog } from "../ui/dialog.tsx";
import { ReactionPicker } from "../ui/reactions.tsx";
import { TopBar } from "../ui/top-bar.tsx";
import { NameDialog } from "./home.tsx";
import { Lobby } from "./lobby.tsx";
import { Result } from "./result.tsx";

export function TablePage({ code }: { code: string }) {
  const t = useTexts();
  const { profile } = preferences.use();
  const [hasName, setHasName] = useState(
    () => profile.name.trim() !== "" || soloPlanFor(code) !== null,
  );
  if (!hasName) {
    return (
      <NameDialog
        action={t.table.sitDown}
        onDone={() => setHasName(true)}
        onClose={() => setHasName(true)}
      />
    );
  }
  return <ConnectedTable key={code} code={code} />;
}

const DEALING_MS = 5_000;
/** Most gaps end sooner, and a move made in them is sent again. Nobody has to know. */
const SHORT_GAP_MS = 1_500;

type Panel = "chat" | "react" | "leave" | "stock";

function isSoloTable({ isPublic, seats, watchers }: TableView): boolean {
  const people = seats.filter(({ kind }) => kind === "human").length;
  return !isPublic && people === 1 && watchers === 0;
}

function ConnectedTable({ code }: { code: string }) {
  const t = useTexts();
  const { status, table, receivedAt, events, reactions, notice, send } = useTable(code);
  const { profile, coach } = preferences.use();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [readChat, setReadChat] = useState<number | null>(null);
  const [isDealing, setIsDealing] = useState(() => soloPlanFor(code)?.isDealt === false);
  const lastChat = table?.chat.at(-1)?.id ?? 0;
  const turnCount = table?.game?.turnCount ?? 0;

  useEffect(() => {
    if (!table) return;
    const plan = soloPlanFor(code);
    const isHost = table.you !== null && table.you === table.host;
    if (plan && !plan.isDealt && table.phase === "lobby" && isHost) {
      carryOut(plan, send);
    } else if (table.phase !== "lobby") {
      setIsDealing(false);
    }
  }, [table, code, send]);

  // If the cards do not come, the lobby is the place to try again.
  useEffect(() => {
    const timer = window.setTimeout(() => setIsDealing(false), DEALING_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const isJoined = table !== null;
  const sentProfile = useRef(profile);
  useEffect(() => {
    if (!isJoined || sentProfile.current === profile) return;
    const timer = window.setTimeout(() => {
      sentProfile.current = profile;
      send({ type: "profile", profile: withName(profile) });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [profile, isJoined, send]);

  // Lines from before the visit count as read.
  useEffect(() => {
    if (isJoined && (panel === "chat" || readChat === null)) setReadChat(lastChat);
  }, [isJoined, panel, lastChat, readChat]);

  const result = table?.phase === "over" ? table.game?.result : undefined;
  const you = table?.you ?? null;
  const wasPlaying = useRef(false);
  useEffect(() => {
    if (!table) return;
    if (result && wasPlaying.current && you !== null) {
      const isWin = result.kind === "win" && result.winner === you;
      countGame(`${code}-${table.game?.dealer}-${turnCount}`, isWin);
      playSound(isWin ? "win" : "lose");
    }
    wasPlaying.current = table.phase === "playing";
  }, [table, result, you, code, turnCount]);

  const move = useCallback(
    (next: Move) => send({ type: "move", turn: turnCount, move: next }),
    [send, turnCount],
  );
  const reactionOf = useCallback(
    (seat: number) => reactions.findLast((shown) => shown.seat === seat)?.reaction ?? null,
    [reactions],
  );
  const leave = () => go("/", { before: () => send({ type: "leave" }) });

  const [isOffline, setIsOffline] = useState(false);
  useEffect(() => {
    if (status !== "lost") return setIsOffline(false);
    const timer = window.setTimeout(() => setIsOffline(true), SHORT_GAP_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  const isAutopilot =
    you !== null && table?.phase === "playing" && table.seats[you]?.autopilot === true;
  const isCoached = coach && table?.settings.coach === true && !isAutopilot;
  const advice = useAdvice(table?.game ?? null, isCoached);

  if (status === "missing") {
    return <Message title={t.table.goneTitle}>{t.table.goneText}</Message>;
  }
  if (status === "left") return <Message title={t.table.leftTitle}>{t.table.leftText}</Message>;
  if (status === "removed") {
    return <Message title={t.table.removedTitle}>{t.table.removedText}</Message>;
  }
  if (!table || (isDealing && table.phase === "lobby")) return <Loading />;

  const isInGame = table.phase !== "lobby" && table.game !== null;
  const isSeated = you !== null;
  const isSolo = isInGame && isSoloTable(table);
  const unread = readChat !== null && lastChat > readChat;
  const togglePanel = (next: Panel) => setPanel((current) => (current === next ? null : next));
  const notices = notice && t.table.notices[notice.notice];
  const title = table.isPublic
    ? t.table.open
    : isSolo
      ? isCoached
        ? t.table.training
        : t.table.solo
      : table.code;

  return (
    <div className={`table-page${isInGame ? " is-playing" : ""}`}>
      <TopBar
        onLogo={() => (isSeated && table.phase === "playing" ? setPanel("leave") : leave())}
        title={
          isInGame ? (
            <span className="table-title">
              {title}
              {!isSeated && <small>{t.table.watching}</small>}
            </span>
          ) : undefined
        }
      >
        {isInGame && isSeated && table.settings.coach && (
          <button
            type="button"
            className="icon-button"
            aria-label={coach ? t.table.coachOff : t.table.coachOn}
            title={coach ? t.table.coachOff : t.table.coachOn}
            aria-pressed={coach}
            onClick={() => preferences.set({ coach: !coach })}
          >
            <Icon name="coach" />
          </button>
        )}
        {isInGame && isSeated && !isSolo && (
          <span className="react-anchor">
            <button
              type="button"
              className="icon-button"
              aria-label={t.table.react}
              title={t.table.react}
              aria-expanded={panel === "react"}
              onClick={() => togglePanel("react")}
            >
              <Icon name="react" />
            </button>
            {panel === "react" && (
              <ReactionPicker
                onPick={(reaction) => {
                  send({ type: "react", reaction });
                  setPanel(null);
                }}
              />
            )}
          </span>
        )}
        {!table.isPublic && !isSolo && (
          <button
            type="button"
            className="icon-button"
            aria-label={unread ? t.table.unread : t.table.chat}
            title={t.table.chat}
            onClick={() => togglePanel("chat")}
          >
            <Icon name="chat" />
            {unread && <span className="unread" />}
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          aria-label={t.table.leave}
          title={t.table.leave}
          onClick={() => setPanel("leave")}
        >
          <Icon name="leave" />
        </button>
      </TopBar>

      {isOffline && (
        <p className="offline" role="status">
          <Wheel className="spinner" />
          <span>{t.table.lost}</span>
        </p>
      )}
      {isAutopilot && status === "open" && (
        <p className="banner">
          <span>{t.table.autopilot}</span>
          <button
            type="button"
            className="button button-small"
            onClick={() => send({ type: "resume" })}
          >
            {t.table.resume}
          </button>
        </p>
      )}
      {notices && (
        <p key={notice.id} className="toast" role="status">
          {notices}
        </p>
      )}

      {isInGame && table.game ? (
        <GameTable
          view={table.game}
          seats={table.seats}
          events={events}
          endsAt={table.turnMsLeft === null ? null : receivedAt + table.turnMsLeft}
          isLocked={isOffline || isAutopilot}
          isCoached={isCoached && isSeated}
          hint={advice && hintOf(advice.move)}
          message={advice && <CoachText view={table.game} seats={table.seats} advice={advice} />}
          reactionOf={reactionOf}
          onMove={move}
          onInspect={() => setPanel("stock")}
        />
      ) : (
        <Lobby table={table} receivedAt={receivedAt} send={send} />
      )}
      {result?.kind === "win" && result.winner === you && <CardRain />}
      {result && <Result table={table} send={send} onLeave={leave} />}

      {panel === "chat" && (
        <ChatDialog
          lines={table.chat}
          onSend={(text) => send({ type: "chat", text })}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === "stock" && table.game?.own?.stock && (
        <Dialog title={t.table.stockTitle} onClose={() => setPanel(null)}>
          <p>{t.table.stockText}</p>
          <ol className="stock-list">
            {[...table.game.own.stock].reverse().map((card) => (
              <li key={card} aria-label={t.rankName(rankOf(card))}>
                <Card card={card} />
              </li>
            ))}
          </ol>
        </Dialog>
      )}
      {panel === "leave" && (
        <Dialog title={t.table.leaveTitle} onClose={() => setPanel(null)}>
          <p>
            {isSolo
              ? t.table.leaveSolo
              : isSeated && table.phase === "playing"
                ? t.table.leavePlaying
                : t.table.leaveText}
          </p>
          <div className="dialog-actions">
            <button type="button" className="button button-danger" onClick={leave}>
              {t.table.leaveYes}
            </button>
            <button type="button" className="button button-quiet" onClick={closeDialogs}>
              {t.table.leaveNo}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

interface ChatDialogProps {
  lines: ChatLine[];
  onSend: (text: string) => void;
  onClose: () => void;
}

function ChatDialog({ lines, onSend, onClose }: ChatDialogProps) {
  const t = useTexts();
  const [text, setText] = useState("");
  const endRef = useRef<HTMLLIElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: every new line scrolls into view
  useEffect(() => {
    // New browsers answer with a promise, which an effect must not return.
    void endRef.current?.scrollIntoView({ block: "end" });
  }, [lines.length]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };
  return (
    <Dialog title={t.table.chatTitle} onClose={onClose} className="dialog-side">
      {lines.length === 0 ? (
        <p className="chat-empty">{t.table.chatEmpty}</p>
      ) : (
        <ul className="chat">
          {lines.map((line) => (
            <li key={line.id}>
              <Avatar name={line.avatar} />
              <span>
                <strong>{line.name}</strong> {line.text}
              </span>
            </li>
          ))}
          <li ref={endRef} aria-hidden="true" />
        </ul>
      )}
      <form className="chat-form" onSubmit={submit}>
        <input
          className="input"
          value={text}
          maxLength={CHAT_LENGTH}
          placeholder={t.table.chatPlaceholder}
          aria-label={t.table.chatLabel}
          autoComplete="off"
          data-autofocus
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button" disabled={!text.trim()}>
          {t.table.send}
        </button>
      </form>
    </Dialog>
  );
}

export function Message({ title, children }: { title: string; children: ReactNode }) {
  const t = useTexts();
  return (
    <div className="message-page">
      <TopBar />
      <main>
        <h1>{title}</h1>
        <p>{children}</p>
        <button type="button" className="button button-large" onClick={() => go("/")}>
          {t.common.back}
        </button>
      </main>
    </div>
  );
}

function Loading() {
  const t = useTexts();
  return (
    <div className="loading-page">
      <TopBar />
      <main role="status">
        <div className="river">
          <Water />
          <Wheel className="spinner spinner-large" />
        </div>
        <p>{t.table.loading}</p>
      </main>
    </div>
  );
}
