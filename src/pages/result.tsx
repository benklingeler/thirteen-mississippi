import type { ClientMessage, TableView } from "../../shared/protocol.ts";
import { Avatar } from "../art/avatar.tsx";
import { useTexts } from "../i18n/index.ts";
import { Letters } from "../ui/letters.tsx";

interface ResultProps {
  table: TableView;
  send: (message: ClientMessage) => void;
  onLeave: () => void;
}

/** Lies over the lower part of the table, so the final piles stay visible. */
export function Result({ table, send, onLeave }: ResultProps) {
  const t = useTexts();
  const { game, seats, you, host } = table;
  const result = game?.result;
  if (!result || !game) return null;
  const winner = result.kind === "win" ? result.winner : null;
  const title =
    winner === null
      ? t.result.draw
      : winner === you
        ? t.result.youWin
        : t.result.wins(seats[winner]?.name ?? t.game.somebody);
  const order = game.players
    .map(({ stockCount }, player) => ({ player, stockCount }))
    .sort((a, b) => a.stockCount - b.stockCount);
  const hasVoted = you !== null && seats[you]?.wantsRematch === true;
  const missing = seats.filter(
    (seat) => seat.kind === "human" && seat.connected && !seat.wantsRematch,
  );
  return (
    <section className="result" aria-label={t.result.label} role="status">
      <h2>
        <Letters text={title} />
      </h2>
      {winner === null && <p>{t.result.drawText}</p>}
      <ol>
        {order.map(({ player, stockCount }) => {
          const seat = seats[player];
          if (!seat) return null;
          return (
            <li key={player} className={player === winner ? "is-winner" : undefined}>
              <Avatar name={seat.avatar} />
              <span className="result-name">
                <strong title={seat.name}>{seat.name}</strong>
                <small>{stockCount === 0 ? t.result.allPlayed : t.result.left(stockCount)}</small>
              </span>
              <span className="result-wins">{t.lobby.wins(seat.wins)}</span>
            </li>
          );
        })}
      </ol>
      <div className="result-actions">
        {you !== null && (
          <button
            type="button"
            className="button button-large"
            disabled={hasVoted}
            onClick={() => send({ type: "rematch" })}
          >
            {hasVoted ? t.result.waitingFor(missing.map(({ name }) => name)) : t.result.again}
          </button>
        )}
        {you !== null && you === host && (
          <button
            type="button"
            className="button button-large button-quiet"
            onClick={() => send({ type: "lobby" })}
          >
            {t.result.change}
          </button>
        )}
        <button type="button" className="button button-large button-quiet" onClick={onLeave}>
          {t.result.leave}
        </button>
      </div>
    </section>
  );
}
