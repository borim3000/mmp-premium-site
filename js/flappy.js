/* =========================================================
   Flappy Spatz – das Minigame von MMP Premium
   Leertaste, Klick oder Tippen lässt den Spatz flattern.
   Gezeichnet wird alles in ein <canvas> (requestAnimationFrame).

   Achievements (shared.js): "flappy" beim Öffnen der Seite,
   "flappy10" ab FLAPPY_GOAL Punkten. Der eigene Rekord steht im Browser,
   die Bestenliste kommt von php/flappy.php (siehe "Bestenliste" weiter unten).
   ========================================================= */

const FLAPPY_GOAL = 10; // Punkte für das Achievement "Vielflieger"
const BEST_KEY = "mmp_flappy_best";
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

// Spielwelt in festen Einheiten (Hochformat). Das Canvas wird auf die Bildschirmgrösse skaliert.
const W = 360;
const H = 640;
const GROUND = 64; // Höhe des Bodens

// Hier lässt sich das Spiel leichter oder schwerer machen
const PHYSICS = { gravity: 1500, flap: -430, maxFall: 720 };
const PILLAR = {
  width: 64,
  gap: 168, // Lücke zwischen oberer und unterer Säule
  spacing: 210, // Abstand zwischen zwei Säulen
  speed: 150, // Startgeschwindigkeit
  speedUp: 3, // pro Punkt etwas schneller ...
  maxSpeed: 230, // ... aber höchstens so schnell
  margin: 70, // Lücke nie näher als das an Decke und Boden
};
const BIRD = { x: 96, size: 54, radius: 16 }; // radius = Trefferfläche, etwas kleiner als das Bild

const canvas = document.querySelector("[data-flappy-canvas]");
const ctx = canvas.getContext("2d");
const stage = canvas.parentElement;
const bestOutput = document.querySelector("[data-flappy-best]");
const statusText = document.querySelector("[data-flappy-status]");
document.querySelector("[data-flappy-goal]").textContent = FLAPPY_GOAL;

/* ---------- Bilder und Töne ---------- */

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}
const birdFly = loadImage(asset("img/vogel-fliegt.png"));
const birdCrash = loadImage(asset("img/vogel-chillt.png"));
// K.-o.-Spatz am Boden nach dem Absturz. Den Kreis mit Vögeln und Sternen über dem Kopf
// zeichnet drawKO() selbst, damit er sich drehen kann (im Bild ist er weggeschnitten).
const birdKO = loadImage(asset("img/vogel-ko-flappy.png"));
const KO = {
  width: 130, // Breite im Spiel
  // Kreis über dem Kopf, in Pixeln des Bildes (360 breit): Mitte, Radien, Neigung
  ring: { x: 183, y: -22, rx: 124, ry: 34, tilt: -0.163 },
  speed: 1.8, // Umdrehungen: so viel pro Sekunde (im Bogenmass)
};

// Den Spatz einmal klein vorzeichnen (958 px -> Spielgrösse). Das grosse Bild bei jedem Bild
// zu verkleinern ist in Safari teuer und liess das Spiel ruckeln.
const sprites = new Map();
function sprite(img, size = BIRD.size) {
  const key = `${img.src} ${size}`;
  if (sprites.has(key)) return sprites.get(key);
  const scale = 3; // reicht auch für sehr scharfe Bildschirme
  const w = size * scale;
  const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const c = small.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(img, 0, 0, w, h);
  sprites.set(key, small);
  return small;
}
const mountains = loadImage(asset("img/berge_clean_v2.jpg"));

// Berge vorbereiten: einmal normal, einmal gespiegelt nebeneinander, so läuft der Hintergrund endlos
let background = null;
mountains.addEventListener("load", () => {
  const width = Math.round((mountains.width * H) / mountains.height);
  background = document.createElement("canvas");
  background.width = width * 2;
  background.height = H;
  const bg = background.getContext("2d");
  bg.drawImage(mountains, 0, 0, width, H);
  bg.save();
  bg.translate(width * 2, 0);
  bg.scale(-1, 1);
  bg.drawImage(mountains, 0, 0, width, H);
  bg.restore();
});

// Sounds über sfx aus shared.js: einmal geladen, dann ohne Verzögerung (auch in Safari)
const peep = "sound/peep.mp3";
const faah = "sound/faahhhh.mp3";
sfx.load(faah);
function playSound(path, options) {
  sfx.play(path, options); // fragt selbst, ob der Ton an ist
}

