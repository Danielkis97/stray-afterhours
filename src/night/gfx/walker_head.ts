// Heads of the figures of the open world: skull and jaw, ears, horns and what else tells a cat from a dragon, and the solid
// things worn on the face. The face itself is set by hand in walker_face.
import { PITCH, type V3 } from "./walker_rig";
import { type Ctx, HASH, chain } from "./walker_parts";

// ---------------------------------------------------------------- skull, ears, horns
export function skull(c: Ctx) {
  const { g, M, hp, H, p } = c, k = c.B.head, sd = c.face === "side";
  g.begin(0);
  // neck, then the skull, then the jaw tapering to the chin
  g.limb(c.tp(0, c.B.torso - 0.6, -0.2), hp(0, 3, -0.8), 2.1, 2, M.skin);
  g.begin(0.6);
  g.ball(H, 6.7 * k, 6.6 * k, 6.4 * k, M.skin, p.tilt);
  g.limb(hp(0, 1.6, sd ? 1.3 : 1), hp(0, 4.6, sd ? 2 : 1.6), 6 * k, 3.5 * k, M.skin);
}
type EarKind = "up" | "side" | "hide";
/** Ears, horns and feelers. Two sides, each a small solid that turns with the head. */
/** The outline of an ear: a triangle with sides that swell a little. */
const leaf = (a: V3, t: V3, b: V3, k: number): V3[] => { const m = (p: V3, q: V3, o: V3): V3 => [0, 1, 2].map((i) => (p[i] + q[i]) / 2 + ((p[i] + q[i]) / 2 - o[i]) * k * 1.4) as V3; return [a, m(a, t, b), t, m(t, b, a), b]; };
export function ears(c: Ctx, how: EarKind) {
  if (how === "hide") return;
  const { g, M, p, hp } = c, A = c.kind, dy = how === "side" ? 3 : 0, dx = how === "side" ? 1.6 : 0, e = p.ear, backs = c.face === "back" ? -1 : 1;
  for (const s of [-1, 1]) {
    const P = (x: number, y: number, z: number): V3 => hp(s * (x + dx), y + dy, z);
    /** A pointed shell with a coloured inside. */
    const shell = (x: number, y: number, r: number, tx: number, ty: number, mat: number, inner = M.inner, z = -0.6, k = 0.52) => {
      const a = P(x - r, y, z + 0.8), b = P(x + r, y + r * 0.75, z - 0.6), t = P(tx, ty, z), m: V3 = [(a[0] + b[0] + t[0]) / 3, (a[1] + b[1] + t[1]) / 3 + 0.5, (a[2] + b[2] + t[2]) / 3], q = (v: V3, f: number): V3 => [m[0] + (v[0] - m[0]) * f, m[1] + (v[1] - m[1]) * f, m[2] + (v[2] - m[2]) * f + 1];
      g.begin(1.2); g.plate(leaf(a, t, b, 0.13), mat, 1.2, backs < 0 ? -0.08 : 0); if (backs > 0) { g.begin(1.4); g.plate([q(a, k), q(b, k), q(t, k + 0.06)], inner, 0.5, -0.12); }
    };
    const twitch = s < 0 ? e : e * 0.4, flat = how === "side";
    if (flat && (A === "whiskered" || A === "fox" || A === "wolf" || A === "owl")) { shell(5.6, -2.8, 2, 12 , -4.6 - twitch, M.fur, A === "whiskered" ? M.inner : M.fur2, -0.6, 0.55); continue; }
    if (flat && A === "longear") { const a = P(5, -4, -0.4), m = P(8.2, 0.4, 0), t = P(8.8, 7 - Math.max(0, p.wind) * 1.4, -1); t[0] += c.w[0] * 0.9; g.begin(1.3); g.limb(a, m, 1.8, 2.2, M.fur); g.limb(m, t, 2.2, 1.4, M.fur); if (backs > 0) { g.begin(1.5); g.limb([m[0], m[1], m[2] + 2], [t[0], t[1] - 1, t[2] + 2], 1, 0.7, M.inner); } continue; }
    if (A === "whiskered") { shell(4.5, -4.8, 3.8, 7 + twitch * 0.8, -14.6 - twitch * 0.4, M.fur, M.inner, -0.6, 0.58); }
    else if (A === "fox") { shell(4.7, -4.8, 3.9, 7.4 + twitch, -15.8, M.fur, M.fur2, -0.6, 0.6); g.begin(1.6); g.limb(P(6.9 + twitch, -13, -0.4), P(7.4 + twitch, -15.6, -0.4), 1.3, 0.5, M.furd); }
    else if (A === "wolf") { shell(4.8, -4.6, 4.1, 7.8 + twitch, -14.8, M.fur, M.fur2, -0.6, 0.6); g.begin(1.1); g.limb(P(7, 1, -1), P(9, 4.4, -1.6), 1.9, 0.5, M.fur); }
    else if (A === "raccoon") { g.begin(1.2); const q = P(5.8, -7.4, -0.8); g.ball(q, 3.2, 3.3, 1.2, M.fur); if (backs > 0) { g.begin(1.5); g.ball([q[0], q[1] + 0.5, q[2] + 1], 1.9, 2, 0.8, M.furd); } }
    else if (A === "round") { g.begin(1.2); const q = P(6, -7.4 - twitch * 0.4, -0.8); g.ball(q, 3.7, 3.6, 1.3, M.fur); if (backs > 0) { g.begin(1.5); g.ball([q[0], q[1] + 0.6, q[2] + 1], 2.1, 2, 0.8, M.inner); } }
    else if (A === "dog") { const f = Math.max(0, -e) * 2.4 + Math.max(0, p.wind) * 0.8, a = P(4.6, -5.6, 0), b = P(8 + f * 0.8, -3.6 - f, -0.6), d = P(8.4 + f * 1.4, 1.4 - f * 2.4, -0.4); g.begin(1.6); g.limb(a, b, 1.9, 2.3, M.furd); g.limb(b, d, 2.3, 1.5, M.furd); }
    else if (A === "longear") {
      // the left one is folded at the tip, the right one stands
      const a = P(2.8, -5.4, -0.8), sw = c.w[0] * 0.5 + twitch * 0.6, m = P(4, -12.4, -1.2); m[0] += sw * 0.6;
      const t: V3 = s < 0 ? P(8.4, -14.6 + e, -1) : P(5, -19.4, -1.6); t[0] += sw * 1.4; t[1] += Math.max(0, p.wind) * 0.9;
      g.begin(1.2); g.limb(a, m, 1.9, 2.3, M.fur); g.limb(m, t, 2.3, 1.3, M.fur);
      if (backs > 0) { const up = (v: V3): V3 => [v[0], v[1], v[2] + 2.4]; g.begin(1.3); g.limb(up([a[0] + (m[0] - a[0]) * 0.3, a[1] + (m[1] - a[1]) * 0.3, a[2]]), up(m), 0.7, 1.1, M.inner); g.limb(up(m), up([m[0] + (t[0] - m[0]) * 0.75, m[1] + (t[1] - m[1]) * 0.75, t[2]]), 1.1, 0.5, M.inner); }
    }
    else if (A === "dragon") { g.begin(1.4); const a = P(3.4, -5.6, 0), b = P(5.6, -9, -2.4), d = P(6.2, -11.4, -5.6), t = P(7.4, -14.6, -7); g.limb(a, b, 1.7, 1.4, M.bone); g.limb(b, d, 1.4, 0.95, M.bone); g.limb(d, t, 0.95, 0.35, M.bone); for (const v of [b, d]) g.dot([v[0], v[1], v[2] + 2], { tone: -0.25 }); shell(6.6, -0.6, 1.5, 11.4, -3 - twitch, M.fur, M.inner, -1); }
    else if (A === "imp") { g.begin(1.4); const a = P(3.6, -5.4, 1), b = P(6.4, -9, 0.4), t = P(5, -13, 0); g.limb(a, b, 1.7, 1.25, M.furd); g.limb(b, t, 1.25, 0.35, M.furd); shell(6.8, 0, 1.3, 10.8, -2.4 - twitch, M.skin, M.skin, -1); }
    else if (A === "deer") { g.begin(1.4); const a = P(2.8, -5.8, -0.4), b = P(5, -10.4, -1), t = P(5.4, -15, -0.6), u = P(8.6, -12.8, -1); g.limb(a, b, 1, 0.85, M.wood); g.limb(b, t, 0.85, 0.4, M.wood); g.limb(b, u, 0.75, 0.4, M.wood); g.limb(a, P(5.2, -7.6, 1), 0.7, 0.35, M.wood); shell(6.4, -2.6, 1.7, 11.4, -4.2 - twitch * 1.2, M.fur, M.fur2, -1); }
    else if (A === "bull") { g.begin(1.4); const a = P(4.4, -4.8, 0), b = P(8.6, -6.4, 0), t = P(9.6, -11.4, 0.6); g.limb(a, b, 1.8, 1.4, M.bone); g.limb(b, t, 1.4, 0.35, M.bone); shell(6.6, -1.4, 1.4, 10.6, 0.8 - twitch, M.fur, M.inner, -1); }
    else if (A === "frog") { g.begin(1.4); const q = P(4.4, -7, 1.6); g.ball(q, 2.6, 2.5, 1.8, M.fur); if (backs > 0) { const z = q[2] + 4; g.stamp([q[0], q[1] - 1.4, z], ["ww", "dw", "dw"], { w: { em: "#fdf8ec" }, d: { em: "#1a1424" } }, 1, 0); } }
    else if (A === "robot") { g.begin(1.6); const q = P(6.8, -0.4, -0.6); g.ball(q, 1.9, 2.8, 1.8, M.steel); g.begin(1.8); g.ball([q[0] + s * 0.5 * backs, q[1], q[2] + 1.2], 0.95, 1.5, 0.8, M.accm); if (s > 0) { const a = P(6.8, -3, -0.8), t = P(7.8, -11.6, -1.4); g.limb(a, t, 0.55, 0.45, M.steel); g.ball(t, 1.2, 1.2, 1, M.accm); if (p.t % 4 < 2) g.glow(t, 2, c.C.accent, 0.5); } }
    else if (A === "moth") { g.begin(1.4); let v = P(2, -5.6, 2); for (let k = 0; k < 5; k++) { const n = P(3.2 + k * 1.5, -8 - k * 1.7 + k * k * 0.12, 2.6 - k * 0.3); g.limb(v, n, 0.7, 0.6, M.furd); g.dot([n[0], n[1], n[2] + 1], { make: true, mat: M.fur2 }, s, -1); v = n; } }
    else if (A === "owl") { g.begin(1.4); const a = P(4.4, -4.6, 0), t = P(8.8, -11 - twitch, -1.6); g.limb(a, t, 2, 0.5, M.fur); g.limb(P(5.4, -3.8, 0), P(9.6, -7.8, -1.6), 1.4, 0.4, M.furd); }
    else if (A === "smooth") { g.begin(0.8); g.ball(P(6.6, 1, -0.4), 1.2, 1.8, 1, M.skin); }
  }
}

