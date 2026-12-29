// Lines on the pixel grid (owner: "no cheap vector lines"). A canvas stroke is smoothed at its edges; next to drawn
// pixels that reads as a different game. These lay the same path down in whole blocks.
type C = CanvasRenderingContext2D;

// Most of a big ring lies outside the picture. What nobody sees is left out, and what runs straight is laid in one piece:
// the same pixels as block by block, for a fraction of the calls. On a turned or scaled canvas everything stays as it was.
let L = 0, T = 0, R = 0, B = 0; // the canvas as the painter counts it
function straight(c: C) {
  const m = c.getTransform(); if (m.a !== 1 || m.d !== 1 || m.b || m.c || m.e % 1 || m.f % 1) { L = T = -1e9; R = B = 1e9; return false; }
  L = -m.e; T = -m.f; R = L + c.canvas.width; B = T + c.canvas.height; return true;
}
/** Laid twice it still is the same colour: only then may blocks that overlap become one. */
const solid = (c: C, color: string) => color.length === 7 && c.globalAlpha === 1 && c.globalCompositeOperation === "source-over";

/** A path through `pts`, `w` pixels wide. */
export function pixPath(c: C, pts: { x: number; y: number }[], w: number, color: string) {
  const s = Math.max(1, Math.round(w)), h = Math.floor(s / 2), step = Math.max(1, s * 0.6), one = straight(c) && solid(c, color);
  c.fillStyle = color; let px = NaN, py = NaN, pw = 0, ph = 0; // the piece that is still growing
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a.x + (b.x - a.x) * (k / n)) - h, y = Math.round(a.y + (b.y - a.y) * (k / n)) - h; if (x >= R || y >= B || x + s <= L || y + s <= T) continue;
      if (!one) { c.fillRect(x, y, s, s); continue; }
      if (y === py && ph === s && x >= px - s && x <= px + pw) { const e = Math.max(px + pw, x + s); px = Math.min(px, x); pw = e - px; }
      else if (x === px && pw === s && y >= py - s && y <= py + ph) { const e = Math.max(py + ph, y + s); py = Math.min(py, y); ph = e - py; }
      else { if (pw) c.fillRect(px, py, pw, ph); px = x; py = y; pw = ph = s; }
    }
  }
  if (pw) c.fillRect(px, py, pw, ph);
}
/** One straight line that lays every pixel once, so it stays even when it is half see-through. `thin`: it tapers towards its start. */
export function pixLine(c: C, x0: number, y0: number, x1: number, y1: number, w: number, color: string, thin = false) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = x1 - x0, dy = y1 - y0, flat = Math.abs(dx) >= Math.abs(dy), n = Math.max(Math.abs(dx), Math.abs(dy)), one = straight(c);
  c.fillStyle = color; let at = 0, len = 0, side = 0, thick = 0; // a step of the line: where it begins, how long it is by now
  const put = () => { if (len) { if (flat) c.fillRect(at, side, len, thick); else c.fillRect(side, at, thick, len); } len = 0; };
  for (let i = 0; i <= n; i++) {
    const k = n ? i / n : 1, s = Math.max(1, Math.round(thin ? w * (0.25 + 0.75 * k) : w)), h = s >> 1, x = Math.round(x0 + dx * k), y = Math.round(y0 + dy * k);
    if (flat ? x < L || x >= R || y - h >= B || y - h + s <= T : y < T || y >= B || x - h >= R || x - h + s <= L) continue;
    const a = flat ? x : y, o = (flat ? y : x) - h;
    if (one && len && o === side && s === thick && (a === at + len || a === at - 1)) { if (a < at) at = a; len++; } else { put(); at = a; side = o; thick = s; len = 1; }
  }
  put();
}
export function pixEllipse(c: C, cx: number, cy: number, rx: number, ry: number, w: number, color: string) {
  pixArc(c, cx, cy, rx, ry, w, color);
}
/** The way along an ellipse as straight pieces of single pixels, seen from its middle: x, y, step in x, step in y, how many,
 *  and how many came before. The last ones are kept: a ring mostly stays as it is while the view moves. */
