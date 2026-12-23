// The skateboard: the fast way through the open world, and a toy of its own. A push gives speed, the board carries it;
// turning is a carve, stopping is a slide, Space pops it off the ground and Space again does something with it in the
// air. Rails (map.skate, and every bench) can be ridden, ramps throw one up. A place picked on the map is ridden to alone,
// along a field over all 256 x 256 tiles that keeps to the ways and goes round what stands there. Nothing here touches
// the Night Shift. Units: world pixels, seconds, radians clockwise from "to the right".
// Whoever draws the rider reads (and never sets): mode, air, trick, rail, pipe, tilt, go, v, and z for the height.
import { CELL, Collision } from "../world/collision";
import { MAP_H, MAP_W, T, TILE, isSolidTile, type CityMap, type SkateFeatures } from "../world/map";
import { DECKS, type DeckId } from "../data/boards";
import { settings } from "../core/settings";
import type { Cue } from "../core/audio";
import { ctxText } from "../gfx/font";
import type { GpuLight } from "../gfx/gpu";
import type { Renderer } from "../gfx/renderer";
import { DECK_TOP, EIGHTH, HEAD, Pose, RIDER_FOOT, RIDER_X, TOP, Way, deckFrame, railArt, rampArt, riderFrame, warmRider } from "../gfx/skateart";
import type { Appearance } from "../gfx/avatar";
import type { Hub, HubSystem } from "./hub";

export const TOP_SPEED = 300;
const WALK = 105, R = 6, PI = Math.PI, TAU = PI * 2;
const FALL = 620, RISE_HELD = 470, RISE = 860, POP = 168, LOW = 8; // LOW: from this height on the board clears benches, bins and bollards
const wrap = (a: number) => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** What the wheels think of the ground: top speed, how much it drags, how well it holds a turn, what flies up. */
type Ground = { v: number; drag: number; grip: number; dust: string; hum: number; cost: number };
const HARD: Ground = { v: 1, drag: 1, grip: 18, dust: "#b4aec6", hum: 0, cost: 4 };
const GROUND: Partial<Record<T, Ground>> = {
  [T.Path]: { ...HARD, v: 0.97, dust: "#b09a86", cost: 4 }, [T.Bridge]: { ...HARD, hum: 1 },
  [T.Gravel]: { v: 0.88, drag: 1.4, grip: 12, dust: "#a8a0a8", hum: 2, cost: 5 }, [T.Rail]: { v: 0.8, drag: 1.6, grip: 12, dust: "#a8a0a8", hum: 2, cost: 6 }, [T.Yard]: { v: 0.9, drag: 1.3, grip: 14, dust: "#b09a86", hum: 2, cost: 5 },
  [T.Grass]: { v: 0.8, drag: 1.7, grip: 13, dust: "#6a9a5a", hum: 3, cost: 6 }, [T.Litter]: { v: 0.74, drag: 1.9, grip: 12, dust: "#9a7048", hum: 3, cost: 7 }, [T.Soil]: { v: 0.64, drag: 2.3, grip: 12, dust: "#8a6248", hum: 3, cost: 9 },
  [T.Sand]: { v: 0.52, drag: 3, grip: 10, dust: "#e0c890", hum: 3, cost: 10 }, [T.Mud]: { v: 0.5, drag: 3.2, grip: 9, dust: "#5a4a40", hum: 3, cost: 11 }, [T.Snow]: { v: 0.6, drag: 2.2, grip: 7, dust: "#eef6ff", hum: 3, cost: 8 },
  [T.Ice]: { v: 1.13, drag: 0.12, grip: 1.5, dust: "#d8f4ff", hum: 4, cost: 5 },
};

// ---------------------------------------------------------------- tricks: our own names, our own counting
export type TrickId = "pop" | "flip" | "heel" | "shove" | "half" | "full" | "rail" | "fence" | "ramp" | "hop" | "grab";
export const TRICKS: Record<TrickId, { name: string; pts: number; time: number; how: string }> = {
  pop: { name: "POP", pts: 20, time: 0, how: "Space" },
  flip: { name: "CATFLIP", pts: 100, time: 0.34, how: "Space again in the air" },
  heel: { name: "BACKPAW", pts: 120, time: 0.34, how: "Space again, steering to your left" },
  shove: { name: "ALLEY SHUFFLE", pts: 90, time: 0.3, how: "Space again, steering to your right" },
  half: { name: "HALF MOON", pts: 130, time: 0.32, how: "Space again, steering back" },
  full: { name: "FULL MOON", pts: 280, time: 0.52, how: "Steering back, with a lot of air" },
  rail: { name: "WIRE WALK", pts: 60, time: 0, how: "Come down on a rail or a bench" },
  fence: { name: "FENCE SITTER", pts: 90, time: 0, how: "Come down on it sideways" },
  ramp: { name: "ROOFTOP", pts: 80, time: 0, how: "Over the lip of a ramp or the half pipe" },
  hop: { name: "HOPSCOTCH", pts: 50, time: 0, how: "Jump over something" },
  grab: { name: "TOE BEANS", pts: 60, time: 0, how: "Hold Space through a long jump" },
};
/** Seconds to roll on before a line is counted. */
const LINE_TIME = 1.7;

export type Mode = "off" | "out" | "ride" | "in" | "bail";
type RailLine = { x: number; y: number; ux: number; uy: number; len: number; h: number };
type Ramp = SkateFeatures["ramps"][number];
/** What other players see of a ride (net/presence): the deck, the way it points, what the Stray is doing and how high it is. */
export type RideState = { deck: DeckId; eighth: number; pose: number; z: number };

/** What a jump clears: everything about knee-high. */
const LOWLY = /bench|hydrant|bollard|cone|trash|crate|barrel|planter|bush|rail|ramp|log|tyre|kerb|bucket|stump|cooler|castle|barrier|basket|stool|bones|boombox|bottle|bowl|campfire|cabbage|candles|canoe|deckchair|driftwood|fern|flower|funbox|grassclump|w_hay|hedgeh|jars|mooring|w_net|picket|bfence|duck|pumpkin|reed|rowboat|shell|shroom|shrub|sled|tomb|towel|trough|wheat|backpack|spraycans|mossrock/;
/** What the board can slide along besides real rails: seats, railings, low fences. */
const LEDGE = /^(bench|w_railing|w_picket|w_bfence|w_barrier|w_log)$/;
/** The cross-section of the half pipe (w_halfpipe): half its flat, how far out and how high the lips are, the way up along the curve. */
const FLAT = 35, WIDE = 25, LIP = 35, ARC = 47, BOWL_G = 560, BOWL_V = 335;
const OUT_T = 0.46, IN_T = 0.4, BAIL_T = 0.82, RAIL_H = 9, RAMP_H = 14;

export class Skate implements HubSystem {
  mode: Mode = "off";
  deck: DeckId = "alley";
  /** Another colour for the trail (the cauldron stirs one); null: the deck's own. */
  tint: [string, string] | null = null;
  /** Space (or its button) is down: a longer jump. */
  held = false;
  sound: { play(c: Cue): void; roll(v: number, ground: number): void } | null = null;
  /** A line of tricks was landed: its points and how many tricks. */
  onLine: ((points: number, tricks: number) => boolean | void) | null = null;
  get on() { return this.mode !== "off"; }
  /** On the board and rolling, not taking it out or putting it away. */
  get riding() { return this.mode === "ride" || this.mode === "bail"; }
  v = 0; // speed
  ang = 0; // where the board points
  z = 0; vz = 0; air = false;
  camX = 0; camY = 0;
  line = { sum: 0, n: 0, kinds: 0, t: 0 };
  readonly rails: RailLine[] = [];
  readonly ramps: Ramp[] = [];
  /** The half pipes and, while riding in one, which. */
  readonly pipes: { x: number; y: number }[] = [];
  pipe: { x: number; y: number } | null = null;
  /** How far the curve of the half pipe turns the rider, in radians clockwise; 0 everywhere else. */
  tilt = 0;
  private arc = 0; private swing = 0; private lift0 = 0; private pipeOff = 0; private hold = 0; private holdX = 0; // place and speed along the curve
  private quarters: { x: number; y: number; w: number; h: number; east: boolean }[] = []; private base = 0;
  private own = false; // the map brings no rails yet: a few of our own, drawn by us
  private t = 0; private clock = 0;
  go = 0; // the way it really moves; on ice it lags behind the board
  private lean = 0; private turn = 0;
  private push = -1; private pushWait = 0;
  private slide = 0; private slideSide = 1; private revert = 0;
  private squash = 0; // knees after a landing
  private still = 0;
  private wallX = 0; private wallY = 0; private wallT = 0;
  /** The trick being turned in the air right now, "" for none. */
  trick: TrickId | "" = "";
  private trickT = 0; private trickN = 0; private scoop = false; private big = false; private grabT = 0; private hopped = false; private left = 0; private want = 0; // buffered jump
  /** The rail, bench or fence it slides along. */
  rail: RailLine | null = null;
  private railU = 0; private railDir = 1; private railSide = false; private railT = 0; private railOff = 0; private offX = 0; private offY = 0;
  private gz = 0; private east = true;
  private lastX = 0; private lastY = 0;
  private tall: Collision;
  private pos = { x: 0, y: 0 };
  private lx = 0; private ly = 0; private lvx = 0; private lvy = 0; private bump = 0;
  private field: RideField | null = null;
  private aimX = 0; private aimY = 0; private aimT = 0; private aimLast = false; private stuck = 0; private stuckT = 0; private inch = 0;
  private cap = 1e9;
  private pops: { text: string; t: number; col: string; big: boolean }[] = [];

