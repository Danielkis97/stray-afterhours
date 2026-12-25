// What a Waker carries out of the water, and what it does (data/finds). Hangs on the dive and runs inside Run.step:
// it watches hits, kills, dashes and wounds of whoever plays, so every find works for all twelve and every skill.
// Dice of its own, nothing from the profile: a replay and a resumed night find the same things again.
import { BANDS, FIND, FINDS, GADGET, GADGETS, PAIRS, TIN, TINS, VERSES, type FindId, type GadgetId, type Pair, type TinId } from "../data/finds";
import { ENEMIES, type Element } from "../data/content";
import { TILE } from "../world/map";
import { Rng } from "../core/rng";
import type { Run } from "./run";
import type { Dive } from "./dive";
import type { Enemy, Shot } from "./types";

type Hit = Parameters<Run["dealDamage"]>[3];
export type Mote = { kind: "light" | "marble" | "wish" | "drop" | "moth" | "note" | "shell" | "spit" | "arc"; x: number; y: number; vx: number; vy: number; t: number; life: number; dmg: number; el: Element | null; hit: Set<number>; hops: number; seek: number; r: number };
export type Puddle = { x: number; y: number; t: number; r: number };
export const PUDDLE_LIFE = 2.8, CHALK_R = 62, SNOW_R = 92, WATCH_CD = 14, FERRY_HP = 0.35, NET_R = 175;
/** A find weighs less on a Tollkeeper: the way down stays a way down. */
const BOSS = 0.35;
/** Shots that simply fly: the only ones a find may bend, bounce or double. */
const PLAIN = new Set<Shot["kind"]>(["bolt", "shard", "knife", "seed", "wave", "coin", "bullet", "feather", "junk"]);
const plain = (s: Shot) => !s.hostile && PLAIN.has(s.kind) && s.flight === undefined && !s.tick && !s.land && !s.inert && !s.returning && !s.wmode;
/** What the floor itself does to people; the cork vest shrugs it off. */
const FLOOR_HAZARD = new Set(["flood", "train", "vent", "plug", "tide", "longhand"]);
/** Not the player's own work: these never set off a find. */
const OWN = new Set(["finds", "gadget", "burn", "poison", "brazier", "burrow", "vent", "plug", "flood", "train", "tide", "longhand", "bells", "bomb"]);

export class Finds {
  /** Everything carried, in the order it was found. */
  owned: FindId[] = [];
  pairs: Pair[] = [];
  gadget: GadgetId | null = null;
  charge = 0; // rooms since the last use, up to the gadget's own number
  /** Finds that already lay somewhere this dive: nothing is offered twice while there is something new. */
  shown = new Set<FindId>();
  tins: TinId[]; // what each band holds this time
  known = new Set<number>(); // bands already eaten
  eaten: TinId[] = [];
  /** The thing held up for everyone to see, just taken. For the picture; nobody can be hurt meanwhile. */
  held: { kind: "find" | "gadget"; id: string; t: number } | null = null;

  readonly dice: Rng;
  motes: Mote[] = [];
  puddles: Puddle[] = [];
  last: Enemy | null = null; private lastT = -9; private beat = 0; private beatT = -9;
  /** Seconds the player has stood still. */
  still = 0;
  heat = 0; // hot-water bottle, 0..1
  snowT = 0; stopT = 0; watchCd = 0; umbrellaCd = 0; wind = 0; loud = 0; stock = 0;
  scratches = 0; // hits taken in this room
  shells = 0; sunk = 0; caught = 0;
  verse = -1;
  love = 0; ferried = -1;
  peppers = 0; // rooms of burning hits left, the current one included
  circle: { x: number; y: number; t: number } | null = null; private circleCd = 3;
  tied: Enemy[] = []; private tieT = 0;
  diver = { x: 0, y: 0, face: 1, bite: 0, walk: false }; boat = { a: 0, x: 0, y: 0 }; fish = { x: 0, y: 0, face: 1, t: 0 };
  trail: { x: number; y: number; face: number; moving: boolean }[] = []; private shadeT = 0;
  crab: { x: number; y: number; t: number; a: number } | null = null;
  net: { x: number; y: number; t: number } | null = null;
  /** The folding door, where one went in and where one came out. For the picture. */
  gate: { x: number; y: number; t: number }[] = [];
  chimes = 0; // kills towards the hour (The Bell's Tongue)
  private eelT = 0; private bellT = 0; private burstT = 0; private wishT = 0; private bucketT = 0; private pail = 0; private boil = 0; private caps = 0; private moved = 0;
  private busy = 0; private debt = 0; private dashing = false; private dirty = false; private kills = 0; private rang = new Map<number, number>(); private met = new Set<number>(); private ram = new Map<number, number>();
  private shots = new WeakSet<Shot>(); private bounces = new WeakMap<Shot, number>(); private wounds: { t: number; d: number }[] = [];

  constructor(private run: Run, private dive: Dive) {
    this.dice = new Rng((run.seed ^ 0x10576f) >>> 0);
    this.tins = this.dice.shuffle(TINS.map((q) => q.id));
    this.diver.x = this.fish.x = run.px; this.diver.y = this.fish.y = run.py; this.caps = run.caps;
  }
  has(id: FindId) { return this.owned.includes(id); }
  knows(id: string) { return this.pairs.some((p) => p.id === id); }
  get S() { return this.run.waveScale(); }
  get rooted() { return this.has("anchor") && this.still > 0.5; }
  get ready() { return !!this.gadget && this.charge >= GADGET[this.gadget].rooms; }

