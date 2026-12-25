// The picture behind the page before a night. Every gate has its own: the roofs under the moon, the canal below them, and
// the back of the great dial. The Waker one has picked stands in it, on the same pixels. Drawing only.
import type { StageId } from "../world/map";
import { ctxText, textWidth } from "../gfx/font";
import { cog, cogFrame, STEPS } from "../gfx/dial";
import { pen, surface } from "../gfx/surface";
import { ROMAN } from "../gfx/towerart";
import { bay, cloud, dice, hex, lights, row, sky, starry, twinkle, type Sky } from "./title";

type Ctx = CanvasRenderingContext2D;
type Scene = { w: number; h: number; back: HTMLCanvasElement; ledge: HTMLCanvasElement; below: string; live: (c: Ctx, t: number) => void; near?: (c: Ctx, t: number) => void };
const TAU = Math.PI * 2;
const px = (c: Ctx, x: number, y: number, w: number, h: number, q: string) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** Paints every pixel by a rule: a colour as three numbers. */
function field(w: number, h: number, at: (x: number, y: number) => readonly number[]) {
  const g = surface(w, h), c = pen(g), d = c.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const q = at(x, y); d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = 255; }
  c.putImageData(d, 0, 0); return g;
}
const step = (r: number[][], q: number, x: number, y: number) => r[Math.max(0, Math.min(r.length - 1, Math.round(q + bay(x, y) * 0.95)))];

