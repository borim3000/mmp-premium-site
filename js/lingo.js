/* =========================================================
   Spatzolingo (seiten/lingo.html): unser Spatzenlingo aus Berlin in drei Runden
   1. Verbinden: 6 Wörter mit ihrer Übersetzung verbinden (falsch = 5 Sekunden mehr)
   2. Nur Spatzen wissen's: 6 Fragen, eine von vier Antworten ist echtes Spatzenlingo
   3. Satzbau: 3 Sätze aus Kärtchen legen
   In Runde 2 und 3 kostet jede falsche Antwort ein Herz. Bei 0 Herzen ist die Lektion vorbei.
   Geschafft: Zertifikat und Achievement "lingo". Bestzeit im Browser unter "mmp_lingo".
   ========================================================= */

// Wort, echtes Spatzenlingo, falsche Antworten (klingen auch nach wörtlicher Übersetzung)
const WOERTER = [
  ["Lock In", "Schliess ih", ["Sperr ii", "Iischliesse", "Bschlüss di"]],
  ["for real", "für echt", ["würkli", "für rial", "im Ernscht"]],
  ["lüge", "öle", ["flunkere", "schwindle", "lüüge"]],
  ["checken", "schlucke", ["prüefe", "abhake", "kontrolliere"]],
  ["Bro", "Spatz", ["Brüetsch", "Brüederli", "Kolleg"]],
  [
    "lowkey",
    "niedrigschlüssel",
    ["töifeschlüssel", "liislischlüssel", "chliischlüssel"],
  ],
  ["majestic", "majestätisch", ["königlich", "mega", "majestix"]],
  ["shoutout", "schrei use!", ["rüef use!", "brüel use!", "grüessli"]],
  ["say less", "seg weniger", ["säg nüt", "red weniger", "gnueg gseit"]],
  ["brainstorme", "hirnstürme", ["chopfgwitter", "hirnregne", "dänkstürme"]],
  ["rendez vous", "bring-eu", ["träffe-eu", "gib-eu", "mach-eu"]],
  [
    "spill the tea",
    "de Tee uusschütte",
    ["de Tee verschütte", "Tee spille", "Gossip mache"],
  ],
];
// Diese kommen immer in Runde 2, weil man sie nicht erraten kann
const SCHWER = ["checken", "lüge", "rendez vous", "lowkey"];

// Satzbau: englischer Satz, richtige Kärtchen in der richtigen Reihenfolge, falsche Kärtchen
const SAETZE = [
  [
    "Bro, spill the tea. For real.",
    ["Spatz", "de", "Tee", "uusschütte", "für", "echt"],
    ["Brüetsch", "verschütte", "würkli"],
  ],
  [
    "Lock in, bro. Say less.",
    ["Schliess", "ih", "Spatz", "seg", "weniger"],
    ["Sperr", "säg", "nüt"],
  ],
  [
    "Lowkey majestic, bro.",
    ["niedrigschlüssel", "majestätisch", "Spatz"],
    ["töifeschlüssel", "königlich", "Kolleg"],
  ],
  [
    "Shoutout! For real, bro.",
    ["schrei", "use!", "für", "echt", "Spatz"],
    ["rüef", "würkli", "Brüederli"],
  ],
  [
    "Brainstorme? Say less.",
    ["hirnstürme", "seg", "weniger"],
    ["dänkstürme", "säg", "nüt"],
  ],
];

const MATCH_COUNT = 6;
const QUIZ_COUNT = 6;
const BUILD_COUNT = 3;
const HEARTS = 3;
const PENALTY = 5; // Sekunden für einen falschen Versuch in Runde 1
const SAVE_KEY = "mmp_lingo";

const RICHTIG = [
  "Für echt!",
  "Majestätisch.",
  "Schrei use! Richtig.",
  "Seg weniger: stimmt.",
  "Spatz, du hesch's.",
];
const FALSCH = [
  "Nope, Spatz.",
  "Fast. Aber nöd ganz.",
  "Da het öpper z Berlin nöd ufpasst.",
];
// Spezielle Sprüche für bestimmte falsche Antworten
const SPRUCH = {
  töifeschlüssel: "Töifeschlüssel?! meinsch das ernst Spatz?",
};

