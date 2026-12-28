// How the twelve abilities look (rules in game/abilities, words in data/abilities). Drawing only. What stands on the street
// is painted once and kept; lines are laid in whole pixels, and nothing here is bright all over.
import { ABILITIES } from "../data/abilities";
import type { Ability, Thing } from "../game/abilities";
import { CIRCLE } from "../game/abilities";
import type { Run } from "../game/run";
import { Pix } from "./pixel";
import { pixArc, pixBand, pixLine, pixOval, pixPoly } from "./pixline";
import { SP_FOOT, SP_FPS, SP_FRAMES, type SpAnim, type SpeciesAtlas } from "./species";
import { pen, surface } from "./surface";
import { duck } from "./vfx";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
type Add = (y: number, draw: () => void) => void;
type Sprite = HTMLCanvasElement;
export type Fig = { atlas: SpeciesAtlas; tint: (img: Sprite, col: string) => Sprite };
const INK = "#0d0a16", kept = new Map<string, Sprite>();
const art = (key: string, w: number, h: number, paint: (p: Pix) => void) => { let c = kept.get(key); if (!c) { const p = new Pix(w, h); paint(p); p.outline("#16121f"); kept.set(key, (c = p.canvas())); } return c; };
const shadow = (c: Ctx, x: number, y: number, rx: number, ry: number, a = 0.4) => { c.globalAlpha = a; pixOval(c, x, y, rx, ry, "#05040c"); c.globalAlpha = 1; };
const frame = (f: Fig, anim: SpAnim, t: number, loop = true) => { const l = f.atlas.frames[anim], k = Math.max(0, Math.floor(t * SP_FPS[anim])); return l[loop ? k % l.length : Math.min(l.length - 1, k)]; };
/** A figure on the street, its feet at x, y. */
function stand(c: Ctx, img: Sprite, x: number, y: number, face: number, a = 1) { c.save(); c.globalAlpha *= a; c.translate(x, y - SP_FOOT); if (face < 0) c.scale(-1, 1); c.drawImage(img, -img.width / 2, 0); c.restore(); }
/** The dark edge round a picture, so that it stands clear of the street like everybody else. */
function edged(f: Fig, img: Sprite, col: string) { const key = `edge:${col}`; let m = edges.get(img); if (!m) edges.set(img, (m = new Map())); let o = m.get(key); if (!o) { o = surface(img.width + 4, img.height + 4); const c = pen(o), d = f.tint(img, INK), e = f.tint(img, col); for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) c.drawImage(d, 2 + i, 2 + j); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(e, 2 + i, 2 + j); c.drawImage(img, 2, 2); m.set(key, o); } return o; }
const edges = new WeakMap<Sprite, Map<string, Sprite>>(), tins = new WeakMap<Sprite, Sprite>();
/** The double is made of tin: his own picture, all colour gone but a warm grey, with the light of metal on it. */
function tin(img: Sprite) {
  let o = tins.get(img); if (o) return o; o = surface(img.width, img.height); const c = pen(o); c.drawImage(img, 0, 0); const d = c.getImageData(0, 0, o.width, o.height), a = d.data, W = o.width;
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const l = a[i] * 0.3 + a[i + 1] * 0.55 + a[i + 2] * 0.15, y = (i / 4 / W) | 0, k = l < 26 ? l : l * 0.78 + 34 + (y % 7 === 0 ? 26 : 0); a[i] = Math.min(255, k * 0.98); a[i + 1] = Math.min(255, k * 0.99); a[i + 2] = Math.min(255, k * 1.12); }
  c.putImageData(d, 0, 0); tins.set(img, o); return o;
}

