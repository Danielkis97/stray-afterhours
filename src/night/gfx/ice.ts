// A frozen enemy: its own picture turned to ice (cold tones that keep the modelling, a bright frosted rim, a glint
// across the body) with crystals grown up round its feet. Built once per picture and kept.
import { pen } from "./surface";
const cache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const TONES = [[16, 34, 78], [34, 82, 148], [66, 146, 214], [122, 202, 246], [190, 236, 255], [244, 253, 255]];

/** `ax`, `ay`: the foot point inside the picture, `wide`: how wide the body stands. */
export function iced(img: HTMLCanvasElement, ax: number, ay: number, wide: number): HTMLCanvasElement {
  const hit = cache.get(img);
  if (hit) return hit;
  const w = img.width, h = img.height, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = pen(cv); c.drawImage(img, 0, 0);
  const D = c.getImageData(0, 0, w, h), d = D.data, solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 128;
  const rim: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && !(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) rim.push((y * w + x) * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (!d[i + 3]) continue;
    const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, glint = (((x + y - ax) % 26) + 26) % 26 < 3 ? 1 : 0;
    const t = TONES[Math.min(5, Math.floor(l * 5.4 + 0.75) + glint)];
    d[i] = d[i] * 0.2 + t[0] * 0.8; d[i + 1] = d[i + 1] * 0.2 + t[1] * 0.8; d[i + 2] = d[i + 2] * 0.2 + t[2] * 0.8;
  }
  for (const i of rim) { d[i] = 206; d[i + 1] = 244; d[i + 2] = 255; }
  c.putImageData(D, 0, 0);
  // Crystals: upright wedges, dark flank and bright flank, tallest at the sides. Nothing grows under a flyer.
  const n = wide ? Math.max(5, Math.round(wide / 5)) : 0;
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1) * 2 - 1, x0 = Math.round(ax + u * wide * 0.5), tall = Math.round(4 + Math.abs(u) * 7 + ((k * 7) % 4)), lean = Math.round(u * 3), half = 2 + (k % 2);
    for (let j = 0; j < tall; j++) {
      const r = half * (1 - j / tall), cx = x0 + Math.round(lean * j / tall), y = ay + 1 + (k % 2) - j;
      for (let x = Math.ceil(-r); x <= r; x++) { c.fillStyle = x < 0 ? "#f4fdff" : x < r * 0.6 ? "#8ed8fa" : "#3a86cc"; c.fillRect(cx + x, y, 1, 1); }
    }
    c.fillStyle = "#ffffff"; c.fillRect(x0 + lean, ay + 1 + (k % 2) - tall, 1, 1);
  }
  cache.set(img, cv);
  return cv;
}
