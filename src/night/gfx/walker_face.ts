// The faces of the figures in the street. A face is set by hand, pixel by pixel, on a skull that is large enough to carry one
// (owner 23.12.: "clothes with skin and stuck-on eyes"): lids and lashes, an iris with depth and a light in it, a brow bone, a
// nose with a lit and a shaded side (every kind has its own), cheeks, a mouth with lips and the shadow below it, the plane of
// the jaw. Nothing here is ever scaled or turned, so a face stays as it was drawn. The busts have their own, larger ones
// (gfx/walker_bigface). Front view and three-quarter view; from behind there is only the shape.
import { mix } from "./pixel";
import { PITCH, type Brush, type V3 } from "./walker_rig";
import { type Ctx, skinOf, vivid } from "./walker_parts";

const LASH = "#1a1024", Z = 31;
type Key = Record<string, Brush>;
/** Rows of a face are counted from the middle of the skull: the lash lies on EYE, the brow above, nose and mouth below. */
const EYE = -2, NOSE = 3, MOUTH = 5;
/** Sets rows with the upper left corner dx pixels beside the middle line of the face and dy below the middle of the skull. */
export type Put = (dx: number, dy: number, rows: string[], key: Key) => void;
export function setter(c: Ctx): Put {
  const { g, hp } = c, a = g.at(hp(0, 0, 5.6)), X = Math.round(a[0]) - (c.face === "side" ? 1 : 0), Y = Math.round(a[1]);
  return (dx, dy, rows, key) => { const p: V3 = [X + dx - g.ox, Y + dy - g.oy - Z * PITCH, Z]; g.stamp(p, rows, key, 0, 0); };
}
const flip = (rows: string[]) => rows.map((r) => [...r].reverse().join(""));

// ---------------------------------------------------------------- eyes
/** right: the right eye of the front view from the nose outwards, its mirror is the left one and the near one of the three-quarter
 *  view; far: the one behind the nose. shine: the light in the eye, on the same side of both, because there is one lamp.
 *  L lash, l soft lash, w white, W white in the shade of the lid, D the iris in that shade, i iris, d pupil, u its lit lower edge, k shaded skin. */
type Eye = { right: string[]; far: string[]; shine?: [number, number] };
const BIG: Eye = { right: ["LLLLL", "wddwL", "wdiw.", ".ii.."], far: ["LLL.", "ddw.", "diw.", "ii.."], shine: [1, 1] };
const EYES: Record<string, Eye> = {
  big: BIG,
  dot: { right: [".LLL.", ".dd..", ".dd..", "....."], far: ["LL..", "dd..", "dd..", "...."], shine: [1, 1] },
  sleepy: { right: [".....", "LLLLL", "wdiw.", ".ii.."], far: ["....", "LLL.", "diw.", "ii.."] },
  happy: { right: [".....", ".LL..", "L..L.", "....."], far: ["....", "LL..", "..L.", "...."] },
  glow: { right: ["LLLLL", "GGGG.", "GSSG.", ".GG.."], far: ["LLL.", "GGG.", "SSG.", "GG.."] },
  sharp: { right: ["...LL", "LLLL.", "ddiw.", ".ii.."], far: ["..LL", "LLL.", "diw.", "i..."] },
  slit: { right: ["LLLLL", "idiwL", "idiw.", ".d..."], far: ["LLL.", "idi.", "idi.", ".d.."] },
  star: { right: ["LLLLL", "DsDwL", "sssw.", "DsD.."], far: ["LLL.", "sDw.", "ssw.", "sD.."] },
  tired: { right: [".....", "LLLLL", "wdiw.", "KKKK."], far: ["....", "LLL.", "diw.", "KKK."] },
  wink: { right: BIG.right, far: ["....", "....", "LLL.", "...L"], shine: BIG.shine },
  dark: { right: [".LLL.", "ddddL", "dddd.", ".dd.."], far: ["LLL.", "ddd.", "ddd.", "dd.."], shine: [1, 1] },
  odd: { right: BIG.right, far: ["LLL.", "GGw.", "GSw.", "GG.."], shine: BIG.shine },
};
const SHUT: Eye = { right: [".....", ".....", "LLLLL", "....."], far: ["....", "....", "LLL.", "...."] };
const PINCH: Eye = { right: [".....", "LL...", "..LL.", "LL..."], far: ["....", "LL..", "..L.", "LL.."] };
/** The brow says more than the eye: level, low and inwards when it gets serious, high and sad, thick, or cut by a scar. From the
 *  nose outwards, with the height of its lowest row over the lash. */
