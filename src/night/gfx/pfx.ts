import { Pix } from "./pixel";

// Pixel effects: hand-shaped frame animations with a fixed 4-tone palette and a dark outline,
// in the style of classic pixel roguelites. No soft glows: every effect reads as pixel art.
const INK = "#16121f";
// Palettes: core, light, mid, dark.
const TONES: Record<string, string[]> = {
  volt: ["#ffffff", "#f0e4ff", "#c39bff", "#6a3ad8"],
  gold: ["#ffffff", "#fff2a0", "#ffd25c", "#c8801a"],
  fire: ["#ffffff", "#fff2a0", "#ff9a3a", "#c8401a"],
  white: ["#ffffff", "#f2ecdc", "#c8c0d8", "#6a6480"],
  red: ["#ffffff", "#ffc8c0", "#ff4a4a", "#9a1a2a"],
  dust: ["#f2e6c8", "#d8c098", "#a88a62", "#6a5440"],
  frost: ["#ffffff", "#e0f8ff", "#8ad8ff", "#3a8ad8"],
};
const tones = (k: string) => TONES[k] ?? TONES.white;
const frames = new Map<string, HTMLCanvasElement[]>();
const statics = new Map<string, HTMLCanvasElement>();
function seq(key: string, n: number, w: number, h: number, paint: (p: Pix, f: number) => void, outline = true) {
  let s = frames.get(key);
  if (s) return s;
  s = [];
  for (let f = 0; f < n; f++) { const p = new Pix(w, h); paint(p, f); if (outline) p.outline(INK); s.push(p.canvas()); }
  frames.set(key, s);
  return s;
}
function one(key: string, w: number, h: number, paint: (p: Pix) => void, outline = true) {
  let c = statics.get(key);
  if (c) return c;
  const p = new Pix(w, h); paint(p); if (outline) p.outline(INK);
  c = p.canvas();
  statics.set(key, c);
  return c;
}

