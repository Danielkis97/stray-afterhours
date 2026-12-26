// Who else is awake out there (docs/WORLD.md, "The first rule"). Every animal in the open world has a place of its own
// and a reason to be there: the ducks have their stretch of canal and the boat basin to sleep in, six crows own one dead
// tree in the cemetery and do not care for the owl in the bell tower, the rabbits post a lookout. They answer to what
// happens round them (who comes how fast, how long somebody stands still, rain, wind, each other) and not to a clock;
// nobody is simulated far from the player. Three or four things happen seldom and in one place only. Looks only.
import { hash2 } from "../core/rng";
import { Sound } from "../core/audio";
import { Soundscape, type Cry } from "../core/soundscape";
import { step } from "./ears";
import type { GpuLight } from "../gfx/gpu";
import { critterOf, type CritterId } from "../data/critters";
import { beastOf, drawBeast, fishSprite, FISH_R, holeSprite, printSprite, PUFF_N, PUFF_R, puffStrip, shadeSprite, wispSprite, type Print } from "../gfx/lifeart";
import { propSprite } from "../gfx/props";
import type { Renderer } from "../gfx/renderer";
import { AIR, Skies } from "../gfx/skies";
import { Collision } from "../world/collision";
import { MAP_H, MAP_W, T, TILE, idx, type Building, type Prop } from "../world/map";
import { TOWN, regionAt } from "../world/places";
import type { Hub, HubSystem } from "./hub";

type Add = (y: number, draw: () => void) => void;
type Pt = [number, number];
type Who = { x: number; y: number; v: number; folk: boolean };
/** Hub tiles, measured like world/hub.ts puts its props: the feet at the lower edge of the tile. */
const H = (u: number, v: number): Pt => [(TOWN.x + u + 0.5) * TILE, (TOWN.y + v + 1) * TILE];
const W = (x: number, y: number): Pt => [x * TILE, y * TILE];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <Q,>(l: Q[]): Q => l[Math.floor(Math.random() * l.length)];
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** How much noise somebody makes: standing still is almost nothing, a skateboard a great deal. */
const loud = (v: number) => (v < 8 ? 0.4 : v < 60 ? 0.8 : v < 135 ? 1 : 1.9);

/** One household. It lives while somebody is near and starts again at home when it has been left alone. */
abstract class Resident {
  awake = false; gone = 0; t = 0;
  constructor(readonly L: Life, public x: number, public y: number, readonly reach = 400) {}
  /** Somebody comes into the neighbourhood: everyone is where they would be. */
  abstract wake(): void;
  abstract step(dt: number): void;
  floor?(r: Renderer): void;
  things?(r: Renderer, add: Add): void;
  /** Below the surface, clipped to the water. */
  swim?(c: CanvasRenderingContext2D, r: Renderer): void;
  glow?(r: Renderer, dt: number): void;
  lights?(r: Renderer, add: (l: GpuLight) => void): void;
  /** A loud noise somewhere: a bell, a hard landing. */
  hear?(x: number, y: number, reach: number): void;
  me() { return Math.hypot(this.L.x - this.x, this.L.y - this.y); }
}

export class Life implements HubSystem {
  readonly sky: Skies;
  readonly air = new Soundscape();
  readonly col: Collision;
  /** Everybody who can be noticed: the player first, then the other players, then the townsfolk near by. */
  who: Who[] = [{ x: 0, y: 0, v: 0, folk: false }];
  /** Seconds the player has not moved. */
  still = 0; v = 0; t = 0; x = 0; y = 0;
  readonly residents: Resident[] = [];
  /** Milliseconds this system took, smoothed. */
  cost = 0; private ms = 0;
  private prints: { k: Print; w: "paw" | "roll" | "hare" | "bird"; a: number; x: number; y: number; t: number; life: number }[] = [];
  private stride = 0; private foot = 1; private was = new Map<string, Pt>(); private callT = 5; private wasAir = false;
  private fires: { l: { x: number; y: number; r: number }; r: number }[] = []; private lame: { l: { r: number }; r: number; t: number } | null = null;

  constructor(readonly hub: Hub) {
    const map = hub.map; this.sky = new Skies(map); this.col = new Collision(map); this.x = hub.x; this.y = hub.y;
    const R = this.residents;
    // Town
    R.push(new Cats(this), new Ducks(this), new Vents(this), new Smoke(this), new Hedgehog(this));
    R.push(new Flock(this, SPARROWS, 6, H(24.6, 41.6), [30, 9], [["w_cart", ...H(24.6, 39.8)], ["w_goods", ...H(21.4, 38.6)], ["lantern_string", ...H(27, 41.4)]]));
    R.push(new Flock(this, SPARROWS, 5, H(47, 37), [36, 10], [["w_oak", ...H(44.6, 33.4)], ["w_cafe", ...H(47, 35.6)], ["w_cafe", ...H(43, 36.8)]]));
    R.push(new Flock(this, PIGEONS, 9, H(60, 52), [62, 26], [["house", ...H(45, 27)], ["house", ...H(75, 27)]]));
    // The eight regions
    R.push(new Fox(this), new Aurora(this), new Koi(this), new SpringCat(this), new Crows(this), new Ghosts(this), new WoodOwl(this), new Squirrel(this), new Bats(this), new Rabbits(this), new Wheat(this), new Moths(this), new Stars(this));
    R.push(new Flock(this, GULLS, 7, W(96, 214.6), [52, 14], [["w_wreck", ...W(87, 219.4)], ["w_searock", ...W(78, 218)]]), new Crabs(this), new Surf(this), new Deep(this), new Frogs(this), new Wisps(this));
    for (const l of map.lights) if (/#ff[89a-c][a-f0-9]4a|#ffb4[56]a/i.test(l.color)) this.fires.push({ l, r: l.r });
    const [fx, fy] = H(87, 58.6), bad = map.lights.find((l) => Math.abs(l.x - fx) < 12 && Math.abs(l.y + 38 - fy) < 14); if (bad) this.lame = { l: bad, r: bad.r, t: 3 }; // the lamp by the siding that nobody mends
  }

  // ---- senses
  /** Whoever is close enough to `x, y` to be a worry, or null. `folk`: how much the townsfolk count. */
  alarm(x: number, y: number, reach: number, folk = 0): Who | null {
    let best: Who | null = null, k = 0;
    for (const w of this.who) { if (w.folk && !folk) continue; const R = reach * loud(w.v) * (w.folk ? folk : 1), d = Math.hypot(w.x - x, (w.y - y) * 1.25), q = 1 - d / R; if (q > k) { k = q; best = w; } }
    return best;
  }
  dist(x: number, y: number) { return Math.hypot(this.x - x, this.y - y); }
  cry(n: Cry, x: number, y: number, vol = 1) { this.air.cry(n, x - this.x, y - this.y, vol); }
  /** Something loud happened (the bell, a hard landing, a firework): everybody in reach hears it. */
  noise(x: number, y: number, reach: number) { for (const q of this.residents) if (q.awake) q.hear?.(x, y, reach); }
  /** The nearest open spot of natural ground with some room round it. */
  open(x: number, y: number, room: number, ok: (t: T) => boolean): Pt {
    for (let R = 0; R < 14; R += 0.5) for (let a = 0; a < 6.28; a += R ? 0.6 / R + 0.12 : 7) {
      const X = x + Math.cos(a) * R * TILE, Y = y + Math.sin(a) * R * TILE; if (!ok(this.ground(X, Y))) continue; let free = true;
      for (let q = 0; q < 8 && free; q++) { const u = X + Math.cos(q * 0.785) * room, v = Y + Math.sin(q * 0.785) * room * 0.7; if (this.col.blocked(u, v) || !ok(this.ground(u, v))) free = false; }
      if (free && !this.col.circleBlocked(X, Y, 8)) return [X, Y];
    }
    return [x, y];
  }
  /** The nearest place in the same street, a few steps away at most, where nothing stands on it or in front of it. */
  private bare(at: Pt): Pt[] {
    const near = this.hub.map.props.filter((p) => Math.abs(p.x - at[0]) < 260 && Math.abs(p.y - at[1]) < 260).map((p) => { const s = propSprite(p); return [p.x - s.ax, p.y - s.ay, p.x - s.ax + s.img.width, p.y + 4]; }), paved = (x: number, y: number) => { const t = this.ground(x, y); return t !== T.Grass && t !== T.Water && t !== T.Soil && t !== T.Building; };
    for (let R = 0; R < 4; R += 0.25) for (let a = 0; a < 6.28; a += R ? 0.4 / R + 0.12 : 7) {
      const x = Math.round(at[0] + Math.cos(a) * R * TILE), y = Math.round(at[1] + Math.sin(a) * R * TILE); if (near.some((b) => b[0] < x + 20 && b[2] > x - 20 && b[1] < y + 12 && b[3] > y - 14)) continue;
      if ([[0, 0], [-18, -8], [18, -8], [-18, 9], [18, 9]].every(([u, v]) => paved(x + u, y + v) && !this.col.blocked(x + u, y + v))) return [[x, y]];
    }
    return [];
  }
  private bares: Pt[] | null = null;
  /** The warm vents of the town. */
  get vents() { return (this.bares ??= VENTS.flatMap((v) => this.bare(v))); }
  ground(x: number, y: number): T { const a = Math.floor(x / TILE), b = Math.floor(y / TILE); return a < 0 || b < 0 || a >= MAP_W || b >= MAP_H ? T.Void : this.hub.map.tiles[idx(a, b)]; }
  prop(kind: string, x: number, y: number, max = 60): Prop | null { let b: Prop | null = null, d = max; for (const p of this.hub.map.props) if (p.kind === kind) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; b = p; } } return b; }
  props(kind: string, x: number, y: number, max: number) { return this.hub.map.props.filter((p) => p.kind === kind && Math.hypot(p.x - x, p.y - y) < max).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); }
  /** Marks a foot leaves, if the ground takes any. */
  print(x: number, y: number, a: number, w: "paw" | "roll" | "hare" | "bird") {
    const t = this.ground(x, y), k: Print | null = t === T.Snow ? "snow" : t === T.Sand ? "sand" : t === T.Mud ? "mud" : t === T.Soil ? "soil" : null; if (!k) return;
    this.prints.push({ k, w, a, x, y, t: 0, life: k === "snow" ? 95 : k === "sand" ? 60 : 45 }); if (this.prints.length > (this.sky.low ? 140 : 340)) this.prints.shift();
  }

  // ---- each frame
  step(dt0: number) {
    const t0 = performance.now(), dt = Math.min(dt0, 0.05), hub = this.hub, sky = this.sky;
    const dx = hub.x - this.x, dy = hub.y - this.y, far = Math.hypot(dx, dy) > 90, v = far ? 0 : Math.hypot(dx, dy) / Math.max(dt0, 0.001);
    this.t += dt; this.v += (v - this.v) * Math.min(1, dt * 12); this.x = hub.x; this.y = hub.y; this.still = far || v > 4 ? 0 : this.still + dt; // put somewhere else: the waiting starts anew
    const me = this.who[0]; this.who.length = 1; me.x = this.x; me.y = this.y; me.v = this.v;
    for (const o of hub.net?.others.values() ?? []) if (this.dist(o.x, o.y) < 460) this.who.push({ x: o.x, y: o.y, v: this.pace(`o${o.name}`, o.x, o.y, dt0), folk: false });
    for (const p of hub.folk?.people ?? []) if (p.mode === "walk" && this.dist(p.x, p.y) < 460) this.who.push({ x: p.x, y: p.y, v: 40, folk: true });
    sky.step(dt, this.x, this.y); this.walk(dt, dx, dy, far); this.lamps(dt); this.meet(dt);
    for (const q of this.residents) {
      const near = q.me() < q.reach; if (near && !q.awake) { q.awake = true; q.wake(); } q.gone = near ? 0 : q.gone + dt; if (q.gone > 6) q.awake = false;
      if (q.awake) { q.t += dt; q.step(dt); }
    }
    this.listen(dt); this.ms = performance.now() - t0;
  }
  private pace(id: string, x: number, y: number, dt: number) { const w = this.was.get(id); this.was.set(id, [x, y]); return w ? Math.min(300, Math.hypot(x - w[0], y - w[1]) / Math.max(dt, 0.001)) : 0; }
  /** The player's own traces: prints, dust, snow, splashes; and leaves that whirl up behind a board. */
  private walk(dt: number, dx: number, dy: number, far: boolean) {
    const air = this.hub.skate.air, roll = this.v > 135 || this.hub.skate.on; if (this.wasAir && !air) { this.noise(this.x, this.y, 190); this.land(); } this.wasAir = air;
    for (const p of this.prints) p.t += dt; while (this.prints.length && this.prints[0].t > this.prints[0].life) this.prints.shift();
    if (far || air) return; const d = Math.hypot(dx, dy); if (d < 0.05) return; this.stride += d; if (this.stride < (roll ? 7 : 11)) return; this.stride = 0; this.foot = -this.foot;
    const a = Math.atan2(dy, dx), x = this.x, y = this.y, g = this.ground(x, y), sky = this.sky, ox = -Math.sin(a) * 3 * this.foot, oy = Math.cos(a) * 2 * this.foot;
    this.print(roll ? x : x + ox, roll ? y : y + oy, a, roll ? "roll" : "paw"); if (!roll && this.foot > 0) step(Sound.now, g, sky.wetAt(x, y) > 0.5);
    if (g === T.Snow) { if (roll) sky.throw("snow", x, y, 1, -dx * 9 + rnd(-24, 24), -dy * 9 + rnd(-10, 10), rnd(20, 46), "#eaf4ff", 1); else if (Math.random() < 0.4) this.air.cry("snow", 0, 0, 0.7); }
    else if (g === T.Sand || g === T.Path || g === T.Soil || g === T.Gravel) { if (!roll && Math.random() < 0.12) sky.throw("dust", x - Math.cos(a) * 6, y, 1, rnd(-6, 6), -2, 6, g === T.Sand ? "#c8b48c" : "#8a7868", 0.7); }
    else if (g === T.Litter || g === T.Grass) { if (roll) { sky.shake(x, y, 1); if (Math.random() < 0.3) sky.throw("leaf", x + rnd(-6, 6), y, 1, rnd(-14, 14), 0, 0, pick(["#a8703c", "#7ca04c", "#c09a40"]), 3); } if (Math.random() < (roll ? 0.5 : 0.18)) this.air.cry("rustle", 0, 0, 0.8); }
    else if (sky.wetAt(x, y) > 0.5 && sky.rain > 0.35 && g !== T.Bridge && Math.random() < (roll ? 0.9 : 0.35)) for (let i = 0; i < (roll ? 3 : 2); i++) sky.throw("drop", x + ox, y + oy, 0, rnd(-20, 20) - dx * 5, rnd(-6, 6), rnd(16, 34), "#c8d8ff", 0.6);
    if (sky.wetAt(x, y) < 0.5 && g === T.Mud && Math.random() < 0.3) this.air.cry("plop", 0, 0, 0.35);
  }
  private land() { const g = this.ground(this.x, this.y); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; if (g === T.Snow) this.sky.throw("snow", this.x, this.y, 1, Math.cos(a) * 40, Math.sin(a) * 18, rnd(20, 40), "#eaf4ff", 1); else if (i % 2) this.sky.throw("dust", this.x + Math.cos(a) * 6, this.y + Math.sin(a) * 3, 1, Math.cos(a) * 26, Math.sin(a) * 10, 3, "#8a7f86", 0.6); } this.sky.shake(this.x, this.y, 4); }
  /** Flames breathe, and one lamp is broken. */
  private lamps(dt: number) {
    for (const f of this.fires) if (Math.abs(f.l.x - this.x) < 420 && Math.abs(f.l.y - this.y) < 320) f.l.r = f.r * (0.93 + 0.05 * Math.sin(this.t * 7 + f.l.x) + 0.05 * Math.sin(this.t * 11.3 + f.l.y));
    const q = this.lame; if (q) { q.t -= dt; if (q.t < -0.9) q.t = rnd(2, 7); q.l.r = q.t > 0 ? q.r : q.r * (Math.sin(q.t * 47) > 0.1 ? 0.95 : 0.3); }
  }
  /** The beds of sound under all of this, and single voices far away. */
  private listen(dt: number) {
    const w = this.sky.w, s = this.sky, here = s.wind(this.x, this.y); let trees = 0, water = 0;
    if (Math.floor(this.t * 4) !== Math.floor((this.t - dt) * 4)) { for (let i = 0; i < 16; i++) { const a = i * 0.785, r = i < 8 ? 50 : 110, g = this.ground(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r); if (g === T.Canopy) trees++; if (g === T.Water) water += i < 8 ? 2 : 1; } this.near = [trees / 8, water / 12]; }
    const sea = clamp((this.y / TILE - 190) / 26) * w[AIR.beach] + clamp((this.y / TILE - 205) / 20) * w[AIR.meadow] * 0.6, night = w[AIR.woods] + w[AIR.meadow] + w[AIR.springs] * 0.7 + w[AIR.marsh] * 0.6 + w[AIR.beach] * 0.3;
    this.air.tick(dt, { wet: w[0], wind: 0.25 + here * 0.75 * (1 - w[0] * 0.5), leaves: clamp(this.near[0] * here * 1.4 + here * 0.3 * (1 - w[0]) * (1 - w[AIR.frost])), crickets: night * (this.v > 135 ? 0.35 : 0.9), sea, surf: clamp(1 + s.tide(this.x, this.y) / -11), brook: clamp(this.near[1]) * (w[AIR.springs] + w[AIR.woods] + w[0] * 0.35), cold: w[AIR.frost] * here });
    if ((this.callT -= dt) > 0) return; this.callT = rnd(14, 34); const a = rnd(0, 6.28), X = this.x + Math.cos(a) * 260, Y = this.y + Math.sin(a) * 190, p = s.place;
    if (p === "woods" || p === "graves") this.cry("hoot", X, Y, 0.8); else if (p === "beach") this.cry("gull", X, Y, 0.8); else if (p === "heights" || p === "town") { if (Math.random() < 0.4) this.cry("train", X, Y, 1.6); }
  }
  private near: Pt = [0, 0];

  floor(r: Renderer) {
    const t0 = performance.now(), c = r.ctx, live = this.residents.filter((q) => q.awake);
    this.sky.floor(r, (w) => { for (const q of live) q.swim?.(w, r); });
    for (const p of this.prints) if (r.onScreen(p.x, p.y, 8)) { if (p.k === "sand" && this.sky.shore(p.x, p.y) > this.sky.tide(p.x, p.y)) { p.t = 999; continue; } c.globalAlpha = clamp((p.life - p.t) / 12); c.drawImage(printSprite(p.k, p.a, p.w), Math.round(p.x - r.ox) - 5, Math.round(p.y - r.oy) - 5); }
    c.globalAlpha = 1; for (const q of live) q.floor?.(r); c.globalAlpha = 1; this.ms += performance.now() - t0;
  }
  things(r: Renderer, add: Add) { const t0 = performance.now(); for (const q of this.residents) if (q.awake) q.things?.(r, add); this.ms += performance.now() - t0; }
  lights(r: Renderer, add: (l: GpuLight) => void) { for (const q of this.residents) if (q.awake) q.lights?.(r, add); const s = this.sky.starLight; if (s > 0.02) add({ x: this.x - 40, y: this.y - 60, r: 260, color: "#a8c4ff", a: s * 0.7, own: true }); }
  glow(r: Renderer, dt: number) {
    const t0 = performance.now(), c = r.ctx; for (const q of this.residents) if (q.awake) q.glow?.(r, dt); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    this.sky.air(r, dt); this.ms += performance.now() - t0; this.cost += (this.ms - this.cost) * 0.05;
  }

  // ---- getting to know each other (data/critters, the page in the passport)
  /** Is somebody in the book already? And what happens when somebody new comes in. */
  known: (id: CritterId) => boolean = () => true; met: (id: CritterId) => void = () => {};
  private sight = new Set<CritterId>(); private calm = new Map<CritterId, number>();
  /** It was drawn close to the player. Two calm seconds in its company are an introduction. */
  sees(kind: string, x: number, y: number, reach = 130) { let id = kind === "deep" || kind === "koi" || kind === "ghost" || kind === "wisp" ? (kind as CritterId) : critterOf(kind); if (!id || this.dist(x, y) > reach) return; if (id === "cat" && regionAt(this.hub.map, x, y).id === "springs") id = "bather"; if (!this.known(id)) this.sight.add(id); }
  private meet(dt: number) { for (const id of this.sight) { const t = (this.calm.get(id) ?? 0) + (this.v < 60 ? dt : 0); if (this.v > 135) this.calm.delete(id); else if (t < 2) this.calm.set(id, t); else { this.calm.delete(id); this.met(id); } } this.sight.clear(); }

  // ---- drawing helpers
  beast(r: Renderer, add: Add, kind: string, anim: string, frame: number, x: number, y: number, z: number, face: number, shade = 0, sort = y) {
    if (!r.onScreen(x, y - z, 30)) return; this.sees(kind, x, y - z); const c = r.ctx, X = Math.round(x - r.ox), Y = Math.round(y - r.oy);
    add(sort, () => { if (shade) { c.globalAlpha = z > 60 ? 0.25 : 0.5; const s = shadeSprite(shade); c.drawImage(s, X - (s.width >> 1), Y - (s.height >> 1)); c.globalAlpha = 1; } drawBeast(c, beastOf(kind), anim, Math.floor(frame), X, Y - Math.round(z), face); });
  }
  private rims = new Map<string, Int16Array>(); private tops = new Map<string, Pt[]>();
  /** The upper outline of a thing: the first solid row of every column of its picture (999: nothing there). Read once. */
  private rim(p: Prop): Int16Array {
    const key = `${p.kind}:${p.variant}`, hit = this.rims.get(key); if (hit) return hit; const s = propSprite(p), w = s.img.width, h = s.img.height, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true })!; c.drawImage(s.img, 0, 0); const d = c.getImageData(0, 0, w, h).data, out = new Int16Array(w).fill(999);
    for (let x = 0; x < w; x++) for (let y = 0; y < s.ay; y++) if (d[(y * w + x) * 4 + 3] > 200) { out[x] = y; break; }
    this.rims.set(key, out); return out;
  }
  /** Does the thing itself (not its shadow, nor the empty room of its picture) stand in front of this spot? */
  covers(p: Prop, x: number, y: number): boolean {
    const s = propSprite(p), rim = this.rim(p), u = Math.round(x - p.x + s.ax), v = y - p.y + s.ay; for (const q of [u - 5, u, u + 5]) if (q >= 0 && q < rim.length && rim[q] < v) return true; return false;
  }
  /** Where a bird could sit on a thing: spots along its outline from above, as offsets from its feet. */
  perches(p: Prop, n: number, low = 0.35): Pt[] {
    const key = `${p.kind}:${p.variant}:${n}`, hit = this.tops.get(key); if (hit) return hit; const s = propSprite(p), rim = this.rim(p), all: Pt[] = [];
    for (let x = 3; x < rim.length - 3; x += 2) if (rim[x] > 0 && rim[x] < s.ay * (1 - low) && Math.abs(rim[x + 1] - rim[x]) < 4) all.push([x - s.ax, rim[x] - s.ay + 1]);
    const out: Pt[] = []; for (let i = 0; i < n && all.length; i++) out.push(all[Math.min(all.length - 1, Math.floor(((i + 0.5 + (hash2(i, n, 7) - 0.5) * 0.5) / n) * all.length))]); if (!out.length) out.push([0, -s.ay + 4]);
    this.tops.set(key, out); return out;
  }
  /** The best place on top of a thing for somebody `w` wide: high and level. [sideways, height] from its foot; `deep`: how far in from the edge. */
  crown(p: Prop, w: number, deep: number): Pt {
    const s = propSprite(p), rim = this.rim(p); let best = 1e9, out: Pt = [0, s.ay * 0.6];
    for (let x = 1; x + w < rim.length; x++) { let lo = 0, hi = 999; for (let i = x; i < x + w; i++) { lo = Math.max(lo, rim[i]); hi = Math.min(hi, rim[i]); } const k = lo + (lo - hi) * 0.4 + Math.abs(x + w / 2 - s.ax) * 0.05; if (lo < 999 && k < best) { best = k; out = [Math.round(x + w / 2 - s.ax), s.ay - lo - deep]; } }
    return out;
  }
  /** The house whose front stands at a place: birds and cats sit along the edge of its roof. */
  house(x: number, y: number): Building | null { let b: Building | null = null, d = 90; for (const q of this.hub.map.buildings) { const e = Math.hypot(Math.max(q.x * TILE - x, 0, x - (q.x + q.w) * TILE), (q.y + q.h) * TILE - y); if (e < d) { d = e; b = q; } } return b; }
}

