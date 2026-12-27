# Contributing

Bug reports, ideas and pull requests are welcome. For a larger change, open an [issue](https://github.com/benklingeler/thirteen-mississippi/issues) first.

## Start

You need [Deno](https://deno.com) 2.9 or later and [Gitleaks](https://github.com/gitleaks/gitleaks).

```bash
scripts/setup.sh
deno task dev
```

The setup installs the packages and turns on two Git hooks. One checks the commit message, the other uses Gitleaks to look for keys and tokens in what you commit.

## Before a commit

```bash
deno task check
```

This runs linter, document check, types, tests and build. `deno task test` runs the tests alone, and `deno task format` fixes the format.

[AGENTS.md](AGENTS.md) lists the folders, the rules and the traps, for people as much as for coding agents.

## Commits

`<type>(<scope>): <subject>`, for example `fix(table): reconnect without losing a move`. The types are feat, fix, docs, style, refactor, perf, test, build, ci, chore and revert. A `!` before the colon marks a breaking change. The changelog and the next version come from these messages.

## Pictures

`scripts/images.sh` draws the app icons and the share picture in `public`. It needs `rsvg-convert`, and `bcli`, a private tool of the maintainer, for the share picture.

The two pictures of the table in `docs` are taken by hand, one in each theme: Play alone against three bots with 13 cards, in a window of 1000 by 625 pixels at double resolution. Take new ones when the table looks different.

## Security problems

Do not describe the problem in a public issue, because everyone can read it. Open an issue that only says you found one, and the maintainer will arrange a private way to send the details.
