import { type ReactNode, useId, useLayoutEffect, useRef } from "react";
import { Icon } from "../art/icon.tsx";
import { useTexts } from "../i18n/index.ts";
import { wantsLessMotion } from "../state/motion.ts";

interface ChoiceProps<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  help?: ReactNode;
  disabled?: boolean;
}

/** Lets the mark of the chosen option slide over from the one before. */
function useSlidingThumb(value: string | number) {
  const ref = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLElement | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: it moves when the value changes
  useLayoutEffect(() => {
    const from = before.current;
    const to = ref.current?.querySelector<HTMLElement>("input:checked + span") ?? null;
    before.current = to;
    if (!from || !to || from === to || wantsLessMotion()) return;
    to.animate(
      {
        left: [`${from.offsetLeft - to.offsetLeft}px`, "0px"],
        top: [`${from.offsetTop - to.offsetTop}px`, "0px"],
        width: [`${from.offsetWidth}px`, `${to.offsetWidth}px`],
        height: [`${from.offsetHeight}px`, `${to.offsetHeight}px`],
      },
      { pseudoElement: "::before", duration: 320, easing: "cubic-bezier(0.3, 1.35, 0.5, 1)" },
    );
  }, [value]);
  return ref;
}

export function Choice<T extends string | number>(props: ChoiceProps<T>) {
  const { label, options, value, onChange, help, disabled = false } = props;
  const name = useId();
  const optionsRef = useSlidingThumb(value);
  return (
    <fieldset className="field" disabled={disabled}>
      <legend>
        {label}
        {help && <Help topic={label}>{help}</Help>}
      </legend>
      <div className="choice" ref={optionsRef}>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              className="visually-hidden"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface SwitchProps {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  help?: ReactNode;
  disabled?: boolean;
}

export function Switch({ label, isOn, onChange, help, disabled = false }: SwitchProps) {
  const id = useId();
  return (
    <div className="field field-switch">
      <span className="field-label">
        <label htmlFor={id}>{label}</label>
        {help && <Help topic={label}>{help}</Help>}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="switch"
        checked={isOn}
        aria-checked={isOn}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}

export function Help({ topic, children }: { topic: string; children: ReactNode }) {
  const t = useTexts();
  const id = useId();
  return (
    <>
      <button
        type="button"
        className="help"
        popoverTarget={id}
        style={{ anchorName: `--${CSS.escape(id)}` } as React.CSSProperties}
        aria-label={t.common.about(topic)}
      >
        <Icon name="help" />
      </button>
      <span
        id={id}
        popover="auto"
        className="popover"
        style={{ positionAnchor: `--${CSS.escape(id)}` } as React.CSSProperties}
      >
        {children}
      </span>
    </>
  );
}
