// Where it is about to hurt. The soft fill lies on the ground under everybody (game/render); the edges are drawn after
// the light, as hard bright pixels on a dark line, so neither the night nor a crowd can swallow them. What the player
// has set off himself keeps a thin quiet ring: red means run, and only that.
import { pen } from "./surface";
import type { Telegraph } from "../game/types";
import { Pix, mix } from "./pixel";
import { pixLine, pixPoly } from "./pixline";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
const DARK = "#0c0914", FLAT = 0.7;

/** The outline of a flat ellipse, row by row: hard steps, no gaps, no smooth line. `high`: rows of the canvas, those outside are not worked out. */
function hoop(rect: (x: number, y: number, w: number, h: number) => void, cx: number, cy: number, rx: number, w: number, high = Infinity) {
  const ry = rx * FLAT, ix = rx - w, iy = ry - w, half = (y: number, a: number, b: number) => (b <= 0 || Math.abs(y) > b ? -1 : Math.round(a * Math.sqrt(1 - (y / b) ** 2)));
  for (let y = Math.max(-Math.round(ry), Math.floor(-cy) - 1), end = Math.min(Math.round(ry), high - cy); y <= end; y++) {
    const o = half(Math.sign(y) * Math.max(0, Math.abs(y) - 0.35), rx, ry), i = half(y, ix, iy); if (o < 0) continue;
    if (i < 0) rect(cx - o, cy + y, o * 2 + 1, 1); else { rect(cx - o, cy + y, Math.max(1, o - i), 1); rect(cx + o - Math.max(1, o - i) + 1, cy + y, Math.max(1, o - i), 1); }
  }
}
const rings = new Map<string, HTMLCanvasElement>();
/** What the player set off himself: one quiet line. */
function ring(r: number, color: string) {
  const key = `${r}${color}`; let s = rings.get(key); if (s) return s; if (rings.size > 160) rings.clear();
  const W = r * 2 + 11, H = Math.round(r * FLAT) * 2 + 11, p = new Pix(W, H); hoop((a, b, w, h) => p.rect(a, b, w, h, color + "a0"), W >> 1, H >> 1, r, 1); s = p.canvas(); rings.set(key, s); return s;
}
type Lane = { img: HTMLCanvasElement; x: number; y: number };
const lanes = new WeakMap<Telegraph, Lane>(), rooms = new Map<string, Lane>(); // the rooms of one floor plan all share one picture
function lane(t: Telegraph, foe: boolean): Lane {
  const plan = t.look === "room" ? `${t.line!.len}x${t.line!.w}${t.color}` : ""; let s = plan ? rooms.get(plan) : lanes.get(t); if (s) return s; const { dx, dy, len, w } = t.line!, h = w / 2, C = [0, len].flatMap((a) => [-h, h].map((b) => [dx * a - dy * b, dy * a + dx * b]));
  const x0 = Math.floor(Math.min(...C.map((q) => q[0]))) - 4, y0 = Math.floor(Math.min(...C.map((q) => q[1]))) - 4, p = new Pix(Math.ceil(Math.max(...C.map((q) => q[0]))) + 5 - x0, Math.ceil(Math.max(...C.map((q) => q[1]))) + 5 - y0), l = mix(t.color, "#ffffff", 0.25);
  // Lines of whole pixels, thick across their way only, so the steps stay even; the dark one lies outside the bright one.
  const at = (a: number, o: number): [number, number] => [dx * a - dy * o - x0, dy * a + dx * o - y0], run = (a: [number, number], b: [number, number], c: string, s: number) => { const X0 = Math.round(a[0]), Y0 = Math.round(a[1]), X1 = Math.round(b[0]), Y1 = Math.round(b[1]), flat = Math.abs(X1 - X0) >= Math.abs(Y1 - Y0), n = Math.max(Math.abs(X1 - X0), Math.abs(Y1 - Y0)); for (let i = 0; i <= n; i++) { const k = n ? i / n : 0, x = Math.round(X0 + (X1 - X0) * k), y = Math.round(Y0 + (Y1 - Y0) * k); if (flat) p.rect(x, y - (s >> 1), 1, s, c); else p.rect(x - (s >> 1), y, s, 1, c); } };
  const walk = (o: number, c: string, s: number) => run(at(0, o), at(len, o), c, s), box = (c: string, s: number) => { walk(-h, c, s); walk(h, c, s); run(at(len, -h), at(len, h), c, s); };
  if (w < 6) { if (foe) walk(0, DARK, 3); walk(0, t.color, 1); }
  else if (foe) { box(DARK, 4); box(l, 2); } else box(t.color + "a0", 1);
  s = { img: p.canvas(), x: x0, y: y0 }; if (plan) rooms.set(plan, s); else lanes.set(t, s); return s;
}

