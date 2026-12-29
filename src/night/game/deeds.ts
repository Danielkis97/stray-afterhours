// The night's work (rules 4): three or four of six jobs a night that are not a fight (words in data/deeds, pictures in
// gfx/deedart), dealt from the seed with dice of their own, and the boons they pay: small rules that count until the
// morning. Everything here is walked through, nothing is pressed, so a night is still only its steps. While a keeper
// is about all of it holds its breath.
import { MAP_H, MAP_W, TILE } from "../world/map";
import { BOONS, BOON_IDS, DEEDS, DEED_IDS, type BoonId, type DeedId } from "../data/deeds";
import { Rng } from "../core/rng";
import type { Run } from "./run";
import type { Objective } from "./types";

export type Spot = { x: number; y: number; /** 0..1 how far it is. */ k: number; on: boolean };
export type Deed = {
  id: DeedId; /** What it pays; the scales lay two on the table. */ pays: BoonId[]; /** Bells, lamps, the two pans, the clock a weight belongs to. */ spots: Spot[];
  /** 0..1 of the whole. */ k: number; t: number; n: number; state: number; dx: number; dy: number;
  /** The weight is on somebody's back. */ held: boolean; /** Somebody has stood in front of it. */ met: boolean; /** Seconds since it was done. */ hot: number; took?: BoonId;
};
export type Work = Objective & { deed: Deed };

// ---------------------------------------------------------------- numbers
/** The stuck hour: how wide the ring is, how long it takes, how often somebody comes. */
export const HOUR = { r: 66, time: 13, back: 0.4, foes: 2.6 };
/** The weight: how slow one walks with it, how close the clock has to be. */
export const LEAD = { pace: 0.8, reach: 24, drop: 1 };
/** The runaway minute: how far it sees, how fast it runs, for how long, and how long it stands and breathes. */
export const MINUTE = { sees: 120, speed: 122, run: 1.7, rest: 1.5, touch: 19, times: 3, faster: 0.08 };
export const SCALES = { side: 46, r: 22, time: 1.4 };
export const ROUND = { bells: 5, r: 140, touch: 26, time: 13 };
export const LAMPS = { n: 4, far: [110, 210], r: 30, time: 1.6 };
export const DEED_SCORE = 3000;
/** What the boons do. Damage grows with the wave like a passive's (x 1 + wave / 10) and with the damage of whoever has it. */
export const BOON = {
  stroke: { every: 13, r: 118, damage: 30, knock: 170 }, lead: { r: 60, damage: 13, knock: 130 }, lamp: { r: 78, haste: 0.25 }, still: { after: 1, r: 98, slow: 0.4 },
  late: { after: 3, speed: 1.14, gems: 1.8 }, door: { cd: 13 }, boards: { r: 180, damage: 24 }, change: { r: 200, damage: 12, gap: 0.22 },
};

// ---------------------------------------------------------------- what is about tonight
/** How many of everything (up to rules 3: always three hideouts, five shrines, three radios and three mortars). */
export function tonightsWork(run: Run) {
  if (run.rules < 4) return { hideout: 3, shrine: 5, radio: 3, mortar: 3, deeds: 0 };
  const d = new Rng(run.seed ^ 0x1d0b13), quiet = d.int(3); // one of the gang's three things is rare tonight, and somebody else has more to do
  return { hideout: quiet === 0 ? 2 : 3, shrine: 4 + d.int(2), radio: quiet === 1 ? 1 : 2 + d.int(2), mortar: quiet === 2 ? 0 : 1 + d.int(3), deeds: 3 + d.int(2) };
}

/** How far everything around is on foot, in tiles; -1 where nobody gets within `max`. */
function footpath(run: Run, x: number, y: number, max: number) {
  const dist = new Int16Array(MAP_W * MAP_H).fill(-1), start = Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE); let ring = [start]; dist[start] = 0;
  for (let d = 1; ring.length && d <= max; d++) {
    const next: number[] = [];
    for (const i of ring) for (const n of [i - 1, i + 1, i - MAP_W, i + MAP_W]) {
      if (n < 0 || n >= dist.length || dist[n] >= 0) continue; dist[n] = -2;
      if (!run.col.circleBlocked((n % MAP_W) * TILE + 8, Math.floor(n / MAP_W) * TILE + 8, 6)) { dist[n] = d; next.push(n); }
    }
    ring = next;
  }
  return (px: number, py: number) => Math.max(-1, dist[Math.floor(py / TILE) * MAP_W + Math.floor(px / TILE)]);
}

