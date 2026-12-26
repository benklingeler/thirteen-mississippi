# Thirteen Mississippi

A family card game for 2 to 4 players in the browser, on desktop and phone, in English and German. Players count shared piles from Ace to King, and the first to run out their own stockpile wins.

- Private tables with a code, link and QR code
- Open tables that anybody can join
- Bots in three strengths, for solo games or to fill seats
- A seven-step lesson and a training mode that marks the best move and says why

## Start

```bash
pnpm install
pnpm dev
```

Open a second browser or a private window to play against yourself.

## Checks

```bash
pnpm check
```

Runs lint, typecheck, tests and build.

## Where things are

| Folder              | Content                                                                     |
| ------------------- | --------------------------------------------------------------------------- |
| `shared/`           | Rules, bots and the messages between browser and server                     |
| `worker/`           | Cloudflare Worker: one Durable Object per table, one that finds open tables |
| `src/`              | React app                                                                   |
| `src/i18n/`         | All texts in English and German                                             |
| `test/`             | Tests for rules, bots and server                                            |
| `scripts/images.sh` | Makes the icons and the share picture                                       |

The server deals the cards and checks every move. A browser only receives the cards its player may see.

## Rules the family rulebook leaves open

- When the deck is empty, every player lends the same number of cards from the bottom of their stockpile. The host can choose a draw instead.
- A joker as the last stockpile card wins only once it is covered. The host can switch this off.
- Five borrows in a row without a single card played end the game in a draw.

## Deploy

Set `accountId` in `cloudflare.config.ts`, then:

```bash
pnpm run deploy
```