/** The inside of a lane as one picture: laid under the figures as a tint, and part of the common shape above them. */
const slabs = new WeakMap<Telegraph, Lane>();
export function slab(t: Telegraph): Lane {
  let s = slabs.get(t); if (s) return s; const { dx, dy, len, w } = t.line!, h = w / 2, q: [number, number][] = [[-dy * h, dx * h], [dx * len - dy * h, dy * len + dx * h], [dx * len + dy * h, dy * len - dx * h], [dy * h, -dx * h]];
  const x = Math.floor(Math.min(...q.map((p) => p[0]))) - 1, y = Math.floor(Math.min(...q.map((p) => p[1]))) - 1, img = document.createElement("canvas"); img.width = Math.ceil(Math.max(...q.map((p) => p[0]))) + 2 - x; img.height = Math.ceil(Math.max(...q.map((p) => p[1]))) + 2 - y;
  pixPoly(pen(img), q.map(([a, b]) => [a - x, b - y]), t.color); s = { img, x, y }; slabs.set(t, s); return s;
}

/** A tooth: broad at the gum, a point at the end. */
function tooth(rect: (x: number, y: number) => void, dx: number, dy: number, len: number, w: number, from = 0) {
  for (let a = from; a <= len; a += 0.7) { const h = (w / 2) * (1 - (Math.max(0, a) / len) ** 1.6); for (let o = -h; o <= h; o += 0.7) rect(Math.round(dx * a - dy * o), Math.round(dy * a + dx * o)); }
}
const teeth = new Map<string, HTMLCanvasElement>(), GUM = 6;
/** `step` 0: the empty mark. 1 to 8: how far it is filled, in `color`. 9: the tooth itself, bone with a shaded side. */
export function fang(dx: number, dy: number, len: number, w: number, color: string, step: number): HTMLCanvasElement {
  const key = `${dx.toFixed(2)},${dy.toFixed(2)},${len | 0},${w | 0}${color}${step}`; let s = teeth.get(key); if (s) return s; if (teeth.size > 200) teeth.clear();
  const R = Math.ceil(Math.max(len, w)) + 5, p = new Pix(R * 2, R * 2), on = (c: string) => (x: number, y: number) => p.rect(R + x, R + y, 1, 1, c), off = (x: number, y: number) => { p.data[(R + y) * p.w + R + x] = 0; };
  if (step === 9) {
    tooth(on(DARK), dx, dy, len + 3, w + 5, -2); tooth(on("#f6ecd2"), dx, dy, len, w);
    const side = -dy > 0 ? 1 : -1; for (let a = 0; a < len - 3; a += 0.7) { const h = (w / 2) * (1 - (a / len) ** 1.6); for (let o = h * 0.35; o <= h; o += 0.7) on("#c8b48c")(Math.round(dx * a - dy * o * side), Math.round(dy * a + dx * o * side)); }
    for (let a = 0; a < GUM; a += 0.7) for (let o = -w / 2; o <= w / 2; o += 0.7) on(a < 2 ? mix(color, "#ffffff", 0.3) : color)(Math.round(dx * a - dy * o), Math.round(dy * a + dx * o));
  } else if (step) tooth(on(color), dx, dy, (len - 4) * step / 8, (w - 8) * (0.5 + step / 16));
  else { tooth(on(DARK), dx, dy, len + 3, w + 6, -3); tooth(on(mix(color, "#ffffff", 0.45)), dx, dy, len + 1, w + 2, -1); tooth(off, dx, dy, len - 4, w - 5, 1); }
  s = p.canvas(); teeth.set(key, s); return s;
}
/** Every second field of a roulette wheel, once painted: both edges of each, the hub and the rim. */
function wheel(t: Telegraph): Lane {
  let s = lanes.get(t); if (s) return s; const R = Math.round(t.line!.len), M = R + 5, p = new Pix(M * 2, M * 2), rot = Math.atan2(t.line!.dy, t.line!.dx), l = mix(t.color, "#ffffff", 0.55), E = Math.PI / 8;
  const spot = (a: number, d: number, z: number, c: string) => p.rect(Math.round(M + Math.cos(a) * d) - (z >> 1), Math.round(M + Math.sin(a) * d) - (z >> 1), z, z, c);
  for (const [z, c] of [[5, DARK], [3, t.color], [1, l]] as [number, string][]) for (let i = 0; i < 4; i++) { const m = rot + i * Math.PI / 2;
    for (const e of [-1, 1]) for (let d = 22; d <= R; d += 0.7) spot(m + e * (E - 3.2 / d), d, z, c);
    for (const d of [22, R - 2]) for (let a = -E + 3.2 / d; a <= E - 3.2 / d; a += 0.7 / d) spot(m + a, d, z, c); }
  s = { img: p.canvas(), x: -M, y: -M }; lanes.set(t, s); return s;
}
/** The one safe place among marks: gold corners and a mat in front of the door. */
function corners(rect: (x: number, y: number, w: number, h: number) => void, c: Ctx, x: number, y: number, w: number, h: number, b: number) {
  for (const [g, s, col] of [[1, 5, DARK], [0, 3, "#ffd25c"], [0, 1, "#fff6d0"]] as [number, number, string][]) { c.fillStyle = col; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const cx = Math.round(x + sx * (w / 2 - b)), cy = Math.round(y + sy * (h / 2 - b)); rect(Math.min(cx, cx - sx * 18) - g, cy - (s >> 1), 18 + g * 2, s); rect(cx - (s >> 1), Math.min(cy, cy - sy * 18) - g, s, 18 + g * 2); } }
}

