// The five landmarks of the city, one for each district. Each stands in the same kind of place every night, does one
// thing when a Stray wakes it, and rests for a while afterwards. Whoever wakes all five in one night hears the
// Thirteenth Bell. They have a random stream of their own, so the night's other draws stay what they were.
// Drawing: gfx/markart.
import { unplug } from "../world/unplug";
import { Rng } from "../core/rng";
import { MAP_W, T, TILE, idx, type CityMap, type Prop, type PropKind } from "../world/map";
import type { CityPlan } from "../world/plan";
import { SURGE_FLOW, type Surge } from "./dive";
import type { Enemy } from "./types";
import type { Run } from "./run";

export type MarkKind = "gong" | "deck" | "oak" | "sluice" | "crane";
export const MARK_KINDS: MarkKind[] = ["gong", "deck", "oak", "sluice", "crane"];
export const MARK_NAME: Record<MarkKind, string> = { gong: "The Big Gong", deck: "The Last Dance", oak: "The Crow Oak", sluice: "The Old Sluice", crane: "The Night Crane" };
export const MARK_COLOR: Record<MarkKind, string> = { gong: "#ffc85a", deck: "#ff5ad8", oak: "#c8b0ff", sluice: "#6ad8ff", crane: "#ff9a4a" };
/** Seconds of standing still before it wakes; the gong wants a dash, the dance floor a first step. */
export const MARK_HOLD: Partial<Record<MarkKind, number>> = { oak: 1, sluice: 1.1, crane: 1 };
const REST: Record<MarkKind, number> = { gong: 18, deck: 40, oak: 50, sluice: 40, crane: 35 };
export const DECK_TILE = 21.5, DECK_BEATS = 8, DECK_TIME = 1.7, CROW_TIME = 16, DROP_TIME = 1.2, DROP_R = 58, BELL_TIME = 10, WALL_REACH = 400;

export type Mark = {
  kind: MarkKind; x: number; y: number;
  rest: number; hold: number; woken: boolean;
  full: number; // the rest it is taking, for the bar
  hot: number; // seconds since it last woke; drawing only
  props: Prop[];
};
export type Crow = { x: number; y: number; vx: number; vy: number; cd: number; prey: Enemy | null; a: number };
export type Drop = { x: number; y: number; t: number; v: number }; // t counts up to DROP_TIME, after that the wreck lies there
export type Dance = { on: boolean; tile: number; t: number; beat: number; flash: number; hit: number };

export class Landmarks {
  private rng: Rng;
  list: Mark[] = [];
  crows: Crow[] = []; crowT = 0;
  drops: Drop[] = [];
  walls: Surge[] = [];
  dance: Dance = { on: false, tile: 5, t: 0, beat: 0, flash: 9, hit: -1 };
  dances = 0; // danced to the end this night (achievements only)
  bell = 0; rang = false;

