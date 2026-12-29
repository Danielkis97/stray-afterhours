// The four structures the gangs build in the city (owner 21.11.: "Gebäude, alles fitting machen"): a watch tower with
// a sentry and a sweeping lamp, a sandbagged mortar pit, a pirate radio mast with a blinking beacon and speakers, and
// the gang's stash of crates around a glowing strongbox. On the lit painter (gfx/rig) like everything else; four idle
// frames (structures cycle at two a second) and four frames for the wind-up, played while the structure tells.
import { Pix, mix } from "./pixel";
import { Rig, type Brush } from "./rig";
import type { CritterSprite } from "./critters";
import { atlasFrame, atlasPlain, shareGlow } from "./streetatlas";
import { carried, carry } from "./form";
import { pen } from "./surface";

const ramp = (c: string, dark = "#120c24", light = "#fff1cc", d = 0.84, l = 0.52) => [mix(c, dark, d), mix(c, dark, d * 0.62), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];
const em = (c: string): Brush => ({ em: c });
const air = (c: string): Brush => ({ air: true, em: c });
type Paint = (g: Rig, f: number, atk: number) => void;
type Str = { w: number; h: number; ay: number; paint: Paint };

const STR: Record<string, Str> = {
  // Lookout Tower: four timber legs with cross braces, a plank platform under a tin roof, a sentry rat at the rail
  // with a slingshot, and a lamp on the corner that sweeps the street (red when it has seen you).
  lookout: {
    w: 44, h: 68, ay: 64,
    paint: (g, f, atk) => {
      const wood = g.mat(ramp("#7a5a40")), dk = g.mat(ramp("#4a3a2e")), tin = g.mat(ramp("#8a8e98", "#10101c", "#e8f0ff", 0.8, 0.55), 3), rat = g.mat(ramp("#8a8490")), lamp = g.mat(ramp("#3a3e4a"), 3);
      g.begin(0.5); for (const x of [-9, 9]) g.limb(x * 0.8, -2, x * 0.6, -36, 1.3, 1.1, dk);
      g.begin(1); for (const x of [-13, 13]) g.limb(x, 0, x * 0.8, -36, 1.6, 1.3, wood);
      g.line(-12, -6, 11, -20, { tone: -0.15, mat: dk }, 2); g.line(12, -6, -11, -20, { tone: -0.1, mat: wood }, 2); g.line(-11, -22, 10, -33, { mat: wood }, 1); g.line(11, -22, -10, -33, { mat: dk }, 1);
      g.begin(2); g.slab([[-15, -34], [15, -34], [15, -38], [-15, -38]], wood, 1);
      // The sentry behind the rail.
      const up = atk > 0 ? 2 : 0, look = [0, 1, 0, -1][f % 4];
      g.begin(2.4); g.blob(look, -44 - up, 4, 4.5, rat); g.blob(look + 3, -46 - up, 2.6, 2, rat); g.blob(look - 2, -49 - up, 1.4, 1.8, rat); g.blob(look + 2, -49 - up, 1.4, 1.8, rat);
      g.stamp(look + 3, -47 - up, ["k"], { k: { em: atk > 0 ? "#ff4a4a" : "#1a1420" } });
      if (atk > 0) { g.begin(2.8); g.limb(look + 3, -42, look + 9, -46 - atk, 1, 0.8, rat); g.line(look + 8, -50 - atk, look + 10, -44 - atk, { make: true, mat: dk }); g.line(look + 8, -50 - atk, look + 5 - atk, -47, { air: true, em: "#e8e0c0" }); }
      g.begin(3); for (let x = -14; x <= 14; x += 4) g.limb(x, -38, x, -44, 0.8, 0.8, wood); g.slab([[-15, -43], [15, -43], [15, -45], [-15, -45]], wood, 0.8);
      g.begin(4); g.slab([[-18, -52], [18, -52], [12, -60], [-12, -60]], tin, 1.5);
      for (let x = -16; x <= 16; x += 3) g.line(x, -53, x * 0.7, -59, { tone: -0.2 });
      g.begin(0.6); g.limb(-14, -45, -14, -52, 0.8, 0.8, dk); g.limb(14, -45, 14, -52, 0.8, 0.8, dk);
      // Corner lamp: sweeps across four frames, red when it tells.
      g.begin(4.5); g.blob(15, -40, 2.4, 2, lamp);
      const col = atk > 0 ? "#ff5a4a" : "#fff0b0", dir = atk > 0 ? 1 : [-1, 0, 1, 0][f % 4];
      g.px(15 + dir, -40, em(col)); g.px(15, -40, em(col));
      for (let j = 1; j < 9; j++) for (let i = -j * 0.4; i <= j * 0.4; i++) g.px(15 + dir * j * 0.8 + i, -38 + j * 1.2, air(col + (j < 4 ? "70" : "40")));
      g.lights.push({ x: 15, y: -40, z: 6, c: col, p: 0.8, r: 14 });
    },
  },
  // Mortar Rig: a ring of sandbags round a tube on a bipod, a crate of shells; it recoils with a flash and smoke.
  mortar: {
    w: 44, h: 40, ay: 34,
    paint: (g, f, atk) => {
      const sand = g.mat(ramp("#a89a70", "#1a140c", "#fff6d8", 0.8, 0.45)), tube = g.mat(ramp("#4a5a3a", "#0a0e08", "#d8f0c0", 0.82, 0.55), 4), dk = g.mat(ramp("#2a2e22")), crate = g.mat(ramp("#7a6a3a")), shell = g.mat(ramp("#c8a040"), 5);
      g.begin(1); for (let i = 0; i < 7; i++) { const a = Math.PI * (0.05 + i * 0.15); g.blob(-Math.cos(a) * 14, -6 - Math.sin(a) * 5, 4, 2.6, sand, 0, 0.8); }
      const kick = atk === 2 ? 2 : atk === 3 ? 1 : 0, ang = -1.05;
      g.begin(2); g.limb(-2, -6, -6, -1, 0.8, 0.8, dk); g.limb(2, -6, 5, -1, 0.8, 0.8, dk);
      g.blob(0, -5, 3.2, 1.6, dk);
      const tx = Math.cos(ang) * -1, ty = Math.sin(ang);
      g.begin(3); g.limb(0 - tx * kick, -6 + kick, 7 - tx * kick, -6 + ty * 13 + kick, 2.6, 2.4, tube); g.blob(7, -6 + ty * 13 + kick, 2.4, 1.4, dk);
      g.begin(3.5); g.slab([[8, -2], [18, -2], [18, -8], [8, -8]], crate, 1); for (let i = 0; i < 3; i++) g.blob(10 + i * 3, -9, 1.2, 1.6, shell);
      g.begin(4); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.15 + i * 0.13); g.blob(-Math.cos(a) * 14, -4 - Math.sin(a) * 4, 4, 2.6, sand, 0, 0.8); }
      for (let i = 0; i < 18; i++) g.px(-14 + ((i * 7) % 28), -3 - ((i * 5) % 9), { tone: i % 2 ? 0.12 : -0.15 });
      if (atk === 2) { g.disc(8, -21, 3, { make: true, mat: shell, em: "#fff0a0" }); g.disc(8, -21, 1.5, em("#ffffff")); g.lights.push({ x: 8, y: -21, z: 8, c: "#ffb04a", p: 1, r: 24 }); }
      if (atk >= 3 || (atk === 0 && f % 4 === 2)) { const s = g.mat(ramp("#8a8a90", "#1a1a22", "#ffffff", 0.6, 0.4)); g.begin(5); g.blob(8, -25 - atk, 3, 2.4, s); g.blob(10, -29 - atk, 2.2, 1.8, s); }
      if (atk === 1) g.px(7, -20, em("#ff6a3a"));
    },
  },
  // Pirate Radio: a lattice mast with a blinking red beacon, a dish, two speaker cabinets with a neon logo, cables
  // to a humming generator; while it tells, sound rings pulse out of the speakers.
  radio: {
    w: 40, h: 84, ay: 80,
    paint: (g, f, atk) => {
      const steel = g.mat(ramp("#6a7080", "#0a0a16", "#e0e8ff", 0.8, 0.6), 4), dk = g.mat(ramp("#2a2a36")), box = g.mat(ramp("#3a3448")), gen = g.mat(ramp("#c8a040", "#1a1208", "#fff0c0", 0.8, 0.5), 3), dish = g.mat(ramp("#c8ccd4"), 4);
      g.begin(1);
      g.line(-7, -2, -1, -72, { make: true, mat: steel }); g.line(7, -2, 1, -72, { make: true, mat: steel });
      for (let y = -6; y > -70; y -= 8) { const w0 = 7 - ((-y) / 72) * 6, w1 = 7 - ((-(y - 8)) / 72) * 6; g.line(-w0, y, w1, y - 8, { make: true, mat: dk }); g.line(w0, y, -w1, y - 8, { make: true, mat: dk }); g.line(-w0, y, w0, y, { make: true, mat: steel }); }
      g.begin(2); g.blob(4, -52, 4, 3, dish, -0.5); g.px(3, -52, { mat: dk });
      const blink = (f % 2 === 0) || atk > 0;
      g.begin(2.5); g.disc(0, -74, 1.8, { make: true, mat: dk, em: blink ? "#ff3a5a" : "#5a1a24" });
      if (blink) g.lights.push({ x: 0, y: -74, z: 6, c: "#ff3a5a", p: 0.9, r: 12 });
      // Speakers on the mast.
      for (const [x, y] of [[-8, -34], [8, -30]] as [number, number][]) {
        g.begin(3); g.slab([[x - 4, y + 4], [x + 4, y + 4], [x + 4, y - 4], [x - 4, y - 4]], box, 1);
        g.disc(x, y, 2.4, { mat: dk }); g.disc(x, y, 1, { tone: atk > 0 ? 0.4 : 0.2 });
      }
      g.rect(-4, -42, 8, 3, em("#ff4fd8")); g.px(-2, -41, em("#ffffff")); g.px(1, -41, em("#5af0e0"));
      // Generator and cables at the foot.
      g.begin(4); g.slab([[-15, 0], [-3, 0], [-3, -8], [-15, -8]], gen, 1.2); g.slab([[-15, -8], [-3, -8], [-4, -10], [-14, -10]], gen, 1);
      g.rect(-13, -6, 2, 1, em(f % 2 ? "#5aff8a" : "#2a6a3a")); g.rect(-10, -6, 2, 1, em(atk > 0 ? "#ff4a4a" : "#ffd25c"));
      g.line(-3, -4, 4, -3, { make: true, mat: dk }); g.line(4, -3, 6, -2, { make: true, mat: dk });
      if (atk > 0) for (const [x, y] of [[-8, -34], [8, -30]] as [number, number][]) { const rr = 4 + atk * 3; for (let a = 0; a < 20; a++) { const t = (a / 20) * Math.PI * 2; g.px(x + Math.cos(t) * rr, y + Math.sin(t) * rr * 0.8, air(atk === 3 ? "#ff4fd860" : "#ff4fd8b0")); } }
    },
  },
  // Gang Stash: crates stacked under a tarp, a strongbox with a padlock and gold light leaking from its seams.
  stash: {
    w: 46, h: 38, ay: 32,
    paint: (g, f, atk) => {
      const wood = g.mat(ramp("#8a6448")), wood2 = g.mat(ramp("#6a5040")), tarp = g.mat(ramp("#3a6ab0", "#0a0c1a", "#d8e8ff", 0.82, 0.5)), safe = g.mat(ramp("#4a4e5a", "#0a0a14", "#e0e8ff", 0.8, 0.6), 4), gold = g.mat(ramp("#e8b432"), 6);
      g.begin(1); g.slab([[-20, 0], [-6, 0], [-6, -10], [-20, -10]], wood, 1.2); g.slab([[-20, -10], [-6, -10], [-7, -13], [-19, -13]], wood, 1);
      g.line(-19, -1, -7, -9, { tone: 0.15 }); g.line(-19, -5, -7, -5, { tone: -0.25 });
      g.begin(1.2); g.slab([[8, 0], [21, 0], [21, -12], [8, -12]], wood2, 1.2); g.slab([[8, -12], [21, -12], [20, -15], [9, -15]], wood2, 1);
      g.begin(2); g.slab([[-18, -13], [-6, -13], [-7, -22], [-17, -22]], tarp, 2); g.line(-15, -14, -12, -21, { tone: -0.25 }); g.line(-9, -14, -10, -21, { tone: -0.2 });
      // The strongbox.
      const open = atk > 0 ? Math.min(3, atk) : 0;
      g.begin(3); g.slab([[-6, 0], [8, 0], [8, -11], [-6, -11]], safe, 1.2);
      g.begin(3.5); g.slab([[-6, -11 - open], [8, -11 - open], [7, -15 - open], [-5, -15 - open]], safe, 1);
      g.rect(-5, -11, 12, 1, em(atk > 0 ? "#fff0a0" : "#c89a3a"));
      if (open > 0) { for (let i = 0; i < 5; i++) g.blob(-3 + i * 2.4, -12, 1.3, 1, gold); g.lights.push({ x: 1, y: -13, z: 8, c: "#ffd25c", p: 1, r: 22 }); for (let i = 0; i < 6; i++) g.px(-4 + i * 2, -14 - open - (i % 2) * 2, air("#ffe08a90")); }
      g.begin(4); g.disc(1, -5, 2, { make: true, mat: gold }); g.px(1, -5, { tone: -0.5 });
      const glint = f % 4;
      if (glint < 2 && !open) g.px(-3 + glint * 6, -12, em("#fffbe0"));
      g.lights.push({ x: 1, y: -11, z: 4, c: "#ffd25c", p: 0.4, r: 14 });
    },
  },
};

