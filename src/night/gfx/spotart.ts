// Pictures for everything one can use in the open world (rules in game/spots): the paw drop that floats over it, the key
// with its words, how a Stray sits, bathes and carries something warm, the thirteen stamps, memories, embers, the fire, the
// sky in the telescope, marks on the wall, the snowman, the boat. Whole pixels only; drawing only.
import { Pix, darken, lighten, mix, type Color } from "./pixel";
import { ctxText, text, textWidth } from "./font";
import { appearanceKey, type Appearance, type AvAnim, type View } from "./avatar";
import { skinOf } from "./walker_parts";
import { padPix } from "./padart";
import { padFor, padSet } from "../core/padkeys";
import { figureNow, handsAt, paintWalker, WANIMS, WK_FOOT, WK_WATER, WK_X, type WAnim } from "./walker";
import { REGIONS, type RegionId } from "../world/places";
import type { GhostAct } from "../data/placetexts";

type Ctx = CanvasRenderingContext2D;
export const INK = "#120e1c", GOLD = "#ffd25c", MINT = "#8ce0b4";
const memo = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T { let v = memo.get(key) as T | undefined; if (v === undefined) { v = make(); memo.set(key, v); } return v; }
/** A picture from rows of letters; every letter is a colour of the palette, a dot is nothing. */
export function art(rows: string[], pal: Record<string, Color>, x = 0, y = 0, into?: Pix): Pix {
  const p = into ?? new Pix(Math.max(...rows.map((r) => r.length)) + x, rows.length + y);
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) p.set(x + i, y + j, c); } });
  return p;
}
const words = (c: Ctx, s: string, x: number, y: number, col: string, ink = INK) => { ctxText(c, s, x + 1, y + 1, ink); ctxText(c, s, x, y, col); };

// ---------------------------------------------------------------- the paw drop
// Small and dim from afar, a full drop with a paw in it when one comes near, a tick when nothing is left to do.
const DROP = [
  "....ooooooo....",
  "..oohhhhhhgoo..",
  ".ohhgggggggggo.",
  ".ohgdddddddgGo.",
  "ohgdddpdpdddgGo",
  "ohgdpdpdpdpdgGo",
  "ohgdpdddddpdgGo",
  "ohgddddpddddgGo",
  "ohgdddpppdddgGo",
  "ohgddpppppddgGo",
  ".ogddpppppdgGo.",
  ".oggdddddddgGo.",
  "..oggdddddgGo..",
  "...oggdddgGo...",
  "....oggggGo....",
  ".....ogGGo.....",
  "......oGo......",
  ".......o.......",
];
const SEED = [".ooooo.", "ohhggGo", "ohgggGo", "oggggGo", ".oggGo.", "..oGo..", "...o..."];
const TICK = ["......ooo", ".....ommo", "oo..ommo.", "omoommo..", "ommmmo...", ".ommo....", "..oo....."];
export function dropSprite(big: boolean, col: Color = GOLD): HTMLCanvasElement {
  return once(`drop${big}${col}`, () => art(big ? DROP : SEED, { o: INK, h: lighten(col, 0.7), g: col, G: darken(col, 0.38), d: "#2a1c40", p: "#fff3d6" }).canvas());
}
export const tickSprite = () => once("tick", () => art(TICK, { o: INK, m: MINT }).canvas());

export type Device = "key" | "pad" | "touch";
export type Plate = { img: HTMLCanvasElement; down: HTMLCanvasElement; w: number; h: number };
const ARROWS: Record<string, string[]> = { "↑": ["..x..", ".xxx.", "x.x.x", "..x..", "..x.."], "↓": ["..x..", "..x..", "x.x.x", ".xxx.", "..x.."], "←": ["..x..", ".x...", "xxxxx", ".x...", "..x.."], "→": ["..x..", "...x.", "xxxxx", "...x.", "..x.."] };
const FINGER = ["...oo....", "..oppo...", "..oppo...", "..oppooo.", "..oppppoo", "ooopppppo", "opoppppso", "opppppPso", ".opppppso", "..oppsso.", "..ooooo.."];
/** The key itself: a cap, a pad button or a paw that taps; `down` is one pixel lower. */
function keyCap(p: Pix, x: number, y: number, key: string, device: Device, down: boolean): number {
  if (device === "touch") { art(FINGER, { o: INK, p: "#fff3d6", P: "#f0d8a8", s: "#d8b888" }, x + 1, y + (down ? 2 : 1), p); return 11; }
  if (device === "pad") { const b = padPix(padSet(), padFor("use")[0]); p.draw(b, x, y - 2 + (down ? 1 : 0)); return b.w; }
  const arrow = ARROWS[key], w = Math.max(13, arrow ? 13 : textWidth(key) + 8), d = down ? 1 : 0;
  p.rect(x + 1, y, w - 2, 14, INK); p.rect(x, y + 1, w, 12, INK); p.rect(x + 1, y + 1 + d, w - 2, 12 - d, "#a89a86"); p.rect(x + 1, y + 1 + d, w - 2, 9, "#f6eedd"); p.hline(x + 2, y + 1 + d, w - 4, "#ffffff"); p.set(x + 1, y + 1 + d, "#dccfb8"); p.set(x + w - 2, y + 1 + d, "#dccfb8");
  if (arrow) art(arrow, { x: INK }, x + 4, y + 3 + d, p); else text(p, key, x + ((w - textWidth(key)) >> 1), y + 3 + d, INK);
  return w;
}
/** Key, name and what it does, on one small sign with a tip that points at the thing. */
export function plateSprite(device: Device, key: string, name: string, use: string): Plate {
  return once(`plate|${device}|${device === "pad" ? `${padSet()}${padFor("use")[0]}` : key}|${name}|${use}`, () => {
    const make = (down: boolean) => {
      const probe = new Pix(80, 20), kw = keyCap(probe, 0, 0, key, device, false), tw = Math.max(textWidth(name), textWidth(use)), w = kw + tw + 14, h = 21, p = new Pix(w, h + 4);
      p.rect(2, 0, w - 4, h, INK); p.rect(0, 2, w, h - 4, INK); p.rect(1, 1, w - 2, h - 2, INK);
      p.rect(2, 1, w - 4, h - 2, "#241a3a"); p.rect(1, 2, w - 2, h - 4, "#241a3a"); p.rect(2, h - 6, w - 4, 4, "#1c142e"); p.hline(3, 1, w - 6, "#5a4688"); p.hline(3, h - 2, w - 6, "#b8862e");
      const m = w >> 1; p.rect(m - 3, h - 1, 7, 1, "#b8862e"); p.rect(m - 4, h, 9, 1, INK); p.rect(m - 2, h, 5, 1, "#b8862e"); p.rect(m - 3, h + 1, 7, 1, INK); p.rect(m - 1, h + 1, 3, 1, "#b8862e"); p.rect(m - 2, h + 2, 5, 1, INK); p.set(m, h + 2, "#b8862e"); p.rect(m - 1, h + 3, 3, 1, INK);
      keyCap(p, 4, 3, key, device, down);
      if (name) { text(p, name, kw + 9, 5, "#0c0816"); text(p, name, kw + 9, 4, GOLD); } text(p, use, kw + 9, name ? 14 : 9, "#0c0816"); text(p, use, kw + 9, name ? 13 : 8, name ? "#f2ecdc" : GOLD);
      return p.canvas();
    };
    const img = make(false); return { img, down: make(true), w: img.width, h: img.height };
  });
}
/** Small words in the world, readable on any ground. */
export const saying = words;

// ---------------------------------------------------------------- how a Stray sits, bathes and carries
export type Pose = { frames: HTMLCanvasElement[]; ax: number; ay: number };
const pixels = (c: HTMLCanvasElement, w = c.width, h = c.height, ox = 0, oy = 0) => {
  const p = new Pix(w, h), d = new Uint32Array(c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.buffer);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (x + ox >= 0 && y + oy >= 0 && x + ox < w && y + oy < h) p.data[(y + oy) * w + x + ox] = d[y * c.width + x];
  return p;
};
const looks = new Map<string, unknown>();
function perLook<T>(key: string, a: Appearance, make: () => T): T {
  const k = key + appearanceKey(a); let v = looks.get(k) as T | undefined;
  if (v === undefined) { v = make(); if (looks.size > 60) looks.delete(looks.keys().next().value!); looks.set(k, v); }
  return v;
}
/** All pictures of an animation, each painted when it is asked for. */
const strip = (a: Appearance, view: View, anim: WAnim, seat?: number): HTMLCanvasElement[] => { const l = new Array<HTMLCanvasElement>(WANIMS[anim].n); for (let i = 0; i < l.length; i++) Object.defineProperty(l, i, { get: () => figureNow(a, view, anim, i, seat) }); return l; };
/** Sitting to the right on something `seat` pixels high (0: on the ground, legs out). The anchor is the seat. */
export function sitPose(a: Appearance, seat = 7): Pose {
  return perLook(`sit${seat}`, a, () => ({ ax: WK_X, ay: WK_FOOT - seat, frames: seat ? strip(a, "side", "sit", seat) : strip(a, "side", "ground") }));
}
/** In warm water up to the shoulders: eyes shut, a towel round the head. The anchor is the water line. */
export function soakPose(a: Appearance): Pose {
  return perLook("soak", a, () => ({ ax: WK_X, ay: WK_FOOT - WK_WATER, frames: strip({ ...a, colors: { ...a.colors, accent: "#ffffff" }, layers: { ...a.layers, top: "tank", headwear: "turban", face: "blush", back: "none", held: "none", neck: "none", hands: "none", mouth: "smile", brows: "none" } }, "front", "soak") }));
}
const FOOD: string[][] = [
  ["..s..s....", "...ss.....", "oooooooooo", "onynynynGo", ".orrrrrRo.", ".owwwwRRo.", "..oooooo.."], // noodles
  [".oooooo..", "ohccccooo", "ohwwwwo.o", "ohwwwGooo", "ohwwwGo..", ".ohwGo...", "..ooo...."], // cocoa
  ["..oooo...", ".ocscco..", "ohhhhhho.", "orwrwrwo.", ".orwrwo..", ".orwrwo..", "..oooo..."], // nuts
  [".....e...", "...o.ee..", "ooooeooo.", "omMmmmMo.", ".okkkkKo.", ".okkkKKo.", "..ooooo.."], // something blue
];
export function foodSprite(n: number): HTMLCanvasElement {
  return once(`food${n}`, () => art(FOOD[n % FOOD.length], { o: INK, h: "#ffffff", w: "#f4ecdc", G: "#c8b8a8", c: "#8a4a2a", s: "#d8a868", n: "#ffe08a", y: "#e8b040", r: "#e0483a", R: "#a02a2a", m: "#5ad8ff", M: "#d8f8ff", e: "#ff6aa8", k: "#a8683a", K: "#74402a" }).canvas());
}
/** The usual figure, but with both paws round something warm. */
export function carryFrame(a: Appearance, view: View, anim: AvAnim, f: number, food: number): HTMLCanvasElement {
  const i = f % WANIMS[anim].n;
  return perLook(`carry${food}${view}${anim}${i}`, a, () => {
    const both: Appearance = { ...a, layers: { ...a.layers, held: "snack" } }, p = paintWalker(both, view, anim, i); if (view === "back") return p.canvas();
    const cup = pixels(foodSprite(food)), [x, y] = handsAt(both, view, anim, i), x0 = Math.round(x - cup.w / 2), y0 = Math.round(y - cup.h + 2); p.draw(cup, x0, y0);
    const c = a.layers.hands === "gloves" || a.layers.hands === "claws" ? darken(a.colors.fur, 0.45) : skinOf(a); for (const px of [x0 - 1, x0 + cup.w - 2]) { p.rect(px, y0 + cup.h - 5, 3, 3, c); p.hline(px, y0 + cup.h - 5, 2, lighten(c, 0.3)); p.hline(px, y0 + cup.h - 3, 3, darken(c, 0.35)); }
    return p.canvas();
  });
}

