import type { BotLevel, Reason } from "../../shared/bot.ts";
import type { DiscardProblem, GameEvent, PlayProblem } from "../../shared/engine.ts";
import type { Avatar, Notice, Reaction } from "../../shared/protocol.ts";

const LABELS: Record<number, string> = { 0: "Joker", 1: "A", 11: "J", 12: "Q", 13: "K" };
const NAMES: Record<number, string> = { 0: "Joker", 1: "Ace", 11: "Jack", 12: "Queen", 13: "King" };
const COUNT = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
];

const rankLabel = (rank: number): string => LABELS[rank] ?? String(rank);
const rankName = (rank: number): string => NAMES[rank] ?? String(rank);
/** "an Ace", "an 8", "a joker" */
const aRank = (rank: number): string =>
  rank === 0 ? "a joker" : `${rank === 1 || rank === 8 ? "an" : "a"} ${rankName(rank)}`;
const theRank = (rank: number): string => (rank === 0 ? "the joker" : `the ${rankName(rank)}`);
const list = (items: string[]): string =>
  new Intl.ListFormat("en", { type: "conjunction" }).format(items);
const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

/** What a move looks like to the coach. Ranks as numbers, 0 for a joker. */
export interface MoveInWords {
  rank: number;
  /** The rank it stands for on the shared pile, null when it is put aside. */
  as: number | null;
  from: "hand" | "stock" | "aux";
  to: "build" | "aux" | "stock";
  /** The number of the pile, counted from 1. */
  pile: number;
}