// The Blender-made structures (art/street/combat.py): four idle frames and three of the wind-up. Elites get the same
// dark red outline and gold rim as every other elite; the hit flash is the plain silhouette without the shadow.
function rendered(kind: string, elite: boolean): CritterSprite | null {
  const base = atlasFrame(kind, 0);
  if (!base) return null;
  const w = base.img.width, h = base.img.height;
  const edit = (v: number, fn: (px: Uint32Array) => void, body = true) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = pen(c), src = atlasFrame(kind, v)!.img; x.drawImage(atlasPlain(kind, v)!, 0, 0); shareGlow(src, c);
    const d = x.getImageData(0, 0, w, h), q = new Uint32Array(d.data.buffer), form = body ? carried(new Uint32Array(pen(src).getImageData(0, 0, w, h).data.buffer)) : null; fn(q); if (form) carry({ w, h, data: q, form }); x.putImageData(d, 0, 0);
    return c;
  };
  const INK = 0xff1f1114, RED = 0xff20105a, GOLD = [0xff, 0xd2, 0x7a];
  const dress = (px: Uint32Array) => {
    if (!elite) return;
    const src = px.slice();
    for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) {
      const i = y * w + x, v = src[i];
      if (v === INK) { px[i] = RED; continue; }
      if (v >>> 24 !== 255 || (src[i - 1] !== INK && src[i - w] !== INK)) continue;
      const m = (s: number, g: number) => Math.round(((v >>> s) & 255) * 0.55 + g * 0.45);
      px[i] = ((255 << 24) | (m(16, GOLD[2]) << 16) | (m(8, GOLD[1]) << 8) | m(0, GOLD[0])) >>> 0;
    }
  };
  const atk = [4, 5, 6, 6].map((v) => edit(v, dress));
  const flash = edit(0, (px) => { for (let i = 0; i < px.length; i++) px[i] = px[i] >>> 24 === 255 ? 0xffeaf6ff : 0; }, false);
  return { frames: [0, 1, 2, 3].map((v) => edit(v, dress)), atk, tell: atk[0], flash, w, h, ax: base.ax, ay: base.ay };
}

