import type { Texts } from "./en.ts";

const LABELS: Record<number, string> = { 0: "Joker", 1: "A", 11: "J", 12: "Q", 13: "K" };
const NAMES: Record<number, string> = { 0: "joker", 1: "as", 11: "vale", 12: "kız", 13: "papaz" };
const COUNT = [
  "Sıfır",
  "Bir",
  "İki",
  "Üç",
  "Dört",
  "Beş",
  "Altı",
  "Yedi",
  "Sekiz",
  "Dokuz",
  "On",
  "On bir",
  "On iki",
  "On üç",
];

/** Endings follow the sound of the word, so every rank has its own: "3'ü", "6'yı", "valeyi". */
const OBJECT: Record<number, string> = {
  0: "jokeri",
  1: "ası",
  2: "2'yi",
  3: "3'ü",
  4: "4'ü",
  5: "5'i",
  6: "6'yı",
  7: "7'yi",
  8: "8'i",
  9: "9'u",
  10: "10'u",
  11: "valeyi",
  12: "kızı",
  13: "papazı",
};
/** The form before "sonra": "3'ten sonra", "astan sonra". */
const FROM: Record<number, string> = {
  0: "jokerden",
  1: "astan",
  2: "2'den",
  3: "3'ten",
  4: "4'ten",
  5: "5'ten",
  6: "6'dan",
  7: "7'den",
  8: "8'den",
  9: "9'dan",
  10: "10'dan",
  11: "valeden",
  12: "kızdan",
  13: "papazdan",
};

const rankLabel = (rank: number): string => LABELS[rank] ?? String(rank);
const rankName = (rank: number): string => NAMES[rank] ?? String(rank);
const theRank = (rank: number): string => OBJECT[rank] ?? String(rank);
const fromRank = (rank: number): string => FROM[rank] ?? String(rank);
const list = (items: string[]): string =>
  new Intl.ListFormat("tr", { type: "conjunction" }).format(items);
/** Only the last rank of a list takes the ending: "3, 4 ve 5'ten". */
const fromRanks = (ranks: number[]): string =>
  list(ranks.map((rank, index) => (index === ranks.length - 1 ? fromRank(rank) : rankName(rank))));
const capital = (text: string): string => text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);

