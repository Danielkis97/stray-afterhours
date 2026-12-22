import { Pix } from "./pixel";
import { hash2 } from "../core/rng";
import { volumeBook } from "./fxsheet";

// Hand-tuned palettes per element, hottest to coldest: core, pale, hot, mid, edge, deep, smoke, smoke-dark.
const PAL: Record<string, string[]> = {
  fire: ["#ffffff", "#fff6c8", "#ffd25c", "#ff9a2a", "#ff5a1a", "#b8260e", "#5a3a40", "#2e2230"],
  frost: ["#ffffff", "#f0fcff", "#bff0ff", "#8ad8ff", "#4aa8f0", "#2a5ab8", "#3a4a68", "#22283e"],
  volt: ["#ffffff", "#faf0ff", "#e0c8ff", "#c39bff", "#9a6aff", "#5a32b8", "#3a3060", "#201a36"],
  toxic: ["#ffffff", "#f4ffd0", "#d0ff8a", "#8cf05a", "#4ac83a", "#22803a", "#2e4a34", "#1a2a20"],
  none: ["#ffffff", "#fffaf0", "#fff0c8", "#f0d8a8", "#d0b080", "#8a6a4a", "#4a4658", "#26222e"],
};
export const BOOM_FRAMES = 12;
const cache = new Map<string, HTMLCanvasElement[]>();
const INK_DARK = "#140e18";

