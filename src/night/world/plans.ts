// The eight cities a night can take place in (rules 4). Each one only draws: lines for streets and water, shapes for
// parks and yards, and a seat for every district. Coordinates run from -118 to 118 around the middle; the sketch turns
// and mirrors the whole thing, so "left" here may be anywhere on the map. What happens to it after that: world/plan.
import type { Rng } from "../core/rng";
import { District, T } from "./map";
import { LAND, type P, type Sketch } from "./plan";

export type PlanId = "oldtown" | "river" | "ring" | "harbour" | "boulevard" | "sidings" | "canals" | "star";
export const PLAN_IDS: PlanId[] = ["oldtown", "river", "ring", "harbour", "boulevard", "sidings", "canals", "star"];
/** What the city calls itself tonight, and what there is to say about it. */
export const PLAN_NAMES: Record<PlanId, [string, string][]> = {
  oldtown: [["The Knot", "Nobody planned these lanes. Somebody lost them here."], ["Crooked Corner", "The straight streets were sold separately."], ["The Tangle", "Turn left. Turn left. You have been here."]],
  river: [["The Elbow", "The river bends here. It never said why."], ["Two Banks", "Everything you need is on the other side."], ["Slow Water", "It has been leaving town for a thousand years."]],
  ring: [["The Millstone", "Every road goes round. Most of them twice."], ["The Roundabout", "You will come back here. Everybody does."], ["Hill in the Middle", "All the streets came to look at it."]],
  harbour: [["The Wet End", "Half a town, then water. Mind the edge."], ["Low Tide", "The ships left. The smell stayed."], ["Pier Pressure", "Four piers and nothing to tie to them."]],
  boulevard: [["The Long Walk", "One street, and very proud of itself."], ["The Slant", "Somebody put the ruler down wrong."], ["Tree Street", "Trees in the middle. They were here first."]],
  sidings: [["The Sidings", "The last train stopped here. So did everybody."], ["Wrong Side", "Both sides of the tracks say it is the other one."], ["Mind the Gap", "It is mostly gap."]],
  canals: [["The Colander", "More bridges than shoes."], ["Wet Feet", "Every street floods. They gave up and called it a plan."], ["Thirty Bridges", "Nobody has counted twice."]],
  star: [["The Spokes", "Every corner here is five corners."], ["Pin Cushion", "All roads lead here, and out again, and here."], ["The Splinter", "Sharp corners. Watch your tail."]],
};
export const STREET_NAMES = ["Kettle Lane", "Wet Sock Street", "Tollgate Road", "Lamp Street", "Second Thought", "Odd Side", "Even Side", "Thirteen Steps", "Bent Nail Row", "Ferry Road", "Ash Can Alley", "Long Shadow", "Button Street", "Half Moon Road", "Rope Walk", "Quiet Street", "Loud Street", "Bucket Lane", "Saint Nobody", "Sleeper Street", "Old Post Road", "New Post Road", "Left Boot", "Right Boot", "Candle Row", "Pigeon Parade", "Spoon Street", "Drain Road", "Crumb Lane", "Rusty Mile", "Yawning Street", "Bell Rope", "Fishbone", "Moth Street", "Tin Roof Road", "No Hurry", "Lost Glove Lane", "Whisker Street", "Broken Clock", "Cold Tea Street", "Noon Street", "Night Shift Row", "Back Way", "Front Way", "Umbrella Street", "Pocket Lane", "Last Orders", "Leaky Tap", "Marble Street", "Mustard Row", "Napkin Street", "Oil Can Road", "Pillow Street", "Quarter Past", "Ten To", "Rat's Regret", "Sparrow Street", "Thimble Lane", "Underpass", "Velvet Row", "Wicker Street", "Zinc Street", "Awning Road", "Biscuit Street", "Cork Lane", "Doorstep Row", "Echo Street", "Flue Street", "Gutter Lane", "Hatstand Road", "Ink Street", "Jam Street", "Keyhole Lane", "Ladder Street"];

