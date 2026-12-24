// How the side rooms, the odd rooms and the finds of The Depths look in the world (rules in game/nooks and game/finds,
// the small icons in gfx/findart): barred side doors, pedestals, Mrs. Undertow and her tub, lockers, turnstile, pump,
// the clock on the floor, high water, bells, stepping stones, and everything a Waker drags along. Drawing only.
import { FIND, type FindId } from "../data/finds";
import type { Dive } from "../game/dive";
import { CHALK_R, NET_R, PUDDLE_LIFE, SNOW_R } from "../game/finds";
import { BELL_CD, HAND, ISLE_X, ISLE_Y, NOOK_NAME, PUMP_HOLD, PUMP_MAX, STEP_R, SWEEP, TAKE, TICK, TIDE_WARN, type Shelf, type Side } from "../game/nooks";
import type { Run } from "../game/run";
import { T, TILE, idx } from "../world/map";
import { icon, lit, pic, plate, ramp, tag, waterTile } from "./diveart";
import { findIcon, gadgetIcon, wareColor, wareIcon } from "./findart";
import { ctxText, textWidth } from "./font";
import { mix } from "./pixel";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
type List = (y: number, draw: () => void) => void;
type On = (x: number, y: number, m: number) => boolean;
type L = { x: number; y: number; r: number; color: string; a?: number };
const TAU = Math.PI * 2;
/** A filled ellipse in whole pixels, its middle at (x, y). */
const disc = (c: Ctx, x: number, y: number, rx: number, ry: number) => { for (let j = -Math.round(ry); j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); if (w > 0) c.fillRect(x - w, y + j, w * 2, 1); } };
/** An ellipse of dots; `k` of it filled thick. */
function dots(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, k: number, t = 0) {
  c.fillStyle = col; const n = Math.max(20, Math.round(rx * 1.7));
  for (let i = 0; i < n; i++) { const u = i / n, on = u < k; if (!on && i % 3 === 2) continue; const a = u * TAU - Math.PI / 2 + (on ? 0 : t * 0.4), s = on ? 3 : 1; c.fillRect(x + Math.round(Math.cos(a) * rx) - (s >> 1), y + Math.round(Math.sin(a) * ry) - (s >> 1), s, s); }
}
const shimmer = (c: Ctx, x: number, y: number, col: string, k: number) => { c.globalCompositeOperation = "lighter"; c.fillStyle = col; for (let i = 0; i < 3; i++) { c.globalAlpha = k * (0.16 - i * 0.03); disc(c, x, y, 11 + i * 7, 11 + i * 7); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; };

// ---- sprites
const stone = "#7a7684", iron = "#6a7284";
const bar = () => lit("nk-bar", 10, 36, 5, 32, (g) => {
  const m = g.mat(ramp(iron, "#080a16", "#e0ecff", 0.84, 0.6), 5), r = g.mat(ramp("#a8864a", "#1c1008", "#ffe8a8"), 4);
  g.begin(1); g.limb(0, 1, 0, -23, 1.8, 1.6, m); g.limb(0, -23, 0, -30, 1.7, 0.3, m); g.begin(2); g.blob(0, -20, 2.2, 1.3, r); g.blob(0, -4, 2.2, 1.3, r);
});
const jamb = () => lit("nk-jamb", 20, 46, 10, 42, (g) => {
  const st = g.mat(ramp(stone, "#0e0c1a", "#f0ecff", 0.82, 0.5), 1), br = g.mat(ramp("#a8864a", "#1c1008", "#ffe8a8"), 4);
  g.begin(1); g.slab([[-5, 0], [5, 0], [5, -31], [-5, -31]], st, 1.6); for (const y of [-9, -20]) g.line(-5, y, 5, y, { tone: -0.28 });
  g.begin(2); g.slab([[-7, -31], [7, -31], [6, -36], [-6, -36]], st, 1.2); g.slab([[-7, 2], [7, 2], [6, -4], [-6, -4]], st, 1.2); g.begin(3); g.blob(0, -38, 2.6, 2.4, br);
});
/** The folding door: standing ajar with somewhere else behind it, or shut. */
const leaf = (shut: boolean) => lit(`nk-leaf${shut}`, 44, 66, 22, 60, (g) => {
  const w = g.mat(ramp("#a8683a", "#1c0c0a", "#ffd8a0")), fr = g.mat(ramp("#6a4a3a", "#120a0c", "#e0b088")), br = g.mat(ramp("#d8a84a", "#2a1608", "#fff0b8"), 4), sky = g.mat(ramp("#ffd88a", "#b8702a", "#fffbe0", 0.95, 0.3));
  g.begin(1); g.slab([[-15, 1], [15, 1], [15, -52], [-15, -52]], fr, 1.6); g.begin(1.2); g.slab([[-11, 0], [11, 0], [11, -48], [-11, -48]], shut ? w : sky, 1.2);
  const x0 = -11, x1 = shut ? 11 : -1, dy = shut ? 0 : 4; g.begin(2); g.slab([[x0, 0], [x1, dy], [x1, -48 - dy], [x0, -48]], w, 1.4);
  for (const y of [-7, -29]) g.line(x0 + 3, y, x1 - 3, y + (shut ? 0 : 1), { tone: -0.3 }); for (const y of [-22, -43]) g.line(x0 + 3, y, x1 - 3, y - (shut ? 0 : 1), { tone: 0.24 }); g.begin(3); g.blob(x1 - 3, -24, 1.7, 1.7, br);
});
const plinth = (wood: boolean) => lit(`nk-pl${wood}`, 40, 28, 20, 24, (g) => {
  if (wood) {
    const w = g.mat(ramp("#8a6040", "#160a0c", "#ffdca8")), cl = g.mat(ramp("#2f6a78", "#06141c", "#b8f0f0")), n = g.mat(ramp("#c8ccd8", "#181c2a"), 4);
    g.begin(1); g.slab([[-14, 1], [14, 1], [14, -11], [-14, -11]], w, 1.4); for (const y of [-3, -7]) g.line(-14, y, 14, y, { tone: -0.28 }); for (const x of [-12, 12]) for (const y of [-1, -9]) g.px(x, y, { mat: n });
    g.begin(2); g.slab([[-16, -9], [16, -9], [13, -17], [-13, -17]], cl, 1.2); for (let x = -14; x <= 14; x += 4) { g.line(x, -9, x, -7, { make: true, mat: cl }); g.px(x, -6, { make: true, mat: cl }); }
  } else {
    const st = g.mat(ramp("#8a86a0", "#0e0c1e", "#f4f0ff", 0.82, 0.5), 1), br = g.mat(ramp("#c89a4a", "#241008", "#fff0b8"), 4);
    g.begin(1); g.slab([[-13, 2], [13, 2], [12, -3], [-12, -3]], st, 1.3); g.begin(1.4); g.slab([[-9, -2], [9, -2], [9, -11], [-9, -11]], st, 1.6); g.line(-3, -9, -4, -4, { tone: -0.2 }); g.line(4, -7, 6, -3, { tone: -0.2 });
    g.begin(2); g.slab([[-14, -10], [14, -10], [11, -17], [-11, -17]], st, 1.2); g.begin(2.2); g.limb(-13, -10, 13, -10, 1, 1, br);
  }
});
const undertow = (f: number) => lit(`nk-mrs${f}`, 84, 86, 42, 80, (g) => {
  const zinc = g.mat(ramp("#8a94a8", "#0c101e", "#f4f8ff", 0.84, 0.6), 5), eel = g.mat(ramp("#3f8a72", "#04161a", "#d8ffc8"), 3), belly = g.mat(ramp("#c8d890", "#2a3a1c", "#ffffe0")), cap = g.mat(ramp("#f0e8dc", "#4a3a50", "#ffffff")), rose = g.mat(ramp("#e85a7a", "#3a0a20", "#ffd8d8")), gold = g.mat(ramp("#e8b84a", "#4a2408", "#fff4c0"), 5);
  const s = [0, 1.4, 2, 1.2][f] ?? 0;
  g.begin(0.4); g.limb(19, -20, 27, -30, 4, 3, eel); g.limb(27, -30, 31, -42, 3, 0.8, eel); g.limb(29, -34, 34, -40, 0.8, 2.2, rose);
  g.begin(1); g.limb(9, -12, 14 - s, -30, 7.5, 7.2, eel); g.limb(14 - s, -30, 5 - s, -44, 7.2, 6.4, eel); g.begin(1.3); g.limb(6, -12, 9 - s, -30, 3.2, 3, belly); g.limb(9 - s, -30, 1 - s, -42, 3, 2.4, belly);
  const hx = -4 - s, hy = -52 + s * 0.4;
  g.begin(1.8); g.blob(hx + 8, hy - 4, 11, 11, cap); for (let i = 0; i < 9; i++) { const a = -2.5 + i * 0.52; g.blob(hx + 6 + Math.cos(a) * 11.5, hy - 2 + Math.sin(a) * 11, 2.3, 2.3, cap); }
  g.begin(2.4); g.blob(hx, hy, 8.4, 7, eel); g.blob(hx - 8, hy + 2, 6.6, 4.6, eel); g.begin(2.7); g.blob(hx - 9, hy + 5, 5, 1.8, belly); g.line(hx - 14, hy + 4, hx - 4, hy + 5, { tone: -0.5 });
  g.begin(3); for (const x of [-9, -1]) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.px(hx + x + Math.round(Math.cos(a) * 3.4), hy - 2 + Math.round(Math.sin(a) * 3.2), { mat: gold }); } if (f !== 3) { g.rect(hx + x - 1, hy - 3, 3, 3, { em: "#fff4c8" }); g.px(hx + x - 1, hy - 2, { em: "#1a1020" }); g.px(hx + x - 1, hy - 1, { em: "#1a1020" }); } else g.rect(hx + x - 1, hy - 2, 3, 1, { em: "#12302a" }); }
  g.begin(3); g.blob(hx + 7, hy + 8, 3.6, 2, rose); g.blob(hx + 12, hy + 10, 3, 1.8, rose); g.blob(hx + 9, hy + 9, 1.4, 1.4, rose); g.blob(hx + 4, hy - 12, 2.6, 2.4, rose);
  g.begin(4); g.slab([[-26, -18], [26, -18], [21, 1], [-21, 1]], zinc, 2.4); g.begin(4.4); g.limb(-26, -18, 26, -18, 1.8, 1.8, zinc); g.limb(-23, -6, 23, -6, 1, 1, zinc); for (const x of [-27, 27]) { g.limb(x, -15, x, -9, 1.2, 1.2, zinc); }
  g.begin(5); for (const [x, y] of [[-12, -13], [0, -11], [12, -13]]) g.blob(x, y, 1.6, 1.6, gold);
});
const locker = (open: boolean, col: string) => lit(`nk-lk${open}${col}`, 40, 60, 20, 56, (g) => {
  const m = g.mat(ramp(col, "#080a16", "#e8f0ff", 0.84, 0.5), 3), dark = g.mat(ramp("#1c1a2c", "#04030a", "#3a3850")), br = g.mat(ramp("#d8a84a", "#2a1408", "#fff0b8"), 5);
  g.begin(1); g.slab([[-12, 0], [12, 0], [12, -48], [-12, -48]], open ? dark : m, 1.6); g.begin(1.2); g.slab([[-13, 2], [13, 2], [13, -2], [-13, -2]], m, 1); g.slab([[-13, -47], [13, -47], [12, -51], [-12, -51]], m, 1);
  if (open) { g.begin(1.1); for (const x of [-12, 12]) g.limb(x, -1, x, -47, 1, 1, m); g.limb(-10, -32, 10, -32, 0.8, 0.8, m); g.begin(3); g.slab([[12, 1], [18, 5], [18, -43], [12, -48]], m, 1); }
  else { for (const y of [-42, -39, -36]) g.line(-6, y, 6, y, { tone: -0.5 }); g.line(-9, -45, -9, -4, { tone: -0.18 }); g.line(9, -45, 9, -4, { tone: -0.25 }); g.begin(2); g.limb(6, -24, 6, -19, 1.1, 1.1, br); g.blob(-3, -24, 3.6, 3, br); g.begin(2.4); g.px(-4, -24, { em: "#2a1408" }); g.px(-2, -24, { em: "#2a1408" }); }
});
const stile = (f: number) => lit(`nk-ts${f}`, 60, 60, 30, 54, (g) => {
  const m = g.mat(ramp("#b84a3a", "#1c060c", "#ffd0a8"), 3), ir = g.mat(ramp("#a8b0c0", "#101424", "#ffffff", 0.84, 0.6), 6), br = g.mat(ramp("#d8a84a", "#2a1408", "#fff0b8"), 5);
  g.begin(1); g.slab([[-9, 0], [9, 0], [8, -34], [-8, -34]], m, 2); g.begin(1.5); g.slab([[-11, 2], [11, 2], [11, -3], [-11, -3]], ir, 1.2); g.slab([[-10, -33], [10, -33], [7, -41], [-7, -41]], m, 2);
  g.begin(2); g.blob(0, -27, 5, 5, br); g.rect(-3, -28, 6, 2, { em: "#1a0c14" }); for (let i = 0; i < 3; i++) { const a = Math.PI / 6 + (i / 3) * TAU + f * 0.35; g.begin(2.4 + Math.sin(a)); g.limb(0, -16, Math.cos(a) * 22, -16 + Math.sin(a) * 9, 2, 1.6, ir); } g.begin(4); g.blob(0, -16, 4, 4, ir); g.begin(3); g.blob(0, -44, 3, 3, br);
});
const pumpSprite = (f: number) => lit(`nk-pump${f}`, 76, 84, 38, 78, (g) => {
  const ir = g.mat(ramp("#3f7a6a", "#04141a", "#d0ffe0"), 4), br = g.mat(ramp("#c8964a", "#241008", "#fff0b8"), 5), st = g.mat(ramp(stone, "#0e0c1a", "#f0ecff", 0.82, 0.5), 1), wood = g.mat(ramp("#9a6a44", "#1a0c0c", "#ffe0b0"));
  g.begin(0.6); g.slab([[-18, 2], [18, 2], [16, -7], [-16, -7]], st, 2); g.line(-6, 1, -5, -6, { tone: -0.25 }); g.line(8, 1, 7, -6, { tone: -0.25 });
  g.begin(1); g.limb(0, -6, 0, -46, 7, 6, ir); g.begin(1.4); for (const y of [-9, -30, -45]) g.limb(-8, y, 8, y, 1.8, 1.8, br); g.begin(1.6); g.blob(0, -51, 7, 5.4, ir); g.limb(0, -54, 0, -60, 2, 2, br);
  const a = [-0.5, -0.1, 0.35, 0.1][f]; g.begin(0.8); g.limb(0, -59, Math.cos(a) * 26, -59 + Math.sin(a) * 26, 1.8, 1.6, br); g.begin(0.9); g.limb(Math.cos(a) * 24, -59 + Math.sin(a) * 24, Math.cos(a) * 33, -59 + Math.sin(a) * 33, 2.6, 2.4, wood);
  g.begin(2); g.limb(0, -34, -11, -34, 3.6, 3.4, ir); g.limb(-11, -34, -14, -27, 3.2, 3.6, ir); g.begin(2.4); g.blob(-14, -25, 4.2, 1.6, br);
});
const bell = (f: number) => lit(`nk-bell${f}`, 68, 74, 34, 68, (g) => {
  const wood = g.mat(ramp("#6a4a3a", "#120810", "#ffd8b0")), br = g.mat(ramp("#c8923a", "#2a1006", "#fff4b0"), 6), dark = g.mat(ramp("#5a3818", "#120606", "#c88a4a"), 2), ir = g.mat(ramp(iron, "#080a16", "#e0ecff"), 4);
  g.begin(1); for (const x of [-22, 22]) { g.limb(x, 0, x, -48, 2.8, 2.4, wood); g.limb(x - 6, 1, x + 6, 1, 1.8, 1.8, wood); } g.begin(1.4); g.limb(-26, -49, 26, -49, 2.8, 2.8, wood);
  const a = [0, 0.34, 0, -0.34][f], C = Math.cos(a), S = Math.sin(a), at = (x: number, y: number): number[] => [x * C - y * S, -44 + x * S + y * C];
  g.begin(1.8); g.blob(0, -46, 3, 3, ir); g.begin(2); g.slab([at(-5, 3), at(5, 3), at(8, 15), at(14, 25), at(-14, 25), at(-8, 15)], br, 4); g.begin(2.6); const [lx, ly] = at(-13, 24), [rx, ry] = at(13, 24); g.limb(lx, ly, rx, ry, 2, 2, br); const [mx, my] = at(-7, 14), [nx, ny] = at(7, 14); g.limb(mx, my, nx, ny, 1, 1, dark); g.begin(1.5); const [bx, by] = at(a * -10, 29); g.blob(bx, by, 3, 3, dark);
});
const isle = () => pic("nk-isle", ISLE_X * 2 + 14, ISLE_Y * 2 + 18, (p) => {
  const cx = ISLE_X + 7, cy = ISLE_Y + 5; p.ellipse(cx, cy + 8, ISLE_X + 4, ISLE_Y + 3, "#0c0a1890"); p.ellipse(cx, cy + 6, ISLE_X + 1, ISLE_Y, "#1c1a2a"); p.ellipse(cx, cy + 4, ISLE_X + 1, ISLE_Y, "#3a3648"); p.ellipse(cx, cy, ISLE_X + 1, ISLE_Y, "#a8a4b8"); p.ellipse(cx, cy + 1, ISLE_X, ISLE_Y - 1, "#726e84"); p.ellipse(cx, cy, ISLE_X - 4, ISLE_Y - 4, "#827e94"); p.ellipse(cx - 6, cy - 5, ISLE_X - 14, ISLE_Y - 11, "#94909f");
  for (const [x0, y0, x1, y1] of [[-24, -4, -8, -2], [-8, -2, -4, 16], [-4, 6, 20, 9], [4, -18, 8, -2], [8, -2, 28, -5]]) p.line(cx + x0, cy + y0, cx + x1, cy + y1, "#56526a"); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.7 + (i % 4) * 0.08; p.rect(Math.round(cx + Math.cos(a) * ISLE_X * r), Math.round(cy + Math.sin(a) * ISLE_Y * r), 2 + (i % 2), 1, i % 3 ? "#4a7a5a" : "#6aa870"); }
});
const stepStone = (on: boolean) => pic(`nk-step${on}`, 40, 32, (p) => { p.ellipse(20, 18, 18, 12, "#0c0a18"); p.ellipse(20, 17, 17, 11, on ? "#1c4a68" : "#2e2a3c"); p.ellipse(20, 14, 17, 11, on ? "#8af4ff" : "#a8a4b8"); p.ellipse(20, 15, 16, 10, on ? "#3aa8c8" : "#6e6a80"); p.ellipse(18, 13, 11, 6, on ? "#7ae0f0" : "#827e94"); p.line(10, 16, 16, 20, on ? "#2a7a98" : "#56526a"); p.line(26, 9, 29, 15, on ? "#2a7a98" : "#56526a"); });
const face = (rx: number, ry: number) => pic(`nk-face${rx}x${ry}`, rx * 2 + 12, ry * 2 + 12, (p) => {
  const cx = rx + 6, cy = ry + 6, W = p.w, band = (r0: number, r1: number, col: string) => { for (let y = 0; y < p.h; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (d >= r0 && d < r1) p.set(x, y, col); } };
  band(0, 1.02, "#0c0a1c70"); band(0.985, 1.03, "#1a0e0c"); band(0.95, 0.985, "#e8b85a"); band(0.935, 0.95, "#8a5a24"); band(0.7, 0.71, "#c8903a"); band(0.13, 0.16, "#e8b85a"); band(0, 0.13, "#3a2414");
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, big = i % 5 === 0; for (let k = big ? 0.74 : 0.88; k < 0.93; k += 0.004) { const x = cx + Math.sin(a) * rx * k, y = cy - Math.cos(a) * ry * k; if (big) p.rect(Math.round(x) - 1, Math.round(y) - 1, i % 15 ? 3 : 5, i % 15 ? 3 : 5, i % 15 ? "#c8903a" : "#ffd88a"); else p.set(Math.round(x), Math.round(y), "#8a5a24"); } }
});
const shade = (f: number) => pic(`nk-shade${f}`, 26, 46, (p) => {
  p.disc(13, 9, 7, "#3a1f78"); p.poly([[5, 16], [21, 16], [23, 34], [20, 37], [6, 37], [3, 34]], "#3a1f78"); p.poly([[6, 6], [10, 3], [9, 16], [6, 36], [4, 34], [6, 16]], "#6a46b8"); for (const [x, y] of f ? [[7, 36], [16, 36]] : [[9, 36], [14, 36]]) p.rect(x, y, 4, f ? (x < 10 ? 8 : 5) : (x < 10 ? 5 : 8), "#3a1f78"); p.rect(10, 8, 2, 3, "#f4d8ff"); p.rect(16, 8, 2, 3, "#f4d8ff"); p.outline("#140a30", false);
});
const diverSprite = (f: number) => lit(`nk-diver${f}`, 28, 36, 14, 32, (g) => {
  const br = g.mat(ramp("#d8963a", "#2a1006", "#fff0b0"), 6), suit = g.mat(ramp("#8a6a4a", "#160c0c", "#ffe0b0")), ir = g.mat(ramp("#a8b0c0", "#101424", "#ffffff"), 5);
  g.begin(0.6); g.limb(11, -12, 11, -18, 0.8, 0.8, ir); g.limb(8, -15, 12, -15, 0.8, 0.8, ir); g.begin(0.8); g.limb(-3, -6, -3 + (f ? 2 : -2), 0, 2.4, 2.6, suit); g.limb(3, -6, 3 + (f ? -2 : 2), 0, 2.4, 2.6, suit); g.begin(1); g.blob(0, -9, 5.4, 5.2, suit); g.begin(1.4); g.limb(-5, -11, -7, -6, 1.8, 1.6, suit); g.limb(5, -11, 8, -9, 1.8, 1.6, suit);
  g.begin(2); g.blob(0, -20, 7.4, 7.2, br); g.limb(-6, -14, 6, -14, 1.6, 1.6, br); g.begin(2.6); g.blob(2, -20, 4, 4, ir); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 6) g.px(2 + i, -20 + j, { em: i + j < -1 ? "#d8fbff" : "#3ab0d0" }); g.begin(2.4); g.blob(0, -28, 1.6, 1.4, br);
});
const brolly = () => lit("nk-brolly", 56, 48, 28, 44, (g) => {
  const red = g.mat(ramp("#d83a52", "#2a0616", "#ffd0c8")), ir = g.mat(ramp("#c8ccd8", "#181c2a"), 5), wood = g.mat(ramp("#a8683a", "#1c0a08", "#ffd8a0"));
  g.begin(1); g.limb(0, 0, 0, -30, 0.9, 0.9, ir); g.limb(0, 0, 4, 1, 1.3, 1.3, wood); g.limb(4, 1, 5, -3, 1.2, 1, wood); g.begin(2); g.slab([[-23, -20], [-19, -30], [-9, -37], [0, -39], [9, -37], [19, -30], [23, -20], [15, -23], [8, -20], [0, -23], [-8, -20], [-15, -23]], red, 6); g.line(0, -39, -8, -21, { tone: -0.3 }); g.line(0, -39, 8, -21, { tone: -0.3 }); g.begin(2.4); g.limb(0, -39, 0, -42, 1, 0.6, ir); g.limb(-23, -20, -25, -14, 0.6, 0.6, ir);
});
const crownBit = () => pic("nk-crown", 20, 14, (p) => { p.poly([[2, 3], [5, 7], [7, 1], [10, 6], [13, 1], [15, 7], [18, 3], [16, 12], [4, 12]], "#e8b83a"); p.poly([[2, 3], [5, 7], [7, 2], [7, 12], [4, 12]], "#fff0a0"); p.hline(4, 10, 12, "#a86a1c"); p.set(10, 9, "#ff4a6a"); p.set(6, 9, "#4ae0c0"); p.set(14, 9, "#4ae0c0"); p.vline(15, 8, 5, "#3aa87a"); p.outline("#1a0c14", false); });
const cogBit = (f: number) => pic(`nk-cog${f}`, 18, 18, (p) => { for (let i = 0; i < 8; i++) { const a = (i / 8 + f / 24) * TAU; p.rect(Math.round(8.5 + Math.cos(a) * 6) - 1, Math.round(8.5 + Math.sin(a) * 6) - 1, 3, 3, "#a86a28"); } p.disc(9, 9, 5, "#d8963a"); p.disc(8, 8, 3, "#f8cc78"); p.disc(9, 9, 1, "#1c1018"); p.outline("#1a0c14", false); });
const mothBit = (f: number) => pic(`nk-moth${f}`, 11, 9, (p) => { p.vline(5, 2, 5, "#5a4838"); if (f) { p.poly([[4, 3], [0, 0], [1, 6]], "#e8d8b8"); p.poly([[6, 3], [10, 0], [9, 6]], "#c8b088"); } else { p.rect(3, 2, 2, 5, "#e8d8b8"); p.rect(6, 2, 2, 5, "#c8b088"); } p.set(4, 0, "#5a4838"); p.set(6, 0, "#5a4838"); });

