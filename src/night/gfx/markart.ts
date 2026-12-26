// How the five landmarks look while they are awake (rules in game/landmarks): the lit tiles of the dance floor, crows,
// falling containers, the wall of water, the Thirteenth Bell. The landmarks themselves are Blender models
// (art/street/marks.py) that stand in the map as props. Drawing only.
import { pixOval } from "./pixline";
import { mix, Pix } from "./pixel";
import { ctxText, textWidth } from "./font";
import { atlasFrame, glowOf } from "./streetatlas";
import { waterWall } from "./diveart";
import { BELL_TIME, DECK_BEATS, DECK_TILE, DECK_TIME, DROP_R, DROP_TIME, MARK_COLOR, MARK_HOLD, type Landmarks, type Mark } from "../game/landmarks";
import type { Run } from "../game/run";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
type On = (x: number, y: number, m: number) => boolean;
type L = { x: number; y: number; r: number; color: string; a?: number };
const STEP = ["#ff5ad8", "#5af0ff", "#ffe15a", "#8a6aff"];

/** A pixel ring on the ground: dashes that turn, and the part already held as a thick arc. */
function ring(c: Ctx, x: number, y: number, r: number, col: string, k: number, t: number) {
  const n = Math.round(r * 1.6);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, full = i / n < k;
    if (!full && (i + Math.floor(t * 10)) % 6 > 2) continue;
    c.globalAlpha = full ? 1 : 0.6; c.fillStyle = full ? "#ffffff" : col;
    const s = full ? 3 : 2; c.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r * 0.62) - 1, s, s);
  }
  c.globalAlpha = 1;
}

export function markGround(c: Ctx, X: Num, Y: Num, lm: Landmarks, run: Run, t: number, on: On) {
  for (const s of lm.walls) waterWall(c, X, Y, s, t, 0);
  for (const m of lm.list) {
    if (!on(m.x, m.y, 130)) continue;
    if (m.kind === "deck") { deck(c, X, Y, lm, m, t); continue; }
    const near = Math.hypot(run.px - m.x, run.py - m.y) < 150;
    if (m.rest > 0) { // resting: a short bar in the pavement fills until it is ready again
      if (!near) continue;
      const k = 1 - m.rest / m.full, x = X(m.x) - 14, y = Y(m.y) + 12;
      c.fillStyle = "#0c0a18"; c.fillRect(x - 1, y - 1, 30, 4); c.fillStyle = mix(MARK_COLOR[m.kind], "#0c0a18", 0.35); c.fillRect(x, y, Math.round(28 * k), 2);
      continue;
    }
    ring(c, X(m.x), Y(m.y + 2), m.kind === "crane" ? 46 : m.kind === "gong" ? 44 : m.kind === "oak" ? 40 : 32, MARK_COLOR[m.kind], m.hold / (MARK_HOLD[m.kind] ?? 1), t);
  }
  // Where a container comes down.
  for (const d of lm.drops) {
    if (d.t >= DROP_TIME || !on(d.x, d.y, 80)) continue;
    const k = d.t / DROP_TIME, x = X(d.x), y = Y(d.y);
    c.globalAlpha = 0.25 + k * 0.4; c.fillStyle = "#05040c"; pixOval(c, x, y, DROP_R * (0.35 + 0.5 * k), DROP_R * 0.7 * (0.35 + 0.5 * k), c.fillStyle as string); c.globalAlpha = 1;
    ring(c, x, y, DROP_R, "#ff9a4a", k, t * 2);
  }
}

