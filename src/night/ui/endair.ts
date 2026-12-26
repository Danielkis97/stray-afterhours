// What moves in the picture behind the last page: rain in the wet alley, leaves and swaying lanterns on the roof, dust in
// a keeper's room, and after a won city the morning itself. In the raster of the scenes (public/brand/scene, 360 x 201).
import { pen } from "../gfx/surface";
import { Morning } from "./dawn";
import { Deep } from "./deep";
import { speck } from "./stage";

export const SCENE_W = 360, SCENE_H = 201;
/** One size for every painted scene: whole screen pixels, a little wider than the window so that the picture can drift. */
export function fitScene(w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1) {
  const k = Math.ceil(Math.max(((w + 56) * dpr) / SCENE_W, (h * dpr) / SCENE_H)) / dpr, x = Math.round(((w - SCENE_W * k) / 2) * dpr) / dpr, y = Math.round(((h - SCENE_H * k) / 2) * dpr) / dpr;
  for (const [n, v] of [["w", SCENE_W * k], ["x", x], ["y", y]] as const) document.documentElement.style.setProperty(`--scene-${n}`, `${v}px`);
  return { k, x, y };
}
export type Air = "rain" | "leaves" | "dust" | "dawn" | "deep";
export function endAir(box: HTMLElement, kind: Air, calm: boolean) {
  const cv = document.createElement("canvas"); cv.className = `end-air ${kind}`; cv.setAttribute("aria-hidden", "true"); box.prepend(cv);
  const day = kind === "dawn" ? new Morning(cv, null, undefined) : kind === "deep" ? new Deep(cv, null, undefined) : null; if (day) day.p = 1; let was = 0; const t0 = performance.now();
  const frame = (now: number) => {
    if (!cv.isConnected) return; if (!calm) requestAnimationFrame(frame); if (now - was < 50) return; const t = (now - t0) / 1000, dt = Math.min(0.1, (now - was) / 1000); was = now;
    if (day) { day.draw(t, dt); return; }
    const { k, x, y } = fitScene(); if (cv.width !== SCENE_W) { cv.width = SCENE_W; cv.height = SCENE_H; } Object.assign(cv.style, { width: `${SCENE_W * k}px`, height: `${SCENE_H * k}px`, left: `${x}px`, top: `${y}px` });
    const c = pen(cv), dot = (px: number, py: number, w: number, h: number, a: number, col: string) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(Math.round(px), Math.round(py), w, h); }; c.clearRect(0, 0, SCENE_W, SCENE_H);
    if (kind === "rain") {
      for (let i = 0; i < 90; i++) { const v = 150 + speck(i, 1) * 130, far = v < 200, py = ((t * v + speck(i, 2) * 260) % 240) - 20, px = (speck(i, 3) * 380 - py * 0.06 + 400) % 380 - 10; dot(px, py, 1, far ? 5 : 9, far ? 0.16 : 0.3, "#b8c4ff"); }
      for (let i = 0; i < 16; i++) { const u = (t * 1.3 + speck(i, 5)) % 1, n = Math.floor(t * 1.3 + speck(i, 5)), px = speck(i, n + 9) * 350, py = 142 + speck(i, n + 31) * 56, r = 1 + Math.floor(u * 4); dot(px - r, py, 1, 1, 0.5 * (1 - u), "#c8d4ff"); dot(px + r, py, 1, 1, 0.5 * (1 - u), "#c8d4ff"); dot(px - r + 1, py - 1, r * 2 - 1, 1, 0.22 * (1 - u), "#c8d4ff"); }
      const f = Math.sin(t * 11) * Math.sin(t * 2.3) > 0.72 ? 0.02 : 0.1 + 0.03 * Math.sin(t * 3); c.globalCompositeOperation = "lighter"; for (const [r, q] of [[26, 0.5], [16, 0.8], [8, 1]]) for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); dot(163 - w, 33 + j, w * 2 + 1, 1, f * q, "#ffd890"); } c.globalCompositeOperation = "source-over";
    } else if (kind === "leaves") {
      for (let i = 0; i < 22; i++) { const u = (t * (0.05 + speck(i, 1) * 0.05) + speck(i, 2)) % 1, px = u * 400 - 20, py = speck(i, 3) * 150 + u * 60 + Math.sin(t * 1.6 + i * 2) * 6, turn = Math.floor(t * 5 + i) % 3; dot(px, py, turn ? 2 : 1, turn === 1 ? 1 : 2, 0.9, ["#e8703a", "#c8407a", "#ffb04a"][i % 3]); }
      c.globalCompositeOperation = "lighter"; for (const [lx, ly, r] of [[44, 16, 15], [74, 35, 11], [95, 49, 9], [113, 56, 8], [299, 54, 8], [316, 56, 8]]) for (const q of [1, 0.72, 0.45]) { const a = 0.035 + 0.02 * Math.sin(t * 2.1 + lx), R = Math.round(r * q); for (let j = -R; j <= R; j++) { const w = Math.round(Math.sqrt(R * R - j * j)); dot(lx - w, ly + j, w * 2 + 1, 1, a, "#ffb04a"); } } c.globalCompositeOperation = "source-over";
    } else for (let i = 0; i < 40; i++) { const u = (t * (0.02 + speck(i, 1) * 0.03) + speck(i, 2)) % 1, a = Math.sin(u * Math.PI) * (0.25 + 0.35 * speck(i, 4)); dot(speck(i, 3) * SCENE_W + Math.sin(t * 0.6 + i) * 5, 200 - u * 190, 1, 1, a, "#fff0c8"); }
    c.globalAlpha = 1;
  };
  if (calm) frame(performance.now() + 1000); else requestAnimationFrame(frame);
}