// ---------------------------------------------------------------- the thirteen stamps
// One colour of ink on paper, cut like a rubber stamp: the frame has its own shape, the picture is what one remembers.
export const STAMP = 64;
type Cut = (p: Pix, k: Color, m: Color) => void; // k: full ink, m: thin ink
const ringOf = (p: Pix, pts: [number, number][], k: Color, th = 2) => pts.forEach((q, i) => { const n = pts[(i + 1) % pts.length]; p.line(q[0], q[1], n[0], n[1], k, th); });
const circle = (p: Pix, cx: number, cy: number, r: number, k: Color, th = 2) => { for (let y = 0; y < STAMP; y++) for (let x = 0; x < STAMP; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r && d > r - th) p.set(x, y, k); } };
const clear = (p: Pix, x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < p.w && j < p.h) p.data[j * p.w + i] = 0; };
const pawAt = (p: Pix, x: number, y: number, k: Color) => { p.ellipse(x, y + 3, 4, 3, k); p.ellipse(x - 5, y - 1, 1, 2, k); p.ellipse(x - 2, y - 4, 1, 2, k); p.ellipse(x + 2, y - 4, 1, 2, k); p.ellipse(x + 5, y - 1, 1, 2, k); };
const label = (p: Pix, s: string, y: number, k: Color) => { const w = textWidth(s); clear(p, 32 - (w >> 1) - 3, y - 2, w + 6, 9); text(p, s, 32 - (w >> 1), y, k); };
const CUTS: Record<RegionId, Cut> = {
  hall: (p, k, m) => { // the empty plinth, twelve stars round it
    circle(p, 32, 32, 31, k); circle(p, 32, 32, 28, m, 1);
    p.poly([[20, 48], [44, 48], [41, 43], [23, 43]], k); p.rect(25, 32, 14, 11, m); p.rect(22, 29, 20, 4, k); p.vline(25, 33, 10, k); p.vline(38, 33, 10, k);
    for (let i = 0; i < 12; i++) { const a = Math.PI * (1.06 + (i / 11) * 0.88), x = 32 + Math.cos(a) * 22, y = 36 + Math.sin(a) * 23; p.set(x, y, k); p.set(x - 1, y, k); p.set(x + 1, y, k); p.set(x, y - 1, k); p.set(x, y + 1, k); }
    p.line(28, 20, 32, 25, m); p.line(36, 20, 32, 25, m); text(p, "?", 31, 21, k); label(p, "HALL", 53, k);
  },
  plaza: (p, k, m) => { // the portal and the moon behind it
    ringOf(p, [[10, 2], [53, 2], [61, 10], [61, 53], [53, 61], [10, 61], [2, 53], [2, 10]], k);
    p.disc(44, 16, 8, m); p.disc(47, 14, 6, "#00000000"); p.rect(16, 20, 32, 28, k); p.ellipse(32, 20, 16, 8, k); for (let y = 17; y < 46; y++) for (let x = 21; x < 44; x++) if (((x + 0.5 - 32) / 10.5) ** 2 + ((y + 0.5 - 31.5) / 14) ** 2 < 1) p.data[y * p.w + x] = 0;
    for (let i = 0; i < 70; i++) { const a = i * 0.21, r = 0.8 + i * 0.118; p.rect(Math.round(31.5 + Math.cos(a) * r), Math.round(31 + Math.sin(a) * r * 1.35), 2, 1, k); }
    p.hline(12, 48, 40, k); p.hline(14, 50, 36, m); label(p, "NIGHT PLAZA", 54, k);
  },
  market: (p, k, m) => { // a stall under its lanterns; the edge of a postage stamp
    for (let i = 2; i < 62; i += 6) { p.disc(i + 2, 2, 2, k); p.disc(i + 2, 61, 2, k); p.disc(2, i + 2, 2, k); p.disc(61, i + 2, 2, k); } ringOf(p, [[6, 6], [57, 6], [57, 57], [6, 57]], k, 1);
    for (let x = 7; x < 57; x++) p.set(x, 12 + Math.round(Math.sin(((x - 7) / 50) * Math.PI) * 4), k);
    for (const [x, y] of [[13, 14], [23, 16], [40, 16], [50, 14]]) { p.ellipse(x, y + 3, 3, 3, k); p.vline(x, y + 1, 4, m); }
    for (let i = 0; i < 6; i++) p.rect(14 + i * 6, 25, 6, 8, i % 2 ? m : k); for (let i = 0; i < 6; i++) p.ellipse(16.5 + i * 6, 33, 2.5, 2, i % 2 ? m : k);
    p.vline(15, 33, 16, k); p.vline(48, 33, 16, k); p.rect(15, 41, 34, 8, k); for (const x of [21, 29, 37, 44]) p.disc(x, 39, 2, k); label(p, "LANTERN MARKET", 52, k);
  },
  workshop: (p, k, m) => { // a gear with a paw where the axle goes
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13, x = 32 + Math.cos(a) * 28, y = 31 + Math.sin(a) * 28; p.rect(Math.round(x) - 3, Math.round(y) - 3, 6, 6, k); }
    circle(p, 32, 31, 27, k, 5); circle(p, 32, 31, 19, m, 1); p.line(20, 41, 43, 19, k, 3); p.disc(45, 17, 4, k); clear(p, 45, 13, 3, 4); p.line(21, 19, 43, 42, m, 3); p.rect(16, 14, 9, 6, k); p.disc(32, 30, 8, "#00000000"); clear(p, 24, 22, 16, 17); circle(p, 32, 30, 9, k, 1); pawAt(p, 32, 30, k); label(p, "WORKSHOP ROW", 55, k);
  },
  canal: (p, k, m) => { // two gates over the water, a boat between them
    ringOf(p, [[6, 2], [57, 2], [61, 32], [57, 61], [6, 61], [2, 32]], k);
    for (const x of [10, 40]) { p.rect(x, 14, 14, 24, k); p.ellipse(x + 6.5, 14, 7, 5, k); p.ellipse(x + 6.5, 21, 4, 5, m); p.rect(x + 3, 22, 8, 16, m); p.line(x + 3, 24, x + 10, 36, k); p.line(x + 10, 24, x + 3, 36, k); }
    p.poly([[25, 37], [39, 37], [36, 42], [28, 42]], k); p.vline(32, 27, 10, k); p.poly([[33, 28], [38, 35], [33, 35]], m);
    for (let j = 0; j < 3; j++) for (let x = 6; x < 58; x++) if ((x + j * 3) % 8 < 5) p.set(x, 43 + j * 3 + ((x + j * 3) % 8 === 2 ? -1 : 0), j === 1 ? m : k); label(p, "THE CANAL", 53, k);
  },
  frost: (p, k, m) => { // a flake that grew out of a dripping valve
    ringOf(p, [[32, 1], [59, 16], [59, 47], [32, 62], [5, 47], [5, 16]], k);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a); p.line(32, 27, 32 + dx * 18, 27 + dy * 18, k, 2); for (const t of [8, 13]) for (const s of [-1, 1]) { const b = a + s * 0.95; p.line(32 + dx * t, 27 + dy * t, 32 + dx * t + Math.cos(b) * (17 - t) * 0.75, 27 + dy * t + Math.sin(b) * (17 - t) * 0.75, t === 8 ? k : m, 1); } }
    p.disc(32, 27, 4, k); p.disc(32, 27, 1.5, "#00000000"); clear(p, 31, 26, 2, 2); p.ellipse(32, 47, 1, 2, k); p.set(32, 44, k); label(p, "COLD STORE", 52, k);
  },
  springs: (p, k, m) => { // steam from a pool, a blossom that fell in
    circle(p, 32, 32, 31, k); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; p.ellipse(44 + Math.cos(a) * 5, 38 + Math.sin(a) * 2.5, 3, 1.5, k); }
    p.ellipse(32, 42, 22, 8, m); p.ellipse(32, 41, 19, 6, "#00000000"); for (let y = 35; y < 48; y++) for (let x = 13; x < 52; x++) if (((x - 32) / 19) ** 2 + ((y - 41) / 6) ** 2 < 1) p.data[y * p.w + x] = 0;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; p.ellipse(41 + Math.cos(a) * 4, 41 + Math.sin(a) * 2.4, 2, 1, k); } p.hline(18, 42, 9, k); p.hline(22, 45, 7, k);
    for (let i = 0; i < 3; i++) for (let y = 0; y < 22; y++) { const x = 21 + i * 11 + Math.sin(y * 0.42 + i * 1.3) * 2.6; p.rect(Math.round(x) - 1, 32 - y, y > 16 ? 1 : 3, 1, y > 18 ? m : k); } label(p, "BLOSSOM SPRINGS", 51, k);
  },
  graves: (p, k, m) => { // a headstone with nine notches, eight of them crossed out
    p.ellipse(32, 26, 26, 24, k); p.rect(6, 26, 53, 34, k); p.ellipse(32, 26, 23, 21, "#00000000"); for (let y = 5; y < 57; y++) for (let x = 9; x < 56; x++) if (y > 26 || ((x + 0.5 - 32.5) / 23.4) ** 2 + ((y + 0.5 - 26.5) / 21.4) ** 2 < 1) p.data[y * p.w + x] = 0;
    pawAt(p, 32, 17, k); for (let i = 0; i < 9; i++) { const x = 16 + i * 4; p.vline(x, 28, 9, i === 8 ? m : k); if (i < 8 && i % 4 === 3) p.line(x - 13, 36, x + 1, 28, k, 1); }
    p.line(12, 52, 16, 45, k); p.line(16, 52, 17, 46, m); p.line(51, 52, 48, 44, k); p.line(47, 52, 46, 47, m); label(p, "NINE LIVES", 44, k); p.hline(12, 53, 41, k);
  },
  woods: (p, k, m) => { // the hollow tree has its light on
    ringOf(p, [[32, 1], [61, 56], [55, 61], [9, 61], [3, 56]], k); for (const [x, y, s] of [[18, 46, 1], [46, 46, 1]]) for (let j = 0; j < 3; j++) p.poly([[x, y - 16 + j * 5], [x + (4 + j * 2) * s, y - 8 + j * 5], [x - (4 + j * 2) * s, y - 8 + j * 5]], m);
    p.poly([[26, 49], [29, 28], [35, 28], [39, 49], [43, 51], [21, 51]], k); p.ellipse(32, 22, 10, 9, k); p.ellipse(25, 27, 6, 5, k); p.ellipse(39, 27, 6, 5, k); clear(p, 30, 32, 5, 6); p.vline(32, 32, 6, k); p.hline(30, 35, 5, k); clear(p, 30, 42, 5, 8); p.ellipse(32, 42, 2, 2, "#00000000"); clear(p, 31, 40, 3, 2);
    for (const x of [27, 36]) { clear(p, x, 21, 3, 3); p.set(x + 1, 22, k); } label(p, "WHISPER WOODS", 53, k);
  },
  heights: (p, k, m) => { // in the air over the pipe
    ringOf(p, [[4, 4], [59, 4], [59, 59], [4, 59]], k, 3); for (let y = 0; y < 26; y++) { const w = Math.round(20 * (1 - Math.sqrt(1 - ((y + 1) / 26) ** 2))) + 3; p.rect(6, 23 + y, w, 1, y % 3 ? k : m); p.rect(58 - w, 23 + y, w, 1, y % 3 ? k : m); } p.rect(6, 48, 52, 3, k);
    p.line(22, 26, 43, 17, k, 2); p.disc(26, 28, 2, k); p.disc(41, 22, 2, k); p.line(30, 20, 28, 12, k, 3); p.line(37, 17, 34, 11, k, 3); p.ellipse(32, 9, 4, 4, k); p.poly([[29, 7], [28, 2], [32, 5]], k); p.poly([[33, 5], [36, 2], [36, 7]], k); p.line(28, 12, 20, 9, k, 2); p.line(35, 11, 43, 8, k, 2); label(p, "HALFPIPE HEIGHTS", 53, k);
  },
  meadow: (p, k, m) => { // the mill, the moon caught in its sails
    circle(p, 32, 32, 31, k); p.disc(36, 21, 13, m); p.poly([[28, 48], [30, 24], [35, 24], [38, 48]], k); clear(p, 31, 40, 4, 8); p.ellipse(32.5, 24, 4, 3, k);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.5, dx = Math.cos(a), dy = Math.sin(a); p.line(32, 24, 32 + dx * 17, 24 + dy * 17, k, 1); p.poly([[32 + dx * 5, 24 + dy * 5], [32 + dx * 17, 24 + dy * 17], [32 + dx * 17 - dy * 5, 24 + dy * 17 + dx * 5], [32 + dx * 5 - dy * 4, 24 + dy * 5 + dx * 4]], k); }
    for (let x = 6; x < 59; x += 3) { const h = 3 + ((x * 7) % 5); if (x < 26 || x > 40) p.line(x, 49, x + 1, 49 - h, k); } p.hline(8, 49, 48, k); label(p, "MOON MEADOW", 53, k);
  },
  beach: (p, k, m) => { // the lighthouse, and a boat that saw it
    ringOf(p, [[2, 8], [32, 2], [61, 8], [61, 55], [32, 61], [2, 55]], k); p.poly([[14, 48], [17, 20], [23, 20], [26, 48]], k); for (const y of [27, 35, 43]) clear(p, 14, y, 13, 3); for (const y of [27, 35, 43]) { p.vline(16, y, 3, k); p.vline(24, y, 3, k); }
    p.rect(16, 14, 8, 6, k); clear(p, 18, 15, 4, 4); p.poly([[14, 14], [20, 8], [26, 14]], k); p.poly([[25, 16], [58, 12], [58, 26], [25, 18]], m); p.poly([[40, 38], [56, 38], [53, 43], [43, 43]], k); p.vline(48, 29, 9, k); p.poly([[49, 30], [54, 36], [49, 36]], k);
    for (let j = 0; j < 2; j++) for (let x = 5; x < 59; x++) if ((x + j * 4) % 9 < 6) p.set(x, 46 + j * 3 + ((x + j * 4) % 9 === 3 ? -1 : 0), k); label(p, "GLIMMER BEACH", 53, k);
  },
  marsh: (p, k, m) => { // the hut on stilts at four in the morning
    circle(p, 32, 31, 30, k, 2); circle(p, 32, 31, 26, m, 1); p.poly([[17, 24], [32, 11], [49, 25]], k); p.rect(21, 24, 23, 11, k); clear(p, 25, 27, 5, 5); p.vline(27, 27, 5, k); clear(p, 35, 26, 5, 9); p.line(22, 35, 20, 46, k, 2); p.line(32, 35, 32, 46, k, 2); p.line(43, 35, 45, 46, k, 2); p.rect(42, 13, 3, 8, k); p.disc(46, 9, 1, m); p.disc(49, 6, 1.5, m);
    p.hline(9, 47, 46, k); p.hline(13, 50, 12, m); p.hline(38, 50, 13, m); p.ellipse(13, 43, 3, 3, k); p.set(11, 40, k); p.set(14, 40, k); p.disc(53, 34, 2, k); p.disc(11, 28, 1.5, k); label(p, "MIREWOOD MARSH", 54, k);
  },
};
/** A region's stamp in its own ink. `worn` leaves the little gaps that a real stamp leaves. */
export function stampSprite(id: RegionId, col: Color = darken(REGIONS[id].color, 0.45), worn = true): HTMLCanvasElement {
  return once(`stamp${id}${col}${worn}`, () => {
    const p = new Pix(STAMP, STAMP); CUTS[id](p, col, mix(col, "#f6eedd", 0.42));
    let s = id.length * 7919 + id.charCodeAt(0) * 131; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    if (worn) { for (let i = 0; i < 90; i++) { const x = Math.floor(rnd() * STAMP), y = Math.floor(rnd() * STAMP); p.data[y * STAMP + x] = 0; } for (let i = 0; i < 5; i++) { const x = Math.floor(rnd() * 58), y = Math.floor(rnd() * 60); for (let j = 0; j < 9; j++) p.data[Math.min(63, y + Math.floor(rnd() * 4)) * STAMP + Math.min(63, x + Math.floor(rnd() * 6))] = 0; } }
    return p.canvas();
  });
}
/** The wooden stamp itself, a paw on its foot. */
export const stamperSprite = () => once("stamper", () => { const p = new Pix(24, 34); p.ball(12, 6, 6, 5, "#b0683a", "#e8a868", "#74381e"); p.poly([[9, 10], [15, 10], [17, 22], [7, 22]], "#96522c"); p.vline(9, 12, 10, "#c88248"); p.rect(2, 22, 20, 6, "#5a4a78"); p.hline(2, 22, 20, "#8a76b0"); p.rect(3, 28, 18, 3, "#c83a5a"); p.outline(INK); return p.canvas(); });

