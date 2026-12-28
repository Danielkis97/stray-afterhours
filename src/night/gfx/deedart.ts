// Pictures for the night's work (rules in game/deeds, words in data/deeds): the clock that is stuck, the weight and the
// clock it fell out of, the minute that ran away, the scales, five small bells, four dead lamps. And the small pictures of
// the eight boons, which float over the work that pays them, so that one knows what it is for before one goes there.
import { BOONS, BOON_IDS, type BoonId, type DeedId } from "../data/deeds";
import { HOUR, LAMPS, MINUTE, ROUND, SCALES, type Deeds, type Work } from "../game/deeds";
import type { Run } from "../game/run";
import type { GpuLight } from "./gpu";
import type { Renderer } from "./renderer";
import type { Pix } from "./pixel";
import { pixArc, pixLine, pixOval, pixPoly } from "./pixline";
import { ctxText, textWidth } from "./font";
import { art, once, type Art } from "./questart";
import { pen, surface } from "./surface";

type Ctx = CanvasRenderingContext2D; type Num = (n: number) => number; type On = (x: number, y: number, m: number) => boolean; type Push = (y: number, draw: () => void) => void;
const INK = "#120e1c", BR = "#c8943a", BL = "#ffdc7a", BD = "#8a5a24";
const put = (c: Ctx, X: Num, Y: Num, a: Art, x: number, y: number) => c.drawImage(a.img, X(x) - a.ax, Y(y) - a.ay);