// ---------------------------------------------------------------- tails
export function tail(c: Ctx) {
  const { M, p, dir, g } = c, A = c.kind, sit = p.seat ? 1 : 0, w = p.tail, up = Math.max(0, p.wind);
  const root = c.tp(0.6, 0.2, -c.prof(0)[1] - 0.2), D = (x: number, y: number, z: number) => dir(x, y, z);
  /** n bones, first out and down, then curling up and to one side so that one sees it past the legs from every side. */
  const curl = (n: number, seg: number, r0: number, r1: number, mat: number | ((i: number) => number), lift = 0.34, sideways = 0.5) => {
    g.begin(0); lift *= 1 - 0.5 * Math.min(1, up / 2.2); // it streams behind when they run
    return chain(c, root, D(0.35 + sit * 0.8, 0.55 - up * 0.3 - sit * 0.3, -1), n, seg, r0, r1, mat, (i) => D(sideways * (i < n * 0.6 ? 0.55 : -0.2) + 0.16 * Math.sin(w * 1.2 + i * 0.7), -lift * (i < 1 ? 0.3 : 1) + (i > n * 0.75 ? lift * 0.4 : 0), 0.1 * Math.sin(w + i * 0.8) + (i > n * 0.5 ? 0.08 : -0.05) - up * 0.1));
  };
  if (A === "whiskered") curl(11, 2.1, 1.35, 0.95, (i) => (i > 8 ? M.fur2 : M.fur), 0.3);
  else if (A === "raccoon") curl(7, 2.5, 2.1, 1.7, (i) => (i % 2 ? M.furd : M.fur), 0.3);
  else if (A === "fox") { const q = curl(4, 2.3, 1.5, 2.9, M.fur, 0.3, 0.7); g.limb(q[4], [q[4][0] + (q[4][0] - q[3][0]) * 1.3, q[4][1] + (q[4][1] - q[3][1]) * 1.3, q[4][2]], 3, 2.4, M.fur); const e: V3 = [q[4][0] + (q[4][0] - q[3][0]) * 1.4, q[4][1] + (q[4][1] - q[3][1]) * 1.4, q[4][2]]; g.limb(e, [e[0] + (q[4][0] - q[3][0]) * 1.3, e[1] + (q[4][1] - q[3][1]) * 1.2 - 0.8, e[2]], 2.4, 0.6, M.fluff); }
  else if (A === "wolf") { const q = curl(4, 2.2, 1.5, 2.6, M.fur, 0.16, 0.5), e = q[4], d: V3 = [e[0] - q[3][0], e[1] - q[3][1], e[2] - q[3][2]]; g.limb(e, [e[0] + d[0] * 1.8, e[1] + d[1] * 1.8, e[2] + d[2]], 2.5, 0.7, M.furd); }
  else if (A === "dog") chain(c, root, D(0.4 + w * 0.5, -0.5, -1), 5, 2, 1.8, 1.2, (i) => (i > 3 ? M.fur2 : M.fur), () => D(0.12 + w * 0.12, -0.46, 0.46));
  else if (A === "dragon") { const q = curl(8, 2.7, 2.7, 0.8, M.fur, 0.24, 0.6); for (let i = 1; i < 8; i++) { g.begin(1); const v = q[i]; g.limb([v[0], v[1] - 1.6, v[2]], [v[0] - 0.6, v[1] - 3.4 + i * 0.12, v[2]], 0.8, 0.3, M.bone); } }
  else if (A === "imp") { const q = curl(10, 2.1, 0.95, 0.75, M.furd, 0.32, 0.6), e = q[10], b = q[9], dx = e[0] - b[0], dy = e[1] - b[1]; g.begin(0.5); g.plate([[e[0] - dy * 1.3, e[1] + dx * 1.3, e[2]], [e[0] + dx * 2.2, e[1] + dy * 2.2, e[2]], [e[0] + dy * 1.3, e[1] - dx * 1.3, e[2]]], M.furd, 0.8); }
  else if (A === "bull") { const q = curl(8, 2, 0.95, 0.7, M.fur, 0.1, 0.5); g.begin(0.4); g.ball(q[8], 1.7, 2, 1.4, M.hair); }
  else if (A === "longear") { g.begin(0.6); g.ball(c.tp(0, 0.2, -c.prof(0)[1] - 1.4), 2.6, 2.5, 2.2, M.fluff); }
  else if (A === "round") { g.begin(0.6); g.ball(c.tp(0, 0.6, -c.prof(0)[1] - 0.8), 2, 1.9, 1.6, M.fur); }
  else if (A === "deer") { g.begin(0.6); g.limb(c.tp(0, 1, -c.prof(0)[1] - 0.4), c.tp(0, 2.8 + w * 0.3, -c.prof(0)[1] - 2), 1.6, 0.6, M.fluff); }
  else if (A === "robot") { const q = curl(7, 2.1, 0.7, 0.7, M.dark, 0.26, 0.5), e = q[7]; g.begin(0.4); g.ball(e, 1.4, 1.4, 1.2, M.steel); }
  else if (A === "moth") { g.begin(0.4); g.limb(c.tp(0, 0.4, -c.prof(0)[1]), c.tp(0, -3.4, -c.prof(0)[1] - 2.6), 2, 0.9, M.fluff); }
  void HASH;
}

