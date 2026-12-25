// The rooms of the Tower as pictures: a clock face lying on its back, the wall that stands round it, and the glass in
// its middle through which one sees the works turning. Painted pixel by pixel like everything else here: each spot
// knows its stuff and which way it faces, a warm light from the upper left turns that into one of six tones of a
// hand-picked ramp, and a fixed grid of dots carries one tone into the next. One picture for each quarter and size.
import { rgba } from "./pixel";
import { pen, surface } from "./surface";

export const SIDE = 110, TOP = 104, FOOT = 64, WALL = 62; // what the picture has around the dial, and how high the wall stands
const GLASS = 0.45; // how far the glass reaches
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const R = (...c: string[]) => c.map(rgba);
const KEY = [-0.46, -0.6, 0.65];

type Ramp = number[];
type Theme = { floor: Ramp; band: Ramp; trim: Ramp; num: Ramp; wall: Ramp; pil: Ramp; glass: string; window: Ramp };
const BRASS = R("#2b1609", "#583311", "#8a5a1d", "#bf8932", "#e6ba5a", "#fff0b6");
export const THEME: Theme[] = [
  { // The Works: walnut and brass
    floor: R("#170c10", "#291613", "#40251a", "#5a3724", "#76492d", "#935f38"), band: R("#120a0e", "#1f1114", "#311c1a", "#462a22", "#5e3a2a", "#7a5034"), trim: BRASS, num: BRASS,
    wall: R("#150c12", "#2a1618", "#44231f", "#643428", "#864a34", "#ab6a48"), pil: R("#1a120e", "#352314", "#573a1c", "#80592a", "#ab8040", "#d8b068"), glass: "#ffb45a", window: R("#1c0d0a", "#4a1e0c", "#8e3e12", "#d8741e", "#ffb040", "#ffe89a"),
  },
  { // The Belfry: green bronze under an open sky
    floor: R("#081a1e", "#0f2c32", "#184447", "#25605c", "#3b8071", "#62a78c"), band: R("#07131a", "#0c2129", "#143439", "#1f4b4c", "#30665f", "#4c8a7a"), trim: R("#24140f", "#46291a", "#734627", "#a36c39", "#d09c55", "#f8dc9c"), num: R("#24140f", "#46291a", "#734627", "#a36c39", "#d09c55", "#f8dc9c"),
    wall: R("#0c1220", "#182134", "#283549", "#3d4c5f", "#586a78", "#7c9096"), pil: R("#0e1420", "#1e2a3a", "#344458", "#506478", "#748a98", "#a4b8bc"), glass: "#7af0d0", window: R("#060a1e", "#0c1638", "#16285a", "#2c4c86", "#6a9ac8", "#e0f4ff"),
  },
  { // The Four Faces: enamel and black iron, behind milk glass
    floor: R("#2c2530", "#4c4249", "#706463", "#95887e", "#b9ad9a", "#d8cfb8"), band: R("#362d36", "#594d50", "#80726c", "#a69886", "#c9bda4", "#e8dfc6"), trim: BRASS, num: R("#07060c", "#0e0c16", "#191622", "#292432", "#3e3848", "#645c6c"),
    wall: R("#0c0a14", "#181522", "#282432", "#3c3646", "#544c5c", "#766c78"), pil: R("#0a0912", "#171420", "#282330", "#3d3644", "#5c5260", "#8c808a"), glass: "#ffe8b0", window: R("#5a4a40", "#8e785c", "#c0a478", "#e6cf9c", "#fbeec4", "#fffbe8"),
  },
  { // The Last Stroke: midnight enamel and gold stars
    floor: R("#070820", "#0d1034", "#161a4e", "#22296c", "#333f90", "#5060b8"), band: R("#05061a", "#0a0c2a", "#121540", "#1c215a", "#2b347a", "#4452a0"), trim: R("#2c1c10", "#5c4018", "#947028", "#cca444", "#f2d474", "#fffad0"), num: R("#2c1c10", "#5c4018", "#947028", "#cca444", "#f2d474", "#fffad0"),
    wall: R("#08061c", "#130e34", "#211a50", "#352b70", "#524494", "#7c6cbc"), pil: R("#2c1c10", "#5c4018", "#947028", "#cca444", "#f2d474", "#fffad0"), glass: "#a98cff", window: R("#04041a", "#0a0a30", "#1a1450", "#3a2478", "#7a4ab0", "#e8c8ff"),
  },
];
const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const smooth = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const cloud = (x: number, y: number) => smooth(x, y) * 0.55 + smooth(x * 2.1 + 9, y * 2.1) * 0.3 + smooth(x * 4.3, y * 4.3 + 5) * 0.15;

