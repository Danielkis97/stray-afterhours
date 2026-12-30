// Where the ring of a keeper stands (rules 4). It reads the blocker grid and nothing else, so it does not care how a city
// was laid out: it looks round the player, further and further, until there is a circle with enough floor one can really
// reach on foot. No dice here: the same city and the same place always give the same ring.
import { CELL, Collision } from "../world/collision";
import { MAP_H, MAP_W, TILE, type Prop } from "../world/map";

/** The least floor a keeper's ring may have: that of an open circle of 220. */
export const RING_FLOOR = Math.round(Math.PI * 220 * 220);
/** The kettle (game/late) leaves at least the floor of an open circle of 150. */
export const KETTLE_FLOOR = Math.round(Math.PI * 150 * 150);
const RADII = [300, 280, 260, 240], BODY = 6, GRID = 3; // centres are tried every GRID cells
const GW = (MAP_W * TILE) / CELL, GH = (MAP_H * TILE) / CELL, FLOOR = CELL * CELL;

/** Whether a BODY in the middle of a cell touches something: it reaches into the cell on its left and on its right and into no other. The answer of col.circleBlocked there, for a tenth of the sums. */
const shut = (g: Uint8Array, i: number, j: number) => i < 1 || j < 0 || i >= GW - 1 || j >= GH || ((g[j * GW + i - 1] | g[j * GW + i] | g[j * GW + i + 1]) & 1) !== 0;
/** The cells round somebody who stands on something low (rules 6): there the low things count as floor, and only the collision itself knows which. */
const round = (col: Collision, i: number, j: number) => { const p = col.perched; return p !== null && Math.abs((i + 0.5) * CELL - p.x) <= Collision.REACH && Math.abs((j + 0.5) * CELL - p.y) <= Collision.REACH; };
const body = (col: Collision, i: number, j: number) => col.circleBlocked((i + 0.5) * CELL, (j + 0.5) * CELL, BODY);
/** For every size of ring: how far a row of its floor reaches to either side, and 48 places on its rim. */
const SHAPES = RADII.map((r) => { const R = (r - 10) / CELL, m = Math.floor(R), wide = Int32Array.from({ length: m * 2 + 1 }, (_, k) => Math.floor(Math.sqrt(R * R - (k - m) * (k - m)))); return { r, m, wide, full: wide.reduce((n, w) => n + w * 2 + 1, 0), rim: Float64Array.from({ length: 96 }, (_, i) => { const a = ((i >> 1) / 48) * Math.PI * 2; return (i & 1 ? Math.sin(a) : Math.cos(a)) * (r - 6); }) }; }), WALKED = 24;

/** The floor in px² one can walk to from (fx, fy) without leaving the circle; the rim itself is hot, so it does not count. */
export function walkFloor(col: Collision, x: number, y: number, r: number, fx = x, fy = y, seen?: Set<number>): number {
  const R = r - 10, g = col.grid, cell = (cx: number, cy: number) => !(round(col, cx, cy) ? body(col, cx, cy) : shut(g, cx, cy)) && Math.hypot((cx + 0.5) * CELL - x, (cy + 0.5) * CELL - y) <= R;
  const cx = Math.floor(fx / CELL), cy = Math.floor(fy / CELL); let from = -1;
  for (let k = 0; k <= 6 && from < 0; k++) for (let j = -k; j <= k && from < 0; j++) for (let i = -k; i <= k; i++) if (Math.max(Math.abs(i), Math.abs(j)) === k && cell(cx + i, cy + j)) { from = (cy + j) * GW + cx + i; break; }
  if (from < 0) return 0;
  const been = seen ?? new Set<number>(), q = [from]; been.add(from);
  for (let n = 0; n < q.length; n++) { const c = q[n], x0 = c % GW, y0 = (c - x0) / GW;
    for (let k = 0; k < 4; k++) { const i = x0 + (k === 0 ? 1 : k === 1 ? -1 : 0), j = y0 + (k === 2 ? 1 : k === 3 ? -1 : 0), d = j * GW + i; if (cell(i, j) && !been.has(d)) { been.add(d); q.push(d); } } }
  return q.length * FLOOR;
}

export type RingSpot = { x: number; y: number; r: number; /** where the player stands in it */ px: number; py: number; floor: number };

