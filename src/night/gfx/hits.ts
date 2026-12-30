// What a blow does to a body in the picture. Drawing only: it reads the run and never writes to it.
//  - All of the body goes a part of the way to pale at once, so that a hit is read without looking for it, and far more on the side the blow came from,
//    on the pixels that face it (their direction lies in their colours, gfx/form), with a bright edge of two pixels: a few boxes
//    for the light on the graphics card (gfx/gpu, BLOW), and a sheet with whoever is struck, so that nobody else is lit. Without that light the
//    pale flash of game/render stays as it is, and the hard glint is left out; the pieces fly in both.
//  - What he is made of answers: sparks and a hard glint, a splash, tufts, splinters. A pool of its own, whole pixels, no picture to be painted.
//  - A keeper who winds up is lit out of himself, further and further, in his colour.
//  - The last blow: his last pose stands in that light for as long as the night holds its breath, then he falls as ever.
import { ELEMENT_COLOR, type EnemyKind } from "../data/content";
import type { Enemy, Shot } from "../game/types";
import type { Run } from "../game/run";
import { read } from "./form";
import type { Occluder } from "./gpu";
import { pen, pixelsOf, surface } from "./surface";

type Pen = CanvasRenderingContext2D;
export type Stuff = "metal" | "glass" | "stone" | "wet" | "fur" | "cloth" | "plume" | "haze";
/** What a body is made of: where it is dull, and where its picture carries the mark for shiny. */
export const STUFF: Record<EnemyKind, readonly [Stuff, Stuff]> = {
  rat: ["fur", "fur"], roach: ["stone", "stone"], pigeon: ["plume", "plume"], chihuahua: ["fur", "metal"], hound: ["fur", "metal"], skunk: ["fur", "fur"], slinger: ["cloth", "glass"], seagull: ["plume", "plume"], plaguerat: ["fur", "wet"],
  bandit: ["fur", "metal"], hypeman: ["cloth", "metal"], bruiser: ["fur", "metal"], crow: ["plume", "plume"], possum: ["fur", "fur"], drone: ["metal", "metal"], catcher: ["cloth", "metal"], bulldog: ["fur", "metal"], shaman: ["fur", "metal"],
  sniper: ["cloth", "metal"], officer: ["cloth", "metal"], moth: ["plume", "plume"], gator: ["wet", "wet"], spotlight: ["metal", "glass"], k9: ["metal", "metal"], wisp: ["haze", "haze"], ghostcat: ["haze", "haze"], mimic: ["metal", "metal"],
  goldrat: ["metal", "metal"], skater: ["cloth", "metal"], bomber: ["plume", "metal"], tagger: ["cloth", "metal"], sludge: ["wet", "wet"], lamprey: ["wet", "wet"], kettle: ["metal", "metal"], guest: ["cloth", "wet"], conductor: ["cloth", "metal"],
  nest: ["wet", "wet"], rival: ["cloth", "metal"], sheep: ["fur", "metal"], cart: ["metal", "metal"], tollman: ["cloth", "metal"], lookout: ["metal", "metal"], mortar: ["metal", "metal"], radio: ["metal", "metal"], stash: ["stone", "metal"],
  windup: ["metal", "metal"], ticker: ["metal", "metal"], yesterhound: ["haze", "metal"], dancer: ["stone", "metal"], turnback: ["metal", "metal"], gnomon: ["stone", "metal"], secondhand: ["cloth", "metal"], regulator: ["metal", "metal"],
  ratking: ["fur", "metal"], dogcatcher: ["cloth", "metal"], fatcat: ["cloth", "metal"], gatorking: ["wet", "wet"], pigeonqueen: ["plume", "metal"], silverback: ["fur", "metal"], madamenine: ["fur", "metal"], scrapjaw: ["metal", "metal"],
  mothmother: ["plume", "metal"], landlord: ["cloth", "metal"], broodmother: ["wet", "wet"], winder: ["metal", "metal"],
};
/** Where a keeper's blow gathers: so far before his feet (he looks to the right) and so far above them. */
export const HEART: Partial<Record<EnemyKind, readonly [number, number]>> = {
  ratking: [-34, 70], dogcatcher: [38, 74], fatcat: [8, 46], gatorking: [54, 28], pigeonqueen: [4, 84], silverback: [22, 52], madamenine: [26, 44], scrapjaw: [8, 70], mothmother: [0, 68], landlord: [6, 66], broodmother: [40, 100], winder: [0, 60],
};
const MAX = 240, KEEPERS = 4, BITS = 200, NEW = 10, NEW_FEW = 4, BITS_FEW = 70;