// Kurzer "Ding" für einen Punkt, mit der Web Audio API erzeugt (gleicher Kontext wie sfx)
function ding() {
  const audioCtx = sfx.context();
  if (!soundAllowed() || !audioCtx || audioCtx.state !== "running") return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const t = audioCtx.currentTime;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  } catch {
    /* ohne Ton weiterspielen */
  }
}

/* ---------- Spielzustand ---------- */

let state = "ready"; // "ready" (wartet), "play", "paused", "over"
let bird;
let pillars;
let score;
let best = 0;
let newBest = false;
let speed;
let bgX = 0;
let groundX = 0;
let time = 0;
let overAt = 0;
let landedAt = null; // wann der abgestürzte Spatz am Boden liegt (dann kommt der K.-o.-Spatz)
let shake = 0;

try {
  best = Number(localStorage.getItem(BEST_KEY)) || 0;
} catch {
  /* privates Fenster */
}
bestOutput.textContent = best;

function reset() {
  bird = { y: H * 0.42, vy: 0, rot: 0 };
  pillars = [];
  score = 0;
  newBest = false;
  landedAt = null;
  speed = PILLAR.speed;
  state = "ready";
}

function addPillar(x) {
  const min = PILLAR.margin + PILLAR.gap / 2;
  const max = H - GROUND - PILLAR.margin - PILLAR.gap / 2;
  pillars.push({ x, gapY: min + Math.random() * (max - min), scored: false });
}

// Wer den pinken Spatz schnell anklickt, klickt oft noch weiter, während die Seite schon lädt.
// Darum startet das Spiel erst, wenn die Seite kurz offen ist.
const START_DELAY = 500; // ms nach dem Laden
const pageOpened = performance.now();

function flap() {
  if (state === "ready" && performance.now() - pageOpened < START_DELAY) return;
  if (state === "over") {
    if (time - overAt < 0.6) return; // kurz warten, damit man nicht aus Versehen neu startet
    reset();
    return;
  }
  if (state === "ready" || state === "paused") {
    if (state === "ready") {
      addPillar(W + 140);
      leaderboard.startRun(); // der Server merkt sich, wann die Runde begonnen hat
    }
    state = "play";
  }
  bird.vy = PHYSICS.flap;
  playSound(peep, { volume: 0.35, rate: 0.96 + Math.random() * 0.1 });
}

function crash() {
  state = "over";
  overAt = time;
  shake = reduceMotion ? 0 : 0.35;
  playSound(faah, { volume: 0.075 }); // bewusst leise, sonst erschrickt man bei jedem Absturz
  if (score > best) {
    best = score;
    newBest = true;
    bestOutput.textContent = best;
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch {
      /* privates Fenster */
    }
  }
  statusText.textContent = `Abgestürzt. ${score} Punkte. Rekord ${best}.`;
  leaderboard.finish(score);
}

/* ---------- Bewegung (feste Schritte, damit es auf jedem Bildschirm gleich schnell läuft) ---------- */

function update(dt) {
  time += dt;
  shake = Math.max(0, shake - dt);
  const moving = state === "ready" || state === "play";
  if (moving && !reduceMotion) bgX += speed * 0.15 * dt; // Berge ziehen langsamer vorbei: Parallaxe
  if (moving) groundX += speed * dt;

  if (state === "ready") {
    bird.y = H * 0.42 + Math.sin(time * 3) * 8; // schwebt auf und ab
    bird.rot = 0;
    return;
  }
  if (state === "paused") return;

  // Schwerkraft (auch beim Absturz, bis der Spatz am Boden liegt)
  bird.vy = Math.min(PHYSICS.maxFall, bird.vy + PHYSICS.gravity * dt);
  bird.y += bird.vy * dt;
  bird.rot = Math.max(-0.45, Math.min(1.3, bird.vy / 560));
  const floor = H - GROUND - BIRD.radius;
  if (bird.y > floor) {
    bird.y = floor;
    bird.vy = 0;
    if (state === "play") crash();
    if (state === "over" && landedAt === null) landedAt = time;
  }
  if (bird.y < BIRD.radius) {
    bird.y = BIRD.radius; // an der Decke stossen, aber weiterfliegen
    bird.vy = 0;
  }
  if (state !== "play") return;

  // Säulen
  speed = Math.min(PILLAR.maxSpeed, PILLAR.speed + score * PILLAR.speedUp);
  pillars.forEach((p) => (p.x -= speed * dt));
  if (pillars.length && pillars[0].x < -PILLAR.width - 20) pillars.shift();
  const last = pillars[pillars.length - 1];
  if (last && last.x < W - PILLAR.spacing) addPillar(last.x + PILLAR.spacing);

  for (const p of pillars) {
    if (!p.scored && p.x + PILLAR.width < BIRD.x) {
      p.scored = true;
      score += 1;
      ding();
      if (score >= FLAPPY_GOAL) unlock("flappy10");
    }
    // Kreis (Spatz) gegen die beiden Rechtecke (Säulen)
    const top = p.gapY - PILLAR.gap / 2;
    const bottom = p.gapY + PILLAR.gap / 2;
    if (
      hits(p.x, -50, PILLAR.width, top + 50) ||
      hits(p.x, bottom, PILLAR.width, H - GROUND - bottom)
    ) {
      crash();
      return;
    }
  }
}

