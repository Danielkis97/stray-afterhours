// The town's services are places, not pages: a painted set that fits the window in whole pixels, with real buttons and
// text standing in it. The text is laid out first, the set is painted around it.
import "./stations.css";
import { GROUND, TILE_PX, atlasFrame } from "../gfx/streetatlas";
import { mix, rgba, type Color, Pix } from "../gfx/pixel";
import { bust } from "../gfx/walker_bust";
import { pen, surface } from "../gfx/surface";
import { focusables, stepFocus } from "../core/pad";

export type Box = { x: number; y: number; w: number; h: number };
export type Lamp = { x: number; y: number; r: number; ry?: number; col: Color; a?: number };
export const speck = (x: number, y = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A canvas in set pixels with the tools of a stage painter. */
export class Room {
  readonly img: HTMLCanvasElement; readonly c: CanvasRenderingContext2D;
  constructor(readonly w: number, readonly h: number) { this.img = surface(w, h); this.c = pen(this.img); this.c.imageSmoothingEnabled = false; }
  rect(x: number, y: number, w: number, h: number, col: Color) { this.c.fillStyle = col; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  /** A surface of the street (gfx/streetatlas) in a colour of its own. */
  tex(name: keyof typeof GROUND, col: Color, x: number, y: number, w: number, h: number, amp = 0.4) {
    const t = GROUND[name]; x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w < 1 || h < 1) return; if (!t) { this.rect(x, y, w, h, col); return; }
    const d = this.c.createImageData(w, h), px = new Uint32Array(d.data.buffer), v = rgba(col), r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255, q = (c: number, k: number) => Math.min(255, c * k) | 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = 1 + Math.round(t[((y + j) % TILE_PX) * TILE_PX + ((x + i) % TILE_PX)] * 5) / 5 * amp; px[j * w + i] = (255 << 24) | (q(b, k) << 16) | (q(g, k) << 8) | q(r, k); }
    const o = surface(w, h); pen(o).putImageData(d, 0, 0); this.c.drawImage(o, x, y);
  }
  /** Boards: each its own tone, with a lit edge, a dark gap, grain and nails. */
  boards(x: number, y: number, w: number, h: number, col: Color, size = 14, up = false, seed = 1) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const n = Math.ceil((up ? w : h) / size), long = up ? h : w;
    const put = (a: number, b: number, l: number, t: number, c: Color) => { const X = up ? x + b : x + a, Y = up ? y + a : y + b, W = up ? t : l, H = up ? l : t; const x1 = Math.min(x + w, X + W), y1 = Math.min(y + h, Y + H); if (x1 > X && y1 > Y) this.rect(X, Y, x1 - X, y1 - Y, c); };
    for (let i = 0; i < n; i++) {
      const b = i * size, base = mix(col, speck(i, seed) > 0.5 ? "#ffd8a0" : "#1a1030", speck(i, seed + 3) * 0.13); put(0, b, long, size, base); put(0, b, long, 1, mix(base, "#ffe0b0", 0.28)); put(0, b + size - 2, long, 1, mix(base, "#1a1030", 0.25)); put(0, b + size - 1, long, 1, mix(base, "#120a1e", 0.68));
      for (let g = 0; g < long / 26; g++) { const a = Math.floor(speck(g * 7 + i, seed + 11) * long), l = 6 + Math.floor(speck(g, i + seed) * 22), t = 3 + Math.floor(speck(i * 3 + g, seed + 5) * (size - 6)); put(a, b + t, l, 1, mix(base, "#1a1030", 0.2)); if (speck(g, i * 5) > 0.6) put(a + 3, b + t + 1, l >> 1, 1, mix(base, "#ffe0b0", 0.12)); }
      const cut = Math.floor((0.25 + speck(i, seed + 7) * 0.5) * long); if (long > 60) { put(cut, b, 1, size - 1, mix(base, "#120a1e", 0.6)); for (const s of [-3, 3]) for (const t of [3, size - 5]) { put(cut + s, b + t, 1, 1, "#1a1424"); put(cut + s, b + t - 1, 1, 1, mix(base, "#ffe0b0", 0.4)); } }
    }
  }
  /** A bar of wood or metal with light from above. */
  beam(x: number, y: number, w: number, h: number, col: Color) { x = Math.round(x); y = Math.round(y); this.rect(x, y, w, h, col); this.rect(x, y, w, 1, mix(col, "#ffe8c0", 0.45)); this.rect(x, y + 1, w, 1, mix(col, "#ffe8c0", 0.18)); this.rect(x, y + h - 2, w, 1, mix(col, "#1a1030", 0.35)); this.rect(x, y + h - 1, w, 1, mix(col, "#120a1e", 0.7)); }
  post(x: number, y: number, w: number, h: number, col: Color) { x = Math.round(x); y = Math.round(y); this.rect(x, y, w, h, col); this.rect(x, y, 1, h, mix(col, "#ffe8c0", 0.4)); this.rect(x + w - 2, y, 1, h, mix(col, "#1a1030", 0.35)); this.rect(x + w - 1, y, 1, h, mix(col, "#120a1e", 0.65)); }
  shade(x: number, y: number, w: number, h: number, a: number, col = "#0c0718") { this.c.globalAlpha = a; this.rect(x, y, w, h, col); this.c.globalAlpha = 1; }
  sprite(img: HTMLCanvasElement | Pix | null | undefined, x: number, y: number) { if (img) this.c.drawImage(img instanceof Pix ? img.canvas() : img, Math.round(x), Math.round(y)); }
  /** Something from the street, standing with its feet at x, y. */
  prop(name: string, v: number, x: number, y: number) { const f = atlasFrame(name, v); if (f) this.c.drawImage(f.img, Math.round(x - f.ax), Math.round(y - f.ay)); }
  /** Night falls on everything painted so far: blue-violet shade, and lamps that push it back in hard steps. */
  light(shade: Color, lamps: Lamp[], steps = 9) {
    const d = this.c.getImageData(0, 0, this.w, this.h), px = d.data, s = rgba(shade), S = [s & 255, (s >>> 8) & 255, (s >>> 16) & 255].map((v) => v / 255);
    const L = lamps.map((l) => { const v = rgba(l.col), a = l.a ?? 1; return { ...l, ry: l.ry ?? l.r, c: [(v & 255) / 255 * a, ((v >>> 8) & 255) / 255 * a, ((v >>> 16) & 255) / 255 * a] }; });
    for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i += 4) {
      if (!px[i + 3]) continue; let r = S[0], g = S[1], b = S[2]; const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      for (const l of L) { const dx = (x - l.x) / l.r, dy = (y - l.y) / l.ry, q = dx * dx + dy * dy; if (q >= 1) continue; let f = 1 - Math.sqrt(q); f = f * (0.6 + 0.4 * f) * steps; const lo = Math.floor(f), k = (lo + (f - lo > 0.32 + th * 0.36 ? 1 : 0)) / steps; r += l.c[0] * k; g += l.c[1] * k; b += l.c[2] * k; }
      px[i] = Math.min(255, px[i] * r); px[i + 1] = Math.min(255, px[i + 1] * g); px[i + 2] = Math.min(255, px[i + 2] * b);
    }
    this.c.putImageData(d, 0, 0);
  }
}

