/* =========================================================
   Spatzi Clicker (seiten/spatzi.html), angelehnt an Cookie Clicker
   - Klick auf den Spatz: + "pro Klick" Spatzen
   - Vogelwarte: Vögel sammeln von selbst Spatzen (pro Sekunde)
   - Vogelfutter: mehr Spatzen pro Klick
   Jeder Kauf macht das nächste Stück vom gleichen etwas teurer (wie bei Cookie Clicker).
   Spielstand im Browser unter "mmp_spatzi". Auch wenn die Seite zu ist, sammeln die
   Vögel weiter (höchstens OFFLINE_MAX Stunden).
   Achievements: "spatzi" beim Öffnen, "spatzimillion" ab einer Million gesammelten Spatzen.
   Regenbogenwurm (wie das goldene Cookie): taucht ab und zu irgendwo auf. Wer ihn anklickt,
   bekommt BOOST.seconds lang BOOST.times so viele Spatzen pro Klick und pro Sekunde.
   Zum Vorführen: spatzi.html?regenbogen lässt ihn nach 2 Sekunden auftauchen.
   ========================================================= */

// Vogelwarte: Name, Grundpreis, Spatzen pro Sekunde pro Vogel
const WARTE = [
  ["Meise", 15, 0.1],
  ["Schwalbe", 100, 1],
  ["Krähe", 1100, 8],
  ["Rabe", 12000, 47],
  ["Mäuse\u00adbussard", 130000, 260], // \u00ad = Trennstelle, falls der Platz nicht reicht
  ["Habicht", 1.4e6, 1400],
  ["Geier", 2e7, 7800],
  ["Albatross", 3.3e8, 44000],
  ["Adler", 5.1e9, 260000],
  ["Goldspatz", 7.5e10, 1.6e6],
];
// Vogelfutter: Name, Grundpreis, zusätzliche Spatzen pro Klick
const FUTTER = [
  ["Regenwurm", 25, 1],
  ["Weizenkorn", 300, 4],
  ["Sonnen\u00adblumen\u00adkern", 3500, 20],
  ["Brotkrümel", 40000, 100],
  ["Raupe", 500000, 600],
  ["Biene", 6.5e6, 3500],
  ["Pommes", 9e7, 20000],
  ["Müüsli", 1.3e9, 120000],
  ["Dönerreste", 2e10, 750000],
  ["Bier", 3.3e11, 4.5e6],
];
const GROWTH = { warte: 1.15, futter: 1.2 }; // so viel teurer wird jedes weitere Stück
const OFFLINE_MAX = 8; // Stunden, die nachgezählt werden
const SAVE_KEY = "mmp_spatzi";
const MILLION = 1e6;
const BOOST = {
  times: 5, // so viel mal mehr Spatzen
  seconds: 30, // so lange dauert der Regenbogen-Rausch
  every: [60, 180], // Sekunden bis zum nächsten Wurm (zufällig dazwischen, nur wenn die Seite offen ist)
  stays: 13, // so lange kann man ihn anklicken
};

/* ---------- Spielstand ---------- */

const fresh = () => ({
  spatzen: 0,
  total: 0, // alle je gesammelten Spatzen (fürs Freischalten und das Achievement)
  clicks: 0,
  warte: WARTE.map(() => 0),
  futter: FUTTER.map(() => 0),
  savedAt: Date.now(),
});
function load() {
  try {
    const data = JSON.parse(store.get(SAVE_KEY));
    if (!data) return fresh();
    const state = { ...fresh(), ...data };
    // falls später Vögel dazukommen: Listen auf die richtige Länge bringen
    state.warte = WARTE.map((_, i) => Number(data.warte?.[i]) || 0);
    state.futter = FUTTER.map((_, i) => Number(data.futter?.[i]) || 0);
    return state;
  } catch {
    return fresh();
  }
}
let state = load();
function save() {
  state.savedAt = Date.now();
  store.set(SAVE_KEY, JSON.stringify(state));
}

const perSecond = () => WARTE.reduce((sum, [, , sps], i) => sum + sps * state.warte[i], 0);
const perClick = () => 1 + FUTTER.reduce((sum, [, , add], i) => sum + add * state.futter[i], 0);
const price = (shop, i) => {
  const base = (shop === "warte" ? WARTE : FUTTER)[i][1];
  return Math.ceil(base * GROWTH[shop] ** state[shop][i]);
};