// ---- words on the floor
const wrap = (s: string, n: number) => { const out: string[] = []; let l = ""; for (const w of s.split(" ")) { if (l && l.length + w.length + 1 > n) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) out.push(l); return out; };
/** Name and effect of a thing, on a dark card hanging from (x, y); stays inside the picture. */
function card(c: Ctx, x: number, y: number, name: string, body: string, col: string, foot?: [string, string]) {
  const lines = wrap(body, 38), w = Math.max(textWidth(name), ...lines.map((l) => textWidth(l)), foot ? textWidth(foot[0]) : 0) + 14, h = 14 + lines.length * 8 + (foot ? 9 : 0);
  x = Math.round(Math.max(w / 2 + 3, Math.min(c.canvas.width - w / 2 - 3, x))); const x0 = x - (w >> 1), y0 = Math.max(4, Math.min(c.canvas.height - h - 4, Math.round(y)));
  c.fillStyle = "#0a0814"; c.fillRect(x0 - 1, y0, w + 2, h); c.fillRect(x0, y0 - 1, w, h + 2); c.fillStyle = mix(col, "#0a0814", 0.35); c.fillRect(x0, y0, w, h); c.fillStyle = "#120e20"; c.fillRect(x0 + 1, y0 + 1, w - 2, h - 2); c.fillStyle = mix(col, "#120e20", 0.8); c.fillRect(x0 + 1, y0 + 1, w - 2, 10);
  ctxText(c, name, x - (textWidth(name) >> 1), y0 + 3, col); lines.forEach((l, i) => ctxText(c, l, x - (textWidth(l) >> 1), y0 + 14 + i * 8, "#e8e4f4")); if (foot) ctxText(c, foot[0], x - (textWidth(foot[0]) >> 1), y0 + 14 + lines.length * 8, foot[1]);
}
const LINES = ["EVERYTHING WAS SOMEBODY'S, DEAR", "NO REFUNDS. NO RETURNS. NO SURFACE", "MIND THE PUDDLE. THAT IS MY HUSBAND", "I KNEW THE LAST OWNER. BRIEFLY", "TOUCH IT AND YOU HAVE BOUGHT IT", "THE TIDE BRINGS IT, I ONLY ASK"];
const HINTS = { glow: "SOMETHING SHINES", hum: "IT TICKS", drip: "IT DRIPS", knock: "IT KNOCKS", still: "NOTHING AT ALL" };

