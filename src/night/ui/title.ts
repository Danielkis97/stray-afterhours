// The first picture of the game: the hour that is on no clock. The moon is a dial with thirteen marks, the bell hangs in
// front of it as far as the player has brought it home, and the twelve stand on the edge of a roof. A picture only.
import { belfry, bellSprite, clapper, swingBell, type BellLook } from "../gfx/bellart";
import { ctxText, textWidth } from "../gfx/font";
import { SP_FOOT, SP_FRAMES, SP_W, speciesAtlas, type SpeciesId } from "../gfx/species";
import { pen, surface } from "../gfx/surface";
import { ROMAN } from "../gfx/towerart";
import { roomUi, settings } from "../core/settings";
import { CLASS_IDS } from "../data/content";

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
export type Window = { x: number; y: number; w: number; h: number; off: number; c: string };
export type Sky = { w: number; h: number; mx: number; my: number; mr: number; edge: number; back: HTMLCanvasElement; stars: [number, number, number][]; windows: Window[] };
type View = Sky & { k: number; tall: boolean; bx: number; by: number; front: HTMLCanvasElement; clouds: HTMLCanvasElement[]; crew: { id: SpeciesId; x: number; y: number; flip: boolean; ph: number }[] };
/** Who stands where: eight at the edge, four behind them on the ridge, each in a gap. A narrow screen shows the first of each. */
const FRONT: SpeciesId[] = ["frog", "cat", "bear", "robot", "human", "dog", "bull", "dragon"], RIDGE: SpeciesId[] = ["bunny", "devil", "zombie", "alien"];
const TAU = Math.PI * 2, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bay = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const SKY = ["#0a0822", "#100b30", "#181040", "#231550", "#321b60", "#46226e", "#612c78", "#843a7e", "#ad4c7c", "#d56c74", "#f09a78"].map(hex);
const MOON = ["#5a4a90", "#8474b4", "#b0a2d2", "#d6cbe6", "#f0e8f2", "#fffaf0"].map(hex);
const BELL_R = 32, BEAM = 118;
/** The same dice every night, so the city keeps its shape. */
export const dice = (n: number) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function sky(v: Sky) {
  const c = pen(v.back), d = c.createImageData(v.w, v.h), low = v.edge - 26;
  for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) {
    const far = Math.hypot(x - v.mx, y - v.my), glow = Math.max(0, 1 - (far - v.mr) / (v.mr * 1.25)) * 2.6;
    let q = Math.pow(Math.min(1, y / low), 1.5) * (SKY.length - 1.2) + glow * (y < low ? 1 : 0.4) + bay(x, y) * 1.15, r = SKY;
    if (far <= v.mr) {
      // the dial: a ball lit from the upper left, old seas in it, and a rim
      const u = (x - v.mx) / v.mr, w = (y - v.my) / v.mr, e = far / v.mr; r = MOON; q = 3.7 - (u * 0.8 + w * 0.9) * 1.1 - e * e * 0.7;
      for (const [a, b, s, t] of [[-0.42, -0.3, 0.26, 0.9], [0.3, -0.46, 0.17, 0.7], [0.5, 0.16, 0.24, 0.8], [-0.2, 0.42, 0.2, 0.7], [-0.62, 0.2, 0.13, 0.6], [0.12, 0.05, 0.12, 0.4]]) { const g = Math.hypot(u - a, (w - b) * 1.15) / s; if (g < 1) q -= t; else if (g < 1.14 && u - a < 0) q += 0.4; }
      if (e > 0.955) q = 1.4; else if (e > 0.79 && e < 0.803) q -= 1.1;
      q += bay(x, y) * 0.95;
    }
    const s = r[Math.max(0, Math.min(r.length - 1, Math.round(q)))], i = (y * v.w + x) * 4; d.data[i] = s[0]; d.data[i + 1] = s[1]; d.data[i + 2] = s[2]; d.data[i + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  for (let n = 1; n <= 13; n++) {
    const a = (n / 13) * TAU - Math.PI / 2, s = ROMAN[n];
    if (v.mr < 60) { c.fillStyle = n === 13 ? "#c8502c" : "#6a58a4"; c.fillRect(Math.round(v.mx + Math.cos(a) * v.mr * 0.88) - 1, Math.round(v.my + Math.sin(a) * v.mr * 0.88) - 1, 2, 2); continue; } // too small to read
    const x = Math.round(v.mx + Math.cos(a) * v.mr * 0.88 - textWidth(s) / 2), y = Math.round(v.my + Math.sin(a) * v.mr * 0.88 - 3);
    ctxText(c, s, x + 1, y + 1, n === 13 ? "#ffe6a0" : "#efe6f6"); ctxText(c, s, x, y, n === 13 ? "#a8401c" : "#4a3a84");
  }
}
/** One row of houses, from the left edge to the right, with what stands on their roofs. */
export function row(v: Sky, seed: number, base: number, lowest: number, highest: number, wall: string, side: string, rim: string, lit: number) {
  const c = pen(v.back), r = dice(seed), px = (x: number, y: number, w: number, h: number, q: string) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  for (let x = -6; x < v.w; ) {
    const w = 18 + Math.floor(r() * 24), h = lowest + Math.floor(r() * (highest - lowest)), y = base - h, kind = Math.floor(r() * 6), near = v.mx > x + w / 2;
    px(x, y, w, h + 60, wall); px(near ? x : x + w - 5, y, 5, h + 60, side); px(x, y, w, 1, rim); px(near ? x + w - 1 : x, y, 1, h, rim); px(x - 1, y + 3, w + 2, 2, side);
    if (kind === 0) { for (let i = 0; i < 9; i++) px(x + 4 + i, y - i, w - 8 - i * 2, 1, i % 3 === 2 ? side : wall); px(x + w / 2, y - 17, 1, 10, wall); px(x + w / 2 - 1, y - 15, 3, 1, rim); }
    else if (kind === 1) { px(x + 5, y - 13, 11, 9, wall); px(x + 5, y - 13, 11, 1, rim); for (let i = 0; i < 4; i++) px(x + 6 + i, y - 14 - i, 9 - i * 2, 1, wall); px(x + 5, y - 9, 11, 1, side); for (const o of [6, 10, 14]) px(x + o, y - 4, 1, 4, wall); }
    else if (kind === 2) { px(x + w - 8, y - 16, 1, 16, wall); px(x + w - 11, y - 13, 7, 1, wall); px(x + w - 10, y - 10, 5, 1, wall); px(x + w - 8, y - 17, 1, 1, "#ff5a6a"); }
    else if (kind === 3) { px(x + 4, y - 7, 5, 7, wall); px(x + 3, y - 8, 7, 1, rim); px(x + 12, y - 5, 4, 5, side); }
    else if (kind === 4) { for (let i = 0; i < 7; i++) px(x + i * 1.2, y - i, w - i * 2.4, 1, i & 1 ? side : wall); px(x + w * 0.6, y - 11, 3, 8, wall); }
    for (let j = y + 8; j < base + 10; j += 8) for (let i = x + 7; i < x + w - 7; i += 6) {
      const u = r(); if (u > lit) { if (u > 0.8) px(i, j, 3, 4, side); continue; }
      const warm = r(), q = warm < 0.7 ? "#ffc45a" : warm < 0.88 ? "#ff8f6a" : "#8ad4ff"; px(i, j, 3, 4, side); v.windows.push({ x: Math.round(i), y: Math.round(j), w: 3, h: 4, off: r(), c: q });
    }
    x += w + (r() < 0.24 ? 5 : 0);
  }
}
export function twinkle(c: Ctx, v: Sky, t: number) { for (const [x, y, s] of v.stars) { const b = Math.sin(t * (0.7 + s * 1.6) + s * 40); c.fillStyle = b > 0.55 ? "#fff6e8" : b > -0.3 ? "#b9a8e8" : "#6a5aa0"; c.fillRect(x, y, 1, 1); if (b > 0.93 && s > 0.6) { c.fillStyle = "#cdbcf4"; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); } } }
/** `q`: seconds since the bell struck, below zero while it is quiet. */
export function lights(c: Ctx, v: Sky, t: number, q = -1) { for (const w of v.windows) { const o = (t / 46 + w.off) % 1, on = q >= 0 ? w.off * 0.42 > q : o < 0.8; if (on) { c.fillStyle = w.c; c.fillRect(w.x, w.y, w.w, w.h); c.fillStyle = "#fff0c0"; c.fillRect(w.x, w.y, w.w, 1); } } }
export function starry(v: Sky, low: number) { const r = dice(13); for (let i = 0; i < (v.w * v.h) / 620; i++) { const x = Math.floor(r() * v.w), y = Math.floor(Math.pow(r(), 1.4) * low); if (Math.hypot(x - v.mx, y - v.my) > v.mr + 7) v.stars.push([x, y, r()]); } }
/** The roof everybody stands on: tiles, a kerb the moon catches, a chimney or two. */
export function roof(v: Pick<View, "w" | "h" | "by" | "bx" | "edge" | "front">) {
  const c = pen(v.front), r = dice(77), px = (x: number, y: number, w: number, h: number, q: string) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const top = v.by + 1;
  px(0, top, v.w, v.h - top, "#241a44");
  for (let y = top + 2, n = 0; y < v.edge; y += 5, n++) for (let x = (n % 2) * -5; x < v.w; x += 10) { const q = r(); px(x, y, 9, 4, q < 0.12 ? "#3a2c62" : q < 0.5 ? "#2f2354" : "#2a1f4c"); px(x, y, 9, 1, q < 0.3 ? "#5a4688" : "#46366e"); }
  px(0, top, v.w, 2, "#7a64a8"); px(0, top + 2, v.w, 1, "#1a1234");
  px(0, v.edge, v.w, 4, "#8d79bc"); px(0, v.edge, v.w, 1, "#dccdf6"); px(0, v.edge + 4, v.w, 1, "#120c26");
  for (let y = v.edge + 5, n = 0; y < v.h; y += 6, n++) for (let x = (n % 2) * -8; x < v.w; x += 16) { const q = r(); px(x, y, 15, 5, q < 0.15 ? "#4c3c78" : q < 0.55 ? "#3b2e62" : "#342858"); px(x, y, 15, 1, "#5f4e8c"); }
  // the belfry throws its shadow toward the player
  c.fillStyle = "#0d082299"; for (let j = 0; j < v.edge - top; j += 1) { const s = Math.round(j * 0.5); c.fillRect(v.bx - 78 - s, top + 3 + j, 34, 1); c.fillRect(v.bx + 44 + s, top + 3 + j, 34, 1); }
  const b = belfry(); c.drawImage(b.img, v.bx - b.ax, v.by + 4 - b.ay);
}
/** A bank of cloud in three tones, dithered at its edges; it is wider than the picture and comes round again. */
export function cloud(v: { w: number }, seed: number, h: number, a: string, b: string) {
  const g = surface(v.w + 120, h), c = pen(g), r = dice(seed), puffs = Array.from({ length: 11 }, () => [r() * (v.w + 60) + 30, h * (0.45 + r() * 0.35), 16 + r() * 34, 4 + r() * (h * 0.3)]), hi = hex(a), lo = hex(b), d = c.createImageData(g.width, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < g.width; x++) { let q = 0; for (const [cx, cy, rx, ry] of puffs) q = Math.max(q, 1 - Math.hypot((x - cx) / rx, (y - cy) / ry)); q += bay(x, y) * 0.3; if (q < 0.16) continue; const s = q > 0.42 ? lo : hi, i = (y * g.width + x) * 4; d.data[i] = s[0]; d.data[i + 1] = s[1]; d.data[i + 2] = s[2]; d.data[i + 3] = q > 0.3 ? 205 : 120; }
  c.putImageData(d, 0, 0); return g;
}
/** A figure as the moon sees it: the colours sink into the night, the upper edge catches the light. */
const dusk = new Map<string, HTMLCanvasElement>();
export function moonlit(id: SpeciesId, f: number, flip: boolean) {
  const key = `${id}${f}${flip}`, hit = dusk.get(key); if (hit) return hit;
  const src = speciesAtlas(id).frames.idle[f], g = surface(src.width, src.height), c = pen(g); if (flip) { c.translate(src.width, 0); c.scale(-1, 1); } c.drawImage(src, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0);
  const d = c.getImageData(0, 0, g.width, g.height), p = d.data, solid = Uint8Array.from({ length: g.width * g.height }, (_, i) => (p[i * 4 + 3] > 40 ? 1 : 0));
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) {
    const i = y * g.width + x; if (!solid[i]) continue; const o = i * 4, up = y < 2 || !solid[i - g.width * 2], edge = y < 1 || !solid[i - g.width];
    // Their own colours stay: a tint over all of them is what made one look like the next.
    const tint = [0.97, 0.95, 1.05]; for (let k = 0; k < 3; k++) p[o + k] = Math.min(255, Math.max(0, (p[o + k] - 24) * 1.08 + 24) * tint[k]);
    if (up && !edge) { const q = [226, 210, 255]; for (let k = 0; k < 3; k++) p[o + k] = Math.round(p[o + k] * 0.74 + q[k] * 0.26); }
  }
  c.putImageData(d, 0, 0); dusk.set(key, g); return g;
}
function build(pw: number, ph: number): View {
  // Whole pixels of the screen, not of the page: on a phone one of ours may be five thirds of one of theirs.
  const tall = pw < 720 && ph > pw, dpr = Math.max(1, Math.min(4, devicePixelRatio || 1)), want = tall ? pw / 196 : Math.min(ph / 236, pw / 340), low = Math.floor(want * dpr + 0.06), k = Math.max(1, Math.min(8 * dpr, low < want * dpr * 0.72 ? low + 1 : low) / dpr), w = Math.ceil(pw / k), h = Math.ceil(ph / k);
  const edge = h - (tall ? 22 : 14), by = edge - 24, bx = Math.round(tall ? w / 2 : Math.max(w * 0.7, w - 150)), my = by - 98, v: View = { w, h, k, tall, mx: bx, my, mr: 96, bx, by, edge, back: surface(w, h), front: surface(w, h), clouds: [], stars: [], windows: [], crew: [] };
  sky(v); const r = dice(13);
  starry(v, by - 50);
  row(v, 5, by + 4, 26, 66, "#3c2566", "#321e58", "#5c3a86", 0.13);
  row(v, 9, by + 8, 10, 42, "#20143e", "#180e30", "#4a327a", 0.3);
  roof(v); v.clouds = [cloud(v, 3, 34, "#6a3f86", "#4c2c72"), cloud(v, 8, 26, "#9a4f86", "#6e3a7e")];
  // The back row keeps clear of the menu; everybody looks towards the bell.
  const n = Math.max(2, Math.min(FRONT.length, Math.floor((w - 52) / 46) + 1)), gap = Math.min(66, (w - 52) / (n - 1)), x0 = (w - gap * (n - 1)) / 2, room = roomUi(pw, ph), menu = tall ? 0 : room * Math.min(settings.ui, 1.12) * (Math.max(28, Math.min(110, pw / room * 0.06)) + (ph <= 460 ? Math.min(286, pw * 0.36) : Math.max(330, Math.min(640, pw / room * 0.31)))) / k;
  const stand = (id: SpeciesId, x: number, y: number) => v.crew.push({ id, x: Math.round(x), y, flip: x > bx, ph: r() * 9 }), gaps = Array.from({ length: n - 1 }, (_, i) => x0 + gap * (i + 0.5)).filter((x) => x > menu + 14).slice(-RIDGE.length);
  gaps.forEach((x, i) => stand(RIDGE[i], x, by + 3)); for (let i = 0; i < n; i++) stand(FRONT[i], x0 + gap * i, edge + 2);
  return v;
}
export type Title = { strike: (done: () => void) => void; warm: () => number };
/** The picture as it was left for the settings or the help: coming back, the same evening simply goes on. */
let left: { v: View; size: string; born: number; awake: Set<SpeciesId> } | null = null;
/** Puts the picture behind the page. `look` tells how much of the bell is home; `back`: one was only a step aside. */
export function mountTitle(canvas: HTMLCanvasElement, look: () => BellLook, back = false): Title {
  const was = back && left?.size === `${innerWidth}x${innerHeight}` ? left : null; let v = was?.v ?? build(innerWidth, innerHeight), c = canvas.getContext("2d")!, born = was?.born ?? performance.now(), hit = -1, then: (() => void) | null = null, size = `${innerWidth}x${innerHeight}`, due = 0, shown = 0; const awake = was?.awake ?? new Set<SpeciesId>();
  const fit = () => { canvas.width = v.w; canvas.height = v.h; canvas.style.width = `${v.w * v.k}px`; canvas.style.height = `${v.h * v.k}px`; }; fit();
  const draw = (now: number) => {
    const t = (now - born) / 1000, q = hit < 0 ? -1 : (now - hit) / 1000, still = settings.shake === 0;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(v.back, 0, 0);
    twinkle(c, v, t);
    // one hand for the hours, one for the minutes: both have stopped a hair before thirteen
    const hand = (a: number, len: number, wide: number, col: string) => { c.fillStyle = col; for (let i = -8; i <= len; i++) c.fillRect(Math.round(v.mx + Math.cos(a) * i - wide / 2), Math.round(v.my + Math.sin(a) * i - wide / 2), wide, wide); };
    const gone = q < 0 ? Math.sin(t * 1.9) * 0.004 : Math.min(0.075, q * 0.6); hand(-Math.PI / 2 - 0.55 + gone * 7.3, v.mr * 0.5, 3, "#4a3a84"); hand(-Math.PI / 2 - 0.075 + gone, v.mr * 0.74, 2, "#5a4896");
    // the city goes to sleep, one window after the other; when the bell strikes, all of them
    lights(c, v, t, q);
    v.clouds.forEach((g, i) => { const span = g.width, x = Math.round(((t * (2.6 + i * 2.2) + i * 170) % (span + v.w)) - span), y = Math.round(v.my + (i ? 34 : -46)); c.drawImage(g, x, y); if (x > 0) c.drawImage(g, x - span - 40, y); });
    c.drawImage(v.front, 0, 0);
    const l = look(), b = bellSprite(BELL_R, l), top = v.by + 4 - BEAM - 1, s = q < 0 ? Math.sin(t * 1.15) * 0.16 : Math.sin(q * 7) * Math.exp(-q * 0.7), far = 9;
    clapper(c, v.bx + Math.round(s * -far * 0.7), top + b.h + 1, 5); swingBell(c, b.img, v.bx - (b.w >> 1), top, s, far);
    // light comes up from below the bell, and dust of the hour in it
    c.globalCompositeOperation = "lighter"; for (let i = 0; i < 26; i++) { const p = (i * 0.618 + t * (0.03 + (i % 5) * 0.008)) % 1, x = v.bx + Math.sin(i * 2.4 + t * 0.4) * (24 + i * 2.2), y = v.edge - 4 - p * 128, a = Math.sin(p * Math.PI); c.fillStyle = a > 0.6 ? "#a8742a" : "#5a3a18"; c.fillRect(Math.round(x), Math.round(y), i % 7 ? 1 : 2, i % 7 ? 1 : 2); } c.globalCompositeOperation = "source-over";
    for (const m of v.crew) {
      const f = Math.floor((t + m.ph) * 6) % SP_FRAMES.idle, jump = q < 0 || still ? 0 : Math.max(0, Math.sin(Math.min(1, Math.max(0, q * 2.4 - Math.abs(m.x - v.bx) / 260)) * Math.PI)) * 5;
      c.fillStyle = "#0d082288"; c.fillRect(m.x - 9, m.y - 1, 18, 2); c.drawImage(moonlit(m.id, f, m.flip), Math.round(m.x - SP_W / 2), Math.round(m.y - SP_FOOT - jump));
    }
    if (q >= 0) {
      for (let i = 0; i < 3; i++) { const p = q - i * 0.16; if (p < 0) continue; const R = 26 + p * 300, n = Math.round(R * 1.5); c.fillStyle = ["#fff2c0", "#ffcf6a", "#e08a4a"][i]; const z = 3 - i; for (let j = 0; j < n; j++) { if (j % 4 === 3) continue; const a = (j / n) * TAU; c.fillRect(Math.round(v.bx + Math.cos(a) * R), Math.round(top + 34 + Math.sin(a) * R * 0.86), z, z); } }
      if (q < 0.1 && !settings.calmFlash) { c.globalAlpha = 0.55 * (1 - q / 0.1); c.fillStyle = "#fff4d0"; c.fillRect(0, 0, v.w, v.h); c.globalAlpha = 1; }
      // and the night closes like an eye
      const o = Math.max(0, (q - 0.62) / 0.5); if (o > 0) { const R = Math.max(0, Math.hypot(v.w, v.h) * (1 - o)); c.fillStyle = "#05060c"; for (let y = 0; y < v.h; y += 2) { const e = R * R - (y - v.by + 30) ** 2, x = e > 0 ? Math.round(Math.sqrt(e) / 2) * 2 : 0; c.fillRect(0, y, Math.max(0, v.bx - x), 2); c.fillRect(v.bx + x, y, v.w, 2); } }
      if (q > 1.16 && then) { const f = then; then = null; f(); return; }
    } else if (t < 0.7) { c.globalAlpha = 1 - t / 0.7; c.fillStyle = "#05060c"; c.fillRect(0, 0, v.w, v.h); c.globalAlpha = 1; }
  };
  const step = (now: number) => {
    if (!canvas.isConnected) return; requestAnimationFrame(step);
    if (now < due) return; due = now + 1000 / 62 - 4; shown++;
    const s = `${innerWidth}x${innerHeight}`; if (s !== size) { size = s; v = build(innerWidth, innerHeight); fit(); }
    // Twelve figures painted at once held the first picture up for a quarter of a second: one a frame, behind the dark it opens from.
    const next = v.crew.find((m) => !awake.has(m.id)); if (next) { awake.add(next.id); moonlit(next.id, Math.floor(next.ph * 6) % SP_FRAMES.idle, next.flip); born = now; c.fillStyle = "#05060c"; c.fillRect(0, 0, v.w, v.h); return; }
    left = { v, size, born, awake }; draw(Math.max(now, born));
  };
  if (was) draw(performance.now()); requestAnimationFrame(step); // coming back there is no dark frame either
  return { strike: (done) => { if (hit >= 0) return; hit = performance.now(); then = done; }, warm: () => shown };
}
