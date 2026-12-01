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
  times: 10, // so viel mal mehr Spatzen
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

const perSecond = () =>
  WARTE.reduce((sum, [, , sps], i) => sum + sps * state.warte[i], 0);
const perClick = () =>
  1 + FUTTER.reduce((sum, [, , add], i) => sum + add * state.futter[i], 0);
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
      const text =
        oneDecimal.format(value) === "1"
          ? "1"
          : value.toFixed(2).replace(/\.?0+$/, "");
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
      shop === "warte"
        ? `+${fmt(value, { decimals: true })} pro Sekunde`
        : `+${fmt(value)} pro Klick`;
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
      button.querySelector(".spatzi-item__name").textContent = known
        ? items[i][0]
        : "???";
      button.querySelector(".spatzi-item__price").textContent = known
        ? `${fmt(cost)} Spatzen`
        : "";
      const badge = button.querySelector(".spatzi-item__owned");
      badge.textContent = owned;
      badge.hidden = owned === 0;
      button.setAttribute(
        "aria-label",
        known
          ? `${items[i][0]} kaufen für ${fmt(cost, { long: true })} Spatzen, ${
              button.querySelector(".spatzi-item__effect").textContent
            }, schon ${owned}`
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
  sfx.play("sound/peep.mp3", {
    volume: 0.5,
    rate: pitch * (0.94 + Math.random() * 0.14),
  });
}

/* ---------- Handy: kleine Leiste unten ---------- */

const mini = document.querySelector("[data-spatzi-mini]");
const miniBird = document.querySelector("[data-spatzi-mini-bird]");
const miniCount = document.querySelector("[data-spatzi-mini-count]");
const miniSps = document.querySelector("[data-spatzi-mini-sps]");
miniBird.addEventListener("click", (event) => hit(miniBird, event));
miniSps.parentElement.dataset.boost = `×${BOOST.times}`; // "· ×10" während dem Regenbogen-Rausch (CSS)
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
    unitEl.textContent = [
      ...rest,
      Math.floor(state.spatzen) === 1 ? "Spatz" : "Spatzen",
    ].join(" ");
    document.title = `${fmt(state.spatzen)} ${
      Math.floor(state.spatzen) === 1 ? "Spatz" : "Spatzen"
    } – Spatzi Clicker`;
    miniCount.textContent = fmt(state.spatzen);
  }
  // alle je gesammelten Spatzen, auch die schon ausgegebenen
  const total = fmt(state.total, { long: true });
  if (total !== shownTotal) {
    shownTotal = total;
    const [number, ...rest] = total.split(" ");
    totalEl.textContent = number;
    totalUnitEl.textContent = [
      ...rest,
      Math.floor(state.total) === 1 ? "Spatz" : "Spatzen",
    ].join(" ");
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
  toast(
    "Während du weg warst",
    `Deine Vögel haben ${fmt(amount, { long: true })} Spatzen gesammelt.`
  );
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
gameResetBox
  .querySelector("[data-spatzi-reset-no]")
  .addEventListener("click", () => {
    gameResetBox.hidden = true;
    gameResetStart.hidden = false;
    gameResetStart.focus();
  });
gameResetBox
  .querySelector("[data-spatzi-reset-yes]")
  .addEventListener("click", () => {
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
const ring = document.querySelector("[data-spatzi-ring]");
const ringTime = ring.querySelector(".spatzi__ring-time");
const boostTime = document.querySelector("[data-spatzi-boost-time]");
document.querySelector(
  "[data-spatzi-boost-times]"
).textContent = `×${BOOST.times}`;
const randomWait = () =>
  BOOST.every[0] + Math.random() * (BOOST.every[1] - BOOST.every[0]);
let nextWorm = new URLSearchParams(location.search).has("regenbogen")
  ? 2
  : randomWait();
let worm = null;
let boostTimer = 0;

/* Der Wurm: ein durchsichtiger, gezuckerter Regenbogen-Gummiwurm aus einem Stück.
   SPINE ist seine Mittellinie (dicker Kopf links, dünner Schwanz rechts, der sich hochringelt).
   Jedes Bild wird sie leicht gewellt, und drawWorm() rechnet daraus Umriss, Rillen,
   Glanz und Zuckerkörner neu. So biegt sich der ganze Körper wie Gummi. */
const SPINE = [
  [38, 112],
  [78, 88],
  [124, 78],
  [170, 94],
  [212, 116],
  [256, 120],
  [290, 100],
  [306, 70],
  [306, 40],
];
const GUMMI = [
  "#ff5baa",
  "#ff9a4d",
  "#ffe14d",
  "#5ee89a",
  "#4dd6ff",
  "#9b7bff",
  "#ff5baa",
];
const RINGS = 12;
// Zuckerkörner: [Stelle entlang dem Wurm 0–1, quer dazu -0.4–0.4, Drehung]
const SUGAR = Array.from({ length: 44 }, () => [
  0.03 + Math.random() * 0.9,
  (Math.random() - 0.5) * 0.8,
  Math.random() * 90,
]);
const stillMotion = matchMedia("(prefers-reduced-motion: reduce)");

function wormSvg() {
  const stops = GUMMI.map(
    (color, i) =>
      `<stop offset="${(i / (GUMMI.length - 1)).toFixed(
        2
      )}" stop-color="${color}"/>`
  ).join("");
  return `<svg viewBox="0 0 340 160" aria-hidden="true">
    <defs><linearGradient id="gummi-farben" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="0" spreadMethod="repeat">${stops}</linearGradient></defs>
    <path class="gummi__body" fill="url(#gummi-farben)" fill-opacity="0.92"/>
    <path class="gummi__frost" fill="#fff" opacity="0.16"/>
    <g class="gummi__rings" fill="none" stroke="#fff" stroke-opacity="0.32" stroke-width="1.6" stroke-linecap="round">${"<path/>".repeat(
      RINGS
    )}</g>
    <path class="gummi__shine-soft" fill="none" stroke="#fff" stroke-opacity="0.3" stroke-width="7" stroke-linecap="round"/>
    <path class="gummi__shine" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="2" stroke-linecap="round"/>
    <g class="gummi__sugar" fill="#fff">${'<rect x="-1.6" y="-1.6" width="3.2" height="3.2" rx="0.6"/>'.repeat(
      SUGAR.length
    )}</g>
  </svg>`;
}

// Mittellinie zum Zeitpunkt t (Sekunden), fein unterteilt (Catmull-Rom-Kurve durch die SPINE-Punkte)
function wormLine(t) {
  const p = SPINE.map(([x, y], i) => {
    if (i === 0) return [x, y + Math.sin(t * 4) * 3];
    if (i < 7) return [x, y + Math.sin(t * 4 - i * 0.8) * 8];
    return [x + Math.sin(t * 3 - i) * 6, y + Math.sin(t * 4 - i * 0.8) * 3];
  });
  const line = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i],
      b = p[i],
      c = p[i + 1],
      d = p[i + 2] || c;
    for (let s = 0; s < 10; s++) {
      const u = s / 10,
        u2 = u * u,
        u3 = u2 * u;
      line.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * u +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3)
        )
      );
    }
  }
  line.push(p[p.length - 1]);
  return line;
}

