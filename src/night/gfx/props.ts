import { Rng } from "../core/rng";
import { Pix, darken, lighten, type Color } from "./pixel";
import type { Prop, PropKind } from "../world/map";
import { streetProp } from "./streetprops";
import { atlasProp, moonKey } from "./streetatlas";
import { solid } from "./form";

export type Sprite = { img: HTMLCanvasElement; ax: number; ay: number; flat?: boolean; emit?: HTMLCanvasElement };
const cache = new Map<string, Sprite>();
const INK = "#14111f";

const CAR_COLORS = ["#b8463e", "#3e6eb8", "#d8c070", "#4c9a7a", "#8a5ab0", "#c8c8d0", "#2e3240", "#d07a3a"];

export function propSprite(p: Prop): Sprite {
  const key = `${p.kind}:${p.variant}:${p.kind === "lamp" ? p.light?.color ?? "" : ""}${moonKey()}`;
  const hit = cache.get(key);
  if (hit) return hit;
  // City furniture: Blender renders first (gfx/streetatlas), then the lit painter (gfx/streetprops), then the old drawings.
  const s = atlasProp(p) ?? streetProp(p) ?? paint(p.kind, p.variant);
  cache.set(key, s);
  return s;
}

function sprite(pix: Pix, ax: number, ay: number, outline = true, flat = false): Sprite {
  if (outline) pix.outline(INK);
  return { img: (flat ? pix : solid(pix)).canvas(), ax, ay, flat };
}