// 5 während dem Regenbogen-Rausch, sonst 1
let boostUntil = 0;
const boost = () => (performance.now() < boostUntil ? BOOST.times : 1);

function earn(amount) {
  state.spatzen += amount;
  state.total += amount;
  if (state.total >= MILLION) unlock("spatzimillion");
}

/* ---------- Zahlen schön schreiben ---------- */

const whole = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 1 });
const BIG = [
  [1e18, "Trillionen", "Trillion", "Trio."],
  [1e15, "Billiarden", "Billiarde", "Brd."],
  [1e12, "Billionen", "Billion", "Bio."],
  [1e9, "Milliarden", "Milliarde", "Mrd."],
  [1e6, "Millionen", "Million", "Mio."],
];
// long: "1.52 Millionen" statt "1.52 Mio.", ".00" fällt weg ("1 Million")
function fmt(n, { long = false, decimals = false } = {}) {
  for (const [size, plural, singular, short] of BIG) {
    if (n >= size) {
      const value = Math.floor((n / size) * 100) / 100; // abrunden, sonst steht "1 Million", bevor man sie hat
      const text = oneDecimal.format(value) === "1" ? "1" : value.toFixed(2).replace(/\.?0+$/, "");
      return `${text} ${long ? (text === "1" ? singular : plural) : short}`;
    }
  }
  if (decimals && n < 100) return oneDecimal.format(n);
  return whole.format(Math.floor(n));
}

/* ---------- Läden aufbauen ---------- */

const buttons = { warte: [], futter: [] };

function buildShop(shop, items) {
  const list = document.querySelector(`[data-shop="${shop}"]`);
  items.forEach(([name, , value], i) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spatzi-item";
    button.innerHTML = `
      <span class="spatzi-item__name"></span>
      <span class="spatzi-item__effect"></span>
      <span class="spatzi-item__price"></span>
      <span class="spatzi-item__owned" aria-hidden="true"></span>`;
    button.querySelector(".spatzi-item__effect").textContent =
      shop === "warte" ? `+${fmt(value, { decimals: true })} pro Sekunde` : `+${fmt(value)} pro Klick`;
    button.addEventListener("click", () => buy(shop, i, name));
    li.append(button);
    list.append(li);
    buttons[shop].push(button);
  });
}
buildShop("warte", WARTE);
buildShop("futter", FUTTER);

// Sichtbar wird ein Stück, sobald das vorherige gekauft ist oder man die Hälfte des Preises schon einmal hatte
function revealed(shop, i) {
  return i === 0 || state[shop][i - 1] > 0 || state.total >= price(shop, i) / 2;
}

function updateShop() {
  ["warte", "futter"].forEach((shop) => {
    const items = shop === "warte" ? WARTE : FUTTER;
    buttons[shop].forEach((button, i) => {
      const cost = price(shop, i);
      const known = revealed(shop, i);
      const owned = state[shop][i];
      button.disabled = !known || state.spatzen < cost;
      button.classList.toggle("is-hidden", !known);
      button.querySelector(".spatzi-item__name").textContent = known ? items[i][0] : "???";
      button.querySelector(".spatzi-item__price").textContent = known ? `${fmt(cost)} Spatzen` : "";
      const badge = button.querySelector(".spatzi-item__owned");
      badge.textContent = owned;
      badge.hidden = owned === 0;
      button.setAttribute(
        "aria-label",
        known
          ? `${items[i][0]} kaufen für ${fmt(cost, { long: true })} Spatzen, ${button.querySelector(".spatzi-item__effect").textContent}, schon ${owned}`
          : "Noch unbekannt"
      );
    });
  });
}

/* ---------- Kaufen ---------- */

const status = document.querySelector("[data-spatzi-status]");

function buy(shop, i, name) {
  const cost = price(shop, i);
  if (state.spatzen < cost) return;
  state.spatzen -= cost;
  state[shop][i] += 1;
  playPeep(1.15); // Kauf: etwas höher als ein normaler Klick
  status.textContent = `${name} gekauft. Jetzt ${state[shop][i]}.`;
  updateShop();
  render(true);
  save();
}

