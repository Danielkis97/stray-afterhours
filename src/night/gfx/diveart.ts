// How The Depths look beyond their walls (rules in game/dive): portcullises that slam and rise, the sign over each door
// that says what waits behind it, valves, flood water, the shaft down, the camp with its fire, stall and lift.
// Sprites on the lit painter (gfx/rig), moving water drawn per frame. Drawing only.
import { pixArc } from "./pixline";
import { mix, Pix } from "./pixel";
import { Rig, type Brush } from "./rig";
import { ctxText, textWidth } from "./font";
import { pickupSprite } from "./fx";
import { blaze, flame } from "./vfx";
import { dressed } from "./divedress";
import { atlasFrame, glowOf } from "./streetatlas";
import { BURROW_CD, PLUG_OPEN, PLUG_R, PLUG_WARN, VENT_BLOW, VENT_R, VENT_WARN, FIRE_HOLD, PACT_HOLD, REWARD_NAME, ROOM_NAME, SURGE_FLOW, SURGE_WARN, type Dive, type Offer, type Surge } from "../game/dive";
import type { Reward, Room } from "../world/depths";
import { TILE } from "../world/map";
import { CAR_RUN, CAR_TIME, KETTLE_R, TOWEL } from "../game/ai";
import type { Run } from "../game/run";
import { pen } from "./surface";
import { nookGlow, nookGround, nookLights, nookObjects } from "./nookart";

export const ramp = (c: string, dark = "#0c0a1c", light = "#fff1cc", d = 0.84, l = 0.52) => [mix(c, dark, d), mix(c, dark, d * 0.62), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];
const em = (c: string): Brush => ({ em: c });
type Spr = { img: HTMLCanvasElement; ax: number; ay: number };
type Num = (v: number) => number;
type List = (y: number, draw: () => void) => void;
type Ctx = CanvasRenderingContext2D;
type L = { x: number; y: number; r: number; color: string; a?: number };
const cache = new Map<string, Spr>();
export function lit(key: string, w: number, h: number, ax: number, ay: number, paint: (g: Rig) => void): Spr {
  const hit = cache.get(key);
  if (hit) return hit;
  const g = new Rig(w, h); g.ox = ax; g.oy = ay; g.ink = 0.16;
  paint(g);
  const p = g.render("#7a98ff", 0.42); p.outline("#0e0c18");
  const s = { img: p.canvas(), ax, ay };
  cache.set(key, s);
  return s;
}
const pics = new Map<string, HTMLCanvasElement>();
export function pic(key: string, w: number, h: number, paint: (p: Pix) => void) {
  let c = pics.get(key);
  if (!c) { const p = new Pix(w, h); paint(p); c = p.canvas(); pics.set(key, c); }
  return c;
}

const GATE_H = 34;
const portcullis = () => lit("gate", 70, 42, 35, 38, (g) => {
  const iron = g.mat(ramp("#6a7284", "#080a16", "#e0ecff", 0.84, 0.6), 5), rust = g.mat(ramp("#8a5434", "#180a0c", "#ffc890"), 2);
  for (let x = -29; x <= 29; x += 6) { g.begin(1); g.limb(x, -GATE_H, x, -1, 1.5, 1.5, iron); g.limb(x, -1, x, 2, 1.2, 0.3, iron); if ((x + 29) % 12 === 0) g.line(x, -12, x, -5, { mat: rust }); }
  g.begin(2); for (const y of [-28, -17, -6]) g.limb(-32, y, 32, y, 1.7, 1.7, iron);
  g.begin(2.6); for (const y of [-28, -17, -6]) for (let x = -29; x <= 29; x += 6) g.blob(x, y, 1.2, 1.2, (x + y) % 5 ? iron : rust);
});
const post = () => lit("post", 16, 52, 8, 48, (g) => {
  const st = g.mat(ramp("#7a7684", "#0e0c1a", "#f0ecff", 0.82, 0.5), 1), br = g.mat(ramp("#a8864a", "#1c1008", "#ffe8a8"), 4);
  g.begin(1); g.slab([[-5, 0], [5, 0], [5, -40], [-5, -40]], st, 1.6);
  for (const y of [-9, -19, -29]) g.line(-5, y, 5, y, { tone: -0.28 }); g.line(0, -9, 0, -1, { tone: -0.2 }); g.line(-1, -28, -1, -20, { tone: -0.2 });
  g.begin(2); g.slab([[-6, -40], [6, -40], [6, -45], [-6, -45]], st, 1.2); g.slab([[-6, 1], [6, 1], [6, -4], [-6, -4]], st, 1.2);
  g.begin(3); g.blob(0, -35, 2, 2, br);
});
const lampBulb = () => lit("bulb", 14, 14, 7, 7, (g) => {
  const iron = g.mat(ramp("#5a6070", "#080a14", "#d8e8ff"), 4), glass = g.mat(ramp("#fff0c0", "#8a5a2a"));
  g.begin(1); g.blob(0, 0, 3.4, 3.6, glass); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 6) g.px(i, j, em("#fff6d8"));
  g.begin(2); g.limb(-3, -4, 3, -4, 1, 1, iron); g.line(-3, -3, -3, 3, { mat: iron }); g.line(3, -3, 3, 3, { mat: iron }); g.line(0, -3, 0, 4, { mat: iron });
});
const wheel = (f: number) => lit(`wheel${f}`, 26, 34, 13, 30, (g) => {
  const pipe = g.mat(ramp("#56606e", "#080a16", "#d8e8ff"), 4), red = g.mat(ramp("#d8402e", "#2a0610", "#ffd0a0"), 5), a = (f / 4) * (Math.PI / 3);
  g.begin(1); g.limb(0, 0, 0, -14, 3, 2.6, pipe); g.limb(-6, 0, 6, 0, 2.2, 2.2, pipe); g.begin(1.4); g.blob(0, -9, 3.6, 1.4, pipe);
  g.begin(3); for (let k = 0; k < 24; k++) { const b = (k / 24) * Math.PI * 2; g.blob(Math.cos(b) * 7.4, -19 + Math.sin(b) * 6.6, 1.4, 1.4, red); }
  for (let k = 0; k < 3; k++) { const b = a + (k / 3) * Math.PI * 2; g.limb(0, -19, Math.cos(b) * 7, -19 + Math.sin(b) * 6.2, 1, 1, red); }
  g.begin(4); g.blob(0, -19, 2, 2, pipe);
});
const cage = (f: number) => lit(`cage${f}`, 60, 74, 30, 68, (g) => {
  const iron = g.mat(ramp("#6a7284", "#080a16", "#e0ecff", 0.84, 0.6), 5), wood = g.mat(ramp("#8a6848", "#180c0c", "#ffe0b0")), yel = g.mat(ramp("#d8a830", "#2a1408", "#fff4c0"), 2);
  g.begin(0.5); for (const x of [-20, -10, 0, 10, 20]) g.limb(x, -46, x, -6, 0.9, 0.9, iron);
  g.begin(1); g.slab([[-24, 0], [24, 0], [24, -5], [-24, -5]], wood, 1.4); for (let x = -18; x < 24; x += 7) g.line(x, -5, x, 0, { tone: -0.3 });
  g.begin(2); for (const x of [-23, 23]) g.limb(x, 0, x, -48, 2, 2, iron);
  g.begin(2.5); g.slab([[-26, -46], [26, -46], [26, -53], [-26, -53]], yel, 1.4); for (let x = -24; x < 26; x += 8) g.slab([[x, -46], [x + 4, -46], [x + 7, -53], [x + 3, -53]], iron, 0.5);
  g.begin(1.5); g.limb(-6, -53, 0, -61, 1.2, 1.2, iron); g.limb(6, -53, 0, -61, 1.2, 1.2, iron); g.limb(0, -61, 0, -68, 0.8, 0.8, iron);
  g.begin(4); g.blob(17, -49, 2.4, 2.4, iron); const on = f ? "#8affc0" : "#2a8a5a"; for (const [x, y] of [[17, -50], [16, -49], [17, -49], [18, -49], [17, -48]]) g.px(x, y, em(on));
  if (f) g.lights.push({ x: 17, y: -49, z: 8, c: "#5af0a0", p: 0.8, r: 26 });
});
const stall = () => lit("stall", 34, 30, 17, 26, (g) => {
  const wood = g.mat(ramp("#8a6040", "#160a0c", "#ffdca8")), cloth = g.mat(ramp("#7a3a4a", "#14060e", "#ffc0b0")), nail = g.mat(ramp("#c8ccd8", "#181c2a"), 4);
  g.begin(1); g.slab([[-13, 0], [13, 0], [13, -11], [-13, -11]], wood, 1.4); for (const y of [-4, -8]) g.line(-13, y, 13, y, { tone: -0.28 }); for (const x of [-11, 11]) for (const y of [-2, -6, -10]) g.px(x, y, { mat: nail });
  g.begin(2); g.slab([[-14, -10], [14, -10], [12, -16], [-12, -16]], cloth, 1.2); for (let x = -12; x <= 12; x += 4) g.line(x, -10, x, -8, { make: true, mat: cloth });
});
const soup = () => lit("soup", 22, 20, 11, 17, (g) => {
  const pot = g.mat(ramp("#59606e", "#080a14", "#e0ecff"), 5), br = g.mat(ramp("#e8903a", "#5a1c0a", "#ffe8a0"), 3);
  g.begin(1); g.blob(0, -6, 7.5, 6, pot); g.begin(2); g.blob(0, -10, 7, 2.2, pot); g.begin(2.4); g.blob(0, -10, 5.6, 1.5, br, 0, 0.3); g.px(-2, -10, em("#ffe08a")); g.px(2, -11, em("#8cf05a"));
});

