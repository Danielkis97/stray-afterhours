// How the Tower looks (rules in game/tower, the rooms themselves in gfx/dial): the big hand that counts the stroke, whoever
// you were a moment ago, plates, wheels and bells, the extra works that run across the dial, stairs, columns and the way
// time runs back when the bell goes. Drawing only: nothing in here feeds back into the run.
import { CLIMBS } from "./tone";
import { mix, type Pix } from "./pixel";
import { ctxText, textWidth } from "./font";
import { cog, cogFrame, cogSteps, dialAhead, dialPicture, disk, facing, STEPS, THEME, tone, tones } from "./dial";
import { icon, lit, pic, plate, prices, ramp, REW_COL, stalls, tag } from "./diveart";
import { GOAL_NAME, STROKES, TOWER_REWARD, WORKS_NAME, type Self, type Stair, type Tower } from "../game/tower";
import { fixedGoal, quarterOf, roomSize, type Goal, type TowerMap } from "../world/tower";
import { TILE } from "../world/map";
import type { Run } from "../game/run";
import type { SpeciesAtlas } from "./species";
import { HELD, POINTS, pitchOf } from "./aimpose";
import { gazeOf } from "../game/gaze";
import { EXTRA_ICONS, extraGlow, extraGround, extraLights, extraObjects } from "./towerextra";

type Num = (v: number) => number;
type List = (y: number, draw: () => void) => void;
type Ctx = CanvasRenderingContext2D;
type L = { x: number; y: number; r: number; color: string; a?: number; own?: boolean };
type On = (x: number, y: number, m: number) => boolean;
const TAU = Math.PI * 2;
/** The colour of a former self, by the stroke it comes from. */
export const SELF_COL = ["#ffd27a", "#ffab66", "#ff8a7e", "#ff7ab4", "#dc80ff", "#a58cff", "#7aa4ff", "#64ccff", "#66f0dc", "#7cf2a4", "#bcf27a", "#f4f07c", "#ffffff"];
export const selfColor = (n: number) => SELF_COL[(n - 1) % SELF_COL.length];
export const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII"];
/** The night in each quarter, before the lamps. */
export const TOWER_NIGHT = CLIMBS.map((q) => q.amb);
const DEEP = ["#0b0608", "#040a12", "#0a090f", "#04031a"];
const GOAL_COL: Record<Goal, string> = { weights: "#ffcf6a", swarm: "#ff7a5a", winding: "#8ae0ff", relay: "#ffe08a", twins: "#ff7ad0", boss: "#ff3a5a", mirror: "#c39bff", scales: "#8affa0", flame: "#ff9a3a", watch: "#d8f040", minute: "#fff0a8" };

// ---- the camera: a room is seen as a whole wherever the screen allows it, and only leans after the player
export function towerView(tw: Tower, w: number, h: number, px: number, py: number, ring: { x: number; y: number; r: number } | null) {
  const d = tw.dial, axis = (a: number, b: number, size: number, k: number, lean: number) => { const mid = (a + b) / 2, slack = (b - a - size) / 2; return mid + Math.max(-1, Math.min(1, k)) * (slack > lean ? slack : lean); };
  // A keeper's ring of fire is all that matters while it burns.
  if (ring) return { x: axis(ring.x - ring.r - 24, ring.x + ring.r + 24, w, (px - ring.x) / (ring.r * 0.8), 6), y: axis(ring.y - ring.r - 60, ring.y + ring.r + 44, h, (py - ring.y) / (ring.r * 0.8), 4) };
  if (tw.state === "clear" || tw.state === "landing") { // look up: that is where the stairs are, but never lose whoever climbs them
    const y = axis(d.cy - d.ry - 82, d.cy + d.ry + 58, h, ((py - d.cy) / d.ry) * 0.6 - 0.75, 4);
    return { x: axis(d.cx - d.rx - 16, d.cx + d.rx + 16, w, (px - d.cx) / (d.rx * 0.78), 6), y: Math.max(py + 74 - h / 2, Math.min(py - 80 + h / 2, y)) };
  }
  return { x: axis(d.cx - d.rx - 16, d.cx + d.rx + 16, w, (px - d.cx) / (d.rx * 0.78), 6), y: axis(d.cy - d.ry - 82, d.cy + d.ry + 58, h, (py - d.cy) / (d.ry * 0.74), 4) };
}

// ---- the works: they tick, they do not glide. While time runs back they race the other way.
let spin = 0, seen = 0;
function wind(tw: Tower, t: number) { const dt = Math.min(0.1, Math.max(0, t - seen)); seen = t; spin += tw.state === "rewind" ? -dt * 22 : dt; const s = spin * 2, i = Math.floor(s); return (i + Math.min(1, (s - i) * 4)) / 2; }
const born = new WeakMap<object, number>();
/** Seconds since this thing was first seen. */
const age = (o: object, t: number) => { let b = born.get(o); if (b === undefined || b > t) born.set(o, (b = t)); return t - b; };
export const put = (c: Ctx, img: HTMLCanvasElement, x: number, y: number) => c.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
/** A ring of hard pixels lying on the dial; k of it full. */
export function hoop(c: Ctx, x: number, y: number, r: number, col: string, k = 1, size = 2, gap = 0, turn = 0) {
  const n = Math.max(12, Math.round(r * 2.2)); c.fillStyle = col;
  for (let i = 0; i < n * k; i++) { if (gap && i % gap === 0) continue; const a = (i / n) * TAU - Math.PI / 2 + turn; c.fillRect(Math.round(x + Math.cos(a) * r) - (size >> 1), Math.round(y + (Math.sin(a) * r) / 1.3) - (size >> 1), size, size); }
}
export const pool = (c: Ctx, x: number, y: number, r: number, col: string) => { c.fillStyle = col; const ry = r / 1.3; for (let j = -Math.round(ry); j <= ry; j++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) * r); c.fillRect(x - w, y + j, w * 2, 1); } };

