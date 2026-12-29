// How the street's happenings look (game/street): a crate on a parachute with a red flare, a food truck with a lit
// hatch, a glitching ATM, a hydrant's water column, a hissing gas cloud with its countdown, a transformer's sparks.
// Sprites on the lit painter (gfx/rig); the rest is drawn per frame. Drawing only.
import { pen, surface } from "./surface";
import { pixArc, pixOval, pixPath } from "./pixline";
import { mix } from "./pixel";
import { Rig, type Brush } from "./rig";
import { ctxText } from "./font";
import { atlasFrame, glowOf } from "./streetatlas";
import { AFFIX, CLAW_COST, DEALS, DEAL_HOLD, DEAL_NEAR, FIGHT_SECONDS, type Claw, type Happening } from "../game/street";
import type { Affix, Enemy } from "../game/types";

const ramp = (c: string, dark = "#120c24", light = "#fff1cc", d = 0.84, l = 0.52) => [mix(c, dark, d), mix(c, dark, d * 0.62), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];
const em = (c: string): Brush => ({ em: c });
type Spr = { img: HTMLCanvasElement; ax: number; ay: number };
const cache = new Map<string, Spr>();
function lit(key: string, w: number, h: number, ax: number, ay: number, paint: (g: Rig) => void): Spr {
  const hit = cache.get(key);
  if (hit) return hit;
  const g = new Rig(w, h); g.ox = ax; g.oy = ay; g.ink = 0.16;
  paint(g);
  const p = g.render("#7a98ff", 0.42); p.outline("#14111f");
  const s = { img: p.canvas(), ax, ay };
  cache.set(key, s);
  return s;
}

const crate = () => atlasFrame("supply") ?? lit("crate", 20, 20, 10, 17, (g) => {
  const wd = g.mat(ramp("#9a7050")), band = g.mat(ramp("#3a6a3a"), 2);
  g.begin(1); g.slab([[-8, 0], [8, 0], [8, -9], [-8, -9]], wd, 1.2); g.begin(1.5); g.slab([[-8, -9], [8, -9], [7, -14], [-7, -14]], wd, 1.2);
  g.line(-8, -4, 8, -4, { mat: band }); g.line(-7, -11, 7, -11, { mat: band }); g.line(0, -14, 0, 0, { mat: band });
  g.stamp(-6, -8, ["xx.x"], { x: { tone: 0.4 } });
});
const chute = () => atlasFrame("chute") ?? lit("chute", 40, 34, 20, 32, (g) => {
  const cloth = g.mat(ramp("#e8e0d0", "#1a1830", "#ffffff", 0.7, 0.4)), red = g.mat(ramp("#c84a3a")), cord = g.mat(ramp("#3a3a44"));
  g.begin(2); g.blob(0, -24, 17, 7, cloth, 0, 0.8);
  for (let i = -2; i <= 2; i++) g.slab([[i * 7 - 3.5, -18], [i * 7 + 3.5, -18], [i * 7 + 3, -30], [i * 7 - 3, -30]], i % 2 ? red : cloth, 1);
  g.begin(1); for (const x of [-15, -7, 7, 15]) g.line(x, -18, Math.sign(x) * 3, 0, { make: true, mat: cord });
});
const truck = () => atlasFrame("truck") ?? lit("truck", 64, 44, 32, 38, (g) => {
  const body = g.mat(ramp("#e8c84a", "#1a1408", "#fff8e0", 0.8, 0.45), 3), dk = g.mat(ramp("#2a2a34")), glass = g.mat(ramp("#3a5a80", "#0a0e1a", "#d8f0ff", 0.85, 0.7), 6), aw = g.mat(ramp("#c84a3a"));
  g.begin(1); for (const x of [-18, 16]) g.blob(x, -3, 4, 4, dk);
  g.begin(2); g.slab([[-28, -3], [28, -3], [28, -26], [-22, -26], [-28, -18]], body, 2);
  g.slab([[-27, -18], [-22, -25], [-17, -25], [-17, -18]], glass, 1);
  g.slab([[-12, -22], [20, -22], [20, -12], [-12, -12]], dk, 1);
  for (let x = -11; x < 20; x++) for (let y = -21; y < -12; y++) g.px(x, y, em(y < -18 ? "#ffe0a0" : y < -15 ? "#ffcf80" : "#e8a060"));
  for (const [x, c] of [[-8, "#e85a4a"], [-3, "#f0c050"], [3, "#8ad070"], [9, "#f0a0c0"], [15, "#ffffff"]] as [number, string][]) g.px(x, -16, em(c));
  g.begin(3); for (let x = -13; x < 21; x += 4) g.slab([[x, -22], [x + 4, -22], [x + 4, -26], [x, -26]], (x + 13) % 8 ? aw : body, 0.6);
  g.begin(3.5); g.slab([[-6, -27], [18, -27], [18, -34], [-6, -34]], dk, 1);
  for (let x = -5; x < 18; x++) for (let y = -33; y < -28; y++) g.px(x, y, em("#2a1830"));
  g.stamp(-3, -33, ["xxx..x...xx..x...xx", ".x..x.x.x...x.x.x..", ".x..xxx.x...x.x..x.", ".x..x.x.x...x.x...x", ".x..x.x..xx..x..xx."], { x: em("#ff4fd8") });
  g.rect(26, -10, 2, 2, em("#fff0c0"));
});
const atm = () => atlasFrame("atm") ?? lit("atm", 22, 34, 11, 30, (g) => {
  const shell = g.mat(ramp("#5a6070", "#0a0a16", "#e0e8ff", 0.8, 0.55), 3), side = g.mat(ramp("#3a3e4a"));
  g.begin(1); g.slab([[5, 0], [8, -2], [8, -28], [5, -26]], side, 0.8);
  g.begin(2); g.slab([[-7, 0], [5, 0], [5, -26], [-7, -26]], shell, 1.2);
  g.rect(-6, -24, 10, 3, em("#5af0a0")); g.rect(-5, -19, 8, 6, em("#3a8a5a")); g.stamp(-4, -18, ["$.$", ".$.", "$.$"], { $: em("#d0ffe0") });
  g.rect(-5, -10, 8, 1, em("#ffd25c")); g.line(-6, -26, 4, -14, { tone: 0.3 });
});

