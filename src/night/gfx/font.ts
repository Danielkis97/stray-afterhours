import type { Pix, Color } from "./pixel";

// 3x5 pixel font for shop signs, decals and in-world numbers.
const GLYPHS: Record<string, string> = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111",
  F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010",
  K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010",
  P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010",
  Z: "111001010100111", "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110",
  "4": "101101111001001", "5": "111100110001110", "6": "011100111101111", "7": "111001010010010", "8": "111101111101111",
  "9": "111101111001110", "&": "010101010101011", "!": "010010010000010", "+": "000010111010000", "-": "000000111000000",
  ".": "000000000000010", " ": "000000000000000", "$": "011110010011110", "?": "110001010000010", ":": "000010000010000",
  ",": "000000000010100", "'": "010010000000000", "\"": "101101000000000", "/": "001001010100100", "(": "010100100100010",
  ")": "010001001001010", "%": "101001010100101", "·": "000000010000000", "#": "101111101111101", "=": "000111000111000",
  ";": "000010000010100", "_": "000000000000111", "*": "000101010101000", "<": "001010100010001", ">": "100010001010100",
};

export function textWidth(s: string, scale = 1) {
  return s.length * 4 * scale - scale;
}

export function text(p: Pix, s: string, x: number, y: number, color: Color, scale = 1) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS["?"];
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++) if (g[j * 3 + i] === "1") p.rect(cx + i * scale, y + j * scale, scale, scale, color);
    cx += 4 * scale;
  }
}

/** A sign as its pieces of rows: column, row, how many dots. */
const pieces = new Map<string, number[]>();
function rowsOf(ch: string) {
  let q = pieces.get(ch); if (q) return q; const g = GLYPHS[ch] ?? GLYPHS["?"]; q = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === "1") { let n = 1; while (i + n < 3 && g[j * 3 + i + n] === "1") n++; q.push(i, j, n); i += n; }
  pieces.set(ch, q); return q;
}
// Same glyphs straight onto a canvas context (used for floating numbers).
export function ctxText(c: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, scale = 1) {
  c.fillStyle = color;
  let cx = Math.round(x);
  y = Math.round(y);
  for (const ch of s.toUpperCase()) {
    const q = rowsOf(ch);
    for (let k = 0; k < q.length; k += 3) c.fillRect(cx + q[k] * scale, y + q[k + 1] * scale, q[k + 2] * scale, scale);
    cx += 4 * scale;
  }
}