/** The big hand: blued steel with a brass heart, once round in a stroke. When it cuts, its edge glows. */
function bigHand(c: Ctx, cx: number, cy: number, a: number, rx: number, ry: number, hot: number, q: number) {
  const ux = Math.cos(a) * rx, uy = Math.sin(a) * ry, len = Math.hypot(ux, uy), dx = ux / len, dy = uy / len, nx = -dy, ny = dx, end = len * 0.93;
  const wide = (s: number) => (s < 0 ? 5 : s > 0.94 ? (1 - s) * 40 : 3.2 - s * 1.4 + (Math.abs(s - 0.7) < 0.04 ? 1 : 0)), moon = end * 0.7, R = 9;
  const steel = q === 2 ? ["#0a0a14", "#23222e", "#5c5a6c"] : ["#0a0a18", "#2c3a66", "#8aa8e8"];
  for (let pass = 0; pass < 3; pass++) {
    c.fillStyle = pass === 0 ? "#08060c" : pass === 1 ? (hot ? mix("#8a2a1a", "#ffb04a", hot * 0.6) : steel[1]) : hot ? "#ffe8b0" : steel[2];
    for (let p = -34; p <= end; p++) {
      const s = p / end; if (p > moon - R + 1 && p < moon + R - 1) continue;
      const w = wide(s) + (pass === 0 ? 1.4 : pass === 2 ? -99 : 0), x = cx + dx * p, y = cy + dy * p;
      if (pass === 2) { c.fillRect(Math.round(x - nx * wide(s) * 0.5 * Math.sign(nx + ny * 0.6 || 1)), Math.round(y - ny * wide(s) * 0.5 * Math.sign(nx + ny * 0.6 || 1)), 1, 1); continue; }
      const z = Math.max(1, Math.round(w)); c.fillRect(Math.round(x - z / 2), Math.round(y - z / 2), z, z);
    }
    for (let i = 0; i < 44; i++) { const b = (i / 44) * TAU, r = pass === 2 ? R - 0.5 : R, x = cx + dx * moon + Math.cos(b) * r, y = cy + dy * moon + Math.sin(b) * r, z = pass === 0 ? 5 : pass === 1 ? 3 : 1; if (pass === 2 && Math.sin(b) > -0.2) continue; c.fillRect(Math.round(x - z / 2), Math.round(y - z / 2), z, z); }
  }
  put(c, disk(`hub${q}`, 17, 13, 3, THEME[q].trim, (u, v, e, x, y) => tone(THEME[q].trim, e > 0.84 ? 0.28 : facing(u * 0.8, v * 0.8) + (e < 0.24 ? -0.35 : 0), x, y)), cx, cy - 1);
}