// ---- the pictures on the signs, 14x14
const ICON: Record<string, [string, (p: Pix) => void]> = {
  skill: ["#5ad8ff", (p) => { p.poly([[7, 0], [13, 7], [10, 7], [10, 13], [4, 13], [4, 7], [1, 7]], "#5ad8ff"); p.poly([[7, 2], [10, 6], [7, 6]], "#e8fbff"); p.vline(5, 7, 6, "#bff0ff"); }],
  arcana: ["#c39bff", (p) => { p.rect(2, 0, 10, 14, "#ffe08a"); p.rect(3, 1, 8, 12, "#3a1a6a"); p.poly([[7, 2], [10, 7], [7, 12], [4, 7]], "#c39bff"); p.poly([[7, 4], [9, 7], [7, 10], [5, 7]], "#fff0ff"); }],
  elite: ["#ff5a4a", (p) => { p.disc(7, 6, 5, "#f0e8e0"); p.rect(4, 9, 6, 4, "#f0e8e0"); p.rect(4, 5, 2, 3, "#2a0a14"); p.rect(8, 5, 2, 3, "#2a0a14"); p.set(5, 6, "#ff3a3a"); p.set(8, 6, "#ff3a3a"); p.vline(6, 11, 2, "#6a4a50"); p.vline(8, 11, 2, "#6a4a50"); }],
  flood: ["#4ad8e8", (p) => { p.poly([[7, 0], [12, 9], [7, 14], [2, 9]], "#3ab0e0"); p.disc(7, 9, 4, "#3ab0e0"); p.disc(6, 9, 2, "#b0f4ff"); }],
  nest: ["#ffb84a", (p) => { p.ellipse(4, 9, 3, 4, "#e8b85a"); p.ellipse(10, 9, 3, 4, "#e8b85a"); p.ellipse(7, 5, 3, 4, "#ffdc8a"); p.set(6, 4, "#fff8e0"); p.set(7, 7, "#8a2a1a"); p.set(4, 10, "#8a2a1a"); p.set(10, 10, "#8a2a1a"); }],
  vault: ["#ffd25c", (p) => { p.disc(7, 5, 4, "#c8ccd8"); p.disc(7, 5, 2, "#1a1626"); p.rect(2, 6, 10, 8, "#ffd25c"); p.rect(6, 8, 2, 4, "#5a3a10"); p.hline(2, 6, 10, "#fff4c0"); }],
  altar: ["#c39bff", (p) => { p.rect(2, 11, 10, 3, "#8a84a0"); p.rect(3, 10, 8, 1, "#c8c2dc"); p.disc(7, 6, 4, "#8a84a0"); p.poly([[3, 1], [6, 4], [3, 6]], "#8a84a0"); p.poly([[11, 1], [8, 4], [11, 6]], "#8a84a0"); p.rect(4, 5, 2, 2, "#5affc8"); p.rect(8, 5, 2, 2, "#5affc8"); p.set(7, 8, "#3a3450"); }],
  dark: ["#8f9ad8", (p) => { p.disc(7, 7, 6, "#1c2248"); p.disc(7, 7, 5, "#0a0c1e"); p.rect(3, 6, 3, 2, "#ffe05a"); p.rect(8, 6, 3, 2, "#ffe05a"); p.set(4, 6, "#ffffff"); p.set(9, 6, "#ffffff"); p.set(5, 7, "#c8601a"); p.set(8, 7, "#c8601a"); }],
  boss: ["#ff3a5a", (p) => { p.poly([[1, 4], [4, 7], [7, 1], [10, 7], [13, 4], [12, 12], [2, 12]], "#ffd25c"); p.rect(2, 11, 10, 2, "#c8801a"); p.disc(7, 9, 1, "#ff3a5a"); p.set(1, 3, "#ffffff"); p.set(7, 0, "#ffffff"); p.set(13, 3, "#ffffff"); }],
};
export const REW_COL: Record<Reward, string> = { none: "#c8c4b8", skill: "#5ad8ff", arcana: "#c39bff", gear: "#ffb84a", pearl: "#a8f0e0", caps: "#ffd25c", heal: "#ff8a9a" };
export function icon(what: string): HTMLCanvasElement {
  if (ICON[what]) return pic(`i:${what}`, 14, 14, (p) => { ICON[what][1](p); });
  return pickupSprite(what === "gear" ? "chest" : what === "pearl" ? "mat:pearl" : what);
}
export const plate = (w: number, col: string) => pic(`p:${w}:${col}`, w, 24, (p) => {
  p.rect(1, 0, w - 2, 24, "#0c0a16"); p.rect(0, 1, w, 22, "#0c0a16"); p.rect(2, 1, w - 4, 22, col); p.rect(1, 2, w - 2, 20, col); p.rect(2, 2, w - 4, 20, mix(col, "#0c0a1c", 0.82)); p.hline(3, 2, w - 6, mix(col, "#ffffff", 0.5)); p.hline(3, 21, w - 6, mix(col, "#0c0a1c", 0.5));
});
/** The danger the room itself brings, next to its reward. A plain ambush needs no warning. */
const danger = (r: Room) => (r.kind === "fight" || r.kind === "camp" ? null : r.kind);
const gx = (g: { x: number; w: number }) => (g.x + g.w / 2) * TILE;

