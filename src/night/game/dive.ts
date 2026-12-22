// The Depths: the rules of the dive. No clock and no endless horde: a run goes room by room, down through branching
// floors. Step into a room and the grates fall; clear it, take what its door promised, pick the next door. Every
// fifth room is a boss hall, and under it waits a camp with a lift: ride up with the loot, or go deeper.
// All of it runs inside Run.step on the run's own dice, so replays and saves work like in the city.
import { BOSS_CYCLE, waveDef, type EnemyKind, type Rarity } from "../data/content";
import { generateDepths, type Gate, type Reward, type Room, type Secret } from "../world/depths";
import { T, TILE, idx } from "../world/map";
import type { Run } from "./run";
import type { Enemy, Pickup } from "./types";

// Who guards which floor. Their health follows the city's boss ladder by place, not by name, so the curve is the same.
export const DEPTHS_BOSSES: EnemyKind[] = ["gatorking", "ratking", "mothmother", "scrapjaw", "madamenine", "dogcatcher", "fatcat", "silverback", "pigeonqueen", "landlord"];
export const ROOMS_PER_FLOOR = 5;
export const ROOM_NAME: Record<Room["kind"], string> = { camp: "CAMP", fight: "AMBUSH", elite: "THE DEN", flood: "OVERFLOW", nest: "NESTS", vault: "THE VAULT", boss: "BOSS HALL" };
export const REWARD_NAME: Record<Reward, string> = { none: "", skill: "Level up", arcana: "Arcana", gear: "Gear", pearl: "Sewer Pearls", caps: "Caps", heal: "Healing" };

export type Surge = { x: number; y: number; w: number; h: number; dx: number; dy: number; t: number; tick: number; hitPlayer: boolean }; // pixels; t < 0 is the warning
export type Offer = { kind: "soup" | "chest" | "reroll"; label: string; cost: number; x: number; y: number; hold: number; sold: boolean };
export const SURGE_WARN = 1.5, SURGE_FLOW = 2.3;
const HOLD = 0.8, VALVE_HOLD = 0.45, VALVE_CD = 9;

export class Dive {
  floor = 0;
  rooms: Room[] = [];
  gates: (Gate & { open: boolean; k: number })[] = []; // k: 0 shut .. 1 open, for the picture
  secrets: (Secret & { open: boolean; k: number })[] = []; // k: 0 walled up .. 1 rubble gone, for the picture
  found = 0; // cells opened this run
  cur!: Room;
  state: "calm" | "fight" | "clear" = "calm";
  cleared = new Set<number>();
  path: number[] = [];
  pulses: number[] = []; // enemies still to come, per push
  pulseT = 0;
  roomT = 0;
  surge: Surge | null = null;
  surgeT = 0;
  valveCd = 0;
  valveHold = 0;
  offers: Offer[] = [];
  shaft: { x: number; y: number; k: number } | null = null; // the way to the next floor, once the boss is down
  private bait: Pickup | null = null; // the vault's chest: lifting it springs the trap

  constructor(private run: Run) { this.setup(); }

  /** Rooms cleared so far plus the one being played: what the HUD calls depth. */
  get depth() { return this.run.wave + 1; }
  get left() {
    let n = this.pulses.reduce((a, b) => a + b, 0);
    for (const e of this.run.enemies) if (!e.dead) n++;
    return n;
  }

