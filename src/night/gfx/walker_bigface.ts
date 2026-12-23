// The faces of the busts (gfx/walker_bust): the same eyes, mouths, glasses and marks as in walker_head, but drawn again for
// a head that is painted more than half as large again. Three-quarter view only, looking to the right. Every row is set by
// hand; nothing here is a scaled up copy, so a bust shows more of a face than the figure in the street can.
import { mix } from "./pixel";
import { PITCH, type Brush, type V3 } from "./walker_rig";
import { extras, leatherOf, MUZZLE, NOSE_OF } from "./walker_face";
import { type Ctx, skinOf, vivid } from "./walker_parts";

const LASH = "#1a1024", Z = 30, EYE = -1.7, NOSE = 1.9, CHEEK = 2.5, MOUTH = 3.9;
// L lash, w white, W white in the shade of the lid, i iris, l its lit lower part, d pupil, s glint, G glow, v violet sheen, k shaded skin.
type Eyes = [near: string[], far: string[]];
const BIG: Eyes = [["..LLLL.", ".LLLLLL", "LLWssdd", ".wissdi", ".wiiddi", ".wlilii", "..llll."], ["LLLL.", "LLLLL", "ssddL", "ssdi.", "iddi.", "iili.", ".ll.."]];
const EYES: Record<string, Eyes> = {
  big: BIG,
  dot: [["..LLLL.", ".L.....", "...sdd.", "...sdd.", "...ddi.", "...idl.", "......."], ["LLL..", "...L.", ".sd..", ".sd..", ".di..", ".il..", "....."]],
  sleepy: [[".......", ".......", "LLLLLLL", ".LLLLLL", ".wssddi", ".wiidli", "..llll."], [".....", ".....", "LLLLL", "LLLL.", "ssdi.", "iidl.", ".ll.."]],
  happy: [[".......", "..LLLL.", ".LLLLLL", "LL...LL", "L.....L", ".......", "......."], [".....", ".LLL.", "LLLLL", "L...L", ".....", ".....", "....."]],
  glow: [[".LLLLL.", "LLLLLLL", ".GGGGGG", ".GSSSGG", ".GGSGGG", "..GGGG.", "......."], ["LLLL.", "LLLLL", "GGGG.", "SSSG.", "GSGG.", ".GG..", "....."]],
  sharp: [["LL.....", ".LLLL..", "..LLLLL", "..Wssdd", "..wiidi", "...lili", "......."], ["...LL", ".LLL.", "LLL..", "ssdi.", "iidi.", ".li..", "....."]],
  slit: [["..LLLL.", ".LLLLLL", "LLWssdi", ".wissdi", ".wiildi", ".wlildl", "..lldl."], ["LLLL.", "LLLLL", "ssdiL", "ssdi.", "iidi.", "lldl.", ".ld.."]],
  star: [["..LLLL.", ".LLLLLL", "LLWisii", ".wiisii", ".wsssss", ".wiisii", "..isis."], ["LLLL.", "LLLLL", "iisiL", "iisi.", "ssss.", "isis.", ".i.i."]],
  tired: [[".......", "LLLLLLL", ".LLLLLL", ".Wssddi", ".wiidli", "k.....k", ".kkkkk."], [".....", "LLLLL", "LLLL.", "ssdi.", "iidl.", "...k.", "kkk.."]],
  wink: [BIG[0], [".....", ".....", "LL...", "LLLL.", "..LLL", "....L", "....."]],
  dark: [["..LLLL.", ".LLLLLL", ".dssddd", ".dssddd", ".dddddd", ".ddddvd", "..dvvd."], ["LLLL.", "LLLLL", "ssdd.", "ssdd.", "dddd.", "ddvd.", ".vd.."]],
  odd: [BIG[0], ["LLLL.", "LLLLL", "ssGGL", "ssGG.", "GGGS.", "GSSG.", ".SS.."]],
};
const SHUT: Eyes = [[".......", ".......", ".......", "L.....L", "LLLLLLL", ".LLLLL.", "......."], [".....", ".....", ".....", "L...L", "LLLLL", ".LLL.", "....."]];
/** near, far, and how many pixels between the lowest row and the lash. */
const BROWS: Record<string, [string[], string[], number]> = {
  flat: [["..bbbbb", "bbb...."], ["bbbb.", "...bb"], 1], thick: [["..bbbbbb", "bbbbbbbb", "bbb....."], ["bbbbb", "bbbbb", "...bb"], 0], angry: [["bbb.....", ".bbbbb..", "....bbbb"], ["...bb", ".bbbb", "bbb.."], 0],
  worried: [["....bbb", ".bbbb..", "bb....."], ["bbb..", "..bbb", "....b"], 1], raised: [["..bbbb.", "bbb..bb"], [".bbb.", "bb.bb"], 3], cut: [["..bb.bbb", "bbb.bb.."], ["bbbb.", "...bb"], 1],
};
const MOUTHS: Record<string, string[]> = {
  smile: ["m.....m", ".mmmmm.", "...n..."], grin: ["mmmmmmm", "mtttttm", ".mmmmm."], flat: [".mmmmm.", "...nn.."], open: ["mmmmmm.", "mttttm.", ".orrro.", "..ooo.."], wide: ["m..........m", ".mm......mm.", "...mmmmmm..."],
  smirk: ["......m", ".mmmmm.", "..nn..."], fang: [".mmmmmm", ".tt....", ".t....."], pout: ["..mmm..", ".m...m.", "..hhh.."], tongue: [".mmmmmm", "...rrr.", "...rmr.", "....r.."], lips: ["..rr.r..", ".rrrrrr.", ".mmmmmm.", "..rJrr.."],
};
const TALK = ["mmmmmmm", "mtttttm", ".orrro.", "..ooo.."];

