// Crossings: what a run carries over from the other two worlds. Keepsakes and a wound night are packed before the start and
// written into the log as event 20 at tick 0, so a replay and a suspended night come out the same; works travel with the
// gear. A run with neither has no Crossings at all and plays bit for bit as it did before they existed.
// Everything here runs inside Run.step. Where things stand is drawn from dice of their own.
import { Rng } from "../core/rng";
import { KEEPS, WOUND, type KeepId } from "../data/bell";
import { SLOTS } from "../data/content";
import { WORKS_IDS, type WorksId } from "../data/works";
import { generateDepths } from "../world/depths";
import { MAP_H, MAP_W, T, TILE, idx, type CityMap } from "../world/map";
import { dialAt } from "../world/tower";
import { PACTS, type Pact } from "./dive";
import { MOVEMENTS } from "./tower";
import { tollItem } from "./workshop";
import type { Enemy } from "./types";
import type { Run } from "./run";

export type ThingKind = "strongbox" | "stone" | "clock" | "font" | "crate";
/** Something that stands there and waits for a paw. t: seconds since it was used, below 0 as long as nobody has. */
export type Thing = { kind: ThingKind; keep: KeepId; x: number; y: number; hold: number; need: number; t: number; gone: boolean; pact?: Pact };
export const STROKE_EVERY = 13, HELD = 13;
const REACH = 25, WISER = { token: 5, crowkey: 6 };
/** The private parts of the other two worlds a crossing starts in. */
type Lift = { floor: number; setup(): void };
type Climb = { floor: number; open(n: { goal: string; reward: string; works: string }): void; stairsUp(): void; state: string; roster: unknown[]; plates: unknown[]; pedestals: unknown[] };

export class Crossings {
  packed = new Set<KeepId>();
  wound = false;
  things: Thing[] = [];
  /** Seconds the street clock still holds everybody, for the picture. */
  held = 0; heldAt = { x: 0, y: 0 };
  n: Record<WorksId, number> = { clock: 0, tide: 0, neon: 0 };
  beat = 0; // seconds of the strike that is being wound
  rang = -9; burst = -9; washed = -9; // when the works last went off
  private cool = { tide: 0, neon: 0 }; private hurt = 0; private dashed = -99;
  private levels = 0; private told = false;
  private map: CityMap | null = null; private laid = false; private landed = false;
  private bell = { floor: -1, t: 0, x: 0, y: 0 }; private ball = -1;
  private foe: Enemy | null = null; private vans = new WeakSet<object>();

  constructor(private run: Run) { this.dress(); }
  has(id: KeepId) { return this.packed.has(id); }
  get fused() { return this.n.clock > 0 && this.n.tide > 0 && this.n.neon > 0; }
  private dress() { for (const w of WORKS_IDS) this.n[w] = 0; for (const s of SLOTS) { const w = this.run.gear[s]?.works; if (w) this.n[w]++; } }

  /** What was packed. The two that move the start do it here, before the first step. */
  unpack(bits: number) {
    const run = this.run;
    for (const k of KEEPS) if (bits & (1 << k.bit) && k.to === run.stage) this.packed.add(k.id);
    this.wound = !!(bits & WOUND);
    if (this.has("token") && run.dive) {
      const d = run.dive as unknown as Lift;
      d.floor = 1; run.setMap(generateDepths(run.seed, 1)); d.setup();
      run.exfil = null; run.district = 1; this.levels = WISER.token; // the liftman does not wait for somebody who has only just come down
    }
    if (this.has("crowkey") && run.tower) {
      const t = run.tower as unknown as Climb;
      t.floor = 3; t.open({ goal: "weights", reward: "none", works: "none" });
      run.enemies = []; t.roster = []; t.plates = []; t.state = "landing"; t.stairsUp(); // nobody has to be beaten for a landing one climbs into through the window
      t.pedestals = run.rng.shuffle([...MOVEMENTS]).slice(0, 3).map((m, i) => ({ m, x: run.tower!.dial.cx + (i - 1) * 74, y: run.tower!.dial.cy + 62 + (i === 1 ? 14 : 0), hold: -0.8 }));
      this.levels = WISER.crowkey;
    }
    run.flow.update(run.px, run.py);
  }