// ---------------------------------------------------------------- the animals of Nine Lives
// Pale: whoever sits up when the bell rings. Warm: what a stone remembers of the old cat (the lines are in data/placetexts).
const PALE = { b: "#e4fff4", s: "#a4e6d2", d: "#5cb4ac", e: "#17343e", w: "#ffffff", r: "#ff9ab8" };
const WARM = { b: "#ffeec4", s: "#f2ba6c", d: "#b87838", e: "#3a2014", w: "#ffffff", r: "#ff8a6a" };
const BEAST: Record<string, string[]> = {
  catsit0: ["..s...s.......", "..bs.sb.......", "..bbbbb.......", "..bebeb.......", "..bbrbb.......", "...bbb........", "...bbbb.......", "..bbbbbb......", "..bbbbbbb.....", "..bsbbbbb...s.", "..bsbbsbbb..bs", "..bsbbsbbb..sb", "..bbbbbbbbbbb.", "...ss.ss.ss..."],
  catsit1: ["..s...s.......", "..bs.sb.......", "..bbbbb.......", "..bsbsb.......", "..bbrbb.......", "...bbb........", "...bbbb.......", "..bbbbbb......", "..bbbbbbb.....", "..bsbbbbb.....", "..bsbbsbbb..s.", "..bsbbsbbb.bb.", "..bbbbbbbbbbs.", "...ss.ss.ss..."],
  catwalk0: ["...........s..s.", "bs.........bssb.", ".bs........bbbb.", "..b........bebeb", "..bbbbbbbbbbbbr.", "...bbbbbbbbbbb..", "...bbbbbbbbsb...", "...bbsssssbbb...", "...bb.b...b.bb..", "..bb..b...b..b..", "..s...s..ss..s.."],
  catwalk1: ["...........s..s.", ".s.........bssb.", "sb.........bbbb.", ".bb........bebeb", "..bbbbbbbbbbbbr.", "...bbbbbbbbbbb..", "...bbbbbbbbsb...", "...bbsssssbbb...", "....bbb...bbb...", "....bb.....bb...", "....ss.....ss..."],
  dogsit0: ["...bbbbb......", "..bbbbbbb.....", ".dbbebbebd....", ".dbbbbbbbd....", ".dd.bddb.d....", "....bbbb......", "...bbbbbb.....", "...bbbbbbb....", "...bsbbbbbb..b", "...bsbbsbbb.bb", "...bsbbsbbbbb.", "...bbbbbbbbb..", "...ss.ss.ss..."],
  dogsit1: ["...bbbbb......", "..bbbbbbb.....", ".dbbebbebd....", ".dbbbbbbbd....", ".dd.brrb.d....", "....bbbb......", "...bbbbbb.....", "...bbbbbbb....", "...bsbbbbbb...", "...bsbbsbbb...", "...bsbbsbbb...", "...bbbbbbbbbbb", "...ss.ss.ss..s"],
  dogwalk0: ["............bbbb..", "b..........bbbbbb.", ".b.........dbbebbb", "..b........dbbbbdd", "..bbbbbbbbbbdbbb..", "..bbbbbbbbbbbb....", "..bbbbbbbbbbb.....", "..bbbsssssbbb.....", "..bb.b...bb.b.....", ".bb..b...b..bb....", ".s...s...s...s...."],
  dogwalk1: ["............bbbb..", "...........bbbbbb.", "bb.........dbbebbb", "..b........dbbbbdd", "..bbbbbbbbbbdbbb..", "..bbbbbbbbbbbb....", "..bbbbbbbbbbb.....", "..bbbsssssbbb.....", "...bbb....bbb.....", "...bb......bb.....", "...ss......ss....."],
  pup0: [".......bbb...", "b.....bbbbb..", ".b....dbebbw.", ".bbbbbdbbbd..", "..bbbbbbbb...", "..bbsssbb....", ".bb.b..bbb...", "s...s....ss.."],
  pup1: ["b......bbb...", ".b....bbbbb..", ".b....dbebbw.", ".bbbbbdbbbd..", "..bbbbbbbb...", "..bbsssbb....", "...bb.bb.....", "...ss.ss....."],
  fish0: [".....bbbb.....", "s...bbbbbbb...", "bs.bbsbbbebb..", ".bbbbbsbbbbbr.", "bs.bbsbbbbbb..", "s...bbbbbbs...", ".....sss......"],
  fish1: [".....bbbb.....", "....bbbbbbb...", ".s.bbsbbbebb..", "bbbbbbsbbbbbr.", ".s.bbsbbbbbb..", "....bbbbbbs...", ".....sss......"],
  ham0: ["..s...s..", ".sbbbbbs.", ".bbbbebb.", "bbbbbbbbr", "bbbbbbbb.", ".bbbbbs..", "..s..s..."],
  ham1: ["..s...s..", ".sbbbbbs.", ".bbbbebb.", "bbbbbbbbr", "bbbbbbbb.", ".bbbbbs..", ".s...s..."],
  mouse0: ["......ss.", "...bbbssb", "b.bbbbbeb", ".bbbbbbbr", "..s..s..."],
  mouse1: ["......ss.", "...bbbssb", ".bbbbbbeb", "b.bbbbbbr", "...s..s.."],
};
export const beast = (name: string, warm = false) => once(`beast${name}${warm}`, () => art(BEAST[name], warm ? WARM : PALE).canvas());
const step2 = (t: number, f: number) => Math.floor(t * f) % 2;
function put(c: Ctx, name: string, x: number, y: number, face = 1, warm = true) { const s = beast(name, warm); if (face > 0) { c.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height)); return; } c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(-1, 1); c.drawImage(s, -Math.round(s.width / 2), -s.height); c.restore(); }
const dot = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const discOf = (r: number, col: string) => once(`disc${r}${col}`, () => { const p = new Pix(r * 2 + 1, r * 2 + 1); p.disc(r, r, r, col); return p.canvas(); });
/** A round shine in two hard steps. */
export function halo(c: Ctx, x: number, y: number, r: number, col: string, a: number) { const g = c.globalAlpha; c.globalAlpha = a * 0.5; c.drawImage(discOf(r, col), Math.round(x) - r, Math.round(y) - r); const q = Math.round(r * 0.62); c.globalAlpha = a; c.drawImage(discOf(q, col), Math.round(x) - q, Math.round(y) - q); c.globalAlpha = g; }
export const ACT_TIME: Record<GhostAct, number> = { stairs: 7, storm: 7, fire: 7, step: 8, ladder: 7.5, saucers: 8, matches: 7.5, window: 8, ninth: 5 };
/** Who else lies on the hill: they sit up when the bell has rung. At the eight old stones nobody does. */
export const RISERS = ["dogsit", "ham", "pup", "catsit", "fish", "mouse", "dogsit"];
export function riser(c: Ctx, i: number, x: number, y: number, t: number, up: number) { // up 0..1: how far out of the ground
  const k = RISERS[i % RISERS.length], s = beast(`${k}${step2(t + i, k === "fish" ? 5 : 1.6)}`), h = Math.round(s.height * up), float = k === "fish" ? 8 + Math.round(Math.sin(t * 2) * 2) : 0;
  if (h > 0) c.drawImage(s, 0, 0, s.width, h, Math.round(x - s.width / 2), Math.round(y - h - float), s.width, h);
}
/** The lamp she carries: a small box of light. */
const lampBox = (c: Ctx, x: number, y: number, t: number, a: number, lean = 0) => { halo(c, x, y - 1, 11, "#ffb04a", 0.32 * a); c.globalAlpha = a; dot(c, x - 2, y - 4, 5, 7, "#8a4a20"); dot(c, x - 1, y - 3, 3, 5, "#ffd25c"); dot(c, x + lean, y - 2 - step2(t, 9), 1, 3, "#ffffff"); dot(c, x - 1, y - 5, 3, 1, "#8a4a20"); };
/** One small memory at the foot of a stone. x, y: the foot of the stone; t: seconds since it was read. */
export function ghostScene(c: Ctx, act: GhostAct, x: number, y: number, t: number) {
  const T = ACT_TIME[act], fade = Math.max(0, Math.min(1, t * 2.4, (T - t) * 1.6)), ease = (a: number, b: number, from: number, to: number) => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return a + (b - a) * k * k * (3 - 2 * k); };
  c.globalAlpha = 0.94 * fade;
  if (act === "stairs" || act === "step") { // up she goes with her lamp; on one stone the fourth step has something against it
    const n = 8, slip = act === "step", sx = x + 14, w = 8, h = 5, at = (k: number): [number, number] => [sx + k * w, y - Math.max(0, Math.floor(k)) * h];
    for (let i = 0; i < n; i++) { const on = Math.min(1, Math.max(0, t * 5 - i * 0.7)), loose = slip && i === 3, drop = loose && t > 2.35 && t < 5.4 ? Math.min(20, (t - 2.35) ** 2 * 130) : 0; if (drop >= 20) continue; c.globalAlpha = on * fade; dot(c, sx + i * w - 4, y - i * h + drop, w + 1, 2, loose && t > 5.4 ? "#fff6d8" : "#e0a050"); dot(c, sx + i * w - 4, y - i * h + 2 + drop, w, 1, "#8a5228"); }
    c.globalAlpha = 0.94 * fade;
    if (!slip) { const k = ease(-1.6, n - 1, 0.5, 4.6), [px, py] = at(k); if (t < 4.6) { put(c, `catwalk${step2(t, 7)}`, px, py); lampBox(c, px + 11, py - 2, t, fade); } else { put(c, "catsit0", px, py); const g = Math.min(1, (t - 4.6) * 2); halo(c, px + 9, py - 23, 20, "#ffd98a", 0.4 * g * fade); lampBox(c, px + 9, py - 22, t, fade * g); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + t * 0.5; c.globalAlpha = g * fade * 0.8; dot(c, px + 9 + Math.cos(a) * 15, py - 23 + Math.sin(a) * 15, 2, 2, "#fff2c0"); } } }
    else if (t < 2.3) { const [px, py] = at(ease(-1.6, 3, 0.4, 2.3)); put(c, `catwalk${step2(t, 7)}`, px, py); lampBox(c, px + 11, py - 2, t, fade); }
    else if (t < 3) { const q = (t - 2.3) / 0.7, f = Math.floor(q * 4); c.save(); c.translate(Math.round(sx + 3 * w - q * 34), Math.round(y - 3 * h - Math.sin(q * 3.14) * 9 + q * 3 * h)); c.rotate((-f * Math.PI) / 2); put(c, "catwalk0", 0, 5); c.restore(); }
    else { put(c, `catsit${t > 3.6 && t < 5 ? step2(t, 5) : 0}`, sx - 10, y); lampBox(c, sx + 2, y - 2, t, fade); if (t > 5.4) { const k = Math.min(1, (t - 5.4) * 3); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; c.globalAlpha = (1 - k) * fade; dot(c, sx + 3 * w + Math.cos(a) * 12 * k, y - 3 * h + Math.sin(a) * 8 * k, 2, 2, "#fff2c0"); } } }
  } else if (act === "storm") { // against the wind, the whole way
    const wind = Math.max(0, Math.min(1, t * 1.4, (5.2 - t) * 1.6)), px = ease(x - 26, x + 22, 0.4, 5), gust = wind > 0.3 ? step2(t, 11) : 0;
    for (let i = 0; i < 16; i++) { const k = (t * 1.9 + i * 0.31) % 1, wx = x + 52 - k * 110, wy = y - 34 + ((i * 11) % 38), len = 8 + (i % 3) * 5; c.globalAlpha = wind * 0.75 * Math.sin(k * 3.14); dot(c, wx, wy, len, 1, i % 3 ? "#cfe0ff" : "#ffffff"); if (i % 4 === 0) dot(c, wx + len, wy + 1, 4, 1, "#cfe0ff"); }
    c.globalAlpha = 0.94 * fade; put(c, t > 5 ? "catsit0" : `catwalk${step2(t, 4)}`, px - gust, y + 4); lampBox(c, px + (t > 5 ? 12 : 11) - gust, y + 2, t, fade, wind > 0.2 ? -2 : 0);
  } else if (act === "fire") { // out of the flames with the one thing that mattered
    const burn = Math.max(0, Math.min(1, t * 1.6, (4.4 - t) * 1.1)), px = ease(x + 2, x + 24, 1.3, 3.2);
    c.globalAlpha = 0.94 * fade * Math.min(1, Math.max(0, (t - 1) * 2)); if (t > 1) { put(c, t < 3.2 ? `catwalk${step2(t, 7)}` : `catsit${t > 5 && t < 5.3 ? 1 : 0}`, px, y + 4); lampBox(c, px + 11, y + 2, t, fade * Math.min(1, (t - 1) * 2)); }
    if (burn > 0) for (let i = 0; i < 7; i++) { const f = fireFrame(Math.floor(t * 14) + i * 5), h = Math.round(burn * (12 + ((i * 7) % 12))); c.globalAlpha = 0.9 * burn; c.drawImage(f, 0, 0, f.width, f.height, Math.round(x - 24 + i * 7 - 7), Math.round(y + 3 - h), 14, h); }
    if (t > 3.3) for (let i = 0; i < 4; i++) { const k = ((t - 3.3) * 0.55 + i * 0.25) % 1; c.globalAlpha = (1 - k) * 0.7 * fade; const r = 2 + Math.round(k * 3); dot(c, px - 3 + Math.sin(k * 5 + i) * 3, y - 11 - k * 20, r, r, "#8a8098"); }
  } else if (act === "ladder") { // they were very polite about it
    const sx = x + 1, top = y - 24, up = ease(0, 1, 1, 2.2), fall = t > 4.4 ? Math.min(1, (t - 4.4) ** 2 * 1.6) : 0, a = -0.32 + fall * 1.85, bx = x + 24, by = y + 4;
    if (up > 0) { c.save(); c.translate(bx, by); for (let i = 0; i < 26 * up; i++) { const lx = Math.sin(a) * i, ly = -Math.cos(a) * i, nx = Math.cos(a), ny = Math.sin(a); dot(c, lx, ly, 2, 2, "#e0a050"); dot(c, lx + nx * 7, ly + ny * 7, 2, 2, "#b87838"); if (i % 5 === 2) for (let q = 2; q < 7; q++) dot(c, lx + nx * q, ly + ny * q, 1, 1, "#ffd98a"); } c.restore(); }
    c.globalAlpha = 0.94 * fade; put(c, `catsit${(t > 3.2 && t < 3.5) || (t > 5.4 && t < 5.9) ? 1 : 0}`, sx, top, t > 2.2 && t < 4.6 ? 1 : -1); if (t > 3.9 && t < 4.5) dot(c, sx + 5, top - 6, 5, 2, WARM.b);
    if (fall >= 1 && t < 5.7) for (let i = 0; i < 5; i++) { const k = (t - 5.2) * 2; if (k > 0 && k < 1) { c.globalAlpha = (1 - k) * fade; dot(c, bx + 8 + i * 5, by - k * 6 - (i % 2) * 2, 3, 2, "#c8b8a8"); } }
  } else if (act === "saucers") { // a saucer from every door
    for (let i = 0; i < 12; i++) { const on = t - 0.3 - i * 0.2; if (on < 0) continue; const an = (i / 12) * Math.PI * 2 - Math.PI / 2, px = x + Math.cos(an) * 32, py = y + 3 + Math.sin(an) * 13 - Math.max(0, 1 - on * 6) * 8; c.globalAlpha = 0.95 * fade * Math.min(1, on * 5); dot(c, px - 4, py, 9, 2, "#e8d8c0"); dot(c, px - 3, py + 2, 7, 1, "#a08878"); dot(c, px - 3, py - 1, 7, 2, "#ffffff"); }
    const px = ease(x - 44, x, 2.4, 4.2); c.globalAlpha = 0.94 * fade * Math.min(1, Math.max(0, (t - 2.2) * 2)); if (t > 2.2) put(c, t < 4.2 ? `catwalk${step2(t, 6)}` : `catsit${t > 5 && t < 5.4 ? 1 : 0}`, px, y + 7);
    if (t > 5.6) for (let i = 0; i < 3; i++) { const k = ((t - 5.6) * 0.7 + i * 0.33) % 1; c.globalAlpha = (1 - k) * fade; heartDot(c, x + (i - 1) * 10, y - 12 - k * 14); }
  } else if (act === "matches") { // the first, the second, and then the rest of the box
    c.globalAlpha = 0.94 * fade; put(c, `catsit${t > 5.6 ? 1 : 0}`, x + 20, y + 4); dot(c, x + 30, y, 8, 4, "#c8483a"); dot(c, x + 30, y, 8, 1, "#ffd98a");
    for (const [from, to] of [[0.7, 1.7], [2.2, 3.2], [3.7, 4.6]]) if (t > from && t < to) { const k = (t - from) / (to - from), last = from > 3; c.globalAlpha = fade; dot(c, x + 29, y - 9, 1, 5, "#c89058"); if (k < 0.62 || last) { dot(c, x + 28, y - 13 - step2(t, 12), 3, 4, "#ffd25c"); dot(c, x + 29, y - 12, 1, 2, "#ffffff"); halo(c, x + 29, y - 11, 10, "#ffb04a", 0.35 * fade); } else { c.globalAlpha = (1 - k) * 2; for (let i = 0; i < 3; i++) dot(c, x + 28 + Math.sin(i + k * 6) * 2, y - 13 - i * 4 - k * 6, 2, 2, "#9a90a8"); c.globalAlpha = 0.8 * (1 - k); for (let i = 0; i < 4; i++) dot(c, x + 50 - k * 30 - i * 6, y - 14 + i * 3, 9, 1, "#cfe0ff"); } }
    if (t > 4.6) for (let i = 0; i < 26; i++) { const k = (t - 4.6) * (0.55 + (i % 5) * 0.09); if (k > 1) continue; const an = -Math.PI / 2 + ((i % 13) - 6) * 0.17, v = 26 + (i % 4) * 11; c.globalAlpha = (1 - k) * fade; dot(c, x + 34 + Math.cos(an) * v * k, y - 2 + Math.sin(an) * v * k + k * k * 16, 2, 2, ["#ffffff", "#ffd25c", "#ff8a2a", "#ff5a7a"][i % 4]); }
  } else if (act === "window") { // the kitchen is still warm
    const o = Math.max(0, Math.min(1, (t - 0.5) * 1.4)), wx = Math.round(x + 24), wy = Math.round(y - 20), h = Math.round(17 * o);
    if (h > 0) { c.globalAlpha = 0.28 * fade; dot(c, wx - 12, wy - 19, 24, 23, "#ffd98a"); c.globalAlpha = 0.95 * fade; dot(c, wx - 10, wy - h - 1, 20, h + 2, "#c98a4a"); dot(c, wx - 8, wy - h + 1, 16, h - 2 > 0 ? h - 2 : 0, "#ffb860"); if (h > 12) { const s = Math.round(Math.sin(t * 2)); dot(c, wx - 8, wy - h + 1, 4 + s, h - 3, "#fff6e4"); dot(c, wx + 4 + s, wy - h + 1, 4 - s, h - 3, "#fff6e4"); } dot(c, wx - 12, wy, 24, 2, "#e8b070"); }
    c.globalAlpha = 0.95 * fade; if (t > 1 && t < 3.4) { const k = ease(0, 1, 1, 3.4); put(c, `catwalk${step2(t, 6)}`, x - 14 + k * 36, y - Math.round(k * 5) * 4); for (let i = 0; i < 5; i++) if (k * 5 > i) { c.globalAlpha = 0.5 * fade; dot(c, x - 12 + i * 8, y - i * 4 + 1, 6, 1, WARM.s); } } else if (t >= 3.4) put(c, `catsit${t > 5.4 && t < 6 ? 1 : 0}`, wx + 2, wy);
  } else { // nobody in there; but Digby has planted something
    const up = Math.round(Math.max(0, Math.min(1, (t - 0.4) * 3, (T - 0.4 - t) * 4)) * 9), sway = t > 1.4 && t < 3.6 ? Math.round(Math.sin(t * 9)) : 0;
    c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(Math.round(x) - 14, Math.round(y) - 26, 28, 23); c.clip(); const bx = x - 1, by = y - 2 - up;
    for (const [i, h] of [[-3, 4], [-1, 7], [1, 6], [3, 4]]) { dot(c, bx + i + sway, by - h, 1, h, i % 3 ? "#4fc860" : "#8cf08a"); dot(c, bx + i + (i > 0 ? 1 : -1) + sway, by - h + 1, 1, 2, "#8cf08a"); } dot(c, bx - 3, by, 7, 3, "#ff8a2a"); dot(c, bx - 3, by, 7, 1, "#ffb860"); dot(c, bx - 2, by + 3, 5, 3, "#ff7a1a"); dot(c, bx - 1, by + 6, 3, 3, "#d85a10"); c.restore();
  }
  c.globalAlpha = 1;
}
const heartDot = (c: Ctx, x: number, y: number) => { for (const [i, j, w] of [[-2, 0, 2], [1, 0, 2], [-3, 1, 7], [-2, 2, 5], [-1, 3, 3], [0, 4, 1]]) dot(c, x + i, y + j, w, 1, "#ff9ab8"); };