export const en = {
  code: "en",
  rankLabel,
  rankName,
  countWord: (seconds: number) => `${COUNT[seconds] ?? seconds} Mississippi`,

  common: {
    close: "Close",
    back: "Back to the start",
    guest: "Guest",
    you: "You",
    about: (topic: string) => `About: ${topic}`,
    left: "left",
  },

  crash: {
    title: "This page stopped working",
    text: "Your seat and your cards are safe at the table. Reload the page to go on.",
    reload: "Reload",
  },

  topBar: {
    home: "Thirteen Mississippi, home",
    rules: "How to play",
    settings: "Settings",
  },

  home: {
    chooseName: "Choose a name",
    intro:
      "A family card game for 2 to 4 players. Count the shared piles up from Ace to King, and be the first to run out your own stockpile.",
    friends: "Play with friends",
    quick: "Find players",
    solo: "Play alone",
    opening: "Opening a table",
    searching: "Looking for a table",
    gotCode: "Got a code?",
    join: "Join",
    badCode: (length: number) => `A table code has ${length} letters, for example BRDGS.`,
    firstTime: "First time?",
    lesson: "Take the two-minute lesson",
    or: "or",
    training: "play a training game",
    whoPlays: "Who is playing?",
    continue: "Continue",
    done: "Done",
  },

  errors: {
    offline: "No connection. Check your internet and try again.",
    tooMany: "You opened many tables just now. Wait a minute and try again.",
    failed: "The table could not be opened. Try again.",
  },

  solo: {
    title: "Play alone",
    rivals: "Bots at the table",
    level: "How well they play",
    levelHelp:
      "Easy bots play what fits and often miss a chance. Medium bots plan the way to their stockpile card. Hard bots also watch your stockpile and try to block it.",
    stock: "Cards in each stockpile",
    coach: "Training",
    coachHelp:
      "The coach marks the best move on every turn and says why. You can still play what you like, and switch it off during the game.",
    start: "Deal the cards",
  },

  levels: { easy: "Easy", medium: "Medium", hard: "Hard" } satisfies Record<BotLevel, string>,

  lobby: {
    waitingTitle: "Waiting for a second player",
    startsIn: (seconds: number) => `The game starts in ${seconds}`,
    waitingText:
      "Anybody who presses Find players can end up here. You can also add a bot and start.",
    startsText: "More people can still sit down until then.",
    seats: "At the table",
    watching: (count: number) => `${count} watching`,
    freeSeat: "Free seat",
    addBot: "Add a bot:",
    sitDown: "Sit down",
    start: "Deal the cards",
    needSecond: "You need a second player",
    noHost: "Waiting for a host.",
    hostStarts: (name: string) => `${name} starts the game.`,
    table: "Table",
    copy: "Copy invite link",
    copied: "Link copied",
    share: "Share",
    shareText: "Come and play cards",
    qr: "QR code of the invite link",
    scan: "In the same room? Scan to join.",
    noteYou: "you",
    noteHost: "host",
    noteAway: "away",
    noteBot: { easy: "easy bot", medium: "medium bot", hard: "hard bot" } satisfies Record<
      BotLevel,
      string
    >,
    wins: (count: number) => plural(count, "win", "wins"),
    remove: (name: string) => `Remove ${name}`,
    rules: "Rules of this table",
    stock: "Cards in each stockpile",
    stockHelp:
      "13 is the family classic. With 5 a game is over quickly, with 18 it fills an evening.",
    time: "Time per move",
    timeHelp:
      "When the time is up, the turn ends by itself. The last 13 seconds are counted in Mississippis.",
    timeLabels: { 0: "Off", 30: "30 s", 60: "1 min", 120: "2 min" } as Record<number, string>,
    emptyDeck: "When the deck runs out",
    emptyDeckHelp:
      "Only matters when no finished pile is left to shuffle. Borrowing takes the same number of cards from the bottom of every stockpile.",
    borrow: "Borrow from stockpiles",
    draw: "End in a draw",
    lastJoker: "A last joker must be covered to win",
    lastJokerHelp:
      "If the last card of a stockpile is a joker, its player wins once the joker is covered. Switched off, playing it wins at once.",
    openStock: "Players may look through their stockpile",
    openStockHelp:
      "Good for children and beginners. The order stays as it is, and only the top card can be played.",
    coach: "Players may use the coach",
    coachHelp:
      "The coach marks the best move and explains it. Everybody can switch it on for their own screen.",
    slowBots: "Bots take their time",
    slowBotsHelp: "Leaves about two seconds after each move of a bot, so everybody can follow.",
  },

  result: {
    label: "Result",
    draw: "Nobody wins this one",
    drawText: "The deck ran dry and nobody could go on.",
    youWin: "You win!",
    wins: (name: string) => `${name} wins`,
    allPlayed: "all cards played",
    left: (count: number) => `${count} left`,
    again: "Play again",
    waitingFor: (names: string[]) => `Waiting for ${list(names)}`,
    change: "Change the table",
    leave: "Leave",
  },

  table: {
    sitDown: "Sit down",
    open: "Open table",
    solo: "Against bots",
    training: "Training",
    watching: "watching",
    react: "React",
    chat: "Chat",
    unread: "Chat, new messages",
    leave: "Leave the table",
    coachOn: "Switch the coach on",
    coachOff: "Switch the coach off",
    lost: "Connection lost. Trying again.",
    autopilot: "The table is playing for you.",
    resume: "Take over again",
    notices: {
      "illegal-move": "That move is not possible any more.",
      "not-allowed": "That is not possible right now.",
      "slow-down": "Slow down a little.",
      removed: null,
    } as Record<Notice, string | null>,
    stockTitle: "Your stockpile",
    stockText: "From the top down. The order stays as it is.",
    leaveTitle: "Leave the table?",
    leavePlaying: "A bot plays your cards to the end, and you cannot take them back.",
    leaveSolo: "This game ends here.",
    leaveText: "You can come back with the same link.",
    leaveYes: "Leave",
    leaveNo: "Stay",
    chatTitle: "Table talk",
    chatEmpty: "Nobody has said anything yet. Go first.",
    chatPlaceholder: "Say something",
    chatLabel: "Message",
    send: "Send",
    goneTitle: "This table is gone",
    goneText:
      "Tables close when nobody has been there for a while. Check the code, or open a new table.",
    leftTitle: "You left the table",
    leftText: "Open the link again if you want to come back.",
    removedTitle: "You were removed",
    removedText: "The host took you off this table.",
    loading: "Walking to the table",
    missingTitle: "Nothing here",
    missingText: "This page does not exist.",
  },

  game: {
    others: "Other players",
    river: "Shared piles",
    yours: "Your cards",
    hand: "Your hand",
    handCard: (rank: number) => `Hand card ${rankName(rank)}`,
    sharedPile: (pile: number, shown: string, needed: number) =>
      `Shared pile ${pile}: ${shown}, needs ${rankName(needed)}`,
    empty: "empty",
    jokerAs: (rank: number) => `joker as ${rankName(rank)}`,
    next: (rank: number) => `Next ${rankLabel(rank)}`,
    sidePile: (pile: number, contents: string) => `Your side pile ${pile}: ${contents}`,
    sideContents: (count: number, rank: number) =>
      `${plural(count, "card", "cards")}, top ${rankName(rank)}`,
    cards: (count: number) => plural(count, "card", "cards"),
    endTurn: "End turn",
    /** On a free side pile, where there is room for one or two short words. */
    endHere: "End turn",
    stockpile: (count: number, rank: number | null) =>
      `Your stockpile: ${count} left${rank === null ? "" : `, top ${rankName(rank)}`}`,
    tuck: "Tuck under",
    look: "Look",
    deck: "Deck",
    inHand: (count: number) => `${count} in hand`,
    away: "away",
    autopilot: "autopilot",
    sidePiles: "Side piles",
    ofRank: (count: number, rank: number) => `${count} of rank ${rankName(rank)}`,
    onlyHand: "Only a hand card can end your turn.",
    chooseFirst: "Choose a card first.",
    stockWarning: "Your stockpile card can still be played.",
    keepPlaying: "Keep playing",
    coverJoker: (rank: number) => `Cover your joker with ${aRank(rank)} to go on.`,
    withSelection: "Play it on a shared pile, or end your turn with it below.",
    yourTurn: "Your turn.",
    yourTurnLong: "Your turn. Play what fits, then put one hand card aside to end it.",
    somebody: "Somebody",
    starts: (name: string | null) => (name === null ? "You start." : `${name} starts.`),
    problems: (problem: PlayProblem, card: number | null, needed: number, pile: number) => {
      switch (problem) {
        case "wrong-rank":
          return pile === 0
            ? "A new pile starts with an Ace."
            : `This pile needs ${aRank(needed)}.`;
        case "double-joker":
          return `A joker cannot cover a joker. It needs ${aRank(needed)}.`;
        case "no-cover":
          return `You need ${aRank((needed % 13) + 1)} ready to cover the joker there.`;
        case "cover-needed":
          return `Keep ${card === null ? "that card" : theRank(card)}. Your joker still needs it.`;
        case "no-card":
          return "That card is no longer there.";
      }
    },
    discardProblems: (problem: DiscardProblem, rank: number | null) => {
      switch (problem) {
        case "open-joker":
          return "Cover your joker before you end the turn.";
        case "wrong-pile":
          return rank === null
            ? "That card cannot go there."
            : `This side pile only takes ${rankName(rank)}s and jokers.`;
        case "no-card":
          return "That card is no longer there.";
      }
    },
    /** `name` is null for the person reading. `rank` is the card itself, 0 for a joker. */
    event: (event: GameEvent, name: string | null, rank: number | null) => {
      const who = name ?? "You";
      switch (event.type) {
        case "play": {
          const what = rank === 0 ? `a joker as ${rankName(event.as)}` : aRank(event.as);
          const from = { stock: " from the stockpile", aux: " from a side pile", hand: "" };
          return `${who} played ${what}${from[event.from]}.`;
        }
        case "discard":
          return rank === null
            ? `${who} tucked a card under the stockpile.`
            : `${who} put ${aRank(rank)} on a side pile.`;
        case "borrow":
          return `The deck ran out. Every stockpile gave ${plural(event.each, "card", "cards")}.`;
        case "recycle":
          return "Finished piles were shuffled into the deck.";
        default:
          return null;
      }
    },
  },

  coach: {
    move: ({ rank, as, from, to, pile }: MoveInWords) => {
      if (to === "stock") return `Tuck ${theRank(rank)} under your stockpile.`;
      if (to === "aux") return `End your turn: put ${theRank(rank)} on side pile ${pile}.`;
      const what = rank === 0 && as !== null ? `the joker as ${rankName(as)}` : theRank(rank);
      const source = { stock: " from your stockpile", aux: " from your side pile", hand: "" };
      return `Play ${what}${source[from]} on pile ${pile}.`;
    },
    why: (reason: Reason, rank: number, nameOf: (rival: number) => string): string => {
      switch (reason.kind) {
        case "win":
          return "It wins you the game!";
        case "stock":
          return "The stockpile always comes first. Only an empty one wins.";
        case "cover":
          return "Your joker has to be covered before you can go on.";
        case "towards":
          return `After ${list(reason.ranks.map(rankName))}, ${theRank(reason.goal)} from your stockpile fits.`;
        case "empty-hand":
          return "You can play your whole hand. Then you draw six new cards and go on.";
        case "block":
          return `${nameOf(reason.rival)} is waiting to play ${aRank(reason.rank)} there. Take the place first.`;
        case "free-pile":
          return "That empties a side pile, and it can take any rank again.";
        case "side-card":
          return "Side piles fill up. Play from them while it helps nobody else.";
        case "hand-card":
          return "One hand card fewer now is one new card on your next turn.";
        case "discard": {
          const how = {
            "same-rank": `That pile already collects this rank, so no other one is used up.`,
            "new-pile": `Nothing useful is left to play, and you will miss ${theRank(rank)} least.`,
            tuck: "No side pile takes any of your cards.",
          }[reason.how];
          if (!reason.held) return how;
          const { rank: held, rival, opens } = reason.held;
          return `${how} Keep ${theRank(held)} for now: it would let ${nameOf(rival)} play ${aRank(opens)}.`;
        }
      }
    },
  },

  learn: {
    step: (step: number, count: number) => `Step ${step} of ${count}`,
    done: "Done",
    skip: "Skip",
    nudge: "Legal, but try the marked card first.",
    steps: [
      "On the right lies your stockpile. Play all of it and you win. Tap the Ace, then the first pile in the river.",
      "River piles count up from Ace to King, and everybody shares them. This one needs a 2. You have it in your hand.",
      "Now the 3 from your stockpile fits.",
      "No 4 anywhere, but you have a joker. It can be any rank if the next card is ready to cover it. Your 5 is.",
      "Cover the joker with your 5. That always has to happen in the same turn.",
      "Nothing fits any more. Put a hand card on a side pile to end your turn. Each side pile collects one rank.",
      "Lou played a Queen on the second pile. Your last card is a King. Finish the pile!",
    ],
    doneTitle: "That was a whole game",
    doneText:
      "A real one starts with more cards in your stockpile. When you play your whole hand, you draw six new cards and go on. In a training game the coach stays at your side.",
    training: "Play a training game",
    rules: "Read all rules",
    again: "Once more",
  },

  rules: {
    title: "How to play",
    yes: "Yes.",
    no: "No.",
    goal: "The goal",
    goalText:
      "Everybody has a stockpile with one card face up. Be the first to play your whole stockpile. Cards left in your hand or on your side piles do not matter.",
    river: "The river: shared piles",
    riverText:
      "Up to four piles lie in the river, and everybody builds on them. Each one counts up from Ace to King. Hearts, spades, diamonds and clubs make no difference. After the King the pile drifts away and makes room for a new Ace.",
    riverRight: "6 follows 5.",
    riverWrong: "No rank may be skipped.",
    turn: "Your turn",
    turnSteps: [
      "Your hand fills up to six cards.",
      "Play as many cards as you like: from your hand, the top of your stockpile, or the top of your side piles. Nothing has to be played.",
      "Play your whole hand and you draw six new cards at once.",
      "Put one hand card aside to end your turn: on a side pile, or face down under your stockpile.",
    ],
    side: "Side piles",
    sideText:
      "You have four. Each one collects a single rank, and only its top card can be played. Jokers may lie on any side pile. If no side pile takes your card, it has to go under your stockpile.",
    jokers: "Jokers",
    jokersText:
      "A joker stands for the rank a shared pile needs next. You have to cover it with the next real card in the same turn, so you can only play it when that card is ready.",
    jokerRight: "The joker is the 6, the 7 covers it.",
    jokerWrong: "A joker cannot cover a joker.",
    jokerKing: "As King it needs a real Ace, which starts the next pile.",
    deck: "When the deck runs out",
    deckText:
      "Finished piles are shuffled into a new deck. If there are none, every stockpile gives the same number of cards from the bottom, but never its last one. If that is not possible, or if it happened five times in a row without anybody playing a card, the game is a draw.",
    lastJoker: "Winning with a joker",
    lastJokerText:
      "If the last card of your stockpile is a joker, you win as soon as you have covered it.",
    note: "The last two sections are house rules. The host of a private table can change them before the game.",
  },

  settings: {
    title: "Settings",
    language: "Language",
    name: "Your name",
    namePlaceholder: "What should others call you?",
    animal: "Your animal",
    animals: {
      frog: "Frog",
      catfish: "Catfish",
      turtle: "Turtle",
      raccoon: "Raccoon",
      heron: "Heron",
      gator: "Gator",
    } satisfies Record<Avatar, string>,
    colours: "Colours",
    themes: { system: "Like my device", light: "Day", dark: "Night" },
    sound: "Sound",
    vibration: "Vibration",
    warn: "Warn before I miss a stockpile card",
    warnHelp:
      "Asks once more when you end your turn although the top card of your stockpile still fits on a shared pile.",
    stats: (won: number, played: number, bestStreak: number) =>
      `You won ${won} of ${plural(played, "game", "games")} on this device${bestStreak > 1 ? `, at best ${bestStreak} in a row` : ""}.`,
  },

  reactions: {
    splash: "Splash",
    clap: "Well played",
    laugh: "Ha ha",
    gasp: "Oh no",
    hurry: "Hurry up",
    heart: "Love it",
  } satisfies Record<Reaction, string>,
};

export type Texts = typeof en;