  step(dt: number) {
    const run = this.run;
    if (run.map !== this.map) { this.map = run.map; this.things = []; }
    if (!this.laid) { this.laid = true; if (run.stage === "city") this.street(); }
    if (this.levels && !this.told && run.time > 0.3) { this.told = true; this.say(run.dive ? "token" : "crowkey"); }
    if (this.levels && run.time > 1.6 && run.phase === "play") { this.levels--; run.gainXp((run.needed() - run.xp + 0.01) / run.stats.xp); }
    if (run.stage === "city") this.van(); else if (run.dive) this.below(dt); else if (run.tower?.state === "landing" && !this.landed) this.landing();
    this.keeper();
    for (const q of this.things) {
      if (q.t >= 0) { q.t += dt; continue; }
      const on = !q.gone && Math.hypot(run.px - q.x, (run.py - q.y) * 1.3) < REACH && !(q.kind === "font" && run.hp >= run.stats.maxHp);
      q.hold = on ? q.hold + dt : Math.max(0, q.hold - dt * 2);
      if (q.hold >= q.need) this.use(q);
    }
    if (this.held > 0) this.held -= dt;
    this.works(dt);
  }

  // ---------------------------------------------------------------- where things stand
  private thing(kind: ThingKind, keep: KeepId, x: number, y: number, need: number, pact?: Pact) { this.things.push({ kind, keep, x, y, hold: 0, need, t: -1, gone: false, pact }); }
  /** Pavement, a square or a lawn within walking distance, with room around it and away from everything else that stands there. */
  private spot(rng: Rng, min: number, max: number, wide: number) {
    const { run } = this, s = run.map.spawn;
    for (let i = 0; i < 700; i++) {
      const a = rng.range(0, Math.PI * 2), d = rng.range(min, max), tx = Math.floor((s.x + Math.cos(a) * d) / TILE), ty = Math.floor((s.y + Math.sin(a) * d) / TILE);
      if (tx < 6 || ty < 6 || tx > MAP_W - 7 || ty > MAP_H - 7) continue;
      const x = tx * TILE + 8, y = ty * TILE + 8, t = run.map.tiles[idx(tx, ty)];
      if (t !== T.Plaza && t !== T.Sidewalk && t !== T.Grass && t !== T.Path) continue;
      let free = true; for (let k = -wide; k <= wide && free; k += 14) if (run.col.circleBlocked(x + k, y, 9) || run.col.circleBlocked(x + k, y + 18, 9) || run.col.circleBlocked(x + k, y - 12, 7)) free = false;
      if (!free || run.marks.near(x, y, 170) || run.objectives.some((o) => Math.hypot(o.x - x, o.y - y) < 150) || this.things.some((q) => Math.hypot(q.x - x, q.y - y) < 260)) continue;
      return { x, y };
    }
    return null;
  }
  private street() {
    const rng = new Rng((this.run.seed ^ 0x7011be11) >>> 0);
    if (this.has("cellkey")) { const p = this.spot(rng, 260, 820, 14); if (p) this.thing("strongbox", "cellkey", p.x, p.y, 1); }
    if (this.has("watch")) { const p = this.spot(rng, 220, 700, 14); if (p) this.thing("clock", "watch", p.x, p.y, 0.8); }
    if (this.has("tooth")) {
      const p = this.spot(rng, 300, 1000, 56);
      if (p) rng.shuffle(PACTS.filter((q) => !q.hp || this.run.stats.maxHp > q.hp + 40)).slice(0, 3).forEach((pact, i) => this.thing("stone", "tooth", p.x + (i - 1) * 46, p.y + (i === 1 ? 10 : 0), 1.1, pact));
    }
  }
  /** The first landing of the climb: what the crane has let down, and the font the tide has filled. */
  private landing() {
    const { run } = this, d = run.tower!.dial, p = dialAt(d, 12, 0.72); this.landed = true;
    if (this.has("hook")) this.thing("crate", "hook", p.x + (this.has("tide") ? 44 : 0), p.y, 0.7);
    if (this.has("tide")) this.thing("font", "tide", p.x - (this.has("hook") ? 44 : 0), p.y, 0.8);
  }

