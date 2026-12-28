// The buttons of a pad, drawn for three makes of pad: discs, shoulders, triggers, sticks and the two small ones in the middle.
// The page shows them instead of key names while a pad is in the hand (style sheet written here), the world on its signs.
import { Pix, darken, lighten, type Color } from "./pixel";
import { START, padFor, type PadAct, type PadSet } from "../core/padkeys";

const INK = "#0c0a16", H = 18;
const GLYPH: Record<string, string[]> = {
  A: [".xxxx.", "xx..xx", "xx..xx", "xxxxxx", "xx..xx", "xx..xx", "xx..xx"], B: ["xxxxx.", "xx..xx", "xx..xx", "xxxxx.", "xx..xx", "xx..xx", "xxxxx."], X: ["xx..xx", "xx..xx", ".xxxx.", "..xx..", ".xxxx.", "xx..xx", "xx..xx"], Y: ["xx..xx", "xx..xx", ".xxxx.", "..xx..", "..xx..", "..xx..", "..xx.."],
  L: ["xx...", "xx...", "xx...", "xx...", "xx...", "xx...", "xxxxx"], R: ["xxxx.", "xx.xx", "xx.xx", "xxxx.", "xxx..", "xx.x.", "xx.xx"], Z: ["xxxxx", "...xx", "..xx.", "..x..", ".xx..", "xx...", "xxxxx"], T: ["xxxxxx", "xxxxxx", "..xx..", "..xx..", "..xx..", "..xx..", "..xx.."], P: ["xxxx.", "xx.xx", "xx.xx", "xxxx.", "xx...", "xx...", "xx..."],
  1: [".xx", "xxx", ".xx", ".xx", ".xx", ".xx", ".xx"], 2: ["xxxx.", "...xx", "...xx", ".xxx.", "xx...", "xx...", "xxxxx"], 3: ["xxxx.", "...xx", "...xx", ".xxx.", "...xx", "...xx", "xxxx."], 4: ["xx.xx", "xx.xx", "xx.xx", "xxxxx", "...xx", "...xx", "...xx"],
};
const wide = (s: string) => [...s].reduce((n, c) => n + GLYPH[c][0].length + 1, -1);
function word(p: Pix, s: string, x: number, y: number, c: Color) { for (const l of s) { GLYPH[l].forEach((r, j) => [...r].forEach((q, i) => { if (q === "x") p.set(x + i, y + j, c); })); x += GLYPH[l][0].length + 1; } }
/** A round button that stands a little out of its shell. */
function disc(p: Pix, c: Color) { p.disc(8.5, 8.5, 8.6, INK); p.disc(8.5, 8.8, 7.4, darken(c, 0.45)); p.disc(8.5, 7.8, 7.2, c); for (const [x, y, w] of [[6, 1, 6], [4, 2, 3], [11, 2, 2], [3, 3, 1]]) p.hline(x, y, w, lighten(c, 0.4)); }
const LETTER: Record<PadSet, [string, Color, Color][]> = {
  xbox: [["A", "#57c75a", INK], ["B", "#f0524c", INK], ["X", "#4a9cf6", INK], ["Y", "#f8c93e", INK]],
  playstation: [["cross", "#343850", "#8cc0ff"], ["circle", "#343850", "#ff7d74"], ["square", "#343850", "#ff9ade"], ["triangle", "#343850", "#58e0b4"]],
  nintendo: [["B", "#e6e4ee", INK], ["A", "#e6e4ee", INK], ["Y", "#e6e4ee", INK], ["X", "#e6e4ee", INK]],
};
const SIGNS: Record<string, string[]> = {
  cross: ["xx....xx", "xxx..xxx", ".xxxxxx.", "..xxxx..", "..xxxx..", ".xxxxxx.", "xxx..xxx", "xx....xx"], circle: ["..xxxx..", ".xx..xx.", "xx....xx", "x......x", "x......x", "xx....xx", ".xx..xx.", "..xxxx.."],
  square: ["xxxxxxxx", "xxxxxxxx", "xx....xx", "xx....xx", "xx....xx", "xx....xx", "xxxxxxxx", "xxxxxxxx"], triangle: ["...xx...", "...xx...", "..xxxx..", "..x..x..", ".xx..xx.", ".x....x.", "xxxxxxxx", "xxxxxxxx"],
};
const sign = (p: Pix, s: string[], x: number, y: number, c: Color) => s.forEach((r, j) => [...r].forEach((q, i) => { if (q === "x") p.set(x + i, y + j, c); }));
function plate(w: number, c: Color, trigger: boolean, left: boolean): Pix {
  const p = new Pix(w, H), top = trigger ? 0 : 3; const body = (dy: number, q: Color, inset: number) => { for (let y = top + inset; y < H - 1 - inset; y++) { const k = y - top, cut = trigger ? Math.max(0, 5 - k) : Math.max(0, 2 - k), end = y > H - 4 ? y - (H - 4) : 0; p.hline((left ? cut : 0) + end + inset, y + dy, w - cut - end * 2 - inset * 2, q); } };
  body(0, INK, 0); body(0, darken(c, 0.42), 1); for (let y = top + 1; y < H - 4; y++) { const k = y - top, cut = trigger ? Math.max(0, 5 - k) : Math.max(0, 2 - k); p.hline((left ? cut : 0) + 1, y, w - cut - 2, c); } p.hline((left ? (trigger ? 4 : 1) : 0) + 2, top + 1, w - (trigger ? 4 : 1) - 4, lighten(c, 0.4)); return p;
}
const cache = new Map<string, Pix>();
/** One button of a make of pad, 18 pixels high: what is printed on it, not what it does. */
export function padPix(set: PadSet, n: number | "stick"): Pix {
  const id = `${set}|${n}`, had = cache.get(id); if (had) return had;
  const grey = set === "nintendo" ? "#c9c7d6" : "#a9afc6"; let p: Pix;
  if (n === "stick" || n === 10 || n === 11) {
    p = new Pix(H, H); p.disc(8.5, 8.5, 8.6, INK); p.disc(8.5, 8.5, 7.4, "#4b5068"); p.disc(8.5, 8.5, 5.6, INK); p.disc(8.5, 7.8, 4.9, grey); p.disc(8.5, 8.6, 3.4, darken(grey, 0.2)); p.hline(7, 4, 4, lighten(grey, 0.5));
    if (n === "stick") for (const [x, y] of [[8, 0], [9, 0], [8, 17], [9, 17], [0, 8], [0, 9], [17, 8], [17, 9]]) p.set(x, y, "#fff2c0"); else { p.disc(8.5, 8, 5.6, grey); word(p, n === 10 ? "L" : "R", 6, 5, INK); }
  } else if (n < 4) { const [s, c, q] = LETTER[set][n]; p = new Pix(H, H); disc(p, c); if (GLYPH[s]) word(p, s, 6, 4, q); else sign(p, SIGNS[s], 5, s === "triangle" ? 3 : 4, q); }
  else if (n === 8 || n === 9) {
    p = new Pix(H, H); const c = set === "nintendo" ? "#55596e" : "#3d4258", q = "#f0eefa";
    if (set === "nintendo") { p.rect(3, 3, 12, 12, INK); p.rect(4, 4, 10, 10, c); p.rect(5, 8, 8, 2, q); if (n === 9) p.rect(8, 5, 2, 8, q); }
    else if (set === "playstation") { p.rect(5, 1, 8, 16, INK); p.rect(4, 3, 10, 12, INK); p.rect(6, 2, 6, 14, c); p.rect(5, 4, 8, 10, c); if (n === 9) for (const y of [5, 8, 11]) p.rect(6, y, 6, 1, q); else { p.vline(9, 5, 4, q); p.line(6, 6, 7, 9, q); p.line(12, 6, 11, 9, q); } }
    else { p.disc(8.5, 8.5, 8.2, INK); p.disc(8.5, 8.2, 7, c); if (n === 9) for (const y of [5, 8, 11]) p.rect(5, y, 8, 2, q); else { p.rect(4, 4, 7, 6, q); p.rect(5, 5, 5, 4, c); p.rect(7, 7, 7, 6, q); p.rect(8, 8, 5, 4, c); } }
  } else {
    const s = n > 16 ? `P${Math.min(4, n - 16)}` : (set === "xbox" ? ["LB", "RB", "LT", "RT"] : set === "playstation" ? ["L1", "R1", "L2", "R2"] : ["L", "R", "ZL", "ZR"])[n - 4], w = Math.max(20, wide(s) + 10);
    p = plate(w, grey, n === 6 || n === 7, n % 2 === 0); word(p, s, (w - wide(s)) >> 1, 6, INK);
  }
  cache.set(id, p); return p;
}
const urls = new Map<string, string>();
const url = (set: PadSet, n: number | "stick") => { const k = `${set}|${n}`; let u = urls.get(k); if (!u) urls.set(k, (u = padPix(set, n).url())); return u; };
/** A picture of one button, for pages that show several. */
export const padImg = (set: PadSet, n: number | "stick", k = 1) => { const p = padPix(set, n); return `<img class="px pad-btn" src="${url(set, n)}" width="${p.w * k}" height="${p.h * k}" alt=""/>`; };

