// The last look at a new city (rules 4): cars, trains, crates and landmarks are in, and somebody walks through all of it. Where a
// thing plugs the only way into a quarter it goes; whatever else stands in the way stays where it is.
import { CELL, Collision } from "./collision";
import { MAP_W, TILE, type CityMap, type Prop } from "./map";

const GW = (MAP_W * TILE) / CELL, N = GW * GW;
/** Takes away what locked somebody in. Landmarks stand where they stand, like houses. A way counts when it is three cells wide: half as much again as whoever walks here. */
export function unplug(map: CityMap) {
  const { props, spawn } = map, mark = (p: Prop) => p.kind.startsWith("m_"), col = new Collision({ tiles: map.tiles, props: props.filter(mark) } as unknown as CityMap), grid = col.grid, bare = grid.slice(); for (const p of props) col.stamp(p, 1);
  // Every wall grown by one cell, so that a single look tells whether somebody can stand there.
  const grow = (g: Uint8Array) => { const w = GW, e = N - w, a = new Uint8Array(N), b = new Uint8Array(N); for (let i = 1; i < N - 1; i++) a[i] = g[i - 1] | g[i] | g[i + 1]; for (let i = w; i < e; i++) b[i] = a[i - w] | a[i] | a[i + w]; b.fill(1, 0, w); b.fill(1, e); return b; };
  const shut = grow(grid), stack = new Int32Array(N), AT = [-1, 1, -GW, GW], flood = (s: number, as: number) => { const b = shut, q = stack, w = GW; let top = 0, h = 0; q[top++] = s; b[s] = as; while (h < top) { const i = q[h++]; if (!b[i - 1]) { b[i - 1] = as; q[top++] = i - 1; } if (!b[i + 1]) { b[i + 1] = as; q[top++] = i + 1; } if (!b[i - w]) { b[i - w] = as; q[top++] = i - w; } if (!b[i + w]) { b[i + w] = as; q[top++] = i + w; } } return top; };
  // The city itself is filled line by line: most of it is wide open, and nobody asks in which order.
  const pour = (s: number, as: number) => { const b = shut, q = stack, w = GW; let top = 0; q[top++] = s; while (top) { let i = q[--top]; if (b[i]) continue; while (!b[i - 1]) i--; let up = 1, down = 1; for (; !b[i]; i++) { b[i] = as; if (b[i - w]) up = 1; else if (up) { q[top++] = i - w; up = 0; } if (b[i + w]) down = 1; else if (down) { q[top++] = i + w; down = 0; } } } };
  let start = Math.floor(spawn.y / CELL) * GW + Math.floor(spawn.x / CELL); while (shut[start]) start++; pour(start, 2);
  let house: Uint8Array | null = null; const gone = new Set<number>();
  for (let s = GW * 20; s < N - GW * 20; s++) {
    if (shut[s]) continue; const n = flood(s, 3); if (n < 16) continue; // a corner behind a car is no quarter
    // The cheapest way back: through things, never through a house. 1 is shut, 2 the city, 3 whatever is not part of it yet.
    house ??= grow(bare); const from = new Map<number, number>(); let now = Array.from(stack.subarray(0, n)), next: number[] = [], end = -1; for (const i of now) from.set(i, -1);
    for (let c = 0; c < 40 && end < 0 && now.length; c++) { for (let h = 0; h < now.length && end < 0; h++) { const i = now[h]; for (const d of AT) { const j = i + d; if (from.has(j) || house[j]) continue; from.set(j, i); if (shut[j] === 2) { end = j; break; } (shut[j] === 1 ? next : now).push(j); } } now = next; next = []; }
    for (let i = end; i >= 0; i = from.get(i)!) for (let y = -GW; y <= GW; y += GW) for (let x = -1; x <= 1; x++) if (grid[i + y + x] && !bare[i + y + x]) gone.add(i + y + x);
    if (end >= 0) for (let h = 0; h < n; h++) shut[stack[h]] = 2;
  }
  if (!gone.size) return; const probe = new Collision({ tiles: new Uint8Array(MAP_W * MAP_W).fill(1), props: [] } as unknown as CityMap);
  const out = props.filter((p) => { if (mark(p)) return false; probe.stamp(p, 1); let hit = false; for (const i of gone) if (probe.grid[i]) { hit = true; break; } probe.stamp(p, 0); return hit; });
  map.props = props.filter((p) => !out.includes(p)); map.lights = map.lights.filter((l) => !out.some((p) => p.light && l.x === p.x && l.y === p.y + p.light.y));
}