// ---------------------------------------------------------------- what the sparks draw over a fire
const E_W = 40, E_H = 26, X = "#ffffff";
const ringP = (p: Pix, x: number, y: number, r: number, from = 0, to = 6.2832) => { const n = Math.ceil(r * 7); for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; p.set(x + Math.cos(a) * r, y + Math.sin(a) * r, X); } };
const lineP = (p: Pix, ...q: number[]) => { for (let i = 0; i + 3 < q.length; i += 2) p.line(q[i], q[i + 1], q[i + 2], q[i + 3], X); };
const flamePic = (p: Pix, x: number, y: number, big = false) => art(big ? ["......x......", "......xx.....", ".....xxx.....", "..x..xxxx....", "..xx.xxxx.x..", ".xxxxx.xxxxx.", ".xxxx...xxxx.", "xxxx..x..xxxx", "xxx..xxx..xxx", "xxx..xxx..xxx", ".xxx.....xxx.", "..xxxxxxxxx.."] : ["...x...", "..xx...", "..xxx..", ".xx.xx.", "xx...xx", "xx.x.xx", ".xxxxx."], { x: X }, x, y, p);
const kidPic = (p: Pix, x: number, y: number) => art([".x...x...", ".xx.xx...", ".xxxxx...", ".x.x.x...", ".xxxxx...", "..xxx....", ".xxxxx...", "x.xxx.x..", "..xxx....", "..x.x....", ".xx.xx..."], { x: X }, x, y, p);
const sitterPic = (p: Pix, x: number, y: number, f: number) => art(f > 0 ? [".xxx...", ".xxx...", "..x....", ".xxx...", ".xx.x..", ".xxxxx.", ".....xx"] : ["...xxx.", "...xxx.", "....x..", "...xxx.", "..x.xx.", ".xxxxx.", "xx....."], { x: X }, x, y, p);
const heaterPic = (p: Pix, x: number, y: number) => { p.poly([[x - 6, y + 4], [x, y], [x + 6, y + 4]], X); p.rect(x - 2, y + 5, 5, 4, X); p.vline(x, y + 9, 11, X); p.hline(x - 3, y + 20, 7, X); };
const snowmanPic = (p: Pix, x: number, y: number) => { ringP(p, x, y + 4, 3.6); ringP(p, x, y + 13, 5.6); p.set(x - 1, y + 3, X); p.set(x + 2, y + 3, X); p.rect(x - 3, y - 2, 7, 2, X); p.rect(x - 2, y - 5, 5, 3, X); };
const warmth = (p: Pix, x: number, y: number, d: number) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) p.set(x + d * (i * 4) + Math.round(Math.sin(j * 1.1)), y + j, X); };
const treeEyes = (p: Pix, x: number, y: number, s: number) => { lineP(p, x, y, x - s, y + s * 2, x + s, y + s * 2, x, y); p.vline(x, y + s * 2, 3, X); p.set(x - 1, y + s + 1, X); p.set(x + 2, y + s + 1, X); };
const tentPic = (p: Pix, x: number, y: number) => { lineP(p, x, y, x - 8, y + 12, x + 8, y + 12, x, y, x - 2, y + 12); lineP(p, x, y, x + 3, y + 12); };
const EMBER: Record<string, ((p: Pix) => void)[]> = {
  small: [(p) => { kidPic(p, 14, 13); p.line(6, 16, 27, 11, X, 2); p.set(28, 9, X); p.set(30, 11, X); }, (p) => { treeEyes(p, 6, 3, 6); treeEyes(p, 33, 1, 7); kidPic(p, 15, 14); p.set(23, 13, X); p.set(25, 11, X); }, (p) => { flamePic(p, 13, 13, true); kidPic(p, 28, 14); art([".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."], { x: X }, 17, 3, p); }],
  tents: [(p) => { tentPic(p, 10, 11); tentPic(p, 29, 11); flamePic(p, 16, 17); }, (p) => { tentPic(p, 10, 13); tentPic(p, 29, 13); ringP(p, 20, 9, 5, 3.1416, 6.2832); for (const a of [-2.6, -2.1, -1.57, -1, -0.5]) p.line(20 + Math.cos(a) * 7, 9 + Math.sin(a) * 7, 20 + Math.cos(a) * 9, 9 + Math.sin(a) * 9, X); p.hline(13, 10, 15, X); }, (p) => { for (let i = 0; i < 9; i++) p.vline(7 + i * 3 + (i > 4 ? 2 : 0), 6, 11, X); p.line(5, 15, 21, 7, X); sitterPic(p, 8, 19, 1); sitterPic(p, 25, 19, -1); }],
  heater: [(p) => { heaterPic(p, 20, 4); sitterPic(p, 4, 17, 1); sitterPic(p, 29, 17, -1); warmth(p, 13, 8, -1); warmth(p, 27, 8, 1); }, (p) => { heaterPic(p, 11, 4); snowmanPic(p, 29, 6); p.set(20, 3, X); p.set(18, 9, X); p.set(21, 14, X); p.set(19, 20, X); }, (p) => { heaterPic(p, 18, 4); snowmanPic(p, 32, 6); warmth(p, 10, 7, -1); }],
  barrel: [(p) => { p.rect(14, 13, 12, 12, X); for (const y of [15, 20]) for (let i = 14; i < 26; i++) p.data[y * p.w + i] = 0; for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.33; p.line(20 + Math.cos(a) * 5, 11 + Math.sin(a) * 4, 20 + Math.cos(a) * (i % 2 ? 11 : 15), 11 + Math.sin(a) * (i % 2 ? 7 : 10), X); } }, (p) => { flamePic(p, 17, 7); p.rect(17, 15, 7, 9, X); p.hline(17, 18, 7, "#00000000"); kidPic(p, 5, 13); kidPic(p, 28, 13); }, (p) => { ringP(p, 20, 13, 11.4); p.vline(20, 5, 9, X); p.line(20, 13, 27, 17, X); for (let i = 0; i < 12; i++) p.set(20 + Math.cos((i / 12) * 6.283) * 9, 13 + Math.sin((i / 12) * 6.283) * 9, X); }],
  reeds: [(p) => { for (const [x, y] of [[7, 5], [20, 2], [32, 7]]) { p.disc(x, y + 3, 2.4, X); for (let j = 0; j < 9; j++) p.set(x + Math.round(Math.sin(j * 0.8) * 2), y + 7 + j, X); } for (let x = 3; x < 38; x++) if (x % 7 < 5) p.set(x, 23 + (x % 7 === 2 ? -1 : 0), X); }, (p) => { flamePic(p, 14, 18); lineP(p, 11, 25, 27, 25); for (let j = 0; j < 14; j++) p.rect(Math.round(18 + Math.sin(j * 0.55) * (1.5 + j * 0.25)), 15 - j, j > 8 ? 1 : 2, 1, X); p.set(26, 18, X); p.set(28, 16, X); p.set(10, 19, X); }, (p) => { flamePic(p, 28, 6); for (const [x, y] of [[3, 23], [8, 21], [12, 22], [16, 18], [20, 18], [24, 14]]) { p.rect(x, y, 2, 1, X); p.set(x - 1, y - 2, X); p.set(x + 1, y - 2, X); } }],
};
/** The points of one picture, middle at 0, 0: where the sparks fly to. */
export const emberPicture = (story: string, beat: number): [number, number][] => once(`ember${story}:${beat}`, () => {
  const p = new Pix(E_W, E_H), out: [number, number][] = []; EMBER[story][beat % 3](p);
  for (let y = 0; y < E_H; y++) for (let x = 0; x < E_W; x++) if (p.data[y * E_W + x] >>> 24) out.push([x - E_W / 2, y - E_H / 2]);
  return out;
});