// ---- things on the dial
const IRON = ["#0a0c16", "#1c2030", "#333a4c", "#525c70", "#7c889c", "#c0cee0"], EMBER = ["#1a0608", "#4a1210", "#8a2a16", "#d85a24", "#ff9a4a", "#ffe0a8"], MOSS = ["#06180e", "#0e3a20", "#1c6a38", "#36a85a", "#6ae88a", "#d8ffd8"];
const iron = tones(...IRON), ember = tones(...EMBER), moss = tones(...MOSS);
/** A brass plate over a spring, a weight cut into it. */
const plateArt = (q: number, down: boolean) => disk(`plate${q}${down}`, 21, 16, down ? 1 : 5, THEME[q].trim, (u, v, e, x, y) => {
  const T = THEME[q].trim;
  if (e > 0.86) return tone(T, facing(u * 0.7, v * 0.7) + 0.06, x, y);
  if (e > 0.78) return tone(T, 0.06, x, y);
  const w = 0.2 + (v + 0.3) * 0.26, body = v > -0.2 && v < 0.42 && Math.abs(u) < w, eye = Math.abs(Math.hypot(u, (v + 0.34) * 0.9) - 0.15) < 0.055;
  if (body || eye) return tone(down ? moss : T, down ? 0.86 - v * 0.3 : 0.9 - v * 0.4, x, y);
  return tone(iron, 0.34 - e * 0.1 + (Math.abs(((Math.atan2(v, u) / TAU) * 16 + 16) % 1 - 0.5) < 0.06 && e > 0.55 ? 0.2 : 0) + (down ? -0.08 : 0), x, y);
});
/** The winder: a drum with a big wheel lying on it, four handles to push. */
const winder = (f: number, q: number) => lit(`wind${f}:${q}`, 58, 56, 29, 46, (g) => {
  const br = g.mat(ramp(["#c08a34", "#b07848", "#a88a50", "#d0a848"][q], "#1a0c08", "#fff0b0", 0.86, 0.6), 5), st = g.mat(ramp("#667084", "#080a16", "#e0ecff", 0.84, 0.6), 5), wood = g.mat(ramp("#9a5a34", "#1a0a0a", "#ffd8a0"), 1);
  g.begin(1); g.slab([[-15, 2], [15, 2], [13, -6], [-13, -6]], br, 1.6); g.begin(1.5); g.slab([[-11, -5], [11, -5], [10, -12], [-10, -12]], st, 1.4); for (let x = -8; x <= 8; x += 4) g.line(x, -11, x, -6, { tone: -0.3 });
  g.begin(2); g.limb(0, -10, 0, -26, 3.4, 2.8, st); g.begin(2.4); g.blob(0, -17, 4.6, 1.8, br);
  const a = (f / 6) * (Math.PI / 2), Y = -26;
  g.begin(3); for (let k = 0; k < 40; k++) { const b = (k / 40) * TAU; g.blob(Math.cos(b) * 17, Y + Math.sin(b) * 7.6, 1.7, 1.5, br); }
  for (let k = 0; k < 4; k++) { const b = a + (k / 4) * TAU, x = Math.cos(b), y = Math.sin(b); g.begin(3 + y); g.limb(0, Y, x * 17, Y + y * 7.6, 1.3, 1.3, st); g.begin(4 + y); g.limb(x * 19, Y + y * 8.6, x * 19, Y + y * 8.6 - 8, 1.8, 1.6, wood); g.blob(x * 19, Y + y * 8.6 - 9, 2.3, 2, br); }
  g.begin(5); g.blob(0, Y - 1, 4, 3, br);
});
/** A bell in its yoke; `s` swings it. */
const bellArt = (s: number, on: boolean, q: number) => lit(`bell${s}${on}${q}`, 44, 60, 22, 54, (g) => {
  const wood = g.mat(ramp("#7a4a30", "#140808", "#ffd0a0"), 1), br = g.mat(ramp(on ? "#e8b040" : ["#9a6a30", "#5a9080", "#8a8490", "#7a6ac0"][q], "#1a0a0c", "#fff4c0", 0.86, 0.66), 6), st = g.mat(ramp("#666e82", "#080a16", "#e0ecff"), 4);
  g.begin(1); for (const x of [-15, 15]) { g.limb(x, 0, x * 0.86, -40, 2.3, 1.9, wood); g.limb(x - 5, 1, x + 5, 1, 1.8, 1.8, wood); } g.begin(1.6); g.limb(-17, -41, 17, -41, 2.4, 2.4, wood); g.begin(2); g.blob(-13, -41, 2, 2, st); g.blob(13, -41, 2, 2, st);
  const a = s * 0.3, R = (x: number, y: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), -40 + x * Math.sin(a) + y * Math.cos(a)];
  const seg = (y0: number, y1: number, r0: number, r1: number) => { const [ax, ay] = R(0, y0), [bx, by] = R(0, y1); g.limb(ax, ay, bx, by, r0, r1, br); };
  g.begin(2.6); { const [x, y] = R(-s * 3, 25); g.blob(x, y, 2.6, 2.6, st); }
  g.begin(3); seg(3, 7, 2.4, 4.6); seg(7, 13, 6, 7.4); seg(13, 18, 7.4, 9); g.begin(3.6); { const [ax, ay] = R(-9.6, 20), [bx, by] = R(9.6, 20); g.limb(ax, ay, bx, by, 2, 2, br); }
  { const [ax, ay] = R(-7, 11), [bx, by] = R(7, 11); g.line(ax, ay, bx, by, { tone: -0.34 }); }
});
/** Columns: what the quarter is built of, with a lamp in the capital. */
const column = (q: number) => lit(`column${q}`, 44, 84, 22, 78, (g) => {
  const body = g.mat(ramp(["#8a5a3c", "#4e7a76", "#b8b0a4", "#3a3a86"][q], ["#160a0a", "#060f18", "#1c1822", "#08061c"][q], ["#ffd8a0", "#c8fff0", "#ffffff", "#c0b8ff"][q], 0.86, 0.5), q === 2 ? 2 : 3), br = g.mat(ramp(["#c89038", "#b07a48", "#c8a050", "#d8b050"][q], "#1a0c08", "#fff0b0", 0.86, 0.6), 5);
  g.begin(1); g.slab([[-17, 1], [17, 1], [17, -6], [-17, -6]], br, 1.6); g.begin(1.4); g.slab([[-14, -5], [14, -5], [14, -11], [-14, -11]], body, 1.4);
  g.begin(2); g.limb(0, -10, 0, -58, 10.4, 9, body); for (const x of [-6, -2, 2, 6]) g.line(x, -56, x * 1.08, -14, { tone: -0.2 }); for (const x of [-4, 0, 4]) g.line(x, -56, x * 1.08, -14, { tone: 0.1 });
  g.begin(3); for (const y of [-15, -36, -55]) { g.limb(-9.6, y, 9.6, y, 2, 2, br); g.line(-9, y + 2, 9, y + 2, { tone: -0.3 }); }
  g.begin(3.6); g.slab([[-15, -58], [15, -58], [17, -66], [-17, -66]], br, 1.8); for (let x = -13; x <= 13; x += 5) g.line(x, -64, x, -59, { tone: -0.3 });
  g.begin(4); g.blob(0, -70, 6, 5, br); g.begin(5); const gl = g.mat(ramp(["#ffb45a", "#7af0d0", "#ffe8b0", "#a98cff"][q])); g.blob(0, -71, 3.6, 3.4, gl); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 6) g.px(i, -71 + j, { em: ["#ffe0a0", "#c8fff0", "#fffbe8", "#dccaff"][q] });
});
/** A winding stair in brass; `n` of its steps have come down so far. */
const stairArt = (n: number, q: number) => lit(`stair${n}${q}`, 60, 92, 30, 80, (g) => {
  const br = g.mat(ramp(["#c08a34", "#a87446", "#c09a50", "#d0a848"][q], "#1a0c08", "#fff0b0", 0.86, 0.6), 5), st = g.mat(ramp(["#8a5a3a", "#4a7674", "#6a6474", "#4a4aa0"][q], "#0c0810", "#f4f0ff", 0.84, 0.5), 2);
  const steps = Array.from({ length: n }, (_, i) => ({ i, a: Math.PI * 0.62 - i * 0.62, y: -4 - i * 7.2 })).sort((p, r) => Math.sin(p.a) - Math.sin(r.a));
  for (const s of steps) if (Math.sin(s.a) < 0) step(s);
  g.begin(3); g.limb(0, 0, 0, -8 - n * 7, 2.6, 2.2, br); g.blob(0, -10 - n * 7, 3.6, 3.6, br);
  for (const s of steps) if (Math.sin(s.a) >= 0) step(s);
  function step(s: { i: number; a: number; y: number }) {
    const x = Math.cos(s.a), z = Math.sin(s.a), w = 0.34, p = (r: number, d: number): [number, number] => [Math.cos(s.a + d) * r, s.y + Math.sin(s.a + d) * r * 0.42];
    g.begin(3 + z * 2); g.slab([p(3, -w), p(22, -w), p(23, 0), p(22, w), p(3, w)], st, 1); g.begin(3.2 + z * 2); const [ax, ay] = p(22, -w), [bx, by] = p(22, w); g.limb(ax, ay + 2, bx, by + 2, 1.3, 1.3, br); g.begin(3.4 + z * 2); g.limb(x * 21, s.y + z * 9, x * 21, s.y + z * 9 - 13, 0.8, 0.8, br); g.blob(x * 21, s.y + z * 9 - 14, 1.5, 1.5, br);
  }
});
const plinth = (q: number) => lit(`plinth${q}`, 40, 40, 20, 34, (g) => {
  const st = g.mat(ramp(["#8a6a54", "#4e7a76", "#b0a89c", "#4a4a9c"][q], "#0c0a16", "#fff6e0", 0.84, 0.5), 1), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.6), 5), vel = g.mat(ramp("#7a2440", "#12040c", "#ff9ab0"));
  g.begin(1); g.slab([[-15, 1], [15, 1], [15, -4], [-15, -4]], st, 1.4); g.begin(1.6); g.slab([[-10, -3], [10, -3], [9, -17], [-9, -17]], st, 1.6); g.line(-5, -14, -5, -6, { tone: -0.2 }); g.line(5, -14, 5, -6, { tone: -0.2 });
  g.begin(2.4); g.slab([[-14, -16], [14, -16], [14, -21], [-14, -21]], br, 1.6); g.begin(3); g.blob(0, -22, 11, 3, vel);
});
/** The weight of the pendulum: a brass lens as broad as a door. */
const lens = () => pic("lens", 60, 60, (p) => { const T = THEME[0].trim, w = new Uint32Array(p.data.buffer); for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) { const u = (x - 29.5) / 27, v = (y - 29.5) / 27, e = Math.hypot(u, v); if (e > 1.07) continue; w[y * 60 + x] = e > 1 ? 0xff100a10 : tone(T, e > 0.9 ? 0.3 : e > 0.8 ? 0.9 - (u + v) * 0.2 : Math.abs(e - 0.52) < 0.03 ? 0.2 : facing(u * 0.85, v * 0.85) + Math.max(0, 1 - Math.abs(u + v + 0.62) * 7) * 0.3, x, y); } });