  /** Runs before collision is built: it puts the solid parts into the map and clears loose furniture around them. */
  constructor(map: CityMap, seed: number) {
    this.rng = new Rng(((seed | 0) ^ 0x13be11) >>> 0);
    if (map.stage === "depths" || map.stage === "tower") return;
    if (map.plan) { this.planned(map, map.plan); return; }
    const r = this.rng, spawn = map.spawn;
    this.place(map, "gong", spawn.x + (r.chance(0.5) ? 122 : -122), spawn.y - 66, [["m_gong", 0, 0, 62, 14, 0]], 58);
    const ave = map.roadsV[r.chance(0.5) ? 2 : 3] * TILE + TILE / 2;
    this.place(map, "deck", ave, 37 * TILE + 5, [["m_speaker", -47, -50, 22, 8, 0], ["m_speaker", 47, -50, 22, 8, 1]], 64);
    const tree = this.clearing(map);
    if (tree) this.place(map, "oak", tree.x, tree.y, [["m_oak", 0, 0, 34, 14, 0]], 88);
    const road = map.roadsH[2 + r.int(3)];
    this.place(map, "sluice", 197 * TILE + 8, (road - 3) * TILE + 4, [["m_sluice", 0, 0, 40, 10, 0]], 40);
    this.place(map, "crane", (100 + r.int(60)) * TILE, 211 * TILE - 2, [["m_crane", 0, 0, 52, 16, 0]], 66);
  }
  /** Rules 4: every city has its own places for them (world/plan). */
  private planned(map: CityMap, p: CityPlan) {
    const m = p.marks; this.flood = p.flood;
    // A lamp in the middle of a landmark makes room, and so does its light.
    const inWay = (q: { x: number; y: number }) => Object.values(m).some((s) => Math.abs(q.x - s.x) < 58 && q.y > s.y - 44 && q.y < s.y + 46), gone = new Set(map.props.filter((q) => q.kind === "lamp" && inWay(q)));
    if (gone.size) { map.props = map.props.filter((q) => !gone.has(q)); map.lights = map.lights.filter((l) => ![...gone].some((q) => q.light && l.x === q.x && l.y === q.y + q.light.y)); }
    this.place(map, "gong", m.gong.x, m.gong.y, [["m_gong", 0, 0, 62, 14, 0]], 58);
    this.place(map, "deck", m.deck.x, m.deck.y, [["m_speaker", -47, -50, 22, 8, 0], ["m_speaker", 47, -50, 22, 8, 1]], 64);
    this.place(map, "oak", m.oak.x, m.oak.y, [["m_oak", 0, 0, 34, 14, 0]], 88);
    this.place(map, "sluice", m.sluice.x, m.sluice.y, [["m_sluice", 0, 0, 40, 10, 0]], 40);
    this.place(map, "crane", m.crane.x, m.crane.y, [["m_crane", 0, 0, 52, 16, 0]], 66);
    unplug(map);
  }
  private flood: CityPlan["flood"] | null = null;
  private place(map: CityMap, kind: MarkKind, x: number, y: number, solid: [PropKind, number, number, number, number, number][], clear: number) {
    // Lamps and trains are part of the street's own order and stay; everything loose makes room.
    // Only the crane needs the track in front of its lever free.
    map.props = map.props.filter((p) => p.kind === "lamp" || (p.kind === "wagon" && !(kind === "crane" && Math.abs(p.x - x) < 104 && p.y > y && p.y < y + 60)) || (p.kind !== "wagon" && Math.hypot(p.x - x, (p.y - y) * 1.15) > clear));
    const props = solid.map(([k, dx, dy, w, h, variant]): Prop => ({ kind: k, x: x + dx, y: y + dy, w, h, r: 0, variant }));
    map.props.push(...props);
    map.lights.push({ x, y: y - (kind === "crane" ? 60 : 20), r: kind === "oak" ? 70 : 58, color: MARK_COLOR[kind] });
    this.list.push({ kind, x, y, rest: 0, hold: 0, woken: false, full: 1, hot: 99, props });
  }
  /** Open grass in the park, not in the pond and not on a road, as near to the middle of the city as it gets. */
  private clearing(map: CityMap) {
    for (let k = 0; k < 400; k++) {
      const wide = k > 200 ? 90 : 30, tx = 24 + this.rng.int(30), ty = 121 + this.rng.int(wide * 2) - wide;
      let ok = true;
      for (let j = -5; j <= 4 && ok; j++) for (let i = -5; i <= 5; i++) { const t = map.tiles[idx(tx + i, ty + j)]; if (t !== T.Grass && t !== T.Path) { ok = false; break; } }
      if (ok) return { x: tx * TILE + 8, y: ty * TILE + 8 };
    }
    return null;
  }

  get woken() { return this.list.filter((m) => m.woken).length; }
  /** Is there a landmark within range? Others keep their distance. */
  near(x: number, y: number, range: number) { return this.list.some((m) => Math.hypot(m.x - x, m.y - y) < range); }
  /** Standing where this one can be woken. */
  touching(run: Run, m: Mark) {
    const dx = Math.abs(run.px - m.x), dy = run.py - m.y;
    if (m.kind === "gong") return dx < 44 && dy > -30 && dy < 22;
    if (m.kind === "oak") return Math.hypot(dx, dy * 1.2) < 46;
    if (m.kind === "sluice") return dx < 32 && dy > -22 && dy < 30;
    if (m.kind === "crane") return dx < 46 && dy > -30 && dy < 34;
    return dx < DECK_TILE * 2 && Math.abs(dy + 2) < DECK_TILE * 2;
  }
  private wake(run: Run, m: Mark) {
    m.rest = m.full = REST[m.kind]; m.hold = 0; m.hot = 0;
    if (m.woken) return;
    m.woken = true; run.score += 250;
    run.drop("key", run.px + 14, run.py + 6, 0);
    run.onEvent("mark", MARK_NAME[m.kind], this.woken);
  }

