// How a street enemy goes down, by what brought it down: thrown back with a tumble, broken as ice, blown away as ash, or
// melted into a puddle. Drawn from the enemy's own picture, in whole pixels.
type Ctx = CanvasRenderingContext2D;
export type Body = { img: HTMLCanvasElement; pale: HTMLCanvasElement; dark: HTMLCanvasElement; tint: HTMLCanvasElement; ax: number; ay: number; w: number; h: number; top: number; wide: number };
export type Fall = "frost" | "fire" | "toxic" | "hit";
const R = Math.round, dice = (i: number) => ((i * 0.61803) % 1 + 1) % 1;

const washed = new WeakMap<HTMLCanvasElement, Record<string, HTMLCanvasElement>>();
/** The picture under a coat of one colour, its own light and shade still showing through. */
export function wash(img: HTMLCanvasElement, col: string, a: number) {
  let m = washed.get(img); if (!m) washed.set(img, (m = {}));
  if (!m[col]) { const cv = (m[col] = document.createElement("canvas")); cv.width = img.width; cv.height = img.height; const c = cv.getContext("2d")!; c.drawImage(img, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); }
  return m[col];
}
/** k 0..1; face -1 or 1; (ux, uy, force) the blow that did it. */
export function drawFallen(c: Ctx, x: number, y: number, b: Body, k: number, face: number, how: Fall, ux: number, uy: number, force: number) {
  c.save(); c.translate(x, y); if (face < 0) { c.scale(-1, 1); ux = -ux; }
  const L = -b.ax, T = -b.ay, top = Math.max(0, b.ay - b.top), foot = b.ay + 1, tall = foot - top;
  if (how === "frost") {
    if (k < 0.16) { c.drawImage(k < 0.07 ? b.pale : b.tint, L + R(Math.sin(k * 200)), T); c.restore(); return; }
    const q = (k - 0.16) / 0.84, x0 = b.ax - (b.wide >> 1), cw = Math.max(3, Math.ceil(b.wide / 3)), ch = Math.max(3, Math.ceil(tall / 3));
    for (let i = 0; i < 9; i++) { // nine hard pieces, each falls, slides and lies
      const gx = i % 3, gy = Math.floor(i / 3), sx = Math.max(0, x0 + gx * cw), sy = top + gy * ch, w = Math.min(cw, b.w - sx), h = Math.min(ch, b.h - sy); if (w <= 0 || h <= 0) continue;
      const out = (gx - 1 + (dice(i + 3) - 0.5) * 0.9) * 20 + ux * 12, up = 16 + dice(i * 7 + 1) * 18 + (2 - gy) * 5, drop = (2 - gy) * ch, t = Math.min(1, q * 1.5), dy = Math.min(drop, -up * t * 2 + (up * 2 + drop) * t * t);
      c.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1; c.drawImage(b.tint, sx, sy, w, h, R(L + sx + out * Math.sqrt(t)), R(T + sy + dy), w, h);
      if (t < 1 || i % 2) { c.fillStyle = "#f4fdff"; c.fillRect(R(L + sx + out * Math.sqrt(t)), R(T + sy + dy), 2, 1); }
    }
  } else if (how === "fire") {
    for (let row = top; row < foot; row += 2) { // charred from the feet up, then row by row away with the wind
      const up = (foot - row) / tall, q = k * 1.75 - up * 0.72; if (q >= 1) continue;
      const away = Math.max(0, q - 0.3) / 0.7, dx = R(away * away * (14 + dice(row) * 22) * (ux < 0 ? -1 : 1)), dy = -R(away * away * (6 + dice(row + 5) * 12));
      c.globalAlpha = 1 - away * away; const img = q > 0.08 ? b.dark : b.img;
      if (away < 0.35) c.drawImage(img, 0, row, b.w, 2, L + dx, T + row + dy, b.w, 2);
      else for (let s = 0; s < b.w; s += 3) if (dice(s * 3 + row) > away) c.drawImage(img, s, row, 2, 2, L + s + dx + R(dice(s + row) * away * 8), T + row + dy - R(dice(s * 5 + row) * away * 9), 2, 2);
      if (q > 0.02 && q < 0.2) { c.globalAlpha = q < 0.12 ? 1 : 0.6; c.drawImage(b.tint, 0, row, b.w, q < 0.12 ? 2 : 1, L, T + row, b.w, q < 0.12 ? 2 : 1); } // the glowing edge
    }
  } else if (how === "toxic") {
    const q = Math.min(1, k * 1.25), w = R((b.wide >> 1) * (0.4 + q * 0.9)), h = Math.max(2, R(w * 0.34)), fade = k > 0.75 ? (1 - k) / 0.25 : 1;
    c.globalAlpha = 0.9 * fade; for (let j = -h; j <= h; j++) { const s = R(w * Math.sqrt(1 - (j / (h + 0.5)) ** 2)); c.fillStyle = j < -h * 0.3 ? "#c8f08a" : j < h * 0.4 ? "#6ac04a" : "#2e6a34"; c.fillRect(-s, j, s * 2, 1); }
    const left = 1 - q * q; // what still stands sinks into it, and every column runs down on its own
    if (left > 0.05) for (let s = 0; s < b.w; s += 2) { const own = Math.max(0, left - dice(s) * q * 0.35), hh = Math.max(1, R(tall * own)); c.drawImage(k < 0.1 ? b.pale : q > 0.25 ? b.tint : b.img, s, top, 2, tall, L + s + R(Math.sin(s + k * 20) * q), -hh, 2, hh); }
    c.fillStyle = "#e8ffb0"; for (let i = 0; i < 4; i++) { const u = (k * 2.2 + i * 0.27) % 1; c.globalAlpha = (1 - u) * fade; c.fillRect(R((dice(i * 3) - 0.5) * w * 1.6), -R(u * 9), 2, 2); }
  } else { // thrown back along the blow: one tumble in the air, a bounce, dust
    const far = (12 + force * 22), fly = Math.min(1, k / 0.62), hop = fly < 1 ? Math.sin(fly * Math.PI) * (13 + force * 9) : Math.sin(((k - 0.62) / 0.38) * Math.PI) * 3, turn = Math.min(3, Math.floor(fly * 4)) * (ux < 0 ? -1 : 1), mid = tall / 2;
    const dx = R(ux * far * Math.sqrt(k)), dy = R(uy * far * 0.7 * Math.sqrt(k));
    c.globalAlpha = 0.35 * (1 - k); c.fillStyle = "#0b0c16"; const sh = Math.max(3, (b.wide >> 1) - 3 - R(hop * 0.3)); c.fillRect(dx - sh, dy - 1, sh * 2, 2); c.fillRect(dx - sh + 2, dy - 2, sh * 2 - 4, 4);
    c.globalAlpha = k > 0.72 ? (1 - k) / 0.28 : 1; c.save(); c.translate(dx, dy - R(hop) - R(fly < 1 ? mid : mid * 0.55)); c.rotate((turn * Math.PI) / 2); if (fly >= 1) c.scale(1, 0.7);
    c.drawImage(k < 0.13 ? b.pale : b.img, L, R(T + mid)); c.restore();
    if (k > 0.55) { const u = (k - 0.55) / 0.45; c.fillStyle = "#c8c0b8"; for (let i = 0; i < 6; i++) { c.globalAlpha = (1 - u) * 0.7; const s = i < 3 ? 3 : 2; c.fillRect(dx + R((i - 2.5) * (3 + u * 5)), dy - R(dice(i) * 5 * u) - 1, s, s); } }
  }
  c.restore(); c.globalAlpha = 1;
}
