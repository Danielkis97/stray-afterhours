// The last two strokes and the whole bell: three painted scenes that move, a few lines, one button. They come once, on the
// way back into town, and can be read again at the bell.
import { type Ending } from "../data/bell";
import { bellSprite, clapper, plinthArt, swingBell } from "../gfx/bellart";
import { STEPS, cog } from "../gfx/dial";
import { mix } from "../gfx/pixel";
import { pen } from "../gfx/surface";
import { $1, esc, type Host } from "./host";
import { speck } from "./stage";

// The scenes are painted around a middle of 256 x 120; the frame shows as much to the sides and above as it has room for.
let L = 0, R = 256, U = 0;
const W = 256, H = 120, TAU = Math.PI * 2, ALL = Array.from({ length: 13 }, (_, i) => i + 1);
type C = CanvasRenderingContext2D;
const box = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const ball = (c: C, x: number, y: number, r: number, col: string, k = 1) => { c.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); c.fillRect(Math.round(x - w), Math.round(y + j * k), w * 2, 1); } };
const ring = (c: C, x: number, y: number, r: number, col: string, gap = 0, k = 1) => { const n = Math.max(16, Math.round(r * 5)); c.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && i % gap === 0) continue; const a = (i / n) * TAU; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * k), 1, 1); } };
const line = (c: C, x: number, y: number, a: number, l: number, w: number, col: string) => { c.fillStyle = col; for (let i = 0; i <= l; i++) c.fillRect(Math.round(x + Math.cos(a) * i - w / 2), Math.round(y + Math.sin(a) * i - w / 2), w, w); };
const sky = (c: C, top: string, low: string, h: number, t: number) => { box(c, L, U, R - L, -U + 1, top); for (let i = 0; i < 12; i++) box(c, L, (i * h) / 12, R - L, h / 12 + 1, mix(top, low, i / 11)); for (let i = 0; i < 110; i++) { const y = U + speck(i, 7) * (h * 0.8 - U), on = Math.sin(t * (0.6 + speck(i, 9)) + i) > -0.6; if (on) box(c, L + speck(i, 3) * (R - L), y, 1, 1, speck(i, 5) > 0.8 ? "#ffffff" : "#a89ad8"); } };