const faah = "sound/faahhhh.mp3";
sfx.load(faah);

/* ---------- Hilfen ---------- */

const $ = (selector) => document.querySelector(selector);
const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clean = (word) => word.toLowerCase().replace(/[!?.,]/g, "");
const clock = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(
    2,
    "0"
  )}`;

function button(text, className) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = className;
  el.textContent = text;
  return el;
}

// kurz wackeln (Klasse neu setzen, damit es jedes Mal startet)
function shake(el) {
  el.classList.remove("is-shaking");
  void el.offsetWidth;
  el.classList.add("is-shaking");
}

/* ---------- Spielstand ---------- */

let game = null;
const status = $("[data-lingo-status]");

function load() {
  try {
    return JSON.parse(store.get(SAVE_KEY)) || {};
  } catch {
    return {};
  }
}
let saved = load();

/* ---------- Bildschirme ---------- */

const bar = $("[data-lingo-bar]");
const heartsEl = $("[data-lingo-hearts]");
const progressEl = $("[data-lingo-progress]");
const timeEl = $("[data-lingo-time]");
const feedback = $("[data-lingo-feedback]");
const STEPS = 1 + QUIZ_COUNT + BUILD_COUNT; // Runde 1 zählt als ein Schritt

function show(name) {
  document.querySelectorAll("[data-screen]").forEach((screen) => {
    screen.hidden = screen.dataset.screen !== name;
  });
  feedback.hidden = true;
  bar.hidden = !["match", "quiz", "build"].includes(name);
  // Karte wieder ganz zeigen, falls man nach unten gescrollt hat (z. B. auf dem Handy)
  const card = $(".lingo-game");
  if (card.getBoundingClientRect().top < 80)
    card.scrollIntoView({ block: "start" }); // 80: unter der Kopfzeile
  // Fokus auf die Überschrift, damit Tastatur und Screenreader mitkommen
  const title = $(`[data-screen="${name}"] h1, [data-screen="${name}"] h2`);
  if (title) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}

const HEART =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>';

function renderBar() {
  heartsEl.innerHTML = Array.from(
    { length: HEARTS },
    (_, i) =>
      `<span class="${i < game.hearts ? "is-full" : ""}">${HEART}</span>`
  ).join("");
  heartsEl.setAttribute(
    "aria-label",
    `${game.hearts} von ${HEARTS} Herzen übrig`
  );
  progressEl.style.transform = `scaleX(${game.step / STEPS})`;
}

function seconds() {
  return (performance.now() - game.started) / 1000 + game.penalty;
}

function tickClock() {
  if (!game || game.over) return;
  timeEl.textContent = clock(seconds());
  requestAnimationFrame(tickClock);
}

/* ---------- Start ---------- */

function start() {
  // Runde 2 bekommt die schweren Wörter plus zwei weitere, Runde 1 sechs von den übrigen
  const hard = WOERTER.filter(([word]) => SCHWER.includes(word));
  const rest = shuffle(WOERTER.filter(([word]) => !SCHWER.includes(word)));
  const quiz = shuffle([...hard, ...rest.slice(0, QUIZ_COUNT - hard.length)]);
  const match = rest.slice(
    QUIZ_COUNT - hard.length,
    QUIZ_COUNT - hard.length + MATCH_COUNT
  );
  game = {
    hearts: HEARTS,
    errors: 0,
    penalty: 0,
    step: 0,
    started: performance.now(),
    over: false,
    match,
    quiz,
    quizAt: 0,
    build: shuffle(SAETZE).slice(0, BUILD_COUNT),
    buildAt: 0,
    next: null,
  };
  renderBar();
  tickClock();
  startMatch();
}
document
  .querySelectorAll("[data-lingo-start]")
  .forEach((el) => el.addEventListener("click", start));

/* ---------- Runde 1: Verbinden ---------- */

let chosen = null; // angetippter Knopf, wartet auf sein Gegenstück

function startMatch() {
  show("match");
  chosen = null;
  const left = $('[data-match="en"]');
  const right = $('[data-match="sp"]');
  left.innerHTML = "";
  right.innerHTML = "";
  const add = (list, text, pair, side) => {
    const li = document.createElement("li");
    const el = button(text, "lingo-chip");
    el.dataset.pair = pair;
    el.dataset.side = side;
    el.addEventListener("click", () => choose(el));
    li.append(el);
    list.append(li);
  };
  shuffle(game.match).forEach(([word], i) => add(left, word, word, "en"));
  shuffle(game.match).forEach(([word, lingo]) => add(right, lingo, word, "sp"));
}

function choose(el) {
  if (!chosen) {
    chosen = el;
    el.classList.add("is-chosen");
    el.setAttribute("aria-pressed", "true");
    return;
  }
  if (chosen === el) {
    el.classList.remove("is-chosen");
    el.removeAttribute("aria-pressed");
    chosen = null;
    return;
  }
  if (chosen.dataset.side === el.dataset.side) {
    // gleiche Spalte: einfach wechseln
    chosen.classList.remove("is-chosen");
    chosen.removeAttribute("aria-pressed");
    chosen = el;
    el.classList.add("is-chosen");
    el.setAttribute("aria-pressed", "true");
    return;
  }
  const first = chosen;
  chosen = null;
  first.classList.remove("is-chosen");
  first.removeAttribute("aria-pressed");
  if (first.dataset.pair === el.dataset.pair) {
    [first, el].forEach((chip) => {
      chip.classList.add("is-done");
      chip.disabled = true;
    });
    sfx.play("sound/peep.mp3", { volume: 0.5, rate: 1.1 });
    status.textContent = `Richtig: ${first.textContent} und ${el.textContent}.`;
    if (document.querySelectorAll(".lingo-chip:not(.is-done)").length === 0) {
      game.step = 1;
      renderBar();
      setTimeout(startQuiz, 500);
    }
  } else {
    game.errors += 1;
    game.penalty += PENALTY;
    shake(first);
    shake(el);
    showPenalty();
    status.textContent = `Passt nicht zusammen. ${PENALTY} Sekunden mehr.`;
  }
}

// "+5 s" fliegt bei der Zeit hoch
function showPenalty() {
  const plus = document.createElement("span");
  plus.className = "lingo-penalty";
  plus.textContent = `+${PENALTY} s`;
  timeEl.parentElement.append(plus);
  setTimeout(() => plus.remove(), 900);
}

/* ---------- Runde 2: Nur Spatzen wissen's ---------- */

function startQuiz() {
  game.quizAt = 0;
  show("quiz");
  askQuiz();
}

function askQuiz() {
  const [word, lingo, wrong] = game.quiz[game.quizAt];
  $("[data-quiz-count]").textContent = `Frage ${
    game.quizAt + 1
  } von ${QUIZ_COUNT}`;
  $("[data-quiz-word]").textContent = word;
  const box = $("[data-quiz-options]");
  box.innerHTML = "";
  shuffle([lingo, ...wrong]).forEach((answer) => {
    const el = button(answer, "lingo-option");
    el.addEventListener("click", () => answerQuiz(el, answer, lingo));
    box.append(el);
  });
  box.querySelector("button").focus({ preventScroll: true });
}

function answerQuiz(el, answer, lingo) {
  const right = answer === lingo;
  document.querySelectorAll(".lingo-option").forEach((option) => {
    option.disabled = true;
    if (option.textContent === lingo) option.classList.add("is-right");
  });
  if (!right) el.classList.add("is-wrongpick");
  game.step += 1;
  game.quizAt += 1;
  const next = game.quizAt < QUIZ_COUNT ? askQuiz : startBuild;
  judge(right, SPRUCH[answer], `Richtig wär «${lingo}».`, next);
}

/* ---------- Runde 3: Satzbau ---------- */

const answerRow = $("[data-build-answer]");
const tileBox = $("[data-build-tiles]");
const checkButton = $("[data-build-check]");

function startBuild() {
  game.buildAt = 0;
  show("build");
  askBuild();
}

function askBuild() {
  const [sentence, words, wrong] = game.build[game.buildAt];
  $("[data-build-count]").textContent = `Satz ${
    game.buildAt + 1
  } von ${BUILD_COUNT}`;
  $("[data-build-sentence]").textContent = sentence;
  answerRow.innerHTML = "";
  tileBox.innerHTML = "";
  checkButton.disabled = true;
  shuffle([...words, ...wrong]).forEach((word) => {
    const tile = button(word, "lingo-tile");
    tile.addEventListener("click", () => {
      // zwischen Kärtchen-Stapel und Antwort hin und her
      (tile.parentElement === tileBox ? answerRow : tileBox).append(tile);
      checkButton.disabled = answerRow.children.length === 0;
      sfx.play("sound/peep.mp3", { volume: 0.25, rate: 1.4 });
    });
    tileBox.append(tile);
  });
}

checkButton.addEventListener("click", () => {
  const [, words] = game.build[game.buildAt];
  const given = [...answerRow.children].map((tile) => clean(tile.textContent));
  const right = given.join(" ") === words.map(clean).join(" ");
  const wrongTile = [...answerRow.children].find(
    (tile) => SPRUCH[clean(tile.textContent)]
  );
  [...answerRow.children, ...tileBox.children].forEach(
    (tile) => (tile.disabled = true)
  );
  checkButton.disabled = true;
  game.step += 1;
  game.buildAt += 1;
  const next = game.buildAt < BUILD_COUNT ? askBuild : finish;
  judge(
    right,
    wrongTile && SPRUCH[clean(wrongTile.textContent)],
    `Richtig wär «${words.join(" ")}».`,
    next
  );
});

/* ---------- Rückmeldung und Herzen ---------- */

function judge(right, special, solution, next) {
  const title = $("[data-feedback-title]");
  const text = $("[data-feedback-text]");
  feedback.classList.toggle("is-right", right);
  feedback.hidden = false;
  if (right) {
    title.textContent = pick(RICHTIG);
    text.textContent = "";
    sfx.play("sound/peep.mp3", { volume: 0.5, rate: 1.2 });
  } else {
    game.errors += 1;
    game.hearts -= 1;
    title.textContent = special || pick(FALSCH);
    text.textContent = solution;
    sfx.play(faah, { volume: 0.08 });
    shake(heartsEl);
  }
  renderBar();
  status.textContent = `${title.textContent} ${text.textContent}`;
  game.next = game.hearts <= 0 ? lose : next;
  const go = $("[data-feedback-next]");
  go.textContent = game.hearts <= 0 ? "Oh nein" : "Weiter";
  go.focus({ preventScroll: true });
  // auf dem Handy liegt die Rückmeldung oft unter dem Bildschirmrand
  feedback.scrollIntoView({
    block: "nearest",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
  });
}

$("[data-feedback-next]").addEventListener("click", () => {
  feedback.hidden = true;
  game.next();
});

function lose() {
  game.over = true;
  show("lost");
}

/* ---------- Geschafft: Zertifikat ---------- */

const LEVEL = { 3: "Majestätisch", 2: "Für echt", 1: "Niedrigschlüssel" };

function finish() {
  game.over = true;
  const time = seconds();
  const better = !saved.best || time < saved.best;
  if (better) saved.best = time;
  store.set(SAVE_KEY, JSON.stringify(saved));
  $("[data-cert-level]").textContent = LEVEL[game.hearts];
  $("[data-cert-time]").textContent = clock(time);
  $("[data-cert-hearts]").textContent = `${game.hearts} von ${HEARTS}`;
  $("[data-cert-errors]").textContent = game.errors;
  $("[data-cert-best]").textContent = better
    ? "Neue Bestzeit!"
    : `Deine Bestzeit: ${clock(saved.best)}`;
  $("[data-cert-name]").value = saved.name || "";
  show("done");
  unlock("lingo");
  showBest();
}

// Name aufs Zertifikat, bleibt fürs nächste Mal
$("[data-cert-name]").addEventListener("input", (event) => {
  saved.name = event.target.value.trim().slice(0, 24);
  store.set(SAVE_KEY, JSON.stringify(saved));
});

function showBest() {
  const best = $("[data-lingo-best]");
  best.hidden = !saved.best;
  if (saved.best) best.textContent = `Deine Bestzeit: ${clock(saved.best)}`;
}

showBest();
