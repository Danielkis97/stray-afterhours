// Brother Bass, the sound monk: a ball on short legs. A frog hood as wide as his body with two sleepy eyes on top, a
// broad calm face in its open mouth, headphones like dinner plates, prayer beads as big as fists over a pale belly.
import { type Hero, type Ctx, type HPose, glow, alpha, TAU } from "./hero";
import { FROG as FROG0 } from "./hero_frog";
import { bend } from "./rig";

// Three clean tones and a line.
const cel = (line: string, shade: string, base: string, light: string) => [line, shade, shade, base, base, light];
/** Recolour an ellipse of the part being painted: a belly, a lining. */
function tint(c: Ctx, x: number, y: number, rx: number, ry: number, mat: number) {
  for (let j = -ry; j <= ry; j += 0.5) for (let i = -rx; i <= rx; i += 0.5) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) c.g.px(x + i, y + j, { mat, own: true });
}
// He stands wide in every move the others share.
const wide = (p: HPose, k = 6.6): HPose => ({ fx: p.fx - k, gx: p.gx + k });

export const FROG: Hero = {
  ...FROG0,
  build: { leg: 9.6, torso: 12, hip: 7.6, chest: 8.4, arm: 14, armR: 2.7, legR: 3.4, hrx: 15, hry: 8.6, neck: 6.5, shW: 12, hipW: 6.6, foot: 4.4, head: 1 },
  mats: (g) => {
    const m = FROG0.mats(g), robe = g.mat(cel("#141052", "#2446b8", "#3f7cf4", "#8cc4ff")), skin = g.mat(cel("#4a1c30", "#9a5a48", "#cf8c62", "#f0b884"));
    const belly = g.mat(cel("#5a5468", "#b8c0a0", "#f2f0c4", "#fffff0")), bead = g.mat(cel("#6a1c18", "#c4481c", "#ff8a24", "#ffd46a")); g.soften(bead, 0.62); g.soften(belly, 0.7);
    return { ...m, skin, hand: skin, top: robe, arm: robe, robe, hips: robe, leg: g.mat(cel("#0c0c26", "#262a50", "#3c4278", "#6a74b8")), frog: g.mat(cel("#0c3a34", "#249a48", "#55d048", "#b4f46a")), lip: g.mat(cel("#0a2c30", "#176a44", "#1f8248", "#2f9c50")), belly, bead, cord: g.mat(cel("#2a0c1c", "#4a1420", "#5a1a22", "#7a2a28")), shell: g.mat(cel("#2c2850", "#a8a4cc", "#ece8f4", "#ffffff"), 2) };
  },
  stance: { ax: -4.2, ay: 7.4, ab: 1, wa: 2.3, bx: 5.4, by: 1, bb: -1, fx: -10.6, gx: 11.4, py: 1.4 },
  carry: () => ({}),
  motion: {
    // nods to the beat, twice a loop: the knees give, the head falls after
    idle: (i, p) => { const d = [0, 1, 0.5, 0][i % 4], e = [0, 0.4, 1, 0.3][i % 4]; return { py: 1.4 + d * 1.6, hy: e * 1.2 - 0.2, hx: e * 0.6, tilt: (i < 4 ? 0.05 : -0.05) * e, cloth: e * 0.5 - 0.2, by: p.by - e * 0.8, blink: i === 6 ? 1 : 0 }; },
    // both feet at once: crouch, leap, tuck, land
    run: (i) => {
      const k = (a: number[]) => a[i];
      return { air: k([0, 0, 3.4, 6.4, 7.4, 5.6, 1.6, 0]), py: k([2.6, 3.4, -1, -0.4, 0, 0.4, 0.8, 2]), lean: k([0.12, 0.2, 0.3, 0.24, 0.14, 0.06, 0, 0.06]), px: k([0, 1, 1.6, 1, 0.4, 0, -0.6, -0.4]),
        fx: k([-6, -6.6, -10, -9, -7, -4.4, -4, -5]), gx: k([8, 7.6, 1, 0.6, 4, 8, 9.6, 8.8]), fy: k([0, 0, -1, 1.6, 2.6, 2, 0.4, 0]), gy: k([0, 0, 0.6, 2.6, 3, 1.6, 0.6, 0]), fa: k([0, 0.2, 1, 1.1, 0.7, 0.1, -0.3, 0]), ga: k([0, 0.2, 1, 1, 0.5, -0.2, -0.4, 0]),
        ax: k([-4.4, -5, -6, -6.4, -6.6, -6.4, -5.6, -4.6]), ay: k([6.6, 6, 6, 4, 1.4, 0.4, 2.6, 5.6]), wa: k([2.4, 2.6, 2.8, 3, 3.3, 3.5, 3.1, 2.6]), bx: k([5, 4.6, 6, 7, 7.4, 7, 6, 5.4]), by: k([4, 5, 3, 0, -3, -4, -1, 2]),
        hx: 0.6, hy: k([1.4, 1.6, 0.4, -0.6, -1, -1, -0.4, 0.8]), cloth: k([0.2, 0.4, 1.4, 1.6, 0.8, -0.2, -0.8, -0.2]), tilt: k([0.04, 0.08, 0, -0.06, -0.06, -0.02, 0.04, 0.06]) };
    },
    stop: (i, p) => { const k = [1, 0.7, 0.3, 0.1][i]; return { fx: -10.6 - 1.4 * k, gx: 11.4 + 3 * k, py: 1.4 + 1.8 * k, ay: p.ay - 3 * k, by: 0.6 - 2 * k, bx: 5.4 + 2 * k, cloth: -1.4 * k }; },
    // a flat leap on the belly, legs kicked out behind
    dash: (i) => ({ air: 3 + (i % 2), lean: 0.42, px: 1, py: -1, fx: -13, fy: 5.4, fa: 1.3, gx: -8, gy: 3 + (i % 2), ga: 1.3, ax: -7, ay: 5 + (i % 2), wa: 2.9, bx: 8, by: -2 - (i % 2), hx: 2.4, hy: 2.4, cloth: 1.8 }),
    hurt: (i, p) => wide(p), die: (i, p) => ({ ...wide(p, 3), air: p.air + 12 * Math.sin(Math.min(1.57, -p.rot)), wa: 0.6 }),
    // he calls the sound sitting on air, legs crossed, arms wide
    ult: (i, p): HPose => { if (i > 2 && i < 9) return { air: p.air + 3, py: 1, fx: 5, gx: -2.6, fy: 1.4, gy: 0.4, fa: 0, ga: 0, ax: -7, ay: -3, wa: -2, bx: 9, by: -5 }; return { ...wide(p), ax: -4.4, ay: 5, bx: 6, by: 3 }; },
    victory: (i, p) => ({ ...wide(p), ax: -4.4 - 4 * p.mo, ay: 6.4 - 12 * p.mo, wa: 2.4 + p.mo, bx: 5 + 3 * p.mo, by: 4 - 10 * p.mo }),
  },
  leg: (c, side) => {
    // bowed legs of a wrestler, slippers with three toes
    const { g, M, p } = c, h = side ? c.LB : c.LA, a = side ? c.FB : c.FA, t = side ? p.ga : p.fa, k = bend(h[0], h[1], a[0], a[1], 4.8, 4.8, side ? -1 : 1), co = Math.cos(t), si = Math.sin(t);
    g.limb(h[0], h[1], k[0], k[1], 4, 3.8, M.leg); g.limb(k[0], k[1], a[0], a[1] - 1.4, 3.8, 3, M.leg);
    g.begin(side ? 1.8 : 2.6); g.limb(a[0] - 1.6, a[1] - 0.6, a[0] + co * 4.6, a[1] - 0.2 + si * 4.6, 2.2, 1.8, M.frog);
    for (const d of [2.6, 4.4, 6]) g.px(a[0] + co * d, a[1] + 0.8 + si * d, { em: "#0c3a34" });
    return true;
  },
  torso: (c) => {
    const { g, M, p } = c, b = c.tp(0.6, 5.4), full = p.wb * 1.2;
    g.begin(3.2); g.blob(b[0], b[1], 15.2 + p.br * 0.3 + full, 10.8 + full * 0.5, M.robe);
    const v = c.tp(2.8, 5); tint(c, v[0], v[1], 8 + full, 10.4, M.belly);
    // the beads lie on the belly and swing after him
    const row = [[-9.4, 9], [15, 10], [-5.6, 2.8], [11.8, 3], [3.2, 0]].map(([a, y]) => c.tp(a - p.cloth * 0.8 * (1 - y / 12), y));
    for (const q of row) { g.begin(3.5); g.blob(q[0], q[1], 4.1, 4.1, M.cord); }
    const L = c.look && c.look.rank >= 2 ? c.look : null;
    row.forEach((q, i) => {
      g.begin(3.7); g.blob(q[0], q[1], 3.2, 3.2, M.bead); g.px(q[0] - 1.6, q[1] - 1.6, { em: "#fff2b0" });
      // awakened, the beads light up like lamps, one after the other
      if (L) { const on = Math.floor(p.t) % 5 === [0, 4, 1, 3, 2][i]; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y); if (d <= 3) g.px(q[0] + x, q[1] + y, { own: true, em: alpha(on ? L.cols[d < 2.6 ? 0 : 1] : x + y < -2 ? L.cols[0] : d < 2.6 ? L.cols[1] : L.cols[2], L.rank > 2 ? 1 : 0.8) }); } glow(c, q[0], q[1], 3, L.cols[1], 0.2, 8); }
    });
  },
  // wide sleeves that hang open at the wrist
  sleeve: (c, side) => {
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, x = e[0] + (h[0] - e[0]) * 0.72, y = e[1] + (h[1] - e[1]) * 0.72;
    // an arm away from the body lets its sleeve hang like a monk's: a deep bag of cloth, open along the outer edge
    const d = side ? 1 : -1, s = c.p.cloth * -1.1, low = Math.min(h[1] + (side ? 9.6 : 7), -2.4);
    if (side ? c.p.by < 5 : c.p.ax < 0) { g.slab([[e[0], e[1] - 1], [h[0] + d * 1.4, h[1] - 0.6], [h[0] + d * 5 + s, low - 0.6], [h[0] - d * 5 + s, low]], M.robe, 2); g.limb(h[0] + d * 1.6, h[1] + 1.4, h[0] + d * 4.8 + s, low - 1.2, 1.1, 1.3, M.lip); }
    g.limb(e[0], e[1], x, y, 2.8, 3.9, M.robe); g.blob(h[0] - (h[0] - x) * 0.5, h[1] - (h[1] - y) * 0.5, 2.9, 2.9, M.lip);
  },
  // the free hand is raised, palm open, as in prayer
  farHand: (c) => { const { g, M, HB, p } = c; g.blob(HB[0], HB[1], 2.2, 2.4, M.hand); if (p.by < 5) g.limb(HB[0], HB[1], HB[0] + 0.8, HB[1] - 3.4, 1.7, 1.3, M.hand); return true; },
  head: (c) => {
    const { g, p, M, H, hp } = c, tilt = p.tilt, L = c.look, lit = L ? L.cols[1] : "#a8ff6a", o = hp(4, 2.6), X = Math.round(o[0]), Y = Math.round(o[1]), wake = p.eye === 1;
    // far cup, the hood, the band over it
    g.begin(4.6); const fc = hp(19.6, 1.8); g.blob(fc[0], fc[1], 5.6, 8.6, M.shell);
    g.begin(4.8); let q = hp(-16, 0); for (let a = 0.2; a < 3.2; a += 0.2) { const n = hp(0.8 - Math.cos(a) * 16.8, -Math.sin(a) * 9.4); g.limb(q[0], q[1], n[0], n[1], 1.4, 1.4, M.shell); q = n; }
    g.begin(5); g.blob(H[0], H[1], 16.8, 9.4, M.frog, tilt);
    // the eyes of the hood, lids half down
    for (const [ex, r] of [[-6.4, 5.4], [7, 5.1]]) {
      g.begin(5.4); const e = hp(ex, -9.6); g.blob(e[0], e[1], r, r, M.frog, tilt);
      const x = Math.round(e[0]) - 3, y = Math.round(e[1]) - 1 + (wake ? -1 : 0);
      g.stamp(x, y, wake ? [".wwwww.", "wwwKKKw", "wwwKKKw", "wwwKKKw", ".wwwww."] : ["LLLLLLL", "wwwKKKw", "wwwKKKw", ".wwwww."], { L: { em: "#0c3a34" }, w: { em: "#fffbe6" }, K: { em: L && L.rank >= 2 ? L.cols[1] : "#14111f" } });
    }
    // the open mouth of the hood is his face
    g.begin(5.6); const f = hp(3, 2.4); g.blob(f[0], f[1], 12, 6.8, M.lip, tilt); g.blob(f[0] + 0.4, f[1] + 0.5, 11, 5.6, M.skin, tilt);
    const key = { L: { em: "#1c1024" }, n: { tone: -0.3 }, m: { em: "#5a1626" }, r: { em: "#e8586a" }, t: { em: "#ffffff" }, g: { em: L ? L.cols[0] : "#c8ff5a" } };
    const eye = p.eye === 2 ? [["LL....", "..LL..", "LL...."], ["..LL", "LL..", "..LL"]] : p.eye === 3 ? [[".LLLL.", "LL..LL"], [".LLL.", "LL.LL"]] : wake ? [["LLLLLL", "LgggLL"], ["LLLLL", "LgggL"]] : [["......", "LL..LL", ".LLLL."], [".....", "LL.LL", ".LLL."]];
    g.stamp(X - 7, Y - 2, eye[0], key); g.stamp(X + 2, Y - 2, eye[1], key);
    g.stamp(X, Y, [".", "n"], key);
    if (p.mo > 0.4) g.stamp(X - 5, Y + 1, [".mmmmmmmm.", "mttttttttm", "mmmmmmmmmm", ".mrrrrrrm.", "..mmmmmm.."], key); else g.stamp(X - 5, Y + 2, ["m.........m", ".mmmmmmmmm."], key);
    // a breath blows the throat up like a drum
    if (p.wb > 0.1) { const t = hp(4, 10 + p.wb * 2); g.begin(5.8); g.blob(t[0], t[1], 5.4 + p.wb * 4, 1.6 + p.wb * 5, M.belly); }
    // near cup, its ring beats
    g.begin(6); const nc = hp(-18.4 + 6 * Math.abs(Math.sin(p.rot)), 1.8); g.blob(nc[0], nc[1], 7.4, 9.2, M.shell, tilt);
    g.begin(6.2); g.blob(nc[0] - 0.4, nc[1], 4.6, 5.8, M.dark, tilt);
    const beat = Math.floor(p.t) % 4 === 1; g.stamp(nc[0] - 3.4, nc[1] - 4, ["..ooo..", ".o...o.", "o..O..o", "o.O.O.o", "o.O.O.o", "o.O.O.o", "o..O..o", ".o...o.", "..ooo.."], { o: { em: lit }, O: { em: beat ? (L ? L.cols[0] : "#f0ffb0") : "#2e7a4a" } });
    glow(c, nc[0], nc[1], 4, L ? lit : "#8cf05a", (beat ? 0.5 : 0.3) + (L ? L.rank * 0.08 : 0), 9);
  },
  front: (c) => FROG0.front!({ ...c, hp: (x, y) => c.hp(x + 1, y + 1.2) }),
  // Awakened: the wall of sound, an equaliser that dances in an arc behind him.
  wake: (c) => {
    const { g, p, C, look } = c, [c0, c1, c2] = look!.cols;
    for (let k = 0; k < 15; k++) { const a = Math.PI * (0.92 + (k / 14) * 1.16), h = 4 + Math.round(4.4 * Math.abs(Math.sin((p.t / 8) * TAU + k * 1.7)) + (k % 3)); for (let j = 0; j < h; j++) for (const s of [0, 1]) if (j % 3 !== 2) { const r = 24 + j; g.px(C[0] - 1 + Math.cos(a) * r - Math.sin(a) * s, C[1] - 9 + Math.sin(a) * r * 0.94 + Math.cos(a) * s, { air: true, em: j > h - 3 ? c0 : j > h / 2 ? c1 : c2 }); } }
  },
  // Mic to the mouth, a breath that fills belly and throat, then the drop.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 9.4, ay: 0.4, wa: -0.5, wb: 0.4, bx: 5, by: 1, py: 1.6, hy: -0.4 },
      { ax: 9.8, ay: 1, wa: -0.4, lean: -0.1, wb: 1, bx: 7, by: 0, hy: -1, hx: -0.8, eye: 2, py: 1.2 },
      { ax: 11, ay: -1, wa: -0.4, lean: 0.12, px: 1, wb: 0.4, bx: 8, by: -3, mo: 1, eye: 1, e: 0.22, py: 2.6, fx: -11, gx: 12, hx: 0.8, cloth: 1 },
      { ax: 11, ay: -1, wa: -0.4, lean: 0.16, px: 1.2, wb: 0, bx: 8.6, by: -4, mo: 1, eye: 1, e: 0.5, py: 3, fx: -11.4, gx: 12.4, hx: 1, cloth: 1.2 },
      { ax: 11, ay: -1, wa: -0.4, lean: 0.14, px: 1.2, bx: 8.4, by: -3.4, mo: 1, eye: 1, e: 0.78, py: 2.6, fx: -11.4, gx: 12.4, hx: 0.8, cloth: 0.6 },
      { ax: 10.4, ay: 0, wa: -0.5, lean: 0.08, px: 0.6, bx: 7, by: -1, mo: 1, e: 1.05, py: 2, fx: -11, gx: 12 },
      { ax: 3, ay: 3, wa: 0.6, bx: 6, by: 0, eye: 3, cloth: -0.6 },
      { ax: -2.6, ay: 6, wa: 1.8, eye: 3 },
    ][i] as HPose),
  },
  // Nods to a beat only he can hear and flips the mic.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, b = Math.abs(Math.sin(k * TAU * 1.5)), s = Math.sin(k * Math.PI); return { hy: b * 1.4, py: 1.4 + b * 1.4, tilt: 0.08 * Math.sin(k * TAU), ax: -4.4 - s * 1.6, ay: 6.4 - s * 5, wa: 2.5 + (i > 1 && i < 7 ? k * TAU : 0), eye: 3, cloth: b - 0.4, t: i }; },
  },
};
