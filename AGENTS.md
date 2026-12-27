# Thirteen Mississippi

A card game for 2 to 4 players in the browser: a React app and a Cloudflare Worker in one package. It is live at <https://thirteen-mississippi.benklingeler.workers.dev>.

## Commands

| Command             | Does                                                                                |
| ------------------- | ----------------------------------------------------------------------------------- |
| `scripts/setup.sh`  | Installs the packages and turns on the Git hooks                                    |
| `deno task dev`     | Starts app and Worker at the address it prints. A private window is a second player |
| `deno task test`    | Runs all tests. One alone: `deno task test test/rules/engine.test.ts`               |
| `deno task check`   | Linter, document check, types, tests and build. Has to pass before a commit         |
| `deno task format`  | Fixes format and simple lint errors                                                 |
| `deno task release` | Prepares a release on a branch, see [RUNBOOK.md](RUNBOOK.md)                        |

## Structure

- `shared`: rules, bots and the messages between browser and server. Pure functions without browser or Worker APIs, because both sides and the training mode use them.
- `worker`: the server. `Table` is one Durable Object for each table, `Matchmaker` a single one that knows the open public tables.
- `src`: the React app. All texts are in `src/i18n`, all colors in `src/styles/base.css`.
- `test/rules` runs in Deno, `test/worker` in the Workers runtime with real sockets.

## Rules

- The server decides. A browser sends a move, never a new state, and `shared/view.ts` removes every card that a player may not see.
- Everything that arrives over a socket goes through `worker/validate.ts`. A new message needs a parser there.
- A new text goes into `src/i18n/en.ts` first, which defines the type, then into `de.ts` and `tr.ts`.
- Colors come from the variables in `src/styles/base.css`, for light and dark in one line. [BRAND.md](BRAND.md) has the rules.
- Commits follow Conventional Commits, because changelog and version come from them.
- Never edit by hand: released parts of `CHANGELOG.md`, the version in `package.json`, `deno.lock`, `src/fonts/gasoek-one-turkish.woff2` and the PNG files in `public`.
- A change to what is stored or logged about players also changes [DATA.md](DATA.md).

## Traps

- The packages are in `deno.json`, not in `package.json`, because Dependabot updates only the first one together with `deno.lock`. `package.json` holds the name and the version.
- `vite.config.ts` imports `lightningcss` before everything else. Without that line, the build fails under Deno.
- The Vite plugin reads `cloudflare.config.ts` and refuses a `wrangler.jsonc`. Use the `cf` tool, not Wrangler.
- `Table` stores its state as one value and may find one written by the version before. A new field needs a default for tables that are already open.
- A closing socket throws on `send`. Send through `deliver` in `worker/table.ts`, or the other players miss the message.
- Nothing runs between messages. Whatever has to happen later needs an entry in `nextDeadline` in `worker/table.ts`, which sets the alarm.
- A page changes through `morph` in `src/state/motion.ts`. Each `view-transition-name` in `src/styles/motion.css` may be on the page only once, or the browser skips the movement.
- `src/game/flights.ts` finds cards by `data-card` and piles by `data-anchor`. A pile without an anchor gets its cards without a flight.
- A new movement needs a look with reduced motion too: `src/styles/base.css` ends every animation there at once, so a notice that fades by itself would never be seen.
- Translators in browsers replace letters and break React. Keep `translate="no"` in `index.html`, and let the style sheet draw the letters on the cards.
- `Gasoek One` has no ğ, ş and İ. `scripts/turkish-letters.py` builds them.

## Done means

`deno task check` passes. A visible change was looked at on a phone and a computer, in both themes, and the pictures in `docs` still match. A changed command or path is changed in the documents too.
