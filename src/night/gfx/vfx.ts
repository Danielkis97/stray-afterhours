import { Pix } from "./pixel";
import { hash2 } from "../core/rng";

// Hand-tuned palettes per element: core, hot, mid, edge, smoke.
const PAL: Record<string, string[]> = {
  fire: ["#ffffff", "#fff2a0", "#ffb03a", "#e8501e", "#4a3438"],
  frost: ["#ffffff", "#e0f8ff", "#8ad8ff", "#3a8ad8", "#3a4a68"],
  volt: ["#ffffff", "#f0e4ff", "#c39bff", "#7a4ad8", "#3a3060"],
  toxic: ["#ffffff", "#e8ffb0", "#8cf05a", "#2e9a3a", "#2e4a34"],
  none: ["#ffffff", "#fff6e0", "#e8d8b8", "#a89a8a", "#4a4658"],
};
export const BOOM_FRAMES = 8;
const cache = new Map<string, HTMLCanvasElement[]>();

// Procedural 8-frame explosion: flash, fireball, breakup into smoke and debris.
export function boomFrames(el: string, radius: number): HTMLCanvasElement[] {
  const r = radius <= 14 ? 12 : radius <= 22 ? 20 : radius <= 34 ? 30 : radius <= 50 ? 44 : 62;
  const key = `${el}:${r}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const pal = PAL[el] ?? PAL.none;
  const size = r * 2 + 8, c = size / 2;
  const frames: HTMLCanvasElement[] = [];
  for (let f = 0; f < BOOM_FRAMES; f++) {
    const p = new Pix(size, size);
    const k = f / (BOOM_FRAMES - 1);
    const rad = r * (0.35 + 0.65 * Math.sqrt(k));
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - c, dy = (y + 0.5 - c) * 1.15, d = Math.hypot(dx, dy);
        const n = hash2(x >> 1, y >> 1, f * 7 + r) * 0.35 + hash2(x >> 2, y >> 2, f + 99) * 0.25;
        const edge = rad * (0.8 + n);
        if (d > edge) continue;
        const t = d / edge;
        // Holes open up in the later frames as the fireball breaks into smoke.
        if (k > 0.45 && hash2(x >> 1, y >> 1, f * 13 + 5) < (k - 0.45) * 1.4 * t) continue;
        let col: string;
        if (k < 0.15) col = t < 0.7 ? pal[0] : pal[1];
        else if (k < 0.45) col = t < 0.25 ? pal[0] : t < 0.5 ? pal[1] : t < 0.8 ? pal[2] : pal[3];
        else if (k < 0.75) col = t < 0.3 ? pal[2] : t < 0.7 ? pal[3] : pal[4];
        else col = t < 0.5 ? pal[3] : pal[4];
        p.set(x, y, col);
      }
    // Debris specks flying outward.
    for (let i = 0; i < 10; i++) {
      const a = hash2(i, r, 3) * Math.PI * 2, dist = rad * (0.9 + k * 0.7) * (0.7 + hash2(i, r, 9) * 0.5);
      p.set(c + Math.cos(a) * dist, c + Math.sin(a) * dist * 0.85, k < 0.6 ? pal[1] : pal[3]);
    }
    if (el === "frost" && k > 0.2) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.line(c, c, c + Math.cos(a) * rad * 1.1, c + Math.sin(a) * rad, pal[1]); }
    if (el === "volt" && k < 0.6) for (let i = 0; i < 5; i++) { const a = hash2(i, f, 4) * Math.PI * 2; let x0 = c, y0 = c; for (let s = 0; s < 4; s++) { const x1 = x0 + Math.cos(a + (hash2(s, i, f) - 0.5)) * rad * 0.35, y1 = y0 + Math.sin(a + (hash2(i, s, f) - 0.5)) * rad * 0.35; p.line(x0, y0, x1, y1, pal[0]); x0 = x1; y0 = y1; } }
    if (el === "toxic" && k > 0.3) for (let i = 0; i < 6; i++) p.disc(c + (hash2(i, f, 1) - 0.5) * rad * 1.6, c + (hash2(f, i, 2) - 0.5) * rad * 1.2, 1 + (i % 2), pal[2]);
    frames.push(p.canvas());
  }
  cache.set(key, frames);
  return frames;
}

const spr = new Map<string, HTMLCanvasElement>();
function make(key: string, w: number, h: number, paint: (p: Pix) => void, outline = true) {
  const hit = spr.get(key);
  if (hit) return hit;
  const p = new Pix(w, h);
  paint(p);
  if (outline) p.outline("#16121f");
  const c = p.canvas();
  spr.set(key, c);
  return c;
}

export function duck(frame: number, big = false) {
  const f = frame % 2;
  if (big)
    return make(`bigduck${f}`, 40, 36, (p) => {
      p.ball(20, 24, 15, 10, "#ffd84a", "#fff4a8", "#d8a020");
      p.ball(27, 12, 9, 8, "#ffd84a", "#fff4a8", "#d8a020");
      p.poly([[34, 12], [40, 14], [34, 17]], "#ff8a2a");
      p.rect(28, 9, 3, 3, "#16121f"); p.set(28, 9, "#ffffff");
      p.poly([[6, 20], [2, 14 - f * 2], [10, 18]], "#ffd84a");
      p.ellipse(18, 22, 7, 4, "#f0c030");
      for (let i = 0; i < 6; i++) p.set(6 + i * 5, 32, "#bff0ff");
    });
  return make(`duck${f}`, 14, 13, (p) => {
    p.ball(6, 8 - f, 5, 4, "#ffd84a", "#fff4a8", "#d8a020");
    p.ball(9, 4 - f, 3, 3, "#ffd84a", "#fff4a8", "#d8a020");
    p.poly([[11, 4 - f], [14, 5 - f], [11, 6 - f]], "#ff8a2a");
    p.set(9, 3 - f, "#16121f");
    p.set(1, 6 - f, "#ffd84a");
  });
}

export function orb(frame: number, evo: boolean) {
  return make(`orb${frame % 3}${evo}`, 14, 14, (p) => {
    const w = frame % 3;
    p.ball(7, 7, 6, 6, evo ? "#ff4a2a" : "#e8501e", "#ffb03a", "#8a1a10");
    p.ball(7, 7, 3.5, 3.5, "#fff2a0", "#ffffff", "#ffb03a");
    p.set(3 + w, 2, "#ffd25c"); p.set(11 - w, 3, "#ffb03a");
  });
}

export function seed() {
  return make("seed", 5, 6, (p) => { p.ellipse(2, 3, 2, 3, "#1a1a1a"); p.set(1, 2, "#8a8a8a"); });
}

export function turret(frame: number) {
  return make(`turret${frame % 2}`, 20, 22, (p) => {
    p.rect(4, 16, 12, 4, "#3a3e4a"); p.rect(6, 12, 2, 5, "#5a5e6a"); p.rect(12, 12, 2, 5, "#5a5e6a");
    p.ball(10, 9, 8, 6, "#3a8a3a", "#6aba5a", "#1a5a2a");
    p.ball(10, 8, 6, 4, "#e8484a", "#ff8a8a", "#a82a2a");
    p.set(8, 7, "#1a1a1a"); p.set(12, 9, "#1a1a1a"); p.set(10, 6, "#1a1a1a");
    p.rect(16, 7 + (frame % 2), 4, 2, "#2a2e3a");
  });
}

export function bladeWave() {
  return make("wave", 16, 26, (p) => {
    for (let i = 0; i < 26; i++) {
      const t = i / 25, x = Math.round(Math.sin(t * Math.PI) * 8);
      p.hline(4 + x - 2, i, 3 + Math.round(Math.sin(t * Math.PI) * 3), i % 5 ? "#d8f0ff" : "#ffffff");
    }
  });
}

// Three-frame flickering flame; "hell" is the white-blue evolution fire, "toxic" is green.
export function flame(frame: number, kind: "fire" | "hell" | "toxic" = "fire") {
  const pal = kind === "hell" ? ["#ffffff", "#ffe0f8", "#ff4fd8", "#8a2ad8"] : kind === "toxic" ? ["#f0ffd0", "#b8ff6a", "#5ad83a", "#2a7a2a"] : ["#fff6c0", "#ffd25c", "#ff8a2a", "#d8401a"];
  const f = frame % 3;
  return make(`flame${kind}${f}`, 10, 16, (p) => {
    const sway = [0, 1, -1][f];
    p.poly([[1, 15], [9, 15], [8 + sway, 8], [5 + sway, 1 + f], [2 + sway, 8]], pal[3]);
    p.poly([[2, 15], [8, 15], [7 + sway, 9], [5 + sway, 4 + f], [3 + sway, 9]], pal[2]);
    p.poly([[3, 15], [7, 15], [6 + sway, 11], [5 + sway, 7 + f], [4 + sway, 11]], pal[1]);
    p.rect(4, 13, 2, 2, pal[0]);
  });
}
// Tall four-frame blaze for auras: three tongues, a hot core and loose sparks.
export function blaze(frame: number, kind: "fire" | "hell" = "fire") {
  const pal = kind === "hell" ? ["#ffffff", "#ffd0f4", "#ff4fd8", "#b02ae0", "#5a1a9a"] : ["#ffffff", "#fff0a0", "#ffb03a", "#ff5a1a", "#a8200e"];
  const f = frame % 4;
  return make(`blaze${kind}${f}`, 18, 30, (p) => {
    const s = [0, 1, 0, -1][f], s2 = [1, 0, -1, 0][f];
    p.poly([[1, 29], [17, 29], [16, 18], [13 + s2, 9], [11 + s, 0 + (f & 1)], [8 + s, 6], [5 + s2, 2], [3, 14]], pal[4]);
    p.poly([[2, 29], [16, 29], [15, 19], [12 + s2, 11], [10 + s, 4 + (f & 1)], [8 + s, 10], [6 + s2, 7], [4, 17]], pal[3]);
    p.poly([[4, 29], [14, 29], [13, 21], [11 + s, 13], [9 + s, 9], [7 + s2, 14], [5, 21]], pal[2]);
    p.poly([[6, 29], [12, 29], [11, 23], [9 + s, 16], [7, 23]], pal[1]);
    p.rect(8, 25, 3, 4, pal[0]);
    p.set(3 + f, 3 - (f & 1), pal[1]); p.set(14 - f, 5 + (f & 1), pal[2]); p.set(9 + s2, 1, pal[1]);
  });
}
export function snowflake() {
  return make("flake", 7, 7, (p) => { p.hline(0, 3, 7, "#e8faff"); p.vline(3, 0, 7, "#e8faff"); p.set(1, 1, "#9ae8ff"); p.set(5, 1, "#9ae8ff"); p.set(1, 5, "#9ae8ff"); p.set(5, 5, "#9ae8ff"); p.set(3, 3, "#ffffff"); });
}
export function puff(color: string, frame: number) {
  return make(`puff${color}${frame % 2}`, 14, 12, (p) => {
    p.ball(5, 7, 4.5, 4, color, "#ffffff", "#00000000");
    p.ball(9, 6, 4, 3.5 + (frame % 2) * 0.5, color, "#ffffff", "#00000000");
    p.ball(7, 4, 3, 3, color, "#ffffff", "#00000000");
  }, false);
}
