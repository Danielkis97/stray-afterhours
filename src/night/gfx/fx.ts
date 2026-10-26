import { Pix } from "./pixel";

const INK = "#16121f";
const cache = new Map<string, HTMLCanvasElement>();
function make(key: string, w: number, h: number, paint: (p: Pix) => void, outline = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(w, h);
  paint(p);
  if (outline) p.outline(INK);
  const c = p.canvas();
  cache.set(key, c);
  return c;
}

export const GEM_COLORS = ["#5ad0ff", "#7ee08a", "#ff6a8a", "#ffd25c"];
export function gem(v: number) {
  const tier = v >= 50 ? 3 : v >= 12 ? 2 : v >= 4 ? 1 : 0;
  const c = GEM_COLORS[tier];
  return make(`gem${tier}`, 9, 11, (p) => {
    p.poly([[4, 0], [8, 4], [4, 10], [0, 4]], c);
    p.poly([[4, 0], [8, 4], [4, 5]], "#ffffff88");
    p.set(3, 3, "#ffffff");
  });
}

export function pickupSprite(kind: string): HTMLCanvasElement {
  switch (kind) {
    case "heal": return make("heal", 16, 10, (p) => { p.ellipse(6, 5, 5, 3, "#f0a0a0"); p.poly([[10, 5], [15, 1], [15, 9]], "#e08a8a"); p.set(4, 4, "#1a1a1a"); p.hline(3, 6, 4, "#ffd0d0"); });
    case "caps": return make("caps", 9, 9, (p) => { p.disc(4, 4, 4, "#e8c040"); p.disc(4, 4, 2, "#c89a20"); p.set(3, 3, "#fff0a0"); });
    case "key": return make("key", 14, 9, (p) => { p.disc(3, 4, 3, "#ffd25c"); p.disc(3, 4, 1, "#16121f"); p.hline(6, 4, 7, "#ffd25c"); p.vline(11, 4, 3, "#ffd25c"); p.vline(9, 4, 2, "#ffd25c"); });
    case "magnet": return make("magnet", 12, 12, (p) => { p.rect(1, 1, 3, 8, "#e84a4a"); p.rect(8, 1, 3, 8, "#3a6ad0"); p.rect(1, 8, 10, 3, "#c8c8d0"); p.rect(1, 0, 3, 2, "#ffffff"); p.rect(8, 0, 3, 2, "#ffffff"); });
    case "bomb": return make("bomb", 12, 13, (p) => { p.ball(6, 8, 5, 5, "#3a3a4a", "#6a6a7a", "#1a1a24"); p.line(6, 3, 9, 0, "#c8a070"); p.set(10, 0, "#ffd25c"); });
    case "chest": return make("chest", 18, 15, (p) => { p.rect(1, 5, 16, 9, "#8a5a3a"); p.rect(1, 2, 16, 5, "#b07a50"); p.hline(1, 2, 16, "#d8a070"); p.vline(4, 2, 12, "#e8c040"); p.vline(13, 2, 12, "#e8c040"); p.rect(7, 6, 4, 4, "#e8c040"); p.set(8, 7, INK); });
    case "mat:scrap": return make("mscrap", 10, 9, (p) => { p.poly([[1, 7], [4, 1], [9, 3], [8, 8]], "#7a7e8a"); p.line(3, 3, 7, 6, "#c8ccd8"); p.set(5, 2, "#e8ecf4"); });
    case "mat:wire": return make("mwire", 10, 9, (p) => { p.ellipse(5, 5, 4, 3, "#a85a2a"); p.ellipse(5, 5, 2, 1, "#16121f"); p.line(1, 4, 9, 6, "#e8904a"); p.set(8, 2, "#ffc890"); });
    case "mat:neon": return make("mneon", 12, 6, (p) => { p.rect(1, 2, 10, 2, "#ff4fd8"); p.hline(2, 2, 8, "#ffd0f4"); p.rect(0, 1, 2, 4, "#5a6070"); p.rect(10, 1, 2, 4, "#5a6070"); });
    case "mat:core": return make("mcore", 10, 10, (p) => { p.ball(5, 5, 4, 4, "#5a2aa0", "#c8a0ff", "#2a0a5a"); p.disc(5, 5, 1, "#ffffff"); });
    case "relic": return make("relic", 16, 18, (p) => { p.poly([[8, 0], [15, 7], [8, 17], [1, 7]], "#c89a20"); p.poly([[8, 2], [13, 7], [8, 14], [3, 7]], "#ffd25c"); p.poly([[8, 4], [10, 7], [8, 10], [6, 7]], "#fff6c0"); p.set(5, 4, "#ffffff"); p.set(12, 12, "#ffffff"); });
    case "jackpot": return make("jackpot", 20, 17, (p) => { p.rect(1, 6, 18, 10, "#c89a20"); p.rect(1, 2, 18, 6, "#f0c040"); p.hline(1, 2, 18, "#fff0a0"); p.vline(5, 2, 14, "#ffffff"); p.vline(14, 2, 14, "#ffffff"); p.rect(8, 7, 4, 4, "#ff4a6a"); p.set(3, 0, "#ffffff"); p.set(17, 1, "#ffffff"); });
  }
  return make("x", 4, 4, (p) => p.rect(0, 0, 4, 4, "#ff00ff"));
}