// ---------------------------------------------------------------- fire
const HOT = ["#fffbe4", "#ffe58a", "#ffb937", "#ff7a22", "#d63a14", "#7a1a1e"];
const FIRE_N = 16, FIRE_W = 26, FIRE_H = 34;
const speck = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const cloud = (x: number, y: number, wrap: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), g = (i: number, j: number) => speck(i, ((j % wrap) + wrap) % wrap); return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v; };
/** A log fire in sixteen pictures that run round without a seam: broad bands of colour, tongues that tear off at the top. */
export const fireFrame = (i: number): HTMLCanvasElement => once(`fire${((i % FIRE_N) + FIRE_N) % FIRE_N}`, () => {
  const f = ((i % FIRE_N) + FIRE_N) % FIRE_N, p = new Pix(FIRE_W, FIRE_H);
  for (let y = 0; y < FIRE_H; y++) for (let x = 0; x < FIRE_W; x++) {
    const h = (FIRE_H - 1 - y) / FIRE_H, cx = (x + 0.5 - FIRE_W / 2) / (FIRE_W / 2), sway = (cloud(3.3, y * 0.13 + (f / FIRE_N) * 4, 4 + 60) - 0.5) * h * 0.9;
    const n = cloud(x * 0.24, y * 0.17 + (f / FIRE_N) * 6, 6 + 0) * 0.62 + cloud(x * 0.5 + 9, y * 0.3 + (f / FIRE_N) * 12, 12) * 0.38, body = 1 - Math.abs(cx - sway) * (1.02 + h * 1.5) - h * 0.82;
    const v = body + (n - 0.5) * (0.35 + h * 1.5); if (v < 0.07) continue;
    p.set(x, y, HOT[v > 0.8 ? 0 : v > 0.62 ? 1 : v > 0.42 ? 2 : v > 0.26 ? 3 : v > 0.13 ? 4 : 5]);
  }
  return p.canvas();
});
export const FIRE_AT = { w: FIRE_W, h: FIRE_H };