/** The hours in Roman figures, cut as a mask: thick and thin strokes with serifs, upright on every side of the dial. */
const HOURS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
function figure(s: string): { w: number; h: number; m: Uint8Array } {
  const H = 24, W: Record<string, number> = { I: 8, V: 17, X: 17 }, w = [...s].reduce((n, c) => n + W[c] + 1, -1), m = new Uint8Array(w * H); let at = 0;
  const bar = (x0: number, x1: number, y0: number, y1: number) => { for (let y = y0; y < y1; y++) for (let x = Math.round(x0); x < Math.round(x1); x++) if (x >= 0 && x < w) m[y * w + x] = 1; };
  const slant = (xa: number, xb: number, t: number) => { for (let y = 2; y < H - 2; y++) { const x = xa + ((xb - xa) * (y - 2)) / (H - 5); bar(x, x + t, y, y + 1); } };
  for (const c of s) {
    const n = W[c];
    if (c === "I") { bar(at + 2, at + n - 2, 0, H); bar(at, at + n, 0, 2); bar(at, at + n, H - 2, H); }
    if (c === "V") { slant(at + 2, at + 7, 4); slant(at + n - 4, at + 8, 2); bar(at, at + 8, 0, 2); bar(at + n - 7, at + n, 0, 2); bar(at + 7, at + 10, H - 2, H); }
    if (c === "X") { slant(at + 2, at + n - 6, 4); slant(at + n - 4, at + 2, 2); bar(at, at + 8, 0, 2); bar(at + n - 7, at + n, 0, 2); bar(at, at + 7, H - 2, H); bar(at + n - 8, at + n, H - 2, H); }
    at += n + 1;
  }
  return { w, h: H, m };
}