// ---------------------------------------------------------------- the open station
type Bit = { x: number; y: number; vx: number; vy: number; g: number; life: number; age: number; col: Color[]; s: number; floor: number };
type Open = { id: string; root: HTMLElement; k: number; room: Room | null; key: string; fx: HTMLCanvasElement; bits: Bit[]; live: boolean; paint: Paint };
export type At = (sel: string | Element | null) => Box | null;
export type Paint = (r: Room, at: At, st: { k: number; tall: boolean; low: boolean }) => void;
let open: Open | null = null;

/** Set pixels per CSS pixel: whole screen pixels, whatever the display scaling. */
export function setScale(w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1): { k: number; tall: boolean; low: boolean } {
  const W = w * dpr, H = h * dpr, tall = w < 800 && h > w * 0.95, least = Math.max(1, Math.round(1.9 * dpr)), fit = Math.max(least, Math.floor(tall ? W / 215 : Math.min(W / 424, H / 236)));
  const flat = !tall && H / fit < 190, n = flat ? Math.max(1, Math.round(1.6 * dpr)) : fit; // the smallest phones held sideways: the set one step smaller, the words as large as before
  return { k: n / dpr, tall, low: flat || (!tall && H / n < 230) };
}
/** Puts the painted set behind what `overlay()` has just written, and people where they stand. */
export function raise(id: string, paint: Paint) {
  const root = document.querySelector<HTMLElement>("#overlay .stn"); if (!root) return;
  const old = open?.id === id ? open : null, fx = document.createElement("canvas"); fx.className = "stn-fx"; fx.setAttribute("aria-hidden", "true");
  open = { id, root, k: 3, room: old?.room ?? null, key: old?.key ?? "", fx, bits: old?.bits ?? [], live: false, paint };
  for (const w of Array.from(root.querySelectorAll<HTMLElement>("[data-who]"))) { const c = bust(w.dataset.who!); c.setAttribute("aria-hidden", "true"); w.dataset.size = String(Math.max(1, Math.round(96 / c.width))); c.style.setProperty("--n", String(c.width * +w.dataset.size)); w.append(c); }
  fit(); if (!old) root.classList.add("arrive");
  // The keys start inside the station, not at the buttons of the town behind it.
  root.tabIndex = -1; requestAnimationFrame(() => requestAnimationFrame(() => { if (root.isConnected && !root.contains(document.activeElement)) root.focus({ preventScroll: true }); }));
}
function fit() {
  const o = open; if (!o) return; if (!o.root.isConnected) { open = null; return; }
  const s = setScale(); o.k = s.k; o.root.style.setProperty("--k", `${s.k}px`); o.root.style.setProperty("--kn", String(s.k)); const d = devicePixelRatio || 1; o.root.style.setProperty("--mini", `${(Math.max(1, Math.floor(((s.tall ? 34 : 24) * s.k * d) / 32)) * 32) / d}px`); o.root.classList.toggle("tall", s.tall); o.root.classList.toggle("low", s.low);
  const w = Math.ceil(innerWidth / s.k), h = Math.ceil(innerHeight / s.k); o.root.style.setProperty("--more", `${Math.max(0, Math.min(60, Math.floor(innerHeight / s.k) - 240)) * s.k}px`); const base = o.root.getBoundingClientRect();
  const at: At = (sel) => { const e = typeof sel === "string" ? o.root.querySelector(sel) : sel; if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return null; const x = Math.round((r.left - base.left) / s.k), y = Math.round((r.top - base.top) / s.k); return { x, y, w: Math.round((r.right - base.left) / s.k) - x, h: Math.round((r.bottom - base.top) / s.k) - y }; };
  const key = `${w}x${h}${Array.from(o.root.querySelectorAll("[data-set]")).map((e) => { const b = at(e)!; return b ? `${b.x},${b.y},${b.w},${b.h}` : "-"; }).join("|")}${o.root.dataset.look ?? ""}`;
  if (!o.room || o.key !== key) { o.room = new Room(w, h); o.key = key; o.paint(o.room, at, s); }
  o.room.img.className = "stn-set"; o.room.img.setAttribute("aria-hidden", "true"); o.root.prepend(o.room.img);
  o.fx.width = w; o.fx.height = h; o.root.append(o.fx);
  for (const e of Array.from(o.root.querySelectorAll<HTMLElement>("[data-dress]"))) dress(e, at);
  if (o.bits.length) run();
}
addEventListener("resize", () => { if (open) fit(); });