  // ---------------------------------------------------------------- finding
  /** One the player has not seen this dive; half of a pair turns up a little more often once the other half is carried. */
  draw(deep = false): FindId | null {
    const free = FINDS.filter((q) => !!q.deep === deep && !this.has(q.id)), fresh = free.filter((q) => !this.shown.has(q.id)), pool = fresh.length ? fresh : free;
    if (!pool.length) return null;
    const id = this.dice.weighted(pool.map((q) => [q.id, PAIRS.some((p) => p.of.includes(q.id) && this.has(p.of[p.of[0] === q.id ? 1 : 0])) ? 1.9 : 1] as [FindId, number]));
    this.shown.add(id); return id;
  }
  drawGadget(not: (GadgetId | null)[] = []): GadgetId { return this.dice.pick(GADGETS.filter((q) => q.id !== this.gadget && !not.includes(q.id))).id; }
  take(id: FindId) {
    if (this.has(id)) return;
    const run = this.run; this.owned.push(id); this.shown.add(id);
    this.held = { kind: "find", id, t: 1.15 }; run.iframes = Math.max(run.iframes, 1.3);
    run.recompute(); run.sound?.play("found"); this.shine(FIND[id].color);
    run.onEvent("find", FIND[id].name, id);
    for (const p of PAIRS) if (!this.pairs.includes(p) && p.of.every((q) => this.has(q))) { this.pairs.push(p); run.score += 400 * run.heat; run.later(1.5, () => run.onEvent("pair", p.name, p)); }
    if (id === "umbrella") this.umbrellaCd = 0;
    if (id === "barnacles") this.shells = Math.max(this.shells, 1);
    run.recompute();
  }
  /** Takes the gadget; gives back the one that was in the hand. New ones come wound up. */
  hold(id: GadgetId, charge = GADGET[id].rooms) {
    const old = this.gadget ? { id: this.gadget, charge: this.charge } : null, run = this.run;
    this.gadget = id; this.charge = Math.min(GADGET[id].rooms, charge);
    this.held = { kind: "gadget", id, t: 1.15 }; run.iframes = Math.max(run.iframes, 1.3); run.sound?.play("found"); this.shine(GADGET[id].color);
    run.onEvent("gadget", GADGET[id].name, id);
    return old;
  }
  private shine(color: string) {
    const run = this.run;
    run.particles.push({ x: run.px, y: run.py - 6, vx: 0, vy: 0, life: 0.6, max: 0.6, color, size: 120, kind: "ring" }, { x: run.px, y: run.py - 50, vx: 0, vy: 0, life: 0.3, max: 0.3, color, size: 30, kind: "flash" });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; run.particles.push({ x: run.px + Math.cos(a) * 16, y: run.py - 50 + Math.sin(a) * 12, vx: Math.cos(a) * 36, vy: Math.sin(a) * 30 - 10, life: 0.7, max: 0.7, color: i % 2 ? "#ffffff" : color, size: 1, kind: "glow" }); }
  }
  lose(id: FindId) { this.owned = this.owned.filter((q) => q !== id); this.pairs = this.pairs.filter((p) => !p.of.includes(id)); if (id === "cog") this.wind = 0; if (id === "barnacles") this.shells = 0; this.run.recompute(); } // what it had wound up goes with it
  eat(band: number) {
    const run = this.run, id = this.tins[band], what = TIN[id];
    this.known.add(band); this.eaten.push(id); run.sound?.play(what.good ? "sip" : "splat"); this.shine(BANDS[band][1]);
    if (id === "peaches") run.heal(run.stats.maxHp / 3);
    if (id === "soup") { run.rerolls++; if (this.gadget) this.charge = GADGET[this.gadget].rooms; }
    if (id === "peppers") this.peppers = this.dive.state === "fight" ? 1 : 2;
    if (id === "pudding") run.hp = Math.max(1, run.hp - run.stats.maxHp / 8);
    if (id === "expired") { run.hp = Math.max(1, run.hp - run.stats.maxHp / 6); for (let i = 0; i < 5; i++) { run.drop("caps", run.px, run.py - 10, 3 + this.dive.floor * 2); run.pickups[run.pickups.length - 1].pulled = true; } }
    run.recompute(); if (id === "polish") run.heal(12);
    run.onEvent("tin", what.name, { band, id });
  }
  private count(id: TinId) { let n = 0; for (const q of this.eaten) if (q === id) n++; return n; }

  // ---------------------------------------------------------------- hooks of the run
  /** Called at the end of Run.recompute, before the health is fitted to its new top. */
  stats(s: Run["stats"]) {
    if (this.has("glasses")) s.area += 0.12;
    if (this.has("coat")) s.armor += 2;
    if (this.has("crown")) { s.multi += 1; s.area += 0.1; }
    if (this.has("pearl")) s.damage *= 1.35;
    s.armor += this.shells; s.haste *= 1 - this.wind / 100;
    if (this.stopT > 0 && this.knows("overwound")) s.haste *= 0.5;
    if (this.verse >= 0 && this.has("verse")) { const v = this.verse; if (v === 0) s.damage *= 1.2; if (v === 1) s.speed *= 1.18; if (v === 2) s.area += 0.2; if (v === 3) s.haste *= 0.86; if (v === 4) s.armor += 4; if (v === 5) s.crit += 0.18; }
    s.damage *= 1 + 0.08 * this.count("courage"); s.speed *= 1 + 0.06 * this.count("sardines"); s.maxHp += 12 * this.count("polish");
    s.haste = Math.max(0.28, s.haste);
  }
  /** What a hit is worth right now, on top of the build. */
  might(e: Enemy) {
    let k = 1;
    if (this.rooted) k *= 1.3;
    if (this.snowT > 0 && e.slowT > 0 && this.near(e, SNOW_R)) k *= 1.2;
    if (this.circle && Math.hypot(this.run.px - this.circle.x, (this.run.py - this.circle.y) * 1.3) < CHALK_R) k *= 1.2;
    const w = this.rang.get(e.id); if (w !== undefined && this.run.time - w < 3) k *= 1.15;
    return e.def.boss ? 1 + (k - 1) * 0.5 : k;
  }
  private near(e: Enemy, r: number) { const dx = e.x - this.run.px, dy = (e.y - this.run.py) * 1.2; return dx * dx + dy * dy < r * r; }
  private deal(e: Enemy, base: number, el: Element | null = null, o: Hit = {}) {
    const run = this.run, was = run.src; run.src = "finds"; this.busy++;
    run.dealDamage(e, base * this.S * (e.def.boss ? BOSS : 1), el, { noCrit: true, ...o });
    this.busy--; run.src = was;
  }
  /** Damage already counted in the player's own numbers: thrown on as it is. */
  private pass(e: Enemy, dmg: number, o: Hit = {}) {
    const run = this.run, was = run.src; run.src = "finds"; this.busy++;
    run.dealDamage(e, dmg / run.stats.damage, null, { noCrit: true, ...o });
    this.busy--; run.src = was;
  }
  mote(kind: Mote["kind"], x: number, y: number, a: number, v: number, dmg: number, o: Partial<Mote> = {}) {
    if (this.motes.length > 90) this.motes.shift();
    this.motes.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 1.6, dmg, el: null, hit: new Set(), hops: 0, seek: 0, r: 4, ...o });
  }

  /** After every hit of the player's own. */
  hit(e: Enemy, dmg: number, crit: boolean) {
    const run = this.run;
    if (this.busy || OWN.has(run.src) || run.src in ENEMIES || !this.owned.length && !this.peppers) return;
    this.last = e; this.lastT = run.time;
    if (e.dead) { if (this.has("ledger") && e.hp < -1) this.settle(e, -e.hp); }
    else {
      if (this.has("tooth") && !e.def.boss && !e.def.structure && e.hp < e.max * (e.elite ? 0.06 : 0.1)) { e.hp = 0; run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#fff4e0", size: 12, kind: "star" }); run.kill(e); }
      if (this.peppers) this.light(e);
      if (this.has("spool") && this.tied.includes(e)) for (const o of this.tied) if (o !== e && !o.dead) this.pass(o, dmg * 0.33, { quiet: true });
    }
    // A stream of fire hits sixty times a second, a sword twice: only so many count.
    if (run.time - this.beatT < 0.07) return;
    this.beatT = run.time; const n = ++this.beat;
    if (this.has("eel") && this.eelT <= 0) this.discharge(e);
    if (this.has("wishes") && this.stock > 0 && this.wishT <= 0) { this.stock--; this.wishT = 0.12; const a = Math.atan2(e.y - e.r - run.py + 16, e.x - run.px), pin = this.knows("pinball"); this.mote("wish", run.px, run.py - 16, a, 300, pin ? 13 : 18, { hops: pin ? 4 : 0, r: 5, seek: 1 }); }
    if (this.has("matches") && n % 3 === 0) this.light(e);
    if (this.has("mirror") && n % 6 === 0) {
      const hands = this.knows("fourhands") ? 2 : 1, side = Math.sign(e.x - run.px) || 1;
      run.later(0.2, () => { for (let i = 0; i < hands; i++) { const t = e.dead ? run.nearest(e.x, e.y, 90, undefined, false) : e; if (!t) return;
        run.particles.push({ x: t.x + side * 10, y: t.y - t.r, vx: 0, vy: 0, life: 0.2, max: 0.2, color: i ? "#a8d86a" : "#d8e8ff", size: 20, kind: "slash", angle: side > 0 ? Math.PI : 0, arc: 2 }); this.pass(t, Math.min(dmg * 0.8, 60 * this.S), { knock: 60, kx: -side, ky: 0 }); } });
    }
    if (this.has("marbles") && n % 6 === 3) this.mote("marble", run.px, run.py - 6, this.dice.range(0, Math.PI * 2), 210, 9, { hops: 5, life: 3.4, r: 5 });
    if (this.has("glove") && n % 7 === 0) this.slap(e);
    if (this.has("musicbox")) {
      this.loud = n % 8;
      if (this.loud === 0) {
        this.pass(e, Math.min(dmg * 1.4, 45 * this.S * run.stats.damage), { knock: 160, kx: Math.sign(e.x - run.px), ky: -0.3 });
        this.mote("note", e.x, e.y - e.r, this.dice.range(0, Math.PI * 2), 120, 8, { seek: 5, hops: 1, life: 2, r: 6, hit: new Set([e.id]) });
        run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#ff9ac8", size: 34, kind: "ring" }); run.sound?.play(`note:${n % 5}`);
        if (this.knows("carillon")) this.toll(e.x, e.y);
      }
    }
    if (this.rooted && !e.def.boss && !e.def.structure) { const d = Math.hypot(e.x - run.px, e.y - run.py) || 1, k = 90 / Math.sqrt(e.def.mass); e.vx += ((e.x - run.px) / d) * k; e.vy += ((e.y - run.py) / d) * k; }
    void crit;
  }
  private settle(e: Enemy, left: number) {
    if (this.debt >= 3) return;
    const run = this.run, sum = Math.min(left * 0.8, 70 * this.S * run.stats.damage), joint = this.knows("joint") ? this.tied.filter((q) => q !== e && !q.dead) : [];
    const next = joint.length ? joint : [run.nearest(e.x, e.y, 120, new Set([e.id]), false)].filter((q): q is Enemy => !!q);
    this.debt++;
    for (const o of next) { run.beams.push({ pts: [{ x: e.x, y: e.y - e.r }, { x: o.x, y: o.y - o.r }], life: 0.16, max: 0.16, color: "#c89a6a", width: 2 }); this.pass(o, sum); if (o.dead && o.hp < -1) this.settle(o, -o.hp); }
    this.debt--;
  }
  private light(e: Enemy) {
    const run = this.run;
    if (this.knows("fogbank") && this.snowT > 0 && e.slowT > 0 && this.burstT <= 0) {
      this.burstT = 0.22; run.sound?.play("puff");
      for (let i = 0; i < 6; i++) run.particles.push({ x: e.x + (i - 2.5) * 7, y: e.y - 6, vx: (i - 2.5) * 14, vy: -26, life: 0.8, max: 0.8, color: i % 2 ? "#e8f8ff" : "#ffd8c0", size: 9, kind: "smoke" });
      run.eachEnemyNear(e.x, e.y, 60, (o) => { if (Math.hypot(o.x - e.x, o.y - e.y) < 44 + o.r) this.deal(o, 11, null, { knock: 90, kx: Math.sign(o.x - e.x), ky: 0 }); }); return;
    }
    e.burn = Math.max(e.burn, 2.6 * this.S * (e.def.boss ? 0.5 : 1)); e.burnT = Math.max(e.burnT, 3);
  }
  private slap(e: Enemy) {
    const run = this.run, dx = e.x - run.px, dy = e.y - run.py; let best: Enemy | null = null, bd = 105 * 105;
    run.eachEnemyNear(run.px, run.py, 110, (o) => { const ox = o.x - run.px, oy = o.y - run.py, d = ox * ox + oy * oy; if (ox * dx + oy * dy < 0 && d < bd && !o.def.structure) { bd = d; best = o; } });
    const t = best as Enemy | null; if (!t) return;
    const s = Math.sign(t.x - run.px) || 1; run.particles.push({ x: t.x, y: t.y - t.r, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#a8d86a", size: 16, kind: "star" }); run.sound?.play("slap");
    this.deal(t, 13, null, { stun: 0.45, knock: 240, kx: s, ky: -0.2 });
  }
  private discharge(e: Enemy) {
    const run = this.run; this.eelT = 1;
    const hit = new Set([e.id]); let from: Enemy = e;
    for (let i = 0; i < 3; i++) { const o = run.nearest(from.x, from.y, 105, hit, false); if (!o) break; hit.add(o.id); this.bolt(from.x, from.y - from.r, o.x, o.y - o.r); this.deal(o, 8, "volt", { stun: 0.1 }); from = o; }
    if (this.knows("livewater")) { let n = 0; for (const o of run.enemies) { if (o.dead || o.spawn > 0 || hit.has(o.id) || n >= 14 || !this.puddles.some((q) => Math.hypot(q.x - o.x, (q.y - o.y) * 1.3) < q.r + o.r)) continue; n++; this.deal(o, 8, "volt", { stun: 0.25 }); this.bolt(o.x, o.y + 2, o.x + 4, o.y - o.r * 2); } if (n) run.sound?.play("zap"); }
    if (hit.size > 1) run.sound?.play("zap");
  }
  private bolt(x0: number, y0: number, x1: number, y1: number) { this.run.beams.push({ pts: [{ x: x0, y: y0 }, { x: x1, y: y1 }], life: 0.14, max: 0.14, color: "#b8e85a", width: 2, jag: 6 }); }
  /** The cracked handbell. */
  private toll(x: number, y: number) {
    if (this.bellT > 0) return;
    this.bellT = 0.9; const run = this.run; run.sound?.play("gong");
    run.ring(x, y, 92, 380, 8 * this.S, null, "#e8b85a", { knock: 230, width: 8, stun: 0.55, src: "finds", bossScale: BOSS });
  }

  /** After every kill, whoever made it. */
  fell(e: Enemy) {
    const run = this.run; if (!this.owned.length || e.def.boss) return;
    this.tied = this.tied.filter((q) => q !== e); this.kills++;
    if (this.has("cog") && !e.def.structure) { this.wind = Math.min(24, this.wind + 2); this.dirty = true; }
    if (this.has("marsh") && this.kills % (this.knows("nightread") ? 2 : 4) === 0) this.mote("light", e.x, e.y - e.r, this.dice.range(0, Math.PI * 2), 60, 22, { seek: this.knows("nightread") ? 9 : 5, life: 4, el: null, r: 6 });
    if (this.has("matches") && e.burnT > 0 && this.burstT <= 0) { this.burstT = 0.1; run.explodeFx(e.x, e.y - 4, 26, "fire"); run.eachEnemyNear(e.x, e.y, 50, (o) => { if (o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 32 + o.r) this.deal(o, 14, "fire", { burn: 2.2 * this.S }); }); }
    if (this.has("letter") && this.love > 0 && !e.def.structure && !e.tier) {
      this.love--; const S = this.S;
      run.allies.push({ id: run.nextId++, kind: e.kind, x: e.x, y: e.y, r: e.def.radius, life: 14, max: 14, cd: 0.4, dmg: 9 * S, boom: false, target: null, retarget: 0, face: 1, t: 0, charm: true, src: "finds", el: null });
      for (let i = 0; i < 6; i++) run.particles.push({ x: e.x + (i - 2.5) * 5, y: e.y - e.r * 2, vx: (i - 2.5) * 6, vy: -24 - i * 3, life: 0.9, max: 0.9, color: i % 2 ? "#ff8a9a" : "#ffd0d8", size: 2, kind: "glow" });
      run.particles.push({ x: e.x, y: e.y - e.r * 2 - 8, vx: 0, vy: -20, life: 1.2, max: 1.2, color: "#ff8a9a", size: 1, kind: "text", text: "SMITTEN", big: true }); run.sound?.play("jingle");
    }
    if (this.has("tongue") && !e.def.structure && ++this.chimes >= 13) {
      this.chimes = 0; run.sound?.play("toll"); run.shake = Math.max(run.shake, 0.6);
      run.ring(run.px, run.py, 460, 620, 24 * this.S, null, "#d8904a", { knock: 90, width: 14, stun: 0.8, src: "finds", bossScale: BOSS });
      run.particles.push({ x: run.px, y: run.py - 60, vx: 0, vy: -14, life: 1.2, max: 1.2, color: "#ffd08a", size: 1, kind: "text", text: "THIRTEEN", big: true });
    }
  }

  /** Before a hit lands. True: it did not. */
  block(src?: { x: number; y: number }) {
    const run = this.run; if (!this.owned.length) return false;
    if (this.has("cork") && FLOOR_HAZARD.has(run.src)) return true;
    if (this.has("umbrella") && this.umbrellaCd <= 0) {
      const moths = this.knows("indoors"); this.umbrellaCd = moths ? 9 : 14; run.iframes = Math.max(run.iframes, 0.45);
      const a0 = src ? Math.atan2(src.y - run.py, src.x - run.px) : 0;
      for (let i = 0; i < 9; i++) this.mote("drop", run.px, run.py - 34, a0 + (i / 9) * Math.PI * 2, 230, 9, { life: 0.8, el: null, hops: 1 });
      if (moths) this.moths(8);
      run.particles.push({ x: run.px, y: run.py - 30, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#e85a6a", size: 56, kind: "ring" }); run.sound?.play("cork"); return true;
    }
    return false;
  }
  private moths(n: number) { for (let i = 0; i < n; i++) this.mote("moth", this.run.px, this.run.py - 18, (i / n) * Math.PI * 2 + 0.3, 130, 8, { seek: 6, life: 3.4 }); }
  /** After a hit has landed. */
  hurt(d: number) {
    const run = this.run; this.scratches++;
    this.wounds.push({ t: run.time, d }); if (this.wounds.length > 40) this.wounds.shift();
    if (!this.owned.length) return;
    if (this.has("pearl") && run.hp > 0) run.hp = Math.max(1, run.hp - Math.round(d * 0.25));
    if (this.has("coat")) this.moths(7);
    if (this.has("cork")) { run.ring(run.px, run.py, 100, 420, 5 * this.S, null, "#d8a878", { knock: 330, width: 8, src: "finds", bossScale: BOSS }); run.sound?.play("cork"); }
    if (this.has("barnacles") && this.shells > 0) { this.shells--; this.dirty = true; for (let i = 0; i < 8; i++) this.mote("shell", run.px, run.py - 14, (i / 8) * Math.PI * 2, 220, 9, { life: 0.7, hops: 1 }); run.sound?.play("crack"); }
    if (this.has("cog") && !this.knows("overwound")) { this.wind = Math.floor(this.wind / 2); this.dirty = true; }
    if (this.has("watch") && this.watchCd <= 0) {
      this.watchCd = WATCH_CD; this.stopT = 1.7; this.dirty = true; run.sound?.play("tock"); run.sound?.play("ice");
      for (const e of run.enemies) if (!e.dead && !e.def.structure) { if (e.def.boss) e.stun = Math.max(e.stun, 0.4); else e.freeze = Math.max(e.freeze, 1.7); }
      for (const s of run.shots) if (s.hostile) s.life = 0;
      run.particles.push({ x: run.px, y: run.py - 10, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#b8c0d8", size: 320, kind: "ring" });
    }
  }
  /** Health at nothing: the ferryman may still take something else for it. */
  ferry() {
    const run = this.run; if (!this.has("ferry") || this.ferried === this.dive.floor) return;
    const give = this.owned.filter((q) => q !== "ferry"); if (!give.length) return;
    this.ferried = this.dive.floor; const id = this.dice.pick(give); this.lose(id);
    run.hp = Math.max(1, run.stats.maxHp * FERRY_HP); run.hitStop = 0.3; run.shake = 1; run.sound?.play("splash");
    run.later(0.02, () => { run.iframes = Math.max(run.iframes, 2.2); });
    run.ring(run.px, run.py, 170, 460, 6 * this.S, null, "#a8c8b8", { knock: 420, width: 12, stun: 1, src: "finds", bossScale: BOSS });
    run.onEvent("toast", `NOT TODAY · THE WATER KEEPS YOUR ${FIND[id].name.toUpperCase()}`);
  }
  /** Healing there was no room for. */
  overflow(n: number) { if (n > 0 && this.has("bucket")) this.pail = Math.min(60, this.pail + n); }

  // ---------------------------------------------------------------- rooms
  room() {
    this.scratches = 0; this.motes = []; this.puddles = []; this.circle = null; this.circleCd = 0.8; this.tied = []; this.met.clear(); this.rang.clear(); this.ram.clear(); this.last = null;
    this.love = this.has("letter") ? (this.knows("kisstell") ? 3 : 1) : 0; this.trail = []; this.crab = null; this.net = null;
    if (this.peppers) this.peppers--;
    if (this.has("verse") && this.dive.cur.kind !== "altar") { this.verse = this.dice.int(VERSES.length); this.run.onEvent("verse", VERSES[this.verse].line, VERSES[this.verse].does); }
    this.run.recompute();
  }
  cleared(hard: boolean) {
    const run = this.run; this.circle = null; this.crab = null; this.net = null; this.verse = -1;
    if (this.gadget && this.charge < GADGET[this.gadget].rooms) { this.charge = Math.min(GADGET[this.gadget].rooms, this.charge + (hard ? 2 : 1)); if (this.ready) { run.sound?.play("jingle"); run.onEvent("wound", GADGET[this.gadget].name, this.gadget); } }
    if (this.has("bucket")) run.heal(run.stats.maxHp * 0.04);
    if (this.has("barnacles") && !this.scratches && this.shells < (this.knows("tidepool") ? 9 : 6)) { this.shells++; run.onEvent("toast", `${this.shells === 1 ? "A BARNACLE" : `${this.shells} BARNACLES`} · +${this.shells} ARMOR`); }
    run.recompute();
  }

  // ---------------------------------------------------------------- every tick
  step(dt: number) {
    const run = this.run, has = (id: FindId) => this.has(id);
    if (this.held && (this.held.t -= dt) <= 0) this.held = null;
    for (const k of ["eelT", "bellT", "burstT", "wishT", "bucketT", "snowT", "watchCd", "umbrellaCd", "sunk"] as const) if (this[k as "snowT"] > 0) this[k as "snowT"] -= dt;
    if (this.stopT > 0 && (this.stopT -= dt) <= 0) this.dirty = true;
    this.still = run.moving || run.dashT > 0 ? 0 : this.still + dt;
    const dash = run.dashT > 0;
    if (dash && !this.dashing) { if (has("globe")) { this.snowT = 3; run.sound?.play("snow"); } }
    if (!dash && this.dashing && has("bell")) this.toll(run.px, run.py);
    this.dashing = dash;
    const earned = run.caps - this.caps; this.caps = run.caps;
    if (this.owned.length) {
      if (earned > 0 && has("wishes")) this.stock = Math.min(16, this.stock + earned);
      this.wander(dt); this.friends(dt); this.bend(dt); this.meet();
      if (has("bottle")) this.steam(dt);
      if (has("bucket") && this.pail >= 6 && this.bucketT <= 0) {
        const n = this.pail + (this.knows("tidepool") ? this.shells * 5 : 0); this.pail = 0; this.bucketT = 0.8; run.sound?.play("splash");
        run.ring(run.px, run.py, 80 + n, 330, (6 + n * 0.35) * this.S, "frost", "#8ab8d8", { knock: 150, width: 10, slow: 0.4, src: "finds", bossScale: BOSS });
      }
      if (has("chalk")) this.chalk(dt);
      if (has("spool") && (this.tieT -= dt) <= 0) this.tie();
      if (this.snowT > 0 && Math.floor(run.time * 5) !== Math.floor((run.time - dt) * 5)) run.eachEnemyNear(run.px, run.py, SNOW_R + 10, (e) => { if (!e.def.boss && !e.def.structure && this.near(e, SNOW_R)) { e.slow = Math.max(e.slow, 0.45); e.slowT = Math.max(e.slowT, 0.6); } });
    }
    this.soak(dt); this.fly(dt);
    if (this.gate.length) { for (const q of this.gate) q.t -= dt; this.gate = this.gate.filter((q) => q.t > 0); }
    if (this.crab) this.scuttle(dt);
    if (this.net) this.haul(dt);
    if (this.dirty) { this.dirty = false; run.recompute(); }
  }
  private wander(dt: number) {
    const run = this.run, p = this.trail[this.trail.length - 1];
    this.moved += p ? Math.min(20, Math.hypot(run.px - p.x, run.py - p.y)) : 0;
    this.trail.push({ x: run.px, y: run.py, face: run.face, moving: run.moving }); if (this.trail.length > 66) this.trail.shift();
    if (this.has("boot") && this.moved > 19) { this.moved = 0; this.wet(run.px, run.py + 1); }
    if (this.has("shadow") && this.trail.length > 60) {
      const s = this.trail[0]; this.shadeT -= dt;
      if (this.shadeT <= 0) { this.shadeT = 0.22; if (s.moving && this.knows("twopairs")) this.wet(s.x, s.y); run.eachEnemyNear(s.x, s.y, 50, (e) => { if (Math.hypot(e.x - s.x, e.y - s.y) < 20 + e.r) this.deal(e, 8, null, { quiet: true, shieldPierce: 0.4 }); }); }
    }
  }
  wet(x: number, y: number, r = 13) { if (this.puddles.length > 44) this.puddles.shift(); this.puddles.push({ x, y, t: 0, r }); }
  private soakT = 0;
  private soak(dt: number) {
    if (!this.puddles.length) return;
    const run = this.run; for (const q of this.puddles) q.t += dt; this.puddles = this.puddles.filter((q) => q.t < PUDDLE_LIFE);
    if ((this.soakT -= dt) > 0) return; this.soakT = 0.3;
    const wet = new Set<number>();
    for (const q of this.puddles) run.eachEnemyNear(q.x, q.y, q.r + 14, (e) => {
      if (wet.has(e.id) || e.def.flying || e.def.structure || Math.hypot(e.x - q.x, (e.y - q.y) * 1.3) > q.r + e.r * 0.5) return;
      wet.add(e.id); this.deal(e, 2.6, null, { quiet: true, slow: 0.4, slowT: 0.5 });
    });
  }
  /** Shots of whoever plays: bent, bounced, doubled. */
  private bend(dt: number) {
    const run = this.run, glasses = this.has("glasses"), marbles = this.has("marbles"), glove = this.has("glove");
    if (!glasses && !marbles && !glove) return;
    let twins = 0; const tick = run.tick;
    for (let i = 0, n = run.shots.length; i < n; i++) {
      const s = run.shots[i]; if (!plain(s)) continue;
      if (!this.shots.has(s)) {
        this.shots.add(s); if (marbles) { this.bounces.set(s, 3); s.ricochet = (s.ricochet ?? 0) + 1; }
        if (glove && twins < 5 && s.t < 0.1) { twins++; const q: Shot = { ...s, vx: -s.vx, vy: -s.vy, damage: s.damage * 0.45, hit: new Set(), scale: (s.scale ?? 1) * 0.75 }; this.shots.add(q); if (marbles) this.bounces.set(q, 2); run.shots.push(q); }
      }
      if (glasses && (i + tick) % 3 === 0 && s.t > 0.05) {
        const t = run.nearest(s.x, s.y, 135, s.hit.size ? s.hit : new Set([-1]), false);
        if (t) { const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx); let d = Math.atan2(t.y - t.r - s.y, t.x - s.x) - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 1.35 && v > 1) { const b = a + Math.max(-0.24, Math.min(0.24, d)); s.vx = Math.cos(b) * v; s.vy = Math.sin(b) * v; } }
      }
      if (marbles && !s.ghost) {
        const left = this.bounces.get(s) ?? 0; if (left <= 0) continue;
        const fx = run.col.blocked(s.x + s.vx * dt * 1.5, s.y + 8), fy = run.col.blocked(s.x, s.y + 8 + s.vy * dt * 1.5);
        if (fx || fy) { if (fx) s.vx *= -1; if (fy) s.vy *= -1; this.bounces.set(s, left - 1); s.life = Math.max(s.life, 0.5); s.hit.clear(); run.sound?.play("clink"); }
      }
    }
  }
  /** Whoever comes into the room is met at the edge. */
  private meet() {
    const whistle = this.has("whistle"), crown = this.has("crown"); if (!whistle && !crown) return;
    let n = 0;
    for (const e of this.run.enemies) {
      if (e.dead || e.spawn > 0 || this.met.has(e.id)) continue; this.met.add(e.id); if (e.def.structure) continue;
      if (whistle) { e.stun = Math.max(e.stun, e.def.boss ? 0.3 : 1); this.rang.set(e.id, this.run.time); n++; }
      if (crown && (e.elite || e.def.boss)) e.stun = Math.max(e.stun, e.def.boss ? 0.6 : 1.8);
    }
    if (n) this.run.sound?.play("squeak");
  }
  private steam(dt: number) {
    const run = this.run;
    if (this.still > 0) this.heat = Math.min(1, this.heat + dt / 1.8);
    const slow = this.knows("slowboil") && this.heat >= 1 && (this.boil += dt) >= 1.5;
    if (!slow && (this.still > 0 || this.heat < 0.3)) { if (this.still <= 0) this.heat = Math.max(0, this.heat - dt); return; }
    const h = this.heat; this.boil = 0; if (!slow) this.heat = 0;
    run.sound?.play("spray"); run.shake = Math.max(run.shake, 0.2 * h);
    run.ring(run.px, run.py, 46 + 62 * h, 300, 20 * h * this.S, "fire", "#ffb8a0", { knock: 130, width: 10, src: "finds", bossScale: BOSS });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; run.particles.push({ x: run.px + Math.cos(a) * 12, y: run.py - 6 + Math.sin(a) * 8, vx: Math.cos(a) * 80 * h, vy: Math.sin(a) * 50 * h - 12, life: 0.7, max: 0.7, color: i % 3 ? "#ffffff" : "#ffd8c0", size: 7, kind: "smoke" }); }
  }
  private chalk(dt: number) {
    const run = this.run, c = this.circle;
    if (c) { if ((c.t -= dt) <= 0) this.circle = null; else for (const s of run.shots) if (s.hostile && s.life > 0 && Math.abs(Math.hypot(s.x - c.x, (s.y + 8 - c.y) * 1.3) - CHALK_R) < 9) { s.life = 0; run.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#e8e4f8", size: 5, kind: "star" }); } }
    else if (this.dive.state === "fight" && (this.circleCd -= dt) <= 0) { this.circle = { x: run.px, y: run.py, t: 5.5 }; this.circleCd = 3.5; run.sound?.play("scribble"); }
  }
  private tie() {
    const run = this.run, want = this.knows("joint") ? 5 : 2; this.tieT = 0.8; this.tied = this.tied.filter((e) => !e.dead && Math.hypot(e.x - run.px, e.y - run.py) < 300);
    const hit = new Set(this.tied.map((e) => e.id));
    while (this.tied.length < want) { const at = this.tied[this.tied.length - 1] ?? { x: run.px, y: run.py }, e = run.nearest(at.x, at.y, this.tied.length ? 130 : 200, hit.size ? hit : new Set([-1]), false); if (!e) break; hit.add(e.id); this.tied.push(e); }
  }
  /** The diver, the boat and the goldfish. */
  private friends(dt: number) {
    const run = this.run, navy = this.knows("navy");
    if (this.has("boat")) {
      const b = this.boat, R = navy ? 50 : 34, up = this.sunk <= 0; b.a += dt * (navy ? 2.7 : 2.1); b.x = run.px + Math.cos(b.a) * R; b.y = run.py + 2 + Math.sin(b.a) * R * 0.62;
      if (up) {
        for (const s of run.shots) if (s.hostile && s.life > 0 && s.flight === undefined && Math.hypot(s.x - b.x, s.y - (b.y - 8)) < 15 + s.r) { s.life = 0; run.particles.push({ x: b.x, y: b.y - 8, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#f0ece0", size: 8, kind: "star" }); if (!navy && ++this.caught >= 6) { this.caught = 0; this.sunk = 5; run.sound?.play("glug"); run.burst(b.x, b.y, "#8ad8ff", 10, 60, "spark"); break; } }
        run.eachEnemyNear(b.x, b.y, 34, (e) => { if (Math.hypot(e.x - b.x, e.y - b.y) > 11 + e.r || (this.ram.get(e.id) ?? -9) > run.time - 0.5) return; this.ram.set(e.id, run.time); this.deal(e, navy ? 13 : 6, null, { knock: navy ? 200 : 110, kx: Math.cos(b.a), ky: Math.sin(b.a) }); });
      }
    }
    if (this.has("diver") && !navy) {
      const d = this.diver; d.bite -= dt; if (Math.hypot(d.x - run.px, d.y - run.py) > 260) { d.x = run.px - 14; d.y = run.py + 4; }
      let tx = run.px - run.face * 24, ty = run.py + 6, foe: Enemy | null = null;
      const lies = run.pickups.find((p) => !p.pulled && p.age > 0.4 && (p.kind !== "heal" || run.hp < run.stats.maxHp) && Math.hypot(p.x - run.px, p.y - run.py) < 190);
      if (lies) { tx = lies.x; ty = lies.y; if (Math.hypot(lies.x - d.x, lies.y - d.y) < 14) for (const p of run.pickups) if (!p.pulled && Math.hypot(p.x - d.x, p.y - d.y) < 30 && (p.kind !== "heal" || run.hp < run.stats.maxHp)) p.pulled = true; }
      foe = run.nearest(d.x, d.y, lies ? 40 : 150, new Set([-1]), false); if (foe && !lies) { tx = foe.x; ty = foe.y; }
      const dx = tx - d.x, dy = ty - d.y, l = Math.hypot(dx, dy); d.walk = l > 7;
      if (d.walk) { run.col.move(d, (dx / l) * 96 * dt, (dy / l) * 96 * dt, 5); if (Math.abs(dx) > 2) d.face = dx > 0 ? 1 : -1; }
      if (foe && d.bite <= 0 && Math.hypot(foe.x - d.x, foe.y - d.y) < 16 + foe.r) { d.bite = 0.75; this.deal(foe, 10, null, { knock: 130, kx: d.face, ky: 0, stun: 0.2 }); run.sound?.play("clink"); run.particles.push({ x: foe.x, y: foe.y - foe.r, vx: 0, vy: 0, life: 0.16, max: 0.16, color: "#e8a84a", size: 9, kind: "star" }); }
    }
    if (this.has("goldfish")) {
      const q = this.fish, wx = run.px - run.face * 20, wy = run.py - 40 + Math.sin(run.time * 3) * 5, k = Math.min(1, dt * 5); q.x += (wx - q.x) * k; q.y += (wy - q.y) * k; q.face = run.face; q.t -= dt;
      if (q.t <= 0) {
        const t = this.last && !this.last.dead && run.time - this.lastT < 3 ? this.last : run.nearest(q.x, q.y + 30, 160, new Set([-1]), false);
        if (t && Math.hypot(t.x - q.x, t.y - q.y) < 240) { q.t = 0.85; q.face = t.x > q.x ? 1 : -1; const wrong = this.knows("wrongbowl"), a = Math.atan2(t.y - t.r - q.y, t.x - q.x); this.mote(wrong ? "arc" : "spit", q.x + q.face * 6, q.y, a, wrong ? 380 : 260, 9, { el: wrong ? "volt" : "frost", seek: 2, life: 1.1, hops: wrong ? 3 : 0 }); run.sound?.play("squirt"); }
        else q.t = 0.2;
      }
    }
  }
  private fly(dt: number) {
    if (!this.motes.length) return;
    const run = this.run;
    for (const m of this.motes) {
      m.t += dt; m.life -= dt; const rolls = m.kind === "marble" || m.kind === "wish";
      if (m.seek && m.t > 0.12) {
        const t = run.nearest(m.x, m.y + 8, m.kind === "light" || m.kind === "moth" ? 280 : 170, m.hit.size ? m.hit : new Set([-1]), false);
        if (t) { const dx = t.x - m.x, dy = t.y - t.r - m.y, d = Math.hypot(dx, dy) || 1, v = Math.min(m.kind === "light" ? 230 : 320, Math.hypot(m.vx, m.vy) + 260 * dt), k = Math.min(1, dt * m.seek); m.vx += ((dx / d) * v - m.vx) * k; m.vy += ((dy / d) * v - m.vy) * k; }
        else if (m.kind === "light" || m.kind === "moth") { const dx = run.px - m.x, dy = run.py - 24 - m.y; m.vx += (dx * 1.6 - m.vy * 0.5) * dt; m.vy += (dy * 1.6 + m.vx * 0.5) * dt; }
      }
      if (rolls) {
        if (run.col.blocked(m.x + m.vx * dt, m.y + 6)) { m.vx *= -1; if (--m.hops < 0) m.life = 0; else run.sound?.play("clink"); }
        if (run.col.blocked(m.x, m.y + 6 + m.vy * dt)) { m.vy *= -1; if (--m.hops < 0) m.life = 0; else run.sound?.play("clink"); }
      } else if ((m.kind === "drop" || m.kind === "shell" || m.kind === "spit") && run.col.blocked(m.x, m.y + 8)) m.life = 0;
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.life <= 0) continue;
      let done = false;
      run.eachEnemyNear(m.x, m.y + 8, m.r + 30, (e) => {
        if (done || m.hit.has(e.id) || e.spawn > 0 || Math.hypot(e.x - m.x, e.y - e.r - m.y) > m.r + e.r + 2) return;
        m.hit.add(e.id); done = true; const v = Math.hypot(m.vx, m.vy) || 1;
        this.deal(e, m.dmg, m.el, { knock: 60, kx: m.vx / v, ky: m.vy / v, slow: m.kind === "spit" ? 0.35 : 0, slowT: 1 });
        if (m.kind === "light") { run.particles.push({ x: m.x, y: m.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#8af0b0", size: 26, kind: "ring" }); run.sound?.play("pop"); }
        if (--m.hops < 0) { m.life = 0; return; }
        const next = run.nearest(e.x, e.y, 150, m.hit, false), pin = m.kind === "wish";
        if (pin) { m.dmg *= 1.3; m.life = Math.max(m.life, 1.2); run.sound?.play("coin"); }
        if (m.kind === "arc" && next) { this.bolt(e.x, e.y - e.r, next.x, next.y - next.r); m.x = next.x; m.y = next.y - next.r - 4; m.life = 0.3; return; }
        if (next) { const dx = next.x - m.x, dy = next.y - next.r - m.y, l = Math.hypot(dx, dy) || 1, sp = Math.max(v, 200); m.vx = (dx / l) * sp; m.vy = (dy / l) * sp; }
        else if (rolls) { m.vx *= -1; m.vy *= -1; m.hit.clear(); }
      });
    }
    this.motes = this.motes.filter((m) => m.life > 0);
  }

  // ---------------------------------------------------------------- the thing in the hand
  /** Used with one key. Says no, and keeps its charge, when it would do nothing. */
  use(): boolean {
    const run = this.run, d = this.dive, id = this.gadget;
    if (!id || run.phase !== "play" || run.bossIntro > 0) return false;
    if (!this.ready) { const n = GADGET[id].rooms - this.charge; this.no(`${n} MORE ROOM${n === 1 ? "" : "S"}`); return false; }
    const fight = d.state === "fight" || !!d.nooks.brawl, S = this.S, own = <T>(fn: () => T): T => { const was = run.src; run.src = "gadget"; this.busy++; const v = fn(); this.busy--; run.src = was; return v; };
    if (id === "pump") {
      run.ring(run.px, run.py, 200, 430, 26 * S, null, "#4ab8e8", { knock: 380, width: 14, slow: 0.5, src: "gadget", bossScale: 0.5, smash: true });
      for (let k = 0; k < 3; k++) for (let i = 0; i < 5 + k * 3; i++) { const a = (i / (5 + k * 3)) * Math.PI * 2 + k, R = 34 + k * 40, x = run.px + Math.cos(a) * R, y = run.py + Math.sin(a) * R * 0.72; if (!run.col.blocked(x, y)) this.wet(x, y, 15); }
      run.sound?.play("splash"); run.sound?.play("slam"); run.shake = Math.max(run.shake, 0.7);
    } else if (id === "flare") {
      if (!fight) return this.no("NOBODY TO SEE IT");
      const aim: { x: number; y: number }[] = [], pool = run.enemies.filter((e) => !e.dead && !e.def.structure);
      for (let i = 0; i < 7; i++) {
        let best: Enemy | null = null, bs = -1;
        for (const e of pool) { if (aim.some((q) => Math.hypot(q.x - e.x, q.y - e.y) < 34)) continue; let n = e.def.boss ? 6 : 0; for (const o of pool) if (Math.abs(o.x - e.x) < 45 && Math.abs(o.y - e.y) < 40) n++; if (n > bs) { bs = n; best = e; } }
        const q = best ?? pool[i % Math.max(1, pool.length)] ?? null, x = q ? q.x : run.px + this.dice.range(-120, 120), y = q ? q.y : run.py + this.dice.range(-80, 80); aim.push({ x, y });
        run.telegraphs.push({ x, y, r: 42, t: 0, max: 0.45 + i * 0.14, color: "#ff8a5a", drop: "meteor", src: "gadget", onDone: () => own(() => run.explode(x, y, 42, 30 * S, "fire", false)) });
      }
      run.sound?.play("fire");
    } else if (id === "door") {
      const at = d.farSide(); if (!at) return this.no("NO OTHER SIDE HERE"); run.rebuildHash(); // only now: a press that was refused is not in the log and must leave no trace
      const x = run.px, y = run.py; own(() => { run.explodeFx(x, y - 8, 44, null); run.eachEnemyNear(x, y, 90, (e) => { if (Math.hypot(e.x - x, e.y - y) < 66 + e.r) run.dealDamage(e, 30 * S * (e.def.boss ? 0.5 : 1), null, { noCrit: true, stun: 1.2, knock: 200, kx: Math.sign(e.x - x) || 1, ky: 0 }); }); });
      run.px = at.x; run.py = at.y; run.dashT = 0; run.iframes = Math.max(run.iframes, 0.9); run.sound?.play("slam"); run.shake = Math.max(run.shake, 0.4);
      run.particles.push({ x: at.x, y: at.y - 10, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#c89a5a", size: 80, kind: "ring" }); this.trail = []; this.gate = [{ x, y, t: 1.3 }, { x: at.x, y: at.y, t: 1.05 }];
    } else if (id === "crab") {
      if (!fight) return this.no("NOBODY TO CHASE IT");
      this.crab = { x: run.px + run.face * 16, y: run.py + 4, t: 5, a: run.face > 0 ? 0 : Math.PI }; run.sound?.play("rattle");
    } else if (id === "conductor") {
      if (d.state !== "fight" || d.surge) return this.no("NOT A STOP");
      d.callTrain(run.aimX, run.aimY); run.sound?.play("train");
    } else if (id === "yesterday") {
      const lost = this.wounds.filter((w) => run.time - w.t < 8).reduce((a, w) => a + w.d, 0); if (!lost) return this.no("NOTHING HAPPENED YESTERDAY");
      run.heal(lost); this.wounds = []; run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#7af0c8", size: 70, kind: "flash" }, { x: run.px, y: run.py - 46, vx: 0, vy: -20, life: 1.1, max: 1.1, color: "#7af0c8", size: 1, kind: "text", text: `+${Math.round(lost)}`, big: true });
      run.ring(run.px, run.py, 150, 380, (14 + (lost / run.stats.maxHp) * 70) * S, null, "#7af0c8", { knock: 220, width: 10, src: "gadget", bossScale: 0.5 }); run.sound?.play("sip");
    } else if (id === "form") {
      const swapped = d.nooks.exchange();
      if (!swapped) {
        const weak = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.elite && !e.def.boss && !e.def.structure && Math.hypot(e.x - run.px, e.y - run.py) < 300).sort((a, b) => a.hp - b.hp || a.id - b.id).slice(0, 4);
        if (!weak.length) return this.no("NOTHING TO DECLARE");
        for (const e of weak) { e.dead = true; run.kills++; run.drop("caps", e.x, e.y, 2 + d.floor); run.burst(e.x, e.y - 6, "#ffe8b0", 12, 70, "shard"); run.particles.push({ x: e.x, y: e.y - e.r * 2, vx: 0, vy: -18, life: 1, max: 1, color: "#e8505a", size: 1, kind: "text", text: "VOID", big: true }); }
      }
      run.sound?.play("stamp"); run.shake = Math.max(run.shake, 0.3);
    } else {
      const list = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.structure && !e.def.boss && this.near(e, NET_R)); if (!list.length) return this.no("NOBODY IN REACH");
      const cx = list.reduce((a, e) => a + e.x, 0) / list.length, cy = list.reduce((a, e) => a + e.y, 0) / list.length; this.net = { x: cx, y: cy, t: 0 }; run.sound?.play("throw"); run.sound?.play("rattle");
    }
    this.charge = 0; run.onEvent("used", GADGET[id].name, id); return true;
  }
  private no(why: string) { this.run.onEvent("nouse", why); this.run.sound?.play("thunk"); return false; }
  private scuttle(dt: number) {
    const run = this.run, c = this.crab!; c.t -= dt; c.a += Math.sin(c.t * 2.3) * dt * 2;
    run.col.move(c, Math.cos(c.a) * 46 * dt, Math.sin(c.a) * 26 * dt, 6); if (run.col.circleBlocked(c.x + Math.cos(c.a) * 10, c.y + Math.sin(c.a) * 7, 6)) c.a += Math.PI * 0.8;
    for (const e of run.enemies) { if (e.dead || e.spawn > 0 || e.def.boss || e.def.structure) continue; const dx = c.x - e.x, dy = c.y - e.y, l = Math.hypot(dx, dy); if (l > 330 || l < 8) continue; const k = (900 * dt) / Math.sqrt(e.def.mass); e.vx += (dx / l) * k; e.vy += (dy / l) * k; e.slow = Math.max(e.slow, 0.8); e.slowT = Math.max(e.slowT, 0.15); }
    if (c.t > 0) return;
    this.crab = null; const was = run.src; run.src = "gadget"; this.busy++; run.explode(c.x, c.y - 4, 88, 52 * this.S, null, false); this.busy--; run.src = was; run.shake = 1;
  }
  private haul(dt: number) {
    const run = this.run, n = this.net!, was = n.t; n.t += dt;
    if (n.t < 0.4) for (const e of run.enemies) { if (e.dead || e.def.boss || e.def.structure || Math.hypot(e.x - n.x, e.y - n.y) > NET_R * 1.4) continue; const a = e.id * 2.4, tx = n.x + Math.cos(a) * 14, ty = n.y + Math.sin(a) * 9, k = Math.min(1, dt * 9), p = { x: e.x, y: e.y }; run.col.move(p, (tx - e.x) * k, (ty - e.y) * k, Math.min(6, e.r * 0.6)); e.x = p.x; e.y = p.y; }
    if (was < 0.4 && n.t >= 0.4) { const src = run.src; run.src = "gadget"; this.busy++; for (const e of run.enemies) if (!e.dead && !e.def.boss && !e.def.structure && Math.hypot(e.x - n.x, e.y - n.y) < 60 + e.r) run.dealDamage(e, 8 * this.S, null, { stun: 3, noCrit: true }); this.busy--; run.src = src; run.sound?.play("thud"); }
    if (n.t > 3.4) this.net = null;
  }
  /** Tiles of the room as pixels, for whoever has to stay inside it. */
  get bounds() { const r = this.dive.cur; return { x: r.x * TILE, y: r.y * TILE, w: r.w * TILE, h: r.h * TILE }; }
}
