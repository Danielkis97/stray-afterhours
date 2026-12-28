// Where the ring of a keeper stands (rules 4). It reads the blocker grid and nothing else, so it does not care how a city
// was laid out: it looks round the player, further and further, until there is a circle with enough floor one can really
// reach on foot. No dice here: the same city and the same place always give the same ring.
import { CELL, type Collision } from "../world/collision";
import { MAP_H, MAP_W, TILE, type Prop } from "../world/map";

/** The least floor a keeper's ring may have: that of an open circle of 220. */
export const RING_FLOOR = Math.round(Math.PI * 220 * 220);
/** The kettle (game/late) leaves at least the floor of an open circle of 150. */
export const KETTLE_FLOOR = Math.round(Math.PI * 150 * 150);
const RADII = [300, 280, 260, 240], BODY = 6, GRID = 3; // centres are tried every GRID cells
const GW = (MAP_W * TILE) / CELL, GH = (MAP_H * TILE) / CELL, FLOOR = CELL * CELL;

/** The floor in px² one can walk to from (fx, fy) without leaving the circle; the rim itself is hot, so it does not count. */
export function walkFloor(col: Collision, x: number, y: number, r: number, fx = x, fy = y, seen?: Set<number>): number {
  const R = r - 10, cell = (cx: number, cy: number) => { const px = (cx + 0.5) * CELL, py = (cy + 0.5) * CELL; return Math.hypot(px - x, py - y) <= R && !col.circleBlocked(px, py, BODY); };
  const cx = Math.floor(fx / CELL), cy = Math.floor(fy / CELL); let from = -1;
  for (let k = 0; k <= 6 && from < 0; k++) for (let j = -k; j <= k && from < 0; j++) for (let i = -k; i <= k; i++) if (Math.max(Math.abs(i), Math.abs(j)) === k && cell(cx + i, cy + j)) { from = (cy + j) * GW + cx + i; break; }
  if (from < 0) return 0;
  const been = seen ?? new Set<number>(), q = [from]; been.add(from);
  for (let n = 0; n < q.length; n++) { const c = q[n], x0 = c % GW, y0 = (c - x0) / GW;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = (y0 + j) * GW + x0 + i; if (x0 + i >= 0 && x0 + i < GW && y0 + j >= 0 && y0 + j < GH && !been.has(d) && cell(x0 + i, y0 + j)) { been.add(d); q.push(d); } } }
  return q.length * FLOOR;
}

export type RingSpot = { x: number; y: number; r: number; /** where the player stands in it */ px: number; py: number; floor: number };

/** The nearest good ring: much floor, a short way, and an edge that runs over as few houses as can be. */
export function ringSpot(col: Collision, px: number, py: number): RingSpot {
  let best: RingSpot | null = null;
  for (const reach of [420, 640, 1000, 1900]) {
    // Every cell round the player: can a body stand there, and can it be walked to from where the player is?
    const half = Math.ceil((reach + 330) / CELL), bx = Math.floor(px / CELL) - half, by = Math.floor(py / CELL) - half, W = half * 2 + 1, open = new Uint8Array(W * W), way = new Uint8Array(W * W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) open[j * W + i] = col.circleBlocked((bx + i + 0.5) * CELL, (by + j + 0.5) * CELL, BODY) ? 0 : 1;
    // (somebody shut up in a yard is let out: the first ground round them that is big enough counts)
    let q: number[] = [];
    for (let k = 0; k <= half && q.length * FLOOR < RING_FLOOR; k++) for (let j = -k; j <= k && q.length * FLOOR < RING_FLOOR; j++) for (let i = -k; i <= k; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue; const s = (half + j) * W + half + i; if (!open[s] || way[s] || q.length * FLOOR >= RING_FLOOR) continue;
      for (const c of q) way[c] = 2; q = [s]; way[s] = 1;
      for (let n = 0; n < q.length; n++) { const c = q[n], i = c % W; for (const d of [i > 0 ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) if (d >= 0 && d < W * W && open[d] && !way[d]) { way[d] = 1; q.push(d); } }
    }
    for (let c = 0; c < way.length; c++) if (way[c] === 2) way[c] = 0;
    // Sums along every row make the floor of a circle a matter of its rows.
    const sum = new Int32Array((W + 1) * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) sum[j * (W + 1) + i + 1] = sum[j * (W + 1) + i] + way[j * W + i];
    const near = Math.floor(reach / CELL / GRID), list: { x: number; y: number; r: number; s: number }[] = [];
    for (let gy = -near; gy <= near; gy++) for (let gx = -near; gx <= near; gx++) {
      const ci = half + gx * GRID, cj = half + gy * GRID, far = Math.hypot(gx, gy) * GRID * CELL; if (far > reach || !way[cj * W + ci]) continue;
      const x = (bx + ci + 0.5) * CELL, y = (by + cj + 0.5) * CELL;
      for (const r of RADII) {
        const R = (r - 10) / CELL; let n = 0; for (let j = -Math.floor(R); j <= R; j++) { const w = Math.floor(Math.sqrt(R * R - j * j)), row = (cj + j) * (W + 1); n += sum[row + ci + w + 1] - sum[row + ci - w]; }
        if (n * FLOOR < RING_FLOOR) break; // a smaller one has less
        let rim = 0; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; if (col.blocked(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6))) rim++; } if (rim > (reach < 640 ? 16 : reach < 1000 ? 20 : 48)) continue;
        list.push({ x, y, r, s: n * FLOOR / 100 - far * 1.2 - rim * 160 });
      }
    }
    list.sort((a, b) => b.s - a.s || a.x - b.x || a.y - b.y || b.r - a.r);
    for (const c of list.slice(0, 24)) {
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
