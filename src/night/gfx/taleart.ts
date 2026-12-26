// What the story leaves behind in Lowbell (data/tale, game/taletown): lamps on a line, stars and buttons, a line in chalk,
// the Landlord's sign, a folding table with tea, flowers. Whole pixels, dark edges, light from the upper left.
import { lit, ramp } from "./diveart";
import { text, textWidth } from "./font";
import { Pix } from "./pixel";
import { art, type Art } from "./questart";

/** One of the thirteen lamps, burning or not. The anchor is where it hangs from the line. */
export const tollLamp = (on: boolean): Art => art(`toll${on}`, 13, 18, (p) => {
  p.vline(6, 1, 3, "#8a6a40"); p.hline(4, 4, 5, on ? "#c89038" : "#5a5068"); p.hline(3, 5, 7, on ? "#f0c060" : "#7a7088");
  p.rect(3, 6, 7, 7, on ? "#ffcf5a" : "#2c2840"); p.rect(4, 7, 5, 5, on ? "#fff2b8" : "#3a3654"); if (on) { p.rect(5, 8, 3, 3, "#ffffff"); p.set(6, 7, "#ffffff"); } else p.set(4, 7, "#5a5478");
  p.vline(3, 6, 7, on ? "#c87828" : "#1c1830"); p.vline(9, 6, 7, on ? "#c87828" : "#1c1830"); p.hline(3, 13, 7, on ? "#c89038" : "#5a5068"); p.hline(5, 14, 3, on ? "#8a5a20" : "#3a3450");
}, 6, 1);
const STAR = [".....w.....", ".....w.....", "....www....", "....www....", "wwwwwwwwwww", ".wwwwwwwww.", "..wwwwwww..", "...wwwww...", "...wwwww...", "..www.www..", "..w.....w.."];
/** A paper star, folded: one half of it in the light. */
export const paperStar = (i: number): Art => art(`star${i % 4}`, 13, 15, (p) => { const [a, b, d] = [["#fff4d0", "#ffd25c", "#c88a30"], ["#ffd8e8", "#ff8ab8", "#b84a80"], ["#d8f4ff", "#7ac8f0", "#3a7ab0"], ["#e8ffd0", "#a0dc6a", "#5a9a3a"]][i % 4]; p.vline(6, 0, 2, "#d8c8a8"); STAR.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === "w") p.set(x + 1, y + 2, x < 5 ? a : x === 5 ? b : y > 6 ? d : b); }); }, 6, 0);
/** A coat button with four holes, as big as a plate. Nobody asks whose coat that was. */
export const bigButton = (i: number): Art => art(`button${i % 3}`, 9, 11, (p) => { const [a, b, d] = [["#ff9a9a", "#e84a5a", "#8a2438"], ["#a8e0ff", "#4a90d8", "#24508a"], ["#fff0c0", "#d8a850", "#8a5e28"]][i % 3]; p.vline(4, 0, 2, "#d8c8a8"); p.disc(4, 6, 3.6, b); p.hline(2, 3, 4, a); p.vline(1, 5, 2, a); p.hline(3, 9, 4, d); p.set(3, 5, d); p.set(5, 5, d); p.set(3, 7, d); p.set(5, 7, d); }, 4, 0);
/** A line on the pillar, and next to it the one word. */
export const chalkLine = (): Art => art("chalkline", 26, 13, (p) => { for (let x = 0; x < 17; x++) if (x % 7 !== 5) p.set(x + 1, 9 - (x > 11 ? 1 : 0), "#f4f0ff"); for (let x = 0; x < 12; x++) if (x % 3) p.set(x + 3, 10, "#b8b0d0"); text(p, "13", 3, 1, "#e8e4f8"); }, 9, 9, false);
/** The Landlord's enamel sign, upside down, with what somebody thought of it. */
export const rentSign = (): Art => art("rentsign", 38, 26, (p) => {
  p.rect(1, 2, 36, 21, "#8a2430"); p.rect(2, 3, 34, 19, "#c83a44"); p.hline(2, 3, 34, "#f07a78"); p.rect(4, 5, 30, 15, "#a82c38"); const w = textWidth("RENT"), q = new Pix(w + 2, 9); text(q, "RENT", 1, 1, "#f0c8b0");
  for (let y = 0; y < 9; y++) for (let x = 0; x < w + 2; x++) { if (q.get(x, y)) p.set(35 - ((36 - w) >> 1) - x, 19 - y, "#e8b8a0"); } // stands on its head
  for (const [x, y, l] of [[5, 7, 27], [6, 8, 27], [6, 17, 26], [5, 18, 27]] as const) for (let i = 0; i < l; i++) p.set(x + i, y + Math.round(Math.sin(i * 0.5) * 0.6), "#fff6e0"); // two strokes of a wide brush
  text(p, "NO", 13, 9, "#fff6e0"); text(p, "NO", 14, 9, "#fff6e0"); for (const [x, y] of [[3, 4], [34, 4], [3, 20]]) p.set(x, y, "#fff0d0"); p.set(34, 20, "#2a0a10");
}, 19, 24);
/** Trophies: the sun over the roofs, once and with rays for all twelve; the first bell in the water; the thirteenth plinth with its one line. */
export const sunMark = (all: boolean): Art => art(`sunmark${all}`, 36, 34, (p) => {
  if (all) for (let i = 0; i < 12; i++) { const a = Math.PI + (i + 0.5) * (Math.PI / 12); p.line(18 + Math.cos(a) * 13, 21 + Math.sin(a) * 13, 18 + Math.cos(a) * 17, 21 + Math.sin(a) * 17, i % 2 ? "#ffd25c" : "#ff9a4a"); }
  p.disc(18, 20, 11, "#e8702a"); p.disc(18, 20, 10, "#ffb03a"); p.disc(17, 18, 7, "#ffe07a"); p.disc(16, 17, 4, "#fff6cc");
  for (const [x, w, h] of [[1, 8, 7], [9, 6, 11], [15, 8, 6], [23, 5, 12], [28, 7, 8]] as const) { p.rect(x, 33 - h, w, h, "#2a2240"); p.hline(x, 33 - h, w, "#ff9a5a"); for (let y = 35 - h; y < 32; y += 3) p.set(x + 2 + (y % 2), y, "#ffd25c"); }
}, 18, 33);
/** The same morning after a night at three times the heat: a red sun behind black smoke, and the roofs burn along their edges. */
export const redSun = (): Art => art("redsun", 36, 34, (p) => {
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i + 0.5) * (Math.PI / 7), h = i % 2 ? 17 : 15; p.line(18 + Math.cos(a) * 12, 20 + Math.sin(a) * 12, 18 + Math.cos(a) * h, 20 + Math.sin(a) * h, i % 2 ? "#ff5a3a" : "#c8243a"); }
  p.disc(18, 20, 11, "#7a1230"); p.disc(18, 20, 10, "#d8283a"); p.disc(17, 18, 7, "#ff5a3a"); p.disc(16, 17, 4, "#ffb06a"); p.rect(5, 17, 13, 2, "#3a1430"); p.rect(16, 21, 15, 2, "#3a1430"); p.rect(20, 13, 9, 1, "#3a1430");
  for (const [x, w, h] of [[1, 8, 7], [9, 6, 11], [15, 8, 6], [23, 5, 12], [28, 7, 8]] as const) { p.rect(x, 33 - h, w, h, "#1c1024"); p.hline(x, 33 - h, w, "#ff5a3a"); }
  for (const [x, y] of [[4, 27], [11, 24], [25, 23], [31, 27]] as const) { p.rect(x, y, 3, 4, "#ff7a3a"); p.rect(x + 1, y - 2, 1, 3, "#ff7a3a"); p.rect(x + 1, y + 1, 1, 3, "#ffe07a"); }
}, 18, 33);
export const sunkBell = (): Art => art("sunkbell", 36, 34, (p) => {
  p.rect(15, 1, 6, 4, "#1c5a54"); p.rect(16, 2, 4, 2, "#0c2430"); p.poly([[12, 5], [24, 5], [28, 11], [29, 22], [7, 22], [8, 11]], "#2a7a6a"); p.poly([[12, 5], [16, 5], [13, 11], [12, 22], [7, 22], [8, 11]], "#5ac8a4"); p.poly([[23, 5], [24, 5], [28, 11], [29, 22], [25, 22], [24, 11]], "#174a48"); p.hline(9, 9, 19, "#c87a3a"); p.hline(9, 10, 12, "#ffb060"); p.set(22, 14, "#a85a2a"); p.set(23, 15, "#c87a3a"); p.set(20, 17, "#c87a3a");
  p.rect(1, 22, 34, 11, "#0e3a48"); p.hline(1, 22, 34, "#8ae8d4"); p.hline(9, 25, 18, "#2a7a7a"); p.hline(4, 28, 12, "#1c5a64"); p.hline(18, 30, 13, "#1c5a64"); p.set(6, 25, "#ffe07a"); p.set(29, 27, "#ffe07a"); p.set(24, 24, "#fff6cc");
}, 18, 33);
export const carvedPlinth = (): Art => art("carvedplinth", 36, 34, (p) => {
  p.rect(7, 12, 22, 16, "#7a7690"); p.rect(7, 12, 5, 16, "#a8a4c0"); p.rect(25, 12, 4, 16, "#4e4a66"); p.rect(4, 8, 28, 4, "#8e8aa8"); p.hline(4, 8, 28, "#d8d4ec"); p.rect(3, 28, 30, 5, "#6a6682"); p.hline(3, 28, 30, "#b8b4d0"); text(p, "13", 14, 17, "#fff0b0"); p.hline(11, 14, 14, "#3a3650"); p.hline(11, 25, 14, "#3a3650");
  for (const [x, c, d] of [[8, "#ffc0d8", "#e0609a"], [18, "#ffe08a", "#e89a3a"], [27, "#e8f0ff", "#a8b8f0"]] as const) { p.vline(x, 4, 4, "#4a8a5a"); p.rect(x - 1, 1, 3, 3, d); p.set(x, 2, "#fff8e0"); p.set(x, 1, c); p.set(x - 1, 2, c); }
}, 18, 33);
/** A small folding table: a pot, a cup, a plate with a biscuit that is a cog. */
export const teaTable = () => lit("teatable", 44, 44, 22, 40, (g) => {
  const wood = g.mat(ramp("#a8683c", "#1a0c0a", "#ffe0a8", 0.86, 0.5), 1), pot = g.mat(ramp("#5a88b8", "#0c1428", "#e8f8ff", 0.84, 0.6), 5), cup = g.mat(ramp("#f0e8e0", "#5a4a68", "#ffffff", 0.84, 0.4), 2), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.62), 5);
  g.begin(1); g.limb(-13, -1, 10, -18, 1.3, 1.3, wood); g.limb(13, -1, -10, -18, 1.3, 1.3, wood); g.begin(2); g.slab([[-18, -18], [18, -18], [18, -22], [-18, -22]], wood, 1.4);
  g.begin(3); g.blob(-7, -28, 6, 5, pot); g.limb(-2, -28, 3, -31, 1.6, 1, pot); g.limb(-13, -31, -14, -26, 1, 1, pot); g.begin(3.4); g.blob(-7, -33.4, 2.6, 1.2, pot); g.blob(-7, -35.4, 1, 1, br);
  g.begin(3); g.slab([[7, -22], [13, -22], [14, -28], [6, -28]], cup, 1.2); g.limb(14, -26, 15.4, -24, 0.8, 0.8, cup);
});
/** Moonflowers and whatever grew by the road, in a jar with somebody's label still on it. */
export const flowerJar = (i: number): Art => art(`jar${i % 3}`, 17, 26, (p) => {
  const [a, b] = [["#e8f0ff", "#a8b8f0"], ["#ffe08a", "#e89a3a"], ["#ffc0d8", "#e0609a"]][i % 3], at = [[4, 5], [8, 3], [12, 6], [6, 9], [11, 10]]; for (const [x, y] of at) { for (let j = y; j < 17; j++) p.set(Math.round(8 + (x - 8) * (1 - (j - y) / (17 - y))), j, "#4a8a5a"); }
  for (const [x, y] of at) { p.rect(x - 1, y - 1, 3, 3, b); p.set(x, y - 1, a); p.set(x - 1, y, a); p.set(x, y, "#fff8e0"); p.set(x, y - 2, b); p.set(x - 2, y, b); p.set(x + 2, y, b); p.set(x, y + 2, b); }
  p.rect(5, 16, 7, 8, "#7ab0c0"); p.vline(5, 16, 8, "#d8f4ff"); p.hline(5, 16, 7, "#c8ecf4"); p.rect(6, 19, 5, 3, "#f0e4c8"); p.hline(5, 23, 7, "#4a7a90");
});
