// The Tower's own people on the lit painter (gfx/rig): brass, tin, enamel, porcelain and glass. Seven small ones and the
// Regulator, each with a walk and four pictures of its own move. Which picture shows when stands at the end. Drawing only.
import { Pix, mix } from "./pixel";
import { Rig } from "./rig";
import type { CritterSprite } from "./critters";
import type { Enemy } from "../game/types";

const TAU = Math.PI * 2;
const ramp = (c: string, dark = "#140e26", light = "#fff1cc", d = 0.82, l = 0.5) => [mix(c, dark, d), mix(c, dark, d * 0.6), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];
const BRASS = ramp("#c88a34", "#1c0c08", "#fff2b0", 0.86, 0.66), STEEL = ramp("#7a88a4", "#0a0c1c", "#ecf6ff", 0.84, 0.66), IVORY = ramp("#e8dcc0", "#3a2430", "#ffffff", 0.74, 0.7), INK = ramp("#2c2838", "#07060e", "#9a98c0", 0.8, 0.5);
type Paint = (g: Rig, f: number, atk: number) => void;
type Work = { w: number; h: number; ay: number; walk: number; paint: Paint };
const air = (g: Rig, x: number, y: number, col: string) => g.px(x, y, { air: true, em: col });
const ground = (g: Rig, r: number) => { for (let j = -1; j <= 1; j++) for (let i = -r + Math.abs(j) * 2; i <= r - Math.abs(j) * 2; i++) air(g, i, j, j ? "#05060c40" : "#05060c66"); };
/** The bow of a key seen while it turns: two lobes that close up and open again. k is the phase, 0..1. */
function key(g: Rig, x: number, y: number, r: number, k: number, br: number, z: number, lean = 0) {
  const w = Math.cos(k * Math.PI), side = Math.max(0.16, Math.abs(w));
  g.begin(z); g.limb(x, y, x + lean * 4, y - r * 1.1, 0.9, 0.9, br);
  g.begin(z + 0.4); const cx = x + lean * 6, cy = y - r * 1.75;
  for (const s of [-1, 1]) { g.blob(cx + s * r * 0.72 * side, cy, r * 0.74 * side + 0.5, r * 0.78, br); if (side > 0.45) g.px(cx + s * r * 0.8 * side, cy, { em: "#1a0c12" }); }
  g.px(cx - r * side, cy - r * 0.4, { em: "#fff2b0" });
}
/** A white dial with twelve ticks and two hands; mood: how the hands lie, minutes past. */
function face(g: Rig, x: number, y: number, r: number, h: number, m: number, z: number, white: number, rim: number, glow = "") {
  g.begin(z); g.blob(x, y, r + 1.3, r + 1.3, rim); g.begin(z + 0.5); g.blob(x, y, r, r, white, 0, 0.34);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (r > 4 || i % 3 === 0) g.px(x + Math.cos(a) * (r - 1.2) - 0.5, y + Math.sin(a) * (r - 1.2) - 0.5, { em: i % 3 ? "#8a7058" : "#3a2430" }); }
  const hand = (a: number, l: number, c: string) => g.line(x - 0.5, y - 0.5, x - 0.5 + Math.cos(a) * l, y - 0.5 + Math.sin(a) * l, { em: c });
  hand((m / 60) * TAU - Math.PI / 2, r * 0.74, "#241628"); hand((h / 12) * TAU - Math.PI / 2, r * 0.5, "#241628"); g.px(x - 0.5, y - 0.5, { em: "#c83a3a" });
  if (glow) g.lights.push({ x, y, z: z + 8, c: glow, p: 0.5, r: r * 3 });
}