// ---- the side a blow came from
export type Side = { x: number; y: number; color: string | null; /** burning or poisoned: nobody struck it */ slow: boolean };
/** What may have struck: a shot as it flew in the picture before (r = 0), or a young blast. */
export type Cause = { x: number; y: number; vx: number; vy: number; r: number; color: string | null };
type Body = Pick<Enemy, "x" | "y" | "r" | "vx" | "vy" | "burnT" | "poisonT"> & { boss?: unknown };
/**
 * The way from the body to where the blow came from, over the ground, of length one. The push it got is the surest sign (keepers and
 * structures get none), then a shot that flew right past it, then a blast it stands in, and else whoever fights here.
 */
export function sideOf(e: Body, was: { vx: number; vy: number } | null, causes: readonly Cause[], n: number, px: number, py: number, dt: number, out: Side): Side {
  let best = 1e9, x = 0, y = 0; out.color = null; out.slow = false; // best: a distance squared
  for (let i = 0; i < n; i++) {
    const c = causes[i], rx = e.x - c.x, ry = e.y - c.y, d0 = rx * rx + ry * ry;
    if (c.r > 0) { const R = c.r + e.r; if (d0 < R * R && 1600 + d0 < best) { best = 1600 + d0; x = -rx; y = -ry; out.color = c.color; } continue; }
    if (d0 > 8100) continue; // nothing flies further than that between two pictures
    const v2 = c.vx * c.vx + c.vy * c.vy, t = v2 > 1 ? Math.max(0, Math.min(dt * 2 + 0.03, (rx * c.vx + ry * c.vy) / v2)) : 0, qx = rx - c.vx * t, qy = ry - c.vy * t, d = qx * qx + qy * qy, R = e.r + 12;
    if (d < R * R && d < best) { best = d; out.color = c.color; if (v2 > 1600) { x = -c.vx; y = -c.vy; } else { x = -rx; y = -ry; } }
  }
  if (was) { const ux = e.vx - was.vx * 0.9, uy = e.vy - was.vy * 0.9; if (ux * ux + uy * uy > 196) { x = -ux; y = -uy; best = 0; } }
  if (best === 1e9) {
    if (!e.boss && (e.burnT > 0 || e.poisonT > 0)) { out.slow = true; out.color = e.burnT > 0 ? ELEMENT_COLOR.fire : ELEMENT_COLOR.toxic; out.x = 0; out.y = 1; return out; } // the flames lick up at him
    x = px - e.x; y = py - e.y;
  }
  const l = Math.hypot(x, y); if (l < 0.01) { out.x = 0; out.y = 1; } else { out.x = x / l; out.y = y / l; }
  return out;
}

// ---- where on the picture it struck
export type Touch = { x: number; shiny: boolean; r: number; g: number; b: number };
/** `rows` lines of a picture, `w` wide: from the edge on the side of the blow inwards to the first pixels of the body, their colour, and whether they shine. `side`: -1 (left) to 1, 0 is the middle. */
export function touch(px: Uint32Array, w: number, rows: number, side: number, out: Touch): Touch | null {
  const mid = (rows >> 1) * w; let a = -1, b = -1; for (let i = 0; i < w; i++) if (px[mid + i] >>> 24 > 200) { if (a < 0) a = i; b = i; }
  if (a < 0) return null;
  const step = side < 0 ? 1 : -1, c = (a + b) / 2; let x = Math.round(c + ((b - a) / 2) * Math.max(-1, Math.min(1, side * 1.15))); while (x >= a && x <= b && !(px[mid + x] >>> 24 > 200)) x += step;
  let n = 0, s = 0, r = 0, g = 0, l = 0;
  for (let j = 0; j < rows; j++) for (let i = Math.max(0, x - 3); i <= Math.min(w - 1, x + 3); i++) { const q = px[j * w + i]; if (q >>> 24 < 200 || Math.max(q & 255, (q >>> 8) & 255, (q >>> 16) & 255) < 40) continue; n++; r += q & 255; g += (q >>> 8) & 255; l += (q >>> 16) & 255; const [v, m] = read(q); if (m < 3 && v > 31) s++; }
  out.x = x; out.shiny = s * 2 > n; out.r = n ? r / n : 150; out.g = n ? g / n : 140; out.b = n ? l / n : 150; return out;
}