export function shotSprite(kind: string): HTMLCanvasElement {
  switch (kind) {
    // Big Cheese's rolling wheel: a thick yellow disc with holes and a red wax rim.
    case "wheel": return make("wheel", 26, 26, (p) => {
      p.disc(13, 13, 12, "#c83a2a"); p.disc(13, 13, 10, "#ffd25c"); p.disc(12, 12, 7, "#ffe68a");
      for (const [x, y, r] of [[9, 9, 2], [16, 11, 1], [11, 16, 2], [17, 17, 1], [14, 6, 1]]) p.disc(x, y, r, "#e0a83a");
      p.hline(6, 4, 6, "#fff4c0");
    });
    case "bolt": return make("bolt", 10, 6, (p) => { p.ellipse(5, 3, 4, 2, "#fff6c0"); p.ellipse(6, 3, 2, 1, "#ffffff"); }, false);
    case "shard": return make("shard", 10, 6, (p) => { p.poly([[0, 3], [6, 0], [10, 3], [6, 6]], "#9ae8ff"); p.hline(2, 3, 7, "#ffffff"); }, false);
    case "rocket": return make("rocket", 10, 6, (p) => { p.rect(1, 1, 6, 4, "#f0e0c0"); p.poly([[7, 0], [10, 3], [7, 6]], "#e84a4a"); p.rect(0, 2, 2, 2, "#ffb04a"); });
    case "frisbee": return make("frisbee", 14, 8, (p) => { p.ellipse(7, 4, 6, 3, "#4ad87a"); p.ellipse(7, 3, 4, 1, "#c8ff9a"); });
    case "bottle": return make("bottle", 6, 10, (p) => { p.rect(1, 3, 4, 7, "#4a8a5a"); p.rect(2, 0, 2, 3, "#4a8a5a"); p.set(2, 0, "#ffb04a"); p.set(3, 0, "#fff0a0"); });
    case "bomb": return make("sbomb", 9, 9, (p) => { p.ball(4, 5, 4, 4, "#3a4a3a", "#6a8a5a", "#1a2a1a"); p.set(4, 0, "#8cf05a"); });
    case "bomblet": return make("bomblet", 5, 5, (p) => { p.disc(2, 2, 2, "#ff8a3a"); p.set(2, 2, "#fff0a0"); });
    case "pie": return make("pie", 10, 7, (p) => { p.ellipse(5, 5, 4, 2, "#c88a4a"); p.ellipse(5, 3, 4, 2, "#fff6f0"); p.set(5, 2, "#e84a5a"); });
    case "ball": return make("ball", 8, 8, (p) => { p.ball(4, 4, 3, 3, "#d8f040", "#f8ffa0", "#9ab020"); p.line(2, 2, 5, 5, "#ffffff"); });
    case "knife": return make("knife", 10, 4, (p) => { p.hline(0, 2, 3, "#4a3a2a"); p.rect(3, 1, 6, 2, "#d8dce8"); p.hline(3, 1, 6, "#ffffff"); p.set(9, 2, "#ffffff"); p.set(2, 1, "#8a2ad8"); p.set(2, 3, "#8a2ad8"); });
    case "soul": return make("soul", 12, 8, (p) => { p.ellipse(8, 4, 3, 3, "#8cf05a"); p.poly([[0, 4], [6, 1], [6, 7]], "#3a8a3a"); p.disc(8, 4, 1, "#e0ffc0"); p.set(9, 3, "#16121f"); });
    case "grav": return make("grav", 12, 12, (p) => { p.disc(6, 6, 5, "#8a4aff"); p.disc(6, 6, 3, "#0a0614"); p.set(4, 3, "#e8d8ff"); p.set(9, 8, "#5af0ff"); });
    case "snow": return make("snow", 10, 10, (p) => { p.ball(5, 5, 4, 4, "#d8f4ff", "#ffffff", "#8ac8e8"); });
    case "net": return make("net", 14, 14, (p) => { for (let i = 0; i < 14; i += 3) { p.line(i, 0, 13 - i, 13, "#c8b070"); } p.ellipse(7, 7, 6, 6, "#00000000"); });
    case "bullet": return make("bullet", 6, 6, (p) => { p.disc(3, 3, 2, "#ff4a5a"); p.set(2, 2, "#ffd0d0"); });
    case "coin": return make("coin", 8, 8, (p) => { p.disc(4, 4, 3, "#ffd25c"); p.disc(4, 4, 1, "#c89a20"); p.set(3, 2, "#ffffff"); });
    case "feather": return make("feather", 10, 4, (p) => { p.hline(0, 2, 10, "#2a2a38"); p.hline(2, 1, 6, "#4a4a62"); p.hline(2, 3, 6, "#4a4a62"); p.set(9, 2, "#c8c8d8"); });
    case "dart": return make("dart", 10, 4, (p) => { p.hline(0, 2, 8, "#e8d060"); p.set(9, 2, "#ffffff"); p.set(1, 1, "#5ad0ff"); p.set(1, 3, "#5ad0ff"); });
    case "sniper": return make("sniperb", 12, 4, (p) => { p.hline(0, 1, 12, "#ff6a5a"); p.hline(0, 2, 12, "#ffffff"); }, false);
    case "missile": return make("missile", 12, 6, (p) => { p.rect(2, 1, 7, 4, "#9aa0b0"); p.poly([[9, 0], [12, 3], [9, 6]], "#e84a4a"); p.rect(0, 2, 2, 2, "#ffb04a"); });
    case "spit": return make("spit", 8, 8, (p) => { p.ball(4, 4, 3, 3, "#6ad8a0", "#c8ffd8", "#2a8a5a"); });
    case "shell": return make("shell", 8, 8, (p) => { p.ball(4, 4, 3, 3, "#4a4a3a", "#7a7a62", "#2a2a20"); });
  }
  return make("x", 4, 4, (p) => p.rect(0, 0, 4, 4, "#ff00ff"));
}