/* ---------- Spatz anklicken ---------- */

const bird = document.querySelector("[data-spatzi-bird]");
const pops = document.querySelector("[data-spatzi-pops]");

bird.addEventListener("click", (event) => hit(bird, event));

function hit(target, event) {
  const amount = perClick() * boost();
  earn(amount);
  state.clicks += 1;
  // Zahl fliegt dort hoch, wo geklickt wurde (bei Tastatur: Mitte vom Spatz)
  const box = target.getBoundingClientRect();
  const x = event.clientX || box.left + box.width / 2;
  const y = event.clientY || box.top + box.height / 2;
  const pop = document.createElement("span");
  pop.className = boost() > 1 ? "spatzi-pop is-rainbow" : "spatzi-pop";
  pop.textContent = `+${fmt(amount)}`;
  if (target === bird) {
    const area = pops.getBoundingClientRect();
    pop.style.left = `${x - area.left}px`;
    pop.style.top = `${y - area.top}px`;
  } else {
    pop.classList.add("is-fixed"); // kleine Leiste unten: Zahl fest am Bildschirm
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
  }
  pop.style.setProperty("--drift", `${(Math.random() - 0.5) * 60}px`);
  pops.append(pop);
  setTimeout(() => pop.remove(), 900);
  // Spatz zuckt kurz zusammen (Klasse neu setzen, damit es bei jedem Klick neu startet)
  target.classList.remove("is-hit");
  void target.offsetWidth;
  target.classList.add("is-hit");
  playPeep();
  render(true);
}

// Piepsen bei jedem Klick, etwas anders hoch. Höchstens alle 60 ms, sonst wird es bei Dauerklicken zu viel.
// sfx (shared.js) hält den Ton im Speicher, darum ruckelt auch Safari beim Dauerklicken nicht.
let lastPeep = 0;
function playPeep(pitch = 1) {
  if (performance.now() - lastPeep < 60) return;
  lastPeep = performance.now();
  sfx.play("sound/peep.mp3", { volume: 0.5, rate: pitch * (0.94 + Math.random() * 0.14) });
}

/* ---------- Handy: kleine Leiste unten ---------- */

const mini = document.querySelector("[data-spatzi-mini]");
const miniBird = document.querySelector("[data-spatzi-mini-bird]");
const miniCount = document.querySelector("[data-spatzi-mini-count]");
const miniSps = document.querySelector("[data-spatzi-mini-sps]");
miniBird.addEventListener("click", (event) => hit(miniBird, event));
// zeigen, sobald der grosse Zähler nicht mehr zu sehen ist (nur schmale Bildschirme, siehe CSS)
new IntersectionObserver(([entry]) => {
  mini.hidden = entry.isIntersecting || entry.boundingClientRect.top > 0;
}).observe(document.querySelector(".spatzi__score"));

// tippender Pixel-Zeiger (gleiche Hand wie bei ISE MAA, aus shared.js)
const hand = document.querySelector("[data-spatzi-hand]");
hand.innerHTML = pixelSvg(HAND);

/* ---------- Anzeige ---------- */

const countEl = document.querySelector("[data-spatzi-count]");
const unitEl = document.querySelector("[data-spatzi-unit]");
const spsEl = document.querySelector("[data-spatzi-sps]");
const clickEl = document.querySelector("[data-spatzi-click]");
const totalEl = document.querySelector("[data-spatzi-total]");
const totalUnitEl = document.querySelector("[data-spatzi-total-unit]");
let shownTotal = "";
let shown = "";
let lastShop = 0;