  step(run: Run, dt: number) {
    if (!this.list.length) return;
    for (const m of this.list) {
      m.hot += dt;
      if (m.rest > 0) m.rest = Math.max(0, m.rest - dt);
      if (m.kind === "deck") { this.dancing(run, m, dt); continue; }
      const here = m.rest <= 0 && this.touching(run, m);
      if (m.kind === "gong") { if (here && run.dashT > 0) this.gong(run, m); continue; }
      m.hold = here ? m.hold + dt : Math.max(0, m.hold - dt * 3);
      if (m.hold < MARK_HOLD[m.kind]!) continue;
      if (m.kind === "oak") this.flock(run, m); else if (m.kind === "sluice") this.open(run, m); else this.hoist(run, m);
    }
    if (this.crowT > 0) this.hunt(run, dt);
    if (this.drops.length) this.fall(run, dt);
    if (this.walls.length) this.sweep(run, dt);
    if (this.bell > 0) this.toll(run, dt);
    // The last one still has something to say before the bell answers.
    else if (!this.rang && this.list.length === 5 && this.woken === 5 && this.list.every((m) => m.hot > 2.5)) this.ring(run);
  }

  private gong(run: Run, m: Mark) {
    this.wake(run, m);
    run.ring(m.x, m.y - 6, 235, 330, 42 * this.scale(run), null, "#ffd27a", { width: 9, knock: 260, stun: 1.5, src: "gong", smash: true });
    run.ring(m.x, m.y - 6, 150, 200, 0, null, "#fff2c8", { width: 4, knock: 0, src: "gong" });
    run.burst(m.x, m.y - 26, "#ffd25c", 26, 170, "spark");
    run.shake = Math.max(run.shake, 0.7); run.sound?.play("gong");
  }

  /** Whatever the build, a landmark hits as hard as the night needs. */
  private scale(run: Run) { return run.waveScale() / Math.max(0.5, run.stats.damage); }

  tileAt(m: Mark, i: number) { return { x: m.x + ((i % 4) - 1.5) * DECK_TILE, y: m.y - 2 + (Math.floor(i / 4) - 1.5) * DECK_TILE }; }
  private dancing(run: Run, m: Mark, dt: number) {
    const d = this.dance; d.flash += dt;
    if (m.rest > 0) return;
    if (d.on && (d.t -= dt) <= 0) { // out of step: a short breather, then the first tile again
      d.on = false; d.beat = 0; m.rest = m.full = 2.5; run.onEvent("toast", "OUT OF STEP"); run.sound?.play("slip"); return;
    }
    const at = this.tileAt(m, d.tile);
    if (Math.abs(run.px - at.x) > DECK_TILE / 2 + 2 || Math.abs(run.py - at.y) > DECK_TILE / 2 + 2) return;
    d.on = true; d.beat++; d.flash = 0; d.hit = d.tile;
    const last = d.beat >= DECK_BEATS, k = this.scale(run);
    run.ring(at.x, at.y, last ? 240 : 54 + d.beat * 13, last ? 300 : 260, (last ? 70 : 8 + d.beat * 3) * k, null, d.beat % 2 ? "#ff5ad8" : "#5af0ff", { width: last ? 10 : 6, knock: last ? 260 : 150, stun: last ? 1 : 0, src: "deck" });
    run.sound?.play(last ? "ole" : "bass");
    if (last) {
      this.wake(run, m); this.dances++; d.on = false; d.beat = 0;
      run.shake = Math.max(run.shake, 0.6); run.heal(run.stats.maxHp * 0.1);
      for (let i = 0; i < 8; i++) run.drop("xp", m.x + (i - 3.5) * 9, m.y + (i % 2 ? 14 : -14), 3 + run.wave);
      for (const c of ["#ff5ad8", "#5af0ff", "#ffe15a"]) run.burst(m.x, m.y - 14, c, 16, 170, "shard");
      return;
    }
    // Never the same tile, never a jump right across the floor.
    const x = d.tile % 4, y = Math.floor(d.tile / 4), next: number[] = [];
    for (let i = 0; i < 16; i++) { const a = Math.max(Math.abs((i % 4) - x), Math.abs(Math.floor(i / 4) - y)); if (a >= 1 && a <= 2) next.push(i); }
    d.tile = this.rng.pick(next); d.t = DECK_TIME - d.beat * 0.07;
  }

