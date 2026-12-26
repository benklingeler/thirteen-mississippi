# Runbook

|         |                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------- |
| Runs on | Cloudflare Workers, Worker `thirteen-mississippi`, in the account named in `cloudflare.config.ts`           |
| Address | <https://thirteen-mississippi.benklingeler.workers.dev>                                                     |
| Version | <https://thirteen-mississippi.benklingeler.workers.dev/api/health>                                          |
| Logs    | [Cloudflare dashboard](https://dash.cloudflare.com), Workers & Pages, `thirteen-mississippi`, Observability |
| Secrets | None. The deploy uses the Cloudflare sign-in of the person who runs it                                      |
| Ask     | [benklingeler](https://github.com/benklingeler)                                                             |

## Release

1. `pnpm check` passes on `main`, and the working copy is clean.
2. Run `pnpm release`. It works out the version from the commits and writes `CHANGELOG.md` and `package.json` on a branch of its own. Read the changelog and correct it if needed.
3. Push the branch, open a pull request and merge it. The workflow `release` then creates the tag and the release on GitHub.
4. Deploy, as below. Neither a merge nor a release does that by itself.

## Deploy

Sign in once. This opens the browser:

```bash
pnpm exec cf auth login
```

Then, on an up-to-date `main`:

```bash
pnpm run deploy
```

Check: the address under Version shows the new number, and a game against bots starts.

A deploy restarts the running tables. Their state is stored, and the browsers reconnect by themselves.

### Under your own account

Put the ID of your account into `accountId` in `cloudflare.config.ts` and your address into `index.html`. The numbers of the two rate limits in `cloudflare.config.ts` must not be in use by another Worker in your account.

## Go back

Deploy the last good version again, here 1.0.0:

```bash
git switch --detach v1.0.0
pnpm install
pnpm run deploy
git switch main
```

This does not undo changes to stored tables. If the format of `TableState` in `worker/table.ts` changed, open games may break. They disappear two hours after the last player left.

## When something breaks

| Sign                                                    | Likely cause                                                              | What to do                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `pnpm deploy` does something else                       | pnpm has a command of its own with that name                              | Use `pnpm run deploy`                                                |
| The deploy says Not logged in                           | The sign-in of the `cf` tool ran out                                      | Run `pnpm exec cf auth login`                                        |
| Players see that they opened too many tables            | More than 10 new tables a minute from one address                         | Wait a minute. The limits are in `cloudflare.config.ts`              |
| A table is not found                                    | It was empty for two hours, a public one for ten minutes, and was deleted | Open a new one                                                       |
| The game crashes on one phone only                      | A translator in the browser replaces letters on the page                  | Turn off the translation. The game asks browsers not to translate it |
| The release workflow fails with no part for the version | `CHANGELOG.md` and `package.json` name different versions                 | Run `pnpm release` instead of editing the version by hand            |
