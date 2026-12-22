import { CHUNK, chunkJob, type ChunkArt } from "./city";
import { settings } from "../core/settings";
import { Gpu, type GpuLight, type Occluder, type Shock } from "./gpu";
import { MAP_H, MAP_W, TILE, type CityMap } from "../world/map";

const CHUNK_PX = CHUNK * TILE;
export const TARGET_HEIGHT = 400;

// Renders the world into a low-resolution buffer and scales it up with
// nearest-neighbour filtering. Lighting is a multiply pass over that buffer.
export class Renderer {
  readonly display: HTMLCanvasElement;
  private dctx: CanvasRenderingContext2D;
  readonly buf = document.createElement("canvas");
  readonly ctx: CanvasRenderingContext2D;
  private light = document.createElement("canvas");
  private lctx: CanvasRenderingContext2D;
  scale = 2;
  w = 640;
  h = 360;
  camX = 0;
  camY = 0;
  shakeX = 0;
  shakeY = 0;
  private chunks = new Map<number, ChunkArt>();
  private glowCache = new Map<string, HTMLCanvasElement>();
  map: CityMap | null = null;
  /** Light and finish on the graphics card (gfx/gpu); without it the plain multiply light below does the job. */
  private gpu = new Gpu(new URLSearchParams(location.search).has("gpu"));
  get full() { return this.gpu.ok && settings.light === "full"; }
  /** Feet of what stands around, for this frame's shadows; shockwaves that bend the picture (screen pixels). */
  occluders: Occluder[] = [];
  shocks: Shock[] = [];
  lift = 1; // the town is a safe place: a brighter night than the streets
  low = false; // slow device: no shadows from people and things, no bloom

