import { AVATARS, NAME_LENGTH } from "../../shared/protocol.ts";
import { Avatar } from "../art/avatar.tsx";
import { useTexts } from "../i18n/index.ts";
import { preferences } from "../state/store.ts";

export function ProfileForm({ asksName = false }: { asksName?: boolean }) {
  const t = useTexts();
  const { profile } = preferences.use();
  return (
    <div className="profile-form">
      <label className="field">
        <span className="field-label">{t.settings.name}</span>
        <input
          className="input"
          value={profile.name}
          maxLength={NAME_LENGTH}
          placeholder={t.settings.namePlaceholder}
          autoComplete="nickname"
          data-autofocus={asksName || undefined}
          onChange={(event) =>
            preferences.set({ profile: { ...profile, name: event.target.value } })
          }
        />
      </label>
      <fieldset className="field">
        <legend>{t.settings.animal}</legend>
        <div className="avatar-choice">
          {AVATARS.map((avatar) => (
            <label key={avatar} title={t.settings.animals[avatar]}>
              <input
                type="radio"
                name="avatar"
                className="visually-hidden"
                checked={profile.avatar === avatar}
                onChange={() => preferences.set({ profile: { ...profile, avatar } })}
              />
              <Avatar name={avatar} />
              <span className="visually-hidden">{t.settings.animals[avatar]}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