export type DialPic = { img: HTMLCanvasElement; glow: HTMLCanvasElement; w: number; h: number; cx: number; cy: number };
type Painting = Generator<void, DialPic, void>;
const made = new Map<string, DialPic>(), begun = new Map<string, Painting>();
/** The whole room. `glow` holds what shines by itself (windows, sky) and is laid on again after the night. What `dialAhead` has begun is finished here. */
export function dialPicture(q: number, rx: number, ry: number): DialPic {
  const key = `${q}:${rx}:${ry}`, old = made.get(key); if (old) return old;
  const it = begun.get(key) ?? paintDial(q, rx, ry); for (;;) { const n = it.next(); if (n.done) return keepDial(key, n.value); }
}
/** The same picture ahead of time, row by row for `ms` milliseconds; true once it is ready. */
export function dialAhead(q: number, rx: number, ry: number, ms: number): boolean {
  const key = `${q}:${rx}:${ry}`; if (made.has(key)) return true;
  let it = begun.get(key); if (!it) begun.set(key, (it = paintDial(q, rx, ry)));
  for (const t0 = performance.now(); performance.now() - t0 < ms;) { const n = it.next(); if (n.done) { keepDial(key, n.value); return true; } }
  return false;
}
const keepDial = (key: string, pic: DialPic) => { begun.delete(key); if (made.size > 7) made.delete(made.keys().next().value!); made.set(key, pic); return pic; }; // four quarters, two sizes
function* paintDial(q: number, rx: number, ry: number): Painting {
  const T = THEME[q], W = rx * 2 + SIDE * 2, H = ry * 2 + TOP + FOOT, cx = rx + SIDE, cy = ry + TOP, out = new Uint32Array(W * H), lit = new Uint32Array(W * H);
  const tone = (r: Ramp, k: number, x: number, y: number) => r[Math.max(0, Math.min(5, Math.round(k * 5 + BAYER[(y & 3) * 4 + (x & 3)] * 0.85)))];
  /** Light on a spot that faces (nx, ny). */
  const face = (nx: number, ny: number) => { const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny)); return 0.12 + 0.72 * Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]); };
  // Where the figures of the hours lie.
  const fig = new Int8Array(W * H);
  HOURS.forEach((s, i) => {
    const f = figure(s), a = (i / 12) * Math.PI * 2 - Math.PI / 2, x0 = Math.round(cx + Math.cos(a) * rx * 0.845 - f.w / 2), y0 = Math.round(cy + Math.sin(a) * ry * 0.835 - f.h / 2), on = (x: number, y: number) => x >= 0 && y >= 0 && x < f.w && y < f.h && f.m[y * f.w + x] === 1;
    for (let y = -1; y <= f.h; y++) for (let x = -1; x <= f.w; x++) {
      const j = (y0 + y) * W + x0 + x;
      if (on(x, y)) fig[j] = !on(x - 1, y) || !on(x, y - 1) ? 3 : !on(x + 1, y) || !on(x, y + 1) ? 1 : 2;
      else if (on(x + 1, y) || on(x, y + 1) || on(x - 1, y) || on(x, y - 1) || on(x - 1, y - 1)) fig[j] = -1;
    }
  });
  const PI2 = Math.PI * 2;
  const row = (y: number) => { for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx / rx, v = dy / ry, e = Math.sqrt(u * u + v * v);
    if (e > 1) { // ---------------- outside: the wall behind, the edge in front
      const root = Math.abs(u) < 1 ? Math.sqrt(1 - u * u) : -1;
      if (root < 0) continue;
      const h = -dy - ry * root; // how far above the edge of the dial
      if (dy < 0 && h < WALL + 7) {
        const th = Math.acos(u) / Math.PI; // 0 right .. 1 left
        const turn = 0.4 + 0.6 * root, sec = th * 6, near = sec - Math.floor(sec), k = Math.floor(sec), pil = Math.min(near, 1 - near) * (Math.PI / 6) * rx * Math.max(0.35, root); // pixels to the nearest pilaster
        if (h >= WALL) { out[i] = tone(T.pil, (h < WALL + 2 ? 0.95 : h < WALL + 4 ? 0.62 : 0.25) * turn, x, y); continue; }
        if (h > WALL - 7) { const g = h - (WALL - 7), dent = Math.floor(th * 150) % 2; out[i] = tone(T.pil, (g > 5 ? 0.2 : g > 3 ? 0.75 : dent ? 0.55 : 0.24) * turn, x, y); continue; }
        if (h < 9) { out[i] = tone(T.pil, (h < 2 ? 0.2 : h < 7 ? 0.5 + (h === 6 ? 0.3 : 0) : 0.82) * turn, x, y); continue; }
        if (pil < 6.5) { const s = near < 0.5 ? 1 : -1, d = pil * s; out[i] = tone(T.pil, (face((d / 7.5) * 0.85, 0) * 0.95 + (Math.abs((h % 14) - 7) < 0.7 ? -0.2 : 0)) * turn, x, y); continue; }
        // The panel between two pilasters: pu across it (-1..1), h up from the floor.
        const half = (Math.PI / 12) * rx * Math.max(0.35, root) - 6.5, pu = ((near - 0.5) * (Math.PI / 6) * rx * Math.max(0.35, root)) / half, edge = (1 - Math.abs(pu)) * half;
        if (edge < 2.5) { out[i] = tone(T.wall, (pu < 0 ? 0.12 : 0.4) * turn, x, y); continue; }
        const brick = () => { const row = Math.floor((h - 9) / 6), ph = (th * rx * Math.PI + (row & 1) * 7) / 14, joint = (h - 9) % 6 < 1 || ph - Math.floor(ph) < 0.09, n = hash(Math.floor(ph), row + q * 9); return joint ? 0.06 : 0.3 + n * 0.3 + ((h - 9) % 6 > 4.6 ? 0.14 : 0); };
        if (q === 0) {
          // Brick, and in every panel a round window into the furnace with a wheel turning in front of it.
          const wx = pu * half, wy = h - 32, d = Math.hypot(wx, wy), hole = Math.min(17, half - 4);
          if (hole > 5 && d < hole) {
            const a = Math.atan2(wy, wx), teeth = d > hole - 6 - (Math.sin(a * 11 + k) > 0 ? 2 : 0) && d < hole - 2, spoke = Math.abs(Math.sin(a * 2 + k)) * d < 1.6;
            if (d > hole - 1.6) out[i] = tone(T.pil, wy > 0 ? 0.85 : 0.3, x, y);
            else if (teeth || spoke || d < 4) out[i] = tone(T.wall, 0.02, x, y);
            else { const g = 0.95 - (d / hole) * 0.45 - (wy / hole) * 0.22 + (cloud(x * 0.2, y * 0.2) - 0.5) * 0.35; out[i] = lit[i] = tone(T.window, g, x, y); }
          } else out[i] = tone(T.wall, (d < hole + 2 ? 0.1 : brick()) * turn, x, y);
        } else if (q === 1) {
          // Tall arches, open to the night, a slatted shutter hanging in the lower half.
          const top = 47 - (pu * pu) * 12, in0 = Math.abs(pu) < 0.78 && h > 11 && h < top;
          if (in0) {
            const slat = h < 25 && (h % 5) < 3, moon = Math.hypot(dx - rx * 0.24, h - 38) < 5.5;
            if (slat) out[i] = tone(T.pil, 0.24 + ((h % 5) / 3) * 0.32, x, y);
            else { const star = hash(x, y) > 0.985; out[i] = lit[i] = moon ? T.window[5] : star ? T.window[4 + (x & 1)] : tone(T.window, 0.08 + ((top - h) / 40) * 0.5 + (cloud(x * 0.06, y * 0.12) - 0.4) * 0.35, x, y); }
          } else out[i] = tone(T.wall, (Math.abs(pu) < 0.92 && h < top + 5 ? 0.66 - (h > top + 3 ? 0.3 : 0) : brick()) * turn, x, y);
        } else if (q === 2) {
          // Milk glass, lit from behind, in black leading; the figures of a clock seen from the wrong side.
          const lead = Math.abs(pu) < 0.03 || Math.abs(h - 28) < 0.8 || Math.abs(Math.abs(pu) * 26 - Math.abs(h - 28)) < 0.9 || edge < 4;
          if (lead) out[i] = tone(T.pil, 0.12 + (Math.abs(h - 28) < 0.8 ? 0.2 : 0), x, y);
          else { const g = 0.86 - Math.hypot(pu * 0.7, (h - 28) / 40) * 0.5 + (cloud(x * 0.07, y * 0.07) - 0.5) * 0.3 - (hash(Math.floor(pu * 6), k) - 0.5) * 0.12; out[i] = lit[i] = tone(T.window, g, x, y); }
        } else {
          // Nothing between the pillars but the sky over the city.
          if (h < 16) out[i] = tone(T.pil, (h > 14 ? 0.95 : (Math.floor(th * 220) % 3 === 0 ? 0.55 : 0.08)) * turn, x, y);
          else { const star = hash(x + 3, y) > 0.978, veil = cloud(x * 0.035 + h * 0.02, h * 0.05) - 0.42; out[i] = lit[i] = star ? T.window[4 + (y & 1)] : tone(T.window, 0.14 + Math.max(0, veil) * 1.5 + ((50 - h) / 50) * 0.2, x, y); }
        }
        continue;
      }
      if (dy > 0) { // the edge of the plate, and the shadow it throws into the depth
        const d = dy - ry * root;
        if (d < 15) out[i] = tone(T.trim, (d < 2 ? 0.86 : d < 4 ? 0.2 : (Math.floor((Math.acos(u) / Math.PI) * 90) & 1 ? 0.44 : 0.3) - d * 0.014) * (0.45 + 0.55 * root), x, y);
        else if (d < 40) out[i] = ((Math.round((1 - (d - 15) / 25) * 150) << 24) | 0x0a0506) >>> 0;
      }
      continue;
    }
    // ------------------------------ the dial
    const a = Math.atan2(v, u), ax = u / (e || 1), ay = v / (e || 1), hour = (((a / PI2) * 12 + 15) % 12), min = (a / PI2) * 60, off = Math.abs(min - Math.round(min)), five = ((Math.round(min) % 5) + 5) % 5 === 0;
    const shade = -Math.max(0, 0.14 - Math.max(0, (1 - e) * ry - 2) * 0.007) * (v < 0 ? 2.4 : 0.6); // the wall throws a soft shadow onto the dial
    let c: number;
    const ring = (at: number, w: number) => { const z = (e - at) / w; return Math.abs(z) < 1 ? z : null; };
    let z: number | null;
    if (e > 0.955) { // raised rim with the minutes
      const s = (e - 0.9775) / 0.0225; c = tone(T.trim, face(ax * s * 0.8, ay * s * 0.8) + shade * 0.5 - (off < (five ? 0.2 : 0.09) && Math.abs(s) < 0.7 ? 0.42 : 0), x, y);
      if (five && off < 0.13 && Math.abs(s) < 0.5) c = tone(T.window, 0.9 - Math.abs(s) * 0.5, x, y);
    } else if (e > 0.94) c = tone(T.band, 0.03, x, y);
    else if ((z = ring(0.755, 0.011)) !== null) c = tone(T.trim, face(ax * z * 0.85, ay * z * 0.85) + shade, x, y);
    else if ((z = ring(GLASS + 0.016, 0.022)) !== null) c = tone(T.trim, face(ax * z * 0.85, ay * z * 0.85) - (off < 0.16 && Math.abs(z) < 0.55 ? 0.3 : 0), x, y);
    else if (e > 0.76) { // the ring of the hours
      const f = fig[i], worn = (cloud(x * 0.05, y * 0.05) - 0.5) * 0.24;
      if (f > 0) c = tone(T.num, (f === 3 ? 0.98 : f === 1 ? 0.46 : 0.74) + shade * 0.6 + worn * 0.5, x, y);
      else if (f < 0) c = tone(T.band, 0.04, x, y);
      else { const ray = Math.abs(((hour + 0.5) % 1) - 0.5) * PI2 * e * rx / 12; c = tone(T.band, 0.52 + shade + worn + (q === 0 ? grain(x, y, a, e) * 0.16 : 0) - (ray < 0.8 && Math.abs(e - 0.85) < 0.085 && Math.abs(hour - Math.round(hour)) > 0.3 ? 0.3 : 0), x, y); }
    } else if (e > GLASS) c = inlay(x, y, u, v, a, e, shade);
    else { // the glass over the works: a tint, a cross of bars and what the lamps leave on it
      const d = e / GLASS, bar = Math.min(Math.abs(Math.sin(a * 3)) * e * rx, 99);
      if (e < 0.075) { const s = e / 0.075; c = tone(T.trim, face(ax * s * 0.9, ay * s * 0.9) + (s > 0.86 ? -0.3 : 0), x, y); }
      else if (e < 0.095) c = tone(T.trim, 0.1, x, y);
      else if (bar < 3.6) c = tone(T.trim, (bar < 1.2 ? 0.8 : bar < 2.6 ? 0.52 : 0.18) + ay * -0.06, x, y);
      else {
        const sheen = Math.max(0, 1 - Math.abs(u * 0.8 + v * 0.9 + 0.17) * 11) * 0.5 + Math.max(0, 1 - Math.abs(u * 0.8 + v * 0.9 + 0.28) * 26) * 0.4, g = rgba(T.glass);
        const al = Math.round(26 + d * d * 40 + sheen * 70); c = ((al << 24) | (g & 0xffffff)) >>> 0;
      }
    }
    out[i] = c;
  } };
  for (let y = 0; y < H; y++) { row(y); yield; }
  /** Long fibres in the wood, running round the dial. */
  function grain(x: number, y: number, a: number, e: number) { return smooth(a * 9 + Math.floor(e * 40) * 3.7, e * 170) - 0.5 + (hash(x, y) - 0.5) * 0.2; }
  /** The wide ring between the hours and the glass: what makes one quarter look unlike the next. */
  function inlay(x: number, y: number, u: number, v: number, a: number, e: number, shade: number): number {
    const worn = (cloud(x * 0.045 + 7, y * 0.045) - 0.5) * 0.26, m = (e - GLASS) / (0.744 - GLASS); // 0 at the glass .. 1 at the hours
    if (q === 0) { // parquet in fans, brass fillets between them
      const n = ((a / PI2) * 24 + 24) % 24, w = n - Math.floor(n), fan = Math.floor(n), edge = Math.min(w, 1 - w) * (PI2 / 24) * e * rx, lane = Math.floor((m * 5 + (fan & 1 ? w : 1 - w) * 1.6)), cut = m * 5 + (fan & 1 ? w : 1 - w) * 1.6 - lane;
      if (edge < 0.9) return tone(T.trim, 0.62 + shade, x, y);
      return tone(T.floor, (cut < 0.07 ? 0.1 : 0.42 + (hash(fan, lane) - 0.5) * 0.3 + (cut > 0.9 ? 0.12 : 0)) + grain(x, y, a + lane, e) * 0.3 + shade + worn, x, y);
    }
    if (q === 1) { // bronze plates, riveted, with streaks of green
      const n = ((a / PI2) * 12 + 12.5) % 12, w = n - Math.floor(n), k = Math.floor(n), edge = Math.min(w, 1 - w) * (PI2 / 12) * e * rx, mid = Math.abs(m - 0.52);
      if (edge < 1.1 || mid < 0.016) return tone(T.floor, 0.05, x, y);
      const rv = Math.hypot(edge - 6, (m < 0.52 ? Math.min(Math.abs(m - 0.09), Math.abs(m - 0.44)) : Math.min(Math.abs(m - 0.6), Math.abs(m - 0.93))) * 0.29 * ry);
      if (rv < 2.4) return tone(T.trim, 0.9 - rv * 0.28 + shade, x, y);
      return tone(T.floor, 0.44 + (hash(k, m < 0.52 ? 1 : 2) - 0.5) * 0.16 + (edge < 2.6 ? 0.16 : 0) + shade + worn * 1.9 + (smooth(x * 0.5, y * 0.06) - 0.5) * 0.16, x, y);
    }
    if (q === 2) { // enamel over an engraved pattern, cracked with age
      const g = Math.sin(a * 60 + Math.sin(e * 74) * 2.4) * 0.07 + Math.sin(e * 150) * 0.03, cx1 = Math.abs(cloud(x * 0.028, y * 0.028) - 0.5), crack = cx1 < 0.0035 && cloud(x * 0.013 + 4, y * 0.013) > 0.47;
      return tone(T.floor, (crack ? 0.18 : 0.62 + g) + shade + worn * 0.8 - (m < 0.05 || m > 0.95 ? 0.14 : 0), x, y);
    }
    // Midnight enamel: a sky with its constellations laid in gold.
    const cell = 26, gx = Math.floor(x / cell), gy = Math.floor(y / cell), sx = (gx + 0.2 + hash(gx, gy) * 0.6) * cell, sy = (gy + 0.2 + hash(gy, gx + 5) * 0.6) * cell, big = hash(gx + 9, gy) > 0.62, d = Math.abs(x - sx) + Math.abs(y - sy), arm = Math.min(Math.abs(x - sx), Math.abs(y - sy));
    if (big ? d < 6 && arm < 1.1 || d < 2.6 : d < 1.6) return tone(T.trim, 1 - d * 0.07, x, y);
    const nx1 = gx + 1, tx = (nx1 + 0.2 + hash(nx1, gy) * 0.6) * cell, ty = (gy + 0.2 + hash(gy, nx1 + 5) * 0.6) * cell, L = Math.hypot(tx - sx, ty - sy), side = Math.abs((x - sx) * (ty - sy) - (y - sy) * (tx - sx)) / L, along = ((x - sx) * (tx - sx) + (y - sy) * (ty - sy)) / L;
    if (hash(gx, gy + 31) > 0.45 && side < 0.6 && along > 8 && along < L - 8 && (x + y) % 3) return tone(T.trim, 0.46, x, y);
    return tone(T.floor, 0.34 + Math.sin(a * 36 + Math.sin(e * 60) * 1.6) * 0.045 + shade + worn * 1.5 + m * 0.1, x, y);
  }
  const put = (px: Uint32Array) => { const c = surface(W, H), p = pen(c), d = p.createImageData(W, H); new Uint32Array(d.data.buffer).set(px); p.putImageData(d, 0, 0); return c; };
  return { img: put(out), glow: put(lit), w: W, h: H, cx, cy };
}