// ================================================================================================= birds in a company
type Kind = { kind: string; walk: string; pace: number; peck: string; idle: string; reach: number; folk: number; cry: Cry; vol: number; speed: number; round: boolean; shade: number; rain: number };
const SPARROWS: Kind = { kind: "sparrow", walk: "hop", pace: 34, peck: "peck", idle: "idle", reach: 40, folk: 0.55, cry: "chirp", vol: 1, speed: 150, round: false, shade: 7, rain: 0.8 };
const PIGEONS: Kind = { kind: "pigeon", walk: "walk", pace: 15, peck: "peck", idle: "idle", reach: 26, folk: 0.35, cry: "coo", vol: 1, speed: 135, round: true, shade: 9, rain: 0.9 };
const GULLS: Kind = { kind: "gull", walk: "walk", pace: 18, peck: "cry", idle: "idle", reach: 52, folk: 0.5, cry: "gull", vol: 0.9, speed: 120, round: true, shade: 11, rain: 2 };
type Bird = { x: number; y: number; z: number; face: number; mode: "ground" | "walk" | "peck" | "fly" | "perch"; t: number; ph: number; nx: number; ny: number; nz: number; ns: number; sx: number; sy: number; sz: number; k: number; dur: number; arc: number; brave: number; seat: number; sort: number; up: number; loop: number };
/** Small birds that feed where something falls down. One startles, then all are gone; the boldest comes back first. */
class Flock extends Resident {
  private birds: Bird[] = []; private seats: [number, number, number, number][] = []; private calm = 9; private talk = 2;
  constructor(L: Life, private k: Kind, private n: number, private at: Pt, private size: Pt, private on: [string, number, number][]) { super(L, at[0], at[1]); }
  private spot(): Pt { for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), q = Math.sqrt(Math.random()), x = this.x + Math.cos(a) * q * this.size[0], y = this.y + Math.sin(a) * q * this.size[1]; if (!this.L.col.circleBlocked(x, y, 5) && this.L.ground(x, y) !== T.Water) return [x, y]; } return [this.x, this.y]; }
  wake() {
    if (!this.seats.length) for (const [kind, x, y] of this.on) {
      if (kind === "house") { const b = this.L.house(x, y); if (b) for (let i = 0; i < 7; i++) this.seats.push([(b.x + 0.6 + ((b.w - 1.2) * (i + hash2(i, b.x, 3) * 0.6)) / 7) * TILE, (b.y + b.h) * TILE, b.wall * TILE, 1]); }
      else { const p = this.L.prop(kind, x, y); if (p) for (const [u, v] of this.L.perches(p, 5)) this.seats.push([p.x + u, p.y, -v, 1]); }
    }
    this.birds = Array.from({ length: this.n }, (_, i) => { const [x, y] = this.spot(); return { x, y, z: 0, face: i & 1 ? 1 : -1, mode: "ground", t: rnd(0, 2), ph: rnd(0, 9), nx: x, ny: y, nz: 0, ns: y, sx: x, sy: y, sz: 0, k: 0, dur: 1, arc: 0, brave: i / this.n, seat: i, sort: y, up: 0, loop: 0 } as Bird; });
    if (this.L.sky.rain > this.k.rain) for (const b of this.birds) this.sit(b, true);
  }
  private sit(b: Bird, now = false) { if (!this.seats.length) return; const s = this.seats[(b.seat * 3 + Math.floor(this.t * 0.1)) % this.seats.length]; if (now) { b.x = s[0]; b.y = b.sort = s[1]; b.z = s[2]; b.mode = "perch"; b.t = rnd(1, 5); } else this.fly(b, s[0], s[1], s[2]); }
  private fly(b: Bird, x: number, y: number, z: number, wait = 0) { b.sx = b.x; b.sy = b.y; b.sz = b.z; b.nx = x; b.ny = y; b.nz = z; b.k = 0; const d = Math.hypot(x - b.x, y - b.y - (z - b.z)); b.dur = d / this.k.speed + 0.35; b.arc = 10 + d * 0.16; b.up = wait; b.mode = "fly"; b.loop = 0; }
  private startle(x: number, y: number, hard: boolean) {
    this.calm = 0; if (hard) this.L.cry(this.birds.length > 6 ? "flock" : "flap", this.x, this.y, 0.8);
    const round = this.k.round && hard; for (const b of this.birds) if (b.mode !== "fly" && b.mode !== "perch") { this.sit(b); b.up = Math.hypot(b.x - x, b.y - y) * 0.004 + rnd(0, 0.1); if (round) { b.loop = rnd(1.5, 2.3); b.dur = 0.7; } }
  }
  hear(x: number, y: number, reach: number) { if (Math.hypot(x - this.x, y - this.y) < reach) this.startle(x, y, true); }
  step(dt: number) {
    const L = this.L, K = this.k, wet = L.sky.rain > K.rain && L.sky.wetAt(this.x, this.y) > 0.5; this.calm += dt * (L.alarm(this.x, this.y, this.size[0] + K.reach, K.folk * 0.4) ? 0 : 1);
    if ((this.talk -= dt) < 0) { this.talk = rnd(1.5, 6); const b = pick(this.birds); if (b.mode !== "fly") L.cry(K.cry, b.x, b.y, K.vol); }
    let down = 0; for (const b of this.birds) if (b.z === 0 && b.mode !== "fly") down++;
    for (const b of this.birds) {
      b.t -= dt; b.ph += dt;
      if (b.mode === "fly") {
        if ((b.up -= dt) > 0) continue; b.k += dt / b.dur;
        if (b.loop > 0) { // one round over everybody's heads first
          const a = b.ph * 2.2 + b.brave * 1.6, R = 74 + b.brave * 34, X = this.x + Math.cos(a) * R, Y = this.y + 10 + Math.sin(a) * R * 0.5, q = Math.min(1, dt * 3.4); b.loop -= dt; b.face = -Math.sin(a) > 0 ? 1 : -1; b.x += (X - b.x) * q; b.y += (Y - b.y) * q; b.z += (72 + Math.sin(b.ph * 1.7) * 9 - b.z) * Math.min(1, dt * 2.6); b.sort = b.y + 60;
          if (b.loop <= 0) this.fly(b, b.nx, b.ny, b.nz); continue;
        }
        const k = Math.min(1, b.k), e = k * k * (3 - 2 * k); b.x = b.sx + (b.nx - b.sx) * e; b.y = b.sy + (b.ny - b.sy) * e; b.z = b.sz + (b.nz - b.sz) * Math.min(1, k * 1.3) + Math.sin(k * Math.PI) * b.arc; b.face = b.nx > b.sx ? 1 : -1; b.sort = Math.max(b.y, b.ny, b.sy);
        if (k >= 1) { b.z = b.nz; b.y = b.sort = b.ny; b.mode = b.nz > 0 ? "perch" : "ground"; b.t = rnd(0.4, 2); } continue;
      }
      if (b.mode === "perch") { // the boldest looks whether it is safe, the others wait for what happens to it
        if (b.t > 0) continue; b.t = rnd(0.5, 1.6); if (Math.random() < 0.3) b.face = -b.face;
        if (!wet && this.calm > 2.5 + b.brave * 7 && (b.brave === 0 || down > 0)) { const [x, y] = this.spot(); if (!L.alarm(x, y, K.reach, K.folk)) { this.fly(b, x, y, 0); down++; } } continue;
      }
      const a = L.alarm(b.x, b.y, K.reach, K.folk);
      if (a && (K !== PIGEONS || a.v > 70 && Math.hypot(a.x - b.x, a.y - b.y) < K.reach * 0.7 || a.v > 135)) { this.startle(a.x, a.y, a.v > 8); continue; }
      if (a) { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; b.face = b.x > a.x ? 1 : -1; b.mode = "walk"; b.nx = b.x + ((b.x - a.x) / d) * 16; b.ny = b.y + ((b.y - a.y) / d) * 9; b.t = 0.6; } // a pigeon just walks out of the way
      if (wet && b.t < 0 && Math.random() < 0.4) { this.sit(b); continue; }
      if (b.mode === "walk") { const dx = b.nx - b.x, dy = b.ny - b.y, d = Math.hypot(dx, dy), s = K.pace * (a ? 1.8 : 1) * dt; if (d < s || b.t < 0) { b.mode = "ground"; b.t = rnd(0.2, 1.4); b.z = 0; } else { const X = b.x + (dx / d) * s, Y = b.y + (dy / d) * s; if (L.col.circleBlocked(X, Y, 3)) b.t = -1; else { b.x = X; b.y = b.sort = Y; } b.face = dx > 0 ? 1 : -1; b.z = K.walk === "hop" ? Math.abs(Math.sin(b.ph * 11)) * 3 : 0; } continue; }
      if (b.t > 0) continue;
      if (Math.random() < 0.55) { b.mode = "peck"; b.t = rnd(0.5, 1.5); } else { const [x, y] = this.spot(); b.mode = "walk"; b.nx = b.x + (x - b.x) * 0.35; b.ny = b.y + (y - b.y) * 0.35; b.t = 1.6; }
    }
    for (const b of this.birds) if (b.mode === "ground") b.z = 0;
  }
  things(r: Renderer, add: Add) {
    const K = this.k, puff = K.kind === "pigeon" && this.L.sky.rain > 0.7;
    for (const b of this.birds) { const a = b.mode === "fly" && b.up <= 0 ? "fly" : b.mode === "walk" ? K.walk : b.mode === "peck" ? K.peck : puff && b.mode === "perch" ? "puff" : K.idle; this.L.beast(r, add, K.kind, a, b.ph * (a === "fly" ? 14 : a === "idle" ? 1.5 : 7), b.x, b.y, b.z, b.face, b.mode === "perch" ? 0 : K.shade, b.sort + 0.5); }
  }
}

