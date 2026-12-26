import { REACTIONS, type Reaction } from "../../shared/protocol.ts";
import { ReactionArt } from "../art/reaction-art.tsx";
import { useTexts } from "../i18n/index.ts";

export function ReactionBubble({ reaction }: { reaction: Reaction | null }) {
  const t = useTexts();
  if (!reaction) return null;
  return (
    <span key={reaction} className="reaction-bubble" role="img" aria-label={t.reactions[reaction]}>
      <ReactionArt name={reaction} />
    </span>
  );
}

export function ReactionPicker({ onPick }: { onPick: (reaction: Reaction) => void }) {
  const t = useTexts();
  return (
    <div className="reaction-picker">
      {REACTIONS.map((reaction) => (
        <button
          key={reaction}
          type="button"
          aria-label={t.reactions[reaction]}
          title={t.reactions[reaction]}
          onClick={() => onPick(reaction)}
        >
          <ReactionArt name={reaction} />
        </button>
      ))}
    </div>
  );
}