  private setup() {
    const m = this.run.map.dive!;
    this.rooms = m.rooms;
    this.gates = m.gates.map((g) => ({ ...g, open: false, k: 0 }));
    for (const g of this.gates) this.shut(g, true);
    this.secrets = m.secrets.map((s) => ({ ...s, open: false, k: 0 }));
    this.cur = this.rooms[0]; this.path = [0]; this.cleared.clear();
    this.state = "calm"; this.pulses = []; this.surge = null; this.shaft = null; this.bait = null;
    this.offers = [];
    this.openExits();
    if (this.floor > 0) this.pitchCamp();
  }
  private shut(g: Gate, v: boolean) { this.run.col.setTiles(g.x, g.y, g.w, g.h, v ? 1 : 0); this.run.flow.setTiles(g.x, g.y, g.w, g.h, !v); }
  private breakIn(s: Secret) {
    for (const [x, y, w, h, t] of [[s.x, s.y, s.w, s.h, T.Chamber], [s.gx, s.gy, 1, 3, T.Tunnel]]) {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.run.map.tiles[idx(i, j)] = t;
      this.run.col.setTiles(x, y, w, h, 0); this.run.flow.setTiles(x, y, w, h, true);
    }
  }
  /** A dash or a blast at (x, y): cracked walls it reaches come down and show the cell behind them. */
  crack(x: number, y: number, r: number) {
    const run = this.run;
    for (const s of this.secrets) {
      const wx = (s.gx + 0.5) * TILE, wy = (s.gy + 1.5) * TILE;
      if (s.open || s.room !== this.cur.id || Math.abs(wx - x) > r + 13 || Math.abs(wy - y) > r + 24) continue;
      s.open = true; this.breakIn(s); this.found++;
      run.shake = Math.max(run.shake, 0.6); run.sound?.play("slam"); run.sound?.play("chest");
      for (let i = 0; i < 3; i++) run.burst(wx, (s.gy + i) * TILE + 8, i % 2 ? "#8a6a5a" : "#5a4a48", 9, 90, "shard");
      run.burst(wx, wy, "#8a8090", 8, 40, "smoke");
      const cx = (s.x + s.w / 2) * TILE, cy = (s.y + s.h / 2) * TILE;
      if (s.loot === "stash") { run.drop("chest", cx, cy, 0); run.pickups[run.pickups.length - 1].rarity = run.wave >= 8 ? "epic" : "rare"; for (let i = 0; i < 3; i++) run.drop("caps", cx + (i - 1) * 14, cy + 18, 3 + Math.round(run.wave * 0.5)); }
      if (s.loot === "pearls") for (let i = 0; i < 2 + this.floor; i++) run.dropMat("pearl", cx + run.rng.range(-20, 20), cy + run.rng.range(-14, 18), 1);
      if (s.loot === "spring") { for (let i = 0; i < 3; i++) run.drop("heal", cx + (i - 1) * 16, cy, 30); run.gainXp(run.needed() * 0.5 / run.stats.xp); }
      run.score += 500 * run.heat;
      run.onEvent("toast", s.loot === "stash" ? "A WALLED-OFF STASH" : s.loot === "pearls" ? "PEARLS IN THE DARK" : "A HIDDEN SPRING");
    }
  }
  private openExits() { for (const g of this.gates) if (g.from === this.cur.id && !g.open) { g.open = true; this.shut(g, false); } }

  // The camp under a boss hall: the lift up, and three things to buy with the caps found on the way.
  private pitchCamp() {
    const run = this.run, r = this.cur, y = (r.y + r.h * 0.5) * TILE, cx = (r.x + r.w / 2) * TILE, price = 1 + this.floor * 0.5;
    run.exfil = { x: cx - 128, y, left: Infinity, channel: 0 };
    const o = (kind: Offer["kind"], label: string, cost: number, x: number) => this.offers.push({ kind, label, cost: Math.round(cost * price), x, y, hold: 0, sold: false });
    o("soup", "Hot soup: half your health", 25, cx + 44); o("reroll", "2 rerolls", 20, cx + 92); o("chest", "A rare find", 60, cx + 140);
  }

  /** A free spot in the room, away from the player: every arrival down here uses it. */
  spot(min = 110): { x: number; y: number } {
    const { run, cur: r } = this;
    let best = { x: run.px, y: run.py }, bd = -1;
    for (let i = 0; i < 24; i++) {
      const x = (r.x + 1.5 + run.rng.next() * (r.w - 3)) * TILE, y = (r.y + 2 + run.rng.next() * (r.h - 3.5)) * TILE;
      if (run.col.circleBlocked(x, y, 9)) continue;
      const d = Math.hypot(x - run.px, y - run.py);
      if (d >= min) return { x, y };
      if (d > bd) { bd = d; best = { x, y }; }
    }
    return best;
  }