// ============================================================================================================= the town
type Cat = { look: number; x: number; y: number; z: number; sort: number; how: "curl" | "sit"; face: number; t: number; mood: number; back?: boolean };
/** A cat asleep on a thing: at a height that is known (an awning, a seat), or on its highest level spot. */
const onTop = (L: Life, p: Prop | null | undefined, z: number, look: number, face: number): Cat[] => { if (!p) return []; const [u, v] = z ? [0, z] : L.crown(p, 20, 5); return [{ look, x: p.x + u, y: p.y, z: v, sort: p.y + 0.6, how: "curl", face, t: rnd(0, 9), mood: 0 }]; };
/** It lifts its head for whoever comes close. True when it has something to say about it. */
function rest(L: Life, c: Cat, dt: number) { c.t += dt; const a = L.alarm(c.x, c.y, c.z > 20 ? 34 : 44), want = a ? (a.v > 135 ? 2 : 1) : 0, says = want > c.mood && want === 1 && Math.random() < 0.4; c.mood = want > c.mood ? want : Math.max(want, c.mood - dt * 0.4); return says; }
function lie(L: Life, r: Renderer, add: Add, c: Cat) { const sit = c.how === "sit", up = sit || c.mood > 0.2; L.beast(r, add, `cat${c.look}`, sit ? "sit" : up ? "peek" : "curl", sit ? (Math.sin(c.t * 0.8) > 0.55 ? 1 : 0) : c.t * 0.7, c.x, c.y, c.z, (up ? (L.x > c.x ? 1 : -1) : c.face) * (sit ? 1 : -1), c.z ? 0 : 20, c.sort); }
/** The one who came to the hot springs once and never left. */
class SpringCat extends Resident {
  private cat: Cat | undefined;
  constructor(L: Life) { super(L, ...W(152.8, 39.8), 420); }
  wake() { this.cat ??= onTop(this.L, this.L.prop("w_mossrock", this.x, this.y), 0, 3, -1)[0]; }
  step(dt: number) { if (this.cat && rest(this.L, this.cat, dt)) this.L.cry("meow", this.x, this.y, 0.5); }
  things(r: Renderer, add: Add) { if (this.cat) lie(this.L, r, add, this.cat); }
}
/** Three cats who have a place, and one who is on the way. */
class Cats extends Resident {
  private cats: Cat[] = []; private go = { x: 0, y: 0, to: 0, wait: 2, face: 1, f: 0, fear: 0 }; private meow = 0;
  // From the bakery to the noodle cart, a look at the merchant, and home by the garden: always the same round.
  private round: Pt[] = [H(33, 30.6), H(31, 35.6), H(27.4, 40.6), H(22, 44.8), H(27, 45.6), H(35, 45), H(41, 45.4), H(46, 50.6), H(41, 45), H(35, 43.4), H(33.4, 36)];
  constructor(L: Life) { super(L, ...H(34, 44), 760); }
  wake() {
    const L = this.L, roof = (x: number, y: number, f: number, look: number, face: number): Cat[] => { const b = L.house(x, y); return b ? [{ look, x: (b.x + b.w * f) * TILE, y: (b.y + b.h) * TILE, z: b.wall * TILE - 1, sort: (b.y + b.h) * TILE + 0.5, how: "sit", face, t: 0, mood: 0 }] : []; };
    const [vx, vy] = this.L.vents[0] ?? VENTS[0]; if (!this.cats.length) this.cats = [
      { look: 0, x: vx + 1, y: vy + 1, z: 0, sort: vy + 6, how: "curl", face: 1, t: 3, mood: 0 }, // on the warm vent behind the noodle kitchen
      ...roof(...H(38, 60), 0.72, 1, -1), // black, on the edge of the roof, watching the pigeons
      ...onTop(L, L.props("stall", ...H(26, 34), 200).find((p) => p.variant !== 1), 27, 3, 1), // cream, on an awning (the fishmonger has a cat of his own), where the lantern warms it from below
      ...onTop(L, L.prop("bench", ...H(24.6, 62.6)), 8, 2, -1), // grey, on the bench by the water
    ];
    const i = Math.floor(rnd(0, this.round.length)); [this.go.x, this.go.y] = this.round[i]; this.go.to = (i + 1) % this.round.length;
  }
  step(dt: number) {
    const L = this.L, g = this.go; this.meow -= dt;
    for (const c of this.cats) if (rest(L, c, dt) && this.meow < 0) { L.cry("meow", c.x, c.y, 0.6); this.meow = 9; }
    // The one on the way: sits down where it smells good, and does not like skateboards at all.
    const a = L.alarm(g.x, g.y, 40); if (a && a.v > 135 && g.fear <= 0) { g.fear = 1.5; g.face = a.x > g.x ? 1 : -1; L.cry("hiss", g.x, g.y, 0.9); }
    if (g.fear > 0) { g.fear -= dt; if (g.fear < 1.1) this.stride(dt, 120); return; }
    if (g.wait > 0) { g.wait -= dt; return; }
    if (this.stride(dt, 27)) { g.to = (g.to + 1) % this.round.length; g.wait = Math.random() < 0.55 ? rnd(4, 11) : 0; if (g.wait && Math.random() < 0.4) L.cry("meow", g.x, g.y, 0.7); }
  }
  private stride(dt: number, v: number) { const g = this.go, [x, y] = this.round[g.to], dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy), p = { x: g.x, y: g.y }; if (d < 4) return true; g.f += dt * v * 0.24; if (Math.abs(dx) > 2) g.face = dx > 0 ? 1 : -1; if (this.L.col.move(p, (dx / d) * v * dt, (dy / d) * v * dt, 4) && Math.hypot(p.x - g.x, p.y - g.y) < v * dt * 0.3) return true; g.x = p.x; g.y = p.y; return false; }
  things(r: Renderer, add: Add) {
    const L = this.L, g = this.go;
    for (const c of this.cats) lie(L, r, add, c);
    const fear = g.fear > 1.1, sit = !fear && g.fear <= 0 && g.wait > 0.3; L.beast(r, add, "cat2", fear ? "scare" : sit ? "sit" : "walk", fear ? 0 : sit ? (this.t % 2.6 < 0.4 ? 1 : 0) : g.f, g.x, g.y, 0, sit && L.dist(g.x, g.y) < 90 ? (L.x > g.x ? 1 : -1) : g.face, 16);
  }
}

/** Warm air from the kitchens and the workshop; each grating lies at a wall. */
const VENTS: Pt[] = [H(34.2, 40.6), H(96.4, 29.7), H(43, 29.7), H(20.4, 29.7)];
class Vents extends Resident {
  private g: number[] = []; // the wind as the steam feels it: a gust leans the column over slowly instead of throwing it about
  constructor(L: Life) { super(L, ...H(60, 40), 1500); }
  wake() {} step(dt: number) { this.L.vents.forEach(([x, y], i) => { const g = this.L.sky.wind(x, y); this.g[i] = (this.g[i] ?? g) + (g - (this.g[i] ?? g)) * Math.min(1, dt * 0.35); }); }
  floor(r: Renderer) { const c = r.ctx; for (const [x, y] of this.L.vents) { if (!r.onScreen(x, y, 20)) continue; const X = Math.round(x - r.ox), Y = Math.round(y - r.oy); c.fillStyle = "#0a0912"; c.fillRect(X - 15, Y - 7, 31, 13); c.fillStyle = "#6c7186"; c.fillRect(X - 15, Y - 8, 31, 1); c.fillRect(X - 16, Y - 7, 1, 13); c.fillStyle = "#3a3e50"; c.fillRect(X - 15, Y + 6, 31, 1); c.fillRect(X + 16, Y - 7, 1, 13); c.fillStyle = "#4a4f64"; for (let i = -12; i < 15; i += 4) c.fillRect(X + i, Y - 7, 2, 13); c.fillRect(X - 15, Y - 1, 31, 1); } }
  glow(r: Renderer) {
    const c = r.ctx, t = this.L.t, L = this.L; for (const [i, [x, y]] of L.vents.entries()) { if (!r.onScreen(x, y, 60)) continue; const g = this.g[i] ?? 0.2, s = puffStrip("#c4c8dc", 1);
      for (let k = 0; k < 5; k++) { const u = (t * 0.32 + k / 5) % 1; c.globalAlpha = 0.34 * Math.sin(Math.min(1, u * 1.2) * Math.PI); c.drawImage(s[Math.min(PUFF_N - 1, 1 + Math.floor(u * (PUFF_N - 1)))], Math.round(x - r.ox + Math.sin(t * 1.1 + k * 2) * 3 - u * (6 + g * 30)) - PUFF_R, Math.round(y - r.oy - u * 40) - PUFF_R); } }
  }
}

/** Smoke where somebody is home. City chimneys come from gfx/city if it tells where it built them (`lived`). */
const HEARTHS: [string, number, number][] = [["w_house", 0.72, 0.96], ["w_farmhouse", 0.7, 0.96], ["w_cabin", 0.72, 0.96], ["w_witchhut", 0.6, 0.97], ["w_teahouse", 0.3, 0.9], ["w_igloo", 0.5, 0.95], ["w_stilthut", 0.7, 0.95]];
class Smoke extends Resident {
  private at: { x: number; y: number; c: string; h: number; g?: number }[] | null = null;
  constructor(L: Life) { super(L, 128 * TILE, 128 * TILE, 99999); }
  wake() {} step(dt: number) { for (const q of this.at ?? []) { const g = this.L.sky.wind(q.x, q.y); q.g = (q.g ?? g) + (g - (q.g ?? g)) * Math.min(1, dt * 0.35); } }
  private find() {
    const out: { x: number; y: number; c: string; h: number }[] = [];
    for (const p of this.L.hub.map.props) { const k = HEARTHS.find((q) => q[0] === p.kind); if (!k) continue; const s = propSprite(p); if (s.img.height < 40) continue; const [u, v] = this.stack(p) ?? [s.img.width * k[1] - s.ax, -s.ay * k[2]]; out.push({ x: p.x + u, y: p.y + v, c: p.kind === "w_witchhut" ? "#8ab86a" : "#a8a4bc", h: hash2(p.x, p.y, 5) }); }
    return out;
  }
  /** The chimney is the narrow thing that stands up highest. */
  private stack(p: Prop): Pt | null { let b: Pt | null = null; for (const q of this.L.perches(p, 40, 0.5)) if (!b || q[1] < b[1]) b = q; return b; }
  glow(r: Renderer) {
    this.at ??= this.t > 2 ? this.find() : null; const c = r.ctx, t = this.L.t;
    for (const q of this.at ?? []) { if (!r.onScreen(q.x, q.y, 70)) continue; const g = q.g ?? 0.2, s = puffStrip(q.c, 3);
      for (let k = 0; k < 6; k++) { const u = (t * 0.14 + k / 6 + q.h) % 1; c.globalAlpha = 0.62 * Math.min(1, u * 8) * (1 - u); c.drawImage(s[Math.min(PUFF_N - 1, Math.floor(u * PUFF_N))], Math.round(q.x - r.ox - u * u * (18 + g * 46) + Math.sin(t * 0.8 + k * 2 + u * 4) * 3 * u) - PUFF_R, Math.round(q.y - r.oy - u * 50) - PUFF_R); } }
  }
}