function hits(x, y, w, h) {
  const nx = Math.max(x, Math.min(BIRD.x, x + w));
  const ny = Math.max(y, Math.min(bird.y, y + h));
  return (BIRD.x - nx) ** 2 + (bird.y - ny) ** 2 < BIRD.radius ** 2;
}

/* ---------- Zeichnen ---------- */

const PINK = "#ff007b";
const DISPLAY = '"Bodoni Moda", Georgia, serif';
const BODY = '"Hanken Grotesk", system-ui, sans-serif';

function drawBackground() {
  if (!background) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ffd1e6");
    g.addColorStop(1, "#ff5baa");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const x = -(bgX % background.width);
  ctx.drawImage(background, x, 0);
  ctx.drawImage(background, x + background.width, 0);
}

// Säule in MMP-Pink mit Glanz, damit sie metallisch wirkt
function drawPillar(x, y, h, capAtBottom) {
  if (h <= 0) return;
  const body = ctx.createLinearGradient(x, 0, x + PILLAR.width, 0);
  body.addColorStop(0, "#b8005a");
  body.addColorStop(0.35, "#ff4da6");
  body.addColorStop(0.55, PINK);
  body.addColorStop(1, "#a30050");
  ctx.fillStyle = body;
  ctx.fillRect(x, y, PILLAR.width, h);

  // Kopf der Säule, etwas breiter, an der Lücke
  const capH = 24;
  const capY = capAtBottom ? y + h - capH : y;
  const cap = ctx.createLinearGradient(x - 6, 0, x + PILLAR.width + 6, 0);
  cap.addColorStop(0, "#c4005e");
  cap.addColorStop(0.4, "#ff7cbf");
  cap.addColorStop(1, "#b0005a");
  ctx.fillStyle = cap;
  roundRect(x - 6, capY, PILLAR.width + 12, capH, 6);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)"; // Glanzlinie
  ctx.fillRect(x + 8, y, 4, h);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround() {
  const y = H - GROUND;
  ctx.fillStyle = "#ff5baa";
  ctx.fillRect(0, y, W, GROUND);
  // schräge Streifen, die mitlaufen
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y + 6, W, GROUND);
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  const offset = groundX % 32;
  for (let x = -offset - 32; x < W + 32; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, y + GROUND);
    ctx.lineTo(x + 16, y + GROUND);
    ctx.lineTo(x + 36, y);
    ctx.lineTo(x + 20, y);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, y, W, 4);
}

function drawBird() {
  if (landedAt !== null) {
    drawKO();
    return;
  }
  const img = state === "over" ? birdCrash : birdFly;
  if (!img.complete || !img.naturalWidth) return;
  const w = BIRD.size;
  const h = (w * img.naturalHeight) / img.naturalWidth;
  ctx.save();
  ctx.translate(BIRD.x, bird.y);
  ctx.rotate(bird.rot);
  ctx.drawImage(sprite(img), -w / 2, -h / 2, w, h);
  ctx.restore();
}