export const tr: Texts = {
  code: "tr",
  rankLabel,
  rankName,
  countWord: (seconds) => `${COUNT[seconds] ?? seconds} Mississippi`,

  common: {
    close: "Kapat",
    back: "Başa dön",
    guest: "Misafir",
    you: "Sen",
    about: (topic) => `Yardım: ${topic}`,
    left: "kaldı",
  },

  crash: {
    title: "Bu sayfa çalışmayı durdurdu",
    text: "Masadaki yerin ve kartların güvende. Devam etmek için sayfayı yenile.",
    reload: "Yenile",
  },

  topBar: {
    home: "Thirteen Mississippi, ana sayfa",
    rules: "Nasıl oynanır",
    settings: "Ayarlar",
  },

  home: {
    chooseName: "Bir ad seç",
    intro:
      "2 ila 4 kişilik bir aile kart oyunu. Ortak yığınlar astan papaza kadar sırayla büyür. Kendi stoğunu ilk bitiren kazanır.",
    friends: "Arkadaşlarla oyna",
    quick: "Oyuncu bul",
    solo: "Tek başına oyna",
    opening: "Masa açılıyor",
    searching: "Masa aranıyor",
    gotCode: "Kodun var mı?",
    join: "Katıl",
    badCode: (length) => `Masa kodu ${length} harflidir, örneğin BRDGS.`,
    firstTime: "İlk kez mi oynuyorsun?",
    lesson: "İki dakikalık dersi al",
    or: "ya da",
    training: "antrenman oyunu oyna",
    whoPlays: "Kim oynuyor?",
    continue: "Devam",
    done: "Tamam",
  },

  errors: {
    offline: "Bağlantı yok. İnternetini kontrol edip yeniden dene.",
    tooMany: "Az önce çok fazla masa açtın. Bir dakika bekleyip yeniden dene.",
    failed: "Masa açılamadı. Yeniden dene.",
  },

  solo: {
    title: "Tek başına oyna",
    rivals: "Masadaki botlar",
    level: "Ne kadar iyi oynasınlar",
    levelHelp:
      "Kolay botlar oynayabildiklerini oynar ve sık sık fırsat kaçırır. Orta botlar stok kartlarına giden yolu planlar. Zor botlar senin stoğunu da izler ve önünü kesmeye çalışır.",
    stock: "Her stoktaki kart sayısı",
    coach: "Antrenman",
    coachHelp:
      "Koç her turda en iyi hamleyi işaretler ve nedenini söyler. Yine de istediğini oynayabilir, oyun sırasında koçu kapatabilirsin.",
    start: "Kartları dağıt",
  },

  levels: { easy: "Kolay", medium: "Orta", hard: "Zor" },

  lobby: {
    waitingTitle: "İkinci oyuncu bekleniyor",
    startsIn: (seconds) => `Oyun ${seconds} saniye sonra başlıyor`,
    waitingText:
      "Oyuncu bul düğmesine basan herkes buraya gelebilir. İstersen bir bot ekleyip başlayabilirsin.",
    startsText: "O zamana kadar başkaları da oturabilir.",
    seats: "Masadakiler",
    watching: (count) => `${count} kişi izliyor`,
    freeSeat: "Boş yer",
    addBot: "Bot ekle:",
    sitDown: "Otur",
    start: "Kartları dağıt",
    needSecond: "İkinci bir oyuncu gerekiyor",
    noHost: "Masa sahibi bekleniyor.",
    hostStarts: (name) => `Oyunu ${name} başlatacak.`,
    table: "Masa",
    copy: "Davet bağlantısını kopyala",
    copied: "Bağlantı kopyalandı",
    share: "Paylaş",
    shareText: "Gel, kart oynayalım",
    qr: "Davet bağlantısının QR kodu",
    scan: "Aynı odada mısınız? Katılmak için okutun.",
    noteYou: "sen",
    noteHost: "masa sahibi",
    noteAway: "uzakta",
    noteBot: { easy: "kolay bot", medium: "orta bot", hard: "zor bot" },
    wins: (count) => `${count} galibiyet`,
    remove: (name) => `Masadan çıkar: ${name}`,
    rules: "Bu masanın kuralları",
    stock: "Her stoktaki kart sayısı",
    stockHelp: "Aile klasiği 13 karttır. 5 kartla oyun çabuk biter, 18 kartla bütün akşam sürer.",
    time: "Tur süresi",
    timeHelp: "Süre dolunca tur kendiliğinden biter. Son 13 saniye Mississippi diye sayılır.",
    timeLabels: { 0: "Kapalı", 30: "30 sn", 60: "1 dk", 120: "2 dk" },
    emptyDeck: "Çekme destesi bitince",
    emptyDeckHelp:
      "Yalnızca karıştırılacak bitmiş yığın kalmadığında önemlidir. Ödünç alırken her stoğun altından aynı sayıda kart alınır.",
    borrow: "Stoklardan ödünç al",
    draw: "Berabere bitir",
    lastJoker: "Kazanmak için son joker örtülmeli",
    lastJokerHelp:
      "Stoğun son kartı jokerse, sahibi ancak joker örtülünce kazanır. Kapalıyken jokeri oynadığı anda kazanır.",
    openStock: "Oyuncular kendi stoğuna bakabilir",
    openStockHelp:
      "Çocuklar ve yeni başlayanlar için iyidir. Sıra değişmez ve yalnızca en üstteki kart oynanabilir.",
    coach: "Oyuncular koçu kullanabilir",
    coachHelp: "Koç en iyi hamleyi işaretler ve açıklar. Herkes onu kendi ekranında açabilir.",
    slowBots: "Botlar yavaş oynasın",
    slowBotsHelp:
      "Herkes izleyebilsin diye botun her hamlesinden sonra yaklaşık iki saniye beklenir.",
  },

  result: {
    label: "Sonuç",
    draw: "Bu oyunu kimse kazanmadı",
    drawText: "Çekme destesi bitti ve kimse devam edemedi.",
    youWin: "Kazandın!",
    wins: (name) => `${name} kazandı`,
    allPlayed: "bütün kartlar oynandı",
    left: (count) => `${count} kaldı`,
    again: "Yeniden oyna",
    waitingFor: (names) => `Beklenen: ${list(names)}`,
    change: "Masayı değiştir",
    leave: "Ayrıl",
  },

  table: {
    sitDown: "Otur",
    open: "Açık masa",
    solo: "Botlara karşı",
    training: "Antrenman",
    watching: "izliyorsun",
    react: "Tepki ver",
    chat: "Sohbet",
    unread: "Sohbet, yeni mesajlar",
    leave: "Masadan ayrıl",
    coachOn: "Koçu aç",
    coachOff: "Koçu kapat",
    lost: "Bağlantı koptu. Yeniden deneniyor.",
    autopilot: "Masa şu an senin yerine oynuyor.",
    resume: "Oyuna dön",
    notices: {
      "illegal-move": "Bu hamle artık mümkün değil.",
      "not-allowed": "Bu şu anda mümkün değil.",
      "slow-down": "Biraz yavaşla.",
      removed: null,
    },
    stockTitle: "Stoğun",
    stockText: "Yukarıdan aşağıya. Sıra böyle kalır.",
    leaveTitle: "Masadan ayrılıyor musun?",
    leavePlaying: "Kartlarını sonuna kadar bir bot oynar ve onları geri alamazsın.",
    leaveSolo: "Bu oyun burada biter.",
    leaveText: "Aynı bağlantıyla geri gelebilirsin.",
    leaveYes: "Ayrıl",
    leaveNo: "Kal",
    chatTitle: "Masa sohbeti",
    chatEmpty: "Henüz kimse bir şey yazmadı. İlk sen yaz.",
    chatPlaceholder: "Bir şey yaz",
    chatLabel: "Mesaj",
    send: "Gönder",
    goneTitle: "Bu masa artık yok",
    goneText: "Bir süre kimse gelmezse masalar kapanır. Kodu kontrol et ya da yeni bir masa aç.",
    leftTitle: "Masadan ayrıldın",
    leftText: "Geri dönmek istersen bağlantıyı yeniden aç.",
    removedTitle: "Masadan çıkarıldın",
    removedText: "Masa sahibi seni bu masadan çıkardı.",
    loading: "Masaya gidiliyor",
    missingTitle: "Burada bir şey yok",
    missingText: "Böyle bir sayfa yok.",
  },

  game: {
    others: "Diğer oyuncular",
    river: "Ortak yığınlar",
    yours: "Kartların",
    hand: "Elin",
    handCard: (rank) => `El kartı: ${rankName(rank)}`,
    sharedPile: (pile, shown, needed) =>
      `${pile}. ortak yığın: ${shown}, sırada ${rankName(needed)}`,
    empty: "boş",
    jokerAs: (rank) => `${rankName(rank)} yerine joker`,
    next: (rank) => `Şimdi ${rankLabel(rank)}`,
    sidePile: (pile, contents) => `${pile}. yan yığının: ${contents}`,
    sideContents: (count, rank) => `${count} kart, en üstte ${rankName(rank)}`,
    cards: (count) => `${count} kart`,
    endTurn: "Turu bitir",
    endHere: "Bitir",
    stockpile: (count, rank) =>
      `Stoğun: ${count} kart kaldı${rank === null ? "" : `, en üstte ${rankName(rank)}`}`,
    tuck: "Alta koy",
    look: "Bak",
    deck: "Çekme destesi",
    inHand: (count) => `Elinde ${count}`,
    away: "uzakta",
    autopilot: "otomatik",
    sidePiles: "Yan yığınlar",
    ofRank: (count, rank) => `${count} tane ${rankName(rank)}`,
    onlyHand: "Turu yalnızca elindeki bir kart bitirebilir.",
    chooseFirst: "Önce bir kart seç.",
    stockWarning: "Stoğundaki kart hâlâ oynanabilir.",
    keepPlaying: "Oynamaya devam et",
    coverJoker: (rank) => `Devam etmek için jokerini ört. Sana ${rankName(rank)} lazım.`,
    withSelection: "Nehirdeki bir yığına oyna ya da aşağıda bu kartla turu bitir.",
    yourTurn: "Sıra sende.",
    yourTurnLong: "Sıra sende. Oynayabildiklerini oyna, sonra elinden bir kart bırakıp turu bitir.",
    somebody: "Biri",
    starts: (name) => (name === null ? "Sen başlıyorsun." : `${name} başlıyor.`),
    problems: (problem, card, needed, pile) => {
      switch (problem) {
        case "wrong-rank":
          return pile === 0
            ? "Yeni bir yığın as ile başlar."
            : `Bu yığına ${rankName(needed)} lazım.`;
        case "double-joker":
          return `Joker jokeri örtemez. Buraya ${rankName(needed)} lazım.`;
        case "no-cover":
          return `Jokeri orada örtebilmek için sana ${rankName((needed % 13) + 1)} lazım.`;
        case "cover-needed":
          return `${card === null ? "Bu kartı" : capital(theRank(card))} sakla. Jokerini örtmek için lazım.`;
        case "no-card":
          return "O kart artık orada değil.";
      }
    },
    discardProblems: (problem, rank) => {
      switch (problem) {
        case "open-joker":
          return "Turu bitirmeden önce jokerini ört.";
        case "wrong-pile":
          return rank === null
            ? "Bu kart oraya konmaz."
            : `Bu yan yığına yalnızca ${rankName(rank)} ve joker konur.`;
        case "no-card":
          return "O kart artık orada değil.";
      }
    },
    event: (event, name, rank) => {
      const sentence = (action: string, ending: string) =>
        name === null ? `${capital(action)}${ending}n.` : `${name} ${action}${ending}.`;
      switch (event.type) {
        case "play": {
          const what = rank === 0 ? `${rankName(event.as)} yerine joker` : rankName(event.as);
          const from = { stock: "stoğundan ", aux: "yan yığından ", hand: "" };
          return sentence(`${from[event.from]}${what} oyna`, "dı");
        }
        case "discard":
          return rank === null
            ? sentence("stoğunun altına bir kart koy", "du")
            : sentence(`yan yığına ${rankName(rank)} koy`, "du");
        case "borrow":
          return `Çekme destesi bitti. Her stoktan ${event.each} kart alındı.`;
        case "recycle":
          return "Bitmiş yığınlar karıştırılıp çekme destesine eklendi.";
        default:
          return null;
      }
    },
  },

  coach: {
    move: ({ rank, as, from, to, pile }) => {
      if (to === "stock") return `${capital(theRank(rank))} stoğunun altına koy.`;
      if (to === "aux") return `Turu bitir: ${theRank(rank)} ${pile}. yan yığına koy.`;
      const what = rank === 0 && as !== null ? `jokeri ${rankName(as)} yerine` : theRank(rank);
      const source = { stock: "stoğundaki ", aux: "yan yığındaki ", hand: "" };
      return `${capital(source[from] + what)} ${pile}. yığına oyna.`;
    },
    why: (reason, _rank, nameOf) => {
      switch (reason.kind) {
        case "win":
          return "Bununla oyunu kazanıyorsun!";
        case "stock":
          return "Stok her zaman önce gelir. Yalnızca stoğunu bitiren kazanır.";
        case "cover":
          return "Devam etmeden önce jokerin örtülmesi gerekir.";
        case "towards":
          return `${capital(fromRanks(reason.ranks))} sonra sıra stoğundaki karta gelir: ${rankName(reason.goal)}.`;
        case "empty-hand":
          return "Elindeki bütün kartları oynayabilirsin. Sonra altı yeni kart çekip devam edersin.";
        case "block":
          return `${nameOf(reason.rival)} oraya ${rankName(reason.rank)} oynamayı bekliyor. Yeri önce sen kap.`;
        case "free-pile":
          return "Böylece bir yan yığın boşalır ve yeniden her kartı alabilir.";
        case "side-card":
          return "Yan yığınlar çabuk dolar. Başkasına yaramadığı sürece oradan oyna.";
        case "hand-card":
          return "Elinden şimdi bir kart eksilirse gelecek turda bir yeni kart çekersin.";
        case "discard": {
          const how = {
            "same-rank":
              "Bu yığın zaten aynı kartları topluyor, böylece başka bir yığın harcanmaz.",
            "new-pile": "Oynayacak daha iyi bir şey kalmadı ve en az işine yarayacak kart bu.",
            tuck: "Kartlarının hiçbiri bir yan yığına konamıyor.",
          }[reason.how];
          if (!reason.held) return how;
          const { rank: held, rival, opens } = reason.held;
          return `${how} ${capital(theRank(held))} şimdilik tut, yoksa ${nameOf(rival)} ${rankName(opens)} oynayabilir.`;
        }
      }
    },
  },

  learn: {
    step: (step, count) => `Adım ${step} / ${count}`,
    done: "Bitti",
    skip: "Atla",
    nudge: "Bu da olur, ama önce işaretli kartı dene.",
    steps: [
      "Sağda stoğun duruyor. Hepsini oynarsan kazanırsın. Önce as kartına, sonra nehirdeki ilk yığına dokun.",
      "Nehirdeki yığınlar astan papaza kadar sırayla büyür ve herkesindir. Buna 2 lazım. Elinde bir tane var.",
      "Şimdi sıra stoğundaki 3'te.",
      "Hiçbir yerde 4 yok ama bir jokerin var. Onu örtecek sonraki kart hazırsa joker her kartın yerine geçer. Senin 5'in hazır.",
      "Jokeri 5 ile ört. Bunu her zaman aynı turda yapman gerekir.",
      "Oynanacak başka kart kalmadı. Turu bitirmek için elinden bir kartı yan yığına koy. Her yan yığında yalnızca aynı kartlar toplanır.",
      "Lou ikinci yığına kız oynadı. Son kartın papaz. Yığını tamamla!",
    ],
    doneTitle: "Bütün bir oyun buydu",
    doneText:
      "Gerçek oyun, stokta daha çok kartla başlar. Elindeki bütün kartları oynarsan altı yeni kart çekip devam edersin. Antrenman oyununda koç hep yanındadır.",
    training: "Antrenman oyunu oyna",
    rules: "Bütün kuralları oku",
    again: "Bir kez daha",
  },

  rules: {
    title: "Nasıl oynanır",
    yes: "Evet.",
    no: "Hayır.",
    goal: "Amaç",
    goalText:
      "Herkesin, en üstteki kartı açık duran bir stoğu vardır. Stoğunu ilk bitiren kazanır. Elinde ya da yan yığınlarında kalan kartlar önemli değildir.",
    river: "Nehir: ortak yığınlar",
    riverText:
      "Nehirde en çok dört yığın bulunur ve herkes bunlara kart ekler. Her yığın astan papaza kadar sırayla büyür. Kupa, maça, karo ya da sinek olması fark etmez. Papazdan sonra yığın akıp gider ve yeni bir as için yer açılır.",
    riverRight: "5'ten sonra 6 gelir.",
    riverWrong: "Hiçbir kart atlanamaz.",
    turn: "Senin turun",
    turnSteps: [
      "Elinde altı kart olana kadar kart çekersin.",
      "İstediğin kadar kart oyna: elinden, stoğunun üstünden ya da yan yığınlarının üstünden. Oynamak zorunda değilsin.",
      "Elindeki bütün kartları oynarsan hemen altı yeni kart çekersin.",
      "Turu bitirmek için elinden bir kart bırak: bir yan yığına ya da kapalı olarak stoğunun altına.",
    ],
    side: "Yan yığınlar",
    sideText:
      "Dört yan yığının var. Her birinde yalnızca aynı kartlar toplanır ve yalnızca en üstteki kart oynanabilir. Joker her yan yığına konabilir. Kartın hiçbir yan yığına konamıyorsa stoğunun altına gider.",
    jokers: "Jokerler",
    jokersText:
      "Joker, ortak yığında sıradaki kartın yerine geçer. Onu aynı turda bir sonraki gerçek kartla örtmen gerekir. Bu yüzden jokeri ancak o kart hazırsa oynayabilirsin.",
    jokerRight: "Joker 6 yerine geçer, 7 onu örter.",
    jokerWrong: "Joker jokeri örtemez.",
    jokerKing: "Papaz yerine geçerse, sonraki yığını başlatan gerçek bir as gerekir.",
    deck: "Çekme destesi bitince",
    deckText:
      "Bitmiş yığınlar karıştırılıp yeni deste olur. Bitmiş yığın yoksa her stoğun altından aynı sayıda kart alınır, ama son kart asla alınmaz. Bu mümkün değilse ya da kimse kart oynamadan üst üste beş kez olduysa oyun berabere biter.",
    lastJoker: "Jokerle kazanmak",
    lastJokerText: "Stoğundaki son kart jokerse, onu örttüğün anda kazanırsın.",
    note: "Son iki bölüm ev kuralıdır. Özel bir masanın sahibi bunları oyundan önce değiştirebilir.",
  },

  settings: {
    title: "Ayarlar",
    language: "Dil",
    name: "Adın",
    namePlaceholder: "Sana nasıl seslensinler?",
    animal: "Hayvanın",
    animals: {
      frog: "Kurbağa",
      catfish: "Yayın balığı",
      turtle: "Kaplumbağa",
      raccoon: "Rakun",
      heron: "Balıkçıl",
      gator: "Timsah",
    },
    colours: "Renkler",
    themes: { system: "Cihazım gibi", light: "Gündüz", dark: "Gece" },
    sound: "Ses",
    vibration: "Titreşim",
    warn: "Stok kartımı kaçırmadan önce uyar",
    warnHelp:
      "Stoğunun en üstteki kartı hâlâ ortak bir yığına oynanabilirken turu bitirirsen bir kez daha sorar.",
    stats: (won, played, bestStreak) =>
      `Bu cihazda ${played} oyun oynadın, ${won} kez kazandın${bestStreak > 1 ? `, en iyi serin ${bestStreak}` : ""}.`,
  },

  reactions: {
    splash: "Cup",
    clap: "İyi oynadın",
    laugh: "Ha ha",
    gasp: "Olamaz",
    hurry: "Hadi ama",
    heart: "Bayıldım",
  },
};