/** The nearest good ring: much floor, a short way, and an edge that runs over as few houses as can be. */
export function ringSpot(col: Collision, px: number, py: number): RingSpot {
  let best: RingSpot | null = null; const g = col.grid;
  for (const reach of [420, 640, 1000, 1900]) {
    // Every cell round the player: can a body stand there, and can it be walked to from where the player is?
    const half = Math.ceil((reach + 330) / CELL), bx = Math.floor(px / CELL) - half, by = Math.floor(py / CELL) - half, W = half * 2 + 1, open = new Uint8Array(W * W), way = new Uint8Array(W * W);
    for (let j = Math.max(0, -by); j < W && by + j < GH; j++) for (let i = Math.max(0, 1 - bx), k = (by + j) * GW + bx + i, o = j * W + i; i < W && bx + i < GW - 1; i++, k++, o++) if (!((g[k - 1] | g[k] | g[k + 1]) & 1)) open[o] = 1; // as in `shut`
    if (col.perched) { const n = Math.ceil(Collision.REACH / CELL) + 1, ci = Math.floor(col.perched.x / CELL), cj = Math.floor(col.perched.y / CELL); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) if (i >= bx && j >= by && i < bx + W && j < by + W && round(col, i, j)) open[(j - by) * W + i - bx] = body(col, i, j) ? 0 : 1; }
    // (somebody shut up in a yard is let out: the first ground round them that is big enough counts)
    const q = new Int32Array(W * W); let len = 0;
    for (let k = 0; k <= half && len * FLOOR < RING_FLOOR; k++) for (let j = -k; j <= k && len * FLOOR < RING_FLOOR; j++) for (let i = -k; i <= k; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue; const s = (half + j) * W + half + i; if (!open[s] || way[s] || len * FLOOR >= RING_FLOOR) continue;
      for (let n = 0; n < len; n++) way[q[n]] = 2; q[0] = s; len = 1; way[s] = 1;
      for (let n = 0; n < len; n++) { const c = q[n], i = c % W; let d = c - 1; if (i > 0 && open[d] && !way[d]) { way[d] = 1; q[len++] = d; } d = c + 1; if (i < W - 1 && open[d] && !way[d]) { way[d] = 1; q[len++] = d; } d = c - W; if (d >= 0 && open[d] && !way[d]) { way[d] = 1; q[len++] = d; } d = c + W; if (d < W * W && open[d] && !way[d]) { way[d] = 1; q[len++] = d; } }
    }
    for (let c = 0; c < way.length; c++) if (way[c] === 2) way[c] = 0;
    // Sums along every row make the floor of a circle a matter of its rows.
    const sum = new Int32Array((W + 1) * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) sum[j * (W + 1) + i + 1] = sum[j * (W + 1) + i] + way[j * W + i];
    // Only the best 24 are walked, so whatever cannot come among them any more is not measured to the end; from the player
    // outwards, since what is near is mostly better.
    const near = Math.floor(reach / CELL / GRID), list: { x: number; y: number; r: number; s: number }[] = [], top: number[] = [], most = reach < 640 ? 16 : reach < 1000 ? 20 : 48;
    for (let k = 0; k <= near; k++) for (let gy = -k; gy <= k; gy++) for (let gx = -k, on = gy === -k || gy === k ? 1 : k * 2; gx <= k; gx += on) {
      const ci = half + gx * GRID, cj = half + gy * GRID, far = Math.hypot(gx, gy) * GRID * CELL; if (far > reach || !way[cj * W + ci]) continue;
      const x = (bx + ci + 0.5) * CELL, y = (by + cj + 0.5) * CELL; let had = Infinity;
      for (const { r, m, wide, full, rim: edge } of SHAPES) {
        if (top.length === WALKED && Math.min(had, full) * FLOOR / 100 - far * 1.2 < top[WALKED - 1]) continue;
        let n = 0; for (let k = 0, row = (cj - m) * (W + 1) + ci; k <= m * 2; k++, row += W + 1) n += sum[row + wide[k] + 1] - sum[row - wide[k]];
        had = n; if (n * FLOOR < RING_FLOOR) break; // a smaller one has less
        const best = n * FLOOR / 100 - far * 1.2, all = top.length === WALKED ? Math.min(most, (best - top[WALKED - 1]) / 160 + 0.01) : most; let rim = 0;
        for (let i = 0; i < 96 && rim <= all; i += 2) if (col.blocked(x + edge[i], y + edge[i + 1])) rim++; if (rim > all) continue;
        const s = best - rim * 160; list.push({ x, y, r, s }); let i = top.length; if (i < WALKED) top.push(s); else if (s > top[--i]) top[i] = s; else continue; while (i > 0 && top[i - 1] < s) { top[i] = top[i - 1]; top[--i] = s; }
      }
    }
    list.sort((a, b) => b.s - a.s || a.x - b.x || a.y - b.y || b.r - a.r);
    for (const c of list.slice(0, WALKED)) {
      const seen = new Set<number>(), floor = walkFloor(col, c.x, c.y, c.r, c.x, c.y, seen); if (floor < RING_FLOOR) continue;
      // The player comes to the nearest place in it that has a little room to the edge.
      let at = { x: c.x, y: c.y }, d0 = Infinity; for (const k of seen) { const x = ((k % GW) + 0.5) * CELL, y = (Math.floor(k / GW) + 0.5) * CELL; if (Math.hypot(x - c.x, y - c.y) > c.r - 60) continue; const d = Math.hypot(x - px, y - py); if (d < d0) { d0 = d; at = { x, y }; } }
      if (d0 < CELL && Math.hypot(px - c.x, py - c.y) <= c.r - 60 && !col.circleBlocked(px, py, BODY)) at = { x: px, y: py };
      return { x: c.x, y: c.y, r: c.r, px: at.x, py: at.y, floor };
    }
    if (!best) best = { x: px, y: py, r: 240, px, py, floor: walkFloor(col, px, py, 240) };
  }
  return best!;
}

