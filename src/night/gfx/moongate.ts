// The Moon Gate of the plaza (model: art/street/moongate.py): what is behind the ring. One looks up into the city of the
// Night Shift: a sky that turns slowly round the moon, three rows of houses with lit windows that shift against each other
// as one walks past, a night train, a cat on the nearest roof. Whoever comes closer wakes it: the runes run round the
// ring, light falls down the steps, leaves and scraps of paper are drawn in. The two stone cats blink now and then.
import { hash2 } from "../core/rng";
import type { Hub, HubSystem } from "../game/hub";
import { vn } from "./noise";
import { Pix } from "./pixel";
import { propSprite } from "./props";
import type { Renderer } from "./renderer";

type RGB = [number, number, number];
const C = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const KZ = 1 / Math.tan((50 * Math.PI) / 180), TAU = Math.PI * 2;
/** The opening: 82 x 86 pixels, the top 108 px above the anchor. */
const W = 82, H = 86, UP = 108, PAD = 12, N = 24, MX = 29, MY = 31;
const SKY = ["#0d0828", "#170c3c", "#241152", "#381868", "#542084", "#7a2c9c", "#a83cae", "#dc58b8"].map(C), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const put = (p: Pix, x: number, y: number, c: RGB, a = 255) => { if (x >= 0 && y >= 0 && x < p.w && y < p.h) p.data[y * p.w + x] = ((a << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; };

/** One step of the turning sky. All waves come round after N steps, so it never jumps. */
function sky(f: number) {
  const p = new Pix(W, H), t = (f / N) * TAU;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x - MX, v = (y - MY) * 1.1, r = Math.hypot(u, v), a = Math.atan2(v, u), l = Math.log(r + 6);
    const s = Math.sin(a * 2 + l * 5.2 - t) * 0.6 + Math.sin(a * 3 - l * 7.4 - t * 2 + 1.3) * 0.3 + (vn(x, y, 6, 911) - 0.5) * 0.9;
    let k = 0.4 + (y / H) * 5.4 + s * 0.95 + Math.max(0, 1 - r / 40) * 1.7; k += (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.8;
    const h = hash2(x, y, 913); let c = SKY[Math.max(0, Math.min(7, Math.floor(k)))];
    if (h > 0.985 && y < 52 && r > 17 && s < 0.35) c = (f + Math.floor(h * 9000)) % N < 17 ? C("#fff4e0") : C("#b89ae0");
    if (r < 14.5) { // the moon, with its seas
      const sea = vn(x, y, 5, 915) * 0.6 + vn(x, y, 9, 917) * 0.5, rim = u + v; c = r > 13.4 ? C("#f2e2c0") : sea > 0.62 ? C("#bc9474") : rim > 9 ? C("#cfac84") : C("#e4caa0");
    } else if (r < 16.6 && ((x + y) & 1)) c = C("#ffd8c8");
    put(p, x, y, c);
  }
  return p.canvas();
}

type Row = { col: RGB; edge: RGB; lit: RGB[]; seed: number; base: number; tall: number; wide: number; share: number };
const ROWS: Row[] = [
  { col: C("#43207a"), edge: C("#6a34a4"), lit: ["#f0a0e0", "#ffc8a0"].map(C), seed: 3, base: 58, tall: 17, wide: 8, share: 0.16 },
  { col: C("#25124e"), edge: C("#48287e"), lit: ["#ffd27a", "#ff8ad0", "#7ae0ff", "#ffb45a"].map(C), seed: 11, base: 69, tall: 22, wide: 11, share: 0.34 },
  { col: C("#0f0826"), edge: C("#2e1a58"), lit: ["#ffcf6a", "#ffe6a8", "#ff9a4a"].map(C), seed: 23, base: 81, tall: 17, wide: 17, share: 0.4 },
];
/** One row of houses; the windows a second time alone, to shine. */
function row(q: Row) {
  const w = W + PAD * 2, p = new Pix(w, H), g = new Pix(w, H);
  for (let x = -4, n = 0; x < w; n++) {
    const bw = q.wide - 3 + Math.floor(hash2(n, q.seed, 921) * 7), top = q.base - Math.floor(hash2(n, q.seed, 923) ** 1.5 * q.tall) - 4, kind = Math.floor(hash2(n, q.seed, 925) * 5);
    for (let y = top; y < H; y++) for (let i = 0; i < bw; i++) put(p, x + i, y, i === 0 || y === top ? q.edge : q.col);
    if (kind === 0) for (let k = 0; k < 6; k++) put(p, x + (bw >> 1), top - 1 - k, q.edge); // a mast with a red light
    if (kind === 0) { put(p, x + (bw >> 1), top - 7, C("#ff5a5a")); put(g, x + (bw >> 1), top - 7, C("#ff5a5a")); }
    if (kind === 1 && bw > 6) for (let k = 0; k < 5; k++) for (let i = 0; i < 5; i++) if (k < 3 || i % 2 === 0) put(p, x + (bw >> 1) - 2 + i, top - 5 + k, k === 0 && (i === 0 || i === 4) ? q.edge : q.col); // a water tank
    if (kind === 2) for (let k = 0; k < bw - 2; k++) for (let j = 0; j < Math.min(k, bw - 3 - k, 5) + 1; j++) put(p, x + 1 + k, top - 1 - j, j === Math.min(k, bw - 3 - k, 5) ? q.edge : q.col); // a gable
    for (let y = top + 3; y < H - 2; y += 4) for (let i = 2; i < bw - 2; i += 3) if (hash2(x + i, y, 927 + q.seed) < q.share) { const c = q.lit[Math.floor(hash2(x + i, y, 929) * q.lit.length)]; for (let j = 0; j < 2; j++) { put(p, x + i, y + j, c); put(g, x + i, y + j, c); if (q.wide > 12) { put(p, x + i + 1, y + j, c); put(g, x + i + 1, y + j, c); } } }
    x += bw + (hash2(n, q.seed, 931) < 0.3 ? 1 : 0);
  }
  return { img: p.canvas(), glow: g.canvas() };
}
/** The cat on the nearest roof, looking at the moon: its tail has three places. */
const CAT = ["..a.a...", ".aaaa...", ".aaaa...", "..aaa...", "..aaaa..", ".aaaaaa.", ".aaaaaa.", ".aaaaaa."], TAILS = [[[7, 7], [8, 7], [9, 6], [10, 5]], [[7, 7], [8, 7], [9, 7], [10, 6]], [[7, 7], [8, 6], [9, 5], [9, 4]]];

type Scrap = { a: number; r: number; h: number; s: number; c: string; k: number };
const SCRAPS = ["#e8dcc0", "#c8703a", "#d8a03a", "#f4b8d0", "#8aa04a", "#f4f0ff"];
/** Part of the open world (HubSystem). */
export class MoonGate implements HubSystem {
  private t = 0; private wake = 0; private pull: Scrap[] = []; private wait = 0; private blink = [3, 5.5];
  private skies: HTMLCanvasElement[] = []; private rows: ReturnType<typeof row>[] = []; private mask: HTMLCanvasElement | null = null;
  private view = document.createElement("canvas"); private shine = document.createElement("canvas");
  private readonly gate; private readonly runes: { x: number; up: number; o: number }[] = [];
  constructor(private hub: Hub) {
    this.gate = hub.stations.find((s) => s.id === "portal")!;
    for (const c of [this.view, this.shine]) { c.width = W; c.height = H; }
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const a = -Math.PI * 0.245 + (k / 8) * Math.PI * 0.775; this.runes.push({ x: s * Math.cos(a) * 41, up: 1.6 + (62 + Math.sin(a) * 51) * KZ, o: k }); }
  }
  /** The hole in the picture of the gate: everything dark that hangs together with its middle. */
  private cut() {
    const p = this.hub.map.props.find((q) => q.kind === "portal"), s = p && propSprite(p); if (!s || s.img.width < 150) return null;
    const d = (s.img as HTMLCanvasElement).getContext("2d")!.getImageData(s.ax - W / 2, s.ay - UP, W, H).data, m = new Pix(W, H), q = [(H >> 1) * W + (W >> 1)], seen = new Uint8Array(W * H);
    while (q.length) { const i = q.pop()!; if (seen[i]) continue; seen[i] = 1; if (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] > 84 || d[i * 4 + 3] < 200) continue; m.data[i] = 0xffffffff; const x = i % W; if (x) q.push(i - 1); if (x < W - 1) q.push(i + 1); if (i >= W) q.push(i - W); if (i < W * (H - 1)) q.push(i + W); }
    return m.canvas();
  }
  private seen(r: Renderer) { return r.onScreen(this.gate.x, this.gate.y - 60, 170); }

  step(dt: number) {
    this.t += dt; const d = Math.hypot(this.hub.x - this.gate.x, (this.hub.y - this.gate.y - 14) * 1.2), to = d < 60 ? 1 : d > 190 ? 0 : 1 - (d - 60) / 130; this.wake += (to - this.wake) * Math.min(1, dt * 2.4);
    this.wait -= dt * (0.25 + this.wake * 1.4); if (this.wait < 0 && d < 500) { this.wait = 0.09; if (this.pull.length < 60) this.pull.push({ a: Math.random() * TAU, r: 70 + Math.random() * 60, h: 4 + Math.random() * 90, s: 0.7 + Math.random() * 0.7, c: SCRAPS[Math.floor(Math.random() * SCRAPS.length)], k: Math.random() * 9 }); }
    for (const s of this.pull) { s.r -= dt * (16 + (130 - s.r) * 0.55) * s.s; s.a += dt * (0.5 + 40 / (s.r + 18)); s.h += (66 - s.h) * dt * 0.9; } this.pull = this.pull.filter((s) => s.r > 3);
    this.blink = this.blink.map((b) => (b - dt < -0.16 ? 2.5 + Math.random() * 6 : b - dt));
  }
  /** What one sees through the ring right now. */
  private paint() {
    if (!this.skies.length) { this.skies = Array.from({ length: N }, (_, f) => sky(f)); this.rows = ROWS.map(row); }
    this.mask ??= this.cut(); if (!this.mask) return false;
    const c = this.view.getContext("2d")!, g = this.shine.getContext("2d")!, side = Math.max(-1, Math.min(1, (this.hub.x - this.gate.x) / 170));
    c.globalCompositeOperation = "source-over"; c.drawImage(this.skies[Math.floor(this.t * (3 + this.wake * 5)) % N], 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H);
    this.rows.forEach((q, i) => {
      const x = -PAD - Math.round(side * [2, 5, 10][i]); c.drawImage(q.img, x, 0); if (i) { g.globalCompositeOperation = "destination-out"; g.drawImage(q.img, x, 0); g.globalCompositeOperation = "source-over"; } g.drawImage(q.glow, x, 0);
      if (i === 1) { // the night train on its bridge
        const y = 74; c.fillStyle = "#1a0d3a"; c.fillRect(0, y + 4, W, 2); for (let k = -1; k < 9; k++) c.fillRect(k * 11 - Math.round(side * 7) + 5, y + 6, 2, H); const at = Math.round(((this.t * 26) % 300) - 60);
        for (let w = 0; w < 4; w++) { c.fillStyle = "#3a1a66"; c.fillRect(at - w * 14, y, 13, 4); for (const l of [c, g]) { l.fillStyle = "#ffe08a"; for (let k = 0; k < 4; k++) l.fillRect(at - w * 14 + 1 + k * 3, y + 1, 2, 1); } }
      }
    });
    const cx = 20 - Math.round(side * 10), cy = 62, tail = TAILS[[0, 1, 0, 2][Math.floor(this.t * 1.1) % 4]]; c.fillStyle = "#0f0826"; c.fillRect(cx - 7, cy + 8, 22, 40); c.fillStyle = "#2e1a58"; c.fillRect(cx - 7, cy + 8, 22, 1); c.fillStyle = "#0b061c"; CAT.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] === "a") c.fillRect(cx + x, cy + y, 1, 1); }); for (const [x, y] of tail) c.fillRect(cx + x, cy + y, 1, 1);
    const star = (this.t % 7) / 0.5; if (star < 1) for (let k = 0; k < 9; k++) { c.fillStyle = k < 2 ? "#ffffff" : k < 5 ? "#ffc8f0" : "#a870d8"; c.fillRect(Math.round(6 + star * 40 - k * 1.5), Math.round(6 + star * 17 - k * 0.7), 1, 1); }
    // The veil: rings of light that run inwards from the rim, faster when somebody stands before it.
    for (const l of [c, g]) for (let k = 0; k < 3; k++) { const q = ((this.t * (0.16 + this.wake * 0.3) + k / 3) % 1), rx = 38 * (1 - q * 0.45), ry = 41 * (1 - q * 0.45), n = 150; l.fillStyle = ["#ff8ae8", "#b48aff", "#7ae8ff"][k]; l.globalAlpha = (1 - q) * (0.25 + this.wake * 0.45); for (let i = 0; i < n; i++) if (hash2(i, k, 941) > 0.25 + q * 0.6) l.fillRect(Math.round(W / 2 + Math.cos((i / n) * TAU + q * 2) * rx), Math.round(42 + Math.sin((i / n) * TAU + q * 2) * ry), 1, 1); l.globalAlpha = 1; }
    for (const l of [c, g]) { l.globalCompositeOperation = "destination-in"; l.drawImage(this.mask, 0, 0); l.globalCompositeOperation = "source-over"; }
    return true;
  }
  /** The light that falls out over the steps: on the ground, under whoever stands there. */
  floor(r: Renderer) {
    if (!this.seen(r)) return; const c = r.ctx, X = Math.round(this.gate.x - r.ox), Y = Math.round(this.gate.y - r.oy); c.globalCompositeOperation = "lighter"; c.fillStyle = "#c88aff";
    for (let k = 0; k < 5; k++) { c.globalAlpha = (0.08 + this.wake * 0.07) * (1 - k / 6); c.beginPath(); c.ellipse(X, Y + 14, 26 + k * 15, 5 + k * 5, 0, 0, Math.PI); c.fill(); }
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    if (!this.seen(r)) return;
    add(this.gate.y + 0.1, () => {
      const c = r.ctx, X = Math.round(this.gate.x - r.ox), Y = Math.round(this.gate.y - r.oy); if (this.paint()) c.drawImage(this.view, X - W / 2, Y - UP);
      c.fillStyle = "#8a82ac"; this.blink.forEach((b, i) => { if (b > 0) return; const s = i ? 1 : -1; for (const q of [-1, 1]) { const u = q * 6.7, v = -16, a = -s * 0.3, x = X + Math.round(s * 61 + u * Math.cos(a) - v * Math.sin(a)), up = 3 + u * Math.sin(a) + v * Math.cos(a) + (8 + 79.2) * KZ; c.fillRect(x - 4, Math.round(Y - up) - 3, 8, 5); } });
    });
  }
  lights(r: Renderer, add: (l: { x: number; y: number; r: number; color: string; a?: number; own?: boolean }) => void) {
    if (!this.seen(r)) return; const g = this.gate, w = this.wake, p = Math.sin(this.t * 2.1) * 6;
    add({ x: g.x, y: g.y - 54, r: 78 + p, color: "#d8c0f4", a: 0.6, own: true }); add({ x: g.x, y: g.y + 10, r: 104 + w * 40 + p, color: "#a86af0", a: 0.42 + w * 0.12 });
    for (const s of [-1, 1]) { add({ x: g.x + s * 60, y: g.y - 50, r: 70, color: "#ffd8a8", a: 0.5 + w * 0.12 }); add({ x: g.x + s * 40, y: g.y + 4, r: 40, color: "#ffb45a", a: 0.5 + Math.sin(this.t * 9 + s) * 0.06 }); }
  }
  glow(r: Renderer) {
    if (!this.seen(r)) return; const c = r.ctx, X = Math.round(this.gate.x - r.ox), Y = Math.round(this.gate.y - r.oy); c.globalCompositeOperation = "lighter";
    if (this.mask) { c.globalAlpha = 0.3; c.drawImage(this.shine, X - W / 2, Y - UP); }
    // Runes: a light that runs up both tails and meets at the moon.
    const head = (this.t * (3 + this.wake * 6)) % 12; for (const q of this.runes) { const d = Math.abs(q.o - head), a = 0.12 + this.wake * 0.2 + Math.max(0, 1 - d / 2.2) * 0.75; c.globalAlpha = Math.min(1, a); c.drawImage(r.glow("#ff7ae8", 10), X + Math.round(q.x) - 10, Y - Math.round(q.up) - 10); }
    c.globalAlpha = 0.04 + Math.max(0, 1 - Math.abs(9.5 - head) / 2.5) * 0.2; c.drawImage(r.glow("#ffe0a0", 34), X - 34, Y - 34 - Math.round(4 + 128 * KZ));
    c.globalCompositeOperation = "source-over";
    for (const s of this.pull) { const x = X + Math.cos(s.a) * s.r, y = Y - s.h * 0.95 + Math.sin(s.a) * s.r * 0.42, k = Math.sin(this.t * 6 + s.k), z = s.r > 26 ? 2 : 1; c.globalAlpha = Math.min(1, (130 - s.r) / 26) * Math.min(1, s.r / 14); c.fillStyle = s.c; c.fillRect(Math.round(x), Math.round(y), k > 0 ? z : 1, k > 0 ? 1 : z); }
    c.globalAlpha = 1;
  }
}