/** A smooth line through all of these points. */
export function curve(p: P[], step = 4): P[] {
  const out: P[] = [], q = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); }
  }
  out.push(p[p.length - 1]); return out;
}
const arc = (x: number, y: number, r: number, a0: number, a1: number): P[] => { const n = Math.max(4, Math.ceil((Math.abs(a1 - a0) * r) / 5)); return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as P; }); };
const TAU = Math.PI * 2, E = 121; // just past the edge
/** The same line further to one side. */
function beside(p: P[], d: number): P[] { return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - ((b[1] - a[1]) / l) * d, q[1] + ((b[0] - a[0]) / l) * d] as P; }); }
/** Cuts a line where it comes back on itself (the inner side of a tight bend) or gets too close to another one. */
const keepOff = (p: P[], from: P[], d: number): P[][] => { const out: P[][] = []; let run: P[] = []; for (const q of p) { if (from.every((f) => Math.hypot(f[0] - q[0], f[1] - q[1]) >= d - 1.5)) run.push(q); else { if (run.length > 3) out.push(run); run = []; } } if (run.length > 3) out.push(run); return out; };
/** A small knob at the edge where nothing is planned: enough for the houses to face. */
const spread = (S: Sketch, r: Rng, n: number, gap: number) => { const got: P[] = []; for (let k = 0; k < 400 && got.length < n; k++) { const p: P = [r.range(-98, 98), r.range(-98, 98)]; if (got.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > gap)) got.push(p); } for (const p of got) S.seat(p[0], p[1]); };