// ---- water
// What comes down the channel has the colour of its floor; on the Lost Line it is a train and this is the light it throws ahead.
type Tide = { body: string; streak: string; glint: string; warn: string; line: string; crest: string; edge: string; light: string };
const tide = (body: string, streak: string, glint: string, warn: string, line: string, crest: string, edge: string, light: string): Tide => ({ body, streak, glint, warn, line, crest, edge, light });
const TIDES = [
  tide("#1f7f8e", "#4ab8c8", "#7ae6f0", "#3ac8e8", "#8af4ff", "#e8feff", "#c8fbff", "#4ae0ff"), tide("#6a4a20", "#a87a34", "#dcae5c", "#e89a3a", "#ffd08a", "#fff0cc", "#f0d8a0", "#ffb04a"),
  tide("#1c4a9a", "#3a82dc", "#7ac0ff", "#3a8aff", "#8ac8ff", "#f0f8ff", "#c8e4ff", "#4a9aff"), tide("#127a5e", "#34b88a", "#7af0c0", "#2ae0a0", "#8affd8", "#f0fff8", "#c8ffe8", "#4affc0"),
  tide("#4a3a2a", "#8a6a4a", "#ffd88a", "#ffb02a", "#ffe08a", "#fff6d8", "#ffd88a", "#ffd07a"),
];
const abgr = (h: string, a: number) => ((a << 24) | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16)) >>> 0;
export const waterTile = (f: number, q: number) => pic(`w${q}-${f}`, 32, 32, (p) => {
  const T0 = TIDES[q]; p.rect(0, 0, 32, 32, `${T0.body}d8`);
  for (let k = 0; k < 9; k++) { const y = (k * 11 + 3) % 32, x = (k * 17 + f * 4) % 32, w = 5 + (k * 5) % 9; for (let i = 0; i < w; i++) p.data[y * 32 + ((x + i) % 32)] = i < 2 || i > w - 3 ? abgr(T0.streak, 0xd8) : abgr(T0.glint, 0xf0); }
  for (let k = 0; k < 5; k++) { const y = (k * 13 + 8) % 32, x = (k * 23 + f * 8) % 32; for (let i = 0; i < 4; i++) p.data[y * 32 + ((x + i) % 32)] = 0xffffffe8; }
});
export function waterWall(c: Ctx, X: Num, Y: Num, s: Surge, t: number, floor: number) {
  const Q = TIDES[floor]; const x = X(s.x), y = Y(s.y), chev = (k: number) => {
    // Chevrons run the way the water will come.
    const n = Math.ceil((s.dx ? s.w : s.h) / 26);
    for (let i = 0; i < n; i++) {
      const on = ((i / 3 - t * 2.4) % 1 + 1) % 1; c.globalAlpha = k * (0.25 + 0.6 * on);
      const q = (i + 0.5) * 26, d = s.dx || s.dy, m = d > 0 ? q : (s.dx ? s.w : s.h) - q;
      c.fillStyle = Q.line;
      for (let j = -7; j <= 7; j++) { const back = Math.abs(j) * -d; if (s.dx) c.fillRect(x + m + back, y + s.h / 2 + j * 2, 4, 2); else c.fillRect(x + s.w / 2 + j * 2, y + m + back, 2, 4); }
    }
  };
  if (s.t < 0) {
    const k = 1 + s.t / SURGE_WARN;
    c.globalAlpha = 0.16 + 0.12 * Math.sin(t * 16); c.fillStyle = Q.warn; c.fillRect(x, y, s.w, s.h);
    c.globalAlpha = 0.9; c.fillStyle = Q.line; if (s.dx) { c.fillRect(x, y, s.w, 1); c.fillRect(x, y + s.h - 1, s.w, 1); } else { c.fillRect(x, y, 1, s.h); c.fillRect(x + s.w - 1, y, 1, s.h); }
    chev(0.5 + k * 0.5); c.globalAlpha = 1;
    return;
  }
  if (floor === 4 || s.mine) { slipstream(c, x, y, s, t); return; }
  const len = s.dx ? s.w : s.h, f = Math.min(1, s.t / 0.55) * len, end = Math.max(0, (s.t - (SURGE_FLOW - 0.45)) / 0.45) * len, d = s.dx || s.dy;
  const a0 = d > 0 ? end : len - f, a1 = d > 0 ? f : len - end;
  if (a1 - a0 < 2) return;
  c.save(); c.beginPath(); if (s.dx) c.rect(x + a0, y, a1 - a0, s.h); else c.rect(x, y + a0, s.w, a1 - a0); c.clip();
  const img = waterTile(Math.floor(t * 12) % 4, floor), off = Math.round(t * 340 * d);
  c.globalAlpha = 0.92;
  for (let j = -32; j < s.h + 32; j += 32) for (let i = -32; i < s.w + 32; i += 32) c.drawImage(img, x + i + (s.dx ? ((off % 32) + 32) % 32 : 0), y + j + (s.dy ? ((off % 32) + 32) % 32 : 0));
  // Torn foam along both banks.
  c.globalAlpha = 1;
  const side = s.dx ? s.w : s.h, wide = s.dx ? s.h : s.w;
  for (let i = 0; i < side; i += 3) {
    const h1 = 2 + Math.round(2 + 2 * Math.sin(i * 0.21 - t * 22 * d) + Math.sin(i * 0.67 + t * 13)), h2 = 2 + Math.round(2 + 2 * Math.sin(i * 0.19 - t * 19 * d + 2) + Math.sin(i * 0.53 - t * 15));
    c.fillStyle = Q.edge; if (s.dx) { c.fillRect(x + i, y, 3, h1); c.fillRect(x + i, y + wide - h2, 3, h2); } else { c.fillRect(x, y + i, h1, 3); c.fillRect(x + wide - h2, y + i, h2, 3); }
  }
  // The crest.
  const head = d > 0 ? a1 : a0;
  if (s.t < 0.75) for (let i = 0; i < wide; i += 2) {
    const w = 9 + Math.round(5 * Math.sin(i * 0.4 + t * 20) + 4 * Math.sin(i * 0.93 - t * 31)), q = d > 0 ? head - w : head;
    c.fillStyle = i % 6 ? Q.crest : Q.line; if (s.dx) c.fillRect(x + q, y + i, w, 2); else c.fillRect(x + i, y + q, 2, w);
  }
  c.restore(); c.globalAlpha = 1;
}

// The train of the Lost Line fills its channel the way the water does: its nose is the front of the wave, its last car the end.
const CAR = 126, RUN = 0.55;
/** Everything beside the train that is not the train: torn air, dust and the sparks off the rails. */
function slipstream(c: Ctx, x: number, y: number, s: Surge, t: number) {
  const len = s.dx ? s.w : s.h, wide = s.dx ? s.h : s.w, d = s.dx || s.dy, head = Math.min(len, (s.t / RUN) * len), fade = Math.min(1, (SURGE_FLOW - s.t) / 0.4);
  const bar = (a: number, b: number, w: number, h: number) => { const q = d > 0 ? a : len - a - w; if (s.dx) c.fillRect(x + Math.round(q), y + b, w, h); else c.fillRect(x + b, y + Math.round(q), h, w); };
  c.globalAlpha = 0.34 * fade; c.fillStyle = "#1a1420"; bar(0, 0, head, wide);
  for (let i = 0; i < 46; i++) {
    const lane = Math.floor((Math.sin(i * 91.7) * 0.5 + 0.5) * wide), v = 900 + (i % 5) * 160, L = 26 + (i % 7) * 12, a = (t * v + i * 137) % (len + L) - L;
    if (a + L > head || a < 0) continue;
    c.globalAlpha = (0.25 + (i % 4) * 0.14) * fade; c.fillStyle = i % 5 ? "#d8c8b0" : "#ffd88a"; bar(a, lane, L, i % 3 ? 1 : 2);
  }
  for (let i = 0; i < 60; i++) { // sparks fly out from both rails
    const q = (t * 2.6 + i * 0.173) % 1, a = ((i * 61) % len) + q * 70, side = i & 1 ? 1 : -1, b = wide / 2 + side * (26 + q * 34);
    if (a > head) continue;
    c.globalAlpha = (1 - q) * fade; c.fillStyle = q < 0.3 ? "#fff8dc" : q < 0.65 ? "#ffc04a" : "#ff6a2a"; bar(a, b - q * (1 - q) * 14, q < 0.4 ? 5 : 3, 2);
  }
  c.globalAlpha = 1;
}
const turned = new Map<number, HTMLCanvasElement>();
function mirror(v: number, img: HTMLCanvasElement) {
  let m = turned.get(v); if (m) return m;
  m = document.createElement("canvas"); m.width = img.width; m.height = img.height; const e = pen(m); e.translate(img.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); turned.set(v, m); return m;
}
function train(list: List, c: Ctx, X: Num, Y: Num, s: Surge) {
  if (s.t < 0) return;
  const len = s.dx ? s.w : s.h, d = s.dx || s.dy, n = Math.floor(((SURGE_FLOW - RUN) / RUN) * len / CAR), jolt = (i: number) => Math.round(Math.sin(s.t * 38 + i * 2.1) * 0.8);
  for (let i = 0; i < n; i++) {
    const a = (s.t / RUN) * len - CAR / 2 - i * CAR;
    if (a < -CAR || a > len + CAR) continue;
    const m = d > 0 ? a : len - a, cx = s.dx ? s.x + m : s.x + s.w / 2, cy = s.dx ? s.y + s.h / 2 : s.y + m;
    const v = s.dx ? (i ? 0 : 1) : s.dy > 0 ? (i ? 2 : 3) : i === n - 1 ? 4 : 2, f = atlasFrame("metro", v);
    if (!f) continue;
    const flip = s.dx < 0 && v === 1, g = glowOf(f.img), px = X(cx) - f.ax, py = Y(cy) - f.ay + jolt(i);
    list(s.dx ? cy + 30 : cy + 62, () => {
      c.save(); c.beginPath(); if (s.dx) c.rect(X(s.x), Y(s.y) - 80, s.w, s.h + 160); else c.rect(X(s.x) - 20, Y(s.y) - 14, s.w + 40, s.h + 16); c.clip();
      c.drawImage(flip ? mirror(v, f.img) : f.img, px, py);
      if (g) { c.globalCompositeOperation = "lighter"; c.drawImage(flip ? mirror(v + 10, g) : g, px, py); }
      c.restore();
    });
  }
}

