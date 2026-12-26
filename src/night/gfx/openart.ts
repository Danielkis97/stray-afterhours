// What the opening is painted from (ui/opening) that the title does not have already: the keepers as shapes in front of the
// moon, the wall one falls along, and Lowbell under its vault with a cardboard box in it. Everything is painted once.
import { bay, dice, hex, row, type Sky } from "../ui/title";
import type { EnemyKind } from "../data/content";
import { ctxText, textWidth } from "./font";
import { foeSprite } from "./enemies";
import { pen, surface } from "./surface";

type Ctx = CanvasRenderingContext2D;
type RGB = readonly [number, number, number];
const box = (c: Ctx, x: number, y: number, w: number, h: number, q: string) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

/** A light in whole pixels: three steps, dithered into one another. Drawn with "lighter". */
const glows = new Map<string, HTMLCanvasElement>();
export function glow(r: number, col: string, flat = 1): HTMLCanvasElement {
  const key = `${r}${col}${flat}`, hit = glows.get(key); if (hit) return hit;
  const H = Math.round(r * flat), g = surface(r * 2, H * 2), c = pen(g), d = c.createImageData(r * 2, H * 2), q = hex(col);
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < r * 2; x++) { const e = 1 - Math.hypot((x + 0.5 - r) / r, (y + 0.5 - H) / H), s = Math.floor(Math.max(0, e * 4 + bay(x, y))) / 4; if (s <= 0) continue; const i = (y * r * 2 + x) * 4; for (let k = 0; k < 3; k++) d.data[i + k] = Math.round(q[k] * s); d.data[i + 3] = 255; }
  c.putImageData(d, 0, 0); glows.set(key, g); return g;
}
export const shine = (c: Ctx, g: HTMLCanvasElement, x: number, y: number) => { c.globalCompositeOperation = "lighter"; c.drawImage(g, Math.round(x) - (g.width >> 1), Math.round(y) - (g.height >> 1)); c.globalCompositeOperation = "source-over"; };

/** A keeper against the moon: hardly more than a shape, and an edge that catches the light of the moon or of what he carries. */
export type Lit = "moon" | "gold" | "none";
const shades = new Map<string, HTMLCanvasElement>();
export function giant(kind: EnemyKind, f: number, lit: Lit, flip = false): HTMLCanvasElement {
  const all = foeSprite(kind).frames, n = f % all.length, key = `${kind}${n}${lit}${flip}`, hit = shades.get(key); if (hit) return hit;
  const src = all[n], w = src.width, h = src.height, g = surface(w, h), c = pen(g); if (flip) { c.translate(w, 0); c.scale(-1, 1); } c.drawImage(src, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0);
  const d = c.getImageData(0, 0, w, h), p = d.data, solid = Uint8Array.from({ length: w * h }, (_, i) => (p[i * 4 + 3] > 60 ? 1 : 0)), at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : solid[y * w + x]);
  const rim: RGB = lit === "gold" ? [255, 206, 104] : [176, 158, 226], soft: RGB = lit === "gold" ? [168, 96, 52] : [92, 76, 148], deep: RGB = [22, 13, 44], keep = lit === "gold" ? 0.42 : lit === "moon" ? 0.27 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4; if (!solid[i]) { p[o + 3] = 0; continue; }
    const m = Math.max(p[o], p[o + 1], p[o + 2]), low = Math.min(p[o], p[o + 1], p[o + 2]), eye = keep && m > 225 && m - low > 120; // what shines on him goes on shining
    const up = !at(x, y - 1), near = !up && !at(x, y - 2), side = !at(x - 1, y);
    const a = up ? rim : near || side ? soft : null, k = eye ? 0.72 : keep;
    for (let j = 0; j < 3; j++) p[o + j] = a && lit !== "none" ? Math.round(a[j] * 0.8 + p[o + j] * 0.2) : a && up ? [74, 60, 116][j] : Math.round(deep[j] * (1 - k) + p[o + j] * k); p[o + 3] = 255;
  }
  c.putImageData(d, 0, 0); shades.set(key, g); return g;
}

