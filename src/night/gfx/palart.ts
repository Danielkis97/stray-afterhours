// How the Lost Ones look (rules in game/pals): eight figures from art/figures/pals.py, the pound wagon and its bars from
// art/street/pound.py. Friends carry a light outline and stand on a ring of their colour, so nobody takes them for
// enemies. Drawing only.
import { figure } from "./figatlas";
import { mix, Pix } from "./pixel";
import { ctxText } from "./font";
import { atlasFrame, glowOf } from "./streetatlas";
import { PALS, type PalId } from "../data/pals";
import { LOCK_HITS, PAL_FLIES, type Pal, type Pals, type Wagon } from "../game/pals";
import type { Run } from "../game/run";
import { pen } from "./surface";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
type On = (x: number, y: number, m: number) => boolean;
type List = (y: number, draw: () => void) => void;
type L = { x: number; y: number; r: number; color: string; a?: number; own?: boolean };
export type PalSprite = { frames: HTMLCanvasElement[]; ax: number; ay: number; w: number; h: number; top: number };
const sprites = new Map<PalId, PalSprite>();
const HEART = ["11011", "11111", "11111", "01110", "00100"];

export function palSprite(id: PalId): PalSprite | null {
  const hit = sprites.get(id); if (hit) return hit;
  const f = figure(id, 1); if (!f) return null;
  const rim = mix(PALS[id].color, "#ffffff", 0.25);
  let top = f.h;
  const frames = f.frames.map((p, i) => {
    const q = new Pix(p.w, p.h); q.draw(p, 0, 0); q.outline(rim, false);
    if (!i) for (let y = 0; y < p.h && top === f.h; y++) for (let x = 0; x < p.w; x++) if (p.data[y * p.w + x] >>> 24) { top = y; break; }
    return q.canvas();
  });
  const s = { frames, ax: f.ax, ay: f.ay, w: f.w, h: f.h, top: f.ay - top }; sprites.set(id, s); return s;
}
export function heart(c: Ctx, x: number, y: number, col: string, s = 1) { c.fillStyle = col; HEART.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === "1") c.fillRect(x + i * s, y + j * s, s, s); }); }

/** Which picture, how high above the ground. */
function pose(p: Pal): [number, number] {
  const walk = p.moving ? Math.floor(p.t * 12) % 6 : PAL_FLIES[p.id] ? Math.floor(p.t * 11) % 6 : 0;
  const hop = p.joy > 0 ? Math.abs(Math.sin(p.joy * 11)) * 7 : 0, fly = PAL_FLIES[p.id] ? 15 + Math.sin(p.t * 3) * 2.5 : 0;
  if (p.act < 0) return p.id === "shelly" && p.joy > 0 ? [7, 0] : [walk, hop + fly];
  switch (p.id) {
    case "biscuit": return p.act < 0.28 ? [p.act < 0.14 ? 6 : 7, 0] : [Math.floor(p.act * 14) % 2 ? 8 : 9, 0];
    case "thimble": return [6 + (Math.floor(p.act * 18) % 3), Math.abs(Math.sin(p.act * 11)) * 11];
    case "duchess": case "echo": return [6 + Math.min(3, Math.floor(p.act / 0.2)), fly];
    case "pip": return [p.act > 0.35 && p.act < 0.8 ? 7 + (Math.floor(p.act * 12) % 2) : Math.floor(p.t * 16) % 6, fly + 6];
    case "gran": return p.moving ? [walk, 0] : [6 + Math.min(2, Math.floor(p.act / 0.24)), 0];
    case "fingers": return p.left === 2 ? [6 + (Math.floor(p.t * 10) % 3), 0] : [walk, 0];
    default: return [walk, hop];
  }
}
export function drawPal(c: Ctx, x: number, y: number, id: PalId, frame: number, face: number, lift = 0) {
  const s = palSprite(id); if (!s) return;
  c.save(); c.translate(x, y - Math.round(lift)); if (face < 0) c.scale(-1, 1); c.drawImage(s.frames[Math.min(frame, s.frames.length - 1)], -s.ax, -s.ay); c.restore();
}