// ---------------------------------------------------------------- up top: a roof, the moon, the city going to sleep
function city(w: number, h: number, fx: number, edge: number): Scene {
  const mr = Math.min(46, Math.round(edge * 0.36)), v: Sky = { w, h, mx: Math.min(w - 20, fx + 14), my: Math.round(edge - 60), mr, edge, back: surface(w, h), stars: [], windows: [] };
  sky(v); starry(v, edge - 40); row(v, 21, edge + 6, 24, 56, "#3c2566", "#321e58", "#5c3a86", 0.14); row(v, 34, edge + 8, 10, 32, "#20143e", "#180e30", "#4a327a", 0.32);
  const bank = [cloud(v, 3, 26, "#6a3f86", "#4c2c72"), cloud(v, 8, 20, "#9a4f86", "#6e3a7e")], ledge = surface(w, 60), c = pen(ledge), r = dice(7);
  px(c, 0, 0, w, 60, "#241a44"); px(c, 0, 0, w, 4, "#8d79bc"); px(c, 0, 0, w, 1, "#dccdf6"); px(c, 0, 4, w, 1, "#120c26");
  for (let y = 5, n = 0; y < 60; y += 6, n++) for (let x = (n % 2) * -8; x < w; x += 16) { const q = r(); px(c, x, y, 15, 5, q < 0.15 ? "#4c3c78" : q < 0.55 ? "#3b2e62" : "#342858"); px(c, x, y, 15, 1, "#5f4e8c"); }
  // a chimney, a vent and a line of washing on the houses across
  const b = pen(v.back); for (const [x, y] of [[fx - 74, edge - 20], [fx + 66, edge - 27]]) { px(b, x, y, 12, edge - y + 9, "#2c1c50"); px(b, x, y, 3, edge - y + 9, "#4a327a"); px(b, x - 1, y - 2, 14, 3, "#5c4490"); px(b, x + 3, y - 5, 5, 3, "#20143e"); }
  return { w, h, back: v.back, ledge, below: "#241a44", live: (c, t) => { twinkle(c, v, t); lights(c, v, t); bank.forEach((g, i) => { const x = Math.round(((t * (2.4 + i * 2) + i * 150) % (g.width + w)) - g.width); c.drawImage(g, x, v.my + (i ? 18 : -30)); });
    for (let i = 0; i < 9; i++) { const p = (t * 0.11 + i / 9) % 1, s = 1 + Math.floor(p * 3); c.globalAlpha = 0.5 * (1 - p); px(c, fx + 71 + Math.sin(p * 5 + i) * 3 * p + p * 9, edge - 33 - p * 34, s, s, "#b9a2dc"); } c.globalAlpha = 1; } };
}
// ---------------------------------------------------------------- down below: an old brick canal with a light at its end
const WALL = ["#040c14", "#081822", "#0e2832", "#174046", "#25605a", "#3f8c74", "#74c89a", "#c4f6cc"].map(hex), WATER = ["#030a14", "#06141f", "#0a2230", "#0f3844", "#185a5e", "#2f8a80", "#7ad8b4"].map(hex), WAY = ["#060d16", "#0e1a26", "#182a36", "#263f48", "#3a5c60", "#5a847c"].map(hex);
function canal(w: number, h: number, fx: number, edge: number): Scene {
  const cx = fx, cy = Math.round(edge - 50), E = 14, F = 0.46, lamps = [30, 54, 98, 176].flatMap((r) => [-1, 1].map((s) => ({ x: cx + s * r * 0.86, y: cy - r * 0.5, r })));
  const back = field(w, h, (x, y) => {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), end = Math.exp(-(r - E) / 24);
    if (r < E) { const bar = Math.abs(dx) % 5 < 1 || Math.abs(dy + 4) < 0.6; return dy / E > F ? step(WATER, 5.6 - Math.abs(dx) / E, x, y) : bar ? WALL[3] : step(WALL, 7 - r * 0.12, x, y); }
    let warm = 0; for (const l of lamps) { const d = Math.hypot(x - l.x, y - l.y) / (7 + l.r * 0.3); if (d < 1) warm = Math.max(warm, 1 - d); }
    let q: readonly number[];
    if (dy / r > F) {
      const X = (dx * F) / dy, z = 60 / dy; // where the ray meets the ground
      if (Math.abs(X) < 0.55) q = step(WATER, 0.8 + 3.6 * Math.exp(-dy / 26) + 2.4 * Math.exp(-((dx / (4 + dy * 0.2)) ** 2)) * Math.exp(-dy / 60), x, y);
      else { const joint = (z * 5) % 1 < 0.12 && dy > 16, lip = Math.abs(X) < 0.6; q = step(WAY, (lip ? 3.6 : 2) + 3 * Math.exp(-dy / 22) - (joint ? 1.2 : 0), x, y); }
    } else {
      const u = 150 / r, a = Math.atan2(dy, dx), i = Math.floor(u * 3), rib = u % 1 < 0.13, j = ((a / TAU) * 64 + (i & 1) * 0.5) % 1, mortar = r > 34 && !rib && (((u * 3) % 1) < 0.1 + 4 / r || Math.abs(j) < 3.4 / r), odd = Math.sin(i * 12.99 + Math.floor((a / TAU) * 64 + (i & 1) * 0.5) * 78.2) * 0.5;
      q = step(WALL, 1.5 + end * 4.6 + (rib ? 0.9 : odd * 0.8) - (mortar ? 1 : 0) - (dy < 0 ? 0 : 0.4), x, y);
    }
    if (warm <= 0) return q; const m = Math.max(0, Math.min(4, Math.round(warm * 4 + bay(x, y)))) / 4; return [Math.min(255, q[0] + 150 * m * (0.3 + q[1] / 160)), Math.min(255, q[1] + 78 * m * (0.3 + q[1] / 160)), Math.min(255, q[2] + 14 * m)];
  });
  const b = pen(back); for (const l of lamps) { const s = Math.max(1, Math.round(l.r / 34)); px(b, l.x - s, l.y - s - 1, s * 2, 1, "#0a141c"); px(b, l.x - s, l.y - s, s * 2, s * 2, "#ffc45a"); px(b, l.x - s / 2, l.y - s / 2, s, s, "#fff4c8"); }
  // a pipe that has run for a hundred years
  const R = cx + 74, py = cy + 2; px(b, R, py - 6, 40, 13, "#12262e"); px(b, R, py - 6, 40, 2, "#3f6a68"); px(b, R - 2, py - 8, 5, 17, "#1c3a40"); px(b, R - 2, py - 8, 5, 1, "#5a9088"); px(b, R - 2, py - 4, 3, 9, "#040c14");
  const ledge = surface(w, 60), c = pen(ledge), r = dice(19); px(c, 0, 0, w, 60, "#0e1a26"); px(c, 0, 0, w, 5, "#4a6e70"); px(c, 0, 0, w, 1, "#a2d4bc"); px(c, 0, 5, w, 1, "#040a10");
  for (let y = 6, n = 0; y < 60; y += 9, n++) for (let x = (n % 2) * -13; x < w; x += 26) { const q = r(); px(c, x, y, 25, 8, q < 0.2 ? "#28434a" : q < 0.6 ? "#1d343d" : "#192c36"); px(c, x, y, 25, 1, "#35565a"); if (q > 0.72) for (let i = 0; i < 6; i++) px(c, x + r() * 22, y, 1 + r() * 2, 1 + r() * 3, "#3f8c5a"); }
  for (let x = 6; x < w; x += 7 + r() * 9) px(c, x, 0, 2 + r() * 3, 1 + r() * 2, r() < 0.5 ? "#4f9c62" : "#377a50");
  return { w, h, back, ledge, below: "#0e1a26", live: (c, t) => {
    for (let y = cy + 9; y < h; y++) { const dy = y - cy, half = (0.55 * dy) / F; if ((y * 5 + Math.floor(t * (3 + 40 / dy))) % 7 > 2) continue; for (let i = 0; i < 3; i++) { const s = Math.sin(y * 3.7 + i * 2.1 + t * 0.9), W = 2 + dy * 0.1 * (1 + Math.sin(y * 1.3 + i)); const x = cx + s * half * (i ? 0.8 : 0.2); if (Math.abs(x - cx) + W > half) continue; px(c, x, y, W, 1, i ? "#1c6266" : dy < 40 ? "#8ce8c0" : "#3a9a8c"); } }
    for (let i = 0; i < 16; i++) { const p = (t * 1.5 + i / 16) % 1; px(c, R - 3 - p * 5 - (i % 3), py + 4 + p * p * 26, 1, 2, i % 3 ? "#5ad0b0" : "#d8fff0"); }
    for (let i = 0; i < 5; i++) { const p = (t * 0.55 + i * 0.37) % 1.8; if (p > 1) continue; px(c, cx - 60 + i * 31, p * p * (cy + 34), 1, 2, "#8ad8c4"); }
  }, near: (c, t) => { for (let i = 0; i < 7; i++) { const x = ((t * (3 + i * 0.7) + i * 57) % (w + 80)) - 40; c.globalAlpha = 0.14; for (let j = 0; j < 3; j++) px(c, x + j * 7, edge - 9 - (i % 3) * 5 + j * 2, 34 - j * 9, 1, "#a8f0d0"); } c.globalAlpha = 1; } };
}
// ---------------------------------------------------------------- behind the right gate: the back of the dial
const GLASS = ["#8a4420", "#b4602a", "#d88838", "#f0ae54", "#fbd07c", "#ffeab0", "#fffbe4"].map(hex), LOFT = ["#0c0716", "#140c22", "#1f1430", "#301e3e", "#4a2e48", "#744648", "#a86a48"].map(hex);
function loft(w: number, h: number, fx: number, edge: number): Scene {
  const cx = fx, R = Math.min(58, Math.round(edge * 0.46)), cy = Math.round(edge - R - 6), back = field(w, h, (x, y) => {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
    if (r <= R) { if (r > R - 3) return hex(r > R - 1 ? "#1c1020" : "#c89038"); const e = r / R; return step(GLASS, 5.4 - e * e * 3.6 - (dx / R) * 0.5 - (dy / R) * 0.7, x, y); }
    const j = Math.floor(y / 7), brick = (x + (j & 1) * 8) % 16 < 1 || y % 7 < 1, odd = Math.sin(j * 31.7 + Math.floor((x + (j & 1) * 8) / 16) * 17.3) * 0.45, ray = Math.max(0, Math.cos(Math.atan2(dy, dx) * 13)) * 0.5;
    return step(LOFT, 1.4 + 3.9 * Math.exp(-(r - R) / 20) * (0.8 + ray) + odd - (brick ? 0.9 : 0), x, y);
  });
  const b = pen(back); for (let n = 1; n <= 13; n++) {
    const a = (n / 13) * TAU - Math.PI / 2, m = a + TAU / 26; for (let i = R * 0.28; i < R - 2; i++) { const x = cx + Math.cos(m) * i, y = cy + Math.sin(m) * i; px(b, x, y, 1, 1, "#5a3020"); }
    // one stands behind the glass here, so the hours are the wrong way round
    const s = ROMAN[n], g = surface(textWidth(s), 6), q = pen(g); ctxText(q, s, 0, 0, n === 13 ? "#c83c1c" : "#3a1c1c"); b.save(); b.translate(Math.round(cx - Math.cos(a) * R * 0.8 + g.width / 2), Math.round(cy + Math.sin(a) * R * 0.8 - 3)); b.scale(-1, 1); b.drawImage(g, 0, 0); b.restore();
  }
  for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; px(b, cx + Math.cos(a) * R * 0.28, cy + Math.sin(a) * R * 0.28, 1, 1, "#5a3020"); }
  for (const x of [cx - R - 26, cx + R + 18]) { px(b, x, 0, 9, h, "#2c1a22"); px(b, x, 0, 2, h, "#6a4038"); px(b, x + 8, 0, 1, h, "#120a14"); for (let y = 9; y < edge; y += 26) { px(b, x - 1, y, 11, 4, "#8a5c28"); px(b, x - 1, y, 11, 1, "#e8b858"); } }
  const ledge = surface(w, 60), c = pen(ledge), r = dice(23); px(c, 0, 0, w, 60, "#241420"); px(c, 0, 0, w, 4, "#b07a34"); px(c, 0, 0, w, 1, "#ffe29a"); px(c, 0, 4, w, 1, "#120a10"); for (let x = 4; x < w; x += 18) px(c, x, 1, 2, 2, "#5a3418");
  for (let x = 0; x < w; ) { const n = 11 + Math.floor(r() * 7), q = r(); px(c, x, 5, n, 55, q < 0.3 ? "#4a2c30" : q < 0.7 ? "#3e2429" : "#362026"); px(c, x, 5, 1, 55, "#5e3a38"); px(c, x + n - 1, 5, 1, 55, "#1c1016"); for (let i = 0; i < 4; i++) px(c, x + 2 + r() * (n - 5), 6 + r() * 50, 1, 4 + r() * 7, "#2c1a20"); x += n; }
  const wheels = [{ x: cx - 13, y: cy + 12, r: 26, t: 20, s: 5, v: 1.2, far: true }, { x: cx + 25, y: cy - 6, r: 18, t: 12, s: 4, v: -2, far: true }, { x: cx - R - 22, y: cy + 26, r: 30, t: 20, s: 5, v: 1.6, far: false }, { x: cx + R + 24, y: cy - 16, r: 22, t: 16, s: 4, v: -2, far: false }, { x: cx + R + 30, y: cy + 27, r: 24, t: 16, s: 4, v: 2, far: false }];
  return { w, h, back, ledge, below: "#241420", live: (c, t) => {
    cogFrame();
    for (const q of wheels) { const g = cog(q.r, q.t, q.s, Math.floor(t * q.v * STEPS * 0.5), 0, q.far); if (q.far) { c.save(); c.beginPath(); c.arc(cx, cy, R - 4, 0, TAU); c.clip(); c.globalAlpha = 0.34; } c.drawImage(g, Math.round(q.x - g.width / 2), Math.round(q.y - g.height / 2)); if (q.far) { c.restore(); c.globalAlpha = 1; } }
    const hand = (a: number, len: number, W: number) => { for (let i = -6; i <= len; i++) px(c, cx - Math.cos(a) * i - W / 2, cy + Math.sin(a) * i - W / 2, W, W, "#2a1418"); }; hand(-Math.PI / 2 - 0.5, R * 0.46, 3); hand(-Math.PI / 2 - 0.07 + Math.sin(t * 2) * 0.004, R * 0.68, 2); px(c, cx - 3, cy - 3, 6, 6, "#c89038"); px(c, cx - 2, cy - 2, 2, 2, "#ffe9a8");
    for (let i = 0; i < 22; i++) { const p = (t * 0.03 * (1 + (i % 4) * 0.3) + i * 0.618) % 1; px(c, cx - 88 + ((i * 53) % 176) + Math.sin(t * 0.5 + i) * 5, edge - p * (edge - 8), 1, 1, i % 3 ? "#a8703a" : "#ffdc90"); }
  }, near: (c, t) => { // the pendulum passes slowly in front of the glass
    const a = Math.sin(t * 1.25) * 0.42, L = edge - 26, x0 = cx, y0 = -8; for (let i = 0; i < L; i += 1) px(c, x0 + Math.sin(a) * i, y0 + Math.cos(a) * i, 2, 1, "#7a4c22"); const x = Math.round(x0 + Math.sin(a) * L), y = Math.round(y0 + Math.cos(a) * L); for (let j = -9; j <= 9; j++) { const W = Math.round(Math.sqrt(90 - j * j)); px(c, x - W, y + j, W * 2, 1, "#2a1418"); const V = Math.round(Math.sqrt(Math.max(0, 64 - j * j))); if (V) { px(c, x - V, y + j, V * 2, 1, j < -2 ? "#f0b850" : j < 4 ? "#c8842e" : "#8a4a1e"); if (j < 0) px(c, x - V + 1, y + j, Math.max(1, V * 0.6), 1, "#ffe9a8"); } }
  } };
}