// ---- the pictures on the signs, 14x14
const GOALS: Partial<Record<string, (p: Pix) => void>> = {
  weights: (p) => { p.disc(7, 3, 3, "#ffcf6a"); p.disc(7, 3, 1, "#1a1020"); p.poly([[4, 5], [10, 5], [13, 13], [1, 13]], "#ffcf6a"); p.poly([[4, 5], [6, 5], [4, 13], [1, 13]], "#fff0b8"); p.hline(1, 13, 12, "#a86a20"); },
  swarm: (p) => { for (const [x, y] of [[3, 3], [10, 2], [6, 7], [11, 8], [2, 9], [7, 12]]) { p.disc(x, y, 2, "#ff7a5a"); p.set(x - 1, y - 1, "#ffe0c0"); p.set(x + 1, y, "#3a0a10"); } },
  winding: (p) => { p.disc(4, 4, 4, "#8ae0ff"); p.disc(4, 4, 1, "#101828"); p.disc(10, 4, 4, "#8ae0ff"); p.disc(10, 4, 1, "#101828"); p.rect(6, 6, 2, 8, "#d8f6ff"); p.rect(4, 11, 6, 2, "#5aa8d0"); },
  relay: (p) => { p.poly([[7, 1], [10, 4], [11, 10], [3, 10], [4, 4]], "#ffe08a"); p.rect(1, 10, 12, 2, "#c88a2a"); p.disc(7, 12, 1, "#fff6d8"); p.vline(5, 4, 5, "#fffbe0"); p.set(7, 0, "#c88a2a"); },
  twins: (p) => { for (const x of [3, 10]) { p.disc(x, 5, 3, "#ff7ad0"); p.rect(x - 2, 9, 5, 4, "#c83a98"); p.set(x - 1, 4, "#ffffff"); p.set(x + 1, 4, "#ffffff"); } p.hline(5, 7, 4, "#ffe0f4"); },
  mirror: (p) => { p.ellipse(7, 7, 5, 7, "#ffd25c"); p.ellipse(7, 7, 4, 6, "#2a1a5a"); p.poly([[5, 3], [9, 3], [5, 10]], "#c39bff"); p.set(5, 7, "#ffffff"); p.set(9, 7, "#ffffff"); p.hline(5, 10, 5, "#ff6a8a"); },
  hand: (p) => { p.line(2, 12, 11, 3, "#ff8a4a", 2); p.poly([[13, 0], [13, 6], [8, 1]], "#ffe0a0"); p.disc(3, 11, 2, "#c8d0e0"); },
  pendulum: (p) => { p.line(7, 0, 9, 7, "#c8d0e0"); p.disc(9, 9, 4, "#e8a83a"); p.disc(8, 8, 1, "#fff4c0"); p.hline(3, 0, 9, "#8a90a4"); },
  gears: (p) => { for (const [x, y, r] of [[5, 5, 4], [10, 10, 3]]) { p.disc(x, y, r, "#c8ccd8"); for (let i = 0; i < 8; i++) p.set(x + Math.round(Math.cos(i * 0.785) * (r + 1)), y + Math.round(Math.sin(i * 0.785) * (r + 1)), "#c8ccd8"); p.disc(x, y, 1, "#14101e"); } },
  cog: (p) => { p.disc(7, 7, 5, "#ffcf6a"); for (let i = 0; i < 8; i++) p.rect(7 + Math.round(Math.cos(i * 0.785) * 5.6) - 1, 7 + Math.round(Math.sin(i * 0.785) * 5.6) - 1, 2, 2, "#ffcf6a"); p.disc(7, 7, 2, "#2a1608"); p.set(4, 4, "#fff6c8"); p.set(5, 3, "#fff6c8"); },
};
export const towerIcon = (k: string): HTMLCanvasElement => (EXTRA_ICONS[k] ? pic(`tx:${k}`, 14, 14, EXTRA_ICONS[k]) : GOALS[k] ? pic(`tw:${k}`, 14, 14, GOALS[k]!) : icon(k === "pearl" ? "mat:cog" : k));

// ---------------------------------------------------------------- the floor
/** The wheels far off in the dark and those under the glass: size, teeth, spokes, where, how fast. */
const FAR = [[104, 40, 8, -1.06, -0.62, 1], [70, 28, 7, 1.02, -0.86, -1.4], [118, 45, 9, 1.12, 0.62, 0.8], [62, 24, 6, -1.08, 0.9, -1.6], [40, 16, 4, -0.62, 1.16, 2.4], [36, 15, 5, 0.52, -1.26, 2.7]], WORKS = [[72, 30, 6, -0.42, 0.12, 1], [45, 18, 6, 0.5, -0.24, -30 / 18], [31, 12, 4, 0.36, 0.58, 30 / 12]];
let wheels: Generator<void, void, void> | null = null, wheelsOf = -1;
function* wheelsAhead(q: number) { for (const [r, n, k] of [...WORKS, ...FAR]) yield* cogSteps(r, n, k, q, true); }
/** The picture of the room one stands in and of the next one (its size is known before the stairs are), then the wheels of its
 *  quarter: painted ahead for `ms` milliseconds a frame, so that no step through a door makes the clock stand still. True once all is ready. */