// ---------------------------------------------------------------- the snow Stray
/** Built in three rounds: belly, chest, and a head that has your ears and wears your colour. `look` -1, 0, 1: where it looks. */
export function snowStray(stage: number, a: Appearance, look = 0): HTMLCanvasElement {
  const make = () => {
    const p = new Pix(34, 48), W = "#f6faff", L = "#ffffff", S = "#a9bfee", D = "#7f96d6", ball = (x: number, y: number, rx: number, ry: number) => { p.ball(x, y, rx, ry, "#dbe6fc", W, S); p.ellipse(x - rx * 0.35, y - ry * 0.4, rx * 0.4, ry * 0.32, L); for (let i = -2; i <= 3; i++) p.set(x + i * 2 + 1, y + ry - 1, D); };
    ball(16, 38, 11, 8);
    if (stage > 1) { ball(16, 27, 8, 6.5); if (stage > 2) { p.line(8, 26, 2, 20, "#5a3a2a"); p.line(3, 21, 1, 23, "#5a3a2a"); p.line(24, 26, 30, 19, "#5a3a2a"); p.line(29, 20, 32, 22, "#5a3a2a"); } p.rect(16, 25, 2, 2, "#2a2438"); p.rect(16, 29, 2, 2, "#2a2438"); }
    if (stage > 2) {
      const y = 15; if (a.archetype === "longear") { p.ellipse(12, 5, 2, 5, W); p.ellipse(20, 4, 2, 5, "#dbe6fc"); p.vline(12, 3, 5, "#f0b0c8"); p.vline(20, 2, 5, "#f0b0c8"); }
      if (a.archetype === "round") { p.disc(10, 9, 2.6, W); p.disc(22, 9, 2.6, "#dbe6fc"); }
      ball(16, y, 7.5, 6.5); if (a.archetype === "whiskered") { p.poly([[9, 11], [9, 4], [14, 9]], W); p.poly([[18, 9], [23, 4], [23, 11]], "#dbe6fc"); }
      p.rect(13 + look, 13, 2, 2, "#2a2438"); p.rect(18 + look, 13, 2, 2, "#2a2438"); p.rect(16 + look * 2, 15, 2, 2, "#ff8a2a"); p.rect(look < 0 ? 12 : 17, 16, look ? 4 : 2, 1, "#ff8a2a"); for (let i = 0; i < 4; i++) p.set(14 + look + i * 1.4, 18 + (i % 3 ? 1 : 0), "#2a2438");
      p.rect(9, 20, 15, 3, a.colors.accent); p.hline(9, 20, 15, lighten(a.colors.accent, 0.35)); p.rect(20, 22, 3, 7, darken(a.colors.accent, 0.12)); p.hline(20, 28, 3, darken(a.colors.accent, 0.4));
      if (["cap", "beanie", "bucket", "bandana", "crown"].includes(a.layers.headwear)) { const h = a.layers.headwear === "crown" ? "#f0c040" : a.colors.accent; p.ellipse(16, 8.6, 7, 2.4, darken(h, 0.25)); p.ellipse(16, 7, 5, 3, h); p.hline(12, 5, 6, lighten(h, 0.4)); if (a.layers.headwear === "crown") p.poly([[11, 8], [11, 2], [14, 5], [16, 1], [19, 5], [22, 2], [22, 8]], h); }
    }
    p.outline("#33407a"); return p.canvas();
  };
  return perLook(`snow${stage}${look}`, a, make);
}
export const snowBall = (r: number) => once(`sball${r}`, () => { const p = new Pix(r * 2 + 3, r * 2 + 3); p.ball(r + 1, r + 1, r, r, "#dbe6fc", "#ffffff", "#a9bfee"); p.outline("#33407a"); return p.canvas(); });

// ---------------------------------------------------------------- the boat that is running late
export const BOAT_W = 86, BOAT_H = 62, BOAT_X = 42, BOAT_Y = 52;
/** Bow to the right (dir 1) or left. `lit`: somebody on board has seen the light. */
export function boatArt(dir: 1 | -1, name: string, lit: boolean): HTMLCanvasElement {
  return once(`boat${dir}${lit}`, () => {
    const p = new Pix(BOAT_W, BOAT_H), R = "#a8323a", R2 = "#c94a46", R3 = "#6e1f34", C = "#f0e2c4", C2 = "#c4ac94", G = lit ? "#ffe08a" : "#8a7a5a";
    p.poly([[6, 38], [70, 38], [80, 32], [76, 46], [68, 52], [14, 52], [8, 47]], R); p.poly([[10, 47], [75, 47], [68, 52], [14, 52]], R3); p.hline(7, 39, 65, R2); p.line(70, 38, 80, 33, C, 2); p.rect(6, 36, 66, 2, C); p.hline(6, 37, 66, C2);
    p.rect(18, 21, 26, 15, C); p.rect(38, 21, 6, 15, C2); p.rect(15, 17, 32, 4, "#4c6a8c"); p.hline(15, 17, 32, "#7aa0c4"); p.rect(21, 24, 6, 6, INK); p.rect(22, 25, 4, 4, G); p.rect(31, 24, 6, 6, INK); p.rect(32, 25, 4, 4, G); p.hline(18, 33, 26, C2);
    p.rect(22, 6, 7, 11, "#2c2a3c"); p.rect(22, 9, 7, 3, "#e8b040"); p.vline(23, 6, 11, "#4c4a62"); p.vline(54, 8, 28, "#7a5236"); p.vline(55, 8, 28, "#4c3222"); p.line(54, 10, 74, 34, "#3a3448"); p.rect(52, 5, 6, 5, "#3a3448"); p.rect(53, 6, 4, 3, lit ? "#fff6d0" : "#c08a3a");
    for (let i = 0; i < 4; i++) p.vline(59 + i * 4, 32, 5, "#e8dcc0"); p.hline(58, 31, 16, "#e8dcc0"); p.disc(12, 33, 3, "#e8dcc0"); p.disc(12, 33, 1, R); p.rect(64, 27, 5, 4, "#b87a3a");
    p.outline(INK); const q = new Pix(BOAT_W, BOAT_H); q.draw(p, 0, 0, dir < 0); const w = textWidth(name); text(q, name, (dir > 0 ? 40 : 46) - (w >> 1), 41, "#f6e8c8");
    return q.canvas();
  });
}
/** Pim: her sister's face, her sister's grey, and a coat for another winter. */
export const PIM_LOOK: Appearance = { archetype: "whiskered", colors: { fur: "#9a9aa8", top: "#3f7a8a", pants: "#3a3444", shoes: "#5a4630", accent: "#ff8a5a", hair: "#e8e4dc", eyes: "#1a1a24" }, layers: { eyes: "big", brows: "none", mouth: "smile", hair: "none", headwear: "beanie", face: "none", top: "hoodie", pants: "jeans", shoes: "boots", back: "backpack", held: "none" } };