const NOSES: Record<string, string[]> = {
  human: ["..Hq", "..Hq", ".HHQ", "..QQ"], cat: [".....", ".pPPP", "..PPP", "...P."], button: ["....", ".pPP", "..PP"], snout: ["..HH.", ".pPPP", ".PPPP", "..PP."], slits: ["....", "....", ".Q.Q"], bull: ["..HHH", ".HHHH", "PQHQP", ".PPPP", "..yy."], beak: [".yyy..", "yyyyY.", ".yyYYY", "..yYY.", "...Y.."], plate: ["....", "....", ".QQ."],
};
/** Where the face sits in the picture: x of its middle line, y of the lash. */
function mid(c: Ctx): [x: number, y: number, at: (dx: number, y: number) => V3] {
  const { g, hp } = c, k = g.zoom, q = hp(0, EYE, 5.6), X = Math.round(g.at(q)[0]), Y = (y: number) => Math.round(g.at(hp(0, y, 5.6))[1]);
  return [X, Y(EYE), (dx, y) => [(X + dx - g.ox) / k, (Y(y) - g.oy) / k - Z * PITCH, Z]];
}
/** Sets rows with their upper left corner dx pixels beside the middle of the face, dy below the height y of the head. */
function put(c: Ctx, dx: number, y: number, rows: string[], key: Record<string, Brush>, dy = 0) { const [, , at] = mid(c); c.g.stamp(at(dx, y), rows, key, 0, -dy); }