/** Drops the lit windows of a row of houses that something nearer was painted over: `side` is what a dark window looks like. */
export function uncovered(img: HTMLCanvasElement, windows: Sky["windows"], side: string, from: number, to: number, dy = 0) {
  const d = pen(img).getImageData(0, 0, img.width, img.height), px = d.data, q = hex(side);
  for (let i = to - 1; i >= from; i--) { const w = windows[i]; let ok = w.x >= 0 && w.x + w.w <= d.width && w.y + dy >= 0; for (const [a, b] of [[0, 0], [w.w - 1, 0], [0, w.h - 1], [w.w - 1, w.h - 1]]) { const o = ((w.y + dy + b) * d.width + w.x + a) * 4; if (px[o] !== q[0] || px[o + 1] !== q[1] || px[o + 2] !== q[2]) ok = false; } if (!ok) windows.splice(i, 1); }
}
export type Lamp = { x: number; y: number; r: number; c: string; off: number };
export type Under = { img: HTMLCanvasElement; props: HTMLCanvasElement; ground: number; windows: Sky["windows"]; lamps: Lamp[]; boxX: number };
const CAVE = ["#06050e", "#0b0819", "#120d28", "#1a1238", "#251848", "#342054", "#4a2a5c", "#683a60", "#8a4c62"].map(hex);
/** Lowbell from its street: the vault above, two rows of houses, lanterns on their strings, and a box somebody moved into. `cx` is the middle. */
export function under(w: number, h: number, cx: number): Under {
  const img = surface(w, h), props = surface(w, h), r = dice(41), ground = h - 54, windows: Sky["windows"] = [], lamps: Lamp[] = [], half = w / 2; let c = pen(img);
  const d = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const far = Math.abs(x - cx) / Math.max(150, half), shaft = Math.max(0, 1 - Math.abs(x - cx) / (26 + y * 0.2)) * Math.max(0, 1 - y / (ground * 1.15));
    const q = Math.pow(Math.min(1, y / ground), 1.7) * 7.4 * (1 - far * 0.3) + shaft * 2.1 + bay(x, y) * 1.1, s = CAVE[Math.max(0, Math.min(CAVE.length - 1, Math.round(q)))], i = (y * w + x) * 4; d.data[i] = s[0]; d.data[i + 1] = s[1]; d.data[i + 2] = s[2]; d.data[i + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  const v = { w, h, mx: cx, my: 0, mr: 0, edge: ground, back: img, stars: [], windows } as Sky;
  row(v, 23, ground - 8, 34, 78, "#2b1b4a", "#21143a", "#523a78", 0.34); const far = windows.length; row(v, 31, ground + 2, 18, 46, "#1b1132", "#140c26", "#42306a", 0.44);
  // the vault: the wall above ends in an arch of cut stone
  const arch = (x: number) => 14 + 50 * Math.min(1, (Math.abs(x - cx) / Math.max(170, half)) ** 2);
  for (let y = 0, n = 0; y < 70; y += 6, n++) for (let x = (n % 2) * -8; x < w; x += 16) { const q = r(), tone = q < 0.15 ? "#4c3c78" : q < 0.55 ? "#3b2e62" : "#342858"; for (let i = 0; i < 15; i++) { const X = x + i, a = Math.floor(arch(X)); if (y < a) { box(c, X, y, 1, Math.min(5, a - y), tone); box(c, X, y, 1, 1, "#5f4e8c"); if (y + 5 < a) box(c, X, y + 5, 1, 1, "#1a1234"); } } if (y < arch(x + 15)) box(c, x + 15, y, 1, Math.min(6, arch(x + 15) - y), "#1a1234"); }
  for (let x = 0; x < w; x++) { const a = Math.floor(arch(x)), k = Math.floor(Math.abs(x - cx) / 13), seam = Math.abs(x - cx) % 13 === 0; box(c, x, a, 1, 9, seam ? "#1a1234" : k % 3 === 1 ? "#6e5c9c" : "#5e4d8c"); box(c, x, a, 1, 1, "#8d79bc"); box(c, x, a + 8, 1, 1, "#2a2048"); box(c, x, a + 9, 1, 2, "#0b0818"); }
  for (let x = 6; x < w; x += 9 + Math.floor(r() * 22)) { const a = Math.floor(arch(x)) + 10, l = 4 + Math.floor(r() * 14); box(c, x, a, 1, l, "#3c5a48"); box(c, x + 1, a, 1, l - 3, "#2a4236"); if (r() > 0.5) box(c, x - 1, a + l - 2, 3, 2, "#5a8a5e"); } // what grows out of the joints
  // the street
  box(c, 0, ground, w, h - ground, "#1a1230"); for (let y = ground + 3, n = 0; y < h; y += 7, n++) for (let x = (n % 2) * -9 - 4; x < w; x += 18) { const q = r(); box(c, x, y, 17, 6, q < 0.16 ? "#40316a" : q < 0.55 ? "#30244f" : "#2a1f47"); box(c, x + 1, y, 15, 1, q < 0.3 ? "#5c4a88" : "#483a72"); }
  box(c, 0, ground, w, 3, "#6a5894"); box(c, 0, ground, w, 1, "#a08cc8"); box(c, 0, ground + 3, w, 1, "#120c24");
  c.globalAlpha = 0.5; for (const [x, y, l] of [[cx - 74, ground + 26, 44], [cx + 96, ground + 36, 34], [cx - 160, ground + 38, 30]]) for (let i = 0; i < 4; i++) box(c, x + i * 3, y + i, l - i * 6, 1, i ? "#7a68b4" : "#c0aef0"); c.globalAlpha = 1; // puddles
  uncovered(img, windows, "#140c26", far, windows.length); uncovered(img, windows, "#21143a", 0, far); c = pen(props);
  // strings from wall to wall
  const pins = [[-6, 66], [cx - Math.min(118, half * 0.62), 92], [cx + Math.min(96, half * 0.5), 86], [w + 6, 62]], cols = ["#ffb84a", "#ff8a5a", "#ffd87a", "#ff9ab0", "#9ad8ff"];
  for (let i = 0; i < 3; i++) { const [ax, ay] = pins[i], [bx, by] = pins[i + 1], n = Math.round(bx - ax), sag = 6 + n * 0.09; let next = 14; for (let j = 0; j <= n; j++) { const q = j / n, y = ay + (by - ay) * q + Math.sin(q * Math.PI) * sag; box(c, ax + j, y, 1, 1, "#0a0716"); if (j === next && j < n - 8) { lamps.push({ x: Math.round(ax + j), y: Math.round(y) + 5, r: 13, c: cols[Math.floor(r() * cols.length)], off: r() }); next += 19 + Math.floor(r() * 9); } } }
  // a street lamp, a barrel, two crates
  const lx = cx - Math.min(92, half * 0.72); box(c, lx - 1, ground - 58, 3, 64, "#120c22"); box(c, lx - 1, ground - 58, 1, 62, "#6a5a92"); box(c, lx - 4, ground + 4, 9, 4, "#120c22"); box(c, lx - 3, ground + 4, 7, 1, "#6a5a92"); box(c, lx - 5, ground - 70, 11, 12, "#120c22"); box(c, lx - 6, ground - 72, 13, 2, "#3a2e5c"); lamps.push({ x: lx, y: ground - 64, r: 34, c: "#ffc45a", off: 0.97 });
  const kx = cx - Math.min(142, half * 0.95); for (const [x, y, s] of [[kx, 0, 20], [kx + 15, 0, 17], [kx + 6, -19, 16]]) { const Y = ground + 9 + y - s; box(c, x, Y, s, s, "#120c22"); box(c, x + 1, Y + 1, s - 2, s - 2, "#6a4a4a"); box(c, x + 1, Y + 1, s - 2, 1, "#a87a62"); for (let i = 4; i < s - 2; i += 4) box(c, x + 1, Y + i, s - 2, 1, "#4a3242"); box(c, x + 1, Y + 1, 2, s - 2, "#7e5a52"); box(c, x + s - 3, Y + 1, 2, s - 2, "#4a3242"); }
  const boxX = cx + Math.min(50, Math.round(half * 0.42)); home(c, boxX, ground + 15);
  const s = "LOWBELL", sw = textWidth(s, 2) + 12, sy = 56; for (const x of [cx - sw / 2 + 5, cx + sw / 2 - 6]) for (let y = 23; y < sy; y += 2) box(c, x, y, 1, 1, "#a08cc8"); box(c, cx - sw / 2, sy, sw, 19, "#140c1e"); box(c, cx - sw / 2 + 1, sy + 1, sw - 2, 17, "#5c3a36"); box(c, cx - sw / 2 + 1, sy + 1, sw - 2, 1, "#a8704e"); box(c, cx - sw / 2 + 1, sy + 9, sw - 2, 1, "#472a2c"); ctxText(c, s, cx - textWidth(s, 2) / 2 + 1, sy + 6, "#1e0f16", 2); ctxText(c, s, cx - textWidth(s, 2) / 2, sy + 5, "#ffd27a", 2);
  return { img, props, ground, windows, lamps, boxX };
}
/** A cardboard box on its side, open to the street, with a blanket in it. (x, y) is the middle of its lower edge. */
function home(c: Ctx, x: number, y: number) {
  const w = 62, h = 42, l = x - w / 2, t = y - h;
  box(c, l - 12, y - 1, w + 26, 4, "#0d0820"); // its shadow
  for (let i = 0; i < 9; i++) box(c, l + 3 + i, t - 1 - i, w - 1, 1, i === 8 ? "#f0c88a" : i % 4 === 3 ? "#c4955a" : "#d8ab6c"); // the top, seen a little from above
  box(c, l + 11, t - 10, w - 1, 1, "#140c16"); for (let i = 0; i < 9; i++) box(c, l + w + 2 + i, t - 1 - i, 1, h - 1, i % 3 ? "#7a5438" : "#6a4630"); box(c, l + w + 11, t - 10, 1, h - 1, "#140c16");
  box(c, l - 1, t - 1, w + 3, h + 2, "#140c16"); box(c, l, t, w + 1, h, "#b98a52"); box(c, l, t, w + 1, 1, "#ffdca0"); box(c, l, t, 2, h, "#d8ab6c"); box(c, l + w - 1, t, 2, h, "#8a6240");
  box(c, l + 5, t + 5, w - 9, h - 7, "#0c0712"); box(c, l + 5, t + 5, w - 9, 2, "#050308"); box(c, l + 5, t + 7, 2, h - 9, "#1c1020");
  for (let i = 0; i < w - 13; i++) { const q = i / (w - 13), up = Math.round(4 + Math.sin(q * Math.PI) * 6 + Math.sin(q * 11) * 1.2); box(c, l + 7 + i, y - 2 - up, 1, up, i % 7 < 2 ? "#3e2c66" : "#4c3880"); box(c, l + 7 + i, y - 2 - up, 1, 1, "#7a64b4"); } // the blanket
  for (const [px, py] of [[13, 5], [26, 4], [38, 6], [46, 4]]) box(c, l + px, y - py - 1, 2, 2, "#c8a0d8");
  // the flaps, folded out
  for (let i = 0; i < 11; i++) { box(c, l - 1 - i, t + 2 + i, 1, h - 4 - Math.floor(i * 0.4), i === 10 ? "#140c16" : i % 4 === 2 ? "#a87a48" : "#c4955a"); box(c, l - 1 - i, t + 1 + i, 1, 1, "#ffdca0"); } box(c, l + 4, y, w - 6, 4, "#a87a48"); box(c, l + 4, y, w - 6, 1, "#e8bc7c"); box(c, l + 4, y + 4, w - 6, 1, "#140c16");
  ctxText(c, "FRAGILE", l + 26, t - 7, "#8a4a2c");
}
/** The last stroke on its edge, rolling: a coin seen from the side, turned by `a`. */
export function coin(c: Ctx, x: number, y: number, a: number) {
  const disc = (r: number, q: string) => { c.fillStyle = q; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt((r + 0.4) ** 2 - j * j)); c.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1); } };
  disc(14, "#140c16"); disc(13, "#8a4a18"); disc(12, "#ffcc40"); disc(10, "#c07a20"); disc(9, "#eeb038");
  c.fillStyle = "#fff6d0"; for (let i = 0; i < 9; i++) { const q = -2.7 + i * 0.16; c.fillRect(Math.round(x + Math.cos(q) * 11.4), Math.round(y + Math.sin(q) * 11.4), 1, 1); }
  c.fillStyle = "#6a2c12"; for (let i = 0; i < 3; i++) for (let j = 2; j < 8; j++) c.fillRect(Math.round(x + Math.cos(a + (i * Math.PI * 2) / 3) * j), Math.round(y + Math.sin(a + (i * Math.PI * 2) / 3) * j), 2, 2);
}
/** Two eyes in the dark of the box. `o` how far they are open, `lx` where they look, `k` how much light there is. */
export function wake(c: Ctx, x: number, y: number, o: number, lx: number) {
  const h = Math.round(10 * o); if (h < 1) return;
  for (const s of [-1, 1]) {
    const X = Math.round(x + s * 9), Y = Math.round(y - h / 2); box(c, X - 5, Y, 10, h, "#ffcf6a"); if (h > 3) { box(c, X - 5, Y, 1, 1, "#0c0712"); box(c, X + 4, Y, 1, 1, "#0c0712"); box(c, X - 5, Y + h - 1, 1, 1, "#0c0712"); box(c, X + 4, Y + h - 1, 1, 1, "#0c0712"); box(c, X - 4, Y, 8, 1, "#fff2c0"); }
    if (h > 2) { box(c, X - 2 + lx, Y + 1, 4, h - 2, "#1a0e22"); if (h > 6) box(c, X - 2 + lx, Y + 2, 2, 2, "#ffffff"); }
  }
}
