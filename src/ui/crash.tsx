import { Component, Fragment, type ReactNode } from "react";
import { currentTexts } from "../i18n/index.ts";

interface CrashState {
  hasFailed: boolean;
  /** Counts the fresh starts. */
  round: number;
}

const FRESH_STARTS = 4;
const WITHIN_MS = 10_000;

/**
 * Starts the page again when it fails, because the server keeps the seat and the cards. Only a
 * page that fails again and again shows a message.
 */
export class CrashScreen extends Component<{ children: ReactNode }, CrashState> {
  override state: CrashState = { hasFailed: false, round: 0 };
  private failures: number[] = [];

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override componentDidCatch() {
    const now = performance.now();
    this.failures = [...this.failures.filter((time) => now - time < WITHIN_MS), now];
    if (this.failures.length > FRESH_STARTS) return;
    this.setState(({ round }) => ({ hasFailed: false, round: round + 1 }));
  }

  override render() {
    if (!this.state.hasFailed) {
      return <Fragment key={this.state.round}>{this.props.children}</Fragment>;
    }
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
