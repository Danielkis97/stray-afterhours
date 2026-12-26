// The bottom of the Depths: the water that never moved, and what the bell shook loose. Same raster and same way of
// painting as the sunrise (ui/dawn), shown when the last keeper of the way down has fallen.
import { mix } from "../gfx/pixel";
import type { Look } from "../gfx/hero";
import { SP_FOOT, SP_W, speciesAtlas, type SpeciesId } from "../gfx/species";
import { pen, surface } from "../gfx/surface";
import { speck } from "./stage";

type C = CanvasRenderingContext2D;
const DOT = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], INK = "#04101a";
const box = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
/** Half the width of the bell, u 0 at the crown and 1 at the lip. */
const flank = (u: number) => (u < 0.1 ? 0.34 + u * 2.2 : u < 0.72 ? 0.56 + (u - 0.1) * 0.24 : 0.709 + ((u - 0.72) / 0.28) ** 1.7 * 0.29);

export class Deep {
  p = 0; to = 1; private back = surface(1, 1); private backAt = -1; private bell: HTMLCanvasElement | null = null; private rim = new Map<HTMLCanvasElement, HTMLCanvasElement>(); private shade = surface(1, 1);
  constructor(private cv: HTMLCanvasElement, private who: SpeciesId | null, private look: Look | undefined) {}
  /** The first bell, bigger than a house, lying on its shoulder: verdigris, a crack, and a warm light inside. */
  private cast(h: number) {
    const R = Math.round(h * 0.74), W = R * 2 + 4, cv = surface(W, h + 4), im = pen(cv).createImageData(W, h + 4), d = im.data;
    const ramp = ["#0a2028", "#123a40", "#1d5a58", "#2f8274", "#5ab494", "#b8ecc4"].map(rgb), gold = ["#2a1610", "#5a3018", "#9a5a22", "#d89838", "#ffd878", "#fff6d0"].map(rgb);
    for (let y = 0; y < h; y++) { const u = y / (h - 1), r = flank(u) * R; for (let x = 0; x < W; x++) {
      const v = (x + 0.5 - W / 2) / r; if (Math.abs(v) > 1) continue; const n = Math.sqrt(1 - v * v), dot = DOT[(y & 3) * 4 + (x & 3)] / 16 - 0.5, i = (y * W + x) * 4;
      const band = (u > 0.13 && u < 0.17) || (u > 0.7 && u < 0.73) || (u > 0.955), groove = Math.abs(u - 0.2) < 0.008 || Math.abs(u - 0.68) < 0.008 || Math.abs(u - 0.93) < 0.008;
      const crack = Math.abs(v * 1.9 - 0.42 - Math.sin(u * 21) * 0.05 - (1 - u) * 0.2) < 0.018 + Math.max(0, u - 0.6) * 0.09 && u > 0.42;
      let k = 0.1 + 0.62 * Math.max(0, -v * 0.62 + n * 0.5) + 0.34 * Math.max(0, v * 0.95 - 0.5) + (band ? 0.13 : 0) - (groove ? 0.24 : 0) + dot * 0.17 - speck(Math.round(v * 13), Math.floor(y / 7)) * 0.09; if (Math.abs(v) > 0.97) k -= 0.16;
      const rub = band || speck(Math.round((v + 2) * 11), Math.floor(y / 5) + 40) > 0.93, col = crack ? (n > 0.4 ? gold[4] : gold[3]) : (rub ? gold : ramp)[Math.max(0, Math.min(5, Math.round(k * 5)))]; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; } }
    pen(cv).putImageData(im, 0, 0); return cv;
  }
  draw(t: number, dt: number) {
    this.p += Math.max(-dt / 1.5, Math.min(dt / 8, this.to - this.p));
    const d = devicePixelRatio || 1, k = Math.max(Math.round(2 * d), Math.floor(Math.min((innerHeight * d) / 150, (innerWidth * d) / 200))), W = Math.max(120, Math.ceil((innerWidth * d) / k)), H = Math.max(100, Math.ceil((innerHeight * d) / k));
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.cv.style.width = `${(W * k) / d}px`; this.cv.style.height = `${(H * k) / d}px`; this.backAt = -1; this.bell = null; }
    const c = pen(this.cv), p = this.p * this.p * (3 - 2 * this.p), tall = H > W, gx = Math.round(W * (tall ? 0.5 : 0.7)), pier = Math.round(H * (tall ? 0.4 : 0.82)), sea = pier - Math.round((tall ? 0.09 : 0.26) * H), bx = gx + (tall ? 30 : 52), bh = Math.round((sea - 6) * (tall ? 0.6 : 0.78)); c.imageSmoothingEnabled = false;
    // The cave: green light in the water, black rock above, the oldest arches of the city on the far shore.
    const step = Math.round(p * 24); if (step !== this.backAt) { this.backAt = step; this.back = surface(W, H); const q = pen(this.back), im = q.createImageData(W, H), hi = rgb(mix("#041018", "#0a2a38", p)), mid = rgb(mix("#062030", "#15606a", p)), lo = rgb(mix("#0a3040", "#38b09a", p)), dark = rgb("#020a12"), N = 14;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const up = y < sea, near = Math.max(0, 1 - Math.hypot((x - bx) / 1.7, y - sea) / 150), v = up ? (y / sea) ** 1.6 * 0.55 + near * 0.45 : 0.9 * near * (1 - (y - sea) / (H - sea) * 0.75), q2 = Math.max(0, Math.min(N, Math.floor(v * N + DOT[(y & 3) * 4 + (x & 3)] / 16))) / N, [a, b, u] = q2 < 0.55 ? [up ? hi : dark, mid, q2 / 0.55] : [mid, lo, (q2 - 0.55) / 0.45], i = (y * W + x) * 4; for (let n = 0; n < 3; n++) im.data[i + n] = a[n] + (b[n] - a[n]) * u; im.data[i + 3] = 255; }
      q.putImageData(im, 0, 0);
      for (const [row, top, w, col] of [[0, 34, 26, mix("#06202c", "#1a6a70", p * 0.8)], [1, 20, 34, mix("#051824", "#0e444e", p * 0.8)]] as const) for (let x = -10 - row * 9, i = 0; x < W + 10; i++, x += w) { const h = top + Math.floor(speck(i, row + 3) * 16), y = sea - h; box(q, x, y, w, h, col); box(q, x, y, w, 1, mix(col, "#a8ffe0", 0.25 * p)); const ah = Math.max(5, h - 9), aw = w - 10; q.fillStyle = mix(col, "#02080e", 0.62); for (let j = 0; j < ah; j++) { const r = j < aw / 2 ? Math.sqrt(Math.max(0, (aw / 2) ** 2 - (aw / 2 - j) ** 2)) : aw / 2; q.fillRect(Math.round(x + w / 2 - r), sea - ah + j, Math.round(r * 2), 1); } if (speck(i, row + 9) > 0.6) box(q, x + w / 2 - 1, sea - ah + 6, 2, 3, mix("#0a2a30", "#ffd27a", p)); }
      for (let x = 0; x < W; x++) { const n = Math.sin(x * 0.09) * 4 + Math.sin(x * 0.031 + 1) * 8 + speck(x >> 2, 5) * 5, tooth = speck(Math.floor(x / 11), 8) > 0.45 ? Math.max(0, 1 - Math.abs((x % 11) - 5) / 5) ** 1.6 * (10 + 26 * speck(Math.floor(x / 11), 9)) : 0, y = Math.round(9 + n * 0.6 + tooth); box(q, x, 0, 1, y, "#030a12"); box(q, x, y, 1, 1, mix("#06202c", "#3a9a90", 0.6 * p)); }
    }
    c.drawImage(this.back, 0, 0);
    // One thin light from a grate far, far up.
    c.globalCompositeOperation = "lighter"; for (let j = 0; j < sea; j += 2) { const w = 5 + j * 0.2, x = bx - 26 + j * 0.13; c.globalAlpha = 0.07 * p; box(c, x - w, j, w * 2, 2, "#8affe0"); box(c, x - w * 0.45, j, w * 0.9, 2, "#c8fff0"); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    // The bell, a third of it under water, and its picture in the water, torn into strips.
    const bell = (this.bell ??= this.cast(bh)), show = Math.round(bh * 0.74), x0 = bx - (bell.width >> 1), y0 = sea - show, dim = 0.62 * (1 - p); const crown = Math.round(bh * 0.13);
    for (const [x, w, y, h] of [[-crown, crown * 2, -crown, 4], [-crown, 5, -crown, crown + 3], [crown - 5, 5, -crown, crown + 3]]) { box(c, bx + x - 1, y0 + y - 1, w + 2, h + 2, INK); box(c, bx + x, y0 + y, w, h, "#1d5a58"); box(c, bx + x, y0 + y, w, 1, mix("#2f8274", "#b8ecc4", p)); }
    c.drawImage(bell, 0, 0, bell.width, show, x0, y0, bell.width, show); if (dim > 0.02) { c.globalAlpha = dim; for (let j = 0; j < show; j++) { const r = flank(j / (bh - 1)) * Math.round(bh * 0.74); box(c, bx - r, y0 + j, r * 2, 1, "#031018"); } c.globalAlpha = 1; }
    for (let j = 0; j < Math.min(show, H - sea); j++) { const off = Math.round(Math.sin(j * 0.7 + t * 1.6) * (0.6 + j * 0.05)); if ((j + Math.floor(t * 2)) % 7 === 6) continue; c.globalAlpha = Math.max(0, (0.42 - j / 110) * (0.25 + 0.75 * p)); c.drawImage(bell, 0, show - 1 - j, bell.width, 1, x0 + off, sea + j, bell.width, 1); } c.globalAlpha = 1;
    box(c, x0 - 3, sea, bell.width + 6, 1, mix("#0a3040", "#8ae0cc", p)); for (let i = 0; i < 26; i++) { const y = sea + 2 + ((i * i * 3) % Math.max(8, H - sea)), w = 5 + speck(i, 3) * 16, x = (speck(i, 5) * (W + 40) + Math.sin(t * 0.5 + i) * 6) % (W + 40) - 20; c.globalAlpha = 0.5 * p * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i))); box(c, x, y, w, 1, "#9affe0"); } c.globalAlpha = 1;
    const wordy = (x: number, y: number) => (tall ? (y > H * 0.42 ? 0 : 1) : Math.max(0, Math.min(1, (x / W - 0.46) / 0.08)));
    // Lost minutes: they come up out of the water, one after the other, each with its light below it.
    for (let i = 0; i < 46; i++) { const u = (t * (0.035 + speck(i, 21) * 0.03) + speck(i, 22)) % 1, x = speck(i, 23) * W + Math.sin(t * 0.7 + i * 2.1) * 5, y = sea + 10 - u * (sea * 0.9); let a = Math.sin(Math.PI * u) * Math.max(0, Math.min(1, p * 2.2 - speck(i, 24))); if (a <= 0.03) continue; const big = i % 5 === 0; a *= wordy(x, y); if (a <= 0.03) continue; c.globalAlpha = a * 0.28; box(c, x - 1, y - 1, big ? 5 : 3, big ? 5 : 3, "#ffc85a"); c.globalAlpha = a; box(c, x, y, big ? 3 : 1, big ? 3 : 1, "#ffe6a0"); if (big) { c.globalAlpha = a; box(c, x + 1, y, 1, 2, "#6a3a18"); box(c, x + 1, y + 1, 2, 1, "#6a3a18"); } c.globalAlpha = a * 0.35 * (1 - u); box(c, x, sea + 4 + u * 24, big ? 3 : 1, 1, "#ffd27a"); } c.globalAlpha = 1;
    // The Ferryman has been waiting. He does not say for whom.
    const fx = tall ? Math.round(W * 0.13) : bx + 12, fy = sea + 10 + Math.round(Math.sin(t * 1.1) * 1.2); box(c, fx - 15, fy, 31, 2, INK); box(c, fx - 13, fy + 2, 27, 2, INK); box(c, fx - 14, fy, 29, 1, mix("#1a2a30", "#5a8a80", p)); box(c, fx - 17, fy - 3, 3, 4, INK); box(c, fx + 15, fy - 3, 3, 4, INK);
    box(c, fx - 4, fy - 12, 7, 12, INK); box(c, fx - 3, fy - 16, 5, 5, INK); box(c, fx - 5, fy - 17, 9, 2, INK); box(c, fx + 2, fy - 11, 1, 9, mix("#0a2028", "#3aa090", p)); box(c, fx - 9, fy - 20, 1, 27, "#1a1410"); box(c, fx + 11, fy - 14, 1, 14, "#1a1410"); c.globalAlpha = 0.25 + 0.05 * Math.sin(t * 5); box(c, fx + 7, fy - 16, 9, 9, "#ff9a3a"); c.globalAlpha = 1; box(c, fx + 10, fy - 13, 3, 4, "#ffd27a"); c.globalAlpha = 0.5; for (let j = 0; j < 5; j++) box(c, fx + 9 + Math.sin(t * 2 + j) * 1.5, fy + 6 + j * 2, 4 - (j >> 1), 1, "#ffb04a"); c.globalAlpha = 1;
    // The old pier in front.
    const plank = mix("#0a1a22", "#1c4048", p); box(c, 0, pier, W, H - pier, "#040c14"); for (let j = 0, y = pier + 2; y < H; j++, y += 8) for (let x = -((j * 17) % 40); x < W; x += 40) { box(c, x, y, 39, 7, mix(plank, "#02080e", 0.2 + 0.3 * speck(x + j * 31, j))); box(c, x, y, 39, 1, mix(plank, "#7affda", 0.1 + 0.3 * p * Math.max(0, 1 - Math.abs(x - bx) / 150))); box(c, x + 2, y + 3, 1, 1, "#02080e"); box(c, x + 35, y + 3, 1, 1, "#02080e"); }
    box(c, 0, pier - 2, W, 4, INK); box(c, 0, pier - 1, W, 2, mix("#123038", "#3a8a80", p)); box(c, 0, pier - 1, W, 1, mix("#1d4a50", "#a8ffe0", p * 0.8)); for (let x = 22; x < W; x += 74) { box(c, x - 1, pier - 9, 7, 12, INK); box(c, x, pier - 8, 5, 11, mix("#0e2830", "#2a605c", p)); box(c, x, pier - 8, 5, 1, mix("#1d4a50", "#a8ffe0", p)); }
    // Behind the words it is darker, in dots like everything here.
    if (this.shade.width !== W || this.shade.height !== H) { this.shade = surface(W, H); const q = pen(this.shade), im = q.createImageData(W, H), N = 10; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = tall ? (y / H - 0.42) / 0.1 : 1 - (x / W - 0.2) / 0.34, v = Math.floor(Math.max(0, Math.min(1, u)) * N + DOT[(y & 3) * 4 + (x & 3)] / 16) / N, i = (y * W + x) * 4; im.data[i] = 2; im.data[i + 1] = 9; im.data[i + 2] = 16; im.data[i + 3] = Math.min(1, v) * 176; } q.putImageData(im, 0, 0); }
    c.drawImage(this.shade, 0, 0);
    if (!this.who) return;
    const f = speciesAtlas(this.who, this.look).frames, img = f.idle[Math.floor(t * 8) % f.idle.length]; let edge = this.rim.get(img); if (!edge) { edge = surface(img.width, img.height); const q = pen(edge); q.drawImage(img, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#8affd8"; q.fillRect(0, 0, img.width, img.height); this.rim.set(img, edge); }
    const x = gx - (tall ? 40 : 34) - (SP_W >> 1), y = pier - 1 - SP_FOOT; c.globalAlpha = 0.45; box(c, x + (SP_W >> 1) - 20, pier - 1, 38, 2, "#02080e"); c.globalAlpha = Math.min(1, p * 1.5); c.drawImage(edge, x + 1, y); c.drawImage(edge, x + 1, y - 1); c.globalAlpha = 1; c.drawImage(img, x, y);
  }
}
