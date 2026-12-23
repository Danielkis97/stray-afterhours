// The skateboard and the Stray on it (game/skate). The deck is a small solid, sampled point by point into whole pixels for
// every way it can lie, roll and tip; its underside is the hand-set picture from data/boards. The rider is the layered
// avatar in riding poses (gfx/avatar paintRide). Everything is painted once, when it is first needed.
import { DECKS, type Deck, type DeckId } from "../data/boards";
import { hash2 } from "../core/rng";
import { AV_HEAD, AV_TOP, paintRide, RIDE_FOOT, RIDE_X, type Appearance, type RidePose } from "./avatar";
import { Pix, darken, lighten, mix, rgba, type Color } from "./pixel";

export type Frame = { img: HTMLCanvasElement; ax: number; ay: number };
const INK = "#14111f";

// ---------------------------------------------------------------- the deck
const DW = 40, DH = 34, DX = 20, DY = 20; // picture size; (DX, DY) is the ground under the middle of the deck
/** How high the soles stand over the ground. */
export const DECK_TOP = 4;
export const YAWS = 16; // steps of a full turn on the ground, clockwise on screen from "nose to the right"
const HALF = 11.9, WIDE = 3.9;
type Dot = { u: number; v: number; w: number; c: Color; part: number; nu?: number; nv?: number }; // along, across, up; part 0 top, 1 underside, 2 side, 3 wheel, 4 truck, 5 the rim of the top (nu, nv: which way it looks)
const solids = new Map<string, Dot[]>();
function solid(d: Deck): Dot[] {
  let s = solids.get(d.id); if (s) return s;
  s = [];
  const wide = (u: number) => { const e = Math.abs(u) - 8.5; return e <= 0 ? WIDE : Math.sqrt(Math.max(0, 1 - (e / 3.7) ** 2)) * WIDE; };
  const rise = (u: number) => 3.4 + Math.max(0, Math.abs(u) - 7.5) * 0.62;
  for (let u = -HALF; u <= HALF + 0.01; u += HALF / 60) {
    const W = wide(u), z = rise(u);
    for (let v = -WIDE; v <= WIDE + 0.01; v += WIDE / 20) {
      if (Math.abs(v) > W) continue;
      const rim = Math.abs(v) > W - 0.55 || Math.abs(u) > HALF - 0.6;
      const tip = Math.abs(u) > 9.2, speck = hash2(Math.floor(u) + 40, Math.floor(v) + 9, d.id.length * 7) > 0.8;
      const nu = Math.abs(u) > 9 ? Math.sign(u) : 0, nv = Math.abs(v) > 1.5 ? Math.sign(v) : 0;
      s.push({ u, v, w: z + 1, part: rim ? 5 : 0, c: tip ? d.tip : speck ? lighten(d.grip, 0.1) : d.grip, nu, nv });
      if (rim) for (let k = -0.8; k < 0.9; k += 0.2) s.push({ u, v, w: z + k, part: 2, c: d.edge });
      const cu = Math.max(0, Math.min(23, Math.floor(u + 12))), cv = Math.max(0, Math.min(7, Math.floor(v + 4))), ch = d.art[cv][cu];
      s.push({ u, v, w: z - 0.9, part: 1, c: ch === "." ? d.wood : d.pal[ch] ?? d.wood });
    }
  }
  for (const tu of [-6.5, 6.5]) {
    for (let v = -2.5; v <= 2.5; v += 0.5) for (let k = -0.5; k <= 0.5; k += 0.5) s.push({ u: tu + k, v, w: 2.4, part: 4, c: "#9aa2b4" }, { u: tu + k, v, w: 3, part: 4, c: "#6a7084" });
    for (const tv of [-3.2, 3.2]) for (let a = 0; a < 16; a++) for (const R of [0.4, 1, 1.7]) for (const k of [-0.6, 0, 0.6])
      s.push({ u: tu + Math.cos((a / 16) * Math.PI * 2) * R, v: tv + k, w: 1.7 + Math.sin((a / 16) * Math.PI * 2) * R, part: 3, c: R < 0.6 ? "#4a4658" : d.wheel });
  }
  solids.set(d.id, s); return s;
}
const decks = new Map<string, (Frame | undefined)[]>();
/** yaw 0..15 on the ground, roll 0..15 round its own length, tip -3..3 nose down .. nose up. */
export function deckFrame(id: DeckId, yaw: number, roll = 0, tip = 0): Frame {
  let set = decks.get(id); if (!set) decks.set(id, (set = []));
  yaw = ((yaw % YAWS) + YAWS) % YAWS; roll = ((roll % 16) + 16) % 16; tip = Math.max(-3, Math.min(3, tip));
  const key = yaw + YAWS * (roll + 16 * (tip + 3)), hit = set[key]; if (hit) return hit;
  const d = DECKS[id], p = new Pix(DW, DH), near = new Float32Array(DW * DH).fill(-1e9);
  const cr = Math.cos((roll / 16) * Math.PI * 2), sr = Math.sin((roll / 16) * Math.PI * 2), ct = Math.cos(tip * 0.24), st = Math.sin(tip * 0.24), cy = Math.cos((yaw / YAWS) * Math.PI * 2), sy = Math.sin((yaw / YAWS) * Math.PI * 2);
  for (const q of solid(d)) {
    // round its length, then the nose up, then on the ground (y grows towards the viewer)
    const w0 = q.w - 3.4, v = q.v * cr - w0 * sr, w1 = q.v * sr + w0 * cr, u = q.u * ct - w1 * st, w = q.u * st + w1 * ct + 3.4;
    const x = u * cy - v * sy, y = u * sy + v * cy, X = Math.floor(x + DX + 0.01), Y = Math.floor(y * 0.62 - w * 0.84 + DY + 0.01);
    if (X < 1 || Y < 1 || X >= DW - 1 || Y >= DH - 1) continue;
    const depth = y * 0.8 + w * 0.6 + (q.part === 3 ? 0.2 : 0), i = Y * DW + X; if (depth <= near[i]) continue;
    near[i] = depth;
    // Light from the upper left; the face that is turned away goes into the violet night.
    if (q.part === 5) { const nx = q.nu! * cy - q.nv! * sy, ny = q.nu! * sy + q.nv! * cy; p.data[i] = rgba(cr < 0.2 ? mix(q.c, "#2a1c4a", 0.35) : nx + ny < -0.5 ? mix(q.c, "#fff2d8", 0.38) : q.c); continue; }
    const n = q.part === 0 ? cr * ct : q.part === 1 ? -cr * ct : 0.4, lit = n * 0.7 + (q.part === 1 ? -sr : sr) * 0.35;
    p.data[i] = rgba(lit > 0.62 ? (q.part === 1 ? q.c : lighten(q.c, 0.08)) : lit < 0.1 ? mix(q.c, "#2a1c4a", 0.35) : q.c);
  }
  p.outline(INK);
  const f = { img: p.canvas(), ax: DX, ay: DY }; set[key] = f; return f;
}
/** The underside, large and straight, as a picture address for the panel. */
export function deckPicture(id: DeckId, dark = false): string {
  const d = DECKS[id], p = new Pix(30, 14);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 24; x++) {
    const e = Math.abs(x - 11.5) - 8.5, half = e <= 0 ? 4 : Math.sqrt(Math.max(0, 1 - (e / 3.6) ** 2)) * 4; if (Math.abs(y - 3.5) > half) continue;
    const ch = d.art[y][x]; p.set(x + 3, y + 3, ch === "." ? d.wood : d.pal[ch]);
  }
  for (const x of [7, 20]) { p.rect(x, 5, 3, 4, "#8a92a6"); p.hline(x, 5, 3, "#d0d6e4"); p.set(x + 1, 7, "#4a5064"); for (const y of [2, 10]) { p.rect(x - 1, y, 5, 2, d.wheel); p.hline(x - 1, y + 1, 5, darken(d.wheel, 0.25)); } }
  p.rim("#ffffff", "#1a1030", 0.3, 0.3);
  if (dark) p.silhouette("#23263a");
  p.outline(dark ? "#3a3e5c" : INK);
  return p.url();
}
/** The little sign on the touch button: a board with two wheels, nose up. */
export function boardIcon(): string {
  const p = new Pix(20, 14);
  p.line(3, 4, 16, 9, "#ffd25c", 2); p.line(1, 2, 3, 4, "#ffd25c", 2); p.line(16, 9, 18, 9, "#ffd25c", 2); p.line(3, 3, 15, 8, "#fff0b0");
  for (const [x, y] of [[5, 8], [13, 11]]) { p.disc(x, y, 1, "#f4ead0"); p.set(x, y, "#5a5468"); }
  p.outline(INK); return p.url();
}
export function hopIcon(): string {
  const p = new Pix(20, 14);
  for (const y of [6, 2]) { p.line(5, y + 4, 10, y, "#5af0ff", 2); p.line(10, y, 15, y + 4, "#5af0ff", 2); }
  p.outline(INK); return p.url();
}

