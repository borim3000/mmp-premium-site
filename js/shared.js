/* =========================================================
   MMP Premium – Gemeinsam für alle Seiten (index.html und seiten/flappy.html)
   Achievements mit Zähler und Übersicht, Meldungen, kleine Hilfen.
   Wird vor dem seiteneigenen Skript geladen (js/script.js oder js/flappy.js).
   ========================================================= */

// Pfad zum Hauptordner der Website, egal ob die Seite selbst im Hauptordner liegt (index.html)
// oder im Ordner seiten/ (flappy.html). Bilder, Töne und PHP immer damit holen: asset("sound/peep.mp3")
const ROOT = new URL("../", document.currentScript.src).href;
const asset = (path) => ROOT + path;

// Kleine Hilfe für den Browser-Speicher (im privaten Fenster kann er fehlen)
const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* privates Fenster: gilt nur bis zum Neuladen */
    }
  },
};

/* ---------- Ton an/aus ----------
   Gilt für alle Sounds der Website (Achievements, Piepsen, Faahhhh, Klick-Cursor, Flappy Spatz,
   Spatzi Clicker, Legacy und Gewinnseite). Gespeichert im Browser unter "mmp_sound".
   Jeder Sound fragt vorher soundAllowed(). Umschalten: Lautsprecher oben rechts. */
const SOUND_KEY = "mmp_sound";
let soundOn = store.get(SOUND_KEY) !== "off";
const soundAllowed = () => soundOn;

function setSound(on) {
  soundOn = on;
  store.set(SOUND_KEY, on ? "on" : "off");
  document.querySelectorAll("[data-sound-toggle]").forEach(showSoundState);
  window.dispatchEvent(new Event("sound-change")); // laufende Sounds können stoppen
}
function showSoundState(button) {
  button.setAttribute("aria-pressed", String(soundOn));
  button.setAttribute(
    "aria-label",
    soundOn ? "Ton ausschalten" : "Ton einschalten"
  );
  button.classList.toggle("is-off", !soundOn);
}

// Lautsprecher in die Kopfzeile, links vom Achievement-Zähler
const SPEAKER =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="speaker" d="M3 9v6h4l5 4.5V4.5L7 9z"/>' +
  '<path class="speaker__waves" d="M15.5 8.2a5 5 0 0 1 0 7.6M18.2 5.5a9 9 0 0 1 0 13"/>' +
  '<path class="speaker__off" d="M16 9l6 6M22 9l-6 6"/></svg>';
document.querySelectorAll(".site-header__actions").forEach((actions) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "sound-toggle";
  button.dataset.soundToggle = "";
  button.innerHTML = SPEAKER;
  showSoundState(button);
  button.addEventListener("click", () => {
    setSound(!soundOn);
    if (soundOn) playPeepOnce(); // kurz hören, dass der Ton wieder an ist
  });
  actions.prepend(button);
});

/* ---------- Kurze Soundeffekte (Web Audio) ----------
   Piepsen, Achievement-Ton und die Sounds in den Spielen. Jede Datei wird einmal geladen und
   im Speicher gehalten, dann kostet jedes Abspielen fast nichts. Vorher wurde für jeden Piepser
   ein neues <audio> erzeugt: Safari lädt die Datei dann jedes Mal neu, das liess die Spiele ruckeln.
   Gebrauch: sfx.play("sound/peep.mp3", { volume: 0.6, rate: 1.05 }). Fragt selbst soundAllowed().
   Lange Sounds mit Steuerung (Faahhhh, Tweaker) laufen weiter über <audio>.
   Gegen komische Töne beim Dauerklicken: höchstens VOICES gleiche Sounds gleichzeitig
   (der älteste wird kurz ausgeblendet), und ein Begrenzer am Schluss, damit es nie übersteuert. */