// ---------------------------------------------------------------- animations (key "name:palette[:size]")
export function anim(key: string): HTMLCanvasElement[] {
  const [name, pal = "white", size = "0"] = key.split(":");
  const t = tones(pal), n = Number(size);
  switch (name) {
    case "spark": // impact star: pop, big star, rays, scatter
      return seq(key, 5, 17, 17, (p, f) => {
        const c = 8;
        if (f === 0) { p.rect(c - 1, c - 3, 3, 7, t[1]); p.rect(c - 3, c - 1, 7, 3, t[1]); p.rect(c - 1, c - 1, 3, 3, t[0]); }
        else if (f === 1) { for (let i = 1; i <= 7; i++) { p.set(c, c - i, i < 5 ? t[1] : t[2]); p.set(c, c + i, i < 5 ? t[1] : t[2]); p.set(c - i, c, i < 5 ? t[1] : t[2]); p.set(c + i, c, i < 5 ? t[1] : t[2]); } for (let i = 1; i <= 4; i++) { p.set(c - i, c - i, t[2]); p.set(c + i, c - i, t[2]); p.set(c - i, c + i, t[2]); p.set(c + i, c + i, t[2]); } p.rect(c - 1, c - 1, 3, 3, t[0]); }
        else if (f === 2) { for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 4; i <= 7; i++) p.set(c + dx * i, c + dy * i, i === 4 ? t[1] : t[2]); p.set(c, c, t[1]); }
        else if (f === 3) { for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) p.set(c + dx * 7, c + dy * 7, t[2]); }
        else { for (const [dx, dy] of [[0, -1], [-1, 0], [1, 1]]) p.set(c + dx * 8, c + dy * 8, t[3]); }
      });
    case "muzzle": // forward flash, pointing right
      return seq(key, 3, 22, 14, (p, f) => {
        if (f === 0) { p.poly([[0, 4], [12, 1], [21, 7], [12, 13], [0, 10]], t[2]); p.poly([[0, 5], [10, 3], [17, 7], [10, 11], [0, 9]], t[1]); p.rect(0, 5, 7, 4, t[0]); }
        else if (f === 1) { p.poly([[2, 5], [10, 3], [15, 7], [10, 11], [2, 9]], t[2]); p.rect(2, 6, 5, 2, t[1]); p.set(17, 3, t[2]); p.set(18, 11, t[2]); }
        else { p.set(6, 7, t[2]); p.set(12, 4, t[3]); p.set(14, 10, t[3]); }
      });
    case "ring": { // pixel shockwave ring of radius n, thinning and breaking up
      const r = Math.max(8, n), w = r * 2 + 6;
      return seq(key, 6, w, Math.round(w * 0.72), (p, f) => {
        const k = 0.35 + (f / 5) * 0.65, rr = r * k, th = Math.max(1, Math.round((5 - f) * 0.9)), cy = Math.round(w * 0.36);
        for (let a = 0; a < 720; a++) {
          const ang = (a / 720) * Math.PI * 2;
          if (f >= 3 && (a >> 2) % (f - 1) === 0) continue; // dithered gaps as it fades
          for (let j = 0; j < th; j++) {
            const x = Math.round(w / 2 + Math.cos(ang) * (rr - j)), y = Math.round(cy + Math.sin(ang) * (rr - j) * 0.72);
            p.set(x, y, j === 0 ? t[1] : j === th - 1 ? t[3] : t[2]);
          }
        }
      }, false);
    }
    case "dust": // puff of street dust
      return seq(key, 5, 14, 12, (p, f) => {
        const r = 2 + f, cy = 7 - Math.floor(f / 2);
        if (f < 4) { p.disc(7, cy, r, t[2]); p.disc(6, cy - 1, Math.max(1, r - 1), t[1]); p.disc(9, cy + 1, Math.max(1, r - 2), t[3]); }
        else { p.set(3, 4, t[2]); p.set(10, 3, t[2]); p.set(7, 2, t[3]); }
      });
    case "flash": // camera flash star
      return seq(key, 4, 33, 33, (p, f) => {
        const c = 16, len = [16, 12, 7, 3][f];
        p.line(c - len, c, c + len, c, t[f < 2 ? 0 : 1], f < 2 ? 3 : 1); p.line(c, c - len, c, c + len, t[f < 2 ? 0 : 1], f < 2 ? 3 : 1);
        const d = Math.round(len * 0.6); p.line(c - d, c - d, c + d, c + d, t[2]); p.line(c - d, c + d, c + d, c - d, t[2]);
        if (f < 2) p.disc(c, c, 4 - f, t[0]);
      });
    case "boom": // chunky pixel explosion of radius n
      return seq(key, 7, n * 2 + 8, n * 2 + 8, (p, f) => {
        const c = n + 4, k = f / 6;
        if (f < 4) {
          const r = Math.round(n * (0.45 + k * 0.9));
          p.disc(c, c, r, t[3]); p.disc(c, c - 1, Math.round(r * 0.8), t[2]); p.disc(c - 1, c - 2, Math.round(r * 0.5), f < 2 ? t[0] : t[1]);
          for (let i = 0; i < 6; i++) { const a = i * 1.05 + f; p.disc(c + Math.round(Math.cos(a) * r * 0.9), c + Math.round(Math.sin(a) * r * 0.9), Math.max(1, Math.round(r * 0.3)), t[2]); }
        } else {
          for (let i = 0; i < 9; i++) { const a = i * 0.7 + f * 0.3, d = n * (0.6 + k * 0.4); p.disc(c + Math.round(Math.cos(a) * d), c + Math.round(Math.sin(a) * d) - f, Math.max(1, 3 - (f - 4)), f === 4 ? t[3] : "#4a4658"); }
        }
      });
    case "cross": // crosshair locking on: shrinks to the target
      return seq(key, 4, 21, 21, (p, f) => {
        const c = 10, r = 9 - f * 2;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.line(c + dx * r, c + dy * r, c + dx * (r + 3), c + dy * (r + 3), t[2], 1);
        p.set(c - r, c - r, t[2]); p.set(c + r, c - r, t[2]); p.set(c - r, c + r, t[2]); p.set(c + r, c + r, t[2]);
        if (f === 3) p.rect(c - 1, c - 1, 3, 3, t[0]);
      });
  }
  return seq("x", 1, 2, 2, (p) => p.rect(0, 0, 2, 2, "#ff00ff"));
}