export function roomAhead(tw: Tower, ms: number): boolean {
  const t0 = performance.now(), left = () => ms - (performance.now() - t0);
  for (const n of [tw.floor, tw.floor + 1]) { const s = n === tw.floor ? { rx: tw.dial.rx, ry: tw.dial.ry } : roomSize(fixedGoal(n) ?? "swarm"), k = n === tw.floor ? 1 : TILE; if (!dialAhead(quarterOf(n), s.rx * k, s.ry * k, Math.max(0.2, left()))) return false; }
  const q = quarterOf(tw.floor + 1) === 3 ? 3 : 0; if (wheelsOf !== q) { wheelsOf = q; wheels = wheelsAhead(q); }
  while (wheels && left() > 0) if (wheels.next().done) wheels = null;
  return !wheels;
}
/** The depth behind the room, the works under the glass, the dial itself and everything that lies on it. */
/** `laid`: the floor lies there, from now on come the marks. */
export function towerGround(c: Ctx, X: Num, Y: Num, tw: Tower, run: Run, t: number, w: number, h: number, laid?: () => void) {
  const d = tw.dial, q = tw.quarter, p = dialPicture(q, d.rx, d.ry), cx = X(d.cx), cy = Y(d.cy), s = wind(tw, t), T = THEME[q];
  cogFrame(); c.fillStyle = DEEP[q]; c.fillRect(0, 0, w, h);
  // Far off in the dark the rest of the clock: it hangs back a little when the room moves.
  const fx = w / 2 + (cx - w / 2) * 0.55, fy = h / 2 + (cy - h / 2) * 0.55;
  c.globalAlpha = 0.6; for (const [r, n, k, dx, dy, v] of FAR) put(c, cog(r, n, k, s * v * STEPS * 0.8, q, true), fx + dx * d.rx, fy + dy * d.ry);
  c.globalAlpha = 1;
  const gx = d.rx * 0.45, gy = d.ry * 0.45; c.fillStyle = "#06040a"; c.fillRect(cx - gx, cy - gy, gx * 2, gy * 2);
  { // warm breath out of the works, once a second
    const b = 0.1 + 0.06 * Math.exp(-((s * 2) % 1) * 5); c.globalAlpha = b; c.fillStyle = T.glass; pool(c, cx, cy + 6, Math.round(gx * 0.8), T.glass); c.globalAlpha = 1;
  }
  for (const [r, n, k, dx, dy, v] of WORKS) put(c, cog(r, n, k, s * v * STEPS, q, true), cx + dx * gx, cy + dy * gy);
  c.drawImage(p.img, cx - p.cx, cy - p.cy); laid?.();

  // What the works leave of the floor.
  if (tw.works === "gears") { hoop(c, cx, cy, 0, "#000"); const n = 150; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.fillStyle = i % 3 ? "#0c0a12" : "#ffb45a"; c.fillRect(Math.round(cx + Math.cos(a) * d.rx * 0.56) - 1, Math.round(cy + Math.sin(a) * d.ry * 0.56) - 1, 3, 2); } }
  if (tw.works === "pendulum") for (let i = 0; i < 60; i++) { const z = tw.weight((i / 60) * 3.9); c.fillStyle = i % 2 ? "#ffb45a" : "#0c0a12"; c.globalAlpha = 0.7; c.fillRect(X(z.x) - 1, Y(z.y) - 1, 2, 2); }
  c.globalAlpha = 1;
  const live = tw.state === "stroke" || tw.state === "keeper", back = tw.state === "rewind", now = back ? tw.t * (1 - Math.min(1, tw.back / 0.95)) : live ? tw.t : 0, a = tw.hand(now), hot = (tw.works === "hand" || tw.has("sharp") || tw.turning) && live ? 0.7 + 0.3 * Math.sin(t * 12) : 0;
  if (tw.works === "hand" && live) for (let k = 1; k <= 9; k++) { // where it will be in a moment
    const b = a + k * 0.045, on = (t * 9 + 9 - k) % 9 < 3; c.globalAlpha = (1 - k / 10) * (on ? 0.6 : 0.3); c.fillStyle = "#ff8a3a";
    for (let f = 0.12; f < 0.92; f += 0.034) c.fillRect(Math.round(cx + Math.cos(b) * d.rx * f) - 1, Math.round(cy + Math.sin(b) * d.ry * f) - 1, 2, 2);
  }
  c.globalAlpha = 1; if (tw.turning) bigHand(c, cx, cy, a + Math.PI, d.rx, d.ry, hot, q); bigHand(c, cx, cy, a, d.rx, d.ry, hot, q); extraGround(c, X, Y, tw, run, t);

  for (const pl of tw.plates) {
    const x = X(pl.x), y = Y(pl.y), down = pl.k > 0.5; pool(c, x, y + 3, 24, "#00000066"); put(c, plateArt(q, down), x, y + (down ? 3 : 0));
    hoop(c, x, y + 2, 27, down ? "#8affa0" : "#ff9a4a", 1, 2, down ? 0 : 4, t * 0.5); if (down && tw.held > 0) hoop(c, x, y + 2, 31, "#fff6c8", tw.held / 0.9, 3);
  }
  for (const wh of tw.wheels) { const x = X(wh.x), y = Y(wh.y); pool(c, x, y, 24, "#00000070"); hoop(c, x, y, 27, "#241a2a", 1, 4); for (let i = 0; i < 8; i++) { const b = (i / 8) * TAU - Math.PI / 2, on = wh.p * 8 >= i + 1; c.fillStyle = "#0c0812"; c.fillRect(Math.round(x + Math.cos(b) * 27) - 3, Math.round(y + (Math.sin(b) * 27) / 1.3) - 3, 6, 6); c.fillStyle = on ? "#a8f0ff" : "#4a4458"; c.fillRect(Math.round(x + Math.cos(b) * 27) - 2, Math.round(y + (Math.sin(b) * 27) / 1.3) - 2, 4, 4); } hoop(c, x, y, 27, wh.p >= 1 ? "#8affa0" : "#8ae0ff", wh.p, 2); }
  for (const b of tw.bells) pool(c, X(b.x), Y(b.y), 21, "#00000070");
  const next = tw.bells.findIndex((b) => !b.rung); if (next >= 0 && tw.bells.length) hoop(c, X(tw.bells[next].x), Y(tw.bells[next].y), 24 + Math.sin(t * 6) * 2, "#ffe08a", 1, 2, 3, t);
  if (tw.goal === "twins" && live) { // a chain from one to the next: whoever falls first sets it on fire
    const pair = run.enemies.filter((e) => e.twin && !e.dead), burn = tw.breath < 0 ? 0 : tw.breath / 3;
    for (let i = 0; i < pair.length; i++) for (let j = i + 1; j < pair.length; j++) { const m = pair[i], o = pair[j], n = Math.floor(Math.hypot(m.x - o.x, m.y - o.y) / 9); for (let k = 1; k < n; k++) { const u = k / n; c.fillStyle = burn && Math.abs(u - 0.5) < burn / 2 ? "#ffd0a0" : k & 1 ? "#ff7ad0" : "#7a2a5a"; c.globalAlpha = 0.75; c.fillRect(X(m.x + (o.x - m.x) * u) - 1, Y(m.y + (o.y - m.y) * u) - 1, 3, 2); } }
    for (const m of pair) hoop(c, X(m.x), Y(m.y), m.r + 9, "#ff7ad0", 1, 2, 3, -t * 1.4); c.globalAlpha = 1;
  }
  for (const z of tw.works === "gears" && !back ? tw.gears() : []) { const g = cog(23, 12, 4, (z === z ? now : 0) * STEPS * 3, 0, false), x = X(z.x), y = Y(z.y); pool(c, x, y + 5, 25, "#00000080"); hoop(c, x, y, 26, "#ff8a3a", 1, 2, 3, t * 3); c.fillStyle = "#0c0810"; put(c, g, x, y); }
  if (tw.works === "pendulum" && !back) { const z = tw.weight(now); pool(c, X(z.x), Y(z.y) + 4, 26, "#00000090"); hoop(c, X(z.x), Y(z.y) + 4, 27, "#ff8a3a", 1, 2, 4, t * 2); }

  for (const st of tw.stairs) { const k = Math.min(1, age(st, t) * 1.6), x = X(st.x), y = Y(st.y); pool(c, x, y + 2, Math.round(26 * k), "#000000a0"); hoop(c, x, y + 2, 27 * k, GOAL_COL[st.goal], 1, 2, 3, t * 0.7); if (st.hold > 0) hoop(c, x, y + 2, 31, "#fffbe0", st.hold / 0.55, 3); }
  for (const pd of tw.pedestals) { const x = X(pd.x), y = Y(pd.y); pool(c, x, y + 1, 18, "#00000090"); hoop(c, x, y + 1, 21, pd.m.color, 1, 2, 4, t * 0.8); if (pd.hold > 0) hoop(c, x, y + 1, 25, "#ffffff", pd.hold / 0.9, 3); }
  for (const o of tw.offers) if (!o.sold) { hoop(c, X(o.x), Y(o.y), 17, run.caps >= o.cost ? "#ffd25c" : "#6a6070", 1, 1, 3, t * 0.6); if (o.hold > 0) hoop(c, X(o.x), Y(o.y), 20, "#fff4c0", o.hold / 0.8, 2); }
}