function drawWorm(el, t) {
  const c = wormLine(t);
  const n = c.length - 1;
  const width = (k) => {
    const f = k / n;
    return 40 - 20 * f - (f > 0.85 ? (f - 0.85) * 40 : 0);
  };
  const normal = c.map((_, k) => {
    const a = c[Math.max(0, k - 1)],
      b = c[Math.min(n, k + 1)];
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });
  const at = (k, across) => [
    c[k][0] + normal[k][0] * width(k) * across,
    c[k][1] + normal[k][1] * width(k) * across,
  ];
  const pt = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const L = c.map((_, k) => at(k, 0.5)); // die eine Seite
  const R = c.map((_, k) => at(k, -0.5)); // die andere
  const capHead = width(0) / 2,
    capTail = width(n) / 2;
  const body = `M${L.map(pt).join(" L")} A${capTail} ${capTail} 0 0 0 ${pt(
    R[n]
  )} L${[...R].reverse().map(pt).join(" L")} A${capHead} ${capHead} 0 0 0 ${pt(
    L[0]
  )}Z`;
  el.querySelector(".gummi__body").setAttribute("d", body);
  el.querySelector(".gummi__frost").setAttribute("d", body);
  // weiche Rillen quer über den Körper, leicht nach vorn gebogen
  el.querySelectorAll(".gummi__rings path").forEach((ring, i) => {
    const k = Math.round(6 + (i * (n - 12)) / RINGS);
    const k2 = Math.min(n, k + 1);
    const bend = [
      c[k][0] + (c[k2][0] - c[k][0]) * 2.4,
      c[k][1] + (c[k2][1] - c[k][1]) * 2.4,
    ];
    ring.setAttribute("d", `M${pt(L[k])} Q${pt(bend)} ${pt(R[k])}`);
  });
  const along = (from, to, across) =>
    `M${c
      .slice(from, to)
      .map((_, i) => pt(at(i + from, across)))
      .join(" L")}`;
  el.querySelector(".gummi__shine-soft").setAttribute(
    "d",
    along(3, n - 6, -0.22)
  );
  el.querySelector(".gummi__shine").setAttribute("d", along(6, n - 14, -0.3));
  el.querySelectorAll(".gummi__sugar rect").forEach((grain, i) => {
    const [where, across, turn] = SUGAR[i];
    grain.setAttribute(
      "transform",
      `translate(${pt(
        at(Math.round(where * n), across)
      )}) rotate(${turn.toFixed(0)})`
    );
  });
  // Farben fliessen langsam durch den Körper
  el.querySelector("#gummi-farben").setAttribute(
    "gradientTransform",
    `translate(${((t * 45) % 200).toFixed(1)} 0)`
  );
}

