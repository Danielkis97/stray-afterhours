// The plain way to paint rings, bands, lines and shock fronts: every point, wherever it lies. Slow and simple. It says what
// gfx/pixline has to look like; tests/tempo.spec.ts holds the two against each other, pixel for pixel.
// Lines on the pixel grid (owner: "no cheap vector lines"). A canvas stroke is smoothed at its edges; next to drawn
// pixels that reads as a different game. These lay the same path down in whole blocks.
type C = CanvasRenderingContext2D;

/** A path through `pts`, `w` pixels wide. */
export function pixPath(c: C, pts: { x: number; y: number }[], w: number, color: string) {
  const s = Math.max(1, Math.round(w)), h = Math.floor(s / 2), step = Math.max(1, s * 0.6);
  c.fillStyle = color;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 0; k <= n; k++) c.fillRect(Math.round(a.x + (b.x - a.x) * (k / n)) - h, Math.round(a.y + (b.y - a.y) * (k / n)) - h, s, s);
  }
}
/** One straight line that lays every pixel once, so it stays even when it is half see-through. `thin`: it tapers towards its start. */
export function pixLine(c: C, x0: number, y0: number, x1: number, y1: number, w: number, color: string, thin = false) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = x1 - x0, dy = y1 - y0, flat = Math.abs(dx) >= Math.abs(dy), n = Math.max(Math.abs(dx), Math.abs(dy));
  c.fillStyle = color;
  for (let i = 0; i <= n; i++) {
    const k = n ? i / n : 1, s = Math.max(1, Math.round(thin ? w * (0.25 + 0.75 * k) : w)), h = s >> 1, x = Math.round(x0 + dx * k), y = Math.round(y0 + dy * k);
    if (flat) c.fillRect(x, y - h, 1, s); else c.fillRect(x - h, y, s, 1);
  }
}
export function pixEllipse(c: C, cx: number, cy: number, rx: number, ry: number, w: number, color: string) {
  pixArc(c, cx, cy, rx, ry, w, color);
}
/** Part of an ellipse from angle `a` to `b`, every pixel laid once. `dash` = [on, off] in pixels along it, `run` moves the dashes. */
export function pixArc(c: C, cx: number, cy: number, rx: number, ry: number, w: number, color: string, a = 0, b = Math.PI * 2, dash?: [number, number], run = 0) {
  const s = Math.max(1, Math.round(w)), h = Math.floor(s / 2), n = Math.max(4, Math.ceil(Math.abs(b - a) * Math.max(rx, ry) * 1.1)), beat = dash ? dash[0] + dash[1] : 1;
  let lx = NaN, ly = NaN, len = 0; c.fillStyle = color; const way: number[] = [];
  for (let k = 0; k <= n; k++) {
    const t = a + (b - a) * (k / n), x = Math.round(cx + Math.cos(t) * rx), y = Math.round(cy + Math.sin(t) * ry);
    if (x === lx && y === ly) continue;
    // A step round a corner is taken straight across it: a thin line never gets thick where it turns.
    const m = way.length; if (m >= 4 && Math.abs(x - way[m - 4]) === 1 && Math.abs(y - way[m - 3]) === 1) way.length = m - 2;
    lx = x; ly = y; way.push(x, y);
  }
  for (let i = 0; i < way.length; i += 2) { len++; if (dash && (((len + run) % beat) + beat) % beat >= dash[0]) continue; c.fillRect(way[i] - h, way[i + 1] - h, s, s); }
}
/** A filled ellipse with a hard pixel edge. */
export function pixOval(c: C, cx: number, cy: number, rx: number, ry: number, color: string) {
  cx = Math.round(cx); cy = Math.round(cy); const h = Math.max(1, Math.round(ry)); c.fillStyle = color;
  for (let y = -h; y <= h; y++) { const q = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((h + 0.4) * (h + 0.4))))); if (q > 0) c.fillRect(cx - q, cy + y, q * 2 + 1, 1); }
}
/** A flat band between two ellipses, row by row, every pixel once: half see-through it stays one even tone. */
export function pixBand(c: C, cx: number, cy: number, rx: number, ry: number, w: number, color: string) {
  cx = Math.round(cx); cy = Math.round(cy); const h = Math.round(ry), ix = Math.max(0, rx - w), iy = Math.max(0, ry - w * (ry / Math.max(1, rx))); c.fillStyle = color;
  for (let y = -h; y <= h; y++) {
    const o = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.4) * (ry + 0.4))))), i = Math.abs(y) < iy ? Math.round(ix * Math.sqrt(1 - (y * y) / (iy * iy))) : 0;
    if (o <= 0) continue;
    if (i <= 0) c.fillRect(cx - o, cy + y, o * 2 + 1, 1); else { c.fillRect(cx - o, cy + y, o - i, 1); c.fillRect(cx + i + 1, cy + y, o - i, 1); }
  }
}
// How thick a shock front is along its way round: a table of 64 steps, swelling and thinning like a brush.
const SWELL = Array.from({ length: 64 }, (_, i) => 0.5 + 0.3 * Math.sin(i * 0.589) + 0.2 * Math.sin(i * 1.374 + 2) + 0.16 * Math.sin(i * 2.749 + 4));
/**
 * A shock wave seen at an angle: a front that swells and thins like a brush stroke, a bright lip on its outside, and
 * streaks of dust dragged along behind it. `a` 1..0 is its life; it breaks into pieces as it goes.
 */
