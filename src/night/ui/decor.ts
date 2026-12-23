// Furniture several sets share: papers, plates, signs, lamps.
import { mix, type Color } from "../gfx/pixel";
import { speck, sew, type Room } from "./stage";

export const PAPER = "#efe4c8", PAPER_L = "#fff8e4", PAPER_D = "#cbb78c", INK = "#0c0816";
/** Cut corners and a hard two-step edge, for everything that is a plate, a paper or a sign. */
export function slab(r: Room, x: number, y: number, w: number, h: number, face: Color, hi: Color, lo: Color, cut = 1) {
  r.rect(x + cut, y, w - cut * 2, h, INK); r.rect(x, y + cut, w, h - cut * 2, INK); r.rect(x + 1 + (cut > 1 ? 1 : 0), y + 1, w - 2 - (cut > 1 ? 2 : 0), h - 2, face); if (cut > 1) r.rect(x + 1, y + 2, w - 2, h - 4, face);
  r.rect(x + 2, y + 1, w - 4, 1, hi); r.rect(x + 1, y + 2, 1, h - 4, hi); r.rect(x + 2, y + h - 2, w - 4, 1, lo); r.rect(x + w - 2, y + 2, 1, h - 4, lo);
}
/** Old paper: fibres, a fold, a stain, bitten edges. */
export function paper(r: Room, x: number, y: number, w: number, h: number, seed: number, face: Color = PAPER) {
  slab(r, x, y, w, h, face, mix(face, "#ffffff", 0.6), mix(face, "#7a5a30", 0.42), 2);
  for (let i = 0; i < (w * h) / 90; i++) { const px = x + 3 + Math.floor(speck(i, seed) * (w - 8)), py = y + 3 + Math.floor(speck(i, seed + 9) * (h - 7)); r.rect(px, py, speck(i, seed + 2) > 0.5 ? 2 : 1, 1, mix(face, speck(i, seed + 4) > 0.4 ? "#a8854a" : "#ffffff", 0.22)); }
}
export function pin(r: Room, x: number, y: number, col: Color) { r.rect(x, y + 1, 6, 4, INK); r.rect(x + 1, y, 4, 6, INK); r.rect(x + 1, y + 1, 4, 4, col); r.rect(x + 2, y + 1, 2, 1, mix(col, "#ffffff", 0.7)); r.rect(x + 1, y + 4, 4, 1, mix(col, "#1a1030", 0.4)); r.rect(x + 3, y + 6, 1, 2, "#0c081688"); }
export function wood(r: Room, x: number, y: number, w: number, h: number, seed: number, col: Color = "#7a5138") {
  slab(r, x, y, w, h, col, mix(col, "#ffe0b0", 0.5), mix(col, "#1a1030", 0.5), 1); r.boards(x + 2, y + 2, w - 4, h - 4, col, Math.max(8, Math.min(13, Math.round((h - 4) / Math.max(1, Math.round((h - 4) / 11))))), false, seed);
}
export function metal(r: Room, x: number, y: number, w: number, h: number, col: Color = "#565a7c") {
  slab(r, x, y, w, h, col, mix(col, "#ffffff", 0.45), mix(col, "#0c0816", 0.45), 2); r.rect(x + 2, y + 2, w - 4, Math.max(1, Math.floor(h * 0.3)), mix(col, "#ffffff", 0.08)); for (const [a, b] of [[3, 3], [w - 5, 3], [3, h - 5], [w - 5, h - 5]]) { r.rect(x + a, y + b, 2, 2, mix(col, "#0c0816", 0.5)); r.rect(x + a, y + b, 1, 1, mix(col, "#ffffff", 0.6)); }
}
/** A bare bulb on a cord, or a tin shade; the light itself comes from Room.light. */
export function bulb(r: Room, x: number, top: number, y: number, shade: Color | null = "#3a6a6a") {
  r.rect(x, top, 1, y - top, "#14101e"); if (shade) { r.rect(x - 2, y - 3, 5, 3, mix(shade, "#0c0816", 0.35)); for (let i = 0; i < 6; i++) { r.rect(x - 3 - i, y + i, 7 + i * 2, 1, mix(shade, i < 2 ? "#ffffff" : "#0c0816", i < 2 ? 0.25 : i * 0.05)); r.rect(x - 3 - i, y + i, 1, 1, INK); r.rect(x + 3 + i, y + i, 1, 1, INK); } r.rect(x - 9, y + 6, 19, 1, INK); r.rect(x - 3, y + 6, 7, 2, "#fff6d0"); r.rect(x - 2, y + 8, 5, 1, "#ffd27a"); }
  else { r.rect(x - 1, y - 2, 3, 2, "#4a4058"); r.rect(x - 2, y, 5, 4, "#fff6d0"); r.rect(x - 1, y + 4, 3, 1, "#ffd27a"); }
}
/** Coloured bulbs on a sagging wire. */
export function fairy(r: Room, x0: number, x1: number, y: number, sag: number, lit: boolean, step = 13) {
  const C = ["#ff5a9a", "#ffd25c", "#5af0e0", "#ff8a3a", "#b98aff"], n = Math.max(2, Math.floor((x1 - x0) / step));
  for (let x = Math.round(x0); x < x1; x++) { const t = ((x - x0) / (x1 - x0)) * 4 % 1; r.rect(x, y + Math.round(4 * t * (1 - t) * sag), 1, 1, "#14101e"); }
  for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * (i + 0.5)) / (n + 1)), t = ((x - x0) / (x1 - x0)) * 4 % 1, Y = y + Math.round(4 * t * (1 - t) * sag) + 1, c = C[i % 5]; r.rect(x - 1, Y, 3, 1, "#2a2438"); r.rect(x - 1, Y + 1, 3, 3, lit ? c : mix(c, "#1a1030", 0.5)); r.rect(x, Y + 4, 1, 1, lit ? c : mix(c, "#1a1030", 0.5)); if (lit) r.rect(x - 1, Y + 1, 1, 1, "#ffffff"); }
}
sew("paper", (r, seed) => paper(r, 0, 0, r.w, r.h, seed));
/** The board under a thing in an upright list, so that it scrolls with it. */
sew("shelf", (r, _s, _a, tall) => { if (tall) r.beam(0, r.h - 6, r.w, 6, "#8a5638"); });
sew("wood", (r, seed) => wood(r, 0, 0, r.w, r.h, seed));
sew("metal", (r) => metal(r, 0, 0, r.w, r.h));
// A price tag hangs from a string: hole in the middle on top, corners cut away.
sew("tag", (r, seed) => { const c = r.c, w = r.w, m = w >> 1; paper(r, 0, 0, w, r.h, seed); for (let i = 0; i < 4; i++) { c.clearRect(0, i, 4 - i, 1); c.clearRect(w - 4 + i, i, 4 - i, 1); r.rect(4 - i, i, 1, 1, INK); r.rect(w - 5 + i, i, 1, 1, INK); } r.rect(m - 2, 2, 4, 4, "#b0402f"); r.rect(m - 1, 3, 2, 2, INK); });