// ---------------------------------------------------------------- worn on the face
/** A moustache: two brushes under the nose, turned up at the ends. */
function whiskers(c: Ctx, up: number) {
  const { g, M, hp } = c, far = c.face === "side", k = c.B.head; for (const s of [-1, 1]) { const a = hp(s * 0.5, 2.6, 6.6), m = hp(s * 2.7, 3.3, 6), t = hp(s * 4.4, 3 - up * 1.2, 5); g.begin(far && s > 0 ? 1.4 : 1.8); g.limb(a, m, 1.05 * k, 1 * k, M.hair); g.limb(m, t, 0.95 * k, 0.4 * k, M.hair); }
}
export function faceWear(c: Ctx) {
  const id = c.L.face; if (id === "none") return;
  const { g, M, hp } = c, fr = c.face === "front", bk = c.face === "back";
  /** A band round the head at height y, open where `has` says so. */
  const band = (y: number, h: number, mat: number, grow = 0.35) => { g.begin(1.2); g.ball(c.H, 6.7 * c.B.head + grow, 6.6 * c.B.head + grow, 6.4 + grow, mat, c.p.tilt, (_a, b, s) => (Math.abs(b * 6.6 - y + s.dx * 0) > h ? -1 : 0)); };
  if (bk) { if (["eyepatch", "bandit", "mask", "goggles", "visor", "facemask", "oni"].includes(id)) band(id === "facemask" ? 2.6 : -0.6, id === "visor" || id === "goggles" ? 0.9 : 0.55, id === "visor" ? M.dark : M.ink); return; }
  const k = c.B.head, low = (y: number) => (_a: number, _t: number, s: { x: number; y: number }) => (s.y - c.H[1] - c.H[2] * 0.26 < y * k ? -1 : 0);
  switch (id) {
    case "goggles": band(-0.6, 1, M.lea3); break;
    case "visor": band(-0.6, 0.8, M.dark, 0.2); break;
    case "facemask": g.begin(0.9); g.limb(hp(0, 2.4, fr ? 1.4 : 2), hp(0, 5, fr ? 2 : 3), 6.1 * k, 3.1 * k, M.dark, low(2.6)); break;
    case "oni": g.begin(0.9); g.limb(hp(0, 2.4, fr ? 1.4 : 2), hp(0, 5.2, fr ? 2 : 3), 6.2 * k, 3.4 * k, M.red, low(2.6)); break;
    // Beards are solid and lie on the jaw; the mouth is set on top of them.
    case "beard": g.begin(1); g.limb(hp(0, 3.4, fr ? 1.8 : 2.6), hp(0, 8.2, fr ? 3 : 4), 6.2 * k, 2.4 * k, M.hair, (_a, _t, s) => { const y = (s.y - c.H[1] - c.H[2] * PITCH) / k, x = Math.abs(s.x - c.H[0]) / k; s.tn = Math.sin(s.x * 1.5 + y * 0.9) > 0.5 ? -0.16 : 0.02; return y < (fr ? 5 - Math.max(0, x - 3) * 1.5 : 4.8 - Math.max(0, (c.H[0] - s.x) / k + 0.5) * 0.9) ? -1 : 0; }); whiskers(c, 0.4); break;
    case "tache": whiskers(c, 1); break;
    case "goatee": g.begin(1); g.limb(hp(0, 6.4, fr ? 4 : 5.2), hp(0, 9.6, fr ? 4.4 : 5.6), 1.7 * k, 0.6 * k, M.hair); break;
  }
}
