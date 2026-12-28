// The Depths: the rules of the dive. No clock and no endless horde: a run goes room by room, down through branching
// floors. Step into a room and the grates fall; clear it, take what its door promised, pick the next door. Every
// fifth room is a boss hall, and under it waits a camp with a lift: ride up with the loot, or go deeper.
// All of it runs inside Run.step on the run's own dice, so replays and saves work like in the city.
import { ARCANA_IDS } from "../data/arcana";
import { BOSS_CYCLE, DWELLERS, waveDef, type EnemyKind, type Rarity } from "../data/content";
import { generateDepths, type Gate, type Reward, type Room, type Secret } from "../world/depths";
import { T, TILE, idx } from "../world/map";
import { Rng } from "../core/rng";
import type { Run } from "./run";
import type { Enemy, Pickup } from "./types";
import { Finds } from "./finds";
import { Nooks } from "./nooks";

// Who guards which floor. Their health follows the city's boss ladder by place, not by name, so the curve is the same.
export const DEPTHS_BOSSES: EnemyKind[] = ["gatorking", "broodmother", "mothmother", "scrapjaw", "madamenine", "dogcatcher", "fatcat", "silverback", "pigeonqueen", "landlord", "ratking"];
export const ROOMS_PER_FLOOR = 5;
export const ROOM_NAME: Record<Room["kind"], string> = { camp: "CAMP", fight: "AMBUSH", elite: "THE DEN", flood: "OVERFLOW", nest: "NESTS", vault: "THE VAULT", altar: "THE IDOL", dark: "BLACKOUT", boss: "BOSS HALL", clock: "ON THE HOUR", tide: "HIGH WATER", bells: "THREE BELLS", steps: "WHAT THE PUDDLE SAW", lodger: "SOMEBODY LIVES HERE" };
export const REWARD_NAME: Record<Reward, string> = { none: "", skill: "Level up", arcana: "Arcana", gear: "Gear", pearl: "Sewer Pearls", caps: "Caps", heal: "Healing" };

export type Surge = { x: number; y: number; w: number; h: number; dx: number; dy: number; t: number; tick: number; hitPlayer: boolean; mine?: boolean }; // pixels; t < 0 is the warning; `mine`: whistled for by the player, a train on any floor
export type Offer = { kind: "soup" | "chest" | "reroll"; label: string; cost: number; x: number; y: number; hold: number; sold: boolean };
/** A bargain with the stone cat: something for the whole run, paid for the whole run. One per idol. */
export type Pact = { id: string; name: string; give: string; take: string; color: string; hp?: number; apply: (r: Run, d: Dive) => void };
export const PACTS: Pact[] = [
  { id: "fangs", name: "Blood Fangs", give: "+30% damage", take: "-25 max health", color: "#ff5a5a", hp: 25, apply: (r) => { r.bless.damage += 0.3; r.bless.hp -= 25; } },
  { id: "paws", name: "Too Many Paws", give: "+1 projectile", take: "skills recharge 12% slower", color: "#ffb84a", apply: (r) => { r.bless.multi += 1; r.bless.haste -= 0.12; } },
  { id: "eyes", name: "Hollow Eyes", give: "+35% area", take: "-3 armor", color: "#5ad8ff", apply: (r) => { r.bless.area += 0.35; r.bless.armor -= 3; } },
  { id: "bones", name: "Feather Bones", give: "+20% speed", take: "-20 max health", color: "#a8f0e0", hp: 20, apply: (r) => { r.bless.speed += 0.2; r.bless.hp -= 20; } },
  { id: "stomach", name: "Stone Stomach", give: "+60 max health", take: "-10% speed", color: "#7ee08a", apply: (r) => { r.bless.hp += 60; r.bless.speed -= 0.1; r.recompute(); r.heal(60); } },
  { id: "hunger", name: "The Hunger", give: "2 level-ups", take: "-20 max health", color: "#c39bff", hp: 20, apply: (r) => { r.bless.hp -= 20; for (const t of [0.6, 1.2]) r.later(t, () => r.gainXp((r.needed() * 1.02) / r.stats.xp)); } },
  { id: "hoard", name: "Cursed Hoard", give: "an epic chest", take: "-10% damage", color: "#ffd25c", apply: (r, d) => { r.bless.damage -= 0.1; d.gift("epic"); } },
  { id: "pearls", name: "Drowned Gold", give: "Sewer Pearls", take: "half your health, now", color: "#e8f4ff", apply: (r, d) => { r.hp = Math.max(1, r.hp * 0.5); d.gift("pearls"); } },
];
export type Stone = { pact: Pact; x: number; y: number; hold: number };
export type Fire = { x: number; y: number; lit: boolean; hold: number; tick: number };
export const PACT_HOLD = 1.1, FIRE_HOLD = 0.55;
export const SURGE_WARN = 1.5, SURGE_FLOW = 2.3;
const HOLD = 0.8, VALVE_HOLD = 0.45, VALVE_CD = 9;

