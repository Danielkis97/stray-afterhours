// Everything soft in the city gives way: to the wind, to whoever runs through it, to a blast and to the stroke of the
// bell. A crown that was hit swings to and fro until it is quiet again, and loses a few leaves. Looks only, the run never asks.
import type { Sprite } from "./props";
import { LEAF, cssOf } from "./dressing";
import { vn } from "./noise";
import { pen } from "./surface";

const PLANT = /^(tree|bush|planter|potted)$|^w_(oak|birch|maple|cherry|willow|bamboo|fir|snowfir|palm|apple|blossom|mangrove|fern|shrub|grassclump|flowers|reed|vine|sunflower|moonflower|wheat|corn|flowerbed)/;
const SOFT = /^w_(reed|wheat|grassclump|flowers|fern|moonflower|blossom|corn|sunflower)/; // gives way when one walks through
const MOST = 12, LEAVES = 70, FAST = 430;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

const bends = new WeakMap<HTMLCanvasElement, (HTMLCanvasElement | undefined)[]>();
/** The same picture with its head `by` pixels aside (at most 8), its foot where it was. Whole rows in whole pixels, every bend is painted once. */
export function leaning(img: HTMLCanvasElement, ay: number, by: number, trunk: boolean) {
  let l = bends.get(img); if (!l) bends.set(img, (l = [])); const hit = l[by + 8]; if (hit) return hit;
  const c = document.createElement("canvas"); c.width = img.width + 16; c.height = img.height; const x = pen(c); x.imageSmoothingEnabled = false; let from = 0, was = 99;
  const off = (r: number) => Math.round(by * Math.pow(clamp((ay - r) / ay), trunk ? 1.9 : 1.4));
  for (let r = 0; r <= img.height; r++) { const o = r < img.height ? off(r) : 98; if (o === was) continue; if (was < 98) x.drawImage(img, 0, from, img.width, r - from, 8 + was, from, img.width, r - from); from = r; was = o; }
  l[by + 8] = c; return c;
}

type Puff = { x: number; y: number; t: number; reach: number; k: number };
type Leaf = { x: number; y: number; z: number; vx: number; t: number; p: number; c: string };
export type Walker = { x: number; y: number };
/** The stroke of the bell on its way (gfx/moonlight). */
export type Front = { x: number; y: number; r: number; k: number } | null | undefined;