// ---------------------------------------------------------------- things on the street
const stack = (beat: boolean, wheels: boolean) => art(`stack${beat}${wheels}`, 34, 46, (p) => {
  if (wheels) for (const x of [6, 27]) { p.disc(x, 42, 3, "#2a2632"); p.disc(x, 42, 1, "#8a8494"); }
  const y1 = wheels ? 40 : 44;
  for (const [y, h] of [[y1 - 20, 20], [y1 - 37, 16]]) {
    p.rect(3, y, 28, h, "#332c42"); p.rect(3, y, 28, 2, "#5a5070"); p.rect(3, y + h - 2, 28, 2, "#1e1a2a"); p.vline(3, y, h, "#4a4260"); p.vline(30, y, h, "#1e1a2a");
    for (const x of [5, 28]) { p.set(x, y + 3, "#a8a0b8"); p.set(x, y + h - 4, "#a8a0b8"); }
    const r = h / 2 - 3, q = beat ? 1 : 0; for (const x of h > 17 ? [17] : [11, 23]) { const s = h > 17 ? r : r - 1; p.disc(x, y + h / 2, s, "#14101e"); p.disc(x, y + h / 2, s - 1.5, beat ? "#a8ff6a" : "#5a8a3a"); p.disc(x, y + h / 2, s - 2.5, "#221c30"); p.disc(x, y + h / 2, 1.6 + q, "#d8ffb0"); }
  }
  p.rect(12, y1 - 20, 10, 1, "#a8ff6a");
});
const door = (f: number) => art(`door${f}`, 30, 44, (p) => {
  p.rect(3, 10, 24, 32, "#5a2a24"); p.rect(3, 10, 24, 2, "#9a5a3a"); p.vline(3, 10, 32, "#8a4a34"); p.vline(26, 10, 32, "#34160f"); p.rect(6, 13, 18, 29, "#1a0a10"); // the frame, and what is behind it
  for (let i = 0; i < 6; i++) { const h = 13 + ((i * 7 + f * 5) % 11), x = 6 + i * 3; p.rect(x, 42 - h, 3, h, "#d8401a"); p.rect(x, 42 - h * 0.72, 3, h * 0.72, "#ff8a3a"); p.rect(x + 1, 42 - h * 0.4, 1, h * 0.4, "#ffd98a"); }
  p.rect(5, 2, 20, 7, f === 2 ? "#1c5a3a" : "#2a8a54"); p.rect(5, 2, 20, 1, "#7ae0a0"); const l = f === 2 ? "#a8d8b8" : "#f0fff4"; // the sign: a man, an arrow
  p.rect(8, 3, 2, 2, l); p.rect(8, 5, 2, 1, l); p.set(7, 6, l); p.set(10, 6, l); p.set(7, 7, l); p.set(11, 5, l); p.rect(14, 5, 7, 1, l); p.rect(19, 4, 1, 3, l); p.set(18, 3, l); p.set(18, 7, l);
});
const key = (f: number) => art(`key${f}`, 12, 12, (p) => { const w = [5, 3, 1, 3][f & 3]; p.rect(1, 5, 5, 2, "#c89a3a"); p.rect(6, 6 - w, 3, w * 2, "#ffd25c"); p.rect(6, 6 - w, 1, w * 2, "#fff0b0"); if (w > 2) { p.set(7, 6 - w + 2, "#8a6420"); p.set(7, 6 + w - 2, "#8a6420"); } });
const moon = (k: number) => art(`moon${k}`, 14, 12, (p) => {
  const [a, b, d] = [["#b48aff", "#ecdcff", "#6a4ab8"], ["#7ae0ff", "#e8fbff", "#3a7ab0"], ["#ffb0d8", "#fff0f8", "#a85a8a"], ["#ff6a4a", "#ffd8a0", "#a02a2a"]][k]; p.ball(7, 6, 4, 4, a, b, d);
  if (k === 0) { p.line(1, 8, 12, 4, "#d8c0ff"); p.ball(7, 5, 3, 3, a, b, d); p.line(3, 8, 11, 6, "#f4ecff"); } else if (k < 3) { p.set(8, 7, d); p.set(5, 5, b); p.set(9, 4, d); }
});
/** One wing of the Wyrm, seen from behind the shoulder: three fingers, skin between them. f: 0 up, 1 out, 2 down, 3 out. */
const wing = (f: number) => art(`wing${f}`, 46, 46, (p) => {
  const tips = [[[40, 3], [44, 16], [36, 25], [22, 27]], [[44, 14], [42, 27], [31, 32], [17, 30]], [[40, 34], [31, 42], [20, 40], [11, 33]], [[44, 18], [40, 30], [29, 34], [16, 31]]][f & 3], root = [4, 24], hand = [[20, 7], [22, 11], [23, 22], [22, 13]][f & 3];
  const skin: number[][] = [root, hand]; tips.forEach((t, i) => { skin.push(t); const n = tips[i + 1] ?? root; skin.push([(t[0] + n[0]) / 2 * 0.86 + hand[0] * 0.14, (t[1] + n[1]) / 2 * 0.84 + hand[1] * 0.16]); });
  p.poly(skin, "#d8602a"); p.poly([root, hand, tips[0], skin[3], [(root[0] + hand[0]) / 2, (root[1] + hand[1]) / 2 + 3]], "#f08a3a"); for (const t of tips) p.line(hand[0], hand[1], t[0], t[1], "#8a2f1a"); p.line(root[0], root[1], hand[0], hand[1], "#2f7a5a", 3); p.line(root[0], root[1] - 1, hand[0], hand[1] - 1, "#6ac89a"); p.line(hand[0], hand[1], tips[0][0], tips[0][1], "#3f9a70", 2); p.set(hand[0], hand[1] - 2, "#fff0d0"); p.set(hand[0], hand[1] - 3, "#fff0d0");
});
/** Behind the figure: two wings that beat, and lie folded for a blink at the start and the end. */
export function wings(c: Ctx, x: number, y: number, dir: number, t: number, a: Ability) {
  const f = a.t < 0.12 ? 0 : Math.floor(t * 9) & 3, img = wing(f), lift = [2, 0, -3, 0][f];
  for (const s of [dir, -dir]) { c.save(); c.translate(x - dir * 2, y - 22 + lift); if (s < 0) c.scale(-1, 1); c.drawImage(img, s === dir ? 2 : 0, -24); c.restore(); }
}