// Every lower floor has a thing of its own that serves whoever understands it, the player or the crowd.
// Burrows (Rat Warrens): in at one, out at the other, and nobody follows. Vents (Old Mains): they hiss, then scald.
// The plughole (The Outfall): opens now and then and drags everything on foot into one heap.
export type Toy = { kind: "burrow" | "vent" | "plug"; x: number; y: number; t: number; hot: number };
export const VENT_WARN = 1, VENT_BLOW = 0.8, VENT_R = 40, PLUG_WARN = 1.1, PLUG_OPEN = 3, PLUG_R = 170, BURROW_CD = 2.5;
const VENT_EVERY = 6.4, PLUG_EVERY = 12;
export class Dive {
  floor = 0;
  rooms: Room[] = [];
  gates: (Gate & { open: boolean; k: number })[] = []; // k: 0 shut .. 1 open, for the picture
  secrets: (Secret & { open: boolean; k: number })[] = []; // k: 0 walled up .. 1 rubble gone, for the picture
  pacts = 0; // bargains struck with the idol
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
  stones: Stone[] = []; // the idol's three bargains
  fires: Fire[] = []; // the braziers of a dark room
  toys: Toy[] = []; // what this floor plays with; t counts to the next time, hot is the time left of it (a burrow: until it opens again)
  gloom = 0; // 0 lamps on .. 1 pitch black, for the picture
  shaft: { x: number; y: number; k: number } | null = null; // the way to the next floor, once the boss is down
  private bait: Pickup | null = null; // the vault's chest: lifting it springs the trap
  finds: Finds; // what was carried out of the water (game/finds)
  nooks: Nooks; // side rooms and odd rooms (game/nooks)