export class Breeze {
  private t = 0; private gale = 0.3; private puffs: Puff[] = []; private leaves: Leaf[] = []; private felt = new WeakSet<object>();
  private toll: Front = null; private who: Walker[] = [];
  /** Once a frame. `who`: whoever runs about here, soft things give way to them. */
  step(dt: number, sky: string, toll: Front, who: Walker[]) {
    this.t += dt; this.toll = toll; this.who = who; this.gale += ((sky === "rain" ? 0.8 : sky === "mist" ? 0.14 : 0.36) - this.gale) * Math.min(1, dt);
    for (const p of this.puffs) p.t += dt; if (this.puffs.length && this.puffs[0].t > 2.2) this.puffs.shift();
    for (let i = this.leaves.length - 1; i >= 0; i--) { const l = this.leaves[i]; l.t += dt; l.z -= dt * 17; l.vx += (-14 * this.gale - 4 - l.vx) * Math.min(1, dt * 1.6); l.x += (l.vx + Math.sin(l.t * 4 + l.p) * 13) * dt; if (l.z <= 0) { l.z = 0; l.vx = 0; if (l.t > 9) this.leaves.splice(i, 1); else l.x -= Math.sin(l.t * 4 + l.p) * 13 * dt; } }
  }
  /** A blast. `of` is what caused it: the same one counts only once. */
  push(of: object, x: number, y: number, size: number) {
    if (this.felt.has(of)) return; this.felt.add(of); if (this.puffs.length >= MOST) this.puffs.shift(); this.puffs.push({ x, y, t: 0, reach: 40 + size * 2.1, k: clamp(size / 26, 1.6, 7) });
  }
  /** How far a thing at this point is pushed aside right now, in pixels: each front runs outward, and what it has passed swings to rest. */
  at(x: number, y: number) {
    let v = 0;
    for (const p of this.puffs) { const dx = x - p.x, d = Math.hypot(dx, (y - p.y) * 1.3), u = p.t - d / FAST; if (d < p.reach && u > 0) v += (dx < 0 ? -1 : 1) * p.k * (1 - d / p.reach) * swing(u); }
    const q = this.toll; if (q) { const dx = x - q.x, u = (q.r - Math.hypot(dx, (y - q.y) * 1.25)) / 640; if (u > 0) v += (dx < 0 ? -1 : 1) * 4.6 * q.k * swing(u); }
    return v;
  }
  /** What hangs on a chain feels only the big blasts, and only the strongest of them: in pixels aside. In a crowd of small ones it hangs still. */
  knock(x: number, y: number) {
    let v = 0;
    for (const p of this.puffs) { if (p.k < 2.4) continue; const dx = x - p.x, d = Math.hypot(dx, (y - p.y) * 1.3), u = p.t - d / FAST; if (d >= p.reach || u <= 0) continue; const w = (dx < 0 ? -1 : 1) * p.k * (1 - d / p.reach) * swing(u); if (Math.abs(w) > Math.abs(v)) v = w; }
    return clamp(v * 1.3, -6, 6);
  }
  /** Strength of the wind here, 0 (still) to 1: gusts are patches that travel from right to left. */
  wind(x: number, y: number) { const n = vn(x + this.t * 74, y * 1.5 + this.t * 9, 210, 3) * 0.75 + vn(x + this.t * 96, y * 1.4, 71, 4) * 0.25; return clamp((n - 0.47) * 4.2) * this.gale + 0.05; }
  /** The picture of a thing as it stands right now. What is not a plant comes back as it is. */
  bend<S extends Pick<Sprite, "img" | "ax" | "ay" | "emit">>(kind: string, x: number, y: number, s: S, variant = 0): S {
    if (!PLANT.test(kind)) return s;
    const soft = SOFT.test(kind), pot = kind === "planter" || kind === "potted", tree = !soft && s.img.height > 44, g = this.wind(x, y), ph = x * 0.07 + y * 0.05, hit = this.at(x, y);
    let by = -(g * (tree ? 2.6 : 5)) + Math.sin(this.t * (tree ? 1.5 : 2.6) + ph) * (tree ? 0.55 : 0.8) * (0.5 + g) + hit * (tree ? 0.7 : 1);
    if (soft) for (const w of this.who) { const dx = x - w.x, dy = (y - w.y) * 1.6; if (dx > 20 || dx < -20 || dy > 20 || dy < -20) continue; const d = Math.hypot(dx, dy); if (d < 20) { by += (dx >= 0 ? 1 : -1) * (1 - d / 20) * 6; break; } }
    if (tree && Math.abs(hit) > 1.4 && this.leaves.length < LEAVES && Math.random() < 0.16) { const l = LEAF[variant % LEAF.length]; this.leaves.push({ x: x + (Math.random() - 0.5) * s.img.width * 0.7, y: y + Math.random() * 10 - 2, z: s.ay * (0.45 + Math.random() * 0.4), vx: hit * 9, t: 0, p: Math.random() * 6.28, c: cssOf(l[Math.floor(Math.random() * l.length)]) }); }
    const m = pot ? 3 : 7, b = Math.round(clamp(by * (pot ? 0.5 : 1), -m, m)); if (!b) return s;
    return { ...s, img: leaning(s.img, s.ay, b, tree || pot), ax: s.ax + 8, emit: s.emit && leaning(s.emit, s.ay, b, tree || pot) };
  }
  /** Leaves in the air and just come down, before the light falls on them. */
  draw(c: CanvasRenderingContext2D, X: (v: number) => number, Y: (v: number) => number) {
    for (const l of this.leaves) { if (l.z <= 0 && l.t > 7.5 && Math.floor(l.t * 9) % 2) continue; const flat = Math.sin(l.t * 5 + l.p) > 0; c.fillStyle = l.c; c.fillRect(X(l.x), Y(l.y - l.z), l.z <= 0 || flat ? 2 : 1, l.z <= 0 || flat ? 1 : 2); }
  }
  get falling() { return this.leaves.length; }
}
/** Pushed hard at once, then to and fro, a little less each time. */
const swing = (u: number) => (u > 2 ? 0 : Math.min(1, u * 14) * Math.exp(-u * 2.6) * Math.cos(u * 9.5));
