// The Tower: the rules behind the right gate. Every floor is one round room, and a room lasts a stroke of the clock:
// thirteen seconds. When the bell goes, everything in it runs backwards: the crowd stands again, you stand at the door
// again, and whoever you were a moment ago walks the same steps once more and fights beside you. What you keep is your
// wounds, your loot and what you know. A room is solved when one single stroke, with all your former selves in it, does
// what the room asks for. Three rooms, then a keeper; and at the very top somebody who knows every move you make.
// All of it runs inside Run.step on the run's own dice, so replays and saves work like everywhere else.
import { ARCANA_IDS } from "../data/arcana";
import { BOSS_CYCLE, ENEMIES, waveDef, type EnemyKind, type Rarity, type Element } from "../data/content";
import type { Reward } from "../world/depths";
import { CLIMB, TOWER_NAMES, dialAt, generateTower, quarterOf, type Goal, type TowerMap, type Works } from "../world/tower";
import { TILE } from "../world/map";
import type { Offer } from "./dive";
import type { Run } from "./run";
import type { Enemy, OwnedSkill } from "./types";
import { REGULATOR_FROM, kinOn, kinShare, debut } from "./clockwork";
import { Hours } from "./hours";
import { Flame, Scales, Watch } from "./towergames";
import { windWinder, type Recall } from "./winder";

export const STROKE = 13, STROKES = 13, REWIND = 0.95;
const FORMER = 0.65; // what a former self's blows are worth
const HOLD = 0.55, REACH = 20, SHADES = 3, COMPANY = 4;
export const BREATH = 3; // twins: seconds between the first and the last of them
// Who keeps the bells on the way up; the slots of the boss ladder decide how much they can take, not their names.
export const TOWER_BOSSES: EnemyKind[] = ["pigeonqueen", "mothmother", "silverback", "madamenine", "scrapjaw", "landlord", "dogcatcher", "fatcat", "ratking"];
/** Who keeps the bell of a quarter: the bosses of the city take turns on the first two landings, and nobody but Perpetua
 *  keeps the twelfth stroke. All nine still come round, two to a climb. */
export const towerKeeper = (climb: number, quarter: number): EnemyKind => (quarter === 2 ? "winder" : TOWER_BOSSES[(climb * 2 + quarter) % TOWER_BOSSES.length]);
export const GOAL_NAME: Record<Goal, string> = { weights: "THE WEIGHTS", swarm: "CLEAR THE DIAL", winding: "WIND IT UP", relay: "RING THE CHANGES", twins: "IN ONE BREATH", boss: "THE KEEPER", mirror: "THE THIRTEENTH KEEPER", scales: "IN THE BALANCE", flame: "PASS IT ON", watch: "THE NIGHT WATCH", minute: "THE MINUTE THAT IS MISSING" };
export const GOAL_HINT: Record<Goal, string> = {
  weights: "Every plate must be held at the same time. Stand on one; whoever you were will stand there again.",
  swarm: "Nobody may be left standing when the bell goes.",
  winding: "Wind every wheel full within one stroke. Two of you turn twice as fast.",
  relay: "Ring the bells in order, all within one stroke.",
  twins: "They must fall within three seconds of each other, or they get up again.",
  boss: "No turning back in here. But every bell brings one more of you.",
  mirror: "This one knows every step you take. Your own footprints are after you.",
  scales: "Both pans must carry the same, and at least as much as they ask for. One of them has a head start.",
  flame: "Carry the flame to every lamp. It stays in one hand for three seconds, then somebody else has to take it.",
  watch: "The eye looks at whoever is nearest to the middle. Work the locks while it looks at somebody else.",
  minute: "Nobody counts it, so nobody is waiting for you. Sit down. Take a movement.",
};
export const WORKS_NAME: Record<Works, string> = { none: "", hand: "THE HAND CUTS", pendulum: "MIND THE WEIGHT", gears: "GEARS ON THE TRACK", counter: "COUNTERCLOCKWISE" };
export const TOWER_REWARD: Record<Reward, string> = { none: "", skill: "Level up", arcana: "Arcana", gear: "Gear", pearl: "Brass Cogs", caps: "Caps", heal: "Healing" };

/** Movements: clockwork for the whole climb. One of three after every keeper. There are thirteen, of course. */
export type Movement = { id: string; name: string; text: string; color: string };
export const MOVEMENTS: Movement[] = [
  { id: "mainspring", name: "Mainspring", text: "A stroke lasts 3 seconds longer", color: "#ffcf6a" },
  { id: "escapement", name: "Escapement", text: "Every bell heals you a little", color: "#7ee08a" },
  { id: "loud", name: "Loud Past", text: "Your former selves hit 40% harder", color: "#ff8a5a" },
  { id: "heavy", name: "Heavy Past", text: "Enemies near a former self are slowed", color: "#9ad8ff" },
  { id: "overwind", name: "Overwound", text: "+6% damage for every former self in the room", color: "#ff5a7a" },
  { id: "second", name: "Second Hand", text: "Former selves play one more of your skills", color: "#c39bff" },
  { id: "strike", name: "Striking Train", text: "A former self goes off like a bell when its time runs out", color: "#ffb04a" },
  { id: "sharp", name: "Sharp Hand", text: "The big hand cuts your enemies, in every room", color: "#e8f0ff" },
  { id: "borrowed", name: "Borrowed Minute", text: "Once per room a deadly hit only strikes the bell", color: "#5af0c0" },
  { id: "jewels", name: "Jewel Bearings", text: "Skills recharge 12% faster", color: "#ff6ad0" },
  { id: "firstlight", name: "First Light", text: "Nothing can touch you for 2 seconds after a bell", color: "#fff0a8" },
  { id: "change", name: "Loose Change", text: "Caps for every stroke you did not need", color: "#ffd25c" },
  { id: "tailwind", name: "Tailwind", text: "Every bell makes you faster until the room is solved", color: "#8af4ff" },
];
/** Somebody you were: the way you went, sample by sample (time, x, y, bits), and where on it they are now. */
export type Self = { n: number; rec: number[]; i: number; x: number; y: number; face: number; moving: boolean; dash: boolean; over: boolean; skills: OwnedSkill[]; castT: number; t: number;
  /** Seconds a Yesterhound still holds this one: it counts for nothing. turned: seconds it fights for Perpetua. */
  held: number; turned: number };