function animateWorm(now) {
  if (!worm) return;
  drawWorm(worm, now / 1000);
  requestAnimationFrame(animateWorm);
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
  worm.setAttribute(
    "aria-label",
    `Regenbogenwurm anklicken: ${BOOST.seconds} Sekunden lang ${BOOST.times}-mal so viele Spatzen`
  );
  worm.innerHTML = `<span class="spatzi-worm__body">${wormSvg()}</span>`;
  // irgendwo im sichtbaren Bereich, nicht unter der Kopfzeile oder der Handy-Leiste
  const top = 90;
  const bottom = innerHeight - (innerWidth < 1000 ? 190 : 120);
  worm.style.left = `${12 + Math.random() * Math.max(0, innerWidth - 220)}px`;
  worm.style.top = `${top + Math.random() * Math.max(0, bottom - top)}px`;
  if (Math.random() < 0.5) worm.classList.add("is-flipped"); // kriecht mal nach links, mal nach rechts
  worm.addEventListener("click", catchWorm, { once: true });
  document.body.append(worm);
  drawWorm(worm, 0);
  if (!stillMotion.matches) requestAnimationFrame(animateWorm); // bei "weniger Bewegung" bleibt er still
  status.textContent = "Ein Regenbogenwurm ist aufgetaucht!";
  const own = worm;
  setTimeout(
    () => own === worm && own.classList.add("is-leaving"),
    (BOOST.stays - 3) * 1000
  ); // blinkt: gleich weg
  setTimeout(() => own === worm && removeWorm(), BOOST.stays * 1000);
}

function removeWorm() {
  worm?.remove();
  worm = null;
  nextWorm = randomWait();
}

function catchWorm() {
  const caught = worm;
  unlock("regenbogen");
  burst(caught);
  caught.classList.add("is-caught");
  caught.disabled = true;
  setTimeout(() => caught.remove(), 500);
  worm = null;
  nextWorm = randomWait();
  startBoost();
}

// Wurm zerplatzt in bunte Zuckerfunken
function burst(el) {
  const box = el.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const spark = document.createElement("span");
    const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const far = 50 + Math.random() * 60;
    spark.className = "worm-spark";
    spark.style.left = `${box.left + box.width / 2}px`;
    spark.style.top = `${box.top + box.height / 2}px`;
    spark.style.background = GUMMI[i % (GUMMI.length - 1)];
    spark.style.setProperty("--dx", `${Math.cos(angle) * far}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * far}px`);
    document.body.append(spark);
    setTimeout(() => spark.remove(), 700);
  }
}

// Rahmen um den Zähler: abgerundetes Rechteck, beginnt oben in der Mitte (unter dem Schild)
const RING_GAP = 6; // Abstand zum Zähler
function sizeRing() {
  const box = ring.parentElement.getBoundingClientRect();
  const w = box.width + RING_GAP * 2;
  const h = box.height + RING_GAP * 2;
  const s = 2.5; // halbe Strichbreite, damit nichts abgeschnitten wird
  const r = 24;
  ring.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const d = `M${w / 2} ${s} H${w - r} A${r - s} ${r - s} 0 0 1 ${w - s} ${r} V${
    h - r
  } A${r - s} ${r - s} 0 0 1 ${w - r} ${h - s} H${r} A${r - s} ${
    r - s
  } 0 0 1 ${s} ${h - r} V${r} A${r - s} ${r - s} 0 0 1 ${r} ${s} Z`;
  ring.querySelectorAll("path").forEach((path) => path.setAttribute("d", d));
}
new ResizeObserver(sizeRing).observe(ring.parentElement);

function startBoost() {
  boostUntil = performance.now() + BOOST.seconds * 1000;
  document.body.classList.add("is-rainbow");
  rainbow.hidden = false;
  boostBox.hidden = false;
  sizeRing();
  // drei Pieps, immer höher
  [1, 1.26, 1.5].forEach((rate, i) =>
    setTimeout(() => sfx.play("sound/peep.mp3", { volume: 0.5, rate }), i * 110)
  );
  toast(
    "Regenbogenwurm!",
    `${BOOST.seconds} Sekunden lang zählt alles ${BOOST.times}-mal.`
  );
  status.textContent = `Regenbogen-Rausch: ${BOOST.seconds} Sekunden lang ${BOOST.times}-mal so viele Spatzen.`;
  render(true);
  clearInterval(boostTimer);
  const update = () => {
    const rest = (boostUntil - performance.now()) / 1000;
    const left = Math.ceil(rest);
    // Rahmen läuft ab: 0 = ganz, 100 = weg
    ringTime.style.strokeDashoffset = String(
      100 - Math.max(0, rest / BOOST.seconds) * 100
    );
    if (left > 0) {
      boostTime.textContent = left;
      return;
    }
    clearInterval(boostTimer);
    document.body.classList.remove("is-rainbow");
    rainbow.hidden = true;
    boostBox.hidden = true;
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