  constructor(private run: Run) { this.finds = new Finds(run, this); this.nooks = new Nooks(run, this); this.setup(); }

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
    this.offers = []; this.stones = []; this.fires = []; this.toys = []; this.gloom = 0;
    this.nooks.lay();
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
    const run = this.run; this.nooks.burst(x, y, r);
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
      run.onEvent("note", "", this.floor);
    }
  }
  private openExits() { let n = 0; for (const g of this.gates) if (g.from === this.cur.id && !g.open) { g.open = true; this.shut(g, false); this.dust(g, 4, 26); n++; } this.nooks.openFor(this.cur.id); if (n) this.run.sound?.play("rattle"); }
  /** What a grate shakes loose when it moves. For the eye only. */
  private dust(g: { x: number; y: number }, n: number, v: number) { for (let i = 0; i < n * 2; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / n, life = 0.45 + ((i * 5) % 4) * 0.12; this.run.particles.push({ x: (g.x + 2) * TILE + s * (6 + k * 24), y: (g.y + 1) * TILE - 4, vx: s * v * (0.5 + k), vy: -6 - ((i * 7) % 5) * 3, life, max: life, color: i % 3 ? "#8a8498" : "#b8b0c4", size: 4 + ((i * 3) % 4), kind: "smoke" }); } }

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
    let fell = 0; for (const g of this.gates) if (g.open) { g.open = false; this.shut(g, true); this.dust(g, 7, 60); fell++; }
    if (fell) { run.sound?.play("slam"); run.sound?.play("rattle"); }
    this.nooks.shutAll(); this.nooks.shelves = [];
    run.exfil = null; this.offers = []; this.stones = []; this.fires = (r.fires ?? []).map((f) => ({ ...f, lit: false, hold: 0, tick: 0 }));
    this.cur = r; this.path.push(r.id); this.roomT = 0; this.surge = null; this.surgeT = 5; this.valveCd = 0;
    this.state = "fight"; this.toys = this.layToys(r);
    run.startWave(this.floor * ROOMS_PER_FLOOR + r.row - 1);
    run.shake = Math.max(run.shake, 0.5); if (r.kind !== "boss") run.sound?.play("c:room");
    this.finds.room();
    if (r.kind === "boss") return; // startWave brought the boss
    run.onEvent("room", r.kind === "flood" && this.rails ? "LAST TRAIN" : ROOM_NAME[r.kind], r);
    if (r.kind === "altar") {
      // Nobody fights in front of the idol: the doors stay open, and three stones wait for a paw.
      this.state = "clear"; this.cleared.add(r.id); this.openExits();
      const cx = (r.x + r.w / 2) * TILE, y = (r.y + r.h / 2) * TILE + 14;
      this.stones = run.rng.shuffle(PACTS.filter((p) => !p.hp || run.stats.maxHp > p.hp + 40)).slice(0, 3).map((pact, i) => ({ pact, x: cx + (i - 1) * 104, y: y + (i === 1 ? 16 : 0), hold: 0 }));
      return;
    }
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
    if (r.kind === "lodger") n = Math.round(n * 0.45);
    this.nooks.begin(r);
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
  /** Whoever happens to be about: what the side rooms and guests send for. */
  anyone() { return this.pickKind(); }
  /** The far side of the room, seen from the player; null where there is none (Folding Door). */
  farSide(): { x: number; y: number } | null {
    const run = this.run, r = this.cur; if (this.nooks.inside || !this.inside(r, 0.5)) return null;
    const cx = (r.x + r.w / 2) * TILE, cy = (r.y + r.h / 2) * TILE + 4, dx = cx - run.px, dy = cy - run.py, l = Math.hypot(dx, dy), a = l < 24 ? (run.face > 0 ? 0 : Math.PI) : Math.atan2(dy, dx), R = Math.max(l, 110);
    for (let k = 0; k < 40; k++) {
      const s = R - (k >> 2) * 14, b = a + [0, 0.35, -0.35, 0.7][k & 3], x = cx + Math.cos(b) * s, y = cy + Math.sin(b) * s * 0.8;
      if (x > (r.x + 1.5) * TILE && x < (r.x + r.w - 1.5) * TILE && y > (r.y + 2) * TILE && y < (r.y + r.h - 1.5) * TILE && Math.hypot(x - run.px, y - run.py) > 80 && !run.col.circleBlocked(x, y, 9)) return { x, y };
    }
    return null;
  }
  /** The last train again, wherever the player happens to look (Conductor's Whistle). It knows who called it. */
  callTrain(ax: number, ay: number) {
    const run = this.run, r = this.cur, m = 2.6 * TILE, flat = Math.abs(ax) >= Math.abs(ay);
    this.surge = { x: flat ? r.x * TILE : run.px - m, y: flat ? run.py - m : r.y * TILE, w: flat ? r.w * TILE : m * 2, h: flat ? m * 2 : r.h * TILE, dx: flat ? Math.sign(ax) || 1 : 0, dy: flat ? 0 : Math.sign(ay) || 1, t: -0.6, tick: 0, hitPlayer: true, mine: true };
  }
  /** What a bargain pays out on the spot. */
  gift(what: "epic" | "pearls") {
    const run = this.run;
    if (what === "epic") this.chest(run.px, run.py - 24, "epic");
    else { run.dropMat("pearl", run.px, run.py - 12, 4 + this.floor * 2); run.pickups[run.pickups.length - 1].pulled = true; }
  }
  private bargain(dt: number) {
    const run = this.run;
    for (const s of this.stones) {
      const on = Math.hypot(run.px - s.x, (run.py - s.y) * 1.3) < 19;
      s.hold = on ? s.hold + dt : Math.max(0, s.hold - dt * 3);
      if (s.hold < PACT_HOLD) continue;
      this.stones = [];
      s.pact.apply(run, this); run.recompute(); run.hp = Math.min(run.hp, run.stats.maxHp); run.blessings.push(s.pact.name); this.pacts++;
      run.sound?.play("c:pact"); run.shake = Math.max(run.shake, 0.6);
      run.particles.push({ x: s.x, y: s.y - 10, vx: 0, vy: 0, life: 0.7, max: 0.7, color: s.pact.color, size: 170, kind: "ring" }, { x: s.x, y: s.y - 14, vx: 0, vy: 0, life: 0.35, max: 0.35, color: s.pact.color, size: 60, kind: "flash" });
      run.onEvent("toast", `${s.pact.name.toUpperCase()} · ${s.pact.give.toUpperCase()}`);
      return;
    }
  }
  // Pitch black. A brazier catches when the player stands by it: a burst of fire, then a ring of light that burns
  // whatever comes close. With all four lit the lamps come back and everything in the room is dazzled.
  private torches(dt: number) {
    const run = this.run, S = run.waveScale();
    for (const f of this.fires) {
      if (!f.lit) {
        const on = Math.hypot(run.px - f.x, (run.py - f.y) * 1.3) < 24;
        f.hold = on ? f.hold + dt : Math.max(0, f.hold - dt * 2);
        if (f.hold < FIRE_HOLD) continue;
        f.lit = true; f.tick = 0.5; run.sound?.play("chest"); run.shake = Math.max(run.shake, 0.35);
        run.src = "brazier"; run.explode(f.x, f.y - 6, 78, 30 * S, "fire", false); run.src = "";
        if (this.fires.some((q) => !q.lit)) continue;
        run.src = "brazier"; for (const e of run.enemies) if (!e.dead) run.dealDamage(e, 40 * S, null, { stun: 2, noCrit: true }); run.src = "";
        run.particles.push({ x: run.px, y: run.py - 10, vx: 0, vy: 0, life: 0.8, max: 0.8, color: "#ffe0a0", size: 420, kind: "ring" });
        run.shake = 1; run.onEvent("toast", "LET THERE BE LIGHT"); this.chest(f.x, f.y + 20, run.wave >= 7 ? "rare" : "uncommon");
      } else if ((f.tick -= dt) <= 0) {
        f.tick = 0.5; run.src = "brazier";
        run.eachEnemyNear(f.x, f.y, 60, (e) => { if (Math.hypot(e.x - f.x, e.y - f.y) < 56 + e.r) run.dealDamage(e, 8 * S, "fire", { noCrit: true, quiet: true }); });
        run.src = "";
      }
    }
  }
  private nestSpot() {
    let p = this.spot(120);
    for (let i = 0; i < 12 && this.run.enemies.some((e) => e.kind === "nest" && Math.hypot(e.x - p.x, e.y - p.y) < 110); i++) p = this.spot(100);
    return p;
  }
  // The crowd down here is a few waves ahead of the city's in kinds (not in strength): variety from the first room.
  private pickKind(big = false): EnemyKind {
    const pool = waveDef(this.run.wave + 4, "depths", undefined, this.run.rules).pool, own = DWELLERS[this.floor % 5];
    // Every sixth or so is at home here; never more than four of them at once, so their moves stay readable.
    if (own && this.run.enemies.reduce((n, e) => n + (e.kind === own && !e.dead ? 1 : 0), 0) < 4) pool.push([own, pool.reduce((a, [, w]) => a + w, 0) * 0.2]);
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
    this.state = "clear"; this.cleared.add(r.id); this.surge = null; for (const q of this.toys) if (q.kind !== "burrow") { q.t = 99; q.hot = 0; }
    if (r.kind !== "boss") for (const q of run.pickups) q.pulled = true;
    for (const s of run.shots) if (s.hostile) s.life = 0;
    run.telegraphs = [];
    run.score += 400 * (run.wave + 1) * run.heat;
    this.nooks.end(r); this.finds.cleared(r.kind === "elite" || r.kind === "nest" || r.kind === "boss" || r.kind === "lodger");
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
    if (what === "arcana") run.later(1.1, () => (run.arcana.length < ARCANA_IDS.length ? run.openArcana() : this.chest(x, y, run.wave >= 9 ? "epic" : "rare")));
    if (what === "gear") this.chest(x, y, run.wave >= 9 ? "epic" : "rare");
    if (what === "heal") { run.heal(run.stats.maxHp * 0.35 * k); run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#7ee08a", size: 60, kind: "flash" }); }
    if (what === "caps") for (let i = 0; i < 6; i++) { run.drop("caps", run.px, run.py - 10, n(3 + run.wave * 0.6)); run.pickups[run.pickups.length - 1].pulled = true; }
    if (what === "pearl") { run.dropMat("pearl", run.px, run.py - 12, n(1 + this.floor)); run.pickups[run.pickups.length - 1].pulled = true; }
  }

  step(dt: number) {
    const run = this.run;
    this.roomT += dt; this.valveCd -= dt;
    const night = this.state === "fight" && this.fires.length ? 1 - this.fires.filter((f) => f.lit).length / this.fires.length : 0;
    this.gloom += (night - this.gloom) * Math.min(1, dt * 3);
    for (const s of this.secrets) if (s.open && s.k < 1) s.k = Math.min(1, s.k + dt * 3);
    for (const g of this.gates) g.k += ((g.open ? 1 : 0) - g.k) * Math.min(1, dt * (g.open ? 5 : 14));
    this.finds.step(dt); this.nooks.step(dt); if (run.phase !== "play") return;
    // Through a door: the room beyond takes over as soon as the player stands in it.
    if (this.state !== "fight") {
      for (const id of this.cur.next) if (this.inside(this.rooms[id])) { this.enter(this.rooms[id]); return; }
      this.camp(dt); this.bargain(dt); if (this.shaft) this.fall(dt);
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
      if (run.pickups.includes(this.bait) && this.bait.age >= 0) { if (this.surge) this.surges(dt); return; }
      // The chest is gone: the bins and the walls wake up.
      this.bait = null; run.onEvent("toast", "IT WAS A TRAP"); run.shake = 1;
      for (let i = 0; i < 3 + Math.floor(run.wave / 4); i++) { const p = this.spot(80), e = run.addEnemy("mimic", p.x, p.y); e.state = 2; }
      this.pulses = [Math.round(8 + run.wave * 1.5)]; this.pulseT = 1.5;
    }
    if (r.kind === "boss") {
      if (run.boss) { if (this.surge) this.surges(dt); return; }
      for (const e of run.enemies) if (!e.dead) { e.dead = true; run.burst(e.x, e.y - 6, "#8a7a68", 6, 60, "smoke"); } // the crew scatters
      this.clear(); return;
    }
    // The next push comes when the last one is nearly gone, or after a while in any case.
    let alive = 0, nests = 0;
    for (const e of run.enemies) if (!e.dead) { if (e.kind === "nest") nests++; else alive++; }
    this.pulseT -= dt;
    if (this.pulses.length && (this.pulseT <= 0 || (alive <= 3 && this.pulseT < 14))) { this.push(this.pulses.shift()!); this.pulseT = 16; }
    else if (!this.pulses.length && !alive && !nests && this.roomT > 1.2) this.clear();
    this.surges(dt); if (this.state === "fight") { this.torches(dt); this.play(dt); }
  }

  // Laid out with dice of their own, so nothing else in the room changes because of them.
  private layToys(r: Room): Toy[] {
    const kind = ([null, "burrow", "vent", "plug", null] as const)[this.floor % 5], run = this.run;
    if (!kind || r.channel || (r.kind !== "fight" && r.kind !== "elite" && r.kind !== "nest")) return [];
    const dice = new Rng((Math.imul(run.seed ^ 0x70f5, r.id * 2 + 3) ^ (this.floor * 0x9e37)) >>> 0), out: Toy[] = [];
    const lay = (x: number, y: number, apart: number) => {
      if (out.some((q) => Math.hypot(q.x - x, q.y - y) < apart) || run.col.circleBlocked(x, y, 18)) return false;
      for (const g of this.gates) if (Math.hypot((g.x + 2) * TILE - x, g.y * TILE - y) < 70) return false;
      out.push({ kind, x: Math.round(x), y: Math.round(y), t: 0, hot: 0 }); return true;
    };
    const want = kind === "burrow" ? 2 : kind === "vent" ? 4 : 1, wide = r.w * TILE, high = r.h * TILE;
    for (let i = 0; i < (kind === "vent" ? 150 : 90) && out.length < want; i++) { // other pillars leave less room: the last vents may stand closer
      if (kind === "plug") lay((r.x + r.w / 2) * TILE + dice.range(-40 - i, 40 + i), (r.y + r.h / 2) * TILE + dice.range(-24 - i, 24 + i), 0);
      else if (kind === "burrow") lay(r.x * TILE + wide * (out.length ? dice.range(0.7, 0.86) : dice.range(0.14, 0.3)), r.y * TILE + high * dice.range(0.26, 0.76), wide * 0.36);
      else lay(r.x * TILE + wide * dice.range(0.16, 0.84), r.y * TILE + high * dice.range(0.26, 0.78), Math.min(100, 190 - i));
    }
    if (kind === "burrow" && out.length < 2) return [];
    out.forEach((q, i) => { q.t = kind === "vent" ? 3 + (i * VENT_EVERY) / out.length : 5; });
    return out;
  }
  private play(dt: number) {
    const run = this.run, S = run.waveScale();
    /** What the floor does to the player: always a part of the whole, and never through a dash. */
    const hurt = (src: string, from: Toy) => { if (run.dashT > 0) return; run.src = src; run.hurtPlayer((run.stats.maxHp * 0.1) / (1 + run.wave * 0.035), { x: from.x, y: from.y }); run.src = ""; };
    for (const q of this.toys) {
      if (q.kind === "burrow") {
        q.hot = Math.max(0, q.hot - dt);
        if (q.hot > 0 || Math.hypot(run.px - q.x, (run.py - q.y) * 1.3) > 11) continue;
        const to = this.toys.find((o) => o !== q)!; q.hot = to.hot = BURROW_CD;
        run.burst(q.x, q.y - 4, "#8a6a44", 14, 80, "smoke"); run.px = to.x; run.py = to.y + 6; run.iframes = Math.max(run.iframes, 0.5);
        run.src = "burrow"; run.eachEnemyNear(to.x, to.y, 60, (e) => { if (!e.def.structure && Math.hypot(e.x - to.x, e.y - to.y) < 52 + e.r) run.dealDamage(e, 16 * S, null, { noCrit: true, stun: 0.6 }); }); run.src = "";
        run.burst(to.x, to.y - 4, "#b08a5a", 18, 120, "shard"); run.burst(to.x, to.y - 4, "#8a6a44", 14, 90, "smoke");
        run.particles.push({ x: to.x, y: to.y, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#ffd08a", size: 110, kind: "ring" });
        run.shake = Math.max(run.shake, 0.4); run.sound?.play("thud"); return;
      }
      const was = q.t; q.t -= dt;
      if (q.kind === "vent") {
        if (was > VENT_WARN && q.t <= VENT_WARN && Math.hypot(run.px - q.x, run.py - q.y) < 260) run.sound?.play("puff");
        if (q.t > 0) continue;
        if (was > 0) {
          q.hot = VENT_BLOW; run.shake = Math.max(run.shake, 0.25); run.sound?.play("spray");
          run.src = "vent"; run.eachEnemyNear(q.x, q.y, VENT_R + 20, (e) => { const d = Math.hypot(e.x - q.x, (e.y - q.y) * 1.25); if (e.def.structure || d > VENT_R + e.r * 0.5) return; if (!e.def.boss) { const k = 210 / Math.sqrt(e.def.mass) / (d || 1); e.vx += (e.x - q.x) * k; e.vy += (e.y - q.y) * k; } run.dealDamage(e, 26 * S, null, { noCrit: true }); }); run.src = "";
          if (Math.hypot(run.px - q.x, (run.py - q.y) * 1.25) < VENT_R - 2) hurt("vent", q);
        }
        if ((q.hot -= dt) <= 0) { q.hot = 0; q.t = VENT_EVERY - VENT_BLOW; }
        continue;
      }
      if (was > PLUG_WARN && q.t <= PLUG_WARN) run.sound?.play("glug");
      if (q.t > 0) continue;
      if (was > 0) { q.hot = PLUG_OPEN; run.sound?.play("inhale"); }
      // Everyone on foot goes round and in; the middle grinds.
      const bite = Math.floor(q.hot / 0.4) !== Math.floor((q.hot - dt) / 0.4), pull = (x: number, y: number, v: number) => { const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || 1, near = 1 - d / PLUG_R; return d > PLUG_R ? null : { d, x: (dx / d - (dy / d) * 0.7) * v * (0.5 + near), y: (dy / d + (dx / d) * 0.7) * v * (0.5 + near) }; };
      run.src = "plug";
      run.eachEnemyNear(q.x, q.y, PLUG_R, (e) => {
        if (e.def.flying || e.def.structure || e.def.phasing || e.def.boss) return;
        const f = pull(e.x, e.y, 900 / Math.sqrt(e.def.mass)); if (!f) return;
        e.vx += f.x * dt; e.vy += f.y * dt; if (bite && f.d < 30 + e.r * 0.5) run.dealDamage(e, 7 * S, null, { noCrit: true, quiet: true });
      });
      run.src = "";
      // Pull and swirl together stay below the slowest Stray's walk (83), so any straight line leads out.
      const f = run.dashT > 0 ? null : pull(run.px, run.py, 34);
      if (f) { const p = { x: run.px, y: run.py }; run.col.move(p, f.x * dt, f.y * dt, 6); run.px = p.x; run.py = p.y; if (bite && f.d < 20) hurt("plug", q); }
      if ((q.hot -= dt) <= 0) { q.hot = 0; q.t = PLUG_EVERY - PLUG_OPEN; }
    }
  }

  // Flood water: a warning along the banks, then a wall of it that sweeps everyone off their feet, enemies most of all.
  // Overflow rooms do it on their own; in every room with a channel the valves let the player do it to them.
  private surges(dt: number) {
    const run = this.run, r = this.cur, c = r.channel;
    if ((!c && !this.surge) || this.state !== "fight") return;
    if (c && r.kind === "flood" && !this.surge && (this.surgeT -= dt) <= 0) { this.flood(); this.surgeT = Math.max(7, 12 - run.wave * 0.25); }
    let on = false;
    for (const v of r.valves) if (Math.hypot(run.px - v.x, (run.py - v.y) * 1.3) < 15) on = true;
    this.valveHold = on && this.valveCd <= 0 && !this.surge ? this.valveHold + dt : 0;
    if (this.valveHold > VALVE_HOLD) { this.valveHold = 0; this.valveCd = VALVE_CD; this.flood(); if (this.surge) (this.surge as Surge).t = -0.55; run.sound?.play("chest"); }
    const s = this.surge;
    if (!s) return;
    const was = s.t; s.t += dt;
    if (s.t < 0) return;
    const rail = s.mine || this.rails;
    if (was < 0) { run.shake = Math.max(run.shake, 0.7); run.sound?.play(rail ? "train" : "boss"); }
    if (s.t > SURGE_FLOW) { this.surge = null; return; }
    // The front runs down the channel first; only what it has reached gets swept.
    const len = s.dx ? s.w : s.h, front = Math.min(1, s.t / 0.55) * len;
    const wet = (x: number, y: number) => { if (x < s.x || x > s.x + s.w || y < s.y || y > s.y + s.h) return false; const a = s.dx ? (s.dx > 0 ? x - s.x : s.x + s.w - x) : s.dy > 0 ? y - s.y : s.y + s.h - y; return a <= front; };
    if (!s.mine && wet(run.px, run.py) && run.dashT <= 0) {
      const p = { x: run.px, y: run.py }; run.col.move(p, s.dx * 95 * dt, s.dy * 95 * dt, 6); run.px = p.x; run.py = p.y;
      if (!s.hitPlayer) { s.hitPlayer = true; run.src = this.rails ? "train" : "flood"; run.hurtPlayer((run.stats.maxHp * 0.1) / (1 + run.wave * 0.035), { x: run.px - s.dx * 20, y: run.py - s.dy * 20 }); run.src = ""; }
    }
    s.tick -= dt; const hit = s.tick <= 0; if (hit) s.tick = 0.3;
    for (const e of run.enemies) {
      if (e.dead || e.def.flying || e.def.structure || e.def.phasing || !wet(e.x, e.y)) continue;
      const k = (e.def.boss ? 0 : 1500 * dt) / Math.sqrt(e.def.mass);
      e.vx += s.dx * k; e.vy += s.dy * k;
      if (hit) { run.src = s.mine ? "gadget" : this.rails ? "train" : "flood"; run.dealDamage(e, (s.mine ? (e.def.boss ? 9 : 18) : 9) * run.waveScale(), null, { noCrit: true }); run.src = ""; }
    }
  }
  /** On the Lost Line no water comes down the channel but the last train. Same rules, louder. */
  get rails() { return this.floor % 5 === 4; }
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
    if (s.k < 1 || (run.rules >= 3 && (run.dawn === "soon" || run.dawn === "open")) || Math.hypot(run.px - s.x, (run.py - s.y) * 1.4) > 20) return; // under the last keeper nobody falls before the page has asked
    for (const q of run.pickups.slice()) { q.age = -999; run.collect(q); if (run.phase !== "play") { run.pickups = run.pickups.filter((p) => p !== q); return; } } // nothing earned stays behind
    this.floor++;
    run.setMap(generateDepths(run.seed, this.floor));
    this.setup();
    run.heal(run.stats.maxHp * 0.2);
    run.district = this.floor % 5; run.onEvent("floor", run.districtName(), this.floor);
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
