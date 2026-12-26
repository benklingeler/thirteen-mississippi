import { Component, type ReactNode } from "react";
import { currentTexts } from "../i18n/index.ts";

/** Shows a way back when the page itself fails. The server keeps the seat and the cards. */
export class CrashScreen extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override render() {
    if (!this.state.hasFailed) return this.props.children;
    const t = currentTexts().crash;
    return (
      <div className="message-page">
        <main>
          <h1>{t.title}</h1>
          <p>{t.text}</p>
          <button
            type="button"
            className="button button-large"
            onClick={() => window.location.reload()}
          >
            {t.reload}
          </button>
        </main>
      </div>
    );
  }
}
