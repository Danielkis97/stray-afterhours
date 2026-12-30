import { CHUNK, chunkJob, roughChunk } from "./city";
import { Crew, type Wish } from "./crew";
import { houseMoon, readable } from "./foothold";
import { PANE, type Near } from "./panes";
import { pen, surface } from "./surface";
import { settings } from "../core/settings";
import { PLAIN } from "./tone";
import { Gpu, type Air, type Blows, type GpuLight, type Moon, type Occluder, type Shock } from "./gpu";
import { MAP_H, MAP_W, TILE, type CityMap } from "../world/map";

const CHUNK_PX = CHUNK * TILE;
export const TARGET_HEIGHT = 400;
/** So many game pixels of a night are shown side by side, or a 16:9 picture if that is more. */
const NIGHT_WIDE = 768;
/** How much of the window's width a night takes: all of it, unless the window is much wider than high. An even rest, for two sides alike. */
export function spanOf(W: number, H: number, scale: number, cssHigh: number) { const most = Math.round(Math.max(NIGHT_WIDE, (H / scale) * 16 / 9) * scale); return W / H > 2.2 && cssHigh >= 700 && W > most + 48 * scale ? most + ((W - most) & 1) : W; }
type Picture = HTMLCanvasElement | ImageBitmap;
/** A painted piece of ground. `born`: when it came, if a rough one was shown before it (it fades in over that). */
type Piece = { base: Picture; emit: Picture | null; panes: Int16Array; born: number };
const FADE = 140;
/** So many pieces are kept (1 to 2 MB each); a phone has less to spare. */
const roomFor = () => ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ? 28 : matchMedia("(pointer: coarse)").matches ? 20 : 44;

// Renders the world into a low-resolution buffer and scales it up with
// nearest-neighbour filtering. Lighting is a multiply pass over that buffer.
export class Renderer {
  readonly display: HTMLCanvasElement;
  private dctx: CanvasRenderingContext2D;
  readonly buf = document.createElement("canvas");
  readonly ctx: CanvasRenderingContext2D;
  private light = document.createElement("canvas");
  private lctx: CanvasRenderingContext2D;
  private neon = document.createElement("canvas");
  private nctx = this.neon.getContext("2d")!;
  /** What shines over the night and yet stands behind whoever is inside it: the far half of a ring of fire (middle and reach in the picture). Asked for anew every frame, before `emissive`. */
  private far: HTMLCanvasElement | null = null; private ring: [number, number, number] | null = null;
  behind(x: number, y: number, r: number) { const f = this.far ??= document.createElement("canvas"), c = f.getContext("2d")!; if (f.width !== this.w || f.height !== this.h) { f.width = this.w; f.height = this.h; } else c.clearRect(0, 0, this.w, this.h); this.ring = [x, y, r]; return c; }
  scale = 2;
  w = 640;
  h = 360;
  camX = 0;
  camY = 0;
  shakeX = 0;
  shakeY = 0;
  /** Paints the ground and the water in the background (gfx/crew); `on` is false where that is not to be had. */
  readonly crew = new Crew();
  readonly limit = roomFor();
  private chunks = new Map<number, Piece>();
  private roughs = new Map<number, Uint32Array | HTMLCanvasElement>(); // 32x32 pixels each, kept for the whole map
  private stale = new Set<number>(); // tiles changed: the old picture stands until the new one is there
  private glowCache = new Map<string, HTMLCanvasElement>();
  map: CityMap | null = null;
  /** Light and finish on the graphics card (gfx/gpu); without it the plain multiply light below does the job. */
  /** The blows of this picture (gfx/hits); whoever draws none leaves it empty. */
  blows: Blows | null = null;
  private gpu = new Gpu(new URLSearchParams(location.search).has("gpu"));
  get full() { return this.gpu.ok && settings.light === "full"; }
  /** Ask once before every picture: is the graphics card still busy with the one before? */
  late() { return this.gpu.late(); }
  /** Feet of what stands around, for this frame's shadows; shockwaves that bend the picture (screen pixels). */
  occluders: Occluder[] = [];
  shocks: Shock[] = [];
  grade = PLAIN; // the colours of the night, set anew for every frame that wants others
  lift = 1; // the town is a safe place: a brighter night than the streets
  low = false; // slow device: no shadows from people and things, no bloom