/** Which marks on the page stand for which action. In the town the same mark may mean something else than in a fight. */
const MARKS: [string, PadAct | "stick"][] = [["A", "dash"], ["B", "back"], ["X", "use"], ["Y", "ult"], ["V", "map"], ["RB", "journal"], ["LB", "ability"], ["L", "stick"], ["R", "reroll"], ["P", "pick"]];
/** Writes the pictures into the page: every `<kbd data-btn>` then shows the button that does it on this very pad. */
export function dressPad(set: PadSet) {
  let el = document.getElementById("pad-dress"); if (!el) { el = document.createElement("style"); el.id = "pad-dress"; document.head.append(el); }
  const rule = (sel: string, a: PadAct | "stick" | "start") => { const n = a === "stick" ? a : a === "start" ? START : padFor(a)[0], p = padPix(set, n); return `body.pad ${sel}::after{content:"";width:${p.w}px;height:${p.h}px;background:url(${url(set, n)}) 0 0/100% 100% no-repeat;image-rendering:pixelated;border-radius:0;box-shadow:none}`; };
  el.textContent = MARKS.map(([m, a]) => rule(`kbd[data-btn="${m}"]`, a)).join("") + rule(`#hubhud kbd[data-btn="A"]`, "pick") + rule(`#hubhud kbd[data-btn="Y"]`, "board") + rule(`.levelup kbd[data-btn="Y"]`, "reroll") + rule(`kbd:is([data-btn="S"], [data-btn="☰"])`, "start");
}
