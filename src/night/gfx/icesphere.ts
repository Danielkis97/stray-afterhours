// The sphere of ice splinters round a cold skill: up to 66 of them turn at once, and each is a dark line of blocks with a
// bright one on top, half see-through. One splinter used to be some sixty rectangles, in every picture. Now every way it
// can lie (32), each of its four lengths and how far in front it is (8 steps) is laid down once, the first time it is
// needed, on one sheet per level.
import { pen, surface } from "./surface";

type C = CanvasRenderingContext2D;
type Sheet = { img: HTMLCanvasElement; c: C; w: number; h: number; done: Uint8Array };
const WAYS = 32, TONES = 8, INK = [0x14, 0x28, 0x5a], FRONT = [255, 255, 255], EDGE = [0xbf, 0xf0, 0xff], BACK = [0x9a, 0xe8, 0xff];
const sheets = new Map<number, Sheet>();
const long = (i: number, level: number) => 3 + i * 1.5 + level * 0.3;
function sheet(level: number): Sheet {
  let s = sheets.get(level); if (s) return s; if (sheets.size > 3) sheets.clear();
  const w = Math.ceil(long(3, level)) * 2 + 3, h = Math.ceil(long(3, level) * 0.25) * 2 + 3, img = surface(w * WAYS, h * 4 * TONES);
  s = { img, c: pen(img), w, h, done: new Uint8Array(WAYS * 4 * TONES) }; sheets.set(level, s); return s;
}
/** Blocks over blocks, blended as the canvas would do it, so a splinter keeps its dense middle and its thin rim. */
function lay(s: Sheet, level: number, d: number, i: number, t: number) {
  const { w, h } = s, hw = w >> 1, hh = h >> 1, a = (d / WAYS) * Math.PI, len = long(i, level), n = Math.ceil(len * 2), tx = (-Math.sin(a) * len) / n, ty = (Math.cos(a) * 0.25 * len) / n, al = 0.55 + ((t + 0.5) / TONES) * 0.44, cell = new Float32Array(w * h * 4), out = s.c.createImageData(w, h);
  const dot = (x: number, y: number, q: number[]) => { const k = ((y + hh) * w + x + hw) * 4; for (let j = 0; j < 3; j++) cell[k + j] = cell[k + j] * (1 - al) + q[j] * al; cell[k + 3] = cell[k + 3] * (1 - al) + al; };
  for (let q = -n; q <= n; q++) { const x = Math.round(tx * q), y = Math.round(ty * q); for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) dot(x + u, y + v, INK); }
  for (let q = -n; q <= n; q++) dot(Math.round(tx * q), Math.round(ty * q), t >= TONES / 2 ? (Math.abs(q) < n / 2 ? FRONT : EDGE) : BACK);
  for (let k = 0; k < cell.length; k += 4) { const A = cell[k + 3]; if (A) { for (let j = 0; j < 3; j++) out.data[k + j] = Math.round(cell[k + j] / A); out.data[k + 3] = Math.round(A * 255); } }
  s.c.putImageData(out, d * w, (i * TONES + t) * h);
}
/** x, y: the middle on the canvas. */
export function iceSphere(c: C, x: number, y: number, rad: number, level: number, time: number) {
  const n = 18 + level * 6, rot = time * 1.6, s = sheet(level), hw = s.w >> 1, hh = s.h >> 1; c.globalAlpha = 1;
  for (let k = 0; k < n; k++) {
    const lat = ((k * 0.618) % 1) * Math.PI - Math.PI / 2, lon = k * 2.39996 + rot, cx = Math.cos(lat), depth = Math.sin(lon) * cx, i = k % 4;
    const d = ((Math.round((lon / Math.PI) * WAYS) % WAYS) + WAYS) % WAYS, t = Math.min(TONES - 1, Math.max(0, Math.floor(((depth + 1) / 2) * TONES))), at = (d * 4 + i) * TONES + t;
    if (!s.done[at]) { s.done[at] = 1; lay(s, level, d, i, t); }
    c.drawImage(s.img, d * s.w, (i * TONES + t) * s.h, s.w, s.h, Math.round(x + Math.cos(lon) * cx * rad) - hw, Math.round(y + Math.sin(lat) * rad * 0.75) - hh, s.w, s.h);
  }
  // Two white wind swooshes crossing the sphere, as stepped pixel arcs.
  c.globalAlpha = 0.8; c.fillStyle = "#ffffff";
  for (let k = 0; k < 2; k++) { const a0 = rot * 1.4 + k * Math.PI, tilt = k ? 0.5 : -0.4; for (let q = 0; q <= 24; q++) { const t = a0 + (q / 24) * 1.6, ex = Math.cos(t) * rad * 1.05, ey = Math.sin(t) * rad * 0.35; c.fillRect(Math.round(x + ex * Math.cos(tilt) - ey * Math.sin(tilt)), Math.round(y + ex * Math.sin(tilt) + ey * Math.cos(tilt)), q > 4 && q < 20 ? 2 : 1, 1); } }
  c.globalAlpha = 1;
}
