import { type FormEvent, useRef, useState } from "react";
import { CODE_LENGTH } from "../../shared/protocol.ts";
import { Avatar } from "../art/avatar.tsx";
import { Water } from "../art/river.tsx";
import { useTexts } from "../i18n/index.ts";
import { ApiError, findPublicTable, openPrivateTable } from "../state/api.ts";
import { closeDialogs } from "../state/motion.ts";
import { go, readCode, tablePath } from "../state/router.ts";
import { FIRST_TRAINING, playSolo } from "../state/solo.ts";
import { preferences } from "../state/store.ts";
import { Card } from "../ui/card.tsx";
import { Dialog } from "../ui/dialog.tsx";
import { Letters } from "../ui/letters.tsx";
import { ProfileForm } from "../ui/profile-form.tsx";
import { SoloDialog } from "../ui/solo-dialog.tsx";
import { TopBar } from "../ui/top-bar.tsx";

const RANKS = Array.from({ length: 13 }, (_, index) => index);
/** A different picture on each card of the row. */
const rowCard = (index: number) => (index % 4) * 13 + index;

type Start = "quick" | "friends" | "training";

export function HomePage() {
  const t = useTexts();
  const { profile } = preferences.use();
  const [busy, setBusy] = useState<Start | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  /** What to do once the person has a name. */
  const [pending, setPending] = useState<(() => void) | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSoloOpen, setIsSoloOpen] = useState(false);

  const withName = (action: () => void) => {
    if (preferences.get().profile.name.trim()) action();
    else setPending(() => action);
  };

  const start = async (kind: Start, open: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try {
      await open();
    } catch (problem) {
      setError(t.errors[problem instanceof ApiError ? problem.problem : "failed"]);
      setBusy(null);
    }
  };
  const playWithFriends = () =>
    start("friends", async () => go(tablePath(await openPrivateTable())));
  const playWithAnybody = () => start("quick", async () => go(tablePath(await findPublicTable())));
  const train = () => start("training", () => playSolo(FIRST_TRAINING, true));

  const join = (event: FormEvent) => {
    event.preventDefault();
    const table = readCode(code);
    if (table) withName(() => go(tablePath(table)));
    else setError(t.home.badCode(CODE_LENGTH));
  };

  return (
    <div className="home">
      <TopBar
        isHome
        title={
          <button type="button" className="me" onClick={() => setIsEditing(true)}>
            <Avatar name={profile.avatar} seat="me" />
            <span>{profile.name || t.home.chooseName}</span>
          </button>
        }
      />
      <main>
        <h1 className="wordmark">
          <Letters text="Thirteen Mississippi" />
        </h1>
        <div className="river home-river">
          <Water />
          <div className="home-cards" aria-hidden="true">
            {RANKS.map((index) => (
              <span key={index} style={{ "--i": index } as React.CSSProperties}>
                <Card card={rowCard(index)} />
              </span>
            ))}
          </div>
        </div>
        <div className="home-start">
          <div className="home-about">
            <p className="home-intro">{t.home.intro}</p>
            <p className="home-learn">
              {t.home.firstTime}{" "}
              <a
                href="/learn"
                onClick={(event) => {
                  event.preventDefault();
                  go("/learn");
                }}
              >
                {t.home.lesson}
              </a>{" "}
              {t.home.or}{" "}
              <button
                type="button"
                className="text-button"
                disabled={busy !== null}
                onClick={train}
              >
                {t.home.training}
              </button>
              .
            </p>
          </div>
          <div className="home-play">
            <div className="home-actions">
              <button
                type="button"
                className="button button-large"
                disabled={busy !== null}
                onClick={() => withName(playWithFriends)}
              >
                {busy === "friends" ? t.home.opening : t.home.friends}
              </button>
              <button
                type="button"
                className="button button-large button-quiet"
                disabled={busy !== null}
                onClick={() => setIsSoloOpen(true)}
              >
                {t.home.solo}
              </button>
              <button
                type="button"
                className="button button-large button-quiet"
                disabled={busy !== null}
                onClick={() => withName(playWithAnybody)}
              >
                {busy === "quick" ? t.home.searching : t.home.quick}
              </button>
            </div>
            <form className="home-join" onSubmit={join}>
              <label htmlFor="code">{t.home.gotCode}</label>
              <input
                id="code"
                className="input input-code"
                value={code}
                placeholder="BRDGS"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  setCode(event.target.value);
                  setError(null);
                }}
              />
              <button type="submit" className="button button-quiet">
                {t.home.join}
              </button>
            </form>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      </main>
      {isSoloOpen && <SoloDialog onClose={() => setIsSoloOpen(false)} />}
      {(pending || isEditing) && (
        <NameDialog
          onClose={() => {
            setPending(null);
            setIsEditing(false);
          }}
          onDone={() => {
            const next = pending;
            setPending(null);
            setIsEditing(false);
            next?.();
          }}
          action={pending ? t.home.continue : t.home.done}
        />
      )}
    </div>
  );
}

interface NameDialogProps {
  action: string;
  onDone: () => void;
  onClose: () => void;
}

export function NameDialog({ action, onDone, onClose }: NameDialogProps) {
  const t = useTexts();
  const { profile } = preferences.use();
  const isDone = useRef(false);
  return (
    <Dialog title={t.home.whoPlays} onClose={() => (isDone.current ? onDone() : onClose())}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          isDone.current = true;
          void closeDialogs();
        }}
      >
        <ProfileForm asksName />
        <button type="submit" className="button" disabled={!profile.name.trim()}>
          {action}
        </button>
      </form>
    </Dialog>
  );
}