// Painterly 12-frame explosion in the spirit of Tollan: a white flash and a thin shockwave ring, then a
// cauliflower fireball of overlapping billows lit from the upper left, which cools into smoke puffs that rise
// and break apart while debris streaks outward. Dark outline throughout so it reads over any floor.
export function boomFrames(el: string, radius: number): HTMLCanvasElement[] {
  const r = radius <= 14 ? 12 : radius <= 22 ? 20 : radius <= 34 ? 30 : radius <= 50 ? 44 : 62;
  const key = `${el}:${r}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const pal = PAL[el] ?? PAL.none;
  const size = r * 2 + 12, c = size / 2;
  const frames: HTMLCanvasElement[] = [];
  // Billow layout is fixed per size so the cloud keeps its shape while it grows and cools.
  const lobes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + hash2(i, r, 1) * 0.6;
    return { a, d: 0.35 + hash2(i, r, 2) * 0.3, s: 0.42 + hash2(i, r, 3) * 0.22 };
  });
  for (let f = 0; f < BOOM_FRAMES; f++) {
    const p = new Pix(size, size);
    const k = f / (BOOM_FRAMES - 1);
    if (k < 0.1) {
      // Flash: white core and a four-point star.
      p.disc(c, c, r * 0.45, pal[1]); p.disc(c, c, r * 0.3, pal[0]);
      p.line(c - r * 0.95, c, c + r * 0.95, c, pal[0], 2); p.line(c, c - r * 0.8, c, c + r * 0.8, pal[0], 2);
    } else {
      const grow = Math.min(1, 0.45 + k * 1.4), rise = Math.max(0, k - 0.45) * r * 0.55, cool = Math.max(0, (k - 0.35) / 0.65);
      for (const L of lobes) {
        const lx = c + Math.cos(L.a) * r * L.d * grow, ly = c + Math.sin(L.a) * r * L.d * grow * 0.85 - rise * (0.6 + L.d);
        const lr = r * L.s * grow * (1 - cool * 0.35);
        for (let y = Math.floor(ly - lr); y <= ly + lr; y++)
          for (let x = Math.floor(lx - lr); x <= lx + lr; x++) {
            const dx = x + 0.5 - lx, dy = y + 0.5 - ly, d = Math.hypot(dx, dy) / lr;
            if (d > 1) continue;
            // Smoke breaks up late: dithered holes eat in from the edges.
            if (cool > 0.4 && hash2(x, y, f * 5 + 3) < (cool - 0.4) * 1.6 * (0.4 + d)) continue;
            // Light from the upper left, heat at the centre of the whole cloud.
            const lit = (-dx - dy) / (lr * 1.4), heat = 1 - Math.hypot(x - c, y - c + rise) / (r * 1.1);
            const v = heat * 0.75 + lit * 0.35 - cool * 1.1 + (hash2(x >> 1, y >> 1, f) - 0.5) * 0.12;
            const idx = v > 0.62 ? 0 : v > 0.5 ? 1 : v > 0.38 ? 2 : v > 0.24 ? 3 : v > 0.08 ? 4 : v > -0.12 ? 5 : v > -0.45 ? 6 : 7;
            p.set(x, y, pal[idx]);
          }
      }
      // Shockwave ring in the first third.
      if (k < 0.4) {
        const rr = r * (0.6 + k * 2.2);
        for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2; if (hash2(i, f, 7) < 0.2) continue; p.set(c + Math.cos(a) * rr, c + Math.sin(a) * rr * 0.75, k < 0.25 ? pal[1] : pal[3]); }
      }
    }
    // Debris streaks with short trails.
    for (let i = 0; i < 12; i++) {
      const a = hash2(i, r, 3) * Math.PI * 2, dist = r * (0.4 + k * 1.1) * (0.6 + hash2(i, r, 9) * 0.6);
      const x1 = c + Math.cos(a) * dist, y1 = c + Math.sin(a) * dist * 0.85 + k * k * r * 0.4;
      const x0 = c + Math.cos(a) * dist * 0.8, y0 = c + Math.sin(a) * dist * 0.85 * 0.8 + k * k * r * 0.3;
      if (k > 0.05 && k < 0.85) p.line(x0, y0, x1, y1, k < 0.45 ? pal[2] : pal[5]);
    }
    if (el === "frost" && k > 0.15 && k < 0.8) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; p.line(c, c, c + Math.cos(a) * r * 1.05, c + Math.sin(a) * r * 0.9, pal[1]); p.set(c + Math.cos(a) * r * 1.05, c + Math.sin(a) * r * 0.9, pal[0]); }
    if (el === "volt" && k < 0.65) for (let i = 0; i < 6; i++) { const a = hash2(i, f, 4) * Math.PI * 2; let x0 = c, y0 = c; for (let st = 0; st < 5; st++) { const x1 = x0 + Math.cos(a + (hash2(st, i, f) - 0.5)) * r * 0.3, y1 = y0 + Math.sin(a + (hash2(i, st, f) - 0.5)) * r * 0.3; p.line(x0, y0, x1, y1, st < 2 ? pal[0] : pal[2]); x0 = x1; y0 = y1; } }
    if (el === "toxic" && k > 0.25) for (let i = 0; i < 8; i++) { p.disc(c + (hash2(i, f, 1) - 0.5) * r * 1.8, c + (hash2(f, i, 2) - 0.5) * r * 1.3 - k * r * 0.3, 1 + (i % 3), i % 2 ? pal[3] : pal[2]); }
    p.outline(INK_DARK);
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
// Fire on the ground, rendered in Blender (art/fx): 16 frames of a standing flame, from white-hot at the foot to a deep edge.
const FIRES: Record<string, string[]> = {
  fire: ["#fffbe0", "#ffe27a", "#ffb02e", "#ff6f1c", "#d2380f", "#8a1e1a", "#5a1a1a", "#3a1218"],
  hell: ["#ffffff", "#ffd8f6", "#ff7ae4", "#e23ad0", "#8a2ad8", "#4a1a8a", "#3a1466", "#240c40"],
  toxic: ["#f8ffe0", "#dcff9a", "#a4f04e", "#5ad83a", "#2a9a34", "#165a28", "#12441f", "#0c2c16"],
};
function fireBook(kind: string, frame: number, size: number) {
  const P = FIRES[kind], b = volumeBook(`fire:${kind}`, "flame0", size, { ramp: P, smoke: [P[4], P[4], P[5]], ink: P[7] });
  return b ? b[((frame % b.length) + b.length) % b.length] : null;
}
export function flame(frame: number, kind: "fire" | "hell" | "toxic" = "fire") {
  const vol = fireBook(kind, frame, 26); if (vol) return vol;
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
  const vol = fireBook(kind, frame, 44); if (vol) return vol;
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
