// The small thing that goes wrong while a keeper makes his entrance: one for each, played beside his feet on the name
// card, at the same pixel size as he is. Small actors are the ones from the street, their props are painted here once.
// And what he leaves in the street the wave before he comes. Pictures only.
import type { EnemyKind } from "../data/content";
import { foeSprite } from "./enemies";
import { Pix } from "./pixel";

type C = CanvasRenderingContext2D;
const INK = "#14111f", PAL: Record<string, string> = {
  k: INK, y: "#ffd23a", Y: "#fff0a0", o: "#d8901a", w: "#ffffff", W: "#d8dcec", g: "#8a92ac", G: "#5a6076", r: "#e83a4a", R: "#a82038", b: "#9a6a44", B: "#6a4430", l: "#c8905c", c: "#8af4ff", C: "#3a9ac8", n: "#4a9a4a", N: "#2a6a3a", p: "#ff9ac8", e: "#e8e0c4", E: "#b8a888", m: "#7a5ab0",
};
const kept = new Map<string, HTMLCanvasElement>();
const art = (key: string, rows: string[]) => { let s = kept.get(key); if (!s) { const p = new Pix(Math.max(...rows.map((r) => r.length)) + 2, rows.length + 2); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (PAL[r[x]]) p.set(x + 1, y + 1, PAL[r[x]]); }); p.outline(INK, false); s = p.canvas(); kept.set(key, s); } return s; };
const P = {
  cheese: () => art("cheese", ["......yy", "....yyYY", "..yyYYyy", "yyYYyyyo", "YYyyoyyo", "yyyyyyyy", "yoyyyyoy", "yyyyyyyy"]),
  cap: () => art("cap", [".nnnnn.", "nnnynnn", "NNNNNNN", "...kkkkk"]),
  coin: (f: number) => art(`coin${f}`, f ? ["yy", "yo", "yo", "yo", "yo", "yy"] : [".yyyy.", "yYYyyo", "yYooyo", "yYyoyo", "yyyyoo", ".oooo."]),
  flat: () => art("coinflat", [".yyyyyy.", "oyYYYyyo", ".oooooo."]),
  duck: () => art("duck", [".....yyy..", "....yYkyrr", "....yyyyr.", "y...yyy...", "yyyyyyyyy.", "yYYyyyyyyo", ".yyyyyyyo.", "..ooooo..."]),
  board: (f: number) => art(`board${f}`, f ? ["wwwwwwwwwww", "w.rr...rr.w".replace(/\./g, "w"), "wrrrrwrrrrw", "wrrrrrrrrrw", "wwrrrrrrrww", "wwwrrrrrwww", "wwwwrrrwwww", "wwwwwwwwwww", ".....b.....", ".....b.....", ".....b.....", ".....b....."] : ["wwwwwwwwwww", "wkwwkwkkkww", "wkkwkwkwkww", "wkwkkwkwkww", "wkwwkwkwkww", "wkwwkwkkkww", "wwwwwwwwwww", "wwwwwwwwwww", ".....b.....", ".....b.....", ".....b.....", ".....b....."]),
  candle: () => art("candle", ["..k..", ".www.", ".wWW.", ".wWW.", ".wWW.", ".wWW.", "ggggg", ".GGG."]),
  toaster: (up: number) => art(`toaster${up}`, [up ? "...........g" : "............", "..gggggggg.g", ".gWWggggggGg", ".gWgggggggG.", ".ggggggggGG.", ".gggrggggGG.", ".GGGGGGGGGG."]),
  toast: () => art("toast", [".llll.", "leeeel", "leeEel", "leeeel", "leeeel", "llllll"]),
  bolt: () => art("bolt", ["ggg.", "gWggg", "gggGG", "ggG."]),
  bulb: (v: number) => art(`bulb${v}`, v === 2 ? ["..GG..", "..gg..", ".gWgg.", "gWg...", "gg....", "g....."] : v ? ["..GG..", "..gg..", ".YYYY.", "YwwYYy", "YwYYYy", "YYYYyy", ".YYyy."] : ["..GG..", "..gg..", ".gggg.", "gWWggG", "gWgggG", "ggggGG", ".ggGG."]),
  letter: (due: number) => art(`letter${due}`, due ? ["wwwwwwwwwwwwwww", "wggggggggwwwwWw", "wwwwwwwwwwwwwww", "wrrwwrwrwrrrwww", "wrwrwrwrwrwwwww", "wrwrwrwrwrrwwww", "wrwrwrwrwrwwwww", "wrrwwrrrwrrrwww", "wwwwwwwwwwwwwww", "wgggggggggggwWw", "wwwwwwwwwwwwwww", "wggggggwwwwwwWw", "wwwwwwwwwwwwwww"] : ["wwwwwwwwwwwwwww", "wggggggggwwwwWw", "wwwwwwwwwwwwwww", "wggggggggggggWw", "wwwwwwwwwwwwwww", "wgggggggggwwwWw", "wwwwwwwwwwwwwww", "wggggggggggggWw", "wwwwwwwwwwwwwww", "wgggggggggggwWw", "wwwwwwwwwwwwwww", "wggggggwwwwwwWw", "wwwwwwwwwwwwwww"]),
  stamp: () => art("stamp", ["...bb...", "..bllb..", "..bllb..", "...bb...", "...bb...", "..BBBB..", ".rrrrrr.", ".RRRRRR."]),
  egg: (v: number) => art(`egg${v}`, v === 2 ? ["...cccc...", "..ccCCcc..", ".cckkkkcc.", "...kkkk...", "..kYkkYk..", "..kYkkYk..", ".cckkkkcc.", "cccckkcccc", "cCccccccCc", "cccccCcccc", ".cCccccCc.", "..cccccc.."] : ["...cccc...", "..ccccCc..", ".cCcccccc.", v ? ".ccckcccc." : ".cccccccc.", v ? "cckckckccc" : "ccccccCccc", "cccccckccc".replace("k", v ? "k" : "c"), "cCcccccccc", "cccccCcccc", "cCccccccCc", "cccccCcccc", ".cCccccCc.", "..cccccc.."]),
  // What lies about in the street the wave before (gfx/omens).
  rind: () => art("rind", ["......yy", "...yyyYo", "yyyo.oo.", "oo......"]), biscuit: () => art("biscuit", ["ll...ll", "lllllll", ".leeel.", "BBBBBBB", "BB...BB"]), web: () => art("web", ["n..n..n", "nn.n.nn", ".nnnnn.", "..nnn..", "..NNN.."]),
  feather: () => art("feather", ["......wW", "....wwWW", "..wwWWg.", ".wWWgg..", "gWgg....", "g......."]), boot: () => art("boot", [".GGGG", "GG.GG", "GGGGG", "G.G.G", ".....", ".GGG.", ".GGG."]), stub: () => art("stub", ["..Y..", "..o..", ".www.", "wwWWw", "gwwwg"]),
  screw: () => art("screw", ["gg....", "gWg...", ".ggG..", "...gG.", "....gG"]), dead: () => art("dead", [".gg...", "GG.Wg.", "Gg...g", ".gg.g.", "....g."]), notice: () => art("notice", ["wwwwwww", "wggggWw", "wwwwwww", "wrrrwWw", "wwwwwww", "wgggwww"]),
};
const between = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const put = (c: C, img: HTMLCanvasElement, x: number, y: number, flip = false, a = 1) => { x = Math.round(x); y = Math.round(y); c.globalAlpha = a; if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(img, -(img.width >> 1), y - img.height); c.restore(); } else c.drawImage(img, x - (img.width >> 1), y - img.height); c.globalAlpha = 1; };
/** Somebody from the street, feet at (x, y). They all look to the right. */
const foe = (c: C, kind: EnemyKind, step: number, x: number, y: number, flip: boolean, a = 1) => { const s = foeSprite(kind), f = s.frames[Math.floor(Math.max(0, step)) % s.frames.length]; c.globalAlpha = a; c.save(); c.translate(Math.round(x), Math.round(y)); if (flip) c.scale(-1, 1); c.drawImage(f, -s.ax, -s.ay); c.restore(); c.globalAlpha = 1; return s.ay; };
const dot = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const bang = (c: C, x: number, y: number, col = "#ffffff") => { dot(c, x - 1, y - 9, 4, 11, INK); dot(c, x, y - 8, 2, 5, col); dot(c, x, y - 1, 2, 2, col); };
const puff = (c: C, x: number, y: number, k: number) => { if (k <= 0 || k >= 1) return; for (let i = 0; i < 3; i++) dot(c, x + Math.sin(k * 5 + i * 2) * 3 - 1, y - k * 16 - i * 4, 3 - i, 3 - i, i ? "#8a92ac" : "#c8d0e4"); };

