import { type FormEvent, useState } from "react";
import { BOT_LEVELS } from "../../shared/bot.ts";
import { STOCK_SIZES } from "../../shared/protocol.ts";
import { useTexts } from "../i18n/index.ts";
import { ApiError, type ApiProblem } from "../state/api.ts";
import { playSolo } from "../state/solo.ts";
import { preferences } from "../state/store.ts";
import { Choice, Switch } from "./controls.tsx";
import { Dialog } from "./dialog.tsx";

const RIVALS = [1, 2, 3].map((value) => ({ value, label: String(value) }));
const STOCKS = STOCK_SIZES.map((value) => ({ value: value as number, label: String(value) }));

export function SoloDialog({ onClose }: { onClose: () => void }) {
  const t = useTexts();
  const { solo, coach } = preferences.use();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const change = (next: Partial<typeof solo>) => preferences.set({ solo: { ...solo, ...next } });

  const start = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    setProblem(null);
    try {
      await playSolo(solo, coach);
    } catch (error) {
      setProblem(error instanceof ApiError ? error.problem : "failed");
      setIsBusy(false);
    }
  };

  return (
    <Dialog title={t.solo.title} onClose={onClose}>
      <form onSubmit={start}>
        <Choice
          label={t.solo.rivals}
          options={RIVALS}
          value={solo.rivals}
          onChange={(rivals) => change({ rivals })}
        />
        <Choice
          label={t.solo.level}
          help={t.solo.levelHelp}
          options={BOT_LEVELS.map((value) => ({ value, label: t.levels[value] }))}
          value={solo.level}
          onChange={(level) => change({ level })}
        />
        <Choice
          label={t.solo.stock}
          help={t.lobby.stockHelp}
          options={STOCKS}
          value={solo.stockSize}
          onChange={(stockSize) => change({ stockSize })}
        />
        <Switch
          label={t.solo.coach}
          help={t.solo.coachHelp}
          isOn={coach}
          onChange={(isOn) => preferences.set({ coach: isOn })}
        />
        {problem && (
          <p className="form-error" role="alert">
            {t.errors[problem]}
          </p>
        )}
        <button type="submit" className="button button-large" disabled={isBusy}>
          {isBusy ? t.home.opening : t.solo.start}
        </button>
      </form>
    </Dialog>
  );
}