function render(force = false) {
  const text = fmt(state.spatzen, { long: true });
  if (text !== shown || force) {
    shown = text;
    // "1.52 Millionen Spatzen": Zahl gross, Rest klein
    const [number, ...rest] = text.split(" ");
    countEl.textContent = number;
    unitEl.textContent = [...rest, Math.floor(state.spatzen) === 1 ? "Spatz" : "Spatzen"].join(" ");
    document.title = `${fmt(state.spatzen)} ${Math.floor(state.spatzen) === 1 ? "Spatz" : "Spatzen"} – Spatzi Clicker`;
    miniCount.textContent = fmt(state.spatzen);
  }
  // alle je gesammelten Spatzen, auch die schon ausgegebenen
  const total = fmt(state.total, { long: true });
  if (total !== shownTotal) {
    shownTotal = total;
    const [number, ...rest] = total.split(" ");
    totalEl.textContent = number;
    totalUnitEl.textContent = [...rest, Math.floor(state.total) === 1 ? "Spatz" : "Spatzen"].join(" ");
  }
  spsEl.textContent = fmt(perSecond() * boost(), { decimals: true });
  miniSps.textContent = spsEl.textContent;
  clickEl.textContent = fmt(perClick() * boost());
  // Läden nicht jedes Bild neu prüfen, 5-mal pro Sekunde reicht
  const now = performance.now();
  if (force || now - lastShop > 200) {
    lastShop = now;
    updateShop();
  }
}

/* ---------- Spielschleife ---------- */

let last = performance.now();
function tick(now) {
  const dt = Math.min(1, (now - last) / 1000); // Tab war weg: das holt "offline" unten nach
  last = now;
  const sps = perSecond();
  if (sps > 0) earn(sps * dt * boost());
  wormClock(dt);
  render();
  requestAnimationFrame(tick);
}

// Während die Seite zu war (oder der Tab im Hintergrund): Vögel haben weitergesammelt
function catchUp() {
  const away = (Date.now() - (state.savedAt || Date.now())) / 1000;
  const sps = perSecond();
  if (away < 5 || sps <= 0) return;
  const amount = sps * Math.min(away, OFFLINE_MAX * 3600);
  earn(amount);
  toast("Während du weg warst", `Deine Vögel haben ${fmt(amount, { long: true })} Spatzen gesammelt.`);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
  else {
    catchUp();
    last = performance.now();
    save();
  }
});
window.addEventListener("pagehide", save);
setInterval(save, 5000);

/* ---------- Zurücksetzen (mit kurzer Bestätigung) ---------- */

const gameResetStart = document.querySelector("[data-spatzi-reset]");
const gameResetBox = document.querySelector("[data-spatzi-reset-box]");
gameResetStart.addEventListener("click", () => {
  gameResetStart.hidden = true;
  gameResetBox.hidden = false;
  gameResetBox.querySelector("[data-spatzi-reset-no]").focus();
});
gameResetBox.querySelector("[data-spatzi-reset-no]").addEventListener("click", () => {
  gameResetBox.hidden = true;
  gameResetStart.hidden = false;
  gameResetStart.focus();
});
gameResetBox.querySelector("[data-spatzi-reset-yes]").addEventListener("click", () => {
  state = fresh();
  save();
  gameResetBox.hidden = true;
  gameResetStart.hidden = false;
  render(true);
  toast("Zurückgesetzt", "Alles auf null. Viel Spass beim Klicken!");
});

/* ---------- Regenbogenwurm und Regenbogen-Rausch ---------- */

const rainbow = document.querySelector("[data-spatzi-rainbow]");
const boostBox = document.querySelector("[data-spatzi-boost]");
const boostTime = document.querySelector("[data-spatzi-boost-time]");
const RAINBOW = ["#ff3b3b", "#ff8a00", "#ffd400", "#2bd96b", "#00b3ff", "#7a5cff", "#ff007b"];
const randomWait = () => BOOST.every[0] + Math.random() * (BOOST.every[1] - BOOST.every[0]);
let nextWorm = new URLSearchParams(location.search).has("regenbogen") ? 2 : randomWait();
let worm = null;
let boostTimer = 0;

