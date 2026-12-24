// The odd rooms and the side rooms of a dive (laid out in world/nooks): what they do and what they ask for it.
// Everything is decided by walking and standing, so a replay needs nothing but the stick. Runs inside Dive.step.
import { BANDS, FIND, GADGET, TIN, type FindId, type GadgetId } from "../data/finds";
import type { EnemyKind } from "../data/content";
import type { Nook, NookDoor, NookKind, Room } from "../world/depths";
import { T, TILE, idx } from "../world/map";
import { Rng } from "../core/rng";
import type { Run } from "./run";
import type { Dive } from "./dive";
import type { Enemy } from "./types";

export const NOOK_NAME: Record<NookKind, string> = { find: "LOST AND FOUND", shop: "MRS. UNDERTOW", hollow: "A DROWNED CLOSET", lockers: "LEFT LUGGAGE", toll: "THE TURNSTILE", pump: "THE THIRSTY PUMP" };
export const NOOK_HINT: Record<NookKind, string> = {
  find: "TAKE ONE. THE WATER KEEPS THE OTHER", shop: "SHE PAYS NOTHING AND SELLS EVERYTHING", hollow: "NOBODY WAS MEANT TO FIND THIS", lockers: "TWO KEYS, FIVE DOORS. LOOK CLOSELY FIRST",
  toll: "THREE WAYS TO PAY. PICK ONE", pump: "EVERY PULL COSTS. WATCH THE GAUGE",
};
export type Ware = "find" | "gadget" | "tin" | "stitch" | "chest";
/** Something on a pedestal: free, for caps, or for a piece of your health. Of those with the same `set` only one can be taken. */
export type Shelf = { ware: Ware; id: string; band: number; charge: number; x: number; y: number; cost: number; blood: number; set: number; hold: number; gone: boolean; wait: boolean; t: number };
export type Hint = "glow" | "hum" | "drip" | "knock" | "still";
export type Locker = { hint: Hint; x: number; y: number; open: boolean; hold: number };
export type Pay = { by: "caps" | "blood" | "fight"; cost: number; x: number; y: number; hold: number };
export type Side = Nook & { open: boolean; k: number; seen: boolean; done: boolean; way?: NookDoor };
export type Guest = { e: Enemy; name: string; line: string; t: number; act: number };
export const TAKE = 0.75, KEYS = 2, PUMP_MAX = 8, PUMP_HOLD = 0.6, TICK = 1.05, SWEEP = 0.16, HAND = 0.92, TIDE_DRY = 7.5, TIDE_WARN = 1.7, TIDE_HIGH = 3.4, ISLE_X = 33, ISLE_Y = 23, BELL_CD = 4.5, STEP_R = 15;
const LODGERS: { kind: EnemyKind; name: string; line: string }[][] = [
  [{ kind: "bruiser", name: "Old Bailiff", line: "He has a list. You are on it." }, { kind: "possum", name: "Aunt Philomena", line: "Presumed dead since spring." }],
  [{ kind: "shaman", name: "The Rat Notary", line: "Everything in writing. Everything in threes." }, { kind: "bulldog", name: "Doorman Emeritus", line: "There is no door. He minds it anyway." }],
  [{ kind: "kettle", name: "The Overdue Boiler", line: "Last serviced: never." }, { kind: "officer", name: "Inspector Sump", line: "He came about the noise. In 1931." }],
  [{ kind: "guest", name: "Room Service", line: "Somebody ordered towels. Somebody always did." }, { kind: "gator", name: "The Swimming Teacher", line: "Everybody passes. Nobody comes back for lessons." }],
  [{ kind: "conductor", name: "The Fare Dodger", line: "Ninety years without a ticket. Do not spoil it." }, { kind: "k9", name: "Lost Property Dog", line: "He was handed in. He has not got over it." }],
];

export class Nooks {
  sides: Side[] = [];
  shelves: Shelf[] = [];
  lockers: Locker[] = []; keys = 0;
  pays: Pay[] = [];
  pump: { x: number; y: number; pulls: number; hold: number; burst: boolean; jolt: number } | null = null;
  /** The side room the player stands in. */
  inside: Side | null = null;
  /** A fight inside a side room: its doors are shut until it is over. */
  brawl: { side: Side; foes: Enemy[] } | null = null;
  guest: Guest | null = null;
  /** The big clock on the floor: `a` the hour it shows (0..12, up is 0), `t` seconds to the next tick. */
  clock: { x: number; y: number; hour: number; t: number; rx: number; ry: number } | null = null;
  tide: { t: number; up: number; wet: number } | null = null; // up: 0 dry .. 1 high water
  bells: { x: number; y: number; cd: number; swing: number }[] = [];
  steps: { order: number[]; at: number; t: number; wrong: number; bad: number; done: boolean; on: number } | null = null;
  /** Offered under a boss hall when the fight was clean. */
  deal = 0;
  private dice: Rng;