function deck(c: Ctx, X: Num, Y: Num, lm: Landmarks, m: Mark, t: number) {
  const s = atlasFrame("m_deck"), d = lm.dance;
  if (s) c.drawImage(s.img, X(m.x - s.ax), Y(m.y - s.ay));
  else { c.fillStyle = "#1a1830"; c.fillRect(X(m.x - 48), Y(m.y - 50), 96, 96); }
  const h = DECK_TILE / 2 - 1, tile = (i: number, col: string, a: number) => { const q = lm.tileAt(m, i); c.globalAlpha = a; c.fillStyle = col; c.fillRect(X(q.x - h), Y(q.y - h), Math.round(h * 2), Math.round(h * 2)); };
  if (m.hot < 4) for (let i = 0; i < 16; i++) tile(i, STEP[(i + (i >> 2) + Math.floor(m.hot * 9)) % 4], 0.85 * Math.min(1, 4 - m.hot)); // the finale: every tile at once
  if (m.rest > 0) { c.globalAlpha = 1; return; }
  // A checkerboard breathing in the colour of the beat, so the floor looks alive before anyone steps on it.
  for (let i = 0; i < 16; i++) if ((i + (i >> 2)) % 2 === Math.floor(t * 2) % 2) tile(i, d.on ? STEP[d.beat % 4] : "#6a4aff", d.on ? 0.22 : 0.16);
  if (d.flash < 0.35 && d.hit >= 0) tile(d.hit, "#ffffff", 1 - d.flash / 0.35);
  const q = lm.tileAt(m, d.tile), col = STEP[d.beat % 4], pulse = 0.72 + 0.28 * Math.sin(t * (d.on ? 14 : 6));
  tile(d.tile, col, pulse); c.globalAlpha = 1;
  const x = X(q.x - h), y = Y(q.y - h), w = Math.round(h * 2);
  c.fillStyle = "#ffffff"; c.fillRect(x, y, w, 2); c.fillRect(x, y + w - 2, w, 2); c.fillRect(x, y, 2, w); c.fillRect(x + w - 2, y, 2, w);
  if (d.on) { // time left on the tile: a block that shrinks to its middle
    const k = Math.max(0, d.t / DECK_TIME), b = Math.round((w - 8) * k); c.fillStyle = "#ffffff"; c.globalAlpha = 0.85; c.fillRect(x + ((w - b) >> 1), y + ((w - b) >> 1), b, b); c.globalAlpha = 1;
  } else { const p = Math.round(Math.abs(Math.sin(t * 5)) * 3), mx = x + (w >> 1), my = y + (w >> 1) + p; for (let j = 0; j < 5; j++) c.fillRect(mx - 5 + j, my - 3 + j, 10 - j * 2, 1); }
}

// A crow in the air, four wing beats, drawn once: body, wedge tail and beak stay, the wings fold through.
const birds: HTMLCanvasElement[] = [];
function bird(i: number) {
  if (!birds.length) for (const lift of [-9, -3, 6, 0]) {
    const p = new Pix(34, 26), y = 13, INK = "#120d20", MID = "#3b3160", LIT = "#8474c4";
    p.poly([[13, y - 1], [1, y - 3], [3, y], [1, y + 3], [13, y + 2]], INK); p.line(3, y - 2, 11, y, MID, 1); // tail
    p.poly([[11, y], [17, y + lift], [9, y + lift * 1.25], [6, y + lift * 0.9]], "#241c3c"); // far wing
    p.ellipse(17, y, 7.5, 3.6, INK); p.ellipse(17, y - 1, 5.5, 1.6, MID); p.ball(25, y - 1.5, 3.2, 3, INK, MID, INK);
    p.poly([[27, y - 3], [33, y - 0.5], [27, y + 0.5]], "#e8a83a"); p.set(26, y - 3, "#ffe15a"); p.set(25, y - 3, "#ffe15a");
    p.poly([[13, y - 1], [21, y - 1], [17, y + lift * 1.3], [11, y + lift * 1.45], [8, y + lift * 1.1]], INK); p.line(19, y - 1, 13, y + lift * 1.3, LIT, 1); p.line(16, y - 1, 10, y + lift * 1.2, MID, 1);
    p.outline("#b8a4ff"); birds.push(p.canvas());
  }
  return birds[i % 4];
}

export function markObjects(push: (y: number, draw: () => void) => void, c: Ctx, X: Num, Y: Num, lm: Landmarks, t: number, on: On) {
  for (const d of lm.drops) {
    if (!on(d.x, d.y, 200)) continue;
    const fall = d.t < DROP_TIME, k = Math.min(1, d.t / DROP_TIME), s = (fall ? atlasFrame("container", d.v) : null) ?? atlasFrame("m_wreck", d.v);
    if (!s) continue;
    if (!fall) { push(d.y + 8, () => c.drawImage(s.img, X(d.x - s.ax), Y(d.y - s.ay + 8))); continue; }
    // It hangs, sways and is let go.
    const free = Math.max(0, (k - 0.72) / 0.28), alt = Math.round(170 * (1 - free * free)), sway = Math.round(Math.sin(d.t * 9) * 4 * (1 - free));
    push(d.y + 40, () => {
      const x = X(d.x + sway), y = Y(d.y - alt);
      if (!free) { c.fillStyle = "#1a1626"; c.fillRect(x - 1, y - 400, 3, 370); c.fillStyle = "#c8a45a"; c.fillRect(x, y - 400, 1, 370); }
      c.drawImage(s.img, x - s.ax, y - s.ay);
    });
  }
  lm.crows.forEach((q, i) => {
    if (!on(q.x, q.y, 20)) return;
    push(q.y + 60, () => { const img = bird(q.prey ? 3 : Math.floor(t * 13 + i * 1.7)); c.save(); c.translate(X(q.x), Y(q.y)); if (q.vx < 0) c.scale(-1, 1); if (q.prey) c.rotate(Math.atan2(q.vy, Math.abs(q.vx) || 1) * 0.7); c.drawImage(img, -17, -13); c.restore(); });
  });
}