const WORK: Record<string, Work> = {
  // Wind-Up Mouse: two halves of printed tin on wheels, a coil for a tail and a key that is far too big for it.
  windup: {
    w: 32, h: 30, ay: 25, walk: 4,
    paint: (g, f, atk) => {
      const tin = g.mat(ramp("#5a8ac0", "#0c1030", "#e0f4ff", 0.84, 0.66), 5), red = g.mat(ramp("#d8484a", "#2a0614", "#ffc8a8", 0.84, 0.6), 3), br = g.mat(BRASS, 5), pink = g.mat(ramp("#f0a0a0", "#4a1428", "#fff0e8")), dark = g.mat(INK, 2);
      const down = atk >= 3, y = down ? -5 : -7 - (f & 1) * 0.6;
      ground(g, 8); if (down) g.turn(0.18);
      g.begin(1); for (const x of [-4.5, 4]) { g.blob(x, -2.4, 2.6, 2.6, dark); const a = f * 0.9 + x; g.px(x + Math.cos(a) * 1.4, -2.4 + Math.sin(a) * 1.4, { em: "#c8d4e8" }); g.px(x - 0.5, -2.9, { em: "#ffd27a" }); }
      g.begin(1.4); for (let i = 0; i < 9; i++) { const u = i / 8; g.blob(-8.5 - u * 5.5, y + 1 - u * (down ? 1 : 3) + Math.sin(i * 2.1 + f * 1.4) * 1.5, 0.9, 0.9, br); }
      g.begin(3); g.blob(-1, y, 7.4, 5.4, tin); g.begin(3.2); g.limb(3, y + 0.8, 9.4, y + 2, 3.8, 1.2, tin);
      g.line(-8, y + 1.4, 8, y + 1.8, { tone: -0.34, own: false }); // the seam of the two halves
      g.begin(3.5); g.slab([[-6, y - 3.4], [0, y - 4.6], [2, y - 1.4], [-5, y + 0.2]], red, 1); // a painted saddle
      g.begin(4); g.blob(3.6, y - 4.4, 2.8, 3, tin); g.blob(3.9, y - 4.2, 1.6, 1.9, pink); g.begin(2.6); g.blob(0.8, y - 5, 2.2, 2.4, tin);
      g.begin(4.4); g.blob(10, y + 2, 1.2, 1.1, red);
      if (down) { g.px(6, y - 0.5, { em: "#141020" }); g.px(7, y + 0.5, { em: "#141020" }); g.px(7, y - 0.5, { em: "#141020" }); g.px(6, y + 0.5, { em: "#141020" }); }
      else { g.px(6, y - 0.5, { em: "#ffffff" }); g.px(7, y - 0.5, { em: "#141020" }); g.px(6, y - 1.5, { em: "#141020" }); }
      for (const s of [-1, 1]) g.line(9, y + 2.6 + s * 0.4, 12, y + 2.6 + s * 1.8, { make: true, mat: dark });
      key(g, -2.5, y - 4, 4, down ? 0.12 : f / 4 + atk * 0.2, br, 5, down ? -0.7 : 0);
    },
  },
  // Tin Sentry: a toy guard on a green stand. He hops, stand and all; the shako never moves.
  ticker: {
    w: 56, h: 57, ay: 51, walk: 4,
    paint: (g, f, atk) => {
      const coat = g.mat(ramp("#cc3040", "#24061a", "#ffb09a", 0.86, 0.6), 4), white = g.mat(ramp("#e8e4ea", "#3a3454", "#ffffff", 0.76, 0.7), 2), black = g.mat(INK, 4), br = g.mat(BRASS, 5), skin = g.mat(ramp("#f0b890", "#4a1a28", "#fff2dc"), 1), green = g.mat(ramp("#3a8a5a", "#081c1c", "#c8ffc8", 0.84, 0.5), 2), wood = g.mat(ramp("#9a5a32", "#1c0a0c", "#ffd8a0"), 1), st = g.mat(STEEL, 6);
      const up = atk ? 0 : [0, 5, 0, 4][f % 4], lean = atk === 3 ? 0.14 : up ? 0.08 * (f === 1 ? 1 : -1) : 0, y = -up;
      ground(g, 8); g.turn(lean);
      g.begin(1); g.blob(0, y - 1.4, 8.4, 2.9, green); g.begin(1.3); g.blob(0, y - 2.6, 7.4, 2.2, green, 0, 0.3);
      g.begin(2); for (const x of [-2.6, 2.4]) { g.limb(x, y - 3, x, y - 13, 2.1, 2.4, white); g.begin(2.2); g.limb(x, y - 2.6, x + 1.2, y - 2.6, 1.7, 1.3, black); g.begin(2); }
      g.begin(3); g.slab([[-5.6, y - 12], [5.4, y - 12], [6, y - 25], [-6, y - 25]], coat, 2.4); g.begin(3.1); g.slab([[-6.4, y - 9.4], [-1, y - 11], [-1.6, y - 14], [-6, y - 14]], coat, 1); // the tail of the coat
      g.begin(3.5); g.line(-5, y - 24, 4, y - 13, { mat: white, tone: 0.2, own: false }, 2); g.line(4, y - 24, -4, y - 13, { mat: white, tone: 0.2, own: false }, 2); g.begin(3.8); g.blob(0, y - 18.5, 1.7, 1.7, br);
      g.begin(3.6); g.slab([[-5.6, y - 12], [5.4, y - 12], [5.4, y - 13.6], [-5.6, y - 13.6]], black, 0.5);
      g.begin(4); for (const x of [-6.2, 6]) g.blob(x, y - 24.4, 2.7, 1.7, br); // epaulettes
      g.begin(4.4); g.blob(0.6, y - 29, 4.4, 4.2, skin); g.px(2, y - 29.5, { em: "#1a1020" }); g.px(4, y - 29.5, { em: "#1a1020" }); g.px(3, y - 27.6, { em: "#8a2a2a" }); g.px(4, y - 27.6, { em: "#8a2a2a" }); g.px(1.4, y - 28, { em: "#f08a7a" });
      g.begin(5); g.slab([[-4.8, y - 31], [5.8, y - 31], [6.4, y - 43], [-5.6, y - 43]], black, 2); g.begin(5.3); g.slab([[-5, y - 31], [7.6, y - 31], [7, y - 32.6], [-5, y - 32.6]], br, 0.6); g.begin(5.4); g.blob(1.6, y - 37.4, 2.3, 2.6, br); g.px(1, y - 38, { em: "#fff2b0" });
      g.begin(5.6); g.limb(1, y - 43, 1.6, y - 48.5, 1.6, 2.1, coat);
      // The gun: shouldered, then level, then all the way out.
      const gun = (x0: number, y0: number, x1: number, y1: number) => { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l; g.begin(6); g.limb(x0, y0, x0 + ux * l * 0.46, y0 + uy * l * 0.46, 1.9, 1.2, wood); g.limb(x0 + ux * l * 0.4, y0 + uy * l * 0.4, x0 + ux * l * 0.76, y0 + uy * l * 0.76, 1, 0.9, st); g.begin(6.3); g.limb(x0 + ux * l * 0.76, y0 + uy * l * 0.76, x1, y1, 1, 0.4, st); g.px(x1, y1, { em: atk ? "#fff6e0" : "#dff0ff", make: true }); };
      const arm = (x: number, yy: number, sx: number) => { g.begin(6.4); g.limb(sx, y - 23, x, yy, 2.1, 1.7, coat); g.begin(6.6); g.blob(x, yy, 1.7, 1.6, white); };
      if (!atk) { gun(7, y - 10, 5, y - 45); arm(7, y - 15, 5.6); g.begin(2.8); g.limb(-5.6, y - 23, -6.8, y - 15, 1.9, 1.7, coat); g.blob(-6.8, y - 14, 1.6, 1.5, white); }
      else { const push = [0, -3, -4, 6, 4][atk], yy = y - 19; gun(-6 + push, yy + 1.6, 21 + push, yy - 0.6); arm(8 + push * 0.8, yy + 0.4, 5); arm(-1 + push * 0.8, yy + 2, 2); if (atk === 3) for (let k = 0; k < 7; k++) air(g, 12 + k * 2, yy - 3 - (k % 2) * 6, "#fff6e0cc"); }
    },
  },
  // Yesterhound: all ribs and springs, a dial in its shoulder, and a clock hand for a tail.
  yesterhound: {
    w: 56, h: 40, ay: 35, walk: 4,
    paint: (g, f, atk) => {
      const br = g.mat(ramp("#a8742e", "#160a0c", "#ffe8a0", 0.86, 0.66), 5), dk = g.mat(INK, 3), st = g.mat(STEEL, 6), white = g.mat(IVORY, 2), rim = g.mat(BRASS, 5);
      const bite = atk === 1 || atk === 2, pant = atk === 3, p = (f / 4) * TAU, bob = atk ? 0 : Math.sin(p * 1) * 1.3, y = -16 + bob;
      ground(g, 13);
      const leg = (hx: number, ph: number, z: number, back: boolean, far: boolean) => {
        const s = atk ? (back ? -2 : 3) : Math.sin(p + ph) * 6.5, l = atk ? 0 : Math.max(0, Math.cos(p + ph)) * 4, fx = hx + s, fy = -1.4 - l, kx = hx + s * 0.4 + (back ? 2.6 : -1.6), ky = y + 7.5 - l * 0.4;
        g.bias = far ? -0.2 : 0; g.begin(z); g.limb(hx, y + 1.4, kx, ky, back ? 2.9 : 2.1, 1.3, br); g.begin(z + 0.2); g.limb(kx, ky, fx - (back ? 1.6 : 0), fy - 2, 1, 0.8, st); g.limb(fx - (back ? 1.6 : 0), fy - 2, fx + 1.4, fy, 0.9, 1, br); g.begin(z + 0.4); g.blob(kx, ky, 1.5, 1.5, rim); g.bias = 0;
      };
      leg(8, Math.PI * 0.9, 1, false, true); leg(-9, 0.4, 1, true, true);
      // The tail: the second hand of a very large clock.
      { const a = (atk ? -0.5 : -0.9 + Math.sin(p) * 0.18), x1 = -12 - Math.cos(a) * 13, y1 = y - 3 + Math.sin(a) * 13; g.begin(1.6); g.limb(-12, y - 2, x1, y1, 1, 0.6, st); g.begin(1.8); g.blob(-12 - Math.cos(a) * 9, y - 3 + Math.sin(a) * 9, 2.2, 2.2, st); g.px(-12.5 - Math.cos(a) * 9, y - 3.5 + Math.sin(a) * 9, { em: "#10101c" }); }
      // A tucked belly between two barrels, the ribs of one long spring.
      g.begin(3); g.blob(-9, y, 5.4, 4.6, br); g.begin(3.1); g.blob(7, y, 6.2, 5.6, br); g.begin(2.7); g.limb(-6, y - 1.4, 4, y - 1.6, 2.7, 3.3, dk);
      for (let i = 0; i < 6; i++) { g.begin(2.9); g.limb(-5.4 + i * 1.9, y - 4.3, -4.8 + i * 1.9, y + 1 + (i > 3 ? 1 : 0), 0.75, 0.75, st); }
      face(g, 7.4, y + 0.2, 3.7, 10 - f, (60 - f * 15) % 60, 4, white, rim);
      leg(8.6, 0, 5, false, false); leg(-8.6, Math.PI * 1.35, 5, true, false);
      // The long head, low when it runs, all jaw when it has somebody.
      const hx = bite ? 18 : pant ? 16 : 17, hy = y + (bite ? -1 : pant ? 1 : -6), open = bite ? 3.6 : pant ? 2.4 : 0.8;
      g.begin(3.4); g.limb(10, y - 2.6, hx - 4, hy, 3, 2.3, br); for (let i = 0; i < 3; i++) g.line(11 + i * 1.6, y - 6 + i * 0.4, 12 + i * 1.6, y - 1.4, { tone: -0.24 });
      g.begin(5.4); g.limb(hx - 2, hy + open * 0.5 + 0.8, hx + 7, hy + open + 1.4, 1.5, 0.8, dk); g.begin(6); g.blob(hx - 2, hy - 0.6, 3.5, 3, br); g.limb(hx, hy - 0.8, hx + 8, hy - open * 0.35 + 0.4, 2.1, 1, br);
      if (open > 1) for (let i = 0; i < 4; i++) { g.px(hx + 2 + i * 1.6, hy + 1.2 - open * 0.1, { make: true, em: "#fffbe8" }); g.px(hx + 2.8 + i * 1.6, hy + open + 0.2, { make: true, em: "#fffbe8" }); }
      g.begin(6.4); g.limb(hx - 4, hy - 2.6, hx - 6.6, hy - (pant ? 1 : 5), 1.4, 0.5, br);
      g.px(hx, hy - 1.6, { em: "#eaffff" }); g.px(hx + 1, hy - 1.6, { em: "#5ad8ff" }); g.px(hx - 1, hy - 1.6, { em: "#5ad8ff" }); g.lights.push({ x: hx, y: hy, z: 12, c: "#5ad8ff", p: 0.45, r: 12 });
    },
  },
  // Music-Box Dancer: porcelain on one toe, on the little brass plate she was once screwed to.
  dancer: {
    w: 60, h: 54, ay: 48, walk: 4,
    paint: (g, f, atk) => {
      const por = g.mat(ramp("#f4e6e0", "#5a3a58", "#ffffff", 0.7, 0.7), 5), tul = g.mat(ramp("#f08ab8", "#4a1048", "#fff0f6", 0.8, 0.66), 1), tul2 = g.mat(ramp("#f8c0d8", "#6a2a5a", "#ffffff", 0.7, 0.7), 1), hair = g.mat(ramp("#5a3020", "#140610", "#f0b070"), 4), br = g.mat(BRASS, 6), rose = g.mat(ramp("#e0406a", "#2a0618", "#ffc0c8"), 3);
      const kick = atk >= 3, bent = atk === 1 || atk === 2, turn = (f % 4) / 4, side = Math.cos(turn * TAU), wind = Math.sin(turn * TAU), y = bent ? 2 : 0;
      ground(g, 7);
      g.begin(1); g.blob(0, -1.6, 6.4, 2.4, br); g.begin(1.3); g.blob(0, -2.6, 5, 1.7, br, 0, 0.3); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + turn * 1.5; g.px(Math.cos(a) * 5, -2 + Math.sin(a) * 1.4, { tone: -0.4 }); }
      // The leg she stands on, and the one she does not need.
      g.begin(2); g.limb(0, -3, bent ? 1.4 : 0, -11 + y, 1, 1.5, por); g.limb(bent ? 1.4 : 0, -11 + y, 0, -20 + y, 1.5, 2, por); g.begin(2.2); g.limb(0, -2.8, 0, -5, 1, 1.2, rose);
      if (kick) { g.begin(3); g.limb(1, -20, 13, -22, 2, 1.4, por); g.limb(13, -22, 23, -23.5, 1.4, 0.8, por); g.begin(3.2); g.limb(20, -23, 25, -24, 1.2, 0.6, rose); }
      else { const kx = bent ? 7 : 6 * (side >= 0 ? 1 : -1), ky = -15 + y; g.begin(1.8); g.limb(0, -20 + y, kx, ky, 1.8, 1.4, por); g.limb(kx, ky, kx * 0.2, -10 + y, 1.4, 0.8, por); g.begin(2); g.limb(kx * 0.3, -11 + y, 0, -9 + y, 1.1, 0.7, rose); }
      // The tutu: a plate of tulle that tips with the turn.
      const tip = wind * 1.6, R = bent ? 11.5 : 12.5 + Math.abs(wind);
      g.begin(3.4); g.blob(0, -21 + y, R, 3.4, tul, tip * 0.05); g.begin(3.8); g.blob(0, -22.2 + y, R * 0.8, 2.6, tul2, tip * 0.05); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + turn * TAU, x = Math.cos(a) * R * 0.92, yy = -21 + y + Math.sin(a) * 2.8; g.px(x, yy, { tone: i % 2 ? 0.3 : -0.3 }); }
      g.begin(4.2); g.limb(0, -23 + y, 0, -30 + y, 2.4, 3, tul); g.line(0, -30 + y, 0, -24 + y, { tone: -0.3 }); g.begin(4.4); g.blob(side * 1, -27.6 + y, 1, 1, br);
      // Arms: a ring over her head, thrown wide when she kicks.
      g.begin(4.6); if (kick) { g.limb(2, -30, -9, -34, 1.3, 0.9, por); g.limb(2, -30, 10, -36, 1.3, 0.9, por); } else if (bent) { g.limb(-2, -30 + y, -8, -26 + y, 1.3, 1, por); g.limb(-8, -26 + y, -2, -23 + y, 1, 0.8, por); g.limb(2, -30 + y, 8, -26 + y, 1.3, 1, por); g.limb(8, -26 + y, 3, -23 + y, 1, 0.8, por); }
      else for (const s of [-1, 1]) { const w = 4 + 3.4 * Math.abs(side); g.limb(s * 2, -30, s * w, -37, 1.2, 1, por); g.limb(s * w, -37, s * 1, -43.5, 1, 0.7, por); }
      g.begin(5); g.limb(0, -30 + y, 0, -33 + y, 1.2, 1.2, por); g.begin(5.4); g.blob(side * 0.4, -36 + y, 3.6, 3.9, por); g.begin(5.7); g.blob(-side * 0.6, -38 + y, 3.7, 2.5, hair); if (side < 0) g.blob(0, -36.4 + y, 3.5, 3.3, hair); g.begin(6); g.blob(-side * 1.6, -41 + y, 2, 1.9, hair); g.px(-side * 1.6, -39.4 + y, { em: "#ff7aa8" }); g.px(-side * 1.6 + 1, -39.4 + y, { em: "#ff7aa8" });
      if (side >= 0) { const ex = 1 + side; g.px(ex, -36.4 + y, { em: "#3a1a30" }); if (side > 0.3 || wind) g.px(ex - 2, -36.4 + y, { em: "#3a1a30" }); g.px(ex + 0.6, -34.6 + y, { em: "#e0406a" }); g.px(ex - 3, -35 + y, { em: "#ffb0b8" }); }
      g.line(2, -30 + y, 1, -26 + y, { em: "#c8a0b0" }); // the crack where she was dropped once
      if (kick) { for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU + f; if (k % 5) air(g, Math.cos(a) * 25, -5 + Math.sin(a) * 6 - 14 * (Math.cos(a) > 0.6 ? 1 : 0), k % 2 ? "#ff9ad8cc" : "#fff0f8cc"); } g.lights.push({ x: 14, y: -22, z: 10, c: "#ff9ad8", p: 0.4, r: 20 }); }
    },
  },
  // Turnback: a fat pocket watch on two thin legs, its chain dragging behind. On its back the hands race the wrong way.
  turnback: {
    w: 50, h: 51, ay: 45, walk: 4,
    paint: (g, f, atk) => {
      const br = g.mat(ramp("#d89a3a", "#200c08", "#fff4b8", 0.86, 0.7), 6), white = g.mat(IVORY, 3), dk = g.mat(INK, 4), st = g.mat(STEEL, 6), boot = g.mat(ramp("#8a3a2a", "#1c0608", "#ffb890"), 4), glass = "#a8f0ff";
      const p = (f / 4) * TAU, lying = atk === 3, lid = atk === 1 || atk === 2;
      ground(g, lying ? 13 : 10);
      if (lying) { // on its back, legs in the air
        const y = -6; g.begin(1); for (const [x, s] of [[-4, f ? -1 : 1], [4, f ? 1 : -1]] as const) { g.limb(x + 13, y - 1, x + 19, y - 5 - s * 2, 1, 1, st); g.begin(1.4); g.blob(x + 20, y - 7 - s * 2, 2.6, 2, boot); g.begin(1); }
        g.begin(2); g.blob(0, y + 1, 14, 6.4, br); g.begin(2.6); g.blob(0, y - 0.6, 12.6, 5.4, br); g.begin(3); g.blob(0, y - 1, 10.4, 4.2, white, 0, 0.2);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.px(Math.cos(a) * 9, y - 1 + Math.sin(a) * 3.4, { em: i % 3 ? "#8a7058" : "#3a2430" }); }
        const a = -f * 1.3 - 0.6; g.line(0, y - 1, Math.cos(a) * 7.4, y - 1 + Math.sin(a) * 3, { em: "#2a6ad8" }); g.line(0, y - 1, Math.cos(a * 0.3) * 4.6, y - 1 + Math.sin(a * 0.3) * 1.8, { em: "#241628" }); g.px(0, y - 1, { em: "#c83a3a" });
        for (let i = 0; i < 10; i++) { const b = -(i / 10) * 4.4 - f * 1.3; air(g, Math.cos(b) * 17, y - 1 + Math.sin(b) * 8, i < 4 ? "#e0fbff" : "#6ad0ffaa"); }
        g.begin(1.6); g.limb(-13, y + 1, -17, y, 1.7, 1.7, br); g.begin(1.8); g.blob(-19, y, 2.4, 2.2, br); g.px(-19, y, { em: "#1a0c12" });
        g.lights.push({ x: 0, y: y - 6, z: 12, c: glass, p: 0.6, r: 22 }); return;
      }
      const bob = atk ? 0 : Math.abs(Math.sin(p)) * 1.6, y = -21 - bob, tilt = atk ? 0 : Math.sin(p) * 0.08; g.turn(tilt);
      for (const [hx, ph, z] of [[-4, Math.PI, 1], [4, 0, 1.4]] as const) { const s = atk ? 0 : Math.sin(p + ph) * 5, l = atk ? 0 : Math.max(0, Math.cos(p + ph)) * 3.4; g.begin(z); g.limb(hx, y + 10, hx + s * 0.4 + 1, -8 - l, 1, 1, st); g.limb(hx + s * 0.4 + 1, -8 - l, hx + s, -3 - l, 1, 1, st); g.begin(z + 0.2); g.limb(hx + s - 0.6, -2 - l, hx + s + 3, -1.6 - l, 2.1, 1.6, boot); }
      g.begin(1.2); for (let i = 0; i < 8; i++) { const u = i / 7; g.blob(-11 - u * 9, y + 4 + u * 13 - Math.sin(u * 3.1) * 3 + Math.sin(p + i) * 0.7, 1.3, 1, br); if (i % 2) g.px(-11.5 - u * 9, y + 4 + u * 13 - Math.sin(u * 3.1) * 3, { tone: -0.5 }); }
      if (lid) { g.begin(1.8); g.blob(-9, y - 12, 6, 9.6, br, 0.6); g.begin(2); g.blob(-8.4, y - 11.6, 4.4, 8, br, 0.6, 0.3); } // the lid thrown back
      g.begin(3); g.blob(0, y, 12.6, 12.2, br); g.begin(3.6); g.blob(0.8, y + 0.2, 10.6, 10.4, dk, 0, 0.3); g.begin(4); g.blob(0.8, y + 0.2, 9.8, 9.6, white, 0, 0.26);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.px(0.4 + Math.cos(a) * 8.2, y - 0.2 + Math.sin(a) * 8.1, { em: i % 3 ? "#9a8068" : "#3a2430" }); if (i % 3 === 0) g.px(0.4 + Math.cos(a) * 7.2, y - 0.2 + Math.sin(a) * 7.1, { em: "#3a2430" }); }
      // The hands are its eyebrows: ten to two when it is well, twenty past eight when it is not.
      const brow = lid ? 2.2 : -1.8; g.line(1, y + 0.4 - 1, -5, y - 1 + brow, { em: "#241628" }, 2); g.line(1, y - 0.6, 6.4, y - 1 + brow, { em: "#241628" }, 2);
      g.px(-2.4, y + 2, { em: "#241628" }); g.px(-1.4, y + 2, { em: "#241628" }); g.px(4, y + 2, { em: "#241628" }); g.px(5, y + 2, { em: "#241628" }); if (lid) { g.rect(-1, y + 5, 5, 3, { em: "#5a1424" }); g.px(0, y + 5, { em: "#fffbe8" }); g.px(2, y + 5, { em: "#fffbe8" }); } else { g.line(-1, y + 5.4, 4, y + 5.4, { em: "#6a3a3a" }); g.px(5, y + 4.6, { em: "#6a3a3a" }); }
      g.line(-6, y - 6, -3, y - 8.4, { em: "#ffffff" }); g.px(-7, y - 4.6, { em: "#ffffff" }); // glass
      g.begin(4.6); g.limb(0, y - 12, 0, y - 14.4, 2.4, 2.8, br); for (const x of [-2, 0, 2]) g.line(x, y - 15.6, x, y - 13, { tone: -0.24 }); g.begin(4.8); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.blob(Math.cos(a) * 3.8, y - 19 + Math.sin(a) * 2.8, 1, 1, br); }
      if (lid) { for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU, r = atk === 1 ? 15 : 18; if (k % 3) air(g, 0.8 + Math.cos(a) * r, y + Math.sin(a) * r * 0.96, "#ffe08acc"); } g.lights.push({ x: 0, y, z: 14, c: "#ffd27a", p: 0.5, r: 24 }); }
    },
  },
  // Gnomon: a sundial that got up. Robe of green bronze, the numbers along its hem, and a blade where a face would be.
  gnomon: {
    w: 48, h: 64, ay: 58, walk: 4,
    paint: (g, f, atk) => {
      const robe = g.mat(ramp("#3f8a80", "#06141c", "#c8fff0", 0.86, 0.55), 3), in0 = g.mat(ramp("#1c3440", "#04080e", "#7ac8d0"), 2), blade = g.mat(ramp("#c8a050", "#1c100c", "#fff6c0", 0.86, 0.7), 6), stone = g.mat(ramp("#8a8494", "#14101e", "#f0ecff", 0.82, 0.5), 1);
      const p = (f / 4) * TAU, sway = Math.sin(p) * 1.4, lift = atk ? -1 : Math.abs(Math.cos(p)) * 1.2, y = -lift; ground(g, 12);
      // A stone plate walks underneath, one corner after the other.
      g.begin(1); g.blob(sway * 0.6, y - 2, 12.4, 3.4, stone); g.begin(1.2); g.blob(sway * 0.6, y - 3.4, 11.2, 2.6, stone, 0, 0.3); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; g.px(sway * 0.6 + Math.cos(a) * 10.4, y - 2.6 + Math.sin(a) * 2.6, { tone: -0.5 }); }
      const S = (x: number, yy: number): [number, number] => [x + sway * (-yy / 46), y + yy];
      g.begin(2); g.slab([S(-9.6, -3), S(9.8, -3), S(7, -22), S(4.4, -34), S(-4.4, -34), S(-7, -22)], robe, 3.4);
      for (const [x0, x1] of [[-6, -3], [-2.4, -1], [2.6, 1], [6.4, 3]]) { const [ax, ay] = S(x0, -5), [bx, by] = S(x1, -30); g.line(ax, ay, bx, by, { tone: -0.26, own: true }); g.line(ax + 1, ay, bx + 1, by, { tone: 0.12, own: true }); }
      { const n = 7; for (let i = 0; i < n; i++) { const x = -8 + i * 2.7, [a, b] = S(x, -6.4); g.line(a, b, a, b - 2.4, { mat: blade, tone: 0.1 }); if (i % 3 === 0) g.line(a + 1, b, a + 1, b - 2.4, { mat: blade, tone: 0.1 }); } const [a, b] = S(-9, -10), [c, d] = S(9, -10); g.line(a, b, c, d, { mat: blade, tone: 0 }); }
      // Sleeves, folded over a small level.
      g.begin(3.4); { const [a, b] = S(-5, -28), [c, d] = S(-2, -19), [k, l] = S(5, -28), [m, n] = S(3, -19); g.limb(a, b, c, d, 2.8, 3.2, robe); g.limb(k, l, m, n, 2.8, 3.2, robe); g.begin(3.8); g.limb(c - 1, d, m + 1, n, 2, 2, in0); }
      // The hood is empty; the blade stands on it like a sail.
      g.begin(4); { const [a, b] = S(0.6, -36); g.blob(a, b, 6, 6.4, robe); g.begin(4.5); g.blob(a + 1.6, b + 0.4, 4.2, 4.9, in0, 0, 0.3); g.px(a + 1, b, { em: "#e0ffff" }); g.px(a + 4, b, { em: "#e0ffff" }); g.px(a + 1, b + 1, { em: "#5ad8e8" }); g.px(a + 4, b + 1, { em: "#5ad8e8" }); g.lights.push({ x: a + 3, y: b, z: 12, c: "#6ae0f0", p: 0.5, r: 11 }); }
      g.begin(5); g.slab([S(-7, -40), S(9, -40), S(-6, -55)], blade, 1.6); g.line(...S(-5.4, -52), ...S(6, -41), { tone: 0.4 }); g.begin(5.2); { const [a, b] = S(-3.6, -44); g.disc(a, b, 1.4, { em: "#14101e" }); }
      g.begin(5.4); g.limb(...S(-8, -40), ...S(10, -40), 1.1, 1.1, blade);
    },
  },
  // Second-Hand Dealer: opens his coat, and there they hang. He runs with it shut and an hourglass under his arm.
  secondhand: {
    w: 48, h: 48, ay: 42, walk: 4,
    paint: (g, f, atk) => {
      const coat = g.mat(ramp("#7a5a3c", "#140a0c", "#ffdcA0", 0.86, 0.5), 1), lin = g.mat(ramp("#a02a4a", "#20040e", "#ffa0a0", 0.86, 0.5), 2), br = g.mat(BRASS, 5), hat = g.mat(ramp("#4a4054", "#0c0814", "#d8c8f0", 0.84, 0.5), 2), st = g.mat(STEEL, 6), sock = g.mat(ramp("#e0d0b0", "#3a2430"));
      const p = (f / 4) * TAU, run = atk >= 1, y = -Math.abs(Math.sin(p)) * (run ? 2.4 : 1.4), lean = run ? 0.24 : -0.04; ground(g, 9);
      for (const [hx, ph, z] of [[-2.4, Math.PI, 1], [2.4, 0, 1.4]] as const) { const s = Math.sin(p + ph) * (run ? 8 : 4), l = Math.max(0, Math.cos(p + ph)) * (run ? 5 : 2.6); g.begin(z); g.limb(hx, y - 12, hx + s * 0.6 + 1, -6 - l, 1.5, 1.2, st); g.begin(z + 0.1); g.limb(hx + s * 0.6 + 1, -6 - l, hx + s, -3 - l, 1.4, 1.4, sock); g.begin(z + 0.2); g.limb(hx + s - 0.6, -1.6 - l, hx + s + 3.6, -1.6 - l, 1.6, 1.3, hat); }
      g.turn(lean);
      if (!run) { // both halves held wide open
        for (const s of [-1, 1]) { g.begin(1.6); g.slab([[s * 2, y - 27], [s * 15.4, y - 25 + (f & 1)], [s * 14, y - 7], [s * 4, y - 6]], coat, 1.4); g.begin(1.8); g.slab([[s * 2, y - 26], [s * 14, y - 23.6 + (f & 1)], [s * 12.8, y - 8.4], [s * 4, y - 7.4]], lin, 0.8);
          for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = s * (7 + i * 4.2), yy = y - 21 + j * 5 + i * 0.6; g.begin(2.4); g.line(x, yy - 3, x, yy, { em: "#ffd27a" }); g.blob(x, yy, 1.8, 1.8, br); g.px(x - 0.5, yy - 0.5, { em: (i + j + f) % 3 ? "#fff8dc" : "#8affe8" }); g.px(x + 0.5, yy - 0.5, { em: "#fff8dc" }); } }
        for (const s of [-1, 1]) { g.begin(3); g.limb(s * 4, y - 26, s * 11, y - 28, 1.7, 1.3, coat); g.limb(s * 11, y - 28, s * 15, y - 25, 1.3, 1.2, coat); g.begin(3.4); g.blob(s * 15.4, y - 24.6, 1.8, 1.8, br); }
        g.lights.push({ x: 9, y: y - 16, z: 9, c: "#ffd890", p: 0.3, r: 12 }, { x: -9, y: y - 16, z: 9, c: "#ffd890", p: 0.3, r: 12 });
      }
      g.begin(2.8); g.slab([[-4.4, y - 8], [4.6, y - 8], [5, y - 27], [-5, y - 27]], run ? coat : lin, 2);
      if (run) { g.begin(2.4); g.slab([[-4, y - 24], [-3, y - 9], [-13 - (f & 1) * 2, y - 8 - (f & 1) * 2], [-7, y - 18]], coat, 1.2); for (const yy of [-22, -17, -12]) g.px(3, y + yy, { em: "#ffd27a" }); g.line(1, y - 26, 1, y - 9, { tone: -0.3 }); }
      else { g.begin(3.1); for (const yy of [-24, -20.6, -17.2]) g.blob(0, y + yy, 0.9, 0.9, br); }
      if (run) { // the seconds he has just taken, held tight
        g.begin(5.4); g.limb(3, y - 25, 9, y - 21, 1.8, 1.5, coat); g.begin(5); for (const yy of [-24.6, -14]) { g.begin(5.6); g.limb(6, y + yy, 12.4, y + yy, 1.1, 1.1, br); } g.begin(5.2); for (let j = -4; j <= 4; j++) { const w = 1 + Math.abs(j) * 0.6; for (let i = -w; i <= w; i++) g.px(9.2 + i, y - 19.4 + j, { make: true, em: (j > 0 && j > 3 - f * 0.5) || (j < 0 && j > -3) ? "#fff0a8" : Math.abs(i) > w - 1 ? "#e0ffff" : "#5ac0e8" }); } g.begin(5.8); g.blob(9, y - 17.6, 1.7, 1.6, br); g.lights.push({ x: 9, y: y - 19, z: 12, c: "#8af4ff", p: 0.6, r: 18 });
      }
      // A turned-up collar, a loupe for an eye, a hat pulled down over the rest.
      g.begin(4); g.slab([[-5.4, y - 25], [6, y - 25], [6.6, y - 31], [-6, y - 31]], coat, 1.4); g.begin(4.4); g.blob(0.6, y - 31, 4.4, 4, br); g.begin(4.7); g.limb(3, y - 30, 8, y - 28.8, 1.5, 0.7, br); g.begin(5); g.blob(3.2, y - 32, 2.2, 2.2, hat); g.px(3, y - 32.4, { em: "#eaffb0" }); g.px(4, y - 32.4, { em: "#8af05a" }); g.lights.push({ x: 4, y: y - 32, z: 12, c: "#a8f06a", p: 0.35, r: 9 });
      g.begin(5.6); g.blob(0.4, y - 34.6, 8, 1.7, hat); g.begin(5.8); g.slab([[-4.4, y - 35], [5, y - 35], [4, y - 41], [-3, y - 40.6]], hat, 1.6); g.begin(6); g.slab([[-4.4, y - 35], [5, y - 35], [4.8, y - 36.8], [-4.2, y - 36.8]], lin, 0.4);
    },
  },
  // The Regulator: a longcase clock on four claws. Behind the glass the weight swings, and with every beat it glows.
  regulator: {
    w: 64, h: 98, ay: 90, walk: 4,
    paint: (g, f, atk) => {
      const wood = g.mat(ramp("#7a3424", "#120408", "#ffb478", 0.88, 0.52), 3), dkw = g.mat(ramp("#4a1c1c", "#0a0206", "#e08a60", 0.86, 0.45), 2), br = g.mat(ramp("#d89c3a", "#200c08", "#fff6c0", 0.86, 0.72), 6), white = g.mat(IVORY, 3), dk = g.mat(INK, 3);
      const p = (f / 4) * TAU, rock = Math.sin(p) * 0.05, y = -6, hot = atk > 0; ground(g, 17); 
      for (const [x, ph] of [[-11, 0], [11, Math.PI], [-4, Math.PI], [5, 0]] as const) { const l = Math.max(0, Math.sin(p + ph)) * 3, z = Math.abs(x) > 8 ? 1.4 : 1; g.begin(z); g.limb(x * 0.8, y - 1, x * 1.15, -3 - l, 2.6, 2, br); g.begin(z + 0.2); g.blob(x * 1.2, -2 - l, 3, 2.3, br); }
      g.turn(rock);
      g.begin(2); g.slab([[-15, y], [15, y], [14, y - 15], [-14, y - 15]], wood, 2.4); g.begin(2.4); g.slab([[-10, y - 3], [10, y - 3], [10, y - 12], [-10, y - 12]], dkw, 1.4); g.begin(2.7); g.blob(0, y - 7.5, 3, 2.4, br);
      g.begin(2.2); g.slab([[-15.6, y - 14], [15.6, y - 14], [14, y - 17.6], [-14, y - 17.6]], br, 1.2);
      g.begin(2); g.slab([[-11, y - 17], [11, y - 17], [11, y - 50], [-11, y - 50]], wood, 2.2);
      // The glass door: dark behind it, two weights, and the pendulum.
      g.begin(2.3); g.slab([[-7.6, y - 20], [7.6, y - 20], [7.6, y - 47], [-7.6, y - 47]], br, 1); for (let j = -46; j <= -21; j++) for (let i = -6; i <= 6; i++) { const k = (j + 46) / 25, d = Math.hypot(i / 7, (j + 28) / 16); g.px(i, y + j, { em: hot ? mix("#4a120a", "#ff9a3a", Math.max(0, 1 - d)) : mix("#120a14", "#3a2430", Math.max(0, 0.8 - d) * (1 - k * 0.2)) }); }
      { const a = Math.sin(p + (hot ? 0.8 : 0)) * 0.3, x = Math.sin(a) * 17, yy = y - 45 + Math.cos(a) * 17; g.begin(2.8); g.line(0, y - 45, x, yy, { make: true, em: "#ffe08a" }); g.blob(x, yy, 3.8, 3.8, br); g.px(x - 1.5, yy - 1.5, { em: "#fffbe0" }); g.px(x - 0.5, yy - 1.5, { em: "#fffbe0" }); }
      for (const x of [-4.6, 4.8]) { const d = x < 0 ? f * 0.6 : 2 - f * 0.6; g.begin(2.7); g.line(x, y - 45, x, y - 38 + d, { em: "#c89040" }); g.limb(x, y - 38 + d, x, y - 34 + d, 1.3, 1.3, br); }
      g.line(-5, y - 45, -2, y - 32, { em: "#ffffff30" }); g.line(-4, y - 45, -1, y - 32, { em: "#ffffff30" });
      for (const x of [-9.4, 9.4]) { g.begin(2.6); g.limb(x, y - 19, x, y - 48, 1.2, 1.2, br); }
      // The hood with the dial, and what it wears on top.
      g.begin(3); g.slab([[-15, y - 49], [15, y - 49], [15.4, y - 52.6], [-15.4, y - 52.6]], br, 1.2); g.begin(3.2); g.slab([[-14, y - 52], [14, y - 52], [14, y - 76], [-14, y - 76]], wood, 2.2);
      face(g, 0, y - 64, 9.4, hot ? 12 : 11, hot ? 0 : 55 + f, 3.6, white, br, hot ? "#ff8a3a" : "#ffe8b0"); if (hot) { for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.px(Math.cos(a) * 11, y - 64.5 + Math.sin(a) * 11, { em: k % 2 ? "#ffb04a" : "#fff0b0" }); } }
      g.stamp(-6, y - 67, ["oo.......oo", ".oo.....oo."], { o: { em: hot ? "#d82a1a" : "#3a2430" } }); // it frowns
      for (const x of [-12.4, 12.4]) { g.begin(4); g.limb(x, y - 54, x, y - 74, 1.4, 1.4, dkw); g.begin(4.2); for (const yy of [-54, -74]) g.blob(x, y + yy, 2, 1.4, br); }
      g.begin(4.4); g.slab([[-16, y - 75], [16, y - 75], [15, y - 78.6], [-15, y - 78.6]], br, 1.2); g.begin(4.2); g.blob(-7, y - 79, 6.4, 3.4, wood); g.blob(7, y - 79, 6.4, 3.4, wood); g.begin(4.8); g.blob(-13, y - 81, 1.9, 2.4, br); g.blob(13, y - 81, 1.9, 2.4, br); g.blob(0, y - 81, 2.6, 2.8, br); g.limb(0, y - 81, 0, y - 85, 1.2, 0.5, br);
      if (hot) g.lights.push({ x: 0, y: y - 32, z: 12, c: "#ff8a3a", p: 0.8, r: 34 });
    },
  },
};