// ---------------------------------------------------------------- in the city
export function palGround(c: Ctx, X: Num, Y: Num, ps: Pals, t: number, on: On) {
  for (const p of ps.crew) {
    if (!on(p.x, p.y, 40)) continue;
    const x = X(p.x), y = Y(p.y); c.globalAlpha = 0.34; c.fillStyle = "#05040c"; c.beginPath(); c.ellipse(x, y, 10, 4, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 0.5; c.strokeStyle = PALS[p.id].color; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, 12, 5, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  }
  const w = ps.wagon;
  if (!w || w.open || !on(w.x, w.y, 90)) return;
  for (let i = 0; i < 44; i++) { // the ring to dash into
    if ((i + Math.floor(t * 9)) % 6 > 2) continue;
    const a = (i / 44) * Math.PI * 2; c.fillStyle = "#ffcf4a"; c.fillRect(Math.round(X(w.x) + Math.cos(a) * 42) - 1, Math.round(Y(w.y + 2) + Math.sin(a) * 24) - 1, 2, 2);
  }
}
export function palObjects(list: List, c: Ctx, X: Num, Y: Num, ps: Pals, t: number, on: On, shine: (img: HTMLCanvasElement, x: number, y: number) => void) {
  for (const p of ps.crew) if (on(p.x, p.y, 60)) list(p.y, () => { const [f, lift] = pose(p); drawPal(c, X(p.x), Y(p.y), p.id, f, p.face, lift); });
  const w = ps.wagon; if (w && on(w.x, w.y, 110)) list(w.y + 6, () => drawWagon(c, X(w.x), Y(w.y), w, t, shine));
}
function drawWagon(c: Ctx, x: number, y: number, w: Wagon, t: number, shine: (img: HTMLCanvasElement, x: number, y: number) => void) {
  const s = atlasFrame("m_pound", w.open ? 1 : 0), jolt = w.hot < 0.35 ? Math.round(Math.sin(w.hot * 60) * 3 * (1 - w.hot / 0.35)) : 0;
  if (!s) { c.fillStyle = "#3f6a4a"; c.fillRect(x - 30, y - 40, 58, 38); return; }
  c.drawImage(s.img, x - s.ax + jolt, y - s.ay); const g = glowOf(s.img); if (g && !w.open) shine(g, x - s.ax + jolt, y - s.ay);
  if (w.open) return;
  // Whoever sits inside: pacing, and up at the bars as soon as somebody hits the lock.
  const near = w.hot < 2, dx = near ? 0 : Math.sin(t * 0.9) * 7, p = palSprite(w.pal);
  if (p) { c.save(); c.beginPath(); c.rect(x - 26 + jolt, y - 34, 50, 26); c.clip(); drawPal(c, x + jolt + Math.round(dx), y - 9 - (near ? Math.round(Math.abs(Math.sin(t * 9)) * 3) : 0), w.pal, near ? 0 : Math.floor(t * 7) % 6, near || Math.cos(t * 0.9) > 0 ? 1 : -1); c.fillStyle = "#0a081455"; c.fillRect(x - 26 + jolt, y - 34, 50, 26); c.restore(); }
  const b = atlasFrame("m_bars", Math.min(2, LOCK_HITS - w.lock)); if (b) c.drawImage(b.img, x - b.ax + jolt, y - b.ay);
}
export function palLights(lights: L[], ps: Pals, t: number) {
  const w = ps.wagon;
  if (w && !w.open) { const on = Math.floor(t * 3) % 2; lights.push({ x: w.x + (on ? 11 : -13), y: w.y - 46, r: 84, color: on ? "#3a8aff" : "#ff3a3a", a: 0.9 }); lights.push({ x: w.x, y: w.y - 14, r: 40, color: "#ffe0a0", a: 0.6, own: true }); }
  for (const p of ps.crew) lights.push({ x: p.x, y: p.y - 8, r: 30, color: mix(PALS[p.id].color, "#ffffff", 0.4), a: 0.5, own: true });
}
/** Above the night: the shell that waits for a hit, hearts, and an arrow at the edge that leads to the wagon. */
export function palGlow(c: Ctx, X: Num, Y: Num, ps: Pals, run: Run, t: number, w: number, h: number) {
  for (const p of ps.crew) {
    const x = X(p.x), y = Y(p.y), s = palSprite(p.id), top = (s?.top ?? 24) + (PAL_FLIES[p.id] ? 16 : 0);
    if (p.id === "shelly" && p.rest <= 0) { // ready: a plate of green light turns around the player
      for (let i = 0; i < 6; i++) { const a = t * 1.6 + (i / 6) * Math.PI * 2, px = Math.round(X(run.px) + Math.cos(a) * 17), py = Math.round(Y(run.py - 13) + Math.sin(a) * 9); c.globalAlpha = Math.sin(a) > 0 ? 0.95 : 0.4; c.fillStyle = "#123a2e"; c.fillRect(px - 3, py - 3, 6, 6); c.fillStyle = "#7affc8"; c.fillRect(px - 2, py - 2, 4, 4); c.fillStyle = "#e6fff4"; c.fillRect(px - 1, py - 2, 2, 1); }
      c.globalAlpha = 1;
    }
    if (p.joy > 0) for (let i = 0; i < 3; i++) { const k = (1.2 - p.joy) * 0.8 - i * 0.12; if (k < 0 || k > 1) continue; c.globalAlpha = 1 - k; heart(c, x - 10 + i * 8, Math.round(y - top - 4 - k * 20), "#16121f", 1); heart(c, x - 11 + i * 8, Math.round(y - top - 5 - k * 20), i === 1 ? "#ffffff" : "#ff6a9a", 1); }
    c.globalAlpha = 1;
  }
  const wg = ps.wagon; if (!wg || wg.open || run.phase !== "play" || run.bossIntro > 0) return;
  const x = X(wg.x), y = Y(wg.y - 24);
  if (x > 26 && y > 26 && x < w - 26 && y < h - 26) {
    if (Math.hypot(run.px - wg.x, run.py - wg.y) < 150) { const b = Math.round(Math.sin(t * 6) * 2), txt = `DASH ${LOCK_HITS - wg.lock}/${LOCK_HITS}`; ctxText(c, txt, x - txt.length * 2 + 1, y - 35 + b, "#16121f"); ctxText(c, txt, x - txt.length * 2, y - 36 + b, "#ffcf4a"); }
    return;
  }
  const cx = w / 2, cy = h / 2, a = Math.atan2(y - cy, x - cx), k = Math.min((cx - 30) / Math.abs(Math.cos(a) || 1e-6), (cy - 34) / Math.abs(Math.sin(a) || 1e-6)), ex = Math.round(cx + Math.cos(a) * k), ey = Math.round(cy + Math.sin(a) * k), pulse = 1 + Math.sin(t * 5) * 0.5;
  c.fillStyle = "#0c0a18"; c.fillRect(ex - 9, ey - 8, 18, 16); c.fillStyle = "#ffcf4a"; c.fillRect(ex - 8, ey - 7, 16, 14); c.fillStyle = "#1a1626"; c.fillRect(ex - 7, ey - 6, 14, 12);
  c.fillStyle = "#ffcf4a"; for (const [px, py, pw, ph] of [[-3, 0, 6, 4], [-5, -3, 2, 3], [-2, -5, 2, 3], [1, -5, 2, 3], [4, -3, 2, 3]]) c.fillRect(ex + px, ey + py, pw, ph);
  c.save(); c.translate(ex + Math.cos(a) * (13 + pulse), ey + Math.sin(a) * (12 + pulse)); c.rotate(a); for (let i = 0; i < 5; i++) c.fillRect(i, -4 + i, 1, 8 - i * 2 + 1); c.restore();
}

// ---------------------------------------------------------------- for the menus
const faces = new Map<string, string>();
/** A picture for the interface; one you have not met stays a shadow. */
export function palPicture(id: PalId, met = true, frame = 0): string {
  const key = `${id}${met}${frame}`, hit = faces.get(key), s = palSprite(id); if (hit || !s) return hit ?? "";
  const c = document.createElement("canvas"); c.width = 56; c.height = 44; const x = pen(c);
  x.drawImage(s.frames[frame], Math.round(28 - s.w / 2), 42 - s.ay - (PAL_FLIES[id] ? 6 : 0));
  if (!met) { x.globalCompositeOperation = "source-in"; x.fillStyle = "#05050c"; x.fillRect(0, 0, 56, 44); }
  const url = c.toDataURL(); faces.set(key, url); return url;
}
/** Share of its rest already over, 0 to 1. */
export const palReady = (p: Pal) => (p.act >= 0 ? 1 : 1 - p.rest / Math.max(0.1, p.full));