  private flock(run: Run, m: Mark) {
    this.wake(run, m); this.crowT = CROW_TIME; m.props[0].variant = 1;
    this.crows = Array.from({ length: 12 }, (_, i) => ({ x: m.x + (i - 5.5) * 11, y: m.y - 74 - (i % 3) * 14, vx: 0, vy: -60, cd: 0.4 + i * 0.07, prey: null, a: (i / 12) * Math.PI * 2 }));
    run.sound?.play("coo"); run.shake = Math.max(run.shake, 0.3);
    run.burst(m.x, m.y - 70, "#2a2438", 22, 120, "shard");
  }
  private hunt(run: Run, dt: number) {
    this.crowT -= dt;
    const home = this.list.find((m) => m.kind === "oak")!, dmg = 13 * this.scale(run);
    if (this.crowT <= 0) { this.crows = []; home.props[0].variant = 0; return; }
    const going = this.crowT < 1.6;
    for (const c of this.crows) {
      c.cd -= dt; c.a += dt * 1.9;
      if (c.prey && (c.prey.dead || Math.hypot(c.prey.x - run.px, c.prey.y - run.py) > 300)) c.prey = null;
      if (!c.prey && c.cd <= 0 && !going) c.prey = this.prey(run);
      // Between two dives they circle over their Stray; at the end they rise and are gone.
      let tx = run.px + Math.cos(c.a) * 62, ty = run.py - 44 + Math.sin(c.a) * 26, sp = 190;
      if (going) { tx = c.x + Math.cos(c.a) * 60; ty = c.y - 160; sp = 240; }
      else if (c.prey) { tx = c.prey.x; ty = c.prey.y - 8; sp = 330; }
      const d = Math.hypot(tx - c.x, ty - c.y) || 1, turn = Math.min(1, dt * (c.prey ? 9 : 5));
      c.vx += ((tx - c.x) / d * sp - c.vx) * turn; c.vy += ((ty - c.y) / d * sp - c.vy) * turn;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (!c.prey || d > 12 + c.prey.r) continue;
      run.src = "crows"; run.dealDamage(c.prey, dmg, null, { noCrit: true, quiet: true, stun: 0.25, knock: 40, kx: c.vx / sp, ky: c.vy / sp }); run.src = "";
      run.burst(c.x, c.y, "#e8e0ff", 3, 70, "spark");
      c.prey = null; c.cd = 0.45 + this.rng.next() * 0.35; c.vy = -200;
    }
  }