// Pixel-Wurm: 7 farbige Glieder mit schwarzem Rand, dazu ein Kopf mit Auge.
// Jedes Glied wackelt etwas später als das vorherige, so sieht es nach Kriechen aus.
function wormSvg() {
  let parts = "";
  RAINBOW.forEach((color, i) => {
    const x = 1 + i * 4;
    parts += `<g class="worm__part" style="animation-delay:${-i * 0.12}s">
      <rect x="${x - 1}" y="5" width="6" height="6" fill="#111"/><rect x="${x}" y="6" width="4" height="4" fill="${color}"/></g>`;
  });
  const hx = 1 + RAINBOW.length * 4;
  parts += `<g class="worm__part" style="animation-delay:${-RAINBOW.length * 0.12}s">
    <rect x="${hx - 1}" y="3" width="8" height="8" fill="#111"/><rect x="${hx}" y="4" width="6" height="6" fill="#ff007b"/>
    <rect x="${hx + 3}" y="5" width="2" height="2" fill="#fff"/><rect x="${hx + 4}" y="5" width="1" height="1" fill="#111"/>
    <rect x="${hx + 1}" y="8" width="1" height="1" fill="#ff9ccb"/></g>`;
  return `<svg viewBox="0 0 ${hx + 8} 13" shape-rendering="crispEdges" aria-hidden="true">${parts}</svg>`;
}

// zählt nur, während die Seite offen ist (tick läuft im Hintergrund nicht)
function wormClock(dt) {
  if (worm) return;
  nextWorm -= dt;
  if (nextWorm <= 0) showWorm();
}

function showWorm() {
  worm = document.createElement("button");
  worm.type = "button";
  worm.className = "spatzi-worm";
  worm.setAttribute("aria-label", `Regenbogenwurm anklicken: ${BOOST.seconds} Sekunden lang ${BOOST.times}-mal so viele Spatzen`);
  worm.innerHTML = `<span class="spatzi-worm__body">${wormSvg()}</span>`;
  // irgendwo im sichtbaren Bereich, nicht unter der Kopfzeile oder der Handy-Leiste
  const top = 90;
  const bottom = innerHeight - (innerWidth < 1000 ? 190 : 120);
  worm.style.left = `${12 + Math.random() * Math.max(0, innerWidth - 170)}px`;
  worm.style.top = `${top + Math.random() * Math.max(0, bottom - top)}px`;
  if (Math.random() < 0.5) worm.classList.add("is-flipped"); // kriecht mal nach links, mal nach rechts
  worm.addEventListener("click", catchWorm, { once: true });
  document.body.append(worm);
  status.textContent = "Ein Regenbogenwurm ist aufgetaucht!";
  const own = worm;
  setTimeout(() => own === worm && own.classList.add("is-leaving"), (BOOST.stays - 3) * 1000); // blinkt: gleich weg
  setTimeout(() => own === worm && removeWorm(), BOOST.stays * 1000);
}

function removeWorm() {
  worm?.remove();
  worm = null;
  nextWorm = randomWait();
}

function catchWorm() {
  const caught = worm;
  caught.classList.add("is-caught");
  caught.disabled = true;
  setTimeout(() => caught.remove(), 500);
  worm = null;
  nextWorm = randomWait();
  startBoost();
}

function startBoost() {
  boostUntil = performance.now() + BOOST.seconds * 1000;
  document.body.classList.add("is-rainbow");
  rainbow.hidden = false;
  boostBox.hidden = false;
  boostBox.style.setProperty("--boost-time", `${BOOST.seconds}s`);
  // Balken neu starten, falls schon ein Rausch lief
  boostBox.classList.remove("is-running");
  void boostBox.offsetWidth;
  boostBox.classList.add("is-running");
  // drei Pieps, immer höher
  [1, 1.26, 1.5].forEach((rate, i) => setTimeout(() => sfx.play("sound/peep.mp3", { volume: 0.5, rate }), i * 110));
  toast("Regenbogenwurm!", `${BOOST.seconds} Sekunden lang zählt alles ${BOOST.times}-mal.`);
  status.textContent = `Regenbogen-Rausch: ${BOOST.seconds} Sekunden lang ${BOOST.times}-mal so viele Spatzen.`;
  render(true);
  clearInterval(boostTimer);
  const update = () => {
    const left = Math.ceil((boostUntil - performance.now()) / 1000);
    if (left > 0) {
      boostTime.textContent = left;
      return;
    }
    clearInterval(boostTimer);
    document.body.classList.remove("is-rainbow");
    rainbow.hidden = true;
    boostBox.hidden = true;
    boostBox.classList.remove("is-running");
    render(true);
  };
  update();
  boostTimer = setInterval(update, 250);
}

/* ---------- Start ---------- */

catchUp();
save();
render(true);
requestAnimationFrame(tick);
unlock("spatzi");