  constructor(private hub: Hub, private col: Collision) {
    const map = hub.map, s = map.skate;
    this.tall = new Collision({ ...map, props: map.props.filter((p) => !LOWLY.test(p.kind)) });
    const rail = (x0: number, y0: number, x1: number, y1: number, h: number) => { const len = Math.hypot(x1 - x0, y1 - y0); if (len > 8) this.rails.push({ x: x0, y: y0, ux: (x1 - x0) / len, uy: (y1 - y0) / len, len, h }); };
    if (s && (s.rails.length || s.ramps.length)) { for (const q of s.rails) rail(q.x0, q.y0, q.x1, q.y1, RAIL_H); this.ramps.push(...s.ramps); }
    else {
      this.own = true;
      const free = (x: number, y: number, w: number, h: number) => { for (let j = -8; j <= h + 8; j += 8) for (let i = -8; i <= w + 8; i += 8) if (col.blocked(x + i, y + j)) return false; return true; };
      for (const [tx, ty, len] of [[53, 53, 72], [84, 76, 96], [26, 76, 96], [96, 45, 64]]) { const x = (68 + tx) * TILE, y = (84 + ty) * TILE; if (free(x, y - 4, len, 8)) rail(x, y, x + len, y, RAIL_H); }
      for (const [tx, ty, dir] of [[52, 73, "w"], [68, 73, "e"], [66, 40, "e"]] as [number, number, Ramp["dir"]][]) { const q = { x: (68 + tx) * TILE, y: (84 + ty) * TILE, w: 30, h: 34, dir }; if (free(q.x, q.y, q.w, q.h)) this.ramps.push(q); }
    }
    for (const p of map.props) {
      if (p.kind === "w_halfpipe") this.pipes.push({ x: p.x, y: p.y + 2 });
      if (p.kind === "w_quarter") this.quarters.push({ x: p.x, y: p.y, w: p.w ?? 60, h: p.h ?? 28, east: p.variant === 1 });
      if (!LEDGE.test(p.kind)) continue; const w = p.w ?? 22, d = p.h ?? 8, high = p.kind === "bench" ? 8 : 10;
      // Only as far as there is room beside it: a fence that runs up to a house ends before the wall.
      const flat = w >= d, L = flat ? w : d, X = flat ? p.x - w / 2 : p.x, Y = flat ? p.y - d / 2 : p.y - d; let a = -1, from = 0, to = -1;
      for (let u = 0; u <= L + 3; u += 4) { const v = Math.min(u, L), ok = u < L + 4 && !this.tall.circleBlocked(X + (flat ? v : 0), Y + (flat ? 0 : v), R); if (ok && a < 0) a = v; if (a >= 0 && ok && v - a > to - from) { from = a; to = v; } if (!ok) a = -1; }
      if (to - from > 8) rail(X + (flat ? from : 0), Y + (flat ? 0 : from), X + (flat ? to : 0), Y + (flat ? 0 : to), high);
    }
    this.lastX = hub.x; this.lastY = hub.y;
  }

  // ---------------------------------------------------------------- what the player does
  /** Takes the board out, or puts it away. */
  toggle() { if (this.mode === "off") this.take(); else this.stow(); }
  take() {
    if (this.on) return;
    this.mode = "out"; if (this.busy()) { this.hub.spotter.getUp(); if (this.busy()) { this.mode = "off"; return; } }
    this.t = 0; this.air = false; this.z = this.vz = this.gz = 0; this.rail = null; this.slide = 0; this.push = -1; this.trick = ""; this.lean = 0; this.trail.n = 0; this.want = 0; this.revert = 0; this.pipe = null; this.tilt = 0;
    this.lastX = this.hub.x; this.lastY = this.hub.y;
    const h = this.hub; this.ang = this.go = h.view === "side" ? (h.flip ? PI : 0) : h.view === "back" ? -PI / 2 : PI / 2; this.east = !h.flip;
    this.v = h.moving ? WALK : 0; this.sound?.play("sk_out");
  }
  /** Sitting, bathing: something else has the Stray now. */
  private busy() { for (const s of this.hub.systems) if (s.hero?.()) return true; return false; }
  /** Puts it away; at once when a window opens over the town. */
  stow(now = false) {
    if (!this.on || (this.mode === "in" && !now)) return;
    this.bank(); this.hub.travel = null; this.rail = null; this.push = -1; this.slide = 0;
    this.leave(); if (this.air || this.z > 0) this.settle();
    this.air = false; this.z = this.vz = 0; this.mode = now ? "off" : "in"; this.t = 0;
    if (now) { this.v = 0; this.sound?.roll(0, 0); } else this.sound?.play("sk_in");
  }
  /** Space: off the ground, and in the air a trick by the way one steers. */
  pop() { if (this.mode === "ride") this.want = 0.13; }

  // ---------------------------------------------------------------- one frame of the ride
  /** Moves the Stray while the board is out. False: it walks, and the town moves it as always. */
  drive(dt: number, mx: number, my: number): boolean {
    let did = false; // a slow frame is ridden in several steps, so that a jump is as high on every machine
    for (let left = dt; left > 1e-5; left -= STEP) { if (!this.one(Math.min(left, STEP), mx, my)) break; did = true; }
    return did;
  }
  private one(dt: number, mx: number, my: number): boolean {
    const h = this.hub; this.clock += dt;
    if (Math.hypot(h.x - this.lastX, h.y - this.lastY) > 24) { this.v = 0; this.air = false; this.z = this.vz = 0; this.rail = this.pipe = null; this.tilt = this.base = 0; this.trail.n = 0; this.aimT = 0; } // put somewhere else
    let auto = false;
    if (this.on && this.busy()) this.stow(true);
    if (h.travel) {
      if (Math.hypot(mx, my) > 0.15) { h.travel = null; this.cap = 1e9; }
      else {
        if (this.mode === "off") { if (Math.hypot(h.travel.x - h.x, h.travel.y - h.y) < 90) { this.lastX = h.x; this.lastY = h.y; return false; } this.take(); if (!this.on) { h.travel = null; return false; } }
        const a = this.toward(dt); auto = true;
        if (a) { mx = a.x; my = a.y; } else { h.travel = null; mx = my = 0; if (this.mode === "ride") this.stow(); }
      }
    }
    if (!h.travel) this.cap = 1e9; else if (this.pipe) this.leave();
    if (this.mode === "off") { this.lastX = h.x; this.lastY = h.y; return false; }
    this.t += dt; this.squash = Math.max(0, this.squash - dt); this.left = Math.max(0, this.left - dt); this.revert = Math.max(0, this.revert - dt);
    if (this.mode === "ride" && this.pipe) this.bowl(dt, mx, my);
    else if (this.mode === "ride") this.ride(dt, mx, my, auto);
    else if (this.mode === "bail") this.fall(dt);
    else this.handle(dt, mx, my);
    if (this.line.n && this.mode === "ride" && !this.air && !this.rail) { this.line.t -= dt * (this.v < 40 ? 2.5 : 1); if (this.line.t <= 0) this.bank(); }
    // What everybody else in the town goes by.
    const e = this.eighth(), [way] = EIGHTH[e];
    if (e !== 2 && e !== 6) this.east = e === 0 || e === 1 || e === 7;
    h.view = way === Way.S ? "front" : way === Way.N ? "back" : "side"; h.flip = e > 2 && e < 6; h.moving = this.v > 8;
    this.lastX = h.x; this.lastY = h.y;
    const roll = this.mode === "ride" && !this.air ? this.v / TOP_SPEED : 0;
    this.sound?.roll(this.rail ? 0.4 + roll * 0.6 : roll, this.rail ? 5 : this.pipe ? 1 : this.ground().hum);
    this.dust(dt); this.mark();
    return true;
  }
  /** Taking it out and putting it away: one can keep walking meanwhile. */
  private handle(dt: number, mx: number, my: number) {
    const h = this.hub, l = Math.hypot(mx, my), out = this.mode === "out", k = Math.min(1, dt * 10);
    if (l > 0.15) { this.ang = this.go = Math.atan2(my, mx); this.v += (WALK * Math.min(1, l) - this.v) * k; } else this.v += (0 - this.v) * k * (out ? 1 : 0.7);
    this.pos.x = h.x; this.pos.y = h.y; this.col.move(this.pos, Math.cos(this.go) * this.v * dt, Math.sin(this.go) * this.v * dt, R); h.x = this.pos.x; h.y = this.pos.y;
    this.lean = 0;
    if (out && this.t >= 0.27 && this.t - dt < 0.27) { this.sound?.play("sk_land"); this.ring(5, 26); }
    if (this.t < (out ? OUT_T : IN_T)) return;
    if (out) { this.mode = "ride"; this.t = 0; this.squash = 0.1; this.still = 0; this.pushWait = 0; if (l > 0.15) { this.v = Math.max(this.v, 90); this.push = 0.12; } }
    else { this.mode = "off"; this.v = 0; this.sound?.roll(0, 0); }
  }
  private tile(x: number, y: number): T { return this.hub.map.tiles[clamp(Math.floor(y / TILE), 0, MAP_H - 1) * MAP_W + clamp(Math.floor(x / TILE), 0, MAP_W - 1)]; }
  private ground(): Ground { return GROUND[this.tile(this.hub.x, this.hub.y)] ?? HARD; }