// Plates, papers and tags: painted once per size, behind their text.
type Dress = (r: Room, seed: number, arg: string, tall: boolean) => void;
const wardrobe: Record<string, Dress> = {}, pressed = new Map<string, HTMLCanvasElement>();
export const sew = (name: string, d: Dress) => { wardrobe[name] = d; };
function dress(e: HTMLElement, at: At) {
  const b = at(e), [name, seed = "0", arg = ""] = e.dataset.dress!.split(":"), d = wardrobe[name]; if (!b || !d || b.w < 2 || b.h < 2) return;
  const key = `${e.dataset.dress}${b.w}x${b.h}`; let c = pressed.get(key);
  if (!c) { const r = new Room(b.w, b.h); d(r, +seed, arg, !!open?.root.classList.contains("tall")); if (pressed.size > 160) pressed.clear(); pressed.set(key, (c = r.img)); }
  const mine = surface(b.w, b.h); pen(mine).drawImage(c, 0, 0); mine.className = "stn-dress"; mine.setAttribute("aria-hidden", "true");
  e.querySelector(":scope > .stn-dress")?.remove(); e.prepend(mine);
}

// ---------------------------------------------------------------- small bits that fly: sparks, coins, scraps
export function burst(at: Element | null, kind: "spark" | "coin" | "scrap" | "dust" | "glow", n = 18) {
  const o = open; if (!o || !at) return; const r = at.getBoundingClientRect(), base = o.root.getBoundingClientRect(), x = (r.left + r.width / 2 - base.left) / o.k, y = (r.top + r.height / 2 - base.top) / o.k;
  const looks: Record<string, [Color[], number, number, number, number]> = { spark: [["#ffffff", "#fff0a0", "#ffb03a", "#e8501a"], 150, 260, 0.55, 1], coin: [["#fff3b8", "#ffcf4a", "#b8741a"], 95, 300, 0.7, 2], scrap: [["#c4cce0", "#8a94b0", "#565e7c"], 110, 330, 0.7, 2], dust: [["#e8dcc0", "#b0a088", "#6a5f5a"], 45, 20, 0.5, 2], glow: [["#ffffff", "#c8fff0", "#7af0c8", "#2a9a80"], 80, -40, 0.8, 1] }, [col, sp, g, life, s] = looks[kind];
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.35 + Math.random() * 0.75); o.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - sp * 0.45, g, life: life * (0.6 + Math.random() * 0.6), age: 0, col, s: s + (Math.random() > 0.7 ? 1 : 0), floor: 1e9 }); }
  run();
}
function run() {
  const o = open; if (!o || o.live) return; o.live = true; let last = performance.now();
  const step = (now: number) => {
    if (open !== o || !o.root.isConnected) { o.live = false; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; const x = o.fx.getContext("2d")!; x.clearRect(0, 0, o.fx.width, o.fx.height);
    o.bits = o.bits.filter((b) => (b.age += dt) < b.life); for (const b of o.bits) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; x.fillStyle = b.col[Math.min(b.col.length - 1, Math.floor((b.age / b.life) * b.col.length))]; x.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
    if (o.bits.length) requestAnimationFrame(step); else o.live = false;
  };
  requestAnimationFrame(step);
}

/** Writes a menu anew without losing the place: lists keep their scroll, the focus stays on the same thing or on its neighbour. */
export function keep(write: () => void) {
  const root = document.getElementById("overlay")!, cur = root.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null, scrolls = Array.from(root.querySelectorAll<HTMLElement>("[data-scroll]")).map((e) => [e.dataset.scroll!, e.scrollTop, e.scrollLeft] as const), rootTop = root.scrollTop;
  const attr = cur && Array.from(cur.attributes).find((a) => a.name.startsWith("data-") && a.name !== "data-dress" && a.name !== "data-pad"), sel = cur?.id ? `#${CSS.escape(cur.id)}` : attr ? `[${attr.name}="${CSS.escape(attr.value)}"]` : "", kin = attr ? Array.from(root.querySelectorAll<HTMLElement>(`[${attr.name}]`)).indexOf(cur!) : -1;
  write();
  for (const [k, y, x] of scrolls) { const e = root.querySelector<HTMLElement>(`[data-scroll="${k}"]`); if (e) { e.scrollTop = y; e.scrollLeft = x; } } root.scrollTop = rootTop;
  if (!sel) return; let to = root.querySelector<HTMLElement>(sel); if (!to && attr && kin >= 0) { const l = root.querySelectorAll<HTMLElement>(`[${attr.name}]`); to = l[Math.min(kin, l.length - 1)] ?? null; }
  to?.focus({ preventScroll: true });
}
// The arrows walk between the things of a station, as the pad does.
addEventListener("keydown", (e) => {
  const dir = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key] as "up" | undefined; if (!dir || !open?.root.isConnected || (e.target as Element | null)?.closest?.("input, select, textarea")) return;
  e.preventDefault(); stepFocus(focusables(open.root), dir);
});
// A press by key or pad looks like one by hand.
document.addEventListener("click", (e) => { if (e.detail) return; const b = (e.target as Element | null)?.closest?.("button"); if (!b) return; b.classList.add("down"); setTimeout(() => b.classList.remove("down"), 110); }, true);
/** "Not enough": the thing shakes its head. */
export function refuse(e: Element | null) { if (!e) return; e.classList.remove("no"); void (e as HTMLElement).offsetWidth; e.classList.add("no"); }
