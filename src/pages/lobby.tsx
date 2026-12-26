import { useMemo, useState } from "react";
import { renderSVG } from "uqr";
import { BOT_LEVELS } from "../../shared/bot.ts";
import { MAX_PLAYERS, MIN_PLAYERS } from "../../shared/engine.ts";
import {
  type ClientMessage,
  type SeatView,
  STOCK_SIZES,
  type TableSettings,
  type TableView,
  TURN_SECONDS,
} from "../../shared/protocol.ts";
import { Avatar } from "../art/avatar.tsx";
import { Icon } from "../art/icon.tsx";
import { useTexts } from "../i18n/index.ts";
import { tablePath } from "../state/router.ts";
import { useSecondsLeft } from "../state/use-seconds-left.ts";
import { Choice, Switch } from "../ui/controls.tsx";

interface LobbyProps {
  table: TableView;
  receivedAt: number;
  send: (message: ClientMessage) => void;
}

export function Lobby({ table, receivedAt, send }: LobbyProps) {
  const t = useTexts();
  const { seats, you, host, settings } = table;
  const isHost = you !== null && you === host;
  const startsAt = table.startMsLeft === null ? null : receivedAt + table.startMsLeft;
  const seconds = useSecondsLeft(startsAt);
  const canStart = seats.length >= MIN_PLAYERS;
  const freeSeats = Array.from({ length: MAX_PLAYERS - seats.length }, (_, index) => index);

  return (
    <main className={`lobby${table.isPublic ? " is-public" : ""}`}>
      {table.isPublic ? (
        <section className="lobby-invite">
          <h1>{seconds === null ? t.lobby.waitingTitle : t.lobby.startsIn(seconds)}</h1>
          <p>{seconds === null ? t.lobby.waitingText : t.lobby.startsText}</p>
        </section>
      ) : (
        <Invite code={table.code} />
      )}

      <section className="lobby-seats" aria-labelledby="seats-title">
        <h2 id="seats-title">
          {t.lobby.seats}
          {table.watchers > 0 && <small>{t.lobby.watching(table.watchers)}</small>}
        </h2>
        <ul>
          {seats.map((seat, index) => (
            <Seat
              // biome-ignore lint/suspicious/noArrayIndexKey: a seat is its number
              key={index}
              index={index}
              seat={seat}
              isYou={index === you}
              isHost={index === host}
              onRemove={
                isHost && index !== you ? () => send({ type: "remove-seat", seat: index }) : null
              }
            />
          ))}
          {freeSeats.map((index) => (
            <li key={`free-${index}`} className="seat seat-free">
              {isHost && index === 0 ? (
                <span className="seat-actions">
                  <span>{t.lobby.addBot}</span>
                  {BOT_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className="button button-small button-quiet"
                      onClick={() => send({ type: "add-bot", level })}
                    >
                      {t.levels[level]}
                    </button>
                  ))}
                </span>
              ) : (
                <span className="seat-name">{t.lobby.freeSeat}</span>
              )}
              {you === null && index === 0 && (
                <button
                  type="button"
                  className="button button-small"
                  onClick={() => send({ type: "sit" })}
                >
                  {t.lobby.sitDown}
                </button>
              )}
            </li>
          ))}
        </ul>
        {isHost && (canStart || !table.isPublic) ? (
          <button
            type="button"
            className="button button-large lobby-start"
            disabled={!canStart}
            onClick={() => send({ type: "start" })}
          >
            {canStart ? t.lobby.start : t.lobby.needSecond}
          </button>
        ) : (
          !table.isPublic && (
            <p className="lobby-wait">
              {host === null
                ? t.lobby.noHost
                : t.lobby.hostStarts(seats[host]?.name ?? t.game.somebody)}
            </p>
          )
        )}
      </section>

      {!table.isPublic && (
        <TableRules
          settings={settings}
          hasBots={seats.some(({ kind }) => kind === "bot")}
          isEditable={isHost}
          onChange={(change) => send({ type: "settings", settings: { ...settings, ...change } })}
        />
      )}
    </main>
  );
}

