import { useState } from "react";

/** A number that rolls over to the next one. */
export function Counter({ value }: { value: number }) {
  const [shown, setShown] = useState<{ value: number; before: number | null }>({
    value,
    before: null,
  });
  if (shown.value !== value) setShown({ value, before: shown.value });
  const { before } = shown;
  return (
    <span className="counter" data-way={before !== null && value > before ? "up" : "down"}>
      {before !== null && (
        <span key={`before-${before}`} className="counter-before" aria-hidden="true">
          {before}
        </span>
      )}
      <span key={value} className={before === null ? undefined : "counter-now"}>
        {value}
      </span>
    </span>
  );
}