export const LAYOUTS: Record<PlanId, (S: Sketch, r: Rng) => void> = {
  // Lanes like cracks in a plate around a market square; a few wider streets lead in; a ditch goes half way round it.
  oldtown(S, r) {
    const cx = r.range(-30, 30), cy = r.range(-30, 30), R = r.range(74, 88), a0 = r.range(0, TAU), long = r.range(1.7, 2.6); S.square = S.to([cx, cy]);
    S.water(curve(arc(cx, cy, R + 9, a0, a0 + long).map(([x, y]) => [x + r.range(-1.6, 1.6), y + r.range(-1.6, 1.6)] as P)), r.range(2.6, 3.6));
    for (const s of [a0, a0 + long]) S.water([[cx + Math.cos(s) * (R + 9), cy + Math.sin(s) * (R + 9)], [cx + Math.cos(s + (s === a0 ? -0.2 : 0.2)) * (R + 70), cy + Math.sin(s + (s === a0 ? -0.2 : 0.2)) * (R + 70)]], 3);
    S.road(arc(cx, cy, R, 0, TAU));
    const gates = r.between(4, 5), g0 = r.range(0, TAU);
    for (let i = 0; i < gates; i++) { const a = g0 + (i / gates) * TAU + r.range(-0.25, 0.25), w = () => r.range(-0.2, 0.2); S.road(curve([[cx + Math.cos(a) * 12, cy + Math.sin(a) * 12], [cx + Math.cos(a + w()) * 32, cy + Math.sin(a + w()) * 32], [cx + Math.cos(a + w()) * 56, cy + Math.sin(a + w()) * 56], [cx + Math.cos(a) * R, cy + Math.sin(a) * R], [cx + Math.cos(a + w() * 0.5) * (R + 34), cy + Math.sin(a + w() * 0.5) * (R + 34)], [cx + Math.cos(a) * 190, cy + Math.sin(a) * 190]], 5)); }
    // The lanes: where two of these points are equally far away.
    const pts: P[] = [[cx, cy]]; for (let k = 0; k < 900 && pts.length < 34; k++) { const a = r.range(0, TAU), d = R * Math.sqrt(r.next()), p: P = [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; if (pts.every((q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) > (i ? 21 : 30))) pts.push(p); }
    const q = pts.map((p) => S.to(p)), id = 250; S.streets.push({ name: "", pts: [S.to([cx, cy])], half: 1.9, lane: true });
    const [ox, oy] = S.to([cx, cy]); for (let y = Math.max(10, Math.floor(oy - R)); y < Math.min(246, oy + R); y++) for (let x = Math.max(10, Math.floor(ox - R)); x < Math.min(246, ox + R); x++) {
      const i = y * 256 + x; if (S.tiles[i] !== LAND || Math.hypot(x - ox, y - oy) > R) continue; let a = 1e9, b = 1e9, pa = q[0], pb = q[0]; for (const p of q) { const d = (p[0] - x - 0.5) ** 2 + (p[1] - y - 0.5) ** 2; if (d < a) { b = a; pb = pa; a = d; pa = p; } else if (d < b) { b = d; pb = p; } }
      if ((b - a) / (2 * Math.hypot(pa[0] - pb[0], pa[1] - pb[1])) < 1.75) { S.tiles[i] = T.Alley; S.owner[i] = id; }
    }
    S.seat(cx, cy, District.Market); S.seat(cx + Math.cos(a0 + long / 2) * (R + 26), cy + Math.sin(a0 + long / 2) * (R + 26), District.Spillway);
    for (let i = 0; i < 4; i++) { const a = a0 + long + 0.9 + i * 0.95, d = i % 2 ? R * 0.62 : R + 26; S.seat(Math.max(-96, Math.min(96, cx + Math.cos(a) * d)), Math.max(-96, Math.min(96, cy + Math.sin(a) * d))); }
    const pa = a0 + long + 1.6, pr = R + 28; S.park(Math.max(-88, Math.min(88, cx + Math.cos(pa) * pr)), Math.max(-88, Math.min(88, cy + Math.sin(pa) * pr)), r.range(26, 36), r.range(24, 32));
  },

  // A river wanders through, the streets follow it on both banks, and somewhere it makes room for an island.
  river(S, r) {
    const k = r.range(34, 56), o = r.range(-14, 14), w = r.range(6, 8), one = r.chance(0.35);
    const line = curve(one ? [[-150, o - k * 1.2], [-70, o - k * 0.4], [-10, o + k], [64, o + k * 0.2], [150, o - k * 1.3]] : [[-150, o + k], [-78, o + k * 0.9], [-26, o - k * 0.5], [24, o - k * 0.9], [78, o + k * 0.5], [150, o + k * 0.7]], 4);
    const m = Math.floor(line.length * r.range(0.42, 0.62)), [ix, iy] = line[m], [jx, jy] = line[m + 1], t = Math.atan2(jy - iy, jx - ix), il = r.range(22, 30), iw = r.range(9, 13), isle = (l: number, f: number): P[] => Array.from({ length: 13 }, (_, i) => { const u = (i / 12) * 2 - 1, v = Math.cos(u * 1.5) * f; return [ix + Math.cos(t) * u * l - Math.sin(t) * v, iy + Math.sin(t) * u * l + Math.cos(t) * v] as P; });
    S.water(line, w); for (const s of [1, -1]) S.water(isle(il + 10, s * (iw + w * 0.6)), w * 0.62);
    // The island: land again, with one bridge to either bank.
    S.brush(isle(il - 3, 0).map((p) => S.to(p)), iw, (i) => { if (S.tiles[i] === T.Water) S.tiles[i] = LAND; });
    const bank = w + 7, grid = r.range(31, 37), far = line.filter((_, i) => Math.abs(i - m) * 4 > il + 12), near = iw + w * 1.3 + 7;
    for (const s of [1, -1]) {
      const kai = beside(line, s * bank).map((p, i): P => { const d = Math.abs(i - m) * 4, z = Math.max(0, 1 - Math.max(0, d - il * 0.5) / 26), e = z * z * (3 - 2 * z) * (near - bank); const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * e * s, p[1] + ((b[0] - a[0]) / l) * e * s]; });
      for (const q of keepOff(kai, far, bank)) S.road(q, { bridge: false });
      for (let n = 1; n < 5; n++) for (const q of keepOff(beside(kai, s * grid * n), kai, grid * n)) S.road(q, { bridge: false, half: n % 2 ? 2 : 2.5 });
    }
    for (let i = 5 + r.int(4), n = 0; i < line.length - 4; i += r.between(8, 11), n++) {
      const a = line[i - 1], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, c = line[i], isle = Math.abs(i - m) * 4 < il + 12; if (isle) continue; const over = n % 3 !== 2;
      for (const s of [1, -1]) { const far = bank + grid * r.between(2, 4); S.road([[c[0] + nx * s * (over ? 0 : bank), c[1] + ny * s * (over ? 0 : bank)], [c[0] + nx * s * far, c[1] + ny * s * far]], { half: over ? 2.5 : 2 }); }
    }
    S.road([[ix - Math.sin(t) * -(near + 20), iy + Math.cos(t) * -(near + 20)], [ix - Math.sin(t) * (near + 20), iy + Math.cos(t) * (near + 20)]], { half: 2 });
    if (r.chance(0.6)) S.park(ix, iy, 40, 40); // the whole island is a garden, but only its own land counts
    S.parks = S.parks.map((p) => ({ ...p, rx: il + 2, ry: il + 2 })).filter(() => true);
    const side = r.chance(0.5) ? 1 : -1, P0 = line[r.between(7, 12)], P1 = line[line.length - r.between(8, 13)];
    S.park(Math.max(-84, Math.min(84, P0[0])), Math.max(-84, Math.min(84, P0[1] + side * r.range(48, 66))), r.range(24, 34), r.range(20, 30));
    S.seat(P1[0], P1[1], District.Spillway); S.seat(-80, o - side * 70); S.seat(0, o + 78); S.seat(0, o - 78); S.seat(84, o + 60); S.seat(84, o - 60); S.seat(P0[0], P0[1] + side * 56, District.Park);
  },

  // Ring roads around a park on a hill, streets like the spokes of a wheel, a straight canal that comes in from outside.
  ring(S, r) {
    const cx = r.range(-26, 26), cy = r.range(-26, 26), r0 = r.range(24, 31), R = [r0]; while (R[R.length - 1] < 190) R.push(R[R.length - 1] + r.range(27, 36));
    const ca = r.range(0, TAU), n = r.between(6, 8), g = r.range(0, TAU); S.water([[cx + Math.cos(ca) * (R[1] + 10), cy + Math.sin(ca) * (R[1] + 10)], [cx + Math.cos(ca) * 230, cy + Math.sin(ca) * 230]], r.range(3, 4.4)); S.blob(cx + Math.cos(ca) * (R[1] + 14), cy + Math.sin(ca) * (R[1] + 14), 9, 9, T.Water);
    for (const [i, q] of R.entries()) S.road(arc(cx, cy, q, g, g + TAU), { half: i === 1 ? 3 : 2.5 });
    for (let i = 0; i < n; i++) { const a = g + (i / n) * TAU + r.range(-0.12, 0.12), from = i % 2 && n > 6 ? R[1] : R[0]; S.road([[cx + Math.cos(a) * from, cy + Math.sin(a) * from], [cx + Math.cos(a) * 240, cy + Math.sin(a) * 240]]); }
    for (let i = 0; i < n; i++) { const a = g + ((i + 0.5) / n) * TAU + r.range(-0.1, 0.1); S.road([[cx + Math.cos(a) * R[1], cy + Math.sin(a) * R[1]], [cx + Math.cos(a) * R[Math.min(R.length - 1, r.between(3, 4))], cy + Math.sin(a) * R[Math.min(R.length - 1, r.between(3, 4))]]], { half: 2 }); }
    S.blob(cx, cy, r0 - 3, r0 - 3, LAND, 2, [T.Sidewalk]); S.park(cx, cy, r0 + 4, r0 + 4); S.seat(cx, cy, District.Park);
    const ya = ca + Math.PI + r.range(-0.7, 0.7); S.seat(cx + Math.cos(ca) * 84, cy + Math.sin(ca) * 84, District.Spillway); S.seat(Math.max(-92, Math.min(92, cx + Math.cos(ya) * 100)), Math.max(-92, Math.min(92, cy + Math.sin(ya) * 100)), District.TrainYard);
    for (const d of [0.9, 1.8, 3.9, 4.8, 5.6]) S.seat(Math.max(-96, Math.min(96, cx + Math.cos(ca + d) * r.range(58, 96))), Math.max(-96, Math.min(96, cy + Math.sin(ca + d) * r.range(58, 96))));
  },

  // The land stops. Docks cut into the shore, piers with containers reach out, and the streets behind stand at an angle.
  harbour(S, r) {
    const shore = r.range(26, 44), n = r.between(3, 4), a = r.range(0.14, 0.42) * (r.chance(0.5) ? 1 : -1); S.grain = 0;
    S.blob(0, shore + 80, 140, 80, T.Water, 30); const w = 236 / n, dock: number[] = [];
    for (let i = 0; i < n; i++) { const x = -118 + w * (i + 0.5) + r.range(-6, 6), l = r.range(36, 62), pw = r.range(15, 20); S.blob(x, shore + l / 2 - 4, pw / 2, l / 2 + 5, LAND, 30, [T.Water]); S.yard(x, shore + l / 2 + 4, pw - 5, l - 14); if (r.chance(0.6)) S.blob(x + (r.chance(0.5) ? 1 : -1) * pw * 0.7, shore + l - 6, pw * 0.7, 7, LAND, 30, [T.Water]); dock.push(x); }
    const cut = r.int(n), bx = -118 + w * (cut + (cut ? 0 : 1)); S.blob(bx, shore - 13, r.range(8, 11), 20, T.Water, 30); // a basin inland
    S.road([[-E, shore - 7], [E, shore - 7]]); for (const x of dock) S.road([[x, shore - 7], [x, shore + 10]], { half: 2, name: false });
    // The town behind: a grid that never heard of the shore.
    const c = Math.cos(a), s = Math.sin(a), step = r.range(33, 39), top = -E, at = (u: number, v: number): P => [u * c - v * s, shore - 40 + u * s + v * c];
    for (let v = 0; v > -170; v -= step * r.range(0.9, 1.1)) S.road([at(-190, v), at(190, v)], { bridge: false, half: v ? 2.5 : 2 });
    for (let u = -150; u < 150; u += step * r.range(0.95, 1.35)) { const from = at(u, 34), to = at(u, -190); if (from[0] < -E && to[0] < -E) continue; S.road([from, to], { bridge: false }); } void top;
    // Nothing of that grid out on the piers.
    for (const x of [-60, 0, 60]) S.seat(x + r.range(-12, 12), shore - 4, x ? undefined : District.Spillway); S.seat(dock[r.int(n)], shore + 24, District.TrainYard);
    S.seat(-78, -52); S.seat(0, -40); S.seat(74, -56); S.seat(-30, -98); S.seat(60, -100); const px = r.range(-70, 70); S.park(px, -72, r.range(26, 38), r.range(22, 30)); S.seat(px, -72, District.Park);
  },

  // One very wide street with trees down its middle, straight across the city at a slant; all others stand square to it.
  boulevard(S, r) {
    const a = r.pick([r.range(0.3, 0.62), r.range(0.62, 0.95)]), o = r.range(-24, 24), c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): P => [u * c - (v + o) * s, u * s + (v + o) * c]; S.grain = 0;
    const [gx, gy] = S.to([c, s]), [zx, zy] = S.to([0, 0]); S.grain = Math.atan2(gy - zy, gx - zx);
    const cv = (r.chance(0.5) ? 1 : -1) * r.range(56, 64), cw = r.range(3, 4); S.water([at(-200, cv), at(200, cv)], cw);
    const u0 = r.range(-40, 40), rr = r.range(17, 21);
    for (const v of [-6.5, 6.5]) { S.road([at(-200, v), at(u0 - rr, v)], { half: 2.2, name: v < 0 }); S.road([at(u0 + rr, v), at(200, v)], { half: 2.2, name: false }); }
    { const [x, y] = at(u0, 0); S.road(arc(x, y, rr, 0, TAU), { half: 2.6, name: false }); S.square = S.to([x, y]); S.seat(x, y, District.Market); }
    const back = [-150, -112, -76, -39, 39, 76, 112, 150].map((v) => v + r.range(-4, 4)).filter((v) => Math.abs(v - cv) > 9.5); back.push(cv - 11, cv + 11);
    for (const v of back) S.road([at(-200, v), at(200, v)], { half: Math.abs(Math.abs(v) - 39) < 6 ? 2.5 : 2, bridge: false });
    for (const side of [1, -1]) for (let u = -170 + r.range(0, 30); u < 170; u += r.range(32, 44)) { if (Math.abs(u - u0) < 12) { S.road([at(u0, side * rr), at(u0, side * 190)]); continue; } S.road([at(u, side * 6.5), at(u, side * (r.chance(0.75) ? 190 : 76))], { half: 2 }); }
    // The strip between the two halves is green.
    const line = (u1: number, u2: number) => S.brush([at(u1, 0), at(u2, 0)].map((p) => S.to(p)), 3.4, (i) => { if (S.tiles[i] === LAND) S.tiles[i] = T.Grass; }); line(-200, u0 - rr); line(u0 + rr, 200);
    const pu = r.range(50, 80) * (r.chance(0.5) ? 1 : -1), [px, py] = at(pu, -Math.sign(cv) * 76); S.park(Math.max(-90, Math.min(90, px)), Math.max(-90, Math.min(90, py)), 34, 34); S.seat(Math.max(-90, Math.min(90, px)), Math.max(-90, Math.min(90, py)), District.Park);
    for (const u of [-90, 0, 90]) { const [x, y] = at(u, cv); if (Math.abs(x) < 110 && Math.abs(y) < 110) S.seat(x, y, u ? undefined : District.Spillway); } for (const u of [-80, 80]) { const [x, y] = at(u, 0); S.seat(x, y); } S.seat(-90, 90); S.seat(90, -90);
  },

  // A railway yard right through the middle, with a few places to cross it. The two sides do not talk to each other.
  sidings(S, r) {
    const o = r.range(-26, 26), belly = r.range(19, 26), throat = r.range(7, 10), bx = r.range(-40, 40), top: P[] = [], low: P[] = [];
    const half = (x: number) => { const z = Math.max(0, 1 - Math.abs(x - bx) / 105); return throat + (belly - throat) * z * z * (3 - 2 * z); };
    for (let x = -E; x <= E; x += 6) { top.push([x, o - half(x) - 5]); low.push([x, o + half(x) + 5]); }
    const cs = r.chance(0.5) ? 1 : -1, canal = (cs > 0 ? low : top).map(([x, y]) => [x, y + cs * 12] as P); S.water(canal, r.range(2.8, 3.8));
    S.road(top); S.road(low); S.road(canal.map(([x, y]) => [x, y + cs * 10] as P), { half: 2 });
    for (let x = -E; x <= E; x++) S.brush([S.to([x, o - half(x) - 1]), S.to([x, o + half(x) + 1])], 0.8, (i) => { if (S.tiles[i] === LAND || S.tiles[i] === T.Sidewalk) { S.tiles[i] = T.Gravel; } });
    // Crossings: four, never evenly.
    const cross: number[] = []; for (let i = 0; i < 4; i++) cross.push(-88 + i * 58 + r.range(-13, 13)); for (const x of cross) S.road([[x, o - half(x) - 6], [x, o + half(x) + 34]]);
    for (const x of cross) S.road([[x, o + half(x) + 6], [x, o - half(x) - 34]], { name: false });
    // North: a plain grid. South: the same, but somebody leaned on it.
    const step = r.range(31, 37), a = r.range(0.16, 0.4) * (r.chance(0.5) ? 1 : -1), up = cs > 0 ? -1 : 1; const edge = (x: number, s: number) => o + s * (half(x) + 6);
    for (let y = o + up * (belly + 38); Math.abs(y) < 116; y += up * step) S.road([[-E, y], [E, y]], { bridge: false });
    for (let x = -112 + r.range(0, 16); x < 116; x += step * r.range(0.9, 1.25)) S.road([[x, edge(x, up)], [x, up * E]], { bridge: false, half: 2 });
    const c = Math.cos(a), s = Math.sin(a), by = o - up * (belly + 34), at = (u: number, v: number): P => [u * c - v * s, by + u * s + v * c];
    const far = (p: P) => Math.sign(p[1] - (o - up * (half(Math.max(-E, Math.min(E, p[0]))) + 27))) === -up, part = (p: P, q: P) => { let run: P[] = []; for (let k = 0; k <= 60; k++) { const z: P = [p[0] + ((q[0] - p[0]) * k) / 60, p[1] + ((q[1] - p[1]) * k) / 60]; if (far(z)) run.push(z); else if (run.length) break; } if (run.length > 4) S.road([run[0], run[run.length - 1]], { bridge: false }); };
    for (let v = 0; v < 200; v += step) part(at(-200, -up * v), at(200, -up * v)); for (let u = -180; u < 180; u += step * r.range(0.95, 1.3)) part(at(u, -up * 0), at(u, -up * 200));
    S.seat(bx, o, District.TrainYard); S.seat(-bx, o + cs * (belly + 22), District.Spillway); const px = r.range(-70, 70), py = r.chance(0.5) ? -86 : 86; S.park(px, py, r.range(28, 40), r.range(20, 27)); S.seat(px, py, District.Park);
    for (const [x, y] of [[-80, -80], [10, -84], [84, -78], [-84, 80], [0, 82], [80, 84]]) S.seat(x, y);
  },

  // Water where the streets should be. Islands with houses, quays all round them, bridges everywhere.
  canals(S, r) {
    const bend = (p: number, v: boolean): P[] => { const q: P[] = []; for (let k = -150; k <= 150; k += 30) q.push(v ? [p + r.range(-8, 8), k] : [k, p + r.range(-8, 8)]); return curve(q, 5); };
    const nx = r.between(3, 4), ny = r.between(3, 4), X = Array.from({ length: nx }, (_, i) => -118 + (236 / nx) * (i + 0.5) + r.range(-7, 7)), Y = Array.from({ length: ny }, (_, i) => -118 + (236 / ny) * (i + 0.5) + r.range(-7, 7)), wide = r.int(nx);
    const cv = X.map((x) => bend(x, true)), ch = Y.map((y) => bend(y, false)); cv.forEach((p, i) => S.water(p, i === wide ? 5.6 : r.range(2.7, 3.6))); ch.forEach((p, i) => { if (ny > 3 && i === 1 && r.chance(0.5)) S.water(p.slice(0, Math.floor(p.length * 0.6)), 3); else S.water(p, r.range(2.7, 3.6)); });
    // The big basin where two of them meet.
    const bx = X[r.int(nx)], by = Y[r.int(ny)]; S.blob(bx, by, r.range(11, 16), r.range(9, 13), T.Water, 3);
    const mid = (a: number[], i: number) => (i < 0 ? (-118 + a[0]) / 2 - 4 : i >= a.length - 1 ? (a[a.length - 1] + 118) / 2 + 4 : (a[i] + a[i + 1]) / 2);
    // Two real streets, the rest are lanes from bridge to bridge.
    const sv = r.between(0, nx - 2), sh = r.between(0, ny - 2);
    for (let i = -1; i < nx; i++) { const x = mid(X, i); if (i === sv) S.road(bend(x, true)); else for (let j = -1; j < ny; j++) { const x1 = x + r.range(-9, 9), y0 = j < 0 ? -E : Y[j] - 2, y1 = j >= ny - 1 ? E : Y[j + 1] + 2; S.road(curve([[x1, y0 - 9], [x1 + r.range(-3, 3), (y0 + y1) / 2], [x1 + r.range(-5, 5), y1 + 9]], 6), { half: 1.7, lane: true }); } }
    for (let i = -1; i < ny; i++) { const y = mid(Y, i); if (i === sh) S.road(bend(y, false)); else for (let j = -1; j < nx; j++) { const y1 = y + r.range(-9, 9), x0 = j < 0 ? -E : X[j] - 2, x1 = j >= nx - 1 ? E : X[j + 1] + 2; S.road(curve([[x0 - 9, y1], [(x0 + x1) / 2, y1 + r.range(-3, 3)], [x1 + 9, y1 + r.range(-5, 5)]], 6), { half: 1.7, lane: true }); } }
    const gi = r.between(0, nx), gj = r.between(0, ny), gx = mid(X, gi - 1), gy = mid(Y, gj - 1); S.park(gx, gy, 30, 28); S.seat(gx, gy, District.Park); S.seat(bx, by, District.Spillway); spread(S, r, 7, 58);
  },

  // Round places with straight avenues between them, and houses in the shape of a slice of cake.
  star(S, r) {
    const n = r.between(5, 6), c: P = [r.range(-22, 22), r.range(-22, 22)], g = r.range(0, TAU), hub: { p: P; r: number }[] = [{ p: c, r: r.range(15, 19) }];
    for (let i = 0; i < n; i++) { const a = g + (i / n) * TAU + r.range(-0.16, 0.16), d = r.range(66, 88); hub.push({ p: [Math.max(-92, Math.min(92, c[0] + Math.cos(a) * d)), Math.max(-92, Math.min(92, c[1] + Math.sin(a) * d))], r: r.range(9, 13) }); }
    S.square = S.to(c);
    // A canal cuts one corner off and ends in a round basin.
    const w = 1 + r.int(n), w2 = 1 + (w % n), A = hub[w].p, B = hub[w2].p, mx = (A[0] + B[0] + c[0]) / 3, my = (A[1] + B[1] + c[1]) / 3, ox = (A[0] + B[0]) / 2 - c[0], oy = (A[1] + B[1]) / 2 - c[1], ol = Math.hypot(ox, oy);
    S.blob(mx, my, 12, 12, T.Water); S.water([[mx, my], [mx + (ox / ol) * 170, my + (oy / ol) * 170]], r.range(3, 4));
    const ave = (p: P, q: P, half: number, bridge = true) => S.road([p, q], { half, bridge });
    for (let i = 1; i <= n; i++) { ave(c, hub[i].p, i % 2 ? 3 : 2.5); ave(hub[i].p, hub[1 + (i % n)].p, 2.5); }
    for (let i = 1; i <= n; i++) { const p = hub[i].p, a = Math.atan2(p[1] - c[1], p[0] - c[0]); for (const d of r.chance(0.5) ? [-0.75, 0.75] : [-1.1, 0, 1.1]) ave(p, [p[0] + Math.cos(a + d) * 170, p[1] + Math.sin(a + d) * 170], 2.5, true); }
    // Half way out a second web of smaller streets.
    for (let i = 1; i <= n; i++) { const p = hub[i].p, q = hub[1 + (i % n)].p, k = r.range(0.48, 0.6); ave([c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k], [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k], 2, false); }
    for (const [i, h] of hub.entries()) { S.road(arc(h.p[0], h.p[1], h.r, 0, TAU), { name: false }); const t = i === 0 || r.chance(0.6) ? T.Plaza : T.Grass; if (h.r > 10) S.blob(h.p[0], h.p[1], h.r - 3.4, h.r - 3.4, t, 2, [LAND, T.Road]); S.seat(h.p[0], h.p[1], i === 0 ? District.Market : undefined); }
    S.seat(mx + ox * 0.5, my + oy * 0.5, District.Spillway); const pi = 1 + ((w + 1 + r.int(n - 2)) % n), p = hub[pi].p, a = Math.atan2(p[1] - c[1], p[0] - c[0]); const px = Math.max(-90, Math.min(90, p[0] + Math.cos(a + 0.5) * 32)), py = Math.max(-90, Math.min(90, p[1] + Math.sin(a + 0.5) * 32)); S.park(px, py, 30, 30); S.seat(px, py, District.Park);
  },
};