// ---------------------------------------------------------------- the boons
const BOON_ART: Record<BoonId, (p: Pix) => void> = {
  stroke: (p) => { p.poly([[9, 3], [13, 3], [15, 8], [17, 14], [5, 14], [7, 8]], BR); p.rect(9, 1, 4, 2, BD); p.poly([[9, 4], [11, 4], [9, 13], [6, 13], [8, 8]], BL); p.rect(4, 14, 14, 2, BD); p.hline(4, 14, 14, BL); p.disc(11, 18, 1.6, BD); p.line(1, 6, 3, 4, "#fff2c0"); p.line(1, 11, 2, 9, "#fff2c0"); p.line(20, 6, 18, 4, "#fff2c0"); p.line(20, 11, 19, 9, "#fff2c0"); },
  lead: (p) => { p.rect(6, 6, 10, 10, "#8a7a80"); p.rect(6, 6, 3, 10, "#d8c8c8"); p.rect(14, 6, 2, 10, "#544850"); p.ellipse(11, 6, 5, 1.6, "#e8dcd8"); p.rect(10, 1, 2, 4, "#a89aa0"); p.line(1, 19, 5, 17, "#ffd890"); p.line(20, 19, 16, 17, "#ffd890"); p.hline(4, 18, 14, "#ffd890"); p.vline(3, 8, 4, "#a89aa0"); p.vline(18, 8, 4, "#a89aa0"); },
  lamp: (p) => { p.rect(7, 5, 8, 9, "#ffcf5a"); p.rect(9, 7, 4, 5, "#fff6d0"); p.poly([[11, 1], [16, 5], [6, 5]], "#4a5470"); p.rect(6, 14, 10, 2, "#4a5470"); p.rect(10, 16, 2, 4, "#6a7490"); p.set(3, 8, BL); p.set(2, 11, BL); p.set(18, 8, BL); p.set(19, 11, BL); p.set(4, 4, BL); p.set(17, 4, BL); },
  still: (p) => { p.disc(11, 11, 8, "#3a6a9a"); p.disc(11, 11, 6.4, "#e8f4ff"); p.vline(11, 6, 6, INK); p.hline(11, 11, 4, INK); p.rect(9, 1, 4, 2, "#6aa0d0"); p.rect(4, 9, 2, 5, "#8ad8ff"); p.rect(16, 9, 2, 5, "#8ad8ff"); },
  late: (p) => { p.poly([[5, 12], [9, 12], [10, 9], [14, 11], [19, 14], [19, 17], [5, 17]], "#4ab06a"); p.hline(5, 17, 14, "#f0ffe8"); p.poly([[9, 12], [10, 9], [12, 10], [11, 13]], "#b8f0c0"); p.hline(1, 11, 3, "#b8f0c0"); p.hline(0, 14, 4, "#7ee08a"); p.hline(2, 17, 2, "#b8f0c0"); p.set(14, 12, "#ffffff"); p.set(16, 13, "#ffffff"); p.poly([[8, 9], [3, 6], [9, 6]], "#ffffff"); },
  door: (p) => { p.rect(5, 2, 12, 17, "#3a2a52"); p.rect(7, 4, 8, 15, "#efe0ff"); p.poly([[7, 4], [12, 6], [12, 20], [7, 19]], "#9a6ae0"); p.set(10, 12, BL); p.hline(15, 11, 5, "#c08aff"); p.line(17, 9, 19, 11, "#c08aff"); p.line(17, 13, 19, 11, "#c08aff"); },
  boards: (p) => { p.line(3, 16, 14, 5, "#a86a38", 4); p.line(3, 14, 13, 4, "#e0a868", 1); p.line(12, 17, 19, 9, "#8a5028", 3); p.line(12, 16, 18, 9, "#d09050", 1); p.set(6, 13, INK); p.set(11, 8, INK); p.line(16, 2, 18, 4, "#fff2c0"); p.set(20, 5, "#fff2c0"); p.set(2, 8, "#fff2c0"); },
  change: (p) => { p.disc(8, 13, 5.4, BR); p.disc(8, 13, 3.8, BL); p.rect(7, 10, 2, 6, BD); p.disc(16, 6, 3.6, BR); p.disc(16, 6, 2.2, BL); p.line(9, 5, 12, 5, "#fff2c0"); p.line(10, 8, 12, 7, "#fff2c0"); p.line(14, 14, 17, 12, "#fff2c0"); },
};
export const boonArt = (b: BoonId): Art => art(`boon${b}`, 22, 21, BOON_ART[b], 11, 10);
export const boonPic = (b: BoonId): string => once(`boonurl${b}`, () => boonArt(b).img.toDataURL());
/** The picture on a small dark plate with an edge in its own colour. */
export const boonTag = (b: BoonId): HTMLCanvasElement => once(`boontag${b}`, () => {
  const s = surface(30, 29), c = pen(s), col = BOONS[b].color; c.fillStyle = INK; c.fillRect(2, 0, 26, 29); c.fillRect(0, 2, 30, 25); c.fillRect(1, 1, 28, 27); c.fillStyle = col; c.fillRect(3, 1, 24, 1); c.fillRect(3, 27, 24, 1); c.fillRect(1, 3, 1, 23); c.fillRect(28, 3, 1, 23); c.fillRect(2, 2, 1, 1); c.fillRect(27, 2, 1, 1); c.fillRect(2, 26, 1, 1); c.fillRect(27, 26, 1, 1);
  c.fillStyle = "#221c34"; c.fillRect(3, 3, 24, 23); c.drawImage(boonArt(b).img, 4, 4); return s;
});