// ---------------------------------------------------------------- the player's own figure
export type Pose = { anim?: SpAnim; at?: number; loop?: boolean; alpha?: number; tint?: string; wings?: boolean };
/** What the ability makes of the player's own figure, or null while he looks as always. */
export function abilityPose(run: Run, t: number): Pose | null {
  const a = run.ability; if (!a.on) return null;
  switch (run.classId) {
    case "bear": return run.moving && a.has("slowfeet") ? null : { anim: "attack", at: 0.12, loop: false };
    case "frog": return { anim: run.moving && a.has("wheels") ? "idle" : "idle2", at: t, loop: true };
    case "human": return { alpha: 0.34 + 0.08 * Math.sin(t * 7), tint: "#8a5ad8" };
    case "zombie": return { alpha: 0.62, tint: "#b8ff8a" };
    case "dragon": return { anim: "dash", at: 0.1 + (Math.floor(t * 5) % 2) * 0.05, loop: true, wings: true };
    case "bull": return a.held.length ? { anim: run.moving ? undefined : "victory", at: 0.3, loop: false } : { anim: "dash", at: 0.1, loop: true };
    default: return null;
  }
}

// ---------------------------------------------------------------- layers
const heading = (run: Run) => (run.moving ? Math.atan2(run.aimY, run.aimX) : run.face < 0 ? Math.PI : 0);
/** Under everybody's feet. */
export function abilityGround(c: Ctx, X: Num, Y: Num, run: Run, t: number) {
  const a = run.ability, col = ABILITIES[run.classId].color, px = X(run.px), py = Y(run.py);
  if (a.left) { const k = 1 - Math.max(0, a.left.n) / 0.85; c.globalAlpha = 0.5 * (1 - k); pixBand(c, X(a.left.x), Y(a.left.y), 14 + k * 44, 7 + k * 26, 3, col); c.globalAlpha = 1; }
  if (!a.on) return;
  switch (run.classId) {
    case "bear": { const k = Math.min(1, a.age * 6), r = 20 + (1 - k) * 14; c.globalAlpha = 0.8; pixArc(c, px, py, r, r * 0.5, 2, INK); pixArc(c, px, py - 1, r, r * 0.5, 2, "#fff2c8", -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, a.t / a.span)); c.globalAlpha = 1; break; }
    case "bunny": if (a.has("circle")) { c.globalAlpha = 0.35; pixArc(c, X(a.x), Y(a.y), CIRCLE, CIRCLE, 1, "#bff0ff", 0, Math.PI * 2, [5, 5], t * 8); c.globalAlpha = 1; } break;
    case "frog": { const f = Math.max(0, a.n) / (a.has("louder") ? 0.42 : 0.85), k = 1 - f; c.globalAlpha = 0.45 * f; pixBand(c, X(a.x), Y(a.y), 16 + k * 42, 8 + k * 25, 3, a.has("louder") ? "#7ad83a" : col); c.globalAlpha = 1; break; }
    case "robot": if (a.has("wire")) for (const d of a.things) cord(c, X(d.x), Y(d.y) - 8, px, py - 8, t); break;
    case "dog": for (const e of a.held) { const x = X(e.x), y = Y(e.y), r = e.r + 7; pixArc(c, x, y, r, r * 0.5, 3, INK); pixArc(c, x, y, r, r * 0.5, 1, a.has("throat") ? "#ff6a4a" : col, 0, Math.PI * 2, [7, 4], t * 10); } break;
    case "dragon": { // where the shadow lies, and the spot he would come down on
      const k = Math.min(1, run.lift * 2); shadow(c, px, py, 11 + k * 7, 4 + k * 3, 0.42); if (a.t < 1 || a.over > 0) { const s = 1 + 0.25 * Math.sin(t * 16); pixArc(c, X(a.x), Y(a.y), 15 * s, 7 * s, 3, INK); pixArc(c, X(a.x), Y(a.y), 15 * s, 7 * s, 1, col); } break; }
    case "bull": if (a.held.length && !a.n) { const q = heading(run), dx = Math.cos(q), dy = Math.sin(q); for (let i = 0; i < 4; i++) { const r = 28 + i * 30 + ((t * 40) % 30), x = px + dx * r, y = py + dy * r, s = 5; c.globalAlpha = Math.max(0, 0.9 - r / 170); pixPoly(c, [[x + dx * s, y + dy * s], [x - dx * s - dy * s, y - dy * s + dx * s], [x - dx * s * 0.2, y - dy * s * 0.2], [x - dx * s + dy * s, y - dy * s - dx * s]], "#ffd8a0"); } c.globalAlpha = 1; } break;
    case "alien": pixArc(c, px, py - 10, a.ring + 1, (a.ring + 1) * 0.62, 1, "#3a2a6a"); pixArc(c, px, py - 10, a.ring, a.ring * 0.62, 1, col, 0, Math.PI * 2, [3, 6], -t * 22); break;
    case "zombie": case "human": c.globalAlpha = 0.6; pixArc(c, X(a.x), Y(a.y), 17, 8, 1, col, 0, Math.PI * 2, [4, 4], t * 6); c.globalAlpha = 1; break;
  }
}
/** A string of firecrackers that sags a little, with a spark running along it. */
function cord(c: Ctx, x0: number, y0: number, x1: number, y1: number, t: number) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9)), sag = Math.min(12, n), at = (k: number): [number, number] => [Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag)]; let [lx, ly] = at(0);
  for (let i = 1; i <= n; i++) { const [x, y] = at(i / n); pixLine(c, lx, ly, x, y, 3, INK); pixLine(c, lx, ly, x, y, 1, "#c8a070"); lx = x; ly = y; }
  for (let i = 1; i < n; i++) { const [x, y] = at(i / n); c.fillStyle = INK; c.fillRect(x - 2, y - 1, 5, 7); c.fillStyle = i & 1 ? "#e8443a" : "#ffb04a"; c.fillRect(x - 1, y, 3, 5); c.fillStyle = "#fff0b0"; c.fillRect(x - 1, y, 1, 1); }
  const [x, y] = at((t * 1.3) % 1); c.fillStyle = "#ffffff"; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = "#ffd25c"; c.fillRect(x - 3, y, 7, 1); c.fillRect(x, y - 3, 1, 7);
}
/** Everything that stands among the people. */
export function abilityObjects(add: Add, c: Ctx, X: Num, Y: Num, run: Run, t: number, fig: () => Fig, shine: (img: Sprite, x: number, y: number, a?: number) => void) {
  const a = run.ability, col = ABILITIES[run.classId].color;
  const speakers = (x: number, y: number, n: number, gap: number) => add(y, () => { const img = stack(n > gap - 0.14, a.on && a.has("wheels")); shadow(c, X(x), Y(y), 18, 6); c.drawImage(img, X(x) - 17, Y(y) - img.height + 3); });
  if (a.left) speakers(a.left.x, a.left.y, a.left.n, 0.85);
  if (!a.on) return;
  switch (run.classId) {
    case "bunny": {
      const list = a.ducks(), f = Math.floor(t * 5), gone = a.t < 0.25 ? Math.round((0.25 - a.t) * 30) : 0, up = Math.min(1, a.age * 5);
      list.forEach((p, i) => add(p.y, () => { const img = duck(f + i), x = X(p.x), y = Y(p.y), hop = Math.round((1 - Math.min(1, Math.max(0, up * 1.6 - i * 0.06))) * 14) + gone; shadow(c, x, y, 7, 3); c.save(); c.translate(x, y - 11 - hop); if (a.ux < -0.2 || (a.has("circle") && p.x < a.x)) c.scale(-1, 1); c.drawImage(img, -7, 0); c.restore(); c.fillStyle = INK; c.fillRect(x - 4, y - 15 - hop, 9, 4); c.fillStyle = "#3a4a8a"; c.fillRect(x - 3, y - 14 - hop, 7, 2); }));
      break;
    }
    case "devil": a.things.forEach((d, i) => add(d.y, () => { const img = door(Math.floor(t * 9 + i) % 3), x = X(d.x) - 15, y = Y(d.y) - 41, wait = a.things.length < 2; shadow(c, X(d.x), Y(d.y), 15, 5); if (wait) c.globalAlpha = 0.75 + 0.25 * Math.sin(t * 12); c.drawImage(img, x, y); c.globalAlpha = 1; shine(img, x, y, 0.5); if (!wait && a.t < 1.5 && Math.floor(t * 8) % 2) { c.globalAlpha = 0.4; c.fillStyle = INK; c.fillRect(x + 6, y + 13, 18, 29); c.globalAlpha = 1; } })); break;
    case "frog": speakers(a.x, a.y - 1, a.n, a.has("louder") ? 0.42 : 0.85); break;
    case "robot": for (const d of a.things) add(d.y, () => double(c, X(d.x), Y(d.y), d, run, t, fig(), a.t)); break;
    case "human": add(a.y, () => { const f = fig(), x = X(a.x), y = Y(a.y), img = f.tint(frame(f, "idle", t), "#2a1a4a"), sway = a.has("scarecrow") ? Math.round(Math.sin(t * 9)) : 0; shadow(c, x, y, 10, 4, 0.5); c.globalAlpha = a.has("scarecrow") ? 0.95 : 0.4; const e = edged(f, img, a.has("scarecrow") ? col : "#4a2f8a"); c.save(); c.translate(x + sway, y - SP_FOOT - 2); if (run.face < 0) c.scale(-1, 1); c.drawImage(e, -e.width / 2, 0); c.restore(); c.globalAlpha = 1; if (a.has("scarecrow")) { c.fillStyle = "#ffffff"; c.fillRect(x + sway - 3, y - 32, 2, 2); c.fillRect(x + sway + 2, y - 32, 2, 2); } }); break;
    case "zombie": add(a.y, () => { const f = fig(), x = X(a.x), y = Y(a.y), img = frame(f, "idle", 0); shadow(c, x, y, 10, 4); stand(c, edged(f, img, "#5a8a3a"), x + 0, y - 2, a.ux || 1); const z = Math.floor(t * 1.5) % 3; for (let i = 0; i <= z; i++) zed(c, x + 9 + i * 5, y - 40 - i * 7, 3 + i, "#d8ffb8"); }); break;
    case "dog": for (const e of a.held) add(e.y + 0.6, () => { const x = X(e.x), y = Y(e.y - e.r * 1.4), k = Math.floor(t * 7) & 1; for (const [i, j] of [[-e.r - 3, 0], [e.r + 3, -3], [0, -e.r - 4]]) { c.fillStyle = INK; c.fillRect(x + i - 2, y + j - 2 - k, 5, 5); c.fillStyle = "#ffffff"; c.fillRect(x + i - 1, y + j - 1 - k, 3, 3); } }); break;
    case "alien": a.things.forEach((m, i) => add(m.y + 10, () => { const img = moon(m.n ? 3 : i % 3); shadow(c, X(m.x), Y(m.y) + 12, 4, 2, 0.3); c.drawImage(img, X(m.x) - 7, Y(m.y) - 6); shine(img, X(m.x) - 7, Y(m.y) - 6, 0.6); })); break;
  }
}
function zed(c: Ctx, x: number, y: number, s: number, col: string) { for (const [o, k] of [[1, INK], [0, col]] as const) { c.fillStyle = k; for (let i = 0; i < s + 2; i++) { c.fillRect(x + i - o, y - o, 1 + o * 2, 1 + o * 2); c.fillRect(x + s + 1 - i - o, y + i - o, 1 + o * 2, 1 + o * 2); c.fillRect(x + i - o, y + s + 1 - o, 1 + o * 2, 1 + o * 2); } } }
function double(c: Ctx, x: number, y: number, d: Thing, run: Run, t: number, f: Fig, left: number) {
  const shot = run.time - d.n, swing = SP_FRAMES.attack / SP_FPS.attack, img = shot >= 0 && shot < 0.24 ? frame(f, "attack", swing * 0.34 + shot, false) : frame(f, "idle", t), wob = left < 1.2 ? Math.round(Math.sin(t * 40)) : 0;
  shadow(c, x, y, 10, 4); const k = key(Math.floor(t * 8)); c.save(); c.translate(x - d.face * 8, y - 20); if (d.face > 0) c.scale(1, 1); else c.scale(-1, 1); c.drawImage(k, -10, -6); c.restore(); stand(c, edged(f, tin(img), "#ffd25c"), x + wob, y - 2, d.face);
}
/** Above everybody: the photograph, the band between hound and keeper, the thread of a ghost. */
export function abilityOver(c: Ctx, X: Num, Y: Num, run: Run, t: number) {
  const a = run.ability; if (!a.on) return;
  if (run.classId === "cat") for (const f of a.frames) {
    const w = Math.round(f.w), h = Math.round(f.h), x = X(f.x - f.w / 2), y = Y(f.y - f.h / 2), k = Math.min(1, (f.max - f.t) * 7), o = Math.round((1 - k) * 12);
    // The colour goes out of it first; then the white border of a print, and the bar at its foot runs down as it develops.
    c.save(); c.globalCompositeOperation = "saturation"; c.globalAlpha = 0.85 * k; c.fillStyle = "#777777"; c.fillRect(x, y, w, h); c.globalCompositeOperation = "source-over"; c.globalAlpha = 0.12; c.fillStyle = "#cfe8ff"; c.fillRect(x, y, w, h); c.restore();
    const box = (g: number, s: number, col: string) => { c.fillStyle = col; c.fillRect(x - g, y - g, w + g * 2, s); c.fillRect(x - g, y + h + g - s + 6, w + g * 2, s); c.fillRect(x - g, y - g, s, h + g * 2 + 6); c.fillRect(x + w + g - s, y - g, s, h + g * 2 + 6); };
    box(4 + o, 1, INK); box(3 + o, 3, "#f4f0e4"); box(0 + o, 1, INK); c.fillStyle = "#f4f0e4"; c.fillRect(x - o, y + h + o + 1, w + o * 2, 5);
    c.fillStyle = "#c8c0b0"; c.fillRect(x + 4, y + h + o + 2, w - 8, 2); c.fillStyle = "#ff3a4a"; c.fillRect(x + 4, y + h + o + 2, Math.round((w - 8) * (f.t / f.max)), 2);
    if (Math.floor(t * 4) % 2) { c.fillStyle = INK; c.fillRect(x + 6, y + 6, 6, 6); c.fillStyle = "#ff3a4a"; c.fillRect(x + 7, y + 7, 4, 4); }
  }
  if (run.classId === "zombie") { const x0 = X(run.px), y0 = Y(run.py) - 12, x1 = X(a.x), y1 = Y(a.y) - 18, n = Math.min(60, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6)); c.fillStyle = "#b8ff8a"; for (let i = 1; i < n; i++) { const k = i / n; c.globalAlpha = 0.25 + 0.5 * (((t * 1.6 - k) % 1) + 1) % 1; c.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + Math.sin(k * 9 + t * 5) * 3), 2, 1); } c.globalAlpha = 1; }
}
export function abilityLights(lights: { x: number; y: number; r: number; color: string; a?: number; own?: boolean }[], run: Run, t: number) {
  const a = run.ability, col = ABILITIES[run.classId].color, at = (x: number, y: number, r: number, k: number, own = false) => lights.push({ x, y, r, color: col, a: k, own });
  if (a.left) at(a.left.x, a.left.y - 20, 70, 0.7); if (!a.on) return;
  if (run.classId === "devil") for (const d of a.things) lights.push({ x: d.x, y: d.y - 14, r: 74 + Math.sin(t * 11 + d.x) * 5, color: "#ff8a3a", a: 0.95 });
  else if (run.classId === "alien") for (const m of a.things) at(m.x, m.y, 26, 0.7);
  else if (run.classId === "robot") for (const d of a.things) at(d.x, d.y - 16, 52, 0.7, true);
  else if (run.classId === "cat") for (const f of a.frames) at(f.x, f.y, f.w * 0.6, 0.5);
  else if (run.classId === "frog") at(a.x, a.y - 20, 70, 0.75); else if (run.classId === "human" || run.classId === "zombie") at(a.x, a.y - 16, 54, 0.7, true); else if (run.classId === "bunny") at(a.x, a.y - 6, 80, 0.6);
}

