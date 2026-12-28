import { MAP_H, MAP_W, TILE, isSolidTile, type CityMap, type Prop } from "./map";

// Blocker grid at half-tile resolution. Tiles and solid props are rasterised
// once; breakable props clear their cells when destroyed.
export const CELL = 8;
const GW = (MAP_W * TILE) / CELL;
const GH = (MAP_H * TILE) / CELL;
const HARD = Uint8Array.from({ length: 256 }, (_, t) => (isSolidTile(t) ? 1 : 0));

export class Collision {
  readonly grid = new Uint8Array(GW * GH);
  /** Cells that are shut only because a post or a trunk stands there, and where exactly (world/glide.ts). */
  private posts = new Map<number, { x: number; y: number }>();
  post(px: number, py: number) { return this.posts.get(Math.floor(py / CELL) * GW + Math.floor(px / CELL)); }
  thin(px: number, py: number) { return this.posts.has(Math.floor(py / CELL) * GW + Math.floor(px / CELL)); }
  /** A row of posts is a fence and nobody walks round one post of it: for the open world, where they stand in rows. */
  rows(apart = 24) {
    const all = [...this.posts.entries()]; const near = new Map<string, { x: number; y: number }[]>(), at = (x: number, y: number) => `${Math.floor(x / apart)}:${Math.floor(y / apart)}`;
    for (const [, p] of all) { const k = at(p.x, p.y); (near.get(k) ?? near.set(k, []).get(k)!).push(p); }
    for (const [i, p] of all) { let row = false; for (let v = -1; v <= 1 && !row; v++) for (let u = -1; u <= 1 && !row; u++) row = !!near.get(at(p.x + u * apart, p.y + v * apart))?.some((q) => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < apart); if (row) this.posts.delete(i); }
  }
  constructor(map: CityMap) {
    // Every tile is two cells wide and two high: one row is written, the next one is a copy of it.
    const g = this.grid, hard = HARD, t = map.tiles, w = GW; for (let i = 0, k = 0; k < g.length; k += w) { for (const e = k + w; k < e; k += 2, i++) if (hard[t[i]]) g[k] = g[k + 1] = 1; g.copyWithin(k, k - w, k); }
    for (const p of map.props) this.stamp(p, 1);
  }
  private cells(p: Prop, fn: (i: number) => void) {
    let x0: number, y0: number, x1: number, y1: number;
    if (p.w && p.h) { x0 = p.x - p.w / 2; x1 = p.x + p.w / 2; y0 = p.y - p.h; y1 = p.y; }
    else if (p.r > 0) { x0 = p.x - p.r; x1 = p.x + p.r; y0 = p.y - p.r; y1 = p.y + p.r * 0.6; }
    else return;
    for (let y = Math.floor(y0 / CELL); y < Math.ceil(y1 / CELL); y++)
      for (let x = Math.floor(x0 / CELL); x < Math.ceil(x1 / CELL); x++)
        if (x >= 0 && y >= 0 && x < GW && y < GH) fn(y * GW + x);
  }
  stamp(p: Prop, v: 0 | 1) {
    if (p.kind === "lamp" || p.kind === "tree" || p.kind === "hydrant" || (p.r > 0 && p.r <= 5 && p.kind.startsWith("w_"))) {
      // Thin poles and trunks only block a small footprint.
      const x = Math.floor(p.x / CELL), y = Math.floor((p.y - 2) / CELL);
      if (x >= 0 && y >= 0 && x < GW && y < GH) { const i = y * GW + x; if (v && !this.grid[i]) this.posts.set(i, { x: p.x, y: p.y - 2 }); else if (!v) this.posts.delete(i); this.grid[i] = v; }
      return;
    }
    this.cells(p, (i) => { this.grid[i] = v; if (this.posts.size) this.posts.delete(i); });
  }
  // Gates in The Depths: a block of tiles that shuts and opens during a run.
  setTiles(tx: number, ty: number, w: number, h: number, v: 0 | 1) {
    for (let y = ty * 2; y < (ty + h) * 2; y++) for (let x = tx * 2; x < (tx + w) * 2; x++) this.grid[y * GW + x] = v;
  }
  blocked(px: number, py: number) {
    const x = Math.floor(px / CELL), y = Math.floor(py / CELL);
    if (x < 0 || y < 0 || x >= GW || y >= GH) return true;
    return this.grid[y * GW + x] === 1;
  }
  circleBlocked(x: number, y: number, r: number) {
    return this.blocked(x - r, y) || this.blocked(x + r, y) || this.blocked(x, y - r * 0.6) || this.blocked(x, y + r * 0.4)
      || this.blocked(x - r * 0.7, y - r * 0.4) || this.blocked(x + r * 0.7, y - r * 0.4) || this.blocked(x - r * 0.7, y + r * 0.3) || this.blocked(x + r * 0.7, y + r * 0.3);
  }
  // Axis-separated slide so entities glide along walls instead of sticking.
  move(e: { x: number; y: number }, dx: number, dy: number, r: number) {
    let hit = false;
    // Check long dashes, knockbacks and teleports along the way too; testing only the destination
    // lets fast movement skip an entire solid tile.
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (CELL / 2)));
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (sx) {
        if (!this.circleBlocked(e.x + sx, e.y, r)) e.x += sx;
        else hit = true;
      }
      if (sy) {
        if (!this.circleBlocked(e.x, e.y + sy, r)) e.y += sy;
        else hit = true;
      }
    }
    return hit;
  }
  // Line of sight for ranged enemies and lobbed projectiles.
  clearLine(ax: number, ay: number, bx: number, by: number) {
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / CELL);
    for (let i = 1; i < steps; i++) if (this.blocked(ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps)) return false;
    return true;
  }
}
