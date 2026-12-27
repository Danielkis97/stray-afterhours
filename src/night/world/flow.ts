import { MAP_H, MAP_W, TILE, isSolidTile, type CityMap } from "./map";

// Breadth-first distance field from the player across walkable tiles. Ground
// enemies descend it to route around buildings instead of grinding into walls.
const RADIUS = 46;
export class FlowField {
  readonly dist = new Uint16Array(MAP_W * MAP_H);
  private walk = new Uint8Array(MAP_W * MAP_H);
  private queue = new Int32Array(MAP_W * MAP_H);
  ox = 0;
  oy = 0;
  // Enemies search a window around the player; the Undercity uses a larger one for fast travel.
  constructor(map: CityMap, private radius = RADIUS) {
    for (let i = 0; i < map.tiles.length; i++) this.walk[i] = isSolidTile(map.tiles[i]) ? 0 : 1;
    this.dist.fill(65535);
  }
  setTiles(tx: number, ty: number, w: number, h: number, open: boolean) {
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) this.walk[y * MAP_W + x] = open ? 1 : 0;
  }
  update(px: number, py: number) {
    const sx = Math.floor(px / TILE), sy = Math.floor(py / TILE);
    const R = this.radius;
    const x0 = Math.max(0, sx - R), x1 = Math.min(MAP_W - 1, sx + R), y0 = Math.max(0, sy - R), y1 = Math.min(MAP_H - 1, sy + R);
    // Only clear the window we are about to refill.
    for (let y = Math.max(0, this.oy - R - 1); y <= Math.min(MAP_H - 1, this.oy + R + 1); y++)
      this.dist.fill(65535, y * MAP_W + Math.max(0, this.ox - R - 1), y * MAP_W + Math.min(MAP_W, this.ox + R + 2));
    this.ox = sx;
    this.oy = sy;
    if (sx < 0 || sy < 0 || sx >= MAP_W || sy >= MAP_H) return;
    let head = 0, tail = 0;
    const start = sy * MAP_W + sx;
    this.dist[start] = 0;
    this.queue[tail++] = start;
    while (head < tail) {
      const i = this.queue[head++];
      const x = i % MAP_W, y = (i / MAP_W) | 0, d = this.dist[i] + 1;
      if (x > x0 && this.walk[i - 1] && this.dist[i - 1] > d) { this.dist[i - 1] = d; this.queue[tail++] = i - 1; }
      if (x < x1 && this.walk[i + 1] && this.dist[i + 1] > d) { this.dist[i + 1] = d; this.queue[tail++] = i + 1; }
      if (y > y0 && this.walk[i - MAP_W] && this.dist[i - MAP_W] > d) { this.dist[i - MAP_W] = d; this.queue[tail++] = i - MAP_W; }
      if (y < y1 && this.walk[i + MAP_W] && this.dist[i + MAP_W] > d) { this.dist[i + MAP_W] = d; this.queue[tail++] = i + MAP_W; }
    }
  }
  /** Is this tile floor and not wall, gates included? */
  open(px: number, py: number) { const x = Math.floor(px / TILE), y = Math.floor(py / TILE); return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && this.walk[y * MAP_W + x] === 1; }
  at(px: number, py: number) {
    const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return 65535;
    return this.dist[y * MAP_W + x];
  }
  // Direction toward the neighbouring tile with the lowest distance.
  dir(px: number, py: number): { x: number; y: number } | null {
    const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
    if (x < 1 || y < 1 || x >= MAP_W - 1 || y >= MAP_H - 1) return null;
    const here = this.dist[y * MAP_W + x];
    if (here === 65535) return null;
    let best = here, bx = 0, by = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue;
        const n = (y + j) * MAP_W + x + i;
        if (!this.walk[n]) continue;
        // Diagonals only when both orthogonal neighbours are open.
        if (i && j && (!this.walk[y * MAP_W + x + i] || !this.walk[(y + j) * MAP_W + x])) continue;
        const d = this.dist[n] + (i && j ? 0.4 : 0);
        if (d < best) { best = d; bx = i; by = j; }
      }
    if (!bx && !by) return null;
    // Aim at the centre of the next tile for smooth corners.
    const tx = (x + bx + 0.5) * TILE, ty = (y + by + 0.5) * TILE;
    const l = Math.hypot(tx - px, ty - py) || 1;
    return { x: (tx - px) / l, y: (ty - py) / l };
  }
}