export function pixShock(c: C, cx: number, cy: number, rx: number, ry: number, w: number, a: number, color: string, turn = 0) {
  cx = Math.round(cx); cy = Math.round(cy); if (rx < 3 || ry < 2) return;
  const lip = Math.max(1, Math.round(w * 0.34)), tail = Math.max(9, Math.round(rx / 9)), front: number[] = [], rim: number[] = [], drag: number[] = [], W = c.canvas.width, H = c.canvas.height;
  // The flat stretches go column by column, the steep ones row by row: runs that never overlap, so the tone stays even.
  const lay = (dx: number, dy: number, flat: boolean, k: number) => {
    const x = cx + dx, y = cy + dy; if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
    const t = Math.atan2(dy / ry, dx / rx), s = SWELL[Math.floor((t / (Math.PI * 2) + 1) * 64 + turn * 9) & 63];
    const q = Math.max(1, Math.round(w * (0.35 + s * 0.9) * (dy < 0 ? 0.75 : 1) * Math.min(1, 0.35 + a)));
    if (flat) { front.push(x, dy < 0 ? y : y - q + 1, 1, q); rim.push(x, dy < 0 ? y - lip : y + 1, 1, lip); }
    else { front.push(dx < 0 ? x : x - q + 1, y, q, 1); rim.push(dx < 0 ? x - lip : x + 1, y, lip, 1); }
    if (k % tail === 0) { const l = 4 + Math.round(s * rx * 0.13), cos = Math.cos(t), sin = Math.sin(t); for (let i = q + 2; i < q + 2 + l; i += i > q + l * 0.6 ? 2 : 1) drag.push(Math.round(x - cos * i), Math.round(y - sin * i * 0.72), 1, 1); }
  };
  const f = Math.hypot(rx, ry), xs = Math.floor((rx * rx) / f), ys = Math.floor(ry * Math.sqrt(1 - ((xs + 1) / rx) ** 2 > 0 ? 1 - ((xs + 1) / rx) ** 2 : 0));
  for (let x = -xs; x <= xs; x++) { const y = Math.round(ry * Math.sqrt(1 - (x / rx) ** 2)); lay(x, y, true, x + xs); lay(x, -y, true, x + xs + (tail >> 1)); }
  for (let y = -ys; y <= ys; y++) { const x = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); lay(x, y, false, y + ys); lay(-x, y, false, y + ys + (tail >> 1)); }
  const paint = (p: number[], col: string, al: number) => { c.globalAlpha = Math.max(0, Math.min(1, al)); c.fillStyle = col; for (let i = 0; i < p.length; i += 4) c.fillRect(p[i], p[i + 1], p[i + 2], p[i + 3]); };
  paint(drag, color, a * 0.6); paint(front, color, a * 1.3); paint(rim, "#ffffff", a * 1.1);
}
/** A filled shape with hard edges, row by row, every pixel once. */
export function pixPoly(c: C, pts: [number, number][], color?: string) {
  if (color) c.fillStyle = color; let a = Infinity, b = -Infinity; for (const q of pts) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }
  a = Math.max(Math.floor(a), -4); b = Math.min(Math.ceil(b), c.canvas.height + 4);
  for (let y = a; y <= b; y++) {
    const xs: number[] = [], m = y + 0.5; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if (p[1] <= m !== q[1] <= m) xs.push(p[0] + ((m - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); }
    xs.sort((i, j) => i - j); for (let i = 0; i + 1 < xs.length; i += 2) { const l = Math.round(xs[i]), r = Math.round(xs[i + 1]); if (r > l) c.fillRect(l, y, r - l, 1); }
  }
}