// ---------------------------------------------------------------- small signs for the list, the tips and the maps
const PAL: Record<string, string> = { o: "#0b0a16", g: "#ffd25c", G: "#fff0b0", b: BD, w: "#e8ecf8", s: "#8a94ac", y: BR };
const SIGN: Record<DeedId, string[]> = {
  hour: ["...ooooo...", "..owwwwwo..", ".owwwowwwo.", ".owwwowwwo.", ".owwwooowo.", ".owwwwwwwo.", "..owwwwwo..", "...ooooo...", "....oso....", "....oso....", "...ooooo..."],
  weight: ["....ooo....", "....oso....", "....ooo....", "..ooooooo..", "..oGgyybo..", "..oGgyybo..", "..oGgyybo..", "..oGgyybo..", "..oGgyybo..", "..ooooooo..", "..........."],
  minute: ["...........", "..oo...ooo.", ".ogo..oGggo", "..oooogggoo", ".oogGgggyo.", "ogggggggyyo", "ogogggggyyo", ".oogggggyo.", "..oboobobo.", "...o..o.o..", "..........."],
  scales: ["....ooo....", ".ooooGoooo.", "ogggggggggo", "o.o.ogo.o.o", ".ooo.g.ooo.", "o.o.ogo.o.o", "owwwogowwwo", ".ooo.g.ooo.", "...oogoo...", "...ogggo...", "...ooooo..."],
  round: [".....o.....", "....oyo....", "...oGgyo...", "...oGgyo...", "..oGgggyo..", "..oGgggyo..", ".oGggggyyo.", ".oooooooooo", ".....g.....", "....ogo....", ".....o....."],
  lamps: ["....ooo....", "...osssso..", "..ooooooo..", "..oGGGggo..", "..oGwGggo..", "..oGGgggo..", "..ooooooo..", "....oso....", "....oso....", "....oso....", "...ooooo..."],
};
const TICK = ["......oo", ".....oGo", "oo..oGo.", "oGooGo..", ".oGGo...", "..oo...."];
export type DeedState = "far" | "near" | "done";
export const deedSign = (id: DeedId, state: DeedState): HTMLCanvasElement => once(`deedsign${id}${state}`, () => {
  const s = surface(11, 11), c = pen(s); SIGN[id].forEach((l, y) => [...l].forEach((ch, x) => { const q = PAL[ch]; if (!q) return; c.fillStyle = state === "far" ? (ch === "o" ? "#4d5274" : "#23263c") : state === "done" ? (ch === "o" ? q : "#4a4e64") : q; c.fillRect(x, y, 1, 1); }));
  if (state === "done") TICK.forEach((l, y) => [...l].forEach((ch, x) => { if (ch !== ".") { c.fillStyle = ch === "o" ? PAL.o : BL; c.fillRect(x + 3, y + 5, 1, 1); } })); return s;
});
export const deedPic = (id: DeedId, state: DeedState): string => once(`deedurl${id}${state}`, () => deedSign(id, state).toDataURL());