/** Burrows, vents and the plughole, flat on the floor with what they are about to do drawn round them. */
function toyGround(c: Ctx, X: Num, Y: Num, dive: Dive, t: number) {
  const disc = (x: number, y: number, r: number) => { for (let j = -Math.round(r * 0.78); j <= r * 0.78; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j / 0.78) ** 2))); c.fillRect(x - w, y + j, w * 2, 1); } };
  for (const q of dive.toys) {
    const x = X(q.x), y = Y(q.y), f = atlasFrame(`t_${q.kind}`, 0), g = f && glowOf(f.img);
    if (q.kind === "vent" && q.hot <= 0 && q.t < VENT_WARN) { // the plate glows up and the scald grows to its full reach
      const k = 1 - q.t / VENT_WARN; c.globalAlpha = 0.16 + 0.16 * k; c.fillStyle = "#ff6a2a"; disc(x, y, VENT_R); c.globalAlpha = 0.3 + 0.2 * k; disc(x, y, VENT_R * k);
      c.globalAlpha = 1; c.fillStyle = Math.floor(t * 14) & 1 ? "#ffd8a0" : "#ff8a4a"; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; c.fillRect(x + Math.round(Math.cos(a) * VENT_R) - 1, y + Math.round(Math.sin(a) * VENT_R * 0.78) - 1, 2, 2); }
    }
    const pull = q.kind === "plug" ? (q.hot > 0 ? Math.min(1, (PLUG_OPEN - q.hot) * 4, q.hot * 3) : q.t < PLUG_WARN ? 0.3 * (1 - q.t / PLUG_WARN) : 0) : 0;
    if (pull > 0) { // water runs round and down in five arms
      c.globalAlpha = 0.2 * pull; c.fillStyle = "#0a4a48"; disc(x, y, PLUG_R * 0.82); c.globalAlpha = 0.28 * pull; disc(x, y, PLUG_R * 0.5);
      for (let arm = 0; arm < 6; arm++) for (let i = 0; i < 74; i++) {
        const u = i / 74, r = 16 + u * PLUG_R * 0.86, a = arm * 1.047 + u * 3.1 - t * 6.2, foam = Math.sin(i * 1.7 + arm * 2 + t * 9), w = Math.round((9 - u * 5) * (0.7 + 0.3 * foam) * pull) + 2;
        const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * 0.78);
        c.globalAlpha = pull * (1 - u * 0.7) * 0.85; c.fillStyle = "#16907c"; c.fillRect(px - w, py - 2, w * 2, 5); c.fillStyle = "#4ae8c8"; c.fillRect(px - w + 1, py - 1, w * 2 - 2, 2);
        if (foam > 0.1) { c.globalAlpha = pull * (1 - u * 0.6); c.fillStyle = "#f0fff8"; c.fillRect(px - (w >> 1), py - 1, w, 1); }
      }
    }
    c.globalAlpha = 1;
    if (f) { c.drawImage(f.img, x - f.ax, y - f.ay); if (g && (q.kind !== "burrow" || q.hot <= 0)) { c.globalCompositeOperation = "lighter"; c.globalAlpha = q.kind === "vent" ? (q.hot > 0 ? 1 : q.t < VENT_WARN ? 0.5 + 0.5 * Math.sin(t * 30) : 0.45) : 1; c.drawImage(g, x - f.ax, y - f.ay); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; } }
    if (q.kind === "burrow" && dive.state === "fight") { const ready = q.hot <= 0, n = ready ? 24 : Math.round(24 * (1 - q.hot / BURROW_CD)); c.fillStyle = ready ? "#ffd08a" : "#8a7a64"; for (let i = 0; i < n; i++) { const a = (i / 24) * Math.PI * 2 + (ready ? t * 0.8 : -Math.PI / 2), r = ready ? 23 + Math.sin(t * 4) : 23; if (ready && i % 3 === 2) continue; c.fillRect(x + Math.round(Math.cos(a) * r) - 1, y + Math.round(Math.sin(a) * r * 0.76) - 1, 2, 2); } }
    if (pull > 0) { c.fillStyle = "#010606"; disc(x, y, 7 + pull * 3 + Math.sin(t * 20)); }
  }
}
/** A column of scalding steam, standing up from the plate. */
function steam(list: List, c: Ctx, X: Num, Y: Num, dive: Dive, t: number) {
  for (const q of dive.toys) if (q.kind === "vent" && (q.hot > 0 || q.t < VENT_WARN)) list(q.y + 8, () => {
    const x = X(q.x), y = Y(q.y), on = q.hot > 0, k = on ? Math.min(1, (VENT_BLOW - q.hot) * 9, q.hot * 5) : 0.12, n = on ? 64 : 8;
    const blob = (bx: number, by: number, r: number) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); c.fillRect(Math.round(bx) - w, Math.round(by) + j, w * 2 + 1, 1); } };
    for (let i = 0; i < n; i++) {
      const u = (t * (2.1 + (i % 4) * 0.3) + i * 0.217) % 1, a = i * 2.4, sp = (on ? 20 + u * 26 : 6 + u * 20) * (0.3 + (i % 5) * 0.17), r = Math.round((on ? 5 + u * 12 : 2 + u * 4));
      c.globalAlpha = (1 - u) * (on ? 0.62 : 0.5) * Math.min(1, k * 3); c.fillStyle = u < 0.16 ? "#ffd8a0" : i % 4 === 0 ? "#a8bccc" : i % 3 === 0 ? "#d8e8f4" : "#ffffff"; blob(x + Math.cos(a) * sp, y - u * (on ? 108 : 34) * (0.6 + (i % 3) * 0.25) + Math.sin(a) * sp * 0.4, r);
    }
    c.globalAlpha = 1;
  });
}