  // ---------------------------------------------------------------- what they do
  private say(keep: KeepId | "wound") { this.run.onEvent("crossing", keep); }
  private flash(x: number, y: number, color: string, size = 150) { this.run.particles.push({ x, y, vx: 0, vy: 0, life: 0.6, max: 0.6, color, size, kind: "ring" }, { x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, color, size: 50, kind: "flash" }); }
  private use(q: Thing) {
    const { run } = this; q.t = 0;
    if (q.kind === "strongbox") {
      run.drop("chest", q.x, q.y + 16, 0); run.pickups[run.pickups.length - 1].rarity = run.wave >= 8 ? "epic" : "rare";
      run.drop("key", q.x - 14, q.y + 12, 1); for (let i = 0; i < 6; i++) run.drop("caps", q.x + (i - 2.5) * 7, q.y + 14, 3 + Math.round(run.wave * 0.5));
      run.sound?.play("slam"); run.burst(q.x, q.y - 14, "#ffd25c", 22, 110, "coin"); this.flash(q.x, q.y - 10, "#ffcf6a");
    }
    if (q.kind === "clock") {
      this.held = HELD; this.heldAt = { x: q.x, y: q.y }; run.sound?.play("gong"); run.shake = Math.max(run.shake, 0.5); this.flash(q.x, q.y - 24, "#9ad8ff", 700);
      for (const e of run.enemies) { if (e.dead || Math.hypot(e.x - run.px, e.y - run.py) > 460) continue; if (e.def.boss) { e.slow = Math.max(e.slow, 0.4); e.slowT = Math.max(e.slowT, HELD / 2); } else e.stun = Math.max(e.stun, HELD); }
      for (const s of run.shots) if (s.hostile) s.life = 0;
    }
    if (q.kind === "stone") {
      for (const o of this.things) if (o.kind === "stone" && o !== q) o.gone = true;
      const p = q.pact!; p.apply(run, { gift: (what: "epic" | "pearls") => this.gift(what) } as Parameters<Pact["apply"]>[1]);
      run.recompute(); run.hp = Math.min(run.hp, run.stats.maxHp); run.blessings.push(p.name);
      run.sound?.play("c:pact"); run.shake = Math.max(run.shake, 0.6); this.flash(q.x, q.y - 12, p.color); run.onEvent("toast", `${p.name.toUpperCase()} · ${p.give.toUpperCase()}`);
    }
    if (q.kind === "font") { run.heal(run.stats.maxHp); run.sound?.play("glug"); run.burst(q.x, q.y - 16, "#6ad8ff", 24, 90); this.flash(run.px, run.py - 10, "#6ad8ff"); }
    if (q.kind === "crate") {
      run.drop("chest", q.x, q.y + 14, 0); run.pickups[run.pickups.length - 1].rarity = "rare";
      for (let i = 0; i < 8; i++) run.drop("caps", q.x + (i - 3.5) * 6, q.y + 12, 4 + Math.round(run.wave * 0.5));
      run.sound?.play("crack"); run.burst(q.x, q.y - 10, "#a07a58", 20, 110, "shard"); this.flash(q.x, q.y - 10, "#ff9a4a");
    }
    this.say(q.keep);
  }
  private gift(what: "epic" | "pearls") {
    const { run } = this;
    if (what === "epic") { run.drop("chest", run.px, run.py - 24, 0); const p = run.pickups[run.pickups.length - 1]; p.rarity = "epic"; p.pulled = true; }
    else { run.dropMat("pearl", run.px, run.py - 12, 4); run.pickups[run.pickups.length - 1].pulled = true; }
  }
  private van() {
    const x = this.run.exfil; if (!x || !this.has("seconds") || this.vans.has(x)) return;
    this.vans.add(x); x.left += 13; this.say("seconds");
  }
  private below(dt: number) {
    const { run } = this, d = run.dive!;
    if (this.has("ball") && d.fires.length && this.ball !== d.floor * 20 + d.cur.id && d.state === "fight") {
      this.ball = d.floor * 20 + d.cur.id; const f = d.fires.filter((q) => !q.lit).sort((a, b) => Math.hypot(a.x - run.px, a.y - run.py) - Math.hypot(b.x - run.px, b.y - run.py))[0];
      if (f) { f.hold = 9; this.say("ball"); }
    }
    if (!this.has("clapper")) return;
    if (this.bell.t > 0) { // the stroke first, then the wall
      if ((this.bell.t -= dt) <= 0) { d.crack(this.bell.x, this.bell.y, 4); this.say("clapper"); }
      return;
    }
    if (d.state !== "clear" || this.bell.floor === d.floor) return;
    const s = d.secrets.find((q) => !q.open && q.room === d.cur.id); if (!s) return;
    this.bell = { floor: d.floor, t: 0.7, x: (s.gx + 0.5) * TILE, y: (s.gy + 1.5) * TILE }; run.sound?.play("gong"); this.flash(run.px, run.py - 12, "#e8a83a", 260);
  }
  /** A wound night: the keepers have slept badly. They hold out longer and pay in all three materials. */
  private keeper() {
    if (!this.wound) return;
    const { run } = this, f = run.boss ?? (run.tower?.goal === "mirror" ? run.rivals.foe?.e ?? null : null);
    if (f && f !== this.foe) { this.foe = f; if (run.duo?.fell) return; const o = run.second; if (o) { o.max *= 1.35; o.hp *= 1.35; } f.max *= 1.35; f.hp *= 1.35; this.say("wound"); return; }
    if (!this.foe?.dead) return;
    const { x, y } = this.foe; this.foe = null;
    run.dropMat("pearl", x - 22, y + 6, 2); run.dropMat("cog", x + 22, y + 6, 2); run.dropMat("neon", x, y + 20, 1);
    if (!run.rng.chance(0.25)) return;
    const it = tollItem(run.rng, 1 + run.wave * 2 + run.rng.between(0, 3), run.rng.pick(SLOTS), run.rng.pick(WORKS_IDS), { mode: "nightshift", seed: run.seed, wave: run.wave + 1 });
    run.found.push(it); const cur = run.gear[it.slot], equipped = run.better(it, cur);
    if (equipped) { run.gear[it.slot] = it; run.recompute(); }
    run.sound?.play("chest"); run.onEvent("item", "", { item: it, equipped, jackpot: false });
  }