/** Somebody who can stand on something: n is 0 for you and the stroke for whoever you were. */
export type Person = { n: number; x: number; y: number };
/** One arrival of the room: who, where, when in the stroke. Once beaten it still comes back, but pays nothing more. */
type Entry = { kind: EnemyKind; x: number; y: number; at: number; elite: boolean; shield: Element | null; hp: number; paid: boolean; out: boolean; gone?: boolean }; // gone: stays down for the rest of the room
export type Plate = { x: number; y: number; on: number; k: number }; // on: how many stand on it, k: 0 up .. 1 down
export type Wheel = { x: number; y: number; p: number; by: number }; // p: 0 slack .. 1 wound
export type Bell = { x: number; y: number; rung: boolean; t: number };
export type Stair = { x: number; y: number; goal: Goal; reward: Reward; works: Works; hold: number };
export type Pedestal = { m: Movement; x: number; y: number; hold: number };
export type State = "stroke" | "rewind" | "keeper" | "clear" | "landing";
type Next = { goal: Goal; reward: Reward; works: Works };

export class Tower {
  floor = 0;
  dial!: TowerMap;
  goal: Goal = "weights";
  works: Works = "none";
  reward: Reward = "skill";
  state: State = "stroke";
  stroke = 1; // which stroke of this room is running, 1..13
  t = 0; // seconds into the stroke
  back = 0; // seconds into the rewind
  roomT = 0;
  selves: Self[] = [];
  shades: Self[] = []; // the mirror's: your own footprints
  rec: number[] = [];
  roster: Entry[] = [];
  plates: Plate[] = []; held = 0;
  wheels: Wheel[] = [];
  bells: Bell[] = []; private rungT = -9;
  breath = -1; // twins: seconds since the first of them fell
  stairs: Stair[] = [];
  offers: Offer[] = [];
  pedestals: Pedestal[] = [];
  owned = new Set<string>();
  /** For the report and the feats. */
  struck = 0; solved = 0; climbs = 0; best = 0; early = 0;
  mercy = 1; // softer after a thirteenth stroke for nothing
  scales: Scales | null = null; flame: Flame | null = null; watch: Watch | null = null; // the rooms of game/towergames
  hours: Hours;
  /** Seconds taken out of this stroke by a Second-Hand Dealer, and how far the clock has got with that. */
  stolen = 0; private short = 0;
  /** The hour that is painted wrong (0: none). Stand on it when the bell goes. */
  odd = 0; private slip = false; found = 0; jammed = 0;
  recall: Recall | null = null;
  /** Perpetua has her key on the axle: the hands turn and cut, whatever the time is. */
  turning: { wait: number; left: number; v: number; a: number; part: number; src: string } | null = null;
  met = new Set<EnemyKind>();
  private wound = 0; private quick = 0; private saved = false; private cut = 0; private from: number[] = [];

  constructor(private run: Run) { this.hours = new Hours(run, () => this.dial); this.open({ goal: "weights", reward: "skill", works: "none" }); }

  has(id: string) { return this.owned.has(id); }
  get quarter() { return quarterOf(this.floor); }
  get climb() { return Math.floor(this.floor / CLIMB); }
  get length() { return STROKE + (this.has("mainspring") ? 3 : 0) - this.short; }
  get left() { let n = 0; for (const e of this.run.enemies) if (!e.dead) n++; for (const r of this.roster) if (!r.out) n++; return n; }
  /** The hall a keeper fights in, in tiles (Run.spawnBoss). */
  get hall() { const d = this.dial; return { x: (d.cx - d.rx) / TILE, y: (d.cy - d.ry) / TILE, w: (d.rx * 2) / TILE, h: (d.ry * 2) / TILE }; }
  name() { return TOWER_NAMES[this.quarter]; }
  /** The wave of the city this floor is as hard as: five to a quarter, the keepers on the boss waves. */
  private hour(floor: number) { const f = floor % CLIMB; return Math.floor(floor / CLIMB) * 20 + (f === CLIMB - 1 ? 19 : Math.floor(f / 4) * 5 + (f % 4 === 3 ? 4 : f % 4)); }

  // ---------------------------------------------------------------- a room begins
  private open(n: Next) {
    const run = this.run, first = !this.dial;
    this.goal = n.goal; this.reward = n.reward; this.works = n.works;
    const map = generateTower(run.seed, this.floor, n.goal); this.dial = map.tower!;
    if (!first) run.setMap(map);
    this.stairs = []; this.offers = []; this.pedestals = []; this.selves = []; this.shades = []; this.rec = []; this.roster = [];
    this.plates = []; this.wheels = []; this.bells = []; this.held = 0; this.breath = -1; this.down = []; this.rungT = -9;
    this.stroke = 1; this.t = 0; this.roomT = 0; this.mercy = 1; this.saved = false; this.cut = 0;
    this.scales = null; this.flame = null; this.watch = null; this.odd = 0; this.slip = false; this.calm();
    run.exfil = null; this.windUp(0); this.hurry(0);
    run.district = this.quarter;
    if (n.goal === "minute") { run.enemies = []; run.shots = []; this.state = "landing"; this.sitDown(); run.onEvent("tower", GOAL_NAME[n.goal], n); return; }
    if (!first) run.startWave(this.hour(this.floor));
    if (n.goal === "boss" || n.goal === "mirror") { this.state = "keeper"; if (n.goal === "mirror") this.meet(); }
    else { this.furnish(); this.introduce(); this.state = "stroke"; this.muster(); }
    if (!first) run.onEvent("tower", GOAL_NAME[n.goal], n);
  }
  /** Run.startWave asks who stands in the way on this floor. */
  keeper(): EnemyKind | null { return this.goal === "boss" ? towerKeeper(this.climb, this.quarter) : null; }
  private meet() {
    const run = this.run, at = dialAt(this.dial, 12, 0.35), slot = (this.hour(this.floor) + 1) / 5 - 1, w = this.hour(this.floor);
    const hp = ENEMIES[BOSS_CYCLE[Math.min(BOSS_CYCLE.length - 1, slot)]].hp * (1 + w * 0.1) * 3 * (1.35 + w * 0.02) * run.heat;
    run.rivals.mirror(run, at.x, at.y, hp * 0.8);
  }