// ---------------------------------------------------------------- the rider
/** Ways to look: right, down-right, down, up-right, up. The rest is mirrored. */
export const enum Way { E, SE, S, NE, N }
/** Eighths of a turn (clockwise from right) to a way and whether it is mirrored. */
export const EIGHTH: [Way, boolean][] = [[Way.E, false], [Way.SE, false], [Way.S, false], [Way.SE, true], [Way.E, true], [Way.NE, true], [Way.N, false], [Way.NE, false]];
export const enum Pose { Rest = 0, Cruise = 4, Tuck = 8, Push = 12, In = 18, Out = 20, Crouch = 22, Air = 24, Grind = 28, Stop = 30, Bail = 32, Take = 36, Stow = 39, Count = 42 }

const P = (x: number, y: number) => ({ x, y });
// Per way: chest, face, feet, hands, and where "behind" is on the screen.
const BASE: { body: RidePose["body"]; head: RidePose["head"]; a: [number, number]; b: [number, number]; ha: [number, number]; hb: [number, number]; wind: number; hx: number }[] = [
  { body: "front", head: "side", a: [25, 37], b: [11, 37], ha: [31, 25], hb: [5, 26], wind: -1, hx: 1 },
  { body: "front", head: "side", a: [24, 39], b: [12, 35], ha: [30, 28], hb: [5, 23], wind: -1, hx: 1 },
  { body: "side", head: "front", a: [20, 40], b: [16, 35], ha: [28, 28], hb: [8, 24], wind: 0, hx: 0 },
  { body: "front", head: "side", a: [24, 35], b: [12, 39], ha: [30, 22], hb: [5, 28], wind: -1, hx: 1 },
  { body: "side", head: "back", a: [20, 35], b: [16, 40], ha: [27, 23], hb: [8, 28], wind: 0, hx: 0 },
];
// The pushing foot, measured from its place on the deck: forward along the way, across it, and down to the street.
const PUSH: [number, number, number][] = [[4, 2, -2], [10, 4, 4], [3, 5, 4], [-6, 4, 4], [-8, 2, 0], [-3, 1, -2]];
const FWD: [number, number][] = [[1, 0], [0.85, 0.4], [0, 0.75], [0.85, -0.4], [0, -0.75]];
const SIDE: [number, number][] = [[0, 0.35], [-0.3, 0.3], [1, 0], [0.3, 0.3], [1, 0]];