/** One spot of a painted thing: a ramp, how bright, and where it lies on the grid of dots. */
export const tone = (r: Ramp, k: number, x: number, y: number) => r[Math.max(0, Math.min(5, Math.round(k * 5 + BAYER[(y & 3) * 4 + (x & 3)] * 0.8)))];
export const facing = (nx: number, ny: number) => 0.12 + 0.72 * Math.max(0, nx * KEY[0] + ny * KEY[1] + Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny)) * KEY[2]);
export const tones = R;
/** A round thing lying on the dial, `thick` pixels high: `top` paints it, u and v run from -1 to 1, e is how far out. */
const disks = new Map<string, HTMLCanvasElement>();
export function disk(key: string, rx: number, ry: number, thick: number, side: Ramp, top: (u: number, v: number, e: number, x: number, y: number) => number): HTMLCanvasElement {
  let c = disks.get(key); if (c) return c;
  const W = rx * 2 + 2, H = ry * 2 + 2 + thick, px = new Uint32Array(W * H), ink = 0xff140a0e;
  const inside = (x: number, y: number) => ((x + 0.5 - W / 2) / rx) ** 2 + ((y + 0.5 - ry - 1) / ry) ** 2 <= 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - W / 2) / rx, v = (y + 0.5 - ry - 1) / ry, e = Math.hypot(u, v), i = y * W + x;
    if (e <= 1) { px[i] = top(u, v, e, x, y); continue; }
    let d = 0; for (let k = 1; k <= thick; k++) if (inside(x, y - k)) { d = k; break; }
    if (d) px[i] = d === thick ? ink : tone(side, 0.5 - Math.abs(u) * 0.3 - (d / thick) * 0.2 + (u < -0.2 && u > -0.6 ? 0.22 : 0), x, y);
    else if (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1)) px[i] = ink;
  }
  c = surface(W, H); const p = pen(c), im = p.createImageData(W, H); new Uint32Array(im.data.buffer).set(px); p.putImageData(im, 0, 0);
  disks.set(key, c); return c;
}

