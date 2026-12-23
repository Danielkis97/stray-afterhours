// Anime Strays, part two: Alley Shade, Wyrm.
import { type Hero, tones, panel, seam, band, tri, leg, alpha, TAU } from "./hero";
import { HUMAN as HUMAN0 } from "./hero_human";
import { DRAGON as DRAGON0 } from "./hero_dragon";
import { lock, sway, face, skull, cap, fringe, coatTails, coatHems, scarf, cuffs } from "./anime";

// Alley Shade, the assassin: silver hair over one eye, half a mask, a violet scarf as long as she is tall.
export const HUMAN: Hero = {
  ...HUMAN0,
  build: { leg: 16.4, torso: 10, hip: 3.9, chest: 4.6, arm: 12.2, armR: 1.65, legR: 1.85, hrx: 7, hry: 6.7, neck: 5.5, shW: 4, hipW: 1.9, foot: 3.4 },
  mats: (g) => {
    const m = HUMAN0.mats(g);
    return { ...m, hair: g.mat(tones("#dcd8f0", "#4a3a82", "#ffffff", 0.7, 0.6)), skin: g.mat(tones("#f4c8a8", "#6a2c54", "#fff6ea", 0.72, 0.5)), scarf: g.mat(tones("#a03cf0", "#2c0860", "#f4c8ff", 0.78, 0.6)), trim: g.mat(tones("#8a5ad8", "#200a48", "#e8ccff", 0.8, 0.5)), leg: g.mat(tones("#2a2c48", "#08081a", "#98a0e0", 0.8, 0.42)) };
  },
  stance: { ...HUMAN0.stance, fx: -3.8, gx: 4.4, py: 0.5 },
  back: (c) => coatTails(c, c.M.cloak, c.M.trim, { drop: 11, w: 2.4 }),
  torso: (c) => {
    const { g, M, B } = c;
    // a high-collared tunic edged in violet, crossed straps with knives
    seam(c, 1.6, 0, 1.6, B.torso, 0, M.trim); seam(c, -2.8, 0.05, 1, B.torso - 1, -0.12);
    g.begin(3.4);
    const a0 = c.tp(-3.4, B.torso - 1), a1 = c.tp(3.8, 2.8); g.limb(a0[0], a0[1], a1[0], a1[1], 1, 1, M.leather, 0.5);
    for (const t of [0.25, 0.5, 0.75]) { const x = a0[0] + (a1[0] - a0[0]) * t, y = a0[1] + (a1[1] - a0[1]) * t; g.px(x, y - 1, { mat: M.steel }); g.px(x, y, { mat: M.steel }); }
    band(c, 1.8, M.leather, 1.2, 0.4);
    const bk = c.tp(1.4, 1.7); g.rect(bk[0] - 1, bk[1] - 1, 2, 2, { mat: M.gold });
    coatHems(c, M.cloak, 5.5, 1.8);
    scarf(c, M.scarf, 2, 10, 2.5);
    cuffs(c, M.leather, 2.2);
  },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    g.begin(4.3);
    for (const [x, y, dx, dy, r] of [[-3, -1, -6, 4.6, 2.4], [-3.4, -3, -8, 0, 2.2], [-2.6, 2, -4, 7, 2]] as number[][]) lock(c, [[x, y], [x + dx * 0.55 - w * 0.3, y + dy * 0.4], [x + dx - w * 0.8, y + dy - Math.max(0, w) * 0.6]], r, M.hair);
    skull(c, M.skin);
    face(c, { skin: M.skin, iris: "#8a3af0", light: "#e8a0ff", brow: "#8a80b8", glow: "#b05aff", masked: true });
    // the mask over mouth and nose
    for (let y = 2.8; y <= 7.4; y += 0.5) for (let x = -5; x <= 7; x += 0.5) { const q = c.hp(x, y); g.px(q[0], q[1], { mat: M.mask, own: true, em: undefined }); }
    for (let k = -3; k <= 6; k += 0.5) { const q = c.hp(k, 2.8); g.px(q[0], q[1], { mat: M.trim, own: true }); }
    for (let y = 3.4; y <= 6; y += 0.5) for (let x = 0; x <= 5; x += 0.5) { const q = c.hp(x, y); g.px(q[0], q[1], { em: "#2e2844", own: true }); }
    cap(c, M.hair, -0.14);
    fringe(c, M.hair, [[5, -5, 7.6, 2.2, 1.4], [2.4, -5.4, 5, 0.4, 1.7], [-5, -2.4, -5.2, 5, 1.7], [-1.4, -5, -3, -1, 1.5]]);
    for (const [x, y] of [[-3.4, -9.4], [0.6, -9.8], [-6.6, -7.6]]) lock(c, [[x * 0.5 - 0.4, -5.6], [x - w * 0.3, y]], 1.5, M.hair, 0.3, 6);
  },
  // Awakened: her shadow steps out from behind her, twice.
  echo: [-11, -19],
};