// Lucky Claw: a glass cabinet full of plush toys under a neon marquee, the claw hanging inside.
const claw = (lit2: boolean) => atlasFrame("claw", lit2 ? 1 : 0) ?? lit("claw" + lit2, 26, 44, 13, 40, (g) => {
  const body = g.mat(ramp("#c83a8a", "#1a0a1a", "#ffe0f0", 0.82, 0.5), 3), glass = g.mat(ramp("#3a4a6a", "#0a0e1a", "#d8f0ff", 0.85, 0.7), 6), dk = g.mat(ramp("#22242e")), steel = g.mat(ramp("#b8c0cc"), 5);
  g.begin(1); g.slab([[-10, 0], [10, 0], [10, -14], [-10, -14]], body, 1.5);
  g.slab([[-4, -3], [4, -3], [4, -7], [-4, -7]], dk, 0.6);
  g.begin(1.2); g.slab([[-10, -14], [10, -14], [10, -32], [-10, -32]], glass, 1);
  for (let i = 0; i < 7; i++) g.blob(-7 + i * 2.4, -16 - (i % 2) * 2, 1.8, 1.6, g.mat(ramp(["#ff8ac8", "#8ad8ff", "#ffe08a", "#8ae08a", "#c8a0ff"][i % 5])));
  g.line(1, -32, 1, -24, { make: true, mat: steel }); g.line(-1, -23, 3, -23, { make: true, mat: steel }); g.px(-1, -22, { make: true, mat: steel }); g.px(3, -22, { make: true, mat: steel });
  g.line(-8, -18, 6, -30, { tone: 0.35 });
  g.begin(2); g.slab([[-11, -32], [11, -32], [11, -38], [-11, -38]], body, 1.2);
  g.rect(-9, -37, 18, 4, em(lit2 ? "#ffe08a" : "#ff4fd8"));
  for (let i = -8; i < 9; i += 2) g.px(i, -35, em("#ffffff"));
  for (let i = -9; i < 10; i += 3) g.px(i, -39, em(i % 2 ? "#ff4fd8" : "#5af0ff"));
  g.lights.push({ x: 0, y: -24, z: 8, c: "#ff8ac8", p: 0.7, r: 20 });
});
// The back-alley dealer: a hooded figure in a long coat, eyes lit, an open case of glowing goods.
const dealer = () => atlasFrame("dealer") ?? lit("dealer", 26, 40, 13, 36, (g) => {
  const coat = g.mat(ramp("#3a2e48", "#08060e", "#d0c0ff", 0.85, 0.45)), hood = g.mat(ramp("#2a2236")), skin = g.mat(ramp("#6a5a7a")), box = g.mat(ramp("#5a3a2a"), 3);
  g.begin(1); g.slab([[-6, 0], [6, 0], [5, -18], [-5, -18]], coat, 2); g.line(0, -2, 0, -16, { tone: -0.3 });
  g.begin(2); g.blob(0, -22, 5.5, 5.5, hood); g.blob(0, -21, 3.4, 3, skin, 0, 0.5); g.px(-1, -22, em("#c84aff")); g.px(2, -22, em("#c84aff"));
  g.begin(3); g.limb(-4, -15, 4, -10, 1.6, 1.4, coat); g.slab([[1, -11], [12, -11], [12, -7], [1, -7]], box, 1);
  for (let i = 0; i < 4; i++) g.px(3 + i * 2.5, -12, em(["#c84aff", "#5af0ff", "#ffd25c", "#ff4fd8"][i]));
  g.lights.push({ x: 6, y: -12, z: 8, c: "#c84aff", p: 0.7, r: 14 });
});
// Lit parts (signs, screens, goods) are handed back to be drawn over the night.
export type Shine = (img: HTMLCanvasElement, x: number, y: number) => void;
const shineOf = (s: Spr, x: number, y: number, shine?: Shine) => { const g = shine && glowOf(s.img); if (g) shine!(g, x, y); };
export function clawObjects(push: (y: number, draw: () => void) => void, c: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, claws: Claw[], px: number, py: number, caps: number, t: number, wave = 0, shine?: Shine) {
  for (const k of claws) {
    if (Math.abs(k.x - px) > 300 || Math.abs(k.y - py) > 220) continue;
    const s = claw(k.flash > 0 && Math.floor(t * 12) % 2 === 0);
    push(k.y, () => {
      c.drawImage(s.img, X(k.x - s.ax), Y(k.y - s.ay)); shineOf(s, X(k.x - s.ax), Y(k.y - s.ay), shine);
      const near = Math.hypot(px - k.x, py - k.y) < 50;
      if (k.tries >= 5) { if (near) ctxText(c, "EMPTY", X(k.x) - 10, Y(k.y) - 50, "#8a8aa0"); return; }
      if (near) { const cost = CLAW_COST(k, wave), txt = cost + " CAPS"; ctxText(c, txt, X(k.x) - txt.length * 2, Y(k.y) - 50, caps >= cost ? "#ffd25c" : "#ff6a6a"); }
      if (k.ch > 0) { c.fillStyle = "#16121f"; c.fillRect(X(k.x) - 9, Y(k.y) + 4, 18, 3); c.fillStyle = "#ffd25c"; c.fillRect(X(k.x) - 8, Y(k.y) + 5, Math.round(16 * Math.min(1, k.ch)), 1); }
      if (k.flash > 0) ctxText(c, k.last === "win" ? "WIN!" : "NOPE", X(k.x) - 8, Y(k.y) - 58 - Math.round((1 - k.flash) * 8), k.last === "win" ? "#8aff8a" : "#ff6a6a");
    });
  }
}

