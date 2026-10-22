import { Pix, darken, lighten } from "./pixel";
import type { EnemyKind } from "../data/content";

const INK = "#16121f";
export type FoeSprite = { frames: HTMLCanvasElement[]; flash: HTMLCanvasElement; tell: HTMLCanvasElement; w: number; h: number; ax: number; ay: number };
const cache = new Map<string, FoeSprite>();

type Paint = (p: Pix, f: number, tell: boolean) => void;
type Spec = { w: number; h: number; frames: number; paint: Paint };

const eye = (p: Pix, x: number, y: number, tell: boolean, c = "#ff5a4a") => { p.set(x, y, tell ? "#fff0a0" : c); };

const SPECS: Record<EnemyKind, Spec> = {
  rat: { w: 22, h: 16, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.line(3, 11, 0, 8 + (f % 2), "#c48a96"); p.line(0, 8 + (f % 2), 1, 5, "#c48a96");
    p.ball(10, 10, 7, 4, "#6f6380", "#958aa8", "#4c4258");
    p.ball(16, 9, 4, 3, "#7d708e", "#a296b4", "#564a64");
    p.disc(13, 5, 2, "#8a6a82"); p.set(13, 5, "#d89aa8");
    p.set(20, 9, "#f0a0b0"); eye(p, 17, 8, t);
    p.rect(6 + s, 13, 2, 2, "#c48a96"); p.rect(12 - s, 13, 2, 2, "#c48a96");
  } },
  goldrat: { w: 22, h: 16, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.line(3, 11, 0, 8 + (f % 2), "#d8a040"); p.line(0, 8 + (f % 2), 1, 5, "#d8a040");
    p.ball(10, 10, 7, 4, "#e8b030", "#fff0a0", "#a07018");
    p.ball(16, 9, 4, 3, "#f0c040", "#fff6c0", "#b08020");
    p.disc(13, 5, 2, "#e8a830"); p.set(20, 9, "#f0a0b0"); eye(p, 17, 8, t, "#3a1a10");
    p.rect(6 + s, 13, 2, 2, "#d8a040"); p.rect(12 - s, 13, 2, 2, "#d8a040");
    p.set(4 + f * 3, 2, "#ffffff"); p.set(15 - f, 1, "#fff6c0");
  } },
  pigeon: { w: 20, h: 18, frames: 4, paint: (p, f, t) => {
    const up = f % 2 === 0;
    p.ball(10, 10, 5, 4, "#7a8496", "#a8b2c2", "#56607a");
    p.ball(14, 7, 3, 3, "#6a7a96", "#8a9ab6", "#4a5a74"); p.set(16, 6, t ? "#fff0a0" : "#ff8a3a"); p.set(17, 7, "#e0b060");
    p.set(13, 9, "#7ad0a0"); p.set(14, 9, "#c08ad8");
    if (up) { p.poly([[6, 9], [1, 2], [10, 7]], "#9aa4b6"); p.poly([[11, 8], [17, 1], [13, 9]], "#b4bccc"); }
    else { p.poly([[6, 10], [0, 14], [10, 12]], "#9aa4b6"); p.poly([[11, 11], [18, 15], [13, 12]], "#b4bccc"); }
    p.rect(4, 11, 3, 2, "#56607a");
  } },
  hound: { w: 30, h: 22, frames: 4, paint: (p, f, t) => {
    const s = [2, 0, -2, 0][f];
    p.line(4, 10, 1, 6, "#6a5a4a", 2);
    p.rect(7 + s, 15, 3, 5, "#4a3c34"); p.rect(19 - s, 15, 3, 5, "#4a3c34");
    p.ball(13, 12, 9, 5, "#8a7058", "#b0927a", "#5e4a3a");
    p.rect(9 - s, 15, 3, 5, "#6a5444"); p.rect(21 + s, 15, 3, 5, "#6a5444");
    p.ball(23, 8, 5, 5, "#94785e", "#bc9e84", "#64503e");
    p.poly([[20, 4], [21, -1], [24, 4]], "#5e4a3a"); p.rect(26, 9, 3, 3, "#c0a088"); p.set(28, 9, INK);
    eye(p, 24, 7, t); p.hline(25, 12, 3, "#f0ecd8");
    p.rect(11, 8, 7, 2, "#c83a3a"); p.set(14, 10, "#e8c04a");
  } },
  slinger: { w: 24, h: 28, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.line(5, 21, 1, 17, "#5a5250", 3); p.set(1, 15, "#2a2420"); p.set(2, 18, "#2a2420");
    p.rect(8 + s, 22, 3, 5, "#2a3048"); p.rect(14 - s, 22, 3, 5, "#2a3048");
    p.ball(12, 18, 6, 6, "#3a6a5a", "#5a8a74", "#284a40");
    p.ball(12, 9, 7, 6, "#8a8490", "#b4aebc", "#5e5866");
    p.rect(6, 7, 13, 3, "#2a2632"); eye(p, 10, 8, t, "#f0e0c0"); eye(p, 15, 8, t, "#f0e0c0");
    p.ellipse(13, 12, 3, 2, "#d8d2dc"); p.set(15, 11, INK);
    p.disc(6, 3, 2, "#5e5866"); p.disc(18, 3, 2, "#5e5866");
    p.line(17, 16, 22, t ? 7 : 12, "#7a5a3a", 2); if (t) p.disc(22, 6, 2, "#6ac0a0");
  } },
  hypeman: { w: 28, h: 30, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(9 + s, 24, 3, 5, "#2a2440"); p.rect(16 - s, 24, 3, 5, "#2a2440");
    p.ball(14, 19, 7, 6, "#c83a8a", "#f05ab0", "#8a2860");
    p.ball(14, 9, 7, 6, "#8a8490", "#b4aebc", "#5e5866"); p.rect(8, 7, 13, 3, "#2a2632");
    p.rect(9, 7, 4, 2, "#f0e05a"); p.rect(15, 7, 4, 2, "#f0e05a"); eye(p, 12, 8, t, "#1a1a1a");
    p.disc(8, 3, 2, "#5e5866"); p.disc(20, 3, 2, "#5e5866"); p.ellipse(15, 12, 3, 2, "#d8d2dc");
    // Boombox on the shoulder.
    p.rect(1, 12 - (f % 2), 10, 7, "#3a3a4a"); p.disc(3, 15 - (f % 2), 2, "#9aa0b0"); p.disc(8, 15 - (f % 2), 2, "#9aa0b0"); p.hline(2, 12 - (f % 2), 8, "#c0c4d0");
    if (f % 2) { p.set(0, 9, "#f05ab0"); p.set(12, 10, "#5af0e0"); }
  } },
  bruiser: { w: 38, h: 36, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(11 + s, 28, 5, 7, "#3a3448"); p.rect(22 - s, 28, 5, 7, "#3a3448");
    p.ball(19, 21, 13, 10, "#8a8494", "#b6b0c0", "#5a5464");
    p.ball(21, 11, 9, 7, "#a49eae", "#d0cad8", "#6e6878");
    p.ellipse(27, 13, 4, 3, "#e8dce0"); p.set(30, 12, "#f08aa0");
    eye(p, 23, 9, t); eye(p, 26, 9, t);
    p.hline(17, 5, 8, "#5a5464");
    // Trash-can lid shield.
    p.ellipse(8, 21, 6, 9, "#7a8494"); p.ellipse(8, 21, 4, 7, "#9aa4b4"); p.vline(8, 13, 17, "#5a6474"); p.rect(7, 20, 3, 3, "#c0c8d4");
    if (t) { p.rect(29, 18, 6, 6, "#ff6a4a"); }
  } },
  catcher: { w: 30, h: 38, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(11 + s, 29, 3, 8, "#2a3446"); p.rect(16 - s, 29, 3, 8, "#2a3446"); p.rect(10 + s, 35, 5, 2, "#1a1a20"); p.rect(15 - s, 35, 5, 2, "#1a1a20");
    p.ball(15, 22, 7, 8, "#4a6a5a", "#6a8a76", "#324a3e"); p.rect(9, 21, 13, 2, "#e8d060");
    p.ball(15, 11, 5, 5, "#e0b090", "#f4d0b0", "#b08060"); p.ellipse(15, 7, 6, 3, "#3a5a4a"); p.rect(16, 7, 6, 2, "#2a4a3a");
    eye(p, 17, 11, t, "#1a1a1a"); p.hline(15, 14, 3, "#8a5040");
    // Catch pole with noose.
    p.line(21, 24, 29, t ? 2 : 8, "#9aa0ac", 2); p.ellipse(28, t ? 2 : 6, 3, 2, "#c8b070"); p.ellipse(28, t ? 2 : 6, 1, 1, "#00000000");
  } },
  drone: { w: 22, h: 18, frames: 4, paint: (p, f, t) => {
    const b = f % 2;
    p.hline(1, 3, 8, f % 2 ? "#c0c8d8" : "#5a6070"); p.hline(13, 3, 8, f % 2 ? "#5a6070" : "#c0c8d8");
    p.rect(4, 4, 2, 3, "#3a3e4a"); p.rect(16, 4, 2, 3, "#3a3e4a");
    p.ball(11, 9 + b, 7, 4, "#4a5468", "#7a86a0", "#2e3446");
    p.disc(11, 10 + b, 2, t ? "#fff0a0" : "#ff4a5a"); p.set(10, 9 + b, "#ffd0d0");
    p.rect(5, 13 + b, 12, 1, "#2e3446"); p.set(3, 8 + b, "#5af0ff"); p.set(19, 8 + b, "#5af0ff");
  } },
  skunk: { w: 22, h: 20, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.ball(5, 7, 5, 6, "#2a2a34", "#4a4a5a", "#1a1a22"); p.vline(5, 2, 10, "#f0ecf4");
    p.ball(12, 13, 7, 5, "#2e2e3a", "#4e4e60", "#1c1c26"); p.hline(7, 9, 10, "#f0ecf4");
    p.ball(18, 12, 3, 3, "#34343e", "#54546a", "#222230"); eye(p, 19, 11, t, "#f0e05a");
    p.rect(9 + s, 17, 2, 2, "#1c1c26"); p.rect(14 - s, 17, 2, 2, "#1c1c26");
    // Lit fuse bomb strapped on.
    p.disc(12, 12, 3, "#3a3a3a"); p.line(12, 9, 14, 6, "#c8a070"); p.set(14, 5, f % 2 || t ? "#fff0a0" : "#ff8a3a");
  } },
  ratking: { w: 72, h: 60, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 2 : -2;
    p.line(10, 44, 2, 34, "#c48a96", 3); p.line(2, 34, 5, 24, "#c48a96", 3);
    p.rect(20 + s, 50, 8, 8, "#5a4c66"); p.rect(44 - s, 50, 8, 8, "#5a4c66");
    p.ball(34, 38, 24, 16, "#6f6380", "#958aa8", "#4c4258");
    p.ball(36, 28, 12, 8, "#c8b07a", "#e8d4a0", "#8a7448"); // belly cheese plate
    p.ball(48, 22, 13, 11, "#7d708e", "#a296b4", "#564a64");
    p.disc(40, 10, 5, "#8a6a82"); p.disc(56, 10, 5, "#8a6a82"); p.disc(40, 10, 3, "#d89aa8"); p.disc(56, 10, 3, "#d89aa8");
    // Crown.
    p.poly([[40, 8], [42, 0], [45, 5], [48, -1], [51, 5], [54, 0], [56, 8]], "#f0c040"); p.hline(40, 7, 17, "#c08a20"); p.set(48, 3, "#ff4a6a");
    eye(p, 50, 19, t); eye(p, 55, 19, t); p.ellipse(60, 25, 4, 3, "#e8a0b0"); p.hline(52, 29, 8, INK); p.rect(54, 30, 2, 3, "#f0ecd8"); p.rect(57, 30, 2, 3, "#f0ecd8");
    // Royal cape.
    p.poly([[14, 26], [30, 18], [28, 50], [10, 48]], "#8a2a4a"); p.line(14, 26, 30, 18, "#f0e0c0", 2);
    if (t) for (let i = 0; i < 6; i++) p.set(20 + i * 6, 6 + (i % 2) * 3, "#fff0a0");
  } },
  dogcatcher: { w: 60, h: 70, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 2 : -2;
    p.rect(20 + s, 52, 8, 16, "#2a3446"); p.rect(32 - s, 52, 8, 16, "#2a3446"); p.rect(18 + s, 64, 11, 4, "#141418"); p.rect(31 - s, 64, 11, 4, "#141418");
    p.ball(30, 40, 16, 16, "#4a6a5a", "#6a8a76", "#324a3e");
    p.rect(14, 38, 32, 3, "#e8d060"); p.rect(24, 30, 12, 8, "#d8c890"); p.rect(26, 32, 8, 2, "#3a3a3a");
    p.ball(30, 18, 10, 10, "#e0b090", "#f4d0b0", "#b08060");
    p.ellipse(30, 10, 12, 5, "#3a5a4a"); p.rect(30, 10, 14, 3, "#2a4a3a"); p.hline(18, 8, 24, "#5a7a6a");
    p.rect(22, 16, 7, 3, "#1a1a1a"); p.rect(31, 16, 7, 3, "#1a1a1a"); eye(p, 25, 17, t, "#5af0ff"); eye(p, 34, 17, t, "#5af0ff");
    p.hline(26, 24, 8, "#8a5040"); p.rect(22, 25, 16, 3, "#5a3a2a");
    // Net launcher.
    p.rect(42, 34, 16, 7, "#5a6070"); p.rect(54, 32, 5, 11, "#3a3e4a"); p.disc(57, 37, 3, t ? "#fff0a0" : "#c8b070");
    p.ball(10, 40, 6, 6, "#4a6a5a", "#6a8a76", "#324a3e");
  } },
  fatcat: { w: 80, h: 78, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(26 + s, 64, 10, 12, "#1e1d26"); p.rect(44 - s, 64, 10, 12, "#1e1d26");
    p.ball(40, 48, 28, 22, "#26252f", "#403e50", "#15141c");
    p.poly([[34, 28], [46, 28], [44, 58], [36, 58]], "#f2efe8"); p.rect(38, 30, 4, 22, "#c8303a");
    p.ball(40, 24, 18, 15, "#e8a840", "#ffd080", "#a8701c");
    p.poly([[24, 14], [22, 0], [32, 9]], "#e8a840"); p.poly([[48, 9], [58, 0], [56, 14]], "#e8a840");
    p.ball(44, 30, 8, 5, "#fff0d8", "#ffffff", "#e0c8a0");
    p.rect(30, 20, 7, 4, "#1a1a1a"); p.rect(44, 20, 7, 4, "#1a1a1a"); p.hline(37, 21, 7, "#e8c040");
    eye(p, 33, 21, t, "#e8c040"); eye(p, 47, 21, t, "#e8c040");
    p.set(44, 28, "#e87a8a"); p.hline(41, 32, 7, INK);
    // Top hat and cigar.
    p.rect(28, 2, 24, 4, "#14131c"); p.rect(32, -8, 16, 11, "#1e1d26"); p.hline(32, 0, 16, "#c8303a");
    p.hline(48, 32, 9, "#7a4a2a"); p.set(57, 32, "#ff9a4a");
    // Money bags at the hips.
    p.ball(10, 54, 8, 8, "#c8b070", "#e8d8a0", "#8a7448"); p.rect(8, 44, 4, 3, "#8a7448"); p.rect(6, 52, 3, 5, "#3a8a3a");
    p.ball(70, 54, 8, 8, "#c8b070", "#e8d8a0", "#8a7448"); p.rect(68, 44, 4, 3, "#8a7448"); p.rect(68, 52, 3, 5, "#3a8a3a");
    if (t) for (let i = 0; i < 8; i++) p.set(10 + i * 9, 72 - (i % 3) * 2, "#ffe060");
  } },
  lookout: { w: 34, h: 60, frames: 2, paint: (p, f, t) => {
    p.line(6, 58, 12, 22, "#5a4a3a", 2); p.line(28, 58, 22, 22, "#5a4a3a", 2); p.line(8, 48, 26, 36, "#4a3a2e"); p.line(26, 48, 8, 36, "#4a3a2e");
    p.rect(5, 14, 24, 10, "#6a5240"); p.hline(5, 14, 24, "#9a7a5a"); for (let x = 7; x < 29; x += 4) p.vline(x, 15, 9, "#4a3a2e");
    p.poly([[3, 14], [17, 2], [31, 14]], "#7a3a3a"); p.line(3, 14, 17, 2, "#a85050");
    p.ball(17, 11, 4, 4, "#8a8490", "#b4aebc", "#5e5866"); p.rect(13, 10, 9, 2, "#2a2632"); eye(p, 19, 10, t || f === 1, "#f0e0c0");
    p.line(21, 13, 27, 9, "#7a5a3a", 2);
  } },
  mortar: { w: 36, h: 32, frames: 2, paint: (p, f, t) => {
    p.ellipse(18, 26, 15, 5, "#5a5a4a"); p.ellipse(18, 25, 13, 4, "#7a7a62");
    for (let i = 0; i < 7; i++) p.ellipse(6 + i * 4, 24 + (i % 2), 3, 2, "#a89a70");
    p.ball(18, 18, 8, 6, "#4a5a3a", "#6a7a52", "#323e28");
    p.line(18, 18, 24, 3 - f, "#3a3e30", 5); p.ellipse(24, 3 - f, 3, 2, "#1a1a14");
    if (t) p.disc(24, 1, 2, "#ffb04a");
  } },
  radio: { w: 32, h: 76, frames: 2, paint: (p, f, t) => {
    p.line(16, 4, 6, 72, "#5a6070", 2); p.line(16, 4, 26, 72, "#5a6070", 2);
    for (let y = 14; y < 72; y += 10) { p.line(16 - (y - 4) * 10 / 68, y, 16 + (y + 10 - 4) * 10 / 68, y + 10, "#3a3e4a"); p.line(16 + (y - 4) * 10 / 68, y, 16 - (y + 10 - 4) * 10 / 68, y + 10, "#3a3e4a"); }
    p.rect(4, 64, 24, 10, "#3a3a4a"); p.rect(6, 66, 8, 6, "#5a5a6a"); p.disc(21, 69, 3, "#9aa0b0");
    p.disc(16, 3, 3, f || t ? "#ff4a6a" : "#8a2a3a");
    p.rect(9, 22, 14, 10, "#c83a8a"); p.rect(11, 24, 10, 6, "#2a2632"); p.set(13, 26, "#5af0e0"); p.set(18, 27, "#5af0e0");
  } },
  stash: { w: 38, h: 30, frames: 2, paint: (p, f, t) => {
    p.rect(3, 10, 32, 18, "#5a4430"); p.rect(3, 6, 32, 6, "#7a5a3e"); p.hline(3, 6, 32, "#a07a54");
    p.rect(3, 16, 32, 3, "#3a2c20"); p.rect(16, 12, 6, 8, "#c8a040"); p.rect(18, 15, 2, 3, "#3a2c20");
    for (let x = 6; x < 34; x += 7) p.vline(x, 12, 15, "#4a3828");
    p.rect(6, 1, 10, 6, "#3a6ab0"); p.rect(20, 2, 8, 5, "#c83a3a"); p.set(10 + f, 0, "#f0e060");
    if (t) p.rect(15, 11, 8, 10, "#ffe080");
  } },
};

export function foeSprite(kind: EnemyKind, elite = false): FoeSprite {
  const key = `${kind}:${elite}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const spec = SPECS[kind];
  const pad = 2;
  const make = (f: number, tell: boolean) => {
    const p = new Pix(spec.w + pad * 2, spec.h + pad * 2 + 8);
    p.ox = pad;
    p.oy = pad + 8;
    spec.paint(p, f, tell);
    p.ox = p.oy = 0;
    if (elite) p.rim("#ffd27a", "#3a1a40", 0.45, 0.2);
    else p.rim("#fff3d6", "#0d0f1c", 0.15, 0.25);
    p.outline(elite ? "#5a1020" : INK);
    return p;
  };
  const frames = Array.from({ length: spec.frames }, (_, f) => make(f, false).canvas());
  const tell = make(0, true).canvas();
  const fl = make(0, false);
  fl.silhouette("#fff6ea");
  const s = { frames, tell, flash: fl.canvas(), w: spec.w + pad * 2, h: spec.h + pad * 2 + 8, ax: (spec.w + pad * 2) / 2, ay: spec.h + pad + 8 - 1 };
  cache.set(key, s);
  return s;
}

export { darken, lighten };