  constructor(private run: Run, private dive: Dive) { this.dice = new Rng((run.seed ^ 0x6e0055) >>> 0); }
  private get finds() { return this.dive.finds; }
  private price(n: number) { return Math.round(n * (1 + this.dive.floor * 0.5)); }

  // ---------------------------------------------------------------- the floor as a whole
  lay() {
    this.sides = (this.run.map.dive!.nooks ?? []).map((n) => ({ ...n, open: false, k: 0, seen: false, done: false }));
    this.shelves = []; this.lockers = []; this.pays = []; this.pump = null; this.inside = null; this.brawl = null; this.deal = 0; this.quiet();
    for (const s of this.sides) for (const d of s.doors) if (s.kind !== "hollow") this.wall(d, true);
  }
  private wall(d: NookDoor, shut: boolean) { this.run.col.setTiles(d.gx, d.gy, 1, 3, shut ? 1 : 0); this.run.flow.setTiles(d.gx, d.gy, 1, 3, !shut); }
  private door(s: Side, open: boolean) { if (s.open === open) return; s.open = open; for (const d of s.doors) this.wall(d, !open || d.room !== this.dive.cur.id); } // never the one to the room not taken
  /** The doors of this room's side rooms go up with the others. */
  openFor(room: number) { for (const s of this.sides) if (s.doors.some((d) => d.room === room) && (s.kind !== "hollow" || s.way?.room === room)) this.door(s, true); }
  shutAll() { for (const s of this.sides) this.door(s, false); this.inside = null; this.quiet(); }
  private quiet() { this.guest = null; this.clock = null; this.tide = null; this.bells = []; this.steps = null; }

  // ---------------------------------------------------------------- odd rooms
  begin(r: Room) {
    this.quiet(); const c = r.spots?.[0];
    if (r.kind === "clock" && c) this.clock = { x: c.x, y: c.y, hour: 0, t: 2.4, rx: Math.min(168, r.w * 8 - 34), ry: Math.min(112, r.h * 8 - 30) };
    if (r.kind === "tide") this.tide = { t: 4.5, up: 0, wet: 0 };
    if (r.kind === "bells") this.bells = r.spots!.map((q) => ({ ...q, cd: 0, swing: 0 }));
    if (r.kind === "steps") this.steps = { order: this.dice.shuffle([0, 1, 2, 3, 4]), at: 0, t: 0, wrong: 0, bad: 0, done: false, on: -1 };
    if (r.kind === "lodger") {
      const run = this.run, q = this.dice.pick(LODGERS[this.dive.floor % 5]), p = this.dive.spot(120), e = run.addEnemy(q.kind, p.x, p.y, { elite: true, shield: run.wave > 1 ? run.affinity[0] : null });
      // Eight times a plain one already; the lodger has been down here longer.
      const k = Math.max(1.6, Math.min(5, 210 / e.def.hp)); e.max *= k; e.hp = e.max; if (e.shield) { e.shield.hp = e.shield.max = e.max * 0.25; } e.r *= 1.12;
      this.guest = { e, name: q.name, line: q.line, t: 4, act: 0 }; run.onEvent("lodger", q.name, q.line);
    }
  }
  end(r: Room) {
    const run = this.run, x = (r.x + r.w / 2) * TILE, y = (r.y + r.h / 2) * TILE;
    this.clock = null; this.tide = null; this.bells = [];
    if (this.guest) { this.guest = null; this.offer(x, y - 6, 0); run.onEvent("toast", "HE LEFT SOMETHING BEHIND"); }
    if (r.kind === "boss") this.undertow(r);
    // Now and then a tin floats up with the rest.
    else if (this.dice.chance(0.24)) { const p = this.free(x + this.dice.range(-90, 90), y + this.dice.range(-40, 50)); this.put("tin", "", p.x, p.y); }
  }
  private free(x: number, y: number) { const run = this.run; for (let i = 0; i < 24; i++) { const a = i * 2.4, R = i * 9, q = { x: x + Math.cos(a) * R, y: y + Math.sin(a) * R * 0.7 }; if (!run.col.circleBlocked(q.x, q.y, 16) && !this.shelves.some((s) => !s.gone && Math.hypot(s.x - q.x, s.y - q.y) < 44)) return q; } return { x, y }; }

