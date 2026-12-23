// Where it is about to hurt. The soft fill lies on the ground under everybody (game/render); the edges are drawn after
// the light, as hard bright pixels on a dark line, so neither the night nor a crowd can swallow them. What the player
// has set off himself keeps a thin quiet ring: red means run, and only that.
import type { Telegraph } from "../game/types";
import { Pix, mix } from "./pixel";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
const DARK = "#0c0914", FLAT = 0.7;

/** The outline of a flat ellipse, row by row: hard steps, no gaps, no smooth line. */
function hoop(rect: (x: number, y: number, w: number, h: number) => void, cx: number, cy: number, rx: number, w: number) {
  const ry = rx * FLAT, ix = rx - w, iy = ry - w, half = (y: number, a: number, b: number) => (b <= 0 || Math.abs(y) > b ? -1 : Math.round(a * Math.sqrt(1 - (y / b) ** 2)));
  for (let y = -Math.round(ry); y <= Math.round(ry); y++) {
    const o = half(Math.sign(y) * Math.max(0, Math.abs(y) - 0.35), rx, ry), i = half(y, ix, iy); if (o < 0) continue;
    if (i < 0) rect(cx - o, cy + y, o * 2 + 1, 1); else { rect(cx - o, cy + y, Math.max(1, o - i), 1); rect(cx + o - Math.max(1, o - i) + 1, cy + y, Math.max(1, o - i), 1); }
  }
}
const rings = new Map<string, HTMLCanvasElement>();
function ring(r: number, color: string, foe: boolean) {
  const key = `${r}${color}${foe}`; let s = rings.get(key); if (s) return s; if (rings.size > 160) rings.clear();
  const W = r * 2 + 11, H = Math.round(r * FLAT) * 2 + 11, p = new Pix(W, H), x = W >> 1, y = H >> 1, on = (c: string) => (a: number, b: number, w: number, h: number) => p.rect(a, b, w, h, c);
  if (foe) { hoop(on(DARK), x, y, r + 2, 5); hoop(on(color), x, y, r + 1, 3); hoop(on(mix(color, "#ffffff", 0.55)), x, y, r + 1, 1); }
  else { hoop(on(DARK), x, y, r + 1, 2); hoop(on(color), x, y, r, 1); for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if ((a + b) % 4 > 1) p.data[b * W + a] = 0; }
  s = p.canvas(); rings.set(key, s); return s;
}
type Lane = { img: HTMLCanvasElement; x: number; y: number };
const lanes = new WeakMap<Telegraph, Lane>();
function lane(t: Telegraph, foe: boolean): Lane {
  let s = lanes.get(t); if (s) return s; const { dx, dy, len, w } = t.line!, h = w / 2, C = [0, len].flatMap((a) => [-h, h].map((b) => [dx * a - dy * b, dy * a + dx * b]));
  const x0 = Math.floor(Math.min(...C.map((q) => q[0]))) - 4, y0 = Math.floor(Math.min(...C.map((q) => q[1]))) - 4, p = new Pix(Math.ceil(Math.max(...C.map((q) => q[0]))) + 5 - x0, Math.ceil(Math.max(...C.map((q) => q[1]))) + 5 - y0), l = mix(t.color, "#ffffff", 0.55);
  const walk = (o: number, c: string, s: number, from = 0, to = len) => { for (let a = from; a <= to; a += 0.7) p.rect(Math.round(dx * a - dy * o - x0) - (s >> 1), Math.round(dy * a + dx * o - y0) - (s >> 1), s, s, c); };
  const cross = (a: number, c: string, s: number) => { for (let o = -h; o <= h; o += 0.7) p.rect(Math.round(dx * a - dy * o - x0) - (s >> 1), Math.round(dy * a + dx * o - y0) - (s >> 1), s, s, c); };
  if (w < 6) { if (foe) walk(0, DARK, 3); walk(0, t.color, 1); }
  else { const e = foe ? 2 : 1; for (const o of [-h, h]) walk(o, DARK, e + 2); cross(len, DARK, e + 2); for (const o of [-h, h]) walk(o, t.color, e); cross(len, t.color, e); if (foe) for (const o of [-h, h]) walk(o, l, 1); }
  s = { img: p.canvas(), x: x0, y: y0 }; lanes.set(t, s); return s;
}

export class Warnings {
  private cv = document.createElement("canvas");
  private c = this.cv.getContext("2d")!;
  /** `me`: the own Stray as just drawn. It stands on the marks, never behind them. */
  draw(to: Ctx, W: number, H: number, list: Telegraph[], X: Num, Y: Num, foe: (t: Telegraph) => boolean, time: number, calm: boolean, me: { img: HTMLCanvasElement; x: number; y: number; dir: number } | null) {
    if (!list.length) return; const { cv, c } = this; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H); let any = false;
    for (const t of list) {
      const k = Math.min(1, t.t / t.max), bad = foe(t), x = X(t.x), y = Y(t.y), late = k > 0.8, hot = late && (calm || Math.floor(time * 16) % 2 === 0) ? "#ffffff" : mix(t.color, "#ffffff", 0.3), rect = (a: number, b: number, w: number, h: number) => c.fillRect(a, b, w, h);
      if (t.line) {
        const { dx, dy, len, w } = t.line; if (Math.max(x, x + dx * len) < -w || Math.min(x, x + dx * len) > W + w || Math.max(y, y + dy * len) < -w || Math.min(y, y + dy * len) > H + w) continue; any = true;
        const s = lane(t, bad); c.drawImage(s.img, x + s.x, y + s.y); if (!bad || w < 6) continue; const h = w / 2 - 2, dot = (a: number, o: number, z: number) => c.fillRect(Math.round(x + dx * a - dy * o) - (z >> 1), Math.round(y + dy * a + dx * o) - (z >> 1), z, z);
        // Arrows run down the lane; behind them comes the edge that is the moment itself.
        for (let a = (time * 90) % 24; a < len - 4; a += 24) { c.fillStyle = a < len * k ? hot : t.color; c.globalAlpha = a < len * k ? 1 : 0.6; for (let o = 0; o <= h; o += 1) { dot(a + 6 - o * 0.8, o, 2); dot(a + 6 - o * 0.8, -o, 2); } }
        c.globalAlpha = 1; c.fillStyle = hot; for (let o = -h; o <= h; o++) dot(len * k, o, 3);
      } else {
        if (x < -t.r - 8 || y < -t.r - 8 || x > W + t.r + 8 || y > H + t.r + 8) continue; any = true; const r = Math.max(3, Math.round(t.r)), s = ring(r, t.color, bad); c.drawImage(s, x - (s.width >> 1), y - (s.height >> 1));
        if (!bad) { c.fillStyle = t.color; c.globalAlpha = 0.7; if (r * k > 3) hoop(rect, x, y, r * k, 1); c.globalAlpha = 1; continue; }
        c.fillStyle = hot; if (r * k > 4) hoop(rect, x, y, Math.min(r, r * k), late ? 3 : 2); if (late && hot === "#ffffff") hoop(rect, x, y, r + 1, 2);
      }
    }
    if (!any) return;
    if (me) { c.globalCompositeOperation = "destination-out"; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.setTransform(me.dir, 0, 0, 1, me.x + a, me.y + b); c.drawImage(me.img, -me.img.width / 2, 0); } c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; }
    to.drawImage(cv, 0, 0);
  }
}