/** Flat things: water, the shaft, the rings of the stall and the valves. */
export function diveGround(c: Ctx, X: Num, Y: Num, dive: Dive, run: Run, t: number) {
  nookGround(c, X, Y, dive, run, t, (x, y, m) => X(x) > -m && X(x) < c.canvas.width + m && Y(y) > -m && Y(y) < c.canvas.height + m);
  if (dive.surge) waterWall(c, X, Y, dive.surge, t, dive.surge.mine ? 4 : dive.floor % 5);
  if (dive.toys.length) toyGround(c, X, Y, dive, t);
  // Cracked wall in front of a walled-off cell: loose bricks, a zigzag of cracks with light behind it, falling dust.
  for (const s of dive.secrets) {
    if (s.open || s.room !== dive.cur.id) continue;
    const x = X(s.gx * TILE), y = Y(s.gy * TILE), inner = s.side < 0 ? x + 16 : x; // the edge that faces the room
    for (let j = 0; j < 48; j += 4) {
      const n = Math.sin(j * 12.9 + s.gy) * 43758.5, h = n - Math.floor(n), w = 7 + Math.round(h * 4), o = s.side < 0 ? inner - w : inner;
      c.fillStyle = h > 0.6 ? "#8a5a48" : h > 0.3 ? "#6e4838" : "#7c7078"; c.fillRect(o, y + j, w, 3);
      c.fillStyle = "#1a1016"; c.fillRect(o, y + j + 3, w, 1); c.fillRect(o + 2 + Math.floor(h * 5), y + j, 1, 3);
    }
    const glow = 0.55 + Math.sin(t * 2.2 + s.gy) * 0.25;
    for (let j = 6; j < 43; j++) { const z = Math.round(Math.sin(j * 0.9) * 1.6 + Math.sin(j * 0.31 + s.gx) * 2.4), cx = s.side < 0 ? inner - 5 + z : inner + 4 + z; c.fillStyle = "#0a060a"; c.fillRect(cx - 1, y + j, 3, 1); if (j % 5) { c.globalAlpha = glow; c.fillStyle = "#ffdf9a"; c.fillRect(cx, y + j, 1, 1); c.globalAlpha = 1; } }
    for (let i = 0; i < 4; i++) { const q = (t * 0.45 + i * 0.27) % 1; c.globalAlpha = (1 - q) * 0.7; c.fillStyle = "#b8a898"; c.fillRect(inner - s.side * (2 + i * 2), y + 10 + i * 7 + Math.round(q * q * 18), 1, 1); }
    c.globalAlpha = 1;
  }
  const ring = (x: number, y: number, r: number, col: string, k: number) => {
    c.globalAlpha = 0.55; pixArc(c, X(x), Y(y), r, r / 1.3, 1, col, 0, Math.PI * 2, [3, 3], -t * 8);
    if (k > 0) { c.globalAlpha = 1; pixArc(c, X(x), Y(y), r, r / 1.3, 3, col, -Math.PI / 2, -Math.PI / 2 + Math.min(1, k) * Math.PI * 2); }
    c.globalAlpha = 1; c.lineWidth = 1;
  };
  if (dive.state === "fight" && dive.cur.channel) for (const v of dive.cur.valves) if (dive.valveCd <= 0 && !dive.surge) ring(v.x, v.y, 15, "#ff8a5a", Math.hypot(run.px - v.x, (run.py - v.y) * 1.3) < 15 ? dive.valveHold / 0.45 : 0);
  for (const o of dive.offers) if (!o.sold) ring(o.x, o.y, 17, run.caps >= o.cost ? "#ffd25c" : "#6a6070", o.hold / 0.8);
  for (const f of dive.fires) if (!f.lit && dive.state === "fight") ring(f.x, f.y, 24, "#ffb03a", f.hold / FIRE_HOLD);
  for (const f of dive.fires) if (f.lit) { c.globalAlpha = 0.35; pixArc(c, X(f.x), Y(f.y), 56 + Math.sin(t * 5) * 1.5, 43 + Math.sin(t * 5), 1, "#ff8a3a"); c.globalAlpha = 1; }
  // The idol's bargains: a rune circle for each, its gift burning above it.
  for (const s of dive.stones) {
    const x = X(s.x), y = Y(s.y), k = s.hold / PACT_HOLD;
    c.fillStyle = "#17132a"; for (let j = -15; j <= 15; j++) { const q = Math.round(Math.sqrt(225 - j * j) * 1.32); c.fillRect(x - q, y + j, q * 2, 1); }
    c.fillStyle = mix(s.pact.color, "#17132a", 0.72); for (let j = -12; j <= 12; j++) { const q = Math.round(Math.sqrt(144 - j * j) * 1.32); c.fillRect(x - q, y + j, q * 2, 1); }
    c.fillStyle = s.pact.color; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + t * (0.25 + k * 3); c.fillRect(x + Math.round(Math.cos(a) * 17.5) - 1, y + Math.round(Math.sin(a) * 13) - 1, i % 3 ? 2 : 3, i % 3 ? 2 : 3); }
    ring(s.x, s.y, 21, s.pact.color, k);
  }
  if (dive.shaft) {
    const s = dive.shaft, k = s.k, x = X(s.x), y = Y(s.y), R = Math.round(26 * k);
    for (let j = -R; j <= R; j++) {
      const q = Math.floor(Math.sqrt(R * R - j * j)), yy = y + Math.round(j * 0.62);
      c.fillStyle = "#2a2632"; c.fillRect(x - q - 3, yy, q * 2 + 6, 1);
      c.fillStyle = "#7a7484"; if (j < 0) c.fillRect(x - q - 3, yy, 3, 1); 
      c.fillStyle = j < -R * 0.45 ? "#3a3442" : j < -R * 0.1 ? "#1c1826" : "#06040c"; c.fillRect(x - q, yy, q * 2, 1);
    }
    if (k > 0.9) { // the ladder and the green breath from below
      c.fillStyle = "#c8ccd8"; c.fillRect(x - 6, y - 20, 2, 30); c.fillRect(x + 5, y - 20, 2, 30); for (let j = -17; j < 10; j += 5) c.fillRect(x - 6, y + j, 12, 1);
      for (let i = 0; i < 10; i++) { const q = (t * 0.5 + i * 0.137) % 1; c.globalAlpha = (1 - q) * 0.8; c.fillStyle = "#8affc8"; c.fillRect(x + Math.round(Math.sin(i * 2.4 + t) * 18), y + 6 - Math.round(q * 40), 1, 2); }
      c.globalAlpha = 1;
    }
  }
}

