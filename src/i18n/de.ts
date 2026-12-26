import type { Texts } from "./en.ts";

const LABELS: Record<number, string> = { 0: "Joker", 1: "A", 11: "B", 12: "D", 13: "K" };
const NAMES: Record<number, string> = { 0: "Joker", 1: "Ass", 11: "Bube", 12: "Dame", 13: "König" };
const COUNT = [
  "Null",
  "Ein",
  "Zwei",
  "Drei",
  "Vier",
  "Fünf",
  "Sechs",
  "Sieben",
  "Acht",
  "Neun",
  "Zehn",
  "Elf",
  "Zwölf",
  "Dreizehn",
];

/** German needs the gender of a rank: das Ass, die 5 and die Dame, der Bube, der König, der Joker. */
const isNeuter = (rank: number) => rank === 1;
const isMasculine = (rank: number) => rank === 0 || rank === 11 || rank === 13;
const byGender = (rank: number, feminine: string, neuter: string, masculine: string) =>
  isNeuter(rank) ? neuter : isMasculine(rank) ? masculine : feminine;

const rankLabel = (rank: number): string => LABELS[rank] ?? String(rank);
const rankName = (rank: number): string => NAMES[rank] ?? String(rank);
/** The form after an article in the accusative and dative: "einen Buben", but "einen König". */
const inflected = (rank: number): string => (rank === 11 ? "Buben" : rankName(rank));
/** "eine 5", "ein Ass", "einen Buben" */
const aRank = (rank: number): string =>
  `${byGender(rank, "eine", "ein", "einen")} ${inflected(rank)}`;
/** "die 5", "das Ass", "den Buben" */
const theRank = (rank: number): string =>
  `${byGender(rank, "die", "das", "den")} ${inflected(rank)}`;
/** "die 5", "das Ass", "der Bube" */
const theRankAsSubject = (rank: number): string =>
  `${byGender(rank, "die", "das", "der")} ${rankName(rank)}`;
const list = (items: string[]): string =>
  new Intl.ListFormat("de", { type: "conjunction" }).format(items);
const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;
/** "nimmt nur Buben und Joker" */
const PLURALS: Record<number, string> = { 1: "Asse", 11: "Buben", 12: "Damen", 13: "Könige" };
const manyOf = (rank: number): string => PLURALS[rank] ?? `${rank}er`;

