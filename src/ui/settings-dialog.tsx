import { useTexts } from "../i18n/index.ts";
import { morph } from "../state/motion.ts";
import { type Language, type Preferences, preferences, stats } from "../state/store.ts";
import { Choice, Switch } from "./controls.tsx";
import { Dialog } from "./dialog.tsx";
import { ProfileForm } from "./profile-form.tsx";

/** Each language in its own words, so that everybody finds theirs. */
const LANGUAGE_NAMES: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
  { value: "tr", label: "Türkçe" },
];
const THEMES: Preferences["theme"][] = ["system", "light", "dark"];

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const t = useTexts();
  const { language, theme, sound, vibration, warnBeforeEnd } = preferences.use();
  const { played, won, bestStreak } = stats.use();
  return (
    <Dialog title={t.settings.title} onClose={onClose}>
      <ProfileForm />
      <Choice
        label={t.settings.language}
        options={LANGUAGE_NAMES}
        value={language}
        onChange={(value) => morph(() => preferences.set({ language: value }))}
      />
      <Choice
        label={t.settings.colours}
        options={THEMES.map((value) => ({ value, label: t.settings.themes[value] }))}
        value={theme}
        onChange={(value) => morph(() => preferences.set({ theme: value }))}
      />
      <Switch
        label={t.settings.sound}
        isOn={sound}
        onChange={(value) => preferences.set({ sound: value })}
      />
      {"vibrate" in navigator && (
        <Switch
          label={t.settings.vibration}
          isOn={vibration}
          onChange={(value) => preferences.set({ vibration: value })}
        />
      )}
      <Switch
        label={t.settings.warn}
        help={t.settings.warnHelp}
        isOn={warnBeforeEnd}
        onChange={(value) => preferences.set({ warnBeforeEnd: value })}
      />
      {played > 0 && <p className="stats-line">{t.settings.stats(won, played, bestStreak)}</p>}
    </Dialog>
  );
}