/** What the dwellers throw: the towel, the car that is long gone, a kettle's steam. */
function dwellers(list: List, c: Ctx, X: Num, Y: Num, run: Run, t: number, on: (x: number, y: number, m: number) => boolean) {
  for (const e of run.enemies) {
    if (e.dead) continue;
    if (e.kind === "kettle" && (e.state === 1 || e.state === 3) && on(e.x, e.y, 60)) list(e.y + 1, () => {
      const hot = e.state === 1, n = hot ? 16 : 9;
      for (let i = 0; i < n; i++) { const u = (t * (hot ? 2.6 : 1.1) + i / n) % 1, r = Math.round(1 + u * (hot ? 4 : 6)), x = X(e.x + Math.sin(i * 2.4 + t * 3) * (3 + u * 10)), y = Y(e.y) - 34 - Math.round(u * (hot ? 38 : 22)); c.globalAlpha = (1 - u) * 0.75; c.fillStyle = i % 3 ? "#ffffff" : "#ffd8b0"; c.fillRect(x - r, y - r, r * 2, r * 2); c.fillRect(x - r - 1, y - r + 1, r * 2 + 2, Math.max(1, r * 2 - 2)); }
      c.globalAlpha = 1;
    });
    // Boiled over: a dome of scalding steam exactly as wide as it hurts, rolling outward and up.
    if (e.kind === "kettle" && e.state === 3 && e.t > 0.95 && on(e.x, e.y, 90)) list(e.y + 14, () => {
      const u = (1.5 - e.t) / 0.55, x0 = X(e.x), y0 = Y(e.y) - 6, R = KETTLE_R * Math.min(1, 0.35 + u * 1.6), k = 1 - Math.max(0, u - 0.35) / 0.65;
      const puff = (x: number, y: number, r: number) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); c.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1); } };
      for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 26; i++) {
        const a = i * 2.4 + 0.3, d = R * (0.35 + 0.6 * ((i * 7) % 11) / 10), r = Math.max(1, Math.round((8 + (i % 4) * 2.4) * (0.55 + 0.45 * k)) - pass * 3), x = x0 + Math.cos(a) * d, y = y0 + Math.sin(a) * d * 0.74 + 4 - u * (6 + (i % 5) * 4);
        c.globalAlpha = k * [0.5, 0.75, 0.9][pass]; c.fillStyle = pass === 0 ? "#7a8cae" : pass === 1 ? "#dce8f6" : u < 0.3 ? "#ffd8a0" : "#ffffff"; puff(x - pass, y - pass * 2, r);
      }
      c.globalAlpha = k; c.fillStyle = "#ffffff"; for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2; c.fillRect(Math.round(x0 + Math.cos(a) * R) - 1, Math.round(y0 + 6 + Math.sin(a) * R * 0.78) - 1, 3, 2); }
      c.globalAlpha = 1;
    });
    if (e.kind === "guest" && (e.state === 2 || (e.state === 3 && e.t > 0.55))) list(Math.max(e.y, run.py) + 2, () => {
      const hx = X(e.x) + e.face * 13, hy = Y(e.y) - 24, far = e.state === 3 ? Math.max(0, (e.t - 0.55) / 0.35) : 1;
      const tx = e.state === 2 ? X(run.px) : Math.round(hx + e.dx * TOWEL * far), ty = e.state === 2 ? Y(run.py) - 10 : Math.round(hy + 14 + e.dy * TOWEL * far), len = Math.hypot(tx - hx, ty - hy) || 1, nx = -(ty - hy) / len, ny = (tx - hx) / len;
      for (let pass = 0; pass < 2; pass++) for (let d = 0; d <= len; d += 1) {
        const u = d / len, w = Math.sin(u * 9 - t * 22) * 5 * Math.sin(u * Math.PI), x = Math.round(hx + (tx - hx) * u + nx * w), y = Math.round(hy + (ty - hy) * u + ny * w + Math.sin(u * Math.PI) * 5), h = 5 + Math.round(u * 2);
        if (!pass) { c.fillStyle = "#14202c"; c.fillRect(x - 1, y - 1, 3, h + 2); } else { c.fillStyle = Math.floor(d / 7) % 4 === 0 ? "#e84a6a" : "#eef8f2"; c.fillRect(x, y, 1, h); c.fillStyle = "#9cc8c4"; c.fillRect(x, y + h - 2, 1, 2); }
      }
      c.fillStyle = "#8affdc"; for (let i = 0; i < 12; i++) { const u = (i * 0.37 + t * 1.7) % 1; c.fillRect(Math.round(hx + (tx - hx) * (i / 12)), Math.round(hy + (ty - hy) * (i / 12) + 6 + u * 16), 1, 3); }
    });
    if (e.kind === "conductor" && e.state === 2) {
      const at = CAR_RUN * (1 - e.t / CAR_TIME), wx = e.ax! + e.dx * at, wy = e.ay! + e.dy * at;
      list(wy + (e.dx ? 14 : 30), () => ghostCar(c, X(wx), Y(wy), e.dx, e.dy, t, Math.min(1, e.t * 14, (CAR_TIME - e.t) * 14)));
    }
  }
}
/** A car of the Lost Line made of nothing but light: one that runs along the picture, one that runs up or down it. */
function ghostCar(c: Ctx, x: number, y: number, dx: number, dy: number, t: number, k: number) {
  const box = (a: number, b: number, w: number, h: number, col: string, o = 1) => { c.globalAlpha = o * k; c.fillStyle = col; c.fillRect(Math.round(a), Math.round(b), w, h); };
  if (dx) {
    for (let i = 0; i < 9; i++) box(dx > 0 ? x - 62 - i * 13 : x + 52 + i * 13, y - 28 + ((i * 7) % 30), 14, 2, i % 2 ? "#8ac8ff" : "#e8f6ff", 0.7 - i * 0.07);
    const L = dx > 0 ? x - 62 : x - 14; box(L - 1, y - 37, 78, 46, "#0a1230", 0.75); box(L, y - 36, 76, 44, "#3a6ac8", 0.75); box(L, y - 36, 76, 4, "#c8e8ff"); box(L, y - 12, 76, 3, "#e8f6ff", 0.8); box(L, y + 2, 76, 6, "#1a2a6a", 0.85);
    for (let i = 0; i < 5; i++) { box(L + 5 + i * 14, y - 28, 10, 13, "#d8f4ff", 0.95); if ((i * 3) % 5 !== 1) { box(L + 8 + i * 14, y - 24, 4, 4, "#14224a", 0.9); box(L + 7 + i * 14, y - 20, 6, 5, "#14224a", 0.9); } }
    for (let i = 0; i < 4; i++) box(L + 6 + i * 19, y + 7, 7, 4, Math.floor(t * 30 + i) & 1 ? "#ffffff" : "#5a9aff");
    const n = dx > 0 ? L + 74 : L - 2; box(n, y - 10, 5, 7, "#fffbe0"); for (let i = 0; i < 26; i++) box(dx > 0 ? n + 4 + i * 2 : n - 2 - i * 2, y - 8 - i * 0.4, 2, 4 + Math.round(i * 0.8), "#fff6c8", 0.5 * (1 - i / 26));
  } else {
    for (let i = 0; i < 9; i++) box(x - 15 + ((i * 11) % 30), dy > 0 ? y - 70 - i * 10 : y + 24 + i * 10, 2, 12, i % 2 ? "#8ac8ff" : "#e8f6ff", 0.7 - i * 0.07);
    box(x - 19, y - 53, 38, 74, "#0a1230", 0.75); box(x - 18, y - 52, 36, 40, "#2a4aa0", 0.75); for (let i = 0; i < 4; i++) box(x - 14, y - 48 + i * 9, 28, 3, "#8ac8ff", 0.6); box(x - 18, y - 14, 36, 34, "#3a6ac8", 0.85); box(x - 18, y - 14, 36, 3, "#e8f6ff");
    if (dy > 0) { box(x - 13, y - 8, 26, 12, "#d8f4ff", 0.95); box(x - 3, y - 6, 6, 5, "#14224a"); box(x - 5, y - 2, 10, 6, "#14224a"); for (const s of [-13, 8]) { box(x + s, y + 9, 6, 6, "#fffbe0"); for (let i = 0; i < 14; i++) box(x + s - i * 0.3, y + 16 + i * 2, 6 + Math.round(i * 0.6), 2, "#fff6c8", 0.5 * (1 - i / 14)); } }
    else { box(x - 6, y - 10, 12, 24, "#14224a", 0.8); for (const s of [-13, 8]) box(x + s, y + 9, 6, 5, "#ff4a5a"); }
  }
  c.globalAlpha = 1;
}