// Ground marks under the happenings: the gas cloud's edge, the truck's warm circle, the geyser's wet ring.
export function streetGround(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, list: Happening[], t: number) {
  for (const h of list) {
    if (h.kind === "dealer" && !h.done) { // where to stand, and how long the handshake still takes
      const k = Math.min(1, (h.hold ?? 0) / DEAL_HOLD), r = DEAL_NEAR; c.globalAlpha = 0.55; pixArc(c, X(h.x), Y(h.y), r, r / 1.3, 1, "#c84aff", 0, Math.PI * 2, [3, 3], -t * 8);
      if (k > 0) { c.globalAlpha = 1; pixArc(c, X(h.x), Y(h.y), r, r / 1.3, 3, "#c84aff", -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); } c.globalAlpha = 1;
    }
    if (h.kind === "gas") {
      const k = h.t / 6, pulse = 0.35 + 0.35 * Math.abs(Math.sin(t * (4 + k * 10)));
      c.globalAlpha = pulse; pixArc(c, X(h.x), Y(h.y), h.r, h.r * 0.62, 1, k > 0.75 ? "#ff5a3a" : "#9aff5a");
      c.globalAlpha = 0.16 + k * 0.12; c.fillStyle = "#7ad04a"; pixOval(c, X(h.x), Y(h.y), h.r * Math.min(1, k * 1.6), h.r * 0.62 * Math.min(1, k * 1.6), "#7ad04a");
    } else if (h.kind === "truck") {
      c.globalAlpha = 0.18 + 0.06 * Math.sin(t * 3); pixOval(c, X(h.x), Y(h.y + 4), h.r, h.r * 0.6, h.on ? "#7ee08a" : "#ffcf80");
    } else if (h.kind === "geyser") {
      c.globalAlpha = 0.3; pixOval(c, X(h.x), Y(h.y + 2), h.r * Math.min(1, h.t * 2), h.r * 0.55 * Math.min(1, h.t * 2), "#5ab0ff");
    } else if (h.kind === "fight") {
      // A chalk ring; red and pulsing once the fight is on, the clock running round its rim.
      const on = !!h.on, k = on ? Math.min(1, h.t / FIGHT_SECONDS) : 0;
      c.globalAlpha = on ? 0.75 + 0.25 * Math.sin(t * 8) : 0.55; pixArc(c, X(h.x), Y(h.y), h.r, h.r * 0.8, 2, on ? "#ff5a4a" : "#e8e4dc", 0, Math.PI * 2, on ? undefined : [14, 5]);
      if (on && k > 0) { c.globalAlpha = 1; pixArc(c, X(h.x), Y(h.y), h.r + 4, (h.r + 4) * 0.8, 2, "#ffd25c", -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); }
      c.globalAlpha = 0.5; c.fillStyle = on ? "#ff5a4a" : "#e8e4dc"; c.fillRect(X(h.x) - 6, Y(h.y), 12, 1); c.fillRect(X(h.x), Y(h.y) - 4, 1, 9);
    } else if (h.kind === "boom") {
      const k = Math.min(1, h.t / 0.85); c.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 20)); 
      pixArc(c, X(h.x), Y(h.y), h.r * k, h.r * 0.62 * k, 1, "#ff5a3a");
      pixArc(c, X(h.x), Y(h.y), h.r, h.r * 0.62, 1, "#ff5a3a");
    } else if (h.kind === "drop" && !h.landed) {
      const k = Math.min(1, h.t / 4); c.globalAlpha = 0.25 + k * 0.4; pixOval(c, X(h.x), Y(h.y), 4 + k * 6, 2 + k * 3, "#05060c");
      c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8); c.fillStyle = "#ff4a3a"; c.fillRect(X(h.x) - 1, Y(h.y) - 1, 2, 2);
    }
  }
  c.globalAlpha = 1;
}