  private prey(run: Run): Enemy | null {
    const l = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.structure && Math.hypot(e.x - run.px, e.y - run.py) < 210);
    return l.length ? l[this.rng.int(l.length)] : null;
  }

  private open(run: Run, m: Mark) {
    this.wake(run, m);
    if (this.flood) { // from the bridge along its street, as far as that is open
      const f = this.flood, w = (len: number, d: 1 | -1): Surge => f.along === "x" ? { x: d > 0 ? f.x : f.x - len, y: f.y - 44, w: len, h: 88, dx: d, dy: 0, t: -0.45, tick: 0, hitPlayer: true } : { x: f.x - 44, y: d > 0 ? f.y : f.y - len, w: 88, h: len, dx: 0, dy: d, t: -0.45, tick: 0, hitPlayer: true };
      this.walls = ([[f.fore, 1], [f.back, -1]] as [number, 1 | -1][]).filter(([l]) => l >= 48).map(([l, d]) => w(l, d)); run.sound?.play("chest"); return;
    }
    // Two walls of water, from the canal down the road to either side.
    const road = m.y - 4 + 3 * TILE + 8, mid = 191.5 * TILE, y = road - 44, h = 88;
    const right = Math.min(WALL_REACH, (MAP_W - 11) * TILE - mid);
    this.walls = [{ x: mid, y, w: right, h, dx: 1, dy: 0, t: -0.45, tick: 0, hitPlayer: true }, { x: mid - WALL_REACH, y, w: WALL_REACH, h, dx: -1, dy: 0, t: -0.45, tick: 0, hitPlayer: true }];
    run.sound?.play("chest");
  }
  private sweep(run: Run, dt: number) {
    const k = this.scale(run);
    for (const s of this.walls) {
      const was = s.t; s.t += dt;
      if (s.t < 0) continue;
      if (was < 0) { run.shake = Math.max(run.shake, 0.6); run.sound?.play("rumble"); }
      const front = Math.min(1, s.t / 0.55) * (s.dy ? s.h : s.w);
      s.tick -= dt; const hit = s.tick <= 0; if (hit) s.tick = 0.3;
      for (const e of run.enemies) {
        if (e.dead || e.def.flying || e.def.structure || e.def.phasing || e.x < s.x || e.x > s.x + s.w || e.y < s.y || e.y > s.y + s.h) continue;
        if ((s.dy > 0 ? e.y - s.y : s.dy < 0 ? s.y + s.h - e.y : s.dx > 0 ? e.x - s.x : s.x + s.w - e.x) > front) continue;
        if (!e.def.boss) { if (s.dy) e.vy += (s.dy * 1500 * dt) / Math.sqrt(e.def.mass); else e.vx += (s.dx * 1500 * dt) / Math.sqrt(e.def.mass); }
        if (hit) { run.src = "sluice"; run.dealDamage(e, 14 * k, "frost", { noCrit: true, quiet: true, slow: 0.35, slowT: 1.5 }); run.src = ""; }
      }
    }
    this.walls = this.walls.filter((s) => s.t < SURGE_FLOW);
  }

  private hoist(run: Run, m: Mark) {
    this.wake(run, m);
    // The thickest knot of enemies within reach; without any, just beside the crane.
    let best = { x: m.x + 70, y: m.y + 30 }, most = 0;
    for (const e of run.enemies) {
      if (e.dead || e.def.structure || Math.hypot(e.x - m.x, e.y - m.y) > 260) continue;
      let n = e.def.boss ? 8 : 1;
      run.eachEnemyNear(e.x, e.y, DROP_R, (o) => { if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) < DROP_R) n++; });
      if (n > most) { most = n; best = { x: e.x, y: e.y }; }
    }
    this.drops.push({ x: best.x, y: best.y, t: 0, v: this.rng.int(2) });
    if (this.drops.length > 3) this.drops.shift();
    run.sound?.play("whistle");
  }
  private fall(run: Run, dt: number) {
    for (const d of this.drops) {
      if (d.t >= DROP_TIME) { d.t += dt; continue; }
      d.t += dt;
      if (d.t < DROP_TIME) continue;
      const k = this.scale(run);
      run.src = "crane";
      run.eachEnemyNear(d.x, d.y, DROP_R + 20, (e) => {
        const dx = e.x - d.x, dy = (e.y - d.y) * 1.25, q = Math.hypot(dx, dy);
        if (q < DROP_R + e.r) run.dealDamage(e, 110 * k, null, { noCrit: true, stun: 1.2, knock: 240, kx: dx / (q || 1), ky: dy / (q || 1) });
      });
      run.src = "";
      run.smash(d.x, d.y, DROP_R);
      run.shake = Math.min(1, Math.max(run.shake, 0.9)); run.sound?.play("smash");
      run.burst(d.x, d.y - 8, "#c8a070", 22, 160, "shard"); run.burst(d.x, d.y - 8, "#ffd27a", 14, 130, "spark");
      // The first container of the night was still full.
      if (!this.looted) { this.looted = true; run.drop("chest", d.x, d.y + 16, 0); }
    }
  }
  private looted = false;

  private ring(run: Run) {
    this.rang = true; this.bell = BELL_TIME; this.chime = 0;
    run.score += 2500; run.drop("jackpot", run.px, run.py - 26, 0);
    run.onEvent("bell", "THE THIRTEENTH BELL");
  }
  private chime = 0;
  private toll(run: Run, dt: number) {
    this.bell = Math.max(0, this.bell - dt);
    if (this.bell > 0) for (const e of run.enemies) if (!e.def.boss && !e.def.structure) { e.stun = Math.max(e.stun, 0.15); e.vx = e.vy = 0; }
    if ((this.chime -= dt) > 0 || this.bell <= 0) return;
    this.chime = BELL_TIME / 13;
    run.sound?.play("gong"); run.shake = Math.max(run.shake, 0.15);
  }
}