  constructor(display: HTMLCanvasElement) {
    this.display = display;
    this.dctx = display.getContext("2d")!;
    this.ctx = this.buf.getContext("2d")!;
    this.lctx = this.light.getContext("2d")!;
    this.resize();
    addEventListener("resize", () => this.resize());
    // The graphics process died and is back: these three are painted anew every frame, but they forgot their settings
    // (smoothing would be on). Everything else lies in main memory (gfx/surface) or comes from the workers.
    for (const c of [display, this.buf, this.light, this.neon]) c.addEventListener("contextrestored", () => this.resize());
    this.crew.onChunk = (key, base, emit, rough, panes) => this.got(key, base, emit, rough, panes);
  }
  /** How far the ground stands back behind the figures, 0 to 1 (gfx/gpu, MIX). */
  quiet = 1;
  private wide = false;
  setWide(v: boolean) { if (v !== this.wide) { this.wide = v; this.resize(); } }
  /** On a very wide screen a night is not shown further than its enemies stand off when they come: `side` pixels of the page stay free on both sides (gfx/wings). */
  private night = false; side = 0; onSize: () => void = () => {};
  setNight(v: boolean) { if (v !== this.night) { this.night = v; this.resize(); } }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    this.display.width = W;
    this.display.height = H;
    // Half-step scales (2, 2.5, 3, 3.5 ...): owner 26.10. wanted the camera a little further out, and whole steps
    // only allowed 360 or 540 px of view at 1080p. 2.5 shows 432 px; nearest-neighbour keeps the pixels hard.
    this.scale = Math.max(1, Math.round((H / TARGET_HEIGHT) * 2) / 2);
    if (W / this.scale < 300) this.scale = Math.max(1, Math.floor(W / 300));
    // Boss fights on narrow screens: half a step further out so more of the fire ring fits across.
    if (this.wide && W / this.scale < 480) this.scale = Math.max(1, this.scale - 0.5);
    // Never zero: a hidden or minimised window reports no size, and a 0 px light canvas makes drawImage throw
    // (the frame loop died and the game stayed black).
    const X = this.night ? spanOf(W, H, this.scale, innerHeight) : W; this.side = (W - X) / 2 / dpr;
    if (X !== W) this.display.width = X; this.display.style.width = X === W ? "" : `${X / dpr}px`; this.display.style.left = X === W ? "" : `${this.side}px`;
    this.w = Math.max(1, Math.ceil(X / this.scale));
    this.h = Math.max(1, Math.ceil(H / this.scale));
    this.buf.width = this.light.width = this.neon.width = this.w;
    this.buf.height = this.light.height = this.neon.height = this.h;
    this.ctx.imageSmoothingEnabled = false;
    this.dctx.imageSmoothingEnabled = false; this.onSize();
  }
  private lit = true;
  /** The light was changed: the ground of a city carries other shadows then, and is painted anew piece by piece while the old one stays. */
  private relight() {
    this.lit = this.full; houseMoon(this.lit); this.crew.moon(this.lit); this.job = null; if (!this.map || !readable(this.map)) return;
    for (const k of this.chunks.keys()) this.stale.add(k);
  }
  setMap(map: CityMap) {
    if (this.full !== this.lit) this.relight(); this.map = map;
    this.gpu.setMap(map);
    for (const k of [...this.chunks.keys()]) this.forget(k);
    this.roughs.clear(); this.stale.clear(); this.job = null; this.vx = this.vy = 0; this.planAt = 0; this.since = 0;
    if (this.bare) { this.crew.want("chunk", []); this.held = 0; return; }
    this.crew.setMap(map); this.held = performance.now();
  }
  /** A room of the Tower brings its own floor (gfx/dial): no ground to paint. */
  private get bare() { return this.map?.stage === "tower"; }
  /** The lit windows in a stretch of the world, as far as its ground is painted (gfx/panes). */
  windows: Near = (x0, y0, x1, y1, each) => {
    for (let cy = Math.floor(y0 / CHUNK_PX); cy <= Math.floor(y1 / CHUNK_PX); cy++) for (let cx = Math.floor(x0 / CHUNK_PX); cx <= Math.floor(x1 / CHUNK_PX); cx++) {
      const q = this.chunks.get(cy * 1000 + cx)?.panes; if (!q) continue;
      for (let i = 0; i < q.length; i += PANE) if (q[i] >= x0 && q[i] <= x1 && q[i + 1] >= y0 && q[i + 1] <= y1) each({ x: q[i], y: q[i + 1], w: q[i + 2], h: q[i + 3], foot: q[i + 4], rows: q, at: i + 5 });
    }
  };
  /** Windows that are dark in this frame, in the picture: their light is taken out. */
  readonly dark: [number, number, number, number][] = [];
  /** What glows on the ground in this frame (cracks that still burn): whoever stands on it hides it. Full light only. */
  readonly embers: [HTMLCanvasElement, number, number, number][] = [];
  /** What else shines by itself in this frame, laid over the ground's own windows and signs. */
  shine: { img: HTMLCanvasElement; x: number; y: number } | null = null;
  follow(x: number, y: number) {
    this.camX = Math.round(Math.max(0, Math.min(MAP_W * TILE - this.w, x - this.w / 2)));
    this.camY = Math.round(Math.max(0, Math.min(MAP_H * TILE - this.h, y - this.h / 2)));
  }
  get ox() { return this.camX + Math.round(this.shakeX); }
  get oy() { return this.camY + Math.round(this.shakeY); }
  onScreen(x: number, y: number, margin = 64) {
    return x > this.ox - margin && x < this.ox + this.w + margin && y > this.oy - margin && y < this.oy + this.h + margin;
  }
  /** The open world: never a whole piece in one frame there. */
  private get open() { return !!this.map?.baked; }
  /** How many pieces on the screen are not painted yet (rough ones stand in), and since when there are any. */
  holes = 0; private since = 0;
  /** A whole piece at once, in the page: only for a run without the crew, as ever. */
  chunk(cx: number, cy: number) {
    const key = cy * 1000 + cx;
    let c = this.chunks.get(key);
    if (!c && this.map) {
      const it = this.job?.key === key ? this.job.it : chunkJob(this.map, cx, cy);
      if (this.job?.key === key) this.job = null;
      let r = it.next();
      while (!r.done) r = it.next();
      this.keep(key, r.value.base, r.value.emit, r.value.rough, r.value.panes); c = this.chunks.get(key);
    }
    return c;
  }
  private keep(key: number, base: Picture, emit: Picture | null, rough: Uint32Array, panes: Int16Array, born = 0) { this.forget(key); this.chunks.set(key, { base, emit, panes, born }); this.roughs.set(key, rough); }
  private got(key: number, base: Picture, emit: Picture | null, rough: Uint32Array, panes: Int16Array) { this.keep(key, base, emit, rough, panes, !this.held && this.holes && !this.chunks.has(key) && this.dueOf(key) < 1 ? performance.now() : 0); }
  private forget(key: number) {
    const p = this.chunks.get(key); this.stale.delete(key); if (!p) return; this.chunks.delete(key);
    if (p.base instanceof ImageBitmap) p.base.close(); if (p.emit instanceof ImageBitmap) p.emit.close();
  }
  /** Stands in for a piece that is not painted: one colour per tile, drawn soft. */
  private rough(key: number) {
    let r = this.roughs.get(key); if (r instanceof HTMLCanvasElement) return r;
    r ??= roughChunk(this.map!, key % 1000, Math.floor(key / 1000));
    const c = surface(CHUNK, CHUNK), x = pen(c), d = x.createImageData(CHUNK, CHUNK); new Uint32Array(d.data.buffer).set(r); x.putImageData(d, 0, 0); this.roughs.set(key, c); return c;
  }

  // ---- what to paint next. Who paints it: the crew, or (without one) a few milliseconds of every frame.
  private vx = 0; private vy = 0; private wx = 0; private wy = 0; private planAt = 0;
  /** When a stretch of the world is needed: 0 to 1 it is on the screen (0: in the middle), 1 + s it will be in s seconds
   *  at this pace, 10 and more: only if one turns that way. */
  due(x0: number, y0: number, x1: number, y1: number) {
    const l = this.camX - 8, r = this.camX + this.w + 8, t = this.camY - 8, b = this.camY + this.h + 8, gx = Math.max(x0 - r, l - x1, 0), gy = Math.max(y0 - b, t - y1, 0);
    if (!gx && !gy) { const mx = (l + r) / 2, my = (t + b) / 2; return Math.min(0.99, Math.hypot(Math.max(x0 - mx, mx - x1, 0), Math.max(y0 - my, my - y1, 0)) / Math.hypot(this.w, this.h) * 1.9); }
    const u = this.vx, v = this.vy, far = 1e9, m = 40;
    const ix = gx <= m ? 0 : u > 5 && x0 > r ? gx / u : u < -5 && x1 < l ? -gx / u : far, iy = gy <= m ? 0 : v > 5 && y0 > b ? gy / v : v < -5 && y1 < t ? -gy / v : far;
    const ox = u > 5 ? (x1 + m - l) / u : u < -5 ? (x0 - m - r) / u : far, oy = v > 5 ? (y1 + m - t) / v : v < -5 ? (y0 - m - b) / v : far, at = Math.max(ix, iy);
    return at < 4 && at <= Math.min(ox, oy) ? 1 + at : 10 + Math.hypot(gx, gy) / CHUNK_PX;
  }
  private dueOf(key: number) { const x = (key % 1000) * CHUNK_PX, y = Math.floor(key / 1000) * CHUNK_PX; return this.due(x, y, x + CHUNK_PX, y + CHUNK_PX); }
  private list: Wish[] = [];
  private plan() {
    if (this.bare) { this.list.length = 0; return; }
    const now = performance.now(), gone = (now - this.planAt) / 1000; this.planAt = now;
    if (gone > 0.0005) {
      const u = (this.camX - this.wx) / gone, v = (this.camY - this.wy) / gone, still = gone > 0.5 || Math.hypot(u, v) > 1500, k = still ? 1 : 1 - Math.exp(-gone / 0.12);
      this.vx += ((still ? 0 : u) - this.vx) * k; this.vy += ((still ? 0 : v) - this.vy) * k; this.wx = this.camX; this.wy = this.camY;
    }
    // Too many: the one that is needed last goes. A full house takes in only what is clearly more urgent than that.
    let bar = 1e9;
    while (this.chunks.size >= this.limit) {
      let far = -1, fd = -1; for (const k of this.chunks.keys()) { const d = this.dueOf(k); if (d > fd) { fd = d; far = k; } }
      if (this.chunks.size > this.limit && fd >= 1) { this.forget(far); continue; }
      bar = fd - 0.25; break;
    }
    const L = this.list; L.length = 0; const R = CHUNK_PX * 0.6, ax = this.vx * 3.5, ay = this.vy * 3.5;
    const x0 = Math.floor((this.camX - R + Math.min(0, ax)) / CHUNK_PX), x1 = Math.floor((this.camX + this.w + R + Math.max(0, ax)) / CHUNK_PX), y0 = Math.floor((this.camY - R + Math.min(0, ay)) / CHUNK_PX), y1 = Math.floor((this.camY + this.h + R + Math.max(0, ay)) / CHUNK_PX);
    for (let cy = Math.max(0, y0); cy <= y1 && cy * CHUNK < MAP_H; cy++) for (let cx = Math.max(0, x0); cx <= x1 && cx * CHUNK < MAP_W; cx++) {
      const key = cy * 1000 + cx; if (this.chunks.has(key) && !this.stale.has(key)) continue;
      const due = this.dueOf(key); if (due <= 10.6 && (due < bar || this.stale.has(key))) L.push({ key, cx, cy, due });
    }
    if (L.length > 1) L.sort((a, b) => a.due - b.due);
    if (this.crew.on) this.crew.want("chunk", L.slice());
  }
  private job: { key: number; it: ReturnType<typeof chunkJob> } | null = null;
  /** Paints in the page for some milliseconds. `last`: beside the crew, from the other end of what is on the screen. */
  private slices(ms: number, last = false) {
    const t0 = performance.now(), L = this.list;
    while (this.map && L.length && performance.now() - t0 < ms) {
      const mine = this.job && L.find((w) => w.key === this.job!.key);
      if (!mine || (L[0].due < 1 && mine.due >= 1)) {
        let w = L[0]; if (last) { for (const q of L) if (q.due < 1) w = q; if (w.due >= 1) return; }
        this.job = { key: w.key, it: chunkJob(this.map, w.cx, w.cy) };
      }
      const key = this.job!.key, r = this.job!.it.next();
      if (r.done) { this.job = null; L.splice(L.findIndex((w) => w.key === key), 1); this.keep(key, r.value.base, r.value.emit, r.value.rough, r.value.panes, !this.held && this.holes && this.dueOf(key) < 1 ? performance.now() : 0); }
    }
  }
  /** Without the crew: a few milliseconds per frame for what comes next, more while something is missing on the screen.
   *  With it: only if the crew has not filled a hole for a while. */
  warm(_x: number, _y: number, _budget = 2, ms = 5) {
    if (this.crew.on && !(this.since && performance.now() - this.since > 1500)) return;
    this.slices(this.holes ? Math.max(ms, 8) : ms);
  }
  private held = 0; // since when the first picture of a new map waits for its ground; 0: it does not
  /** Ask before every picture, with the camera in place: true as long as the ground of a new map is not there. Then nothing
   *  is drawn and nothing moves. The open world waits a few seconds at most, a run until its first screen is complete. */
  waiting() {
    if (!this.held || !this.map) return false;
    this.plan(); this.slices(10, this.crew.on);
    if (this.list.some((w) => w.due < 1) && performance.now() - this.held < (this.open ? 4000 : 20000)) return true;
    this.held = 0; return false;
  }
  ground() {
    const c = this.ctx, now = performance.now(); this.embers.length = this.dark.length = 0; if (this.full !== this.lit) this.relight();
    this.plan();
    // Whatever happened to the frame before: this one starts by covering all of it, so nothing can pile up.
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.fillStyle = "#0b0c16";
    c.fillRect(0, 0, this.w, this.h);
    if (this.bare) { this.holes = 0; return; }
    const ox = this.ox, oy = this.oy, soft = this.open || this.crew.on; let holes = 0;
    for (let cy = Math.floor(oy / CHUNK_PX); cy <= Math.floor((oy + this.h) / CHUNK_PX); cy++)
      for (let cx = Math.floor(ox / CHUNK_PX); cx <= Math.floor((ox + this.w) / CHUNK_PX); cx++) {
        if (cx < 0 || cy < 0 || cx * CHUNK >= MAP_W || cy * CHUNK >= MAP_H) continue;
        const key = cy * 1000 + cx, ch = this.chunks.get(key) ?? (soft ? undefined : this.chunk(cx, cy)), x = cx * CHUNK_PX - ox, y = cy * CHUNK_PX - oy;
        const k = !ch ? 0 : ch.born ? Math.min(1, (now - ch.born) / FADE) : 1;
        if (k < 1 && this.map) { c.imageSmoothingEnabled = true; c.drawImage(this.rough(key), x, y, CHUNK_PX, CHUNK_PX); c.imageSmoothingEnabled = false; }
        if (!ch) { holes++; continue; }
        if (k < 1) c.globalAlpha = Math.max(0, k); else ch.born = 0;
        c.drawImage(ch.base, x, y); c.globalAlpha = 1;
      }
    if (!holes) this.since = 0; else if (!this.since) this.since = now;
    this.holes = holes;
  }
  // Lit windows, signs and neon painted into the city: added back after the night has darkened the frame, so they
  // glow at their own colour instead of being dimmed like the walls around them.
  // On the graphics card a body in front of a window hides it; the plain light cannot tell.
  emissive(a = 0.7) {
    const full = this.full, c = full ? this.nctx : this.ctx, ox = this.ox, oy = this.oy;
    if (full) c.clearRect(0, 0, this.w, this.h); else { c.globalCompositeOperation = "lighten"; c.globalAlpha = a; }
    for (let cy = Math.floor(oy / CHUNK_PX); cy <= Math.floor((oy + this.h) / CHUNK_PX); cy++)
      for (let cx = Math.floor(ox / CHUNK_PX); cx <= Math.floor((ox + this.w) / CHUNK_PX); cx++) {
        const ch = this.chunks.get(cy * 1000 + cx);
        if (ch?.emit) c.drawImage(ch.emit, cx * CHUNK_PX - ox, cy * CHUNK_PX - oy);
      }
    if (full) for (const [x, y, w, h] of this.dark) c.clearRect(x, y, w, h);
    if (full && this.embers.length) { for (const [img, x, y, a] of this.embers) { c.globalAlpha = a; c.drawImage(img, x, y); } c.globalAlpha = 1; }
    if (this.shine) { c.drawImage(this.shine.img, this.shine.x, this.shine.y); this.shine = null; }
    if (full) { this.gpu.emit(this.ctx, this.neon, a, this.ring && this.far, this.ring); this.ring = null; return; }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  glow(color: string, r: number) {
    const key = `${color}:${r}`;
    let g = this.glowCache.get(key);
    if (!g) {
      g = document.createElement("canvas");
      g.width = g.height = r * 2;
      const c = pen(g);
      const grad = c.createRadialGradient(r, r, 0, r, r, r);
      grad.addColorStop(0, color);
      grad.addColorStop(0.35, color + "aa");
      grad.addColorStop(1, color + "00");
      c.fillStyle = grad;
      c.fillRect(0, 0, r * 2, r * 2);
      this.glowCache.set(key, g);
    }
    return g;
  }
  /** Some tiles changed (a wall came down): only the pieces of ground around them are painted anew. */
  refresh(tx: number, ty: number, w: number, h: number) {
    if (!this.map) return;
    this.gpu.change(this.map); this.job = null; const later = this.crew.on; if (later) this.crew.change();
    for (let cy = Math.floor((ty - 2) / CHUNK); cy <= Math.floor((ty + h + 2) / CHUNK); cy++) for (let cx = Math.floor((tx - 2) / CHUNK); cx <= Math.floor((tx + w + 2) / CHUNK); cx++) { const key = cy * 1000 + cx; this.roughs.delete(key); if (!later) this.forget(key); else if (this.chunks.has(key)) this.stale.add(key); }
  }
  /** Call when the ground is painted and before anything stands on it. */
  under() { if (this.full) this.gpu.under(this.buf); }
  /** Say this before the first mark is laid on the ground. A slow machine has neither water nor mist that could hide one. */
  plain() { if (this.full && !this.low) this.gpu.plain(this.buf); }
  // Multiply darkness over the frame, punched open by coloured lights.
  lighting(ambient: string, lights: GpuLight[], sky?: { moon: Moon | null; air: Air }, more = false) { // more: emissive() comes right after
    if (this.full) {
      const deep = this.map?.stage === "depths", up = this.bare;
      this.gpu.light(this.ctx, this.buf, ambient, lights, this.occluders, this.ox, this.oy, { blows: this.blows, more, roof: up ? 1 : deep ? 0.12 : 0.6, air: deep || up ? 0.055 : 0.03, shadows: !this.low, lift: this.lift, figures: this.grade.figures, quiet: this.quiet, moon: sky?.moon, air2: sky && this.low ? { ...sky.air, film: 0, puddle: 0, fog: 0, count: 0 } : sky?.air }); // a slow machine keeps moon and bell, and does without mirrors and mist
      return;
    }
    const l = this.lctx;
    l.globalCompositeOperation = "source-over";
    l.fillStyle = ambient;
    l.fillRect(0, 0, this.w, this.h);
    l.globalCompositeOperation = "lighter";
    const ox = this.ox, oy = this.oy;
    for (const s of lights) {
      if (s.x + s.r < ox || s.x - s.r > ox + this.w || s.y + s.r < oy || s.y - s.r > oy + this.h) continue;
      l.globalAlpha = s.a ?? 1;
      const r = Math.max(4, Math.round(s.r / 4) * 4);
      l.drawImage(this.glow(s.color, r), Math.round(s.x - ox - r), Math.round(s.y - oy - r));
    }
    l.globalAlpha = 1;
    const c = this.ctx;
    c.globalCompositeOperation = "multiply";
    c.drawImage(this.light, 0, 0);
    c.globalCompositeOperation = "source-over";
  }
  // Additive bloom for bright sources drawn after lighting.
  bloom(lights: { x: number; y: number; r: number; color: string; a?: number }[]) {
    const c = this.ctx, ox = this.ox, oy = this.oy;
    c.globalCompositeOperation = "lighter";
    for (const s of lights) {
      if (!this.onScreen(s.x, s.y, s.r)) continue;
      c.globalAlpha = s.a ?? 0.35;
      const r = Math.max(4, Math.round(s.r / 4) * 4);
      c.drawImage(this.glow(s.color, r), Math.round(s.x - ox - r), Math.round(s.y - oy - r));
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  vignette() {
    const c = this.ctx;
    const g = c.createRadialGradient(this.w / 2, this.h / 2, this.h * 0.35, this.w / 2, this.h / 2, this.h * 0.95);
    g.addColorStop(0, "#00000000");
    g.addColorStop(1, "#05060dcc");
    c.fillStyle = g;
    c.fillRect(0, 0, this.w, this.h);
  }
  present() {
    if (this.full) { this.gpu.present(this.dctx, this.buf, this.scale, this.shocks, this.low ? 0 : 0.55, this.grade); this.grade = PLAIN; return; }
    this.dctx.drawImage(this.buf, 0, 0, this.w * this.scale, this.h * this.scale);
  }
}