export class Deeds {
  readonly list: Work[] = [];
  readonly boons: BoonId[] = [];
  /** How fast one walks because of all this: slower with a weight, faster when running late. */
  pace = 1;
  private dice: Rng;
  constructor(run: Run, others: Objective[], count: number) {
    const d = (this.dice = new Rng(run.seed ^ 0x5a13d9)), kinds = d.shuffle([...DEED_IDS]), pays = d.shuffle([...BOON_IDS]), S = run.map.spawn, W = MAP_W * TILE;
    const clear = (x: number, y: number, r: number) => x > 260 && y > 260 && x < W - 260 && y < W - 260 && !run.col.circleBlocked(x, y, r) && !run.col.circleBlocked(Math.floor(x / TILE) * TILE + 8, Math.floor(y / TILE) * TILE + 8, 6);
    for (const id of kinds) {
      if (this.list.length >= count) break;
      // The first one is close enough to be found by walking anywhere, the others are spread over the city.
      const first = !this.list.length;
      for (let k = 0; k < 500; k++) {
        const a = d.range(0, Math.PI * 2), far = first ? d.range(420, 760) : 0, x = Math.round(first ? S.x + Math.cos(a) * far : d.range(300, W - 300)), y = Math.round(first ? S.y + Math.sin(a) * far : d.range(300, W - 300));
        if (!clear(x, y, 20) || run.marks.near(x, y, 170) || others.some((o) => Math.hypot(o.x - x, o.y - y) < 230) || (!first && Math.hypot(x - S.x, y - S.y) < 620)) continue;
        if (this.list.some((o) => Math.hypot(o.x - x, o.y - y) < (k < 250 ? 760 : 480))) continue;
        const spots = this.lay(run, id, x, y, clear, others); if (!spots) continue;
        const deed: Deed = { id, pays: pays.splice(0, id === "scales" ? 2 : 1), spots, k: 0, t: 0, n: 0, state: 0, dx: 0, dy: 0, held: false, met: false, hot: 0 };
        this.list.push({ kind: "deed", x, y, done: false, label: DEEDS[id].name, deed }); break;
      }
    }
  }
  /** What stands around it. Null where there is no room, or a river in between. */
  private lay(run: Run, id: DeedId, x: number, y: number, clear: (x: number, y: number, r: number) => boolean, others: Objective[]): Spot[] | null {
    const spot = (sx: number, sy: number): Spot => ({ x: Math.round(sx), y: Math.round(sy), k: 0, on: false }), d = this.dice, open = (r: number) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (!clear(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.66, 6)) return false; } return true; };
    if (id === "hour") return open(26) && open(52) ? [] : null;
    if (id === "minute") return open(40) ? [] : null;
    if (id === "scales") { const l = spot(x - SCALES.side, y + 4), r = spot(x + SCALES.side, y + 4); return open(24) && clear(l.x, l.y, 16) && clear(r.x, r.y, 16) && clear(l.x + 20, l.y, 6) && clear(r.x - 20, r.y, 6) ? [l, r] : null; }
    const free = (s: Spot) => clear(s.x, s.y, 12) && !run.marks.near(s.x, s.y, 90) && !others.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 70);
    if (id === "round") {
      const turn = d.range(0, Math.PI * 2), out: Spot[] = [];
      for (let i = 0; i < ROUND.bells; i++) for (const k of [1, 0.88, 1.12]) { const a = turn + (i / ROUND.bells) * Math.PI * 2, s = spot(x + Math.cos(a) * ROUND.r * k, y + Math.sin(a) * ROUND.r * 0.8 * k); if (free(s)) { out.push(s); break; } }
      if (out.length < ROUND.bells) return null; const way = footpath(run, x, y, 26);
      return out.every((s) => { const w = way(s.x, s.y); return w >= 0 && w <= 15; }) ? out : null;
    }
    if (id === "lamps") {
      const way = footpath(run, x, y, 30), out: Spot[] = [], turn = d.range(0, Math.PI * 2);
      for (let i = 0; i < LAMPS.n; i++) for (let k = 0; k < 14; k++) { const a = turn + ((i + d.range(-0.3, 0.3)) / LAMPS.n) * Math.PI * 2, r = d.range(LAMPS.far[0], LAMPS.far[1]), s = spot(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85), w = way(s.x, s.y); if (free(s) && w >= 0 && w <= 22) { out.push(s); break; } }
      return out.length === LAMPS.n ? out : null;
    }
    // A weight: its clock hangs 420 to 760 px away on foot.
    const way = footpath(run, x, y, 48);
    for (let k = 0; k < 60; k++) { const a = d.range(0, Math.PI * 2), r = d.range(330, 620), s = spot(x + Math.cos(a) * r, y + Math.sin(a) * r), w = way(s.x, s.y); if (w >= 26 && w <= 47 && clear(s.x, s.y, 20) && free(s)) return [s]; }
    return null;
  }

  // ---------------------------------------------------------------- the night goes on
  /** A keeper is about, or on his way: nothing moves, nothing is lost. */
  held(run: Run) { return !!run.boss || !!run.arena || run.bossIntro > 0; }
  private ruled = false;
  /** Under a house rule some boons would mean nothing: another one is paid instead. */
  private rule(run: Run) {
    this.ruled = true; const ids = run.law?.ids ?? [], idle = new Set<BoonId>(); if (ids.includes("dash")) for (const b of ["lamp", "door"] as const) idle.add(b); if (ids.includes("dark")) idle.add("lamp"); if (!idle.size) return;
    const used = new Set(this.list.flatMap((o) => o.deed.pays)), spare = BOON_IDS.filter((b) => !used.has(b) && !idle.has(b));
    for (const o of this.list) o.deed.pays = o.deed.pays.map((b) => (idle.has(b) ? spare.shift() ?? b : b));
  }
  step(run: Run, dt: number) {
    if (!this.ruled) this.rule(run);
    const still = this.held(run); this.pace = 1;
    for (const o of this.list) {
      const q = o.deed; if (o.done) { q.hot += dt; continue; }
      if (still) { if (q.held) this.drop(run, o); continue; }
      if (!q.met && Math.hypot(run.px - o.x, run.py - o.y) < 200) q.met = true;
      this[q.id](run, o, q, dt);
    }
    if (this.boons.length) this.work(run, dt);
  }
  private hour(run: Run, o: Work, q: Deed, dt: number) {
    const inside = Math.hypot(run.px - o.x, (run.py - o.y) * 1.5) < HOUR.r; q.held = inside;
    if (!inside) { q.t = Math.max(0, q.t - dt * HOUR.back); q.k = q.t / HOUR.time; return; }
    const tick = Math.floor(q.t); q.t += dt; q.k = Math.min(1, q.t / HOUR.time); if (Math.floor(q.t) !== tick) run.sound?.play("tick");
    if ((q.dx -= dt) <= 0) { q.dx = HOUR.foes; this.company(run, o.x, o.y, 2 + Math.floor(run.wave / 3)); }
    if (q.t >= HOUR.time) this.finish(run, o);
  }
  private weight(run: Run, o: Work, q: Deed, dt: number) {
    const clock = q.spots[0]; q.t -= dt;
    if (!q.held) { if (q.t <= 0 && Math.hypot(run.px - o.x, run.py - o.y) < 18) { q.held = true; q.met = true; run.sound?.play("key"); run.onEvent("deed", "lift", o); } return; }
    if (run.dashT > 0) { this.drop(run, o); return; }
    o.x = run.px; o.y = run.py; q.dx = run.ability.foot.x; q.dy = run.ability.foot.y; this.pace = LEAD.pace; const far = Math.hypot(clock.x - run.px, clock.y - run.py); q.k = Math.max(q.k, Math.min(0.99, 1 - far / 700));
    if (far < LEAD.reach) { q.held = false; o.x = clock.x; o.y = clock.y; clock.on = true; this.finish(run, o); }
  }
  private drop(run: Run, o: Work) { const q = o.deed; if (q.id !== "weight") return; if (q.held && run.rules >= 5) { o.x = q.dx; o.y = q.dy; } q.held = false; // off a flight it comes down where he last stood, never on a roof
    q.t = LEAD.drop; run.sound?.play("slam"); run.burst(o.x, o.y, "#8a7a68", 6, 60, "smoke"); }
  private minute(run: Run, o: Work, q: Deed, dt: number) {
    // state 0: stands and winds itself up. 1: runs. 2: out of breath.
    const dx = o.x - run.px, dy = o.y - run.py, d = Math.hypot(dx, dy) || 1; q.t -= dt;
    if (d < MINUTE.touch && (q.state !== 1 || q.t < MINUTE.run - 0.25)) {
      q.n++; q.k = q.n / MINUTE.times; run.sound?.play("tick"); run.burst(o.x, o.y - 6, "#ffd25c", 10, 90, "coin");
      if (q.n >= MINUTE.times) { this.finish(run, o); return; }
      run.onEvent("deed", "caught", o); q.state = 1; q.t = MINUTE.run; this.steer(run, o, q, dx / d, dy / d); return;
    }
    if (q.state === 0) { if (d < MINUTE.sees) { q.state = 1; q.t = MINUTE.run; this.steer(run, o, q, dx / d, dy / d); } return; }
    if (q.state === 2) { if (q.t <= 0) q.state = d < MINUTE.sees * 1.3 ? 1 : 0; if (q.state === 1) { q.t = MINUTE.run; this.steer(run, o, q, dx / d, dy / d); } return; }
    if (q.t <= 0) { q.state = 2; q.t = MINUTE.rest; return; }
    const v = MINUTE.speed * (1 + q.n * MINUTE.faster) * dt; if (run.col.move(o, q.dx * v, q.dy * v, 6) || Math.floor((q.t + dt) * 4) !== Math.floor(q.t * 4)) this.steer(run, o, q, dx / d, dy / d);
  }
  /** Away from whoever is after it, along whichever street is open the longest. */
  private steer(run: Run, o: Work, q: Deed, ax: number, ay: number) {
    let best = -99; for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); let free = 0; while (free < 6 && !run.col.circleBlocked(o.x + x * (free + 1) * 14, o.y + y * (free + 1) * 14, 6)) free++;
      const s = free * 0.45 + (x * ax + y * ay) * 1.6 + (x * q.dx + y * q.dy) * 0.5 - (free < 2 ? 4 : 0); if (s > best) { best = s; q.dx = x; q.dy = y; }
    }
  }
  private scales(run: Run, o: Work, q: Deed, dt: number) {
    q.spots.forEach((s, i) => {
      const on = Math.hypot(run.px - s.x, (run.py - s.y) * 1.4) < SCALES.r; s.on = on; s.k = on ? s.k + dt / SCALES.time : Math.max(0, s.k - dt * 2); q.k = Math.max(q.spots[0].k, q.spots[1].k);
      if (s.k < 1 || o.done) return; q.n = i; const other = q.spots[1 - i], kind = run.rng.weighted(run.waveDef.pool); // the other side gets up
      run.addEnemy(kind, other.x, other.y, { elite: true }); run.burst(other.x, other.y - 8, BOONS[q.pays[1 - i]].color, 16, 100, "shard"); this.finish(run, o, q.pays[i]);
    });
  }
  private round(run: Run, o: Work, q: Deed, dt: number) {
    if (q.n) { q.t -= dt; if (q.t <= 0) { q.n = 0; q.k = 0; for (const s of q.spots) s.on = false; run.sound?.play("thud"); run.onEvent("deed", "late", o); } }
    for (const [i, s] of q.spots.entries()) {
      s.k = Math.max(0, s.k - dt); if (s.on || Math.hypot(run.px - s.x, run.py - s.y) > ROUND.touch) continue;
      if (!q.n) q.t = ROUND.time; s.on = true; s.k = 1; q.n++; q.k = q.n / ROUND.bells; run.sound?.play(`note:${i}`);
      run.particles.push({ x: s.x, y: s.y - 18, vx: 0, vy: 0, life: 0.45, max: 0.45, color: "#ffd25c", size: 34, kind: "ring" });
      if (q.n >= ROUND.bells) { this.finish(run, o); return; }
    }
  }
  private lamps(run: Run, o: Work, q: Deed, dt: number) {
    for (const [i, s] of q.spots.entries()) {
      if (s.on) continue; const here = Math.hypot(run.px - s.x, (run.py - s.y) * 1.3) < LAMPS.r; s.k = here ? s.k + dt / LAMPS.time : Math.max(0, s.k - dt); if (s.k < 1) continue;
      s.on = true; s.k = 1; q.n++; q.k = q.n / LAMPS.n; run.sound?.play(`lamp:${i}`); run.burst(s.x, s.y - 34, "#ffe2a0", 12, 70); if (q.n >= LAMPS.n) { this.finish(run, o); return; }
      this.company(run, s.x, s.y, 3 + Math.floor(run.wave / 3));
    }
  }
  /** Somebody noticed: whoever the wave has, a street's width away and never in a wall. */
  private company(run: Run, x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) {
      const a = run.rng.range(0, Math.PI * 2), ex = x + Math.cos(a) * 190, ey = y + Math.sin(a) * 150; if (run.col.circleBlocked(ex, ey, 8) || run.flow.at(ex, ey) > 40) continue;
      run.addEnemy(run.rng.weighted(run.waveDef.pool), ex, ey, { shield: run.wave > 1 && run.rng.chance(0.25) ? run.rng.pick(run.affinity) : null }); break;
    }
  }
  private finish(run: Run, o: Work, boon = o.deed.pays[0]) {
    o.done = true; o.deed.k = 1; o.deed.held = false; o.deed.took = boon; this.pace = 1; this.boons.push(boon); run.blessings.push(BOONS[boon].name);
    run.score += DEED_SCORE * run.heat; run.sound?.play("chest"); run.shake = Math.min(1, run.shake + 0.2); run.burst(o.x, o.y - 14, BOONS[boon].color, 26, 130, "coin");
    run.particles.push({ x: o.x, y: o.y - 6, vx: 0, vy: 0, life: 0.6, max: 0.6, color: BOONS[boon].color, size: 130, kind: "ring" }); run.onEvent("deed", "done", o);
  }

  // ---------------------------------------------------------------- the boons
  has(b: BoonId) { return this.boons.includes(b); }
  private kills = -1; private count = 0; private stood = 0; private ran = 0; private doorT = 0; private dashed = false; private caps = -1; private paid = 0; private lampT = 0; private near = false; private lit = 0;
  /** 0..1 for the small bar under its picture: how far the next one is, or whether it is working right now. */
  gauge(b: BoonId) {
    return b === "stroke" ? this.count / BOON.stroke.every : b === "still" ? Math.min(1, this.stood / BOON.still.after) : b === "late" ? Math.min(1, this.ran / BOON.late.after) : b === "door" ? 1 - Math.max(0, this.doorT) / BOON.door.cd : b === "lamp" ? (this.near ? 1 : 0) : 1;
  }
  /** What is on right now, for the picture: standing long enough, running long enough, next to a lamp. */
  on(b: BoonId) { return b === "still" ? this.stood >= BOON.still.after : b === "late" ? this.ran >= BOON.late.after : b === "lamp" ? this.near : b === "door" ? this.doorT <= 0 : true; }
  private might(run: Run) { return 1 + run.wave * 0.1; }
  private work(run: Run, dt: number) {
    const before = run.src; run.src = "boon"; const dash = run.dashT > 0;
    if (this.has("stroke")) {
      if (this.kills < 0) this.kills = run.fallen; this.count += run.fallen - this.kills; this.kills = run.fallen;
      if (this.count >= BOON.stroke.every) { this.count %= BOON.stroke.every; const b = BOON.stroke; run.ring(run.px, run.py - 4, b.r * run.stats.area, 320, b.damage * this.might(run), null, "#ffd25c", { width: 8, knock: b.knock, src: "boon" }); run.sound?.play("toll"); }
    }
    if (this.has("lead") && this.dashed && !dash) { const b = BOON.lead; run.ring(run.px, run.py, b.r * run.stats.area, 380, b.damage * this.might(run), null, "#e0c8b0", { width: 7, knock: b.knock, src: "boon", smash: true }); run.burst(run.px, run.py, "#8a7a68", 8, 80, "smoke"); }
    if (this.has("door")) { this.doorT -= dt; if (this.dashed && !dash && this.doorT <= 0) { this.doorT = BOON.door.cd; run.dashCd = Math.min(run.dashCd, 0); run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#c08aff", size: 30, kind: "ring" }); } }
    this.dashed = dash;
    if (this.has("still")) {
      const b = BOON.still; this.stood = run.moving || dash ? 0 : this.stood + dt;
      if (this.stood >= b.after) run.eachEnemyNear(run.px, run.py, b.r + 12, (e) => { if (!e.def.boss && !e.def.structure && (e.x - run.px) ** 2 + (e.y - run.py) ** 2 < b.r * b.r) { e.slow = Math.max(e.slow, b.slow); e.slowT = Math.max(e.slowT, 0.25); } });
    }
    if (this.has("late")) {
      const b = BOON.late; this.ran = run.moving || dash ? this.ran + dt : 0;
      if (this.ran >= b.after) { this.pace *= b.speed; const r = run.stats.pickup * b.gems; if (run.tick % 6 === 0) for (const p of run.pickups) if (p.kind === "xp" && !p.pulled && p.age > 0.25 && (p.x - run.px) ** 2 + (p.y - run.py) ** 2 < r * r) p.pulled = true; }
    }
    if (this.has("lamp")) {
      if ((this.lampT -= dt) <= 0) { this.lampT = 0.2; this.near = this.lampAt(run); }
      this.lit = this.near ? this.lit + dt : 0; if (this.near) for (const s of run.skills) s.cd -= dt * BOON.lamp.haste;
    }
    if (this.has("change")) {
      this.paid -= dt; if (this.caps < 0) this.caps = run.caps;
      if (run.caps > this.caps && this.paid <= 0) { this.paid = BOON.change.gap; this.fling(run, run.px, run.py - 12, BOON.change.r, BOON.change.damage, "coin"); } this.caps = run.caps;
    }
    run.src = before;
  }
  private lampAt(run: Run) {
    const r = BOON.lamp.r; for (const o of this.list) if (o.deed.id === "lamps") for (const s of o.deed.spots) if (s.on && Math.hypot(s.x - run.px, s.y - run.py) < r) return true;
    this.posts ??= run.map.props.filter((p) => p.kind === "lamp"); return this.posts.some((p) => Math.abs(p.x - run.px) < r && (p.x - run.px) ** 2 + (p.y - run.py) ** 2 < r * r);
  }
  private posts: { x: number; y: number }[] | null = null;
  private fling(run: Run, x: number, y: number, range: number, damage: number, kind: "coin" | "shard") {
    const e = run.nearest(x, y, range); if (!e) return; const d = Math.hypot(e.x - x, e.y - 8 - y) || 1, before = run.src;
    run.shots.push({ kind, x, y, vx: ((e.x - x) / d) * 260, vy: ((e.y - 8 - y) / d) * 260, r: 5, damage: damage * this.might(run), el: null, life: 1, pierce: 0, hit: new Set(), hostile: false, t: 0, src: "boon", ghost: true }); run.src = before;
  }
  /** Something in the street broke. */
  broke(run: Run, x: number, y: number) { if (this.has("boards")) this.fling(run, x, y - 6, BOON.boards.r, BOON.boards.damage, "shard"); }
}
