import { REACTIONS, type Reaction } from "../../shared/protocol.ts";
import { useTexts } from "../i18n/index.ts";

const SIGNS: Record<Reaction, string> = {
  splash: "💦",
  clap: "👏",
  laugh: "😂",
  gasp: "😱",
  hurry: "⏳",
  heart: "❤️",
};

export function ReactionBubble({ reaction }: { reaction: Reaction | null }) {
  const t = useTexts();
  if (!reaction) return null;
  return (
    <span className="reaction-bubble" role="img" aria-label={t.reactions[reaction]}>
      {SIGNS[reaction]}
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
          {SIGNS[reaction]}
        </button>
      ))}
    </div>
  );
}
