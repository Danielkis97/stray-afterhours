// House rules of a night (data/oddnights): what differs in an odd night and in Tonight's Order. Set once before the first
// step as event 27 of the log, so that Save & quit and replays know it. Without a rule nothing here is ever called, and no
// die of an ordinary night is thrown differently. Own random stream for what a rule deals out.
import { Rng } from "../core/rng";
import { BOSS_CYCLE, PASSIVES, SKILLS, type EnemyKind, type PassiveId, type SkillId } from "../data/content";
import { kitHasPassive } from "../data/kits";
import { IDLE_CARDS, LAWS, lawsOf, type LawId } from "../data/oddnights";
import type { ArcanaId } from "../data/arcana";
import type { Enemy } from "./types";
import type { Run, Stats } from "./run";

const PACE = 1.33, STAFF_FIRST = 18, STAFF_REST = 13, GOLD_EVERY = 13, HAND = 5, TALENTS = 4, FAR = 135;
/** Passives that would be a wasted card under a rule. */
const USELESS: Partial<Record<LawId, readonly PassiveId[]>> = { lives: ["nine", "armor", "regen", "laststand", "bushido", "spareparts"], dash: ["haste", "multi"] };

export class Law {
  readonly ids: LawId[]; private rng: Rng;
  /** The rule this night is about, how far one is, and whether it is done. */
  readonly main: LawId; n = 0; met = false;
  private goldT = 6; private farT = 0; private struck = new Set<number>(); private dash = -1; private won = 0; private keepers = 0;
  constructor(private run: Run, bits: number) {
    this.ids = lawsOf(bits); this.main = this.ids[0]; this.rng = new Rng(((run.seed | 0) ^ 0x7a31c) >>> 0);
  }
  /** Begins once the night knows its rule: only then do the stats and the clock listen to it. */
  begin() {
    const run = this.run; if (this.has("staff")) { run.waveT = 60 - STAFF_FIRST; run.pendingLevels += 8; }
    if (this.has("hand")) this.deal();
    if (this.has("rivals")) run.rivals.often();
    run.recompute(); if (this.has("lives")) run.hp = run.stats.maxHp;
    this.count();
  }
  has(id: LawId) { return this.ids.includes(id); }
  get of() { return LAWS[this.main].of; }
  /** The clock of the night. */
  pace(dt: number) { return this.has("fast") ? dt * PACE : dt; }
  /** Skills stay silent. */
  get mute() { return this.has("dash"); }
  /** One keeper a minute, and nobody has had five waves to grow in between: they come half as tough. */
  get tough() { return this.has("staff") ? 0.5 : 1; }
  /** A wave lasts as long as its keeper does. */
  holds() { return this.has("staff") && !!this.run.boss; }
  keeper(wave: number): { kind: EnemyKind; tier: number } | null { return this.has("staff") && wave > 0 ? { kind: BOSS_CYCLE[(wave - 1) % BOSS_CYCLE.length], tier: Math.floor((wave - 1) / BOSS_CYCLE.length) } : null; }
  stats(s: Stats) { if (this.has("lives")) { s.maxHp = 3; s.regen = 0; } if (this.has("dash")) s.dashCd *= 0.34; }
  /** Cards whose price or gift means nothing under the rule. */
  spare(id: ArcanaId) { return this.ids.some((l) => IDLE_CARDS[l]?.includes(id)); }
  useless(id: PassiveId) { return this.ids.some((l) => USELESS[l]?.includes(id)); }
  /** Six skills and four talents, at a level one can live with. */
  private deal() {
    const r = this.run, own = r.skills[0]; own.level = 3; r.pendingLevels = 0;
    const deck = this.rng.shuffle((Object.keys(SKILLS) as SkillId[]).filter((id) => r.deck.has(id) && !SKILLS[id].signature && !SKILLS[id].fusion && id !== own.id)).slice(0, HAND);
    for (const id of deck) r.skills.push({ id, level: 2, cd: 0.6, evo: false, t: 0, data: [] });
    for (const id of this.rng.shuffle((Object.keys(PASSIVES) as PassiveId[]).filter((id) => kitHasPassive(r.classId, id) && id !== "greed" && id !== "spareparts" && !(id === "regen" && r.stats.noRegen))).slice(0, TALENTS)) r.passives.set(id, 2);
  }
  /** The hand gets better: every second wave, and with every keeper. */
  wave(i: number) {
    const r = this.run; if (this.has("lives") && i > 0 && r.hp > 0 && r.hp < r.stats.maxHp) { r.hp = Math.min(r.stats.maxHp, Math.ceil(r.hp) + 1); r.onEvent("toast", "ONE LIFE BACK"); }
    if (this.has("hand") && i > 0 && i % 2 === 0) { for (const s of r.skills) if (s.level < 5) s.level++; for (const [id, n] of r.passives) if (n < PASSIVES[id].max) r.passives.set(id, n + 1); r.recompute(); r.onEvent("toast", "YOUR HAND GOT BETTER"); }
  }
  step(dt: number) {
    const r = this.run;
    if (this.has("dark")) { r.street.blackout = 1; if ((this.farT -= dt) <= 0) { this.farT = 0.4; for (const e of r.enemies) if (!e.dead && !e.def.boss && !e.def.structure && Math.hypot(e.x - r.px, e.y - r.py) > FAR) { e.slow = Math.max(e.slow, 0.45); e.slowT = Math.max(e.slowT, 0.5); } } }
    if (this.has("staff") && r.pendingLevels && r.phase === "play" && r.time > 1 && !r.boss) r.openLevelUp();
    if (this.has("gold") && !r.boss && (this.goldT -= dt) <= 0) { this.goldT = GOLD_EVERY; if (r.enemies.filter((e) => e.kind === "goldrat" && !e.dead).length < 3) { const p = r.spawnPoint(-60), e = r.addEnemy("goldrat", p.x, p.y); e.max = e.hp = 80 + 45 * r.wave; } } // tired from the party: a good deal weaker than the lone one of other nights
    if (this.has("dash")) this.dashing();
    this.count();
  }
  /** What stands in the way of a dash. Once each, and whoever falls gives a little of the next dash back. */
  private dashing() {
    const r = this.run; if (r.dashT <= 0) return; if (r.lastDash !== this.dash) { this.dash = r.lastDash; this.struck.clear(); }
    const levels = r.skills.reduce((n, s) => n + s.level + (s.evo ? 3 : 0), 0), was = r.src; r.src = "dash";
    r.eachEnemyNear(r.px, r.py, 46, (e) => { if (e.dead || this.struck.has(e.id) || Math.hypot(e.x - r.px, e.y - r.py) > 21 + e.r) return; this.struck.add(e.id); r.dealDamage(e, (12 + r.level * 1.5) * (1.5 + levels * 0.24), null, { knock: 150, kx: r.dashX, ky: r.dashY }); if (e.dead) r.dashCd -= 0.14; });
    r.src = was;
  }
  /** Something fell. */
  fell(e: Enemy) {
    const r = this.run; if (!e.def.boss || e.kind === "rival") return; this.keepers++;
    if (this.has("staff")) { r.waveT = 60 - STAFF_REST; r.pendingLevels += 2; }
    if (this.has("lives") && r.hp > 0) { r.hp = r.stats.maxHp; r.onEvent("toast", "ALL THREE LIVES BACK"); }
    if (this.has("hand")) { const s = r.skills.find((s) => s.level === 5 && !s.evo) ?? r.skills.filter((s) => !s.evo).sort((a, b) => b.level - a.level)[0]; if (s) { s.level = 6; s.evo = true; r.evos++; r.onEvent("evo", SKILLS[s.id].evo.name, s.id); } }
  }
  /** A duel was won. */
  duel() { this.won++; }
  /** How many chests the Golden Rats still carry tonight. */
  get chest() { return !this.has("gold") || this.run.goldRats <= 3; }
  private count() {
    const r = this.run, u = LAWS[this.main].unit; this.n = u === "wave" ? r.wave + 1 : u === "keeper" ? this.keepers : u === "rat" ? r.goldRats : this.won;
    if (!this.met && this.n >= this.of) { this.met = true; r.onEvent("lawmet", this.main); }
  }
}