  // ---------------------------------------------------------------- works
  private works(dt: number) {
    const { run, n } = this; this.dress(); this.cool.tide -= dt; this.cool.neon -= dt;
    const S = run.waveScale(), hit = run.hurtT > this.hurt + 0.05, dash = run.lastDash !== this.dashed; this.hurt = Math.max(0, run.hurtT); this.dashed = run.lastDash;
    const as = (src: string, fn: () => void) => { const was = run.src; run.src = src; run.srcMark(); fn(); run.srcTag(src); run.src = was; };
    if (n.clock) {
      // It waits with the hammer raised until somebody is there to be struck.
      this.beat = Math.min(STROKE_EVERY, this.beat + dt);
      if (this.beat >= STROKE_EVERY && run.nearest(run.px, run.py, 150)) {
        const all = this.fused, r = (76 + n.clock * 8) * (all ? 1.35 : 1); this.beat = 0; this.rang = run.time; run.sound?.play(all ? "gong" : "clink");
        as("clockwork", () => run.ring(run.px, run.py - 4, r, 300, (10 + 5 * n.clock) * S * (all ? 1.4 : 1), null, "#ffcf6a", { width: 6, knock: 80, stun: 0.4 }));
        if (all) { run.eachEnemyNear(run.px, run.py, r, (e) => { if (!e.def.boss && !e.def.structure && Math.hypot(e.x - run.px, e.y - run.py) < r) e.freeze = Math.max(e.freeze, 1.1); }); for (const q of run.pickups) if (q.kind !== "heal" && q.kind !== "relic" && Math.hypot(q.x - run.px, q.y - run.py) < 280) q.pulled = true; }
      }
    }
    if (n.tide && hit && this.cool.tide <= 0) {
      this.cool.tide = 11 - n.tide; this.washed = run.time; run.sound?.play("whoosh");
      as("tidework", () => run.ring(run.px, run.py - 4, 84 + n.tide * 6, 260, (4 + 3 * n.tide) * S, null, "#8ff0c8", { width: 9, knock: 280, slow: 0.35 }));
    }
    if (n.neon && dash && run.lastDash >= 0 && this.cool.neon <= 0) {
      this.cool.neon = 6 - n.neon * 0.5; this.burst = run.time; const x = run.px, y = run.py - 4, r = 36 + n.neon * 4, dmg = (12 + 5 * n.neon) * S;
      run.particles.push({ x, y: y - 6, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#ff6ae0", size: r * 1.4, kind: "ring" });
      as("neonwork", () => run.later(0.35, () => run.explode(x, y, r, dmg, "volt", false)));
    }
  }
}
/** Only a run with works on its gear starts with crossings; packing (event 20) adds them to any other. */
export const crossingsFor = (run: Run) => (SLOTS.some((s) => run.gear[s]?.works) ? new Crossings(run) : null);