let scene: Scene | null = null, key = "", since = 0;
/** One pixel of the picture in pixels of the page: the page sizes its figure by it, so both share one grid. */
export function prepGrain(vw: number, vh: number) { return Math.max(2, vw < 900 ? Math.round(Math.min(vw / 78, vh / 150)) : Math.round(Math.min(vh / 148, vw / 246))); }
/** Draws the picture for a gate. `x` and `y`: where the feet of the figure stand on the page. */
export function drawPrep(canvas: HTMLCanvasElement, place: StageId, k: number, vw: number, vh: number, x: number, y: number, dt: number) {
  const w = Math.ceil(vw / k), h = Math.ceil(vh / k), fx = Math.round(x / k), feet = Math.round(y / k), id = `${place}|${w}|${h}|${fx}`; since += dt;
  if (id !== key || !scene) { key = id; const edge = Math.max(70, Math.min(h - 8, feet)); scene = (place === "depths" ? canal : place === "tower" ? loft : city)(w, h, fx, edge); }
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; canvas.style.width = `${w * k}px`; canvas.style.height = `${h * k}px`; }
  const c = canvas.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(scene.back, 0, 0); scene.live(c, since); scene.near?.(c, since);
  if (feet < h) { c.drawImage(scene.ledge, 0, feet); if (feet + 60 < h) px(c, 0, feet + 60, w, h - feet - 60, scene.below); c.fillStyle = "#05060c88"; c.fillRect(fx - 11, feet + 1, 22, 2); }
}