export const de: Texts = {
  code: "de",
  rankLabel,
  rankName,
  countWord: (seconds) => `${COUNT[seconds] ?? seconds} Mississippi`,

  common: {
    close: "Schließen",
    back: "Zurück zum Start",
    guest: "Gast",
    you: "Du",
    about: (topic) => `Hilfe: ${topic}`,
    left: "übrig",
  },

  crash: {
    title: "Diese Seite ist abgestürzt",
    text: "Dein Platz und deine Karten sind am Tisch sicher. Lade die Seite neu, dann geht es weiter.",
    reload: "Neu laden",
  },

  topBar: {
    home: "Thirteen Mississippi, Startseite",
    rules: "Spielregeln",
    settings: "Einstellungen",
  },

  home: {
    chooseName: "Name wählen",
    intro:
      "Ein Familienkartenspiel für 2 bis 4. Zählt die gemeinsamen Stapel vom Ass bis zum König hoch. Wer zuerst den eigenen Vorrat los ist, gewinnt.",
    friends: "Mit Freunden spielen",
    quick: "Offenen Tisch suchen",
    solo: "Allein spielen",
    opening: "Tisch wird geöffnet",
    searching: "Tisch wird gesucht",
    gotCode: "Code da?",
    join: "Beitreten",
    badCode: (length) => `Ein Tischcode hat ${length} Buchstaben, zum Beispiel BRDGS.`,
    firstTime: "Zum ersten Mal hier?",
    lesson: "Lerne es in zwei Minuten",
    or: "oder",
    training: "spiele eine Trainingsrunde",
    whoPlays: "Wer spielt?",
    continue: "Weiter",
    done: "Fertig",
  },

  errors: {
    offline: "Keine Verbindung. Prüfe dein Internet und versuche es noch einmal.",
    tooMany: "Du hast gerade viele Tische geöffnet. Warte eine Minute und versuche es noch einmal.",
    failed: "Der Tisch konnte nicht geöffnet werden. Versuche es noch einmal.",
  },

  solo: {
    title: "Allein spielen",
    rivals: "Bots am Tisch",
    level: "So gut spielen sie",
    levelHelp:
      "Leichte Bots spielen, was passt, und übersehen oft etwas. Mittlere Bots planen den Weg zu ihrer Vorratskarte. Schwere Bots achten auch auf deinen Vorrat und versuchen, ihn zu blockieren.",
    stock: "Karten in jedem Vorrat",
    coach: "Training",
    coachHelp:
      "Der Coach markiert in jedem Zug die beste Karte und erklärt, warum. Du kannst trotzdem spielen, was du willst, und ihn im Spiel ausschalten.",
    start: "Karten geben",
  },

  levels: { easy: "Leicht", medium: "Mittel", hard: "Schwer" },

  lobby: {
    waitingTitle: "Es fehlt noch jemand",
    startsIn: (seconds) => `Das Spiel beginnt in ${seconds}`,
    waitingText:
      "Wer auf „Offenen Tisch suchen“ tippt, kann hier landen. Du kannst auch einen Bot dazuholen und anfangen.",
    startsText: "Bis dahin können sich noch andere dazusetzen.",
    seats: "Am Tisch",
    watching: (count) => (count === 1 ? "1 schaut zu" : `${count} schauen zu`),
    freeSeat: "Freier Platz",
    addBot: "Bot dazuholen:",
    sitDown: "Hinsetzen",
    start: "Karten geben",
    needSecond: "Es fehlt noch jemand",
    noHost: "Noch leitet niemand den Tisch.",
    hostStarts: (name) => `${name} startet das Spiel.`,
    table: "Tisch",
    copy: "Einladungslink kopieren",
    copied: "Link kopiert",
    share: "Teilen",
    shareText: "Komm, wir spielen Karten",
    qr: "QR-Code des Einladungslinks",
    scan: "Im selben Raum? Einfach scannen.",
    noteYou: "du",
    noteHost: "leitet den Tisch",
    noteAway: "nicht da",
    noteBot: { easy: "leichter Bot", medium: "mittlerer Bot", hard: "schwerer Bot" },
    wins: (count) => plural(count, "Sieg", "Siege"),
    remove: (name) => `${name} entfernen`,
    rules: "Regeln an diesem Tisch",
    stock: "Karten in jedem Vorrat",
    stockHelp:
      "13 ist der Familienklassiker. Mit 5 ist ein Spiel schnell vorbei, mit 18 füllt es einen Abend.",
    time: "Zeit pro Zug",
    timeHelp:
      "Ist die Zeit um, endet der Zug von selbst. Die letzten 13 Sekunden werden in Mississippis gezählt.",
    timeLabels: { 0: "Aus", 30: "30 s", 60: "1 min", 120: "2 min" },
    emptyDeck: "Wenn der Nachziehstapel leer ist",
    emptyDeckHelp:
      "Zählt nur, wenn kein fertiger Stapel zum Mischen da ist. Beim Leihen gibt jeder Vorrat gleich viele Karten von unten ab.",
    borrow: "Aus dem Vorrat leihen",
    draw: "Unentschieden",
    lastJoker: "Ein letzter Joker muss abgedeckt werden",
    lastJokerHelp:
      "Ist die letzte Vorratskarte ein Joker, gewinnt man erst, wenn er abgedeckt ist. Ausgeschaltet gewinnt man schon beim Ausspielen.",
    openStock: "Alle dürfen ihren Vorrat ansehen",
    openStockHelp:
      "Gut für Kinder und zum Lernen. Die Reihenfolge bleibt, und nur die oberste Karte ist spielbar.",
    coach: "Der Coach darf helfen",
    coachHelp:
      "Der Coach markiert den besten Zug und erklärt ihn. Jeder kann ihn auf dem eigenen Bildschirm einschalten.",
    slowBots: "Bots lassen sich Zeit",
    slowBotsHelp: "Nach jedem Zug eines Bots vergehen etwa zwei Sekunden, damit alle mitkommen.",
  },

  result: {
    label: "Ergebnis",
    draw: "Niemand gewinnt",
    drawText: "Der Nachziehstapel ist leer, und niemand konnte weiterspielen.",
    youWin: "Du gewinnst!",
    wins: (name) => `${name} gewinnt`,
    allPlayed: "alles ausgespielt",
    left: (count) => `${count} übrig`,
    again: "Noch einmal",
    waitingFor: (names) => `Warten auf ${list(names)}`,
    change: "Tisch ändern",
    leave: "Verlassen",
  },

  table: {
    sitDown: "Hinsetzen",
    open: "Offener Tisch",
    solo: "Gegen Bots",
    training: "Training",
    watching: "du schaust zu",
    react: "Reagieren",
    chat: "Chat",
    unread: "Chat, neue Nachrichten",
    leave: "Tisch verlassen",
    coachOn: "Coach einschalten",
    coachOff: "Coach ausschalten",
    lost: "Verbindung verloren. Neuer Versuch läuft.",
    autopilot: "Der Tisch spielt gerade für dich.",
    resume: "Wieder übernehmen",
    notices: {
      "illegal-move": "Dieser Zug geht nicht mehr.",
      "not-allowed": "Das geht gerade nicht.",
      "slow-down": "Etwas langsamer, bitte.",
      removed: null,
    },
    stockTitle: "Dein Vorrat",
    stockText: "Von oben nach unten. Die Reihenfolge bleibt so.",
    leaveTitle: "Tisch verlassen?",
    leavePlaying: "Ein Bot spielt deine Karten zu Ende. Du kannst sie nicht wieder übernehmen.",
    leaveSolo: "Dieses Spiel endet dann.",
    leaveText: "Mit demselben Link kannst du wiederkommen.",
    leaveYes: "Verlassen",
    leaveNo: "Bleiben",
    chatTitle: "Tischgespräch",
    chatEmpty: "Noch hat niemand etwas gesagt. Fang an.",
    chatPlaceholder: "Schreib etwas",
    chatLabel: "Nachricht",
    send: "Senden",
    goneTitle: "Diesen Tisch gibt es nicht mehr",
    goneText:
      "Tische schließen, wenn eine Weile niemand da war. Prüfe den Code oder öffne einen neuen Tisch.",
    leftTitle: "Du hast den Tisch verlassen",
    leftText: "Öffne den Link noch einmal, wenn du zurückkommen willst.",
    removedTitle: "Du wurdest entfernt",
    removedText: "Wer den Tisch leitet, hat dich vom Tisch genommen.",
    loading: "Auf dem Weg zum Tisch",
    missingTitle: "Hier ist nichts",
    missingText: "Diese Seite gibt es nicht.",
  },

  game: {
    others: "Die anderen",
    river: "Gemeinsame Stapel",
    yours: "Deine Karten",
    hand: "Deine Hand",
    handCard: (rank) => `Handkarte ${rankName(rank)}`,
    sharedPile: (pile, shown, needed) =>
      `Gemeinsamer Stapel ${pile}: ${shown}, braucht ${aRank(needed)}`,
    empty: "leer",
    jokerAs: (rank) => `Joker als ${rankName(rank)}`,
    next: (rank) => `Jetzt ${rankLabel(rank)}`,
    sidePile: (pile, contents) => `Dein Seitenstapel ${pile}: ${contents}`,
    sideContents: (count, rank) => `${plural(count, "Karte", "Karten")}, oben ${rankName(rank)}`,
    cards: (count) => plural(count, "Karte", "Karten"),
    endTurn: "Zug beenden",
    endHere: "Ablegen",
    stockpile: (count, rank) =>
      `Dein Vorrat: ${count} übrig${rank === null ? "" : `, oben ${rankName(rank)}`}`,
    tuck: "Drunter",
    look: "Ansehen",
    deck: "Nachziehstapel",
    inHand: (count) => `Hand: ${count}`,
    away: "nicht da",
    autopilot: "Autopilot",
    sidePiles: "Seitenstapel",
    ofRank: (count, rank) => `${count} mal ${rankName(rank)}`,
    onlyHand: "Nur eine Handkarte kann deinen Zug beenden.",
    chooseFirst: "Wähle zuerst eine Karte.",
    stockWarning: "Deine Vorratskarte passt noch.",
    keepPlaying: "Weiterspielen",
    coverJoker: (rank) => `Decke deinen Joker ab: Er braucht ${aRank(rank)}.`,
    withSelection: "Spiele sie in den Fluss, oder beende unten deinen Zug damit.",
    yourTurn: "Du bist dran.",
    yourTurnLong: "Du bist dran. Spiele, was passt, und lege zum Schluss eine Handkarte ab.",
    somebody: "Jemand",
    starts: (name) => (name === null ? "Du fängst an." : `${name} fängt an.`),
    problems: (problem, card, needed, pile) => {
      switch (problem) {
        case "wrong-rank":
          return pile === 0
            ? "Ein neuer Stapel beginnt mit einem Ass."
            : `Dieser Stapel braucht ${aRank(needed)}.`;
        case "double-joker":
          return `Ein Joker deckt keinen Joker ab. Er braucht ${aRank(needed)}.`;
        case "no-cover":
          return `Dafür brauchst du ${aRank((needed % 13) + 1)}, um den Joker abzudecken.`;
        case "cover-needed":
          return card === null
            ? "Behalte diese Karte. Dein Joker braucht sie noch."
            : `Behalte ${theRank(card)}. Dein Joker braucht ${byGender(card, "sie", "es", "ihn")} noch.`;
        case "no-card":
          return "Diese Karte ist nicht mehr da.";
      }
    },
    discardProblems: (problem, rank) => {
      switch (problem) {
        case "open-joker":
          return "Decke erst deinen Joker ab, bevor du den Zug beendest.";
        case "wrong-pile":
          return rank === null
            ? "Diese Karte passt dort nicht."
            : `Dieser Seitenstapel nimmt nur ${manyOf(rank)} und Joker.`;
        case "no-card":
          return "Diese Karte ist nicht mehr da.";
      }
    },
    event: (event, name, rank) => {
      const who = name ?? "Du";
      const have = name === null ? "hast" : "hat";
      switch (event.type) {
        case "play": {
          const what = rank === 0 ? `einen Joker als ${rankName(event.as)}` : aRank(event.as);
          const from = { stock: " aus dem Vorrat", aux: " vom Seitenstapel", hand: "" };
          return `${who} ${have} ${what}${from[event.from]} gespielt.`;
        }
        case "discard":
          return rank === null
            ? `${who} ${have} eine Karte unter den Vorrat geschoben.`
            : `${who} ${have} ${aRank(rank)} auf einen Seitenstapel gelegt.`;
        case "borrow":
          return `Der Nachziehstapel ist leer. Jeder Vorrat gibt ${event.each === 1 ? "eine Karte" : `${event.each} Karten`} ab.`;
        case "recycle":
          return "Fertige Stapel wurden neu gemischt.";
        default:
          return null;
      }
    },
  },

  coach: {
    move: ({ rank, as, from, to, pile }) => {
      if (to === "stock") return `Schiebe ${theRank(rank)} unter deinen Vorrat.`;
      if (to === "aux") return `Beende deinen Zug: Lege ${theRank(rank)} auf Seitenstapel ${pile}.`;
      const what = rank === 0 && as !== null ? `den Joker als ${rankName(as)}` : theRank(rank);
      const source = { stock: " aus deinem Vorrat", aux: " vom Seitenstapel", hand: "" };
      return `Spiele ${what}${source[from]} auf Stapel ${pile}.`;
    },
    why: (reason, rank, nameOf) => {
      switch (reason.kind) {
        case "win":
          return "Damit gewinnst du!";
        case "stock":
          return "Der Vorrat geht immer vor. Nur wer ihn leert, gewinnt.";
        case "cover":
          return "Dein Joker muss abgedeckt sein, bevor es weitergeht.";
        case "towards":
          return `Nach ${list(reason.ranks.map(inflected))} passt ${theRankAsSubject(reason.goal)} aus deinem Vorrat.`;
        case "empty-hand":
          return "Du kannst deine ganze Hand ausspielen. Dann ziehst du sechs neue Karten und machst weiter.";
        case "block":
          return `${nameOf(reason.rival)} will dort ${aRank(reason.rank)} spielen. Besetze den Platz zuerst.`;
        case "free-pile":
          return "Damit wird ein Seitenstapel leer und nimmt wieder jede Karte.";
        case "side-card":
          return "Seitenstapel werden schnell voll. Spiele von dort, solange es niemandem sonst hilft.";
        case "hand-card":
          return "Eine Handkarte weniger heißt: eine neue Karte im nächsten Zug.";
        case "discard": {
          const how = {
            "same-rank": "Der Stapel sammelt diese Karte schon, so bleibt ein anderer frei.",
            "new-pile": `Mehr lohnt sich gerade nicht, und ${theRank(rank)} brauchst du am wenigsten.`,
            tuck: "Kein Seitenstapel nimmt eine deiner Karten.",
          }[reason.how];
          if (!reason.held) return how;
          const { rank: held, rival, opens } = reason.held;
          return `${how} Behalte ${theRank(held)} noch: Sonst kann ${nameOf(rival)} ${aRank(opens)} spielen.`;
        }
      }
    },
  },

  learn: {
    step: (step, count) => `Schritt ${step} von ${count}`,
    done: "Geschafft",
    skip: "Überspringen",
    nudge: "Erlaubt, aber probiere erst die markierte Karte.",
    steps: [
      "Rechts liegt dein Vorrat. Wenn du ihn ganz ausspielst, gewinnst du. Tippe auf das Ass und dann auf den ersten Stapel im Fluss.",
      "Die Stapel im Fluss zählen vom Ass bis zum König und gehören allen. Dieser braucht eine 2. Du hast sie auf der Hand.",
      "Jetzt passt die 3 aus deinem Vorrat.",
      "Du hast keine 4, aber einen Joker. Er kann jede Karte sein, wenn die nächste zum Abdecken bereit ist. Deine 5 ist es.",
      "Decke den Joker mit deiner 5 ab. Das muss immer im selben Zug passieren.",
      "Mehr passt nicht. Lege eine Handkarte auf einen Seitenstapel, um deinen Zug zu beenden. Jeder Seitenstapel sammelt nur gleiche Karten.",
      "Lou hat eine Dame auf den zweiten Stapel gespielt. Deine letzte Karte ist ein König. Mach den Stapel voll!",
    ],
    doneTitle: "Das war ein ganzes Spiel",
    doneText:
      "Ein echtes beginnt mit mehr Karten im Vorrat. Spielst du deine ganze Hand aus, ziehst du sechs neue Karten und machst weiter. In einer Trainingsrunde bleibt der Coach an deiner Seite.",
    training: "Trainingsrunde spielen",
    rules: "Alle Regeln lesen",
    again: "Noch einmal",
  },

  rules: {
    title: "Spielregeln",
    yes: "Ja.",
    no: "Nein.",
    goal: "Das Ziel",
    goalText:
      "Alle haben einen Vorrat, dessen oberste Karte offen liegt. Wer den eigenen Vorrat zuerst ganz ausspielt, gewinnt. Karten auf der Hand oder auf den Seitenstapeln zählen nicht.",
    river: "Der Fluss: gemeinsame Stapel",
    riverText:
      "Im Fluss liegen bis zu vier Stapel, an denen alle bauen. Jeder zählt vom Ass bis zum König hoch. Ob Herz, Pik, Karo oder Kreuz, ist egal. Nach dem König treibt der Stapel davon und macht Platz für ein neues Ass.",
    riverRight: "Auf die 5 folgt die 6.",
    riverWrong: "Keine Karte darf übersprungen werden.",
    turn: "Dein Zug",
    turnSteps: [
      "Du ziehst, bis du sechs Karten auf der Hand hast.",
      "Spiele so viele Karten, wie du willst: aus der Hand, von oben aus dem Vorrat oder von oben von deinen Seitenstapeln. Du musst nichts spielen.",
      "Hast du die ganze Hand ausgespielt, ziehst du sofort sechs neue Karten.",
      "Lege eine Handkarte ab, um deinen Zug zu beenden: auf einen Seitenstapel oder verdeckt unter deinen Vorrat.",
    ],
    side: "Seitenstapel",
    sideText:
      "Du hast vier. Jeder sammelt nur gleiche Karten, und nur die oberste ist spielbar. Joker dürfen auf jeden Seitenstapel. Passt deine Karte auf keinen, muss sie unter deinen Vorrat.",
    jokers: "Joker",
    jokersText:
      "Ein Joker steht für die Karte, die ein gemeinsamer Stapel als nächste braucht. Du musst ihn im selben Zug mit der nächsten echten Karte abdecken. Deshalb kannst du ihn nur spielen, wenn diese Karte bereit ist.",
    jokerRight: "Der Joker ist die 6, die 7 deckt ihn ab.",
    jokerWrong: "Ein Joker deckt keinen Joker ab.",
    jokerKing: "Als König braucht er ein echtes Ass, das den nächsten Stapel beginnt.",
    deck: "Wenn der Nachziehstapel leer ist",
    deckText:
      "Fertige Stapel werden neu gemischt. Gibt es keine, gibt jeder Vorrat gleich viele Karten von unten ab, aber nie die letzte. Geht das nicht, oder ist es fünfmal hintereinander passiert, ohne dass jemand eine Karte gespielt hat, endet das Spiel unentschieden.",
    lastJoker: "Mit einem Joker gewinnen",
    lastJokerText:
      "Ist die letzte Karte in deinem Vorrat ein Joker, gewinnst du, sobald du ihn abgedeckt hast.",
    note: "Die letzten beiden Abschnitte sind Hausregeln. An einem privaten Tisch lassen sie sich vor dem Spiel ändern.",
  },

  settings: {
    title: "Einstellungen",
    language: "Sprache",
    name: "Dein Name",
    namePlaceholder: "Wie sollen dich andere nennen?",
    animal: "Dein Tier",
    animals: {
      frog: "Frosch",
      catfish: "Wels",
      turtle: "Schildkröte",
      raccoon: "Waschbär",
      heron: "Reiher",
      gator: "Alligator",
    },
    colours: "Farben",
    themes: { system: "Wie mein Gerät", light: "Tag", dark: "Nacht" },
    sound: "Ton",
    vibration: "Vibration",
    warn: "Warnen, wenn meine Vorratskarte noch passt",
    warnHelp:
      "Fragt noch einmal nach, wenn du den Zug beendest, obwohl die oberste Vorratskarte noch in den Fluss passt.",
    stats: (won, played, bestStreak) =>
      `Auf diesem Gerät hast du ${won} von ${plural(played, "Spiel", "Spielen")} gewonnen${bestStreak > 1 ? `, höchstens ${bestStreak} hintereinander` : ""}.`,
  },

  reactions: {
    splash: "Platsch",
    clap: "Gut gespielt",
    laugh: "Haha",
    gasp: "Oh nein",
    hurry: "Mach hin",
    heart: "Super",
  },
};