// ---------------------------------------------------------------- static sprites
export function sprite(key: string, frame = 0): HTMLCanvasElement {
  switch (key) {
    case "bullet": return one("bullet", 7, 3, (p) => { p.hline(0, 1, 7, "#ffd25c"); p.hline(3, 0, 3, "#fff2a0"); p.set(6, 1, "#ffffff"); }, false);
    case "coin": return one(`coin${frame % 4}`, 8, 8, (p) => { const w = [3, 2, 1, 2][frame % 4]; p.ellipse(4, 4, w, 3, "#ffd25c"); if (w > 1) p.ellipse(4, 4, Math.max(1, w - 1), 2, "#fff2a0"); p.set(4, 3, "#ffffff"); });
    case "dynamite": return one(`dyn${frame % 2}`, 10, 12, (p) => { p.rect(2, 4, 6, 8, "#d8303a"); p.vline(4, 4, 8, "#ff6a6a"); p.hline(2, 7, 6, "#f2e6c8"); p.line(5, 4, 7, 1, "#6a5440"); p.set(8, frame % 2 ? 0 : 1, "#ffd25c"); p.set(7, 0, "#ffffff"); });
    case "star": return one(`star${frame % 4}`, 13, 13, (p) => {
      const pts: number[][] = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2 + (frame % 4) * (Math.PI / 20), r = i % 2 ? 2.6 : 6; pts.push([Math.round(6 + Math.cos(a) * r), Math.round(6 + Math.sin(a) * r)]); }
      p.poly(pts, "#ffd25c"); p.disc(6, 6, 1, "#fff2a0"); p.set(6, 6, "#c8801a");
    });
    case "weed": return one(`weed${frame % 4}`, 16, 16, (p) => {
      const o = (frame % 4) * 0.4;
      p.disc(8, 8, 7, "#8a6a3a"); p.disc(8, 8, 5, "#a8884a");
      for (let i = 0; i < 6; i++) { const a = o + i * 1.05; p.line(8, 8, 8 + Math.round(Math.cos(a) * 7), 8 + Math.round(Math.sin(a) * 7), "#5a4428"); }
      p.set(5, 5, "#d8c098"); p.set(11, 9, "#d8c098");
    });
    case "can": return one(`can${frame % 2}`, 8, 9, (p) => { p.rect(1, 1, 6, 8, "#9aa0b4"); p.vline(2, 1, 8, "#e8ecf4"); p.hline(1, 4, 6, "#c84a4a"); p.set(6, 1, frame % 2 ? "#ff4a4a" : "#6a1a1a"); });
    case "kitten": return one(`kit${frame % 2}`, 13, 11, (p) => {
      const b = frame % 2;
      p.ellipse(6, 7, 4, 3, "#e8a85a"); p.disc(10, 4, 3, "#e8a85a"); p.poly([[8, 2], [8, 0], [10, 1]], "#e8a85a"); p.poly([[11, 1], [12, 0], [12, 2]], "#e8a85a");
      p.set(11, 4, INK); p.set(12, 5, "#f08aa0"); p.line(2, 6, 0, 3 + b, "#e8a85a"); p.hline(4, 6, 4, "#b0703a");
      p.set(3, 10, "#b0703a"); p.set(8 + b, 10, "#b0703a");
    });
    case "poster": return one("poster", 14, 16, (p) => { p.rect(0, 0, 14, 16, "#e8d8b0"); p.rect(1, 1, 12, 3, "#c84a4a"); p.disc(7, 9, 3, "#6a5440"); p.hline(3, 14, 8, "#6a5440"); p.set(1, 15, "#a8884a"); p.set(12, 0, "#a8884a"); });
  }
  return one("missing", 4, 4, (p) => p.rect(0, 0, 4, 4, "#ff00ff"));
}

// ---------------------------------------------------------------- pixel lines
// A stepped pixel path drawn in three passes (outline, colour, white core) so joints stay clean.
export function pxPath(c: CanvasRenderingContext2D, path: { x: number; y: number }[], color: string, w = 2) {
  for (const [col, ww] of [[INK, w + 2], [color, w], ["#ffffff", Math.max(1, w - 2)]] as [string, number][]) {
    c.fillStyle = col;
    for (let s = 0; s + 1 < path.length; s++) {
      const a = path[s], b = path[s + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))));
      for (let i = 0; i <= n; i++) c.fillRect(Math.round(a.x + ((b.x - a.x) * i) / n) - (ww >> 1), Math.round(a.y + ((b.y - a.y) * i) / n) - (ww >> 1), ww, ww);
    }
  }
}
export const pxLine = (c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w = 2) => pxPath(c, [{ x: x0, y: y0 }, { x: x1, y: y1 }], color, w);
// Jagged pixel lightning between points: re-zigzagged every frame.
export function pxLightning(c: CanvasRenderingContext2D, pts: { x: number; y: number }[], color: string, w = 2, jag = 6) {
  const path: { x: number; y: number }[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.round(len / 10));
    const nx = -(b.y - a.y) / (len || 1), ny = (b.x - a.x) / (len || 1);
    for (let k = 0; k < n; k++) { const tt = k / n, off = k ? (Math.random() - 0.5) * jag * 2 : 0; path.push({ x: a.x + (b.x - a.x) * tt + nx * off, y: a.y + (b.y - a.y) * tt + ny * off }); }
  }
  path.push(pts[pts.length - 1]);
  pxPath(c, path, color, w);
}