/** Somebody small comes to the bowls behind the Shelter. It rolls up when it is looked at too closely. */
class Hedgehog extends Resident {
  private p = { x: 0, y: 0, face: 1, f: 0, roll: 0, wait: 0, to: 0 }; private way: Pt[];
  constructor(L: Life) { super(L, ...H(70, 56), 300); this.way = [H(78, 59.2), H(74.6, 57.4), H(70.4, 57.4), H(68.4, 58.8), H(72, 58)]; }
  wake() { this.p.x = this.way[0][0]; this.p.y = this.way[0][1]; this.p.to = 1; this.p.wait = 1; }
  step(dt: number) {
    const p = this.p, a = this.L.alarm(p.x, p.y, 32, 0.4); if (a) p.roll = 2.6; else if (p.roll > 0) { p.roll -= dt; if (p.roll <= 0) this.L.cry("squeak", p.x, p.y, 0.4); } if (p.roll > 0) return; if (p.wait > 0) { p.wait -= dt; return; }
    const [x, y] = this.way[p.to], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 2) { p.wait = p.to === 2 ? 7 : 1; p.to = (p.to + 1) % this.way.length; return; } p.f += dt * 7; p.face = dx > 0 ? 1 : -1; p.x += (dx / d) * 12 * dt; p.y += (dy / d) * 12 * dt;
  }
  things(r: Renderer, add: Add) { const p = this.p; this.L.beast(r, add, "hedgehog", p.roll > 0 ? "roll" : "walk", p.roll > 0 ? 0 : p.wait > 0 ? this.t * 2 : p.f, p.x, p.y, 0, p.face, 13); }
}

/** The family: she leads, he follows at a distance, the last duckling always finds something more interesting. */
class Ducks extends Resident {
  private hen = { x: 0, y: 0, dx: 1, v: 0 }; private drake = { x: 0, y: 0, face: 1, f: 0 }; private kids: { x: number; y: number; face: number; dip: number }[] = []; private to: Pt = [0, 0]; private sleep = false; private tired = 0; private say = 3; private wake_ = 0; private trail: Pt[] = [];
  private bed = H(76.6, 76.4);
  constructor(L: Life) { super(L, ...H(80, 70), 620); }
  /** Their water: the south side of the canal from the middle bridge to the eastern one, and the boat basin. */
  private inside(x: number, y: number) { const u = x / TILE - TOWN.x, v = y / TILE - TOWN.y; return (v > 68.6 && v < 70.4 && u > 63.8 && u < 95.4) || (v >= 70 && v < 77.6 && u > 74.8 && u < 85.4); }
  private aim(): Pt { return Math.random() < 0.45 ? H(rnd(75.4, 84.4), rnd(70, 73)) : H(rnd(64, 94.6), rnd(68, 69.2)); }
  wake() { this.sleep = Math.random() < 0.4; const p = this.sleep ? this.bed : H(rnd(75.6, 83.4), 71); this.hen.x = p[0]; this.hen.y = p[1]; this.drake.x = p[0] - 22; this.drake.y = p[1] + 2; this.trail = Array.from({ length: 90 }, (_, i) => [p[0] - i * 0.5, p[1] + Math.sin(i * 0.2)] as Pt); this.kids = Array.from({ length: 5 }, (_, i) => ({ x: p[0] - 11 - i * 7, y: p[1], face: 1, dip: 0 })); this.to = this.aim(); this.tired = this.sleep ? 60 : 0; }
  hear(x: number, y: number, reach: number) { if (Math.hypot(x - this.hen.x, y - this.hen.y) < reach) { this.sleep = false; this.tired = 0; this.L.cry("quack", this.hen.x, this.hen.y, 0.9); } }
  step(dt: number) {
    const L = this.L, h = this.hen, near = L.dist(h.x, h.y), boat = (TOWN.x - 4) * TILE + ((L.hub.t * 22) % (128 * TILE)), by = (TOWN.y + 68) * TILE; this.say -= dt; this.wake_ -= dt;
    if (this.sleep) { this.tired -= dt; const a = L.alarm(h.x, h.y, 60); if (a && a.v > 135 || this.tired < 0) { this.sleep = false; this.to = this.aim(); this.tired = 0; } this.gather(dt); return; }
    this.tired += dt; let v = 17;
    if (L.still > 2.5 && near < 130 && near > 20) { // somebody stands at the edge: that means bread
      const a = Math.atan2(h.y - L.y, h.x - L.x); let q: Pt = [L.x, L.y]; for (let d = 6; d < 120; d += 5) { q = [L.x + Math.cos(a) * d, L.y + Math.sin(a) * d]; if (this.inside(...q)) break; } if (this.inside(...q)) { this.to = q; v = 26; if (Math.hypot(q[0] - h.x, q[1] - h.y) < 8 && this.say < 0) { this.say = rnd(3, 7); L.cry("quack", h.x, h.y, 0.8); } }
    } else { const a = L.alarm(h.x, h.y, 46); if (a && a.v > 60) { v = 44; if (this.say < 0) { this.say = 5; L.cry("quack", h.x, h.y); } const q: Pt = [h.x + (h.x > a.x ? 60 : -60), h.y + (h.y > a.y ? 14 : -14)]; if (this.inside(...q)) this.to = q; } }
    if (Math.abs(boat - h.x) < 74 && h.y < by + 40 && boat < h.x + 20) { this.to = [clamp(h.x + 8, ...[H(75.4, 0)[0], H(84.4, 0)[0]] as Pt), H(0, 72)[1]]; v = 34; if (this.say < 0) { this.say = 6; L.cry("quack", h.x, h.y); } } // make way for the lantern boat
    const dx = this.to[0] - h.x, dy = this.to[1] - h.y, d = Math.hypot(dx, dy);
    if (d < 5) { h.v = Math.max(0, h.v - dt * 20); if (this.tired > 70 && Math.hypot(h.x - this.bed[0], h.y - this.bed[1]) < 9) { this.sleep = true; this.tired = rnd(40, 80); } else if (Math.random() < dt * 0.5) this.to = this.tired > 70 ? this.bed : this.aim(); }
    else { h.v += (v - h.v) * dt * 2; let X = h.x + (dx / d) * h.v * dt, Y = h.y + (dy / d) * h.v * dt; if (!this.inside(X, Y)) { if (this.inside(X, h.y)) Y = h.y; else if (this.inside(h.x, Y)) X = h.x; else { X = h.x + (H(80, 0)[0] > h.x ? 1 : -1) * h.v * dt; Y = h.y; if (!this.inside(X, Y)) Y = h.y + h.v * dt * (this.y > h.y ? 1 : -1); } } if (Math.hypot(X - this.trail[0][0], Y - this.trail[0][1]) > 1) { this.trail.unshift([X, Y]); this.trail.length = 90; } h.x = X; h.y = Y; if (Math.abs(dx) > 3) h.dx = dx > 0 ? 1 : -1; if (this.wake_ < 0) { this.wake_ = 0.9; L.sky.ring(h.x - h.dx * 7, h.y, 0.25); } }
    this.gather(dt);
  }
  private gather(dt: number) {
    const L = this.L; this.kids.forEach((k, i) => {
      if (i === 4 && !this.sleep) { if (k.dip > 0) { k.dip -= dt; if (k.dip <= 0) L.cry("peep", k.x, k.y, 1); return; } if (Math.random() < dt * 0.12) { k.dip = rnd(2, 4); return; } }
      const p = this.trail[Math.min(89, 14 + i * 10)], dx = p[0] + Math.cos(i * 2.1 + this.t * 0.2) * 4 - k.x, dy = p[1] + Math.sin(i * 2.1 + this.t * 0.3) * 4 - k.y, d = Math.hypot(dx, dy); if (d < 1) return; const v = Math.min(d * 2.4, 58) * dt; k.x += (dx / d) * Math.min(v, d); k.y += (dy / d) * Math.min(v, d); if (Math.abs(dx) > 1) k.face = dx > 0 ? 1 : -1;
    });
    const q = this.trail[70], m = this.drake, dx = q[0] - m.x, dy = q[1] + 6 - m.y, d = Math.hypot(dx, dy); if (d > 3) { const v = Math.min(d * 0.9, 34) * dt; const X = m.x + (dx / d) * v, Y = m.y + (dy / d) * v; if (this.inside(X, Y) || !this.inside(m.x, m.y)) { m.x = X; m.y = Y; } if (Math.abs(dx) > 2) m.face = dx > 0 ? 1 : -1; } m.f -= dt; if (m.f < -9 && !this.sleep && d < 12) m.f = 2.2;
  }
  things(r: Renderer, add: Add) {
    const L = this.L, t = this.t, bob = (x: number) => (Math.sin(t * 2.2 + x * 0.05) > 0.3 ? 1 : 0), f = this.sleep ? t * 0.6 : t * 3;
    L.beast(r, add, "hen", this.sleep ? "sleep" : this.say > 4.6 ? "quack" : "swim", f, this.hen.x, this.hen.y, bob(this.hen.x), this.hen.dx); L.beast(r, add, "drake", this.sleep ? "sleep" : this.drake.f > 0 ? "dip" : "swim", f + 1, this.drake.x, this.drake.y, bob(this.drake.x), this.drake.face);
    for (const k of this.kids) L.beast(r, add, "duckling", "swim", t * 4 + k.x, k.x, k.y, k.dip > 0 ? 0 : bob(k.x), k.face);
  }
}

// ========================================================================================================= the Cold Store
/** The fox crosses the snow a good way off, listens, jumps, digs, and is gone. Its track stays. */
class Fox extends Resident {
  private p = { x: 0, y: 0, z: 0, dir: 1, dy: 0, a: "walk", t: 0, f: 0, on: false, hunt: 0, look: 0, scared: false }; private next = 7; private step_ = 0;
  constructor(L: Life) { super(L, 36 * TILE, 44 * TILE, 700); }
  wake() { this.p.on = false; this.next = rnd(5, 12); }
  private firm(x: number, y: number) { const t = this.L.ground(x, y); return (t === T.Snow || t === T.Ice || t === T.Path) && !this.L.col.circleBlocked(x, y, 6); }
  private enter() { // a line across the view that is open snow all the way
    const L = this.L; for (const oy of [-96, -78, 92, 74, -112]) for (const s of Math.random() < 0.5 ? [1, -1] : [-1, 1]) { let ok = 0, n = 0; for (let u = -270; u <= 270; u += 30) { n++; if (this.firm(L.x + u, L.y + oy)) ok++; } if (ok < n * 0.8) continue; let x = L.x - s * 285; while (!this.firm(x, L.y + oy) && Math.abs(x - L.x) > 170) x += s * 10; if (!this.firm(x, L.y + oy)) continue; Object.assign(this.p, { x, y: L.y + oy, z: 0, dir: s, dy: 0, a: "walk", t: 0, f: 0, on: true, hunt: rnd(110, 260), look: 0, scared: false }); return; }
    this.next = 8;
  }
  hear(x: number, y: number, reach: number) { const p = this.p; if (p.on && Math.hypot(x - p.x, y - p.y) < reach * 1.4) this.bolt(x); }
  private bolt(x: number) { const p = this.p; if (p.scared) return; p.scared = true; p.dir = p.x > x ? 1 : -1; p.a = "run"; p.z = 0; this.L.cry("yip", p.x, p.y, 0.8); }
  step(dt: number) {
    const L = this.L, p = this.p; if (!p.on) { if (L.sky.at("frost", L.x, L.y) > 0.6 && (this.next -= dt) < 0) this.enter(); return; }
    p.t += dt; const a = L.alarm(p.x, p.y, 78), d = L.dist(p.x, p.y); if (d > 330) { p.on = false; this.next = rnd(40, 90); return; }
    if (a && a.v > 30 && !p.scared) this.bolt(a.x);
    const move = (v: number) => { const nx = p.x + p.dir * v * dt; let ny = p.y + p.dy * v * dt; if (!this.firm(nx + p.dir * 10, ny)) { if (this.firm(nx, ny - 9)) ny -= v * dt * 0.8; else if (this.firm(nx, ny + 9)) ny += v * dt * 0.8; } p.x = nx; p.y = ny; p.f += dt * v * 0.12; this.step_ += v * dt; if (this.step_ > (p.scared ? 15 : 8)) { this.step_ = 0; L.print(p.x, p.y + (p.f % 2 < 1 ? 1 : -1), p.dir > 0 ? 0 : Math.PI, "paw"); if (p.scared) for (let i = 0; i < 2; i++) L.sky.throw("snow", p.x - p.dir * 8, p.y, 1, -p.dir * rnd(10, 40), rnd(-8, 8), rnd(14, 30), "#eaf4ff", 0.8); } };
    if (p.scared) { move(165); return; }
    if (L.sky.aurora > 0.4) { p.a = "look"; return; } // even the fox stops for that
    switch (p.a) {
      case "walk": move(34); if ((p.hunt -= 34 * dt) < 0 && p.x > L.x - 200 && p.x < L.x + 200) { p.a = "hark"; p.t = 0; } else if (d < 130 && L.still > 1.5 && p.look === 0) { p.a = "look"; p.t = 0; p.look = 1; } break;
      case "look": if (p.t > 2.6) { p.a = "walk"; p.t = 0; } break;
      case "hark": if (p.t > 1.7) { p.a = "leap"; p.t = 0; } break;
      case "leap": p.x += p.dir * 44 * dt; p.z = Math.sin(clamp(p.t / 0.62) * Math.PI) * 26; if (p.t > 0.62) { p.a = "dive"; p.t = 0; p.z = 0; L.cry("snow", p.x, p.y, 1.4); for (let i = 0; i < 16; i++) L.sky.throw("snow", p.x + p.dir * 8, p.y, 1, rnd(-46, 46), rnd(-16, 16), rnd(24, 66), i % 3 ? "#eaf4ff" : "#c4dcff", 1.2); } break;
      case "dive": if (p.t > 0.35) { p.a = "dig"; p.t = 0; } break;
      case "dig": if (Math.random() < dt * 22) L.sky.throw("snow", p.x - p.dir * 3, p.y, 2, -p.dir * rnd(12, 40), rnd(-10, 10), rnd(20, 44), "#eaf4ff", 1); if (p.t > 1.8) { p.a = "look"; p.t = 0.6; p.hunt = rnd(200, 420); } break;
    }
  }
  things(r: Renderer, add: Add) { const p = this.p; if (!p.on) return; const f = p.a === "walk" || p.a === "run" ? p.f : p.a === "dig" ? p.t * 7 : p.a === "look" ? (p.t % 1.7 > 1.5 ? 1 : 0) : 0; this.L.beast(r, add, "fox", p.a, f, p.x, p.y, p.z, p.dir, p.a === "dive" || p.a === "dig" ? 0 : 22); }
}
/** Seldom, over the frozen lake, for somebody who stays: the snow stops and the sky comes down into the ice. */
class Aurora extends Resident {
  private rest = 0; private here = 0;
  constructor(L: Life) { super(L, 35 * TILE, 45 * TILE, 460); }
  wake() { this.here = 0; }
  step(dt: number) {
    const L = this.L; this.rest -= dt; if (L.sky.dance > 0) return;
    this.here += this.me() < 300 ? dt : -dt; if (this.rest < 0 && this.me() < 280 && (L.still > 9 || this.here > 100)) { L.sky.dance = 48; this.rest = 470; L.cry("shimmer", L.x, L.y - 60, 1.6); }
  }
  lights(_r: Renderer, add: (l: GpuLight) => void) { const a = this.L.sky.aurora; if (a > 0.02) for (const [u, c] of [[-120, "#5affb0"], [90, "#7a8aff"]] as [number, string][]) add({ x: this.L.x + u + Math.sin(this.t * 0.4) * 50, y: this.L.y - 50, r: 210, color: c, a: a * 0.1, own: true }); }
}