const NEAR = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]], FAR = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 1], [-2, 1], [2, -1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2]];
export class Warnings {
  private cv = document.createElement("canvas");
  private c = this.cv.getContext("2d")!;
  private un = document.createElement("canvas"); // every mark that threatens, laid down as one shape
  private u = this.un.getContext("2d")!;
  /** `me`: the own Stray as just drawn. It stands on the marks, never behind them. */
  draw(to: Ctx, W: number, H: number, list: Telegraph[], X: Num, Y: Num, foe: (t: Telegraph) => boolean, time: number, calm: boolean, me: { img: HTMLCanvasElement; x: number; y: number; dir: number } | null) {
    if (!list.length) return; const { cv, c } = this; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H);
    const rect = (a: number, b: number, w: number, h: number) => c.fillRect(a, b, w, h), hotOf = (t: Telegraph) => (t.t / t.max > 0.8 && (calm || Math.floor(time * 10) % 2 === 0) ? "#ffffff" : mix(t.color, "#ffffff", 0.3));
    const seen = list.filter((t) => { const x = X(t.x), y = Y(t.y); if (!t.line) return !(x < -t.r - 8 || y < -t.r - 8 || x > W + t.r + 8 || y > H + t.r + 8); const { dx, dy, len, w } = t.line; return t.look === "wheel" || !(Math.max(x, x + dx * len) < -w || Math.min(x, x + dx * len) > W + w || Math.max(y, y + dy * len) < -w || Math.min(y, y + dy * len) > H + w); });
    if (!seen.length) return;
    // Marks that lie over each other are one place to keep away from: all of them are laid down as one shape, and the edge is
    // drawn round that shape, two pixels of its colour and a dark one outside. Ten dogs in a row draw one place, not ten boxes.
    const plain = (t: Telegraph) => (t.line ? !t.look && t.line.w >= 6 : true), { un, u } = this; let x0 = W, y0 = H, x1 = 0, y1 = 0;
    const takes = (a: number, b: number, d: number, e: number) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, d); y1 = Math.max(y1, e); };
    if (un.width !== W || un.height !== H) { un.width = W; un.height = H; } else u.clearRect(0, 0, W, H);
    for (const t of seen) if (plain(t) && foe(t)) {
      const x = X(t.x), y = Y(t.y);
      if (t.line) { const s = slab(t); u.drawImage(s.img, x + s.x, y + s.y); takes(x + s.x, y + s.y, x + s.x + s.img.width, y + s.y + s.img.height); }
      else { u.fillStyle = t.color; const r = Math.max(3, Math.round(t.r)); hoop((a, b, w, h) => u.fillRect(a, b, w, h), x, y, r, r + 1, H); takes(x - r, y - r, x + r, y + r); }
    }
    x0 = Math.max(0, Math.floor(x0) - 4); y0 = Math.max(0, Math.floor(y0) - 4); const bw = Math.min(W, Math.ceil(x1) + 5) - x0, bh = Math.min(H, Math.ceil(y1) + 5) - y0;
    if (bw > 0 && bh > 0) {
      u.globalCompositeOperation = "source-atop"; u.fillStyle = "#ffffff40"; u.fillRect(x0, y0, bw, bh); u.globalCompositeOperation = "source-over"; // the edge is a step lighter than the tint
      const lay = (list: number[][]) => { for (const [a, b] of list) c.drawImage(un, x0, y0, bw, bh, x0 + a, y0 + b, bw, bh); };
      lay(FAR); c.globalCompositeOperation = "source-in"; c.fillStyle = DARK; c.fillRect(x0 - 4, y0 - 4, bw + 8, bh + 8); c.globalCompositeOperation = "source-over"; lay(NEAR); c.globalCompositeOperation = "destination-out"; lay([[0, 0]]); c.globalCompositeOperation = "source-over";
    }
    for (const t of seen) { const x = X(t.x), y = Y(t.y); if (t.line ? !t.look && t.line.w < 6 : false) { const s = lane(t, foe(t)); c.drawImage(s.img, x + s.x, y + s.y); } else if (plain(t) && !foe(t)) { const s = t.line ? lane(t, false) : null, q = s ?? { img: ring(Math.max(3, Math.round(t.r)), t.color), x: 0, y: 0 }; c.drawImage(q.img, s ? x + q.x : x - (q.img.width >> 1), s ? y + q.y : y - (q.img.height >> 1)); } }
    // Only the next few say which way they come; the rest is the shape and its colour filling up.
    const soon = new Set(seen.filter((t) => t.line && plain(t) && foe(t)).sort((a, b) => a.max - a.t - (b.max - b.t)).slice(0, 4));
    for (const t of seen) {
      const k = Math.min(1, t.t / t.max), bad = foe(t), x = X(t.x), y = Y(t.y), late = k > 0.8, hot = hotOf(t);
      if (t.line) {
        const { dx, dy, len, w } = t.line;
        if (t.look === "tooth") { for (const st of [0, Math.max(1, Math.ceil(k * 8))]) { const s = fang(dx, dy, len, w, st && late ? hot : t.color, st); c.globalAlpha = st && !late ? 0.6 : 1; c.drawImage(s, x - (s.width >> 1), y - (s.height >> 1)); } c.globalAlpha = 1; continue; }
        if (t.look === "wheel") { // the light runs out from the hub, field by field, until it meets the rim
          const s = wheel(t), d = 22 + (len - 24) * k, rot = Math.atan2(dy, dx), E = Math.PI / 8 - 4 / d, z = late ? 5 : 3; c.drawImage(s.img, x + s.x, y + s.y); c.fillStyle = hot; if (E > 0) for (let i = 0; i < 4; i++) for (let a = -E; a <= E; a += 1.4 / d) c.fillRect(Math.round(x + Math.cos(rot + i * Math.PI / 2 + a) * d) - (z >> 1), Math.round(y + Math.sin(rot + i * Math.PI / 2 + a) * d) - (z >> 1), z, z); continue;
        }
        if (t.look === "free") { corners(rect, c, x + len / 2, y, len, w, calm ? 2 : Math.floor(time * 5) % 2 + 1); continue; }
        if (t.look === "room") { // a floor plan: the walls, and a second wall that grows until it meets them
          const s = lane(t, bad); c.drawImage(s.img, x + s.x, y + s.y); const a = (len - 6) * k, b = (w - 6) * k, l = Math.round(x + len / 2 - a / 2), o = Math.round(y - b / 2), z = late ? 3 : 2; c.fillStyle = hot; c.globalAlpha = late ? 1 : 0.8;
          rect(l, o, Math.round(a), z); rect(l, o + Math.round(b) - z, Math.round(a), z); rect(l, o, z, Math.round(b)); rect(l + Math.round(a) - z, o, z, Math.round(b)); c.globalAlpha = 1; continue;
        }
        if (!bad || w < 6 || !soon.has(t)) continue; const h = Math.max(2, w / 2 - 3), at = (a: number, o: number): [number, number] => [x + dx * a - dy * o, y + dy * a + dx * o];
        // Arrows run down the lane; behind them comes the edge that is the moment itself.
        const wing = Math.min(h, 9), tip = Math.max(4, wing * 1.1), step = Math.max(26, tip * 3);
        for (let a = (time * 90) % step; a < len - tip - 3; a += step) { c.globalAlpha = a < len * k ? 0.9 : 0.4; pixPoly(c, wing < 6 ? [at(a + tip, 0), at(a, wing), at(a, -wing)] : [at(a + tip, 0), at(a, wing), at(a - 5, wing), at(a + tip - 5, 0), at(a - 5, -wing), at(a, -wing)], a < len * k ? hot : t.color); }
        c.globalAlpha = 1; const m = len * k; pixLine(c, ...at(m, -h), ...at(m, h), late ? 3 : 2, hot);
      } else {
        const r = Math.max(3, Math.round(t.r));
        if (!bad) { c.fillStyle = t.color; c.globalAlpha = 0.7; if (r * k > 3) hoop(rect, x, y, r * k, 1, H); c.globalAlpha = 1; continue; }
        c.fillStyle = hot; if (r * k > 4) hoop(rect, x, y, Math.min(r, r * k), late ? 2 : 1, H);
      }
    }
    if (me) { c.globalCompositeOperation = "destination-out"; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.setTransform(me.dir, 0, 0, 1, me.x + a, me.y + b); c.drawImage(me.img, -me.img.width / 2, 0); } c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; }
    to.drawImage(cv, 0, 0);
  }
}