// ---------------------------------------------------------------- who you were
export type Cast = { atlas: SpeciesAtlas; foot: number; fps: { idle: number; run: number; dash: number; attack: number }; tint: (img: HTMLCanvasElement, col: string) => HTMLCanvasElement };
/** A former self: the figure itself, thin as breath, in the colour of its stroke, with a few of its rows out of place. */
function former(c: Ctx, x: number, y: number, s: Self, t: number, A: Cast, col: string, thin: number, run: Run) {
  const F = A.atlas.frames, set = s.dash ? F.dash : s.moving ? F.run : s.castT > 0 ? F.attack : F.idle, fps = s.dash ? A.fps.dash : s.moving ? A.fps.run : s.castT > 0 ? A.fps.attack : A.fps.idle, g = s.dash ? null : gazeOf(run, s.skills), side = g?.side ?? s.face, n = Math.floor((s.t + s.n * 0.13) * fps) % set.length, k = g && s.moving && side * s.face < 0 ? set.length - 1 - n : n, atks = HELD[run.classId] ?? [1, 2, 3]; // it looks at what it shoots at, as you do (game/gaze)
  const img = g?.own && POINTS[run.classId] ? A.atlas.aimed(s.moving ? k : -1, atks[Math.floor(t * 20) % atks.length], pitchOf(g.a)) : set[k], glow = A.tint(img, col), w = -img.width / 2;
  c.globalAlpha = 0.5 * thin; c.fillStyle = "#08060e"; c.fillRect(x - 7, y - 1, 14, 3); c.fillRect(x - 5, y - 2, 10, 5);
  c.save(); c.translate(x, y - A.foot); if (side < 0) c.scale(-1, 1);
  c.globalAlpha = 0.8 * thin; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(glow, w + i, j);
  c.globalAlpha = Math.min(1, thin * 1.15); c.drawImage(img, w, 0); c.globalAlpha = 0.34; c.drawImage(glow, w, 0);
  const band = Math.floor((t * 46 + s.n * 29) % (img.height + 30)); if (band < img.height - 3) { c.globalAlpha = 0.9; c.drawImage(glow, 0, band, img.width, 3, w + (s.n & 1 ? 3 : -3), band, img.width, 3); }
  c.restore(); c.globalAlpha = 1;
}
const steps = (c: Ctx, X: Num, Y: Num, s: Self, col: string, k = 1) => { // the last half second of the way, as fading marks
  for (let i = 1; i <= 7; i++) { const j = (s.i - i * 4) * 4; if (j < 0) break; c.globalAlpha = (1 - i / 8) * 0.6 * k; c.fillStyle = col; c.fillRect(X(s.rec[j + 1]) - 1, Y(s.rec[j + 2]) - 1, 3, 2); } c.globalAlpha = 1;
};
/** Standing things, sorted into the picture by their feet. */
export function towerObjects(list: List, c: Ctx, X: Num, Y: Num, tw: Tower, run: Run, t: number, on: On, A: Cast) {
  const q = tw.quarter, d = tw.dial, back = tw.state === "rewind";
  for (const p of d.posts) if (on(p.x, p.y, 90)) list(p.y - 2, () => { const s = column(q), hides = Math.abs(run.px - p.x) < 26 && run.py < p.y - 8 && run.py > p.y - 84; if (hides) c.globalAlpha = 0.5; c.drawImage(s.img, X(p.x) - s.ax, Y(p.y) - 2 - s.ay); c.globalAlpha = 1; });
  for (const s of tw.selves) { const col = s.turned > 0 ? "#ff3a5e" : s.held > 0 ? "#7a88a0" : selfColor(s.n), thin = tw.goal === "minute" ? 1 : s.held > 0 ? 0.45 : s.over ? 0.62 : 0.86; if (s.moving || s.dash) steps(c, X, Y, s, col); list(s.y, () => { if (s.turned > 0) hoop(c, X(s.x), Y(s.y), 13, "#ff4a6a", 1, 2, 3, -t * 3); former(c, X(s.x), Y(s.y), s, t, A, col, thin, run); }); }
  extraObjects(list, c, X, Y, tw, run, t, on);
  for (const s of tw.shades) { steps(c, X, Y, s, "#ff4a6a", 1.4); list(s.y, () => { hoop(c, X(s.x), Y(s.y), 13, "#ff4a6a", 1, 2, 3, -t * 3); former(c, X(s.x), Y(s.y), s, t, A, "#ff3a5e", 0.4, run); }); }
  for (const w of tw.wheels) if (on(w.x, w.y, 60)) list(w.y - 6, () => { const s = winder(((Math.floor(w.p * 96) % 6) + 6) % 6, q); c.drawImage(s.img, X(w.x) - s.ax, Y(w.y) - 4 - s.ay); });
  for (const b of tw.bells) if (on(b.x, b.y, 60)) list(b.y - 4, () => { const k = b.rung ? tw.t - b.t : 9, sw = k < 1.2 ? Math.round(Math.sin(k * 19) * (1 - k / 1.2) * 3) : 0, s = bellArt(sw, b.rung, q); c.drawImage(s.img, X(b.x) - s.ax, Y(b.y) - 4 - s.ay); });
  for (const s of tw.stairs) if (on(s.x, s.y, 90)) list(s.y - 6, () => { const n = Math.max(1, Math.min(9, Math.ceil(age(s, t) * 13))), m = stairArt(n, q); c.drawImage(m.img, X(s.x) - m.ax, Y(s.y) - m.ay); });
  for (const p of tw.pedestals) if (on(p.x, p.y, 60)) list(p.y - 2, () => { const s = plinth(q); c.drawImage(s.img, X(p.x) - s.ax, Y(p.y) - 2 - s.ay); });
  stalls(list, c, X, Y, tw.offers, t, on);
  if (tw.works === "pendulum" && !back) {
    const z = tw.weight(tw.state === "stroke" ? tw.t : 0), x = X(z.x), y = Y(z.y) - 20; // hangs a hand above the floor, from far above the picture
    list(z.y + 14, () => {
      const px = X(d.cx), py = Y(d.cy - d.ry * 1.9), n = Math.hypot(x - px, y - py);
      for (let pass = 0; pass < 3; pass++) { c.fillStyle = ["#0c0810", "#8a5a1d", "#ffe8a0"][pass]; for (let i = 0; i < n; i += 2) { const u = i / n; c.fillRect(Math.round(px + (x - px) * u) - (pass ? (pass > 1 ? 1 : 2) : 3), Math.round(py + (y - py) * u), pass ? (pass > 1 ? 1 : 4) : 6, 2); } }
      if (tw.state === "stroke") for (let k = 3; k > 0; k--) { const g = tw.weight(tw.t - k * 0.035); c.globalAlpha = 0.2; put(c, lens(), X(g.x), Y(g.y) - 20); }
      c.globalAlpha = 1; put(c, lens(), x, y);
    });
  }
}

