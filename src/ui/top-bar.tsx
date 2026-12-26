import { type ReactNode, useState } from "react";
import { Icon } from "../art/icon.tsx";
import { Wheel } from "../art/wheel.tsx";
import { useTexts } from "../i18n/index.ts";
import { go } from "../state/router.ts";
import { RulesDialog } from "./rules-text.tsx";
import { SettingsDialog } from "./settings-dialog.tsx";

interface TopBarProps {
  /** Shown next to the mark, or the name of the game when there is nothing else to say. */
  title?: ReactNode;
  isHome?: boolean;
  onLogo?: () => void;
  children?: ReactNode;
}

export function TopBar({ title, isHome = false, onLogo = () => go("/"), children }: TopBarProps) {
  const t = useTexts();
  const [dialog, setDialog] = useState<"rules" | "settings" | null>(null);
  const close = () => setDialog(null);
  return (
    <header className="top-bar">
      {!isHome && (
        <button type="button" className="logo" onClick={onLogo} aria-label={t.topBar.home}>
          <Wheel />
          {!title && <span className="logo-name">Thirteen Mississippi</span>}
        </button>
      )}
      {title}
      <div className="top-bar-actions">
        {children}
        <button
          type="button"
          className="icon-button"
          aria-label={t.topBar.rules}
          title={t.topBar.rules}
          onClick={() => setDialog("rules")}
        >
          <Icon name="rules" />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={t.topBar.settings}
          title={t.topBar.settings}
          onClick={() => setDialog("settings")}
        >
          <Icon name="settings" />
        </button>
      </div>
      {dialog === "rules" && <RulesDialog onClose={close} />}
      {dialog === "settings" && <SettingsDialog onClose={close} />}
    </header>
  );
}
