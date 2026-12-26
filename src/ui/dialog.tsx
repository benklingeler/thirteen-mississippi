import { type ReactNode, useEffect, useRef } from "react";
import { Icon } from "../art/icon.tsx";
import { useTexts } from "../i18n/index.ts";
import { settled } from "../state/motion.ts";

interface DialogProps {
  title: string;
  /** Runs once the dialog has gone. */
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Dialog({ title, onClose, children, className = "" }: DialogProps) {
  const t = useTexts();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Without this the browser picks the close button.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, []);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes a modal dialog
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-label={title}
      onClose={() => {
        if (ref.current) void settled(ref.current).then(onClose);
      }}
      onClick={(event) => {
        if (event.target === ref.current) ref.current?.close();
      }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label={t.common.close}
            onClick={() => ref.current?.close()}
          >
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
