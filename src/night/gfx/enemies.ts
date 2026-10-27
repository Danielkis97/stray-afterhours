import { Pix, darken, lighten } from "./pixel";
import type { EnemyKind } from "../data/content";

const INK = "#16121f";
export type FoeSprite = { frames: HTMLCanvasElement[]; flash: HTMLCanvasElement; tell: HTMLCanvasElement; w: number; h: number; ax: number; ay: number };
const cache = new Map<string, FoeSprite>();

type Paint = (p: Pix, f: number, tell: boolean, v?: number) => void; // v: variant, e.g. a boss's second phase
type Spec = { w: number; h: number; frames: number; paint: Paint };

// Six-tone shaded volume, lit from the upper left, with a little texture: the bosses' painted look.
const vol = (p: Pix, cx: number, cy: number, rx: number, ry: number, pal: string[], tex = 5) => {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy;
    if (d > 1) continue;
    const lit = -dx * 0.6 - dy * 0.75 - d * 0.35 + ((x * 7 + y * 3) % tex === 0 ? 0.12 : 0);
    p.set(x, y, pal[Math.max(0, Math.min(pal.length - 1, Math.round(2.4 + lit * 2.6)))]);
  }
};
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
  roach: { w: 14, h: 10, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    for (let i = 0; i < 3; i++) { p.line(4 + i * 3, 6, 2 + i * 3 + s, 9, "#3a2418"); p.line(4 + i * 3, 4, 2 + i * 3 - s, 1, "#3a2418"); }
    p.ball(7, 5, 5, 3, "#7a4a2a", "#b07a4a", "#4a2a18"); p.vline(7, 3, 5, "#4a2a18");
    p.disc(12, 5, 2, "#5a3420"); eye(p, 13, 4, t, "#f0e0a0");
    p.line(13, 4, 14, 0, "#5a3420"); p.line(12, 4, 11, 0, "#5a3420");
  } },
  chihuahua: { w: 16, h: 14, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(4 + s, 10, 2, 3, "#a87a50"); p.rect(10 - s, 10, 2, 3, "#a87a50");
    p.ball(8, 9, 5, 3, "#d8a878", "#f0cca0", "#a87a50"); p.line(3, 8, 1, 6, "#d8a878");
    p.ball(12, 5, 4, 4, "#d8a878", "#f0cca0", "#a87a50");
    p.poly([[9, 3], [8, -3], [12, 2]], "#d8a878"); p.poly([[13, 2], [16, -3], [16, 4]], "#d8a878"); p.set(10, 0, "#f0a0b0"); p.set(15, 0, "#f0a0b0");
    p.disc(13, 5, 1, t ? "#fff0a0" : "#1a1a1a"); p.set(15, 7, "#1a1a1a"); p.rect(6, 7, 5, 1, "#e84a6a");
  } },
  // A skate punk: pink mohawk, studded jacket, on a deck with glowing wheels.
  skater: { w: 26, h: 30, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : 0;
    p.rect(2, 25, 22, 3, "#5a3a2a"); p.hline(2, 25, 22, "#8a5a3a"); p.disc(6, 28, 2, f % 2 ? "#ff7ab8" : "#ffd0e8"); p.disc(20, 28, 2, f % 2 ? "#ffd0e8" : "#ff7ab8");
    p.rect(9, 19, 3, 6, "#2a3048"); p.rect(15, 19, 3, 6, "#2a3048");
    p.ball(13, 15, 6, 6, "#2a2a30", "#4a4a56", "#16161c"); for (const x of [9, 13, 17]) p.set(x, 13, "#d8d8e0");
    p.ball(13, 7, 5, 5, "#e8b090", "#f4d0b0", "#b07850");
    for (let i = 0; i < 5; i++) p.rect(10 + i * 1.5, 0 + (i % 2) - s, 2, 4, "#ff7ab8");
    eye(p, 11, 7, t, "#1a1a1a"); eye(p, 15, 7, t, "#1a1a1a"); p.hline(11, 10, 5, "#8a4040");
  } },
  // A pigeon with a lit bomb in its feet.
  bomber: { w: 24, h: 22, frames: 4, paint: (p, f, t) => {
    const up = f % 2 === 0;
    p.ball(12, 8, 6, 4, "#6a6e84", "#8a8ea8", "#4a4e62");
    p.ball(18, 5, 3, 3, "#5a8a7a", "#7aaa9a", "#3a6a5a"); p.poly([[20, 5], [24, 6], [20, 7]], "#e8a040");
    eye(p, 19, 4, t, "#ff5a3a");
    if (up) { p.poly([[8, 7], [1, 0], [13, 5]], "#8a8ea8"); p.poly([[13, 6], [21, 0], [16, 7]], "#a0a4bc"); }
    else { p.poly([[8, 9], [1, 14], [12, 10]], "#8a8ea8"); p.poly([[13, 10], [22, 14], [16, 10]], "#a0a4bc"); }
    p.disc(12, 17, 4, "#2a2a30"); p.set(10, 15, "#5a5a66"); p.line(14, 13, 16, 11, "#8a6a3a"); p.set(16, 10, f % 2 || t ? "#fff0a0" : "#ff7a1a");
  } },
  // A graffiti tagger: hood up, bandana, a spray can in each hand.
  tagger: { w: 26, h: 30, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(9 + s, 23, 3, 6, "#2a2a3a"); p.rect(15 - s, 23, 3, 6, "#2a2a3a"); p.rect(8 + s, 28, 5, 2, "#e8e8f0"); p.rect(14 - s, 28, 5, 2, "#e8e8f0");
    p.ball(13, 17, 7, 7, "#3a8a6a", "#5aaa8a", "#2a6a4a");
    p.ball(13, 8, 6, 6, "#3a8a6a", "#5aaa8a", "#2a6a4a"); p.ball(13, 9, 4, 4, "#c89070", "#e0b090", "#9a6a4a");
    p.rect(9, 10, 9, 3, "#e84a5a"); eye(p, 11, 8, t, "#1a1a1a"); eye(p, 15, 8, t, "#1a1a1a");
    p.rect(3, 15, 3, 6, "#d8d8e0"); p.set(4, 14, "#e84a5a"); p.rect(20, 15, 3, 6, "#d8d8e0"); p.set(21, 14, "#5af0ff");
    if (t) for (let i = 0; i < 4; i++) p.set(23 + (i % 2), 12 - i, ["#ff7ab8", "#5af0ff", "#d4f53c", "#ffd25c"][i]);
  } },
  seagull: { w: 24, h: 16, frames: 4, paint: (p, f, t) => {
    const up = f % 2 === 0;
    p.ball(11, 9, 6, 4, "#f0f0f4", "#ffffff", "#b8bccc");
    p.ball(17, 6, 3, 3, "#f0f0f4", "#ffffff", "#b8bccc"); p.poly([[19, 6], [24, 7], [19, 8]], "#f0b030"); p.set(22, 8, "#e84a3a");
    eye(p, 18, 5, t, "#1a1a1a");
    if (up) { p.poly([[7, 8], [0, 0], [12, 6]], "#c8ccd8"); p.line(0, 0, 3, 3, "#3a3e4a"); p.poly([[12, 7], [20, 0], [15, 8]], "#e0e4ec"); }
    else { p.poly([[7, 10], [0, 15], [11, 11]], "#c8ccd8"); p.line(0, 15, 3, 13, "#3a3e4a"); p.poly([[12, 11], [21, 15], [15, 11]], "#e0e4ec"); }
    p.poly([[5, 9], [1, 11], [5, 11]], "#c8ccd8");
    if (t) p.rect(14, 12, 4, 2, "#f0c040");
  } },
  plaguerat: { w: 24, h: 18, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.line(3, 13, 0, 9 + (f % 2), "#8aa070"); p.line(0, 9 + (f % 2), 1, 6, "#8aa070");
    p.ball(11, 11, 8, 5, "#5a6a4a", "#7a9a5a", "#3a4a2e");
    for (const [x, y] of [[7, 9], [12, 8], [10, 13]]) p.disc(x, y, 1, "#9af06a");
    p.ball(18, 10, 4, 4, "#64765a", "#86a070", "#40503a");
    p.disc(15, 5, 2, "#5a6a4a"); p.set(15, 5, "#c88a92");
    p.set(22, 10, "#d89aa8"); eye(p, 19, 9, t, "#c8ff6a");
    p.rect(6 + s, 15, 2, 2, "#8aa070"); p.rect(13 - s, 15, 2, 2, "#8aa070");
    p.set(4 + f, 4, "#9af06a"); p.set(17 - f, 2, "#9af06a");
  } },
  bandit: { w: 24, h: 26, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 2 : -2;
    p.rect(8 + s, 20, 3, 5, "#2a2a3a"); p.rect(13 - s, 20, 3, 5, "#2a2a3a");
    p.line(4, 18, 0, 13, "#7a7a86", 3); for (let i = 0; i < 3; i++) p.set(1 + i, 15 - i * 2, "#2a2632");
    p.ball(12, 16, 6, 6, "#4a4a5a", "#6a6a7e", "#2e2e3a");
    // Loot sack on the back.
    p.ball(5, 13, 5, 5, "#a08a5a", "#c8b07a", "#6a5a3a"); p.set(5, 13, "#5ad0ff"); p.set(3, 11, "#5ad0ff");
    p.ball(13, 8, 6, 5, "#8a8490", "#b4aebc", "#5e5866");
    p.rect(7, 6, 12, 3, "#1a1a24"); eye(p, 11, 7, t, "#f0e0c0"); eye(p, 16, 7, t, "#f0e0c0");
    p.ellipse(15, 11, 3, 2, "#d8d2dc"); p.set(17, 10, INK); p.disc(8, 2, 2, "#5e5866"); p.disc(17, 2, 2, "#5e5866");
  } },
  crow: { w: 22, h: 18, frames: 4, paint: (p, f, t) => {
    const up = f % 2 === 0;
    p.ball(10, 9, 5, 4, "#2a2a38", "#4a4a62", "#16161e");
    p.ball(15, 6, 3, 3, "#2a2a38", "#4a4a62", "#16161e"); p.poly([[17, 5], [22, 7], [17, 8]], "#5a5a66");
    eye(p, 16, 5, t, "#ff4a4a");
    if (up) { p.poly([[6, 8], [0, 0], [11, 6]], "#3a3a50"); p.poly([[11, 7], [18, 0], [14, 8]], "#3a3a50"); }
    else { p.poly([[6, 10], [0, 16], [11, 11]], "#3a3a50"); p.poly([[11, 11], [19, 16], [14, 11]], "#3a3a50"); }
    p.poly([[5, 9], [0, 12], [5, 11]], "#2a2a38");
  } },
  possum: { w: 26, h: 18, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.line(3, 12, 0, 8, "#e8b0b8", 2); p.line(0, 8, 2, 5, "#e8b0b8");
    p.ball(12, 11, 9, 5, "#9a96a4", "#c8c4d0", "#6a6676");
    p.ball(20, 9, 5, 4, "#e8e4ec", "#ffffff", "#b8b4c0"); p.poly([[23, 9], [27, 11], [23, 12]], "#e8e4ec"); p.set(26, 11, "#f0a0b0");
    p.disc(18, 5, 2, "#2a2a34"); eye(p, 21, 8, t, "#1a1a1a");
    p.rect(7 + s, 15, 2, 2, "#e8b0b8"); p.rect(15 - s, 15, 2, 2, "#e8b0b8");
  } },
  bulldog: { w: 34, h: 28, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(8 + s, 21, 5, 6, "#8a6a52"); p.rect(21 - s, 21, 5, 6, "#8a6a52");
    p.ball(16, 17, 13, 8, "#c89a72", "#e8c09a", "#8a6a52");
    p.ball(24, 11, 9, 8, "#d4a87e", "#f0c8a0", "#9a7656");
    p.ellipse(27, 15, 6, 3, "#e8d0b8"); p.rect(24, 16, 2, 3, "#f0ecd8"); p.rect(29, 16, 2, 3, "#f0ecd8");
    p.disc(19, 4, 2, "#9a7656"); p.disc(29, 4, 2, "#9a7656");
    eye(p, 22, 9, t, "#1a1a1a"); eye(p, 27, 9, t, "#1a1a1a"); p.set(28, 12, "#1a1a1a");
    // Spiked collar and black bouncer shirt.
    p.rect(13, 12, 14, 3, "#1a1a24"); for (let x = 14; x < 27; x += 3) p.set(x, 11, "#d8dce8");
    p.rect(9, 15, 12, 7, "#24242e"); p.hline(10, 16, 9, "#f0f0f0");
  } },
  shaman: { w: 26, h: 30, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.poly([[6, 28], [8, 14], [18, 14], [20, 28]], "#4a3a6a"); p.poly([[8, 28], [10, 16], [16, 16], [18, 28]], "#5a4a82");
    p.rect(9 + s, 27, 3, 2, "#c48a96"); p.rect(15 - s, 27, 3, 2, "#c48a96");
    p.ball(13, 10, 6, 5, "#6f6380", "#958aa8", "#4c4258"); p.disc(9, 5, 2, "#8a6a82"); p.disc(17, 5, 2, "#8a6a82");
    p.poly([[6, 9], [13, 0], [20, 9]], "#3a2a5a"); p.set(13, 3, "#9af06a");
    eye(p, 12, 10, t, "#9af06a"); eye(p, 15, 10, t, "#9af06a"); p.set(18, 12, "#d89aa8");
    // Bone staff with a glowing skull.
    p.vline(22, 6, 22, "#d8d0b8"); p.ball(22, 5, 3, 3, "#e8e0c8", "#ffffff", "#a89a80");
    p.set(21, 5, t || f % 2 ? "#9af06a" : "#3a3a2a"); p.set(23, 5, t || f % 2 ? "#9af06a" : "#3a3a2a");
  } },
  sniper: { w: 26, h: 28, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(9 + s, 22, 3, 5, "#2a2a34"); p.rect(14 - s, 22, 3, 5, "#2a2a34");
    p.ball(12, 17, 6, 6, "#3a4a3a", "#5a6a52", "#24302a");
    p.ball(12, 9, 6, 5, "#8a8490", "#b4aebc", "#5e5866"); p.rect(6, 7, 12, 3, "#1a1a24");
    p.ellipse(14, 12, 3, 2, "#d8d2dc"); p.disc(7, 4, 2, "#5e5866"); p.disc(16, 3, 2, "#5e5866");
    p.rect(10, 4, 8, 2, "#3a4a3a");
    // Long rifle with scope.
    p.line(8, 16, 26, 14, "#2a2a30", 2); p.rect(14, 11, 6, 2, "#4a4a54"); p.set(19, 11, t ? "#ff3a3a" : "#7ab8d0");
    eye(p, 14, 8, t, "#ff3a3a");
  } },
  officer: { w: 30, h: 36, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.rect(11 + s, 27, 3, 8, "#1e2638"); p.rect(16 - s, 27, 3, 8, "#1e2638"); p.rect(10 + s, 33, 5, 2, "#101014"); p.rect(15 - s, 33, 5, 2, "#101014");
    p.ball(15, 20, 7, 8, "#2a3a5a", "#3a5080", "#1a2640"); p.rect(14, 14, 2, 3, "#e8d060");
    p.ball(15, 10, 5, 5, "#e0b090", "#f4d0b0", "#b08060");
    p.ball(15, 7, 6, 4, "#1e2a44", "#34466a", "#121a2c"); p.rect(10, 9, 11, 2, "#88c8e8");
    eye(p, 17, 11, t, "#1a1a1a");
    // Riot shield in front.
    p.rect(19, 13, 9, 18, "#9ab8d8"); p.rect(20, 14, 7, 16, "#c8e0f0"); p.hline(20, 21, 7, "#5a7aa0"); p.vline(23, 14, 16, "#7a9ac0");
    p.line(9, 22, 4, 18, "#e8d060"); if (t) p.disc(4, 17, 2, "#fff0a0");
  } },
  moth: { w: 16, h: 14, frames: 4, paint: (p, f, t) => {
    const up = f % 2 === 0;
    p.vline(8, 4, 7, "#6a5a4a");
    if (up) { p.ellipse(4, 4, 4, 3, "#c8b898"); p.ellipse(12, 4, 4, 3, "#c8b898"); p.set(4, 4, "#8a6a4a"); p.set(12, 4, "#8a6a4a"); }
    else { p.ellipse(4, 8, 4, 3, "#c8b898"); p.ellipse(12, 8, 4, 3, "#c8b898"); p.set(4, 8, "#8a6a4a"); p.set(12, 8, "#8a6a4a"); }
    p.line(8, 4, 6, 0, "#6a5a4a"); p.line(8, 4, 10, 0, "#6a5a4a"); eye(p, 8, 4, t, "#ffe08a");
  } },
  gator: { w: 44, h: 20, frames: 4, paint: (p, f, t) => {
    const s = f % 2 ? 1 : -1;
    p.poly([[0, 12], [10, 9], [10, 15]], "#3e6a42");
    p.rect(12 + s, 15, 4, 4, "#2e5232"); p.rect(26 - s, 15, 4, 4, "#2e5232");
    p.ball(20, 12, 12, 5, "#4a7a4e", "#6a9a6a", "#2e5232"); for (let x = 12; x < 30; x += 4) p.set(x, 7, "#8aba7a");
    p.ball(34, 11, 6, 4, "#4a7a4e", "#6a9a6a", "#2e5232"); p.rect(36, 10, 8, 4, "#4a7a4e"); p.hline(37, 12, 7, "#1a2a1a");
    for (let x = 37; x < 44; x += 2) p.set(x, 13, "#f0ecd8");
    p.disc(33, 7, 2, "#4a7a4e"); eye(p, 33, 7, t, "#f0e05a");
    p.ellipse(22, 14, 9, 2, "#c8d8a0");
  } },
  spotlight: { w: 26, h: 20, frames: 4, paint: (p, f, t) => {
    const b = f % 2;
    p.hline(1, 3, 8, b ? "#c0c8d8" : "#5a6070"); p.hline(17, 3, 8, b ? "#5a6070" : "#c0c8d8");
    p.rect(4, 4, 2, 3, "#3a3e4a"); p.rect(20, 4, 2, 3, "#3a3e4a");
    p.ball(13, 10, 9, 5, "#3a3e52", "#6a7088", "#22263a");
    p.ball(13, 13, 5, 4, "#f0f0d0", "#ffffff", "#c8c8a0"); p.disc(13, 13, 2, t ? "#ff5a4a" : "#fffbe0");
    p.set(5, 9, "#ff3a3a"); p.set(21, 9, "#3a6aff");
  } },
  k9: { w: 34, h: 26, frames: 4, paint: (p, f, t) => {
    const s = [2, 0, -2, 0][f];
    p.rect(8 + s, 18, 3, 7, "#4a4e5a"); p.rect(22 - s, 18, 3, 7, "#4a4e5a");
    p.ball(16, 14, 11, 6, "#6a7080", "#9aa0b0", "#40444e"); p.hline(8, 12, 16, "#2a2e3a");
    p.rect(10 - s, 18, 3, 7, "#5a5e6a"); p.rect(24 + s, 18, 3, 7, "#5a5e6a");
    p.ball(27, 9, 6, 5, "#7a8090", "#a8aebc", "#4a4e5a"); p.rect(30, 10, 5, 3, "#5a5e6a");
    p.poly([[24, 5], [25, 0], [28, 5]], "#4a4e5a"); eye(p, 28, 8, t, "#ff3a3a");
    // Missile pods on the back.
    p.rect(11, 5, 4, 5, "#3a3e4a"); p.rect(17, 5, 4, 5, "#3a3e4a"); p.set(12, 5, "#e84a4a"); p.set(18, 5, "#e84a4a");
    p.line(4, 12, 0, 9, "#6a7080", 2);
  } },
  wisp: { w: 18, h: 20, frames: 4, paint: (p, f, t) => {
    const w = f % 2;
    p.poly([[4, 10], [9, 18 + w], [14, 10]], "#8a6ae8");
    p.ball(9, 9, 6, 6, "#b48cff", "#f0e0ff", "#7a4ad8");
    p.ball(9, 9, 3, 3, "#ffffff", "#ffffff", "#e0d0ff");
    eye(p, 7, 8, t, "#3a1a6a"); eye(p, 11, 8, t, "#3a1a6a");
    p.set(2 + f, 3, "#f0e0ff"); p.set(15 - f, 4, "#f0e0ff");
  } },
  ghostcat: { w: 24, h: 24, frames: 4, paint: (p, f, t) => {
    const w = f % 2;
    p.poly([[4, 14], [6, 22 + w], [10, 19], [14, 23 - w], [18, 19], [20, 14]], "#b8c8ff88");
    p.ball(12, 13, 8, 6, "#c8d4ff99", "#ffffffaa", "#8a9ad899");
    p.ball(12, 7, 6, 5, "#d0dcffaa", "#ffffffcc", "#9aaae0aa");
    p.poly([[6, 5], [6, -1], [10, 3]], "#d0dcffaa"); p.poly([[14, 3], [18, -1], [18, 5]], "#d0dcffaa");
    eye(p, 10, 7, t, "#5af0ff"); eye(p, 14, 7, t, "#5af0ff"); p.set(10, 6, "#ffffff"); p.set(14, 6, "#ffffff");
  } },
  mimic: { w: 22, h: 26, frames: 4, paint: (p, f, t) => {
    const open = t || f % 2 === 1;
    p.rect(4, 10, 14, 14, "#5a6070"); p.vline(4, 10, 14, "#7a8090"); for (let y = 13; y < 24; y += 3) p.hline(5, y, 12, "#4a5060");
    if (open) {
      p.rect(3, 2, 16, 4, "#6a7080"); p.hline(3, 2, 16, "#9aa0b0");
      p.rect(4, 6, 14, 5, "#3a0a14"); for (let x = 5; x < 18; x += 2) { p.set(x, 6, "#f0ecd8"); p.set(x + 1, 10, "#f0ecd8"); }
      p.rect(9, 7, 4, 2, "#e84a6a"); eye(p, 6, 4, true, "#ff3a3a"); eye(p, 15, 4, true, "#ff3a3a");
    } else { p.rect(3, 8, 16, 3, "#6a7080"); p.hline(3, 8, 16, "#9aa0b0"); }
    p.rect(5, 24, 2, 2, "#2a2a34"); p.rect(15, 24, 2, 2, "#2a2a34");
  } },
  // Wave 10. The Dogcatcher: a broad animal-control officer in a green uniform with mirrored shades, a cap with a
  // badge, a net cannon on the shoulder and a catch-pole. Phase two: cap gone, face red with rage, the siren on.
  dogcatcher: { w: 100, h: 100, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, s = f % 2 ? 2 : -2, bob = f % 2;
    const UNI = ["#1a2a22", "#243a2e", "#2e4a3a", "#3e5e4a", "#5a7a62", "#8aa88e"];
    const SKIN = rage ? ["#5a1a14", "#7a2a1e", "#a83a2a", "#c85a44", "#e07a60", "#f0a088"] : ["#6a3a24", "#8a5232", "#b07048", "#c88a60", "#e0aa80", "#f4caa0"];
    for (const x of [38 + s, 62 - s]) { vol(p, x, 84, 9, 10, ["#141826", "#1e2436", "#2a3248", "#3a4460", "#4e5a7a", "#6a7898"]); p.rect(x - 8, 92, 17, 6, "#0e0e14"); p.hline(x - 8, 92, 17, "#3a3a4a"); }
    vol(p, 50, 60 + bob, 26, 24, UNI);
    p.rect(26, 66 + bob, 48, 5, "#2a1a10"); p.rect(46, 65 + bob, 8, 7, "#c8a040"); // belt and buckle
    p.poly([[40, 42 + bob], [50, 56 + bob], [60, 42 + bob]], "#e8e0c8"); p.vline(50, 50 + bob, 14, "#16121f");
    p.disc(38, 50 + bob, 4, "#f0c040"); p.disc(38, 50 + bob, 2, "#c8303a"); // badge
    for (let i = 0; i < 4; i++) p.set(58 + i * 2, 48 + bob, "#e8e0c8"); // name tape
    // Catch-pole in the right hand, net cannon over the left shoulder.
    vol(p, 82, 62 + bob, 8, 14, UNI); p.disc(84, 76 + bob, 5, SKIN[3]);
    p.line(84, 96, 96, 20 + bob, "#8a8a9a", 2); p.line(96, 20 + bob, 92, 14 + bob, "#8a8a9a"); p.disc(93, 13 + bob, 4, "#c8c8d8"); p.disc(93, 13 + bob, 2, "#16121f");
    vol(p, 18, 62 + bob, 8, 14, UNI); p.disc(16, 76 + bob, 5, SKIN[3]);
    p.rect(4, 34 + bob, 30, 10, "#4a5262"); p.rect(4, 35 + bob, 30, 3, "#6a7486"); p.rect(0, 32 + bob, 6, 14, "#2a3040");
    p.disc(3, 39 + bob, 4, t ? "#fff0a0" : "#c8b070"); for (let i = 0; i < 3; i++) p.line(0, 36 + bob + i * 3, -4, 34 + bob + i * 4, "#d8d0b0");
    // Head: square jaw, moustache, mirrored shades.
    vol(p, 50, 26 + bob, 15, 15, SKIN);
    p.rect(38, 22 + bob, 24, 6, "#16121f"); p.rect(39, 23 + bob, 10, 3, rage ? "#ff3a3a" : "#5af0ff"); p.rect(51, 23 + bob, 10, 3, rage ? "#ff3a3a" : "#5af0ff"); p.set(41, 23 + bob, "#ffffff"); p.set(53, 23 + bob, "#ffffff");
    p.rect(42, 32 + bob, 16, 3, "#3a2414"); p.hline(44, 36 + bob, 12, rage ? "#16121f" : "#7a3a2a");
    if (!rage) { vol(p, 50, 12 + bob, 17, 7, UNI); p.rect(32, 14 + bob, 36, 3, "#1a2a22"); p.rect(46, 8 + bob, 8, 6, "#f0c040"); p.set(50, 10 + bob, "#c8303a"); }
    else { for (let i = 0; i < 5; i++) p.line(38 + i * 6, 12 + bob, 36 + i * 6, 6 + bob, "#3a2414"); p.rect(28, 40 + bob, 6, 6, f % 2 ? "#ff3a3a" : "#3a8aff"); p.disc(31, 39 + bob, 2, "#ffffff"); }
    if (t || rage) for (let i = 0; i < 6; i++) p.set(14 + i * 14, 4 + (i % 2) * 4, rage ? (i % 2 ? "#ff3a3a" : "#3a8aff") : "#fff0a0");
  } },
  // Wave 15. Chairman Fatcat: a vast ginger tom in a pinstripe suit, top hat, gold chain and cigar, money bags at
  // his hips. Phase two: the jacket thrown off, sleeves rolled, a tommy gun, the cigar glowing red.
  fatcat: { w: 104, h: 100, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, s = f % 2 ? 1 : -1, bob = f % 2;
    const FUR = ["#7a3a10", "#a0521a", "#c87028", "#e08a38", "#f0a85a", "#ffd090"];
    const SUIT = ["#121118", "#1a1922", "#24232e", "#302f3c", "#44425a", "#6a6880"];
    for (const x of [38 + s, 66 - s]) { p.rect(x - 7, 84, 14, 12, SUIT[1]); p.rect(x - 9, 94, 18, 5, "#0a0a10"); }
    vol(p, 52, 62 + bob, 32, 26, rage ? ["#c8c0b0", "#d8d0c0", "#e8e0d0", "#f4f0e4", "#fcfaf4", "#ffffff"] : SUIT);
    if (!rage) for (let x = 24; x < 82; x += 5) p.vline(x, 40 + bob, 44, "#3a3848"); // pinstripes
    p.poly([[44, 38 + bob], [60, 38 + bob], [57, 70 + bob], [47, 70 + bob]], "#f2efe8"); p.poly([[50, 40 + bob], [54, 40 + bob], [56, 66 + bob], [52, 70 + bob], [48, 66 + bob]], "#c8303a");
    for (let i = 0; i < 12; i++) p.disc(36 + i * 2.8, 56 + bob + Math.round(Math.sin(i / 11 * Math.PI) * 9), 1.4, "#f0c040");
    // Arms, money bags, the tommy gun in phase two.
    vol(p, 20, 62 + bob, 10, 15, rage ? FUR : SUIT); vol(p, 84, 62 + bob, 10, 15, rage ? FUR : SUIT);
    for (const x of [8, 96]) { vol(p, x, 82, 9, 9, ["#5a4420", "#7a5e30", "#a08048", "#c8a868", "#e8d098", "#fff0c8"]); p.rect(x - 2, 72, 4, 3, "#5a4420"); p.rect(x - 1, 79, 3, 6, "#2a8a3a"); }
    if (rage) { p.rect(70, 70 + bob, 30, 6, "#2a2a30"); p.rect(74, 76 + bob, 6, 8, "#5a3a20"); p.disc(84, 77 + bob, 5, "#3a3a44"); p.rect(98, 71 + bob, 6, 3, "#16121f"); if (t) p.disc(104, 72 + bob, 3, "#fff0a0"); }
    // Head: wide cheeks, a smug grin, one torn ear.
    vol(p, 52, 26 + bob, 22, 18, FUR);
    p.poly([[32, 16 + bob], [30, 0 + bob], [42, 10 + bob]], FUR[3]); p.poly([[62, 10 + bob], [74, 0 + bob], [72, 16 + bob]], FUR[3]); p.set(72, 3 + bob, "#16121f");
    vol(p, 52, 34 + bob, 10, 6, ["#c8b8a0", "#d8c8b0", "#e8dcc8", "#f4ecdc", "#fff8f0", "#ffffff"]);
    for (const ex of [44, 60]) { p.ellipse(ex, 24 + bob, 4, 2, "#16121f"); p.ellipse(ex, 24 + bob, 3, 1, t || rage ? "#ff3a3a" : "#e8c040"); }
    p.set(52, 31 + bob, "#e87a8a"); p.hline(47, 36 + bob, 11, "#16121f"); p.set(57, 35 + bob, "#f0c040"); // gold tooth
    for (const dy of [0, 3]) { p.line(40, 33 + bob + dy, 28, 31 + bob + dy * 2, "#f4ecdc"); p.line(64, 33 + bob + dy, 76, 31 + bob + dy * 2, "#f4ecdc"); }
    p.hline(60, 37 + bob, 12, "#7a4a2a"); p.disc(72, 37 + bob, 1, rage ? "#ff3a1a" : "#ff9a4a");
    if (rage || t) for (let i = 0; i < 3; i++) p.disc(74 + i * 2, 33 + bob - i * 4, 1 + (i % 2), "#8a8a96");
    p.rect(34, 8 + bob, 36, 4, "#14131c"); p.rect(39, -8 + bob, 26, 17, "#1e1d26"); p.hline(39, 5 + bob, 26, "#c8303a");
    if (t) for (let i = 0; i < 8; i++) p.set(10 + i * 12, 92 - (i % 3) * 2, "#ffe060");
  } },
  // Wave 20. Gnasher, the Sewer King: a vast gator in a crown of rusty pipes, a chain of bottle caps, algae
  // trailing off the scales. Phase two: the crown snapped, the eyes burning green, the jaws open and dripping.
  gatorking: { w: 128, h: 72, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, s = f % 2 ? 2 : -2;
    const SC = ["#1a2e1e", "#24402a", "#30563a", "#3e6e4a", "#5a8a5e", "#8ab88a"];
    // Tail, sweeping.
    for (let i = 0; i < 22; i++) { const a = i / 22, x = 34 - a * 32, y = 46 + Math.sin(a * 4 + f) * 4 - a * 4; vol(p, x, y, 8 - a * 5, 6 - a * 3.5, SC, 3); }
    for (const [x, y] of [[40 + s, 60], [62 - s, 62], [84 + s, 62], [100 - s, 60]]) { vol(p, x, y, 6, 6, SC); for (let k = -1; k <= 1; k++) p.set(x + k * 2, y + 6, "#e8e0c8"); }
    vol(p, 66, 46, 32, 16, SC, 3);
    p.ellipse(66, 56, 24, 4, "#c8d8a0");
    for (let x = 38; x < 96; x += 6) { p.poly([[x, 33], [x + 3, 26], [x + 6, 33]], SC[5]); p.set(x + 3, 29, SC[2]); }
    for (let i = 0; i < 8; i++) p.set(40 + i * 7, 52 + (i % 2), "#5ab83a"); // algae
    // Bottle-cap chain.
    for (let i = 0; i < 9; i++) p.disc(48 + i * 5, 40 + Math.round(Math.sin(i / 8 * Math.PI) * 6), 2, i % 2 ? "#c8c8d0" : "#c8303a");
    // Head and jaws.
    vol(p, 102, 40, 14, 11, SC);
    const open = rage ? 6 : t ? 3 : 0;
    vol(p, 118, 38 - open / 2, 12, 5, SC); vol(p, 118, 46 + open / 2, 12, 4, SC);
    if (open) { p.rect(106, 41 - open / 2, 22, open + 1, "#5a1a20"); for (let x = 108; x < 128; x += 3) { p.set(x, 41 - open / 2, "#f0ecd8"); p.set(x + 1, 41 + open / 2, "#f0ecd8"); } if (rage) for (let i = 0; i < 3; i++) p.vline(112 + i * 5, 44 + open / 2, 3 + (f + i) % 3, "#6ad83a"); }
    else { p.hline(106, 42, 22, "#16121f"); for (let x = 108; x < 128; x += 3) p.set(x, 43, "#f0ecd8"); }
    for (const ex of [98, 106]) { p.disc(ex, 30, 3, SC[2]); p.disc(ex, 30, 2, t || rage ? "#8cff5a" : "#f0e05a"); p.vline(ex, 29, 3, "#16121f"); }
    // Crown of pipes.
    if (!rage) { p.poly([[92, 26], [94, 12], [98, 20], [102, 8], [106, 20], [110, 12], [112, 26]], "#b87a3a"); p.hline(92, 25, 21, "#8a5a2a"); p.disc(102, 18, 2, "#6ad8a0"); }
    else { p.poly([[92, 26], [94, 14], [98, 22], [101, 16], [103, 26]], "#8a5a2a"); p.poly([[112, 30], [118, 22], [120, 30]], "#b87a3a"); }
    if (t || rage) for (let i = 0; i < 6; i++) p.set(24 + i * 16, 8 + (i % 2) * 5, "#6ad8a0");
  } },
  // Big Cheese, the Rat King: a hulking rat in a royal robe with an ermine-trimmed cape, a crown, a cheese-wedge
  // breastplate and a sceptre topped with a wheel of cheese. Six-tone fur shading, a scarred bandaged tail.
  // Phase two (v = 1): crown cracked and askew, cape torn, eyes blazing, steam from the nostrils, teeth bared.
  ratking: { w: 112, h: 96, frames: 4, paint: (p, f, t, v = 0) => {
    const s = f % 2 ? 2 : -2, bob = f % 2, rage = v > 0;
    const FUR = ["#3a3048", "#4c4258", "#625676", "#7a6e90", "#958aa8", "#b4aac4"];
    const fur = (cx: number, cy: number, rx: number, ry: number) => {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy;
        if (d > 1) continue;
        const lit = -dx * 0.6 - dy * 0.75 - d * 0.35 + ((x * 7 + y * 3) % 5 === 0 ? 0.12 : 0);
        p.set(x, y, FUR[Math.max(0, Math.min(5, Math.round(2.4 + lit * 2.6)))]);
      }
    };
    // Tail: long, segmented, with a bandage.
    for (let i = 0; i < 26; i++) { const a = i / 26, x = 26 - a * 22 + Math.sin(a * 5 + f) * 3, y = 74 - a * 34 - Math.sin(a * 3) * 6; p.disc(x, y, 3 - a * 1.5, i % 4 ? "#d4909e" : "#b47080"); }
    p.rect(13, 54, 6, 4, "#e8e0d0"); p.hline(13, 55, 6, "#b8b0a0");
    // Cape behind the body: deep red with an ermine hem; torn in phase two.
    const capeT = rage ? 6 : 0;
    p.poly([[30, 34], [60, 26], [62, 84], [24 + capeT, 86], [18, 70]], "#6a1a32");
    p.poly([[34, 36], [58, 30], [58, 80], [30, 82], [24, 70]], "#8a2a4a");
    for (let x = 22; x < 62; x += 2) { const y = 84 + ((x / 2) % 2); if (rage && (x % 10 < 4)) continue; p.set(x, y, "#f4f0e8"); p.set(x, y + 1, "#f4f0e8"); if (x % 8 === 0) p.set(x, y + 1, "#16121f"); }
    // Hind legs and feet.
    fur(42 + s, 84, 9, 8); fur(70 - s, 84, 9, 8);
    p.ellipse(42 + s, 92, 8, 3, "#d4909e"); p.ellipse(70 - s, 92, 8, 3, "#d4909e");
    for (const x of [36, 40, 44, 64, 68, 72]) p.set(x + (x < 50 ? s : -s), 94, "#f0ecd8");
    // Body: a heavy pear of fur.
    fur(56, 66 + bob, 26, 22);
    // Robe front: purple with gold trim, open over the belly.
    p.poly([[38, 50 + bob], [74, 50 + bob], [80, 82 + bob], [32, 82 + bob]], "#4a2a6a");
    p.poly([[42, 52 + bob], [70, 52 + bob], [74, 80 + bob], [38, 80 + bob]], "#5e3a86");
    p.line(38, 50 + bob, 32, 82 + bob, "#f0c040", 2); p.line(74, 50 + bob, 80, 82 + bob, "#f0c040", 2);
    // Cheese breastplate: three wedges with holes.
    for (const [x, y] of [[48, 56], [58, 58], [53, 68]]) {
      p.poly([[x, y + bob], [x + 12, y + 3 + bob], [x + 2, y + 11 + bob]], "#e8b830"); p.poly([[x + 1, y + 1 + bob], [x + 10, y + 3 + bob], [x + 2, y + 6 + bob]], "#ffd85a");
      p.disc(x + 4, y + 5 + bob, 1, "#c8901a"); p.set(x + 7, y + 3 + bob, "#c8901a");
    }
    p.rect(44, 78 + bob, 26, 3, "#3a2410"); p.rect(54, 77 + bob, 6, 5, "#f0c040"); p.set(56, 79 + bob, "#ff4a6a");
    // Arms: the left holds the sceptre, the right a clenched fist with rings.
    fur(34, 62 + bob, 7, 10); fur(80, 60 + bob, 7, 10);
    p.disc(30, 70 + bob, 4, "#d4909e"); p.disc(84, 69 + bob, 4, "#d4909e"); p.set(83, 67 + bob, "#f0c040"); p.set(86, 68 + bob, "#5af0ff");
    const lift = t ? -10 : 0;
    p.line(28, 78 + bob, 26, 40 + bob + lift, "#6a4a2a", 3); p.line(29, 78 + bob, 27, 40 + bob + lift, "#9a7448", 1);
    p.disc(26, 34 + bob + lift, 8, "#e8b830"); p.disc(25, 33 + bob + lift, 6, "#ffd85a"); p.disc(23, 32 + bob + lift, 1, "#c8901a"); p.disc(28, 36 + bob + lift, 1, "#c8901a"); p.hline(18, 34 + bob + lift, 16, "#c8901a");
    if (t || rage) for (let i = 0; i < 5; i++) p.set(26 + Math.round(Math.cos(i * 1.26 + f) * 11), 34 + bob + lift + Math.round(Math.sin(i * 1.26 + f) * 11), rage ? "#ff7a3a" : "#fff0a0");
    // Head: big, low, forward, with a long snout.
    fur(66, 34 + bob, 17, 15);
    fur(84, 40 + bob, 12, 8);
    p.ellipse(94, 41 + bob, 4, 3, "#e89aac"); p.set(95, 40 + bob, "#ffffff");
    if (rage) { p.set(98, 37 + bob - (f % 2), "#c8c0d0"); p.set(99, 35 + bob - (f % 2), "#a8a0b8"); p.set(97, 34 + bob, "#c8c0d0"); }
    // Whiskers.
    for (const dy of [-2, 1, 4]) p.line(90, 42 + bob + dy, 104, 39 + bob + dy * 2, "#d8d0e0");
    // Teeth: two buck teeth, bared fangs in phase two.
    p.rect(86, 46 + bob, 3, 5, "#f4f0e0"); p.rect(90, 46 + bob, 3, 5, "#f4f0e0"); p.vline(89, 46 + bob, 5, "#b8b0a0");
    if (rage) { p.hline(80, 46 + bob, 14, "#16121f"); p.set(82, 47 + bob, "#f4f0e0"); p.set(94, 47 + bob, "#f4f0e0"); }
    // Ears: big, pink inside, one notched.
    p.disc(56, 18 + bob, 9, "#7a6e90"); p.disc(56, 18 + bob, 6, "#e89aac"); p.disc(76, 16 + bob, 9, "#7a6e90"); p.disc(76, 16 + bob, 6, "#e89aac");
    p.set(50, 13 + bob, "#16121f"); p.set(51, 12 + bob, "#16121f");
    // Eyes: small, beady, red; blazing and wide in phase two or on the windup.
    const eyeC = t || rage ? "#fff0a0" : "#ff3a3a";
    for (const ex of [74, 82]) { p.disc(ex, 31 + bob, rage ? 3 : 2, "#16121f"); p.disc(ex, 31 + bob, rage ? 2 : 1, eyeC); p.set(ex + 1, 30 + bob, "#ffffff"); }
    p.line(70, 27 + bob, 77, 28 + bob, "#3a3048", 2); p.line(80, 28 + bob, 86, 26 + bob, "#3a3048", 2);
    // Crown: tall, gold, gems; cracked and tilted in phase two.
    const tilt = rage ? 3 : 0;
    p.poly([[56, 18 + bob + tilt], [58, 2 + bob + tilt], [62, 10 + bob + tilt], [66, 0 + bob], [70, 10 + bob], [74, -1 + bob], [77, 14 + bob]], "#f0c040");
    p.poly([[58, 16 + bob + tilt], [59, 6 + bob + tilt], [62, 12 + bob + tilt], [66, 4 + bob], [69, 12 + bob], [73, 4 + bob], [75, 14 + bob]], "#ffe07a");
    p.hline(56, 16 + bob + tilt, 21, "#c08a20"); p.disc(66, 12 + bob, 2, "#ff3a6a"); p.set(60, 12 + bob + tilt, "#5af0ff"); p.set(72, 11 + bob, "#5af0ff");
    if (rage) { p.line(64, 2 + bob, 68, 14 + bob, "#7a4a10"); p.line(68, 14 + bob, 66, 16 + bob, "#7a4a10"); }
    if (t) for (let i = 0; i < 8; i++) p.set(40 + i * 8, 4 + (i % 2) * 4, "#fff0a0");
  } },
  // Wave 25. Duchess Coo, Queen of the Rooftops: a huge pigeon in a feather boa with a tiara and pearls.
  // Phase two: feathers ruffled out, eyes blazing, the tiara crooked.
  pigeonqueen: { w: 104, h: 92, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, flap = f % 2 ? -6 : 4, bob = f % 2;
    const G = ["#2a2838", "#3e3c52", "#55536e", "#706e8c", "#8e8caa", "#b0aec8"];
    const IR = ["#1a3a3a", "#1e5a52", "#2a8a6a", "#4ab88a", "#8ae8b0", "#c8ffe0"];
    // Wings, spread wide; ragged in phase two.
    for (const side of [-1, 1]) {
      const bx = 52 + side * 18;
      for (let i = 0; i < 6; i++) { const x = bx + side * (10 + i * 6), y = 40 + flap + i * 3; p.poly([[bx, 44 + bob], [x, y - 12 + (rage && i % 2 ? 4 : 0)], [x + side * 4, y + 6]], G[1 + (i % 3)]); p.line(bx, 46 + bob, x + side * 2, y - 4, G[5]); }
    }
    vol(p, 52, 62 + bob, 22, 24, G);
    vol(p, 52, 46 + bob, 16, 12, IR); // the iridescent throat
    p.ellipse(52, 74 + bob, 12, 8, "#b8b6cc");
    // Feather boa and pearls.
    for (let x = 34; x < 72; x += 3) p.disc(x, 52 + bob + Math.round(Math.sin(x) * 1.5), 3, (x / 3) % 2 ? "#ff7ab8" : "#ffa8d0");
    for (let x = 40; x < 66; x += 3) p.disc(x, 58 + bob + Math.round(Math.abs(x - 53) / 5), 1, "#f8f4ec");
    // Head with beak and cere.
    vol(p, 52, 26 + bob, 13, 12, G);
    p.poly([[60, 28 + bob], [72, 31 + bob], [60, 34 + bob]], "#e8a040"); p.line(60, 31 + bob, 70, 31 + bob, "#a86a20");
    p.ellipse(60, 26 + bob, 3, 2, "#f0ecf4");
    p.disc(55, 22 + bob, rage ? 4 : 3, "#ff8a1a"); p.disc(55, 22 + bob, rage ? 2 : 1, t || rage ? "#fff0a0" : "#16121f"); p.set(56, 21 + bob, "#ffffff");
    // Feet.
    for (const x of [44, 60]) { p.rect(x - 1, 84, 3, 6, "#e86a7a"); p.line(x, 90, x - 4, 92, "#e86a7a"); p.line(x, 90, x + 4, 92, "#e86a7a"); }
    // Tiara.
    const tilt = rage ? 3 : 0;
    p.poly([[44, 15 + bob + tilt], [47, 6 + bob + tilt], [50, 12 + bob], [53, 3 + bob], [56, 12 + bob], [59, 7 + bob], [61, 15 + bob]], "#f0c040");
    p.disc(53, 9 + bob, 2, "#5af0ff"); p.set(47, 12 + bob + tilt, "#ff3a6a"); p.set(59, 12 + bob, "#ff3a6a");
    if (t || rage) for (let i = 0; i < 8; i++) p.set(20 + i * 9, 10 + (i % 3) * 3, rage ? "#ff7ab8" : "#fff0a0");
  } },
  // Wave 30. Sergeant Silverback, Riot Squad: a gorilla in riot gear with a shield and a stun baton.
  // Phase two: the visor smashed, the shield cracked, the baton crackling.
  silverback: { w: 108, h: 98, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, s = f % 2 ? 2 : -2, bob = f % 2;
    const FUR = ["#141418", "#1e1e26", "#2c2c38", "#3e3e4c", "#56566a", "#9a9aae"];
    const ARM = ["#141c30", "#1c2a48", "#2a3e66", "#3a5486", "#5a76aa", "#8aa4d0"];
    vol(p, 40 + s, 88, 11, 9, ARM); vol(p, 68 - s, 88, 11, 9, ARM);
    p.rect(30 + s, 92, 20, 5, "#0e0e14"); p.rect(58 - s, 92, 20, 5, "#0e0e14");
    vol(p, 54, 62 + bob, 30, 26, FUR);
    vol(p, 54, 58 + bob, 22, 18, ARM); // vest
    p.rect(40, 54 + bob, 28, 5, "#ffd25c"); p.rect(42, 55 + bob, 24, 3, "#16121f");
    p.rect(44, 55 + bob, 2, 3, "#ffd25c"); p.rect(50, 55 + bob, 9, 3, "#ffd25c");
    // Huge arms; the left carries the shield, the right the baton.
    vol(p, 22, 66 + bob, 11, 18, FUR); vol(p, 88, 64 + bob, 11, 18, FUR);
    p.rect(2, 44 + bob, 26, 46, "#8ac8f0"); p.rect(4, 46 + bob, 22, 42, "#b8e4ff"); p.rect(4, 46 + bob, 22, 4, "#e8f8ff"); p.hline(4, 66 + bob, 22, "#6a9ac0");
    p.rect(8, 58 + bob, 14, 5, "#16121f"); p.rect(9, 59 + bob, 12, 3, "#ffffff");
    if (rage) { p.line(6, 50 + bob, 18, 70 + bob, "#3a5a7a"); p.line(18, 70 + bob, 12, 84 + bob, "#3a5a7a"); }
    p.line(92, 76 + bob, 104, 40 + bob, "#2a2a34", 4); p.line(93, 74 + bob, 104, 42 + bob, "#4a4a5a", 1);
    if (t || rage) for (let i = 0; i < 6; i++) p.set(102 + (i % 3) - 1, 38 + bob + i * 2, i % 2 ? "#5af0ff" : "#ffffff");
    // Head: brow ridge, helmet, visor.
    vol(p, 54, 28 + bob, 17, 15, FUR);
    p.ellipse(54, 36 + bob, 10, 6, "#56566a"); p.hline(49, 38 + bob, 10, "#141418");
    p.disc(50, 34 + bob, 1, "#141418"); p.disc(58, 34 + bob, 1, "#141418");
    vol(p, 54, 18 + bob, 19, 11, ARM);
    p.rect(38, 22 + bob, 32, 7, rage ? "#16121f" : "#2a4a6a"); p.rect(39, 23 + bob, 30, 2, "#8ac8f0");
    for (const ex of [47, 61]) { p.disc(ex, 26 + bob, 2, t || rage ? "#ff3a3a" : "#ffd25c"); }
    if (rage) { p.line(44, 22 + bob, 52, 28 + bob, "#e8f8ff"); p.line(60, 22 + bob, 56, 28 + bob, "#e8f8ff"); }
    p.rect(52, 6 + bob, 4, 4, "#ff3a3a"); p.set(53, 5 + bob, f % 2 ? "#3a8aff" : "#ff3a3a");
  } },
  // Wave 35. Madame Nine, the Ghost Cat: a translucent spectral cat with nine flickering tails and a veil.
  // Phase two: the veil gone, the face a skull of light, the tails burning blue.
  madamenine: { w: 100, h: 96, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, bob = f % 2, wisp = f * 1.6;
    const SP = rage ? ["#0e1838", "#1a2a6a", "#2a4aa8", "#4a7ae0", "#8ab8ff", "#e0f0ff"] : ["#2a2448", "#3e3870", "#5a52a0", "#7a74c8", "#a8a4e8", "#e0dcff"];
    for (let k = 0; k < 9; k++) {
      const a = -2.6 + k * 0.33;
      for (let i = 0; i < 14; i++) { const r = 18 + i * 2.6, x = 30 + Math.cos(a) * r + Math.sin(i * 0.6 + wisp + k) * 2, y = 66 + Math.sin(a) * r * 0.9; p.disc(x, y, 2.6 - i * 0.15, i > 11 ? (rage ? "#5af0ff" : SP[5]) : SP[2 + (i % 3)]); }
    }
    vol(p, 56, 64 + bob, 22, 24, SP);
    for (let y = 80; y < 94; y += 2) p.hline(40 + ((y / 2 + f) % 3), y, 32 - ((y - 80) / 2) * 3, SP[(y / 2) % 2 ? 2 : 3]); // a fading ghostly hem
    vol(p, 56, 34 + bob, 18, 16, SP);
    p.poly([[40, 26 + bob], [42, 8 + bob], [50, 20 + bob]], SP[3]); p.poly([[62, 20 + bob], [70, 8 + bob], [72, 26 + bob]], SP[3]);
    p.poly([[43, 23 + bob], [44, 13 + bob], [48, 20 + bob]], "#ff9ad8"); p.poly([[64, 20 + bob], [68, 13 + bob], [69, 23 + bob]], "#ff9ad8");
    if (!rage) { p.poly([[38, 30 + bob], [74, 30 + bob], [72, 48 + bob], [40, 48 + bob]], "#1a1438"); for (let x = 40; x < 72; x += 4) p.set(x, 47 + bob, "#e0dcff"); }
    else { p.ellipse(56, 40 + bob, 9, 7, "#e0f0ff"); p.hline(50, 44 + bob, 12, "#0e1838"); for (let x = 51; x < 62; x += 2) p.set(x, 45 + bob, "#0e1838"); }
    for (const ex of [49, 63]) { p.disc(ex, 34 + bob, 3, "#0e0a1c"); p.disc(ex, 34 + bob, 2, t || rage ? "#5af0ff" : "#c8ff6a"); p.set(ex, 33 + bob, "#ffffff"); }
    for (const dy of [0, 3]) { p.line(36, 40 + bob + dy, 26, 38 + bob + dy * 2, SP[5]); p.line(76, 40 + bob + dy, 86, 38 + bob + dy * 2, SP[5]); }
    // A bell collar and spirit flames.
    p.hline(44, 50 + bob, 24, "#c8303a"); p.disc(56, 53 + bob, 3, "#f0c040"); p.set(56, 54 + bob, "#7a5a10");
    for (let i = 0; i < 6; i++) p.disc(18 + i * 14, 8 + ((i + f) % 3) * 3, 1, rage ? "#5af0ff" : "#c8ff6a");
  } },
  // Wave 40. Scrapjaw, the Junkyard Titan: a hulking robot of car parts with a crusher jaw and a buzzsaw arm.
  // Phase two: overheating, the plating blown open, the core exposed and glowing.
  scrapjaw: { w: 112, h: 100, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, s = f % 2 ? 2 : -2, bob = f % 2;
    const RUST = ["#2a1a14", "#4a2a1a", "#6a3e22", "#8a5a30", "#b07a48", "#d8a878"];
    const STEEL = ["#1e2028", "#2e3240", "#444a5a", "#5e6678", "#8a92a6", "#c8d0e0"];
    for (const x of [36 + s, 76 - s]) { p.rect(x - 9, 78, 18, 14, STEEL[2]); p.rect(x - 11, 90, 22, 8, STEEL[1]); p.hline(x - 11, 90, 22, STEEL[4]); }
    vol(p, 56, 58 + bob, 34, 26, RUST, 4);
    for (let x = 30; x < 84; x += 8) p.vline(x, 40 + bob, 34, RUST[1]);
    for (let x = 26; x < 88; x += 6) p.set(x, 46 + bob, STEEL[5]);
    // Core: covered by a grille, exposed and burning in phase two.
    if (rage) { p.disc(56, 60 + bob, 10, "#ff5a1a"); p.disc(56, 60 + bob, 7, "#ffb03a"); p.disc(56, 60 + bob, 3, "#fff0a0"); for (let i = 0; i < 5; i++) p.line(46 + i * 5, 50 + bob, 44 + i * 6, 46 + bob, STEEL[4]); }
    else { p.rect(46, 52 + bob, 20, 16, STEEL[1]); for (let y = 54; y < 68; y += 3) p.hline(47, y + bob, 18, STEEL[3]); p.disc(56, 60 + bob, 2, t ? "#fff0a0" : "#ff5a1a"); }
    // Buzzsaw arm and claw arm.
    vol(p, 14, 58 + bob, 10, 14, STEEL);
    const saw = f * 0.8;
    p.disc(10, 78 + bob, 12, STEEL[3]); p.disc(10, 78 + bob, 9, STEEL[4]); p.disc(10, 78 + bob, 3, STEEL[1]);
    for (let i = 0; i < 10; i++) { const a = saw + (i / 10) * Math.PI * 2; p.set(10 + Math.round(Math.cos(a) * 13), 78 + bob + Math.round(Math.sin(a) * 13), STEEL[5]); }
    vol(p, 98, 58 + bob, 10, 14, STEEL);
    p.poly([[94, 70 + bob], [106, 70 + bob], [110, 84 + bob], [100, 80 + bob], [96, 86 + bob]], STEEL[2]);
    // Head: a car grille jaw with headlight eyes and an exhaust pipe.
    vol(p, 56, 22 + bob, 22, 14, STEEL);
    p.rect(38, 28 + bob, 36, 10, STEEL[1]); for (let x = 40; x < 74; x += 4) p.vline(x, 29 + bob, 8, STEEL[4]);
    for (let x = 40; x < 74; x += 5) p.poly([[x, 38 + bob], [x + 2, 43 + bob], [x + 4, 38 + bob]], "#e8e0d0");
    for (const ex of [46, 66]) { p.disc(ex, 19 + bob, 4, STEEL[0]); p.disc(ex, 19 + bob, 3, t || rage ? "#ff3a3a" : "#ffe08a"); p.set(ex - 1, 18 + bob, "#ffffff"); }
    p.rect(74, 4 + bob, 6, 14, STEEL[2]); p.hline(74, 4 + bob, 6, STEEL[5]);
    if (t || rage) for (let i = 0; i < 4; i++) p.disc(77 + (i % 2) * 2, 1 - i * 2 + bob, 2, rage ? "#ff7a3a" : "#6a6a7a");
  } },
  // Wave 45. Mother Moth, the Lamp Eater: a giant moth with eye-spotted wings, a fur ruff and a lamp-glow belly.
  // Phase two: the wing eyes open and glow, dust pours off the wings.
  mothmother: { w: 120, h: 92, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, flap = [0, -5, -8, -4][f], bob = f % 2;
    const W = ["#2a2018", "#4a3a26", "#6a5434", "#8a7048", "#b09468", "#d8c098"];
    for (const side of [-1, 1]) {
      const cx = 60 + side * 30;
      vol(p, cx, 34 + flap, 26, 20 + flap / 2, W, 3);
      vol(p, 60 + side * 22, 60 - flap / 2, 18, 14, W, 3);
      p.disc(cx + side * 4, 34 + flap, 8, rage ? "#ffd25c" : "#3a2a18"); p.disc(cx + side * 4, 34 + flap, 5, rage ? "#ff5a1a" : "#c8a060"); p.disc(cx + side * 4, 34 + flap, 2, rage ? "#fff0a0" : "#16121f");
      for (let i = 0; i < 4; i++) p.line(60 + side * 6, 40, cx + side * (8 + i * 5), 18 + flap + i * 8, W[1]);
    }
    vol(p, 60, 52 + bob, 10, 26, ["#3a2a1a", "#5a4428", "#8a6a3a", "#c8a060", "#f0d8a0", "#fff0c8"]);
    for (let y = 58; y < 76; y += 4) p.hline(52, y + bob, 17, "#3a2a1a");
    p.disc(60, 66 + bob, 5, t || rage ? "#fff0a0" : "#ffd25c"); // the lamp glow in its belly
    for (let x = 48; x < 73; x += 2) p.disc(x, 30 + bob, 3, "#f0e8d8"); // fur ruff
    vol(p, 60, 22 + bob, 10, 9, W);
    for (const ex of [55, 65]) { p.disc(ex, 21 + bob, 4, "#16121f"); p.disc(ex, 21 + bob, 2, t || rage ? "#ff7a3a" : "#ffd25c"); p.set(ex - 1, 20 + bob, "#ffffff"); }
    p.line(56, 14 + bob, 46, 2 + bob, W[1]); p.line(64, 14 + bob, 74, 2 + bob, W[1]);
    for (let i = 0; i < 4; i++) { p.set(46 - i, 2 + bob + i, W[4]); p.set(74 + i, 2 + bob + i, W[4]); }
    if (t || rage) for (let i = 0; i < 12; i++) p.set(8 + i * 9, 80 + (i % 3) * 3 - bob, rage ? "#ffd25c" : "#d8c098");
  } },
  // Wave 50. The Landlord, Owner of the City: a vast pig in a white suit on a throne of rent books,
  // a gold chain, a cane and a ring of keys. Phase two: the jacket off, the cane a red-hot wrecking rod.
  landlord: { w: 116, h: 104, frames: 4, paint: (p, f, t, v = 0) => {
    const rage = v > 0, s = f % 2 ? 2 : -2, bob = f % 2;
    const PIG = ["#6a2a3a", "#8a3a4a", "#b05a6a", "#d07a88", "#e8a0aa", "#ffd0d4"];
    const SUIT = rage ? ["#3a1018", "#5a1a24", "#7a2430", "#9a3040", "#c04a5a", "#e87080"] : ["#8a8478", "#a8a294", "#c8c2b2", "#e0dccc", "#f0ecdc", "#ffffff"];
    // The rent books he stands on.
    for (let i = 0; i < 4; i++) { p.rect(24 + i * 3, 90 - i * 0, 68 - i * 6, 6, ["#5a2a1a", "#2a3a6a", "#3a5a2a", "#6a2a4a"][i]); p.hline(24 + i * 3, 90, 68 - i * 6, "#f0e8d0"); }
    for (const x of [44 + s, 72 - s]) { vol(p, x, 82, 9, 8, SUIT); p.rect(x - 7, 86, 14, 4, "#16121f"); }
    vol(p, 58, 60 + bob, 34, 28, SUIT);
    vol(p, 58, 64 + bob, 20, 18, PIG); // the belly
    p.poly([[46, 36 + bob], [70, 36 + bob], [64, 54 + bob], [52, 54 + bob]], "#f8f4ec"); p.poly([[56, 38 + bob], [60, 38 + bob], [62, 54 + bob], [58, 58 + bob], [54, 54 + bob]], rage ? "#16121f" : "#c8303a");
    for (let i = 0; i < 11; i++) p.disc(44 + i * 2.8, 46 + bob + Math.round(Math.sin(i / 10 * Math.PI) * 8), 1.5, "#f0c040");
    // Arms: cane in the right, keys in the left.
    vol(p, 22, 62 + bob, 10, 16, SUIT); vol(p, 94, 62 + bob, 10, 16, SUIT);
    p.disc(18, 76 + bob, 5, PIG[3]); p.disc(98, 76 + bob, 5, PIG[3]);
    p.line(100, 96, 106, 34 + bob, rage ? "#ff3a1a" : "#2a1a14", 3); p.disc(106, 32 + bob, 4, rage ? "#ffb03a" : "#f0c040");
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + f * 0.4; p.line(16, 82 + bob, 16 + Math.round(Math.cos(a) * 6), 88 + bob + Math.round(Math.sin(a) * 3), "#d8c070"); }
    // Head: big jowls, snout, tiny eyes, a top hat.
    vol(p, 58, 26 + bob, 22, 18, PIG);
    vol(p, 58, 32 + bob, 9, 7, PIG); p.disc(55, 32 + bob, 2, PIG[0]); p.disc(61, 32 + bob, 2, PIG[0]);
    for (const ex of [48, 68]) { p.disc(ex, 22 + bob, 2, "#16121f"); p.set(ex, 22 + bob, t || rage ? "#ff3a3a" : "#f0e8d8"); }
    p.poly([[36, 18 + bob], [42, 4 + bob], [48, 16 + bob]], PIG[2]); p.poly([[68, 16 + bob], [74, 4 + bob], [80, 18 + bob]], PIG[2]);
    p.rect(44, 0 + bob, 28, 4, "#14131c"); p.rect(48, -10 + bob, 20, 11, "#1e1d26"); p.hline(48, -2 + bob, 20, rage ? "#ff3a1a" : "#f0c040");
    p.hline(62, 38 + bob, 12, "#7a4a2a"); p.set(74, 38 + bob, "#ff9a4a");
    if (t || rage) for (let i = 0; i < 8; i++) p.set(12 + i * 13, 8 + (i % 2) * 5, rage ? "#ff3a1a" : "#ffd25c");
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

export function foeSprite(kind: EnemyKind, elite = false, v = 0): FoeSprite {
  const key = `${kind}:${elite}:${v}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const spec = SPECS[kind];
  const pad = 2;
  const make = (f: number, tell: boolean) => {
    const p = new Pix(spec.w + pad * 2, spec.h + pad * 2 + 8);
    p.ox = pad;
    p.oy = pad + 8;
    spec.paint(p, f, tell, v);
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