export function bigFace(c: Ctx) {
  const { g, p, L, C, look } = c, ir = C.eyes, style = L.eyes, black = ir === "#1a1a24", sk = skinOf(look), robot = c.kind === "robot", acc = mix(C.accent, "#ffffff", 0.25);
  const hairy = mix(L.hair === "none" ? C.fur : C.hair, "#1a1024", 0.45), deep = black ? "#1a1624" : mix(ir, "#120a20", 0.55), lit = black ? "#7a6a9a" : mix(ir, "#fff6d8", 0.6);
  const key: Record<string, Brush> = {
    L: { em: LASH }, w: { em: "#fdf8f2" }, W: { em: "#c8c0dc" }, i: { em: vivid(ir) }, l: { em: lit }, d: { em: deep }, s: { em: "#ffffff" }, v: { em: "#5a4a8a" }, k: { tone: -0.2 }, G: { em: acc }, S: { em: "#ffffff" },
    b: { em: mix(hairy, sk, L.brows === "thick" ? 0 : 0.22) }, m: { em: mix(sk, "#560f28", 0.8) }, o: { em: "#7a1a2c" }, t: { em: "#ffffff" }, r: { em: "#d8566a" }, J: { em: "#ffb0b8" }, h: { em: mix(sk, "#ff5a6a", 0.36) }, n: { tone: -0.24 }, N: { tone: 0.2 }, H: { em: mix(sk, "#fff8e8", 0.42) }, q: { em: mix(sk, "#6a1c3c", 0.26) }, Q: { em: mix(sk, "#5a1434", 0.52) }, z: { em: mix(sk, "#fffaf0", 0.3) }, P: { em: leatherOf(c.kind, sk, C.fur) }, p: { em: mix(leatherOf(c.kind, sk, C.fur), "#ffffff", 0.5) }, y: { em: "#f0b040" }, Y: { em: "#a8641c" },
  };
  g.begin(0); kindMarks(c);
  const [near, far] = p.blink > 0.5 && style !== "happy" ? SHUT : EYES[style] ?? BIG;
  if (!robot) put(c, -9, CHEEK + 0.2, [".hhhh.", "hhhhh."], key);
  if (!["aviators", "shades", "visor", "goggles"].includes(L.face)) { put(c, -8, EYE, near, key); put(c, 2, EYE, far, key); }
  const br = BROWS[L.brows]; if (br) { const [n, f, up] = br; put(c, -9, EYE, n, key, -n.length - up); put(c, 2, EYE, f, key, -f.length - up); }
  // the nose of the kind, the same as on the figure in the street
  if (MUZZLE.includes(c.kind)) put(c, -5, NOSE - 0.2, ["...zzzzz", "..zzzzzz", ".zzzzzzz", "zzzzzzzz", ".zzzzzz.", "..zzzz.."], key);
  put(c, -2, NOSE - 1, NOSES[NOSE_OF[c.kind] ?? "human"], key);
  const m = p.mo > 0.4 ? TALK : MOUTHS[L.mouth] ?? MOUTHS.smile; put(c, -Math.round(m[0].length / 2) + 1, MOUTH, m, key);
  if (p.mo <= 0.4) { const [, , at] = mid(c), q = at(0, MOUTH); extras(c, [q[0] + 0.6, q[1] + 0.6, q[2]]); }
}
/** Marks of the kind, set into the skin under eyes and mouth. */
function kindMarks(c: Ctx) {
  const { C, kind: A } = c, pale = { em: "#ffffff80" }, fur = { em: mix(C.fur, "#201034", 0.12) };
  if (A === "raccoon") put(c, -10, EYE - 0.5, ["..rrrrrrr..", ".rrrrrrrrr.", "rrrrrrrrrr.", "rrrrrrrrrr.", "rrrrrrrrr..", "rrrrrrrr...", ".rrrrr....."], { r: { tone: -0.34 } }), put(c, 2, EYE - 0.5, ["rrrrrr", "rrrrrr", "rrrrrr", "rrrrrr", "rrrrr.", ".rrr.."], { r: { tone: -0.34 } });
  if (A === "whiskered" || A === "raccoon") put(c, -12, CHEEK, ["fff.....", "...ff...", "........", "..fff...", "ff......"], { f: pale });
  if (A === "fox") put(c, -11, CHEEK, ["ff......", ".ffff...", "..fffff.", "...ff..."], { f: { em: "#ffffff70" } });
  if (A === "dragon") put(c, -11, CHEEK - 1, ["ff..", ".f..", "ff.f", ".f..", "...."], { f: fur }), put(c, -2, -7, [".f.f", "f.f."], { f: fur });
  if (A === "deer") put(c, -10, CHEEK, ["ff..f", "..f..", "f...f"], { f: { em: "#ffffffa0" } });
  if (A === "frog") put(c, -11, CHEEK, ["ff..", "ff.f", "..f."], { f: fur });
  if (A === "imp") put(c, -10, CHEEK, ["f..", "ff.", ".ff", "..f"], { f: { em: "#ff7a3a" } });
  if (A === "robot") put(c, -11, -3, ["....k", "....k", "...kk", "..k..", "..k..", "..k..", "..k..", "...k.", "....k", "....k"], { k: { tone: -0.26 } }), put(c, -7, MOUTH + 1.6, ["kkkkkkkkk"], { k: { tone: -0.26 } });
}

