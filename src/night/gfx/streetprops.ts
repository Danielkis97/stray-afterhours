// The street furniture as lit figures (owner 21.11.: "komplettes Overhaul, Gebäude, Umgebung, alles fitting").
// Painted on the same lit painter as the Strays, the enemies and the bosses (gfx/rig): real forms with a key light from
// the upper left, a cool back light, inner contours and an ink outline, so a lamp post or a parked car sits in the same
// world as the figures walking past it. What glows (lamp glass, vending fronts, tail lights, neon) also goes into an
// emission map the renderer adds after the night. Same footprints and anchors as before: only the drawing changed.
import { Pix, mix } from "./pixel";
import { Rig, type Brush } from "./rig";
import type { Prop } from "../world/map";

export type LitSprite = { img: HTMLCanvasElement; ax: number; ay: number; emit?: HTMLCanvasElement };
const INK = "#14111f";
const ramp = (c: string, dark = "#120c24", light = "#fff1cc", d = 0.84, l = 0.52) => [mix(c, dark, d), mix(c, dark, d * 0.62), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];
const hsh = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function lit(w: number, h: number, ax: number, ay: number, paint: (g: Rig) => void, shadow: [number, number] | null, rim = "#7a98ff", rk = 0.42): LitSprite {
  const g = new Rig(w, h); g.ox = ax; g.oy = ay; g.ink = 0.16;
  paint(g);
  const body = g.render(rim, rk); body.outline(INK);
  const out = new Pix(w, h);
  if (shadow) for (let y = -shadow[1]; y <= shadow[1]; y++) for (let x = -shadow[0]; x <= shadow[0]; x++) { const d = (x * x) / (shadow[0] * shadow[0]) + (y * y) / (shadow[1] * shadow[1]); if (d <= 1) out.set(ax + x + 1, ay + y, d < 0.45 ? "#05060c88" : "#05060c55"); }
  out.draw(body, 0, 0);
  const e = g.emission();
  return { img: out.canvas(), ax, ay, emit: e ? e.canvas() : undefined };
}

const CAR = ["#b8463e", "#3e6eb8", "#d8c070", "#4c9a7a", "#8a5ab0", "#c8c8d0", "#2e3240", "#d07a3a"];
const em = (c: string): Brush => ({ em: c });