// ======================================================================================================= Blossom Springs
/** Eleven koi. They come to whoever stands still at the water, the golden one first, and scatter from quick feet. */
class Koi extends Resident {
  private fish: { x: number; y: number; a: number; v: number; look: number; shy: number; t: number; beat: number; tx: number; ty: number; gulp: number }[] = [];
  constructor(L: Life) { super(L, 113 * TILE, 47 * TILE, 460); }
  private any(): Pt { const a = rnd(0, 6.28), q = Math.sqrt(Math.random()) * 0.8; return [this.x + Math.cos(a) * q * 11 * TILE, this.y + Math.sin(a) * q * 7 * TILE]; }
  wake() { this.fish = Array.from({ length: 11 }, (_, i) => { const [x, y] = this.any(), [tx, ty] = this.any(); return { x, y, a: rnd(0, 6), v: 10, look: i === 0 ? 2 : [0, 1, 3, 4, 0][i % 5], shy: i / 11, t: rnd(0, 5), beat: rnd(0, 9), tx, ty, gulp: 0 }; }); }
  hear(x: number, y: number, reach: number) { for (const f of this.fish) if (Math.hypot(f.x - x, f.y - y) < reach) { f.t = 3; f.v = 110; f.tx = f.x + (f.x - x); f.ty = f.y + (f.y - y); } }
  step(dt: number) {
    const L = this.L, S = L.sky, near = this.me() < 260; let edge: Pt | null = null;
    if (near && L.still > 1.2) { const a = Math.atan2(this.y - L.y, this.x - L.x); for (let d = 0; d < 100; d += 4) { const x = L.x + Math.cos(a) * d, y = L.y + Math.sin(a) * d; if (S.shore(x, y) > 8) { edge = [x, y]; break; } } }
    for (const f of this.fish) {
      f.t -= dt; const w = L.alarm(f.x, f.y, 58), d0 = Math.hypot(f.tx - f.x, f.ty - f.y);
      if (w && w.v > 50) { if (f.v < 60) { f.v = 120; if (Math.random() < 0.2) S.ring(f.x, f.y, 0.7); } const a = Math.atan2(f.y - w.y, f.x - w.x) + rnd(-0.5, 0.5); f.tx = f.x + Math.cos(a) * 90; f.ty = f.y + Math.sin(a) * 60; f.t = 2.5; }
      else if (edge && L.still > 1.5 + f.shy * 9) { const a = f.shy * 26 + this.t * 0.35; f.tx = edge[0] + Math.cos(a) * (9 + f.shy * 20); f.ty = edge[1] + 5 + Math.sin(a) * (6 + f.shy * 12); f.t = 1; if (d0 < 9 && Math.random() < dt * 0.35) { f.gulp = 0.4; S.ring(f.x, f.y, 0.5); if (Math.random() < 0.4) L.cry("plop", f.x, f.y, 0.7); } }
      else if (f.t < 0 || d0 < 8) { [f.tx, f.ty] = this.any(); f.t = rnd(5, 12); }
      f.gulp -= dt; let a = Math.atan2(f.ty - f.y, f.tx - f.x) - f.a; a = Math.atan2(Math.sin(a), Math.cos(a)); f.a += clamp(a, -2.6 * dt, 2.6 * dt) * (f.v > 40 ? 2.4 : 1); const want = d0 < 14 ? 6 : 17; f.v += (want - f.v) * dt * (f.v > 40 ? 1.1 : 2);
      const X = f.x + Math.cos(f.a) * f.v * dt, Y = f.y + Math.sin(f.a) * f.v * 0.8 * dt; if (S.shore(X, Y) > 5 || S.shore(f.x, f.y) < 5) { f.x = X; f.y = Y; } else { f.a += dt * 4; if (f.t > 1.5) f.t = 1; if (S.shore(f.x, f.y) < 5) { f.x += Math.sign(this.x - f.x) * 14 * dt; f.y += Math.sign(this.y - f.y) * 14 * dt; } }
      f.beat += dt * (3 + f.v * 0.14);
    }
  }
  swim(c: CanvasRenderingContext2D, r: Renderer) {
    for (const f of this.fish) if (r.onScreen(f.x, f.y, 14)) { this.L.sees("koi", f.x, f.y, 90); const s = fishSprite(f.a, Math.floor(f.beat) % 4, f.look), X = Math.round(f.x - r.ox) - FISH_R, Y = Math.round(f.y - r.oy) - FISH_R; c.globalAlpha = 0.28; c.fillStyle = "#04081a"; c.fillRect(X + FISH_R - 4, Y + FISH_R + 5, 9, 3); c.globalAlpha = 1; c.drawImage(s, X, Y); }
  }
}

// ==================================================================================================== Nine Lives Cemetery
type Crow = { x: number; y: number; z: number; hx: number; hy: number; hz: number; mode: "perch" | "ground" | "fly" | "mob"; t: number; ph: number; face: number; sx: number; sy: number; sz: number; k: number; dur: number; nx: number; ny: number; nz: number; caw: number };
/** Six crows, one dead tree. The owl of the bell tower comes out when it is quiet, and it is never quiet for long. */
class Crows extends Resident {
  private crows: Crow[] = []; private tree: Prop | null; private tower: Prop | null; private calm = 5;
  private owl = { x: 0, y: 0, z: 0, mode: "home" as "home" | "out" | "sit" | "back", t: 0, face: 1, sx: 0, sy: 0, sz: 0, k: 0 }; private post: Pt; private high = 15; private quiet = 0;
  constructor(L: Life) { super(L, 208 * TILE, 55 * TILE, 420); this.tree = L.prop("w_dead", 207.8 * TILE, 52.4 * TILE); this.tower = L.prop("w_belltower", 205.4 * TILE, 62.4 * TILE); const g = L.prop("w_tomb", 213 * TILE, 50 * TILE, 160); this.post = W(213, 50); if (g) { const [u, v] = L.crown(g, 7, 2); this.post = [g.x + u, g.y]; this.high = v; } if (this.tree) { this.x = this.tree.x; this.y = this.tree.y; } }
  private home(c: Crow) { c.nx = c.hx; c.ny = c.hy; c.nz = c.hz; this.up(c, "fly"); }
  private up(c: Crow, mode: "fly" | "mob") { c.sx = c.x; c.sy = c.y; c.sz = c.z; c.k = 0; c.dur = Math.hypot(c.nx - c.x, c.ny - c.y - c.nz + c.z) / 115 + 0.4; c.mode = mode; }
  wake() { const at = this.tree ? this.L.perches(this.tree, 6) : [[0, 0]] as Pt[]; this.crows = Array.from({ length: 6 }, (_, i) => { const [u, v] = at[i % at.length], x = this.x + u, z = -v; return { x, y: this.y, z, hx: x, hy: this.y, hz: z, mode: "perch", t: rnd(1, 7), ph: rnd(0, 9), face: i & 1 ? 1 : -1, sx: 0, sy: 0, sz: 0, k: 0, dur: 1, nx: 0, ny: 0, nz: 0, caw: 0 }; }); this.owl.mode = "home"; this.quiet = 0; }
  hear(x: number, y: number, reach: number) { if (Math.hypot(x - this.x, y - this.y) < reach) this.rise(x); if (this.owl.mode === "sit") this.leave(); }
  private rise(from: number) { this.calm = 0; this.L.cry("flock", this.x, this.y, 0.7); this.L.cry("caw", this.x, this.y); for (const c of this.crows) { const s = from > this.x ? -1 : 1; c.nx = this.x + s * rnd(50, 170); c.ny = this.y + rnd(-70, 40); c.nz = rnd(70, 120); this.up(c, "fly"); c.k = -rnd(0, 0.35); c.caw = rnd(0, 1); } }
  private leave() { const o = this.owl; o.mode = "back"; o.k = 0; o.sx = o.x; o.sy = o.y; o.sz = o.z; this.L.cry("hiss", o.x, o.y, 0.8); }
  step(dt: number) {
    const L = this.L, o = this.owl, T0 = this.tower, a = L.alarm(this.x, this.y, 62); this.calm += dt; for (const c of this.crows) { c.t -= dt; c.ph += dt; c.caw -= dt; }
    if (a && (a.v > 70 || Math.hypot(a.x - this.x, a.y - this.y) < 26) && this.calm > 7 && this.crows.some((c) => c.mode === "perch")) this.rise(a.x);
    // The owl
    o.t += dt; const door: [number, number, number] = T0 ? [T0.x, T0.y, propSprite(T0).ay * 0.72] : [this.x, this.y, 60]; this.quiet = L.v < 8 && L.dist(...this.post) > 46 ? this.quiet + dt : 0;
    if (o.mode === "home") { [o.x, o.y, o.z] = door; if (this.quiet > 5 && o.t > 14 && L.dist(...this.post) < 260) { o.mode = "out"; o.k = 0; } }
    else if (o.mode === "out" || o.mode === "back") { o.k += dt * 0.55; const k = clamp(o.k), e = k * k * (3 - 2 * k), out = o.mode === "out", A = out ? door : [o.sx, o.sy, o.sz], Bq = out ? [this.post[0], this.post[1], this.high] : door; o.face = Bq[0] > A[0] ? 1 : -1; o.x = A[0] + (Bq[0] - A[0]) * e; o.y = A[1] + (Bq[1] - A[1]) * e; o.z = A[2] + (Bq[2] - A[2]) * e + Math.sin(k * Math.PI) * 14; if (k >= 1) { o.mode = out ? "sit" : "home"; o.t = 0; if (out) L.cry("hoot", o.x, o.y); } }
    else { const n = this.crows.filter((c) => c.mode === "mob").length; if (o.t > 3.5 && n === 0 && o.t < 6) { this.crows.slice(0, 3).forEach((c, i) => { c.nx = o.x + (i - 1) * 40; c.ny = o.y - 6; c.nz = 52; this.up(c, "mob"); c.t = 9 + i; c.k = -i * 0.3; }); L.cry("caw", this.x, this.y); } if (o.t > 11 || L.alarm(o.x, o.y, 44)) this.leave(); }
    for (const c of this.crows) {
      if (c.mode === "fly" || c.mode === "mob") {
        c.k += dt / c.dur; const k = clamp(c.k), e = k * k * (3 - 2 * k);
        if (c.k < 1) { if (c.k > 0) { c.x = c.sx + (c.nx - c.sx) * e; c.y = c.sy + (c.ny - c.sy) * e; c.z = c.sz + (c.nz - c.sz) * e + Math.sin(k * Math.PI) * 12; c.face = c.nx > c.sx ? 1 : -1; } continue; }
        if (c.mode === "mob") { // round and round, and down at its head
          if (o.mode !== "sit" || c.t < 0) { this.home(c); c.caw = 0.6; continue; } const q = c.ph * 3 + c.hx, X = o.x + Math.cos(q) * 34, dive = Math.max(0, Math.sin(c.ph * 2.3 + c.hz)); c.face = -Math.sin(q) > 0 ? 1 : -1; c.x += (X - c.x) * dt * 5; c.y += (o.y + Math.sin(q) * 10 - c.y) * dt * 5; c.z += (54 - dive * 30 - c.z) * dt * 6; if (c.caw < -0.9 && Math.random() < dt * 2) { c.caw = 0.4; L.cry("caw", c.x, c.y); } continue;
        }
        if (c.nz > 0 && Math.abs(c.nx - c.hx) > 1) { if (this.calm > 3 && !L.alarm(this.x, this.y, 80)) this.home(c); else { c.nx += rnd(-60, 60); c.ny += rnd(-20, 20); c.nz = rnd(70, 120); this.up(c, "fly"); } } else { c.mode = c.nz > 0 ? "perch" : "ground"; c.x = c.nx; c.y = c.ny; c.z = c.nz; c.t = rnd(3, 9); }
        continue;
      }
      if (c.mode === "ground" && L.alarm(c.x, c.y, 50)) { this.home(c); L.cry("caw", c.x, c.y); continue; }
      if (c.t > 0) continue; c.t = rnd(2, 8); if (Math.random() < 0.3) { c.caw = 0.5; L.cry("caw", c.x, c.y, 0.7); } else if (Math.random() < 0.4) c.face = -c.face;
      else if (c.mode === "perch" && this.calm > 12 && this.crows.filter((q) => q.mode === "ground").length < 2) { const x = this.x + rnd(-70, 70), y = this.y + rnd(14, 50); if (!L.col.circleBlocked(x, y, 5) && !L.alarm(x, y, 70)) { c.nx = x; c.ny = y; c.nz = 0; this.up(c, "fly"); } } else if (c.mode === "ground" && Math.random() < 0.4) this.home(c);
    }
  }
  things(r: Renderer, add: Add) {
    const L = this.L, o = this.owl; for (const c of this.crows) { const fly = (c.mode === "fly" || c.mode === "mob") && c.k > 0; L.beast(r, add, "crow", fly ? "fly" : c.caw > 0 ? "caw" : c.mode === "ground" && Math.sin(c.ph * 2) > 0.2 ? "peck" : "idle", c.ph * (fly ? 11 : 4), c.x, c.y, c.z, c.face, c.mode === "ground" ? 12 : 0, fly ? c.y + 40 : c.y + 0.5); }
    if (o.mode === "out" || o.mode === "back") L.beast(r, add, "owlfly", "fly", o.k * 16, o.x, o.y, o.z, o.face, 0, o.y + 60); else if (o.mode === "sit") L.beast(r, add, "owl", this.crows.some((c) => c.mode === "mob" && c.k >= 1) ? "blink" : "idle", 0, o.x, o.y, this.high, o.face, 0, o.y + 0.5);
  }
  glow(r: Renderer) { if (this.owl.mode === "sit" && !this.crows.some((c) => c.mode === "mob" && c.k >= 1)) eyes(r, this.L, this.owl.x, this.owl.y - this.high, this.t); }
}
/** Two yellow eyes that follow whoever walks by. */
function eyes(r: Renderer, L: Life, x: number, y: number, t: number) {
  if (!r.onScreen(x, y, 20) || t % 5.3 < 0.16) return; const c = r.ctx, X = Math.round(x - r.ox), Y = Math.round(y - r.oy) - 12, dx = L.x - x > 24 ? 1 : 0, dy = L.y - y > 10 ? 1 : 0; for (const e of [-4, 1]) { c.fillStyle = "#ffd84a"; c.fillRect(X + e, Y, 3, 3); c.fillStyle = "#fff4b0"; c.fillRect(X + e, Y, 2, 1); c.fillStyle = "#1a1208"; c.fillRect(X + e + dx + (L.x > x - 24 && dx === 0 ? 1 : 0), Y + 1 + dy * 0, 1, 2); }
}
/** Some of those who lie here come out while nobody hurries. A dog sits down beside whoever sits long enough. */
class Ghosts extends Resident {
  private all: { kind: string; x: number; y: number; hx: number; hy: number; a: number; tx: number; ty: number; t: number; face: number }[] = [];
  constructor(L: Life) { super(L, 221 * TILE, 45 * TILE, 440); }
  wake() { const g = this.L.props("w_tomb", this.x, this.y, 330); this.all = [0, 1, 2].map((i) => { const p = g[Math.floor(((i + 0.5) / 3) * g.length)] ?? { x: this.x + i * 40, y: this.y }; return { kind: `ghost${i}`, x: p.x + 9, y: p.y + 6, hx: p.x + 9, hy: p.y + 6, a: 0, tx: p.x + 9, ty: p.y + 6, t: rnd(2, 8), face: 1 }; }); }
  hear(x: number, y: number, reach: number) { for (const g of this.all) if (Math.hypot(g.x - x, g.y - y) < reach) g.a = 0; }
  step(dt: number) {
    const L = this.L; this.all.forEach((g, i) => {
      const d = L.dist(g.x, g.y), run = L.v > 90 && d < 190, show = !run && (L.v < 8 ? d > 14 : d > 62), was = g.a; g.a = clamp(g.a + (show ? 0.4 : -1.8) * dt); if (was > 0.5 && g.a <= 0.5) L.cry("sigh", g.x, g.y); if (g.a === 0 && !show) { g.x = g.tx = g.hx; g.y = g.ty = g.hy; return; } g.t -= dt;
      if (i === 1 && L.still > 7 && d < 230) { g.tx = L.x + (g.hx > L.x ? 19 : -19); g.ty = L.y + 1; } // it only wanted company
      else if (g.t < 0) { g.t = rnd(4, 11); const far = Math.hypot(g.x - g.hx, g.y - g.hy) > 60; g.tx = far ? g.hx : g.x + rnd(-44, 44); g.ty = far ? g.hy : g.y + rnd(-22, 22); }
      const dx = g.tx - g.x, dy = g.ty - g.y, q = Math.hypot(dx, dy); if (q > 2) { g.x += (dx / q) * 15 * dt; g.y += (dy / q) * 15 * dt; if (Math.abs(dx) > 2) g.face = dx > 0 ? 1 : -1; } else if (i === 1 && L.still > 7) g.face = L.x > g.x ? 1 : -1;
    });
  }
  glow(r: Renderer) { const c = r.ctx; for (const g of this.all) if (g.a > 0.02 && r.onScreen(g.x, g.y, 30)) { if (g.a > 0.5) this.L.sees("ghost", g.x, g.y); const X = Math.round(g.x - r.ox), Y = Math.round(g.y - r.oy) - 4 + Math.round(Math.sin(this.t * 1.7 + g.hx) * 1.5); c.globalCompositeOperation = "lighter"; c.globalAlpha = g.a * 0.12; c.drawImage(r.glow("#8affd8", 22), X - 22, Y - 30); c.globalCompositeOperation = "source-over"; c.globalAlpha = g.a * 0.74; drawBeast(c, beastOf(g.kind), "float", Math.floor(this.t * 4), X, Y, g.face); } c.globalAlpha = 1; }
  lights(_r: Renderer, add: (l: GpuLight) => void) { for (const g of this.all) if (g.a > 0.05) add({ x: g.x, y: g.y - 8, r: 46, color: "#8affd8", a: g.a * 0.28, own: true }); }
}