// Standing things, sorted with the rest of the world.
export function streetObjects(push: (y: number, draw: () => void) => void, c: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, list: Happening[], t: number, shine?: Shine) {
  for (const h of list) {
    if (h.kind === "drop") {
      const k = Math.min(1, h.t / 4), alt = h.landed ? 0 : Math.round((1 - k) * 130), sway = h.landed ? 0 : Math.round(Math.sin(t * 2 + h.id) * 3), cr = crate(), ch = chute();
      push(h.y, () => {
        if (!h.landed) c.drawImage(ch.img, X(h.x - ch.ax + sway), Y(h.y - ch.ay - alt - 14));
        c.drawImage(cr.img, X(h.x - cr.ax + sway), Y(h.y - cr.ay - alt));
        if (h.landed) { // red flare smoke curling up from the crate
          c.fillStyle = "#c8505a";
          for (let i = 0; i < 5; i++) { const q = (t * 0.8 + i / 5) % 1; c.globalAlpha = 0.5 * (1 - q); const s = 2 + Math.round(q * 4); c.fillRect(X(h.x + 6 + Math.sin(q * 6 + i) * 4) - s / 2, Y(h.y - 16 - q * 34), s, s); }
          c.globalAlpha = 1;
        }
      });
    } else if (h.kind === "truck") {
      const s = truck(), arrive = Math.min(1, h.t / 1.2), leave = Math.max(0, (h.t - (h.life - 1.2)) / 1.2), dx = Math.round((1 - arrive) * -90 + leave * 90);
      push(h.y, () => {
        c.drawImage(s.img, X(h.x - s.ax + dx), Y(h.y - s.ay)); shineOf(s, X(h.x - s.ax + dx), Y(h.y - s.ay), shine);
        const text = h.on ? "EATING" : "TACO HERE";
        ctxText(c, text, X(h.x) - text.length * 2, Y(h.y) - 48, h.on ? "#7ee08a" : "#ffd25c");
      });
    } else if (h.kind === "atm") {
      const s = atm(), jit = h.t < 3 ? Math.round(Math.sin(t * 40) * 1) : 0;
      push(h.y, () => { c.drawImage(s.img, X(h.x - s.ax + jit), Y(h.y - s.ay)); shineOf(s, X(h.x - s.ax + jit), Y(h.y - s.ay), shine); });
    } else if (h.kind === "geyser") {
      push(h.y + 1, () => {
        const hgt = Math.round(Math.min(1, h.t * 3) * (34 + Math.sin(t * 14) * 4) * Math.min(1, (h.life - h.t) * 2));
        for (let j = 0; j < hgt; j++) { const w = 1 + Math.round((j / Math.max(1, hgt)) * 3 + Math.sin(t * 20 + j) * 0.8); c.fillStyle = j % 3 ? "#8ac8ff" : "#d8f0ff"; c.globalAlpha = 0.8; c.fillRect(X(h.x) - w, Y(h.y - 10 - j), w * 2, 1); }
        c.fillStyle = "#d8f0ff";
        for (let i = 0; i < 10; i++) { const q = (t * 1.5 + i / 10) % 1, a = i * 2.4; c.globalAlpha = 0.7 * (1 - q); c.fillRect(X(h.x + Math.cos(a) * q * 26), Y(h.y - 10 - hgt + q * q * (hgt + 10) + Math.sin(a) * q * 8), 1, 2); }
        c.globalAlpha = 1;
      });
    } else if (h.kind === "dealer") {
      const s = dealer(), fade = Math.min(1, h.t * 2, (h.life - h.t) * 2);
      push(h.y, () => {
        c.globalAlpha = fade; c.drawImage(s.img, X(h.x - s.ax), Y(h.y - s.ay)); c.globalAlpha = 1; if (fade === 1) shineOf(s, X(h.x - s.ax), Y(h.y - s.ay), shine);
      });
      // What you get and what it costs, over everybody's head, also over the one who stands there and thinks.
      if (!h.done) push(h.y + 48, () => DEALS[h.deal ?? 0].name.split(" · ").forEach((txt, n) => { const tx = X(h.x) - txt.length * 2, ty = Y(h.y) - 68 + n * 8; ctxText(c, txt, tx + 1, ty + 1, "#16121f"); ctxText(c, txt, tx, ty, n ? "#ff8a7a" : "#8aff8a"); }));
    } else if (h.kind === "bounty" && h.target && !h.target.dead) {
      const e = h.target, left = Math.max(0, Math.ceil(h.life - h.t));
      push(e.y + 0.5, () => {
        const bx = X(e.x), by = Y(e.y) - 44 - Math.round(Math.sin(t * 5) * 1.5);
        c.fillStyle = "#16121f"; c.fillRect(bx - 15, by - 2, 30, 9); c.fillStyle = "#c83a3a"; c.fillRect(bx - 14, by - 1, 28, 7);
        ctxText(c, "WANTED", bx - 12, by, "#ffe8c8");
        ctxText(c, left + "S", bx - (left > 9 ? 5 : 3), by + 9, left <= 10 ? "#ff6a6a" : "#ffd25c");
      });
    } else if (h.kind === "fight" && h.on && !h.done) {
      const left = Math.max(0, Math.ceil(FIGHT_SECONDS - h.t));
      push(h.y - 60, () => ctxText(c, String(left), X(h.x) - (left > 9 ? 4 : 2), Y(h.y) - h.r * 0.8 - 12, "#ffd25c", 2));
    } else if (h.kind === "gas") {
      push(h.y, () => {
        for (let i = 0; i < 14; i++) { const q = (t * 0.35 + i / 14) % 1, a = i * 2.39; c.globalAlpha = 0.28 * Math.sin(q * Math.PI); c.fillStyle = i % 2 ? "#8ad05a" : "#b8f07a"; const s = 4 + Math.round(q * 8); c.fillRect(X(h.x + Math.cos(a) * h.r * 0.6 * q) - s / 2, Y(h.y + Math.sin(a) * h.r * 0.35 * q - q * 14) - s / 2, s, s); }
        c.globalAlpha = 1;
        const left = Math.max(0, Math.ceil(6 - h.t));
        if (left > 0) ctxText(c, String(left), X(h.x) - 2, Y(h.y) - 22, left <= 2 ? "#ff5a3a" : "#c8ff8a", 2);
      });
    }
  }
}