  private ride(dt: number, mx: number, my: number, auto: boolean) {
    const h = this.hub, g = this.ground();
    if (!this.air && !this.rail) this.settle(); // set down inside something: out of it first
    this.want = Math.max(0, this.want - dt); this.railOff = Math.max(0, this.railOff - dt); this.pipeOff = Math.max(0, this.pipeOff - dt);
    if (!auto && this.pipeOff <= 0 && this.v > 40 && !this.rail && Math.sin(this.go) < -0.3) for (const q of this.pipes) if (h.y > q.y && h.y < q.y + 26 && Math.abs(h.x - q.x) < FLAT) { this.enter(q, mx); return; }
    const ox = 1 - Math.min(1, dt * 14); this.offX *= ox; this.offY *= ox;
    // A wall just touched takes the push out of the hand that steers into it: one glides along it.
    if (this.wallT > 0) { this.wallT -= dt; if (mx * this.wallX > 0) mx = 0; if (my * this.wallY > 0) my = 0; }
    const il = Math.hypot(mx, my), dir = il > 0.15 ? Math.atan2(my, mx) : null;
    if (this.rail) { this.grind(dt, dir); return; }
    let turned = 0;
    if (this.air) {
      if (this.want > 0) this.inAir(dir);
      if (dir !== null && !this.trick) { const da = wrap(dir - this.ang); if (Math.abs(da) > 0.5) this.homing = false; if (!this.homing) if (Math.abs(da) < 1.6) { turned = clamp(da, -1.1 * dt, 1.1 * dt); this.ang += turned; this.go += turned; } }
    } else {
      if (this.want > 0 && this.v >= 0) { this.jump(POP); this.score("pop"); this.sound?.play("sk_pop"); this.ring(4, 30); }
      const max = Math.min(TOP_SPEED * g.v * Math.min(1, il * 1.12), this.cap);
      if (dir !== null) {
        const da = wrap(dir - this.go);
        // Steering hard against the way one goes: the board comes round and everything slides.
        if (!this.slide && Math.abs(da) > 2.15 && this.v > 95 && !auto) { this.slide = 0.001; this.slideSide = Math.abs(da) > 2.7 && Math.abs(Math.cos(this.go)) > 0.4 ? (Math.cos(this.go) > 0 ? 1 : -1) : da > 0 ? 1 : -1; this.sound?.play("sk_skid"); this.push = -1; }
        if (this.slide && Math.abs(da) < 1.3) this.slide = 0;
        if (!this.slide) {
          const rate = (11.5 - 7.6 * Math.min(1, this.v / TOP_SPEED)) * (auto ? 1.5 : 1) * (g.hum === 4 ? 0.75 : 1), d = wrap(dir - this.ang);
          turned = clamp(d, -rate * dt, rate * dt); this.ang += turned;
          this.v = Math.max(0, this.v - Math.abs(turned) * this.v * 0.06);
        }
      }
      if (this.slide) {
        this.slide += dt; this.v -= 640 * dt * (g.hum === 4 ? 0.3 : 1) / Math.sqrt(g.drag);
        if (this.v < 42) { this.slide = 0; this.v = dir === null ? 0 : 42; if (dir !== null) { this.ang = this.go = dir; this.push = 0.1; this.east = Math.abs(Math.cos(dir)) > 0.4 ? Math.cos(dir) > 0 : this.east; } }
      } else if (this.v > max + 2) { // too fast for this ground, for the thumb or for the next corner
        const hard = this.v > this.cap + 2; this.v = Math.max(max, this.v - dt * (hard ? 760 : 50 * g.drag + (this.v - max) * (dir === null ? 0.35 : 3) * g.drag)); if (dir === null || hard) this.push = -1;
        if (dir === null && this.v < 14) this.v = 0;
      } else if (dir === null) this.push = -1;
      if (dir !== null && !this.slide) this.pushing(dt, max, g);
      this.go += wrap(this.ang - this.go) * Math.min(1, g.grip * dt);
      if (this.slide === 0 && g.hum !== 4 && Math.abs(wrap(this.ang - this.go)) < 0.03) this.go = this.ang;
      this.v = Math.max(0, this.v - dt * (5 + this.v * 0.035) * g.drag);
      if (dir === null && this.v < 9) this.v = 0;
    }
    const w = clamp(turned / dt / 4, -1, 1) * Math.min(1, this.v / 190); this.turn = w; this.lean += (w - this.lean) * Math.min(1, dt * 13);
    this.still = this.v < 6 && !this.air ? this.still + dt : 0;
    // Away from a railing: the lip of a ramp, the way up and the way down.
    const x0 = h.x, y0 = h.y;
    this.glide(Math.cos(this.go) * this.v * dt, Math.sin(this.go) * this.v * dt, auto);
    if (this.mode !== "ride") return;
    if (!this.air) { // the high side of a ramp: with some speed the board hops up on it by itself, slowly it is a wall
      const r = this.slope(h.x, h.y); if (r && this.rise(r, h.x, h.y) > this.gz + 7) {
        if (this.v > 90) { this.jump(170, true); this.sound?.play("sk_pop"); }
        else if (!auto) { h.x = x0; h.y = y0; this.v = 0; this.push = -1; }
      }
    }
    this.climb(dt);
    if (this.air) this.fly(dt);
    if (this.v > 0 && Math.hypot(h.x - x0, h.y - y0) < 0.01) this.v = Math.max(0, this.v - 500 * dt);
    this.greet();
  }
  private pushing(dt: number, max: number, g: Ground) {
    if (this.push >= 0) {
      const was = this.push; this.push += dt / 0.5;
      if (this.push > 0.18 && this.push < 0.62) this.v = Math.min(Math.max(this.v, max), this.v + (this.hub.travel ? 900 : 690) * dt * (0.5 + 0.5 * g.v));
      if (was <= 0.18 && this.push > 0.18) { this.sound?.play("sk_push"); this.kick(3); }
      if (this.push >= 1) { this.push = -1; this.pushWait = this.v < max * 0.8 ? 0.02 : 0.7; }
      return;
    }
    this.pushWait -= dt;
    if (this.pushWait <= 0 && this.v < max * (this.v < max * 0.8 ? 1 : 0.955)) this.push = this.v < 60 ? 0.14 : 0;
  }

