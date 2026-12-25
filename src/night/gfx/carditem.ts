import { near, twice } from "./cutin";
import { hash2 } from "../core/rng";
import { surface, pen } from "./surface";

// The one thing on a card (owner 25.12.: "not character plus item, always one central thing; clean, but shining as now, in
// different colours"). The small icon is drawn finer instead of blown up, gets a polished edge, a light from behind in the
// colour of its element and a burst of rays to stand in front of. Sizes are those of the layers of gfx/cards: 100 x 86.
const W = 100, H = 86, CX = 50, CY = 38, INK = 0xff140a0b;
type RGB = [number, number, number];
const hex = (h: string): RGB => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const pack = (c: RGB, a = 255) => ((a << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0;
const open = (v: number): RGB => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const luma = (c: RGB) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

/** Three times the size, every slope in finer steps; no colour is added. */
function thrice(src: Uint32Array, w: number, h: number): Uint32Array {
  const out = new Uint32Array(w * h * 9), at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = at(x - 1, y - 1), b = at(x, y - 1), c = at(x + 1, y - 1), d = at(x - 1, y), e = at(x, y), f = at(x + 1, y), g = at(x - 1, y + 1), i = at(x, y + 1), j = at(x + 1, y + 1), o = y * 3 * w * 3 + x * 3, put = (dx: number, dy: number, v: number) => { out[o + dy * w * 3 + dx] = v; };
    for (let k = 0; k < 9; k++) put(k % 3, (k / 3) | 0, e);
    if (near(b, i) || near(d, f)) continue;
    const db = near(d, b), bf = near(b, f), di = near(d, i), fi = near(f, i);
    if (db) put(0, 0, d); if (bf) put(2, 0, f); if (di) put(0, 2, d); if (fi) put(2, 2, f);
    if ((db && !near(e, c)) || (bf && !near(e, a))) put(1, 0, b); if ((db && !near(e, g)) || (di && !near(e, a))) put(0, 1, d);
    if ((bf && !near(e, j)) || (fi && !near(e, c))) put(2, 1, f); if ((di && !near(e, j)) || (fi && !near(e, g))) put(1, 2, i);
  }
  return out;
}
/** How many separate things there are in a picture. */
function pieces(px: Uint32Array, w: number, h: number) {
  const seen = new Uint8Array(w * h); let n = 0;
  for (let i = 0; i < px.length; i++) { if (!px[i] || seen[i]) continue; n++; const todo = [i]; seen[i] = 1; while (todo.length) { const q = todo.pop()!, x = q % w, y = (q / w) | 0; for (let k = 0; k < 9; k++) { const X = x - 1 + (k % 3), Y = y - 1 + ((k / 3) | 0), j = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && px[j] && !seen[j]) { seen[j] = 1; todo.push(j); } } } }
  return n;
}
/** The icon without its shadow and its ink edge, cut to what is there, as large as the window takes it. */
function large(icon: HTMLCanvasElement) {
  const w0 = icon.width, h0 = icon.height, src = new Uint32Array(icon.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, w0, h0).data.buffer.slice(0));
  for (let i = 0; i < src.length; i++) src[i] = src[i] >>> 24 < 111 ? 0 : (src[i] | 0xff000000) >>> 0;
  // The dark line round it goes, twice where it was drawn twice; it gets a finer one of its own later.
  const peel = (whole: boolean) => {
    const bare = src.slice();
    for (let turn = 0; turn < 2; turn++) {
      const was = bare.slice(), at = (x: number, y: number) => (x < 0 || y < 0 || x >= w0 || y >= h0 ? 0 : was[y * w0 + x]);
      for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) {
        const v = at(x, y); if (!v || (at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1))) continue; const l = luma(open(v)); let lit = 0, much = 0;
        for (let k = 0; k < 9; k++) { const n = at(x - 1 + (k % 3), y - 1 + ((k / 3) | 0)); if (!n) continue; const d = luma(open(n)) - l; if (k & 1) lit = Math.max(lit, d); much = Math.max(much, d); }
        if (!((!turn && l < 26) || (l < 52 && lit > (turn ? 24 : 12)) || (l < 74 && much > 46))) continue;
        // never cut a thin thing in two: only what hangs on in one piece round about may go
        const now = (X: number, Y: number) => X >= 0 && Y >= 0 && X < w0 && Y < h0 && bare[Y * w0 + X] !== 0, ring = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([dx, dy]) => now(x + dx, y + dy));
        if (!whole || l < 30 || ring.filter((v, k) => v && !ring[(k + 7) % 8]).length === 1) bare[y * w0 + x] = 0;
      }
    }
    return bare;
  };
  // A swarm of small things stays a swarm; everything else is kept in one piece.
  const swarm = peel(false), bare = pieces(swarm, w0, h0) > 7 ? swarm : peel(true);
  // Where the line was dotted, single teeth of it are left standing: a pixel between two that went goes as well.
  for (let turn = 0; turn < 2; turn++) {
    const was = bare.slice(), at = (x: number, y: number) => x >= 0 && y >= 0 && x < w0 && y < h0 && was[y * w0 + x] !== 0, went = (x: number, y: number) => x >= 0 && y >= 0 && x < w0 && y < h0 && src[y * w0 + x] !== 0 && !at(x, y), gone = (x: number, y: number) => !at(x, y);
    for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) {
      if (!at(x, y)) continue; const L = gone(x - 1, y), R = gone(x + 1, y), U = gone(x, y - 1), D = gone(x, y + 1);
      if ((L && R && U !== D && (went(x - 1, y) || went(x + 1, y))) || (U && D && L !== R && (went(x, y - 1) || went(x, y + 1)))) bare[y * w0 + x] = 0;
    }
  }
  const full = src.reduce((n, v) => n + (v ? 1 : 0), 0), kept = bare.reduce((n, v) => n + (v ? 1 : 0), 0), use = kept > full * 0.34 ? bare : src; // a thing that is all dark edge keeps it
  let x0 = w0, x1 = 0, y0 = h0, y1 = 0; for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (use[y * w0 + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), px = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = use[(y + y0) * w0 + x + x0];
  const room = Math.min(58 / h, 80 / w); // between the arch of the frame and the tag under it
  for (const k of room >= 6 ? [2, 3] : room >= 4 ? [2, 2] : room >= 3 ? [3] : [2]) { px = (k === 2 ? twice(px, w, h) : thrice(px, w, h)) as Uint32Array<ArrayBuffer>; w *= k; h *= k; }
  return { px, w, h };
}
const cache = new Map<string, { back: string; item: string; mask: string }>();
/**
 * back: what stands behind it (the place sinks into the dark, rays and a disc of light), item: the thing itself, mask: its
 * shape, for the light that runs over it. C is the ramp of the scene, `rank` 0 to 3 the rarity.
 */