// Elite traits: an aura on the ground and the trait's name over the head, so you know what you are dealing with.
// In a crowd the names buried each other: the three nearest are named, all others carry their trait as a small sign.
const TRAIT: Record<string, string[]> = {
  swift: ["x..x...", ".x..x..", "..x..x.", ".x..x..", "x..x..."],
  volatile: ["x..x..x", ".xxxxx.", "xxxxxxx", ".xxxxx.", "x..x..x"],
  splitter: [".x...x.", "xx...xx", ".x.x.x.", "xx...xx", ".x...x."],
  mender: ["..xxx..", "..xxx..", "xxxxxxx", "..xxx..", "..xxx.."],
};
const art = new Map<string, HTMLCanvasElement>();
function kept(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) { let cv = art.get(key); if (cv) return cv; if (art.size > 600) art.clear(); cv = surface(w, h); paint(pen(cv)); art.set(key, cv); return cv; }
/** The ring at an elite's feet, one step of its turn. */
const ringArt = (rr: number, a: string, b: string, on: number, off: number, step: number) => { const R = Math.ceil(rr) + 2, H = Math.ceil(rr * 0.55) + 2; return kept(`${rr.toFixed(1)}${a}${b}${off},${step}`, R * 2 + 1, H * 2 + 1, (c) => { pixArc(c, R, H, rr, rr * 0.55, 1, a, 0, Math.PI * 2, [on, b ? on + off * 2 : off], -step); if (b) pixArc(c, R, H, rr, rr * 0.55, 1, b, 0, Math.PI * 2, [on, on + off * 2], -step + on + off); }); };
/** A name over a head, dark all round so that it reads on fire as on snow. */
const nameArt = (text: string, color: string) => kept(text + color, text.length * 4 + 3, 9, (c) => { for (const [i, j] of ROUND) ctxText(c, text, 1 + i, 1 + j, "#0c0914"); ctxText(c, text, 1, 1, color); });
/** The small sign of a trait, on its dark rim. */
const signArt = (id: Affix) => kept(`sign${id}`, 9, 7, (c) => { for (const [d, col] of [[1, "#16121f"], [0, AFFIX[id].color]] as const) { c.fillStyle = col; TRAIT[id].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "x") { if (d) c.fillRect(i, j, 3, 3); else c.fillRect(i + 1, j + 1, 1, 1); } }); } });
const ROUND = [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
export function eliteMarks(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, elites: Enemy[], t: number, after: boolean, px = 0, py = 0, speaks?: Set<number>) {
  const far = (e: Enemy) => (e.x - px) ** 2 + (e.y - py) ** 2;
  const named = after ? new Set(elites.filter((e) => !e.dead && e.affix && far(e) < 170 * 170).sort((a, b) => far(a) - far(b)).slice(0, 3)) : null;
  for (const e of elites) {
    if (e.dead || !e.affix) continue;
    const a = AFFIX[e.affix], b = e.affix2 && AFFIX[e.affix2]; // b: a second trait, on 2x heat
    if (!after) {
      // A flat ring at its feet: a clean line that turns, quick for the swift one, in pieces for the one that splits, two colours for two traits.
      const rr = e.r + 5, on = Math.max(5, Math.round(rr * 0.9)), off = e.affix === "splitter" ? 4 : 3, turn = (e.affix === "swift" ? t * 4 : t * 0.8) * rr;
      const g = ringArt(rr, a.color, b ? b.color : "", on, off, ((Math.round(turn) % (b ? 2 * (on + off) : on + off)) + 2 * (on + off)) % (b ? 2 * (on + off) : on + off));
      c.globalAlpha = 0.6 + 0.2 * Math.sin(t * 5 + e.id); c.drawImage(g, X(e.x) - (g.width >> 1), Y(e.y) - (g.height >> 1));
      c.globalAlpha = 1;
    } else {
      c.globalCompositeOperation = "source-over";
      if (!named!.has(e)) {
        if (speaks && !speaks.has(e.id)) continue;
        for (const [id, dx] of (e.affix2 ? [[e.affix, -5], [e.affix2, 5]] : [[e.affix, 0]]) as [Affix, number][]) c.drawImage(signArt(id), X(e.x) - 4 + dx, Y(e.y) - 39);
        continue;
      }
      for (const [w, up] of (b ? [[a, 38], [b, 46]] : [[a, 38]]) as [{ name: string; color: string }, number][]) { const g = nameArt(w.name, w.color); c.drawImage(g, X(e.x) - w.name.length * 2 - 1, Y(e.y) - up - 1); }
    }
  }
}

// After the night: sparks and arcs that should glow at full strength.
export function streetGlow(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, list: Happening[], t: number) {
  c.globalCompositeOperation = "lighter";
  for (const h of list) {
    if (h.kind === "fight") { // the ring glows through the night, brighter once the fight is on
      c.fillStyle = h.on ? "#ff5a4a" : "#c8c4bc"; c.globalAlpha = h.on ? 0.55 + 0.25 * Math.sin(t * 8) : 0.3;
      pixArc(c, X(h.x), Y(h.y), h.r, h.r * 0.8, 2, h.on ? "#ff5a4a" : "#c8c4bc", 0, Math.PI * 2, h.on ? undefined : [14, 5]);
      continue;
    }
    if (h.kind !== "surge") continue;
    const sx = X(h.x + 7), sy = Y(h.y - 42);
    for (let i = 0; i < 4; i++) { const a = t * 17 + i * 1.7; c.globalAlpha = 0.8; c.fillStyle = i % 2 ? "#ffffff" : "#8ad8ff"; c.fillRect(sx + Math.round(Math.cos(a) * 4), sy + Math.round(Math.sin(a * 1.3) * 3), 1, 1); }
    for (const z of h.zaps) {
      const n = 7, x0 = X(z.x), y0 = Y(z.y), x1 = X(z.tx), y1 = Y(z.ty);
      c.globalAlpha = 1 - z.t / 0.18; const pts = [{ x: x0, y: y0 }];
      for (let i = 1; i < n; i++) { const k = i / n; pts.push({ x: x0 + (x1 - x0) * k + Math.sin(i * 7.1 + z.t * 90) * 4, y: y0 + (y1 - y0) * k + Math.cos(i * 5.3 + z.t * 80) * 4 }); }
      pts.push({ x: x1, y: y1 }); pixPath(c, pts, 3, "#3a6ad8"); pixPath(c, pts, 1, "#e8f8ff");
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
}

export function streetLights(out: { x: number; y: number; r: number; color: string; a?: number }[], list: Happening[], t: number) {
  for (const h of list) {
    if (h.kind === "surge") out.push({ x: h.x + 7, y: h.y - 42, r: 90, color: "#8ad8ff", a: 0.5 + 0.5 * Math.abs(Math.sin(t * 23)) });
    else if (h.kind === "truck") out.push({ x: h.x, y: h.y - 14, r: 80, color: h.on ? "#7ee08a" : "#ffcf80", a: 0.9 });
    else if (h.kind === "drop" && h.landed) out.push({ x: h.x, y: h.y - 8, r: 60, color: "#ff5a4a", a: 0.6 + 0.3 * Math.sin(t * 9) });
    else if (h.kind === "gas") out.push({ x: h.x, y: h.y, r: h.r * 1.4, color: h.t > 4.5 ? "#ff7a3a" : "#8aff5a", a: 0.45 });
    else if (h.kind === "dealer") out.push({ x: h.x, y: h.y - 14, r: 50, color: "#c84aff", a: 0.7 });
    else if (h.kind === "fight") out.push({ x: h.x, y: h.y, r: h.r * 1.6, color: h.on ? "#ff5a4a" : "#e8e4dc", a: h.on ? 0.5 + 0.2 * Math.sin(t * 8) : 0.3 });
    else if (h.kind === "bounty" && h.target) out.push({ x: h.target.x, y: h.target.y - 12, r: 50, color: "#ff4a4a", a: 0.6 });
    else if (h.kind === "atm") out.push({ x: h.x, y: h.y - 16, r: 50, color: "#5af0a0", a: h.t < 3 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 30)) : 0.6 });
  }
}