// ---------------------------------------------------------------- light
export function towerLights(lights: L[], tw: Tower, run: Run, t: number) {
  const d = tw.dial, q = tw.quarter, live = tw.state === "stroke" || tw.state === "keeper", G = THEME[q].glass, at = (x: number, y: number, r: number, color: string, a: number, own = false) => lights.push({ x, y, r, color, a, own });
  at(d.cx, d.cy, d.ry * 0.9, G, 0.5 + 0.12 * Math.sin(t * 6.28)); at(d.cx, d.cy + d.ry * 0.6, d.ry * 1.1, "#ffe8c8", 0.4); at(d.cx - d.rx * 0.55, d.cy, d.ry, "#ffe8c8", 0.3); at(d.cx + d.rx * 0.55, d.cy, d.ry, "#ffe8c8", 0.3);
  if (live) { const a = tw.hand(), hot = tw.works === "hand"; at(d.cx + Math.cos(a) * d.rx * 0.96, d.cy + Math.sin(a) * d.ry * 0.96, 54, hot ? "#ff8a3a" : "#ffe0a0", 0.9); if (hot) for (const f of [0.35, 0.6, 0.82]) at(d.cx + Math.cos(a) * d.rx * f, d.cy + Math.sin(a) * d.ry * f, 40, "#ff7a2a", 0.7); }
  for (const p of d.posts) at(p.x, p.y - 72, 74, G, 0.7);
  for (const s of tw.selves) at(s.x, s.y - 14, 42, selfColor(s.n), 0.55, true);
  for (const s of tw.shades) at(s.x, s.y - 12, 46, "#ff3a5a", 0.8, true);
  for (const p of tw.plates) at(p.x, p.y, 54, p.on ? "#7aff9a" : "#ff9a4a", p.on ? 0.9 : 0.55);
  for (const w of tw.wheels) at(w.x, w.y - 12, 56, w.p >= 1 ? "#7aff9a" : "#8ae0ff", 0.55 + (w.by ? 0.3 : 0));
  const next = tw.bells.findIndex((b) => !b.rung); tw.bells.forEach((b, i) => { if (i === next) at(b.x, b.y - 24, 74, "#ffe08a", 0.9); else if (b.rung) at(b.x, b.y - 24, 44, "#ffb84a", 0.6); });
  for (const s of tw.stairs) at(s.x, s.y - 34, 84, GOAL_COL[s.goal], 0.8);
  for (const p of tw.pedestals) at(p.x, p.y - 26, 56 + Math.max(0, p.hold) * 40, p.m.color, 0.9);
  for (const o of tw.offers) if (!o.sold) at(o.x, o.y - 26, 50, "#ffd89a", 0.7);
  if (tw.works === "pendulum" && live) { const z = tw.weight(); at(z.x, z.y - 16, 60, "#ffc06a", 0.8); }
  if (tw.works === "gears" && live) for (const z of tw.gears()) at(z.x, z.y, 48, "#ff9a4a", 0.7);
  if (run.exfil) at(run.exfil.x, run.exfil.y - 30, 70, "#8affc0", 0.5);
  extraLights(lights, tw, run, t);
}

