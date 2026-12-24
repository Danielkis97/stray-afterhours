// How rivals look (rules in game/rivals): the other Strays in their own figures, with the same awakening the player has.
// A dark red edge and a hot ring say "enemy", a light edge says "friend". Drawing only.
import { ctxText } from "./font";
import { mix } from "./pixel";
import { atlasFrame } from "./streetatlas";
import { lookFor } from "./look";
import { SKILLS, CLASSES, type ClassId } from "../data/content";
import { RIVAL_COLOR, RIVAL_HOLD, type Rivals } from "../game/rivals";
import { speciesAtlas, SP_FOOT, SP_FPS, SP_FRAMES, type SpAnim, type SpeciesId } from "./species";
import type { Run } from "../game/run";
import type { Enemy } from "../game/types";
import { pen } from "./surface";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
type On = (x: number, y: number, m: number) => boolean;
const flat = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
function tint(img: HTMLCanvasElement, col: string) {
  let m = flat.get(img); if (!m) flat.set(img, (m = new Map())); const hit = m.get(col); if (hit) return hit;
  const o = document.createElement("canvas"); o.width = img.width; o.height = img.height; const c = pen(o);
  c.drawImage(img, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = col; c.fillRect(0, 0, o.width, o.height); m.set(col, o); return o;
}
export const rivalLook = (id: ClassId, up: boolean) => lookFor(id, up ? 3 : 1, SKILLS[CLASSES[id].start].element ?? "none");
const frame = (id: ClassId, up: boolean, anim: SpAnim, t: number, loop = false) => { const f = speciesAtlas(id as SpeciesId, rivalLook(id, up)).frames[anim], k = Math.max(0, Math.floor(t * SP_FPS[anim])); return f[loop ? k % f.length : Math.min(f.length - 1, k)]; };

function body(c: Ctx, img: HTMLCanvasElement, x: number, y: number, face: number, edge: string, flash = false) {
  c.save(); c.translate(x, y - SP_FOOT); if (face < 0) c.scale(-1, 1); const w = -img.width / 2, d = tint(img, "#0d0a16"), e = tint(img, edge);
  for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) c.drawImage(d, w + i, j);
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(e, w + i, j);
  c.drawImage(flash ? tint(img, "#fff6e8") : img, w, 0); c.restore();
}
function ring(c: Ctx, x: number, y: number, r: number, col: string, k: number, t: number) {
  const n = Math.round(r * 1.7);
  for (let i = 0; i < n; i++) { const full = i / n < k; if (!full && (i + Math.floor(t * 9)) % 6 > 2) continue; const a = (i / n) * Math.PI * 2 - Math.PI / 2, s = full ? 3 : 2; c.fillStyle = full ? "#ffffff" : col; c.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r * 0.62) - 1, s, s); }
}
const ghosts: { img: HTMLCanvasElement; x: number; y: number; face: number; t: number; col: string }[] = [];
let ghostT = 0;