/** The counters of a camp or a landing, with what lies on them. */
export function stalls(list: List, c: Ctx, X: Num, Y: Num, offers: Offer[], t: number, on: (x: number, y: number, m: number) => boolean) {
  for (const o of offers) if (on(o.x, o.y, 50)) {
    const s = stall(), img = o.kind === "soup" ? soup().img : o.kind === "chest" ? pickupSprite("chest") : icon("reroll"), y = o.y - 16;
    list(y, () => { c.drawImage(s.img, X(o.x) - s.ax, Y(y) - s.ay); if (!o.sold) c.drawImage(img, X(o.x) - (img.width >> 1), Y(y) - 13 - img.height + Math.round(Math.sin(t * 3 + o.x) * 1)); });
  }
}
/** Standing things, sorted into the picture by their feet. */
export function diveObjects(list: List, c: Ctx, X: Num, Y: Num, dive: Dive, run: Run, t: number, on: (x: number, y: number, m: number) => boolean) {
  if (dive.toys.length) steam(list, c, X, Y, dive, t);
  dwellers(list, c, X, Y, run, t, on);
  nookObjects(list, c, X, Y, dive, run, t, on);
  if (dive.surge && (dive.surge.mine || dive.floor % 5 === 4)) train(list, c, X, Y, dive.surge);
  for (const g of dive.gates) {
    const x = gx(g), y = (g.y + 1) * TILE;
    if (!on(x, y, 80)) continue;
    const up = Math.round(g.k * (GATE_H + 2)), p = portcullis(), q = post();
    list(y - 1, () => {
      // Drawn up into the lintel: the bars vanish behind it from the bottom upwards.
      const h = p.img.height - up; if (h > 4) c.drawImage(p.img, 0, up, p.img.width, h, X(x) - p.ax, Y(y) - p.ay, p.img.width, h);
      c.fillStyle = "#0e0c18"; c.fillRect(X(x) - 34, Y(y) - 44, 68, 8); c.fillStyle = "#4a4656"; c.fillRect(X(x) - 34, Y(y) - 43, 68, 5); c.fillStyle = "#86829a"; c.fillRect(X(x) - 34, Y(y) - 43, 68, 1);
      for (let i = -30; i <= 30; i += 12) { c.fillStyle = "#c8a45a"; c.fillRect(X(x) + i, Y(y) - 41, 2, 2); }
      c.drawImage(q.img, X(x) - 36 - q.ax, Y(y) - q.ay); c.drawImage(q.img, X(x) + 36 - q.ax, Y(y) - q.ay);
    });
  }
  for (const r of dive.rooms) for (const v of r.valves) if (on(v.x, v.y, 40)) {
    const ready = dive.valveCd <= 0, s = wheel(dive.surge && r === dive.cur ? Math.floor(t * 14) % 4 : dive.valveHold > 0 ? Math.floor(t * 10) % 4 : 0);
    list(v.y, () => { c.globalAlpha = ready || r !== dive.cur ? 1 : 0.75; c.drawImage(s.img, X(v.x) - s.ax, Y(v.y) - s.ay); c.globalAlpha = 1; });
  }
  const camp = dive.rooms[0], fx = (camp.x + camp.w / 2) * TILE - 44, fy = (camp.y + camp.h * 0.5) * TILE + 6;
  if (!dressed() && on(fx, fy, 50)) list(fy, () => {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; c.fillStyle = "#3a3644"; c.fillRect(X(fx) + Math.round(Math.cos(a) * 11) - 2, Y(fy) + Math.round(Math.sin(a) * 5) - 2, 5, 4); c.fillStyle = "#6a6478"; c.fillRect(X(fx) + Math.round(Math.cos(a) * 11) - 2, Y(fy) + Math.round(Math.sin(a) * 5) - 2, 5, 1); }
    for (const [dx, k] of [[0, 2], [-5, 0], [5, 1]]) { const n = Math.floor(t * 12 + k * 5), f = k === 2 ? blaze(n) : flame(n); c.drawImage(f, X(fx) + dx - (f.width >> 1), Y(fy) - f.height + 3); }
  });
  stalls(list, c, X, Y, dive.offers, t, on);
}
Object.assign(ICON, {
  clock: ["#ffc86a", (p) => { p.disc(7, 7, 7, "#8a5a24"); p.disc(7, 7, 6, "#ffd88a"); p.disc(7, 7, 5, "#2a1a24"); p.vline(7, 3, 5, "#fff4c8"); p.hline(7, 7, 3, "#fff4c8"); p.set(7, 1, "#5a3010"); p.set(12, 7, "#5a3010"); p.set(1, 7, "#5a3010"); }],
  tide: ["#4ab8e8", (p) => { p.rect(4, 2, 6, 4, "#a8a4b8"); p.rect(4, 5, 6, 2, "#56526a"); for (const y of [7, 10, 13]) for (let x = 0; x < 14; x++) p.set(x, y - ((x >> 1) & 1), y === 7 ? "#d8f8ff" : "#4ab8e8"); p.rect(0, 8, 14, 2, "#2a7ab8"); p.rect(0, 11, 14, 1, "#2a7ab8"); }],
  bells: ["#ffc04a", (p) => { p.rect(6, 0, 2, 2, "#8a5a24"); p.poly([[5, 2], [9, 2], [11, 8], [13, 11], [1, 11], [3, 8]], "#e8a83a"); p.poly([[5, 2], [7, 2], [6, 10], [2, 10], [4, 7]], "#ffe8a0"); p.hline(1, 11, 12, "#8a5a24"); p.rect(6, 12, 3, 2, "#5a3818"); }],
  steps: ["#8af4ff", (p) => { p.ellipse(7, 7, 7, 5, "#143a56"); for (const [x, y] of [[4, 9], [9, 4]]) { p.rect(x - 1, y - 2, 3, 4, "#c8f8ff"); p.rect(x - 1, y - 4, 1, 1, "#c8f8ff"); p.rect(x + 1, y - 4, 1, 1, "#c8f8ff"); } }],
  lodger: ["#ff9a4a", (p) => { p.rect(2, 1, 10, 13, "#6a3a24"); p.rect(3, 2, 8, 12, "#a8643a"); p.rect(4, 3, 6, 4, "#5a2c1a"); p.set(6, 5, "#ffe05a"); p.set(8, 5, "#ffe05a"); p.rect(4, 9, 6, 4, "#8a4c2a"); p.set(10, 8, "#ffd25c"); }],
  nfind: ["#8ad8ff", (p) => { p.rect(2, 6, 10, 7, "#8a6040"); p.hline(2, 6, 10, "#c89a62"); p.rect(1, 4, 12, 2, "#b07a4a"); p.rect(5, 0, 4, 1, "#8ad8ff"); p.rect(8, 1, 2, 2, "#8ad8ff"); p.rect(6, 3, 2, 1, "#8ad8ff"); p.rect(6, 8, 3, 3, "#ffd25c"); }],
  nshop: ["#ffd25c", (p) => { p.rect(1, 6, 12, 8, "#8a6040"); for (let i = 0; i < 6; i++) p.rect(1 + i * 2, 1, 2, 5, i & 1 ? "#f0ece0" : "#e8505a"); p.hline(1, 6, 12, "#5a2a2a"); p.rect(5, 8, 4, 4, "#ffd25c"); p.rect(6, 9, 2, 2, "#a86a1c"); }],
  nhollow: ["#5ab8c8", (p) => { p.rect(0, 1, 14, 12, "#5a4a52"); p.hline(0, 5, 14, "#2a2028"); p.hline(0, 9, 14, "#2a2028"); p.rect(4, 3, 6, 10, "#0a1a24"); p.rect(6, 7, 2, 3, "#8ae0f0"); p.set(6, 6, "#8ae0f0"); }],
  nlockers: ["#b8c0d8", (p) => { p.disc(4, 4, 4, "#ffd25c"); p.disc(4, 4, 1, "#2a2030"); p.rect(7, 6, 2, 2, "#ffd25c"); p.rect(8, 7, 2, 2, "#ffd25c"); p.rect(10, 9, 2, 2, "#ffd25c"); p.rect(12, 11, 2, 2, "#ffd25c"); p.rect(9, 11, 2, 2, "#c8882a"); p.rect(11, 13, 2, 1, "#c8882a"); p.set(2, 2, "#fff8d0"); }],
  ntoll: ["#ff8a6a", (p) => { p.rect(5, 2, 4, 12, "#b84a3a"); p.vline(5, 2, 12, "#ff9a7a"); for (const [x, y] of [[13, 5], [0, 7], [12, 11]]) p.line(7, 8, x, y, "#d8dce8"); p.disc(7, 8, 1, "#ffd25c"); p.rect(4, 0, 6, 2, "#d8a84a"); }],
  npump: ["#7af0c8", (p) => { p.rect(5, 3, 4, 10, "#3f8a78"); p.vline(5, 3, 10, "#a8f0d8"); p.line(7, 2, 13, 0, "#d8a84a"); p.rect(2, 5, 4, 2, "#3f8a78"); p.rect(1, 6, 2, 3, "#3f8a78"); p.set(1, 11, "#8ae0ff"); p.set(2, 13, "#8ae0ff"); p.rect(3, 13, 8, 1, "#d8a84a"); }],
} satisfies typeof ICON);
ICON.reroll = ["#8ad8ff", (p) => { p.rect(1, 1, 12, 12, "#e8f0ff"); p.rect(2, 12, 11, 1, "#8a98b8"); p.rect(12, 2, 1, 11, "#8a98b8"); for (const [x, y] of [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]]) p.rect(x, y, 2, 2, "#2a3a6a"); }];

/** The lift in place of the city's van. */
export const lift = (f: number) => cage(f % 2);