/** On top of the light: the minutes that have passed, the numbers over the bells, the signs over the stairs. */
export function towerGlow(c: Ctx, X: Num, Y: Num, tw: Tower, run: Run, t: number, on: On) {
  const d = tw.dial, q = tw.quarter, live = tw.state === "stroke" || tw.state === "keeper", back = tw.state === "rewind", gone = back ? (tw.t / tw.length) * (1 - Math.min(1, tw.back / 0.95)) : live ? tw.t / tw.length : 1, late = live && tw.length - tw.t < 3, beat = Math.floor(t * 8) & 1;
  for (let i = 0; i < 60; i++) {
    if (i / 60 > gone) break;
    const a = (tw.backwards ? -1 : 1) * (i / 60) * TAU - Math.PI / 2, x = X(d.cx + Math.cos(a) * d.rx * 0.9775), y = Y(d.cy + Math.sin(a) * d.ry * 0.9775), five = i % 5 === 0;
    c.fillStyle = back ? "#a8d8ff" : late ? (beat ? "#ff5a3a" : "#ffb070") : live ? ["#ffd070", "#b8ffe8", "#fff0c0", "#e0c8ff"][q] : "#8affa0"; const z = five ? 5 : 3; c.fillRect(x - (z >> 1), y - (z >> 1), z, z); if (five) { c.globalAlpha = 0.3; c.fillRect(x - 4, y - 1, 9, 3); c.fillRect(x - 1, y - 4, 3, 9); c.globalAlpha = 1; }
  }
  const count = (s: string, x: number, y: number, col: string, scale = 1) => { const w = textWidth(s, scale); ctxText(c, s, X(x) - (w >> 1) + scale, Y(y) + scale, "#0a0814", scale); ctxText(c, s, X(x) - (w >> 1), Y(y), col, scale); };
  for (const s of tw.selves) if (on(s.x, s.y, 10)) count(ROMAN[s.n] ?? "", s.x, s.y - 60, selfColor(s.n));
  extraGlow(c, X, Y, tw, run, t, on);
  const next = tw.bells.findIndex((b) => !b.rung);
  tw.bells.forEach((b, i) => {
    if (i === next) { const x = X(b.x), y = Y(b.y); c.globalCompositeOperation = "lighter"; for (let k = 0; k < 40; k++) { c.globalAlpha = (1 - k / 40) * 0.13; c.fillStyle = "#ffe08a"; const w = 13 + (k >> 2); c.fillRect(x - w, y - k * 3, w * 2, 3); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    count(`${i + 1}`, b.x, b.y - 66 + (i === next ? Math.round(Math.sin(t * 5) * 2) : 0), b.rung ? "#8a7a5a" : i === next ? "#fff0b0" : "#ffd48a", 2);
  });
  for (const w of tw.wheels) if (w.p < 1 && w.by > 1) count(`x${w.by}`, w.x, w.y - 56, "#a8f0ff");
  for (const e of run.enemies) if (e.twin && !e.dead && e.spawn <= 0 && on(e.x, e.y, 10)) { const y = Y(e.y) - Math.round(e.r * 2) - 20 + Math.round(Math.sin(t * 5) * 1.5); c.drawImage(towerIcon("twins"), X(e.x) - 7, y); }
  if (tw.goal === "twins" && tw.breath >= 0 && live) { const x = X(d.cx), y = Y(d.cy) - 34, k = 1 - tw.breath / 3; c.fillStyle = "#0a0814"; c.fillRect(x - 42, y - 1, 84, 7); c.fillStyle = beat ? "#ffffff" : "#ff7ad0"; c.fillRect(x - 40, y + 1, Math.round(80 * k), 3); }

  for (const s of tw.stairs) if (on(s.x, s.y, 80)) sign(c, X, Y, s, run, t);
  for (const p of tw.pedestals) {
    const near = Math.hypot(run.px - p.x, run.py - p.y) < 34, x = X(p.x), y = Y(p.y) - 38 + Math.round(Math.sin(t * 2.4 + p.x) * 2), k = Math.max(0, p.hold);
    c.globalCompositeOperation = "lighter"; for (let i = 0; i < 10; i++) { const u = (t * 0.8 + i * 0.1) % 1; c.globalAlpha = (1 - u) * 0.8; c.fillStyle = i % 3 ? p.m.color : "#ffffff"; c.fillRect(x + Math.round(Math.sin(i * 2.4 + t * 2) * (9 + k * 8)), Y(p.y) - 20 - Math.round(u * 30), 1, 2); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    put(c, gem(p.m.color, Math.floor(t * 10) % STEPS), x, y);
    tag(c, p.m.name.toUpperCase(), x, Y(p.y) + 12, near ? "#ffffff" : p.m.color);
  }
  const close = tw.pedestals.filter((p) => Math.hypot(run.px - p.x, run.py - p.y) < 40).sort((a, b) => Math.hypot(run.px - a.x, run.py - a.y) - Math.hypot(run.px - b.x, run.py - b.y))[0];
  if (close) tag(c, close.m.text.toUpperCase(), X(d.cx), Y(close.y) + 24, close.m.color); else if (tw.pedestals.length) tag(c, "TAKE ONE MOVEMENT", X(d.cx), Y(tw.pedestals[0].y) - 66, "#ffcf6a");
  prices(c, X, Y, tw.offers, run, on);
  if (run.exfil && run.phase !== "extracted" && on(run.exfil.x, run.exfil.y, 60)) tag(c, "LIFT DOWN: KEEP EVERYTHING", X(run.exfil.x), Y(run.exfil.y) - 96, "#5af0a0");
}
const gem = (col: string, s: number) => pic(`mv:${col}:${s}`, 26, 26, (p) => { const T = tones(...ramp(col, "#0c0814", "#ffffff", 0.84, 0.7)), w = new Uint32Array(p.data.buffer); for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const u = (x - 12.5) / 11, v = (y - 12.5) / 11, e = Math.hypot(u, v), a = (Math.atan2(v, u) / TAU) * 10 + s / STEPS + 20, tooth = Math.abs((a % 1) - 0.5) < 0.27; if (e > (tooth ? 1.08 : 0.86)) continue; if (e > (tooth ? 0.98 : 0.78) || (e > 0.22 && e < 0.32)) { w[y * 26 + x] = 0xff140c12; continue; } if (e < 0.22) { w[y * 26 + x] = 0xffffffff; continue; } w[y * 26 + x] = tone(T, facing(u * 0.7, v * 0.7) + (e > 0.6 ? 0.12 : -0.1), x, y); } });
function sign(c: Ctx, X: Num, Y: Num, s: Stair, run: Run, t: number) {
  const k = Math.min(1, age(s, t) * 1.8 - 0.8); if (k <= 0) return;
  const col = GOAL_COL[s.goal], what = [s.goal, s.reward !== "none" ? s.reward : "", s.works !== "none" ? s.works : ""].filter(Boolean), w = 8 + what.length * 20, x = X(s.x), py = Y(s.y) - 112 + Math.round(Math.sin(t * 2.2 + s.x) * 2 + (1 - k) * 12), px = x - (w >> 1);
  c.globalCompositeOperation = "lighter"; c.globalAlpha = (0.2 + 0.07 * Math.sin(t * 4)) * k; c.fillStyle = col; for (let i = 1; i < 4; i++) c.fillRect(px - i * 2, py - i * 2, w + i * 4, 24 + i * 4); c.globalCompositeOperation = "source-over"; c.globalAlpha = k;
  c.drawImage(plate(w, col), px, py);
  what.forEach((id, i) => { const img = towerIcon(id), mx = px + 14 + i * 20; c.drawImage(img, mx - (img.width >> 1), py + 12 - (img.height >> 1)); if (i) { c.fillStyle = mix(col, "#0c0a1c", 0.5); c.fillRect(mx - 10, py + 5, 1, 14); } });
  c.globalAlpha = 1;
  if (Math.hypot(run.px - s.x, run.py - s.y) > 96) return;
  tag(c, GOAL_NAME[s.goal], x, py + 28, col); if (s.reward !== "none") tag(c, TOWER_REWARD[s.reward].toUpperCase(), x, py + 37, REW_COL[s.reward] ?? "#ffcf6a"); if (s.works !== "none") tag(c, WORKS_NAME[s.works], x, py + 46, "#ff9a5a");
}

/** Over everything: time running back, and the clock hand that wipes a new room into the picture. */
export function towerFront(c: Ctx, w: number, h: number, X: Num, Y: Num, tw: Tower, t: number, calm: boolean) {
  const d = tw.dial;
  if (tw.state === "rewind") {
    const k = Math.min(1, tw.back / 0.95), on = Math.min(1, k * 8) * Math.min(1, (1 - k) * 6), hit = Math.max(0, 1 - tw.back / 0.16);
    c.globalCompositeOperation = "color"; c.globalAlpha = 0.72 * on; c.fillStyle = "#4a78c8"; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    if (!calm) for (let i = 0; i < 9; i++) { // the picture tears like an old tape
      const y = Math.floor((((t * (1.4 + (i % 4) * 0.5) + i * 0.137) % 1) + 1) % 1 * h), n = 2 + ((i * 7) % 9), dx = Math.round(Math.sin(t * 40 + i * 9) * 11 * on); if (dx) c.drawImage(c.canvas, 0, y, w, n, dx, y, w, n);
      c.globalAlpha = 0.25 * on; c.fillStyle = "#c8e8ff"; c.fillRect(0, y, w, 1); c.globalAlpha = 1;
    }
    // Every minute of the dial runs back into the twelve.
    const cx = X(d.cx), cy = Y(d.cy); c.fillStyle = "#e0f2ff";
    for (let i = 0; i < 90; i++) { const u = (k * 1.6 + i * 0.317) % 1, a = i * 2.399 - k * 7 + u * 1.2, r = (0.25 + 0.75 * ((i * 0.618) % 1)) * (1.1 - u * 0.5); c.globalAlpha = on * (1 - Math.abs(u - 0.5) * 1.6) * 0.8; const x = Math.round(cx + Math.cos(a) * d.rx * r), y = Math.round(cy + Math.sin(a) * d.ry * r), tx = -Math.sin(a) * 7, ty = Math.cos(a) * 5; for (let s = 0; s < 6; s++) c.fillRect(Math.round(x + tx * s * 0.5), Math.round(y + ty * s * 0.5), s < 2 ? 2 : 1, 1); }
    c.globalAlpha = on; const s = ROMAN[Math.min(STROKES, tw.stroke)], W = textWidth(s, 6); ctxText(c, s, cx - W / 2 + 3, cy - 12, "#0a1430", 6); ctxText(c, s, cx - W / 2, cy - 15, "#f0faff", 6);
    c.globalAlpha = hit * (calm ? 0.15 : 0.6); c.fillStyle = "#fff4d0"; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
  }
  const k = age(d, t) / 0.6;
  if (k < 1 && tw.floor + tw.solved > 0) {
    const cx = X(d.cx), cy = Y(d.cy), R = w + h, a = k * k * (3 - 2 * k) * TAU - Math.PI / 2;
    c.fillStyle = "#05040a"; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a, Math.PI * 1.5); c.closePath(); c.fill();
    c.fillStyle = "#ffcf6a"; for (let i = 0; i < R; i += 2) c.fillRect(Math.round(cx + Math.cos(a) * i) - 1, Math.round(cy + Math.sin(a) * i) - 1, 3, 3);
  }
}
/** Where the picture's own shining parts lie (windows, sky), for the renderer. */
export const towerShine = (tw: Tower, X: Num, Y: Num) => { const d = tw.dial, p = dialPicture(tw.quarter, d.rx, d.ry); return { img: p.glow, x: X(d.cx) - p.cx, y: Y(d.cy) - p.cy }; };
