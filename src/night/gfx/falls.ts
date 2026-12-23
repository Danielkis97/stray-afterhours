// The great fall of Blossom Springs: the river comes down three terraces of the mountain (world/wilds FALL). Sheets of water
// made of falling strands, foam where they strike each ledge, spray that drifts with the wind, and on moonlit nights a
// pale bow standing in it. Painted once in eight steps that run into each other; nothing is stretched or blurred.
import { hash2 } from "../core/rng";
import { FALL } from "../world/wilds";
import { vn } from "./noise";
import { Pix } from "./pixel";
import type { Renderer } from "./renderer";

const N = 8, STEP = 9, LOOP = N * STEP, W = Math.round(FALL.w * 32) + 26, TOP = 16, H = FALL.y1 * 16 + 34 - TOP, X0 = FALL.x * 16 - W / 2;
const DEEP = [30, 74, 104], MID = [62, 124, 152], LIGHT = [124, 184, 204], FOAM = [214, 236, 240];
let frames: HTMLCanvasElement[] | null = null;
/** How far the sheet reaches to each side at a height: it leaves the lip narrow and spreads on every ledge. */
const half = (y: number) => { const row = (y + TOP) / 16; let d = 9; for (const s of FALL.steps) { const v = row - s; if (v >= -0.2 && v < d) d = v; } const k = d > 5 ? 0 : 1 - Math.min(1, d / 2.6); return FALL.w * 16 - 9 + k * 5 + (vn(5, y, 9, 71) - 0.5) * 5; };
function paint(f: number) {
  const p = new Pix(W, H), mid = W / 2, put = (x: number, y: number, c: number[], a = 255) => { p.data[y * W + x] = ((a << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y > H - 30) break; const u = x + 0.5 - mid, e = half(y) - Math.abs(u) + (hash2(x, Math.floor(y / 5), 7) - 0.5) * 3; if (e < 0) continue;
    const row = (y + TOP) / 16; let hit = 9; for (const s of FALL.steps) { const v = row - s - 0.1; if (Math.abs(v) < Math.abs(hit)) hit = v; } // tiles from the nearest ledge
    // Strands: every column falls at the same speed, each with its own rhythm of thick and thin.
    const lane = Math.floor(x / 2 + (vn(x, 1, 5, 73) - 0.5) * 2), at = (((y - f * STEP + hash2(lane, 3, 75) * LOOP) % LOOP) + LOOP) % LOOP, s = hash2(lane, Math.floor(at / 12), 77), thin = hash2(x, Math.floor(at / 4), 79), body = vn(x, 9, 11, 81);
    let c = body > 0.6 ? MID : DEEP; if (s > 0.68) c = LIGHT; else if (s > 0.42) c = MID; if (thin > 0.9) c = FOAM; if (s > 0.84 && at % 12 < 7) c = FOAM; if (e < 2) c = hash2(x, Math.floor(at / 3), 83) > 0.5 ? LIGHT : MID;
    if (hit > -0.55 && hit < 0.75) { const boil = hash2(x >> 1, (y >> 1) + ((f * 3) % 8) * 31, 85), near = 1 - Math.abs(hit - 0.1) / 0.65; if (boil < near * 1.1) c = boil < near * 0.55 ? FOAM : LIGHT; } // it breaks on the ledge
    put(x, y, c, e < 1 ? 170 : 236);
  }
  // Where it reaches the basin: a line of boiling heaps that rise and sink, and rings running out from it.
  const base = H - 30;
  for (let q = 0; q < 34; q++) { const a = (q * 0.618) % 1, bx = Math.round(mid + (a - 0.5) * (FALL.w * 32 + 4)), by = base + Math.round(Math.sin(a * Math.PI) * 7 + hash2(q, 1, 91) * 4), r = 2 + Math.round((Math.sin((f / N) * 6.283 + q * 2.1) + 1) * 1.7); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v < r * r + 1) { const X = bx + u, Y = by + v; if (X >= 0 && X < W && Y >= 0 && Y < H) put(X, Y, u + v < -r * 0.5 ? FOAM : u + v < r * 0.7 ? LIGHT : MID, 235); } }
  for (let g = 0; g < 3; g++) { const k = (g + f / N) / 3, rx = W * (0.4 + k * 0.12), ry = 5 + k * 22; for (let a = 0.12; a < Math.PI - 0.12; a += 0.012) { const X = Math.round(mid + Math.cos(a) * rx), Y = Math.round(base + 4 + Math.sin(a) * ry); if (hash2(Math.floor(a * 14), g, 93) < 0.72 - k * 0.5 && X >= 0 && X < W && Y >= 0 && Y < H && !p.data[Y * W + X]) put(X, Y, LIGHT, Math.round(190 * (1 - k))); } }
  return p.canvas();
}

type Drop = { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number };
/** Part of the open world (HubSystem). */
export class Falls {
  private t = 0; private mist: Drop[] = []; private wait = 0;
  readonly x = FALL.x * 16; readonly y = FALL.y1 * 16;
  step(dt: number) {
    this.t += dt; if ((this.wait -= dt) < 0) { this.wait = 0.05; const l = FALL.steps[Math.floor(Math.random() * 3)], low = Math.random() < 0.7; this.mist.push({ x: this.x + (Math.random() - 0.5) * FALL.w * 34, y: low ? this.y + 4 : l * 16 + 6, vx: (Math.random() - 0.5) * 16 + 4, vy: -8 - Math.random() * 12, t: 0, life: 1.6 + Math.random() * 1.8, r: 2 + Math.floor(Math.random() * 4) }); if (this.mist.length > 90) this.mist.shift(); }
    for (const m of this.mist) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vy *= 1 - dt * 0.7; } this.mist = this.mist.filter((m) => m.t < m.life);
  }
  floor(r: Renderer) {
    if (!r.onScreen(this.x, this.y - H / 2, H / 2 + 60)) return; frames ??= Array.from({ length: N }, (_, f) => paint(f)); r.ctx.drawImage(frames[Math.floor(this.t * 13) % N], Math.round(X0 - r.ox), TOP - r.oy);
  }
  lights(r: Renderer, add: (l: { x: number; y: number; r: number; color: string; a?: number }) => void) {
    if (r.onScreen(this.x, this.y - 90, 260)) { add({ x: this.x, y: this.y - 6, r: 130, color: "#7ac0e0", a: 0.26 }); add({ x: this.x, y: this.y - 120, r: 120, color: "#6aa8d8", a: 0.2 }); }
  }
  glow(r: Renderer) {
    if (!r.onScreen(this.x, this.y - 60, 220)) return; const c = r.ctx;
    for (const m of this.mist) { const k = m.t / m.life, R = Math.round(m.r + k * 5), x = Math.round(m.x - r.ox), y = Math.round(m.y - r.oy); c.globalAlpha = 0.17 * (1 - k); c.fillStyle = "#e8fbff"; c.fillRect(x - R, y - R + 1, R * 2, R * 2 - 2); c.fillRect(x - R + 1, y - R, R * 2 - 2, R * 2); }
    // The moonbow: seven thin arcs, only really there when one looks for it.
    const bx = this.x + 26 - r.ox, by = this.y + 22 - r.oy; c.globalCompositeOperation = "lighter"; const a = 0.05 + 0.035 * Math.sin(this.t * 0.5);
    ["#ff8a8a", "#ffc08a", "#fff0a0", "#a0ffb0", "#8ad8ff", "#a0a0ff", "#d8a0ff"].forEach((col, i) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.ellipse(Math.round(bx), Math.round(by), 78 - i * 2, 62 - i * 2, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke(); });
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
}