// K.-o.-Spatz sitzt am Boden, über dem Kopf drehen sich kleine Spatzen und Sterne im Kreis.
// Was hinten am Kreis ist, wird vor dem Spatz gezeichnet, was vorne ist, danach.
function drawKO() {
  if (!birdKO.complete || !birdKO.naturalWidth) return;
  const k = KO.width / birdKO.naturalWidth; // Bild-Pixel -> Spiel
  const w = KO.width;
  const h = birdKO.naturalHeight * k;
  const since = time - landedAt;
  // beim Aufprall kurz platt gedrückt, dann federt er zurück
  const squash = reduceMotion
    ? 0
    : Math.exp(-since * 9) * Math.cos(since * 24) * 0.2;
  const groundY = H - GROUND + 3;
  ctx.save();
  ctx.translate(BIRD.x, groundY);
  ctx.scale(1 + squash, 1 - squash);

  const r = KO.ring;
  const cx = (r.x - birdKO.naturalWidth / 2) * k;
  const cy = r.y * k - h;
  const rx = r.rx * k;
  const ry = r.ry * k;
  const turn = reduceMotion ? 0.6 : since * KO.speed;
  const fade = reduceMotion ? 1 : Math.min(1, since * 3);
  // 3 Spatzen und 3 Sterne abwechselnd auf dem Kreis
  const things = Array.from({ length: 6 }, (_, i) => {
    const a = turn + (i * Math.PI * 2) / 6;
    const ex = Math.cos(a) * rx;
    const ey = Math.sin(a) * ry;
    return {
      bird: i % 2 === 0,
      a,
      front: Math.sin(a) > 0,
      x: cx + ex * Math.cos(r.tilt) - ey * Math.sin(r.tilt),
      y: cy + ex * Math.sin(r.tilt) + ey * Math.cos(r.tilt),
      depth: 0.8 + 0.2 * Math.sin(a), // hinten kleiner
      i,
    };
  });
  const ring = (from, to, alpha) => {
    ctx.strokeStyle = `rgba(232, 185, 58, ${alpha * fade})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, r.tilt, from, to);
    ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1, rx + 4, ry + 1.5, r.tilt, from + 0.4, to + 0.4);
    ctx.stroke();
  };
  const drawThing = (t) => {
    ctx.save();
    ctx.globalAlpha = fade * (t.front ? 1 : 0.75);
    ctx.translate(t.x, t.y);
    if (t.bird) {
      // fliegende Spatzen, schauen in Flugrichtung (hinten nach rechts, vorne nach links)
      const size = 26 * t.depth;
      const ih = (size * birdFly.naturalHeight) / birdFly.naturalWidth;
      if (t.front) ctx.scale(-1, 1);
      ctx.translate(0, Math.sin(since * 10 + t.i) * 1.2 - ih / 2); // flattern
      if (birdFly.complete && birdFly.naturalWidth)
        ctx.drawImage(sprite(birdFly, 26), -size / 2, 0, size, ih);
    } else {
      // Stern mit vier Zacken, funkelt
      const s = (5.5 + Math.sin(since * 7 + t.i) * 1.3) * t.depth;
      ctx.fillStyle = "#ffd84a";
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  ring(Math.PI, Math.PI * 2, 0.55); // hintere Hälfte
  things.filter((t) => !t.front).forEach(drawThing);
  ctx.drawImage(sprite(birdKO, KO.width), -w / 2, -h, w, h);
  ring(0, Math.PI, 0.9); // vordere Hälfte
  things.filter((t) => t.front).forEach(drawThing);
  ctx.restore();
}

function text(str, x, y, font, color, align = "center") {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function pill(label, y) {
  ctx.font = `600 15px ${BODY}`;
  const w = ctx.measureText(label).width + 36;
  ctx.fillStyle = "rgba(33, 33, 33, 0.72)";
  roundRect(W / 2 - w / 2, y - 19, w, 38, 19);
  ctx.fill();
  text(label, W / 2, y + 1, `600 15px ${BODY}`, "#ffffff");
}

function drawOverlay() {
  if (state === "play" || state === "over" || state === "paused") {
    // Schatten als zweite, versetzte Schrift. shadowBlur wäre in Safari bei jedem Bild sehr langsam.
    text(
      String(score),
      W / 2 + 2,
      77,
      `500 64px ${DISPLAY}`,
      "rgba(33, 33, 33, 0.3)"
    );
    text(String(score), W / 2, 74, `500 64px ${DISPLAY}`, "#ffffff");
  }
  if (state === "ready" && performance.now() - pageOpened >= START_DELAY) {
    pill("Tippen oder Leertaste zum Starten", H - GROUND - 70);
  }
  if (state === "paused") {
    pill("Pause. Tippen zum Weiterfliegen", H / 2);
  }
  if (state === "over") {
    // Karte mit Punkten und Rekord
    const cardW = 250;
    const cardH = 196;
    const x = W / 2 - cardW / 2;
    const y = H / 2 - cardH / 2 - 50; // etwas hoch, unten sitzt der K.-o.-Spatz
    // weicher Schatten ohne shadowBlur (in Safari zu langsam): zwei durchsichtige Flächen darunter
    ctx.fillStyle = "rgba(33, 33, 33, 0.08)";
    roundRect(x - 4, y + 2, cardW + 8, cardH + 12, 22);
    ctx.fill();
    roundRect(x - 1, y + 4, cardW + 2, cardH + 4, 19);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    roundRect(x, y, cardW, cardH, 18);
    ctx.fill();
    text("Abgestürzt!", W / 2, y + 40, `500 30px ${DISPLAY}`, "#212121");
    text("Punkte", W / 2 - 58, y + 86, `600 13px ${BODY}`, "#5c5c5c");
    text("Rekord", W / 2 + 58, y + 86, `600 13px ${BODY}`, "#5c5c5c");
    text(String(score), W / 2 - 58, y + 122, `500 40px ${DISPLAY}`, PINK);
    text(String(best), W / 2 + 58, y + 122, `500 40px ${DISPLAY}`, "#212121");
    // Unterste Zeile: was mit der Bestenliste passiert, sonst "Neuer Rekord!"
    if (leaderboard.line && leaderboard.lineScore === score)
      text(leaderboard.line, W / 2, y + 166, `600 14px ${BODY}`, PINK);
    else if (newBest)
      text("Neuer Rekord!", W / 2, y + 166, `600 14px ${BODY}`, "#dbab32");
    if (time - overAt > 0.6)
      pill("Nochmal: Tippen oder Leertaste", y + cardH + 44);
  }
}

function draw() {
  ctx.save();
  if (shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * 10 * shake * 3,
      (Math.random() - 0.5) * 10 * shake * 3
    );
  }
  drawBackground();
  pillars.forEach((p) => {
    const top = p.gapY - PILLAR.gap / 2;
    const bottom = p.gapY + PILLAR.gap / 2;
    drawPillar(p.x, 0, top, true);
    drawPillar(p.x, bottom, H - GROUND - bottom, false);
  });
  drawGround();
  drawBird();
  drawOverlay();
  ctx.restore();
}

/* ---------- Schleife ---------- */

const STEP = 1 / 120;
let lastTime = performance.now();
let acc = 0;

function loop(now) {
  acc += Math.min(0.05, (now - lastTime) / 1000); // nach einer Pause nicht "nachholen"
  lastTime = now;
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  draw();
  requestAnimationFrame(loop);
}

/* ---------- Grösse: Canvas scharf auf jedem Bildschirm ---------- */

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = stage.clientWidth;
  const height = (width * H) / W;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform((width * dpr) / W, 0, 0, (width * dpr) / W, 0, 0);
}
new ResizeObserver(resize).observe(stage);

/* ---------- Steuerung ---------- */

const dialogOpen = () => document.querySelector("dialog[open]");

// Wurde zuletzt mit Maus/Finger oder mit der Tastatur (Tab) bedient?
// Nach einem Mausklick z. B. auf den Ton-Knopf bleibt dieser fokussiert. Ohne diese Unterscheidung
// würde die Leertaste dann den Ton umschalten statt flattern.
let usedPointer = false;
window.addEventListener("pointerdown", () => (usedPointer = true), true);
window.addEventListener("keydown", (event) => {
  if (event.key === "Tab") usedPointer = false;
});

window.addEventListener("keydown", (event) => {
  if (!["Space", "ArrowUp", "KeyW"].includes(event.code)) return;
  if (dialogOpen()) return;
  const control =
    event.target instanceof Element &&
    event.target.closest("a, button, input, textarea");
  if (control) {
    // In Textfeldern immer normal tippen. Knöpfe und Links nur dann normal,
    // wenn man mit Tab dorthin gekommen ist; nach einem Mausklick flattert die Leertaste.
    if (control.matches("input, textarea") || !usedPointer) return;
    control.blur();
  }
  event.preventDefault(); // Leertaste soll nicht die Seite scrollen
  if (!event.repeat) flap();
});
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault(); // verhindert auch, dass der Fokus wechselt, darum selbst wegnehmen:
  // z. B. vom Ton-Knopf oder vom Namensfeld (sonst bleibt auf dem Handy die Tastatur offen)
  if (document.activeElement && document.activeElement !== document.body)
    document.activeElement.blur();
  flap();
});

// Tab gewechselt: Spiel anhalten statt den Spatz abstürzen zu lassen
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "play") state = "paused";
});

/* ---------- Bestenliste (php/flappy.php) ----------
   Jede Runde meldet beim Start dem Server "jetzt geht es los". Nach dem Absturz wird ein neuer
   persönlicher Rekord mit dieser Runde gespeichert. Der Server prüft, ob die Zeit für die Punkte reicht.
   Der Name wird einmal eingegeben und im Browser gemerkt, danach geht jeder neue Rekord automatisch rein.
   Ohne PHP (z. B. Live Server) läuft das Spiel normal, die Liste zeigt nur einen Hinweis. */

const leaderboard = (() => {
  const API = asset("php/flappy.php");
  const NAME_KEY = "mmp_flappy_name";
  const list = document.querySelector("[data-board-list]");
  const note = document.querySelector("[data-board-note]");
  const meLine = document.querySelector("[data-board-me]");
  const form = document.querySelector("[data-board-form]");
  const label = document.querySelector("[data-board-label]");
  const hint = document.querySelector("[data-board-hint]");
  const submit = document.querySelector("[data-board-submit]");
  const input = form.elements.name;

  let online = false;
  let me = null; // { name, score, rank } vom Server, null = noch nie eingetragen
  let run = null; // Promise mit der Kennung der laufenden Runde
  let pending = null; // { run, score }: Rekord, der noch einen Namen braucht
  let renaming = false;
  let saving = false;
  let localName = "";
  try {
    localName = localStorage.getItem(NAME_KEY) || "";
  } catch {
    /* privates Fenster */
  }
  const api = {
    line: "", // Text für die Absturz-Karte im Spiel
    lineScore: -1, // gehört zu dieser Punktzahl
  };

  async function call(method, data) {
    let response;
    try {
      response = await fetch(API, {
        method,
        body: data ? new URLSearchParams(data) : undefined,
        headers: { Accept: "application/json" },
      });
    } catch {
      throw Object.assign(new Error("Keine Verbindung."), { network: true });
    }
    const json = await response.json().catch(() => null); // ohne PHP kommt kein JSON
    if (!json) throw Object.assign(new Error("offline"), { offline: true });
    if (!response.ok) throw new Error(json.error || "Gerade nicht erreichbar.");
    return json;
  }

  const myName = () => (me && me.name) || localName;

  function render(data) {
    if (data) {
      online = true;
      me = data.me;
      list.replaceChildren(
        ...data.top.map((row, i) => {
          const li = document.createElement("li");
          const name = document.createElement("span");
          name.className = "flappy-board__name";
          name.textContent = row.name;
          if (me && me.rank === i + 1) {
            li.className = "is-me";
            const you = document.createElement("span");
            you.className = "flappy-board__you";
            you.textContent = "du";
            name.append(you);
          }
          const points = document.createElement("span");
          points.className = "flappy-board__score";
          points.textContent = row.score;
          li.append(name, points);
          return li;
        })
      );
      note.hidden = data.top.length > 0;
      note.textContent =
        "Noch niemand drin. Der erste Punkt reicht für Platz 1!";
    }
    if (!online) return;

    // eigene Zeile unter der Liste ("Du spielst als …")
    const name = myName();
    if (name) {
      meLine.replaceChildren();
      const b = document.createElement("b");
      b.textContent = name;
      meLine.append("Du spielst als ", b);
      if (me && me.rank && me.rank > 10)
        meLine.append(` · Platz ${me.rank} mit ${me.score} Punkten`);
      meLine.append(" · ");
      const change = document.createElement("button");
      change.type = "button";
      change.className = "flappy-board__link";
      change.textContent = "Name ändern";
      change.addEventListener("click", () => {
        renaming = true;
        showForm();
        input.focus();
        input.select();
      });
      meLine.append(change);
    }
    showForm();
  }

  // Formular: wenn noch kein Name da ist, ein Rekord wartet oder der Name geändert wird
  function showForm() {
    form.hidden = !(!myName() || renaming);
    form.classList.toggle("is-record", !!pending);
    if (pending) {
      label.textContent = `Neuer Rekord: ${pending.score} ${
        pending.score === 1 ? "Punkt" : "Punkte"
      }. Dein Name?`;
      submit.textContent = "Eintragen";
      hint.textContent =
        "Danach kommt jeder neue Rekord automatisch hier rein.";
    } else if (renaming) {
      label.textContent = "Neuer Name";
      submit.textContent = "Speichern";
      hint.textContent = "Gilt für deinen Eintrag in der Liste.";
    } else {
      label.textContent = "Dein Name für die Bestenliste";
      submit.textContent = "Speichern";
      hint.textContent =
        "Danach kommt jeder neue Rekord automatisch hier rein.";
    }
    if (!input.value && myName()) input.value = myName();
    meLine.hidden = !myName() || !form.hidden;
  }

  function setLine(text, forScore) {
    api.line = text;
    api.lineScore = forScore;
  }

  async function save() {
    if (!pending || saving) return;
    const job = pending; // falls während dem Speichern schon der nächste Rekord kommt
    const { score } = job;
    saving = true;
    setLine("Wird eingetragen …", score);
    try {
      const id = await job.run;
      if (!id)
        throw new Error(
          "Diese Runde hat der Server nicht mitbekommen (kein Internet beim Start). Sie zählt nicht für die Bestenliste."
        );
      const data = await call("POST", {
        action: "save",
        run: id,
        score,
        name: myName(),
      });
      if (pending === job) pending = null;
      render(data);
      const rank = data.me && data.me.rank;
      setLine(
        rank ? `Bestenliste: Platz ${rank}` : "In der Bestenliste",
        score
      );
      toast(
        "Bestenliste",
        rank
          ? `Platz ${rank} mit ${score} ${score === 1 ? "Punkt" : "Punkten"}`
          : "Eingetragen"
      );
    } catch (error) {
      if (error.network) {
        // Kein Internet: Rekord merken und später nachtragen (wieder online oder nach der nächsten Runde)
        setLine("Offline, wird nachgetragen", score);
        toast(
          "Bestenliste",
          "Keine Verbindung. Dein Rekord wird nachgetragen, sobald du wieder online bist."
        );
        return;
      }
      if (pending === job) pending = null;
      setLine("", -1);
      showForm();
      if (!error.offline) toast("Bestenliste", error.message);
    } finally {
      saving = false;
      if (pending && pending !== job && myName()) save(); // neuer Rekord kam dazwischen
    }
  }
  window.addEventListener("online", () => {
    if (pending && myName()) save();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = input.value.replace(/\s+/g, " ").trim();
    if (!name) {
      input.focus();
      return;
    }
    localName = name;
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      /* privates Fenster: Name gilt nur bis zum Neuladen */
    }
    input.blur(); // Leertaste flattert wieder
    const wasRenaming = renaming;
    renaming = false;
    if (pending) {
      form.hidden = true;
      await save();
    } else if (wasRenaming && me) {
      submit.disabled = true;
      try {
        render(await call("POST", { action: "name", name }));
      } catch (error) {
        toast("Bestenliste", error.message);
      } finally {
        submit.disabled = false;
      }
    }
    render();
  });

  api.startRun = () => {
    run = call("POST", { action: "start" })
      .then((data) => data.run)
      .catch(() => null);
  };

  api.finish = (points) => {
    setLine("", -1);
    if (!online || points < 1 || !run) return;
    const record =
      points > ((me && me.score) || 0) &&
      points > ((pending && pending.score) || 0);
    if (!record) {
      if (pending && myName()) save(); // wartender Rekord (z. B. vorhin ohne Internet) nochmal versuchen
      return;
    }
    pending = { run, score: points };
    run = null;
    if (myName()) save();
    else {
      // Zeigen, wo das Namensfeld ist: darunter (Handy), links oder rechts neben dem Spiel
      const box = form.getBoundingClientRect();
      const game = stage.getBoundingClientRect();
      const line =
        box.top >= game.bottom
          ? "Name unten eintragen ↓"
          : box.left >= game.right
          ? "Name eintragen →"
          : "← Name eintragen";
      setLine(line, points);
      showForm();
    }
  };

  // Laden beim Öffnen der Seite
  call("GET")
    .then(render)
    .catch(() => {
      note.textContent =
        "Die Bestenliste ist gerade nicht erreichbar. Spielen geht trotzdem.";
    });

  return api;
})();

/* ---------- Start ---------- */

reset();
resize();
requestAnimationFrame(loop);
unlock("flappy"); // Achievement: das Spiel gefunden