// ---------------------------------------------------------------- things in the street
const clock = (): Art => art("d_clock", 40, 92, (p) => {
  p.rect(17, 34, 6, 50, "#3a4a5a"); p.vline(18, 34, 50, "#7a92a8"); p.vline(22, 34, 50, "#26323e"); p.rect(13, 82, 14, 6, "#3a4a5a"); p.hline(13, 82, 14, "#7a92a8"); p.rect(15, 78, 10, 4, "#4a5c6e"); p.rect(15, 46, 10, 3, "#5a7084"); p.rect(15, 62, 10, 2, "#5a7084");
  p.disc(20, 19, 16, "#4a5c6e"); p.disc(20, 19, 14.4, "#2a3642"); p.disc(20, 19, 13, "#f0e6c8"); p.disc(21, 20, 11.6, "#fff6dc"); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.rect(Math.round(19.5 + Math.sin(a) * 10.5), Math.round(18.5 - Math.cos(a) * 10.5), i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#5a4a3a"); }
  p.poly([[20, 0], [26, 4], [14, 4]], "#c8943a"); p.rect(19, 0, 2, 2, BL);
}, 20, 86);
const weight = (): Art => art("d_weight", 20, 34, (p) => { p.rect(8, 0, 4, 2, "#8a94ac"); p.rect(7, 2, 2, 6, "#8a94ac"); p.rect(11, 2, 2, 6, "#6a7490"); p.rect(8, 7, 4, 3, "#6a7490"); p.rect(3, 10, 14, 20, BR); p.rect(4, 10, 3, 20, BL); p.rect(14, 10, 3, 20, BD); p.ellipse(10, 10, 6.6, 2.4, "#ffe8a8"); p.ellipse(10, 30, 6.6, 1.8, BD); p.hline(3, 15, 14, BD); p.hline(3, 25, 14, BD); }, 10, 31);
const tall = (hung: boolean): Art => art(`d_tall${hung}`, 40, 84, (p) => {
  p.rect(6, 6, 28, 74, "#5a3226"); p.rect(6, 6, 3, 74, "#8a5238"); p.rect(31, 6, 3, 74, "#3a1e18"); p.poly([[20, 0], [36, 7], [4, 7]], "#7a4430"); p.hline(6, 6, 28, "#b87a50"); p.disc(20, 19, 10, "#c8943a"); p.disc(20, 19, 8.4, "#fff2d0"); p.rect(4, 76, 32, 6, "#4a281e"); p.hline(4, 76, 32, "#8a5238");
  p.rect(11, 33, 18, 40, "#1c1018"); p.rect(11, 33, 18, 1, "#0c0810"); p.vline(20, 34, hung ? 14 : 22, "#c8943a"); if (hung) { p.rect(16, 48, 9, 16, BR); p.rect(17, 48, 2, 16, BL); } else { p.rect(18, 56, 5, 2, "#8a94ac"); p.poly([[29, 33], [36, 36], [36, 76], [29, 73]], "#6a3c2c"); p.set(34, 56, BL); }
}, 20, 80);
const mouse = (f: number, tired: boolean): Art => art(`d_mouse${f}${tired}`, 28, 22, (p) => {
  const y = tired ? 1 : f; p.ellipse(13, 12 + y, 8, 5.4, BR); p.ellipse(12, 10 + y, 6, 3, BL); p.disc(21, 11 + y, 3.8, BR); p.set(22, 10 + y, INK); p.set(24, 12 + y, "#ff8a9a"); p.disc(18, 7 + y, 2.4, BR); p.set(18, 7 + y, "#ffb0a0"); p.line(5, 13 + y, 0, 9 + y, BD);
  p.rect(12, 4 + y, 2, 4, "#8a94ac"); if (f) { p.disc(10, 3 + y, 1.8, "#c8d0e0"); p.disc(16, 3 + y, 1.8, "#c8d0e0"); } else { p.rect(11, 0 + y, 4, 5, "#c8d0e0"); p.set(12, 2 + y, INK); }
  if (tired) { p.rect(8, 18, 3, 1, BD); p.rect(16, 18, 3, 1, BD); } else if (f) { p.line(8, 16, 5, 19, BD); p.line(17, 16, 21, 19, BD); } else { p.line(9, 16, 11, 19, BD); p.line(17, 16, 15, 19, BD); }
}, 14, 19);
const beam = (): Art => art("d_scales", 24, 78, (p) => { p.rect(10, 8, 5, 62, "#7a6a4a"); p.vline(10, 8, 62, "#c8b070"); p.rect(5, 68, 15, 5, "#7a6a4a"); p.hline(5, 68, 15, "#c8b070"); p.disc(12, 7, 5, BR); p.disc(11, 6, 2.6, BL); p.rect(8, 40, 9, 3, BR); }, 12, 72);
const bell = (lit: boolean): Art => art(`d_bell${lit}`, 24, 48, (p) => { p.rect(10, 22, 4, 22, "#5a4436"); p.vline(10, 22, 22, "#8a6a50"); p.rect(7, 42, 10, 4, "#4a4458"); p.hline(7, 42, 10, "#7a7490"); p.poly([[12, 0], [22, 7], [2, 7]], "#6a3c4a"); p.hline(3, 7, 19, "#a8627a"); p.rect(3, 8, 2, 14, "#5a4436"); p.rect(19, 8, 2, 14, "#5a4436"); p.rect(3, 21, 18, 2, "#6a5040"); if (lit) p.rect(6, 9, 12, 11, "#3a2a1c"); }, 12, 44);
const clapper = (lit: boolean): Art => art(`d_ding${lit}`, 13, 13, (p) => { p.poly([[5, 1], [8, 1], [10, 6], [11, 9], [2, 9], [3, 6]], lit ? "#ffd25c" : "#8a7a5a"); p.poly([[5, 2], [6, 2], [5, 8], [3, 8]], lit ? "#fff6c8" : "#b8a47a"); p.disc(6, 11, 1.2, lit ? BD : "#5a4c38"); }, 6, 1);
const lantern = (lit: boolean): Art => art(`d_lantern${lit}`, 22, 62, (p) => {
  p.rect(9, 24, 4, 32, "#3a3448"); p.vline(9, 24, 32, "#6a6080"); p.rect(6, 54, 10, 5, "#3a3448"); p.hline(6, 54, 10, "#6a6080"); p.rect(7, 34, 8, 2, "#4a4458"); p.poly([[11, 0], [18, 6], [4, 6]], "#4a4458"); p.hline(4, 6, 15, "#7a7098"); p.poly([[5, 7], [18, 7], [16, 22], [7, 22]], lit ? "#ffc85a" : "#2a3444"); if (lit) { p.poly([[8, 9], [14, 9], [13, 20], [9, 20]], "#fff0b8"); p.rect(10, 13, 3, 6, "#ffffff"); } else { p.line(7, 9, 9, 19, "#4a5a70"); p.set(14, 12, "#5a6c84"); } p.rect(6, 22, 11, 2, "#4a4458"); p.vline(5, 7, 15, "#3a3448"); p.vline(17, 7, 15, "#3a3448");
}, 11, 57);

// ---------------------------------------------------------------- drawing
const fade = (o: Work) => (o.done ? Math.max(0, 1 - Math.max(0, o.deed.hot - 2.5)) : 1);
/** Rings on the ground: where to stand and how far it is. */
export function deedGround(c: Ctx, X: Num, Y: Num, d: Deeds, run: Run, t: number, on: On) {
  const wait = d.held(run);
  for (const o of d.list) {
    const q = o.deed, col = BOONS[q.pays[0]].color; if (o.done || !on(o.x, o.y, 260)) continue;
    const ring = (x: number, y: number, rx: number, ry: number, k: number, tint: string, dash = true) => { c.globalAlpha = wait ? 0.35 : 0.85; pixArc(c, X(x), Y(y), rx, ry, 1, tint, 0, Math.PI * 2, dash ? [5, 4] : undefined, wait ? 0 : t * 5); c.globalAlpha = 1; if (k > 0) pixArc(c, X(x), Y(y), rx, ry, 3, "#fff6d8", -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, k)); };
    if (q.id === "hour") { c.globalAlpha = 0.1; pixOval(c, X(o.x), Y(o.y), HOUR.r, Math.round(HOUR.r / 1.5), col); c.globalAlpha = 1; ring(o.x, o.y, HOUR.r, Math.round(HOUR.r / 1.5), q.k, col); }
    if (q.id === "scales") q.spots.forEach((s, i) => { const b = BOONS[q.pays[i]].color; c.globalAlpha = 0.16; pixOval(c, X(s.x), Y(s.y), SCALES.r, Math.round(SCALES.r / 1.4), b); c.globalAlpha = 1; ring(s.x, s.y, SCALES.r, Math.round(SCALES.r / 1.4), s.k, b, false); });
    if (q.id === "lamps") for (const s of q.spots) if (!s.on) ring(s.x, s.y, 17, 11, s.k, col);
    if (q.id === "round") for (const s of q.spots) if (!s.on) ring(s.x, s.y, 15, 9, 0, col);
    if (q.id === "weight") { if (!q.held) ring(o.x, o.y, 15, 9, 0, col); else ring(q.spots[0].x, q.spots[0].y + 6, 24, 14, 0, col); }
    if (q.id === "minute" && q.state !== 1) ring(o.x, o.y, 14, 8, 0, q.state === 2 ? "#ffffff" : col);
  }
}
const shade = (c: Ctx, X: Num, Y: Num, x: number, y: number, w: number) => { c.fillStyle = "#0a081488"; c.fillRect(X(x) - w, Y(y) - 1, w * 2, 3); c.fillRect(X(x) - w + 2, Y(y) - 2, w * 2 - 4, 5); };
export function deedObjects(list: Push, c: Ctx, X: Num, Y: Num, d: Deeds, run: Run, t: number, on: On) {
  for (const o of d.list) {
    const q = o.deed;
    if (q.id === "hour" && on(o.x, o.y, 100)) list(o.y, () => { shade(c, X, Y, o.x, o.y, 11); put(c, X, Y, clock(), o.x, o.y); const cx = X(o.x), cy = Y(o.y) - 67, min = (q.t / HOUR.time) * Math.PI * 2 + (o.done ? q.hot * 0.6 : 0), shake = !o.done && !q.held && Math.sin(t * 9) > 0.94 ? 0.08 : 0; pixLine(c, cx, cy, cx + Math.sin(min / 12) * 6, cy - Math.cos(min / 12) * 6, 2, "#2a1c20"); pixLine(c, cx, cy, cx + Math.sin(min + shake) * 10, cy - Math.cos(min + shake) * 10, 1, "#c83a3a"); c.fillStyle = INK; c.fillRect(cx - 1, cy - 1, 2, 2); });
    if (q.id === "weight") {
      const s = q.spots[0]; if (on(s.x, s.y, 100)) list(s.y, () => { shade(c, X, Y, s.x, s.y, 16); put(c, X, Y, tall(s.on), s.x, s.y); const cx = X(s.x), cy = Y(s.y) - 61, a = s.on ? q.hot * 0.9 : -0.5; pixLine(c, cx, cy, cx + Math.sin(a) * 6, cy - Math.cos(a) * 6, 1, "#2a1c20"); pixLine(c, cx, cy, cx, cy - 4, 1, "#2a1c20"); });
      if (!o.done && !q.held && on(o.x, o.y, 60)) list(o.y, () => { shade(c, X, Y, o.x, o.y, 9); put(c, X, Y, weight(), o.x, o.y); });
      if (q.held) list(run.py + 1, () => put(c, X, Y, weight(), run.px, run.py - 44 + Math.round(Math.sin(t * 9))));
    }
    if (q.id === "minute" && fade(o) > 0 && on(o.x, o.y, 40)) list(o.y, () => { const f = q.state === 1 ? Math.floor(t * 12) % 2 : 0, a = mouse(f, q.state === 2), flip = q.dx < 0; shade(c, X, Y, o.x, o.y, 8); c.globalAlpha = fade(o); const hop = o.done ? Math.round(q.hot * 30) : 0; if (flip) { c.save(); c.translate(X(o.x), Y(o.y) - a.ay - hop); c.scale(-1, 1); c.drawImage(a.img, -a.ax, 0); c.restore(); } else c.drawImage(a.img, X(o.x) - a.ax, Y(o.y) - a.ay - hop); c.globalAlpha = 1; });
    if (q.id === "scales" && on(o.x, o.y, 110)) list(o.y, () => {
      const lean = o.done ? (q.n ? 1 : -1) * Math.min(1, q.hot * 2) : q.spots[1].k - q.spots[0].k, dip = Math.round(lean * 7); shade(c, X, Y, o.x, o.y, 9); put(c, X, Y, beam(), o.x, o.y);
      const cy = Y(o.y) - 64; pixLine(c, X(o.x) - SCALES.side, cy - dip, X(o.x) + SCALES.side, cy + dip, 4, INK); pixLine(c, X(o.x) - SCALES.side, cy - dip, X(o.x) + SCALES.side, cy + dip, 2, BR);
      for (const i of [0, 1]) { const x = X(o.x) + (i ? 1 : -1) * SCALES.side, y = cy + (i ? dip : -dip), p = y + 40; pixLine(c, x, y, x - 13, p, 1, "#a89a70"); pixLine(c, x, y, x + 13, p, 1, "#a89a70"); pixOval(c, x, p, 15, 5, INK); pixOval(c, x, p - 1, 14, 4, BR); pixOval(c, x, p - 2, 11, 2, BL); }
    });
    if (q.id === "round") for (const s of q.spots) if (on(s.x, s.y, 60)) list(s.y, () => { shade(c, X, Y, s.x, s.y, 7); const lit = s.on || o.done; put(c, X, Y, bell(lit), s.x, s.y); const a = clapper(lit), sw = s.k > 0 ? Math.round(Math.sin(s.k * 26) * 3 * s.k) : 0; c.drawImage(a.img, X(s.x) - a.ax + sw, Y(s.y) - 36); });
    if (q.id === "lamps") for (const s of q.spots) if (on(s.x, s.y, 80)) list(s.y, () => { shade(c, X, Y, s.x, s.y, 7); const flick = !s.on && s.k > 0 && Math.sin(t * 40 * s.k) > 0.2; put(c, X, Y, lantern(s.on || flick), s.x, s.y); });
  }
}
export function deedLights(l: GpuLight[], d: Deeds, t: number, on: On) {
  for (const o of d.list) {
    const q = o.deed, col = BOONS[q.took ?? q.pays[0]].color; if (q.id === "lamps") { for (const s of q.spots) if (on(s.x, s.y, 130)) l.push({ x: s.x, y: s.y - 40, r: s.on ? 118 : 34 + s.k * 50, color: s.on ? "#ffc870" : "#8aa0d0", a: s.on ? 1 : 0.6 }); continue; }
    if (q.id === "round") { for (const s of q.spots) if (on(s.x, s.y, 90)) l.push({ x: s.x, y: s.y - 24, r: s.on || o.done ? 74 : 40, color: "#ffd890", a: s.on || o.done ? 1 : 0.6 }); continue; }
    if (q.id === "weight") { const s = q.spots[0]; if (on(s.x, s.y, 120)) l.push({ x: s.x, y: s.y - 44, r: s.on ? 100 : 70, color: "#ffdca0", a: 0.9 }); if (o.done) continue; }
    if (q.id === "minute" && fade(o) <= 0) continue;
    if (on(o.x, o.y, 120)) l.push({ x: o.x, y: o.y - (q.id === "hour" ? 62 : 20), r: q.id === "minute" ? 58 : 96 + Math.sin(t * 2) * 4, color: q.id === "minute" ? "#ffd890" : col, a: 0.85 });
  }
}
const inked = (c: Ctx, s: string, x: number, y: number, col: string) => { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctxText(c, s, x + i, y + j, INK); ctxText(c, s, x, y, col); };
/** Over the night: what each of them pays, how many seconds the bells have left, how often it was caught. */
export function deedWords(c: Ctx, X: Num, Y: Num, d: Deeds, run: Run, t: number, on: On) {
  const wait = d.held(run);
  for (const o of d.list) {
    const q = o.deed; if (o.done || !on(o.x, o.y, 150)) continue; const near = !wait && Math.hypot(run.px - o.x, run.py - o.y) < 190, bob = Math.round(Math.sin(t * 2.2 + o.x) * 2);
    const tag = (b: BoonId, x: number, y: number, word = true) => { const s = boonTag(b); c.globalAlpha = wait ? 0.4 : 1; c.drawImage(s, X(x) - 15, Y(y) - 29 + bob); if (near && word) { const w = BOONS[b].short; inked(c, w, X(x) - (textWidth(w) >> 1), Y(y) - 38 + bob, BOONS[b].color); } c.globalAlpha = 1; };
    if (q.id === "scales") q.spots.forEach((s, i) => { const b = q.pays[i]; tag(b, s.x, s.y - 30, false); if (near) { const w = BOONS[b].short, x = i ? X(s.x) - 12 : X(s.x) + 13 - textWidth(w); inked(c, w, x, Y(s.y) - 78 + bob, BOONS[b].color); } });
    else if (q.id === "weight" && q.held) tag(q.pays[0], q.spots[0].x, q.spots[0].y - 86, false); else tag(q.pays[0], o.x, o.y - (q.id === "hour" ? 92 : q.id === "minute" ? 24 : q.id === "weight" ? 36 : 14));
    if (q.id === "round" && q.n) for (let i = 0; i < ROUND.time; i++) { const g = (i / ROUND.time) * Math.PI * 2 - Math.PI / 2, lit = i < Math.ceil(q.t); c.fillStyle = INK; c.fillRect(X(run.px + Math.cos(g) * 27) - 2, Y(run.py - 1 + Math.sin(g) * 14) - 2, 4, 4); c.fillStyle = lit ? (q.t < 4 && Math.sin(t * 16) > 0 ? "#ffffff" : BL) : "#3a3450"; c.fillRect(X(run.px + Math.cos(g) * 27) - 1, Y(run.py - 1 + Math.sin(g) * 14) - 1, 2, 2); }
    if (q.id === "minute" && (q.n || near)) for (let i = 0; i < MINUTE.times; i++) { const x = X(o.x) - 9 + i * 7, y = Y(o.y) - 24; c.fillStyle = INK; c.fillRect(x - 1, y - 1, 6, 6); c.fillStyle = i < q.n ? BL : "#4a4460"; c.fillRect(x, y, 4, 4); }
    if (q.id === "lamps" && near) for (let i = 0; i < LAMPS.n; i++) { const x = X(o.x) - 13 + i * 7, y = Y(o.y) - 8 + bob; c.fillStyle = INK; c.fillRect(x - 1, y - 1, 6, 6); c.fillStyle = q.spots[i].on ? BL : "#4a4460"; c.fillRect(x, y, 4, 4); }
  }
}