export function cardItem(icon: HTMLCanvasElement, key: string, accent: string, C: string[], rank: number) {
  const id = `${key}:${accent}:${rank}`, hit = cache.get(id); if (hit) return hit;
  const { px, w, h } = large(icon), ox = Math.round(CX - w / 2), oy = Math.round(CY - h / 2), tone = hex(accent), pale = mix(tone, [255, 255, 255], 0.62), white: RGB = [255, 255, 255], ink = open(INK);
  const layer = () => { const cv = surface(W, H), c = pen(cv), im = c.createImageData(W, H), d = new Uint32Array(im.data.buffer); return { cv, d, url: () => { c.putImageData(im, 0, 0); return cv.toDataURL(); } }; };

  // ---- behind it
  const back = layer(), rays = [8, 10, 12, 16][rank], near0 = [26, 30, 33, 36.5][rank], deep = hex(C[0]), glow = hex(C[4]), hot = hex(C[8]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - CX + 0.5, dy = y - CY + 0.5, r = Math.hypot(dx, dy), turn = (Math.atan2(dy, dx) / (Math.PI * 2)) * rays + 100, ray = Math.abs((turn % 1) - 0.5) < 0.23, end = near0;
    let v = pack(deep, r > 30 ? 120 : 160); // the place behind keeps its shape but gives way
    if (ray) { const far = Math.max(Math.abs(dx) / 50, Math.abs(dy) / 43); v = pack(mix(glow, r < end ? tone : deep, r < end ? 0.42 : 0.3), far > 0.92 ? 50 : r < end ? 205 : far > 0.76 ? 95 : 145); } // a fan of light out to the frame, in steps
    if (r < 25) v = pack(mix(glow, deep, 0.45)); if (r < 21.5) v = pack(mix(glow, deep, 0.12)); if (r < 17) v = pack(mix(glow, hot, 0.38));
    if (rank >= 2 && Math.abs(r - 33) < 0.8) v = pack(rank > 2 ? hot : pale); if (rank > 2 && Math.abs(r - 36.5) < 0.6 && Math.floor(turn * 2) % 2) v = pack(glow);
    back.d[y * W + x] = v;
  }

  // ---- how far every pixel is from the edge of the thing, and which way that edge looks
  const on = new Uint8Array(W * H), dist = new Float32Array(W * H).fill(99); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + ox, Y = y + oy; if (px[y * w + x] && X >= 0 && Y >= 0 && X < W && Y < H) on[Y * W + X] = 1; }
  for (let i = 0; i < on.length; i++) if (!on[i]) dist[i] = 0;
  const relax = (i: number, q: number, d: number) => { if (dist[q] + d < dist[i]) dist[i] = dist[q] + d; };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; relax(i, i - 1, 1); relax(i, i - W, 1); relax(i, i - W - 1, 1.41); relax(i, i - W + 1, 1.41); }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; relax(i, i + 1, 1); relax(i, i + W, 1); relax(i, i + W + 1, 1.41); relax(i, i + W - 1, 1.41); }
  const soft = new Float32Array(W * H); for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { let s = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) s += Math.min(9, dist[(y + v) * W + x + u]); soft[y * W + x] = s / 25; }

  // ---- the thing: a lit edge towards the light, a hard glint inside it, its own shade below, and the element glowing round its back
  const item = layer(), mask = layer(), R = Math.max(3.4, Math.min(7.5, Math.min(w, h) / 6));
  let gx = -1, gy = -1, best = 1e9;
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x; if (!on[i]) continue; const v = px[(y - oy) * w + x - ox]; let c = open(v); mask.d[i] = 0xffffffff;
    const sx = soft[i + 1] - soft[i - 1], sy = soft[i + W] - soft[i - W], len = Math.hypot(sx, sy), d = dist[i], lam = len > 0.08 && d < R ? ((sx * 0.6 + sy * 0.8) / len) * (1 - d / R * 0.55) : 0, dark = luma(c) < 40;
    if (lam > 0.62) c = mix(c, white, dark ? 0.16 : d > 1.2 && d < R * 0.62 ? 0.62 : 0.4); else if (lam > 0.3) c = mix(c, white, dark ? 0.08 : 0.18);
    else if (lam < -0.3 && d <= 2.05) c = mix(c, pale, lam < -0.5 ? 0.62 : 0.34); else if (lam < -0.4) c = mix(c, mix(ink, tone, 0.18), 0.4); else if (lam < -0.12) c = mix(c, mix(ink, tone, 0.18), 0.18);
    item.d[i] = pack(c); if (lam > 0.62 && d < 3.2 && x + y < best) { best = x + y; gx = x; gy = y; }
  }
  const ring = (x: number, y: number, r: number) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r + 1 && x + u >= 0 && y + v >= 0 && x + u < W && y + v < H && on[(y + v) * W + x + u]) return true; return false; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (on[i]) continue; if (ring(x, y, 1)) item.d[i] = INK; else if (ring(x, y, 2)) item.d[i] = pack(rank ? pale : tone); else if (ring(x, y, 3) && (x + y) & 1) item.d[i] = pack(tone, 190); }
  // one star of light where the edge catches it, a few more round a rare one
  const star = (x: number, y: number, r: number, col: RGB) => { for (let k = -r; k <= r; k++) for (const [X, Y] of [[x + k, y], [x, y + k]]) if (X >= 0 && Y >= 0 && X < W && Y < H) item.d[Y * W + X] = pack(Math.abs(k) < r * 0.5 ? white : col); };
  if (gx >= 0) star(gx + 1, gy + 1, 2 + (rank > 1 ? 1 : 0), pale);
  for (let k = 0, n = 0; k < 20 && n < rank * 2; k++) { const a = hash2(k, rank, 91) * Math.PI * 2, r = 27 + hash2(k, rank, 93) * 12, x = Math.round(CX + Math.cos(a) * r), y = Math.round(CY + Math.sin(a) * r * 0.8); if (ring(x, y, 5) || y > 64) continue; n++; star(x, y, n % 2 ? 2 : 1, pale); }
  const out = { back: back.url(), item: item.url(), mask: mask.url() }; cache.set(id, out); return out;
}