function pose(way: Way, k: number): RidePose {
  const g = BASE[way], s = k & 3, flat = way === Way.E || way === Way.SE || way === Way.NE;
  const q: RidePose = { body: g.body, head: g.head, dip: 2, squat: 0, footA: P(...g.a), footB: P(...g.b), handA: P(...g.ha), handB: P(...g.hb), lean: 0, wind: g.wind, sway: s, hx: g.hx };
  const hands = (ax: number, ay: number, bx: number, by: number) => { q.handA.x += ax; q.handA.y += ay; q.handB.x += bx; q.handB.y += by; };
  const [fx, fy] = FWD[way], [cx, cy] = SIDE[way];
  if (k < Pose.Cruise) { // standing still: one foot on the street, the weight on it
    q.dip = s === 2 ? 1 : 0; q.wind = 0; q.blink = s === 3; q.sway = 0; q.ahead = flat || way === Way.S;
    q.footB.x += Math.round(-fx * 2 + cx * 6); q.footB.y += Math.round(-fy * 2 + cy * 4 + 3);
    hands(-5, 4 + (s >> 1), 4, 3 + (s >> 1));
  } else if (k < Pose.Tuck) { q.dip = s === 1 ? 3 : 2; hands(0, [0, 1, 0, -1][s], 0, [-1, 0, 1, 0][s]); q.lean = flat ? 1 : 0; }
  else if (k < Pose.Push) { // flat out: low, the front hand cuts the wind, the other one trails
    q.dip = 3 + (s === 1 ? 1 : 0); q.squat = 1; q.lean = flat ? 4 : 0; hands(flat ? 1 : -1, 4, flat ? 0 : 1, flat ? -1 + (s & 1) : 1);
    if (way === Way.S) q.hy = 1;
  } else if (k < Pose.In) {
    const i = k - Pose.Push, [f, c, d] = PUSH[i], street = d > 0;
    q.sway = i & 3; q.dip = [2, 3, 3, 2, 1, 2][i]; q.squat = i === 1 || i === 2 ? 1 : 0; q.lean = flat ? [2, 4, 5, 5, 3, 1][i] : 0; q.ahead = flat ? street || i === 0 : street && way === Way.S;
    q.footA.x -= Math.round(fx * 3); q.footA.y -= Math.round(fy * 3); // the front foot carries all the weight now
    q.footB.x += Math.round(fx * f * (flat ? 0.9 : 1) + cx * c); q.footB.y += Math.round(fy * f * 0.7 + cy * c + d);
    const w = [2, 5, 2, -3, -5, -1][i]; hands(-w - 2, w > 0 ? 2 : 0, w + 1, w > 0 ? -2 : 2);
  } else if (k < Pose.Out) { // carving towards the toes: over the front of the board, one hand reaching for the street
    const hard = k - Pose.In; q.sway = hard * 2; q.dip = 3 + hard; q.squat = hard;
    if (flat) { q.lean = 2; hands(-1, 5 + hard * 2, 1, -5 - hard * 2); q.hy = 1; } else { q.lean = 3 + hard * 3; hands(2, 4 + hard * 2, 0, -5 - hard); }
  } else if (k < Pose.Crouch) { // and towards the heels: sitting back against it
    const hard = k - Pose.Out; q.sway = 1 + hard * 2; q.dip = 3 + hard; q.squat = hard;
    if (flat) { q.lean = -1; hands(0, -4 - hard * 2, 0, 5 + hard * 2); q.hy = hard ? 0 : -1; } else { q.lean = -3 - hard * 3; hands(0, -5 - hard, -1, 4 + hard * 2); }
  } else if (k < Pose.Air) { q.dip = 4; q.squat = k === Pose.Crouch ? 1 : 2; q.lean = flat ? 1 : 0; hands(-3, 5, 1, 4); q.sway = 0; }
  else if (k < Pose.Grind) {
    const i = k - Pose.Air; q.sway = i;
    if (i === 0) { q.dip = 1; hands(-1, -7, 1, -6); q.shout = true; } // up
    else if (i === 1) { q.dip = 4; q.squat = 1; hands(0, -8, 0, -7); } // knees to the chest
    else if (i === 2) { q.dip = 1; hands(1, -5, -1, -4); } // reaching for the ground
    else { q.dip = 4; q.squat = 2; q.lean = flat ? 2 : 0; q.handA.x = flat ? 22 : 24; q.handA.y = 37; hands(0, 0, 0, -9); q.shout = true; } // the grab
  } else if (k < Pose.Stop) { const i = k - Pose.Grind; q.dip = 3; q.squat = i; q.sway = i * 2; hands(1, -5 + i * 3, -1, -2 - i * 3); q.lean = i ? 1 : -1; }
  else if (k < Pose.Bail) { // the board across the way, the whole body leaning back against it
    const i = k - Pose.Stop; q.dip = 4; q.squat = 1; q.sway = i; q.wind = 0;
    if (flat) { q.lean = i ? 0 : -1; q.hy = -1; hands(0, -4 + i, 0, 7); } else { q.lean = -7 + i; hands(1, -4 + i, -4, 7); }
  } else if (k < Pose.Take) {
    const i = k - Pose.Bail; q.wind = 0; q.sway = i;
    if (i === 0) { q.dip = 2; q.lean = 9; hands(1, -4, 3, -8); q.shout = true; q.footB.x -= 3; q.footB.y -= 3; }
    else if (i === 1) { q.lying = true; q.dip = 1; hands(-2, -6, 0, -4); q.shout = true; q.lean = 0; }
    else if (i === 2) { q.dip = 5; q.squat = 1; q.blink = true; q.footA.y = q.footB.y = 40; q.footA.x = 24; q.footB.x = 19; q.lean = -2; q.handA = P(26, 37); q.handB = P(10, 38); }
    else { q.dip = 3; q.squat = 1; hands(-4, 5, 4, 5); q.footA.y = q.footB.y = 40; }
  } else if (k < Pose.Stow) {
    const i = k - Pose.Take; q.wind = 0; q.sway = 0; q.footA = P(flat ? 21 : 20, 41); q.footB = P(flat ? 15 : 16, 41);
    if (i === 0) { q.dip = 4; q.handA = P(flat ? 27 : 26, 34); q.handB = P(9, 18); } // over the shoulder into the bag
    else if (i === 1) { q.dip = 5; q.squat = 1; q.handA = P(29, 34); q.handB = P(7, 33); q.lean = flat ? 2 : 0; } // and down with it
    else { q.dip = 3; q.handA = P(30, 22); q.handB = P(6, 22); q.footA = P(...g.a); q.footB = P(...g.b); }
  } else {
    const i = k - Pose.Stow; q.wind = 0; q.sway = 0;
    if (i === 0) { q.dip = 2; q.lean = flat ? -2 : 0; q.footA.y += 1; q.footB.y += 2; hands(-4, 6, 0, -2); } // a stamp on the tail
    else if (i === 1) { q.dip = 4; q.footA = P(flat ? 21 : 20, 41); q.footB = P(flat ? 15 : 16, 41); q.handA = P(27, 30); q.handB = P(8, 32); }
    else { q.dip = 4; q.footA = P(flat ? 21 : 20, 41); q.footB = P(flat ? 15 : 16, 41); q.handA = P(23, 17); q.handB = P(9, 31); }
  }
  if (k < Pose.Take && !q.lying) { q.dip -= 2; q.handA.y -= 1; q.handB.y -= 1; } // tall enough that the knees show
  return q;
}
// The look object itself is the key: a new look is a new object, and an old one takes its pictures along when it goes.
const riders = new WeakMap<Appearance, (HTMLCanvasElement | undefined)[]>();
export function riderFrame(look: Appearance, way: Way, k: number): HTMLCanvasElement {
  let set = riders.get(look); if (!set) riders.set(look, (set = []));
  const i = way * Pose.Count + k; return (set[i] ??= paintRide(look, pose(way, k)).canvas());
}
/** Paints what a ride needs a few pictures at a time, so nothing hitches when it is first used. True when all is there. */
export function warmRider(look: Appearance, n: number): boolean {
  let set = riders.get(look); if (!set) riders.set(look, (set = []));
  for (let i = 0; i < 5 * Pose.Count; i++) if (!set[i]) { if (n-- <= 0) return false; riderFrame(look, Math.floor(i / Pose.Count), i % Pose.Count); }
  return true;
}
export const RIDER_X = RIDE_X, RIDER_FOOT = RIDE_FOOT;
/** From the soles to the top of the head: words, stars and the board on its way to the hand go by it. */
export const HEAD = AV_HEAD;
/** ... and to the tips of ears and hair: the counter stays above them. */
export const TOP = AV_TOP;