/** A line of small letters on a dark strip, its middle at x. */
export function tag(c: Ctx, s: string, x: number, y: number, col: string) { const w = textWidth(s); c.fillStyle = "#0a0814d8"; c.fillRect(x - (w >> 1) - 3, y - 2, w + 6, 9); ctxText(c, s, x - (w >> 1), y, col); }
export function prices(c: Ctx, X: Num, Y: Num, offers: Offer[], run: Run, on: (x: number, y: number, m: number) => boolean) {
  const label = (s: string, x: number, y: number, col: string) => tag(c, s, X(x), Y(y), col);
  for (const o of offers) if (!o.sold && on(o.x, o.y, 40)) {
    label(`${o.cost}`, o.x, o.y - 24, run.caps >= o.cost ? "#ffd25c" : "#ff6a6a");
    if (Math.hypot(run.px - o.x, run.py - o.y) < 46) label(o.label.toUpperCase(), o.x, o.y - 60, "#ffffff");
  }
}
/** On top of the light: signs, prices and bulbs glow by themselves. */
export function diveGlow(c: Ctx, X: Num, Y: Num, dive: Dive, run: Run, t: number, on: (x: number, y: number, m: number) => boolean, seen: (img: HTMLCanvasElement, x: number, y: number, foot: number) => HTMLCanvasElement = (img) => img) { // seen: what is left of a bulb when somebody stands before it
  const b = lampBulb();
  for (const l of run.map.lights) if (on(l.x, l.y, 10) && l.r > 70) { const x = X(l.x) - b.ax, y = Y(l.y) - b.ay; c.drawImage(seen(b.img, x, y, Y(l.y)), x, y); }
  const label = (s: string, x: number, y: number, col: string) => tag(c, s, X(x), Y(y), col);
  for (const g of dive.gates) {
    if (!g.exit || g.from !== dive.cur.id || !g.open) continue;
    const r = dive.rooms[g.to], x = gx(g), y = (g.y + 1) * TILE - 66 + Math.sin(t * 2.4 + g.x) * 2;
    if (!on(x, y, 60)) continue;
    const d = danger(r), rew = r.reward !== "none" && r.kind !== "vault" ? r.reward : null, main = r.kind === "boss" || r.kind === "altar" ? ICON[r.kind][0] : rew ? REW_COL[rew] : "#ffd25c";
    const w = d && rew ? 46 : 26, px = X(x) - (w >> 1), py = Y(y) - 12, img = icon(rew ?? r.kind);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.22 + 0.08 * Math.sin(t * 4); c.fillStyle = main; for (let i = 1; i < 4; i++) c.fillRect(px - i * 2, py - i * 2, w + i * 4, 24 + i * 4); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    c.drawImage(plate(w, main), px, py);
    c.drawImage(img, px + 13 - (img.width >> 1), py + 12 - (img.height >> 1));
    if (d && rew) { const k = icon(d); c.fillStyle = mix(main, "#0c0a1c", 0.45); c.fillRect(px + 25, py + 4, 1, 16); c.drawImage(k, px + 35 - (k.width >> 1), py + 12 - (k.height >> 1)); }
    if (Math.hypot(run.px - x, run.py - (g.y + 1) * TILE) < 110) { label(r.kind === "boss" ? "THE BOSS" : r.kind === "vault" || r.kind === "altar" ? ROOM_NAME[r.kind] : REWARD_NAME[r.reward].toUpperCase(), x, y + 15, main); if (d && rew) label(ROOM_NAME[r.kind], x, y + 24, ICON[d][0]); }
  }
  prices(c, X, Y, dive.offers, run, on);
  nookGlow(c, X, Y, dive, run, t, on);
  if (run.exfil && run.phase !== "extracted" && on(run.exfil.x, run.exfil.y, 60)) label("LIFT UP: KEEP EVERYTHING", run.exfil.x, run.exfil.y - 96, "#5af0a0");
  for (const s of dive.stones) if (on(s.x, s.y, 80)) {
    const near = Math.hypot(run.px - s.x, run.py - s.y) < 40, y = s.y + 22, x = X(s.x), k = s.hold / PACT_HOLD;
    // A flame in the colour of the bargain, and what it says.
    c.globalCompositeOperation = "lighter"; for (let i = 0; i < 9; i++) { const q = (t * 0.9 + i * 0.111) % 1, w = Math.round((1 - q) * (5 + k * 4)); c.globalAlpha = (1 - q) * 0.75; c.fillStyle = i % 3 ? s.pact.color : "#ffffff"; c.fillRect(x - (w >> 1) + Math.round(Math.sin(i * 2.1 + t * 5) * 2), Y(s.y) - 2 - Math.round(q * (20 + k * 16)), w, 3); }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    label(s.pact.name.toUpperCase(), s.x, y, near ? "#ffffff" : s.pact.color); label(s.pact.give.toUpperCase(), s.x, y + 10, "#8cf07a"); label(s.pact.take.toUpperCase(), s.x, y + 20, "#ff7a6a");
  }
  // Pitch black: all that shows of them is their eyes.
  if (dive.gloom > 0.05) for (const e of run.enemies) {
    if (e.dead || e.spawn > 0 || e.def.structure || !on(e.x, e.y, 10) || (e.life * 0.7 + e.id * 0.37) % 1 < 0.05) continue;
    const s = Math.max(1, Math.round(e.r / 7)), y = Y(e.y) - Math.round(e.r * 1.7), x = X(e.x) + (e.face >= 0 ? 1 : -1) * Math.round(e.r * 0.3);
    c.globalAlpha = Math.min(1, dive.gloom * 1.4); c.fillStyle = e.elite ? "#ff5a3a" : "#ffe05a"; c.fillRect(x - s - 1, y, s, s); c.fillRect(x + 1, y, s, s); c.globalAlpha = 1;
  }
  if (dive.shaft && dive.shaft.k > 0.9) label(`DOWN TO FLOOR ${dive.floor + 2}`, dive.shaft.x, dive.shaft.y - 44, "#8affc8");
}

export function diveLights(lights: L[], dive: Dive, run: Run, t: number) {
  nookLights(lights, dive, run, t);
  for (const g of dive.gates) if (g.exit && g.from === dive.cur.id && g.open) { const r = dive.rooms[g.to]; lights.push({ x: gx(g), y: g.y * TILE - 20, r: 92, color: r.kind === "boss" ? "#ff3a5a" : REW_COL[r.reward], a: 0.85 }); }
  const camp = dive.rooms[0]; lights.push({ x: (camp.x + camp.w / 2) * TILE - 44, y: (camp.y + camp.h * 0.5) * TILE - 4, r: 150 + Math.sin(t * 11) * 7 + Math.sin(t * 17) * 5, color: "#ff9a4a", a: 1 });
  for (const o of dive.offers) if (!o.sold) lights.push({ x: o.x, y: o.y - 26, r: 50, color: "#ffd89a", a: 0.7 });
  if (dive.shaft) lights.push({ x: dive.shaft.x, y: dive.shaft.y, r: 110 * dive.shaft.k, color: "#5affb0", a: 0.9 });
  for (const q of dive.secrets) if (q.room === dive.cur.id) {
    if (q.open) lights.push({ x: (q.x + q.w / 2) * TILE, y: (q.y + 1) * TILE, r: 96, color: q.loot === "spring" ? "#7affc8" : q.loot === "pearls" ? "#a8e8ff" : "#ffc86a", a: q.k });
    else lights.push({ x: (q.gx + 0.5 - q.side) * TILE, y: (q.gy + 1.5) * TILE, r: 34, color: "#ffd890", a: 0.5 + Math.sin(t * 2.2 + q.gy) * 0.15 });
  }
  for (const f of dive.fires) lights.push(f.lit ? { x: f.x, y: f.y - 26, r: 150 + Math.sin(t * 11 + f.x) * 7, color: "#ff9a4a", a: 1 } : { x: f.x, y: f.y - 18, r: 34 + (f.hold / FIRE_HOLD) * 60, color: "#ff6a2a", a: 0.55 + Math.sin(t * 2 + f.x) * 0.12 });
  for (const q of dive.stones) lights.push({ x: q.x, y: q.y - 8, r: 58 + (q.hold / PACT_HOLD) * 50, color: q.pact.color, a: 0.9 });
  for (const q of dive.toys) {
    if (q.kind === "burrow") lights.push({ x: q.x, y: q.y, r: 44, color: "#ffc070", a: q.hot > 0 ? 0.3 : 0.75 });
    if (q.kind === "vent") lights.push({ x: q.x, y: q.y - 6, r: q.hot > 0 ? 120 : 38 + (q.t < VENT_WARN ? 40 * (1 - q.t / VENT_WARN) : 0), color: q.hot > 0 ? "#fff0e0" : "#ff7a3a", a: q.hot > 0 ? 1 : 0.75 });
    if (q.kind === "plug") lights.push({ x: q.x, y: q.y, r: q.hot > 0 ? 170 : 56, color: "#4affd0", a: q.hot > 0 ? 0.6 : 0.55 });
  }
  const s = dive.surge;
  if (s) { const n = 7; for (let i = 0; i < n; i++) lights.push({ x: s.x + (s.dx ? (i + 0.5) / n : 0.5) * s.w, y: s.y + (s.dy ? (i + 0.5) / n : 0.5) * s.h, r: 90, color: TIDES[dive.floor % 5].light, a: s.t < 0 ? 0.35 + 0.25 * Math.sin(t * 16) : 0.75 }); }
  if (dive.cur.channel && dive.state === "fight" && dive.valveCd <= 0) for (const v of dive.cur.valves) lights.push({ x: v.x, y: v.y - 16, r: 40, color: "#ff7a4a", a: 0.7 });
  for (const e of run.enemies) if (e.kind === "nest") lights.push({ x: e.x, y: e.y - 14, r: 66, color: "#ffb04a", a: 0.8 }); else if (e.kind === "sludge") lights.push({ x: e.x, y: e.y - 6, r: 30, color: "#a8ff5a", a: 0.5 });
  else if (e.kind === "kettle") lights.push({ x: e.x, y: e.y - 14, r: e.state === 1 ? 64 : 32, color: "#ff8a3a", a: e.state === 1 ? 0.6 : 0.45 });
  else if (e.kind === "conductor") { lights.push({ x: e.x, y: e.y - 16, r: 38, color: "#8ac8ff", a: 0.7 }); if (e.state === 2) { const at = CAR_RUN * (1 - e.t / CAR_TIME); lights.push({ x: e.ax! + e.dx * (at + 30), y: e.ay! + e.dy * (at + 30) - 8, r: 130, color: "#a8d8ff", a: 1 }); } }
}

/** One picture for a room on the floor plan: its reward, or what it is when that matters more. */
export function signIcon(r: Room): HTMLCanvasElement | null {
  if (r.kind === "camp") return flame(0);
  if (r.kind === "boss" || r.kind === "vault" || r.kind === "altar") return icon(r.kind);
  return r.reward === "none" ? null : icon(r.reward);
}