// ---------------------------------------------------------------- your mark on the wall
// Every Stray has one of its own; four ways to spray it. F fill, L line, W light.
const MARKS: Record<string, string[]> = {
  cat: ["..L..........L..", ".LFL........LFL.", ".LFFL......LFFL.", ".LFFFLLLLLLFFFL.", "LFFFFFFFFFFFFFFL", "LFLLLLLFFLLLLLFL", "LLLWLLLLLLWLLLLL", "LFLLLLLFFLLLLLFL", "LFFLLLFFFFLLLFFL", ".LFFFFFLLFFFFFL.", ".LFFLFFFFFFLFFL.", "..LFFLLLLLLFFL..", "...LLFFFFFFLL...", ".....LLLLLL....."],
  bear: ["..LLL......LLL..", ".LFFFL....LFFFL.", ".LFFFFLLLLFFFFL.", "..LFFFFFFFFFFL..", ".LWWWWWWWWWWWWLL", "LFLLWWWLLWWWLLWW", "LFFFFFFFFFFFFFWL", "LFFLLFFFFFFLLFLW", "LFFLLFFLLFFLLFL.", "LFFFFFLLLLFFFFL.", ".LFFFWWLLWWFFL..", ".LFFFWWWWWWFFL..", "..LLFFFFFFFLL...", "....LLLLLLL....."],
  bunny: [".LLL......LLL...", ".LFFL....LFFL...", ".LFFFL..LFFFL...", ".LFWFL..LFWFL...", "..LFWFLLFWFL....", "LLLLLLLLLLLLLL..", ".LWWWWWWWWWWL...", "LFFFFFFFFFFFFL..", "LFFLLFFFFLLFFL..", "LFFLLFFFFLLFFL..", "LFFFFFLLFFFFFL..", ".LFFFFWWFFFFLLLL", "..LLFFWWFFLLWWWL", "....LLLLLL..LLL."],
  devil: ["L..............L", "LL............LL", "LFL..........LFL", "LFFL.LLLLLL.LFFL", ".LFFLFFFFFFLFFL.", "..LFFFFFFFFFFL..", ".LFLLFFFFFFLLFL.", ".LFLLLLFFLLLLFL.", ".LFFLWLFFLWLFFL.", ".LFFFFFFFFFFFFL.", ".LFLWLWLWLWLWFL.", "..LFLWLWLWLWFL..", "...LLFFFFFFLL...", ".....LLLLLL....."],
  frog: ["..LLLL....LLLL..", ".LWWWWL..LWWWWL.", ".LWLLWLLLLWLLWL.", ".LWLLWFFFFWLLWL.", "LFFWWFFFFFFWWFFL", "LFFFFFFFFFFFFFFL", "LFFFFFLFFLFFFFFL", "LFLFFFFFFFFFFLFL", "LFFLLFFFFFFLLFFL", ".LFFFLLLLLLFFFL.", "..LLFFFFFFFFLL..", "....LLLLLLLL...."],
  robot: [".......WW.......", ".......LL.......", "..LLLLLLLLLLLL..", ".LFFFFFFFFFFFFL.", "LLFLLLLFFLLLLFLL", "LLFLWWLFFLWWLFLL", "LLFLWWLFFLWWLFLL", "LLFLLLLFFLLLLFLL", ".LFFFFFWWFFFFFL.", ".LFFFFFWWFFFFFL.", ".LFLWLWLWLWLFFL.", ".LFLLLLLLLLLFFL.", ".LFFFFFFFFFFFFL.", "..LLLLLLLLLLLL.."],
  human: ["......LLLL......", "....LLFFFFLL....", "...LFFFFFFFFL...", "..LFFLLLLLLFFL..", ".LFFLLLLLLLLFFL.", ".LFLLLLLLLLLLFL.", "LFFLWWLLLLWWLFFL", "LFFLLWLLLLWLLFFL", "LFFLLLLLLLLLLFFL", "LFFFLLLLLLLLFFFL", "LFFFFLLLLLLFFFFL", ".LFFWFFFFFFWFFL.", ".LFFWFFFFFFWFFL.", "..LLLLLLLLLLLL.."],
  dog: ["...LLLLLLLLLL...", ".LLFFFFFFFFFFLL.", "LWWLFFFFFFFFLWWL", "LWWLFLLFFLLFLWWL", "LWWLFLLFFLLFLWWL", "LWWLFFFFFFFFLWWL", "LWWLFFFLLFFFLWWL", ".LL.LFLLLLFL.LL.", "....LFFLLFFL....", "....LFLLLLFL....", ".....LFWWFL.....", "......LWWL......", ".......LL......."],
  bull: ["L..............L", "LWL..........LWL", "LWWL.LLLLLL.LWWL", ".LWWLFFFFFFLWWL.", "..LLFFFFFFFFLL..", "...LFLLFFLLFL...", "...LFLLFFLLFL...", "...LFFFFFFFFL...", "..LWWWWWWWWWWL..", "..LWLLWWWWLLWL..", "..LWWWWWWWWWWL..", "...LWWLLLLWWL...", "....LLL..LLL....", "......LLLL......"],
  zombie: ["....LLLLLLLL....", "..LLFFFFFFFFLL..", ".LFFLFFFFFFFFFL.", ".LFLLLFFFFFFFFL.", "LFFFLFFFFLWWLFFL", "LFLFLFFFFLWWLFFL", "LFFLFFFFFLLLLFFL", "LFLFLFFFFFFFFFFL", "LFFFFFFLLFFFFFFL", ".LFFFFFFFFFFFFL.", ".LFLFLFLFLFLFFL.", ".LFLLLLLLLLLLFL.", "..LLFFFWWFFFLL..", "....LLLWWLLL...."],
  dragon: ["L.L.L...........", "LLFLFLLLL.......", ".LFFFFFFFLL.....", "LFFLLFFFFFFLLL..", ".LFFLWFFFFFFFFL.", "LFFFFFFFFFFFLFFL", ".LFFFFFFFFFFFFFL", "LFFFFLLLLLLLLLL.", ".LFFFFLWLWLL....", "LFFFFFFFFFFL.W..", ".LFFFFLLLLL.WWW.", "LFFFFL.....WWFWW", ".LFFFL......WWW.", "..LLL........W.."],
  alien: ["....LLLLLLLL....", "..LLFFFFFFFFLL..", ".LFFFFFFFFFFFFL.", "LFFFFFFFFFFFFFFL", "LFLLLFFFFFFLLLFL", "LFLLLLFFFFLLLLFL", "LFFLWLLFFLLWLFFL", ".LFFLLLFFLLLFFL.", ".LFFFFFFFFFFFFL.", "WWLFFFFFFFFFFLWW", "W..LFFFLLFFFL..W", "WWW.LFFFFFFL.WWW", "..WWWLLLLLLWWW..", "....WWWWWWWW...."],
};
const PAINT: [Color, Color, Color][] = [["#ff4fa8", "#1c1030", "#a8f4ff"], ["#7ce85a", "#24124a", "#fff48a"], ["#ff9a2a", "#0e2a4a", "#fff0d0"], ["#4ac8ff", "#3a0e38", "#ffb0e0"]];
export const PAINTS = PAINT.length;
/** Your mark, twice as large as it is drawn, with drips and mist. `done` 0..1: how far the can has got. */
export function markSprite(species: string, way: number, done = 1): HTMLCanvasElement {
  const q = Math.round(done * 12), rows = MARKS[species] ?? MARKS.cat, [F, L, W] = PAINT[way % PAINT.length];
  return once(`mark${species}${way % PAINT.length}:${q}`, () => {
    const w = rows[0].length * 2 + 12, h = rows.length * 2 + 18, p = new Pix(w, h), cut = (q / 12) * (w + h * 0.5);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // mist round the edge
      const i = (x - 6) / 2, j = (y - 5) / 2, near = [-2, -1, 1, 2].some((d) => (rows[Math.round(j)] ?? "")[Math.round(i + d)] === "L" || (rows[Math.round(j + d)] ?? "")[Math.round(i)] === "L"); if (near && speck(x, y) > 0.66) p.set(x, y, mix(F, "#ffffff", 0.15) + "aa");
    }
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[i]; if (k === ".") continue; const col = k === "F" ? (j < rows.length * 0.4 ? mix(F, "#ffffff", 0.28) : j > rows.length * 0.72 ? mix(F, L, 0.28) : F) : k === "L" ? L : W; p.rect(6 + i * 2, 5 + j * 2, 2, 2, col); } });
    for (const [i, len] of [[3, 7], [7, 11], [11, 5], [13, 8]]) { let j = rows.length - 1; while (j > 0 && (rows[j][i] ?? ".") === ".") j--; const n = Math.round(len * Math.max(0, done * 1.4 - 0.4)); p.rect(6 + i * 2, 5 + j * 2 + 2, 1, n, L); p.set(6 + i * 2, 5 + j * 2 + 2 + n, L); }
    if (q < 12) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x + y * 0.5 + (speck(x, y) - 0.5) * 12 > cut) p.data[y * w + x] = 0;
    return p.canvas();
  });
}

// ---------------------------------------------------------------- small things that fly
const BIRD = [["b.......b", ".bb...bb.", "..bbbbb..", "....b...."], [".........", "bb.....bb", ".bbbbbbb.", "....b...."], [".........", "..bbbbb..", ".bb.b.bb.", "b.......b"]];
export const birdSprite = (f: number) => once(`bird${f % 3}`, () => { const p = new Pix(11, 7); art(BIRD[f % 3], { b: "#171226" }, 1, 1, p); p.outline("#6a5a9a", false); return p.canvas(); });
const PETAL = [["pP.", "ppP"], [".p", "pP", "P."], ["ppP"], ["P.", "pp", ".p"]];
export const petalSprite = (f: number, warm = false) => once(`petal${f % 4}${warm}`, () => art(PETAL[f % 4], warm ? { p: "#fff0d8", P: "#ffc890" } : { p: "#ffd8ea", P: "#ff9ac4" }).canvas());

