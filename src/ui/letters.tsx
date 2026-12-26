import type { CSSProperties } from "react";

/** Characters as people count them, so that an emoji in a name stays in one piece. */
const segmenter = new Intl.Segmenter();
const lettersOf = (word: string) =>
  Array.from(segmenter.segment(word), ({ index, segment }) => ({ index, segment }));

/** A text whose letters can move one after the other. Screen readers get it in one piece. */
export function Letters({ text }: { text: string }) {
  const words = [...text.matchAll(/\S+/g)];
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {words.map(({ 0: word, index: start }) => (
          <span key={start} className="word">
            {lettersOf(word).map(({ index, segment }) => (
              <span
                key={index}
                className="letter"
                style={{ "--i": start + index } as CSSProperties}
              >
                {segment}
              </span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}
