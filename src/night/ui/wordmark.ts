import { Pix, mix } from "../gfx/pixel";

// The name of the game, painted: letters cast like a bell, lit by the moon from the upper left, and the bell itself
// hanging where the O of TOLLS would be. Thirteen notches run round its rim.
const CAST: Record<string, string[]> = {
  T: ["#######", "#######", "#..#..#", "...#...", "..##...", "..##...", "..##...", "..##...", ".####.."],
  H: ["##...##", "##...##", "##...##", "##...##", "#######", "#######", "##...##", "##...##", "##...##"],
  I: ["####", ".##.", ".##.", ".##.", ".##.", ".##.", ".##.", ".##.", "####"],
  R: ["######.", ".##..##", ".##..##", ".##..##", ".#####.", ".####..", ".##.##.", ".##..##", "###..##"],
  E: ["#######", ".##...#", ".##....", ".##.#..", ".####..", ".##.#..", ".##....", ".##...#", "#######"],
  N: ["##...##", "###..##", "####.##", "#######", "##.####", "##..###", "##...##", "##...##", "##...##"],
  L: ["####...", ".##....", ".##....", ".##....", ".##....", ".##....", ".##...#", ".##..##", "#######"],
  S: [".#####.", "##...##", "##....#", "###....", ".#####.", "....###", "#....##", "##...##", ".#####."],
};
const BELL = ["....###....", "....#.#....", "...#####...", "..#######..", "..#######..", "..#######..", "..#######..", ".#########.", "###########", "...........", "....###...."];
const INK = "#120c1c";

function cast(p: Pix, rows: string[], x: number, y: number, top: string, low: string) {
  const on = (i: number, j: number) => rows[j]?.[i] === "#";
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== "#") return;
    const lit = !on(i - 1, j) || !on(i, j - 1), dark = !on(i + 1, j) || !on(i, j + 1);
    const c = mix(top, low, j / (rows.length - 1));
    p.set(x + i, y + j, lit && !dark ? mix(c, "#fffbe8", 0.6) : dark && !lit ? mix(c, "#3a1c3c", 0.42) : c);
  }));
}
/** A dark line round everything that is painted, and a second row below it: the letters stand in front of the night. */
function ink(p: Pix) {
  const solid = Array.from({ length: p.w * p.h }, (_, i) => p.data[i] >>> 24 > 0), at = (x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && solid[y * p.w + x];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!at(x, y)) {
    let near = at(x, y - 2);
    for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) if (at(x + i, y + j)) near = true;
    if (near) p.set(x, y, INK);
  }
}
const width = (s: string) => [...s].reduce((n, ch) => n + (ch === "O" ? BELL[0].length : CAST[ch][0].length) + 1, -1);
function line(p: Pix, s: string, x: number, y: number, top: string, low: string) {
  for (const ch of s) {
    if (ch === "O") { cast(p, BELL, x, y - 1, "#fff0b0", "#e8963c"); x += BELL[0].length + 1; }
    else { cast(p, CAST[ch], x, y, top, low); x += CAST[ch][0].length + 1; }
  }
}

let done = "";
export function wordmark(): string {
  if (done) return done;
  const a = "THIRTEEN", b = "TOLLS", w = width(a) + 4, p = new Pix(w, 27);
  line(p, a, 2, 2, "#e6d8ff", "#8a6ad8");
  const bw = width(b), bx = Math.floor((w - bw) / 2); line(p, b, bx, 14, "#ffe08a", "#e07a3a");
  // The strike: short rays left and right of the second line.
  for (const [i, c] of [[4, "#ffd27a"], [7, "#c88a5a"], [10, "#7a5a6a"]] as const) for (const y of [16, 19, 22]) { const l = y === 19 ? 2 : 1; p.hline(bx - i - l, y, l, c); p.hline(bx + bw + i - 1, y, l, c); }
  ink(p);
  return (done = p.canvas().toDataURL());
}