/** The nearest place in a ring where a body has room, at least `edge` away from the rim. */
export function nearFloor(col: Collision, x: number, y: number, a: { x: number; y: number; r: number }, edge = 30, body = 9): { x: number; y: number } | null {
  const ok = (px: number, py: number) => Math.hypot(px - a.x, py - a.y) <= a.r - edge && !col.circleBlocked(px, py, body) && way(a, px, py);
  if (ok(x, y)) return { x, y };
  for (let d = 8; d <= a.r * 2; d += 8) { const n = Math.max(8, Math.round((d * Math.PI * 2) / 14)); for (let i = 0; i < n; i++) { const w = (i / n) * Math.PI * 2, px = x + Math.cos(w) * d, py = y + Math.sin(w) * d; if (ok(px, py)) return { x: px, y: py }; } }
  return null;
}
/** Whether the player can get there: the floor of a ring is worked out once and kept with it. */
function way(a: { x: number; y: number; r: number; floor?: Set<number> }, x: number, y: number) {
  if (!a.floor) return true; const k = (i: number, j: number) => a.floor!.has((Math.floor(y / CELL) + j) * GW + Math.floor(x / CELL) + i);
  return k(0, 0) || k(1, 0) || k(-1, 0) || k(0, 1) || k(0, -1);
}

/**
 * Nobody gets stuck in a ring. Poles, trunks and other thin things stand in it like before, but nobody runs into them; and
 * where bigger things shut a corner off, they are out of the way too. `props` are the things of the map.
 */
const THIN = new Set<string>(["lamp", "tree", "hydrant", "cone", "bollard"]);
export function makeRoom(col: Collision, walls: Collision, props: readonly Prop[], a: { x: number; y: number; r: number; floor?: Set<number> }) {
  const inside = props.filter((p) => (p.r > 0 || p.w && p.h) && (p.hp === undefined || p.hp > 0) && Math.hypot(p.x - a.x, p.y - a.y) < a.r + 24), thin = inside.filter((p) => THIN.has(p.kind)), big = inside.filter((p) => !THIN.has(p.kind));
  // A wall next to a thing stays a wall: only what stands on open ground is given back.
  const lift = (p: Prop) => { col.stamp(p, 0); const w = Math.ceil((p.w ?? p.r * 2) / 2 / CELL) + 1, h = Math.ceil((p.h ?? p.r * 2) / CELL) + 1, x0 = Math.floor(p.x / CELL), y0 = Math.floor(p.y / CELL); for (let j = -h; j <= 1; j++) for (let i = -w; i <= w; i++) { const c = (y0 + j) * GW + x0 + i; if (walls.grid[c]) col.grid[c] = 1; } };
  for (const p of thin) lift(p); for (const p of big) col.stamp(p, 1);
  // What could be walked if nothing but walls stood here, against what can: the difference is a corner somebody could sit in.
  const could = new Set<number>(); walkFloor(walls, a.x, a.y, a.r, a.x, a.y, could);
  for (let round = 0; ; round++) {
    const seen = new Set<number>(); walkFloor(col, a.x, a.y, a.r, a.x, a.y, seen); a.floor = seen; if (round > 3) break; const gone = new Set<Prop>();
    for (const c of could) { if (seen.has(c)) continue; const i = c % GW, x = (i + 0.5) * CELL, y = ((c - i) / GW + 0.5) * CELL; if (col.circleBlocked(x, y, BODY)) continue;
      for (const p of big) if (!gone.has(p) && Math.abs(p.x - x) < (p.w ?? p.r * 2) / 2 + 22 && y > p.y - (p.h ?? p.r * 2) - 22 && y < p.y + 22) gone.add(p); }
    if (!gone.size) break; for (const p of gone) { lift(p); big.splice(big.indexOf(p), 1); } for (const p of big) col.stamp(p, 1);
  }
}
/** How far a kettle may close: to 0.55 of the ring, but never so far that less than the floor of an open 150 is left to walk on. */
export function kettleBy(col: Collision, a: { x: number; y: number; r: number }) {
  let by = Math.min(a.r - 160, a.r * 0.45); while (by > 20 && walkFloor(col, a.x, a.y, a.r - by) < KETTLE_FLOOR) by -= 10; return by;
}