/** Up behind the clock face: a chair, a lamp, a key that is still warm. */
function chair(c: C, t: number) {
  box(c, L, U, R - L, H - U, "#171022"); for (let y = Math.floor(U / 9) * 9; y < 92; y += 9) for (let x = Math.floor(L / 18) * 18 - ((y / 9) & 1) * 9; x < R; x += 18) { box(c, x, y, 17, 8, speck(x, y) > 0.6 ? "#241a34" : "#1f162e"); box(c, x, y, 17, 1, "#2e2242"); }
  ball(c, 96, 46, 43, "#0c0814"); ball(c, 96, 46, 40, "#d8b878"); ball(c, 96, 46, 38, "#f2dca0"); ball(c, 96, 46, 26, "#ffeec0"); for (let i = 0; i < 13; i++) { const a = -(i / 13) * TAU - Math.PI / 2; ball(c, 96 + Math.cos(a) * 33, 46 + Math.sin(a) * 33, i ? 1 : 3, "#5a3a24"); } // the numbers run backwards from in here
  const h = -t * 0.12 - 1.2, m = -t * 0.9; line(c, 96, 46, h, 18, 3, "#3a2418"); line(c, 96, 46, m, 29, 2, "#3a2418"); ball(c, 96, 46, 3, "#8a3a24");
  const g = (r: number, n: number, s: number, x: number, y: number, v: number) => { const p = cog(r, n, s, Math.floor(t * v * STEPS), 0, false); c.drawImage(p, Math.round(x - p.width / 2), Math.round(y - p.height / 2)); }; g(24, 16, 4, 214, 22, 0.6); g(14, 10, 5, 184, 44, -0.95); g(18, 12, 4, 18, 14, 0.7);
  box(c, L, 92, R - L, 28, "#4a2c22"); for (let x = Math.floor(L / 32) * 32; x < R; x += 32) { box(c, x, 92, 31, 28, speck(x, 2) > 0.5 ? "#543226" : "#4c2d22"); box(c, x, 92, 31, 1, "#7a4c34"); } c.globalAlpha = 0.16; c.fillStyle = "#ffe8a8"; c.beginPath(); c.moveTo(66, 92); c.lineTo(126, 92); c.lineTo(168, 120); c.lineTo(44, 120); c.fill(); c.globalAlpha = 1;
  // The chair, pushed back a little, a coat over it.
  box(c, 132, 58, 4, 46, "#2a140e"); box(c, 156, 58, 4, 46, "#2a140e"); box(c, 133, 58, 2, 46, "#a86a3c"); box(c, 157, 58, 2, 46, "#a86a3c"); for (const y of [60, 68, 76]) { box(c, 135, y, 22, 4, "#2a140e"); box(c, 135, y, 22, 2, "#c88850"); } box(c, 129, 84, 34, 6, "#2a140e"); box(c, 130, 84, 32, 3, "#d8985a"); box(c, 130, 90, 4, 20, "#7a4a2c"); box(c, 158, 90, 4, 20, "#7a4a2c");
  box(c, 146, 60, 20, 22, "#1c2648"); box(c, 147, 60, 18, 20, "#34487e"); box(c, 147, 60, 18, 2, "#6a86c8"); box(c, 152, 64, 2, 16, "#22305a");
  box(c, 178, 78, 58, 6, "#2a140e"); box(c, 179, 78, 56, 3, "#c88850"); box(c, 183, 84, 4, 26, "#7a4a2c"); box(c, 227, 84, 4, 26, "#7a4a2c");
  const f = 1 + Math.sin(t * 9) * 0.06; c.globalCompositeOperation = "lighter"; for (const [r, a] of [[44, 0.07], [30, 0.1], [16, 0.16]]) { c.globalAlpha = a * f; ball(c, 224, 62, r, "#ffb04a"); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; box(c, 220, 72, 9, 6, "#8a5a28"); box(c, 221, 57, 7, 15, "#ffe9a8"); box(c, 223, 61, 3, 8, "#ffffff"); box(c, 220, 54, 9, 3, "#c89038");
  box(c, 184, 74, 20, 4, "#6a2430"); box(c, 185, 71, 18, 4, "#f4e8cc"); box(c, 194, 71, 1, 4, "#a89a78"); for (let i = 0; i < 3; i++) box(c, 187, 72 + i, 5, 1, i & 1 ? "#f4e8cc" : "#8a7a5a"); // the book
  box(c, 208, 72, 7, 6, "#e8e4f0"); box(c, 215, 73, 2, 3, "#a8a4b8"); for (let i = 0; i < 9; i++) { const q = (t * 0.5 + i / 9) % 1; c.globalAlpha = 0.5 * (1 - q); box(c, 211 + Math.sin(q * 7 + i) * 2, 70 - q * 20, 2, 2, "#ffffff"); } c.globalAlpha = 1;
  const k = 0.5 + 0.5 * Math.sin(t * 2.4); c.globalAlpha = 0.25 + 0.3 * k; ball(c, 145, 82, 11, "#ffcf6a", 0.5); c.globalAlpha = 1; box(c, 138, 80, 14, 3, "#f0b84a"); box(c, 138, 80, 14, 1, "#fff0b8"); ring(c, 135, 81, 3, "#f0b84a"); ring(c, 135, 81, 2, "#f0b84a"); box(c, 149, 83, 3, 3, "#c8842e"); // the key, still warm
}
/** Under the bell: you, and everybody you have been. */
function mirror(c: C, t: number, me: HTMLCanvasElement) {
  sky(c, "#0c0824", "#5a2a5e", 98, t); ball(c, 206, 26, 13, "#ffe9c0"); ball(c, 201, 23, 12, "#1c1038"); box(c, L, 98, R - L, 22, "#2a2040"); box(c, L, 98, R - L, 1, "#6a5488"); for (let x = Math.floor(L / 24) * 24; x < R; x += 24) box(c, x, 104, 23, 1, "#382c52");
  const s = Math.sin(t * 2.1), beat = (t * 2.1 / Math.PI) % 1; for (let i = 0; i < 4; i++) { const q = (beat + i) / 4; c.globalAlpha = 0.6 * (1 - q); ring(c, 128, 44, 26 + q * 110, "#ffe08a", 3, 0.75); } c.globalAlpha = 1;
  box(c, 70, 4, 116, 6, "#2a140e"); box(c, 70, 4, 116, 3, "#a86a3c"); box(c, 70, 10, 5, 88, "#3a2030"); box(c, 181, 10, 5, 88, "#3a2030"); box(c, 71, 10, 2, 88, "#8a6a80"); box(c, 182, 10, 2, 88, "#8a6a80");
  const b = bellSprite(30, { hung: ALL, gold: [13] }); clapper(c, 128 - Math.round(s * 9), 10 + b.h + 1, 5); swingBell(c, b.img, 128 - (b.w >> 1), 10, s, 12);
  // Twelve nights, each a little fainter, and tonight in front.
  const w = me.width, h = me.height, k = 0.62; for (let i = 12; i >= 1; i--) { const x = 128 + (i % 2 ? -1 : 1) * (18 + i * 8); c.globalAlpha = Math.max(0.1, 0.6 - i * 0.042); c.drawImage(me, Math.round(x - (w * k) / 2), Math.round(108 - h * k * 0.92), Math.round(w * k), Math.round(h * k)); } c.globalAlpha = 1;
  const p = plinthArt(true); c.drawImage(p.img, 128 - p.ax, 116 - p.ay); c.drawImage(me, Math.round(128 - w / 2), Math.round(98 - h * 0.92));
}
/** The whole valley asleep, and the hour that belongs to whoever is awake. */
function valley(c: C, t: number) {
  sky(c, "#0a0a2c", "#c8607a", 88, t); box(c, L, 86, R - L, 34, "#2c1a48"); ball(c, 42, 28, 11, "#fff0c8");
  const n = Math.min(13, Math.floor(t * 1.4)), q = (t * 1.4) % 1; for (let i = 0; i < 3; i++) { const z = (q + i) / 3; if (n > i || n === 13) { c.globalAlpha = 0.55 * (1 - z); ring(c, 128, 40, 18 + z * 150, "#ffe9a8", 3, 0.55); } } c.globalAlpha = 1;
  for (const [base, tall, wide, col, edge, seed] of [[96, 34, 15, "#4a2a62", "#7a4a8a", 3], [106, 30, 19, "#2c1a48", "#54386e", 8]] as const) for (let x = L - 4, i = 0; x < R; i++) { const bw = wide + Math.floor(speck(i, seed) * 9), top = base - 8 - Math.floor(speck(i, seed + 1) * tall); box(c, x, top, bw, H - top, col); box(c, x, top, bw, 1, edge); if (speck(i, seed + 2) > 0.5) for (let j = 0; j < 5; j++) box(c, x + j + 1, top - j, Math.max(1, bw - 2 - j * 2), 1, edge); for (let y = top + 5; y < H - 4; y += 7) for (let v = 3; v < bw - 3; v += 5) if (speck(x + v, y + seed) < 0.06 + n * 0.016) box(c, x + v, y, 2, 3, speck(v, y) > 0.5 ? "#ffd27a" : "#ff9a5a"); x += bw + 1; }
  box(c, 92, 6, 72, 5, "#2a140e"); box(c, 92, 6, 72, 2, "#c88850"); box(c, 92, 11, 6, 103, "#54466a"); box(c, 158, 11, 6, 103, "#54466a"); box(c, 92, 11, 2, 103, "#9a8ab0"); box(c, 158, 11, 2, 103, "#9a8ab0"); for (let i = 0; i < 9; i++) box(c, 90 + i * 4, 5 - i, 76 - i * 8, 1, i ? "#4a4a8a" : "#7a7ac0");
  const s = Math.sin(t * 4.4) * (n < 13 ? 1 : 0.7), b = bellSprite(24, { hung: ALL, gold: ALL.slice(0, n) }); clapper(c, 128 - Math.round(s * 7), 11 + b.h + 1, 4); swingBell(c, b.img, 128 - (b.w >> 1), 11, s, 9);
  // On the ridge, everybody who is awake.
  box(c, L, 112, R - L, 8, "#120a20"); for (let i = Math.floor(L / 17); i * 17 < R; i++) { const x = 8 + i * 17 + speck(i, 4) * 6, h = 6 + Math.round(speck(i, 6) * 4), y = 112 - h; box(c, x, y, 7, h, "#120a20"); box(c, x, y - 2, 2, 2, "#120a20"); box(c, x + 5, y - 2, 2, 2, "#120a20"); if (Math.sin(t * 1.3 + i * 2) > -0.93) { box(c, x + 1, y + 2, 1, 1, "#ffe9a0"); box(c, x + 5, y + 2, 1, 1, "#ffe9a0"); } }
}

export function showEnding(h: Host, e: Ending, done: () => void) {
  h.overlay(`<div class="bell-end e-${e.id}"><canvas width="${W}" height="${H}" aria-hidden="true"></canvas><div class="be-words"><small>${e.over}</small><h2>${esc(e.title)}</h2>${e.lines.map((l, i) => `<p style="--i:${i}">${esc(l)}</p>`).join("")}<button class="btn primary" id="be-go" style="--i:${e.lines.length}">${esc(e.go)}</button></div></div>`, "stash");
  const cv = $1<HTMLCanvasElement>(".bell-end canvas")!, c = pen(cv), me = h.me(), t0 = performance.now(); let last = -1, struck = -1;
  const fit = () => { const b = cv.getBoundingClientRect(), k = Math.max(1, Math.floor(Math.min(b.height / 104, b.width / 170))), w = Math.max(2, Math.round(b.width / k / 2) * 2), g = Math.max(2, Math.round(b.height / k)); if (cv.width !== w || cv.height !== g) { cv.width = w; cv.height = g; } c.imageSmoothingEnabled = false; L = -Math.floor((w - W) / 2); R = L + w; U = H - g; c.setTransform(1, 0, 0, 1, -L, -U); };
  const frame = () => {
    if (!cv.isConnected) return; const t = (performance.now() - t0) / 1000, f = Math.floor(t * 20); requestAnimationFrame(frame); if (f === last) return; last = f; fit();
    if (e.id === "12") chair(c, t); else if (e.id === "13") mirror(c, t, me); else valley(c, t);
    const n = e.id === "all" ? Math.min(12, Math.floor(t * 1.4)) : e.id === "13" ? Math.min(4, Math.floor(t / 1.5)) : Math.min(5, Math.floor(t)); if (n !== struck) { struck = n; h.sound(e.id === "12" ? "tock" : n % (e.id === "13" ? 2 : 4) ? `note:${n % 7}` : "gong"); }
  };
  frame(); $1("#be-go")!.onclick = () => { h.sound("page"); done(); };
}
