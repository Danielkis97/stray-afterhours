// A very wide screen would show the night further than its enemies stand off when they come. So the picture of a night ends
// where it does on a common wide screen (gfx/renderer spanOf), and two houses stand at its sides, painted once per window in the same pixels.
import { Room, speck, type Lamp } from "../ui/stage";
import { darken, mix } from "./pixel";

const EDGE = 15; // the corner stones towards the picture
/** One house, seen from the street. `x` runs from the picture outwards, so that both sides are built alike and yet differ. */
function house(w: number, h: number, left: boolean): HTMLCanvasElement {
  const r = new Room(w, h), at = (x: number, n = 1) => (left ? w - x - n : x), seed = left ? 3 : 11, lamps: Lamp[] = [], wall = left ? "#5a4a86" : "#7a4a5c", stone = "#8c84ac";
  const bar = (x: number, y: number, n: number, m: number, c: string) => r.rect(at(x, n), y, n, m, c);
  r.tex("brick", wall, 0, 0, w, h, 0.5);
  // Storeys: a ledge with its shadow, and windows between, some of them awake.
  const high = 92, top = (h % high) - high + 26;
  for (let f = 0, y = top; y < h; f++, y += high) {
    bar(0, y, w, 6, stone); bar(0, y, w, 1, mix(stone, "#fff2d0", 0.5)); bar(0, y + 5, w, 1, darken(stone, 0.6)); r.shade(0, y + 6, w, 4, 0.4);
    for (let i = 0, x = EDGE + 23; x + 28 < w + 14; i++, x += 50) {
      const wy = y + 26, lit = speck(i * 5 + seed, f * 3 + seed), on = lit > 0.52, glass = on ? (lit > 0.86 ? "#8ad8c8" : lit > 0.72 ? "#f0a060" : "#ffc868") : "#2a2a52";
      bar(x - 4, wy - 5, 36, 4, stone); bar(x - 4, wy - 5, 36, 1, mix(stone, "#fff2d0", 0.4)); bar(x - 2, wy - 1, 32, 46, "#171026"); bar(x, wy + 1, 28, 42, glass);
      if (on) { bar(x, wy + 1, 28, 8, mix(glass, "#fff6da", 0.35)); bar(x, wy + 33, 28, 10, mix(glass, "#7a3a5a", 0.45)); } else { for (let k = 0; k < 9; k++) bar(x + 4 + k, wy + 26 - k * 2, 2, 2, "#4a4a86"); }
      const c = Math.floor(speck(i + 31, f + seed) * 5); // what stands behind it
      if (on && c === 0) { bar(x + 9, wy + 26, 11, 17, "#2a1830"); bar(x + 9, wy + 20, 3, 6, "#2a1830"); bar(x + 17, wy + 20, 3, 6, "#2a1830"); bar(x + 9, wy + 23, 11, 5, "#2a1830"); bar(x + 20, wy + 35, 5, 2, "#2a1830"); bar(x + 24, wy + 29, 2, 7, "#2a1830"); } // a cat on the sill
      else if (on && c === 1) { bar(x + 10, wy + 34, 9, 9, "#8a4a3a"); for (const [q, v, n] of [[13, 24, 3], [8, 27, 5], [16, 28, 5], [11, 30, 8]]) bar(x + q, wy + v, n, 3, "#2f6a4a"); } // a plant
      else if (on && c === 2) { for (const q of [0, 20]) { bar(x + q, wy + 1, 8, 42, "#9a3a5c"); bar(x + q + 2, wy + 1, 1, 42, "#c8587a"); bar(x + q + 6, wy + 1, 1, 42, "#6a2444"); } } // curtains
      bar(x + 13, wy + 1, 2, 42, "#171026"); bar(x, wy + 20, 28, 2, "#171026"); bar(x - 5, wy + 45, 38, 5, stone); bar(x - 5, wy + 45, 38, 1, mix(stone, "#fff2d0", 0.45)); bar(x - 5, wy + 49, 38, 1, darken(stone, 0.6)); r.shade(at(x - 3, 34), wy + 50, 34, 3, 0.4);
      if (on) lamps.push({ x: at(x + 14, 0), y: wy + 24, r: 58, ry: 64, col: glass, a: 0.95 });
    }
  }
  // A pipe down the wall, and the corner of cut stones with the thin gold line the frames of the game have.
  if (w > 60) { const x = EDGE + 5; bar(x, 0, 5, h, "#4a4668"); bar(x + 1, 0, 1, h, "#8a86b0"); bar(x + 4, 0, 1, h, "#221c38"); for (let y = top + 14; y < h; y += high) { bar(x - 1, y, 7, 4, "#5c5880"); bar(x - 1, y + 3, 7, 1, "#221c38"); } }
  for (let y = top - high, i = 0; y < h; y += 23, i++) { const n = i % 2 ? EDGE : EDGE - 4, c = mix(stone, "#5a5080", speck(i, seed) * 0.5); r.shade(at(n, 3), y, 3, 23, 0.35); bar(0, y, n, 22, c); bar(0, y, n, 1, mix(c, "#fff2d0", 0.5)); bar(0, y + 21, n, 1, darken(c, 0.4)); bar(0, y + 22, n, 1, "#171026"); }
  // A lantern on the corner, one storey up from the street.
  if (w > 44) { const y = h - 150, x = EDGE + 1; bar(x, y, 13, 2, "#171026"); bar(x + 9, y + 2, 1, 5, "#171026"); bar(x + 5, y + 7, 9, 2, "#171026"); bar(x + 4, y + 9, 11, 14, "#171026"); bar(x + 6, y + 10, 7, 12, "#ffcf6a"); bar(x + 8, y + 12, 3, 8, "#fff6d8"); bar(x + 5, y + 23, 9, 2, "#171026"); lamps.push({ x: at(x + 9, 0), y: y + 16, r: 96, col: "#ffb45a", a: 1.15 }); }
  r.light("#3a3466", lamps);
  for (let x = 0; x < w; x++) { const a = Math.max(0, x / w - 0.35) * 0.9; for (let y = 0; y < h; y += 2) if (a > 0) { r.shade(at(x), y, 1, 1, Math.min(0.7, a)); r.shade(at(x), y + 1, 1, 1, Math.min(0.7, a * 0.8)); } } // darker away from the picture
  bar(0, 0, 1, h, "#0a0814"); bar(1, 0, 1, h, "#d8a040"); bar(2, 0, 1, h, "#7a4a20"); return r.img;
}

let el: HTMLElement | null = null, was = "";
/** Puts the houses beside the picture; `side` 0 takes them away. All in pixels of the page, `k` is how large one of ours is. */
export function wings(side: number, high: number, k: number, after: HTMLElement) {
  const key = side > 0 ? `${side}x${high}x${k}` : ""; if (key === was) return; was = key;
  if (!key) { if (el) el.style.display = "none"; return; }
  if (!el) { el = document.createElement("div"); el.className = "wings"; el.setAttribute("aria-hidden", "true"); after.after(el); }
  el.style.display = ""; el.replaceChildren(); const w = Math.ceil(side / k), h = Math.ceil(high / k);
  for (const left of [true, false]) { const c = house(w, h, left); c.style.width = `${w * k}px`; c.style.height = `${h * k}px`; c.style[left ? "right" : "left"] = `calc(100% - ${side}px)`; el.append(c); }
}