const sfx = (() => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const VOICES = 3;
  let ctx = null;
  let out = null; // alles läuft hier durch: Begrenzer -> Lautsprecher
  const playing = new Map(); // Pfad -> laufende Sounds, älteste zuerst
  const files = new Map(); // Pfad -> Promise mit den Rohdaten
  const buffers = new Map(); // Pfad -> fertig dekodierter Ton

  // Safari (vor allem iPhone) gibt Ton erst frei, wenn der Kontext in einem Klick/Tipp gestartet wird
  function unlock() {
    if (!AudioCtx) return;
    if (!ctx) {
      ctx = new AudioCtx();
      out = ctx.createDynamicsCompressor();
      out.threshold.value = -12;
      out.knee.value = 6;
      out.ratio.value = 12;
      out.attack.value = 0.002;
      out.release.value = 0.15;
      out.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  ["pointerdown", "touchend", "keydown", "click"].forEach((type) =>
    window.addEventListener(type, unlock, { capture: true, passive: true })
  );

  // Datei schon beim Laden der Seite holen, dekodiert wird nach dem ersten Klick
  function load(path) {
    if (!files.has(path)) {
      files.set(
        path,
        fetch(asset(path))
          .then((response) => response.arrayBuffer())
          .catch(() => null)
      );
    }
    return files.get(path);
  }
  async function buffer(path) {
    if (buffers.has(path)) return buffers.get(path);
    const data = await load(path);
    if (!data || !ctx) return null;
    // Rückruf-Form von decodeAudioData, die kann auch älteres Safari
    const decoded = await new Promise((resolve) =>
      ctx.decodeAudioData(data.slice(0), resolve, () => resolve(null))
    );
    if (decoded) buffers.set(path, decoded);
    return decoded;
  }
  function start(path, decoded, volume, rate) {
    const t = ctx.currentTime;
    const voices = playing.get(path) || [];
    // zu viele gleichzeitig: den ältesten sanft ausblenden (hart abschneiden knackt)
    while (voices.length >= VOICES) {
      const old = voices.shift();
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setValueAtTime(old.gain.gain.value, t);
      old.gain.gain.linearRampToValueAtTime(0, t + 0.03);
      old.source.stop(t + 0.035);
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = decoded;
    source.playbackRate.value = rate; // schneller = höher
    gain.gain.value = volume;
    source.connect(gain).connect(out);
    const voice = { source, gain };
    voices.push(voice);
    playing.set(path, voices);
    source.onended = () => {
      const i = voices.indexOf(voice);
      if (i >= 0) voices.splice(i, 1);
    };
    source.start(t);
  }
  function play(path, { volume = 1, rate = 1 } = {}) {
    if (!soundOn || !AudioCtx) return;
    unlock();
    if (!ctx || ctx.state === "closed") return;
    const go = () => {
      const ready = buffers.get(path);
      if (ready) start(path, ready, volume, rate);
      else
        buffer(path).then(
          (decoded) => decoded && start(path, decoded, volume, rate)
        ); // erstes Mal: kurz dekodieren
    };
    if (ctx.state === "running") go();
    else {
      // Kontext startet gerade (erster Klick): kurz warten. Ohne Klick startet er nie,
      // dann fällt der Ton weg, statt Minuten später nachzukommen.
      const asked = performance.now();
      ctx
        .resume()
        .then(() => performance.now() - asked < 300 && go())
        .catch(() => {});
    }
  }
  return { load, play, context: () => ctx };
})();
sfx.load("sound/peep.mp3");
sfx.load("sound/achievement.mp3");

// Kurzes Piepsen als Bestätigung (Willkommen, Ton wieder an)
function playPeepOnce() {
  sfx.play("sound/peep.mp3", { volume: 0.6 });
}

/* ---------- Pixel-Mauszeiger (Klick-Cursor bei ISE MAA, Spatzi Clicker) ----------
   Gezeichnet aus diesem Pixelraster: B = schwarz, W = weiss, G = grau (Schatten). */
const HAND = [
  "......BB..........",
  ".....BWGB.........",
  ".....BWGB.........",
  ".....BWGB.........",
  ".....BWGB.........",
  ".....BWGBBB.......",
  ".....BWGBWGBBB....",
  ".....BWGBWGBWGBB..",
  ".BBB.BWGBWGBWGBGB.",
  ".BWGBBWWWWWWWGBWGB",
  ".BGWGBWWWWWWWWWWGB",
  "..BGGBWWWWWWWWWWGB",
  "...BWWWWWWWWWWWWGB",
  "...BGWWWWWWWWWWWGB",
  "....BWWWWWWWWWWGB.",
  "....BGWWWWWWWWWGB.",
  ".....BWWWWWWWWGB..",
  ".....BGWWWWWWWGB..",
  "......BWWWWWWGB...",
  "......BGGGGGGGB...",
  "......BBBBBBBBB...",
];

function pixelSvg(rows) {
  const colors = { B: "#111", W: "#fff", G: "#cfcfcf" };
  const w = rows[0].length;
  let rects = "";
  rows.forEach((row, y) => {
    // gleiche Pixel nebeneinander als ein Rechteck (weniger Elemente)
    row.replace(/(B+|W+|G+)/g, (run, _m, x) => {
      rects += `<rect x="${x}" y="${y}" width="${
        run.length
      }" height="1" fill="${colors[run[0]]}"/>`;
      return run;
    });
  });
  return `<svg viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

// Fortschrittsbalken über transform statt width: der Browser muss dafür nichts neu anordnen
function setBar(el, progress) {
  if (el) el.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
}

// Klick neben ein Pop-up schliesst es. Geprüft wird die Klickposition: Ein Klick auf den
// Innenrand des Pop-ups trifft technisch auch das Pop-up selbst und soll es nicht schliessen.
function closeOnBackdrop(dialog) {
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= r.left &&
      event.clientX <= r.right &&
      event.clientY >= r.top &&
      event.clientY <= r.bottom;
    if (!inside) dialog.close();
  });
}

/* ---------- Achievements (vorerst im Browser gespeichert) ----------
   Später: in unlock() zusätzlich an PHP schicken (Accounts). */

// name: Titel, done: steht da, wenn gefunden, hint: Tipp, solange noch nicht gefunden
const ACHIEVEMENTS = {
  faahhhh: {
    name: "FAAHHHH",
    done: "Den Knopf gedrückt, den man nicht drücken soll.",
    hint: "Manche Knöpfe sollte man besser nicht drücken.",
  },
  geheimfoto: {
    name: "Geheimfoto",
    done: "Den Vogel so lange genervt, bis er etwas zeigt.",
    hint: "Der goldene Vogel mag Aufmerksamkeit.",
  },
  daumen: {
    name: "Daumen gedrückt",
    done: "Für Cuschinar Difficil die Daumen gedrückt.",
    hint: "Ganz am Schluss kannst du uns nachträglich die Daumen drücken.",
  }, // wird beim Finale (Multimedia Award 2026) freigeschaltet
  ende: {
    name: "Ganz unten",
    done: "Bis ans Ende gescrollt.",
    hint: "Durchhalten lohnt sich.",
  },
  legacy: {
    name: "Legacy",
    done: "Das alte Gewinnspiel gefunden.",
    hint: "Unser Name hat eine Vergangenheit.",
  },
  jackpot: {
    name: "Jackpot",
    done: "Mit einem Prozent Chance gewonnen.",
    hint: "Dafür braucht es Glück. Viel Glück.",
  }, // wird in seiten/win.html freigeschaltet
  flappy: {
    name: "Flappy Spatz",
    done: "Den pinken Spatz gefunden und abgehoben.",
    hint: "Nicht jeder Spatz ist aus Gold.",
  }, // wird in seiten/flappy.html freigeschaltet
  flappy10: {
    name: "Vielflieger",
    done: "10 Punkte in Flappy Spatz geschafft.",
    hint: "Übung macht den Meisterflieger.",
  }, // wird in flappy.js freigeschaltet (FLAPPY_GOAL)
  spatzi: {
    name: "Krümelmonster",
    done: "Hinter den Cookies den Spatzi Clicker gefunden.",
    hint: "Schau mal, was hinter den Cookies steckt.",
  }, // wird in seiten/spatzi.html freigeschaltet
  spatzimillion: {
    name: "Spatzen-Millionär",
    done: "Eine Million Spatzen im Spatzi Clicker gesammelt.",
    hint: "Klick, klick, klick … und dann noch ein paar Millionen Mal.",
  }, // wird in spatzi.js freigeschaltet
  regenbogen: {
    name: "Regenbogenjäger",
    done: "Einen Regenbogenwurm gefangen.",
    hint: "Im Spatzi Clicker kriecht ab und zu etwas Buntes vorbei.",
  }, // wird in spatzi.js freigeschaltet (catchWorm)
  lingo: {
    name: "Lingo-Spatz",
    done: "Das Spatzenlingo-Zertifikat geholt.",
    hint: "In Berlin entstand eine eigene Sprache. Sprichst du sie?",
  }, // wird in lingo.js freigeschaltet
};
const STORAGE_KEY = "mmp_achievements";

function loadUnlocked() {
  try {
    // nur Achievements, die es noch gibt (alte, z. B. "insidejoke", fallen weg, sonst stimmt der Zähler nicht)
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    return new Set(saved.filter((key) => key in ACHIEVEMENTS));
  } catch {
    return new Set();
  }
}
const unlocked = loadUnlocked();
const achievementsTotal = Object.keys(ACHIEVEMENTS).length;

function updateCounter() {
  document.querySelector(
    "[data-achievement-count]"
  ).textContent = `${unlocked.size}/${achievementsTotal}`;
  renderAchievements();
}

function unlock(key) {
  if (!ACHIEVEMENTS[key] || unlocked.has(key)) return;
  unlocked.add(key);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlocked]));
  } catch {
    /* privates Fenster */
  }
  updateCounter();
  playAchievementSound();
  toast("Achievement gefunden", ACHIEVEMENTS[key].name, "achievement");
}

// Ton beim Finden (Browser blockieren Ton ohne vorherigen Klick: dann eben still)
function playAchievementSound() {
  sfx.play("sound/achievement.mp3", { volume: 0.7 });
}

/* Meldung unten links. type "achievement": mit goldenem Stern und Name gross.
   Verschwindet nach 4,5 Sekunden, der Balken unten zeigt die Zeit. */
const TOAST_TIME = 4500;
function toast(title, text, type = "info") {
  const box = document.createElement("div");
  box.className = `toast toast--${type}`;
  box.style.setProperty("--toast-time", `${TOAST_TIME}ms`);
  if (type === "achievement") {
    const icon = document.createElement("span");
    icon.className = "toast__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.4 6.7L12 17.3l-6 3.4 1.4-6.7-5.1-4.6 6.8-.7z"/></svg>';
    box.append(icon);
  }
  const body = document.createElement("div");
  body.className = "toast__body";
  const label = document.createElement("small");
  label.className = "toast__label";
  label.textContent = title;
  const main = document.createElement("strong");
  main.className = "toast__text";
  main.textContent = text;
  const bar = document.createElement("span");
  bar.className = "toast__bar";
  bar.setAttribute("aria-hidden", "true");
  body.append(label, main);
  box.append(body, bar);
  document.querySelector("[data-toasts]").append(box);
  setTimeout(() => {
    box.classList.add("is-leaving"); // rausgleiten, dann entfernen
    setTimeout(() => box.remove(), 350);
  }, TOAST_TIME);
}

/* ---------- Achievements-Übersicht (Pop-up) ---------- */

const achievementsDialog = document.querySelector("[data-achievements-dialog]");

function renderAchievements() {
  const list = achievementsDialog.querySelector("[data-achievements-list]");
  const items = Object.entries(ACHIEVEMENTS).map(([key, a]) => {
    const found = unlocked.has(key);
    const li = document.createElement("li");
    li.className = `achievement${found ? " is-found" : ""}`;
    const icon = document.createElement("span");
    icon.className = "achievement__icon";
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("strong");
    title.textContent = found ? a.name : "???";
    const status = document.createElement("span");
    status.className = "visually-hidden";
    status.textContent = found ? "gefunden" : "noch nicht gefunden";
    const text = document.createElement("span");
    text.className = "achievement__text";
    text.textContent = found ? a.done : `Tipp: ${a.hint}`;
    title.append(" ", status);
    li.append(icon, title, text);
    return li;
  });
  list.replaceChildren(...items);
  achievementsDialog.querySelector("[data-achievements-summary]").textContent =
    unlocked.size === achievementsTotal
      ? "Alle gefunden. Respekt!"
      : `${unlocked.size} von ${achievementsTotal} gefunden`;
  setBar(
    achievementsDialog.querySelector("[data-achievements-progress]"),
    unlocked.size / achievementsTotal
  );
  // "Nochmal neu suchen" nur zeigen, wenn alle gefunden sind
  resetBox.hidden = unlocked.size < achievementsTotal;
  showResetStep(false);
}

/* ---------- Alle gefunden: nochmal neu suchen ---------- */

const resetBox = achievementsDialog.querySelector("[data-achievements-reset]");
const resetStart = resetBox.querySelector("[data-reset-start]");
const resetConfirmBox = resetBox.querySelector("[data-reset-confirm-box]");

// false: nur der Link, true: Frage "Wirklich?" mit Ja/Abbrechen
function showResetStep(confirming) {
  resetStart.hidden = confirming;
  resetConfirmBox.hidden = !confirming;
}

resetStart.addEventListener("click", () => {
  showResetStep(true);
  resetBox.querySelector("[data-reset-confirm]").focus();
});
resetBox.querySelector("[data-reset-cancel]").addEventListener("click", () => {
  showResetStep(false);
  resetStart.focus();
});
resetBox.querySelector("[data-reset-confirm]").addEventListener("click", () => {
  unlocked.clear();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* privates Fenster */
  }
  // Seiten können darauf reagieren (index.html: "Ganz unten" neu scharf machen)
  window.dispatchEvent(new Event("achievements-reset"));
  updateCounter(); // Zähler auf 0 und Liste neu
  toast("Zurückgesetzt", "Viel Spass beim Suchen!");
});

// Liste unten ausblenden, solange man noch weiterscrollen kann
const achievementList = achievementsDialog.querySelector(
  "[data-achievements-list]"
);
function updateListFade() {
  achievementList.classList.toggle(
    "has-more",
    achievementList.scrollTop + achievementList.clientHeight <
      achievementList.scrollHeight - 4
  );
}
achievementList.addEventListener("scroll", updateListFade, { passive: true });

document
  .querySelector("[data-achievements-open]")
  .addEventListener("click", () => {
    achievementsDialog.showModal();
    achievementList.scrollTop = 0;
    updateListFade();
  });
closeOnBackdrop(achievementsDialog);

// In einem anderen Tab freigeschaltet (win.html, flappy.html): hier gleich nachführen
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY) return;
  loadUnlocked().forEach((key) => unlocked.add(key));
  updateCounter();
});

updateCounter();

/* ---------- Willkommen (erster Besuch) ----------
   Kurzer Hinweis: mit Ton und am besten auf dem Laptop. Der Klick auf einen der Knöpfe
   erlaubt dem Browser auch gleich, Ton abzuspielen (ohne Klick blockieren Browser Ton).
   Kommt nur einmal (gespeichert unter "mmp_welcome"), auf jeder Seite mit shared.js,
   ausser die Seite hat <body data-no-welcome> (z. B. Datenschutz).
   Nochmals öffnen: «Cookies» im Footer (data-welcome-open), dort ist auch der Weg zum Spatzi Clicker.
   Escape schliesst absichtlich nicht: es braucht einen Klick. */
const WELCOME_KEY = "mmp_welcome";
const COOKIE =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path class="cookie" d="M12 2.5a9.5 9.5 0 1 0 9.4 10.9 3 3 0 0 1-3.6-3.3 3 3 0 0 1-3.5-3.6A3 3 0 0 1 12 2.5z"/>' +
  '<circle cx="8" cy="9" r="1.3"/><circle cx="9.5" cy="15" r="1.3"/><circle cx="15" cy="15.5" r="1.3"/><circle cx="12.5" cy="11.5" r="1"/></svg>';

// manual: über «Cookies» im Footer geöffnet. Dann bleibt die bisherige Ton-Wahl, wenn man nicht wählt.
function showWelcome({ manual = false } = {}) {
  if (document.querySelector("dialog.welcome")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "welcome";
  dialog.setAttribute("aria-labelledby", "welcome-title");
  dialog.innerHTML = `
    <img class="welcome__bird" src="${asset(
      "img/vogel.png"
    )}" alt="" width="96" height="117" />
    <h2 id="welcome-title">Hoi, schön bisch da!</h2>
    <p class="welcome__lead">
      Hier piepst, jault und klickt es an allen Ecken. Am meisten Spass macht es mit Ton.
    </p>
    <p class="welcome__device">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v10H4zM2 18h20"/></svg>
      Am schönsten auf dem Laptop oder Desktop. Auf dem Handy geht es auch, aber vieles
      wirkt auf dem grossen Bildschirm besser.
    </p>
    <div class="welcome__buttons">
      <button class="btn btn--primary" type="button" data-welcome="on">
        ${SPEAKER} Mit Ton reinschauen
      </button>
      <button class="btn btn--secondary" type="button" data-welcome="off">Ohne Ton</button>
    </div>
    <p class="welcome__cookie">
      ${COOKIE}
      <span>
        Wir sammeln keine Cookies: kein Tracking, keine Werbung.
        <a href="${asset(
          "seiten/spatzi.html"
        )}" data-welcome-more>Mehr erfahren</a>
      </span>
    </p>`;
  document.body.append(dialog);

  const done = (sound) => {
    store.set(WELCOME_KEY, "1");
    setSound(sound);
  };
  dialog.querySelectorAll("[data-welcome]").forEach((button) =>
    button.addEventListener("click", () => {
      done(button.dataset.welcome === "on");
      dialog.remove(); // vor close(), damit der close-Teil oben nichts mehr macht
      dialog.close();
      playPeepOnce(); // hört man nur mit Ton
    })
  );
  dialog
    .querySelector("[data-welcome-more]")
    .addEventListener("click", () => done(manual ? soundOn : true));
  dialog.addEventListener("cancel", (event) => event.preventDefault()); // kein Schliessen mit Escape
  // Browser lassen beim zweiten Escape trotzdem schliessen: dann wie "Mit Ton", ohne Piepsen
  dialog.addEventListener("close", () => {
    if (!dialog.isConnected) return;
    done(manual ? soundOn : true);
    dialog.remove();
  });
  dialog.showModal();
  dialog.querySelector("[data-welcome='on']").focus();
}

if (
  store.get(WELCOME_KEY) !== "1" &&
  !document.body.hasAttribute("data-no-welcome")
) {
  showWelcome();
}

// «Cookies» im Footer: Pop-up nochmals zeigen (mit Cookie-Symbol davor)
document.querySelectorAll("[data-welcome-open]").forEach((button) => {
  button.insertAdjacentHTML("afterbegin", COOKIE);
  button.addEventListener("click", () => showWelcome({ manual: true }));
});