// ---------------------------------------------------------------- the sky in the telescope
/** The sky over the meadow: dithered bands, a milky way, a thousand stars, and the land at its foot. */
export const skyCanvas = (w: number, h: number) => once(`sky${w}x${h}`, () => {
  const p = new Pix(w, h), band = ["#080a24", "#0c1034", "#141646", "#1e1c5a", "#30246e", "#4a2e7e", "#6c3c8a", "#96508e"], B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const way = Math.abs(y - (h * 0.18 + x * 0.32)) / 74, milk = way < 1 ? (1 - way) * (0.55 + cloud(x * 0.035, y * 0.035, 9999) * 0.9) * 1.9 : 0, v = Math.pow(y / h, 1.7) * (band.length - 1) + milk, i = Math.floor(v + B[y & 3][x & 3] / 16 - 0.02);
    p.set(x, y, band[Math.max(0, Math.min(band.length - 1, i))]);
  }
  for (let i = 0; i < 1500; i++) { const x = Math.floor(speck(i, 1.7) * w), y = Math.floor(Math.pow(speck(i, 9.1), 1.25) * h * 0.93), b = speck(i, 4.4); p.set(x, y, b > 0.86 ? "#ffffff" : b > 0.6 ? "#c8d4ff" : b > 0.3 ? "#7a86c8" : "#525c9c"); if (b > 0.965) for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(x + a, y + d, "#8a9ae8"); }
  const hill = (x: number, base: number, a: number, f: number, o: number) => base - Math.sin(x * f + o) * a - Math.sin(x * f * 2.7 + o * 2) * a * 0.35;
  for (let x = 0; x < w; x++) { for (let y = Math.round(hill(x, h - 34, 12, 0.012, 1)); y < h; y++) p.set(x, y, "#2c2258"); for (let y = Math.round(hill(x, h - 15, 7, 0.02, 4)); y < h; y++) p.set(x, y, "#171338"); if (speck(x, 77) > 0.55) p.vline(x, Math.round(hill(x, h - 15, 7, 0.02, 4)) - 3, 4, "#171338"); }
  p.poly([[602, h - 66], [608, h - 66], [612, h - 24], [598, h - 24]], "#171338"); p.rect(600, h - 72, 10, 7, "#171338"); p.rect(603, h - 70, 4, 3, "#ffd98a"); p.poly([[599, h - 72], [605, h - 78], [611, h - 72]], "#171338"); // the lighthouse, very small
  return p.canvas();
});
export const MOON_R = 46;
/** The moon, and who sleeps on it. eye: she has noticed. */
export const moonSprite = (eye: boolean, tail: number) => once(`moon${eye}${tail}`, () => {
  const R = MOON_R, p = new Pix(R * 2 + 8, R * 2 + 8), m = R + 4;
  p.disc(m, m, R, "#f4ecd0"); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const d = Math.hypot(x + 0.5 - m - 0.5, y + 0.5 - m - 0.5); if (d > R) continue; const s = (x - m) * 0.62 + (y - m) * 0.78 + (cloud(x * 0.09, y * 0.09, 999) - 0.5) * 26; if (s > 26) p.set(x, y, "#c4b4c8"); else if (s > 12) p.set(x, y, "#dccfc8"); else if (s < -26) p.set(x, y, "#fffbe8"); }
  for (const [x, y, r] of [[-24, -14, 7], [-8, -29, 5], [16, -22, 8], [27, 2, 4], [-32, 8, 4], [4, -12, 3]]) { p.disc(m + x, m + y, r, "#cdbfc4"); p.disc(m + x + 1, m + y + 1, r - 1.4, "#dfd3c8"); }
  // Curled up in the big hollow at the bottom, nose under her tail.
  p.ellipse(m + 1, m + 21, 21, 10, "#b8a8bc"); p.ellipse(m + 2, m + 17, 17, 10, "#6a5c86"); p.ellipse(m + 1, m + 16, 15.5, 8.6, "#8d7eaa"); p.ellipse(m - 2, m + 12, 9, 4, "#a898c4");
  p.ellipse(m - 11, m + 18, 7.4, 6, "#9a8ab6"); p.poly([[m - 18, m + 15], [m - 18, m + 7], [m - 12, m + 12]], "#9a8ab6"); p.poly([[m - 11, m + 12], [m - 5, m + 7], [m - 5, m + 15]], "#8d7eaa"); p.vline(m - 17, m + 10, 3, "#d8a0b8"); p.vline(m - 6, m + 10, 3, "#d8a0b8");
  if (eye) { p.rect(m - 15, m + 17, 3, 3, "#ffe27a"); p.vline(m - 14, m + 17, 3, "#1a1430"); p.hline(m - 9, m + 19, 3, "#3c3054"); } else { p.hline(m - 15, m + 19, 3, "#3c3054"); p.hline(m - 9, m + 19, 3, "#3c3054"); } p.set(m - 11, m + 21, "#ff9ab8");
  for (let i = 0; i < 22; i++) p.disc(m + 17 - i * 1.2, m + 24 + Math.sin(i * 0.16) * 3 - (tail && i > 16 ? (i - 16) * 0.8 : 0), 2, i % 6 < 3 ? "#7a6c98" : "#6a5c86");
  return p.canvas();
});
export const cloudSprite = (i: number) => once(`cloud${i % 3}`, () => { const w = [128, 104, 158][i % 3], p = new Pix(w, 34); for (let k = 0; k < 9; k++) { const x = w * (0.16 + 0.084 * k), r = 6 + speck(k, i) * 9; p.ellipse(x, 22 - r * 0.4, r * 1.3, r, "#4a4284"); } for (let k = 0; k < 9; k++) { const x = w * (0.16 + 0.084 * k), r = 6 + speck(k, i) * 9; p.ellipse(x - 1, 20 - r * 0.45, r * 1.15, r * 0.8, "#6a5ea8"); p.ellipse(x - 3, 17 - r * 0.6, r * 0.7, r * 0.4, "#9a8cd0"); } for (let x = 0; x < w; x++) for (let y = 25; y < 34; y++) p.data[y * w + x] = 0; return p.canvas(); });
/** Everything but the round hole one looks through: brass, screws, dark. */
export const lensFrame = (w: number, h: number, R: number) => once(`lens${w}x${h}x${R}`, () => {
  const p = new Pix(w, h), cx = w >> 1, cy = (h >> 1) - 8; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy); if (d < R) continue; const lit = (-dx - dy) / (d || 1);
    p.set(x, y, d < R + 2 ? "#0a0716" : d < R + 5 ? (lit > 0.7 ? "#ffe7a0" : lit > 0 ? "#d89a3a" : "#8a5a26") : d < R + 9 ? (lit > 0.5 ? "#e8b050" : lit > -0.5 ? "#a86c2c" : "#6a4020") : d < R + 11 ? "#3a2418" : d < R + 22 && ((x + y) & 1) ? "#100b20" : "#0a0716"); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, x = Math.round(cx + Math.cos(a) * (R + 7)), y = Math.round(cy + Math.sin(a) * (R + 7)); p.rect(x - 1, y - 1, 3, 3, "#4a2c18"); p.set(x - 1, y - 1, "#ffe7a0"); }
  return p.canvas();
});
/** Koi: seen from above, two strokes of the tail. */
export const koiSprite = (kind: number, f: number) => once(`koi${kind % 3}${f % 2}`, () => { const [a, b] = [["#ff8a3a", "#ffffff"], ["#ffffff", "#ff5a3a"], ["#ffd25c", "#ff9a3a"]][kind % 3]; return art(f % 2 ? ["..aabba..", "taabbaaab", "..aaabb.."] : ["t.aabba..", ".aabbaaab", "..aaabb.."], { a, b, t: mix(a, "#ffffff", 0.3) }).canvas(); });
/** A paw print of light, pointing up. */
export const printSprite = (col: string) => once(`print${col}`, () => art([".x.x.", "x.x.x", ".xxx.", ".xxx."], { x: col }).canvas());
const BLOOM = [[".g."], [".g.", ".g."], [".c.", "cgc", ".g."], [".c.", "cyc", "gcg", ".g."], ["c.c", ".y.", "cgc", ".g."]];
export const bloomSprite = (col: string, stage: number) => once(`bloom${col}${stage}`, () => art(BLOOM[Math.min(4, stage)], { c: col, y: "#fff6c8", g: "#5ac86a" }).canvas());
export const bigBell = (tilt: number) => once(`bell${tilt}`, () => {
  const p = new Pix(38, 38), cx = 19, a = tilt * 0.12, at = (x: number, y: number): [number, number] => [cx + x * Math.cos(a) - y * Math.sin(a), 6 + x * Math.sin(a) + y * Math.cos(a)];
  p.poly([[-4, 0], [4, 0], [7, 6], [8, 14], [12, 19], [-12, 19], [-8, 14], [-7, 6]].map(([x, y]) => at(x, y)), "#d89a3a"); p.poly([[-3, 1], [0, 1], [-2, 14], [-7, 18], [-6, 7]].map(([x, y]) => at(x, y)), "#ffe08a"); p.poly([[4, 2], [6, 6], [7, 14], [11, 19], [5, 19], [4, 12]].map(([x, y]) => at(x, y)), "#96602a"); p.poly([[-12, 17], [12, 17], [12, 20], [-12, 20]].map(([x, y]) => at(x, y)), "#b8762c");
  const k = at(-tilt * 1.6, 23); p.disc(k[0], k[1], 2.6, "#6a4020"); p.outline(INK); return p.canvas();
});

// ---------------------------------------------------------------- small things that change a place for good
const PETAL2 = [[".pp..", "pppp.", "Ppppp", ".PPP."], ["..p..", ".pp..", ".pP..", "..P.."], ["ppppp", ".PPP."], [".p...", ".ppp.", "..Ppp", "...P."]];
/** A petal close to the eye. */
export const bigPetal = (f: number, warm = false) => once(`petalb${f % 4}${warm}`, () => art(PETAL2[f % 4], warm ? { p: "#fff4e4", P: "#ffc890" } : { p: "#ffe2ef", P: "#ff94c0" }).canvas());
/** A paper blossom with a light in it, floating on the water. */
export const floatSprite = (f: number) => once(`float${f % 2}`, () => art([f % 2 ? "....w...." : "...w.....", "....f....", "...fff...", "..pfwfp..", "p.pfffp.p", "ppPpppPpp", ".PPPPPPP."], { w: "#ffffff", f: "#ffc04a", p: "#ffd0e2", P: "#e0709c" }).canvas());
/** The mail boat when it is still far out. lit: the beam lies on it. */
export const farBoat = (lit: boolean) => once(`farboat${lit}`, () => art([".......m.......", ".......m.......", ".......m.......", "....cccc.......", "....cwcwc......", "hhhhccccchhhhhh", ".hhhhhhhhhhhhh.", "..HHHHHHHHHHH.."], lit ? { m: "#fff6d8", c: "#ffffff", w: "#ffb84a", h: "#e87a5a", H: "#a84a48" } : { m: "#4a5a90", c: "#56669c", w: "#ffb84a", h: "#3a4678", H: "#2a3460" }).canvas());
/** Sitting on a log with the back to us, looking into the fire. The anchor is the seat. */
export function backPose(a: Appearance): Pose {
  return perLook("sitback", a, () => ({ ax: WK_X, ay: WK_FOOT - 4, frames: strip(a, "back", "ground") }));
}

// ---------------------------------------------------------------- how tall somebody really is
const tops = new WeakMap<HTMLCanvasElement, number>(); let probe: Ctx | null = null;
/** From the soles (row `foot` of a picture) up to its highest pixel: hats, horns and long ears count. Measured once a picture. */
export function topOf(img: HTMLCanvasElement, foot: number): number {
  let t = tops.get(img); if (t !== undefined) return t;
  if (!probe) { const c = document.createElement("canvas"); c.width = c.height = 160; probe = c.getContext("2d", { willReadFrequently: true })!; } // a copy, so that the picture itself stays on the graphics card
  const w = Math.min(160, img.width), h = Math.min(160, img.height); probe.clearRect(0, 0, 160, 160); probe.drawImage(img, 0, 0); const d = probe.getImageData(0, 0, w, h).data;
  t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { t = foot - Math.floor(i / 4 / w); break; }
  tops.set(img, t); return t;
}
const crowns = new WeakMap<Appearance, number>();
/** The same for a look: where a sign over somebody may begin. */
export function crownOf(a: Appearance): number { let t = crowns.get(a); if (t === undefined) crowns.set(a, (t = topOf(figureNow(a, "front", "idle", 0), WK_FOOT) + 1)); return t; }