function Invite({ code }: { code: string }) {
  const t = useTexts();
  const [isCopied, setIsCopied] = useState(false);
  const link = `${location.origin}${tablePath(code)}`;
  const picture = useMemo(
    () => renderSVG(link, { border: 1, whiteColor: "#ffffff", blackColor: "#14312c" }),
    [link],
  );
  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setIsCopied(true);
    window.setTimeout(() => setIsCopied(false), 2000);
  };
  const share = async () => {
    try {
      await navigator.share({
        title: "Thirteen Mississippi",
        text: t.lobby.shareText,
        url: link,
      });
    } catch {
      // The person closed the share sheet.
    }
  };
  return (
    <section className="lobby-invite">
      <h1>
        <span className="visually-hidden">{t.lobby.table} </span>
        <span className="code">{code}</span>
      </h1>
      <div className="invite-actions">
        <button type="button" className="button" onClick={copy}>
          <span key={String(isCopied)} className="icon-change">
            <Icon name={isCopied ? "check" : "copy"} />
          </span>
          {isCopied ? t.lobby.copied : t.lobby.copy}
        </button>
        {"share" in navigator && (
          <button type="button" className="button button-quiet" onClick={share}>
            <Icon name="share" />
            {t.lobby.share}
          </button>
        )}
      </div>
      <figure className="qr">
        <div
          role="img"
          aria-label={t.lobby.qr}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: drawn here from our own address
          dangerouslySetInnerHTML={{ __html: picture }}
        />
        <figcaption>{t.lobby.scan}</figcaption>
      </figure>
    </section>
  );
}

interface SeatProps {
  index: number;
  seat: SeatView;
  isYou: boolean;
  isHost: boolean;
  onRemove: (() => void) | null;
}

function Seat({ index, seat, isYou, isHost, onRemove }: SeatProps) {
  const t = useTexts();
  const notes = [
    isYou && t.lobby.noteYou,
    isHost && t.lobby.noteHost,
    seat.level && t.lobby.noteBot[seat.level],
    !seat.connected && t.lobby.noteAway,
  ].filter(Boolean);
  return (
    <li className="seat">
      <Avatar name={seat.avatar} seat={isYou ? "me" : index} />
      <span className="seat-name">
        <strong title={seat.name}>{seat.name}</strong>
        {notes.length > 0 && <small>{notes.join(", ")}</small>}
      </span>
      {seat.wins > 0 && <span className="seat-wins">{t.lobby.wins(seat.wins)}</span>}
      {onRemove && (
        <button
          type="button"
          className="icon-button"
          aria-label={t.lobby.remove(seat.name)}
          title={t.lobby.remove(seat.name)}
          onClick={onRemove}
        >
          <Icon name="close" />
        </button>
      )}
    </li>
  );
}

interface TableRulesProps {
  settings: TableSettings;
  hasBots: boolean;
  isEditable: boolean;
  onChange: (change: Partial<TableSettings>) => void;
}

function TableRules({ settings, hasBots, isEditable, onChange }: TableRulesProps) {
  const t = useTexts();
  const disabled = !isEditable;
  return (
    <section className="lobby-rules" aria-labelledby="rules-title">
      <h2 id="rules-title">{t.lobby.rules}</h2>
      <Choice
        label={t.lobby.stock}
        help={t.lobby.stockHelp}
        options={STOCK_SIZES.map((value) => ({ value, label: String(value) }))}
        value={settings.stockSize as (typeof STOCK_SIZES)[number]}
        disabled={disabled}
        onChange={(stockSize) => onChange({ stockSize })}
      />
      <Choice
        label={t.lobby.time}
        help={t.lobby.timeHelp}
        options={TURN_SECONDS.map((value) => ({ value, label: t.lobby.timeLabels[value] ?? "" }))}
        value={settings.turnSeconds as (typeof TURN_SECONDS)[number]}
        disabled={disabled}
        onChange={(turnSeconds) => onChange({ turnSeconds })}
      />
      <Choice
        label={t.lobby.emptyDeck}
        help={t.lobby.emptyDeckHelp}
        options={[
          { value: "borrow", label: t.lobby.borrow },
          { value: "draw", label: t.lobby.draw },
        ]}
        value={settings.emptyDeck}
        disabled={disabled}
        onChange={(emptyDeck) => onChange({ emptyDeck })}
      />
      <Switch
        label={t.lobby.lastJoker}
        help={t.lobby.lastJokerHelp}
        isOn={settings.coverLastJoker}
        disabled={disabled}
        onChange={(coverLastJoker) => onChange({ coverLastJoker })}
      />
      <Switch
        label={t.lobby.openStock}
        help={t.lobby.openStockHelp}
        isOn={settings.openStock}
        disabled={disabled}
        onChange={(openStock) => onChange({ openStock })}
      />
      <Switch
        label={t.lobby.coach}
        help={t.lobby.coachHelp}
        isOn={settings.coach}
        disabled={disabled}
        onChange={(coach) => onChange({ coach })}
      />
      {hasBots && (
        <Switch
          label={t.lobby.slowBots}
          help={t.lobby.slowBotsHelp}
          isOn={settings.slowBots}
          disabled={disabled}
          onChange={(slowBots) => onChange({ slowBots })}
        />
      )}
    </section>
  );
}