/** The rival as an enemy: picks the frame from what the fight is doing. */
export function drawRival(c: Ctx, X: Num, Y: Num, e: Enemy, rv: Rivals, t: number) {
  const f = rv.foe; if (!f || f.e !== e) return;
  const b = e.boss!, up = b.phase > 0, x = X(e.x), y = Y(e.y), z = Math.round(b.z ?? 0), col = RIVAL_COLOR[f.id];
  const swing = SP_FRAMES.attack / SP_FPS.attack;
  const img = e.state === 9 ? frame(f.id, up, up ? "ult" : "idle", up ? 1.3 - e.t : t, !up)
    : e.state === 1 ? frame(f.id, up, "attack", Math.min(swing * 0.34, Math.max(0, 0.6 - e.t)))
    : e.state === 2 ? frame(f.id, up, "attack", swing * 0.4 + (f.t % 10 > 0 ? Math.max(0, 0.6 - e.t) : 0))
    : e.state === 3 ? frame(f.id, up, z > 4 ? "ult" : "dash", t, z <= 4) : frame(f.id, up, "run", t, true);
  c.globalAlpha = 0.4; c.fillStyle = "#05040c"; c.beginPath(); c.ellipse(x, y, z > 4 ? 7 : 11, z > 4 ? 3 : 4.5, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  ring(c, x, y, 17, "#ff3a4a", 0, e.tell ? t * 3 : t);
  if ((e.state === 3 || up) && t - ghostT > 0.05) { ghostT = t; ghosts.push({ img, x: e.x, y: e.y - z, face: e.face, t, col }); if (ghosts.length > 10) ghosts.shift(); }
  for (const g of ghosts) { const a = 0.42 - (t - g.t) * 1.6; if (a <= 0 || t < g.t) continue; c.save(); c.globalAlpha = a; c.translate(X(g.x), Y(g.y) - SP_FOOT); if (g.face < 0) c.scale(-1, 1); c.drawImage(tint(g.img, g.col), -g.img.width / 2, 0); c.restore(); }
  c.globalAlpha = 1;
  body(c, img, x, y - z, e.face, e.tell && Math.floor(t * 14) % 2 ? "#ffffff" : "#ff3a4a", e.flash > 0);
}
export function rivalGround(c: Ctx, X: Num, Y: Num, rv: Rivals, t: number, on: On) {
  const d = rv.down; if (!d || !on(d.x, d.y, 160)) return;
  ring(c, X(d.x), Y(d.y), 26, RIVAL_COLOR[d.id], d.hand / RIVAL_HOLD, t); ring(c, X(d.bx), Y(d.by), 26, "#ffcf4a", d.take / RIVAL_HOLD, t);
}
export function rivalObjects(list: (y: number, draw: () => void) => void, c: Ctx, X: Num, Y: Num, rv: Rivals, t: number, on: On) {
  const d = rv.down, f = rv.friend;
  if (d && on(d.x, d.y, 60)) list(d.y, () => { // on one knee: the figure sinks and tips forward
    const img = frame(d.id, false, "die", 0.28), x = X(d.x), y = Y(d.y); c.globalAlpha = 0.4; c.fillStyle = "#05040c"; c.beginPath(); c.ellipse(x, y, 12, 4.5, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    body(c, img, x, y, d.bx > d.x ? 1 : -1, "#fff2c8");
  });
  if (d && on(d.bx, d.by, 40)) list(d.by, () => { const s = atlasFrame("chest"), x = X(d.bx), y = Y(d.by), hop = d.t < 0.6 ? Math.round(Math.sin((d.t / 0.6) * Math.PI) * 26) : 0;
    if (s) c.drawImage(s.img, x - s.ax, y - s.ay - hop); else { c.fillStyle = "#16121f"; c.fillRect(x - 9, y - 13 - hop, 18, 14); c.fillStyle = "#a8703a"; c.fillRect(x - 8, y - 12 - hop, 16, 12); c.fillStyle = "#ffcf4a"; c.fillRect(x - 2, y - 8 - hop, 4, 4); } });
  if (f && on(f.x, f.y, 70)) list(f.y, () => {
    const x = X(f.x), y = Y(f.y), img = f.state === "hit" ? frame(f.id, true, "attack", f.t) : f.state === "bye" ? frame(f.id, true, "victory", f.t) : frame(f.id, true, f.cd > 0 ? "run" : "dash", t, true);
    c.globalAlpha = 0.4; c.fillStyle = "#05040c"; c.beginPath(); c.ellipse(x, y, 11, 4.5, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    ring(c, x, y, 16, RIVAL_COLOR[f.id], 0, t); body(c, img, x, y, f.face, "#e8fff4");
  });
}
export function rivalLights(lights: { x: number; y: number; r: number; color: string; a?: number; own?: boolean }[], rv: Rivals) {
  const at = (x: number, y: number, r: number, color: string, a: number) => lights.push({ x, y, r, color, a, own: true });
  if (rv.foe) { const e = rv.foe.e; at(e.x, e.y - 16, e.boss!.phase ? 120 : 84, RIVAL_COLOR[rv.foe.id], 0.75); at(e.x, e.y - 14, 46, "#fff4e0", 0.8); }
  if (rv.down) { at(rv.down.x, rv.down.y - 12, 70, "#fff0d0", 0.8); at(rv.down.bx, rv.down.by - 6, 60, "#ffcf4a", 0.8); }
  if (rv.friend) { at(rv.friend.x, rv.friend.y - 14, 90, RIVAL_COLOR[rv.friend.id], 0.8); at(rv.friend.x, rv.friend.y - 14, 40, "#fff4e0", 0.7); }
}
export function rivalWords(c: Ctx, X: Num, Y: Num, rv: Rivals, run: Run, t: number) {
  const say = (s: string, x: number, y: number, col: string) => { ctxText(c, s, Math.round(x - s.length * 2) + 1, y + 1, "#16121f"); ctxText(c, s, Math.round(x - s.length * 2), y, col); };
  const d = rv.down; if (!d || d.t < 0.6 || run.phase !== "play") return;
  const bob = Math.round(Math.sin(t * 5)); say("SHAKE HANDS", X(d.x), Y(d.y) - 56 + bob, mix(RIVAL_COLOR[d.id], "#ffffff", 0.3)); say("TAKE THE BAG", X(d.bx), Y(d.by) - 34 - bob, "#ffcf4a");
}
const pics = new Map<string, string>();
/** For the interface: the figure in a pose, cut to what is painted. */
/** The awakened rival standing, without the ring of light behind it (for the band of gfx/cutin). */
export const rivalStand = (id: ClassId) => speciesAtlas(id as SpeciesId, { ...rivalLook(id, true), rank: 2 }).frames.idle[0];
export function rivalPicture(id: ClassId, mode: "stand" | "strike" | "dark" = "stand", up = false): string {
  const key = `${id}${mode}${up}`, hit = pics.get(key); if (hit) return hit;
  let img = mode === "strike" ? frame(id, up, "attack", (SP_FRAMES.attack / SP_FPS.attack) * 0.5) : frame(id, up, "idle", 0); if (mode === "dark") img = tint(img, "#05050c");
  const g = document.createElement("canvas"); g.width = img.width; g.height = img.height; const x = g.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0);
  const a = x.getImageData(0, 0, g.width, g.height).data; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let j = 0; j < g.height; j++) for (let i = 0; i < g.width; i++) if (a[(j * g.width + i) * 4 + 3] > 60) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; pen(o).drawImage(img, -x0, -y0); const url = o.toDataURL(); pics.set(key, url); return url;
}
