import "@fontsource/gasoek-one/latin-400.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./styles/base.css";
import "./styles/motion.css";
import "./styles/cards.css";
import "./styles/controls.css";
import "./styles/home.css";
import "./styles/lobby.css";
import "./styles/game.css";
import "./styles/reactions.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app.tsx";
import { unlockSound } from "./state/sound.ts";
import { applyLanguage, applyTheme, preferences } from "./state/store.ts";
import { CrashScreen } from "./ui/crash.tsx";

applyTheme(preferences.get().theme);
applyLanguage(preferences.get().language);
window.addEventListener("pointerdown", unlockSound);
window.addEventListener("keydown", unlockSound);

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <CrashScreen>
        <App />
      </CrashScreen>
    </StrictMode>,
  );
}