// ---------------------------------------------------------------- a rail and a ramp of our own, for as long as the map brings none
const bits = new Map<string, Frame>();
/** A steel rail lying from left to right; anchored at its left foot. */
export function railArt(len: number): Frame {
  const key = `r${len}`; let f = bits.get(key); if (f) return f;
  const p = new Pix(len + 8, 18);
  for (let x = 6; x < len; x += 22) { p.rect(x + 2, 6, 2, 9, "#5a6078"); p.vline(x + 2, 6, 9, "#8a92ae"); p.hline(x, 15, 6, "#3a3e54"); }
  p.rect(3, 4, len + 1, 3, "#7a84a4"); p.hline(3, 4, len + 1, "#eef4ff"); p.hline(3, 6, len + 1, "#4a5070"); p.rect(3, 4, 4, 3, "#ffd25c"); p.rect(len, 4, 4, 3, "#ffd25c");
  p.outline(INK); f = { img: p.canvas(), ax: 4, ay: 14 }; bits.set(key, f); return f;
}
/** A wooden kicker, 30 x 34 on the ground, high on the side it throws to. */
export function rampArt(dir: "n" | "e" | "s" | "w"): Frame {
  let f = bits.get(dir); if (f) return f;
  const w = 30, h = 34, p = new Pix(w + 4, h + 18), H = 12;
  const up = (x: number, y: number) => { const k = dir === "e" ? x / w : dir === "w" ? 1 - x / w : dir === "s" ? y / h : 1 - y / h; return Math.round((k * k * 0.4 + k * 0.6) * H); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const z = up(x + 0.5, y + 0.5), along = dir === "e" || dir === "w" ? x : y, across = dir === "e" || dir === "w" ? y : x, edge = dir === "e" ? x > w - 3 : dir === "w" ? x < 2 : dir === "s" ? y > h - 3 : y < 2;
    const board = across % 8 === 0 ? "#7a4e34" : hash2(along, across >> 3, 5) > 0.8 ? "#b27c50" : "#c48c5c";
    for (let q = 0; q <= z; q++) p.set(x + 2, y + 16 - q, q === z ? (edge ? "#dfe8f8" : across === 0 || across === (dir === "e" || dir === "w" ? h : w) - 1 ? "#e8b070" : board) : q % 5 === 0 ? "#4a2e28" : "#643e30");
  }
  p.outline(INK); f = { img: p.canvas(), ax: 2, ay: 16 }; bits.set(dir, f); return f;
}