// ---------------------------------------------------------------- the twelve icons, 500 to 511
const icon = (n: number, paint: (p: Pix) => void) => [n, () => { let c = kept.get(`icon${n}`); if (!c) { const p = new Pix(24, 24); paint(p); kept.set(`icon${n}`, (c = p.canvas())); } return [c, 0, 0] as [Sprite, number, number]; }] as const;
export const ABILITY_ICONS: Record<number, () => [Sprite, number, number]> = Object.fromEntries([
  icon(500, (p) => { p.rect(2, 3, 20, 18, "#f4f0e4"); p.rect(4, 5, 16, 11, "#3a5a8a"); p.rect(4, 12, 16, 4, "#24324e"); p.disc(8, 9, 2, "#ffe08a"); p.rect(13, 8, 4, 8, "#d8e8ff"); p.rect(14, 6, 2, 2, "#d8e8ff"); p.rect(11, 10, 8, 1, "#d8e8ff"); p.rect(4, 18, 10, 1, "#ff3a4a"); p.rect(14, 18, 6, 1, "#c8c0b0"); }),
  icon(501, (p) => { p.poly([[3, 17], [18, 2], [21, 2], [21, 5], [6, 20]], "#e8f0ff"); p.line(5, 18, 20, 3, "#ffffff"); p.line(6, 20, 21, 5, "#8a9ab8"); p.rect(3, 15, 6, 2, "#c89a3a"); p.rect(2, 18, 4, 4, "#a83a30"); for (const [x, y] of [[13, 15], [17, 13], [16, 18], [20, 16]]) { p.set(x, y, "#ffd25c"); p.set(x + 1, y, "#fff6c8"); } p.line(12, 21, 21, 21, "#ffd25c"); }),
  icon(502, (p) => { for (const [x, y] of [[7, 8], [12, 11], [17, 14]]) { p.ball(x - 2, y + 4, 5, 4, "#ffd84a", "#fff4a8", "#d8a020"); p.ball(x, y, 3, 3, "#ffd84a", "#fff4a8", "#d8a020"); p.rect(x + 3, y, 3, 2, "#ff8a2a"); p.set(x + 1, y - 1, "#16121f"); p.rect(x - 3, y - 4, 6, 2, "#3a4a8a"); } }),
  icon(503, (p) => { p.rect(4, 6, 16, 17, "#8a4a34"); p.rect(6, 8, 12, 15, "#1a0a10"); for (let i = 0; i < 4; i++) { const h = [9, 13, 11, 7][i]; p.rect(6 + i * 3, 23 - h, 3, h, "#e8501e"); p.rect(6 + i * 3, 23 - h * 0.6, 3, h * 0.6, "#ffb03a"); } p.rect(3, 1, 18, 5, "#2a8a54"); p.rect(5, 3, 7, 1, "#f0fff4"); p.rect(14, 2, 2, 3, "#f0fff4"); p.set(11, 2, "#f0fff4"); p.set(11, 4, "#f0fff4"); }),
  icon(504, (p) => { for (const [y, h] of [[12, 11], [2, 10]]) { p.rect(4, y, 16, h, "#4a4260"); p.rect(4, y, 16, 1, "#8a80a8"); p.disc(12, y + h / 2, 4, "#16121f"); p.disc(12, y + h / 2, 3, "#8cf05a"); p.disc(12, y + h / 2, 1.5, "#e8ffd0"); } p.line(1, 8, 1, 15, "#a8ff6a"); p.line(22, 8, 22, 15, "#a8ff6a"); }),
  icon(505, (p) => { p.ball(10, 7, 5, 5, "#c8ccd8", "#f4f8ff", "#7a8094"); p.disc(10, 8, 1.5, "#e8443a"); p.set(8, 6, "#16121f"); p.set(12, 6, "#16121f"); p.rect(5, 13, 10, 9, "#a8acbc"); p.rect(5, 13, 10, 2, "#e8ecf8"); p.rect(9, 16, 2, 2, "#ffd25c"); p.rect(9, 19, 2, 2, "#ffd25c"); p.rect(15, 16, 3, 2, "#c89a3a"); p.rect(18, 12, 3, 4, "#ffd25c"); p.rect(18, 18, 3, 4, "#ffd25c"); p.rect(19, 13, 1, 8, "#fff0b0"); }),
  icon(506, (p) => { p.poly([[2, 4], [14, 2], [21, 8], [14, 11], [3, 11]], "#a8703a"); p.poly([[3, 22], [14, 21], [21, 15], [13, 14], [3, 15]], "#8a5a2a"); p.rect(4, 5, 8, 2, "#c89a5a"); for (let i = 0; i < 4; i++) { p.poly([[6 + i * 4, 10], [9 + i * 4, 10], [7.5 + i * 4, 14]], "#ffffff"); p.poly([[5 + i * 4, 16], [8 + i * 4, 16], [6.5 + i * 4, 12]], "#e8e4dc"); } p.rect(9, 4, 2, 2, "#16121f"); p.rect(18, 7, 3, 2, "#16121f"); }),
  icon(507, (p) => { p.poly([[12, 2], [20, 10], [20, 22], [4, 22], [4, 10]], "#2a1a4a"); p.poly([[12, 4], [17, 10], [16, 16], [8, 16], [7, 10]], "#120a24"); p.rect(8, 10, 3, 2, "#c39bff"); p.rect(13, 10, 3, 2, "#c39bff"); for (let i = 0; i < 6; i++) p.set(3 + i * 4, 23 - (i % 2), "#6a4a9a"); p.line(12, 2, 4, 10, "#8a5ad8"); p.line(12, 2, 20, 10, "#5a3a9a"); }),
  icon(508, (p) => { p.poly([[12, 12], [7, 2], [1, 5], [2, 11], [5, 10], [6, 14], [9, 13]], "#f08a3a"); p.poly([[12, 12], [17, 2], [23, 5], [22, 11], [19, 10], [18, 14], [15, 13]], "#d8602a"); p.line(12, 12, 7, 2, "#6ac89a"); p.line(12, 12, 17, 2, "#6ac89a"); p.ball(12, 14, 3, 5, "#3f9a70", "#8ae0b0", "#1f5a44"); p.disc(12, 9, 2, "#6ac89a"); p.poly([[10, 19], [14, 19], [12, 23]], "#3f9a70"); }),
  icon(509, (p) => { p.ball(9, 9, 6, 7, "#b8ff8a", "#f4ffe8", "#5aa03a"); p.rect(3, 9, 12, 10, "#b8ff8a"); for (const x of [3, 7, 11]) p.poly([[x, 19], [x + 4, 19], [x + 2, 23]], "#b8ff8a"); p.rect(6, 8, 2, 3, "#16321a"); p.rect(10, 8, 2, 3, "#16321a"); p.disc(18, 15, 5, "#f4f0e4"); p.disc(18, 15, 4, "#ffffff"); p.line(18, 15, 18, 12, "#16121f"); p.line(18, 15, 20, 16, "#e8443a"); }),
  icon(510, (p) => { p.ball(12, 6, 9, 4, "#8a8494", "#c8c4d0", "#5a5468"); p.rect(5, 5, 2, 2, "#16121f"); p.rect(17, 2, 3, 2, "#8a8494"); for (const x of [6, 15]) { p.rect(x, 9, 4, 10, "#c8503a"); p.rect(x, 9, 1, 10, "#f08a6a"); p.rect(x - 1, 8, 6, 4, "#e8705a"); } p.rect(5, 19, 14, 4, "#a83a30"); p.rect(10, 15, 4, 5, "#c8503a"); }),
  icon(511, (p) => { p.ball(12, 12, 5, 5, "#8a5ad8", "#d8c0ff", "#4a2a8a"); for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; if (i % 3) p.set(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 6, "#b48aff"); } p.ball(20, 8, 2.5, 2.5, "#7ae0ff", "#ffffff", "#3a7ab0"); p.ball(4, 16, 2.5, 2.5, "#ffb0d8", "#ffffff", "#a85a8a"); p.ball(16, 18, 2, 2, "#ff6a4a", "#ffd8a0", "#a02a2a"); }),
]);