/** A cog. `step` counts in `STEPS` between one tooth and the next; `far`: dark, for the depth under the glass. The teeth
 *  must be a multiple of the spokes: after teeth / spokes * STEPS steps it looks the way it did. */
export const STEPS = 5;
const cogs = new Map<string, HTMLCanvasElement>(), shown = new Map<string, HTMLCanvasElement>(); let fresh = 1;
/** A new frame: one new picture of a wheel at most is painted in it, the others wait where they are for a frame. */
export const cogFrame = () => { fresh = 1; };
/** Every step of a wheel, one per call of next(). */
export function* cogSteps(r: number, teeth: number, spokes: number, q: number, far: boolean): Generator<void, void, void> { for (let i = Math.round((teeth / spokes) * STEPS) - 1; i >= 0; i--) { fresh = 1; cog(r, teeth, spokes, i, q, far); yield; } }
export function cog(r: number, teeth: number, spokes: number, step: number, q: number, far: boolean): HTMLCanvasElement {
  const round = Math.round((teeth / spokes) * STEPS); step = ((Math.floor(step) % round) + round) % round; if (q !== 3) q = 0;
  const key = `${r}:${teeth}:${spokes}:${step}:${q}:${far}`; let c = cogs.get(key); const wheel = `${r}:${teeth}:${spokes}:${q}:${far}`; if (c) { shown.set(wheel, c); return c; }
  if (fresh <= 0) { const was = shown.get(wheel); if (was) return was; } fresh--;
  const S = r * 2 + 4, px = new Uint32Array(S * S), base = q === 3 ? THEME[3].trim : BRASS, ramp = far ? base.map((v, i) => dim(v, 0.2 + i * 0.045)) : base, turn = (step / STEPS) * ((Math.PI * 2) / teeth), tooth = Math.max(3, r * 0.12), rim = r * 0.72, hub = Math.max(4, r * 0.2);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - S / 2, dy = y + 0.5 - S / 2, d = Math.hypot(dx, dy); if (d > r) continue;
    const a = Math.atan2(dy, dx) - turn, w = ((a / (Math.PI * 2)) * teeth + teeth * 2) % 1, top = Math.abs(w - 0.5) < 0.25 + ((r - d) / tooth) * 0.07;
    if (d > r - tooth && !top) continue;
    const sp = Math.abs(Math.sin((a * spokes) / 2)) * d * (2 / spokes), arm = sp < Math.max(1.6, r * 0.07);
    if (d < rim - 2 && d > hub && !arm) continue;
    if (d < Math.max(1.5, r * 0.06)) continue;
    let k = 0.5; const nx = dx / d, ny = dy / d;
    if (d > r - tooth) k = 0.58 + (nx * KEY[0] + ny * KEY[1]) * 0.3; else if (d > rim - 2) { const z = (d - (rim - 2)) / (r - tooth - rim + 2) * 2 - 1; k = 0.48 + (nx * KEY[0] + ny * KEY[1]) * z * 0.62 + (Math.abs(z) < 0.12 ? -0.2 : 0); }
    else if (d < hub) k = 0.56 + (nx * KEY[0] + ny * KEY[1]) * 0.5 * (d / hub); else k = 0.46 - (sp / Math.max(1.6, r * 0.07)) * 0.2;
    px[y * S + x] = ramp[Math.max(0, Math.min(5, Math.round(k * 5 + BAYER[(y & 3) * 4 + (x & 3)] * 0.8)))];
  }
  c = surface(S, S); const p = pen(c), im = p.createImageData(S, S); new Uint32Array(im.data.buffer).set(px); p.putImageData(im, 0, 0);
  if (cogs.size > 460) { cogs.clear(); shown.clear(); }
  cogs.set(key, c); shown.set(wheel, c); return c;
}
const dim = (v: number, k: number) => ((255 << 24) | (Math.round(((v >>> 16) & 255) * k + 14) << 16) | (Math.round(((v >>> 8) & 255) * k + 6) << 8) | Math.round((v & 255) * k + 6)) >>> 0;
