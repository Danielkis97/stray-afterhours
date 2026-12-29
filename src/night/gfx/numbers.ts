// The numbers over a fight: up to a hundred at once, each with a dark one behind it, each dot of each digit a rectangle of
// its own. Now a sign is laid down once per colour and size on one small sheet, and a number is a few pieces of that sheet.
import { ctxText } from "./font";
import { pen, surface } from "./surface";

type C = CanvasRenderingContext2D;
const W = 512, H = 512, DARK = "#16121f", TALL = 6;
/** Half a line of the sheet: all signs of one colour and size. `both`: the dark one lies under it already. */
type Row = { y: number; x: number; end: number; at: Map<string, number> };
let img: HTMLCanvasElement | null = null, ink: C; const rows = new Map<string, Row>(), room = new Map<number, number[]>(); let used = 0; // room: the right halves still free, by size
function row(color: string, s: number, both: boolean): Row {
  const key = `${color}${s}${both ? "b" : ""}`; let r = rows.get(key); if (r) return r;
  if (!img) { img = surface(W, H); ink = pen(img); } const free = room.get(s)?.pop();
  if (free === undefined) { if (used + TALL * s > H) { rows.clear(); room.clear(); used = 0; ink.clearRect(0, 0, W, H); } r = { y: used, x: 0, end: W / 2, at: new Map() }; const l = room.get(s); if (l) l.push(used); else room.set(s, [used]); used += TALL * s; }
  else r = { y: free, x: W / 2, end: W, at: new Map() };
  rows.set(key, r); return r;
}
/** Where a sign lies in its line; laid down now if it is new. -1: the line is full (a long word in a big size), then it is painted by hand. */
function sign(r: Row, ch: string, color: string, s: number, both: boolean) {
  let x = r.at.get(ch); if (x !== undefined) return x; if (r.x + 4 * s > r.end) return -1;
  x = r.x; r.x += 4 * s; r.at.set(ch, x); if (both) ctxText(ink, ch, x + s, r.y + s, DARK, s); ctxText(ink, ch, x, r.y, color, s); return x;
}
/** The same as two times ctxText, the dark one a step to the right and down. c.globalAlpha: how much of it is still there. */
export function floating(c: C, text: string, x: number, y: number, color: string, s: number) {
  text = text.toUpperCase();
  const x0 = Math.round(x), y0 = Math.round(y), w = 4 * s, h = TALL * s, whole = c.globalAlpha === 1, r = row(color, s, whole), back = whole ? null : row(DARK, s, false), r1 = rows.get(`${color}${s}${whole ? "b" : ""}`);
  if (r1 !== r) return floating(c, text, x, y, color, s); // the sheet was full and has just been wiped for the second line
  if (back) for (let i = 0; i < text.length; i++) { const at = sign(back, text[i], DARK, s, false); if (at < 0) ctxText(c, text[i], x0 + i * w + s, y0 + s, DARK, s); else c.drawImage(img!, at, back.y, w, h, x0 + i * w + s, y0 + s, w, h); }
  for (let i = 0; i < text.length; i++) { const at = sign(r, text[i], color, s, whole); if (at < 0) { if (whole) ctxText(c, text[i], x0 + i * w + s, y0 + s, DARK, s); ctxText(c, text[i], x0 + i * w, y0, color, s); } else c.drawImage(img!, at, r.y, w, h, x0 + i * w, y0, w, h); }
}