const BROWS: Record<string, [string[], number]> = {
  flat: [[".bbb."], 1], thick: [["bbbbb", "bbbb."], 0], angry: [["..bbb", "bbb.."], 0], worried: [["bb...", "..bbb"], 1], raised: [[".bbb.", "b...."], 2], cut: [["bb.bb"], 1],
};

// ---------------------------------------------------------------- nose and mouth
/** P the leather of a nose, p its light, n and N shade, H light on the bridge. The rows start on NOSE, dx is the left edge. */
const NOSES: Record<string, { f: [number, string[]]; s: [number, string[]] }> = {
  human: { f: [-1, ["nN"]], s: [0, ["nN"]] }, cat: { f: [-1, ["pP"]], s: [0, ["pP"]] }, button: { f: [-1, ["PP"]], s: [0, ["PP"]] }, snout: { f: [-2, [".pP.", ".PP."]], s: [-1, [".pP", ".PP"]] },
  slits: { f: [-2, ["N..N"]], s: [-1, ["N.N"]] }, bull: { f: [-3, ["PnnnnP", ".yyyy."]], s: [-2, ["PnnnP", ".yyy."]] }, beak: { f: [-1, ["yy", "yY", ".Y"]], s: [0, ["yy.", "yyY", ".Y."]] }, plate: { f: [-1, ["NN"]], s: [0, ["NN"]] },
};
export const NOSE_OF: Record<string, string> = { whiskered: "cat", longear: "button", fox: "cat", wolf: "snout", dog: "snout", round: "snout", raccoon: "cat", deer: "snout", bull: "bull", frog: "slits", dragon: "slits", owl: "beak", robot: "plate" };
const PINK = ["longear", "whiskered"];
/** The leather of the nose: pink on cats and rabbits, near black on the others. */
export const leatherOf = (kind: string, skin: string, fur: string) => (PINK.includes(kind) ? mix("#e0607c", skin, 0.12) : mix("#2a1c30", fur, 0.12));
export const MUZZLE = ["wolf", "dog", "round", "deer", "fox", "raccoon"];
/** m line of the lips, t teeth, o inside of the mouth, r tongue, R lips, h soft red, n shadow below. */
const MOUTHS: Record<string, { f: string[]; s: string[] }> = {
  smile: { f: ["m..m", ".mm."], s: ["m..m", ".mm."] }, purr: { f: ["m.mm.m", ".m..m."], s: ["m.m.m", ".m.m."] }, grin: { f: ["mmmm", "tttt", ".mm."], s: ["mmmm", "ttt.", "mm.."] },
  flat: { f: ["mmmm"], s: ["mmm"] }, open: { f: ["mmmm", "mrrm", ".mm."], s: ["mmmm", "mrrm", ".mm."] }, wide: { f: ["m........m", ".mmmmmmmm."], s: ["m......m", ".mmmmmm."] },
  smirk: { f: ["...m", "mmm."], s: ["...m", "mmm."] }, fang: { f: ["mmmm", "t..."], s: ["mmmm", ".t.."] }, pout: { f: [".mm.", "m..m"], s: [".mm", "m.."] },
  tongue: { f: ["mmmm", ".rr."], s: ["mmmm", ".rr."] }, lips: { f: ["RRRR", ".RR."], s: ["RRR", "RR."] },
};
const TALK = { f: ["mmmm", "mrrm", ".mm."], s: ["mmmm", "mrrm", ".mm."] }, CROAK = { f: ["mmmmmmmm", "mrrrrrrm", ".mmmmmm."], s: ["mmmmmm", "mrrrrm", ".mmmm."] }, WINCE = { f: ["m.m.", ".m.m"], s: ["m.m.", ".m.m"] };
/** Something between the lips, which are at `a`. */
export function extras(c: Ctx, a: V3) {
  const { g, M } = c, id = c.L.mouth, k = g.zoom > 1 ? 1 : 1.2;
  if (id === "lolly") { g.begin(0); g.line(a, [a[0] + 3 * k, a[1] + 1, a[2]], { make: true, mat: M.white }); g.ball([a[0] + 4.4 * k, a[1] + 1.4, a[2]], 1.7 * k, 1.7 * k, 1, M.accm); }
  else if (id === "straw") { g.begin(0); g.line(a, [a[0] + 5 * k, a[1] - 1.4, a[2]], { make: true, mat: M.green }); g.dot([a[0] + 6 * k, a[1] - 2.2, a[2]], { make: true, mat: M.yellow }); }
  else if (id === "gum") { g.begin(0); g.ball([a[0] - 1, a[1] - 0.2, a[2]], 2 * k, 2 * k, 1.4, M.pink); }
}