const at = (s: Side, d: Side["doors"][number]) => ({ x: (d.gx + 0.5) * TILE, y: (d.gy + 1.5) * TILE, k: s.open || s.k > 0.02 ? s.k : 0 });
const mine = (dive: Dive, s: Side) => s.doors.filter((d) => d.room === dive.cur.id);

// ---------------------------------------------------------------- flat on the floor
export function nookGround(c: Ctx, X: Num, Y: Num, dive: Dive, run: Run, t: number, on: On) {
  const n = dive.nooks, f = dive.finds, r = dive.cur;
  // The clock: a face of brass laid into the floor. The slice the hand will cross next fills up first.
  if (r.kind === "clock" && r.spots) {
    const q = n.clock, cx = X(r.spots[0].x), cy = Y(r.spots[0].y), rx = q?.rx ?? Math.min(168, r.w * 8 - 34), ry = q?.ry ?? Math.min(112, r.h * 8 - 30), img = face(rx, ry); c.globalAlpha = q ? 1 : 0.55; c.drawImage(img, cx - rx - 6, cy - ry - 6); c.globalAlpha = 1;
    if (q) {
      const hit = q.t <= 0, k = hit ? 1 : Math.max(0, 1 - q.t / TICK), a0 = (q.hour / 12) * TAU, a1 = a0 + Math.PI / 6;
      for (let d = 0.18; d < HAND; d += 0.045) for (let i = 0; i < 9; i++) { const a = a0 + ((i + 0.5) / 9) * (a1 - a0); if (!hit && d > k * HAND) continue; c.globalAlpha = hit ? 0.9 : 0.22 + 0.3 * k; c.fillStyle = hit ? (i & 1 ? "#fff4c8" : "#ffb84a") : k > 0.7 && Math.floor(t * 16) & 1 ? "#ffd88a" : "#ff8a3a"; const s = 2 + Math.round(d * 7); c.fillRect(cx + Math.round(Math.sin(a) * rx * d) - (s >> 1), cy - Math.round(Math.cos(a) * ry * d) - (s >> 1), s, Math.max(2, s - 2)); }
      c.globalAlpha = 1; const h = a0 + (hit ? Math.min(1, -q.t / SWEEP) : 0) * (Math.PI / 6);
      for (let d = 0; d < HAND * 0.97; d += 0.008) { const x = cx + Math.round(Math.sin(h) * rx * d), y = cy - Math.round(Math.cos(h) * ry * d), w = d > 0.82 ? Math.round((HAND - d) * 46) : 4; c.fillStyle = "#12080c"; c.fillRect(x - (w >> 1) - 1, y - (w >> 1) - 1, w + 2, w + 3); }
      for (let d = 0; d < HAND * 0.97; d += 0.008) { const x = cx + Math.round(Math.sin(h) * rx * d), y = cy - Math.round(Math.cos(h) * ry * d), w = d > 0.82 ? Math.round((HAND - d) * 46) : 4; c.fillStyle = "#e8b85a"; c.fillRect(x - (w >> 1), y - (w >> 1), w, w); c.fillStyle = "#fff0b8"; c.fillRect(x - (w >> 1), y - (w >> 1), Math.max(1, w - 2), 1); }
      c.fillStyle = "#12080c"; disc(c, cx, cy, 9, 7); c.fillStyle = "#e8b85a"; disc(c, cx, cy, 7, 5); c.fillStyle = "#fff0b8"; disc(c, cx - 1, cy - 1, 3, 2);
    }
  }
  if (r.kind === "tide" && r.spots) {
    const w = n.tide, up = w?.up ?? 0, warn = w && w.t > 0 && w.t < TIDE_WARN ? 1 - w.t / TIDE_WARN : 0;
    if (up > 0.02 || warn > 0) {
      // The water comes in from the walls; the stones stay dry.
      const reach = up > 0.02 ? 1 : warn * 0.28, fl = dive.floor % 5, img = waterTile(Math.floor(t * 9) % 4, fl);
      c.globalAlpha = up > 0.02 ? 0.35 + 0.5 * up : 0.5;
      for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) {
        if (run.map.tiles[idx(i, j)] === T.Rock) continue; const edge = Math.min(i - r.x, r.x + r.w - 1 - i, j - r.y, r.y + r.h - 1 - j) / (Math.min(r.w, r.h) / 2); if (edge > reach + Math.sin(i * 1.3 + j * 2.1 + t * 3) * 0.05) continue;
        c.drawImage(img, (i & 1) * 16, (j & 1) * 16, 16, 16, X(i * TILE), Y(j * TILE), 16, 16);
      }
      c.globalAlpha = 1;
    }
    const s = isle(); for (const q of r.spots) { if (up > 0.1) { c.globalAlpha = up; c.fillStyle = "#e8feff"; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, z = 1.1 + 0.05 * Math.sin(i * 2 + t * 5); c.fillRect(X(q.x) + Math.round(Math.cos(a) * ISLE_X * z), Y(q.y) + 3 + Math.round(Math.sin(a) * ISLE_Y * z), 3, 1); } c.globalAlpha = 1; } c.drawImage(s, X(q.x) - ISLE_X - 7, Y(q.y) - ISLE_Y - 5); if (warn > 0) dots(c, X(q.x), Y(q.y), ISLE_X + 3, ISLE_Y + 3, Math.floor(t * 10) & 1 ? "#ffffff" : "#8af4ff", 1); }
  }
  if (r.kind === "steps" && r.spots) {
    const p = n.steps, cx = r.spots.reduce((a, q) => a + q.x, 0) / 5, cy = r.spots.reduce((a, q) => a + q.y, 0) / 5, on2 = p && !p.done;
    c.fillStyle = "#0a1626"; disc(c, X(cx), Y(cy), 50, 32); c.fillStyle = "#143a56"; disc(c, X(cx), Y(cy), 47, 30); c.fillStyle = "#1e5678"; disc(c, X(cx) - 4, Y(cy) - 4, 36, 20);
    c.fillStyle = "#8ad8f0"; for (let i = 0; i < 3; i++) { const u = (t * 0.3 + i / 3) % 1; c.globalAlpha = (1 - u) * 0.5; for (let k = 0; k < 30; k++) { const a = (k / 30) * TAU; c.fillRect(X(cx) + Math.round(Math.cos(a) * 44 * u), Y(cy) + Math.round(Math.sin(a) * 27 * u), 2, 1); } } c.globalAlpha = 1;
    // The memory: five steps, a pause, the same five again. In the puddle and on the stones.
    const beat = p ? Math.floor(p.t * 1.5) % 7 : 9, u = p ? (p.t * 1.5) % 1 : 0, show = on2 && p.bad <= 0 && p.at === 0 && beat < 5 ? p.order[beat] : -1;
    r.spots.forEach((q, i) => {
      const lit1 = !!p && (p.done || p.order.slice(0, p.at).includes(i)), img = stepStone(lit1), x = X(q.x), y = Y(q.y); c.drawImage(img, x - 20, y - 14);
      const mx = X(cx) + Math.round((q.x - cx) * 0.34), my = Y(cy) + Math.round((q.y - cy) * 0.3); c.fillStyle = lit1 ? "#8af4ff" : "#2f7a9c"; disc(c, mx, my, 6, 4);
      if (show === i) { c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = "#e8feff"; disc(c, mx, my, 7, 5); for (const o of [-4, 3]) { c.fillRect(x + o - 1, y - 4 + (o > 0 ? 2 : 0), 4, 6); c.fillRect(x + o, y - 7 + (o > 0 ? 2 : 0), 3, 2); } dots(c, x, y, 17, 12, "#8af4ff", 1); c.globalAlpha = 1; }
      if (p && p.bad > 0) dots(c, x, y, STEP_R + 2, STEP_R * 0.75, "#ff5a5a", 1);
    });
  }
  for (const b of n.bells) if (b.cd <= 0) dots(c, X(b.x), Y(b.y), 24, 18, "#ffd88a", 0, t); else dots(c, X(b.x), Y(b.y), 24, 18, "#8a7a64", 1 - b.cd / BELL_CD);
  // Wet footprints that walk up to a bare wall and do not come back.
  for (const s of n.sides) if (s.kind === "hollow") for (const d of s.doors) {
    if (d.room !== r.id) continue; const x = d.side > 0 ? d.gx * TILE : (d.gx + 1) * TILE, y = (d.gy + 1.5) * TILE; if (!on(x, y, 90)) continue;
    for (let i = 0; i < 7; i++) { const fx = X(x - d.side * (8 + i * 11)), fy = Y(y) + (i & 1 ? 4 : -4) + Math.round(Math.sin(i * 1.4) * 3); c.globalAlpha = 0.85 - i * 0.09; c.fillStyle = "#0e2230"; c.fillRect(fx - 4, fy - 2, 8, 5); c.fillStyle = "#4aa8c8"; c.fillRect(fx - 3, fy - 1, 5, 3); c.fillRect(fx + (d.side > 0 ? 3 : -5), fy - 1, 2, 2); c.fillStyle = "#c8f4ff"; if ((Math.floor(t * 1.4) + i) % 7 === 0) c.fillRect(fx - 2, fy - 1, 3, 1); } c.globalAlpha = 1;
    if (!s.way) { const wx = X(x) + (d.side > 0 ? 0 : -9); for (let j = 0; j < 44; j += 3) { const w = 5 + Math.round(3 * Math.sin(j * 0.7 + d.gx)); c.globalAlpha = 0.5; c.fillStyle = "#1a3a4c"; c.fillRect(d.side > 0 ? wx : wx + 9 - w, Y(d.gy * TILE) + j, w, 3); } c.globalAlpha = 0.9; c.fillStyle = "#8ad8f0"; for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i * 0.37) % 1; c.fillRect(wx + 3 + i * 2, Y(d.gy * TILE) + 6 + i * 9 + Math.round(u * u * 22), 1, 2); } c.globalAlpha = 1; }
    else for (let i = 0; i < 16; i++) { const a = i * 2.4; c.fillStyle = i % 3 ? "#6e5a58" : "#8a7a80"; c.fillRect(X(x) + Math.round(Math.cos(a) * (4 + i)), Y(y) + Math.round(Math.sin(a) * 24), 3 + (i % 3), 2 + (i % 2)); }
  }
  for (const s of n.shelves) if (!s.gone && s.blood && on(s.x, s.y, 60)) { const x = X(s.x), y = Y(s.y); c.fillStyle = "#07040f"; disc(c, x, y, 34 + Math.sin(t * 2 + s.x) * 2, 22); c.fillStyle = "#1c1040"; disc(c, x, y, 30, 18); c.fillStyle = "#6a4ab8"; for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + t * 0.6, z = 0.86 + 0.1 * Math.sin(i * 3 + t * 4); c.fillRect(x + Math.round(Math.cos(a) * 33 * z), y + Math.round(Math.sin(a) * 21 * z), 3, 1); } }
  for (const s of n.shelves) if (!s.gone && on(s.x, s.y, 40)) dots(c, X(s.x), Y(s.y) + 1, 20, 15, run.caps >= s.cost ? wareColor(s.ware, s.id, s.band) : "#6a6070", s.hold / TAKE, t);
  for (const p of n.pays) if (on(p.x, p.y, 60)) { const x = X(p.x), y = Y(p.y), col = p.by === "caps" ? "#ffd25c" : p.by === "blood" ? "#ff6a7a" : "#c8ccd8"; c.fillStyle = "#0c0a16"; c.fillRect(x - 21, y - 15, 42, 30); c.fillStyle = "#4a4656"; c.fillRect(x - 20, y - 14, 40, 28); c.fillStyle = "#2a2636"; c.fillRect(x - 18, y - 12, 36, 24); c.fillStyle = mix(col, "#2a2636", 0.45); c.fillRect(x - 18, y - 12, 36, 1); c.fillRect(x - 18, y + 11, 36, 1); const i = icon(p.by === "caps" ? "caps" : p.by === "blood" ? "heal" : "elite"); c.drawImage(i, x - (i.width >> 1), y - (i.height >> 1)); dots(c, x, y, 25, 19, col, p.hold / TAKE, t); }
  if (n.pump && n.inside?.kind === "pump") { const q = n.pump; c.fillStyle = "#0e2a3a"; disc(c, X(q.x) - 14, Y(q.y) + 5, 18, 7); c.fillStyle = "#3a86a8"; disc(c, X(q.x) - 14, Y(q.y) + 5, 15, 5); if (!q.burst) dots(c, X(q.x), Y(q.y) + 16, 21, 16, run.caps >= n.pumpCost ? "#8af0d0" : "#6a6070", Math.max(0, q.hold) / PUMP_HOLD, t); }
  if (n.inside?.kind === "lockers") for (const l of n.lockers) { if (l.hint === "drip" && !l.open) { c.fillStyle = "#0e2a3a"; disc(c, X(l.x), Y(l.y) + 7, 16, 6); c.fillStyle = "#4aa8c8"; disc(c, X(l.x), Y(l.y) + 7, 13, 4); } if (!l.open && n.keys > 0) dots(c, X(l.x), Y(l.y) + 14, 18, 12, "#ffd25c", l.hold / TAKE, t); }

  // ---- what the finds leave lying about
  for (const q of f.puddles) if (on(q.x, q.y, 20)) { const k = Math.min(1, q.t * 8, (PUDDLE_LIFE - q.t) * 2), x = X(q.x), y = Y(q.y); c.globalAlpha = 0.75 * k; c.fillStyle = "#123a5a"; disc(c, x, y, q.r * k, q.r * 0.62 * k); c.fillStyle = "#2f86b8"; disc(c, x, y - 1, (q.r - 2) * k, (q.r - 2) * 0.6 * k); c.fillStyle = "#1f6a9a"; disc(c, x + 1, y, (q.r - 5) * k, (q.r - 5) * 0.55 * k); c.globalAlpha = 0.5 * k; const w = (q.t * 0.9 + q.x * 0.13) % 1; dots(c, x, y - 1, (q.r - 3) * w, (q.r - 3) * 0.6 * w, "#8ae0ff", 0); c.globalAlpha = k; c.fillStyle = "#c8f4ff"; c.fillRect(x - 6, y - 4, 5, 1); c.fillRect(x - 8, y - 3, 2, 1); if (f.has("eel") && Math.floor(t * 9 + q.x) % 5 === 0) { c.fillStyle = "#d8ff7a"; c.fillRect(x - 3, y, 3, 1); c.fillRect(x, y + 1, 3, 1); c.fillRect(x + 3, y, 2, 1); } c.globalAlpha = 1; }
  if (f.circle) { const q = f.circle, k = Math.min(1, q.t * 2, (5.5 - q.t) * 4), nn = Math.round(150 * k); c.fillStyle = "#e8e4f8"; for (let i = 0; i < nn; i++) { const a = (i / 150) * TAU, w = Math.sin(i * 7.3) * 0.8; c.globalAlpha = 0.5 + 0.4 * ((i * 7) % 5) / 5; c.fillRect(X(q.x) + Math.round(Math.cos(a) * (CHALK_R + w)), Y(q.y) + Math.round((Math.sin(a) * (CHALK_R + w)) / 1.3), 3, 2); } c.globalAlpha = 0.1 * k; disc(c, X(q.x), Y(q.y), CHALK_R, CHALK_R / 1.3); c.globalAlpha = 1; }
  if (f.snowT > 0) { c.globalAlpha = 0.13 * Math.min(1, f.snowT * 2); c.fillStyle = "#e8f8ff"; disc(c, X(run.px), Y(run.py), SNOW_R, SNOW_R / 1.2); c.globalAlpha = 1; }
  if (f.has("bottle") && f.heat > 0.15) { const R = 46 + 62 * f.heat; c.globalAlpha = 0.35 + 0.4 * f.heat; dots(c, X(run.px), Y(run.py), R, R * 0.76, f.heat >= 1 ? "#ffd8b0" : "#ff8a5a", 0, t * 3); c.globalAlpha = 1; }
  if (f.shells) for (let i = 0; i < f.shells; i++) { const a = (i / f.shells) * TAU + t * 0.5, x = X(run.px) + Math.round(Math.cos(a) * 17), y = Y(run.py) + Math.round(Math.sin(a) * 8); c.fillStyle = "#1a1c20"; c.fillRect(x - 3, y - 4, 7, 6); c.fillStyle = "#b8c8a8"; c.fillRect(x - 2, y - 3, 5, 4); c.fillStyle = "#2a2438"; c.fillRect(x, y - 2, 1, 2); }
  if (f.net) { const q = f.net, k = Math.min(1, q.t / 0.4), R = NET_R * (1 - k) + 34; c.strokeStyle = "#a8d87a"; c.globalAlpha = 0.9; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; c.beginPath(); c.moveTo(X(q.x) + 0.5, Y(q.y) + 0.5); c.lineTo(X(q.x) + Math.round(Math.cos(a) * R) + 0.5, Y(q.y) + Math.round(Math.sin(a) * R * 0.75) + 0.5); c.stroke(); } for (const z of [0.35, 0.7, 1]) dots(c, X(q.x), Y(q.y), R * z, R * z * 0.75, "#d8f0a8", 0); c.globalAlpha = 1; }
}