export function droneSprite(f: number) {
  return make(`pdrone${f % 2}`, 14, 10, (p) => {
    p.hline(0, 1, 5, f % 2 ? "#e0e8ff" : "#6a7090"); p.hline(9, 1, 5, f % 2 ? "#6a7090" : "#e0e8ff");
    p.ball(7, 5, 5, 3, "#5a5aa0", "#9a9ae0", "#34346a"); p.set(7, 5, "#e0d0ff");
  });
}

// Lucky Cat shrine: a waving maneki-neko on a stone plinth.
export function shrineSprite(used: boolean, f: number) {
  return make(`shrine${used}${f % 2}`, 30, 44, (p) => {
    p.rect(3, 30, 24, 12, "#5a5468"); p.hline(3, 30, 24, "#8a8498"); p.rect(5, 34, 20, 2, "#3a3448");
    const body = used ? "#9a9488" : "#f4eee0", red = used ? "#6a5a5a" : "#e84a4a", gold = used ? "#8a8070" : "#f0c040";
    p.ball(15, 22, 9, 8, body, "#ffffff", "#c8c0b0");
    p.ball(15, 11, 8, 7, body, "#ffffff", "#c8c0b0");
    p.poly([[8, 7], [9, 1], [12, 5]], body); p.poly([[18, 5], [21, 1], [22, 7]], body);
    p.set(10, 4, red); p.set(20, 4, red);
    p.hline(10, 10, 3, "#2a2a2a"); p.hline(17, 10, 3, "#2a2a2a"); p.set(15, 13, "#e88a9a");
    p.hline(8, 16, 14, red); p.disc(15, 18, 2, gold);
    const wave = f % 2 ? -2 : 0;
    p.ball(24, 8 + wave, 3, 4, body, "#ffffff", "#c8c0b0");
    p.disc(15, 25, 4, gold); p.set(14, 24, "#fff0a0");
  });
}

