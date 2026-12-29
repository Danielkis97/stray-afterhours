// The search for the ring of a keeper as it was first written: every sum in full. It says what game/ringspot has to answer;
// tests/tempo.spec.ts holds the two against each other. Frozen: a changed rule changes game/ringspot and this file.
import type { Collision } from "../../src/night/world/collision";
import type { RingSpot } from "../../src/night/game/ringspot";

const RADII = [300, 280, 260, 240], BODY = 6, GRID = 3, RING_FLOOR = Math.round(Math.PI * 220 * 220);
export function plainSpots(CELL: number, GW: number, GH: number) {
const FLOOR = CELL * CELL;
/** The floor in px² one can walk to from (fx, fy) without leaving the circle; the rim itself is hot, so it does not count. */
function walkFloor(col: Collision, x: number, y: number, r: number, fx = x, fy = y, seen?: Set<number>): number {
  const R = r - 10, cell = (cx: number, cy: number) => { const px = (cx + 0.5) * CELL, py = (cy + 0.5) * CELL; return Math.hypot(px - x, py - y) <= R && !col.circleBlocked(px, py, BODY); };
  const cx = Math.floor(fx / CELL), cy = Math.floor(fy / CELL); let from = -1;
  for (let k = 0; k <= 6 && from < 0; k++) for (let j = -k; j <= k && from < 0; j++) for (let i = -k; i <= k; i++) if (Math.max(Math.abs(i), Math.abs(j)) === k && cell(cx + i, cy + j)) { from = (cy + j) * GW + cx + i; break; }
  if (from < 0) return 0;
  const been = seen ?? new Set<number>(), q = [from]; been.add(from);
  for (let n = 0; n < q.length; n++) { const c = q[n], x0 = c % GW, y0 = (c - x0) / GW;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = (y0 + j) * GW + x0 + i; if (x0 + i >= 0 && x0 + i < GW && y0 + j >= 0 && y0 + j < GH && !been.has(d) && cell(x0 + i, y0 + j)) { been.add(d); q.push(d); } } }
  return q.length * FLOOR;
}

/** The nearest good ring: much floor, a short way, and an edge that runs over as few houses as can be. */
function ringSpot(col: Collision, px: number, py: number): RingSpot {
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
return { ringSpot, walkFloor };
}