/** On top of the night: what shines by itself. */
export function markGlow(c: Ctx, X: Num, Y: Num, lm: Landmarks, run: Run, t: number, on: On) {
  c.globalCompositeOperation = "lighter";
  for (const m of lm.list) {
    if (!on(m.x, m.y, 150)) continue;
    if (m.kind === "deck") {
      const s = atlasFrame("m_deck"), g = s && glowOf(s.img); if (g) { c.globalAlpha = 0.8; c.drawImage(g, X(m.x - s!.ax), Y(m.y - s!.ay)); }
      if (m.rest <= 0) { const q = lm.tileAt(m, lm.dance.tile), h = DECK_TILE / 2; c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 8); c.fillStyle = STEP[lm.dance.beat % 4]; c.fillRect(X(q.x - h), Y(q.y - h), h * 2, h * 2); }
    }
    if (m.kind === "gong" && m.hot < 1.1) { // the disc still trembles
      const k = 1 - m.hot / 1.1; c.fillStyle = "#ffe9a0";
      for (let i = 0; i < 3; i++) { const r = 14 + i * 5 + Math.sin(t * 60 + i) * 2; c.globalAlpha = k * (0.6 - i * 0.15); for (let a = 0; a < 40; a++) c.fillRect(X(m.x + Math.cos(a / 40 * Math.PI * 2) * r), Y(m.y - 27 + Math.sin(a / 40 * Math.PI * 2) * r), 2, 2); }
    }
  }
  if (lm.bell > 0) bell(c, X, Y, lm.bell, run);
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  for (const m of lm.list) if (m.kind === "deck" && lm.dance.on && on(m.x, m.y, 80)) { const s = `${lm.dance.beat} / ${DECK_BEATS}`; ctxText(c, s, X(m.x) - (textWidth(s) >> 1), Y(m.y) - 66, "#ffffff"); }
}

// Thirteen strokes: the face of a clock spreads from the Stray with each, its hand jumps on by one.
function bell(c: Ctx, X: Num, Y: Num, left: number, run: Run) {
  const n = (BELL_TIME - left) / (BELL_TIME / 13), k = n % 1, fade = Math.min(1, left), x = X(run.px), y = Y(run.py - 6);
  c.fillStyle = "#c8d8ff";
  for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2, r = 40 + k * 210; c.globalAlpha = (1 - k) * 0.8 * fade; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.62), 3, 3); }
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 - Math.PI / 2, lit = i <= n; c.globalAlpha = (lit ? 0.95 : 0.3) * fade; c.fillStyle = lit ? "#ffe9a0" : "#8aa4e8";
    const px = Math.round(x + Math.cos(a) * 84), py = Math.round(y + Math.sin(a) * 52); c.fillRect(px - 2, py - 2, 5, 5);
  }
  const h = (Math.floor(n) / 13) * Math.PI * 2 - Math.PI / 2; c.globalAlpha = 0.9 * fade; c.fillStyle = "#ffffff";
  for (let i = 26; i < 74; i += 2) c.fillRect(Math.round(x + Math.cos(h) * i) - 1, Math.round(y + Math.sin(h) * i * 0.62) - 1, i < 60 ? 3 : 2, i < 60 ? 3 : 2);
}

export function markLights(out: L[], lm: Landmarks, run: Run, t: number, on: On) {
  for (const m of lm.list) {
    if (!on(m.x, m.y, 200)) continue;
    if (m.kind === "deck") out.push({ x: m.x, y: m.y, r: m.hot < 4 ? 170 : 96, color: STEP[Math.floor(t * (lm.dance.on || m.hot < 4 ? 4 : 1)) % 4], a: m.rest > 0 && m.hot > 4 ? 0.25 : 0.75 });
    else if (m.kind === "gong" && m.hot < 1.4) out.push({ x: m.x, y: m.y - 24, r: 230, color: "#ffd27a", a: 1 - m.hot / 1.4 });
    else if (m.rest <= 0) out.push({ x: m.x, y: m.y - 6, r: 62, color: MARK_COLOR[m.kind], a: 0.4 + 0.15 * Math.sin(t * 3) });
  }
  for (const d of lm.drops) if (d.t < DROP_TIME) out.push({ x: d.x, y: d.y, r: 90, color: "#ff9a4a", a: 0.5 + 0.4 * Math.sin(t * 20) });
  if (lm.bell > 0) out.push({ x: run.px, y: run.py, r: 330, color: "#a8c0ff", a: Math.min(1, lm.bell) * 0.9 });
}