  private inside(r: Room, pad = 1.6) { const x = this.run.px / TILE, y = this.run.py / TILE; return x > r.x && x < r.x + r.w && y > r.y + pad && y < r.y + r.h; }

  private enter(r: Room) {
    const run = this.run;
    // The grates fall behind the player; the doors not taken stay shut for good.
    for (const g of this.gates) if (g.open) { g.open = false; this.shut(g, true); }
    run.exfil = null; this.offers = [];
    this.cur = r; this.path.push(r.id); this.roomT = 0; this.surge = null; this.surgeT = 5; this.valveCd = 0;
    this.state = "fight";
    run.startWave(this.floor * ROOMS_PER_FLOOR + r.row - 1);
    run.shake = Math.max(run.shake, 0.5); run.sound?.play("boss");
    if (r.kind === "boss") return; // startWave brought the boss
    run.onEvent("room", ROOM_NAME[r.kind], r);
    const w = run.wave;
    let n = Math.min(110, Math.round((15 + w * 3.4) * (0.85 + run.heat * 0.15)));
    if (r.kind === "elite") {
      n = Math.round(n * 0.45);
      for (let i = 0; i < 2 + Math.floor(w / 6); i++) { const p = this.spot(130); run.addEnemy(this.pickKind(true), p.x, p.y, { elite: true, shield: w > 1 && run.rng.chance(0.5) ? run.rng.pick(run.affinity) : null }); }
    }
    if (r.kind === "nest") {
      n = Math.round(n * 0.4);
      for (let i = 0; i < 3 + Math.min(2, Math.floor(w / 6)); i++) { const p = this.nestSpot(); const e = run.addEnemy("nest", p.x, p.y); e.max = e.hp *= 1 + w * 0.22; e.cd = 1 + i; }
    }
    if (r.kind === "vault") {
      run.drop("chest", (r.x + r.w / 2) * TILE, (r.y + r.h / 2) * TILE, 0);
      this.bait = run.pickups[run.pickups.length - 1];
      this.bait.rarity = "epic"; this.bait.vx = this.bait.vy = 0;
      return;
    }
    const k = 3 + (w >= 5 ? 1 : 0) + (w >= 11 ? 1 : 0);
    this.pulses = Array.from({ length: k }, () => Math.max(2, Math.round(n / k)));
    this.pulseT = 0.8;
  }
  private nestSpot() {
    let p = this.spot(120);
    for (let i = 0; i < 12 && this.run.enemies.some((e) => e.kind === "nest" && Math.hypot(e.x - p.x, e.y - p.y) < 110); i++) p = this.spot(100);
    return p;
  }
  // The crowd down here is a few waves ahead of the city's in kinds (not in strength): variety from the first room.
  private pickKind(big = false): EnemyKind {
    const pool = waveDef(this.run.wave + 4, "depths").pool;
    if (!big) return this.run.rng.weighted(pool);
    const strong = pool.filter(([k]) => !["rat", "roach", "moth", "chihuahua", "skunk", "bandit"].includes(k));
    return strong.length ? this.run.rng.weighted(strong) : "hound";
  }
  private push(n: number) {
    const run = this.run, shield = run.wave < 2 ? 0 : Math.min(0.5, 0.1 + run.wave * 0.03), elite = run.waveDef.elite;
    while (n > 0) {
      const kind = this.pickKind(), at = this.spot(), size = kind === "roach" || kind === "moth" ? 5 : kind === "rat" ? 3 : 1;
      for (let i = 0; i < size && n > 0; i++, n--) {
        const x = at.x + run.rng.range(-12, 12), y = at.y + run.rng.range(-10, 10), ok = !run.col.circleBlocked(x, y, 6);
        run.addEnemy(kind, ok ? x : at.x, ok ? y : at.y, { elite: run.rng.chance(elite), shield: run.rng.chance(shield) ? run.rng.pick(run.affinity) : null });
      }
    }
  }