// ---------------------------------------------------------------- standing things
export function nookObjects(list: List, c: Ctx, X: Num, Y: Num, dive: Dive, run: Run, t: number, on: On) {
  const n = dive.nooks, f = dive.finds;
  for (const s of n.sides) if (s.kind !== "hollow") for (const d of s.doors) {
    const q = at(s, d), k = d.room === dive.cur.id ? q.k : 0; if (!on(q.x, q.y, 70)) continue;
    const j = jamb(), b = bar(), y0 = d.gy * TILE;
    list(y0 + 2, () => c.drawImage(j.img, X(q.x) - j.ax, Y(y0) + 2 - j.ay)); list(y0 + 55, () => c.drawImage(j.img, X(q.x) - j.ax, Y(y0) + 55 - j.ay));
    for (let i = 0; i < 4; i++) { const y = y0 + 12 + i * 11; list(y, () => { c.fillStyle = "#07060e"; c.fillRect(X(q.x) - 3, Y(y) - 1, 6, 3); const h = Math.round(b.img.height * (1 - k)); if (h > 5) c.drawImage(b.img, 0, 0, b.img.width, h, X(q.x) - b.ax, Y(y) + 4 - h, b.img.width, h); }); }
  }
  for (const s of n.shelves) if (!s.gone && on(s.x, s.y, 60)) {
    const p = plinth(!!s.cost), y = s.y - 13, img = wareIcon(s.ware, s.id, s.band), pop = Math.min(1, s.t * 5);
    list(y, () => { c.drawImage(p.img, X(s.x) - p.ax, Y(y) - p.ay); shimmer(c, X(s.x), Y(y) - 32, wareColor(s.ware, s.id, s.band), 0.9 + 0.3 * Math.sin(t * 3 + s.x)); c.drawImage(img, X(s.x) - (img.width >> 1), Y(y) - 19 - Math.round(img.height * pop) + Math.round(Math.sin(t * 2.6 + s.x) * 1.5) - (1 - pop) * 4); });
  }
  const s = n.inside, cx = s ? (s.x + s.w / 2) * TILE : 0;
  if (s?.kind === "shop") { const y = (s.y + 3.9) * TILE, fr = Math.floor(t * 0.7) % 5 === 4 && t % 1 < 0.2 ? 3 : [0, 1, 2, 1][Math.floor(t * 2.2) % 4], m = undertow(fr); list(y, () => { c.fillStyle = "#0008"; disc(c, X(cx), Y(y), 27, 6); c.drawImage(m.img, X(cx) - m.ax, Y(y) - m.ay); }); }
  if (s?.kind === "lockers") n.lockers.forEach((l, i) => {
    const m = locker(l.open, ["#4a6a8a", "#5a7a6a", "#7a5a6a", "#6a6a8a", "#8a6a4a"][i]), knock = l.hint === "knock" && !l.open && t % 2.6 < 0.5 ? (Math.floor(t * 22) & 1 ? 2 : -1) : 0, hum = l.hint === "hum" && !l.open ? Math.floor(t * 30) & 1 : 0;
    list(l.y, () => {
      const x = X(l.x) + knock + hum, y = Y(l.y); c.drawImage(m.img, x - m.ax, y - m.ay); if (l.open) return;
      if (l.hint === "glow") { c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 2.4); c.fillStyle = "#ffe08a"; for (const j of [-42, -39, -36]) c.fillRect(x - 6, y + j, 13, 1); c.fillRect(x + 11, y - 44, 1, 40); c.globalAlpha *= 0.35; c.fillRect(x - 9, y - 45, 19, 12); c.fillRect(x + 11, y - 46, 5, 44); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
      if (l.hint === "drip") { c.fillStyle = "#8ad8f0"; for (let k = 0; k < 3; k++) { const u = (t * 0.8 + k * 0.33) % 1; c.fillRect(x - 7 + k * 6, y - 5 + Math.round(u * u * 11), 1, 3); } }
      if (l.hint === "hum") { c.fillStyle = "#c8d8ff"; for (const e of [-1, 1]) for (let k = 0; k < 2; k++) { const u = (t * 2 + k / 2) % 1; c.globalAlpha = 1 - u; c.fillRect(x + e * Math.round(16 + u * 7), y - 30, 1, 8); } c.globalAlpha = 1; }
      if (l.hint === "knock" && knock) { c.fillStyle = "#ffd8b0"; for (const [a, b] of [[-17, -34], [17, -30], [-18, -22], [18, -18]]) c.fillRect(x + a, y + b, 3, 1); }
      if (l.hint === "still") { c.fillStyle = "#c8c4d8"; c.globalAlpha = 0.6; for (let k = 0; k < 5; k++) { c.fillRect(x - 12 + k * 2, y - 48 + k, 1, 6 - k); c.fillRect(x - 12 + k, y - 47 + k * 2, 6 - k, 1); } c.globalAlpha = 1; }
    });
  });
  if (s?.kind === "toll") { const y = (s.y + 5) * TILE, m = stile(s.done && !n.brawl ? Math.floor(t * 6) % 6 : 0); if (!s.done || n.brawl) list(y, () => c.drawImage(m.img, X(cx) - m.ax, Y(y) - m.ay)); else list(y - 30, () => c.drawImage(m.img, X(cx) - m.ax, Y(y) - 30 - m.ay)); }
  if (s?.kind === "pump" && n.pump) { const q = n.pump, m = pumpSprite(q.jolt > 0 ? [2, 1, 3, 0][Math.floor((1 - q.jolt) * 3.9)] : q.hold > 0 ? 1 : 0); list(q.y, () => c.drawImage(m.img, X(q.x) - m.ax + (q.pulls > 5 && !q.burst && Math.floor(t * 24) & 1 ? 1 : 0), Y(q.y) - m.ay)); }
  if (dive.cur.kind === "bells" && dive.cur.spots) dive.cur.spots.forEach((b, i) => { const q = n.bells[i], m = bell(q && q.swing > 0.05 ? Math.floor(t * 9) % 4 : 0); if (on(b.x, b.y, 80)) list(b.y + 2, () => c.drawImage(m.img, X(b.x) - m.ax, Y(b.y) + 2 - m.ay)); });

  // ---- company
  if (f.has("boat")) list(f.boat.y, () => { const b = f.boat, x = X(b.x), y = Y(b.y); if (f.sunk > 0) { c.fillStyle = "#8ad8ff"; for (let i = 0; i < 4; i++) { const u = (t + i / 4) % 1; c.globalAlpha = 1 - u; c.fillRect(x - 5 + i * 3, y - Math.round(u * 14), 2, 2); } c.globalAlpha = 1; return; } const img = findIcon("boat"), left = Math.sin(b.a) > 0; c.globalAlpha = 0.5; c.fillStyle = "#2f86b8"; disc(c, x, y + 1, 11, 3); c.globalAlpha = 1; c.save(); c.translate(x, y - 20 + Math.round(Math.sin(t * 5) * 1)); if (left) c.scale(-1, 1); c.drawImage(img, -12, 0); if (f.knows("navy")) { const d = findIcon("diver"); c.drawImage(d, 0, 0, 24, 16, -8, -9, 16, 11); } c.restore(); });
  if (f.has("diver") && !f.knows("navy")) list(f.diver.y, () => { const d = f.diver, m = diverSprite(d.walk ? Math.floor(t * 7) & 1 : 0); c.fillStyle = "#0008"; disc(c, X(d.x), Y(d.y), 8, 3); c.save(); c.translate(X(d.x), Y(d.y)); if (d.face < 0) c.scale(-1, 1); c.drawImage(m.img, -m.ax, -m.ay - (d.bite > 0.6 ? 2 : 0)); c.restore(); });
  if (f.has("goldfish")) list(run.py + (f.fish.face > 0 ? 1 : -1), () => { const q = f.fish, img = findIcon("goldfish"); c.save(); c.translate(X(q.x), Y(q.y)); if (q.face > 0) c.scale(-1, 1); c.drawImage(img, -12, -12); c.restore(); });
  if (f.has("shadow") && f.trail.length > 60) { const q = f.trail[0], m = shade(q.moving ? Math.floor(t * 8) & 1 : 0); if (Math.hypot(q.x - run.px, q.y - run.py) > 6) list(q.y, () => { c.save(); c.translate(X(q.x), Y(q.y)); if (q.face < 0) c.scale(-1, 1); c.globalAlpha = 0.72; c.drawImage(m, -13, -44); c.restore(); c.fillStyle = "#8a6ad8"; for (let i = 0; i < 5; i++) { const u = (t * 0.8 + i * 0.2) % 1; c.globalAlpha = (1 - u) * 0.6; c.fillRect(X(q.x) - 8 + i * 4, Y(q.y) - Math.round(u * 40), 2, 3); } c.globalAlpha = 1; }); }
  for (const q of f.gate) if (on(q.x, q.y, 60)) list(q.y - 6, () => { const s = leaf(q.t < 0.7), k = Math.min(1, q.t * 5); c.globalAlpha = k; c.drawImage(s.img, X(q.x) - s.ax, Y(q.y) - s.ay - 9); c.globalAlpha = 1; });
  if (f.crab) list(f.crab.y, () => { const q = f.crab!, img = gadgetIcon("crab"), hot = q.t < 1.4 && Math.floor(t * 16) & 1; c.fillStyle = "#0008"; disc(c, X(q.x), Y(q.y), 10, 4); c.drawImage(img, X(q.x) - 12, Y(q.y) - 21 + (Math.floor(t * 10) & 1)); if (hot) { c.globalCompositeOperation = "lighter"; c.drawImage(img, X(q.x) - 12, Y(q.y) - 21 + (Math.floor(t * 10) & 1)); c.globalCompositeOperation = "source-over"; } c.fillStyle = "#ffd25c"; const w = Math.floor(t * 9) & 1; c.fillRect(X(q.x) - (w ? 4 : 1), Y(q.y) - 24, w ? 8 : 2, 2); });
  // ---- worn
  if (run.phase !== "play") return;
  const px = X(run.px), py = Y(run.py) - Math.round(run.lift * 80);
  if (f.has("cog") && f.wind > 0) list(run.py - 1, () => c.drawImage(cogBit(Math.floor(t * (2 + f.wind * 0.6)) % 3), px - run.face * 13 - 9, py - 40));
  if (f.rooted) list(run.py + 3, () => { const img = findIcon("anchor"); c.drawImage(img, px - 28, py - 14); c.fillStyle = "#a8b4cc"; for (let i = 0; i < 4; i++) c.fillRect(px - 15 + i * 4, py - 13 - i * 3, 2, 2); });
  if (f.has("coat")) list(run.py + 2, () => { for (let i = 0; i < 3; i++) { const a = t * (1.6 + i * 0.3) + i * 2.1; c.drawImage(mothBit(Math.floor(t * 11 + i) & 1), px + Math.round(Math.cos(a) * 19) - 5, py - 26 + Math.round(Math.sin(a * 1.4) * 14) - 4); } });
  if (f.has("crown")) list(run.py + 2, () => c.drawImage(crownBit(), px - 10, py - 66 + Math.round(Math.sin(t * 2.2) * 1.4)));
  if (f.has("umbrella") && f.umbrellaCd <= 0) list(run.py + 2.5, () => { const m = brolly(); c.drawImage(m.img, px + run.face * 5 - m.ax, py - (f.has("crown") ? 34 : 28) - m.ay + Math.round(Math.sin(t * 2.6) * 1)); });
  if (f.has("letter") && f.love > 0) list(run.py + 2, () => { c.fillStyle = "#ff6a7a"; const x = px + 14, y = py - 48 + Math.round(Math.sin(t * 3) * 2); for (let i = 0; i < f.love; i++) { const o = i * 9; c.fillRect(x + o, y, 2, 2); c.fillRect(x + 3 + o, y, 2, 2); c.fillRect(x + o, y + 1, 5, 2); c.fillRect(x + 1 + o, y + 3, 3, 1); c.fillRect(x + 2 + o, y + 4, 1, 1); } });
  if (f.has("pearl")) list(run.py + 2, () => { for (let i = 0; i < 5; i++) { const u = (t * 0.7 + i * 0.23) % 1; c.globalAlpha = 1 - u; c.fillStyle = i & 1 ? "#8a6ad8" : "#2a1a58"; c.fillRect(px - 9 + i * 4, py - 34 + Math.round(u * 32), 2, 4); } c.globalAlpha = 1; });
  if (f.has("bottle") && f.heat > 0.3) list(run.py + 2, () => { for (let i = 0; i < 6; i++) { const u = (t * 1.2 + i * 0.17) % 1, w = 2 + Math.round(u * 5); c.globalAlpha = (1 - u) * f.heat * 0.7; c.fillStyle = "#ffffff"; c.fillRect(px - 12 + i * 4, py - 20 - Math.round(u * 34), w, w); } c.globalAlpha = 1; });
}