// ---------------------------------------------------------------- the face
export function face(c: Ctx) {
  if (c.face === "back") return;
  const { g, p, L, C } = c, fr = c.face === "front", A = c.kind, ir = C.eyes, style = L.eyes, black = ir === "#1a1a24", sk = skinOf(c.look), robot = A === "robot", acc = mix(C.accent, "#ffffff", 0.25), mood = p.eye;
  const hairy = mix(L.hair === "none" ? C.fur : C.hair, "#1a1024", 0.45), leather = leatherOf(A, sk, C.fur);
  const key: Key = {
    L: { em: LASH }, l: { em: mix(sk, "#3a1030", 0.55) }, w: { em: "#fdf8f2" }, W: { em: "#c4bcdc" }, D: { em: black ? "#241e34" : mix(ir, "#140a28", 0.5) }, i: { em: black ? "#4a3e62" : vivid(ir) }, d: { em: black ? "#14101e" : mix(ir, "#0e0620", 0.72) }, u: { em: black ? "#8a7aae" : mix(vivid(ir), "#fff6d8", 0.5) },
    s: { em: "#ffffff" }, q: { em: black ? "#a898cc" : mix(vivid(ir), "#ffffff", 0.7) }, v: { em: "#5a4a8a" }, G: { em: acc }, S: { em: "#ffffff" }, k: { tone: -0.2 }, K: { em: mix(sk, "#5a2a5a", 0.42) },
    b: { em: mix(hairy, sk, L.brows === "thick" ? 0 : 0.14) }, n: { em: mix(sk, "#6a1c3c", 0.32) }, N: { em: mix(sk, "#5a1434", 0.58) }, H: { em: mix(sk, "#fff8e8", 0.42) }, P: { em: leather }, p: { em: mix(leather, "#ffffff", 0.5) }, y: { em: "#f0b040" }, Y: { em: "#a8641c" },
    m: { em: mix(sk, "#4a0c24", 0.84) }, o: { em: "#6a1426" }, t: { em: "#ffffff" }, r: { em: "#e0607a" }, R: { em: mix(sk, "#d02848", 0.62) }, h: { em: mix(sk, "#ff5a6a", 0.34) }, x: { tone: -0.17 }, z: { em: mix(sk, "#fffaf0", 0.34) },
  };
  const put = setter(c), own = style === "happy";
  g.begin(0); marks(c, put, fr, sk);
  // cheeks, then the nose of the kind, then the mouth, then the eyes: what lies further out is set later
  if (!robot) { if (fr) { put(5, 3, ["hh"], key); put(-7, 3, ["hh"], key); } else { put(-7, 3, ["hh"], key); put(4, 3, ["h"], key); } }
  // a muzzle: the pale patch that nose and mouth sit on
  if (MUZZLE.includes(A)) { if (fr) put(-3, 3, [".zzzz.", "zzzzzz", "zzzzzz", ".zzzz."], key); else put(-2, 3, [".zzzz", "zzzzz", "zzzzz", ".zzz."], key); }
  const N = NOSES[NOSE_OF[A] ?? "human"], [nx, nr] = fr ? N.f : N.s; put(nx, NOSE, nr, key);
  const down = A === "bull" || NOSE_OF[A] === "snout" ? 1 : 0, id = L.mouth === "smile" && (A === "whiskered" || A === "longear") ? "purr" : L.mouth, m = p.mo > 0.4 ? (id === "wide" ? CROAK : TALK) : mood === 2 ? WINCE : MOUTHS[id] ?? MOUTHS.smile, rows = fr ? m.f : m.s;
  const my = MOUTH + down + (A === "owl" ? 1 : 0); if (A !== "owl" || p.mo > 0.4 || id !== "smile") put(fr ? -rows[0].length / 2 : -Math.floor(rows[0].length / 2) + 1, my, rows, key);
  if (p.mo <= 0.4 && mood !== 2) { const q = c.hp(0, 0, 5.6), a = g.at(q); extras(c, [Math.round(a[0]) + (fr ? 2 : 2) - g.ox, Math.round(a[1]) + my + 0.6 - g.oy - Z * PITCH, Z]); g.begin(0); }

  const eye = mood === 2 ? PINCH : p.blink > 0.5 && !own ? SHUT : mood === 3 && style !== "glow" ? EYES.happy : EYES[style] ?? BIG, live = eye !== SHUT && eye !== PINCH, sh = live ? eye.shine : undefined;
  if (fr) {
    const right = live && style === "wink" ? [".....", ".....", "L..L.", ".LL.."] : live && style === "odd" ? ["LLLLL", "wGGwL", "wGSw.", ".GG.."] : eye.right;
    put(2, EYE, right, key); put(-7, EYE, flip(eye.right), key); if (sh) { if (right === eye.right) put(2 + sh[0], EYE + sh[1], ["s"], key); put(-7 + 4 - sh[0] - 1, EYE + sh[1], ["s"], key); }
  } else { put(-7, EYE, flip(eye.right), key); put(1, EYE, eye.far, key); if (sh) { put(-7 + 4 - sh[0] - 1, EYE + sh[1], ["s"], key); if (style !== "wink" && style !== "odd") put(1, EYE + sh[1], ["s"], key); } }
  // mood 1 fierce, 3 glad
  const bid = mood === 1 ? "angry" : L.brows === "none" ? "" : L.brows, br = BROWS[bid]; if (br) {
    const [r, up] = br, y = EYE - r.length - up - (mood === 3 ? 1 : 0); if (fr) put(2, y, r, key); put(-2 - r[0].length, y, flip(r), key); if (!fr) put(1, y, r.map((v) => v.slice(0, 4)), key);
  }
}
/** Marks of the kind, set into the skin: whiskers, the mask of a raccoon, seams of a robot. Drawn for the right half, the rest is its mirror. */
function marks(c: Ctx, put: Put, fr: boolean, sk: string) {
  const { C, kind: A } = c, fur = { em: mix(C.fur, "#201034", 0.1) }, pale = { em: mix(sk, "#ffffff", 0.62) }, seam = { em: mix(sk, "#101020", 0.42) };
  const two = (x: number, y: number, rows: string[], k: Key) => { if (fr) put(x, y, rows, k); put(-x - rows[0].length, y, flip(rows), k); if (!fr) put(Math.min(x, 3), y, rows.map((r) => r.slice(0, x < 3 ? 5 : 2)), k); };
  if (A === "whiskered") two(6, 3, ["fff", "...", "ff."], { f: pale });
  if (A === "raccoon") two(1, EYE - 1, ["..rrrrr.", ".rrrrrrr", "rrrrrrrr", "rrrrrrrr", "rrrrrrrr", "rrrrrrrr", ".rrrrrrr", "...rrrr."], { r: { em: mix(sk, "#2a1a3a", 0.56) } });
  if (A === "fox") two(4, 3, ["..fff", ".ffff", "ffff."], { f: { em: mix(sk, "#ffffff", 0.55) } });
  if (A === "wolf") two(5, 3, ["..ff", ".ff.", "ff.."], { f: { em: mix(sk, "#ffffff", 0.45) } });
  if (A === "dragon") two(6, 1, [".f", "ff", ".f", "ff"], { f: fur });
  if (A === "deer") two(4, 3, ["f..f", "..f.", "f..."], { f: { em: mix(sk, "#ffffff", 0.75) } });
  if (A === "frog") two(5, 3, ["ff.", ".ff", "ff."], { f: fur });
  if (A === "robot") { two(6, -4, ["k", "k", "k", "k", "k", "k", "k", "k"], { k: seam }); two(1, 7, ["kkkk"], { k: seam }); }
  if (A === "imp") two(5, 3, ["f..", ".f.", "ff."], { f: { em: "#ff7a3a" } });
  if (A === "owl") two(1, EYE - 2, ["..ffff.", ".f....f"], { f: fur });
  if (A === "moth") two(6, 3, ["f.", ".f", "f."], { f: fur });
}