const cache = new Map<string, CritterSprite>();
export const WORK_KINDS = Object.keys(WORK);
/** The figure of one of the Tower's own, or null (gfx/enemies asks every painter in turn). */
export function clockwork(kind: string, elite = false): CritterSprite | null {
  const o = WORK[kind]; if (!o) return null;
  if (kind === "regulator") elite = false; // there is only the one kind of it
  const id = kind + (elite ? ":e" : ""), hit = cache.get(id); if (hit) return hit;
  const make = (f: number, atk: number) => {
    const g = new Rig(o.w, o.h); g.ox = Math.round(o.w / 2); g.oy = o.ay; g.ink = 0.2; o.paint(g, f, atk);
    const p = g.render("#7a98ff", 0.42); p.outline(elite ? "#5a1020" : "#14111f"); if (elite) p.rim("#ffd27a", "#3a1a40", 0.45, 0.2); return p;
  };
  const walk = Array.from({ length: o.walk }, (_, f) => make(f, 0)), frames = walk.map((p) => p.canvas()), atk = [1, 2, 3, 4].map((a, i) => make(i & (kind === "secondhand" ? 3 : 1), kind === "ticker" ? a : Math.min(3, kind === "turnback" && a > 2 ? 3 : a)).canvas());
  const fl = make(0, 0); fl.silhouette("#fff6ea");
  // The box of the body: health bars and portraits go by it, not by the room left for a bayonet.
  let x0 = o.w, x1 = 0, y0 = o.h; const d = walk[0].data; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (d[y * o.w + x] >>> 24 > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); }
  const cut = (c: HTMLCanvasElement) => { const q = document.createElement("canvas"); q.width = x1 - x0 + 2; q.height = o.ay - y0 + 4; q.getContext("2d", { willReadFrequently: true })!.drawImage(c, 1 - x0, 1 - y0); return q; };
  const flash = fl.canvas(), s: CritterSprite = { frames, atk, tell: atk[0], flash, w: o.w, h: o.h, ax: Math.round(o.w / 2), ay: o.ay, top: o.ay - y0 + 5, wide: x1 - x0 + 4, face: cut(frames[0]), faceFlash: cut(flash) };
  cache.set(id, s); return s;
}
void Pix;

/** Which picture of its move one of them shows; -1 while it walks, -2 if it is not one of ours. */
export function clockworkPose(e: Enemy): number {
  const flick = (n: number) => Math.floor(e.life * n) & 1;
  switch (e.kind) {
    case "windup": return e.state === 2 ? 2 : -1;
    case "ticker": return e.state === 2 ? (e.t > 0.4 ? 0 : 1) : e.state === 3 ? (e.t > 0.12 ? 2 : 3) : -1;
    case "yesterhound": return e.state === 2 ? flick(7) : e.state === 3 ? 2 : -1;
    case "dancer": return e.state === 2 ? 0 : e.state === 3 ? 2 : -1;
    case "turnback": return e.state === 9 ? 2 + flick(9) : e.state === 1 ? (e.t > 0.3 ? 0 : 1) : -1;
    case "secondhand": return e.state === 1 ? Math.floor(e.anim * 1.4) & 3 : -1;
    case "regulator": return e.tell ? 0 : -1;
    case "gnomon": return -1;
  }
  return -2;
}
/** Standing on one spot and not moving a hair: the walk stops. */
export const clockworkStill = (e: Enemy) => (e.kind === "dancer" && e.state === 0) || (e.kind === "windup" && e.state === 2);