/** The same, remembered for every picture: a crowd is struck on the same few places over and over. Every second row, five sides. A small picture is read whole and once, of a keeper only the rows. */
const felt = new WeakMap<HTMLCanvasElement, Map<number, Touch | null>>();
function feel(img: HTMLCanvasElement, row: number, side: number): Touch | null {
  const w = img.width, r = Math.min(row & ~1, img.height - 3), s = Math.round(Math.max(-1, Math.min(1, side)) * 2), key = r * 8 + s + 2; let all = felt.get(img); if (!all) felt.set(img, (all = new Map()));
  let t = all.get(key); if (t !== undefined) return t;
  t = touch(w * img.height <= 9216 ? pixelsOf(img).subarray(r * w, (r + 3) * w) : new Uint32Array(pen(img).getImageData(0, r, w, 3).data.buffer), w, 3, s / 2, { x: 0, shiny: false, r: 0, g: 0, b: 0 }); all.set(key, t); return t;
}

const SPARK = 0, GLINT = 1, DROP = 2, TUFT = 3, CHIP = 4, PLUME = 5, HAZE = 6;
/** What flies off, and how much of it. */
const ANSWER: Record<Stuff, readonly [kind: number, n: number, glint: string | null]> = { metal: [SPARK, 5, "#ffd890"], glass: [CHIP, 4, "#c8f4ff"], stone: [CHIP, 4, null], wet: [DROP, 6, null], fur: [TUFT, 4, null], cloth: [TUFT, 3, null], plume: [PLUME, 3, null], haze: [HAZE, 3, null] };
const NIGHT = new Set([SPARK, GLINT, HAZE]); // these shine by themselves and are drawn over the light
const hex = (r: number, g: number, b: number) => "#" + ((1 << 24) | (Math.min(255, Math.round(r)) << 16) | (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(b))).toString(16).slice(1);
const seen01 = new Map<string, readonly [number, number, number]>();
const rgb = (c: string) => { let v = seen01.get(c); if (!v) seen01.set(c, (v = /^#[0-9a-f]{6}/i.test(c) ? [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255] : [1, 0.94, 0.82])); return v; };

type Seen = { t: number; /** when he was last looked at */ at: number; flash: number; vx: number; vy: number; side: Side; pic: Pic | null };
type Pic = { img: HTMLCanvasElement; ax: number; ay: number; w: number; face: number; scale: number; lift: number };
/** How a sprite stands: its canvas, the foot point in it, and how wide and tall the body is. */
export type Stance = { ax: number; ay: number; /** how wide the light may reach: the whole sprite while he strikes */ reach: number; /** how wide the whole sprite is, in the game's pixels */ w: number; high: number; scale: number; lift: number; seen: boolean };

export class Hits {
  /** For the light: ten numbers for each blow in the picture (foot x y, half width, height; colour, how far all of him goes to pale; the side it comes from, as long as it is strong), and for each wind-up. */
  readonly list = new Float32Array(MAX * 10); n = 0; readonly winds = new Float32Array(KEEPERS * 10); wn = 0;
  /** Whoever is lit in this picture, as he was drawn, in the order he was drawn. */
  sheet: HTMLCanvasElement | null = null; private ink: Pen | null = null; private clean = false; private turned = 1; private full = false; /** Whoever is drawn next is lit: hand him over with `body`. */ own = false; private clock = 0;
  private foes = new WeakMap<object, Seen>(); private causes: Cause[] = []; private count = 0; private ox = 0; private oy = 0; private dt = 0; private fresh = 0; private few = false; private soft = 1;
  private at: { x: number; y: number } = { x: 0, y: 0 }; private lasts = new Map<string, { seen: Seen; e: Enemy }>(); private falls = new WeakMap<object, Seen>();
  // The pool. x, y: the place on the ground; h: how high over it.
  private live = 0; private next = 0; private alive = 0; private kind = new Uint8Array(BITS); private x = new Float32Array(BITS); private y = new Float32Array(BITS); private h = new Float32Array(BITS); private vx = new Float32Array(BITS); private vy = new Float32Array(BITS); private vh = new Float32Array(BITS); private life = new Float32Array(BITS); private max = new Float32Array(BITS); private col: string[] = Array(BITS).fill("#ffffff"); private pale: string[] = Array(BITS).fill("#ffffff");
  /** For tests and measuring. */
  get flying() { let n = 0; for (let i = 0; i < BITS; i++) if (this.life[i] > 0) n++; return n; }

  /** Once per picture, before anybody is drawn. `calm`: soft flashes are asked for. */
  begin(run: Run, r: { ox: number; oy: number; w: number; h: number; full: boolean }, dt: number, low: boolean, calm: boolean) {
    this.n = this.wn = 0; this.own = this.clean = false; this.full = r.full; this.ox = r.ox; this.oy = r.oy; this.dt = dt; this.clock += dt; this.fresh = 0; this.few = low || run.enemies.length > 60; this.soft = calm ? 0.5 : 1; this.at.x = run.px; this.at.y = run.py;
    if (r.full && (this.sheet?.width !== r.w || this.sheet.height !== r.h)) { this.sheet = surface(r.w, r.h); this.ink = this.sheet.getContext("2d")!; this.ink.imageSmoothingEnabled = false; }
    for (const p of run.particles) if ((p.kind === "boom" || p.kind === "ring" || p.kind === "flash") && p.max - p.life < 0.09 && p.size > 12) this.cause(p.x, p.y, 0, 0, p.size, p.color);
  }
  /** Once per picture, when everybody is drawn: what flies now may have struck by the next one. */
  end(run: Run) { this.count = 0; for (const s of run.shots) if (!s.hostile) this.cause(s.x, s.y, s.vx, s.vy, 0, s.el ? ELEMENT_COLOR[s.el as NonNullable<Shot["el"]>] : null); }
  private cause(x: number, y: number, vx: number, vy: number, r: number, color: string | null) {
    if (this.count >= 260) return; const c = this.causes[this.count] ?? (this.causes[this.count] = { x: 0, y: 0, vx: 0, vy: 0, r: 0, color: null }); this.count++; c.x = x; c.y = y; c.vx = vx; c.vy = vy; c.r = r; c.color = color;
  }
  private box(d: Float32Array, i: number, x: number, y: number, half: number, high: number, r: number, g: number, b: number, wind: number, ex: number, ey: number) {
    const o = i * 10; d[o] = x; d[o + 1] = y; d[o + 2] = half; d[o + 3] = high; d[o + 4] = r; d[o + 5] = g; d[o + 6] = b; d[o + 7] = wind; d[o + 8] = ex; d[o + 9] = ey; this.own = true;
  }
  private blow(x: number, y: number, half: number, high: number, all: number, side: number, q: Side) {
    if (!this.full || this.n >= MAX) return; const c = q.color ? rgb(q.color) : null, w = c ? 0.45 : 0;
    this.box(this.list, this.n++, x, y, half, high, 1 - w + w * (c ? c[0] : 0), 0.96 * (1 - w) + w * (c ? c[1] : 0), 0.9 * (1 - w) + w * (c ? c[2] : 0), all, q.x * side, q.y * side);
  }
  /** How strong the blow still is: whole for two pictures at sixty a second, less than half in the third. In calm light it comes in two steps and goes evenly. */
  private power(flash: number) { const end = this.few ? 0.012 : -0.06; return this.soft === 1 ? (flash > 0.028 ? 1 : 0.42) : 0.5 * Math.min(1, (0.075 - flash) / 0.03) * Math.max(0, Math.min(1, (flash - end) / (0.04 - end))); }
  /** Right after a figure was drawn, with the same numbers (its foot, mirrored and enlarged by, where the picture lies): whoever is lit in this picture is laid on the sheet as well. */
  body(img: HTMLCanvasElement, X: number, Y: number, sx: number, sy: number, x: number, y: number, w: number, h: number) {
    if (!this.own) return; this.own = false; const m = this.ink; if (!m) return;
    if (!this.clean) { this.clean = true; this.turned = 1; m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, this.sheet!.width, this.sheet!.height); }
    if (sy !== 1) { m.setTransform(sx, 0, 0, sy, X, Y); m.drawImage(img, x, y, w, h); this.turned = 0; return; }
    if (this.turned !== sx) { m.setTransform(sx, 0, 0, 1, 0, 0); this.turned = sx; } // in a heap most look the same way: one turn for many
    if (img.width === w) m.drawImage(img, X * sx + x, Y + y); else m.drawImage(img, X * sx + x, Y + y, w, h);
  }
  /** A faint glow laid over a keeper who winds up belongs to his picture: without it on the sheet, too, none of these pixels would be his any more. */
  over(img: HTMLCanvasElement, x: number, y: number, w: number, h: number, a: number) {
    const m = this.ink; if (!this.clean || !m) return; m.setTransform(1, 0, 0, 1, 0, 0); this.turned = 1; m.globalCompositeOperation = "lighter"; m.globalAlpha = a; m.drawImage(img, x, y, w, h); m.globalAlpha = 1; m.globalCompositeOperation = "source-over";
  }
  /** Everybody, as he is drawn: x, y his foot point in the picture. Says to which side the blow shoves him (-1, 1), 0 if none. */
  foe(e: Enemy, img: HTMLCanvasElement, s: Stance, x: number, y: number): number {
    let v = e.boss || e.flash > -0.06 ? this.foes.get(e) : undefined; const lit = e.flash > (this.few && !e.boss ? 0.028 : this.soft === 1 || this.few ? 0.012 : -0.05); // three pictures at sixty a second, two in a crowd, longer and softer in calm light
    if (!v) { if (!lit && !e.boss) return 0; this.foes.set(e, (v = { t: 0, at: -9, flash: -1, vx: 0, vy: 0, side: { x: 0, y: 1, color: null, slow: false }, pic: null })); } // most of a crowd is not struck and costs nothing
    const struck = lit && (e.flash > v.flash || this.clock - v.at > 0.1); if (struck) { const f = Math.pow(0.0015, Math.max(0, this.clock - v.at - this.dt)); v.vx *= f; v.vy *= f; } // nobody looked at him since he was last lit: his push has faded meanwhile, as in game/ai
    if (struck) sideOf(e, e.def.boss || e.def.structure ? null : v, this.causes, this.count, this.at.x, this.at.y, this.dt, v.side);
    v.at = this.clock;
    v.flash = e.flash; v.vx = e.vx; v.vy = e.vy;
    if (e.boss) { const p = v.pic ?? (v.pic = { img, ax: 0, ay: 0, w: 0, face: 1, scale: 1, lift: 0 }); p.img = img; p.ax = s.ax; p.ay = s.ay; p.w = s.w; p.face = e.face; p.scale = s.scale; p.lift = s.lift; const l = this.lasts.get(e.kind); if (l) { l.seen = v; l.e = e; } else this.lasts.set(e.kind, { seen: v, e }); }
    if (!lit) return e.flash > -0.04 && v.flash > -1 && !v.side.slow ? -Math.sign(v.side.x) : 0;
    const q = v.side, k = this.power(e.flash), all = q.slow ? 0.16 : e.boss ? 0.1 : Math.max(0.4, Math.min(0.58, 0.74 - 0.0055 * (s.high + s.reach))); // the smaller he is, the more
    this.blow(x, y, s.reach * s.scale + 3, s.ay * s.scale + s.lift + 6, k * all, k * (q.slow ? 0.45 : e.boss ? 0.62 : 1), q);
    if (struck && !q.slow && s.seen && (this.few ? this.fresh < NEW_FEW && this.alive < BITS_FEW : this.fresh < NEW)) { this.fresh++; this.answer(e, img, s, q); }
    return q.slow ? 0 : -Math.sign(q.x);
  }
  /** A keeper who winds up, `k` from 0 to 1. */
  wind(e: Enemy, x: number, y: number, s: Stance, k: number, color: string, t: number) {
    if (!this.full || k <= 0 || this.wn >= KEEPERS) return; const [hx, hy] = HEART[e.kind] ?? [0, s.high * 0.5], c = rgb(color), top = Math.max(c[0], c[1], c[2], 0.01), w = Math.max(0, k - 0.6) * 1.4; // in the last part it goes to pale: blue light on a blue coat would not be seen
    const a = (0.24 + 0.42 * k) * (k > 0.8 && this.soft === 1 ? 1 + 0.2 * Math.sign(Math.sin(t * 38)) : 1), of = (v: number) => a * ((v / top) * (1 - w) + w); // it beats just before he strikes; in calm light it only grows
    this.box(this.winds, this.wn++, x, y, s.reach * s.scale + 3, s.ay * s.scale + s.lift + 6, of(c[0]), of(c[1]), of(c[2]), -k, hx * (e.face < 0 ? -1 : 1) * s.scale, hy * s.scale + s.lift);
  }
  /** The first moment of a keeper's fall (a particle of the run): his last picture, to be drawn before the light, or null when that moment is over. Asked once per picture. */
  last(p: Run["particles"][number], x: number, y: number): Pic | null {
    if (p.max - p.life > 0.05) return null; let v = this.falls.get(p);
    if (!v) { const l = this.lasts.get(p.text ?? ""); if (!l?.seen.pic) return null; v = l.seen; this.falls.set(p, v); this.lasts.delete(p.text!); sideOf(l.e, null, this.causes, this.count, this.at.x, this.at.y, this.dt, v.side); this.answer(l.e, v.pic!.img, { ax: v.pic!.ax, ay: v.pic!.ay, w: v.pic!.w, reach: 0, high: 110, scale: v.pic!.scale, lift: v.pic!.lift, seen: true }, v.side, 3); }
    v.t += this.dt; const q = v.side, s = v.pic!; this.blow(x, y, Math.max(s.ax, s.w - s.ax) * s.scale + 3, s.ay * s.scale + s.lift + 6, (v.t < 0.1 ? 0.34 : v.t < 0.2 ? 0.22 : 0.1) * this.soft, (v.t < 0.1 ? 1 : v.t < 0.2 ? 0.8 : 0.55) * this.soft, q); return s;
  }
  /** Is this keeper's fall still in its first moment? Then the picture that lies over the light waits. */
  holds(p: Run["particles"][number]) { return p.max - p.life <= 0.05 && this.falls.has(p); }
  /** So that the light knows where his feet are, now that he is no longer among the enemies. */
  stands(run: Run, o: Occluder[]) { for (const p of run.particles) if (p.kind === "corpse" && this.holds(p)) o.push({ x: p.x, y: p.y - 1, r: 20, h: 150, w: 72 }); }

  // ---- what he is made of answers
  private answer(e: Enemy, img: HTMLCanvasElement, s: Stance, q: Side, more = 1) {
    const up = s.high * (0.42 + Math.random() * 0.22) * (e.boss ? 0.9 : 0.85) - q.y * s.high * 0.08, face = e.face < 0 && !e.def.structure ? -1 : 1, z = img.width / s.w, row = Math.round((s.ay - up) * z) - 1; if (row < 0 || row + 3 > img.height) return;
    const t = feel(img, row, q.x * face); if (!t) return;
    let what: Stuff = STUFF[e.kind]?.[t.shiny ? 1 : 0] ?? "cloth", r = t.r, g = t.g, b = t.b, glint: string | null = null;
    if (e.shield) { what = "glass"; glint = ELEMENT_COLOR[e.shield.el]; [r, g, b] = rgb(glint).map((c) => c * 255); } else if (e.freeze > 0) { what = "glass"; r = 176; g = 226; b = 246; }
    const [kind, many, shine] = ANSWER[what], X = e.x + (t.x / z - s.ax) * face * s.scale, h = up * s.scale + s.lift, ground = e.y + q.y * 4, n = Math.max(1, Math.round(many * more * (this.few ? 0.5 : 1))), col = hex(r * 1.08, g * 1.08, b * 1.08), pale = hex(r * 0.55 + 112, g * 0.55 + 112, b * 0.55 + 112), a0 = Math.atan2(q.y, q.x);
    if (shine && this.full) this.put(GLINT, X, ground, h, 0, 0, 0, 0.1, glint ?? shine, "#ffffff");
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / Math.max(1, n - 1) - 0.5) * (n > 1 ? 1.9 : 0) + (Math.random() - 0.5) * 0.5, u = 0.6 + Math.random() * 0.7, c = Math.cos(a), d = Math.sin(a) * 0.6;
      if (kind === SPARK) this.put(SPARK, X, ground, h, c * 150 * u, d * 150 * u, 20 + Math.random() * 70, 0.13 + Math.random() * 0.12, "#ff9a3a", "#ffffff");
      else if (kind === DROP) this.put(DROP, X, ground, h, c * 62 * u, d * 62 * u, 45 + Math.random() * 60, 0.7, what === "wet" ? hex(r * 0.5 + 60, g * 0.5 + 105, b * 0.5 + 112) : col, "#e4fbff");
      else if (kind === CHIP) this.put(CHIP, X, ground, h, c * 78 * u, d * 78 * u, 40 + Math.random() * 60, 0.5, glint ?? col, pale);
      else if (kind === HAZE) this.put(HAZE, X, ground, h, c * 14 * u, d * 14 * u, 16 + Math.random() * 18, 0.42, col, pale);
      else this.put(kind, X, ground, h, c * (kind === PLUME ? 34 : 40) * u, d * 40 * u, 16 + Math.random() * 26, kind === PLUME ? 0.95 : 0.6, col, pale);
    }
  }
  /** Glass out of a window `h` above the pavement at (x, y), `wide` pixels broad. */
  glass(x: number, y: number, h: number, wide: number) {
    this.put(GLINT, x, y, h, 0, 0, 0, 0.12, "#c8f4ff", "#ffffff");
    for (let i = 0; i < 6; i++) this.put(CHIP, x + (Math.random() - 0.5) * wide, y + 1 + Math.random() * 5, h + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 46, 10 + Math.random() * 34, 12 + Math.random() * 40, 0.8 + Math.random() * 0.5, i % 2 ? "#8fb8d8" : "#c8e6f8", "#ffffff");
  }
  private put(kind: number, x: number, y: number, h: number, vx: number, vy: number, vh: number, life: number, col: string, pale: string) {
    const i = this.next; this.next = (i + 1) % BITS; this.kind[i] = kind; this.x[i] = x; this.y[i] = y; this.h[i] = h; this.vx[i] = vx; this.vy[i] = vy; this.vh[i] = vh; this.life[i] = this.max[i] = life; this.col[i] = col; this.pale[i] = pale; this.live = Math.max(this.live, life);
  }
  /** Dull pieces before the light, so that they are as dark as the street; `over`: what shines by itself, after it. Moves them, too. */
  draw(c: Pen, over: boolean, dt: number) {
    if (this.live <= 0) { this.alive = 0; return; } if (over) this.live -= dt; else this.alive = 0; // counted anew in both rounds together
    for (let i = 0; i < BITS; i++) {
      if (this.life[i] <= 0) continue; const kind = this.kind[i]; if (NIGHT.has(kind) !== over) continue; this.alive++;
      const age = 1 - this.life[i] / this.max[i], X = Math.round(this.x[i] - this.ox), Y = Math.round(this.y[i] - this.oy - this.h[i]); this.life[i] -= dt;
      const down = this.h[i] <= 0; if (!down) { this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.h[i] += this.vh[i] * dt; }
      if (kind === SPARK) { // a streak: the head is white, the tail glows out
        this.vh[i] -= 330 * dt; const l = Math.hypot(this.vx[i], this.vy[i] - this.vh[i]) || 1, ux = this.vx[i] / l, uy = (this.vy[i] - this.vh[i]) / l, n = age < 0.3 ? 4 : age < 0.65 ? 3 : 1;
        for (let j = n; j >= 0; j--) { c.fillStyle = j === 0 && age < 0.6 ? "#ffffff" : j < 2 ? "#ffe28a" : this.col[i]; c.fillRect(Math.round(X - ux * j), Math.round(Y - uy * j), 1, 1); }
      } else if (kind === GLINT) { // a hard star: long, then thin, then gone
        const n = age < 0.34 ? 4 : age < 0.67 ? 6 : 3; c.fillStyle = this.col[i]; c.fillRect(X - n, Y, n * 2 + 1, 1); c.fillRect(X, Y - n, 1, n * 2 + 1); c.fillStyle = "#ffffff"; const m = age < 0.67 ? 2 : 0; c.fillRect(X - m, Y, m * 2 + 1, 1); c.fillRect(X, Y - m, 1, m * 2 + 1); if (age < 0.34) c.fillRect(X - 1, Y - 1, 3, 3);
      } else if (kind === DROP) {
        this.vh[i] -= 340 * dt; if (down) { if (this.vh[i] < 0) { this.vh[i] = 0; this.life[i] = 0.12; this.max[i] = 0.12; } c.fillStyle = this.col[i]; if (age < 0.5) c.fillRect(X - 1, Y, 3, 1); else { c.fillRect(X - 3, Y, 2, 1); c.fillRect(X + 2, Y, 2, 1); } }
        else { const n = i % 3 ? 2 : 3; c.fillStyle = this.col[i]; c.fillRect(X, Y, 2, n); c.fillStyle = this.pale[i]; c.fillRect(X, Y + n - 2, 1, 1); }
      } else if (kind === CHIP) {
        this.vh[i] -= 420 * dt; if (down && this.vh[i] < 0) { this.vh[i] *= -0.35; this.h[i] = 0.01; this.vx[i] *= 0.4; this.vy[i] *= 0.4; if (this.vh[i] < 14) { this.vh[i] = 0; this.h[i] = 0; this.vx[i] = this.vy[i] = 0; } }
        const turn = down ? 0 : (Math.floor(age * 12) + i) % 3; c.fillStyle = this.col[i]; if (turn === 0) c.fillRect(X, Y, 3, 1); else if (turn === 1) c.fillRect(X, Y - 1, 1, 3); else { c.fillRect(X, Y, 1, 1); c.fillRect(X + 1, Y - 1, 1, 1); } c.fillStyle = this.pale[i]; c.fillRect(X, Y, 1, 1);
      } else if (kind === HAZE) { c.globalAlpha = age < 0.5 ? 0.8 : 0.45; c.fillStyle = this.pale[i]; const n = age < 0.6 ? 2 : 1; c.fillRect(X, Y, n, n); c.globalAlpha = 1; }
      else { // a tuft or a feather: soon slow, then it rocks down
        const slow = Math.max(0, 1 - 7 * dt); this.vx[i] *= slow; this.vy[i] *= slow; this.vh[i] = this.vh[i] * slow - (kind === PLUME ? 130 : 190) * dt * 0.45; const rock = down ? 0 : Math.round(Math.sin(age * 13 + i) * (kind === PLUME ? 2.4 : 1.2) * Math.min(1, age * 4)), up = rock > 0 ? 1 : 0;
        c.fillStyle = this.col[i]; if (kind === PLUME) { c.fillRect(X + rock - 1, Y, 3, 1); c.fillRect(X + rock + 2, Y - 1 + up, 2, 1); c.fillStyle = this.pale[i]; c.fillRect(X + rock - 2, Y + (up ? 1 : -1), 1, 1); c.fillRect(X + rock, Y, 1, 1); }
        else { c.fillRect(X + rock, Y, 3, 1); c.fillRect(X + rock + (i & 1), Y + 1, 2, 1); c.fillStyle = this.pale[i]; c.fillRect(X + rock + (i & 1), Y - 1, 2, 1); }
      }
    }
  }
}