// ---------------------------------------------------------------- worn on the face
/** The flat things worn on the face, on the same rows as the eyes. The solid ones (beards, cloth over the mouth) are in walker_head. */
export function smallWear(c: Ctx) {
  const id = c.L.face; if (id === "none" || c.face === "back") return;
  const { g, M, C } = c, fr = c.face === "front", put = setter(c), sk = skinOf(c.look), E = EYE;
  /** Front art starts at column x, three-quarter art at column sx. */
  const P = (y: number, x: number, front: string[], sx: number, side: string[], key: Key) => put(fr ? x : sx, y, fr ? front : side, key);
  const a = { make: true, mat: M.accm }, k = { make: true, mat: M.shade }, gd = { make: true, mat: M.gold }, dk = { make: true, mat: M.ink }, g1 = { em: "#8aa8ff" }, g2 = { em: "#e0ecff" }, wh = { em: "#ffffff" }, b = { em: "#e8c8a0" }, w = { em: "#fbf0dc" }, frec = { em: mix(sk, "#7a3420", 0.5) };
  g.begin(0);
  switch (id) {
    case "specs": P(E - 1, -7, [".aaaa....aaaa.", "a....a..a....a", "a....aaaa....a", "a....a..a....a", "a....a..a....a", ".aaaa....aaaa."], -7, [".aaaa..aaa.", "a....aa...a", "a....aa...a", "a....aa...a", "a....aa...a", ".aaaa..aaa."], { a: gd }); break;
    case "monocle": P(E - 1, 1, [".aaaaa.", "a.....a", "a.....a", "a.....a", "a.....a", ".aaaaa.", ".....a.", "......a", ".....a."], -8, [".aaaaa.", "a.....a", "a.....a", "a.....a", "a.....a", ".aaaaa.", ".a.....", "a......", ".a....."], { a: gd }); break;
    case "aviators": P(E - 1, -8, ["aaaaaaaaaaaaaaaa", "akkkkkkaakkkkkka", "akGgkkk..kGgkkka", ".kgkkkk..kgkkkk.", "..kkkk....kkkk.."], -8, ["aaaaaaaaaaaaa", "akkkkkkakkkka", "akGgkkk.Ggkk.", ".kgkkkk.gkkk.", "..kkkk...kk.."], { a, k, g: g1, G: g2 }); break;
    case "shades": P(E - 1, -8, ["kkkkkkkkkkkkkkkk", "kkGgkkkkkkGgkkkk", ".kgkkkk..kgkkkk.", ".kkkkkk..kkkkkk.", "..kkkk....kkkk.."], -8, ["kkkkkkkkkkkkk", "kkGgkkkkGgkkk", ".kgkkkk.gkkk.", ".kkkkkk.kkkk.", "..kkkk...kk.."], { k, g: g1, G: g2 }); break;
    case "visor": { const v = C.eyes === "#1a1a24" ? C.accent : C.eyes; P(E - 1, -9, [".VVVVVVVVVVVVVVVV.", "vvwwwvvvvvvvvvvvvv", "vwwvvvvvvvvvvwvvvv", "vvvvvvvvvvvvwvvvvv", ".vvvvvvv..vvvvvvv."], -9, [".VVVVVVVVVVVVV", "vvwwwvvvvvvvvv", "vwwvvvvvvwvvvv", "vvvvvvvvwvvvvv", ".vvvvvvv.vvvv."], { v: { em: mix(v, "#20104a", 0.16), make: true, mat: M.accm }, V: { em: mix(v, "#ffffff", 0.45), make: true, mat: M.accm }, w: wh }); g.light(c.hp(0, 0, 6), v, 0.4, 14); break; }
    case "mask": case "bandit": { const t = id === "mask" ? "#1e1a2a" : C.accent, m = { em: t }, n = { em: mix(t, "#ffffff", id === "mask" ? 0.2 : 0.32) };
      P(E - 1, -9, [".nnnnnnnnnnnnnnnn.", "mm.....mmmm.....mm", "mm.....mmmm.....mm", "mm.....mmmm.....mm", "mmm...mmmmmm...mmm", ".mmmmmmm..mmmmmmm.", "..mmmm......mmmm.."], -9, [".nnnnnnnnnnnnn", "mm.....mmm...m", "mm.....mmm...m", "mm.....mmm...m", "mmm...mmmm..mm", ".mmmmmmm.mmmm.", "..mmmm....mm.."], { m, n }); break; }
    case "eyepatch": g.line(c.hp(fr ? -5.6 : -3, -1.6, 4), c.hp(5.4, -5.4, 3), dk); P(E - 1, -7, ["DDDDDD", "Dddddd", "dddddd", ".dddd.", "..dd.."], -7, ["DDDDDD", "Dddddd", "dddddd", ".dddd.", "..dd.."], { d: dk, D: { make: true, mat: M.dark } }); break;
    case "bandaid": P(NOSE - 1, 4, ["..bb", ".bwb", "bwb.", "bb.."], -8, ["..bb", ".bwb", "bwb.", "bb.."], { b, w }); break;
    case "nose": P(NOSE - 1, -2, ["bbbb", "bwwb"], -1, ["bbb", "bwb"], { b, w }); break;
    case "warpaint": P(NOSE - 1, -8, ["aaa..........aaa", "................", ".aaa........aaa."], -8, ["aaa......aa.", "............", ".aaa.....a.."], { a: { em: C.accent } }); break;
    case "scar": P(E - 2, -6, ["..r", "..r", "...", "...", "...", "...", "r..", "r.."], -6, ["..r", "..r", "...", "...", "...", "...", "r..", "r.."], { r: { em: mix(sk, "#a82840", 0.72) } }); break;
    case "blush": P(NOSE - 1, -8, ["hhh..........hhh", ".hhh........hhh."], -8, ["hhh......hh.", ".hhh.....h.."], { h: { em: mix(sk, "#ff5a78", 0.6) } }); break;
    case "freckles": P(NOSE - 1, -7, ["f.f........f.f", ".f..........f."], -7, ["f.f.....f.f", ".f.......f."], { f: frec }); break;
    case "tear": P(NOSE - 1, 3, ["a", "b", "a"], -5, ["a", "b", "a"], { a: { em: C.accent }, b: wh }); break;
    case "facemask": P(MOUTH - 1, -7, ["ll..........ll", "..llllllllll.."], -7, ["ll.......ll", "..lllllll.."], { l: { mat: M.acc } }); break;
    case "oni": P(MOUTH - 1, -3, ["t.tt.t", "tkkkkt", ".tttt."], -2, ["t.t.t", "tkkkt", ".ttt."], { t: { em: "#fff6e0" }, k: { em: "#3a0a1a" } }); break;
    case "goggles": P(E - 1, -9, [".aaaaaa....aaaaaa.", "aGgggggaaaaGggggga", "agwwgggaaaagwwggga", "agwgggda..agwgggda", "aggggdda..aggggdda", ".aaaaaa....aaaaaa."], -9, [".aaaaaa..aaaa.", "aGgggggaaGggga", "agwwgggaawggga", "agwgggdaagggda", "aggggddaaggdda", ".aaaaaa..aaaa."], { a: gd, G: { em: mix(C.accent, "#ffffff", 0.5) }, g: { em: mix(C.accent, "#ffffff", 0.14) }, d: { em: mix(C.accent, "#1a1040", 0.3) }, w: wh }); break;
  }
}