// ---------------------------------------------------------------- the way there
/** The piece of work that is closest and still open, and where one has to go for it. */
export function nextDeed(run: Run): { o: Work; x: number; y: number; d: number } | null {
  let best: { o: Work; x: number; y: number; d: number } | null = null; if (!run.deeds) return null;
  for (const o of run.deeds.list) { if (o.done) continue; if (o.deed.held && o.deed.id === "weight") { const s = o.deed.spots[0]; return { o, x: s.x, y: s.y, d: Math.hypot(s.x - run.px, s.y - run.py) }; } const d = Math.hypot(o.x - run.px, o.y - run.py); if (!best || d < best.d) best = { o, x: o.x, y: o.y, d }; }
  return best;
}
/** At the edge of the picture: an arrow with the boon in it to the nearest work. Not while a keeper is about. */
export function deedPointer(c: Ctx, r: Renderer, run: Run, t: number) {
  if (!run.deeds || run.indoors || run.time < 6 || run.deeds.held(run)) return; const n = nextDeed(run); if (!n || r.onScreen(n.x, n.y - 30, -8)) return;
  const cx = r.w / 2, cy = r.h / 2, a = Math.atan2(n.y - 30 - (r.oy + cy), n.x - (r.ox + cx)), x = Math.round(cx + Math.cos(a) * r.w * 0.3), y = Math.round(cy + Math.sin(a) * r.h * (a > 0 ? 0.24 : 0.28)), b = n.o.deed.pays[0], col = BOONS[b].color;
  const tip = (l: number, k: number, h: number, tint: string) => { const q = (u: number, v: number): [number, number] => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; pixPoly(c, [q(l, 0), q(k, -h), q(k, h)], tint); }; tip(28, 14, 9, INK); tip(26, 16, 6, Math.floor(t * 2.4) % 2 ? "#ffffff" : col);
  c.drawImage(boonTag(b), x - 15, y - 14);
}
export const ALL_BOONS = BOON_IDS;
