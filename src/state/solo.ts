import type { BotLevel } from "../../shared/bot.ts";
import { type ClientMessage, PRIVATE_SETTINGS } from "../../shared/protocol.ts";
import { openPrivateTable } from "./api.ts";
import { go, tablePath } from "./router.ts";
import { preferences, type SoloChoice } from "./store.ts";

const KEY = "mississippi.solo";

interface SoloPlan extends SoloChoice {
  code: string;
  isTraining: boolean;
  isDealt: boolean;
}

export const FIRST_TRAINING: SoloChoice = { rivals: 1, level: "easy", stockSize: 5 };

/** Opens a table whose first visit deals at once, without a stop in the lobby. */
export async function playSolo(choice: SoloChoice, isTraining: boolean): Promise<void> {
  const code = await openPrivateTable();
  save({ ...choice, code, isTraining, isDealt: false });
  preferences.set({ coach: isTraining });
  await go(tablePath(code));
}

function save(plan: SoloPlan): void {
  sessionStorage.setItem(KEY, JSON.stringify(plan));
}

/** The plan of a table that was opened to play alone, also after the cards are dealt. */
export function soloPlanFor(code: string): SoloPlan | null {
  const plan: SoloPlan | null = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  return plan?.code === code ? plan : null;
}

export function carryOut(plan: SoloPlan, send: (message: ClientMessage) => void): void {
  const { stockSize, rivals, level, isTraining } = plan;
  save({ ...plan, isDealt: true });
  send({
    type: "settings",
    settings: { ...PRIVATE_SETTINGS, stockSize, coach: true, slowBots: isTraining },
  });
  const bot: { type: "add-bot"; level: BotLevel } = { type: "add-bot", level };
  for (let i = 0; i < rivals; i++) send(bot);
  send({ type: "start" });
}