/** `t` in seconds since the card opened; `x` is the middle of the keeper, `y` the ground. Everything fits into 96 to the right and 90 to the left. */
export const GAGS: Partial<Record<EnemyKind, (c: C, t: number, x: number, y: number) => void>> = {
  // A small rat carries the cheese past, sees who is standing there, and remembers something it has to do elsewhere.
  ratking: (c, t, x, y) => { const goes = t > 3, at = goes ? 58 + between(t, 3, 3.7) * 60 : 118 - between(t, 1.5, 2.5) * 60, up = foe(c, "rat", t > 2.5 && !goes ? 0 : t * 12, x + at, y, !goes); if (goes) put(c, P.cheese(), x + 58, y + 1 - Math.sin(between(t, 3, 3.3) * Math.PI) * 12); else put(c, P.cheese(), x + at, y - up + 4); if (t > 2.5 && !goes) bang(c, x + at, y - up - 10, "#ffd25c"); },
  // Animal Control, with an animal that is not under control. It wears the spare cap.
  dogcatcher: (c, t, x, y) => { const at = 112 - between(t, 1.5, 2.4) * 62 - between(t, 3.2, 4.4) * 130, still = t > 2.4 && t < 3.2, up = foe(c, "chihuahua", still ? 0 : t * 12, x + at, y + 3, true); put(c, P.cap(), x + at - 5, y - up + 8, true); if (still && Math.floor(t * 5) % 2) { dot(c, x + at - 18, y - 13, 5, 1, "#ffffff"); dot(c, x + at - 17, y - 9, 4, 1, "#ffffff"); dot(c, x + at - 17, y - 17, 4, 1, "#ffffff"); } },
  // A coin falls out of his pocket. It is gone before he can bend down.
  fatcat: (c, t, x, y) => { const k = between(t, 1.5, 2.9), hop = Math.abs(Math.cos(k * k * 9)) * 60 * (1 - k) * (1 - k), cx = x + 34 + k * 30, had = t > 3.4; if (t > 1.5 && !had) { if (k < 1) put(c, P.coin(Math.floor(t * 14) % 2), cx, y + 1 - hop); else put(c, P.flat(), cx, y + 1); } if (t > 2.9) { const back = between(t, 3.5, 4.2), at = 118 - between(t, 2.9, 3.4) * 46 + back * 52, up = foe(c, "rat", t * 14, x + at, y + 1, !back); if (had) put(c, P.coin(0), x + at + (back ? 9 : -9), y - up * 0.3); } },
  // He has brought something to play with.
  gatorking: (c, t, x, y) => { const k = between(t, 1.4, 2), bx = x + 62; for (let j = -3; j <= 3; j++) { const w = Math.round(26 * k * Math.sqrt(1 - (j / 3.6) ** 2)); if (w > 0) dot(c, bx - w, y + 2 + j, w * 2, 1, j < -1 ? "#5ac8b0" : "#2a7a7a"); } if (t < 1.8) return; const rise = between(t, 2, 2.2), dive = between(t, 4, 4.2), h = Math.round((1 - rise + dive) * 13); c.save(); c.beginPath(); c.rect(bx - 20, y - 40, 40, 43); c.clip(); put(c, P.duck(), bx, y + 3 + h + (Math.sin(t * 5) > 0 ? 1 : 0)); c.restore(); if (t > 3 && t < 3.5) for (const [dx, dy] of [[12, -14], [15, -10], [13, -5]]) dot(c, bx + dx, y + dy, 5, 1, "#ffd23a"); if (dive === 1) for (let i = 0; i < 3; i++) dot(c, bx - 6 + i * 5, y - ((t * 14 + i * 5) % 12), 2, 2, "#c8f4f0"); },
  // Her court has arrived. Her court has also eaten.
  pigeonqueen: (c, t, x, y) => { const inn = between(t, 1.5, 2.3), out = between(t, 3.6, 4.4), px = x + 66 + (1 - inn) * 54 + out * 60, h = (1 - inn) * 60 + out * 74, fly = inn < 1 || out > 0; foe(c, "pigeon", fly ? t * 14 : 0, px, y - h, fly ? !out : Math.floor(t * 2) % 2 === 0); const f = between(t, 2.9, 3.15); if (t > 2.9 && t < 3.15) dot(c, x + 64, y - 90 + f * 78, 2, 4, "#ffffff"); if (t >= 3.15) { dot(c, x + 60, y + 1, 10, 2, "#e8ecf4"); dot(c, x + 63, y, 4, 1, "#ffffff"); dot(c, x + 57, y + 2, 2, 1, "#e8ecf4"); if (t < 3.6) bang(c, x + 66, y - 24); } },
  // A demonstration. It is well attended for its size, and it can be talked to.
  silverback: (c, t, x, y) => { const at = 118 - between(t, 1.5, 2.5) * 56 + between(t, 3.9, 4.7) * 60, still = t > 2.5 && t < 3.9, turned = t > 3.2, up = foe(c, "rat", still ? 0 : t * 11, x + at, y + 1, true); put(c, P.board(turned ? 1 : 0), x + at + 1, y - up + 7 - (still && !turned && Math.floor(t * 6) % 2 ? 2 : 0)); },
  // Three candles. Something small passes, and there are none. One of them disagrees.
  madamenine: (c, t, x, y) => { const g = between(t, 2.4, 3.6); [44, 60, 76].forEach((at, i) => { const on = t > 1.4 + i * 0.25, off = 2.7 + (2 - i) * 0.3, again = i === 0 && t > 4, lit = on && (t < off || again); put(c, P.candle(), x + at, y + 2); if (lit) { const f = Math.floor(t * 9 + i) % 2; dot(c, x + at - 2, y - 13 - f, 4, 6 + f, "#3ad0ff"); dot(c, x + at - 1, y - 11, 2, 3, "#ffffff"); } else if (on) puff(c, x + at, y - 10, between(t, off, off + 0.8)); }); if (g > 0 && g < 1) foe(c, "wisp", t * 8, x + 110 - g * 90, y - 16 - Math.sin(t * 6) * 3, true, 0.9); },
  // He loses a bolt. Then he loses breakfast.
  scrapjaw: (c, t, x, y) => { const b = between(t, 1.4, 1.75), roll = between(t, 1.75, 2.8); if (t > 1.4) put(c, P.bolt(), x + 26 + roll * 58, y + 1 - (1 - b * b) * 60); const d = between(t, 2.2, 2.5); if (t > 2.2) { const pop = t > 3.2, hop = Math.sin(between(t, 2.5, 2.75) * Math.PI) * 6; put(c, P.toaster(pop ? 1 : 0), x + 58, y + 2 - (1 - d * d) * 74 - hop); if (pop) { const k = between(t, 3.2, 4.1); if (k < 1) put(c, P.toast(), x + 58 + k * 22, y - 6 - Math.sin(k * Math.PI) * 58 + k * 8); else put(c, P.toast(), x + 80, y + 2); } } },
  // Somebody left a light on for her. That was kind.
  mothmother: (c, t, x, y) => { const eaten = t > 3.3, on = t > 1.4 && !eaten && !(t > 2.1 && t < 2.25) && !(t > 2.7 && t < 2.8), sw = Math.round(Math.sin(t * 2.4) * (eaten ? 7 : 3)), bx = x + 70 + sw, by = y - 62; dot(c, x + 70 + (sw >> 1), y - 150, 1, 44, INK); dot(c, bx, y - 106, 1, 34, INK); if (on) { c.globalAlpha = 0.16; dot(c, bx - 15, by - 13, 30, 20, "#ffe08a"); dot(c, bx - 11, by - 17, 22, 28, "#ffe08a"); c.globalAlpha = 1; } put(c, P.bulb(eaten ? 2 : on ? 1 : 0), bx + 1, by + 2); if (eaten) for (let i = 0; i < 6; i++) { const k = between(t, 3.3, 3.8 + i * 0.05); dot(c, bx - 6 + i * 3, by + k * k * 62, 2, 1, i % 2 ? "#ffffff" : "#ffe08a"); } },
  // He has it with him in writing.
  landlord: (c, t, x, y) => { const k = between(t, 1.4, 2.6), due = t > 3.05; if (t > 1.4) put(c, P.letter(due ? 1 : 0), x + 66 + Math.sin(k * 9) * 12 * (1 - k), y + 3 - (1 - k) * 100); if (t > 2.8 && t < 3.7) put(c, P.stamp(), x + 65, y - 4 - (t < 3.05 ? (1 - between(t, 2.8, 3.05)) * 40 : between(t, 3.25, 3.7) * 70)); if (t > 3.05 && t < 3.2) { dot(c, x + 48, y + 1, 5, 1, "#ffffff"); dot(c, x + 80, y + 1, 5, 1, "#ffffff"); } },
  // One of the four hundred is not asleep.
  broodmother: (c, t, x, y) => { const v = t > 2.5 && t < 3.8 ? 2 : t > 2.1 ? 1 : 0, sh = t > 1.7 && t < 2.5 ? Math.round(Math.sin(t * 40)) : 0; put(c, P.egg(v), x + 64 + sh, y + 2); if (t > 3.8 && t < 4.1) dot(c, x + 58, y - 14, 12, 1, "#ffffff"); },
  // It worked perfectly until it was in front of her.
  winder: (c, t, x, y) => { const k = between(t, 1.4, 3), way = 1 - (1 - k) ** 2, back = between(t, 3.7, 4.6), at = 116 - way * 54 + back * 60, up = foe(c, "windup", back ? -t * 12 + 200 : way * 22, x + at, y + 1, true); if (t > 3.2 && t < 3.7) { bang(c, x + at, y - up - 3, "#ffcf6a"); } },
};
/** What a keeper leaves lying about on his way here. */
export const OMENS: Partial<Record<EnemyKind, () => HTMLCanvasElement>> = { ratking: P.rind, dogcatcher: P.biscuit, fatcat: P.flat, gatorking: P.web, pigeonqueen: P.feather, silverback: P.boot, madamenine: P.stub, scrapjaw: P.screw, mothmother: P.dead, landlord: P.notice };