// Extraction van, seen from above at three-quarter angle.
export function vanSprite(frame: number) {
  return make(`van${frame % 2}`, 44, 34, (p) => {
    p.ellipse(22, 31, 20, 3, "#00000066");
    p.rect(2, 8, 40, 20, "#d8dce4"); p.rect(2, 6, 40, 4, "#f0f2f6"); p.hline(2, 6, 40, "#ffffff");
    p.rect(30, 10, 11, 8, "#2a3a52"); p.hline(30, 10, 11, "#5a7aa0");
    p.rect(4, 12, 24, 9, "#3a8a6a"); p.rect(6, 14, 20, 5, "#5ac09a");
    p.rect(8, 15, 3, 3, "#ffffff"); p.rect(13, 15, 3, 3, "#ffffff"); p.rect(18, 15, 3, 3, "#ffffff");
    p.disc(10, 28, 4, "#1a1c24"); p.disc(34, 28, 4, "#1a1c24"); p.set(10, 28, "#6a6e7a"); p.set(34, 28, "#6a6e7a");
    p.rect(16, 2, 12, 4, "#2a2e3a"); p.rect(17, 3, 4, 2, frame % 2 ? "#ff4a5a" : "#5a8aff"); p.rect(23, 3, 4, 2, frame % 2 ? "#5a8aff" : "#ff4a5a");
  });
}
export function ufoSprite(frame: number) {
  return make(`ufo${frame % 3}`, 26, 14, (p) => {
    p.ellipse(13, 9, 12, 4, "#8a92a6"); p.ellipse(13, 8, 11, 3, "#c8d0e0"); p.ellipse(13, 5, 6, 4, "#5af0a0"); p.ellipse(12, 4, 3, 2, "#c8ffe8");
    for (let i = 0; i < 5; i++) p.set(4 + i * 4, 10, (i + frame) % 3 === 0 ? "#ffd25c" : "#5a6274");
  });
}
export function handSprite(frame: number) {
  return make(`hand${frame % 2}`, 8, 14, (p) => {
    const f = frame % 2;
    p.rect(2, 6, 4, 8, "#8ab07a"); p.vline(1, 2 + f, 5, "#8ab07a"); p.vline(3, 1, 5, "#8ab07a"); p.vline(5, 2 - f + 1, 4, "#8ab07a"); p.vline(6, 5, 3, "#8ab07a");
    p.hline(2, 9, 4, "#5a7a4a"); p.set(3, 1, "#c8d8b0");
  });
}

// A little canal gondola with a paper lantern.
export function boatSprite() {
  return make("boat", 40, 20, (p) => {
    p.poly([[0, 12], [39, 12], [34, 18], [5, 18]], "#5a3a2a"); p.hline(0, 12, 40, "#8a5a3a"); p.hline(5, 17, 30, "#3a2418");
    p.rect(18, 2, 2, 10, "#3a2418"); p.hline(18, 2, 8, "#3a2418"); p.vline(25, 2, 2, "#3a2418");
    p.ellipse(25, 6, 2, 3, "#ff9a4a"); p.set(25, 5, "#fff0c0");
    p.rect(8, 8, 6, 4, "#3a6a8a"); p.rect(28, 9, 5, 3, "#8a3a5a");
  });
}

// Arena flame: a main tongue with two smaller side tongues, each swaying on its own phase over 8 frames,
// in six heat bands from deep crimson to a white-hot core, dark outline. `big` is the taller back-row variant.
export function flameSprite(frame: number, big = false) {
  const f = frame % 8;
  return make(`flame${big ? "B" : "S"}${f}`, big ? 26 : 18, big ? 42 : 28, (p) => {
    const W = big ? 26 : 18, H = big ? 42 : 28, base = H - 2, ph = (f / 8) * Math.PI * 2;
    const BANDS: [number, string][] = [[1, "#7a0e12"], [0.86, "#c8261a"], [0.7, "#ff5a1a"], [0.52, "#ff9a2a"], [0.34, "#ffd25c"], [0.16, "#fff6d0"]];
    const tongue = (cx: number, width: number, tall: number, phase: number) => {
      for (const [k, col] of BANDS) {
        for (let y = 0; y < tall * (k > 0.5 ? 1 : 0.55 + k); y++) {
          const v = y / tall;
          const half = width * Math.pow(1 - v, 0.8) * (v < 0.12 ? 0.75 + v * 2 : 1) * k;
          const sway = Math.sin(phase) * v * v * width * 0.9 + Math.sin(v * 9 + phase * 2) * v * 1.4;
          for (let x = Math.round(cx + sway - half); x <= Math.round(cx + sway + half); x++) p.set(x, base - y, col);
        }
      }
    };
    const tall = (H - 6) * (0.82 + 0.18 * (Math.cos(ph) * 0.5 + 0.5));
    tongue(W * 0.3, W * 0.17, tall * 0.55, ph + 2.1);
    tongue(W * 0.72, W * 0.15, tall * 0.48, ph + 4.2);
    tongue(W / 2 - 0.5, W * 0.27, tall, ph);
    // Sparks breaking off the tip.
    if (f % 2 === 0) { const sx = Math.round(W / 2 + Math.sin(ph) * 4); p.set(sx, Math.round(base - tall - 3), "#ffd25c"); p.set(sx + 2, Math.round(base - tall - 6), "#ff9a2a"); }
  });
}
