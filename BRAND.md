# Brand

Thirteen Mississippi looks like one card table with a river running across it. The code is the source of every value here: `src/styles/base.css` for color and type, `src/art` for the drawings.

## Name

**Thirteen Mississippi**, always both words, never translated. People count seconds as one Mississippi, two Mississippi, and the piles count up to the King, the thirteenth card. Only where space is short, such as under an app icon, it is **13 Mississippi**.

## Mark

A paddle wheel with thirteen paddles, one for each rank from Ace to King. It is drawn in `src/art/wheel.tsx` and always has one color.

- On the table it is white or river yellow. As the app icon it is dark on river yellow.
- It is also the clock of a turn: its paddles fade one by one.
- It keeps all thirteen paddles at every size.

## Colors

| Name        | Light     | Dark      | For                                                   |
| ----------- | --------- | --------- | ----------------------------------------------------- |
| Bank        | `#1c6b4c` | `#0d3325` | The table, the ground of every page                   |
| Bank raised | `#28795a` | `#174532` | Fields and places on the table                        |
| Bank sunken | `#155a3e` | `#08261b` | Pressed and quiet areas                               |
| River       | `#ffc233` | `#d79a1c` | What everybody shares, and the mark for the next move |
| Ink         | `#fbfcf6` | `#e9f1e8` | Text and main buttons on the bank                     |
| Ink soft    | `#cfe4d8` | `#a9c4b6` | Text of less weight                                   |
| On river    | `#14312c` | `#14312c` | Text on the river, outlines of drawings               |
| Card        | `#ffffff` | `#f2f2ea` | The face of a card                                    |
| Card red    | `#c8281e` | `#c8281e` | Hearts and diamonds                                   |
| Card back   | `#b9291f` | `#9c251c` | The back of a card                                    |

Yellow belongs to the river and to the best move. Do not use it for decoration. Dialogs are sheets of light or dark paper on the table and have a palette of their own in `src/styles/base.css`.

## Type

- **Gasoek One** for the name of the game and for headings away from the table, always in weight 400.
- **Atkinson Hyperlegible Next** for everything else: texts, buttons and the letters on the cards. It is made for people who read badly, and no letter looks like another one.
- At the table there is only Atkinson Hyperlegible Next.

## Layout

- The river runs across the full width. Shared piles lie in it, the other players sit above it, and your own cards lie below.
- The width of a card, `--cw`, decides every other size at the table, so that it fits a phone and a wide screen.
- Stockpile and draw pile stand apart from the other piles.
- Show things instead of labeling them: the height of a pile, cards in a hand, one number on a stockpile.
- Buttons are at least 44 pixels high, small ones 36.

## Drawings

Court cards, animals and reactions are flat, with dark round lines in `#14312c` and few colors. No system emoji.

## Motion

Movement shows where something goes, whose turn it is, or answers a tap. The river flows all the time, and slowly, so that it does not draw the eye away from the cards.

- A card flies from the place it had to the place it gets, and turns over on the way when it was face down.
- One page turns into the next. River, name, wheel and animals travel to their new places, and everything else fades.
- The wheel rolls to the player whose turn it is.
- A finished pile drifts away on the river, and a win lets cards rain.
- What arrives slows down (`--settle`), and what answers a tap swings a little (`--spring`). Both curves are in `src/styles/motion.css`.
- For people who ask their device for less motion, everything is in its new place at once and nothing moves by itself. A finished pile and the end of a game still wait a moment, so that the last card can be seen.

## Icons

Buttons use [Solar](https://icon-sets.iconify.design/solar/) in the style Bold Duotone: two tones of the color of the text. The shapes are in `src/art/icon.tsx`. Take a new one from the same style, and pick one whose strong tone is large enough to see at 26 pixels.

## Words

Short and friendly, in the second person, without jargon. A message says what happened and what to do next: "You opened many tables just now. Wait a minute and try again."