  constructor(display: HTMLCanvasElement) {
    this.display = display;
    this.dctx = display.getContext("2d")!;
    this.ctx = this.buf.getContext("2d")!;
    this.lctx = this.light.getContext("2d")!;
    this.resize();
    addEventListener("resize", () => this.resize());
  }
  private wide = false;
  setWide(v: boolean) { if (v !== this.wide) { this.wide = v; this.resize(); } }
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
    this.w = Math.max(1, Math.ceil(W / this.scale));
    this.h = Math.max(1, Math.ceil(H / this.scale));
    this.buf.width = this.light.width = this.w;
    this.buf.height = this.light.height = this.h;
    this.ctx.imageSmoothingEnabled = false;
    this.dctx.imageSmoothingEnabled = false;
  }
  setMap(map: CityMap) {
    this.map = map;
    this.gpu.setMap(map);
    this.chunks.clear();
    this.job = null;
  }
  follow(x: number, y: number) {
    this.camX = Math.round(Math.max(0, Math.min(MAP_W * TILE - this.w, x - this.w / 2)));
    this.camY = Math.round(Math.max(0, Math.min(MAP_H * TILE - this.h, y - this.h / 2)));
  }
  get ox() { return this.camX + Math.round(this.shakeX); }
  get oy() { return this.camY + Math.round(this.shakeY); }
  onScreen(x: number, y: number, margin = 64) {
    return x > this.ox - margin && x < this.ox + this.w + margin && y > this.oy - margin && y < this.oy + this.h + margin;
  }
  chunk(cx: number, cy: number) {
    const key = cy * 1000 + cx;
    let c = this.chunks.get(key);
    if (!c && this.map) {
      const it = this.job?.key === key ? this.job.it : chunkJob(this.map, cx, cy);
      if (this.job?.key === key) this.job = null;
      let r = it.next();
      while (!r.done) r = it.next();
      c = r.value;
      this.chunks.set(key, c);
    }
    return c;
  }
  // Pre-paint chunks around a point so walking never hitches.
  // A few milliseconds per frame on the nearest chunk not painted yet, so walking never hitches.
  private job: { key: number; it: Generator<void, ChunkArt, void> } | null = null;
  warm(x: number, y: number, budget = 2, ms = 5) {
    void budget;
    if (!this.map) return;
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      if (!this.job) {
        const cx = Math.floor(x / CHUNK_PX), cy = Math.floor(y / CHUNK_PX);
        let next = -1, nx = 0, ny = 0;
        for (let r = 0; r <= 2 && next < 0; r++)
          for (let j = -r; j <= r && next < 0; j++)
            for (let i = -r; i <= r && next < 0; i++) {
              const key = (cy + j) * 1000 + cx + i;
              if (cx + i < 0 || cy + j < 0 || (cx + i) * CHUNK >= MAP_W || (cy + j) * CHUNK >= MAP_H || this.chunks.has(key)) continue;
              next = key; nx = cx + i; ny = cy + j;
            }
        if (next < 0) return;
        this.job = { key: next, it: chunkJob(this.map, nx, ny) };
      }
      const r = this.job.it.next();
      if (r.done) { this.chunks.set(this.job.key, r.value); this.job = null; }
    }
  }
  ground() {
    const c = this.ctx;
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.fillStyle = "#0b0c16";
    c.fillRect(0, 0, this.w, this.h);
    const ox = this.ox, oy = this.oy;
    for (let cy = Math.floor(oy / CHUNK_PX); cy <= Math.floor((oy + this.h) / CHUNK_PX); cy++)
      for (let cx = Math.floor(ox / CHUNK_PX); cx <= Math.floor((ox + this.w) / CHUNK_PX); cx++) {
        if (cx < 0 || cy < 0 || cx * CHUNK >= MAP_W || cy * CHUNK >= MAP_H) continue;
        const ch = this.chunk(cx, cy);
        if (ch) c.drawImage(ch.base, cx * CHUNK_PX - ox, cy * CHUNK_PX - oy);
      }
  }
  // Lit windows, signs and neon painted into the city: added back after the night has darkened the frame, so they
  // glow at their own colour instead of being dimmed like the walls around them.
  emissive(a = 0.7) {
    const c = this.ctx, ox = this.ox, oy = this.oy;
    c.globalCompositeOperation = "lighten";
    c.globalAlpha = a;
    for (let cy = Math.floor(oy / CHUNK_PX); cy <= Math.floor((oy + this.h) / CHUNK_PX); cy++)
      for (let cx = Math.floor(ox / CHUNK_PX); cx <= Math.floor((ox + this.w) / CHUNK_PX); cx++) {
        const ch = this.chunks.get(cy * 1000 + cx);
        if (ch?.emit) c.drawImage(ch.emit, cx * CHUNK_PX - ox, cy * CHUNK_PX - oy);
      }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  glow(color: string, r: number) {
    const key = `${color}:${r}`;
    let g = this.glowCache.get(key);
    if (!g) {
      g = document.createElement("canvas");
      g.width = g.height = r * 2;
      const c = g.getContext("2d")!;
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
    this.gpu.setMap(this.map); this.job = null;
    for (let cy = Math.floor((ty - 2) / CHUNK); cy <= Math.floor((ty + h + 2) / CHUNK); cy++) for (let cx = Math.floor((tx - 2) / CHUNK); cx <= Math.floor((tx + w + 2) / CHUNK); cx++) this.chunks.delete(cy * 1000 + cx);
  }
  /** Call when the ground is painted and before anything stands on it. */
  under() { if (this.full) this.gpu.under(this.buf); }
  // Multiply darkness over the frame, punched open by coloured lights.
  lighting(ambient: string, lights: GpuLight[]) {
    if (this.full) {
      const deep = this.map?.stage === "depths";
      this.gpu.light(this.ctx, this.buf, ambient, lights, this.occluders, this.ox, this.oy, { roof: deep ? 0.12 : 0.6, air: deep ? 0.055 : 0.03, shadows: !this.low, lift: this.lift });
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
    if (this.full) { this.gpu.present(this.dctx, this.buf, this.scale, this.shocks, this.low ? 0 : 0.55); return; }
    this.dctx.drawImage(this.buf, 0, 0, this.w * this.scale, this.h * this.scale);
  }
}