// ---------------------------------------------------------------- above the light
export function nookGlow(c: Ctx, X: Num, Y: Num, dive: Dive, run: Run, t: number, on: On) {
  const n = dive.nooks, f = dive.finds, label = (s: string, x: number, y: number, col: string) => tag(c, s, X(x), Y(y), col);
  for (const s of n.sides) if (s.kind !== "hollow") for (const d of mine(dive, s)) {
    const q = at(s, d), y0 = d.gy * TILE; if (!on(q.x, q.y, 90) || n.inside) continue;
    const col = s.open ? "#7af0a8" : "#ff4a4a"; for (const y of [y0 + 2, y0 + 55]) { c.fillStyle = col; c.fillRect(X(q.x) - 2, Y(y) - 40, 4, 4); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.3; disc(c, X(q.x), Y(y) - 38, 7, 7); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    const img = icon(`n${s.kind}`), x = X(q.x), y = Y(y0) - 58 + Math.round(Math.sin(t * 2.2 + d.gy) * 1.5), main = NCOL[s.kind]; c.globalAlpha = s.open ? 1 : 0.7; c.drawImage(plate(26, s.open ? main : mix(main, "#4a4656", 0.6)), x - 13, y - 12); c.drawImage(img, x - 7, y - 7); c.globalAlpha = 1;
    if (Math.hypot(run.px - q.x, run.py - q.y) < 120) tag(c, NOOK_NAME[s.kind], Math.max(50, Math.min(c.canvas.width - 50, x)), y + 15, s.open ? "#ffffff" : "#a8a0b8");
  }
  let near: Shelf | null = null, nd = 40;
  for (const s of n.shelves) if (!s.gone && on(s.x, s.y, 60)) {
    const d = Math.hypot(run.px - s.x, (run.py - s.y) * 1.2); if (d < nd) { nd = d; near = s; }
    if (s.cost) label(`${s.cost}`, s.x, s.y + 7, run.caps >= s.cost ? "#ffd25c" : "#ff6a6a"); if (s.blood) label(`-${s.blood} MAX HEALTH`, s.x, s.y + 9, "#ff6a8a");
  }
  if (near) { const s = near as Shelf, poor = run.caps < s.cost, full = s.ware === "stitch" && run.hp >= run.stats.maxHp; card(c, X(s.x), Y(s.y) + (s.cost || s.blood ? 30 : 24), n.label(s).toUpperCase(), n.what(s).toUpperCase(), wareColor(s.ware, s.id, s.band), poor ? [`${s.cost - run.caps} CAPS SHORT`, "#ff6a6a"] : full ? ["YOU ARE FINE", "#8a84a0"] : s.wait && s.t > 0.2 ? ["STEP OFF FIRST", "#8a84a0"] : s.set && s.hold <= 0 ? ["ONLY ONE OF THESE", "#ffd25c"] : undefined); }
  const s = n.inside, cx = s ? (s.x + s.w / 2) * TILE : 0;
  if (s) label(NOOK_NAME[s.kind], cx, s.y * TILE - (s.kind === "shop" ? 36 : 12), NCOL[s.kind]);
  if (s?.kind === "shop") label(LINES[Math.floor(t / 5 + s.id + dive.floor) % LINES.length], cx, s.y * TILE - 25, "#c8f0e0");
  if (s?.kind === "lockers") { if (!n.brawl) label(n.keys ? `${n.keys} KEY${n.keys > 1 ? "S" : ""} LEFT` : "NO KEYS LEFT", cx, (s.y + s.h - 1.6) * TILE, n.keys ? "#ffd25c" : "#8a84a0"); for (const l of n.lockers) if (!l.open && Math.hypot(run.px - l.x, run.py - l.y - 14) < 24) label(HINTS[l.hint], l.x, l.y - 64, "#ffffff"); }
  if (s?.kind === "toll" && !s.done) for (const p of n.pays) label(p.by === "caps" ? `${p.cost} CAPS` : p.by === "blood" ? "A THIRD OF YOUR BLOOD" : "ARGUE WITH THE STAFF", p.x, p.y - (p.by === "blood" ? 36 : 24), p.by === "caps" ? (run.caps >= p.cost ? "#ffd25c" : "#ff6a6a") : p.by === "blood" ? "#ff8a9a" : "#e8e4f4");
  if (s?.kind === "pump" && n.pump) {
    const q = n.pump, x = X(q.x) + 26, y = Y(q.y) - 34; c.fillStyle = "#0c0a16"; disc(c, x, y, 15, 15); c.fillStyle = "#c8964a"; disc(c, x, y, 14, 14); c.fillStyle = "#f0e8d0"; disc(c, x, y, 11, 11);
    for (let i = 0; i < PUMP_MAX; i++) { const a = Math.PI * 0.8 + (i / (PUMP_MAX - 1)) * Math.PI * 1.4; c.fillStyle = i < q.pulls ? (i > 5 ? "#e83a3a" : "#e8903a") : "#a89a80"; c.fillRect(x + Math.round(Math.cos(a) * 9) - 1, y + Math.round(Math.sin(a) * 9) - 1, 3, 3); }
    const a = Math.PI * 0.8 + (Math.min(PUMP_MAX - 1, q.pulls) / (PUMP_MAX - 1)) * Math.PI * 1.4 + (q.jolt > 0 ? Math.sin(t * 40) * 0.1 : 0); c.fillStyle = "#2a1420"; for (let i = 0; i < 8; i++) c.fillRect(x + Math.round(Math.cos(a) * i), y + Math.round(Math.sin(a) * i), 2, 2);
    if (!q.burst) label(`${n.pumpCost} CAPS A PULL`, q.x, q.y + 38, run.caps >= n.pumpCost ? "#ffd25c" : "#ff6a6a");
  }
  // The lodger: a name plate and how much of him is left.
  if (n.guest && !n.guest.e.dead) { const e = n.guest.e, y = e.y - e.r * 2 - 26; if (on(e.x, e.y, 60)) { label(n.guest.name.toUpperCase(), e.x, y, "#ffb84a"); c.fillStyle = "#0a0814"; c.fillRect(X(e.x) - 25, Y(y) + 8, 50, 4); c.fillStyle = "#e8503a"; c.fillRect(X(e.x) - 24, Y(y) + 9, Math.round(48 * Math.max(0, e.hp / e.max)), 2); } }
  if (n.tide && n.tide.t > 0 && n.tide.t < TIDE_WARN) { const k = Math.floor(t * 6) & 1; for (const q of dive.cur.spots ?? []) if (on(q.x, q.y, 40)) { c.fillStyle = k ? "#ffffff" : "#8af4ff"; for (let i = 0; i < 4; i++) c.fillRect(X(q.x) - 4 + i, Y(q.y) - 32 + i + k * 2, 8 - i * 2, 1); } }
  // ---- finds
  if (f.tied.length > 1 && f.has("spool")) { c.fillStyle = "#ff4a5a"; for (let i = 0; i + 1 < f.tied.length; i++) { const a = f.tied[i], b = f.tied[i + 1], L0 = Math.hypot(b.x - a.x, b.y - a.y), m = Math.ceil(L0 / 2); for (let k = 0; k <= m; k++) { const u = k / m; c.fillRect(X(a.x + (b.x - a.x) * u), Y(a.y - a.r + (b.y - b.r - a.y + a.r) * u) + Math.round(Math.sin(u * Math.PI) * (6 + Math.sin(t * 6) * 2)), 2, 1); } } }
  if (f.snowT > 0) { c.globalAlpha = Math.min(1, f.snowT * 2); for (let i = 0; i < 46; i++) { const a = i * 2.4, d = SNOW_R * Math.sqrt(((i * 37) % 46) / 46), u = (t * (0.5 + (i % 4) * 0.13) + i * 0.31) % 1; c.fillStyle = i % 4 ? "#ffffff" : "#b8e0ff"; const z = i % 5 ? 1 : 2; c.fillRect(X(run.px + Math.cos(a) * d + Math.sin(t * 2 + i) * 4), Y(run.py + (Math.sin(a) * d) / 1.2) - 46 + Math.round(u * 46), z, z); } c.globalAlpha = 1; }
  for (const m of f.motes) {
    if (!on(m.x, m.y, 12)) continue; const x = X(m.x), y = Y(m.y), v = Math.hypot(m.vx, m.vy) || 1, ux = m.vx / v, uy = m.vy / v, tail = (col: string, k: number, s: number) => { c.fillStyle = col; for (let i = 1; i <= k; i++) { c.globalAlpha = 0.6 * (1 - i / (k + 1)); c.fillRect(Math.round(x - ux * i * 3) - (s >> 1), Math.round(y - uy * i * 3) - (s >> 1), s, s); } c.globalAlpha = 1; };
    if (m.kind === "light") { tail("#5af0a0", 7, 3); shimmer(c, x, y, "#5af0a0", 1.4); c.fillStyle = "#8af0b0"; disc(c, x, y, 4, 4); c.fillStyle = "#ffffff"; disc(c, x, y, 2, 2); }
    if (m.kind === "marble") { const col = ["#ff6a7a", "#5ad8ff", "#8cf05a", "#c38aff", "#ffd25c"][Math.floor(m.dmg * 7 + m.t * 0) % 5]; tail(col, 4, 2); c.fillStyle = "#0e0c18"; disc(c, x, y, 5, 5); c.fillStyle = col; disc(c, x, y, 4, 4); c.fillStyle = "#ffffff"; c.fillRect(x - 2, y - 2, 2, 2); }
    if (m.kind === "wish") { tail("#ffc83a", 5, 2); const w = [4, 3, 1, 3][Math.floor(t * 18) % 4]; c.fillStyle = "#7a4a10"; c.fillRect(x - w - 1, y - 5, w * 2 + 2, 10); c.fillStyle = "#ffd25c"; c.fillRect(x - w, y - 4, w * 2, 8); c.fillStyle = "#fff8d0"; c.fillRect(x - w, y - 4, Math.max(1, w), 3); }
    if (m.kind === "drop" || m.kind === "spit") { tail("#8ad8ff", 4, 2); c.fillStyle = "#123a5a"; disc(c, x, y, 4, 4); c.fillStyle = "#8ae0ff"; disc(c, x, y, 3, 3); c.fillStyle = "#ffffff"; c.fillRect(x - 1, y - 2, 2, 1); }
    if (m.kind === "moth") c.drawImage(mothBit(Math.floor(t * 14 + m.x) & 1), x - 5, y - 4);
    if (m.kind === "note") { shimmer(c, x, y, "#ff9ac8", 0.8); c.fillStyle = "#2a0a1c"; c.fillRect(x - 4, y - 8, 9, 13); c.fillStyle = "#ffc8e0"; c.fillRect(x + 1, y - 7, 1, 9); c.fillRect(x + 1, y - 7, 3, 2); c.fillRect(x - 3, y + 1, 5, 3); }
    if (m.kind === "shell") { c.fillStyle = "#2a2c30"; disc(c, x, y, 4, 4); c.fillStyle = "#c8d8b8"; disc(c, x, y, 3, 3); c.fillStyle = "#4a4458"; c.fillRect(x, y, 1, 1); }
    if (m.kind === "arc") { tail("#d8ff7a", 6, 2); c.fillStyle = "#f8ffd0"; c.fillRect(x - 3, y - 1, 3, 2); c.fillRect(x, y - 3, 2, 3); c.fillRect(x + 1, y, 3, 2); }
  }
  if (f.has("whistle")) for (const e of run.enemies) if (!e.dead && e.stun > 0.4 && e.life < 1.6 && on(e.x, e.y, 10)) { c.fillStyle = "#3a0a14"; c.fillRect(X(e.x) - 2, Y(e.y) - Math.round(e.r * 2) - 15, 5, 11); c.fillStyle = "#ff6a5a"; c.fillRect(X(e.x) - 1, Y(e.y) - Math.round(e.r * 2) - 14, 3, 5); c.fillRect(X(e.x) - 1, Y(e.y) - Math.round(e.r * 2) - 7, 3, 2); }
  const px = X(run.px), py = Y(run.py);
  if (f.has("musicbox") && f.loud >= 5 && run.phase === "play") for (let i = 0; i < f.loud - 4; i++) { c.fillStyle = "#ffb0d4"; const x = px - 16 + i * 9, y = py - 60 + Math.round(Math.sin(t * 6 + i) * 2); c.fillRect(x + 2, y, 1, 6); c.fillRect(x + 2, y, 3, 1); c.fillRect(x, y + 5, 3, 2); }
  if (f.has("eel") && run.phase === "play" && Math.floor(t * 7) % 4 === 0) { c.fillStyle = "#d8ff7a"; const a = Math.floor(t * 7) * 2.1, x = px + Math.round(Math.cos(a) * 13), y = py - 22 + Math.round(Math.sin(a) * 14); c.fillRect(x, y, 3, 1); c.fillRect(x + 2, y + 1, 1, 2); c.fillRect(x + 3, y + 3, 3, 1); }
  if (f.stopT > 0) { const k = Math.min(1, f.stopT * 3); c.globalAlpha = 0.8 * k; dots(c, px, py - 6, 60, 46, "#e8ecff", 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.fillStyle = "#ffffff"; c.fillRect(px + Math.round(Math.cos(a) * 52) - 1, py - 6 + Math.round(Math.sin(a) * 40) - 1, 3, 3); } c.globalAlpha = 1; }
  // Just taken: held up for a second, with a light behind it.
  if (f.held) {
    const h = f.held, img = h.kind === "find" ? findIcon(h.id as FindId) : gadgetIcon(h.id as never), col = h.kind === "find" ? FIND[h.id as FindId].color : "#ffe0a0", k = Math.min(1, (1.15 - h.t) * 7), y = py - 74 + Math.round((1 - k) * 22);
    c.globalCompositeOperation = "lighter"; c.fillStyle = col; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 1.1; for (let d = 12; d < 34; d += 2) { c.globalAlpha = k * 0.5 * (1 - d / 36) * (i & 1 ? 1 : 0.5); const w = 1 + (d >> 4); c.fillRect(px + Math.round(Math.cos(a) * d) - (w >> 1), y + Math.round(Math.sin(a) * d) - (w >> 1), w + 1, w + 1); } } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; shimmer(c, px, y, col, 1.6 * k); c.drawImage(img, px - 12, y - 12);
  }
}
/** Colours of the side rooms, on their signs and on the floor plan. */
export const NCOL: Record<Side["kind"], string> = { find: "#8ad8ff", shop: "#ffd25c", hollow: "#5ab8c8", lockers: "#b8c0d8", toll: "#ff8a6a", pump: "#7af0c8" };