type Way = { rx: number; ry: number; a: number; b: number; d: Int32Array; n: number; used: number; edgy: boolean };
const ways: Way[] = []; let clock = 0, trail = new Int32Array(8192);
const own: Way = { rx: NaN, ry: 0, a: 0, b: 0, d: new Int32Array(0), n: 0, used: 0, edgy: false }; // for what cannot be kept
function trace(q: Way, cx: number, cy: number, rx: number, ry: number, a: number, b: number) {
  const n = Math.max(4, Math.ceil(Math.abs(b - a) * Math.max(rx, ry) * 1.1)); if (trail.length < n * 2 + 2) trail = new Int32Array(n * 3);
  let lx = NaN, ly = NaN, m = 0, edgy = false; const p = trail;
  for (let k = 0; k <= n; k++) {
    const t = a + (b - a) * (k / n), u = cx + Math.cos(t) * rx, v = cy + Math.sin(t) * ry, x = Math.round(u), y = Math.round(v);
    if (Math.abs(u - x) > 0.499999999 || Math.abs(v - y) > 0.499999999) edgy = true; // half way between two pixels: which one it is depends on where the middle lies
    if (x === lx && y === ly) continue;
    // A step round a corner is taken straight across it: a thin line never gets thick where it turns.
    if (m >= 4 && Math.abs(x - p[m - 4]) === 1 && Math.abs(y - p[m - 3]) === 1) m -= 2;
    lx = x; ly = y; p[m++] = x; p[m++] = y;
  }
  if (q.d.length < m * 3) q.d = new Int32Array(m * 3 + 96); const d = q.d; let o = 0;
  for (let i = 0; i < m;) {
    const x = p[i], y = p[i + 1]; let sx = 0, sy = 0, j = i + 2;
    if (j < m) { const ux = p[j] - x, uy = p[j + 1] - y; if (Math.abs(ux) + Math.abs(uy) === 1) { sx = ux; sy = uy; j += 2; while (j < m && p[j] - p[j - 2] === sx && p[j + 1] - p[j - 1] === sy) j += 2; } }
    d[o] = x; d[o + 1] = y; d[o + 2] = sx; d[o + 3] = sy; d[o + 4] = (j - i) >> 1; d[o + 5] = i >> 1; o += 6; i = j;
  }
  q.rx = rx; q.ry = ry; q.a = a; q.b = b; q.n = o; q.edgy = edgy; return q;
}
function wayOf(rx: number, ry: number, a: number, b: number) {
  let old = 0; clock++;
  for (let i = 0; i < ways.length; i++) { const q = ways[i]; if (q.rx === rx && q.ry === ry && q.a === a && q.b === b) { q.used = clock; return q; } if (q.used < ways[old].used) old = i; }
  if (ways.length < 40) { old = ways.length; ways.push({ ...own, d: new Int32Array(0) }); }
  const q = trace(ways[old], 0, 0, rx, ry, a, b); q.used = clock; return q;
}
/** Part of an ellipse from angle `a` to `b`, every pixel laid once. `dash` = [on, off] in pixels along it, `run` moves the dashes. */
export function pixArc(c: C, cx: number, cy: number, rx: number, ry: number, w: number, color: string, a = 0, b = Math.PI * 2, dash?: [number, number], run = 0) {
  const s = Math.max(1, Math.round(w)), h = Math.floor(s / 2), plain = straight(c), one = plain && (s === 1 || solid(c, color)); c.fillStyle = color;
  let q = own, ox = 0, oy = 0; if (cx % 1 || cy % 1 || (q = wayOf(rx, ry, a, b)).edgy) q = trace(own, cx, cy, rx, ry, a, b); else { ox = cx; oy = cy; }
  const d = q.d, x0 = L + h - s + 1, x1 = R + h - 1, y0 = T + h - s + 1, y1 = B + h - 1, on = dash ? dash[0] : 0, beat = dash ? dash[0] + dash[1] : 1;
  const put = (x: number, y: number, sx: number, sy: number, i: number, j: number) => {
    if (!one) { for (; i <= j; i++) c.fillRect(x + sx * i - h, y + sy * i - h, s, s); return; }
    const n = j - i; c.fillRect((sx < 0 ? x - j : x + sx * i) - h, (sy < 0 ? y - j : y + sy * i) - h, sx ? n + s : s, sy ? n + s : s);
  };
  for (let o = 0; o < q.n; o += 6) {
    const x = ox + d[o], y = oy + d[o + 1], sx = d[o + 2], sy = d[o + 3]; let i = 0, j = d[o + 4] - 1;
    if (sx > 0) { i = Math.max(i, x0 - x); j = Math.min(j, x1 - x); } else if (sx < 0) { i = Math.max(i, x - x1); j = Math.min(j, x - x0); } else if (x < x0 || x > x1) continue;
    if (sy > 0) { i = Math.max(i, y0 - y); j = Math.min(j, y1 - y); } else if (sy < 0) { i = Math.max(i, y - y1); j = Math.min(j, y - y0); } else if (y < y0 || y > y1) continue;
    if (i > j) continue; if (!dash) { put(x, y, sx, sy, i, j); continue; }
    // Where in the dash a pixel lies is counted on, and worked out anew wherever a dash or a gap could begin.
    const at = d[o + 5] + 1, of = (k: number) => (((at + k + run) % beat) + beat) % beat; let p = of(i), from = p < on ? i : -1;
    for (let k = i + 1; k <= j; k++) { p += 1; if (p >= beat - 1e-6 || (p > on - 1e-6 && p < on + 1e-6)) p = of(k); if (p < on) { if (from < 0) from = k; } else if (from >= 0) { put(x, y, sx, sy, from, k - 1); from = -1; } }
    if (from >= 0) put(x, y, sx, sy, from, j);
  }
}
/** A filled ellipse with a hard pixel edge. */
export function pixOval(c: C, cx: number, cy: number, rx: number, ry: number, color: string) {
  cx = Math.round(cx); cy = Math.round(cy); const h = Math.max(1, Math.round(ry)); c.fillStyle = color; straight(c); if (cx - rx > R || cx + rx + 1 < L) return;
  for (let y = Math.max(-h, T - cy), e = Math.min(h, B - 1 - cy); y <= e; y++) { const q = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((h + 0.4) * (h + 0.4))))); if (q > 0) c.fillRect(cx - q, cy + y, q * 2 + 1, 1); }
}
/** A flat band between two ellipses, row by row, every pixel once: half see-through it stays one even tone. */
export function pixBand(c: C, cx: number, cy: number, rx: number, ry: number, w: number, color: string) {
  cx = Math.round(cx); cy = Math.round(cy); const h = Math.round(ry), ix = Math.max(0, rx - w), iy = Math.max(0, ry - w * (ry / Math.max(1, rx))); c.fillStyle = color; straight(c);
  for (let y = Math.max(-h, T - cy), e = Math.min(h, B - 1 - cy); y <= e; y++) {
    const o = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.4) * (ry + 0.4))))), i = Math.abs(y) < iy ? Math.round(ix * Math.sqrt(1 - (y * y) / (iy * iy))) : 0;
    if (o <= 0) continue;
    if (i <= 0) c.fillRect(cx - o, cy + y, o * 2 + 1, 1); else if (o > i) { if (cx - i > L && cx - o < R) c.fillRect(cx - o, cy + y, o - i, 1); if (cx + i + 1 < R && cx + o + 1 > L) c.fillRect(cx + i + 1, cy + y, o - i, 1); }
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
  const lip = Math.max(1, Math.round(w * 0.34)), tail = Math.max(9, Math.round(rx / 9)), W = c.canvas.width, H = c.canvas.height, one = straight(c); front.length = rim.length = drag.length = 0;
  // A piece that goes on where the last one on the same side ended (`i` is where that one lies in its list) becomes part of it.
  const lay = (p: number[], i: number, x: number, y: number, w: number, h: number, flat: boolean) => {
    if (one && i >= 0 && (flat ? p[i + 1] === y && p[i + 3] === h && p[i] + p[i + 2] === x : p[i] === x && p[i + 2] === w && p[i + 1] + p[i + 3] === y)) { p[i + (flat ? 2 : 3)]++; return i; }
    p.push(x, y, w, h); return p.length - 4;
  };
  // The flat stretches go column by column, the steep ones row by row: runs that never overlap, so the tone stays even.
  const step = (dx: number, dy: number, flat: boolean, k: number, m: number) => {
    const x = cx + dx, y = cy + dy; if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
    const t = Math.atan2(dy / ry, dx / rx), s = SWELL[Math.floor((t / (Math.PI * 2) + 1) * 64 + turn * 9) & 63];
    const q = Math.max(1, Math.round(w * (0.35 + s * 0.9) * (dy < 0 ? 0.75 : 1) * Math.min(1, 0.35 + a)));
    if (flat) { last[m] = lay(front, last[m], x, dy < 0 ? y : y - q + 1, 1, q, true); last[m + 2] = lay(rim, last[m + 2], x, dy < 0 ? y - lip : y + 1, 1, lip, true); }
    else { last[m] = lay(front, last[m], dx < 0 ? x : x - q + 1, y, q, 1, false); last[m + 2] = lay(rim, last[m + 2], dx < 0 ? x - lip : x + 1, y, lip, 1, false); }
    if (k % tail === 0) { const l = 4 + Math.round(s * rx * 0.13), cos = Math.cos(t), sin = Math.sin(t); for (let i = q + 2; i < q + 2 + l; i += i > q + l * 0.6 ? 2 : 1) { const u = Math.round(x - cos * i), v = Math.round(y - sin * i * 0.72); if (u >= L && u < R && v >= T && v < B) drag.push(u, v, 1, 1); } }
  };
  const f = Math.hypot(rx, ry), xs = Math.floor((rx * rx) / f), ys = Math.floor(ry * Math.sqrt(1 - ((xs + 1) / rx) ** 2 > 0 ? 1 - ((xs + 1) / rx) ** 2 : 0));
  last.fill(-1); for (let x = Math.max(-xs, -20 - cx), e = Math.min(xs, W + 20 - cx); x <= e; x++) { const y = Math.round(ry * Math.sqrt(1 - (x / rx) ** 2)); step(x, y, true, x + xs, 0); step(x, -y, true, x + xs + (tail >> 1), 1); }
  last.fill(-1); for (let y = Math.max(-ys, -20 - cy), e = Math.min(ys, H + 20 - cy); y <= e; y++) { const x = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); step(x, y, false, y + ys, 0); step(-x, y, false, y + ys + (tail >> 1), 1); }
  const paint = (p: number[], col: string, al: number) => { c.globalAlpha = Math.max(0, Math.min(1, al)); c.fillStyle = col; for (let i = 0; i < p.length; i += 4) c.fillRect(p[i], p[i + 1], p[i + 2], p[i + 3]); };
  paint(drag, color, a * 0.6); paint(front, color, a * 1.3); paint(rim, "#ffffff", a * 1.1);
}
const front: number[] = [], rim: number[] = [], drag: number[] = [], last = [-1, -1, -1, -1];
/** A filled shape with hard edges, row by row, every pixel once. */
export function pixPoly(c: C, pts: [number, number][], color?: string) {
  if (color) c.fillStyle = color; let a = Infinity, b = -Infinity; for (const q of pts) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }
  a = Math.max(Math.floor(a), -4); b = Math.min(Math.ceil(b), c.canvas.height + 4);
  for (let y = a; y <= b; y++) {
    const xs: number[] = [], m = y + 0.5; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if (p[1] <= m !== q[1] <= m) xs.push(p[0] + ((m - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); }
    xs.sort((i, j) => i - j); for (let i = 0; i + 1 < xs.length; i += 2) { const l = Math.round(xs[i]), r = Math.round(xs[i + 1]); if (r > l) c.fillRect(l, y, r - l, 1); }
  }
}
