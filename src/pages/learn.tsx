import { useCallback, useEffect, useState } from "react";
import { applyMove, type GameEvent, type GameState, type Move } from "../../shared/engine.ts";
import { viewFor } from "../../shared/view.ts";
import { Icon } from "../art/icon.tsx";
import { GameTable } from "../game/game-table.tsx";
import type { SeatInfo } from "../game/opponent.tsx";
import { useTexts } from "../i18n/index.ts";
import { ApiError, type ApiProblem } from "../state/api.ts";
import { morph } from "../state/motion.ts";
import { go } from "../state/router.ts";
import { FIRST_TRAINING, playSolo } from "../state/solo.ts";
import { playSound } from "../state/sound.ts";
import { preferences } from "../state/store.ts";
import type { TableEvent } from "../state/use-table.ts";
import { CardRain } from "../ui/card-rain.tsx";
import { Letters } from "../ui/letters.tsx";
import { TopBar } from "../ui/top-bar.tsx";
import { isHintedMove, LESSON_HINTS, LESSON_START, rivalMoves } from "./lesson-script.ts";

const RIVAL_DELAY_MS = 1_400;

interface Lesson {
  state: GameState;
  events: TableEvent[];
  step: number;
  isNudged: boolean;
}

const DEAL: GameEvent[] = [
  { type: "deal", dealer: LESSON_START.dealer },
  ...LESSON_START.players.map(({ hand }, player) => ({
    type: "draw" as const,
    player,
    count: hand.length,
  })),
];
const START: Lesson = {
  state: LESSON_START,
  events: DEAL.map((event, index) => ({ id: index + 1, event })),
  step: 0,
  isNudged: false,
};

function withMove(lesson: Lesson, move: Move): Lesson {
  const { state, events } = applyMove(lesson.state, move, Math.random);
  const firstId = (lesson.events.at(-1)?.id ?? 0) + 1;
  const added = events.map((event, index) => ({ id: firstId + index, event }));
  return { ...lesson, state, events: [...lesson.events, ...added], isNudged: false };
}

export function LearnPage() {
  const t = useTexts();
  const { profile } = preferences.use();
  const [lesson, setLesson] = useState(START);
  const [round, setRound] = useState(0);
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const { state, events, step, isNudged } = lesson;
  const isRivalTurn = state.turn === 1 && !state.result;

  const seats: SeatInfo[] = [
    { ...profile, name: profile.name || t.common.you, connected: true, autopilot: false },
    { name: "Levee Lou", avatar: "gator", connected: true, autopilot: false },
  ];

  const move = useCallback(
    (next: Move) =>
      setLesson((before) => {
        const wanted = LESSON_HINTS[before.step];
        if (!wanted || !isHintedMove(wanted, next)) return { ...before, isNudged: true };
        return { ...withMove(before, next), step: before.step + 1 };
      }),
    [],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: each move of the rival starts the next
  useEffect(() => {
    if (!isRivalTurn) return;
    const timer = window.setTimeout(() => {
      setLesson((before) => {
        const hasPlayed = before.state.idleTurns === 0;
        const next = rivalMoves(before.state)[hasPlayed ? 1 : 0];
        return next ? withMove(before, next) : before;
      });
    }, RIVAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isRivalTurn, state]);

  const isDone = state.result !== null;
  useEffect(() => {
    if (isDone) playSound("win");
  }, [isDone]);

  const train = async () => {
    try {
      await playSolo(FIRST_TRAINING, true);
    } catch (error) {
      setProblem(error instanceof ApiError ? error.problem : "failed");
    }
  };

  const restart = () =>
    morph(() => {
      setLesson(START);
      setRound((before) => before + 1);
    });

  const count = LESSON_HINTS.length;
  return (
    <div className="table-page is-playing">
      <TopBar
        title={
          <span className="table-title">
            {isDone ? t.learn.done : t.learn.step(Math.min(step + 1, count), count)}
          </span>
        }
      >
        {!isDone && (
          <button
            type="button"
            className="icon-button"
            aria-label={t.learn.skip}
            title={t.learn.skip}
            onClick={() => go("/")}
          >
            <Icon name="leave" />
          </button>
        )}
      </TopBar>
      <GameTable
        key={round}
        view={viewFor(state, 0)}
        seats={seats}
        events={events}
        endsAt={null}
        isLocked={isDone}
        isCoached
        hint={isRivalTurn || isDone ? null : (LESSON_HINTS[step] ?? null)}
        message={isRivalTurn ? undefined : isNudged ? t.learn.nudge : t.learn.steps[step]}
        onMove={move}
      />
      {isDone && <CardRain />}
      {isDone && (
        <section className="result" aria-label={t.result.label} role="status">
          <h2>
            <Letters text={t.learn.doneTitle} />
          </h2>
          <p>{t.learn.doneText}</p>
          {problem && <p className="form-error">{t.errors[problem]}</p>}
          <div className="result-actions">
            <button type="button" className="button button-large" onClick={train}>
              {t.learn.training}
            </button>
            <button
              type="button"
              className="button button-large button-quiet"
              onClick={() => go("/rules")}
            >
              {t.learn.rules}
            </button>
            <button type="button" className="button button-large button-quiet" onClick={restart}>
              {t.learn.again}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