const cache = new Map<string, CritterSprite>();
export function structure(kind: string, elite = false): CritterSprite | null {
  const o = STR[kind];
  if (!o) return null;
  const key = kind + (elite ? ":e" : "");
  const hit = cache.get(key);
  if (hit) return hit;
  const art = rendered(kind, elite);
  if (art) { cache.set(key, art); return art; }
  const make = (f: number, atk: number, shadow = true) => { const g = new Rig(o.w, o.h); g.ox = Math.round(o.w / 2); g.oy = o.ay; g.ink = 0.16; o.paint(g, f, atk); const body = g.render("#7a98ff", 0.4); body.outline(elite ? "#5a1020" : "#14111f"); if (elite) body.rim("#ffd27a", "#3a1a40", 0.45, 0.2); const p = new Pix(o.w, o.h); if (shadow) for (let y = -2; y <= 2; y++) for (let x = -o.w * 0.4; x <= o.w * 0.4; x++) if ((x * x) / (o.w * o.w * 0.16) + (y * y) / 4 <= 1) p.set(g.ox + x, o.ay + y, "#05060c66"); p.draw(body, 0, 0); return p; };
  const frames = [0, 1, 2, 3].map((f) => make(f, 0).canvas());
  const atk = [1, 2, 3, 3].map((a, i) => make(i, a).canvas());
  const fl = make(0, 0, false); fl.silhouette("#fff6ea");
  const s: CritterSprite = { frames, atk, tell: atk[0], flash: fl.canvas(), w: o.w, h: o.h, ax: Math.round(o.w / 2), ay: o.ay };
  cache.set(key, s);
  return s;
}
export const STRUCTURE_KINDS = Object.keys(STR);