// ========================================================================================================== Whisper Woods
/** The old owl by the hollow giant. It has sat on that branch for as long as anyone remembers. */
class WoodOwl extends Resident {
  private seat: [number, number, number, number][] = []; private at = 0; private k = -1; private rest = 0; private hoot = 6; private x0 = 0; private y0 = 0;
  constructor(L: Life) { super(L, 33.4 * TILE, 124 * TILE, 420); }
  private find() { const L = this.L, trees = L.hub.map.props.filter((p) => /^w_(oak|birch|maple|fir)$/.test(p.kind) && Math.abs(p.x - this.x) < 190 && Math.abs(p.y - this.y) < 110 && propSprite(p).ay > 40 && Math.hypot(p.x - 25 * TILE, p.y - 121 * TILE) > 70); trees.sort((a, b) => Math.abs(Math.hypot(a.x - this.x, a.y - this.y) - 90) - Math.abs(Math.hypot(b.x - this.x, b.y - this.y) - 90)); const a = trees[0], b = trees.find((q) => a && Math.sign(q.x - this.x) !== Math.sign(a.x - this.x)) ?? trees[1]; this.seat = [a, b].filter(Boolean).map((p) => [p.x + 3, p.y, propSprite(p).ay * 0.42, p.y + 0.6]); }
  wake() { if (!this.seat.length) this.find(); this.k = -1; this.hoot = 5; }
  step(dt: number) {
    const L = this.L, s = this.seat[this.at]; this.rest -= dt; if (!s) return; if (this.k >= 0) { const was = this.k; this.k += dt / 3.4; if (was < 0.5 && this.k >= 0.5) for (let i = 0; i < 2; i++) L.sky.throw("feather", this.x0 + i * 7, this.y0, 58 - i * 9, 0, 0, 0, "#cbb4a0", 16); if (this.k >= 1) { this.k = -1; this.at = 1 - this.at; this.rest = 300; } return; }
    if (this.seat.length > 1 && this.rest < 0 && L.still > 13 && L.dist(this.x, this.y) < 130) { this.k = 0; this.x0 = L.x; this.y0 = L.y; } // so still that it forgets somebody is there
    if ((this.hoot -= dt) < 0) { this.hoot = rnd(9, 20); if (L.v < 8) L.cry("hoot", s[0], s[1], 0.9); }
  }
  things(r: Renderer, add: Add) {
    const s = this.seat[this.at], e = this.seat[1 - this.at]; if (!s) return; if (this.k < 0 || !e) { this.L.beast(r, add, "owl", "idle", 0, s[0], s[1], s[2], 1, 0, s[3]); return; }
    const k = this.k, u = 1 - k, q = (a: number, m: number, b: number) => u * u * a + 2 * u * k * m + k * k * b, x = q(s[0], this.x0 * 2 - (s[0] + e[0]) / 2, e[0]), y = q(s[1], this.y0 * 2 - (s[1] + e[1]) / 2, e[1]), z = q(s[2], 42, e[2]); this.L.beast(r, add, "owlfly", "fly", k < 0.25 || k > 0.8 ? k * 40 : 1, x, y, z, e[0] > s[0] ? 1 : -1, 18, Math.max(y, this.y0) + 50); // low over one's head, without a sound
  }
  glow(r: Renderer) { const s = this.seat[this.at]; if (s && this.k < 0) eyes(r, this.L, s[0], s[1] - s[2], this.t + 2); }
}
/** Up the far side of the trunk, and a look round it. */
class Squirrel extends Resident {
  private tree: Prop | null = null; private p = { x: 0, y: 0, z: 0, face: 1, mode: "ground" as "ground" | "run" | "climb" | "up", t: 0, tx: 0, ty: 0, f: 0 };
  constructor(L: Life) { super(L, 41 * TILE, 95 * TILE, 340); }
  wake() { this.tree ??= this.L.hub.map.props.filter((p) => /^w_(oak|birch|maple)$/.test(p.kind)).sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0] ?? null; const t = this.tree; this.p.x = (t?.x ?? this.x) + 24; this.p.y = (t?.y ?? this.y) + 12; this.p.z = 0; this.p.mode = "ground"; }
  step(dt: number) {
    const L = this.L, p = this.p, t = this.tree; if (!t) return; p.t -= dt; const a = L.alarm(p.x, p.y, p.mode === "up" ? 84 : 70);
    if (p.mode === "ground") { if (a) { p.mode = "run"; p.tx = t.x + (a.x > t.x ? -3 : 3); p.ty = t.y + 1; } else if (p.t < 0) { p.t = rnd(1, 4); if (Math.random() < 0.5) { const x = t.x + rnd(-46, 46), y = t.y + rnd(6, 34); if (!L.col.circleBlocked(x, y, 5)) { p.mode = "run"; p.tx = x; p.ty = y; } } } }
    else if (p.mode === "run") { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = (a ? 130 : 55) * dt; p.f += dt * (a ? 13 : 8); if (d <= v + 1) { p.x = p.tx; p.y = p.ty; p.mode = a ? "climb" : "ground"; p.t = rnd(1, 3); L.cry("rustle", p.x, p.y); } else { p.x += (dx / d) * v; p.y += (dy / d) * v; p.face = dx > 0 ? 1 : -1; } }
    else if (p.mode === "climb") { p.f += dt * 12; p.z += 62 * dt; if (p.z > 26) { p.mode = "up"; p.t = 3; L.sky.shake(t.x, t.y, 3); } } else if (a) p.t = 3.5; else if (p.t < 0) { p.f += dt * 7; p.z -= 24 * dt; if (p.z <= 0) { p.z = 0; p.mode = "ground"; p.t = 1; } }
  }
  things(r: Renderer, add: Add) { const p = this.p, t = this.tree; if (!t) return; const up = p.z > 0; this.L.beast(r, add, up ? "climber" : "squirrel", up ? "climb" : p.mode === "run" ? "run" : "idle", up ? (p.mode === "up" && p.t > 0 ? 0 : p.f) : p.mode === "run" ? p.f : this.t * 1.6, p.x, p.y, p.z, p.face, up ? 0 : 12, up ? t.y + 0.6 : p.y); }
}

// ======================================================================================================= Halfpipe Heights
/** Moths gather in the floodlight, so the bats do too. Paper blows down the run in every gust. */
class Bats extends Resident {
  private lamps: Pt[] = []; private bats: { x: number; y: number; z: number; q: number; home: number; face: number }[] = []; private sheet = 2;
  constructor(L: Life) { super(L, 226 * TILE, 118 * TILE, 620); }
  wake() { this.lamps = this.L.props("w_flood", this.x, this.y, 600).map((p) => [p.x, p.y]); this.bats = this.lamps.slice(0, 2).flatMap(([x, y], i) => [0, 1].slice(i).map((k) => ({ x, y, z: 60, q: k * 3 + i, home: i, face: 1 }))); }
  step(dt: number) {
    const L = this.L; for (const b of this.bats) { const [x, y] = this.lamps[b.home], n = b.q += dt * 1.25, X = x + Math.sin(n) * 74 + Math.sin(n * 2.7) * 22, Y = y + 26 + Math.sin(n * 1.6) * 30, px = b.x; b.x += (X - b.x) * dt * 3.4; b.y += (Y - b.y) * dt * 3.4; b.z = 56 + Math.sin(n * 3.1) * 16; if (Math.abs(b.x - px) > 0.1) b.face = b.x > px ? 1 : -1; }
    if ((this.sheet -= dt) < 0) { const x = L.x + rnd(60, 280), y = L.y + rnd(-120, 120); this.sheet = 0.6; if (L.sky.at("heights", x, y) > 0.5 && L.sky.wind(x, y) > 0.62 && !L.col.blocked(x, y)) { L.sky.throw("paper", x, y, rnd(6, 20), -20, 0, 0, "#e8e4d8", 8); this.sheet = rnd(1.5, 4); } }
  }
  things(r: Renderer, add: Add) { for (const b of this.bats) this.L.beast(r, add, "bat", "fly", b.q * 9, b.x, b.y, b.z, b.face, 9, b.y + 60); }
}