  // ---------------------------------------------------------------- pedestals
  put(ware: Ware, id: string, x: number, y: number, o: Partial<Shelf> = {}) {
    if (ware === "tin") o.band ??= this.dice.int(BANDS.length);
    if (ware === "gadget") o.charge ??= GADGET[id as GadgetId].rooms;
    const s: Shelf = { ware, id, band: 0, charge: 0, x: Math.round(x), y: Math.round(y), cost: 0, blood: 0, set: 0, hold: 0, gone: false, wait: true, t: 0, ...o };
    this.shelves.push(s); return s;
  }
  /** One find, or a chest once there is nothing left to find. */
  offer(x: number, y: number, set: number, o: Partial<Shelf> = {}, deep = false) { const id = this.finds.draw(deep) ?? this.finds.draw(); return id ? this.put("find", id, x, y, { set, ...o }) : this.put("chest", "", x, y, { set, ...o }); }
  private canPay(s: Shelf) { const run = this.run; return run.caps >= s.cost && (!s.blood || run.stats.maxHp > s.blood + 25) && !(s.ware === "stitch" && run.hp >= run.stats.maxHp); }
  label(s: Shelf) { return s.ware === "find" ? FIND[s.id as FindId].name : s.ware === "gadget" ? GADGET[s.id as GadgetId].name : s.ware === "tin" ? (this.finds.known.has(s.band) ? TIN[this.finds.tins[s.band]].name : `Tin, ${BANDS[s.band][0].toLowerCase()} band`) : s.ware === "stitch" ? "Stitches" : "A sealed chest"; }
  what(s: Shelf) { return s.ware === "find" ? FIND[s.id as FindId].does : s.ware === "gadget" ? GADGET[s.id as GadgetId].does : s.ware === "tin" ? (this.finds.known.has(s.band) ? TIN[this.finds.tins[s.band]].does : "No label. One way to find out") : s.ware === "stitch" ? "A third of your health" : "Gear, whoever it belonged to"; }
  private browse(dt: number) {
    const run = this.run;
    for (const s of this.shelves) {
      if (s.gone) continue; s.t += dt;
      const on = Math.hypot(run.px - s.x, (run.py - s.y) * 1.3) < 18 && run.dashT <= 0;
      if (!on) { s.wait = false; s.hold = Math.max(0, s.hold - dt * 3); continue; }
      if (s.wait && s.t > 0.9 && s.ware === "find" && !s.cost && !s.blood && !s.set) s.wait = false; // a gift that came up right under your feet
      if (s.wait && s.t > 0.2 || !this.canPay(s)) { s.hold = 0; continue; }
      s.hold += dt; if (s.hold >= TAKE) { this.sell(s); return; }
    }
  }
  private sell(s: Shelf) {
    const run = this.run, f = this.finds; s.hold = 0;
    if (s.cost) { run.caps -= s.cost; run.sound?.play("coin"); }
    if (s.blood) { run.bless.hp -= s.blood; run.recompute(); run.sound?.play("inhale"); run.shake = Math.max(run.shake, 0.6); run.burst(run.px, run.py - 14, "#b03a5a", 16, 90, "spark"); }
    const paid = s.blood; s.gone = true;
    if (s.ware === "find") f.take(s.id as FindId);
    if (s.ware === "gadget") { const old = f.hold(s.id as GadgetId, s.charge); if (old) this.put("gadget", old.id, s.x, s.y, { charge: old.charge }); }
    if (s.ware === "tin") f.eat(s.band);
    if (s.ware === "stitch") { run.heal(run.stats.maxHp / 3); run.sound?.play("scribble"); run.onEvent("toast", "THREE STITCHES. DO NOT PULL"); }
    if (s.ware === "chest") { run.drop("chest", s.x, s.y + 14, 0); const p = run.pickups[run.pickups.length - 1]; p.rarity = run.wave >= 8 ? "epic" : "rare"; p.pulled = true; }
    if (s.set) for (const o of this.shelves) if (o !== s && o.set === s.set && !o.gone) { o.gone = true; run.burst(o.x, o.y - 14, "#8ad8ff", 12, 60, "spark"); run.particles.push({ x: o.x, y: o.y - 12, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#5ab8e8", size: 40, kind: "ring" }); run.sound?.play("glug"); }
    // The undertow does not mind selling twice. It only gets dearer.
    if (paid) { this.deal++; for (const o of this.shelves) if (!o.gone && o.blood) o.blood = Math.round(o.blood * 1.5); }
  }
  /** Form 27-B: everything on offer nearby becomes something else of its kind. */
  exchange() {
    const run = this.run, near = this.shelves.filter((s) => !s.gone && s.ware !== "stitch" && s.ware !== "chest" && Math.hypot(s.x - run.px, s.y - run.py) < 190); if (!near.length) return false;
    for (const s of near) {
      if (s.ware === "find") s.id = this.finds.draw(!!FIND[s.id as FindId].deep) ?? this.finds.draw() ?? s.id;
      if (s.ware === "gadget") { s.id = this.finds.drawGadget([s.id as GadgetId]); s.charge = GADGET[s.id as GadgetId].rooms; }
      if (s.ware === "tin") s.band = (s.band + 1 + this.dice.int(BANDS.length - 1)) % BANDS.length;
      s.t = 0; s.hold = 0; run.burst(s.x, s.y - 16, "#ffe8b0", 12, 60, "shard"); run.particles.push({ x: s.x, y: s.y - 16, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#ffe8b0", size: 36, kind: "flash" });
    }
    return true;
  }
  /** Under a boss hall, for whoever was hit twice at most: three things from further down, for a piece of you. */
  private undertow(r: Room) {
    const hits = this.finds.scratches, run = this.run; if (hits > 2) return;
    const cx = (r.x + r.w / 2) * TILE, y = (r.y + r.h * 0.42) * TILE, k = hits ? 1 : 0.5;
    for (let i = 0; i < 3; i++) this.offer(cx + (i - 1) * 112, y + (i === 1 ? 14 : 0), 0, { blood: Math.round((i === 1 ? 22 : 16) * k) }, i !== 2);
    run.later(1.2, () => { run.onEvent("undertow", hits ? "Clean enough" : "Not a scratch", hits); run.sound?.play("inhale"); });
  }

  // ---------------------------------------------------------------- side rooms
  private visit(s: Side) {
    const run = this.run; s.seen = true; run.sound?.play("page"); run.onEvent("nook", NOOK_NAME[s.kind], s);
    const cx = (s.x + s.w / 2) * TILE, y = (s.y + 5.6) * TILE, first = this.dive.floor === 0;
    if (s.kind === "find") {
      this.offer(cx - 44, y, 100 + s.id); this.offer(cx + 44, y, 100 + s.id);
      if (first) this.put("gadget", this.finds.drawGadget(), cx, y + 54); // everybody gets something to hold
    }
    if (s.kind === "shop") {
      const at = (i: number) => cx + (i - 2) * 54, yy = (s.y + 7.2) * TILE, low = this.dice.int(2);
      for (let i = 0; i < 2; i++) this.offer(at(i), yy, 0, { cost: this.price(i === low ? 22 : 34) });
      this.put("gadget", this.finds.drawGadget(), at(2), yy, { cost: this.price(16) }); this.put("tin", "", at(3), yy, { cost: this.price(5) }); this.put("stitch", "", at(4), yy, { cost: this.price(9) });
    }
    if (s.kind === "hollow") { this.offer(cx, y - 8, 0); for (let i = 0; i < 4; i++) run.drop("caps", cx + (i - 1.5) * 14, y + 22, 2 + this.dive.floor); run.pickups[run.pickups.length - 1].rarity = undefined; }
    if (s.kind === "lockers") {
      const hints = this.dice.shuffle(["glow", "hum", "drip", "knock", "still"] as Hint[]); this.keys = KEYS;
      this.lockers = hints.map((hint, i) => ({ hint, x: cx + (i - 2) * 46, y: (s.y + 4.2) * TILE, open: false, hold: 0 }));
    }
    if (s.kind === "toll") {
      const c = this.price(14); this.pays = ([["caps", c], ["blood", 0], ["fight", 0]] as [Pay["by"], number][]).map(([by, cost], i) => ({ by, cost, x: cx + (i - 1) * 62, y: (s.y + 7.4) * TILE, hold: 0 }));
    }
    if (s.kind === "pump") this.pump = { x: cx, y: (s.y + 6.4) * TILE, pulls: 0, hold: 0, burst: false, jolt: 0 };
  }
  get pumpCost() { return this.price(3); }
  private stand(x: number, y: number, r = 18) { return Math.hypot(this.run.px - x, (this.run.py - y) * 1.3) < r && this.run.dashT <= 0; }
  /** A dash or a blast against a wall that sounds hollow. */
  burst(x: number, y: number, r: number) {
    const run = this.run, cur = this.dive.cur.id;
    for (const s of this.sides) if (s.kind === "hollow" && !s.way) for (const d of s.doors) {
      if (d.room !== cur || Math.abs((d.gx + 0.5) * TILE - x) > r + 13 || Math.abs((d.gy + 1.5) * TILE - y) > r + 24) continue;
      s.way = d; this.dive.found++;
      const carve = (q: { x: number; y: number; w: number; h: number }, t: T) => { for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) run.map.tiles[idx(i, j)] = t; run.col.setTiles(q.x, q.y, q.w, q.h, 0); run.flow.setTiles(q.x, q.y, q.w, q.h, true); };
      carve({ x: s.x, y: s.y, w: s.w, h: s.h }, T.Chamber); carve(d.way, T.Tunnel); s.open = this.dive.state !== "fight"; if (!s.open) this.wall(d, true);
      run.shake = Math.max(run.shake, 0.7); run.sound?.play("slam"); run.sound?.play("splash"); run.sound?.play("found");
      for (let i = 0; i < 3; i++) { run.burst((d.gx + 0.5) * TILE, (d.gy + i) * TILE + 8, i % 2 ? "#5ab8e8" : "#5a4a48", 9, 90, "shard"); run.burst((d.gx + 0.5) * TILE, (d.gy + i) * TILE + 8, "#8a8090", 4, 40, "smoke"); }
      run.score += 800 * run.heat; run.onEvent("toast", "THE FOOTPRINTS GO ON"); return;
    }
  }
  step(dt: number) {
    const run = this.run;
    for (const s of this.sides) s.k += ((s.open ? 1 : 0) - s.k) * Math.min(1, dt * (s.open ? 6 : 14));
    const tx = run.px / TILE, ty = run.py / TILE; this.inside = null;
    for (const s of this.sides) if (tx > s.x - 0.2 && tx < s.x + s.w + 0.2 && ty > s.y && ty < s.y + s.h + 0.2) { this.inside = s; if (!s.seen) this.visit(s); }
    if (this.brawl) { this.fightOn(dt); return; }
    if (this.dive.state === "fight") { this.odd(dt); return; }
    if (this.steps && !this.steps.done) this.stepping(dt);
    this.browse(dt);
    const s = this.inside; if (!s) return;
    if (s.kind === "lockers") for (const l of this.lockers) {
      if (l.open || this.keys <= 0) { l.hold = 0; continue; }
      l.hold = this.stand(l.x, l.y + 14, 19) ? l.hold + dt : Math.max(0, l.hold - dt * 3); if (l.hold >= TAKE) { this.unlock(l, s); break; }
    }
    if (s.kind === "toll" && !s.done) for (const p of this.pays) {
      const ok = p.by === "caps" ? run.caps >= p.cost : true; p.hold = ok && this.stand(p.x, p.y) ? p.hold + dt : Math.max(0, p.hold - dt * 3);
      if (p.hold < TAKE) continue; s.done = true; this.pays = []; run.sound?.play("clink"); run.sound?.play("rattle");
      if (p.by === "caps") run.caps -= p.cost; if (p.by === "blood") { run.hp = Math.max(1, run.hp - run.hp * 0.35); run.burst(run.px, run.py - 14, "#e84a5a", 18, 90, "spark"); run.shake = 0.6; }
      if (p.by === "fight") { this.start(s, this.crew(3)); run.onEvent("toast", "THEY WORK HERE"); } else this.pass(s);
      break;
    }
    const q = this.pump;
    if (s.kind === "pump" && q && !q.burst) {
      q.jolt = Math.max(0, q.jolt - dt * 3); q.hold = run.caps >= this.pumpCost && this.stand(q.x, q.y + 16, 20) ? q.hold + dt : 0;
      if (q.hold >= PUMP_HOLD) { q.hold = -0.35; this.pull(q, s); }
    }
  }
  /** Behind the turnstile: a chest, and something for the other hand. */
  private pass(s: Side) { const x = (s.x + s.w / 2) * TILE, y = (s.y + 4.6) * TILE; this.put("chest", "", x - 34, y); this.put(this.dice.chance(0.5) ? "gadget" : "tin", this.finds.drawGadget(), x + 34, y); this.run.sound?.play("chest"); }
  private unlock(l: Locker, s: Side) {
    const run = this.run; l.open = true; l.hold = 0; this.keys--; run.sound?.play("key"); run.sound?.play("thunk"); const x = l.x, y = l.y + 34;
    if (l.hint === "glow") this.offer(x, y, 0);
    if (l.hint === "hum") this.put("gadget", this.finds.drawGadget(), x, y);
    if (l.hint === "drip") { run.heal(run.stats.maxHp * 0.25); this.put("tin", "", x, y); run.onEvent("toast", "COLD, CLEAN AND FREE"); }
    if (l.hint === "still") { for (let i = 0; i < 6; i++) { run.drop("caps", x, y - 14, 1 + this.dive.floor); } run.onEvent("toast", "SOMEBODY'S HOLIDAY MONEY"); }
    if (l.hint === "knock") { run.onEvent("toast", "IT WAS NOT THE PIPES"); this.start(s, [["mimic", x, y], ...this.crew(1 + Math.min(2, this.dive.floor))]); }
  }
  private pull(q: NonNullable<Nooks["pump"]>, s: Side) {
    const run = this.run; run.caps -= this.pumpCost; q.pulls++; q.jolt = 1; run.sound?.play("glug"); run.shake = Math.max(run.shake, 0.15 + q.pulls * 0.05);
    const x = q.x, y = q.y + 34, caps = (n: number) => { for (let i = 0; i < n; i++) run.drop("caps", x + this.dice.range(-26, 26), y + this.dice.range(-4, 14), 2 + this.dive.floor); };
    // The gauge is honest: at the last mark it always gives up what it has.
    if (q.pulls >= PUMP_MAX) { q.burst = true; s.done = true; run.explodeFx(x, q.y - 16, 40, "frost"); run.sound?.play("splash"); const p = this.free(x, y); this.offer(p.x, p.y, 0); caps(3); run.onEvent("toast", "THAT WAS ALL OF IT"); return; }
    const roll = this.dice.weighted<string>([["nothing", 26], ["caps", 27], ["heal", 15], ["tin", 12], ["rats", 11], ["gadget", 4], ["find", 5]]);
    if (roll === "nothing") run.onEvent("nouse", "IT SWALLOWS");
    if (roll === "caps") caps(3 + this.dice.int(3));
    if (roll === "heal") { run.drop("heal", x - 14, y, 20); run.drop("heal", x + 14, y, 20); }
    if (roll === "rats") { run.onEvent("nouse", "SOMETHING WAS LIVING IN THERE"); this.start(s, Array.from({ length: 4 + this.dive.floor }, (_, i) => ["rat", x + (i - 2) * 14, y + 10] as [EnemyKind, number, number])); }
    if (roll === "tin" || roll === "gadget" || roll === "find") { const p = this.free(x + (q.pulls % 2 ? -46 : 46), y + 8); if (roll === "find") this.offer(p.x, p.y, 0); else this.put(roll, roll === "gadget" ? this.finds.drawGadget() : "", p.x, p.y); run.sound?.play("pop"); }
  }
  private crew(n: number): [EnemyKind, number, number][] { const s = this.inside!; return Array.from({ length: n }, (_, i) => [this.dive.anyone(), (s.x + 2.5 + ((i * 5 + 1) % (s.w - 4))) * TILE, (s.y + 3 + (i % 2) * 4) * TILE] as [EnemyKind, number, number]); }
  private start(s: Side, list: [EnemyKind, number, number][]) {
    const run = this.run, foes: Enemy[] = [];
    for (const [kind, x, y] of list) { const p = this.free(x, y), e = run.addEnemy(kind, p.x, p.y, { elite: s.kind === "toll" }); if (kind === "mimic") e.state = 2; foes.push(e); }
    this.brawl = { side: s, foes }; this.door(s, false); run.sound?.play("slam"); run.shake = Math.max(run.shake, 0.6);
  }
  private fightOn(dt: number) {
    const b = this.brawl!, run = this.run, s = b.side, x0 = (s.x + 0.7) * TILE, x1 = (s.x + s.w - 0.7) * TILE, y0 = (s.y + 1) * TILE, y1 = (s.y + s.h - 0.4) * TILE; void dt;
    let left = 0; for (const e of run.enemies) if (!e.dead) { left++; e.x = Math.max(x0, Math.min(x1, e.x)); e.y = Math.max(y0, Math.min(y1, e.y)); }
    if (left) return;
    this.brawl = null; this.door(s, true); run.sound?.play("chest"); for (const q of run.pickups) q.pulled = true;
    if (s.kind === "toll") this.pass(s);
  }

  // ---------------------------------------------------------------- what the odd rooms do
  private hurt(src: string, at: { x: number; y: number }, part = 0.1) { const run = this.run; if (run.dashT > 0) return; const was = run.src; run.src = src; run.hurtPlayer((run.stats.maxHp * part) / (1 + run.wave * 0.035), at); run.src = was; }
  private odd(dt: number) {
    const run = this.run, S = run.waveScale();
    if (this.clock) {
      const c = this.clock, was = c.t; c.t -= dt;
      if (c.t <= 0 && was > 0) run.sound?.play("tock");
      if (c.t <= -SWEEP) { c.t += TICK + SWEEP; c.hour = (c.hour + 1) % 12; if (c.hour === 0) { run.sound?.play("gong"); run.ring(c.x, c.y, 230, 330, 20 * S, null, "#ffd88a", { knock: 200, width: 12, stun: 1.1, src: "hand" }); } }
      else if (c.t <= 0) {
        // The long hand swings from this hour to the next: whoever stands in the slice goes with it.
        const a0 = (c.hour / 12) * Math.PI * 2, a1 = a0 + Math.PI / 6, inSlice = (x: number, y: number) => { const dx = (x - c.x) / c.rx, dy = (y - c.y) / c.ry, d = Math.hypot(dx, dy); if (d < 0.16 || d > HAND) return false; let a = Math.atan2(dx, -dy); if (a < 0) a += Math.PI * 2; return a >= a0 - 0.05 && a <= a1 + 0.05; };
        const mid = (a0 + a1) / 2, tx = Math.cos(mid), ty = Math.sin(mid);
        if (was > 0) { run.src = "longhand"; for (const e of run.enemies) if (!e.dead && e.spawn <= 0 && !e.def.structure && !e.def.flying && inSlice(e.x, e.y)) { const k = 330 / Math.sqrt(e.def.mass); e.vx += tx * k; e.vy += ty * k; run.dealDamage(e, 24 * S, null, { noCrit: true, stun: 0.4 }); } run.src = ""; }
        if (inSlice(run.px, run.py)) this.hurt("longhand", { x: run.px - tx * 20, y: run.py - ty * 20 });
      }
    }
    if (this.tide) {
      const w = this.tide, was = w.t; w.t -= dt;
      if (was > TIDE_WARN && w.t <= TIDE_WARN) { run.sound?.play("glug"); run.onEvent("tide", "GET ON A STONE"); }
      if (was > 0 && w.t <= 0) { run.sound?.play("splash"); run.shake = Math.max(run.shake, 0.4); w.wet = 0; }
      w.up += ((w.t <= 0 ? 1 : 0) - w.up) * Math.min(1, dt * 5);
      if (w.t <= 0) {
        const dry = (x: number, y: number) => this.dive.cur.spots!.some((q) => ((x - q.x) / ISLE_X) ** 2 + ((y - q.y) / ISLE_Y) ** 2 < 1), beat = Math.floor((w.t + dt) / 0.4) !== Math.floor(w.t / 0.4);
        run.src = "tide"; for (const e of run.enemies) if (!e.dead && e.spawn <= 0 && !e.def.flying && !e.def.structure && !e.def.phasing && !dry(e.x, e.y)) { e.slow = Math.max(e.slow, 0.55); e.slowT = Math.max(e.slowT, 0.3); if (beat) run.dealDamage(e, 5 * S, null, { noCrit: true, quiet: true }); } run.src = "";
        if (!dry(run.px, run.py) && run.dashT <= 0) { if (!this.finds.has("cork")) run.root = Math.max(run.root, 0.02); w.wet += dt; if (w.wet > 0.75) { w.wet = -0.75; this.hurt("tide", { x: run.px, y: run.py + 10 }, 0.08); } } else w.wet = Math.max(0, w.wet - dt);
        if (w.t <= -TIDE_HIGH) w.t = TIDE_DRY;
      }
    }
    for (const b of this.bells) {
      b.cd = Math.max(0, b.cd - dt); b.swing = Math.max(0, b.swing - dt * 0.6);
      if (b.cd > 0 || run.dashT <= 0 || Math.hypot(run.px - b.x, (run.py - b.y) * 1.2) > 24) continue;
      b.cd = BELL_CD; b.swing = 1; const all = this.bells.every((q) => q.cd > 0); run.sound?.play(all ? "toll" : "gong"); run.shake = Math.max(run.shake, all ? 1 : 0.4);
      if (all) { run.ring(run.px, run.py, 440, 560, 46 * S, null, "#ffe0a0", { knock: 220, width: 16, stun: 2.2, src: "bells", bossScale: 0.5 }); run.onEvent("toast", "ALL THREE · THE ROOM KNEELS"); for (const q of this.bells) q.cd = BELL_CD * 2; }
      else run.ring(b.x, b.y, 128, 340, 18 * S, null, "#8ad8ff", { knock: 170, width: 10, stun: 0.9, src: "bells" });
    }
    if (this.steps && !this.steps.done) this.stepping(dt);
    const g = this.guest;
    if (g && !g.e.dead && g.e.spawn <= 0 && (g.t -= dt) <= 0) {
      // The lodger has two habits: he stamps, and he sends for somebody.
      g.act++; g.t = 5.2; const e = g.e, x = e.x, y = e.y;
      if (g.act % 2) { run.telegraphs.push({ x, y, r: 74, t: 0, max: 0.95, color: "#ff6a5a", src: e.kind, onDone: () => { if (e.dead) return; run.explodeFx(x, y, 60, null, true); if (Math.hypot(run.px - x, (run.py - y) * 1.2) < 78) this.hurt(e.kind, { x, y }, 0.14); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; run.shots.push({ kind: "spit", x, y: y - 10, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, r: 4, damage: 9, el: null, life: 2.4, pierce: 0, hit: new Set(), hostile: true, t: 0, src: e.kind }); } } }); }
      else for (let i = 0; i < 2 + Math.floor(run.wave / 4); i++) { const p = this.dive.spot(90); run.addEnemy(this.dive.anyone(), p.x, p.y); }
    }
  }
  /** The puddle shows five stones in the order somebody once crossed it. Same order, same place: it lets go of what it has. */
  private stepping(dt: number) {
    const run = this.run, p = this.steps!, spots = this.dive.cur.spots!; if (this.dive.cur.kind !== "steps") return;
    p.t += dt; p.bad = Math.max(0, p.bad - dt);
    let on = -1; for (let i = 0; i < 5; i++) if (Math.hypot(run.px - spots[i].x, (run.py - spots[i].y) * 1.3) < STEP_R) on = i;
    if (on === p.on) return; p.on = on; if (on < 0 || p.bad > 0 || p.order.slice(0, p.at).includes(on) || run.dashT > 0) return;
    if (p.order[p.at] === on) {
      p.at++; run.sound?.play(`note:${p.at + 1}`); run.particles.push({ x: spots[on].x, y: spots[on].y, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#8af4ff", size: 44, kind: "ring" });
      if (p.at < 5) return;
      p.done = true; run.sound?.play("found"); run.sound?.play("splash"); run.shake = Math.max(run.shake, 0.5); const x = (spots[0].x + spots[1].x + spots[2].x + spots[3].x + spots[4].x) / 5, y = spots.reduce((a, q) => a + q.y, 0) / 5;
      run.onEvent("toast", "THE PUDDLE REMEMBERS YOU, TOO"); const pay = this.dice.weighted<Ware>([["find", 45], ["gadget", 20], ["chest", 35]]);
      if (pay === "find") this.offer(x, y, 0); else this.put(pay, pay === "gadget" ? this.finds.drawGadget() : "", x, y);
    } else {
      p.at = 0; p.t = 0; p.bad = 0.8; p.wrong++; run.sound?.play("splat"); run.onEvent("nouse", "NOT IN THAT ORDER");
      if (this.dive.state === "fight") for (let i = 0; i < Math.min(4, 1 + p.wrong); i++) { const q = this.dive.spot(70); run.addEnemy("rat", q.x, q.y); }
      else if (p.wrong > 2) { p.done = true; run.onEvent("nouse", "IT HAS FORGOTTEN"); }
    }
  }
}