export function streetProp(p: Prop): LitSprite | null {
  const v = p.variant;
  switch (p.kind) {
    case "lamp": {
      const glow = p.light?.color ?? "#ffd690", lantern = v % 3 === 1;
      return lit(24, 54, 11, 50, (g) => {
        const M = g.mat(ramp("#3e4454", "#0a0a16", "#c8d4ff", 0.8, 0.6), 4), dk = g.mat(ramp("#2a2e3a")), gl = g.mat(ramp(glow, "#3a2a20", "#ffffff", 0.6, 0.8));
        g.lights.push({ x: lantern ? 0 : 7, y: lantern ? -44 : -42, z: 6, c: glow, p: 0.9, r: 26 });
        g.begin(1); g.slab([[-4, 0], [4, 0], [3, -3], [-3, -3]], dk, 1.5); g.slab([[-3, -3], [3, -3], [2, -6], [-2, -6]], M, 1.2);
        g.begin(2); g.limb(0, -6, 0, lantern ? -40 : -42, 1.3, 1, M);
        g.begin(3); g.blob(0, -9, 2.2, 1, M); g.blob(0, -26, 1.7, 0.9, M);
        if (lantern) {
          g.begin(4); g.slab([[-4, -40], [4, -40], [3, -42], [-3, -42]], dk, 1);
          g.slab([[-4, -42], [4, -42], [3.5, -48], [-3.5, -48]], gl, 1);
          g.rect(-3, -47, 7, 5, em(mix(glow, "#ffffff", 0.45)));
          g.slab([[-5, -48], [5, -48], [2, -52], [-2, -52]], M, 1.5); g.px(0, -53, { make: true, mat: M });
        } else {
          g.begin(4); g.limb(0, -42, 3, -45, 0.9, 0.9, M); g.limb(3, -45, 8, -44, 0.9, 0.8, M); g.limb(-1, -36, 2, -42, 0.5, 0.5, M);
          g.begin(5); g.slab([[3, -44], [12, -44], [11, -41], [4, -41]], dk, 1.2);
          g.rect(5, -41, 6, 1, em(mix(glow, "#ffffff", 0.5))); g.rect(6, -40, 4, 1, { air: true, em: glow + "aa" });
        }
      }, [5, 2]);
    }
    case "tree": {
      const pal = [["#3a6a44", "#2a4a34"], ["#5a7a3a", "#3a4a2c"], ["#5a6488", "#3a3550"], ["#3a6a44", "#2a4a34"], ["#6a8a3e", "#3a4a2c"], ["#c87aa0", "#5a3a50"]][v % 6];
      return lit(48, 58, 24, 53, (g) => {
        const leaf = g.mat(ramp(pal[0], "#0e1420", "#fff6c8", 0.85, 0.5)), bark = g.mat(ramp("#5a4232"));
        g.begin(1); g.limb(0, 0, 0, -16, 2.6, 1.7, bark); g.limb(0, -1, -4, 0, 1.2, 0.8, bark); g.limb(0, -1, 4, 0, 1.2, 0.8, bark);
        g.limb(0, -13, -6, -20, 1.2, 0.8, bark); g.limb(0, -14, 5, -22, 1.2, 0.8, bark);
        const tall = v % 4 === 2;
        const cl: number[][] = tall ? [[0, -30, 9, 15], [-4, -22, 6, 6], [4, -24, 6, 7], [0, -42, 6, 7]] : [[0, -28, 14, 11], [-9, -22, 8, 7], [9, -23, 8, 7], [-5, -36, 9, 7], [6, -35, 8, 7], [0, -40, 7, 5]];
        let k = 0;
        for (const [x, y, rx, ry] of cl) { g.begin(2 + k++ * 0.6); g.blob(x, y, rx, ry, leaf, 0, 0.85); }
        // Leaf clumps along the edge break the round outline up, darker dabs give the crown its depth.
        for (let i = 0; i < 26; i++) { const a = hsh(v, i) * Math.PI * 2, c = cl[i % cl.length], x = c[0] + Math.cos(a) * c[2] * 0.85, y = c[1] + Math.sin(a) * c[3] * 0.85; g.begin(5); g.blob(x, y, 2.6, 2.2, leaf, 0, 0.9); }
        for (let i = 0; i < 70; i++) { const x = Math.round((hsh(i, v + 7) - 0.5) * 34), y = Math.round(-14 - hsh(v + 3, i) * 34); g.px(x, y, { tone: hsh(i, i + v) > 0.5 ? 0.16 : -0.2 }); }
        if (v % 6 === 5) for (let i = 0; i < 18; i++) g.px(Math.round((hsh(i, 99) - 0.5) * 28), Math.round(-18 - hsh(98, i) * 28), { tone: 0.3 });
      }, [13, 4], "#6a8aff", 0.38);
    }
    case "bush": {
      return lit(24, 18, 12, 14, (g) => {
        const leaf = g.mat(ramp(v % 2 ? "#3e6e48" : "#4a7040", "#0e1420", "#fff6c8", 0.85, 0.5));
        g.begin(1); g.blob(0, -5, 9, 5, leaf, 0, 0.85); g.begin(2); g.blob(-4, -7, 5, 4, leaf, 0, 0.9); g.blob(4, -7, 5, 4, leaf, 0, 0.9); g.begin(3); g.blob(0, -9, 4, 3, leaf, 0, 0.9);
        for (let i = 0; i < 20; i++) g.px(Math.round((hsh(i, v) - 0.5) * 16), Math.round(-2 - hsh(v, i) * 10), { tone: hsh(i, i) > 0.5 ? 0.15 : -0.2 });
        if (v % 3 === 0) for (const [x, y, c] of [[-4, -9, "#f0a0c8"], [3, -10, "#ffe08a"], [6, -6, "#f0a0c8"], [-6, -5, "#ffffff"]] as [number, number, string][]) g.px(x, y, { em: c });
      }, [9, 2]);
    }
    case "bench": {
      return lit(30, 20, 15, 16, (g) => {
        const wood = g.mat(ramp("#8a6244")), iron = g.mat(ramp("#2e3240", "#05050a", "#9aa8c8", 0.7, 0.6), 3);
        g.begin(1); for (const x of [-10, 10]) { g.limb(x, 0, x, -6, 0.9, 0.9, iron); g.limb(x, -6, x + 1, -12, 0.8, 0.8, iron); }
        g.begin(2); for (let k = 0; k < 3; k++) g.slab([[-13, -5 - k * 2], [13, -5 - k * 2], [13, -6.6 - k * 2], [-13, -6.6 - k * 2]], wood, 0.8);
        g.begin(1.5); for (let k = 0; k < 2; k++) g.slab([[-13, -9 - k * 3], [13, -9 - k * 3], [13, -11 - k * 3], [-13, -11 - k * 3]], wood, 0.8);
        g.begin(3); for (const x of [-10, 10]) g.limb(x, -6, x + 2, -8, 0.8, 0.7, iron);
      }, [13, 2]);
    }
    case "car": {
      const col = CAR[v % CAR.length], vertical = v >= 100;
      if (vertical) return lit(26, 40, 13, 34, (g) => {
        const paint = g.mat(ramp(col, "#0c0c1a", "#ffffff", 0.82, 0.6), 5), glass = g.mat(ramp("#3a5a80", "#0a0e1a", "#d8f0ff", 0.85, 0.7), 6), tyre = g.mat(ramp("#22232c"));
        g.begin(1); for (const [x, y] of [[-9, -6], [9, -6], [-9, -24], [9, -24]]) g.blob(x, y, 1.6, 3.4, tyre);
        g.begin(2); g.slab([[-9, -1], [9, -1], [10, -6], [10, -26], [8, -31], [-8, -31], [-10, -26], [-10, -6]], paint, 3);
        g.begin(3); g.slab([[-7, -9], [7, -9], [6, -21], [-6, -21]], paint, 2);
        g.slab([[-7, -21], [7, -21], [6, -24], [-6, -24]], glass, 1.2); g.slab([[-7, -6], [7, -6], [6, -9], [-6, -9]], glass, 1.2);
        g.rect(-5, -23, 3, 1, { tone: 0.35 });
        g.rect(-8, -31, 3, 1, em("#fff0c0")); g.rect(6, -31, 3, 1, em("#fff0c0")); g.rect(-8, -1, 3, 1, em("#ff4a4a")); g.rect(6, -1, 3, 1, em("#ff4a4a"));
        g.line(-10, -16, 10, -16, { tone: -0.25 });
      }, [11, 4]);
      return lit(42, 28, 21, 22, (g) => {
        const paint = g.mat(ramp(col, "#0c0c1a", "#ffffff", 0.82, 0.6), 5), glass = g.mat(ramp("#3a5a80", "#0a0e1a", "#d8f0ff", 0.85, 0.7), 6), tyre = g.mat(ramp("#22232c")), rim = g.mat(ramp("#9aa0ac"), 4), chrome = g.mat(ramp("#b8c0cc"), 6);
        g.begin(1); g.slab([[-19, -3], [19, -3], [19, -11], [15, -13], [-17, -13], [-19, -10]], paint, 2.5);
        g.begin(2); g.slab([[-9, -12], [8, -12], [5, -19], [-6, -19]], paint, 1.6);
        g.slab([[-8, -12.5], [-1, -12.5], [-1, -18], [-5.5, -18]], glass, 1); g.slab([[0, -12.5], [7, -12.5], [4.5, -18], [0, -18]], glass, 1);
        g.px(-5, -17, { tone: 0.4 }); g.px(1, -17, { tone: 0.4 });
        g.begin(3); for (const x of [-11, 11]) { g.blob(x, -4, 3.6, 3.6, tyre); g.blob(x, -4, 1.6, 1.6, rim); }
        g.begin(2.5); g.slab([[-20, -5], [-17, -5], [-17, -7], [-20, -7]], chrome, 0.5); g.slab([[17, -5], [20, -5], [20, -7], [17, -7]], chrome, 0.5);
        g.line(-6, -9, 13, -9, { tone: -0.2 }); g.line(-1, -12, -1, -4, { tone: -0.2 });
        g.rect(18, -11, 2, 2, em("#fff0c0")); g.rect(-20, -11, 1, 2, em("#ff4a4a"));
      }, [19, 3]);
    }
    case "dumpster": {
      const col = ["#3e6a52", "#3e4e7a", "#6a4a3e"][v % 3];
      return lit(32, 26, 16, 21, (g) => {
        const body = g.mat(ramp(col, "#0a0c14", "#e8ffe8", 0.82, 0.5), 2), lid = g.mat(ramp(col, "#0a0c14", "#e8ffe8", 0.7, 0.6), 3), wh = g.mat(ramp("#22232c")), bag = g.mat(ramp("#2a2a34", "#05050a", "#9aa0c0", 0.8, 0.6), 5);
        g.begin(1); for (const x of [-10, 10]) g.blob(x, -1, 2, 1.6, wh);
        g.begin(2); g.slab([[-13, -2], [13, -2], [14, -13], [-14, -13]], body, 1.5);
        for (let x = -10; x <= 10; x += 5) g.line(x, -4, x, -11, { tone: -0.25 });
        g.begin(3); g.slab([[-14, -13], [14, -13], [12, -18], [-12, -18]], lid, 1.5);
        g.px(-1, -15, { tone: -0.3 });
        if (v % 2) { g.begin(4); g.blob(-6, -19, 4, 3, bag); g.blob(3, -20, 3.5, 3, bag); g.px(3, -22, { tone: 0.3 }); }
      }, [14, 3]);
    }
    case "trash": {
      return lit(16, 20, 8, 16, (g) => {
        const can = g.mat(ramp("#6a7080", "#0a0c14", "#e8f0ff", 0.8, 0.6), 4), dk = g.mat(ramp("#3a3e4a"));
        g.begin(1); g.limb(0, -1, 0, -10, 4.6, 5.2, can, 0.75);
        for (let y = -2; y >= -10; y -= 3) g.line(-5, y, 5, y, { tone: -0.25 });
        g.begin(2); g.blob(0, -12, 5.6, 1.8, can); g.blob(0, -14, 1.6, 1, dk);
        if (v % 2) { g.begin(3); g.blob(-2, -14, 1.5, 1.2, g.mat(ramp("#7aa050"))); g.px(2, -14, { make: true, mat: g.mat(ramp("#d0a060")) }); }
      }, [5, 2]);
    }
    case "crate": {
      return lit(18, 20, 9, 16, (g) => {
        const wd = g.mat(ramp("#9a7050"));
        g.begin(1); g.slab([[-7, 0], [7, 0], [7, -9], [-7, -9]], wd, 1.2);
        g.begin(1.5); g.slab([[-7, -9], [7, -9], [6, -13], [-6, -13]], wd, 1.2);
        g.line(-6, -3, 6, -3, { tone: -0.25 }); g.line(-6, -6, 6, -6, { tone: -0.25 }); g.line(-6, -1, 6, -8, { tone: 0.12 }); g.line(-6, -11, 6, -11, { tone: -0.2 });
        for (const [x, y] of [[-6, -1], [6, -1], [-6, -8], [6, -8]]) g.px(x, y, { tone: 0.3 });
      }, [7, 2]);
    }
    case "barrel": {
      const col = ["#b84a3a", "#3a6ab8", "#d0a040"][v % 3];
      return lit(16, 22, 8, 18, (g) => {
        const b = g.mat(ramp(col, "#0c0a18", "#fff0d0", 0.82, 0.55), 3), top = g.mat(ramp(col, "#0c0a18", "#fff0d0", 0.6, 0.6), 3);
        g.begin(1); g.limb(0, -1, 0, -12, 5.2, 5.2, b, 0.8);
        g.line(-5, -4, 5, -4, { tone: -0.3 }); g.line(-5, -9, 5, -9, { tone: -0.3 });
        g.begin(2); g.blob(0, -13, 5.2, 2, top); g.blob(2, -13, 1, 0.6, g.mat(ramp("#2a2a34")));
        if (v % 3 === 0) g.stamp(-2, -8, [".y.", "yky", ".y."], { y: em("#ffe060"), k: { tone: -0.6 } });
      }, [6, 2]);
    }
    case "hydrant": {
      return lit(14, 18, 7, 14, (g) => {
        const red = g.mat(ramp("#d0443a", "#1a0a14", "#ffe0d0", 0.8, 0.6), 4), dk = g.mat(ramp("#8a2a26"));
        g.begin(1); g.slab([[-4, 0], [4, 0], [3, -2], [-3, -2]], dk, 1);
        g.begin(2); g.limb(0, -2, 0, -9, 2.8, 2.6, red, 0.8);
        g.begin(3); g.blob(-3.5, -6, 1.6, 1.3, red); g.blob(3.5, -6, 1.6, 1.3, red); g.blob(0, -10, 3, 1.6, red); g.blob(0, -12, 1.3, 1, dk);
      }, [4, 1]);
    }
    case "vending": {
      const logo = ["#ff5a5a", "#5ad0ff", "#ffd25c"][v % 3];
      return lit(22, 34, 11, 30, (g) => {
        const shell = g.mat(ramp("#c8d0dc", "#141826", "#ffffff", 0.75, 0.5), 3), side = g.mat(ramp("#8a92a0")), dk = g.mat(ramp("#2a2e3a"));
        g.begin(1); g.slab([[5, 0], [8, -2], [8, -28], [5, -26]], side, 0.8);
        g.begin(2); g.slab([[-7, 0], [5, 0], [5, -26], [-7, -26]], shell, 1.2);
        g.rect(-6, -25, 10, 3, em(logo)); g.rect(-5, -24, 2, 1, em("#ffffff"));
        for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { g.rect(-6 + i * 2.5, -21 + j * 4, 2, 3, em(["#ff6a5a", "#ffd25a", "#6aff8a", "#5ab0ff"][(i + j + v) % 4])); g.rect(-6 + i * 2.5, -18 + j * 4, 2, 1, em("#a8e8ff")); }
        g.rect(-6, -9, 10, 1, em("#c8f0ff"));
        g.begin(3); g.slab([[-6, -2], [3, -2], [3, -6], [-6, -6]], dk, 0.6); g.px(4, -14, { em: "#ff4a4a" });
        g.lights.push({ x: -1, y: -16, z: 6, c: "#9fe3ff", p: 0.5, r: 16 });
      }, [9, 2]);
    }
    case "phone_booth": {
      return lit(22, 38, 11, 34, (g) => {
        const frame = g.mat(ramp("#3a5a8a", "#0a0c1a", "#d0e8ff", 0.8, 0.55), 3), glass = g.mat(ramp("#5a7a9a", "#0a0e1a", "#e8faff", 0.7, 0.7), 6), dk = g.mat(ramp("#2a2e3a"));
        g.begin(1); g.slab([[-7, 0], [7, 0], [7, -30], [-7, -30]], frame, 1);
        g.begin(2); g.slab([[-5, -2], [5, -2], [5, -26], [-5, -26]], glass, 0.8);
        g.line(-4, -6, 2, -24, { tone: 0.3 }); g.rect(0, -16, 3, 5, { mat: dk });
        g.begin(3); g.slab([[-8, -29], [8, -29], [8, -33], [-8, -33]], frame, 1);
        g.rect(-6, -32, 12, 2, em("#ffd27a")); g.lights.push({ x: 0, y: -20, z: 8, c: "#ffd690", p: 0.6, r: 18 });
      }, [8, 2]);
    }
    case "cone": {
      return lit(12, 14, 6, 12, (g) => {
        const o = g.mat(ramp("#f07a2a", "#2a0a10", "#fff0d0", 0.8, 0.6), 2);
        g.begin(1); g.slab([[-4, 0], [4, 0], [4, -1.5], [-4, -1.5]], o, 0.8);
        g.begin(2); g.limb(0, -1, 0, -9, 3, 0.8, o, 0.9); g.line(-2, -5, 2, -5, { tone: 0.6 });
      }, [4, 1]);
    }
    case "planter": {
      return lit(30, 24, 15, 19, (g) => {
        const st = g.mat(ramp("#7a6a62")), leaf = g.mat(ramp("#4a7a4a", "#0e1420", "#fff6c8", 0.85, 0.5));
        g.begin(1); g.slab([[-12, 0], [12, 0], [12, -7], [-12, -7]], st, 1.5);
        g.begin(1.5); g.slab([[-12, -7], [12, -7], [11, -9], [-11, -9]], st, 1);
        for (let i = 0; i < 7; i++) { g.begin(2 + i * 0.1); g.blob(-9 + i * 3, -11 - (i % 2) * 2, 3.4, 3, leaf, 0, 0.9); }
        for (let i = 0; i < 6; i++) g.px(-9 + Math.round(hsh(i, v) * 18), -15 + Math.round(hsh(v, i) * 5), { em: ["#ff9ec0", "#ffe08a", "#ffffff"][i % 3] });
      }, [12, 2]);
    }
    case "stall": {
      const awn = ["#c84a4a", "#3a8a6a", "#d0902a", "#6a4ab0"][v % 4];
      return lit(40, 38, 20, 33, (g) => {
        const post = g.mat(ramp("#4a3a2e")), wood = g.mat(ramp("#7a5a42")), a1 = g.mat(ramp(awn, "#160a18", "#fff0d8", 0.8, 0.55)), a2 = g.mat(ramp("#ece0c8", "#2a2030", "#ffffff", 0.75, 0.4));
        g.begin(1); for (const x of [-16, 16]) g.limb(x, 0, x, -24, 1, 1, post);
        g.begin(2); g.slab([[-15, 0], [15, 0], [15, -8], [-15, -8]], wood, 1.2); g.slab([[-15, -8], [15, -8], [14, -11], [-14, -11]], wood, 1);
        for (let i = 0; i < 10; i++) { g.begin(3); g.blob(-12 + i * 2.7, -12, 1.8, 1.4, g.mat(ramp(["#e86a4a", "#f0c050", "#8ad070", "#f0a0c0", "#e0e0d0"][(i + v) % 5]))); }
        g.begin(4); for (let x = -18; x < 18; x += 4) g.slab([[x, -22], [x + 4, -22], [x + 4, -30], [x, -30]], (x / 4) % 2 ? a1 : a2, 0.8);
        for (let x = -18; x < 18; x += 2) g.px(x + 1, -21, { make: true, mat: a1, tone: -0.1 });
        g.px(-8, -19, { make: true, mat: post }); g.disc(-8, -17, 1.5, { make: true, mat: a1, em: "#ffd27a" });
        g.px(9, -19, { make: true, mat: post }); g.disc(9, -17, 1.5, { make: true, mat: a1, em: "#ffb070" });
        g.lights.push({ x: 0, y: -16, z: 8, c: "#ffbf73", p: 0.7, r: 22 });
      }, [17, 3]);
    }
    case "container": {
      const col = ["#b8503a", "#3a6ab0", "#3a8a5a", "#c89a3a", "#7a4a8a"][v % 5];
      return lit(50, 34, 25, 30, (g) => {
        const side = g.mat(ramp(col, "#0c0a16", "#fff0e0", 0.82, 0.5), 2), top = g.mat(ramp(col, "#0c0a16", "#fff0e0", 0.65, 0.55), 2), dk = g.mat(ramp("#2a2e3a"));
        g.begin(1); g.slab([[-23, 0], [23, 0], [23, -12], [-23, -12]], side, 1);
        for (let x = -21; x < 22; x += 3) g.line(x, -1, x, -11, { tone: -0.22 });
        g.slab([[16, -1], [22, -1], [22, -11], [16, -11]], side, 0.6); g.line(19, -1, 19, -11, { mat: dk }); g.line(17, -6, 21, -6, { tone: 0.25 });
        g.begin(2); g.slab([[-23, -12], [23, -12], [22, -26], [-22, -26]], top, 1);
        for (let x = -20; x < 21; x += 4) g.line(x, -13, x, -25, { tone: -0.12 });
        for (let i = 0; i < 12; i++) g.px(Math.round((hsh(i, v) - 0.5) * 40), -2 - Math.round(hsh(v, i) * 22), { tone: -0.2, mat: g.mat(ramp("#8a4a2a")) });
      }, [24, 3]);
    }
    case "wagon": {
      const col = ["#6a3a2e", "#3a4a5a", "#5a5a3a", "#4a3a5a"][v % 4];
      return lit(98, 44, 49, 38, (g) => {
        const side = g.mat(ramp(col, "#0c0a16", "#fff0e0", 0.82, 0.5), 2), top = g.mat(ramp(col, "#0c0a16", "#fff0e0", 0.62, 0.55), 2), dk = g.mat(ramp("#22232c"), 3);
        g.begin(1); for (const x of [-34, -24, 24, 34]) g.blob(x, -2, 3.4, 3, dk);
        g.slab([[-44, -2], [44, -2], [44, -5], [-44, -5]], dk, 0.6);
        g.begin(2); g.slab([[-46, -4], [46, -4], [46, -18], [-46, -18]], side, 1);
        for (let x = -42; x < 44; x += 10) g.slab([[x, -6], [x + 7, -6], [x + 7, -16], [x, -16]], side, 0.8);
        g.begin(3); g.slab([[-46, -18], [46, -18], [45, -34], [-45, -34]], top, 1);
        for (let x = -43; x < 44; x += 4) g.line(x, -19, x, -33, { tone: -0.12 });
        if (v % 2) for (let i = 0; i < 22; i += 2) g.line(-12 + i, -10 + Math.round(Math.sin(i) * 2), -10 + i, -10 + Math.round(Math.sin(i + 2) * 2), { mat: g.mat(ramp(["#ff5cae", "#5cf0ff", "#b6ff5c"][v % 3])) });
      }, [46, 4]);
    }
    case "bollard": {
      return lit(10, 16, 5, 13, (g) => {
        const m = g.mat(ramp("#3a3f4c", "#0a0a16", "#c8d4ff", 0.8, 0.6), 4);
        g.begin(1); g.limb(0, 0, 0, -9, 2.2, 2, m, 0.85); g.begin(2); g.blob(0, -10, 2.4, 1.4, m); g.line(-2, -6, 2, -6, { em: "#e8c040" });
      }, [3, 1]);
    }
    case "neon": {
      const col = ["#ff4fd8", "#5af0ff", "#ffd25c", "#7ee08a"][v % 4];
      return lit(32, 48, 16, 45, (g) => {
        const pole = g.mat(ramp("#3a3f4c"), 3), box = g.mat(ramp("#221c30"));
        g.begin(1); g.limb(0, 0, 0, -24, 1.1, 1, pole);
        g.begin(2); g.slab([[-13, -24], [13, -24], [13, -42], [-13, -42]], box, 1);
        const glyph = v % 3 === 0 ? [".....x.....x.", ".....xx...xx.", ".....xxxxxxx.", ".....x.x.x.x.", ".....xxxxxxx.", "......xxxxx.."] : v % 3 === 1 ? ["...xxxxxxx...", "...x.....xxx.", "...x.....x.x.", "...x.....xxx.", "...x.....x...", "...xxxxxxx..."] : [".........x...", ".........xx..", "..xxxxxxxxxx.", "..xxxxxxxxxx.", ".........xx..", ".........x..."];
        g.stamp(-6, -37, glyph, { x: em(col) });
        g.lights.push({ x: 0, y: -33, z: 6, c: col, p: 0.6, r: 18 });
      }, [5, 2]);
    }
    case "billboard": {
      return lit(42, 46, 21, 42, (g) => {
        const pole = g.mat(ramp("#3a3f4c"), 3), frame = g.mat(ramp("#16121f"));
        g.begin(1); g.limb(-11, 0, -11, -20, 1, 1, pole); g.limb(11, 0, 11, -20, 1, 1, pole);
        g.begin(2); g.slab([[-19, -20], [19, -20], [19, -41], [-19, -41]], frame, 1);
        const bg = ["#2a3a6a", "#5a2a4a", "#2a5a4a", "#4a3a2a"][v % 4];
        g.rect(-17, -39, 35, 18, em(bg)); g.rect(-15, -36, 14, 3, em("#ffd25c")); g.rect(-15, -31, 22, 2, em("#e8e4dc")); g.rect(-15, -27, 18, 2, em("#e8e4dc")); g.disc(11, -30, 4, em("#ff6a5a")); g.disc(11, -30, 2, em("#ffd0c0"));
      }, [12, 2]);
    }
    case "lantern_string": {
      return lit(54, 42, 27, 39, (g) => {
        const post = g.mat(ramp("#3a2e2a"));
        g.begin(1); g.limb(-25, 0, -25, -33, 1, 0.9, post); g.limb(25, 0, 25, -33, 1, 0.9, post);
        for (let i = 0; i <= 24; i++) g.px(-24 + i * 2, -32 + Math.round(Math.sin((i / 24) * Math.PI) * 6), { make: true, mat: post });
        for (let k = 0; k < 5; k++) { const x = -18 + k * 9, y = -30 + Math.round(Math.sin(((x + 24) / 48) * Math.PI) * 6); g.disc(x, y + 4, 2.4, { make: true, mat: post, em: ["#ff6a3a", "#ffd25c", "#ff4fd8", "#ff9a4a", "#ffd25c"][(k + v) % 5] }); g.px(x, y + 3, { em: "#fff0c0" }); }
      }, null);
    }
    // ---- The hub's own fixtures --------------------------------------------------------------------------------
    case "portal": { // a brick sewer arch with a neon gate; the hub draws the swirl inside after the night
      return lit(60, 64, 30, 58, (g) => {
        const brick = g.mat(ramp("#4a4258", "#0c0a18", "#d8d0f0", 0.82, 0.45)), cap = g.mat(ramp("#6a6280")), dark = g.mat(ramp("#0b0c16", "#000000", "#2a2a3a", 0.5, 0.3)), ring = g.mat(ramp("#7a4ad8", "#140a2a", "#f0e0ff", 0.8, 0.6), 4);
        g.begin(1); g.slab([[-22, 0], [22, 0], [22, -36], [-22, -36]], brick, 1.5);
        g.begin(1.2); for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI, x = Math.cos(a) * 22, y = -36 + Math.sin(a) * 18; g.blob(x, y, 4.2, 3.6, i % 2 ? brick : cap, 0, 0.7); }
        for (let y = -3; y > -36; y -= 4) g.line(-21, y, 21, y, { tone: -0.25 }); for (let y = -1; y > -36; y -= 8) for (let x = -20; x < 21; x += 6) g.px(x + ((y / 4) & 1 ? 3 : 0), y - 1, { tone: -0.25 });
        g.begin(1.5); g.slab([[-15, 0], [15, 0], [15, -34], [-15, -34]], dark, 0.5); g.blob(0, -34, 15, 13, dark, 0, 0.3);
        g.begin(2); g.blob(0, -22, 12, 17, ring, 0, 0.6); g.begin(2.2); g.blob(0, -22, 9, 14, dark, 0, 0.3);
        for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; g.px(Math.cos(t) * 10.5, -22 + Math.sin(t) * 15.5, em(a % 2 ? "#c39bff" : "#ff4fd8")); }
        g.begin(3); g.slab([[-18, 0], [18, 0], [17, -4], [-17, -4]], cap, 1);
        g.begin(3.5); g.slab([[-11, -52], [11, -52], [11, -58], [-11, -58]], dark, 0.8);
        g.stamp(-9, -57, ["x.x.xxx.xxx.x.x.xxx", "xxx..x..x...xxx..x.", "x.x..x..x.x.x.x..x.", "x.x.xxx.xxx.x.x..x."], { x: em("#ff4fd8") });
        g.lights.push({ x: 0, y: -22, z: 8, c: "#c39bff", p: 0.9, r: 30 });
      }, [24, 4]);
    }
    case "fountain": {
      return lit(56, 40, 28, 33, (g) => {
        const st = g.mat(ramp("#8a8ea2", "#10101e", "#ffffff", 0.82, 0.45)), water = g.mat(ramp("#3a7ad8", "#081428", "#e0f8ff", 0.8, 0.7), 6);
        g.begin(1); g.slab([[-24, -2], [-16, 2], [16, 2], [24, -2], [24, -8], [16, -12], [-16, -12], [-24, -8]], st, 2);
        g.begin(1.5); g.slab([[-21, -6], [-14, -2], [14, -2], [21, -6], [14, -10], [-14, -10]], water, 1);
        for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; g.px(Math.cos(a) * (8 + (i % 3) * 3), -6 + Math.sin(a) * 2.5, { em: i % 2 ? "#bff0ff" : "#7ad8ff" }); }
        g.begin(2); g.limb(0, -6, 0, -20, 3, 2.4, st); g.begin(2.5); g.blob(0, -21, 7, 2.6, st); g.blob(0, -22, 5, 1.4, water);
        g.begin(3); g.limb(0, -22, 0, -27, 1.2, 1, st); g.blob(0, -28, 1.8, 1.8, st);
        for (const s of [-1, 1]) for (let i = 1; i < 9; i++) g.px(s * i * 0.9, -28 + i * 0.25 * i * 0.4, { air: true, em: "#d8f8ffd0" });
        g.lights.push({ x: 0, y: -8, z: 4, c: "#7ad8ff", p: 0.7, r: 26 });
      }, [25, 4]);
    }
    case "locker": {
      return lit(38, 38, 19, 34, (g) => {
        const cols = ["#4a6a8a", "#5a4a7a", "#3a7a6a"], dk = g.mat(ramp("#22242e")), gold = g.mat(ramp("#e0b040"), 5);
        for (let i = 0; i < 3; i++) {
          const m = g.mat(ramp(cols[i], "#0a0a16", "#e8f0ff", 0.82, 0.55), 3), x = -15 + i * 10;
          g.begin(1 + i * 0.01); g.slab([[x, 0], [x + 9, 0], [x + 9, -30], [x, -30]], m, 1.2);
          for (let y = -27; y < -21; y += 2) g.line(x + 2, y, x + 6, y, { mat: dk });
          g.px(x + 7, -14, { mat: gold }); g.px(x + 7, -13, { mat: gold });
          g.stamp(x + 2, -18, [["xx.", ".x.", "xxx"], ["xx.", ".xx", "xx."], ["x.x", "xxx", "..x"]][i], { x: { tone: 0.35 } });
        }
        g.begin(2); g.slab([[-16, -30], [15, -30], [14, -33], [-15, -33]], g.mat(ramp("#6a7080"), 2), 1);
        g.begin(3); g.disc(7, -11, 2, { make: true, mat: gold }); g.px(7, -12, { tone: -0.5 });
        g.px(-9, -20, { em: "#ff4fd8" }); g.px(-8, -20, { em: "#ff4fd8" });
      }, [16, 2]);
    }
    case "mirror": {
      return lit(28, 44, 14, 40, (g) => {
        const wood = g.mat(ramp("#6a4a34")), frame = g.mat(ramp("#c8a060", "#1a1008", "#fff4d0", 0.8, 0.6), 5), glass = g.mat(ramp("#6aa8d0", "#0a1428", "#f0fcff", 0.75, 0.8), 6);
        g.begin(1); g.slab([[-7, 0], [7, 0], [6, -2], [-6, -2]], wood, 1); g.limb(0, -2, 0, -10, 1.6, 1.4, wood); g.limb(-6, 0, 0, -4, 0.8, 0.8, wood); g.limb(6, 0, 0, -4, 0.8, 0.8, wood);
        g.begin(2); g.blob(0, -24, 10, 15, frame, 0, 0.7); g.begin(2.5); g.blob(0, -24, 8, 13, glass, 0, 0.35);
        g.line(-5, -18, 3, -32, { tone: 0.45 }); g.line(-3, -15, 4, -27, { tone: 0.3 });
        g.px(0, -39, { em: "#ffd27a" }); g.px(-1, -38, { tone: 0.4 });
      }, [9, 2]);
    }
    case "board": {
      return lit(40, 38, 20, 34, (g) => {
        const post = g.mat(ramp("#5a4a3a")), cork = g.mat(ramp("#b0845a", "#1a1008", "#fff0d0", 0.8, 0.45)), frame = g.mat(ramp("#6a4a32"));
        g.begin(1); g.limb(-12, 0, -12, -12, 1.4, 1.2, post); g.limb(12, 0, 12, -12, 1.4, 1.2, post);
        g.begin(2); g.slab([[-17, -10], [17, -10], [17, -32], [-17, -32]], frame, 1.2); g.begin(2.2); g.slab([[-15, -12], [15, -12], [15, -30], [-15, -30]], cork, 0.8);
        for (let i = 0; i < 50; i++) g.px(-14 + ((i * 7) % 29), -13 - ((i * 11) % 17), { tone: i % 2 ? 0.1 : -0.12 });
        const cols = ["#78d2ad", "#5f6678", "#ebe8f2", "#82c48e", "#acd04a", "#f0d8b0"];
        for (let i = 0; i < 6; i++) { const x = -13 + (i % 3) * 9, y = -28 + Math.floor(i / 3) * 8; g.begin(3 + i * 0.01); g.slab([[x, y + 6], [x + 7, y + 6], [x + 7, y], [x, y]], g.mat(ramp("#f0e8d8", "#2a2030", "#ffffff", 0.6, 0.3)), 0.6); g.disc(x + 3.5, y + 3, 1.6, { mat: g.mat(ramp(cols[i])) }); g.px(x + 3, y, { make: true, mat: g.mat(ramp("#e84a4a"), 4) }); }
      }, [16, 2]);
    }
    case "workshop": {
      return lit(40, 36, 20, 32, (g) => {
        const wood = g.mat(ramp("#8a6a4a")), dk = g.mat(ramp("#3a3a44"), 3), steel = g.mat(ramp("#9aa0b0", "#0a0a16", "#ffffff", 0.8, 0.6), 5), red = g.mat(ramp("#c84a3a"), 3);
        g.begin(1); for (const x of [-14, 14]) g.limb(x, 0, x, -10, 1.4, 1.4, wood);
        g.begin(2); g.slab([[-17, -10], [17, -10], [17, -13], [-17, -13]], wood, 1); g.slab([[-17, -13], [17, -13], [16, -16], [-16, -16]], wood, 1);
        g.begin(3); g.slab([[-13, -16], [-5, -16], [-5, -21], [-13, -21]], dk, 1); g.blob(-9, -23, 3, 2, steel);
        g.limb(2, -16, 8, -25, 1, 1, steel); g.blob(8, -26, 2.4, 1.6, red);
        g.slab([[10, -16], [16, -16], [16, -21], [10, -21]], red, 1); g.line(11, -19, 15, -19, { tone: -0.3 });
        g.begin(1.5); g.limb(-16, -16, -16, -30, 0.8, 0.8, dk); g.limb(-16, -30, -9, -31, 0.8, 0.8, dk); g.blob(-8, -30, 2.4, 1.6, dk); g.px(-8, -28, em("#ffe0a0")); g.px(-7, -28, em("#ffe0a0"));
        g.lights.push({ x: -8, y: -27, z: 8, c: "#ffe0a0", p: 0.7, r: 18 });
      }, [17, 2]);
    }
    case "statue": {
      return lit(32, 24, 16, 20, (g) => {
        const st = g.mat(ramp("#6a6e80", "#0c0c1a", "#e8ecff", 0.82, 0.5)), gold = g.mat(ramp("#c8a04a"), 5);
        g.begin(1); g.slab([[-13, 0], [13, 0], [13, -8], [-13, -8]], st, 1.5);
        g.begin(1.5); g.slab([[-13, -8], [13, -8], [11, -11], [-11, -11]], st, 1);
        g.begin(2); g.slab([[-6, -2], [6, -2], [6, -6], [-6, -6]], gold, 0.8); g.line(-4, -4, 4, -4, { tone: -0.3 });
      }, [14, 2]);
    }
    case "merchant": {
      return lit(48, 44, 24, 40, (g) => {
        const post = g.mat(ramp("#3a2e2a")), wood = g.mat(ramp("#7a5a3a")), a1 = g.mat(ramp("#e8c04a", "#1a1008", "#fff8e0", 0.8, 0.5)), a2 = g.mat(ramp("#6a4ab0")), dk = g.mat(ramp("#2a2030")), steel = g.mat(ramp("#5a6070"), 3);
        g.begin(1); for (const x of [-19, 19]) g.limb(x, 0, x, -26, 1.1, 1, post);
        g.begin(2); g.slab([[-18, 0], [18, 0], [18, -10], [-18, -10]], wood, 1.2); g.slab([[-18, -10], [18, -10], [17, -13], [-17, -13]], wood, 1);
        g.begin(3); g.slab([[-14, -13], [-6, -13], [-6, -19], [-14, -19]], steel, 1); g.blob(-1, -16, 3.6, 3, g.mat(ramp("#c84a4a"), 3)); g.slab([[5, -13], [14, -13], [14, -20], [5, -20]], g.mat(ramp("#3a8a6a"), 2), 1); g.px(9, -18, em("#ffd25c"));
        g.begin(4); for (let x = -21; x < 21; x += 5) g.slab([[x, -24], [x + 5, -24], [x + 5, -32], [x, -32]], ((x + 21) / 5) % 2 ? a2 : a1, 0.8);
        g.begin(4.5); g.slab([[-8, -33], [8, -33], [8, -40], [-8, -40]], dk, 0.8); g.rect(-6, -37, 12, 1, em("#ffd25c")); g.rect(-4, -35, 8, 1, em("#ffd25c"));
        g.lights.push({ x: 0, y: -20, z: 8, c: "#ffd27a", p: 0.6, r: 20 });
      }, [20, 3]);
    }
    case "gate": {
      // The sealed gates: stairs, two cracked pillars with guardian heads (a cat and a dog), an arch of heavy stones with
      // a glowing paw keystone and banners. The opening (x -26..26, y -80..-8) stays dark: the hub runs its energy veil
      // inside it and hangs the chains and padlock (variant + 10) over it.
      const glow = v % 10 === 1 ? "#ff5a3a" : "#8a4aff", glowL = v % 10 === 1 ? "#ffc08a" : "#d8b8ff", cloth = v % 10 === 1 ? "#7a1a1a" : "#3a1a6a";
      if (v >= 10) return lit(56, 84, 28, 2, (g) => {
        const iron = g.mat(ramp("#6a6a82", "#0a0a14", "#e8e8ff", 0.8, 0.6), 5), gold = g.mat(ramp("#e0b040", "#1a1008", "#fff4c0", 0.8, 0.6), 6);
        for (let k = 0; k < 4; k++) for (const dir of [1, -1]) {
          g.begin(1 + k * 0.1 + (dir > 0 ? 0.05 : 0));
          for (let i = 0; i <= 13; i++) { const t = i / 13, x = dir * (-25 + t * 50), y = 6 + k * 17 + t * 8 + Math.sin(t * Math.PI) * 3; g.blob(x, y, i % 2 ? 2.2 : 1.6, i % 2 ? 1.4 : 2, iron, 0, 0.8); }
        }
        g.begin(3); g.slab([[-8, 34], [8, 34], [8, 48], [-8, 48]], gold, 1.5); g.limb(-5, 34, -5, 27, 1.1, 1.1, gold); g.limb(5, 34, 5, 27, 1.1, 1.1, gold); g.limb(-5, 26, 5, 26, 1.1, 1.1, gold);
        g.stamp(-3, 38, [".x.x.", "x...x", ".xxx.", ".xxx."], { x: { tone: -0.6 } });
      }, null);
      return lit(116, 132, 58, 126, (g) => {
        const st = g.mat(ramp("#4a4258", "#0a0812", "#d8d0f0", 0.82, 0.45)), st2 = g.mat(ramp("#3e3a4c", "#08060e", "#c8c0e0", 0.82, 0.42)), dark = g.mat(ramp("#0a0812", "#000000", "#1a1426", 0.4, 0.3)), ban = g.mat(ramp(cloth, "#0a0410", "#ffd8e0", 0.82, 0.45)), gold = g.mat(ramp("#c8a04a"), 5);
        // Stairs.
        for (let s = 0; s < 3; s++) { g.begin(0.5 + s * 0.1); g.slab([[-44 - s * 4, -4 - s * 3 + s * 3], [44 + s * 4, -4 - s * 3 + s * 3], [44 + s * 4, -10 + s * 3], [-44 - s * 4, -10 + s * 3]], s % 2 ? st2 : st, 1.2); }
        // The dark opening.
        g.begin(0.8); g.slab([[-26, -8], [26, -8], [26, -80], [-26, -80]], dark, 0.5);
        // Pillars with carved bands and glowing cracks.
        for (const x of [-38, 38]) {
          g.begin(2); g.slab([[x - 11, -12], [x + 11, -12], [x + 11, -96], [x - 11, -96]], st, 2.5);
          for (let y = -24; y > -96; y -= 16) g.line(x - 10, y, x + 10, y, { tone: -0.3 });
          for (let y = -20; y > -96; y -= 16) g.line(x - 10, y, x + 10, y, { tone: 0.12 });
          g.line(x - 2, -70, x + 2, -58, em(glow)); g.line(x + 2, -58, x - 1, -46, em(glow)); g.px(x, -64, em(glowL)); g.line(x - 4, -36, x + 1, -26, em(glow));
          g.begin(2.5); g.slab([[x - 14, -96], [x + 14, -96], [x + 14, -102], [x - 14, -102]], st2, 1.5); g.slab([[x - 13, -12], [x + 13, -12], [x + 13, -17], [x - 13, -17]], st2, 1.5);
        }
        // Guardian heads: a cat on the left, a dog on the right, eyes lit.
        g.begin(3); g.blob(-38, -110, 8, 7, st); g.slab([[-45, -112], [-43, -122], [-38, -114]], st, 1); g.slab([[-38, -114], [-33, -122], [-31, -112]], st, 1); g.blob(-38, -106, 3.4, 2.2, st2);
        g.px(-41, -111, em(glow)); g.px(-40, -111, em(glowL)); g.px(-36, -111, em(glowL)); g.px(-35, -111, em(glow));
        g.blob(38, -110, 8, 7, st); g.blob(30, -108, 3, 6, st2); g.blob(46, -108, 3, 6, st2); g.blob(38, -105, 4, 3, st2); g.px(38, -107, { tone: -0.5 });
        g.px(35, -111, em(glow)); g.px(36, -111, em(glowL)); g.px(40, -111, em(glowL)); g.px(41, -111, em(glow));
        // The arch and its keystone.
        for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI, x = Math.cos(a) * 31, y = -80 + Math.sin(a) * 22; g.begin(3.2 + (i % 2) * 0.1); g.blob(x, y, 5, 4.6, i % 2 ? st : st2, a, 0.6); }
        g.begin(4); g.slab([[-8, -96], [8, -96], [7, -112], [-7, -112]], st, 1.5);
        g.disc(0, -104, 2.6, em(glow)); g.px(0, -104, em(glowL)); for (const [x, y] of [[-4, -108], [-1.5, -110], [1.5, -110], [4, -108]]) g.disc(x, y, 0.9, em(glow));
        // Banners on the inside of the arch.
        for (const x of [-20, 20]) { g.begin(4.2); g.slab([[x - 4, -80], [x + 4, -80], [x + 4, -54], [x, -50], [x - 4, -54]], ban, 1); g.line(x, -74, x, -60, em(glow)); g.line(x - 3, -68, x + 3, -68, em(glow)); g.line(x - 4, -80, x + 4, -80, { mat: gold }); }
        g.lights.push({ x: 0, y: -104, z: 10, c: glow, p: 1, r: 36 }); g.lights.push({ x: -38, y: -60, z: 8, c: glow, p: 0.6, r: 22 }); g.lights.push({ x: 38, y: -60, z: 8, c: glow, p: 0.6, r: 22 });
      }, [56, 5]);
    }
    default: return null;
  }
}
