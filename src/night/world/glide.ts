// How the player walks from rules 4 on: nothing thin holds him up. A trunk, a lamp or a hydrant is as thick as it looks
// and is walked round along its edge; at the corner of a house, a car or a crate he is let past when only a shoulder
// hangs on it. Everybody else walks as before (Collision.move), so nights from before play the same.
import { CELL, type Collision } from "./collision";

/** Half a body and half a trunk, sideways and up and down: feet on the ground are wider than they are deep. */
const A = 7.6, B = 4.6;
/** How far off a corner somebody may hang and still be let past, and how much way has to be lost before that happens. */
const SHOULDER = 16, LOST = 0.35;

/** From rules 6 on nothing low or thin is in his way at all (world/low). */
let over = false;
function solid(c: Collision, px: number, py: number) { return c.blocked(px, py) && !c.thin(px, py) && !(over && c.under(px, py)); }
/** The same body as in Collision.circleBlocked, only that posts do not count. */
function wall(c: Collision, x: number, y: number, r: number) {
  return solid(c, x - r, y) || solid(c, x + r, y) || solid(c, x, y - r * 0.6) || solid(c, x, y + r * 0.4)
    || solid(c, x - r * 0.7, y - r * 0.4) || solid(c, x + r * 0.7, y - r * 0.4) || solid(c, x - r * 0.7, y + r * 0.3) || solid(c, x + r * 0.7, y + r * 0.3);
}
/** The post somebody stands in, if any. */
function postAt(c: Collision, x: number, y: number) {
  if (over) return null;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = c.post(x + i * CELL, y + j * CELL); if (p && ((x - p.x) / A) ** 2 + ((y - p.y) / B) ** 2 < 1) return p; }
  return null;
}

/** `steady`: he is never pushed against the way he wants to go (from rules 5 on; before that he could tremble in a niche). */
export function glide(c: Collision, e: { x: number; y: number }, dx: number, dy: number, r: number, steady = true, free = false) { over = free; try { return go(c, e, dx, dy, r, steady); } finally { over = false; } }
function go(c: Collision, e: { x: number; y: number }, dx: number, dy: number, r: number, steady: boolean) {
  const far = Math.hypot(dx, dy); if (!far) return false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (CELL / 2))), sx = dx / steps, sy = dy / steps, len = far / steps, ux = dx / far, uy = dy / far; let hit = false;
  for (let i = 0; i < steps; i++) {
    const x0 = e.x, y0 = e.y;
    if (sx) { if (!wall(c, e.x + sx, e.y, r)) e.x += sx; else hit = true; }
    if (sy) { if (!wall(c, e.x, e.y + sy, r)) e.y += sy; else hit = true; }
    const p = postAt(c, e.x, e.y); if (p) { hit = true; round(c, e, p, x0, y0, ux, uy, len, r); }
    else if ((e.x - x0) * ux + (e.y - y0) * uy < len * LOST) corner(c, e, x0, y0, ux, uy, len, r, steady);
  }
  return hit;
}
/** Along the edge of a post, on the nearer side on which one comes out again where he wants to go. */
function round(c: Collision, e: { x: number; y: number }, p: { x: number; y: number }, x0: number, y0: number, ux: number, uy: number, len: number, r: number) {
  const a = Math.atan2((y0 - p.y) / B, (x0 - p.x) / A), side = (x0 - p.x) * uy - (y0 - p.y) * ux < 0 ? -1 : 1, out = Math.atan2(uy / B, ux / A);
  const px = (b: number) => p.x + Math.cos(b) * (A + 0.05), py = (b: number) => p.y + Math.sin(b) * (B + 0.05), way = (s: number) => { const t = ((out - a) * s) % (Math.PI * 2); return t < 0 ? t + Math.PI * 2 : t; };
  // Look along the whole bend first: where a car leans on the lamp he goes round the other side at once.
  const clear = (s: number) => { for (let t = 0.1, n = Math.min(way(s) - 0.5, 3.6); t < n; t += 0.1) if (wall(c, px(a + s * t), py(a + s * t), r)) return false; return true; };
  const s = clear(side) || !clear(-side) ? side : -side;
  for (const q of [s, -s]) {
    const v = Math.hypot(Math.sin(a) * A, Math.cos(a) * B) || 1, b = a + (q * len) / v, x = px(b), y = py(b), o = postAt(c, x, y);
    if (!wall(c, x, y, r) && (!o || o === p)) { const d = Math.hypot(x - x0, y - y0), k = d > len ? len / d : 1; e.x = x0 + (x - x0) * k; e.y = y0 + (y - y0) * k; return; } // never faster than he runs
  }
  e.x = x0; e.y = y0;
}
/** A shoulder on a corner: the nearest side on which the way ahead is free, not further than SHOULDER. */
function corner(c: Collision, e: { x: number; y: number }, x0: number, y0: number, ux: number, uy: number, len: number, r: number, steady: boolean) {
  // Along a straight wall he slides by himself; only somebody who walks against one gets a push.
  const px = Math.abs(ux) > Math.abs(uy) ? 0 : 1, py = 1 - px, fx = px ? 0 : Math.sign(ux) * 5, fy = px ? Math.sign(uy) * 5 : 0, along = px * ux + py * uy; let left = !(steady && along > 0.1), right = !(steady && along < -0.1);
  if (!wall(c, x0 + fx, y0 + fy, r)) return;
  for (let k = 1; k <= SHOULDER && (left || right); k++) for (const s of [1, -1]) {
    if (s > 0 ? !right : !left) continue; const x = x0 + px * k * s, y = y0 + py * k * s;
    if (wall(c, x, y, r)) { if (s > 0) right = false; else left = false; continue; }
    if (wall(c, x + fx, y + fy, r)) continue;
    const m = Math.min(len, k), nx = x0 + px * m * s, ny = y0 + py * m * s; if (!wall(c, nx, ny, r) && !postAt(c, nx, ny)) { e.x = nx; e.y = ny; } return;
  }
}