// ============================================================================================================ Moon Meadow
type Rabbit = { x: number; y: number; hole: number; mode: "graze" | "hop" | "alert" | "flee" | "in" | "peek"; t: number; tx: number; ty: number; face: number; f: number; shy: number };
/** A burrow by the farmer's cabbages. One always stands up and watches; when it thumps, there are no rabbits. */
class Rabbits extends Resident {
  private all: Rabbit[] = []; private holes: Pt[] = []; private down = 0;
  constructor(L: Life) { const [x, y] = L.open(24.5 * TILE, 227.6 * TILE, 40, (t) => t === T.Grass || t === T.Path); super(L, x, y, 420); for (const [u, v] of [[-34, -6], [6, -14], [36, 8]]) this.holes.push([x + u, y + v]); }
  wake() { this.down = 0; this.all = Array.from({ length: 5 }, (_, i) => ({ x: this.x + (i - 2) * 22 + rnd(-6, 6), y: this.y + 12 + (i % 2) * 14, hole: i % 3, mode: i ? "graze" : "alert", t: rnd(0, 3), tx: 0, ty: 0, face: i & 1 ? 1 : -1, f: 0, shy: i / 5 })); }
  private bolt(x: number, y: number) { if (this.down > 0) return; this.down = 4; this.L.cry("thump", x, y, 1.3); this.L.sky.throw("dust", x, y, 1, 0, 0, 4, "#9a8a78", 0.5); for (const r of this.all) if (r.mode !== "in" && r.mode !== "peek") { r.mode = "flee"; let b = 0; for (let i = 1; i < 3; i++) if (Math.hypot(this.holes[i][0] - r.x, this.holes[i][1] - r.y) < Math.hypot(this.holes[b][0] - r.x, this.holes[b][1] - r.y)) b = i; r.hole = b; [r.tx, r.ty] = this.holes[b]; r.t = 0.12 + Math.hypot(r.x - x, r.y - y) * 0.003; } }
  hear(x: number, y: number, reach: number) { if (Math.hypot(x - this.x, y - this.y) < reach) this.bolt(this.all[0].x, this.all[0].y); }
  step(dt: number) {
    const L = this.L, trust = L.still > 5 ? 0.42 : 1, a = L.alarm(this.x, this.y, 112 * trust); this.down = Math.max(0, this.down - dt); if (a) { const w = this.all.find((r) => r.mode === "alert") ?? this.all[0]; if (this.all.some((r) => r.mode !== "in" && r.mode !== "flee" && r.mode !== "peek")) this.bolt(w.x, w.y); this.down = Math.max(this.down, 2.5); }
    this.all.forEach((r, i) => {
      r.t -= dt; const [hx, hy] = this.holes[r.hole];
      if (r.mode === "in") { if (this.down <= 0 && r.t < -r.shy * 7) { r.mode = "peek"; r.t = rnd(1.4, 2.8); r.x = hx; r.y = hy + 2; } return; }
      if (r.mode === "peek") { if (a) { r.mode = "in"; r.t = 0; } else if (r.t < 0) { r.mode = "hop"; r.tx = hx + rnd(-20, 20); r.ty = hy + rnd(10, 22); L.cry("rustle", r.x, r.y, 0.6); } return; }
      if (r.mode === "flee" || r.mode === "hop") {
        if (r.mode === "flee" && r.t > 0) return; const dx = r.tx - r.x, dy = r.ty - r.y, d = Math.hypot(dx, dy), v = (r.mode === "flee" ? 150 : 42) * dt; r.f += dt * (r.mode === "flee" ? 15 : 7); if (Math.abs(dx) > 1) r.face = dx > 0 ? 1 : -1;
        if (d <= v + 1) { r.x = r.tx; r.y = r.ty; if (r.mode === "flee") { r.mode = "in"; r.t = 0; L.sky.throw("dust", r.x, r.y, 1, 0, 0, 4, "#7a6a58", 0.4); } else { r.mode = i === 0 ? "alert" : "graze"; r.t = rnd(2, 6); } } else { r.x += (dx / d) * v; r.y += (dy / d) * v; } return;
      }
      if (r.t > 0) return; r.t = rnd(2, 7); if (i === 0) { r.face = L.dist(this.x, this.y) < 260 ? (L.x > r.x ? 1 : -1) : -r.face; return; } // the lookout stays up
      if (i === 4 && L.still > 9 && L.dist(this.x, this.y) < 190) { const q = L.dist(r.x, r.y); if (q > 30) { r.tx = r.x + ((L.x - r.x) / q) * 22; r.ty = r.y + ((L.y - r.y) / q) * 22; r.mode = "hop"; } return; } // the smallest is curious
      if (Math.random() < 0.6) { r.tx = this.x + rnd(-64, 64); r.ty = this.y + rnd(-4, 42); if (!L.col.circleBlocked(r.tx, r.ty, 6)) r.mode = "hop"; }
    });
  }
  floor(r: Renderer) { const h = holeSprite(); for (const [x, y] of this.holes) if (r.onScreen(x, y, 14)) r.ctx.drawImage(h, Math.round(x - r.ox) - 7, Math.round(y - r.oy) - 5); }
  things(r: Renderer, add: Add) { this.all.forEach((q) => { if (q.mode === "in") return; const a = q.mode === "graze" ? "eat" : q.mode === "alert" ? "alert" : q.mode === "peek" ? "peek" : "run"; this.L.beast(r, add, "rabbit", a, a === "run" ? q.f : a === "peek" ? (q.t > 1 ? 1 : 0) : this.t * 2 + q.shy * 5, q.x, q.y, 0, q.face, a === "peek" ? 0 : 11); }); }
}
/** A hundred and forty starlings sleep in the wheat. Run through it and the whole flock stands up over the meadow. Once in a long while. */
class Wheat extends Resident {
  private birds: { x: number; y: number; z: number; vx: number; vy: number; vz: number; h: number; g: number; hx: number; hy: number }[] = []; private up = -1; private rest = 0;
  constructor(L: Life) { super(L, 16.5 * TILE, 206 * TILE, 520); }
  wake() { this.up = -1; this.birds = Array.from({ length: 140 }, (_, i) => { const hx = (9.4 + hash2(i, 1, 5) * 14.2) * TILE, hy = (203.6 + hash2(i, 2, 5) * 5.4) * TILE; return { x: hx, y: hy, z: 0, vx: 0, vy: 0, vz: 0, h: hash2(i, 3, 5), g: hash2(i, 4, 5), hx, hy }; }); }
  hear(x: number, y: number, reach: number) { if (Math.abs(x - this.x) < 130 + reach * 0.3 && Math.abs(y - this.y) < 70 + reach * 0.3) this.rise(); }
  private rise() { if (this.up >= 0 || this.rest > 0) return; this.up = 0; this.L.cry("flock", this.L.x, this.L.y, 1.7); for (const b of this.birds) { b.vx = rnd(-20, 20); b.vz = rnd(60, 110); } }
  step(dt: number) {
    const L = this.L; this.rest -= dt; if (this.up < 0) { if (L.v > 75 && Math.abs(L.x - this.x) < 7.6 * TILE && Math.abs(L.y - this.y) < 3.4 * TILE) this.rise(); return; }
    this.up += dt; const t = this.up, home = t > 17, cx = L.x + Math.sin(t * 0.62) * 150, cy = L.y - 10 + Math.sin(t * 1.24) * 46; let still = 0; if (Math.floor(t * 1.3) !== Math.floor((t - dt) * 1.3) && !home) L.cry("flap", cx, cy, 0.7);
    for (const b of this.birds) {
      if (t < b.h * 1.1) continue; if (home && b.z <= 1 && Math.hypot(b.x - b.hx, b.y - b.hy) < 8) { b.x = b.hx; b.y = b.hy; b.z = 0; b.vx = b.vy = b.vz = 0; still++; continue; }
      // One body made of many: a cloud that stretches, turns over and pulls its own tail behind it.
      const q = t - b.g * 1.1, a = b.h * 6.283 + t * 0.7, R = Math.sqrt(b.g), long = (58 + 34 * Math.sin(q * 0.8)) * R, wide = (24 + 13 * Math.sin(q * 1.3 + 1)) * R, turn = Math.sin(q * 0.5) * 0.9, u = Math.cos(a) * long, v = Math.sin(a) * wide, cx1 = L.x + Math.sin(q * 0.62) * 150, cy1 = L.y + Math.sin(q * 1.24) * 40;
      const X = home ? b.hx : cx1 + u * Math.cos(turn) - v * Math.sin(turn), Y = home ? b.hy : cy1 + (u * Math.sin(turn) + v * Math.cos(turn)) * 0.7, Z = home ? Math.max(0, Math.hypot(b.x - b.hx, b.y - b.hy) * 0.5 - 4) : 70 + Math.sin(a * 2 + t) * 10;
      const k = home ? 2.6 : 3.2; b.vx += ((X - b.x) * k - b.vx * 1.9) * dt * 1.6; b.vy += ((Y - b.y) * k - b.vy * 1.9) * dt * 1.6; b.vz += ((Z - b.z) * k - b.vz * 2.4) * dt * 1.6; b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt);
    }
    if (still > 132 || t > 32) { this.up = -1; this.rest = 300; for (const b of this.birds) { b.x = b.hx; b.y = b.hy; b.z = 0; b.vx = b.vy = b.vz = 0; } }
  }
  floor(r: Renderer) { if (this.up < 0) return; const c = r.ctx; c.fillStyle = "#05060e"; c.globalAlpha = 0.3; for (const b of this.birds) if (b.z > 4 && r.onScreen(b.x, b.y, 4)) c.fillRect(Math.round(b.x - r.ox) - 1, Math.round(b.y - r.oy), 3, 1); c.globalAlpha = 1; }
  glow(r: Renderer) {
    const c = r.ctx, t = this.t; for (const b of this.birds) {
      if (b.z < 2) continue; const X = Math.round(b.x - r.ox), Y = Math.round(b.y - b.z - r.oy); if (X < -6 || Y < -6 || X > r.w + 6 || Y > r.h + 6) continue; const f = Math.floor(t * 12 + b.h * 40) % 4, s = b.vx > 0 ? 1 : -1; // moonlight on the backs, dark below
      c.fillStyle = "#0e0c1c"; c.fillRect(X - 3, Y - 1, 7, 3); if (f === 0) { c.fillRect(X - 3, Y - 6, 4, 6); c.fillRect(X + 1, Y - 5, 3, 5); } else if (f === 2) c.fillRect(X - 3, Y + 1, 5, 5); else c.fillRect(X - 2, Y - 2, 5, 5);
      c.fillStyle = "#4a4674"; c.fillRect(X - 2, Y, 5, 1); c.fillStyle = "#8a90cc"; if (f === 0) { c.fillRect(X - 2, Y - 5, 2, 5); c.fillRect(X + 1, Y - 4, 1, 4); } else if (f === 2) c.fillRect(X - 2, Y + 1, 3, 4); else { c.fillRect(X - 1, Y - 1, 3, 1); c.fillRect(X - 1, Y + 1, 3, 1); }
      c.fillStyle = "#dfe6ff"; c.fillRect(X + (s > 0 ? 2 : -2), Y, 1, 1); if (f === 0) c.fillRect(X - 2, Y - 5, 2, 1);
    }
  }
}
/** Pale moths on the moonflowers round the mill. */
class Moths extends Resident {
  private seats: Pt[] = []; private all: { x: number; y: number; z: number; to: number; t: number; q: number }[] = [];
  constructor(L: Life) { super(L, 49 * TILE, 218 * TILE, 380); }
  wake() { this.seats = this.L.props("w_moonflower", this.x, this.y, 220).map((p) => [p.x + (hash2(p.x, p.y, 8) > 0.5 ? 13 : -13), p.y + 1]); this.all = this.seats.length ? Array.from({ length: 9 }, (_, i) => { const to = Math.floor(hash2(i, 4, 6) * this.seats.length), [x, y] = this.seats[to]; return { x, y, z: 7, to, t: rnd(2, 12), q: i }; }) : []; }
  step(dt: number) { const L = this.L; for (const m of this.all) { m.t -= dt; m.q += dt; if (m.t > 0 && m.t < 90) { if (L.alarm(m.x, m.y, 24)) m.t = 90 + rnd(1.5, 3.5); else if (L.sky.wind(m.x, m.y) > 0.75) m.t += dt; continue; } const s = this.seats[m.to]; if (m.t > 90) { m.x += Math.sin(m.q * 5) * 40 * dt; m.y += Math.cos(m.q * 3.7) * 24 * dt; m.z = Math.min(34, m.z + 30 * dt); if (m.t < 90.1) { m.to = Math.floor(Math.random() * this.seats.length); m.t = -1; } continue; } const dx = s[0] - m.x, dy = s[1] - m.y, d = Math.hypot(dx, dy); if (d < 2) { m.z = 7; m.t = rnd(6, 16); if (Math.random() < 0.6) m.to = Math.floor(Math.random() * this.seats.length); } else { m.x += (dx / d) * 24 * dt + Math.sin(m.q * 9) * 16 * dt; m.y += (dy / d) * 24 * dt; m.z += (20 + Math.sin(m.q * 7) * 5 - m.z) * dt * 3; } } }
  things(r: Renderer, add: Add) { for (const m of this.all) this.L.beast(r, add, "moth", "fly", m.t > 0 && m.t < 90 ? Math.floor(m.q * 0.7) % 5 ? 0 : 1 : m.q * 12, m.x, m.y, m.z, 1, 0, m.y + 1); }
}
/** The bench behind the telescope: the best place in the world for falling stars. */
class Stars extends Resident {
  private rest = 0; constructor(L: Life) { super(L, 26.5 * TILE, 231 * TILE, 200); }
  wake() {} step(dt: number) { this.rest -= dt; const L = this.L; if (this.rest < 0 && L.still > 8 && this.me() < 90) { this.rest = rnd(35, 70); L.sky.fallStar(L.x - rnd(40, 110), L.y - rnd(20, 60)); L.cry("star", L.x, L.y, 1.4); } }
}