export function nookLights(lights: L[], dive: Dive, run: Run, t: number) {
  const n = dive.nooks, f = dive.finds, r = dive.cur;
  for (const s of n.sides) if (s.kind !== "hollow") for (const d of mine(dive, s)) lights.push({ x: (d.gx + 0.5) * TILE, y: (d.gy + 0.5) * TILE, r: s.open ? 74 : 44, color: s.open ? NCOL[s.kind] : "#ff4a4a", a: s.open ? 0.8 : 0.5 });
  if (n.inside) { const s = n.inside; lights.push({ x: (s.x + s.w / 2) * TILE, y: (s.y + 4) * TILE, r: 150, color: s.kind === "shop" ? "#ffd8a0" : NCOL[s.kind], a: 0.85 }); }
  for (const s of n.shelves) if (!s.gone) lights.push({ x: s.x, y: s.y - 28, r: 52, color: wareColor(s.ware, s.id, s.band), a: 0.85 });
  if (n.clock) lights.push({ x: n.clock.x, y: n.clock.y, r: 190, color: "#ffc86a", a: 0.7 }); if (n.tide && n.tide.up > 0.1) for (const q of r.spots!) lights.push({ x: q.x, y: q.y, r: 60, color: "#ffffff", a: 0.5 });
  if (r.kind === "bells") for (const b of r.spots ?? []) lights.push({ x: b.x, y: b.y - 26, r: 62, color: "#ffc86a", a: 0.7 });
  if (r.kind === "steps" && r.spots) lights.push({ x: r.spots.reduce((a, q) => a + q.x, 0) / 5, y: r.spots.reduce((a, q) => a + q.y, 0) / 5, r: 130, color: "#5ad8f0", a: 0.7 });
  if (n.guest && !n.guest.e.dead) lights.push({ x: n.guest.e.x, y: n.guest.e.y - 16, r: 70, color: "#ffb04a", a: 0.7 });
  for (const m of f.motes) if (m.kind === "light") lights.push({ x: m.x, y: m.y, r: 40, color: "#5af0a0", a: 0.8 }); else if (m.kind === "arc" || m.kind === "note") lights.push({ x: m.x, y: m.y, r: 26, color: m.kind === "arc" ? "#d8ff7a" : "#ff9ac8", a: 0.6 });
  if (f.held) lights.push({ x: run.px, y: run.py - 60, r: 110, color: "#fff0d0", a: 1 }); if (f.snowT > 0) lights.push({ x: run.px, y: run.py, r: 110, color: "#c8e8ff", a: 0.6 }); if (f.crab) lights.push({ x: f.crab.x, y: f.crab.y - 8, r: 46 + (f.crab.t < 1.4 ? 20 * Math.sin(t * 20) : 0), color: "#ff8a4a", a: 0.8 });
}