/** What is worn on the face. The solid things (beards, cloth over the mouth) are painted by walker_head, the flat ones here. */
export function bigWear(c: Ctx) {
  const id = c.L.face, { g, M, C } = c; if (id === "none") return; g.begin(0);
  const a = { make: true, mat: M.accm }, k = { make: true, mat: M.shade }, gd = { make: true, mat: M.gold }, g1 = { em: "#8aa8ff" }, g2 = { em: "#d8e8ff" }, glint = { em: "#ffffff66" }, dk = { make: true, mat: M.ink }, X = -10, Y = EYE;
  const pl = { em: "#e8c8a0" }, pw = { em: "#fbf0dc" };
  switch (id) {
    case "specs": put(c, X, Y, ["..aaaaaa..aaaaa..", ".a......aa.....a.", "a......g.a......a", "a........a.....ga", "a........a......a", ".g......aa.....a.", ".a......a.a....a.", "..aaaaaa...aaaa.."], { a: gd, g: glint }); break;
    case "monocle": put(c, X, Y, ["..aaaaaa..", ".a......a.", "a......g.a", "a........a", "a........a", "ag.......a", ".a......a.", "..aaaaaa..", ".a........", "a.........", ".a........", "a.........", ".a........"], { a: gd, g: glint }); break;
    case "aviators": put(c, X, Y, ["aaaaaaaaaaaaaaaaa", "akkkkkkkkaakkkkka", "akkGgkkkkaakGgkka", ".kGgkkkkk.kGgkkk.", ".kgkkkkkk.kgkkkk.", ".kkkkkkk...kkkkk.", "..kkkkk.....kkk.."], { a, k, g: g1, G: g2 }); break;
    case "shades": put(c, X, Y, ["kkkkkkkkkkkkkkkkk", "kkkkkkkkkkkkkkkkk", ".kkGgkkkk.kkGgkk.", ".kGgkkkkk.kGgkkk.", ".kkkkkkkk.kkkkkk.", "..kkkkkk...kkkk.."], { k, g: g1, G: g2 }); break;
    case "visor": { const v = C.eyes === "#1a1a24" ? C.accent : C.eyes; put(c, X - 1, Y, [".VVVVVVVVVVVVVVVVV", "vvwwwwvvvvvvvvvvvv", "vwwvvvvvvvvvvvwvvv", "vvvvvvvvvvvvvvvvvv", "vvvvvvvvvvvvvvvvv.", ".vvvvvvv..vvvvvv.."], { v: { em: mix(v, "#20104a", 0.12), make: true, mat: M.accm }, V: { em: mix(v, "#ffffff", 0.45), make: true, mat: M.accm }, w: { em: "#ffffff" } }); break; }
    case "mask": case "bandit": { const m = { em: id === "mask" ? "#1e1a2a" : C.accent }, n = { em: id === "mask" ? "#3a344e" : mix(C.accent, "#ffffff", 0.3) }; put(c, X - 1, Y, [".nnnnnnnnnnnnnnnnn", "mmmmmmmmmmmmmmmmmm", "mmm.......m.....mm", "mm........m.....mm", "mm........m.....mm", "mmm.......m.....mm", "mmm.......mm...mmm", ".mmmmmmmmmmmmmmmm.", "..mmmmmm...mmmmm.."], { m, n }, -2); break; }
    case "eyepatch": put(c, X, EYE - 4.4, ["dd...............", "..dd............."], { d: dk }); put(c, X, Y, [".dDDDDDDDd.......", "..dDDdddd..dddddd", "..ddddddd........", "..ddddddd........", "..ddddddd........", "...ddddd.........", "....ddd.........."], { d: dk, D: { make: true, mat: M.dark } }, -1); break;
    case "bandaid": put(c, -10, CHEEK, ["...bbb", "..bwwb", ".bwwb.", "bwwb..", "bbb..."], { b: pl, w: pw }); break;
    case "nose": put(c, -4, NOSE - 0.6, ["bbbbbbb", "bwwbwwb", "bbbbbbb"], { b: pl, w: pw }); break;
    case "warpaint": put(c, -11, CHEEK, ["aaa....", "..aaaa.", ".......", "aaaa...", "...aaa."], { a: { em: C.accent } }); put(c, 4, CHEEK, ["..aa", "aaa.", "....", "aaa."], { a: { em: C.accent } }); break;
    case "scar": put(c, -8, EYE - 3.4, [".....r", ".....r", "....r.", "....r.", "...r..", "...r..", "...r..", "......", "......", "......", "......", ".rr...", ".r....", "rr....", "r....."], { r: { em: mix(skinOf(c.look), "#b03048", 0.62) } }); break;
    case "blush": put(c, -10, CHEEK, [".hhhhh.", "hhhhhhh", ".h.h.h."], { h: { em: "#ff7a8c" } }); put(c, 4, CHEEK, ["hhh", "hh."], { h: { em: "#ff7a8c" } }); break;
    case "freckles": put(c, -9, CHEEK, ["f..f..f", "..f..f.", ".....f."], { f: { em: mix(skinOf(c.look), "#7a3420", 0.5) } }); put(c, 3, CHEEK, ["f.f", ".f."], { f: { em: mix(skinOf(c.look), "#7a3420", 0.5) } }); break;
    case "tear": put(c, -6, CHEEK, [".a.", "aba", "aaa", ".a."], { a: { em: C.accent }, b: { em: "#ffffff" } }); break;
    case "goggles": put(c, X, Y, [".aaaaaaaaaaaaaaa.", "aGgggggggaGgggggga".slice(0, 17), "aGwwggggdaGwggggda".slice(0, 17), "agwggggddagwgggdda".slice(0, 17), "aggggggddagggggdda".slice(0, 17), "agggggdddaggggddda".slice(0, 17), ".aaaaaaa..aaaaaa."], { a: gd, G: { em: mix(C.accent, "#ffffff", 0.5) }, g: { em: mix(C.accent, "#ffffff", 0.14) }, d: { em: mix(C.accent, "#1a1040", 0.3) }, w: { em: "#ffffff" } }, -1); break;
    case "oni": put(c, -7, 4.6, ["t.ttttttt.t", "ttkkkkkkktt", "t.ttttttt.t"], { t: { em: "#fff6e0" }, k: { em: "#3a0a1a" } }); put(c, -9, 3, ["g...", ".g.."], { g: gd }); break;
    case "facemask": put(c, -9, 3.6, ["aa...........", "..aaaaaaaaaaa"], { a: { mat: M.acc } }); break;
  }
}