// ========================================================================================================== Glimmer Beach
/** Crabs live just above the waves. They measure claws with their neighbour and go in sideways. */
class Crabs extends Resident {
  private all: { hx: number; hy: number; x: number; y: number; mode: "out" | "in"; t: number; f: number; face: number; tx: number; duel: number }[] = [];
  constructor(L: Life) { super(L, 112 * TILE, 215 * TILE, 560); }
  wake() { if (this.all.length) return; const L = this.L; for (const tx of [106, 108.4, 114.6, 133, 135.6]) { let y = 206; while (y < 240 && L.ground(tx * TILE, y * TILE) !== T.Water) y += 0.5; const hx = tx * TILE, hy = y * TILE - 24 - hash2(tx * 10, 3, 5) * 12; if (y >= 239 || L.col.circleBlocked(hx, hy, 6)) continue; this.all.push({ hx, hy, x: hx + rnd(-14, 14), y: hy + 3, mode: "out", t: rnd(0, 4), f: 0, face: 1, tx: hx, duel: 0 }); } }
  hear(x: number, y: number, reach: number) { for (const c of this.all) if (Math.hypot(c.x - x, c.y - y) < reach) this.hide(c); }
  private hide(c: (typeof this.all)[number]) { c.mode = "in"; c.t = rnd(3, 6); c.duel = 0; }
  step(dt: number) {
    const L = this.L; for (const c of this.all) {
      c.t -= dt; c.duel -= dt; const a = L.alarm(c.x, c.y, 52), wash = L.sky.shore(c.x, c.y) > L.sky.tide(c.x, c.y) - 1; if (a || (wash && L.sky.shore(c.x, c.y) > -90)) c.mode === "out" ? this.hide(c) : (c.t = Math.max(c.t, 2));
      const goal = c.mode === "in" ? c.hx : c.tx, d = goal - c.x, v = c.mode === "in" ? 95 : 20; if (Math.abs(d) > 1.5) { c.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); c.f += dt * (c.mode === "in" ? 16 : 8); } if (c.mode === "in") { c.y += (c.hy - c.y) * dt * 6; if (c.t < 0) { c.mode = "out"; c.tx = c.hx + rnd(-9, 9); c.t = 1.5; } continue; }
      c.y += (c.hy + 4 - c.y) * dt * 3; const n = this.all.find((q) => q !== c && q.mode === "out" && Math.abs(q.x - c.x) < 34 && Math.abs(q.y - c.y) < 20); if (n && c.duel < -4 && Math.random() < dt) { c.duel = 1.6; n.duel = 1.6; c.tx = c.x; n.tx = n.x; } if (c.t < 0) { c.t = rnd(1.5, 5); c.tx = c.hx + rnd(-26, 26); }
    }
  }
  floor(r: Renderer) { const c = r.ctx; for (const q of this.all) if (r.onScreen(q.hx, q.hy, 12)) { const X = Math.round(q.hx - r.ox), Y = Math.round(q.hy - r.oy); c.fillStyle = "#1c2030"; c.fillRect(X - 3, Y - 1, 6, 3); c.fillRect(X - 2, Y - 2, 4, 5); c.fillStyle = "#d8c49a"; for (let i = 0; i < 5; i++) c.fillRect(X + 5 + Math.floor(hash2(q.hx, i, 1) * 7), Y - 3 + Math.floor(hash2(q.hx, i, 2) * 7), 2, 1); } }
  things(r: Renderer, add: Add) { for (const q of this.all) { if (q.mode === "in" && Math.abs(q.x - q.hx) < 2) continue; const move = Math.abs((q.mode === "in" ? q.hx : q.tx) - q.x) > 1.5; this.L.beast(r, add, "crab", q.duel > 0 ? "snap" : move ? "walk" : "idle", q.duel > 0 ? q.duel * 8 : move ? q.f : this.t * 1.5, q.x, q.y, 0, 1, 14); } }
}
/** "The sea glows when it is stepped on": every step at the edge lights the water, a landing lights the whole bay. */
class Surf extends Resident {
  private lit: { x: number; y: number; t: number; k: number }[] = []; private go = 0; private wx = 0; private wy = 0;
  constructor(L: Life) { super(L, 128 * TILE, 222 * TILE, 1500); }
  wake() { this.lit.length = 0; }
  private edge(x: number, y: number, max: number): Pt | null { let b: Pt | null = null, m = max; for (let i = 0; i < 16; i++) { const a = i * 0.3927; for (let d = 0; d < m; d += 5) { const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (this.L.sky.shore(X, Y) > 1) { m = d; b = [X, Y]; break; } } } return b; }
  private sea(x: number, y: number) { return y > 205 * TILE && this.L.sky.at("beach", x, y) + this.L.sky.at("meadow", x, y) > 0.4; }
  hear(x: number, y: number) { if (!this.sea(x, y)) return; const e = this.edge(x, y, 70); if (e) { this.lit.push({ x: e[0], y: e[1], t: 0, k: 5 }); this.L.sky.ring(e[0], e[1], 2); this.L.cry("splash", e[0], e[1], 0.7); } }
  step(dt: number) {
    const L = this.L; for (const q of this.lit) q.t += dt / (0.9 + q.k * 0.55); while (this.lit.length && this.lit[0].t > 1) this.lit.shift(); if (!this.sea(L.x, L.y)) return;
    this.go += Math.hypot(L.x - this.wx, L.y - this.wy); this.wx = L.x; this.wy = L.y; if (this.go < 10) return; this.go = 0; const e = this.edge(L.x, L.y, 40); if (e && this.lit.length < 40) this.lit.push({ x: e[0], y: e[1], t: 0, k: L.v > 135 ? 2.2 : 1 });
  }
  glow(r: Renderer) {
    if (!this.lit.length) return; const c = r.ctx, S = this.L.sky, X0 = Math.round(r.ox), Y0 = Math.round(r.oy); c.globalCompositeOperation = "lighter";
    for (const q of this.lit) {
      const R = 20 + q.k * 26, u = q.t, front = u * R, n = Math.round(26 + q.k * 26), seed = Math.floor(q.x) * 7; if (!r.onScreen(q.x, q.y, R)) continue;
      for (let i = 0; i < n; i++) { // sparks that light up as the ring passes them
        const a = hash2(seed, i, 1) * 6.283, d = Math.sqrt(hash2(seed, i, 2)) * R, e = 1 - Math.abs(d - front) / (R * 0.45); if (e <= 0) continue; const x = Math.round(q.x + Math.cos(a) * d), y = Math.round(q.y + Math.sin(a) * d * 0.62); if (S.shore(x, y) < 1) continue; c.globalAlpha = e * (1 - u); c.fillStyle = i % 4 ? "#4affe0" : "#d8fff8"; const w = i % 3 === 0 ? 3 : 2; c.fillRect(x - X0 - 1, y - Y0, w, 1); if (i % 5 === 0) c.fillRect(x - X0, y - Y0 - 1, 1, 3);
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  lights(r: Renderer, add: (l: GpuLight) => void) { for (const q of this.lit) if (r.onScreen(q.x, q.y, 60)) add({ x: q.x, y: q.y, r: 26 + q.k * 16, color: "#4affe0", a: 0.75 * (1 - q.t), own: true }); }
}
/** Sit at the end of the jetty long enough and something very large and very gentle comes to see who it is. */
class Deep extends Resident {
  private k = -1; private rest = 0; private dots: [number, number, number, number][] = [];
  constructor(L: Life) { super(L, 123.8 * TILE, 229.6 * TILE, 460); }
  wake() { this.k = -1; if (this.dots.length) return;
    // Its outline and its back, drawn by the sparks it stirs up: [along, across, brightness, seed].
    const half = (u: number) => (u < 0.08 ? 10 + u * 130 : u < 0.55 ? 20 + Math.sin(((u - 0.08) / 0.47) * Math.PI) * 11 : 20 * (1 - (u - 0.55) / 0.45) + 2.5);
    for (let i = 0; i < 1500; i++) { const u = hash2(i, 1, 9), s = hash2(i, 2, 9) * 2 - 1, h = half(u), rim = Math.abs(s) > 0.8, back = Math.abs(s) < 0.1; if (!rim && !back && hash2(i, 3, 9) > 0.4) continue; this.dots.push([u * 190, s * h, rim ? 1 : back ? 0.85 : 0.4, hash2(i, 4, 9)]); }
    for (let i = 0; i < 260; i++) { const q = hash2(i, 5, 9), s = hash2(i, 6, 9) > 0.5 ? 1 : -1, w = hash2(i, 7, 9); this.dots.push([192 + q * 24 - w * 12, s * q * 36, 0.9, w]); this.dots.push([58 + q * 34 + w * 9, s * (28 + q * 40), 0.75, w]); } // tail and fins
  }
  step(dt: number) { const L = this.L; this.rest -= dt; if (this.k >= 0) { this.k += dt / 17; if (this.k > 1) { this.k = -1; this.rest = 360; } return; } if (this.rest < 0 && L.still > 10 && this.me() < 44) { this.k = 0; L.cry("moan", L.x - 90, L.y + 20, 1.5); } }
  /** Where a point of its body is now: it swims from left to right in a long bow, the tail beating slowly. */
  private at(u: number, v: number): Pt { const k = this.k, bend = Math.sin(this.t * 1.3 - u * 0.018) * u * u * 0.00042, x = this.x - 330 + k * 830 - u, y = this.y + 34 - Math.sin(k * Math.PI) * 46; return [x, y + (v + bend * 1) * 0.72]; }
  glow(r: Renderer) {
    if (this.k < 0) return; const c = r.ctx, L = this.L, S = L.sky, t = this.t, fade = Math.min(1, this.k * 7, (1 - this.k) * 7); c.globalCompositeOperation = "lighter"; const few = r.low ? 3 : 1;
    for (let i = 0; i < this.dots.length; i += few) { const [u, v, b, h] = this.dots[i], [x, y] = this.at(u, v), X = Math.round(x), Y = Math.round(y); if (X < r.ox - 3 || Y < r.oy - 3 || X > r.ox + r.w || Y > r.oy + r.h || S.shore(X, Y) < 1 || L.ground(X, Y) === T.Bridge) continue; const a = b * fade * (0.45 + 0.55 * Math.sin(t * 2.4 + h * 40)); if (a < 0.06) continue; c.globalAlpha = a; c.fillStyle = h < 0.12 ? "#f0fffc" : h < 0.62 ? "#4affe8" : "#5a9aff"; c.fillRect(X - Math.round(r.ox), Y - Math.round(r.oy), h < 0.4 ? 2 : 1, h > 0.85 ? 2 : 1); }
    const [mx, my] = this.at(95, 0); this.L.sees("deep", mx, my, 170); const [ex, ey] = this.at(26, 17); if (S.shore(ex, ey) > 0 && L.ground(ex, ey) !== T.Bridge) { c.globalAlpha = fade; c.fillStyle = "#fffbe0"; c.fillRect(Math.round(ex - r.ox), Math.round(ey - r.oy), 3, 2); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  lights(_r: Renderer, add: (l: GpuLight) => void) { if (this.k < 0) return; const f = Math.min(1, this.k * 7, (1 - this.k) * 7); for (const u of [30, 100, 170]) { const [x, y] = this.at(u, 0); add({ x, y, r: 74, color: "#3ae0ff", a: 0.7 * f, own: true }); } }
}

// ========================================================================================================= Mirewood Marsh
/** The choir. It stops where somebody walks and closes again behind him; the first voice brings in the next. */
class Frogs extends Resident {
  private all: { x: number; y: number; hx: number; hy: number; pad: boolean; t: number; sing: number; hush: number; mode: "sit" | "jump" | "under"; k: number; face: number }[] = [];
  constructor(L: Life) { super(L, 210 * TILE, 198 * TILE, 620); }
  wake() {
    if (this.all.length) return; const L = this.L, pads = L.props("w_lily", this.x, this.y, 460); for (const p of pads) { if (this.all.length >= 9 || this.all.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 46)) continue; this.add(p.x, p.y - 2, true); }
    for (const [x, y] of [[209, 192], [206, 203], [213, 197], [219, 205], [204, 190], [224, 211]] as Pt[]) { const X = x * TILE, Y = y * TILE; if (this.all.length < 15) { const [u, v] = L.open(X, Y, 8, (t) => t === T.Mud || t === T.Grass); this.add(u, v, false); } }
  }
  private add(x: number, y: number, pad: boolean) { this.all.push({ x, y, hx: x, hy: y, pad, t: rnd(0, 6), sing: 0, hush: 0, mode: "sit", k: 0, face: Math.random() < 0.5 ? 1 : -1 }); }
  hear(x: number, y: number, reach: number) { for (const f of this.all) if (Math.hypot(f.x - x, f.y - y) < reach) f.hush = rnd(5, 11); }
  step(dt: number) {
    const L = this.L; for (const f of this.all) {
      const a = L.alarm(f.x, f.y, 96); if (a && a.v > 8) f.hush = Math.max(f.hush, rnd(3, 6) - Math.hypot(a.x - f.x, a.y - f.y) * 0.01); f.hush -= dt; f.sing -= dt;
      if (f.mode === "under") { if ((f.k -= dt) < 0 && !L.alarm(f.hx, f.hy, 60)) { f.mode = "sit"; f.x = f.hx; f.y = f.hy; f.hush = 3; L.sky.ring(f.x, f.y, 0.6); } continue; }
      if (f.mode === "jump") { f.k += dt / 0.5; f.x += f.face * 46 * dt; f.y += 8 * dt; if (f.k >= 1) { f.mode = "under"; f.k = rnd(7, 13); L.sky.splash(f.x, f.y, 6, "#c8e0b0"); L.cry("plop", f.x, f.y); } continue; }
      if (L.alarm(f.x, f.y, 27)) { f.mode = "jump"; f.k = 0; f.face = f.x > L.x ? 1 : -1; continue; }
      if (f.hush > 0) continue; if ((f.t -= dt) < 0) { f.t = rnd(5, 12); f.sing = 0.7; L.cry("croak", f.x, f.y, 0.9); let n = 0; for (const q of this.all) if (q !== f && q.hush <= 0 && q.t > 1 && Math.random() < 0.5 && n++ < 3) q.t = 0.3 + n * 0.28 + rnd(0, 0.2); }
    }
  }
  things(r: Renderer, add: Add) { for (const f of this.all) if (f.mode !== "under") this.L.beast(r, add, "frog", f.mode === "jump" ? "hop" : f.sing > 0 ? "croak" : "idle", f.mode === "jump" ? f.k * 2 : f.sing > 0 ? f.sing * 9 : this.t * 1.2, f.x, f.y, f.mode === "jump" ? Math.sin(f.k * Math.PI) * 15 : 0, f.face, f.pad ? 0 : 11, f.y + (f.pad ? 3 : 0)); }
}
/** Lights over the bog. They keep their distance, wait for whoever follows, and one of them does know the way. */
class Wisps extends Resident {
  private all: { x: number; y: number; a: number; q: number; i: number; to: Pt; lost: number }[] = [];
  constructor(L: Life) { super(L, 214 * TILE, 198 * TILE, 700); }
  private goal: Pt = W(240.4, 197);
  wake() { const toys = this.L.hub.spots.filter((s) => s.region === "marsh" && s.kind === "toy"); if (toys.length) { const s = pick(toys); this.goal = [s.x, s.y]; } this.all = ([[216, 196], [203, 208], [224, 200], [209, 184]] as Pt[]).map(([x, y], i) => ({ x: x * TILE, y: y * TILE, a: 0, q: i * 2.1, i, to: [x * TILE, y * TILE] as Pt, lost: 0 })); }
  step(dt: number) {
    const L = this.L; for (const w of this.all) {
      w.q += dt; const d = L.dist(w.x, w.y), rush = L.v > 135 && d < 170; w.lost = rush ? 6 : w.lost - dt; w.a = clamp(w.a + (w.lost > 0 ? -2.5 : 0.35) * dt);
      if (w.i === 0) { // the guide: always a little ahead, never too far
        const g = Math.hypot(this.goal[0] - w.x, this.goal[1] - w.y), v = d < 74 ? 78 : d < 120 ? 30 : 0; if (g > 14) { w.x += ((this.goal[0] - w.x) / g) * v * dt; w.y += ((this.goal[1] - w.y) / g) * v * dt; } else if (d < 40) { w.a = Math.max(0, w.a - dt * 1.2); if (w.a <= 0) { w.lost = 40; [w.x, w.y] = w.to; } }
      } else { const v = d < 100 ? 34 : 0; if (v) { w.x += ((w.x - L.x) / d) * v * dt; w.y += ((w.y - L.y) / d) * v * dt; } else { w.x += (w.to[0] - w.x) * dt * 0.05; w.y += (w.to[1] - w.y) * dt * 0.05; } }
    }
  }
  glow(r: Renderer) { const c = r.ctx; for (const w of this.all) { if (w.a < 0.03) continue; const x = w.x + Math.sin(w.q * 0.9) * 9, y = w.y + Math.sin(w.q * 1.3) * 5; if (!r.onScreen(x, y, 40)) continue; if (w.a > 0.5) this.L.sees("wisp", x, y); const X = Math.round(x - r.ox), Y = Math.round(y - r.oy) - 14; c.globalCompositeOperation = "lighter"; c.globalAlpha = w.a * (0.42 + 0.1 * Math.sin(w.q * 5)); c.drawImage(r.glow(w.i ? "#7affc0" : "#d8ff8a", 30), X - 30, Y - 30); c.globalAlpha = w.a; c.drawImage(wispSprite(Math.floor(w.q * 8) % 8), X - 8, Y - 14); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
  lights(r: Renderer, add: (l: GpuLight) => void) { for (const w of this.all) if (w.a > 0.05 && r.onScreen(w.x, w.y, 80)) add({ x: w.x + Math.sin(w.q * 0.9) * 9, y: w.y - 8, r: 64, color: w.i ? "#7affc0" : "#c8ff7a", a: w.a * 0.85, own: true }); }
}