function paint(kind: PropKind, v: number): Sprite {
  const r = new Rng(v * 131 + kind.length * 7);
  switch (kind) {
    case "lamp": {
      const p = new Pix(18, 48);
      p.ellipse(9, 45, 5, 2, "#00000055");
      p.rect(7, 40, 4, 5, "#2a2e3a"); p.rect(8, 8, 2, 33, "#3a3f4c"); p.vline(8, 8, 33, "#5a6070");
      p.rect(8, 6, 7, 2, "#3a3f4c"); p.rect(11, 6, 6, 4, "#2a2e3a"); p.rect(12, 9, 4, 2, "#fff2c8");
      return sprite(p, 9, 45);
    }
    case "tree": {
      const p = new Pix(40, 48);
      p.ellipse(20, 45, 12, 3, "#00000066");
      p.rect(18, 30, 4, 15, "#4a3428"); p.vline(18, 30, 15, "#5e4434");
      const greens = [["#2a4a34", "#386248", "#4c7d58", "#69a06c"], ["#344a2c", "#4a6438", "#638048", "#86a65a"], ["#3a3550", "#4a4a6a", "#5f6488", "#8088b0"]][v % 3];
      const blobs = [[20, 20, 13, 11], [12, 24, 8, 7], [28, 24, 8, 7], [20, 12, 9, 8]];
      for (const [x, y, rx, ry] of blobs) p.ellipse(x, y + 1, rx, ry, greens[0]);
      for (const [x, y, rx, ry] of blobs) p.ellipse(x, y, rx - 1, ry - 1, greens[1]);
      for (const [x, y, rx, ry] of blobs) p.ellipse(x - 2, y - 2, rx - 4, ry - 4, greens[2]);
      for (let i = 0; i < 18; i++) p.set(8 + r.int(24), 6 + r.int(22), greens[3]);
      return sprite(p, 20, 45);
    }
    case "bush": {
      const p = new Pix(18, 12);
      p.ellipse(9, 7, 8, 4, "#2a4a34"); p.ellipse(8, 6, 6, 3, "#386248"); p.ellipse(6, 5, 3, 2, "#4c7d58");
      if (v % 3 === 0) { p.set(5, 5, "#e0a0c0"); p.set(11, 6, "#f0e0a0"); }
      return sprite(p, 9, 10);
    }
    case "bench": {
      const p = new Pix(26, 14);
      p.rect(2, 3, 22, 3, "#7a5a40"); p.hline(2, 3, 22, "#a07a58"); p.rect(2, 7, 22, 3, "#6a4a34"); p.hline(2, 7, 22, "#8a6448");
      p.rect(3, 10, 2, 3, "#2a2e3a"); p.rect(21, 10, 2, 3, "#2a2e3a");
      return sprite(p, 13, 12);
    }
    case "car": {
      const vertical = v >= 100;
      const color = CAR_COLORS[v % CAR_COLORS.length];
      if (vertical) {
        const p = new Pix(22, 34);
        p.ellipse(11, 30, 10, 4, "#00000066");
        p.rect(2, 3, 18, 28, darken(color, 0.3)); p.rect(3, 3, 16, 27, color);
        p.rect(4, 8, 14, 6, "#2a3a52"); p.hline(4, 8, 14, "#5a7aa0"); p.rect(4, 21, 14, 5, "#24324a");
        p.rect(4, 14, 14, 7, lighten(color, 0.15)); p.hline(3, 3, 16, lighten(color, 0.3));
        p.rect(4, 2, 3, 2, "#ffe8a8"); p.rect(15, 2, 3, 2, "#ffe8a8"); p.rect(4, 30, 3, 1, "#d84a4a"); p.rect(15, 30, 3, 1, "#d84a4a");
        p.rect(1, 6, 1, 4, INK); p.rect(20, 6, 1, 4, INK); p.rect(1, 23, 1, 4, INK); p.rect(20, 23, 1, 4, INK);
        return sprite(p, 11, 30);
      }
      const p = new Pix(36, 22);
      p.ellipse(18, 18, 17, 4, "#00000066");
      p.rect(2, 6, 32, 12, darken(color, 0.3)); p.rect(2, 5, 32, 11, color);
      p.rect(9, 2, 16, 8, darken(color, 0.15)); p.rect(10, 3, 6, 5, "#2a3a52"); p.rect(18, 3, 6, 5, "#2a3a52"); p.hline(10, 3, 14, "#5a7aa0");
      p.hline(2, 5, 32, lighten(color, 0.3)); p.rect(33, 8, 2, 3, "#ffe8a8"); p.rect(1, 8, 1, 3, "#d84a4a");
      p.disc(8, 17, 3, "#1a1c24"); p.disc(28, 17, 3, "#1a1c24"); p.set(8, 17, "#6a6e7a"); p.set(28, 17, "#6a6e7a");
      return sprite(p, 18, 18);
    }
    case "dumpster": {
      const p = new Pix(28, 20);
      const c = ["#3e6a52", "#3e4e7a", "#6a4a3e"][v % 3];
      p.rect(2, 6, 24, 12, darken(c, 0.2)); p.rect(2, 4, 24, 4, lighten(c, 0.15)); p.hline(2, 4, 24, lighten(c, 0.35));
      for (let x = 5; x < 24; x += 5) p.vline(x, 9, 8, darken(c, 0.4));
      p.rect(3, 18, 3, 2, "#1a1c24"); p.rect(22, 18, 3, 2, "#1a1c24");
      if (v % 2) { p.rect(6, 2, 6, 3, "#5a5248"); p.rect(14, 1, 5, 4, "#4a6a8a"); }
      return sprite(p, 14, 18);
    }
    case "trash": {
      const p = new Pix(12, 16);
      p.ellipse(6, 14, 5, 2, "#00000055");
      p.rect(2, 4, 8, 10, "#5a6070"); p.vline(2, 4, 10, "#7a8090"); p.rect(1, 2, 10, 3, "#6a7080"); p.hline(1, 2, 10, "#9aa0b0");
      for (let y = 6; y < 14; y += 3) p.hline(3, y, 6, "#4a5060");
      if (v % 2) { p.set(4, 1, "#a0c070"); p.set(6, 0, "#d0a060"); }
      return sprite(p, 6, 14);
    }
    case "crate": {
      const p = new Pix(16, 16);
      p.ellipse(8, 14, 7, 2, "#00000055");
      p.rect(1, 4, 14, 10, "#7a5a40"); p.rect(1, 2, 14, 3, "#a07a58"); p.hline(1, 2, 14, "#c09a70");
      p.line(2, 5, 13, 13, "#5a4030"); p.vline(1, 4, 10, "#8a6a4c"); p.vline(14, 4, 10, "#5a4030");
      return sprite(p, 8, 14);
    }
    case "barrel": {
      const p = new Pix(14, 18);
      p.ellipse(7, 16, 6, 2, "#00000055");
      const c = ["#b84a3a", "#3a6ab8", "#d0a040"][v % 3];
      p.rect(2, 4, 10, 12, c); p.vline(2, 4, 12, lighten(c, 0.25)); p.vline(11, 4, 12, darken(c, 0.35));
      p.ellipse(7, 4, 5, 2, lighten(c, 0.3)); p.ellipse(7, 4, 3, 1, darken(c, 0.4));
      p.hline(2, 8, 10, darken(c, 0.4)); p.hline(2, 12, 10, darken(c, 0.4));
      if (v % 3 === 0) { p.disc(7, 10, 2, "#f0e060"); p.set(7, 10, INK); }
      return sprite(p, 7, 16);
    }
    case "hydrant": {
      const p = new Pix(10, 14);
      p.rect(3, 4, 4, 9, "#c83a34"); p.rect(2, 7, 6, 2, "#a02a26"); p.rect(3, 2, 4, 2, "#e0584a"); p.vline(3, 4, 9, "#e0584a");
      return sprite(p, 5, 12);
    }
    case "vending": {
      const p = new Pix(18, 30);
      p.rect(2, 2, 14, 26, "#c8d0dc"); p.rect(3, 3, 12, 14, "#7ad0f0"); p.rect(3, 3, 12, 2, "#c8f0ff");
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) p.rect(4 + i * 4, 7 + j * 5, 2, 3, ["#ff6a5a", "#ffd25a", "#6aff8a"][(i + j) % 3]);
      p.rect(4, 19, 10, 3, "#2a2e3a"); p.rect(4, 24, 10, 2, "#2a2e3a"); p.vline(15, 2, 26, "#8a92a0");
      return sprite(p, 9, 28);
    }
    case "phone_booth": {
      const p = new Pix(18, 34);
      p.rect(2, 2, 14, 30, "#3a5a8a"); p.rect(4, 6, 10, 22, "#9ad0f0"); p.rect(4, 6, 10, 2, "#d0f0ff"); p.rect(2, 2, 14, 4, "#ffd27a");
      p.rect(7, 12, 4, 6, "#2a2e3a");
      return sprite(p, 9, 32);
    }
    case "cone": {
      const p = new Pix(10, 12);
      p.poly([[5, 1], [8, 10], [2, 10]], "#f07a2a"); p.hline(3, 6, 4, "#f0f0e0"); p.rect(1, 10, 8, 2, "#c05a1a");
      return sprite(p, 5, 11);
    }
    case "planter": {
      const p = new Pix(26, 20);
      p.rect(2, 10, 22, 8, "#6a5a52"); p.hline(2, 10, 22, "#9a867a");
      for (let i = 0; i < 7; i++) p.ellipse(4 + i * 3 + r.int(2), 8 - r.int(3), 3, 3, r.pick(["#386248", "#4c7d58", "#2a4a34"]));
      for (let i = 0; i < 4; i++) p.set(4 + r.int(18), 4 + r.int(5), r.pick(["#ff9ec0", "#ffe08a", "#ffffff"]));
      return sprite(p, 13, 18);
    }
    case "stall": {
      const p = new Pix(36, 32);
      const awn = ["#c84a4a", "#3a8a6a", "#d0902a", "#6a4ab0"][v % 4];
      p.rect(3, 10, 2, 20, "#3a2e2a"); p.rect(31, 10, 2, 20, "#3a2e2a");
      for (let x = 1; x < 35; x++) { const c = Math.floor(x / 4) % 2 ? awn : "#ece0c8"; p.vline(x, 4, 7, c); p.set(x, 11, darken(c, 0.35)); }
      p.hline(1, 3, 34, lighten(awn, 0.3));
      p.rect(4, 20, 28, 9, "#6a4a3a"); p.hline(4, 20, 28, "#9a7458");
      for (let i = 0; i < 8; i++) p.disc(6 + i * 3 + r.int(2), 18, 2, r.pick(["#e86a4a", "#f0c050", "#8ad070", "#f0a0c0", "#e0e0d0"]));
      p.rect(14, 13, 8, 3, "#ffd27a");
      return sprite(p, 18, 29);
    }
    case "container": {
      const p = new Pix(48, 30);
      const c = ["#b8503a", "#3a6ab0", "#3a8a5a", "#c89a3a", "#7a4a8a"][v % 5];
      p.rect(1, 2, 46, 14, lighten(c, 0.1)); p.hline(1, 2, 46, lighten(c, 0.35));
      for (let x = 3; x < 46; x += 4) p.vline(x, 3, 12, darken(c, 0.1));
      p.rect(1, 16, 46, 12, darken(c, 0.2));
      for (let x = 3; x < 46; x += 3) p.vline(x, 17, 10, darken(c, 0.4));
      p.rect(40, 17, 6, 10, darken(c, 0.3)); p.vline(43, 17, 10, "#2a2e3a");
      return sprite(p, 24, 28);
    }
    case "wagon": {
      const p = new Pix(96, 40);
      const c = ["#6a3a2e", "#3a4a5a", "#5a5a3a", "#4a3a5a"][v % 4];
      p.rect(2, 4, 92, 18, lighten(c, 0.12)); p.hline(2, 4, 92, lighten(c, 0.35));
      for (let x = 6; x < 92; x += 10) p.rect(x, 7, 6, 12, darken(c, 0.15));
      p.rect(2, 22, 92, 14, darken(c, 0.2));
      for (let x = 4; x < 92; x += 4) p.vline(x, 23, 12, darken(c, 0.4));
      p.rect(10, 35, 10, 4, "#1a1c24"); p.rect(76, 35, 10, 4, "#1a1c24");
      if (v % 2) for (let i = 0; i < 20; i += 2) p.line(30 + i, 28 + Math.round(Math.sin(i) * 2), 32 + i, 28 + Math.round(Math.sin(i + 2) * 2), r.pick(["#ff5cae", "#5cf0ff", "#b6ff5c"]));
      return sprite(p, 48, 36);
    }
    case "portal": {
      // Neon gate in a sewer arch.
      const p = new Pix(56, 60);
      p.ellipse(28, 56, 24, 4, "#00000066");
      p.rect(4, 14, 8, 42, "#3a3448"); p.rect(44, 14, 8, 42, "#3a3448"); p.vline(5, 14, 42, "#5a5468"); p.vline(45, 14, 42, "#5a5468");
      p.ellipse(28, 16, 24, 14, "#3a3448"); p.ellipse(28, 18, 18, 10, "#0b0c16");
      p.rect(10, 18, 36, 38, "#0b0c16");
      for (let i = 0; i < 6; i++) p.set(8 + i * 8, 6 + (i % 2) * 2, "#5a5468");
      p.ellipse(28, 34, 15, 20, "#7a4ad8"); p.ellipse(28, 34, 12, 17, "#c39bff"); p.ellipse(28, 34, 9, 14, "#2a1a4a"); p.ellipse(28, 34, 5, 9, "#4a2a8a");
      p.rect(12, 52, 32, 4, "#5a5468"); p.hline(12, 52, 32, "#8a84a0");
      p.rect(18, 2, 20, 7, "#16121f"); p.rect(19, 3, 18, 5, "#2a1a4a");
      for (let i = 0; i < 5; i++) p.rect(20 + i * 3.5, 4, 2, 3, "#ff4fd8");
      return sprite(p, 28, 56);
    }
    case "locker": {
      const p = new Pix(34, 34);
      p.ellipse(17, 32, 15, 2, "#00000055");
      for (let i = 0; i < 3; i++) {
        const x = 2 + i * 10;
        p.rect(x, 4, 9, 28, ["#4a6a8a", "#5a4a7a", "#3a7a6a"][i]); p.vline(x, 4, 28, "#8aa0b8"); p.hline(x, 4, 9, "#a8b8c8");
        for (let y = 7; y < 14; y += 2) p.hline(x + 2, y, 5, "#2a3448");
        p.rect(x + 6, 17, 2, 4, "#e8c040");
      }
      p.rect(23, 18, 4, 3, "#ffd27a");
      return sprite(p, 17, 32);
    }
    case "mirror": {
      const p = new Pix(24, 40);
      p.ellipse(12, 38, 9, 2, "#00000055");
      p.rect(10, 30, 4, 8, "#5a4a3a"); p.rect(5, 36, 14, 2, "#5a4a3a");
      p.ellipse(12, 16, 10, 15, "#c8a060"); p.ellipse(12, 16, 8, 13, "#9ad8f0"); p.ellipse(10, 12, 3, 6, "#e8faff");
      p.line(6, 22, 16, 8, "#c8f0ff");
      return sprite(p, 12, 38);
    }
    case "board": {
      const p = new Pix(36, 34);
      p.ellipse(18, 32, 15, 2, "#00000055");
      p.rect(4, 22, 3, 10, "#5a4a3a"); p.rect(29, 22, 3, 10, "#5a4a3a");
      p.rect(2, 2, 32, 22, "#6a4a32"); p.rect(4, 4, 28, 18, "#a87a52");
      const cols = ["#78d2ad", "#5f6678", "#ebe8f2", "#82c48e", "#acd04a", "#f0d8b0"];
      for (let i = 0; i < 6; i++) { const x = 6 + (i % 3) * 9, y = 6 + Math.floor(i / 3) * 8; p.rect(x, y, 7, 6, "#f0e8d8"); p.disc(x + 3, y + 3, 2, cols[i]); p.set(x + 3, y, "#e84a4a"); }
      return sprite(p, 18, 32);
    }
    case "workshop": {
      const p = new Pix(36, 30);
      p.ellipse(18, 28, 16, 2, "#00000055");
      p.rect(2, 14, 32, 4, "#8a6a4a"); p.hline(2, 14, 32, "#b08a62"); p.rect(4, 18, 3, 10, "#5a4a3a"); p.rect(29, 18, 3, 10, "#5a4a3a");
      p.rect(5, 8, 8, 6, "#5a6070"); p.disc(9, 7, 3, "#9aa0b0");
      p.line(18, 13, 24, 5, "#c0c4d0", 2); p.rect(23, 3, 4, 3, "#e84a4a");
      p.rect(27, 9, 5, 5, "#e8c040");
      p.rect(2, 2, 32, 2, "#3a3448");
      return sprite(p, 18, 28);
    }
    case "neon": {
      // A neon sign on a pole: a cat, a cup or an arrow.
      const p = new Pix(30, 46);
      const col = ["#ff4fd8", "#5af0ff", "#ffd25c", "#7ee08a"][v % 4];
      p.ellipse(15, 44, 6, 2, "#00000055"); p.rect(14, 20, 2, 24, "#3a3f4c");
      p.rect(2, 2, 26, 18, "#16121f"); p.rect(3, 3, 24, 16, "#221c30");
      if (v % 3 === 0) { p.poly([[8, 16], [8, 7], [11, 10], [19, 10], [22, 7], [22, 16]], col); p.rect(11, 12, 2, 1, "#16121f"); p.rect(17, 12, 2, 1, "#16121f"); }
      else if (v % 3 === 1) { p.rect(9, 8, 10, 8, col); p.rect(19, 10, 3, 3, col); p.rect(10, 9, 8, 6, "#221c30"); p.line(12, 5, 13, 7, col); p.line(15, 5, 16, 7, col); }
      else { p.poly([[6, 9], [16, 9], [16, 5], [24, 11], [16, 17], [16, 13], [6, 13]], col); }
      return sprite(p, 15, 44);
    }
    case "billboard": {
      const p = new Pix(40, 44);
      p.ellipse(20, 42, 14, 2, "#00000055"); p.rect(8, 22, 2, 20, "#3a3f4c"); p.rect(30, 22, 2, 20, "#3a3f4c");
      p.rect(1, 2, 38, 22, "#16121f"); p.rect(2, 3, 36, 20, ["#2a3a6a", "#5a2a4a", "#2a5a4a", "#4a3a2a"][v % 4]);
      p.rect(5, 6, 14, 3, "#ffd25c"); p.rect(5, 11, 22, 2, "#e8e4dc"); p.rect(5, 15, 18, 2, "#e8e4dc"); p.disc(31, 13, 5, "#ff6a5a"); p.disc(31, 13, 3, "#ffd0c0");
      return sprite(p, 20, 42);
    }
    case "bollard": {
      const p = new Pix(8, 14);
      p.ellipse(4, 12, 3, 1, "#00000055"); p.rect(2, 3, 4, 10, "#3a3f4c"); p.rect(1, 1, 6, 3, "#5a6070"); p.hline(2, 6, 4, "#e8c040");
      return sprite(p, 4, 12);
    }
    case "lantern_string": {
      // Two posts with a sagging string of paper lanterns.
      const p = new Pix(52, 40);
      p.rect(1, 6, 2, 34, "#3a2e2a"); p.rect(49, 6, 2, 34, "#3a2e2a");
      for (let i = 0; i <= 24; i++) { const x = 2 + i * 2, y = 7 + Math.round(Math.sin((i / 24) * Math.PI) * 6); p.set(x, y, "#2a2030"); }
      const cols = ["#ff6a3a", "#ffd25c", "#ff4fd8", "#ff9a4a", "#ffd25c"];
      for (let k = 0; k < 5; k++) { const x = 8 + k * 9, y = 9 + Math.round(Math.sin(((x - 2) / 48) * Math.PI) * 6); p.vline(x, y, 2, "#2a2030"); p.ellipse(x, y + 4, 2, 3, cols[(k + v) % 5]); p.set(x, y + 3, "#fff0c0"); }
      return sprite(p, 26, 39);
    }
    case "statue": {
      // Stone plinth; the species figure is drawn on top by the hub.
      const p = new Pix(30, 22);
      p.ellipse(15, 20, 14, 2, "#00000066");
      p.rect(3, 10, 24, 10, "#6a6e80"); p.rect(3, 10, 24, 2, "#9aa0b4"); p.rect(5, 6, 20, 5, "#7a7e92"); p.hline(5, 6, 20, "#b0b6c8");
      p.rect(9, 13, 12, 4, "#c8a04a"); p.hline(9, 13, 12, "#ffd27a");
      return sprite(p, 15, 20);
    }
    case "gate": {
      // A monumental sealed gate: stairs, two cracked pillars with guardian heads, an arch with a
      // glowing paw keystone and banners. The opening is left dark; the hub animates an energy
      // veil inside it and draws the chains (variant + 10) on top.
      if (v >= 10) {
        const p = new Pix(52, 80);
        for (let i = 0; i < 5; i++) { p.line(0, 6 + i * 15, 51, 14 + i * 15, "#5a5a70", 2); p.line(51, 6 + i * 15, 0, 14 + i * 15, "#7a7a92", 2); }
        for (let i = 0; i < 26; i++) p.set(i * 2, 10 + Math.round(i * 0.3), "#b8b8cc");
        // Padlock with a paw.
        p.rect(18, 34, 16, 14, "#a07a2a"); p.rect(19, 35, 14, 12, "#e0b040"); p.hline(19, 35, 14, "#ffe08a");
        p.rect(21, 26, 2, 9, "#a07a2a"); p.rect(29, 26, 2, 9, "#a07a2a"); p.rect(21, 25, 10, 2, "#a07a2a");
        p.disc(26, 42, 2, "#3a2a10"); p.set(23, 38, "#3a2a10"); p.set(25, 37, "#3a2a10"); p.set(27, 37, "#3a2a10"); p.set(29, 38, "#3a2a10");
        return sprite(p, 26, 0);
      }
      const glow = v === 1 ? "#ff5a3a" : "#8a4aff", glowL = v === 1 ? "#ffc08a" : "#d8b8ff";
      const p = new Pix(112, 128);
      p.ellipse(56, 124, 54, 4, "#00000077");
      // Stairs.
      for (let s = 0; s < 3; s++) { p.rect(14 - s * 4, 116 + s * 3 - 6, 84 + s * 8, 4, ["#4a4458", "#3e3a4c", "#343040"][s]); p.hline(14 - s * 4, 110 + s * 3, 84 + s * 8, "#6a6280"); }
      // Pillars with carved bands and glowing cracks.
      for (const x of [10, 82]) {
        p.rect(x, 30, 20, 82, "#3a3448"); p.rect(x + 2, 30, 4, 82, "#4e4660"); p.rect(x + 16, 30, 4, 82, "#2a2636");
        for (let y = 40; y < 108; y += 16) p.hline(x, y, 20, "#2a2636");
        p.line(x + 8, 50, x + 12, 62, glow); p.line(x + 12, 62, x + 9, 74, glow); p.set(x + 10, 56, glowL); p.line(x + 6, 88, x + 11, 98, glow);
        p.rect(x - 3, 24, 26, 8, "#4a4258"); p.hline(x - 3, 24, 26, "#7a7290"); p.rect(x - 2, 108, 24, 6, "#4a4258");
      }
      // Guardian heads on the pillars: a cat on the left, a dog on the right.
      p.ball(20, 16, 8, 7, "#5a5470", "#7a7290", "#2e2a3c"); p.poly([[13, 12], [14, 3], [19, 9]], "#5a5470"); p.poly([[21, 9], [26, 3], [27, 12]], "#5a5470");
      p.rect(16, 14, 2, 2, glow); p.rect(22, 14, 2, 2, glow);
      p.ball(92, 16, 8, 7, "#5a5470", "#7a7290", "#2e2a3c"); p.ellipse(84, 17, 3, 6, "#46405a"); p.ellipse(100, 17, 3, 6, "#46405a"); p.ellipse(92, 20, 4, 3, "#6a6480");
      p.rect(88, 14, 2, 2, glow); p.rect(94, 14, 2, 2, glow);
      // Arch over the opening, keystone with a glowing paw.
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI + (i / 16) * Math.PI, x = Math.round(56 + Math.cos(a) * 30), y = Math.round(44 + Math.sin(a) * 22);
        p.rect(x - 4, y - 4, 9, 9, i % 2 ? "#4a4258" : "#423c52"); p.set(x - 4, y - 4, "#6a6280");
      }
      p.rect(30, 44, 52, 72, "#0a0812");
      p.rect(48, 14, 16, 14, "#5a5470"); p.hline(48, 14, 16, "#8a82a0");
      p.disc(56, 22, 3, glow); p.set(56, 22, glowL); p.disc(52, 18, 1, glow); p.disc(55, 16, 1, glow); p.disc(58, 16, 1, glow); p.disc(61, 18, 1, glow);
      // Hanging banners.
      for (const x of [34, 70]) {
        p.rect(x, 44, 8, 26, v === 1 ? "#7a1a1a" : "#3a1a6a"); p.poly([[x, 70], [x + 8, 70], [x + 4, 75]], v === 1 ? "#7a1a1a" : "#3a1a6a");
        p.vline(x + 4, 50, 14, glow); p.hline(x + 1, 56, 6, glow); p.hline(x, 44, 8, "#c8a04a");
      }
      return sprite(p, 56, 124);
    }
    case "fountain": {
      const p = new Pix(52, 34);
      p.ellipse(26, 30, 25, 4, "#00000066");
      p.ellipse(26, 24, 24, 8, "#5a6070"); p.ellipse(26, 23, 21, 6, "#3a7ad8"); p.ellipse(26, 22, 17, 4, "#6ab4ff");
      p.rect(23, 6, 6, 17, "#7a7e92"); p.rect(19, 4, 14, 3, "#9aa0b4");
      p.line(26, 3, 18, 14, "#bff0ff"); p.line(26, 3, 34, 14, "#bff0ff"); p.vline(26, 0, 4, "#e8faff");
      p.set(16, 20, "#ffffff"); p.set(35, 22, "#ffffff"); p.set(24, 25, "#ffffff");
      return sprite(p, 26, 30);
    }
    case "merchant": {
      // A covered gear stall with a hanging sign and stacked goods.
      const p = new Pix(44, 40);
      p.ellipse(22, 37, 20, 3, "#00000066");
      p.rect(3, 14, 2, 22, "#3a2e2a"); p.rect(39, 14, 2, 22, "#3a2e2a");
      for (let i = 0; i < 8; i++) p.rect(1 + i * 5, 8, 5, 8, i % 2 ? "#e8c04a" : "#6a4ab0");
      p.hline(1, 8, 42, "#ffe08a");
      p.rect(4, 24, 36, 12, "#7a5a3a"); p.hline(4, 24, 36, "#a07a52");
      p.rect(8, 18, 8, 6, "#5a6070"); p.rect(18, 19, 7, 5, "#c84a4a"); p.rect(27, 17, 9, 7, "#3a8a6a"); p.set(31, 19, "#ffd25c");
      p.rect(14, 0, 16, 7, "#2a2030"); p.hline(16, 3, 12, "#ffd25c");
      return sprite(p, 22, 37);
    }
    default: {
      const p = new Pix(8, 8);
      if (!kind.startsWith("w_")) p.rect(0, 0, 8, 8, "#ff00ff"); // things of the open world whose art is not packed yet draw nothing
      return sprite(p, 4, 8);
    }
  }
}

export const propColor = (c: Color) => c;
