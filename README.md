<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg">
  <img src="docs/banner-light.svg" width="100%" alt="">
</picture>

# Thirteen Mississippi

A card game for 2 to 4 players in the browser, on computers and phones. Everybody counts the shared piles up from Ace to King, and the first to play their whole stockpile wins.

**Status:** Active. The game is complete and online. Rules and screens can still change.

[Play it here](https://thirteen-mississippi.benklingeler.workers.dev). There is nothing to install and no account to create. It speaks English, German and Turkish.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/table-dark.png">
  <img src="docs/table-light.png" alt="A training game against three bots. Four shared piles lie on a yellow river across a green table, and a red ring marks the pile for the next move.">
</picture>

- **A link is enough.** Open a table and send its link, its five-letter code or the QR code. Everybody who opens it can sit down.
- **Open tables.** Find players seats you with whoever else is looking for a game.
- **Bots in three strengths.** Play alone against one to three of them, or fill empty seats. Easy ones miss chances, medium ones plan the way to their stockpile card, and hard ones also try to block yours.
- **A lesson and a training mode.** The lesson takes two minutes. In training, the game marks your best move and says why.
- **Your seat stays yours.** Reload the page or lose the connection, and you come back to the same cards. If you stay away, the game plays for you until you return.
- **A clock that counts in Mississippis.** On tables with a time limit, the last seconds of a turn run as Five Mississippi, Four Mississippi, and so on.
- **No peeking.** The server deals the cards and checks every move. Your browser only gets the cards you may see.

## The rules in short

1. Your hand fills up to six cards.
2. Play as many cards as you like on the shared piles: from your hand, the top of your stockpile or the top of your side piles. Each pile counts from Ace to King, and suits do not matter.
3. Play your whole hand and you draw six new cards at once.
4. Put one hand card aside to end your turn, on a side pile or under your stockpile. A side pile collects a single rank.

A joker stands for any rank, but you have to cover it with the next real card in the same turn. The full rules are in the game, behind the book at the top.

The game is a relative of [Spite and Malice](https://en.wikipedia.org/wiki/Spite_and_malice), played with two decks and four jokers.

### House rules

The host of a private table can change these before the game:

| Rule                               | Choices                                                               |
| ---------------------------------- | --------------------------------------------------------------------- |
| Cards in each stockpile            | 5, 9, 13 or 18                                                        |
| Time for each turn                 | No limit, 30, 60 or 120 seconds                                       |
| When the deck runs out             | Every stockpile lends the same number of cards, or the game is a draw |
| A joker as the last stockpile card | Wins once it is covered, or at once                                   |
| Looking through your own stockpile | Allowed or not                                                        |

## Run it yourself

You need Node 22.19 or later and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/benklingeler/thirteen-mississippi.git
cd thirteen-mississippi
scripts/setup.sh
pnpm dev
```

A private window is a second player, so you can try a table with yourself.

The game runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/). Every table is a Durable Object that holds the cards and the connections of its players, and one more finds open tables. [RUNBOOK.md](RUNBOOK.md) says how to put it online under your own account.

## Documentation

- [CHANGELOG.md](CHANGELOG.md): what changed in each version
- [DATA.md](DATA.md): what the game stores about its players, and for how long
- [BRAND.md](BRAND.md): mark, colors, type and layout

## Contributing

Problems and ideas go into the [issues](https://github.com/benklingeler/thirteen-mississippi/issues). [CONTRIBUTING.md](CONTRIBUTING.md) explains how to build and test. The [Code of Conduct](CODE_OF_CONDUCT.md) applies to everybody who takes part.

## License

Thirteen Mississippi is under the [MIT License](LICENSE). The fonts [Gasoek One](https://github.com/JAMO-TYPEFACE/Gasoek) and [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) are under the SIL Open Font License. So is `src/fonts`, which adds the Turkish letters that Gasoek One lacks. The icons in `src/art/icon.tsx` are [Solar](https://icon-sets.iconify.design/solar/) by 480 Design under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), slightly changed.