// Wyrm, the elementalist: dragon blood. Long teal hair, gold horns swept back, scaled arms, a gold pauldron, coral wings
// and a ridged tail; the breath comes from a human mouth now.
export const DRAGON: Hero = {
  ...DRAGON0,
  build: { leg: 15.8, torso: 10.6, hip: 4.2, chest: 5.1, arm: 12.2, armR: 1.85, legR: 2.05, hrx: 7, hry: 6.7, neck: 5.5, shW: 4.4, hipW: 2.1, foot: 3.4 },
  mats: (g) => {
    const m = DRAGON0.mats(g), robe = g.mat(tones("#1e4a62", "#060a24", "#8ae0e8", 0.8, 0.45));
    return { ...m, skin: g.mat(tones("#eebc98", "#5a2850", "#fff2e0", 0.72, 0.5)), hair: g.mat(tones("#2cb8a8", "#0c1c58", "#d8ffe8", 0.8, 0.6)), robe, top: robe, hips: robe, arm: g.mat(tones("#eebc98", "#5a2850", "#fff2e0", 0.72, 0.5)), fore: m.scale, leg: robe, shin: m.scale, shoe: m.scale, white: g.mat(tones("#f6eede", "#4a4470", "#ffffff", 0.7, 0.5)) };
  },
  stance: { ...DRAGON0.stance, fx: -3.8, gx: 4.2, wb: 0.3 },
  back: (c) => { DRAGON0.back!(c); coatTails(c, c.M.robe, c.M.wing, { drop: 11, w: 2.6 }); },
  leg: (c, side) => { leg(c, side); const a = side ? c.FB : c.FA; for (const k of [-0.8, 0.8]) c.g.px(a[0] + 5, a[1] + k + 0.6, { mat: c.M.horn, make: true }); return true; },
  torso: (c) => {
    const { g, p, M, B } = c;
    // crossed robe with a gold edge, a wide sash, the furnace glowing under the collar
    panel(c, M.skin, true, 1.2, 1.8, -0.18, 0.2, 5);
    for (let b = 1; b <= B.torso; b += 0.5) { const q = c.tp(1.2 - (b - 1) * 0.36, b), r = c.tp(1.8 + Math.max(0, b - 5) * 0.34, b); g.px(q[0], q[1], { mat: M.gold, own: true }); if (b > 5) g.px(r[0], r[1], { mat: M.gold, own: true }); }
    const gm = c.tp(1.6, 7.6), hot = 0.35 + p.wk * 0.6; g.px(gm[0], gm[1], { em: "#fff6c8" }); g.px(gm[0] - 1, gm[1], { em: "#ffb04a" }); g.px(gm[0] + 1, gm[1], { em: "#ffb04a" }); g.px(gm[0], gm[1] + 1, { em: "#ff7a2a" });
    g.lights.push({ x: gm[0], y: gm[1], z: 8, c: "#ff8a2a", p: hot, r: 13 });
    g.begin(3.4);
    band(c, 2, M.wing, 1.7, 0.4);
    const k = c.tp(2.2, 1.9); g.blob(k[0], k[1], 1.5, 1.5, M.gold);
    coatHems(c, M.robe, 7.5, 2.1);
    const s = c.tp(2.2, 1.4); g.begin(3.7); g.limb(s[0], s[1], s[0] + 0.6 - p.cloth, s[1] + 7.6, 1.2, 0.9, M.wing);
  },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    const horn = (x: number, y: number, z: number, k: number) => { g.begin(z); lock(c, [[x, y], [x - 4.4, y - 3.4 * k], [x - 9, y - 3.8 * k], [x - 12, y - 6.6 * k]], 1.7, M.gold, 0.3); };
    // hair to the waist
    g.begin(4.2);
    for (const [dx, dy, r] of [[-6, 14, 2.8], [-9, 9, 2.6], [-8.6, 3.4, 2.2], [-3.4, 16, 2.2]]) lock(c, [[-2.4, -1.6], [-2.4 + dx * 0.7 - w * 0.5, -1.6 + dy * 0.4], [-2.4 + dx - w * 1.2, -1.6 + dy - Math.max(0, w) * 1.6]], r, M.hair);
    horn(3.4, -5.4, 4.4, 1.1);
    skull(c, M.skin);
    face(c, { skin: M.skin, iris: "#e87a14", light: "#ffe25a", brow: "#14606a", fang: true, glow: "#ffb04a", mark: "#2cb8a8" });
    const e = c.hp(-4.6, 1.2); tri(c, [e[0] + 1, e[1] + 1.6], [e[0] + 1, e[1] - 1.6], [e[0] - 5, e[1] - 3], M.skin, 0.8);
    cap(c, M.hair);
    fringe(c, M.hair, [[5, -5, 7.6, 3, 1.4], [2.4, -5.2, 3, -1.8, 1.4], [-4.6, -2.4, -4.8, 7.4, 1.7], [-1.2, -5, -2.6, -1, 1.5]]);
    horn(-1.8, -6, 6.2, 1);
  },
  front: (c) => DRAGON0.front!({ ...c, hp: (x, y) => c.hp(x - 8.4, y + 0.6) }),
  // Awakened: both wings open all the time, their edges burning, and a horn crown of light.
  wake: (c) => { c.p.wb = Math.max(c.p.wb, 0.9 + 0.1 * Math.sin((c.p.t / 8) * TAU)); },
  wakeFront: (c) => {
    const { g, p, look } = c, [c0, c1] = look!.cols;
    for (let k = 0; k < 14; k++) { const a = Math.PI * (1.02 + (k / 13) * 0.96), q = c.hp(Math.cos(a) * 11 - 1, Math.sin(a) * 11 - 1), l = k % 2 ? 1 : 3 + Math.round(Math.sin((p.t / 8) * TAU + k)); for (let j = 0; j < l; j++) g.px(q[0] + Math.cos(a) * j, q[1] + Math.sin(a) * j, { air: true, empty: true, em: j ? c1 : c0 }); }
  },
};