  private clear() {
    const run = this.run, r = this.cur;
    this.state = "clear"; this.cleared.add(r.id); this.surge = null;
    if (r.kind !== "boss") for (const q of run.pickups) q.pulled = true;
    for (const s of run.shots) if (s.hostile) s.life = 0;
    run.telegraphs = [];
    run.score += 400 * (run.wave + 1) * run.heat;
    const x = (r.x + r.w / 2) * TILE, y = (r.y + r.h / 2) * TILE;
    if (r.kind === "boss") { this.shaft = { x, y: (r.y + r.h - 6) * TILE, k: 0 }; run.onEvent("roomclear", "THE WAY DOWN IS OPEN", r); return; }
    this.openExits();
    run.sound?.play("chest");
    run.onEvent("roomclear", "ROOM CLEARED", r);
    run.particles.push({ x: run.px, y: run.py - 6, vx: 0, vy: 0, life: 0.7, max: 0.7, color: "#8ff0c8", size: 240, kind: "ring" });
    const twice = r.kind === "elite" || r.kind === "nest";
    // Every room is worth most of a level; a "level up" door gives one on top, right away.
    run.later(0.5, () => run.gainXp((run.needed() * (r.reward === "skill" ? 1.7 : 0.7)) / run.stats.xp));
    if (r.kind !== "vault") this.pay(r.reward, x, y, twice ? 1.6 : 1);
    if (twice) this.chest(x + 26, y, run.wave >= 7 ? "rare" : "uncommon");
  }
  private chest(x: number, y: number, rarity: Rarity) {
    const run = this.run;
    if (run.col.circleBlocked(x, y, 8)) { x = run.px; y = run.py - 20; }
    run.drop("chest", x, y, 0); const p = run.pickups[run.pickups.length - 1]; p.rarity = rarity; p.pulled = true;
  }
  private pay(what: Reward, x: number, y: number, k: number) {
    const run = this.run, n = (v: number) => Math.max(1, Math.round(v * k));
    if (what === "arcana") run.later(1.1, () => run.openArcana());
    if (what === "gear") this.chest(x, y, run.wave >= 9 ? "epic" : "rare");
    if (what === "heal") { run.heal(run.stats.maxHp * 0.35 * k); run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#7ee08a", size: 60, kind: "flash" }); }
    if (what === "caps") for (let i = 0; i < 6; i++) { run.drop("caps", run.px, run.py - 10, n(3 + run.wave * 0.6)); run.pickups[run.pickups.length - 1].pulled = true; }
    if (what === "pearl") { run.dropMat("pearl", run.px, run.py - 12, n(1 + this.floor)); run.pickups[run.pickups.length - 1].pulled = true; }
  }

  step(dt: number) {
    const run = this.run;
    this.roomT += dt; this.valveCd -= dt;
    for (const s of this.secrets) if (s.open && s.k < 1) s.k = Math.min(1, s.k + dt * 3);
    for (const g of this.gates) g.k += ((g.open ? 1 : 0) - g.k) * Math.min(1, dt * (g.open ? 5 : 14));
    // Through a door: the room beyond takes over as soon as the player stands in it.
    if (this.state !== "fight") {
      for (const id of this.cur.next) if (this.inside(this.rooms[id])) { this.enter(this.rooms[id]); return; }
      this.camp(dt); if (this.shaft) this.fall(dt);
      return;
    }
    const r = this.cur;
    // Nobody gets out of a shut room, whoever flies or walks through walls included.
    const x0 = (r.x + 1) * TILE, x1 = (r.x + r.w - 1) * TILE, y0 = (r.y + 1) * TILE, y1 = (r.y + r.h) * TILE - 6;
    for (const e of run.enemies) if (!e.dead && !e.def.boss) {
      if (e.def.flying || e.def.phasing) { e.x = Math.max(x0, Math.min(x1, e.x)); e.y = Math.max(y0, Math.min(y1, e.y)); }
      else if (e.x < x0 - 24 || e.x > x1 + 24 || e.y < y0 - 24 || e.y > y1 + 24) { const p = this.spot(); e.x = p.x; e.y = p.y; }
    }
    if (this.bait) {
      this.bait.age = Math.min(this.bait.age, 1);
      if (run.pickups.includes(this.bait) && this.bait.age >= 0) return;
      // The chest is gone: the bins and the walls wake up.
      this.bait = null; run.onEvent("toast", "IT WAS A TRAP"); run.shake = 1;
      for (let i = 0; i < 3 + Math.floor(run.wave / 4); i++) { const p = this.spot(80), e = run.addEnemy("mimic", p.x, p.y); e.state = 2; }
      this.pulses = [Math.round(8 + run.wave * 1.5)]; this.pulseT = 1.5;
    }
    if (r.kind === "boss") {
      if (run.boss) return;
      for (const e of run.enemies) if (!e.dead) { e.dead = true; run.burst(e.x, e.y - 6, "#8a7a68", 6, 60, "smoke"); } // the crew scatters
      this.clear(); return;
    }
    // The next push comes when the last one is nearly gone, or after a while in any case.
    let alive = 0, nests = 0;
    for (const e of run.enemies) if (!e.dead) { if (e.kind === "nest") nests++; else alive++; }
    this.pulseT -= dt;
    if (this.pulses.length && (this.pulseT <= 0 || (alive <= 3 && this.pulseT < 14))) { this.push(this.pulses.shift()!); this.pulseT = 16; }
    else if (!this.pulses.length && !alive && !nests && this.roomT > 1.2) this.clear();
    this.surges(dt);
  }

  // Flood water: a warning along the banks, then a wall of it that sweeps everyone off their feet, enemies most of all.
  // Overflow rooms do it on their own; in every room with a channel the valves let the player do it to them.
  private surges(dt: number) {
    const run = this.run, r = this.cur, c = r.channel;
    if (!c || this.state !== "fight") return;
    if (r.kind === "flood" && !this.surge && (this.surgeT -= dt) <= 0) { this.flood(); this.surgeT = Math.max(7, 12 - run.wave * 0.25); }
    let on = false;
    for (const v of r.valves) if (Math.hypot(run.px - v.x, (run.py - v.y) * 1.3) < 15) on = true;
    this.valveHold = on && this.valveCd <= 0 && !this.surge ? this.valveHold + dt : 0;
    if (this.valveHold > VALVE_HOLD) { this.valveHold = 0; this.valveCd = VALVE_CD; this.flood(); if (this.surge) (this.surge as Surge).t = -0.55; run.sound?.play("chest"); }
    const s = this.surge;
    if (!s) return;
    const was = s.t; s.t += dt;
    if (s.t < 0) return;
    if (was < 0) { run.shake = Math.max(run.shake, 0.7); run.sound?.play("boss"); }
    if (s.t > SURGE_FLOW) { this.surge = null; return; }
    // The front runs down the channel first; only what it has reached gets swept.
    const len = s.dx ? s.w : s.h, front = Math.min(1, s.t / 0.55) * len;
    const wet = (x: number, y: number) => { if (x < s.x || x > s.x + s.w || y < s.y || y > s.y + s.h) return false; const a = s.dx ? (s.dx > 0 ? x - s.x : s.x + s.w - x) : s.dy > 0 ? y - s.y : s.y + s.h - y; return a <= front; };
    if (wet(run.px, run.py) && run.dashT <= 0) {
      const p = { x: run.px, y: run.py }; run.col.move(p, s.dx * 95 * dt, s.dy * 95 * dt, 6); run.px = p.x; run.py = p.y;
      if (!s.hitPlayer) { s.hitPlayer = true; run.src = "flood"; run.hurtPlayer((run.stats.maxHp * 0.1) / (1 + run.wave * 0.035), { x: run.px - s.dx * 20, y: run.py - s.dy * 20 }); run.src = ""; }
    }
    s.tick -= dt; const hit = s.tick <= 0; if (hit) s.tick = 0.3;
    for (const e of run.enemies) {
      if (e.dead || e.def.flying || e.def.structure || e.def.phasing || !wet(e.x, e.y)) continue;
      const k = (e.def.boss ? 0 : 1500 * dt) / Math.sqrt(e.def.mass);
      e.vx += s.dx * k; e.vy += s.dy * k;
      if (hit) { run.src = "flood"; run.dealDamage(e, 9 * run.waveScale(), null, { noCrit: true }); run.src = ""; }
    }
  }
  private flood() {
    const c = this.cur.channel!, m = 2.5 * TILE;
    this.surge = { x: c.x * TILE - (c.dy ? m : 0), y: c.y * TILE - (c.dx ? m : 0), w: c.w * TILE + (c.dy ? m * 2 : 0), h: c.h * TILE + (c.dx ? m * 2 : 0), dx: c.dx, dy: c.dy, t: -SURGE_WARN, tick: 0, hitPlayer: false };
  }

  private camp(dt: number) {
    const run = this.run;
    for (const o of this.offers) {
      if (o.sold) continue;
      const on = Math.hypot(run.px - o.x, (run.py - o.y) * 1.3) < 17;
      if (!on || run.caps < o.cost || (o.kind === "soup" && run.hp >= run.stats.maxHp)) { o.hold = 0; continue; }
      o.hold += dt;
      if (o.hold < HOLD) continue;
      o.sold = true; run.caps -= o.cost; run.sound?.play("chest");
      if (o.kind === "soup") run.heal(run.stats.maxHp * 0.5);
      if (o.kind === "reroll") run.rerolls += 2;
      if (o.kind === "chest") this.chest(o.x, o.y + 18, run.wave >= 9 ? "epic" : "rare");
      run.onEvent("toast", o.label.toUpperCase());
    }
  }
  private fall(dt: number) {
    const s = this.shaft!, run = this.run;
    s.k = Math.min(1, s.k + dt * 1.6);
    if (s.k < 1 || Math.hypot(run.px - s.x, (run.py - s.y) * 1.4) > 20) return;
    for (const q of run.pickups.slice()) { q.age = -999; run.collect(q); if (run.phase !== "play") { run.pickups = run.pickups.filter((p) => p !== q); return; } } // nothing earned stays behind
    this.floor++;
    run.setMap(generateDepths(run.seed, this.floor));
    this.setup();
    run.heal(run.stats.maxHp * 0.2);
    run.onEvent("floor", run.districtName(), this.floor);
  }
}

/** Nests: brood pods that spit out vermin until someone breaks them. */
export function updateNest(run: Run, e: Enemy) {
  if (e.cd > 0) return;
  e.cd = Math.max(2.6, 5 - run.wave * 0.12);
  let n = 0; for (const o of run.enemies) if (!o.dead) n++;
  if (n > 55) return;
  e.flash = 0.1;
  const kind: EnemyKind = run.rng.chance(0.6) ? "roach" : run.wave > 6 ? "plaguerat" : "rat";
  for (let i = 0; i < (kind === "roach" ? 4 : 2); i++) { const a = run.rng.range(0, Math.PI * 2), x = e.x + Math.cos(a) * 20, y = e.y + Math.sin(a) * 14; if (!run.col.circleBlocked(x, y, 5)) run.addEnemy(kind, x, y); }
}
export const slotHp = (i: number, hp: (k: EnemyKind) => number) => hp(BOSS_CYCLE[i % BOSS_CYCLE.length]) / hp(DEPTHS_BOSSES[i % DEPTHS_BOSSES.length]);