  private furnish() {
    const { run, dial } = this, rng = run.rng, q = this.quarter + this.climb;
    const hours = (n: number, from: number[]) => rng.shuffle([...from]).slice(0, n);
    if (this.goal === "weights") for (const h of this.floor ? hours(Math.min(4, 2 + Math.min(1, q) + (q > 2 ? 1 : 0)), [1, 3, 9, 11, 12, 4, 8]) : [9, 3]) this.plates.push({ ...dialAt(dial, h, 0.74), on: 0, k: 0 });
    if (this.goal === "winding") for (const h of q < 1 ? rng.pick([[10, 2], [9, 1], [11, 3]]) : rng.pick([[9, 12, 3], [8, 12, 4], [10, 1, 4], [11, 2, 8]])) this.wheels.push({ ...dialAt(dial, h, 0.72), p: 0, by: 0 });
    if (this.goal === "relay") {
      let h = rng.pick([10, 11, 1, 2]); const used = new Set<number>(), n = Math.min(9, 5 + q);
      for (let i = 0; i < n; i++) {
        used.add(h); this.bells.push({ ...dialAt(dial, h, 0.76), rung: false, t: -9 });
        const far = [5, 7, 6, 4, 8, 3, 9, 2, 10, 1, 11].map((d) => (h + d) % 12 || 12).filter((k) => k !== 6 && !used.has(k)); if (!far.length) break;
        h = far[rng.int(Math.min(2, far.length))];
      }
    }
    if (this.goal === "scales") this.scales = new Scales(this, run);
    if (this.goal === "flame") this.flame = new Flame(this, run);
    if (this.goal === "watch") this.watch = new Watch(this, run);
    const w = run.wave, late = Math.min(110, Math.round((15 + w * 3.4) * (0.85 + run.heat * 0.15))), S = run.waveDef.elite;
    const shield = w < 2 ? 0 : Math.min(0.5, 0.1 + w * 0.03);
    const add = (kind: EnemyKind, at: number, elite = false, hp = 1) => { const p = this.spot(150); this.roster.push({ kind, x: p.x, y: p.y, at, elite, shield: rng.chance(elite ? 0 : shield) ? rng.pick(run.affinity) : null, hp, paid: false, out: false }); };
    if (this.goal === "twins") {
      const strong = this.pool().filter(([k]) => ENEMIES[k].hp >= 20 && !["skunk", "possum"].includes(k)), n = q < 2 ? 2 : 3, kind = strong.length ? rng.weighted(strong) : "hound";
      for (let i = 0; i < n; i++) { const p = dialAt(dial, n === 2 ? [10, 2][i] : [9, 12, 3][i], 0.62); add(kind, 0, true, Math.min(1, (q < 1 ? 34 : 28) / ENEMIES[kind].hp)); Object.assign(this.roster[i], p); }
    }
    // The crowd: all of the room in the swarm, company elsewhere. In fours and fives over the first two thirds.
    const n = Math.round(late * (this.goal === "swarm" ? Math.max(1, 1.7 - q * 0.15) : this.goal === "twins" ? 0.3 : this.floor ? 0.5 : 0.35)), pushes = this.goal === "swarm" ? 3 : 4;
    // The clock's own people among them, more of them the higher it goes; whoever is new comes first.
    const kin = kinOn(this.floor, this.goal === "swarm"), share = kinShare(this.floor), count = new Map<EnemyKind, number>(), fresh = kin.filter((k) => !this.met.has(k.kind)).pop()?.kind ?? debut(this.floor);
    const chain = this.goal === "relay" || this.goal === "flame"; // where one of you waits for the other, one hound is plenty
    for (let k = 0, left = n; k < pushes; k++) {
      let m = k === pushes - 1 ? left : Math.round(n / pushes); left -= m;
      // A swarm has to be over in one stroke: nobody in it plays dead, hides behind a shield or takes all night.
      const swarm = this.goal === "swarm", pool = swarm ? this.pool().filter(([k]) => ENEMIES[k].hp <= 50 && k !== "possum") : this.pool();
      while (m > 0) {
        const own = kin.filter((o) => (count.get(o.kind) ?? 0) < (chain && o.kind === "yesterhound" ? 1 : o.most)), one = own.length ? (k === 0 && !count.get(fresh!) && own.find((o) => o.kind === fresh)) || (rng.chance(share) ? rng.weighted(own.map((o) => [o, o.weight] as [typeof o, number])) : null) : null;
        if (one) {
          const at = this.spot(120); m -= one.pack * one.cost; count.set(one.kind, (count.get(one.kind) ?? 0) + one.pack);
          for (let i = 0; i < one.pack; i++) { const x = at.x + (i - (one.pack - 1) / 2) * 15, ok = !run.col.circleBlocked(x, at.y, 6); this.roster.push({ kind: one.kind, x: ok ? x : at.x, y: at.y, at: k * (swarm ? 2.2 : 2.8), elite: !swarm && rng.chance(S), shield: null, hp: 1, paid: false, out: false }); }
          continue;
        }
        const kind = rng.weighted(pool), size = kind === "roach" || kind === "moth" ? 5 : kind === "rat" || kind === "pigeon" ? 3 : 1, p = this.spot(120);
        for (let i = 0; i < size && m > 0; i++, m--) {
          const x = p.x + rng.range(-12, 12), y = p.y + rng.range(-10, 10), ok = !run.col.circleBlocked(x, y, 6);
          this.roster.push({ kind, x: ok ? x : p.x, y: ok ? y : p.y, at: k * (swarm ? 2.2 : 2.8), elite: !swarm && rng.chance(S), shield: !swarm && rng.chance(shield) ? rng.pick(run.affinity) : null, hp: 1, paid: false, out: false });
        }
      }
    }
  }
  /** The Regulator, now and then, and the one hour in ten rooms that is painted wrong. */
  private introduce() {
    const { run, dial } = this, rng = run.rng;
    if (this.floor >= REGULATOR_FROM && this.goal !== "swarm" && this.goal !== "twins" && rng.chance(this.met.has("regulator") ? 0.28 : 0.5)) { const p = this.spot(150); this.roster.push({ kind: "regulator", x: p.x, y: p.y, at: 0, elite: true, shield: null, hp: 1, paid: false, out: false }); }
    if (this.floor >= 2 && rng.chance(ODD)) {
      const busy = [...this.plates, ...this.wheels, ...this.bells, ...(this.scales?.pans ?? []), ...(this.flame ? [this.flame.home, ...this.flame.lamps] : []), ...(this.watch?.locks ?? [])];
      const free = [1, 2, 4, 5, 7, 8, 10, 11].filter((h) => { const p = dialAt(dial, h, 0.84); return !busy.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 42); }); if (free.length) this.odd = rng.pick(free);
    }
    for (const r of this.roster) if (!ENEMIES[r.kind].from && !this.met.has(r.kind) && kinOrBig(r.kind)) { this.met.add(r.kind); if (run.time > 0.5) run.onEvent("newfoe", ENEMIES[r.kind].name, r.kind); }
  }
  /** The minute between twelve and one: a table, everybody you were, and one movement for free. */
  private sitDown() {
    const { run, dial } = this; this.found++;
    for (let i = 0; i < 5; i++) { const a = [2.6, 4.4, 7.6, 9.4, 12][i], p = dialAt(dial, a, 0.3), s = this.self([0, p.x, p.y - 34, p.x < dial.cx ? 1 : 0], (this.floor * 3 + i * 2) % 12 + 1); s.over = true; this.selves.push(s); }
    run.heal(run.stats.maxHp * 0.6);
    const o = dialAt(dial, 4, 0.66); this.offers.push({ kind: "soup", label: "They kept you some", cost: 0, x: o.x, y: o.y, hold: 0, sold: false });
    this.pedestals = run.rng.shuffle(MOVEMENTS.filter((m) => !this.has(m.id))).slice(0, 3).map((m, i) => ({ m, x: dial.cx + (i - 1) * 74, y: dial.cy + 74 + (i === 1 ? 14 : 0), hold: -0.8 }));
    this.stairsUp(); run.sound?.play("jingle");
  }
  /** Up here lives what flies, haunts and is wound up. Nothing that hides in water or behind a bin. */
  private pool(): [EnemyKind, number][] {
    const p = waveDef(this.run.wave + 2, "tower", undefined, this.run.rules).pool;
    return p.length ? p : [["rat", 1]];
  }
  spot(min = 110): { x: number; y: number } {
    const { run, dial: d } = this; let best = { x: d.cx, y: d.cy - d.ry * 0.5 }, bd = -1;
    for (let i = 0; i < 24; i++) {
      const a = run.rng.range(0, Math.PI * 2), f = Math.sqrt(run.rng.next()) * 0.88, x = d.cx + Math.cos(a) * d.rx * f, y = d.cy + Math.sin(a) * d.ry * f;
      if (run.col.circleBlocked(x, y, 9)) continue;
      const k = Math.hypot(x - run.px, y - run.py);
      if (k >= min) return { x, y };
      if (k > bd) { bd = k; best = { x, y }; }
    }
    return best;
  }
  private muster() {
    const run = this.run;
    for (const [i, r] of this.roster.entries()) {
      if (r.out || r.gone || r.at > this.t) continue;
      r.out = true;
      const e = run.addEnemy(r.kind, r.x, r.y, { elite: r.elite, shield: r.shield });
      e.max = e.hp *= r.hp * this.mercy; e.entry = i; e.paid = r.paid;
      if (this.goal === "twins" && i < this.pairs) { e.twin = true; if (this.t > 0.5) e.hp *= 0.5; }
      if (this.roomT < 0.5) e.spawn = 0.35 + (i % 6) * 0.05;
    }
  }

  // ---------------------------------------------------------------- the bell
  /** The player strikes it before its time (event 14 of the log): this self is done and stays where it stands. */
  strike() {
    if (this.state !== "stroke" || this.t < 0.8 || this.run.phase !== "play" || this.run.bossIntro > 0) return false;
    this.early++; this.bell(); return true;
  }
  private bell() {
    const run = this.run;
    this.struck++;
    run.sound?.play("gong"); run.shake = Math.max(run.shake, 0.55); run.hitStop = 0;
    if (this.has("escapement")) run.heal(run.stats.maxHp * 0.05);
    this.from = this.rec.length ? this.rec : [0, run.px, run.py, 1];
    this.state = "rewind"; this.back = 0;
    run.telegraphs = []; run.beams = []; run.rings = []; run.zones = []; run.shots = []; this.hours.hush();
    if (this.odd) { const o = dialAt(this.dial, this.odd, 0.84); this.slip = Math.hypot(run.px - o.x, (run.py - o.y) * 1.2) < 21; }
    run.dashT = 0; run.root = 0; run.lift = 0;
    run.onEvent("bell", "", this.stroke);
  }
  /** Time runs back: everybody returns to where they came from. Nothing else happens meanwhile. */
  rewind(dt: number) {
    const run = this.run; this.back += dt;
    const k = Math.min(1, this.back / REWIND), e = 1 - (1 - k) * (1 - k), n = this.from.length / 4, i = Math.max(0, Math.min(n - 1, Math.floor((1 - e) * n))) * 4;
    run.px = this.from[i + 1]; run.py = this.from[i + 2]; run.face = this.from[i + 3] & 1 ? 1 : -1; run.moving = k < 1;
    for (const s of this.selves) { this.seek(s, this.t * (1 - e)); }
    for (const q of run.enemies) { const r = q.entry === undefined ? null : this.roster[q.entry]; if (r) { q.x += (r.x - q.x) * Math.min(1, dt * 7); q.y += (r.y - q.y) * Math.min(1, dt * 7); } q.tell = false; q.anim -= dt * 3; }
    if (k < 1) return;
    for (const q of run.enemies) q.dead = true; // their pending blows die with them
    run.enemies = []; run.boss = null; run.telegraphs = [];
    const s = dialAt(this.dial, 6, 0.8); run.px = s.x; run.py = s.y; run.moving = false;
    if (this.slip) { while (run.pickups.length) { run.collect(run.pickups.shift()!); if (run.phase !== "play") return; } const n: Next = { goal: "minute", reward: "none", works: "none" }; this.open(n); return; } // between twelve and one
    if (this.stroke >= STROKES) this.toll();
    else { this.selves.push(this.self(this.from, this.stroke)); this.stroke++; }
    this.begin();
  }
  private begin() {
    const run = this.run;
    this.state = "stroke"; this.t = 0; this.rec = []; this.cut = 0; this.held = 0; this.breath = -1; this.down = []; this.rungT = -9;
    for (const r of this.roster) r.out = false;
    this.calm(); this.scales?.begin(); this.flame?.begin(); this.watch?.begin();
    for (const p of this.plates) p.on = 0;
    for (const w of this.wheels) { w.p = 0; w.by = 0; }
    for (const b of this.bells) { b.rung = false; b.t = -9; }
    for (const s of this.selves) this.restart(s);
    run.iframes = Math.max(run.iframes, this.has("firstlight") ? 2 : 0.8); run.dashCd = 0; run.dashBuf = 0;
    this.windUp(this.selves.length); this.hurry(this.stroke - 1);
    this.muster();
  }
  /** Thirteen strokes for nothing: the tower takes its due, and the room starts over, a little softer. */
  private toll() {
    const run = this.run;
    run.hp = Math.max(1, run.hp * 0.5); run.hurtT = 0.25; run.shake = 1; run.sound?.play("c:due");
    this.selves = []; this.stroke = 1; this.mercy *= 0.6;
    run.onEvent("toast", "THIRTEEN STROKES FOR NOTHING · THE TOWER TAKES HALF YOUR HEALTH");
  }
  private self(rec: number[], n: number): Self {
    const s: Self = { n, rec, i: 0, x: rec[1], y: rec[2], face: 1, moving: false, dash: false, over: false, skills: [], castT: 0, t: 0, held: 0, turned: 0 };
    this.restart(s); return s;
  }
  private restart(s: Self) {
    // Each of them plays the signature and one more of your skills, a different one each: a small band, not a copy.
    const own = this.run.skills, rest = own.slice(1), take = own.slice(0, 1);
    for (let i = 0; i < (this.has("second") ? 2 : 1) && i < rest.length; i++) take.push(rest[(s.n - 1 + i) % rest.length]);
    s.skills = take.map((k) => ({ ...k, cd: 0.3 + (s.n % 5) * 0.09, t: 0, data: [] }));
    s.i = 0; s.over = false; s.castT = 0; s.held = s.turned = 0; this.seek(s, this.backwards ? this.length : 0);
  }
  private seek(s: Self, t: number) {
    const r = s.rec, n = r.length / 4;
    if (r[s.i * 4] > t) s.i = 0;
    while (s.i + 1 < n && r[(s.i + 1) * 4] <= t) s.i++;
    const j = s.i * 4; s.x = r[j + 1]; s.y = r[j + 2];
    const end = s.i >= n - 1; s.moving = !end && !!(r[j + 3] & 2); s.dash = !end && !!(r[j + 3] & 4); s.face = r[j + 3] & 1 ? 1 : -1;
    return end;
  }
  private note() { const r = this.run; this.rec.push(this.t, r.px, r.py, (r.face > 0 ? 1 : 0) | (r.moving ? 2 : 0) | (r.dashT > 0 ? 4 : 0)); }

  /** `fn` with a former self in the player's shoes: where it stands, what it carries. What it fires is worth a little less. */
  private as(s: Self, fn: () => void) {
    const r = this.run, power = FORMER * (this.has("loud") ? 1.4 : 1), st = r.stats, dmg = st.damage;
    const k = { px: r.px, py: r.py, face: r.face, lookFace: r.lookFace, castT: r.castT, aimX: r.aimX, aimY: r.aimY, moving: r.moving, dashT: r.dashT, dashX: r.dashX, dashY: r.dashY, iframes: r.iframes, root: r.root, lift: r.lift, critT: r.critT, skills: r.skills, guise: r.guise };
    const a = r.shots.length, b = r.zones.length, c = r.rings.length;
    r.px = s.x; r.py = s.y; r.face = s.face; if (r.rules >= 4) r.lookFace = s.face; r.castT = s.castT; r.moving = s.moving; r.dashT = 0; r.skills = s.skills; r.guise = (f) => this.as(s, f); st.damage = dmg * power;
    fn();
    s.castT = r.castT; if (!s.moving) s.face = r.face;
    st.damage = dmg; Object.assign(r, k);
    for (let i = a; i < r.shots.length; i++) if (!r.shots[i].hostile) { r.shots[i].damage *= power; r.shots[i].former = true; }
    for (let i = b; i < r.zones.length; i++) r.zones[i].dps *= power;
    for (let i = c; i < r.rings.length; i++) r.rings[i].damage *= power;
  }
  /** After the player's own skills: the former selves play theirs. */
  cast(dt: number, play: (run: Run, dt: number) => void) {
    if (this.state !== "stroke" && this.state !== "keeper") return;
    for (const s of this.selves) { s.castT -= dt; if (s.held > 0 || s.turned > 0) continue; this.as(s, () => play(this.run, dt)); }
  }

  // ---------------------------------------------------------------- every tick
  step(dt: number) {
    const run = this.run; this.roomT += dt;
    for (const s of this.selves) { s.t += dt; s.held -= dt; s.turned -= dt; }
    this.short += (this.stolen - this.short) * Math.min(1, dt * 7);
    this.fence(); this.hours.step(dt); this.cranked(dt); if (run.phase !== "play") return;
    if (this.state === "stroke") {
      this.t += dt; this.note(); this.muster(); this.follow();
      if (this.machinery(dt)) return;
      if (this.ask(dt)) { this.solve(); return; }
      if (this.t >= this.length) this.bell();
      return;
    }
    if (this.state === "keeper") {
      this.t += dt; this.note(); this.follow(); this.footprints(); if (run.boss?.kind === "winder") windWinder(run, run.boss, dt);
      if (this.goal === "boss" ? !run.boss : !run.rivals.foe) { this.won(); return; }
      if (this.t >= this.length) {
        // No way back in here. The one you were these thirteen seconds stays, and does them again, and again.
        this.struck++; run.sound?.play("gong"); run.shake = Math.max(run.shake, 0.4); if (this.has("escapement")) run.heal(run.stats.maxHp * 0.05);
        const list = this.goal === "boss" ? this.selves : this.shades, max = this.goal === "boss" ? COMPANY : SHADES;
        list.push(this.self(this.rec, this.stroke++)); if (list.length > max) list.shift();
        this.rec = []; this.t = 0; for (const s of list) this.restart(s);
        this.windUp(this.selves.length); run.onEvent("bell", this.goal, this.stroke - 1);
      }
      return;
    }
    this.shop(dt); this.choose(dt);
    for (const s of this.stairs) {
      const on = Math.hypot(run.px - s.x, (run.py - s.y) * 1.3) < 22; s.hold = on ? s.hold + dt : Math.max(0, s.hold - dt * 2);
      if (s.hold >= HOLD) { this.up(s); return; }
    }
  }
  /** Nobody leaves the dial, whoever flies or walks through walls included. */
  private fence() {
    const { run, dial: d } = this;
    for (const e of run.enemies) {
      if (e.dead || e.def.boss) continue;
      const k = Math.hypot((e.x - d.cx) / d.rx, (e.y - d.cy) / d.ry);
      if (k > 0.97 && (e.def.flying || e.def.phasing)) { e.x = d.cx + ((e.x - d.cx) / k) * 0.97; e.y = d.cy + ((e.y - d.cy) / k) * 0.97; }
      else if (k > 1.12) { const p = this.spot(); e.x = p.x; e.y = p.y; }
    }
  }
  private follow() {
    const run = this.run;
    for (const s of this.selves) {
      const end = this.seek(s, this.backwards ? this.length - this.t : this.t) && !this.backwards;
      if (end && !s.over) { s.over = true; if (this.has("strike") && this.t > 0.5) { run.src = "bellblast"; run.explode(s.x, s.y - 6, 74, 46 * run.waveScale(), null, false); run.src = ""; run.sound?.play("gong"); } }
      if (this.has("heavy")) run.eachEnemyNear(s.x, s.y, 60, (e) => { if (!e.def.boss && Math.hypot(e.x - s.x, e.y - s.y) < 52 + e.r) { e.slow = Math.max(e.slow, 0.4); e.slowT = Math.max(e.slowT, 0.25); } });
    }
  }
  /** The keeper of the last stroke sets your own footprints on you: whoever crosses them gets hurt. */
  private footprints() {
    const run = this.run;
    for (const s of this.selves) if (s.turned > 0 && s.turned < 8.2 && Math.hypot(run.px - s.x, (run.py - s.y) * 1.3) < 13) this.sting("footprints", s.x, s.y, 0.1);
    for (const s of this.shades) { this.seek(s, this.t); if (this.t > 0.9 && Math.hypot(run.px - s.x, (run.py - s.y) * 1.3) < 13) this.sting("footprints", s.x, s.y, 0.1); }
  }
  /** What the works do to the player: always a part of the whole, and never through a dash. */
  private sting(src: string, x: number, y: number, part = 0.1) { const run = this.run; if (run.dashT > 0) return; run.src = src; run.hurtPlayer((run.stats.maxHp * part) / (1 + run.wave * 0.035), { x, y }); run.src = ""; }
  /** Angle of the big hand: once round in a stroke, from twelve. */
  hand(t = this.t) { return this.turning && t === this.t ? this.turning.a : (this.works === "counter" ? -1 : 1) * (t / this.length) * Math.PI * 2 - Math.PI / 2; }
  /** Whoever you were walks the way back: the end of the stroke first. */
  get backwards() { return this.works === "counter"; }
  /** Everybody who can stand on something: you, and whoever you were and nobody holds. */
  people(): Person[] { const r = this.run, all: Person[] = [{ n: 0, x: r.px, y: r.py }]; for (const s of this.selves) if (s.held <= 0 && s.turned <= 0) all.push(s); return all; }
  private calm() { this.hours.hush(); this.stolen = this.short = 0; this.recall = null; this.turning = null; }
  /** A second goes: never more than three, and never the last ones. */
  steal(n: number) { if (this.state !== "stroke" || this.stolen >= 3 || this.length - this.t < 2) return false; this.stolen += n; return true; }
  giveBack(n: number) { this.stolen = Math.max(0, this.stolen - n); }
  /** Perpetua turns the hands: `wait` seconds of warning, then `secs` of cutting at `v` radians a second. */
  crank(wait: number, secs: number, v: number, part: number, src: string) { this.turning = { wait, left: secs, v, a: this.hand(), part, src }; }
  private cranked(dt: number) {
    const c = this.turning, { run, dial: d } = this; if (!c) return;
    if (this.state !== "keeper" || !run.boss || run.boss.dead || run.boss.state === 9) { this.turning = null; return; }
    if (c.wait > 0) { c.wait -= dt; return; }
    c.a += c.v * dt * Math.min(1, c.left * 2);
    if ((c.left -= dt) <= 0) { this.turning = null; return; }
    const ux = Math.cos(c.a) * d.rx, uy = Math.sin(c.a) * d.ry, len = Math.hypot(ux, uy), nx = ux / len, ny = uy / len, px = run.px - d.cx, py = run.py - d.cy, along = Math.abs(px * nx + py * ny);
    if (along > 14 && along < len * 0.93 && Math.abs(px * ny - py * nx) < 7) this.sting(c.src, run.px - ny * 10, run.py + nx * 10, c.part); // both ends cut
  }
  weight(t = this.t) { const d = this.dial, a = Math.sin((t / 3.9) * Math.PI * 2 + Math.PI / 2) * 1.02; return { x: d.cx + Math.sin(a) * d.rx * 0.98, y: d.cy - d.ry * 0.1 + (Math.cos(a) - 0.6) * d.ry * 0.42, r: 25 }; }
  gears(t = this.t) { const d = this.dial; return [0, 1].map((i) => { const a = (t / 8.5) * Math.PI * 2 + i * Math.PI; return { x: d.cx + Math.cos(a) * d.rx * 0.56, y: d.cy + Math.sin(a) * d.ry * 0.56, r: 19 }; }); }
  private machinery(dt: number) {
    const { run, dial: d, works } = this, sharp = this.has("sharp"), S = run.waveScale();
    if (works === "none" && !sharp) return false;
    this.cut -= dt; const bite = this.cut <= 0; if (bite) this.cut = 0.22;
    const hit = (e: Enemy, x: number, y: number, dmg: number) => { const k = Math.hypot(e.x - x, e.y - y) || 1; run.dealDamage(e, dmg * S, null, { noCrit: true, knock: 170, kx: (e.x - x) / k, ky: (e.y - y) / k }); };
    if (works === "hand" || sharp) {
      const a = this.hand(), ux = Math.cos(a) * d.rx, uy = Math.sin(a) * d.ry, len = Math.hypot(ux, uy), nx = ux / len, ny = uy / len;
      const near = (x: number, y: number, r: number) => { const px = x - d.cx, py = y - d.cy, along = px * nx + py * ny; return along > 14 && along < len * 0.93 && Math.abs(px * ny - py * nx) < r; };
      if (works === "hand" && this.t > 0.8 && near(run.px, run.py, 7)) this.sting("hand", run.px - ny * 10, run.py + nx * 10);
      if (bite) { run.src = "hand"; for (const e of run.enemies) if (!e.dead && near(e.x, e.y, e.r + 7)) hit(e, e.x + ny * 8, e.y - nx * 8, sharp ? 30 : 16); run.src = ""; }
    }
    for (const g of works === "pendulum" ? [this.weight()] : works === "gears" ? this.gears() : []) {
      if (this.t > 0.8 && Math.hypot(run.px - g.x, (run.py - g.y) * 1.25) < g.r) this.sting(works, g.x, g.y, 0.12);
      if (bite) { run.src = works; for (const e of run.enemies) if (!e.dead && Math.hypot(e.x - g.x, (e.y - g.y) * 1.25) < g.r + e.r) hit(e, g.x, g.y, 20); run.src = ""; }
    }
    return run.phase !== "play";
  }

  /** Does this stroke do what the room asks for? */
  private ask(dt: number): boolean {
    const run = this.run, all = this.people(), near = (x: number, y: number, r: number) => { let n = 0; for (const s of all) if (Math.hypot(s.x - x, (s.y - y) * 1.3) < r) n++; return n; };
    if (this.scales) return this.scales.step(this, run, dt);
    if (this.flame) return this.flame.step(this, run, dt);
    if (this.watch) return this.watch.step(this, run, dt);
    if (this.goal === "swarm") return this.t > 1.2 && this.roster.every((r) => r.out) && !run.enemies.some((e) => !e.dead);
    if (this.goal === "weights") {
      let all = true;
      for (const p of this.plates) { const was = p.on; p.on = near(p.x, p.y, REACH); p.k += ((p.on ? 1 : 0) - p.k) * Math.min(1, dt * 12); if (!p.on) all = false; else if (!was) run.sound?.play("thunk"); }
      this.held = all ? this.held + dt : 0; return this.held > 0.9;
    }
    if (this.goal === "winding") {
      const need = 8.5;
      for (const w of this.wheels) { w.by = w.p >= 1 ? 0 : near(w.x, w.y, REACH + 5); const was = Math.floor(w.p * 8); w.p = Math.min(1, w.p + (w.by * dt) / need); if (Math.floor(w.p * 8) > was) run.sound?.play(w.p >= 1 ? "clink" : "tock"); }
      return this.wheels.every((w) => w.p >= 1);
    }
    if (this.goal === "relay") {
      const i = this.bells.findIndex((b) => !b.rung); if (i < 0) return true;
      const b = this.bells[i];
      if (this.t - this.rungT > 0.12 && near(b.x, b.y, REACH + 2)) { b.rung = true; b.t = this.t; this.rungT = this.t; run.sound?.play(`note:${i}`); run.particles.push({ x: b.x, y: b.y - 14, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#ffe08a", size: 66, kind: "ring" }); }
      return this.bells.every((q) => q.rung);
    }
    if (this.goal === "twins") {
      if (this.breath < 0) return false;
      let down = 0; for (let i = 0; i < this.pairs; i++) if (this.down[i]) down++;
      if (down >= this.pairs) return true;
      if ((this.breath += dt) > BREATH) {
        // Too slow: whoever fell gets up again, on half their health.
        this.breath = -1;
        for (let i = 0; i < this.pairs; i++) if (this.down[i]) { this.down[i] = false; this.roster[i].out = false; }
        run.sound?.play("inhale"); run.onEvent("toast", "TOO SLOW · THEY GET UP AGAIN");
      }
    }
    return false;
  }
  get pairs() { return this.quarter + this.climb < 2 ? 2 : 3; }
  private down: boolean[] = [];
  /** Run.kill reports in. */
  fell(e: Enemy) {
    if (e.entry === undefined) return;
    this.roster[e.entry].paid = true; if (e.kind === "regulator") this.roster[e.entry].gone = true;
    if (e.twin) { this.down[e.entry] = true; if (this.breath < 0) this.breath = 0; }
  }
  /** Whoever breaks out of somebody else after the first stroke pays nothing: only the first time counts. */
  born(e: Enemy) { if (this.stroke > 1 && this.state === "stroke") e.paid = true; }
  /** A deadly hit: with a borrowed minute it strikes the bell instead. */
  borrow() { if (!this.has("borrowed") || this.saved || this.state !== "stroke") return false; this.saved = true; this.run.hp = Math.max(1, this.run.stats.maxHp * 0.25); this.run.onEvent("toast", "A MINUTE BORROWED"); this.t = Math.max(this.t, this.length); return true; }

  // ---------------------------------------------------------------- solved
  private solve() {
    const run = this.run, r = this.reward;
    this.state = "clear"; this.calm(); this.odd = 0; this.solved++; this.best = Math.max(this.best, this.floor + 1);
    for (const e of run.enemies) if (!e.dead) { e.dead = true; run.burst(e.x, e.y - 6, "#8a7a68", 6, 60, "smoke"); }
    for (const q of run.pickups) q.pulled = true;
    for (const s of run.shots) if (s.hostile) s.life = 0;
    run.telegraphs = []; run.zones = run.zones.filter((z) => !z.hostile); run.rings = run.rings.filter((q) => !q.hostile); // a room that is won hurts nobody any more
    for (const s of this.selves) run.particles.push({ x: s.x, y: s.y - 14, vx: 0, vy: -16, life: 0.7, max: 0.7, color: "#ffe9a8", size: 60, kind: "ring" });
    run.score += 400 * (run.wave + 1) * run.heat + Math.max(0, 7 - this.stroke) * 150;
    if (this.has("change")) { const n = Math.max(0, 9 - this.stroke); for (let i = 0; i < n; i++) { run.drop("caps", run.px, run.py - 10, 2 + Math.round(run.wave * 0.3)); run.pickups[run.pickups.length - 1].pulled = true; } }
    this.windUp(0); this.hurry(0);
    run.sound?.play("chest"); run.sound?.play("gong");
    run.particles.push({ x: run.px, y: run.py - 6, vx: 0, vy: 0, life: 0.7, max: 0.7, color: "#ffcf6a", size: 240, kind: "ring" });
    run.onEvent("towerclear", this.stroke === 1 ? "SOLVED ON THE FIRST STROKE" : `SOLVED ON THE ${ORD[this.stroke]} STROKE`, this.stroke);
    // A room is worth more than one down in the Depths: there are three to a keeper here, not five.
    run.later(0.5, () => run.gainXp((run.needed() * (r === "skill" ? 3.1 : 2.1)) / run.stats.xp));
    this.pay(r); if (this.goal === "twins") this.chest(run.wave >= 7 ? "rare" : "uncommon");
    this.stairsUp();
  }
  private chest(rarity: Rarity) { const run = this.run; run.drop("chest", run.px, run.py - 20, 0); const p = run.pickups[run.pickups.length - 1]; p.rarity = rarity; p.pulled = true; }
  private pay(what: Reward) {
    const run = this.run;
    if (what === "arcana") run.later(1.1, () => (run.arcana.length < ARCANA_IDS.length ? run.openArcana() : this.chest(run.wave >= 9 ? "epic" : "rare")));
    if (what === "gear") this.chest(run.wave >= 9 ? "epic" : "rare");
    if (what === "heal") { run.heal(run.stats.maxHp * 0.4); run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#7ee08a", size: 60, kind: "flash" }); }
    if (what === "caps") for (let i = 0; i < 6; i++) { run.drop("caps", run.px, run.py - 10, Math.max(1, Math.round(4 + run.wave * 0.8))); run.pickups[run.pickups.length - 1].pulled = true; }
    if (what === "pearl") { run.dropMat("cog", run.px, run.py - 12, 2 + this.quarter + this.climb); run.pickups[run.pickups.length - 1].pulled = true; }
  }
  private stairsUp() {
    const { run, dial } = this, next = this.floor + 1, f = next % CLIMB, landed = this.state === "landing", at = (h: number, f = 0.55) => dialAt(dial, h, f);
    const one = (goal: Goal) => { this.stairs = [{ x: dial.cx, y: dial.cy + (landed ? -38 : 8), goal, reward: "none", works: "none", hold: -0.6 }]; };
    if (f === CLIMB - 1) { one("mirror"); return; }
    if (f % 4 === 3) { one("boss"); return; }
    const rng = run.rng, goals: [Goal, number][] = [["swarm", 3], ["weights", 1.5], ["winding", 2.2], ["relay", 2.2], ["twins", next > 1 ? 1.8 : 0], ["flame", next > 1 ? 2 : 0], ["scales", next > 3 ? 2 : 0], ["watch", next > 4 ? 2 : 0]];
    const pay: [Reward, number][] = [["skill", 3], ["gear", 2.4], ["pearl", 2], ["caps", 1.4], ["heal", 1.8], ["arcana", f > 1 ? 1 : 0]];
    const seen = new Set<string>([this.goal]);
    for (const h of landed ? [10, 2] : [9.5, 2.5]) {
      const goal = rng.weighted(goals.filter(([g]) => !seen.has(g))); seen.add(goal);
      const reward = rng.weighted(pay.filter(([r]) => !seen.has(r))); seen.add(reward);
      const works = next < 4 || rng.chance(0.4) ? "none" : rng.weighted<Works>([["hand", 2], ["pendulum", 1.6], ["gears", next >= 8 ? 1.6 : 0.8], ["counter", goal === "relay" || goal === "flame" || goal === "twins" ? 0 : 1.2]]);
      this.stairs.push({ ...at(h), goal, reward, works, hold: -0.6 });
    }
  }
  /** A keeper is down: the hall turns into a landing, with the lift, the counter and three movements to choose from. */
  private won() {
    const { run, dial } = this, top = this.goal === "mirror";
    this.state = "landing"; this.calm(); this.solved++; this.best = Math.max(this.best, this.floor + 1); this.selves = []; this.shades = []; this.windUp(0);
    for (const e of run.enemies) if (!e.dead) { e.dead = true; run.burst(e.x, e.y - 6, "#8a7a68", 6, 60, "smoke"); }
    for (const s of run.shots) if (s.hostile) s.life = 0;
    run.telegraphs = []; run.rings = run.rings.filter((r) => !r.hostile); run.arena = null;
    run.score += (top ? 20000 : 400 * (run.wave + 1)) * run.heat;
    run.dropMat("cog", run.px, run.py - 12, top ? 8 : 3 + this.quarter); run.pickups[run.pickups.length - 1].pulled = true;
    if (top) { this.climbs++; this.chest("legendary"); run.later(0.8, () => run.gainXp((run.needed() * 1.6) / run.stats.xp)); }
    const lift = dialAt(dial, 8, 0.62); run.exfil = { x: lift.x, y: lift.y, left: Infinity, channel: 0 };
    const price = 1 + (this.quarter + this.climb * 4) * 0.45, o = (kind: Offer["kind"], label: string, cost: number, dx: number, dy: number) => { const p = dialAt(dial, 4, 0.62); this.offers.push({ kind, label, cost: Math.round(cost * price), x: p.x + dx, y: p.y + dy, hold: 0, sold: false }); };
    o("soup", "Hot soup: half your health", 25, -26, -44); o("reroll", "2 rerolls", 20, 18, 0); o("chest", "A rare find", 60, -26, 44);
    this.pedestals = run.rng.shuffle(MOVEMENTS.filter((m) => !this.has(m.id))).slice(0, 3).map((m, i) => ({ m, x: dial.cx + (i - 1) * 74, y: dial.cy + 62 + (i === 1 ? 14 : 0), hold: -0.8 }));
    this.stairsUp();
    run.onEvent("landing", top ? "THE THIRTEENTH STROKE IS YOURS" : "THE BELL IS YOURS", this.floor);
  }
  private shop(dt: number) {
    const run = this.run;
    for (const o of this.offers) {
      if (o.sold) continue;
      const on = Math.hypot(run.px - o.x, (run.py - o.y) * 1.3) < 17;
      if (!on || run.caps < o.cost || (o.kind === "soup" && run.hp >= run.stats.maxHp)) { o.hold = 0; continue; }
      if ((o.hold += dt) < 0.8) continue;
      o.sold = true; run.caps -= o.cost; run.sound?.play("chest");
      if (o.kind === "soup") run.heal(run.stats.maxHp * 0.5);
      if (o.kind === "reroll") run.rerolls += 2;
      if (o.kind === "chest") this.chest(run.wave >= 9 ? "epic" : "rare");
      run.onEvent("toast", o.label.toUpperCase());
    }
  }
  private choose(dt: number) {
    const run = this.run;
    for (const p of this.pedestals) {
      const on = Math.hypot(run.px - p.x, (run.py - p.y) * 1.3) < 18; p.hold = on ? p.hold + dt : Math.min(p.hold, Math.max(0, p.hold - dt * 3));
      if (p.hold < 0.9) continue;
      this.take(p.m.id); this.pedestals = [];
      run.sound?.play("level"); run.shake = Math.max(run.shake, 0.5);
      run.particles.push({ x: p.x, y: p.y - 10, vx: 0, vy: 0, life: 0.7, max: 0.7, color: p.m.color, size: 170, kind: "ring" }, { x: p.x, y: p.y - 14, vx: 0, vy: 0, life: 0.35, max: 0.35, color: p.m.color, size: 60, kind: "flash" });
      run.onEvent("toast", `${p.m.name.toUpperCase()} · ${p.m.text.toUpperCase()}`);
      return;
    }
  }
  take(id: string) {
    const run = this.run, m = MOVEMENTS.find((q) => q.id === id); if (!m || this.has(id)) return;
    this.owned.add(id); run.blessings.push(m.name);
    if (id === "jewels") { run.bless.haste += 0.12; run.recompute(); }
  }
  private up(s: Stair) {
    const run = this.run, landed = this.state === "landing";
    for (const q of run.pickups.slice()) { q.age = -999; run.collect(q); if (run.phase !== "play") { run.pickups = run.pickups.filter((p) => p !== q); s.hold = 0; return; } } // nothing earned stays behind
    const was = this.quarter; this.floor++;
    if (landed) run.heal(run.stats.maxHp * 0.2);
    run.sound?.play("tock");
    this.open(s);
    run.onEvent("towerfloor", this.name(), was !== this.quarter || landed);
  }
  // Two movements work on the stats while a room lasts; both are taken back when it is over.
  private windUp(n: number) { const v = this.has("overwind") ? n * 0.06 : 0; if (v === this.wound) return; this.run.bless.damage += v - this.wound; this.wound = v; this.run.recompute(); }
  private hurry(n: number) { const v = this.has("tailwind") ? Math.min(0.3, n * 0.04) : 0; if (v === this.quick) return; this.run.bless.speed += v - this.quick; this.quick = v; this.run.recompute(); }
}
/** One room in ten has an hour that should not be there. */
const ODD = 0.1;
const kinOrBig = (k: EnemyKind) => k === "regulator" || kinOn(99).some((o) => o.kind === k);
const ORD = ["", "FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH", "TENTH", "ELEVENTH", "TWELFTH", "THIRTEENTH"];