  // ---------------------------------------------------------------- walls
  /** Moves over the ground in small steps, along walls and round corners, never through anything. */
  private glide(dx: number, dy: number, auto: boolean) {
    const h = this.hub, p = this.pos, up = this.z >= LOW, g = up ? this.tall : this.col, x0 = h.x, y0 = h.y;
    p.x = x0; p.y = y0;
    if (!g.move(p, dx, dy, R)) { h.x = p.x; h.y = p.y; return; }
    const bx = Math.abs(dx) > 0.02 && Math.abs(p.x - x0) < Math.abs(dx) * 0.6, by = Math.abs(dy) > 0.02 && Math.abs(p.y - y0) < Math.abs(dy) * 0.6;
    // Only the edge of something in the way: a small step aside and on, as anyone on a board would.
    if (bx !== by || Math.abs(dx) > Math.abs(dy) * 2.5 || Math.abs(dy) > Math.abs(dx) * 2.5) {
      const alongX = bx && (!by || Math.abs(dx) > Math.abs(dy)), s = Math.sign(alongX ? dx : dy);
      for (const o of ASIDE) {
        const ax = alongX ? s * 7 : o, ay = alongX ? o : s * 7;
        if (g.circleBlocked(x0 + ax, y0 + ay, R) || g.circleBlocked(alongX ? x0 : x0 + o, alongX ? y0 + o : y0, R)) continue;
        const st = Math.sign(o) * Math.min(Math.abs(o), Math.max(1.2, Math.hypot(dx, dy) * 0.8));
        p.x = x0; p.y = y0; g.move(p, alongX ? dx * 0.4 : st, alongX ? st : dy * 0.4, R); h.x = p.x; h.y = p.y; this.v *= 0.985; return;
      }
    }
    h.x = p.x; h.y = p.y;
    if (!bx && !by) return;
    if (!auto && !this.air && this.v > 110 && this.quarter(bx && dx > 0, by && dy < 0)) return;
    const vx = Math.cos(this.go) * this.v, vy = Math.sin(this.go) * this.v, into = Math.hypot(bx ? vx : 0, by ? vy : 0);
    if (into > 232 && !auto && into > this.v * 0.8) { this.bail(); return; }
    this.wallX = bx ? Math.sign(dx) : 0; this.wallY = by ? Math.sign(dy) : 0; this.wallT = 0.12;
    const nx = bx ? 0 : vx, ny = by ? 0 : vy, v = Math.hypot(nx, ny);
    if (into > 60) { this.sound?.play("sk_bump"); this.squash = 0.14; this.push = -1; this.shake(into * 0.008); for (let i = 0; i < 4; i++) this.spark(h.x + this.wallX * 6, h.y + this.wallY * 5, 4, -this.wallX * 60, -this.wallY * 50); }
    if (v > 12) { this.go = this.ang = Math.atan2(ny, nx); this.v = v; this.slide = 0; if (v > 120) this.spark(h.x + this.wallX * 6, h.y + this.wallY * 5, 5, -nx * 0.2, -ny * 0.2); }
    else { this.v = into > 60 && !auto ? into * 0.2 : 0; if (this.v) { this.go = wrap(this.go + PI); this.ang = wrap(this.go + PI); this.v = Math.min(this.v, 40); } this.slide = 0; }
  }
  /** Up the face of a quarter pipe, into the air over its lip and down again, going back. */
  private quarter(east: boolean, north: boolean): boolean {
    const h = this.hub;
    for (const q of this.quarters) {
      if (q.east ? !east || Math.abs(h.y - q.y + q.h / 2) > q.h / 2 + 4 || h.x > q.x : !north || Math.abs(h.x - q.x) > q.w / 2 + 2 || h.y < q.y - 8) continue;
      if (Math.hypot(h.x - q.x, h.y - q.y) > q.w / 2 + 24) continue;
      this.go = this.ang = q.east ? wrap(PI - this.go) : wrap(-this.go); this.jump(96 + this.v * 0.5, true); this.trickN = 1; this.v *= 0.42;
      this.score("ramp"); this.sound?.play("sk_pop"); this.ring(6, 40); return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- the half pipe
  // One rides its cross-section: a place along the curve and a speed. Steering the way one rolls pumps, over the lip one
  // flies, down again one comes back the other way. Steering down on the flat rides out of the open side.
  private enter(q: { x: number; y: number }, mx: number) {
    const h = this.hub, side = Math.abs(mx) > 0.15 ? Math.sign(mx) : Math.abs(Math.cos(this.go)) > 0.2 ? Math.sign(Math.cos(this.go)) : this.east ? 1 : -1;
    this.trail.n = 0; this.offX = 0; this.offY = h.y - q.y; h.y = q.y; this.pipe = q; this.arc = h.x - q.x; this.swing = side * Math.max(150, this.v * 0.9);
    this.air = false; this.z = this.vz = this.gz = 0; this.push = -1; this.slide = this.revert = 0; this.trick = ""; this.trickN = 0; this.lean = this.turn = 0; this.want = 0; this.ang = this.go = side > 0 ? 0 : PI; this.sound?.play("sk_push");
  }
  /** Out of it, onto the ground before the open side. */
  private leave() {
    const q = this.pipe, h = this.hub; if (!q) return; const y = h.y - this.z, moved = Math.hypot(h.x - q.x, h.y - q.y) > 90; // the town put it somewhere else
    this.pipe = null; this.trail.n = 0; this.pipeOff = 0.45; this.tilt = this.base = this.z = this.vz = this.gz = 0; this.air = false; this.trick = ""; this.grabT = 0; this.trickN = 0; if (moved) return;
    h.x = q.x + clamp(h.x - q.x, -FLAT, FLAT); h.y = q.y + 15; this.settle(); this.offY = y - h.y; this.v = 0; this.lastX = h.x; this.lastY = h.y;
  }
  private bowl(dt: number, mx: number, my: number) {
    const h = this.hub, q = this.pipe!, top = FLAT + ARC; this.want = Math.max(0, this.want - dt); this.offY *= 1 - Math.min(1, dt * 14);
    const side = Math.sign(this.arc) || 1;
    if (this.air) {
      if (this.want > 0) this.inAir(Math.hypot(mx, my) > 0.15 ? Math.atan2(my, mx) : null);
      this.vz -= FALL * dt; this.z += this.vz * dt;
      if (this.trick) { this.trickT += dt; if (this.trickT >= TRICKS[this.trick].time) { this.score(this.trick); this.trick = ""; } }
      else if (this.held && this.z > LIP + 8) { this.grabT += dt; if (this.grabT > 0.16 && this.grabT - dt <= 0.16) this.score("grab"); }
      // The nose comes round towards the street while one hangs there, and points down again.
      const k = clamp((this.lift0 - this.vz) / (2 * this.lift0), 0, 1), u = k * k * (3 - 2 * k); this.ang = side > 0 ? u * PI : PI - u * PI; this.tilt = -side * (PI / 2) * (1 - 0.5 * Math.sin(k * PI));
      if (this.z > LIP) { h.x = q.x + side * (FLAT + WIDE - 1); return; }
      this.air = false; this.base = 0; this.swing = -side * Math.min(BOWL_V, Math.max(150, -this.vz + 25)); this.arc = side * top; this.trickN = 0; this.grabT = 0;
      if (this.trick) { if (this.trickT > TRICKS[this.trick].time * 0.55) this.score(this.trick, 0.5); this.trick = ""; }
      this.squash = 0.14; this.sound?.play("sk_land"); this.line.t = Math.max(this.line.t, LINE_TIME);
    }
    // Rolling: down hill by itself, a little lost to the wheels, more given by whoever steers along.
    const over = Math.abs(this.arc) - FLAT, a = over > 0 ? (over / ARC) * (PI / 2) : 0;
    if (a > 0) this.swing -= side * Math.sin(a) * BOWL_G * dt;
    const along = mx * this.swing > 0 ? Math.abs(mx) : 0, against = mx * this.swing < 0 && a < 0.5;
    this.swing += Math.sign(this.swing) * along * 330 * dt * (a < 0.9 ? 1 : 0.4); this.swing *= Math.exp(-dt * (against ? 3 : along ? 0.12 : 0.5));
    if (Math.abs(this.swing) < 8 && a === 0) this.swing = Math.abs(mx) > 0.15 ? Math.sign(mx) * 60 : 0;
    if (this.want > 0) { this.want = 0; if (Math.abs(this.swing) > 30) { this.swing += Math.sign(this.swing) * 45; this.squash = 0.12; this.sound?.play("sk_push"); } }
    this.swing = clamp(this.swing, -BOWL_V, BOWL_V); this.arc += this.swing * dt; this.v = Math.abs(this.swing);
    if (my > 0.5 && Math.abs(mx) < 0.6 && Math.abs(this.arc) < FLAT) { const v = this.v; this.leave(); this.go = this.ang = PI / 2; this.v = 120 + v * 0.3; return; }
    if (Math.abs(this.arc) >= top) { // over the lip
      this.arc = Math.sign(this.arc) * top; this.jump(Math.max(70, this.v * 0.86), true); this.lift0 = this.vz; this.z = this.base = LIP; h.x = q.x + Math.sign(this.arc) * (FLAT + WIDE - 1);
      this.score("ramp"); this.sound?.play("sk_pop"); for (let i = 0; i < 6; i++) this.spark(h.x, h.y, LIP, -this.swing * 0.15, 0); return;
    }
    const s = Math.sign(this.arc), b = (Math.max(0, Math.abs(this.arc) - FLAT) / ARC) * (PI / 2);
    h.x = q.x + (b > 0 ? s * (FLAT + WIDE * Math.sin(b)) : this.arc); this.z = LIP * (1 - Math.cos(b)); this.tilt = -s * b;
    if (this.swing) { const t = this.swing > 0 ? 0 : PI; this.go = t; this.ang = clamp(this.ang < 0 || this.ang > PI ? t : this.ang, 0, PI); this.ang += clamp(t - this.ang, -13 * dt, 13 * dt); }
    this.still = this.v < 6 ? this.still + dt : 0;
  }
  /** The nearest free ground, for a landing on top of something. */
  private free(x: number, y: number): boolean {
    for (let d = 4; d <= 72; d += 4) for (let i = 0; i < 16; i++) { const a = this.go + (i & 1 ? -1 : 1) * Math.ceil(i / 2) * (PI / 8), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (!this.col.circleBlocked(X, Y, R)) { this.pos.x = X; this.pos.y = Y; return true; } }
    return false;
  }
  private settle() { const h = this.hub; if (this.col.circleBlocked(h.x, h.y, R) && this.free(h.x, h.y)) { h.x = this.pos.x; h.y = this.pos.y; } }

  // ---------------------------------------------------------------- up and down
  private homing = false; // on the way down to a rail: a hand held straight on does not turn it away
  private jump(vz: number, big = false) { this.want = 0; this.homing = false; this.air = true; this.vz = vz; this.scoop = true; this.big = big; this.trick = ""; this.trickN = 0; this.grabT = 0; this.hopped = false; this.push = -1; this.slide = 0; this.gz = 0; }
  /** The height of the ground here: only ramps have any. */
  private slope(x: number, y: number): Ramp | null { for (const r of this.ramps) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r; return null; }
  private rise(r: Ramp, x: number, y: number) { const k = r.dir === "e" ? (x - r.x) / r.w : r.dir === "w" ? (r.x + r.w - x) / r.w : r.dir === "s" ? (y - r.y) / r.h : (r.y + r.h - y) / r.h; return k * k * 0.4 * RAMP_H + k * 0.6 * RAMP_H; }
  private climb(dt: number) {
    if (this.air) return;
    const h = this.hub, r = this.slope(h.x, h.y), z = r ? this.rise(r, h.x, h.y) : 0;
    if (z < this.gz - 3) { // over the edge
      const from = this.gz, fast = this.v, low = fast > 90 && !this.held ? this.onto(from) : 0; this.jump(low || (fast > 90 ? 58 + fast * 0.62 : 30), fast > 90); this.z = from; this.homing = low > 0;
      if (fast > 90) { this.score("ramp"); this.sound?.play("sk_pop"); this.ring(6, 40); }
      return;
    }
    this.gz = z; this.z = z > this.z ? Math.min(z, this.z + 260 * dt) : z;
  }
  /** A rail in line right behind a ramp: the jump that comes down on it instead of flying over (0: none there). Holding Space flies over it. */
  private onto(from: number): number {
    const h = this.hub, cx = Math.cos(this.go), cy = Math.sin(this.go), full = (58 + this.v * 0.62) * 1.15;
    for (const r of this.rails) {
      const c = cx * r.ux + cy * r.uy, side = -(h.x - r.x) * r.uy + (h.y - r.y) * r.ux; if (Math.abs(c) < 0.94 || Math.abs(side) > 18) continue;
      const u = (h.x - r.x) * r.ux + (h.y - r.y) * r.uy, near = c > 0 ? -u : u - r.len; if (near < 12 || near > 240) continue;
      const on = Math.min(22, r.len * 0.4), t = (near + on) / this.v, vz = (r.h + 4 - from) / t + 285 * t; // half of what pulls it down, up and down together
      if (vz < 40 || vz > full) continue;
      const a = c > 0 ? on : r.len - on; this.go = this.ang = Math.atan2(r.y + r.uy * a - h.y, r.x + r.ux * a - h.x); return vz; // and a few pixels over to its line
    }
    return 0;
  }
  private fly(dt: number) {
    const h = this.hub; if (this.tall.circleBlocked(h.x, h.y, R)) this.settle(); // never inside a house, however it got there
    this.vz -= (this.vz > 0 ? (this.big ? 520 : this.held ? RISE_HELD : RISE) : FALL) * dt; this.z += this.vz * dt;
    if (this.trick) { this.trickT += dt; if (this.trickT >= TRICKS[this.trick].time) { this.score(this.trick); this.trick = ""; } }
    else if (this.held && this.big && this.z > 14) { this.grabT += dt; if (this.grabT > 0.16 && this.grabT - dt <= 0.16) this.score("grab"); }
    if (!this.hopped && this.z >= LOW && this.col.blocked(h.x, h.y)) { this.hopped = true; this.score("hop"); }
    if (this.vz < 70 && this.railOff <= 0 && this.catchRail()) return;
    const r = this.slope(h.x, h.y), gz = r ? this.rise(r, h.x, h.y) : 0;
    if (this.z > gz || this.vz > 0) { // nothing under the board but a crate: touch it and go on
      if (this.vz < 0 && this.z < LOW && this.col.circleBlocked(h.x, h.y, R)) { this.z = LOW; this.vz = 105; this.sound?.play("sk_bump"); if (this.v < 70 && this.free(h.x, h.y)) { this.go = this.ang = Math.atan2(this.pos.y - h.y, this.pos.x - h.x); this.v = 90; } }
      return;
    }
    // Down again.
    const hard = -this.vz; this.air = false; this.z = this.gz = gz; this.vz = 0; this.settle();
    if (this.trick) { // nearly round counts for half; the board forgives
      if (this.trickT > TRICKS[this.trick].time * 0.55) this.score(this.trick, 0.5); this.trick = "";
    }
    if (this.trickN & 1) this.revert = 0.24; // came down backwards: a quick turn on the wheels
    this.trickN = 0; this.squash = 0.12 + Math.min(0.12, hard / 2600); this.sound?.play("sk_land"); this.ring(hard > 230 ? 9 : 5, hard > 230 ? 60 : 34); if (hard > 230) this.shake(2);
    this.pushWait = 0.12; this.line.t = Math.max(this.line.t, LINE_TIME * 0.75);
  }
  /** How long until the wheels touch. */
  private airLeft() { return (this.vz + Math.sqrt(Math.max(0, this.vz * this.vz + 2 * FALL * Math.max(0, this.z - this.base)))) / FALL; }
  private inAir(dir: number | null) {
    if (this.trick) return; // it stays in the hand for a moment and follows
    const da = dir === null ? 0 : wrap(dir - this.go), a = Math.abs(da), float = this.scoop ? Math.max(this.vz, 62) : this.vz, was = this.vz; this.vz = float;
    const t = this.airLeft(); this.vz = was;
    const id: TrickId = a < 0.6 ? "flip" : a > 2.3 ? (t > 0.56 ? "full" : "half") : da < 0 ? "heel" : "shove";
    if (t < TRICKS[id].time * 0.8) return; // too low for it: keep it as the next jump
    this.want = 0; this.vz = float; this.scoop = false; this.trick = id; this.trickT = 0; if (id === "half") this.trickN++;
    this.sound?.play("sk_flip");
  }

  // ---------------------------------------------------------------- rails
  private catchRail(): boolean {
    const h = this.hub; if (this.v < 50) return false;
    for (const r of this.rails) {
      const dx = h.x - r.x, dy = h.y - r.y, u = dx * r.ux + dy * r.uy, side = -dx * r.uy + dy * r.ux;
      if (u < -5 || u > r.len + 5 || Math.abs(side) > 11 || this.z > r.h + 9 || this.z < 2) continue;
      const c = Math.cos(this.go) * r.ux + Math.sin(this.go) * r.uy; if (Math.abs(c) < 0.3 && r.len < 40) continue;
      this.rail = r; this.railU = clamp(u, 0, r.len); this.railDir = c >= 0 ? 1 : -1; this.railSide = Math.abs(c) < 0.86; this.railT = 0;
      const X = r.x + r.ux * this.railU, Y = r.y + r.uy * this.railU; this.offX = h.x - X; this.offY = h.y - Y; h.x = X; h.y = Y;
      if (this.trick && this.trickT > TRICKS[this.trick].time * 0.5) this.score(this.trick); this.trick = "";
      this.air = false; this.vz = 0; this.z = r.h; this.v = Math.max(this.v * Math.max(0.75, Math.abs(c)), 150); this.go = this.ang = Math.atan2(r.uy * this.railDir, r.ux * this.railDir);
      this.score(this.railSide ? "fence" : "rail"); this.sound?.play("sk_grind"); this.shake(1);
      return true;
    }
    return false;
  }
  private grind(dt: number, dir: number | null) {
    const h = this.hub, r = this.rail!; this.railT += dt; this.railU += this.railDir * this.v * dt; this.lean = 0; this.turn = 0;
    this.line.sum += dt * 150; this.line.t = LINE_TIME; this.v = Math.max(120, this.v - 12 * dt);
    const u = clamp(this.railU, 0, r.len); h.x = r.x + r.ux * u; h.y = r.y + r.uy * u; this.z = r.h;
    for (let i = 0; i < 2; i++) this.spark(h.x - Math.cos(this.go) * (6 + i * 3), h.y - Math.sin(this.go) * (6 + i * 3), r.h - 1, -Math.cos(this.go) * this.v * 0.35, -Math.sin(this.go) * this.v * 0.35);
    const off = this.want > 0; let end = this.railU < 0 || this.railU > r.len;
    if (end && !off) for (const q of this.rails) { // the next piece of the same fence
      if (q === r || Math.abs(q.h - r.h) > 3) continue; const du = (h.x - q.x) * q.ux + (h.y - q.y) * q.uy, side = Math.abs(-(h.x - q.x) * q.uy + (h.y - q.y) * q.ux), c = q.ux * Math.cos(this.go) + q.uy * Math.sin(this.go);
      if (side > 6 || Math.abs(c) < 0.9 || (c > 0 ? du < -12 || du > q.len * 0.5 : du > q.len + 12 || du < q.len * 0.5)) continue;
      this.rail = q; this.railU = clamp(du, 0, q.len); this.railDir = c > 0 ? 1 : -1; this.go = this.ang = Math.atan2(q.uy * this.railDir, q.ux * this.railDir); end = false; break;
    }
    if (!this.rail) return;
    if (!off && !end) return;
    this.rail = null; this.railOff = 0.22; this.jump(off ? POP * 0.95 : 78); this.z = r.h; if (off) { this.score("pop"); this.sound?.play("sk_pop"); if (dir !== null && Math.abs(wrap(dir - this.go)) < 1.2) this.go = this.ang = dir; }
  }

  // ---------------------------------------------------------------- a tumble
  private bail() {
    const h = this.hub; this.mode = "bail"; this.t = 0; this.air = false; this.z = 0; this.vz = 0; this.settle(); this.push = -1; this.slide = 0; this.trick = ""; this.v = 0; this.lean = 0;
    if (this.line.n > 1) this.pop_("LINE LOST", "#ff6a6a"); this.line.n = this.line.sum = this.line.kinds = 0;
    this.sound?.play("sk_bail"); this.shake(3); this.ring(8, 60); for (let i = 0; i < 8; i++) this.spark(h.x + Math.cos(this.go) * 7, h.y + Math.sin(this.go) * 6, 6, -Math.cos(this.go) * 80, -Math.sin(this.go) * 70);
  }
  private fall(dt: number) {
    const h = this.hub, k = this.t / BAIL_T; // thrown back a little, then up again
    if (k < 0.35) { this.pos.x = h.x; this.pos.y = h.y; this.col.move(this.pos, -Math.cos(this.go) * 46 * dt, -Math.sin(this.go) * 46 * dt, R); h.x = this.pos.x; h.y = this.pos.y; }
    if (k >= 1) { this.mode = "ride"; this.t = 0; this.squash = 0.12; this.still = 0.3; this.pushWait = 0; this.sound?.play("sk_land"); }
  }

  // ---------------------------------------------------------------- lines
  private score(id: TrickId, share = 1) {
    const q = TRICKS[id], L = this.line, bit = 1 << TRICK_IDS.indexOf(id), again = (L.kinds & bit) !== 0;
    L.kinds |= bit; L.n++; L.sum += q.pts * share * (again ? 0.4 : 1); L.t = LINE_TIME;
    if (id !== "pop") this.pop_(q.name, share < 1 ? "#a8a4c0" : id === "full" || id === "ramp" ? "#ffd25c" : "#ffffff");
  }
  /** How many different tricks are in the line; it multiplies the sum. */
  get spread() { let n = 0; for (let b = this.line.kinds; b; b &= b - 1) n++; return n; }
  get points() { return Math.round((this.line.sum * this.spread) / 10) * 10; }
  private bank() {
    const L = this.line, total = this.points, n = L.n, k = this.spread; L.n = L.sum = L.kinds = 0; L.t = 0;
    if (n < 1 || (k < 2 && total < 90)) return;
    const best = this.onLine?.(total, n) === true;
    this.pop_(`${best ? "BEST LINE " : ""}${total}`, best ? "#ffd25c" : "#5af0ff", true); this.sound?.play(best ? "sk_best" : "sk_line");
  }
  private pop_(text: string, col: string, big = false) { this.pops.push({ text, t: 0, col, big }); if (this.pops.length > 5) this.pops.shift(); }

  /** People make way with words. */
  private greet() {
    if (this.v < 200) return; const h = this.hub;
    for (const n of h.npcs) if (!n.say && n.barkCd < 9 && Math.abs(n.x - h.x) < 24 && Math.abs(n.y - h.y) < 20) { n.say = { text: SHOUTS[Math.floor(Math.random() * SHOUTS.length)], life: 1.6 }; n.barkCd = 14; }
  }

  // ---------------------------------------------------------------- riding to a place picked on the map
  /** Where the board can really go for this wish, or null. Works the field out over the whole map. */
  plan(x: number, y: number): { x: number; y: number } | null {
    this.field ??= new RideField(this.hub.map, this.col); this.aimT = 0; this.stuck = this.stuckT = this.inch = 0;
    const t = this.field.goal(this.hub.x, this.hub.y, x, y); this.aimX = this.hub.x; this.aimY = this.hub.y; return t;
  }
  private dir = { x: 0, y: 0 };
  /** The way to steer now; null when it is there (or cannot get there). */
  toward(dt: number): { x: number; y: number } | null {
    const h = this.hub, t = h.travel, f = this.field; if (!t || !f) return null;
    const d = Math.hypot(t.x - h.x, t.y - h.y); if (d < (this.on ? 13 : 8) && !this.air) return null;
    // Held up by something nobody knew of: creep along the field tile by tile, and give up in the end.
    this.stuckT += dt; if (this.stuckT > 0.5) { const moved = Math.hypot(h.x - this.sx, h.y - this.sy); this.sx = h.x; this.sy = h.y; this.stuckT = 0; if (moved < 12 && this.mode !== "out") { this.inch = 0.8; if (++this.stuck > 7) return null; } else this.stuck = 0; }
    this.inch -= dt; this.aimT -= dt;
    if (this.aimT <= 0 || Math.hypot(this.aimX - h.x, this.aimY - h.y) < 14) { this.aimT = 0.07; this.aimLast = f.aim(h.x, h.y, t.x, t.y, this.inch > 0 ? 1 : 18, this.pos); this.aimX = this.pos.x; this.aimY = this.pos.y; }
    const dx = this.aimX - h.x, dy = this.aimY - h.y, l = Math.hypot(dx, dy) || 1; this.dir.x = dx / l; this.dir.y = dy / l;
    // Brake for the corner ahead and for the end.
    const off = this.v > 40 ? Math.abs(wrap(Math.atan2(dy, dx) - this.go)) : 0;
    this.cap = Math.min(this.inch > 0 ? 80 : 1e9, off > 1.2 ? 120 : off > 0.6 ? 205 : off > 0.4 ? 260 : 1e9, this.aimLast ? 26 + Math.sqrt(2 * 470 * Math.max(0, d - 12)) : 95 + l * 4.2);
    return this.dir;
  }
  private sx = 0; private sy = 0;

  // ---------------------------------------------------------------- the camera
  step(dt: number) {
    const go = this.riding ? this.v : 0, k = go < 60 ? 0 : (go - 60) / (TOP_SPEED - 60);
    if (this.pipe) this.holdX = this.pipe.x; this.hold = clamp(this.hold + (this.pipe ? dt : -dt) * 2.6, 0, 1); // in the half pipe the picture rests on its middle
    const ahead = this.pipe ? 0 : k, tx = Math.cos(this.go) * 74 * ahead, ty = Math.sin(this.go) * 50 * ahead, w = 3.4; // critically damped: no swing, no jerk
    this.lvx += (w * w * (tx - this.lx) - 2 * w * this.lvx) * dt; this.lx += this.lvx * dt; this.lvy += (w * w * (ty - this.ly) - 2 * w * this.lvy) * dt; this.ly += this.lvy * dt;
    this.bump = Math.max(0, this.bump - dt * 18);
    // Whole pixels, and only once the wish is clearly past the next one: the picture never trembles.
    if (Math.abs(this.lx - this.camX) > 0.8) this.camX = Math.round(this.lx);
    if (Math.abs(this.ly - this.camY) > 0.8) this.camY = Math.round(this.ly);
    for (let i = this.pops.length - 1; i >= 0; i--) if ((this.pops[i].t += dt) > (this.pops[i].big ? 2 : 1.15)) this.pops.splice(i, 1);
    if (this.on) warmRider(this.hub.look, 2); this.particles(dt);
  }
  /** Aims the picture at the Stray and a little ahead of it. The half pixel keeps the Stray still on odd window sizes. */
  aim(r: Renderer) { const e = this.hold * this.hold * (3 - 2 * this.hold); r.follow(this.hub.x + (this.holdX - this.hub.x) * e + this.lookX + (r.w & 1) / 2, this.hub.y - 12 + this.lookY + (r.h & 1) / 2); }
  /** Words over the head, for news like a new deck. */
  tell(text: string) { this.pop_(text, "#ffd25c", true); }
  private shake(px: number) { this.bump = Math.max(this.bump, px * settings.shake); }
  /** What the picture is shifted by, besides following the Stray. */
  get lookX() { return this.camX + Math.round(this.offX); }
  get lookY() { return this.camY + Math.round(clamp(this.offY, -16, 16)) + (this.bump > 0.5 ? Math.round(this.bump) * (Math.floor(this.clock * 30) & 1 ? 1 : -1) : 0); }

  // ---------------------------------------------------------------- dust, sparks, the trail
  private p = { n: 0, x: new Float32Array(MAXP), y: new Float32Array(MAXP), z: new Float32Array(MAXP), vx: new Float32Array(MAXP), vy: new Float32Array(MAXP), vz: new Float32Array(MAXP), t: new Float32Array(MAXP), life: new Float32Array(MAXP), col: new Array<string>(MAXP).fill("") };
  private bit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, col: string) { const p = this.p, i = p.n++ % MAXP; p.x[i] = x; p.y[i] = y; p.z[i] = z; p.vx[i] = vx; p.vy[i] = vy; p.vz[i] = vz; p.t[i] = 0; p.life[i] = life; p.col[i] = col; }
  private spark(x: number, y: number, z: number, vx: number, vy: number) { this.bit(x, y, z, vx + (Math.random() - 0.5) * 90, vy + (Math.random() - 0.5) * 50, 30 + Math.random() * 90, 0.16 + Math.random() * 0.24, ""); }
  /** A ring of dust round the wheels. */
  private ring(n: number, v: number) { const h = this.hub, g = this.ground(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU; this.bit(h.x + Math.cos(a) * 7, h.y + Math.sin(a) * 3, 1, Math.cos(a) * v * (0.7 + Math.random() * 0.6), Math.sin(a) * v * 0.5, 8 + Math.random() * 14, 0.24 + Math.random() * 0.2, g.dust); } }
  private kick(n: number) { const h = this.hub, g = this.ground(); for (let i = 0; i < n; i++) this.bit(h.x - Math.cos(this.go) * 8, h.y - Math.sin(this.go) * 6 + 2, 1, -Math.cos(this.go) * (20 + Math.random() * 40), -Math.sin(this.go) * (20 + Math.random() * 40), 10 + Math.random() * 16, 0.25 + Math.random() * 0.2, g.dust); }
  private dustT = 0;
  private dust(dt: number) {
    if (this.mode !== "ride" || this.air || this.rail || this.pipe) return;
    const h = this.hub, g = this.ground(), loose = g.hum >= 3, sl = this.slide > 0 || this.revert > 0;
    this.dustT -= dt * (sl ? 90 : loose ? this.v / 9 : this.v > 215 ? 9 : 0) * (Math.abs(this.turn) > 0.6 ? 2 : 1);
    while (this.dustT < 0) {
      this.dustT++; const s = Math.random() < 0.5 ? -1 : 1, c = Math.cos(this.go), q = Math.sin(this.go);
      this.bit(h.x + (sl ? -q * 7 * s : -c * 8 - q * 3 * s), h.y + (sl ? c * 5 * s : -q * 6 + c * 2 * s) + 1, 1, c * this.v * (sl ? 0.45 : 0.1) + (Math.random() - 0.5) * 26, q * this.v * (sl ? 0.45 : 0.1) + (Math.random() - 0.5) * 18, 12 + Math.random() * 26, 0.26 + Math.random() * 0.3, g.dust);
      if (sl && !loose && Math.random() < 0.55) this.spark(h.x - q * 7 * s, h.y + c * 5 * s, 1, c * this.v * 0.8, q * this.v * 0.8);
    }
    this.dustT = Math.min(this.dustT, 1);
  }
  private particles(dt: number) {
    const p = this.p, n = Math.min(p.n, MAXP);
    for (let i = 0; i < n; i++) { if (p.t[i] >= p.life[i]) continue; p.t[i] += dt; const spark = p.col[i] === "", d = Math.exp(-dt * (spark ? 1.5 : 4)); p.vx[i] *= d; p.vy[i] *= d; p.vz[i] -= (spark ? 420 : 30) * dt; p.x[i] += p.vx[i] * dt; p.y[i] += p.vy[i] * dt; p.z[i] = Math.max(0, p.z[i] + p.vz[i] * dt); if (spark && p.z[i] === 0) p.vz[i] = Math.abs(p.vz[i]) * 0.4; }
  }
  private trail = { n: 0, at: 0, x: new Float32Array(MAXT), y: new Float32Array(MAXT), a: new Float32Array(MAXT) };
  /** The wheels leave light behind when it goes fast. */
  private mark() {
    const q = this.trail, h = this.hub, i = (q.at + MAXT - 1) % MAXT; if (q.n && Math.hypot(h.x - q.x[i], h.y - this.z - q.y[i]) < 5) return;
    q.x[q.at] = h.x; q.y[q.at] = h.y - this.z; q.a[q.at] = this.rail ? 1 : clamp((this.v - 205) / 60, 0, 1); q.at = (q.at + 1) % MAXT; q.n = Math.min(MAXT, q.n + 1);
  }
  private drawTrail(r: Renderer, wide: boolean) {
    const q = this.trail, c = r.ctx; if (q.n < 3) return; const [core, rim] = this.tint ?? DECKS[this.deck].trail;
    const N = q.n; let way = 0; c.fillStyle = wide ? rim : core; // it fades with the way, not with the frames: on a slow machine it was a string across the whole screen
    for (let k = 1; k < N - 1 && way < TAILWAY; k++) {
      const i = (q.at + MAXT - 1 - k + MAXT) % MAXT, j = (i + MAXT - 1) % MAXT, f = 1 - way / TAILWAY, a = Math.min(q.a[i], q.a[j]) * f; way += Math.hypot(q.x[i] - q.x[j], q.y[i] - q.y[j]); if (a <= 0.03) continue;
      if (!wide && this.on && Math.abs(q.x[i] - this.hub.x) < 14 && q.y[i] < this.hub.y - this.z - 3 && q.y[i] > this.hub.y - this.z - HEAD) continue; // the Stray stands in front of it
      const w = f > 0.7 ? 3 : f > 0.35 ? 2 : 1; c.globalAlpha = a * (wide ? 0.55 : 0.8);
      streak(c, Math.round(q.x[i] - r.ox), Math.round(q.y[i] - r.oy), Math.round(q.x[j] - r.ox), Math.round(q.y[j] - r.oy), wide ? w + 1 : Math.max(1, w - 1));
    }
    c.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- the picture
  /** Eighth of a turn the Stray shows, with a dead band so that it does not flicker between two. */
  private shown = 0;
  private eighth() { let a = ((this.ang % TAU) + TAU) % TAU / (PI / 4), d = a - this.shown; if (d > 4) d -= 8; if (d < -4) d += 8; if (Math.abs(d) > 0.62) this.shown = Math.round(a) & 7; return this.shown; }
  /** The picture of the rider right now: pose number, turns on top of the way it goes. */
  private poseNow(): number {
    const f4 = Math.floor(this.clock * 9) & 3;
    if (this.mode === "out") return Pose.Take + (this.t < 0.13 ? 0 : this.t < 0.27 ? 1 : 2);
    if (this.mode === "in") return Pose.Stow + (this.t < 0.1 ? 0 : this.t < 0.24 ? 1 : 2);
    if (this.mode === "bail") { const k = this.t / BAIL_T; return Pose.Bail + (k < 0.14 ? 0 : k < 0.42 ? 1 : k < 0.76 ? 2 : 3); }
    if (this.rail) return Pose.Grind + (Math.floor(this.clock * 7) & 1);
    if (this.air) return Pose.Air + (this.grabT > 0.16 && this.held && this.z > 8 ? 3 : this.trick ? 1 : this.vz > 70 ? 0 : this.vz > -110 ? 1 : 2);
    if (this.slide || this.revert > 0.08) return Pose.Stop + (Math.floor(this.clock * 14) & 1);
    if (this.squash > 0.02) return Pose.Crouch + (this.squash > 0.1 ? 1 : 0);
    if (this.still > 0.22) return Pose.Rest + REST[Math.floor(this.clock * 2.2) % REST.length];
    if (this.push >= 0) return Pose.Push + Math.min(5, Math.floor(this.push * 6));
    const l = this.lean * 1.15; if (Math.abs(l) > 0.24) return (l > 0 ? Pose.In : Pose.Out) + (Math.abs(l) > 0.66 ? 1 : 0);
    return (this.v > 236 ? Pose.Tuck : Pose.Cruise) + f4;
  }
  /** For the other players: null while walking. */
  state(): RideState | null {
    if (!this.on) return null; const s = this.shared, k = this.poseNow();
    s.deck = this.deck; s.eighth = (this.shown + (this.slide ? 2 * this.slideSide : this.trickN & 1 ? 4 : 0) + 8) & 7; s.pose = k < Pose.Cruise ? 0 : k; s.z = Math.round(this.z); return s;
  }
  private shared: RideState = { deck: "alley", eighth: 0, pose: 0, z: 0 };

  floor(r: Renderer) {
    if (this.own) for (const q of this.ramps) if (r.onScreen(q.x, q.y, 60)) { const s = rampArt(q.dir); r.ctx.drawImage(s.img, Math.round(q.x - r.ox) - s.ax, Math.round(q.y - r.oy) - s.ay); }
    r.warm(this.hub.x, this.hub.y, 1, this.on ? 4 : 2); // the ground ahead is painted in time; at this speed a missing piece would jerk
    this.drawTrail(r, true);
  }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    if (this.own) for (const q of this.rails) if (q.h === RAIL_H && r.onScreen(q.x + q.len / 2, q.y, q.len)) add(q.y, () => { const s = railArt(Math.round(q.len)); r.ctx.drawImage(s.img, Math.round(q.x - r.ox) - s.ax, Math.round(q.y - r.oy) - s.ay); });
    if (this.p.n) { add(this.hub.y - 0.6, () => this.drawDust(r, false)); add(this.hub.y + 0.6, () => this.drawDust(r, true)); }
    if (!this.on) return;
    const s = this.rail ? this.hub.y + 5 : (this.pipe ? this.hub.y + 1 : this.gz > 0 || this.air ? this.above() : this.hub.y); add(s, () => this.draw(r));
  }
  /** In the air and on a ramp the Stray is in front of what it passes over. */
  private above() { const h = this.hub, r = this.slope(h.x, h.y); return r ? r.y + r.h + 2 : this.z > LOW ? h.y + 9 : h.y; }

  private draw(r: Renderer) {
    const h = this.hub, c = r.ctx, X = Math.round(h.x + this.offX - r.ox), Y = Math.round(h.y + this.offY - r.oy), t = this.t, z = Math.round(this.z);
    let e = this.shown, yaw = Math.round((((this.ang % TAU) + TAU) % TAU) / (PI / 8)), roll = 0, tip = 0, lift = 0, dx = 0, dy = 0, front = false, board = true, hop = 0;
    const k = this.trick ? Math.min(1, this.trickT / TRICKS[this.trick].time) : 0, q = this.trick ? k * k * (3 - 2 * k) : 0;
    if (this.mode === "out") {
      const face = h.flip ? -1 : 1;
      if (t < 0.27) { const u = t / 0.27; dx = Math.round((-9 + 9 * u * u) * face); lift = Math.round(HEAD * 0.54 + Math.sin(u * PI * 0.9) * 9 - (HEAD * 0.54 + 9 * Math.sin(PI * 0.9)) * u * u * u); roll = Math.round(u * 16 * 1.5) + 8; tip = u < 0.5 ? 2 : 0; front = u > 0.4; board = t > 0.05; } else hop = Math.round(Math.sin(((t - 0.27) / (OUT_T - 0.27)) * PI) * 7);
      if (t < 0.27) hop = 0;
    } else if (this.mode === "in") {
      const face = h.flip ? -1 : 1;
      if (t < 0.1) tip = 3; else { const u = Math.min(1, (t - 0.1) / 0.24); tip = u < 0.5 ? 3 : 0; roll = Math.round(u * 16); lift = Math.round(Math.sin(Math.min(1, u * 1.25) * PI * 0.62) * HEAD * 0.54); dx = Math.round((8 * Math.sin(u * PI) - 6 * u) * face); front = u < 0.7; board = u < 1; }
    } else if (this.mode === "bail") { const u = Math.min(1, t / (BAIL_T * 0.8)); lift = Math.round(Math.abs(Math.sin(u * PI * 1.5)) * 15 * (1 - u)); roll = Math.round((1 - u) * 28); dx = Math.round(Math.cos(this.go) * Math.sin(u * PI) * 5); if (u >= 1) roll = 0; }
    else if (this.air) {
      if (!this.trick) tip = this.vz > 60 ? 2 : this.vz > 10 ? 1 : this.vz < -170 && !this.big ? -1 : 0;
      if (this.trick === "flip") { roll = Math.round(q * 16); lift = -Math.round(Math.sin(k * PI) * 4); }
      else if (this.trick === "heel") { roll = -Math.round(q * 16); lift = -Math.round(Math.sin(k * PI) * 4); }
      else if (this.trick === "shove") { yaw += Math.round(q * 8); lift = -Math.round(Math.sin(k * PI) * 4); }
      else if (this.trick) { const n = Math.round(q * (this.trick === "full" ? 16 : 8)); yaw += n; e = (e + (n >> 1)) & 7; }
      else if (this.trickN & 1) { yaw += 8; e = (e + 4) & 7; }
    } else if (this.rail) { if (this.railSide) { yaw += 4; e = (e + 2) & 7; } else tip = Math.floor(this.clock * 7) & 1 ? 1 : 0; }
    else if (this.slide) { yaw += 4 * this.slideSide; e = (e + 2 * this.slideSide + 8) & 7; }
    else if (this.revert > 0) { const n = Math.round((this.revert / 0.24) * 8); yaw += n; e = (e + (n >> 1)) & 7; }
    else if (this.squash > 0.02) lift = 0;
    // The shadow stays on the ground and tells the height.
    if (this.pipe) { this.tilted(r, X, Y - z, e, yaw, roll, tip, lift); return; }
    const small = z + hop > 26 ? 2 : z + hop > 10 ? 1 : 0; shadow(c, X, Y - Math.round(this.gz), (e & 3) === 2 ? 0 : 1, small);
    const k2 = this.poseNow(), d = deckFrame(this.deck, yaw, roll, tip);
    const boardNow = () => { if (board) c.drawImage(d.img, X + dx - d.ax, Y - z - lift - d.ay); };
    if (!front) boardNow();
    rider(c, h.look, e, this.east, k2, X, Y - z - hop - (h.myEmote?.e === "dance" && this.still > 0 ? Math.round(Math.abs(Math.sin(h.t * 10)) * 3) : 0));
    if (front) boardNow();
    if (this.mode === "bail" && t > BAIL_T * 0.42) for (let i = 0; i < 3; i++) { const a = this.clock * 6 + (i * TAU) / 3, sx = X + Math.round(Math.cos(a) * 11), sy = Y - HEAD + 2 + Math.round(Math.sin(a) * 3); c.fillStyle = "#ffd25c"; c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3); }
  }
  /** On the curve of the half pipe the Stray stands square to it: the same picture, turned in steps so that its pixels stay calm. */
  private tilted(r: Renderer, X: number, Y: number, e: number, yaw: number, roll: number, tip: number, lift: number) {
    const c = r.ctx, a = Math.round(this.tilt / (PI / 12)) * (PI / 12), d = deckFrame(this.deck, yaw, roll, tip); if (Math.abs(a) < 0.3 && !this.air) shadow(c, X, Y, 1, 0);
    c.save(); c.imageSmoothingEnabled = false; c.translate(X, Y); c.rotate(a); c.drawImage(d.img, -d.ax, -lift - d.ay); rider(c, this.hub.look, e, this.east, this.poseNow(), 0, 0); c.restore();
  }
  /** Somebody else on a board. */
  drawOther(c: CanvasRenderingContext2D, X: number, Y: number, look: Appearance, s: RideState, flip: boolean) {
    const e = s.eighth & 7, lift = s.z; shadow(c, X, Y, (e & 3) === 2 ? 0 : 1, lift > 10 ? 1 : 0);
    const inHand = s.pose >= Pose.Take && s.pose < Pose.Count && s.pose !== Pose.Take + 2 && s.pose !== Pose.Stow, d = deckFrame(s.deck, e * 2, inHand ? 4 : s.pose === Pose.Air + 1 ? Math.floor(this.clock * 40) & 15 : 0);
    if (!inHand) c.drawImage(d.img, X - d.ax, Y - lift - d.ay);
    rider(c, look, e, !flip, s.pose, X, Y - lift);
    if (inHand) c.drawImage(d.img, X - d.ax, Y - Math.round(HEAD * 0.36) - d.ay);
  }
  private drawDust(r: Renderer, front: boolean) {
    const p = this.p, Y = this.hub.y, c = r.ctx, n = Math.min(p.n, MAXP);
    for (let i = 0; i < n; i++) { const k = p.t[i] / p.life[i]; if (!(k < 1) || p.col[i] === "" || p.y[i] > Y !== front) continue; const s = k < 0.3 ? 3 : k < 0.7 ? 2 : 1; c.globalAlpha = 0.85 - k * 0.6; c.fillStyle = p.col[i]; c.fillRect(Math.round(p.x[i] - r.ox) - (s >> 1), Math.round(p.y[i] - p.z[i] - r.oy) - s, s, s); }
    c.globalAlpha = 1;
  }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    if (!this.on) return; const h = this.hub;
    if (this.rail || this.slide > 0) add({ x: h.x, y: h.y - this.z, r: 46 + (Math.floor(this.clock * 24) & 1) * 10, color: "#ffb45a", a: 0.9 });
    else if (this.v > 230) add({ x: h.x - Math.cos(this.go) * 14, y: h.y - Math.sin(this.go) * 10, r: 44, color: (this.tint ?? DECKS[this.deck].trail)[1], a: 0.55 });
    void r;
  }
  glow(r: Renderer) {
    const c = r.ctx, p = this.p, n = Math.min(p.n, MAXP); c.globalCompositeOperation = "lighter";
    if (this.on) this.drawTrail(r, false);
    for (let i = 0; i < n; i++) {
      const k = p.t[i] / p.life[i]; if (!(k < 1) || p.col[i] !== "") continue;
      const x = Math.round(p.x[i] - r.ox), y = Math.round(p.y[i] - p.z[i] - r.oy); c.globalAlpha = 1; c.fillStyle = k < 0.35 ? "#fff8d8" : k < 0.7 ? "#ffc04a" : "#ff6a2a"; c.fillRect(x, y, k < 0.5 ? 2 : 1, 1);
      if (k < 0.6) { c.globalAlpha = 0.6; c.fillRect(x - Math.sign(p.vx[i]), y + (p.vz[i] > 0 ? 1 : -1), 1, 1); }
    }
    // Lines of air, only at full speed and only out at the sides.
    if (this.mode === "ride" && this.v > 238) {
      const a = Math.min(1, (this.v - 238) / 40), cx = Math.cos(this.go), cy = Math.sin(this.go); c.fillStyle = "#cfe0ff";
      for (let i = 0; i < 12; i++) {
        const ph = (this.clock * (1.5 + (i % 4) * 0.22) + i * 0.317) % 1, side = ((i * 47) % 100) / 50 - 1, off = Math.sign(side || 1) * (34 + Math.abs(side) * 110), along = (0.5 - ph) * 460, len = 12 + (i % 3) * 9;
        const x = this.hub.x - r.ox + cx * along - cy * off, y = this.hub.y - HEAD * 0.4 - r.oy + cy * along + cx * off * 0.8; c.globalAlpha = a * 0.34 * Math.sin(ph * PI);
        streak(c, Math.round(x), Math.round(y), Math.round(x - cx * len), Math.round(y - cy * len), 1);
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  labels(r: Renderer) {
    const c = r.ctx, h = this.hub, X = Math.round(h.x - r.ox), Y = Math.round(h.y - r.oy) - Math.round(this.z) - TOP - 15;
    if (this.line.n > 0 && (this.spread > 1 || this.line.sum > 60)) {
      const a = `${this.points}`, b = `X${this.spread}`, w = a.length * 8 + b.length * 4 + 2, x = X - (w >> 1), y = Y - 4;
      word(c, a, x, y, "#ffd25c", 2); word(c, b, x + a.length * 8 + 2, y + 5, "#ffffff", 1);
      const k = this.air || this.rail ? 1 : clamp(this.line.t / LINE_TIME, 0, 1); c.fillStyle = "#16121f"; c.fillRect(X - 13, y + 12, 26, 3); c.fillStyle = k < 0.35 ? "#ff6a6a" : "#5af0ff"; c.fillRect(X - 12, y + 13, Math.round(24 * k), 1);
    }
    for (let i = 0; i < this.pops.length; i++) {
      const p = this.pops[i], life = p.big ? 2 : 1.15, in_ = Math.min(1, p.t / 0.09), y = Y - 14 - (this.pops.length - 1 - i) * 9 - Math.round(p.t * 9) - (p.big ? 6 : 0) + Math.round((1 - in_) * 5);
      c.globalAlpha = Math.min(1, (life - p.t) * 5); const s = p.big ? 2 : 1; word(c, p.text, X - ((p.text.length * 4 * s) >> 1), y, p.t < 0.06 ? "#ffffff" : p.col, s);
    }
    c.globalAlpha = 1;
  }
}
const TRICK_IDS = Object.keys(TRICKS) as TrickId[];
const SHOUTS = ["Watch it!", "Whoa!", "Nice board!", "Slow down!", "Show-off!", "My soup!"];
const STEP = 1 / 50;
const REST = [0, 0, 1, 1, 2, 2, 1, 1, 0, 0, 3, 0, 1, 2];
const ASIDE = [2, -2, 4, -4, 6, -6, 8, -8, 10, -10];
const MAXP = 160, TAILWAY = 104, MAXT = 46;

function word(c: CanvasRenderingContext2D, s: string, x: number, y: number, col: string, k: number) {
  for (const [i, j] of EDGE) ctxText(c, s, x + i * (k > 1 ? 1 : 1), y + j, "#16121f", k); ctxText(c, s, x, y, col, k);
}
const EDGE = [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]];
/** A line of whole pixels, w thick. */
function streak(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(Math.abs(dx), Math.abs(dy)), o = w >> 1; if (!n) { c.fillRect(x0 - o, y0 - o, w, w); return; }
  if (!dy) { c.fillRect(Math.min(x0, x1) - o, y0 - o, n + w, w); return; } if (!dx) { c.fillRect(x0 - o, Math.min(y0, y1) - o, w, n + w); return; }
  // whole runs at a time, so a flat line costs a few rectangles
  const flat = Math.abs(dx) >= Math.abs(dy); let s = 0, last = flat ? y0 : x0;
  for (let i = 1; i <= n + 1; i++) { const m = i > n ? NaN : Math.round((flat ? y0 : x0) + ((flat ? dy : dx) * i) / n); if (m === last) continue; const a = flat ? x0 + Math.sign(dx) * s : y0 + Math.sign(dy) * s, b = flat ? x0 + Math.sign(dx) * (i - 1) : y0 + Math.sign(dy) * (i - 1), lo = Math.min(a, b), l = Math.abs(b - a) + 1; if (flat) c.fillRect(lo, last - o, l, w); else c.fillRect(last - o, lo, w, l); s = i; last = m; }
}
function shadow(c: CanvasRenderingContext2D, X: number, Y: number, wide: number, small: number) {
  c.fillStyle = "#0b0c1688"; const w = (wide ? 13 : 7) - small * 2, h = wide ? 3 : 6;
  for (let j = -h; j <= h; j++) { const l = Math.round(w * Math.sqrt(1 - (j / (h + 0.5)) ** 2)); c.fillRect(X - l, Y + j, l * 2, 1); }
}
function rider(c: CanvasRenderingContext2D, look: Appearance, eighth: number, east: boolean, k: number, X: number, Y: number) {
  const [way, mirror] = EIGHTH[eighth], flip = way === Way.S ? east : way === Way.N ? !east : mirror, img = riderFrame(look, way, k);
  if (!flip) { c.drawImage(img, X - RIDER_X, Y - DECK_TOP - RIDER_FOOT); return; }
  c.save(); c.translate(X, Y - DECK_TOP - RIDER_FOOT); c.scale(-1, 1); c.drawImage(img, -RIDER_X, 0); c.restore();
}

// ---------------------------------------------------------------- the way to a place
// Distances to the goal over the whole map, weighed by the ground: paths and paving are cheap, sand and mud dear, and the
// tiles beside a wall a little dearer, so that a ride keeps to the ways and swings wide round corners.
const N = MAP_W * MAP_H, FAR = 0x3fffffff;
export class RideField {
  readonly dist = new Int32Array(N).fill(FAR);
  private cost = new Uint8Array(N); // 0: closed
  private seen = new Uint8Array(N);
  private stack = new Int32Array(N);
  private buckets: number[][] = Array.from({ length: 256 }, () => []);
  constructor(private map: CityMap, private col: Collision) { this.survey(); }
  private survey() {
    const c = this.cost, m = this.map;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { const i = y * MAP_W + x; c[i] = isSolidTile(m.tiles[i]) || this.col.circleBlocked(x * TILE + 8, y * TILE + 8, 7) ? 0 : (GROUND[m.tiles[i] as T] ?? HARD).cost; }
    for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) { const i = y * MAP_W + x; if (c[i] && (!c[i - 1] || !c[i + 1] || !c[i - MAP_W] || !c[i + MAP_W])) c[i] |= 128; } // beside something
    for (let i = 0; i < N; i++) if (c[i] & 128) c[i] = (c[i] & 127) + 5;
    for (const r of m.skate?.ramps ?? []) for (let y = Math.floor(r.y / TILE); y <= Math.floor((r.y + r.h - 1) / TILE); y++) for (let x = Math.floor(r.x / TILE); x <= Math.floor((r.x + r.w - 1) / TILE); x++) { const i = y * MAP_W + x; if (c[i]) c[i] += 8; }
  }
  /** Picks the reachable spot nearest to the wish, works out the field and returns the spot. */
  goal(px: number, py: number, x: number, y: number): { x: number; y: number } | null {
    const from = this.open(px, py); if (from < 0) return null;
    const { seen, stack, cost, dist, buckets } = this; seen.fill(0); let top = 0; stack[top++] = from; seen[from] = 1;
    while (top) { const i = stack[--top]; for (const s of STEP4) { const j = i + s; if (j >= 0 && j < N && !seen[j] && cost[j]) { seen[j] = 1; stack[top++] = j; } } }
    let best = -1, bd = 1e9; const tx = clamp(Math.floor(x / TILE), 0, MAP_W - 1), ty = clamp(Math.floor(y / TILE), 0, MAP_H - 1);
    for (let q = 0; q < 60 && (best < 0 || q * TILE < bd + TILE); q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i += Math.abs(j) === q ? 1 : Math.max(1, q * 2)) {
      const X = tx + i, Y = ty + j; if (X < 0 || Y < 0 || X >= MAP_W || Y >= MAP_H || !seen[Y * MAP_W + X]) continue;
      const d = Math.hypot(X * TILE + 8 - x, Y * TILE + 8 - y); if (d < bd) { bd = d; best = Y * MAP_W + X; }
    }
    if (best < 0) return null;
    dist.fill(FAR); dist[best] = 0; buckets[0].push(best); let left = 1;
    for (let d = 0; left > 0; d++) {
      const b = buckets[d & 255];
      for (let n = 0; n < b.length; n++) {
        const i = b[n]; left--; if (dist[i] !== d) continue;
        for (let s = 0; s < 8; s++) {
          const j = i + STEP8[s]; if (j < 0 || j >= N || !cost[j]) continue; if (s > 3 && (!cost[i + STEP8[DIAG[s - 4][0]]] || !cost[i + STEP8[DIAG[s - 4][1]]])) continue;
          const e = d + cost[j] * (s > 3 ? 7 : 5); if (e < dist[j]) { dist[j] = e; buckets[e & 255].push(j); left++; }
        }
      }
      b.length = 0;
    }
    // The exact wish if one can stand there, else the middle of the tile.
    const cx = (best % MAP_W) * TILE + 8, cy = Math.floor(best / MAP_W) * TILE + 8;
    return bd < 24 && !this.col.circleBlocked(x, y, 6) && this.clear(cx, cy, x, y, 99) ? { x, y } : { x: cx, y: cy };
  }
  /** The open tile one stands on, or the nearest one. */
  private open(px: number, py: number) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); let best = -1, bd = 1e9;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = tx + i, Y = ty + j; if (X < 1 || Y < 1 || X >= MAP_W - 1 || Y >= MAP_H - 1 || !this.cost[Y * MAP_W + X]) continue; const d = Math.hypot(X * TILE + 8 - px, Y * TILE + 8 - py); if (d < bd) { bd = d; best = Y * MAP_W + X; } }
    return best;
  }
  /** Room for the board all the way, over ground no worse than `worst`. */
  private clear(ax: number, ay: number, bx: number, by: number, worst: number) {
    const l = Math.hypot(bx - ax, by - ay), n = Math.ceil(l / (CELL * 0.75));
    for (let i = 1; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n; if (this.col.circleBlocked(x, y, 7) || this.cost[Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE)] > worst) return false; }
    return true;
  }
  /** Looks up to `far` tiles down the field and aims at the last one with a free line to it. True: that is the goal itself. */
  aim(px: number, py: number, gx: number, gy: number, far: number, out: { x: number; y: number }): boolean {
    const { dist, cost } = this; let i = this.open(px, py), worst = 0; out.x = gx; out.y = gy;
    if (i < 0) return true;
    let bx = (i % MAP_W) * TILE + 8, by = Math.floor(i / MAP_W) * TILE + 8, any = false; const here = i === Math.floor(py / TILE) * MAP_W + Math.floor(px / TILE);
    worst = Math.max(cost[i], cost[Math.floor(py / TILE) * MAP_W + Math.floor(px / TILE)]);
    for (let n = 0; n < far; n++) {
      let best = dist[i], j = -1;
      for (let s = 0; s < 8; s++) { const q = i + STEP8[s]; if (q < 0 || q >= N || !cost[q]) continue; if (s > 3 && (!cost[i + STEP8[DIAG[s - 4][0]]] || !cost[i + STEP8[DIAG[s - 4][1]]])) continue; const e = dist[q] + (s > 3 ? 2 : 0); if (e < best) { best = e; j = q; } }
      if (j < 0) { if (dist[i] === 0 && (this.clear(px, py, gx, gy, 99) || n === 0)) return true; break; }
      i = j; worst = Math.max(worst, cost[i]); const x = (i % MAP_W) * TILE + 8, y = Math.floor(i / MAP_W) * TILE + 8;
      if (n < 1 || this.clear(px, py, x, y, worst + 1)) { bx = x; by = y; any = true; } else if (n > 5) break;
    }
    if (!any && here) { out.x = gx; out.y = gy; return dist[i] === 0; }
    out.x = bx; out.y = by; return false;
  }
}
const STEP4 = [-1, 1, -MAP_W, MAP_W], STEP8 = [-1, 1, -MAP_W, MAP_W, -MAP_W - 1, -MAP_W + 1, MAP_W - 1, MAP_W + 1], DIAG = [[2, 0], [2, 1], [3, 0], [3, 1]];
