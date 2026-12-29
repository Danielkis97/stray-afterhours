import type { TalentId } from "../data/mastery";
import { Rng } from "../core/rng";
import { StreetLife } from "./street";
import { skyOf } from "../gfx/weather";
import type { Sound } from "../core/audio";
import { Collision } from "../world/collision";
import { glide } from "../world/glide";
import { FlowField } from "../world/flow";
import { generateDepths } from "../world/depths";
import { Dive, DEPTHS_BOSSES, slotHp } from "./dive";
import { fallen } from "./ears";
import { Tower } from "./tower";
import { clockworkFalls, clockworkOpen } from "./clockwork";
import { TOWER_NAMES, generateTower } from "../world/tower";
import { Landmarks } from "./landmarks";
import { Crossings, crossingsFor } from "./crossings";
import { Pals } from "./pals";
import { Rivals } from "./rivals";
import { Missions } from "./missions";
import type { PalId } from "../data/pals";
import { generateCity, DISTRICT_NAMES, DEPTHS_NAMES, type StageId, TILE, MAP_W, MAP_H, idx, type CityMap, type Prop } from "../world/map";
import { planCity } from "../world/plan";
import {
  ASCENSIONS, CLASSES, ELEMENTS, ELEMENT_COLOR, BOSS_CYCLE, RARITIES, RARITY_COLOR, ENEMIES, FUSIONS, PASSIVES, SKILLS, WAVE_SECONDS, SLOTS, waveDef, type WaveDef,
  type ClassDef, type ClassId, CLASS_IDS, type Element, type EnemyKind, type PassiveId, type SkillId, type Slot, type Stat,
} from "../data/content";
import type { Ally, Beam, BoostStat, Choice, El, Enemy, Item, Objective, OwnedSkill, Particle, Pickup, Ring, Shot, Telegraph, Zone } from "./types";
import { rollItem, rollRarity, itemPower, wornPower } from "./loot";
import { impact, updateSkills } from "./skills";
import { BOSS_INTRO_SECONDS } from "./bosses";
import { KETTLE_SECONDS, kettleShut, lateKit } from "./late";
import { NewFoes } from "./newfoes";
import { updateEnemy } from "./ai";
import { KeeperPlan, placeHp, turnWave, type Turn } from "./keeperplan";
import * as fight from "./keeperfight";
import { airIn, airHolds, AIRS, type Air } from "./airs";
import { nearFloor } from "./ringspot";
import { PAIRS } from "../data/pairs";
import type { Duo } from "./pair";
import { setupObjectives, updateObjectives } from "./objectives";
import { crowdOf, stoutOf } from "./crowd";
import type { Deeds } from "./deeds";
import { startUltimate, updateUltimate, ULTIMATES, ULT_MAX } from "./ultimates";
import { dashFor } from "./dashes";
import { Ability } from "./abilities";
import * as small from "./smallhours";
import { HOUR_IDS, type HourId } from "../data/smallhours";
import { Law } from "./law";
import { MECHANICS } from "./mechanics";
import { drawDeck, kitHasPassive } from "../data/kits";
import { ARCANA, ARCANA_EVERY, ARCANA_IDS, type ArcanaId } from "../data/arcana";
import { MATERIALS, noMats, type MatId, type Mats } from "../data/materials";

export type Phase = "play" | "levelup" | "arcana" | "paused" | "dead" | "victory" | "extracted";
// Extraction van: appears after each 5-wave block, stays for a while; standing in its zone extracts.
export const EXFIL_WINDOW = 45;
export const EXFIL_CHANNEL = 3;
export const EXFIL_RADIUS = 34;
export type Exfil = { x: number; y: number; left: number; channel: number };
export type Stats = {
  maxHp: number; speed: number; damage: number; haste: number; area: number; pickup: number; luck: number; armor: number;
  regen: number; crit: number; multi: number; duration: number; xp: number; dashCd: number; knock: number;
  elemental: Record<Element, number>; burnHeal: number; poison: number; noRegen: boolean; levelCap: number;
};
// Bump whenever balance or content changes, so recorded runs can be matched to the rules they ran under.
export const CONTENT_VERSION = "ns-0.45.0";
/** Counts up with every rule of a night that changed. A night keeps the number it started with (RunLog.rules, 0 when missing), so an open
 *  one goes on as it began and a recorded one replays the same. 1: upgrades count when gear is compared, a duel with a boss stays a duel,
 *  the alley dealer waits until somebody has stood there for a moment. 2: from wave 20 on the keepers of the city bring tricks of their own and
 *  make a last stand (game/late), and every step of heat has a rule (HEAT_RULES). 3: nobody falls
 *  down the last shaft of the Depths before the page "The bottom." has asked (game/dive). 4: what the first long playtest asked for: cities of many
 *  plans, keepers in another order every night, abilities on a key, levels without an end. 5: late waves of the city are thinner and
 *  each of them holds out longer and pays more (game/crowd); Graviton hits a tenth less hard. 6: the player hops over what is low and walks
 *  past what is thin (world/low), and the keepers of the Depths fight in the whole of their hall instead of a ring of fire. */
export const RULES = 6;
/** What a step of heat adds beside the numbers. Each one keeps those before it. */
export const HEAT_RULES: [number, string][] = [[1.5, "Every elite brings a friend"], [2, "Elites carry two traits"], [3, "Bosses hardly pause between moves"]];
/** The rules a night was started under. The Depths and the Tower have marks of their own on top: when only one of them changes, an open night in the city goes on. */
const STAGE_RULES: Partial<Record<StageId, string>> = { depths: "+kept1", tower: "+clock1" };
export const rulesOf = (stage?: StageId) => CONTENT_VERSION + ((stage && STAGE_RULES[stage]) ?? "");

// Replay log: per simulated tick three numbers (move x, move y quantized to -127..127, dash 0/1)
// plus discrete events [tick, type, value]. Event types: 1 choose, 2 reroll, 3 shrine open, 4 shrine pick, 5 ultimate,
// 14 the Tower's bell struck early, 6 dev ultimate grant, 8 dev wave skip, 9 dev skill set and 10 dev passive set (tests and bench only;
// a server would reject them), 7 arcana pick, 11 dev boss kill, 12 arcana reroll, 13 dev boss to phase two.
export type RunLog = { inputs: number[]; events: [number, number, number][]; rules?: number };
export type RunResult = {
  contentVersion: string; seed: number; classId: ClassId; heat: number;
  // Own skills still locked when the run started: they shape the deck, so a replay needs them (since ns-0.36.0).
  locked?: SkillId[];
  // Night Orders: arcana the run started with (the weekly run); a replay needs them too.
  orders?: ArcanaId[];
  // Street Cred talents in use (since ns-0.40.0).
  talents?: TalentId[];
  // The Lost One that came along from the start (since ns-0.45.0).
  pal?: PalId;
  // The place the run is in (since ns-0.37.0); the city when missing.
  stage?: StageId;
  outcome: "extracted" | "won" | "died" | "abandoned" | "in_progress";
  wave: number; kills: number; score: number; level: number; time: number; ticks: number; log: RunLog;
};
export const MAX_SKILLS = 6;
export const BOOSTS: Record<BoostStat, number> = { damage: 0.04, hp: 6, speed: 0.025, area: 0.04, haste: 0.025 };
export const MAX_PASSIVES = 6;
export const MAX_EVOS = 2;
// Kill-chain milestones: cosmetic callouts only.
export const COMBO_TIERS: [number, string][] = [[25, "KILLING SPREE"], [50, "RAMPAGE"], [100, "UNSTOPPABLE"], [250, "NIGHTMARE"], [500, "LEGENDARY"], [1000, "WIDE AWAKE"]];

const HASH = 32;
// Half-size of the gameplay view used for edge spawns (fixed so runs stay deterministic).
export const VIEW_HX = 360;
export const VIEW_HY = 225;
// Each boss brings its own retinue into the arena. Owner 26.10.: the fight is about the boss, so only a few
// minions, tuned per boss: flow scales the trickle, burst is the size of each call at 75/50/25 % health.
// Bosses without an entry are duels: nothing else in the ring (owner 26.10.: "also bosses without minions").
const BOSS_MINIONS: Partial<Record<EnemyKind, { kinds: EnemyKind[]; flow: number; burst: number }>> = {
  ratking: { kinds: ["rat", "rat", "plaguerat"], flow: 0.2, burst: 4 },
  dogcatcher: { kinds: ["hound", "chihuahua"], flow: 0.25, burst: 5 },
  fatcat: { kinds: ["officer", "bandit"], flow: 0.25, burst: 4 },
  pigeonqueen: { kinds: ["pigeon", "seagull"], flow: 0.25, burst: 5 },
  silverback: { kinds: ["officer", "k9"], flow: 0.2, burst: 4 },
  mothmother: { kinds: ["moth"], flow: 0.3, burst: 6 },
  broodmother: { kinds: ["roach", "roach", "sludge"], flow: 0.2, burst: 4 },
};
// Seconds an uncollected pickup lies on the street (owner 26.10.: XP stays, everything else 30 s).
export const pickupLife = (kind: Pickup["kind"]) => (kind === "xp" ? Infinity : 30);
export const ARENA_R = 300; // largest boss fire ring radius in world px; smaller where walls are near
export const SECTIONS = 8;
const SECTION_PX = (MAP_W * TILE) / SECTIONS;
const HW = (MAP_W * TILE) / HASH;
// Separation grid: fine cells; a neighbour can only overlap within its own radius, and regular enemies stay under
// SEP_REACH (bosses are larger but rare, and they still get pushed by what overlaps them).
/** What the picture of a fall needs to know: what did it, from where, how hard. No dice, nothing the rules read. */
const fell = (e: Enemy, px: number, py: number) => { const v = Math.hypot(e.vx, e.vy), far = v > 12; return { el: e.freeze > 0 ? "frost" : e.burnT > 0 ? "fire" : e.poisonT > 0 ? "toxic" : "hit", angle: far ? Math.atan2(e.vy, e.vx) : Math.atan2(e.y - py, e.x - px), arc: Math.min(1, 0.25 + v / 260) }; };
const SEP = 16, SW = (MAP_W * TILE) / SEP, SEP_REACH = 14;

export class Run {
  readonly seed: number;
  readonly rng: Rng;
  // The Depths swap all three when the player drops to the next floor (setMap).
  map: CityMap;
  col: Collision;
  flow: FlowField;
  /** The Depths' own rules (game/dive); null in the city. */
  dive: Dive | null = null;
  tower: Tower | null = null; // and up in the clock
  law: Law | null = null; // the house rule of an odd night (game/law)
  cross: Crossings | null = null; // what came along from the other two worlds (game/crossings)
  readonly cls: ClassDef;
  readonly classId: ClassId;
  readonly startGear: Partial<Record<Slot, Item>>;
  tick = 0;
  log: RunLog = { inputs: [], events: [], rules: RULES };
  /** The rules this night runs under (RULES when it is new). */
  get rules() { return this.log.rules ?? 0; }
  /** Whether the rule of this step of heat holds tonight. */
  hot(step: number) { return this.heat >= step && this.rules >= 2; }
  sound: Sound | null = null;
  onEvent: (kind: string, text: string, data?: unknown) => void = () => {};

  // Player.
  px: number; py: number;
  face = 1;
  // Player-selected horizontal direction, kept separate from auto-aiming skills that also update `face`.
  lookFace = 1;
  aimX = 1; aimY = 0;
  moving = false;
  hp = 100;
  iframes = 0;
  /** Where the last blow against the player came from. For the picture only. */
  blow = { x: 0, y: 1, at: -9 };
  /** Rules 2: the last keeper of the city, or of the Depths, has fallen. First a few seconds of peace, then the sun waits for an answer (ui/dawn). */
  dawn: "" | "soon" | "open" | "stay" | "home" = ""; private dawnT = 0;
  hurtT = 0;
  dashT = 0; dashCd = 0; dashX = 0; dashY = 0;
  dashBuf = 0; // a press shortly before the cooldown ends still dashes when it does
  chestsWave = 0;
  lastDash = -99; // time of the last dash
  dashHit = new Set<number>(); // enemies a dash already struck
  get dash() { return dashFor(this.classId); } // random chests dropped this wave; each one makes the next less likely
  castT = 0;
  root = 0;
  animT = 0;
  level = 1; xp = 0;
  caps = 0; keys = 0;
  score = 0; kills = 0; bossKills = 0;
  overflow = 0; private spare = 0;
  /** What this Waker can do on a key of its own, and the cards of the small hours (rules 4). */
  readonly ability = new Ability(this);
  hours = new Map<HourId, number>(); hourBusy = false; private boosted: Partial<Record<BoostStat, number>> = {}; private sugarT = 0;
  hourK(id: HourId) { return this.hours.size ? small.hourAt(id, this.hours.get(id) ?? 0) : 0; }
  /** The last level there is: none any more since rules 4. */
  get cap() { return this.rules >= 4 ? Infinity : this.stats.levelCap; }
  skills: OwnedSkill[] = [];
  passives = new Map<PassiveId, number>();
  evos = 0;
  goldRats = 0; // Golden Rats caught this run (achievements only)
  killsBy: Record<string, number> = {}; // kills per enemy kind, for the bestiary (no effect on play)
  gear: Partial<Record<Slot, Item>>;
  found: Item[] = [];
  // Crafting materials picked up this run; secured only by extraction.
  mats: Mats = noMats();
  blessings: string[] = [];
  bless = { damage: 0, hp: 0, speed: 0, area: 0, armor: 0, luck: 0, multi: 0, haste: 0 };
  perm = { damage: 0, hp: 0, speed: 0 };
  stats!: Stats;

  // World.
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  zones: Zone[] = [];
  pickups: Pickup[] = [];
  particles: Particle[] = [];
  particleCap = 1300;
  beams: Beam[] = [];
  telegraphs: Telegraph[] = [];
  rings: Ring[] = [];
  timers: { t: number; fn: () => void; src: string }[] = [];
  objectives: Objective[] = [];
  deeds: Deeds | null = null; // the night's work and its boons (rules 4)
  breakables: Prop[] = [];
  // The city doing things on its own: supply drops, sparks, bursts, food trucks (game/street).
  street!: StreetLife;
  readonly marks: Landmarks;
  readonly pals: Pals;
  readonly rivals: Rivals;
  readonly missions: Missions; // people who need a hand for a minute; asleep until the app calls begin()
  private breakBuckets = new Map<number, Prop[]>();
  nextId = 1;

  // Waves.
  phase: Phase = "play";
  time = 0;
  wave = 0;
  waveT = 0;
  spawnAcc = 0;
  affinity: Element[] = [];
  // The skills this run can offer (data/kits drawDeck): a hand of the Stray's own skills and of the street skills.
  deck: Set<SkillId>;
  boss: Enemy | null = null;
  bossIntro = 0;
  // Boss arena: a ring of fire around where the boss fight started. Nobody leaves until the boss is down.
  arena: { x: number; y: number; r: number; t: number; kettle?: { t: number; by: number }; air?: Air; floor?: Set<number>; hall?: { x0: number; y0: number; x1: number; y1: number } } | null = null; // hall: no ring at all, the walls of this room are the border (the Depths, rules 6)
  // air: what the border is made of (game/airs), floor: what can be walked in it; both rules 4. kettle: Silverback closes it in for a while (game/late)
  // Rules 4: the row of the night (game/keeperplan), read for the first time after the night knows its rules; who is due and has to wait;
  // who stands in the ring now; the other one of a pair, and what the two share (game/pair).
  private planned: KeeperPlan | null = null; get plan() { return (this.planned ??= new KeeperPlan(this.seed)); }
  owed: Turn[] = []; turnNow: Turn | null = null; second: Enemy | null = null; duo: Duo | null = null; twos = 0; vanDue = -1;
  private walled: Collision | null = null; /** walls and water only: what stops a keeper in his ring */ get walls() { return (this.walled ??= new Collision({ ...this.map, props: [] })); }
  waveDef: WaveDef = waveDef(0);
  /** Barriers, carts and queues (rules 4). */
  newfoes = new NewFoes(this);
  eventT = -1;
  exfil: Exfil | null = null;
  abandoned = false;
  goldT = 0;
  choices: Choice[] = [];
  rerolls = 2;
  bassT = 4; undyingWave = -1;
  arcanaReroll = 0;
  pendingLevels = 0;
  shake = 0;
  hitStop = 0;
  lastStop = -1;
  // Ultimate: charge 0..1 from kills and boss damage; ultT counts down while it runs.
  ult = 0;
  ultT = 0;
  // Owner 29.10.: every second boss upgrades the ultimate (levels 2-4); the fourth upgrade evolves it (ULT_MAX),
  // and an evolved ultimate goes off a second time right after the first (ultEcho marks that encore).
  ultLevel = 1;
  ultEcho = false;
  ultAcc = 0;
  ultBase = 0;
  ultFlash = 0;
  ultHit = new Set<number>();
  // Arcana: run rule cards and their bookkeeping.
  arcana: ArcanaId[] = [];
  readonly stage: StageId;
  readonly orders: ArcanaId[]; // the arcana the run started with (Night Orders), not picked in the run
  arcanaChoices: ArcanaId[] = [];
  secondWindUsed = false;
  feedKills = 0;
  /** Everybody who fell tonight, each for as many as he stood for (game/crowd), and how often every n-th of them was met. */
  private toll = 0; private met: Record<number, number> = {};
  /** What cards, boons and abilities count: from rules 5 on one of the few counts for those who stayed away. The page of the night counts heads (`kills`). */
  get fallen() { return this.rules >= 5 ? this.toll : this.kills; }
  /** Whether an n-th one has fallen. From rules 5 on none is missed: if he fell in the middle of another blast, the next one counts for him. */
  nth(n: number, worth = 1) { if (this.rules < 5) return this.kills % n === 0; const at = Math.floor(this.toll / n), was = this.met[n] ?? Math.floor((this.toll - worth) / n); this.met[n] = at; return at > was; }
  magnetT = 10;
  private arcanaGuard = false;
  private overkillGuard = false;
  // Damage meter and "caught by" for the end screen. Bookkeeping only: nothing in the sim reads it.
  // `src` names whoever is acting right now; things they spawn inherit it through srcMark/srcTag.
  src = "";
  dmgBy: Record<string, number> = {};
  lastHit = "";
  private mk = [0, 0, 0, 0, 0];
  srcMark() { const m = this.mk; m[0] = this.shots.length; m[1] = this.zones.length; m[2] = this.rings.length; m[3] = this.allies.length; m[4] = this.telegraphs.length; }
  srcTag(src: string) {
    const m = this.mk;
    for (let i = m[0]; i < this.shots.length; i++) this.shots[i].src ??= src;
    for (let i = m[1]; i < this.zones.length; i++) this.zones[i].src ??= src;
    for (let i = m[2]; i < this.rings.length; i++) this.rings[i].src ??= src;
    for (let i = m[3]; i < this.allies.length; i++) this.allies[i].src ??= src;
    for (let i = m[4]; i < this.telegraphs.length; i++) this.telegraphs[i].src ??= src;
  }
  private meter(v: number) { const k = this.src && !(this.src in ENEMIES) ? this.src : "other"; this.dmgBy[k] = (this.dmgBy[k] ?? 0) + v; }
  // Grave Shift ghosts and the kinds of recent kills they can be raised as.
  allies: Ally[] = [];
  recentKills: EnemyKind[] = [];
  // Alley Shade: seconds of guaranteed crits left (Smoke Bomb).
  critT = 0;
  // Wyrm: height above the street during Inferno Dive, 0..1 (drawn only).
  lift = 0;
  // Brawler rage 0..1: builds from hits taken and low health, boosts damage and lifesteal.
  rage = 0;
  combo = 0;
  comboT = 0;
  bestCombo = 0;
  heat: number;
  fatcatDown = false;
  lastBreakText = -1;
  bossKinds = new Set<string>();
  // Fog of war on the minimap: 8x8 sections, revealed by walking near them.
  revealed = new Uint8Array(SECTIONS * SECTIONS);
  seenDistricts = new Set<number>();
  radioBuff = { damage: 0, hp: 0, speed: 0 };
  district = 0;
  flowT = 0;

  // Spatial hash over enemies.
  private head = new Int32Array(HW * HW).fill(-1);
  private next = new Int32Array(4096);

  // Own skills not unlocked yet (data/codex). Part of the run's setup, so a replay passes the same list.
  readonly locked: readonly SkillId[];
  constructor(classId: ClassId, gear: Partial<Record<Slot, Item>>, seed: number, heat = 1, locked: readonly SkillId[] = [], orders: readonly ArcanaId[] = [], stage: StageId = "city", readonly talents: readonly TalentId[] = [], pal: PalId | null = null, rules = RULES) {
    this.log.rules = rules; // known before the city is laid out: a night from before rules 4 keeps the old one
    this.stage = stage;
    if (this.talent("newtricks")) this.rerolls += 2;
    if (this.talent("nightowl")) this.pendingLevels = 1;
    this.locked = locked;
    this.orders = [...orders];
    this.arcana.push(...orders);
    this.seed = seed;
    this.rng = new Rng(seed);
    this.map = stage === "depths" ? generateDepths(seed) : stage === "tower" ? generateTower(seed, 0, "weights") : rules >= 4 ? planCity(seed) : generateCity(seed);
    this.marks = new Landmarks(this.map, seed);
    this.street = new StreetLife(this);
    this.col = new Collision(this.map);
    this.flow = new FlowField(this.map);
    this.classId = classId;
    this.cls = CLASSES[classId];
    this.deck = new Set(drawDeck(classId, seed, locked));
    this.gear = { ...gear };
    this.startGear = { ...gear };
    this.heat = heat;
    const start = this.safePlayerSpawn();
    this.px = start.x;
    this.py = start.y;
    this.bucketBreakables();
    this.skills.push({ id: this.cls.start, level: 1, cd: 0.4, evo: false, t: 0, data: [] });
    this.recompute();
    this.hp = this.stats.maxHp;
    if (stage === "depths") this.dive = new Dive(this); else if (stage === "tower") this.tower = new Tower(this); else this.objectives = setupObjectives(this);
    this.pals = new Pals(this, pal);
    this.rivals = new Rivals(this);
    this.missions = new Missions(this);
    this.startWave(0);
    this.flow.update(this.px, this.py);
    this.cross = crossingsFor(this);
  }
  /** Keepsakes and a wound night, packed before the first step: event 20 of the log, always at tick 0. */
  pack(bits: number) { if (this.tick || !bits) return; this.log.events.push([0, 20, bits]); (this.cross ??= new Crossings(this)).unpack(bits); }
  /** The house rule of an odd night, before the first step: event 27 of the log, always at tick 0. */
  decree(bits: number) { if (this.tick || !bits) return; this.log.events.push([0, 27, bits]); this.law = new Law(this, bits); this.law.begin(); }
  private bucketBreakables() {
    this.breakBuckets.clear();
    this.breakables = this.map.props.filter((p) => p.hp);
    for (const b of this.breakables) {
      const k = this.bucketKey(b.x, b.y);
      (this.breakBuckets.get(k) ?? this.breakBuckets.set(k, []).get(k)!).push(b);
    }
  }
  /** The next floor of The Depths: a new place, the same Stray. Everything lying or flying around stays behind. */
  setMap(map: CityMap) {
    this.map = map;
    this.col = new Collision(map); this.flow = new FlowField(map);
    this.bucketBreakables();
    this.enemies = []; this.shots = []; this.zones = []; this.telegraphs = []; this.rings = []; this.beams = []; this.pickups = [];
    this.revealed.fill(0);
    const at = this.safePlayerSpawn(); this.px = at.x; this.py = at.y; this.ability.cancel();
    for (const a of this.allies) { a.x = at.x + this.rng.range(-20, 20); a.y = at.y + this.rng.range(-8, 20); }
    this.pals.regroup(this);
    this.dashT = 0; this.iframes = Math.max(this.iframes, 1); this.flowT = 0;
  }
  private safePlayerSpawn() {
    const s = this.map.spawn;
    if (!this.col.circleBlocked(s.x, s.y, 6)) return s;
    // Props can change independently of the plaza layout. If one blocks the authored start, find the
    // nearest open point in the same connected streets before initializing the player.
    for (let r = 8; r <= 256; r += 8) {
      for (let d = -r; d <= r; d += 8) {
        const candidates = [[s.x + d, s.y - r], [s.x + d, s.y + r], [s.x - r, s.y + d], [s.x + r, s.y + d]];
        for (const [x, y] of candidates) if (!this.col.circleBlocked(x, y, 6)) return { x, y };
      }
    }
    return s;
  }

  // ------------------------------------------------------------ talents (data/mastery)
  private lunchAt = 0; private lastStandUsed = false; private crowd = 0;
  private slipHits = new Set<number>();
  talent(id: TalentId) { return this.talents.includes(id); }
  private talentStep(dt: number) {
    if (this.pendingLevels && this.time > 0.6 && this.level === 1) { this.level++; this.openLevelUp(); }
    if (this.talent("packedlunch") && this.time >= this.lunchAt && this.hp > 0 && this.hp < this.stats.maxHp * 0.3) {
      this.lunchAt = this.time + 120; this.heal(this.stats.maxHp * 0.25);
      this.particles.push({ x: this.px, y: this.py - 40, vx: 0, vy: -24, life: 1.1, max: 1.1, color: "#7ee08a", size: 1, kind: "text", text: "LUNCH BREAK", big: true });
    }
    if (this.talent("crowdwork")) { this.crowd = 0; this.eachEnemyNear(this.px, this.py, 70, (e) => { if (!e.dead && (e.x - this.px) ** 2 + (e.y - this.py) ** 2 < 70 * 70) this.crowd++; }); }
    if (this.talent("slipstream") && this.dashT > 0) this.eachEnemyNear(this.px, this.py, 26, (e) => {
      if (e.dead || e.def.structure || this.slipHits.size >= 6 || this.slipHits.has(e.id) || (e.x - this.px) ** 2 + (e.y - this.py) ** 2 > (20 + e.r) ** 2) return;
      this.slipHits.add(e.id); this.dashCd -= 0.15;
      this.particles.push({ x: e.x, y: e.y - 10, vx: 0, vy: -20, life: 0.3, max: 0.3, color: "#5af0ff", size: 1, kind: "glow" });
    });
  }

  // ------------------------------------------------------------ stats
  passive(id: PassiveId) { return this.passives.get(id) ?? 0; }
  skill(id: SkillId) { return this.skills.find((s) => s.id === id); }
  gearStat(stat: Stat, el?: Element) {
    let v = 0;
    for (const s of SLOTS) {
      const it = this.gear[s];
      if (!it) continue;
      for (const l of it.stats) if (l.stat === stat && (stat !== "elemental" || !el || !it.element || it.element === el)) v += l.value;
    }
    return v;
  }
  has(a: ArcanaId) { return this.arcana.includes(a); }
  recompute() {
    const m = this.cls.mods, p = (id: PassiveId) => this.passive(id), a = (id: ArcanaId, on: number, off = 1) => (this.has(id) ? on : off);
    const old = this.stats?.maxHp ?? 0;
    const elemental = {} as Record<Element, number>;
    for (const el of ELEMENTS) elemental[el] = this.gearStat("elemental", el) + (el === "fire" ? (m.fire ?? 0) + a("coldblood", -0.4, 0) : 0);
    // The night's weather plays along (gfx/weather): rain makes volt hit harder, mist hides you (crits), a clear sky pays more XP.
    const sky = this.sky;
    if (sky === "rain") elemental.volt += 0.25;
    this.stats = {
      maxHp: Math.max(10, Math.round((this.cls.hp + p("nine") * 20 + this.gearStat("maxhp") + this.bless.hp - a("secondwind", 25, 0)) * (1 + this.perm.hp) * a("glass", 0.55))),
      speed: 92 * this.cls.speed * (1 + p("sneakers") * 0.08 + this.gearStat("speed") + this.bless.speed + this.perm.speed) * a("static", 0.88),
      damage: (1 + p("power") * 0.1 + this.gearStat("damage") + (m.damage ?? 0) + this.bless.damage) * (1 + this.perm.damage) * a("glass", 1.6) * a("chain", 0.85) * a("magnetar", 0.85),
      haste: Math.max(0.35, 1 - p("haste") * 0.08 - this.gearStat("haste") - this.bless.haste) * a("overclock", 0.65),
      area: (1 + p("reach") * 0.1 + this.gearStat("area") + (m.area ?? 0) + this.bless.area) * a("minibombs", 0.85),
      pickup: 34 * (1 + p("magnet") * 0.3 + this.gearStat("pickup") + (m.pickup ?? 0)) * a("magnetar", 3),
      luck: p("luck") * 0.1 + this.gearStat("luck") + this.bless.luck + (m.luck ?? 0),
      armor: p("armor") + this.gearStat("armor") + (m.armor ?? 0) + this.bless.armor,
      regen: this.cls.mods.noRegen || this.has("vampire") ? 0 : p("regen") * 0.4 + this.gearStat("regen"),
      crit: 0.05 + this.gearStat("crit") + (m.crit ?? 0) + p("luck") * 0.02 + a("lucky", 0.2, 0) + (sky === "mist" ? 0.05 : 0),
      multi: p("multi") + this.bless.multi,
      duration: 1 + p("duration") * 0.12,
      xp: (1 + p("greed") * 0.12 + this.gearStat("xp") + (m.xp ?? 0)) * a("rushhour", 1.5) * (sky === "clear" ? 1.1 : 1),
      dashCd: 2.2 * (1 + (m.dashCd ?? 0)) * (1 - (this.skill("horncharge")?.level ?? 0) * 0.06),
      knock: 1 + (m.knock ?? 0),
      elemental,
      burnHeal: m.burnHeal ?? 0,
      poison: 1 + (m.poison ?? 0),
      noRegen: !!m.noRegen,
      levelCap: this.classId === "robot" ? 75 : 60, // owner 26.10.: room to grow over 50 waves
    };
    this.dive?.finds.stats(this.stats); this.law?.stats(this.stats); this.stats.pickup *= 1 + this.hourK("arm");
    if (old && this.stats.maxHp > old) this.hp += this.stats.maxHp - old;
    this.hp = Math.min(this.hp, this.stats.maxHp);
  }
  // Keep level-ups spread across the full night: next levels require 185 XP at 10, 1,195 at 30 and 4,360 at 60.
  needed(level = this.level) { return Math.floor(10 + level * 6.5 + level * level * 1.1); }

  // ------------------------------------------------------------ waves
  startWave(i: number) {
    this.wave = i;
    this.waveT = 0;
    this.chestsWave = 0;
    const four = this.rules >= 4 && this.stage === "city", turn = four ? fight.dueTurn(this, i) : null;
    this.waveDef = four ? this.plan.wave(i) : waveDef(i, this.stage, undefined, this.rules); const due = four ? null : this.law?.keeper(i); if (due) { this.waveDef.boss = due.kind; this.waveDef.bossTier = due.tier; } this.law?.wave(i);
    const n = i < 4 ? 1 : i < 10 ? 2 : 3;
    this.affinity = this.rng.shuffle([...ELEMENTS]).slice(0, n);
    if (this.dive) {
      // Down here a "wave" is a room: no clock, no van, no golden rat, and its own guardians.
      const slot = (i + 1) / 5 - 1;
      if (this.waveDef.boss) this.spawnBoss(DEPTHS_BOSSES[slot % DEPTHS_BOSSES.length], this.waveDef.bossTier);
      this.waveDef.event = undefined; this.goldT = this.eventT = -1;
      for (const k of waveDef(i + 4, "depths", undefined, this.rules).fresh) this.onEvent("newfoe", ENEMIES[k].name, k);
      return;
    }
    if (this.tower) {
      // Up in the clock a "wave" is a floor, and the floor says whether a keeper stands on it.
      const keeper = this.tower.keeper(); if (keeper) this.spawnBoss(keeper, this.waveDef.bossTier);
      this.waveDef.event = undefined; this.goldT = this.eventT = -1;
      for (const k of waveDef(i + 2, "tower", undefined, this.rules).fresh) if (i > 0) this.onEvent("newfoe", ENEMIES[k].name, k);
      return;
    }
    if (four ? turn : this.waveDef.boss) this.spawnBoss(turn?.kind ?? this.waveDef.boss!, turn?.tier ?? this.waveDef.bossTier, turn);
    if (i > 0) this.onEvent("wave", `WAVE ${i + 1}`, this.affinity);
    for (const k of this.waveDef.fresh) if (i > 0) this.onEvent("newfoe", ENEMIES[k].name, k);
    if (this.waveDef.event && !(four && this.boss)) this.onEvent("nightevent", this.waveDef.event.name, this.waveDef.event.blurb);
    this.goldT = this.rng.chance(0.4 + this.stats.luck * 0.3) ? this.rng.range(12, 50) : -1;
    // Swarm events from wave 4 on, roughly every other wave.
    this.eventT = i >= 3 && this.rng.chance(0.55) ? this.rng.range(15, 45) : -1;
    // Start of waves 6, 11, 16, ...: offer extraction.
    // While the boss still holds you in the fire ring the van waits and pulls up after the K.O. instead
    // (it used to arrive on the timer and leave while you were trapped).
    // Rules 4: the wave after a keeper, whenever he came.
    if (four && !this.law?.has("staff") ? i > 0 && (i === this.vanDue || this.plan.at(i - 1)) : i > 0 && i % 5 === 0) { if (this.boss) this.exfilPending = true; else this.spawnExfil(); }
  }
  exfilPending = false;
  private slapT = -9; // SLAP! text at most every half second
  spawnExfil() {
    const p = this.spawnPoint(-150);
    this.exfil = { x: p.x, y: p.y, left: EXFIL_WINDOW, channel: 0 };
    this.onEvent("exfil", "");
  }
  spawnBoss(kind: EnemyKind, tier = 0, turn: Turn | null = null) {
    // The fight happens where the player stands: the ring centres near them (shifted at most ~80 px) and shrinks
    // where walls are close, so it never cuts through buildings. Anyone outside the new ring is pulled in.
    const hall = this.dive?.cur ?? this.tower?.hall, slot = (this.wave + 1) / 5 - 1, hpOf = (k: EnemyKind) => ENEMIES[k].hp, spot = hall ? { x: (hall.x + hall.w / 2) * TILE, y: (hall.y + hall.h / 2) * TILE, r: this.dive && this.rules >= 6 ? 300 : 218 } : turn ? fight.openRing(this) : this.arenaSpot();
    this.col.stand(-1e5, -1e5); // whatever he stands on is a thing like any other while the place is chosen
    if (!turn) this.arena = { x: spot.x, y: spot.y, r: spot.r, t: 0 };
    if (hall && this.dive && this.rules >= 6) this.arena!.hall = { x0: (hall.x + 1) * TILE, y0: (hall.y + 1) * TILE, x1: (hall.x + hall.w - 1) * TILE, y1: (hall.y + hall.h) * TILE - 6 };
    const inHall = this.arena?.hall;
    const pd = Math.hypot(this.px - spot.x, this.py - spot.y);
    if (!turn && pd > spot.r - 30) { const k = (spot.r - 40) / pd; this.px = spot.x + (this.px - spot.x) * k; this.py = spot.y + (this.py - spot.y) * k; }
    let p = turn ? fight.footing(this) : this.spawnPoint(30);
    if (turn) fight.scatter(this);
    else if (inHall) { const d = Math.hypot(spot.x - this.px, spot.y - this.py), k = d > 1 ? 150 / d : 0; p = k ? { x: this.px + (spot.x - this.px) * k, y: this.py + (spot.y - this.py) * k } : { x: spot.x, y: spot.y - 150 }; } // he stands between the player and the far wall
    else for (let i = 0; i < 16; i++) {
      const a = this.rng.range(0, Math.PI * 2), x = this.px + Math.cos(a) * 140, y = this.py + Math.sin(a) * 140;
      if (!this.col.circleBlocked(x, y, 12)) { p = { x, y }; break; }
    }
    if (!turn && !BOSS_MINIONS[kind]) {
      // A duel: everything else in and around the ring scatters.
      for (const o of this.enemies) if (!o.dead && !o.def.structure && Math.hypot(o.x - spot.x, o.y - spot.y) < spot.r + 80) { o.dead = true; this.burst(o.x, o.y - 6, "#8a7a68", 6, 60, "smoke"); }
    }
    const e = this.addEnemy(kind, p.x, p.y);
    e.boss = { phase: 0, pattern: 0, late: lateKit(this, kind, tier, turn?.n) };
    // Freeze the whole fight through the intro, the pause, and the boss name banner.
    this.bossIntro = BOSS_INTRO_SECONDS;
    e.state = 9; e.t = this.bossIntro; e.tell = true; e.boss.inv = this.bossIntro;
    e.tier = tier;
    // Boss health grows faster than the old linear wave curve, so late-run builds don't erase the fight.
    // Rules 4: strength belongs to the place in the row, not to the face and not to the wave he happens to come on.
    const at = turn && !this.law?.has("staff") ? turnWave(turn.n) : this.wave, bossStamina = 1.35 + at * 0.02;
    e.max = e.hp = e.hp * 3 * bossStamina * (1 + tier * 1.6) * (turn ? (placeHp(turn.n, kind) * (1 + at * 0.1)) / (1 + this.wave * 0.1) : this.dive ? slotHp(slot, hpOf) : this.tower ? (hpOf(BOSS_CYCLE[slot % BOSS_CYCLE.length]) / hpOf(kind)) * 1.1 : 1) * (this.law?.tough ?? 1);
    this.boss = e;
    if (turn) { this.vanDue = this.wave + 1; if (turn.pair) this.spawnSecond(turn, e); fight.ready(this, turn); }
    this.clampBossInArena();
    this.sound?.play(`c:boss:${kind}`);
    this.onEvent("boss", turn?.pair && this.second ? turn.pair.name : `${ENEMIES[kind].name}${tier ? ` ${"I".repeat(tier + 1)}` : ""}`);
  }
  /** The other one of a pair (game/pair). Together they have the health of one. */
  private spawnSecond(turn: Turn, e: Enemy) {
    const kind = turn.pair!.who.find((k) => k !== e.kind); if (!kind) return; const p = fight.footing(this, 1.9), o = this.addEnemy(kind, p.x, p.y);
    e.max = e.hp = e.max / 2; o.max = o.hp = e.hp; o.boss = { phase: 0, pattern: 0, late: lateKit(this, kind, turn.tier, turn.n) };
    o.state = 9; o.t = this.bossIntro; o.tell = true; o.boss.inv = this.bossIntro; o.tier = turn.tier;
    this.second = o; this.duo = { pair: turn.pair!, ids: [e.id, o.id], kinds: [e.kind, o.kind], turn: e.id, busy: false, t: 0 };
  }
  // A point just outside the visible screen, reachable on foot.
  spawnPoint(margin = 0): { x: number; y: number } {
    if (this.dive) return this.dive.spot();
    if (this.tower) return this.tower.spot();
    const hx = VIEW_HX + 24 + margin, hy = VIEW_HY + 24 + margin;
    for (let tries = 0; tries < 40; tries++) {
      const side = this.rng.int(4), t = this.rng.range(-1, 1), out = this.rng.range(0, 40);
      const x = this.px + (side === 0 ? -hx - out : side === 1 ? hx + out : t * hx);
      const y = this.py + (side === 2 ? -hy - out : side === 3 ? hy + out : t * hy);
      if (x < 180 || y < 180 || x > MAP_W * TILE - 180 || y > MAP_H * TILE - 180) continue;
      if (this.col.circleBlocked(x, y, 8)) continue;
      if (this.flow.at(x, y) > 44) continue;
      return { x, y };
    }
    const a = this.rng.range(0, Math.PI * 2), origin = { x: this.px + Math.cos(a) * 200, y: this.py + Math.sin(a) * 200 };
    // The old random fallback skipped every safety check and could put a wave inside a building.
    for (let r = 0; r <= 320; r += 8) {
      for (let dy = -r; dy <= r; dy += 16) {
        for (const [x, y] of [[origin.x + dy, origin.y - r], [origin.x + dy, origin.y + r], [origin.x - r, origin.y + dy], [origin.x + r, origin.y + dy]]) {
          if (x < 180 || y < 180 || x > MAP_W * TILE - 180 || y > MAP_H * TILE - 180) continue;
          if (!this.col.circleBlocked(x, y, 8) && this.flow.at(x, y) <= 44) return { x, y };
        }
      }
    }
    return { x: this.px, y: this.py };
  }
  addEnemy(kind: EnemyKind, x: number, y: number, opts: { elite?: boolean; shield?: Element | null; objective?: Objective; tier?: number; stout?: boolean } = {}): Enemy {
    const def = ENEMIES[kind];
    const w = this.wave;
    const waveScale = this.waveScale();
    const hpScale = (def.boss ? 1 + w * 0.1 : def.structure ? 1 + w * 0.05 : waveScale) * (1 + this.radioBuff.hp) * this.heat;
    const elite = !!opts.elite;
    const tier = opts.tier ?? 0;
    // Owner 26.10.: even wave-1 rats died to a single hit of a starting skill. Regular enemies have three times
    // their listed health, so fodder takes two or three hits from the start.
    // Regular enemies are never a one-shot, but the first two waves ramp up (balance runs 27.10.: single-target
    // starters were overrun at x3 from the first second).
    const tough = def.boss || def.structure ? 1 : [1.5, 1.8, 2.2, 2.6][this.wave] ?? 3;
    const stout = opts.stout && !elite && this.thinned < 1 ? stoutOf(w) : null; // one of the few who stand for many
    const max = def.hp * tough * (stout?.hp ?? 1) * hpScale * (elite ? 8 : 1) * (tier ? 0.5 : 1);
    const e: Enemy = {
      id: this.nextId++, def, kind, x, y, vx: 0, vy: 0, hp: max, max, r: def.radius * (elite ? 1.3 : 1) * (tier ? 0.75 : 1), elite,
      shield: opts.shield ? { el: opts.shield, hp: max * 0.6, max: max * 0.6 } : null,
      flash: 0, slow: 0, slowT: 0, burn: 0, burnT: 0, poison: 0, poisonT: 0, freeze: 0, stun: 0,
      state: 0, t: 0, cd: this.rng.range(0.5, 2), dx: 0, dy: 0, face: x < this.px ? 1 : -1, anim: this.rng.range(0, 4), tell: false, dead: false,
      buff: 0, spawn: def.structure ? 0 : 0.35, life: 0, objective: opts.objective, tick: 0, tier, loot: 0, numAcc: 0, numT: -1, numCrit: false,
    };
    if (stout) e.pay = stout.pay;
    if (this.hours.has("cold") && !def.boss && !def.structure) { e.slow = this.hourK("cold"); e.slowT = 3.3; }
    this.enemies.push(e);
    this.tower?.born(e);
    return e;
  }
  // Playtest 26.10.: enemies died in one hit and late runs were far too easy. One smooth curve from wave 2:
  // about x2.3 at wave 5, x4.7 at 10, x12 at 20, x23 at 30 and x58 at 50.
  // At 75, 50 and 25 % boss health a wave of its retinue bursts out of the flames all around the ring.
  private retinueWaves(lost: number) {
    const b = this.boss, a = this.arena, crew = b && !this.duo ? BOSS_MINIONS[b.kind] : undefined;
    if (!b || !a || !crew || !b.boss) return;
    const list = this.turnNow ? fight.crewOf(this, crew.kinds) : crew.kinds;
    const step = Math.floor(lost * 4); // 1 at 75 %, 2 at 50 %, 3 at 25 %
    if (step <= (b.boss.waves ?? 0) || step > 3) return;
    b.boss.waves = step;
    const n = crew.burst + step;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + this.rng.range(-0.1, 0.1);
      const x = a.x + Math.cos(ang) * a.r * 0.9, y = a.y + Math.sin(ang) * a.r * 0.9, on = this.turnNow ? nearFloor(this.col, x, y, a, 22) : null;
      this.addEnemy(this.rng.pick(list), on?.x ?? x, on?.y ?? y);
    }
    // Duchess Coo, Madame Nine and Mother Moth call their crew as "her".
    const her = b.kind === "pigeonqueen" || b.kind === "madamenine" || b.kind === "mothmother" || b.kind === "broodmother";
    this.onEvent("toast", `${b.def.name.toUpperCase()} CALLS ${her ? "HER" : "HIS"} CREW`);
  }
  // Keeps the player (and the boss) inside the fire ring. Touching the flames costs 20 % of max health.
  holdInArena(dt: number) {
    const a = this.arena!;
    a.t += dt; if (a.air) fight.fightStep(this, dt);
    if (a.hall) { this.clampBossInArena(); return; } // the walls hold everybody, and nothing burns
    if (a.kettle && (a.kettle.t += dt) > KETTLE_SECONDS) a.kettle = undefined;
    const rr = this.arenaRadius();
    const dx = this.px - a.x, dy = this.py - a.y, d = Math.hypot(dx, dy) || 1;
    if (d > rr - 10) {
      this.px = a.x + (dx / d) * (rr - 10); this.py = a.y + (dy / d) * (rr - 10);
      // Owner 26.10.: the flames take 20 % of max health, through dash and armor.
      if (a.air && a.air.kind !== "fire") fight.edge(this, dx / d, dy / d);
      else if (this.iframes <= 0) { this.src = "flames"; this.hurtPlayer(this.stats.maxHp * 0.2, { x: this.px + dx / d * 20, y: this.py + dy / d * 20 }, true); this.iframes = 1; this.onEvent("toast", "THE FLAMES BURN!"); this.src = ""; }
      // A border that moves never pushes anybody into a wall.
      if (a.floor && this.arena === a && this.col.circleBlocked(this.px, this.py, 6)) { const p = nearFloor(this.col, this.px, this.py, { ...a, r: Math.max(60, rr) }, 12, 6); if (p) { this.px = p.x; this.py = p.y; } }
    }
    this.clampBossInArena();
  }
  private clampBossInArena() {
    this.clampOne(this.boss); if (this.second) this.clampOne(this.second);
  }
  private clampOne(b: Enemy | null) {
    const a = this.arena;
    if (!a || !b || b.dead) return;
    // Dogcatcher's animated rig is much wider than its hit radius. Keep the full figure behind the fire wall.
    const pad = Math.max(b.r, b.kind === "dogcatcher" ? 128 : b.r), h = a.hall;
    if (h) { b.x = Math.max(h.x0 + pad, Math.min(h.x1 - pad, b.x)); b.y = Math.max(h.y0 + b.r + 14, Math.min(h.y1 - b.r, b.y)); return; }
    const limit = Math.max(12, this.arenaRadius() - pad);
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    if (d > limit) { b.x = a.x + (dx / d) * limit; b.y = a.y + (dy / d) * limit; if (a.air) airHolds(this, b); }
  }
  // Centre and radius for the fire ring: candidates on a grid around the player; for each the largest radius
  // (300 down to 180, owner 26.10.: "bigger") whose rim stays clear of walls and whose inside is mostly open. Bigger wins, then nearer.
  private arenaSpot() {
    let best = { x: this.px, y: this.py, r: 140 }, bestScore = -Infinity;
    for (let gy = -2; gy <= 2; gy++) for (let gx = -2; gx <= 2; gx++) {
      const x = this.px + gx * 40, y = this.py + gy * 40;
      if (this.col.circleBlocked(x, y, 10)) continue;
      for (let r = ARENA_R; r >= 180; r -= 20) {
        let rim = 0, inside = 0;
        for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; if (this.col.circleBlocked(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10), 4)) rim++; }
        for (const k of [0.3, 0.6]) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; if (this.col.circleBlocked(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, 4)) inside++; }
        if (rim <= 5 && inside <= 6) {
          const score = r * 10 - Math.hypot(gx, gy) * 30;
          if (score > bestScore) { bestScore = score; best = { x, y, r }; }
          break;
        }
      }
    }
    return best;
  }
  // Boss wheels: curve steadily, come back like a boomerang, or bounce once off the fire ring.
  private wheelPath(s: Shot, dt: number) {
    if (s.wmode === "curve") { const a = (s.turn ?? 1.5) * dt, c = Math.cos(a), n = Math.sin(a); [s.vx, s.vy] = [s.vx * c - s.vy * n, s.vx * n + s.vy * c]; }
    const home = this.second && s.src === this.second.kind ? this.second : this.boss; // back to whoever threw it
    if (s.wmode === "boomerang" && s.t > 0.7 && home) {
      const dx = home.x - s.x, dy = home.y - 8 - s.y, d = Math.hypot(dx, dy) || 1;
      s.vx += ((dx / d) * 330 - s.vx) * Math.min(1, dt * 3); s.vy += ((dy / d) * 330 - s.vy) * Math.min(1, dt * 3);
      if (d < 18) s.life = 0;
    }
    if (s.wmode === "bounce" && this.arena && !s.ricochet) {
      const a = this.arena, nx = s.x - a.x, ny = s.y - a.y, d = Math.hypot(nx, ny) || 1, h = a.hall;
      if (h) { const side = s.x < h.x0 + 14 && s.vx < 0 || s.x > h.x1 - 14 && s.vx > 0, end = s.y < h.y0 + 14 && s.vy < 0 || s.y > h.y1 - 14 && s.vy > 0; if (side) s.vx = -s.vx; if (end) s.vy = -s.vy; if (side || end) { s.ricochet = 1; s.life = Math.max(s.life, 1.4); } return; }
      if (d > this.arenaRadius() - 16) { const ux = nx / d, uy = ny / d, dot = s.vx * ux + s.vy * uy; s.vx -= 2 * dot * ux; s.vy -= 2 * dot * uy; s.ricochet = 1; s.life = Math.max(s.life, 1.4); }
    }
  }
  arenaRadius() { const a = this.arena; return a?.hall ? a.r : a ? a.r + Math.max(0, 1 - a.t) * 140 - Math.max(airIn(a.air), a.kettle ? a.kettle.by * kettleShut(a.kettle.t) : 0) : 0; }
  waveScale(w = this.wave) { return 1 + w * 0.28 + 0.01 * Math.pow(w, 2.15); }
  inView(x: number, y: number) { return Math.abs(x - this.px) < VIEW_HX && Math.abs(y - this.py) < VIEW_HY; }
  /** The share of the crowd that comes on this wave (rules 5, game/crowd); all of it under older rules, in the Depths and in the Tower. */
  get thinned() { return this.rules >= 5 && this.stage === "city" ? crowdOf(this.wave) : 1; }
  private spawnTick(dt: number) {
    const def = this.waveDef;
    let alive = this.enemies.length;
    // Keep the visible midgame readable: wave is zero-based (wave 9 is shown as wave 10).
    const crowdScale = (this.wave >= 9 && this.wave < 30 ? 0.85 : 1) * (this.rivals.foe ? 0.3 : 1) * (this.boss ? 1 : this.thinned); // a duel: the street mostly watches
    // During a boss fight only a trickle of its retinue, growing a little with the damage it has taken
    // (owner 26.10.: the focus is the boss; skill shots aim themselves, so crowds would soak them all).
    const lost = this.boss ? 1 - this.boss.hp / this.boss.max : 0;
    const crew = this.boss ? BOSS_MINIONS[this.boss.kind] : undefined;
    const cap = this.boss ? Math.min(def.cap, 6 + Math.round(lost * 8)) : Math.floor(def.cap * crowdScale);
    this.retinueWaves(lost);
    if (this.boss && (!crew || this.turnNow)) return; // a duel: nothing else comes. Rules 4: with every keeper
    this.spawnAcc += dt * def.rate * 0.8 * (this.boss ? (crew?.flow ?? 0.25) * (1 + lost) : crowdScale) * (0.85 + this.heat * 0.15) * (this.has("rushhour") ? 1.5 : 1);
    while (this.spawnAcc >= 1 && alive < cap) {
      this.spawnAcc -= 1;
      // During a boss fight only its own retinue comes, out of the flames at the ring's edge.
      const minions = this.boss && this.arena ? BOSS_MINIONS[this.boss.kind]?.kinds : undefined;
      const kind = minions ? this.rng.pick(minions) : this.rng.weighted(def.pool);
      const p = ENEMIES[kind].pack;
      const pack = p ? this.rng.between(p[0], p[1] + Math.floor(this.wave / 4)) : 1;
      let at = this.spawnPoint();
      if (minions && !this.arena!.hall) { const a = this.rng.range(0, Math.PI * 2); at = { x: this.arena!.x + Math.cos(a) * this.arena!.r * 0.85, y: this.arena!.y + Math.sin(a) * this.arena!.r * 0.85 }; }
      const shieldChance = this.wave === 0 ? 0 : Math.min(0.55, 0.12 + this.wave * 0.03);
      for (let i = 0; i < pack && alive < cap; i++) {
        const elite = this.rng.chance(this.boss ? def.elite : Math.min(1, def.elite / this.thinned)); // fewer, but as many elites as ever
        const shield = this.rng.chance(shieldChance) ? this.rng.pick(this.affinity) : null;
        this.addEnemy(kind, at.x + this.rng.range(-14, 14), at.y + this.rng.range(-14, 14), { elite, shield, stout: !this.boss });
        alive++;
      }
    }
    if (this.spawnAcc > 3) this.spawnAcc = 3;
  }
  // Scripted swarms that make endless runs feel alive.
  private swarmEvent() {
    const w = this.wave;
    const crowdScale = (!this.boss && w >= 9 && w < 30 ? 0.85 : 1) * (this.boss ? 1 : this.thinned), some = { stout: !this.boss };
    const count = (n: number) => Math.max(1, Math.floor(n * crowdScale));
    const kind = this.rng.weighted<string>([["ring", 3], ["stampede", w >= 8 ? 2 : 0], ["flock", 2], ["ambush", w >= 18 ? 1.2 : 0]]);
    if (kind === "ring") {
      const n = count(24 + w * 2), foe: EnemyKind = w > 12 && this.rng.chance(0.5) ? "roach" : w > 6 && this.rng.chance(0.5) ? "plaguerat" : "rat";
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = this.px + Math.cos(a) * 300, y = this.py + Math.sin(a) * 210;
        if (!this.col.circleBlocked(x, y, 6)) this.addEnemy(foe, x, y, some);
      }
      this.onEvent("toast", "SURROUNDED!");
    } else if (kind === "stampede") {
      const dir = this.rng.chance(0.5) ? 1 : -1, n = count(8 + Math.floor(w / 2));
      for (let i = 0; i < n; i++) {
        const e = this.addEnemy(this.rng.chance(0.3) ? "bulldog" : "hound", this.px - dir * 380, this.py + (i - n / 2) * 18, some);
        e.state = 2; e.t = 3.2; e.dx = dir; e.dy = 0;
      }
      this.onEvent("toast", "STAMPEDE!");
    } else if (kind === "flock") {
      const foe: EnemyKind = w >= 12 || this.stage === "depths" ? "moth" : w >= 4 ? "seagull" : "pigeon", n = count(20 + w * 2); // no gulls in the sewers: moths swarm to your light
      const a = this.rng.range(0, Math.PI * 2);
      for (let i = 0; i < n; i++) this.addEnemy(foe, this.px + Math.cos(a) * 340 + this.rng.range(-40, 40), this.py + Math.sin(a) * 240 + this.rng.range(-40, 40), some);
      this.onEvent("toast", "INCOMING FLOCK!");
    } else {
      for (let i = 0; i < count(4 + Math.floor(w / 6)); i++) { const p = this.spawnPoint(-120); this.addEnemy("mimic", p.x, p.y, some); }
      this.onEvent("toast", "SOMETHING IN THE TRASH...");
    }
  }

  // ------------------------------------------------------------ damage
  dealDamage(e: Enemy, base: number, el: El, opts: { shieldPierce?: number; stun?: number; knock?: number; kx?: number; ky?: number; slow?: number; slowT?: number; burn?: number; poison?: number; freeze?: number; noCrit?: boolean; quiet?: boolean } = {}) {
    if (e.dead || e.spawn > 0) return 0;
    if ((e.boss?.inv ?? 0) > 0 || (e.boss?.z ?? 0) > 12) return 0;
    if (e.kind === "possum" && e.state === 9) return 0;
    if (e.kind === "gator" && e.state === 1) return 0;
    if (!clockworkOpen(e)) return 0;
    const open = e.state === 3 && (e.kind === "lamprey" || e.kind === "kettle") ? 2 : clockworkOpen(e); // gasping, cooling down: the moment to strike
    let dmg = open * base * this.stats.damage * (el ? 1 + this.stats.elemental[el] : 1) * (0.92 + this.rng.next() * 0.16);
    if (this.classId === "alien" && this.rules >= 5) dmg *= 0.9; // owner 28.12.: a little too strong next to the others
    if (e.boss?.own?.on) dmg *= MECHANICS[e.kind]?.guard?.(this, e) ?? 1;
    if (this.wave >= 9 && this.wave < 30) dmg *= 0.92;
    let crit = false;
    const far = this.passive("highnoon") && (e.x - this.px) ** 2 + (e.y - this.py) ** 2 > 120 * 120 ? this.passive("highnoon") * 0.04 : 0;
    if (!opts.noCrit && (this.critT > 0 || this.rng.chance(this.stats.crit + far))) { dmg *= (this.has("lucky") ? 3 : this.classId === "human" ? 2.5 : 2) + this.passive("sharpeye") * 0.15; crit = true; }
    else if (this.has("lucky")) dmg *= 0.8;
    if (this.has("coldblood") && (e.slowT > 0 || e.freeze > 0)) dmg *= 1.75;
    if (this.has("biggame")) dmg *= e.elite || e.def.boss ? 1.9 : 0.75;
    if (this.rage > 0) dmg *= 1 + this.rage * 0.6;
    if (this.crowd) dmg *= 1 + Math.min(10, this.crowd) * 0.03;
    if (e.mark !== undefined && this.time - e.mark < 4) dmg *= 1.25;
    // Passive damage rules.
    if (this.moving) dmg *= 1 + this.passive("momentum") * 0.06;
    if (this.hp < this.stats.maxHp * 0.3) dmg *= 1 + this.passive("laststand") * 0.08;
    if (e.hp >= e.max) dmg *= 1 + this.passive("firststrike") * 0.12;
    // The Strays' own passives.
    // Owner 27.10.: passives stay modest, at most +20 % at level 5.
    if (e.burnT > 0) dmg *= 1 + this.passive("hellblood") * 0.04;
    if (e.freeze > 0 || e.slowT > 0) dmg *= 1 + this.passive("mademan") * 0.04;
    if (e.mark !== undefined && this.time - e.mark < 4) dmg *= 1 + this.passive("deathmark") * 0.04;
    if (this.passive("hoard")) dmg *= 1 + Math.min(this.passive("hoard") * 0.03, (this.caps / 40) * 0.01);
    // Hit-stop tier 1: crits on elites and bosses, rate limited so long fights do not stutter.
    if (crit && (e.elite || e.def.boss) && this.time - this.lastStop > 0.6) { this.hitStop = Math.max(this.hitStop, 0.035); this.lastStop = this.time; }
    if (e.freeze > 0 || (opts.freeze && e.slowT > 0)) dmg *= 1.25;
    if (e.def.boss && (e.boss?.phase ?? 0) > 0) dmg *= 0.75; // a harder second phase
    if (e.kind === "officer" && e.state !== 2) dmg *= 0.6;
    if (this.dive) dmg *= this.dive.finds.might(e);
    if (e.shield) {
      const match = el === e.shield.el;
      const amt = dmg * (match ? 1.2 : Math.max(0.12, opts.shieldPierce ?? 0));
      e.shield.hp -= amt;
      if (e.flash < -0.12) e.flash = 0.06;
      this.meter(amt);
      if (!opts.quiet) this.numberFor(e, amt, ELEMENT_COLOR[e.shield.el], match);
      this.sound?.play("shield");
      if (e.shield.hp <= 0) {
        const col = ELEMENT_COLOR[e.shield.el];
        e.shield = null;
        e.stun = Math.max(e.stun, 1.1);
        this.sound?.play("break");
        this.burst(e.x, e.y - e.r, col, 14, 90, "shard");
        if (this.time - this.lastBreakText > 0.35) { this.lastBreakText = this.time; this.particles.push({ x: e.x, y: e.y - e.r * 2 - 6, vx: 0, vy: -20, life: 0.8, max: 0.8, color: col, size: 1, kind: "text", text: "BREAK", big: false }); }
        this.score += 25;
      }
      this.dive?.finds.hit(e, amt, crit);
      return amt;
    }
    this.meter(Math.min(dmg, Math.max(0, e.hp)));
    e.hp -= dmg; if (e.kind === "cart") this.newfoes.struck(e, dmg);
    if (e.hp > 0 && !e.def.boss && !e.def.structure && this.talent("closer") && e.hp < e.max * (e.elite ? 0.06 : 0.12)) e.hp = 0;
    if (this.rage > 0.05) this.burnHeal(Math.min(0.6, dmg * 0.006 * this.rage)); // lifesteal shares the 2 HP/s cap
    if (e.def.boss && this.ultT <= 0) this.chargeUlt((Math.min(dmg, e.max) / e.max) * 0.5);
    // Flash at most every 0.12s so dense fights do not turn into white blobs.
    if (e.flash < -0.12) e.flash = 0.06;
    if (!opts.quiet) this.numberFor(e, dmg, crit ? "#ffd25c" : el ? ELEMENT_COLOR[el] : "#ffffff", crit);
    // Crits flash a hit star on the body (gfx/fxbook), rate-limited by the particle budget.
    if (crit && !opts.quiet && this.particles.length < 700) this.particles.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y - e.r - (Math.random() * e.r * 0.6), vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#ffd25c", size: Math.min(14, 6 + e.r * 0.4), kind: "fx", text: "spark", el: el === "frost" ? "frost" : el === "volt" ? "volt" : el === "toxic" ? "toxic" : "fire" });
    if (opts.knock && !e.def.structure && !e.def.boss) {
      const k = (opts.knock * this.stats.knock) / Math.sqrt(e.def.mass);
      e.vx += (opts.kx ?? 0) * k;
      e.vy += (opts.ky ?? 0) * k;
    }
    if (opts.slow) { e.slow = Math.max(e.slow, opts.slow); e.slowT = Math.max(e.slowT, (opts.slowT ?? 1.2) * this.stats.duration); }
    if (opts.burn) { e.burn = Math.max(e.burn, opts.burn); e.burnT = 3 * this.stats.duration; }
    if (opts.poison) { e.poison = Math.max(e.poison, opts.poison); e.poisonT = 3 * this.stats.duration * this.stats.poison; }
    if (opts.freeze && !e.def.boss && !e.def.structure) e.freeze = Math.max(e.freeze, opts.freeze);
    if (this.passive("frostbite") && !e.def.boss && !e.def.structure && this.rng.chance(this.passive("frostbite") * 0.03)) e.freeze = Math.max(e.freeze, 0.6);
    if (el === "frost" && !e.def.boss && !e.def.structure) { const cs = this.skill("cementshoes"); if (cs && this.rng.chance(0.15 + cs.level * 0.05)) e.freeze = Math.max(e.freeze, 0.9); }
    if (opts.stun && !e.def.structure) e.stun = Math.max(e.stun, e.def.boss ? opts.stun * 0.3 : opts.stun);
    // Cash: now and then a hit makes the enemy stop to count the money, and a cash kill can shake loose a cap.
    if (el === "cash" && !e.def.boss && !e.def.structure && this.rng.chance(0.06)) { e.stun = Math.max(e.stun, 0.4); if (this.particles.length < 800) this.particles.push({ x: e.x, y: e.y - e.r * 2 - 4, vx: 0, vy: -26, life: 0.6, max: 0.6, color: "#ffd23a", size: 1, kind: "text", text: "$$", big: false }); }
    this.sound?.play(el === "fire" ? "hitfire" : el === "frost" ? "hitfrost" : el === "volt" ? "hitvolt" : el === "toxic" ? "hittoxic" : "hit");
    if (crit) this.sound?.play("crit"); else if (e.elite || e.def.boss) this.sound?.play("heavy");
    if (e.hp <= 0) {
      const excess = -e.hp;
      this.kill(e);
      if (el === "cash" && this.rng.chance(0.12)) this.drop("caps", e.x, e.y, 1);
      // Overkill: spill the extra damage into the nearest enemy (never chains).
      const ok = this.passive("overkill");
      if (ok && excess > 1 && !this.overkillGuard) {
        const n = this.nearest(e.x, e.y, 80, new Set([e.id]), false);
        if (n) { this.overkillGuard = true; this.dealDamage(n, (excess * ok * 0.25) / this.stats.damage, el, { noCrit: true }); this.overkillGuard = false; this.beams.push({ pts: [{ x: e.x, y: e.y - e.r }, { x: n.x, y: n.y - n.r }], life: 0.12, max: 0.12, color: "#ffb04a", width: 1 }); }
      }
    }
    if (!this.arcanaGuard && this.arcana.length) this.arcanaOnHit(e, dmg, crit, el);
    this.dive?.finds.hit(e, dmg, crit);
    return dmg;
  }
  // Arcana on-hit rules. Guarded so their own damage never re-triggers them.
  private arcanaOnHit(e: Enemy, dmg: number, crit: boolean, el: El) {
    this.arcanaGuard = true;
    if (crit && this.has("chain")) this.explode(e.x, e.y - 4, 26 * this.stats.area, dmg * 0.6 / this.stats.damage, el, false);
    if (this.has("static") && this.rng.chance(0.2)) {
      const skip = new Set([e.id]);
      const n = this.nearest(e.x, e.y, 80, skip, false);
      if (n) {
        this.dealDamage(n, (dmg * 0.5) / this.stats.damage, "volt", { noCrit: true });
        this.beams.push({ pts: [{ x: e.x, y: e.y - e.r }, { x: n.x, y: n.y - n.r }], life: 0.18, max: 0.18, color: "#c39bff", width: 1, jag: 5 });
      }
    }
    this.arcanaGuard = false;
  }
  openArcana() {
    if (this.arcana.length >= ARCANA_IDS.length) return; // all twelve in hand: a table without cards could never be left
    this.arcanaReroll = 1;
    this.arcanaChoices = this.rng.shuffle(ARCANA_IDS.filter((a) => !this.has(a) && !this.law?.spare(a))).slice(0, 3); if (!this.arcanaChoices.length) return;
    this.phase = "arcana";
    this.sound?.play("level");
    this.onEvent("arcana", "");
  }
  // Owner 26.10.: one free reroll per arcana pick when all three cards are bad.
  rerollArcana() {
    if (this.arcanaReroll <= 0 || this.phase !== "arcana") return false;
    this.log.events.push([this.tick, 12, 0]);
    this.arcanaReroll--;
    const pool = ARCANA_IDS.filter((a) => !this.has(a) && !this.law?.spare(a));
    const fresh = pool.filter((a) => !this.arcanaChoices.includes(a));
    this.arcanaChoices = this.rng.shuffle(fresh.length >= 3 ? fresh : pool).slice(0, 3);
    return true;
  }
  chooseArcana(i: number) {
    const id = this.arcanaChoices[i];
    if (!id || this.phase !== "arcana") return;
    this.log.events.push([this.tick, 7, i]);
    this.arcana.push(id);
    this.arcanaChoices = [];
    this.recompute();
    this.onEvent("toast", `ARCANA ${ARCANA[id].numeral}: ${ARCANA[id].name.toUpperCase()}`);
    this.phase = "play";
    if (this.pendingLevels) this.openLevelUp();
  }
  // Damage numbers are summed per enemy and shown at most every 0.25s.
  numberFor(e: Enemy, v: number, color: string, crit: boolean) {
    e.numAcc += v;
    if (crit) e.numCrit = true;
    if (this.time - e.numT < 0.25 && !e.dead && e.hp > 0) return;
    this.number(e.x, e.y - e.r * 2, e.numAcc, e.numCrit ? "#ffd25c" : color, e.numCrit, false);
    e.numAcc = 0; e.numCrit = false; e.numT = this.time;
  }
  number(x: number, y: number, v: number, color: string, crit: boolean, big = false) {
    // Playtest 26.10.: crowds buried the fight under numbers. Plain hits are capped and short-lived; crits pop.
    if (!crit && !big && this.textCount > 26) return;
    if (this.particles.length > 700) return;
    const n = Math.max(1, Math.round(v)), text = n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : String(n);
    const life = crit || big ? 0.8 : 0.5;
    this.particles.push({ x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * 16, vy: crit ? -52 : -38, life, max: life, color, size: 1, kind: "text", text: crit ? text + "!" : text, big: crit || big });
  }
  kill(e: Enemy) {
    if (e.dead) return;
    if (e.kind === "rival") { this.rivals.yield(this, e); return; }
    if (e.kind === "possum" && e.state < 9) {
      // Plays dead once, then gets back up.
      e.state = 9; e.t = 2.2; e.hp = e.max * 0.5; e.shield = null; e.burnT = e.poisonT = 0;
      this.particles.push({ x: e.x, y: e.y - 24, vx: 0, vy: -10, life: 1.2, max: 1.2, color: "#c8c0d0", size: 1, kind: "text", text: "X_X" });
      return;
    }
    if (clockworkFalls(this, e)) return;
    e.dead = true;
    // The first of two: the other one takes over, and what a keeper pays is paid once, by the last.
    const more = e.def.boss && !!this.turnNow && fight.handOver(this, e); if (more) e.paid = true;
    this.tower?.fell(e); this.dive?.finds.fell(e); if (!more) this.law?.fell(e); this.newfoes.fell(e);
    if (this.passive("bushido") && (e.x - this.px) ** 2 + (e.y - this.py) ** 2 < 60 * 60) this.burnHeal(this.passive("bushido") * 0.25); // shares the 2 HP/s cap with burn healing
    // A marked move ends with whoever was making it; a kettle broken while it whistles goes off among its own.
    if (e.kind === "kettle" || e.kind === "guest" || e.kind === "conductor" || e.kind === "cart") {
      this.telegraphs = this.telegraphs.filter((t) => t.own !== e.id);
      if (e.kind === "kettle" && e.state === 1) { const was = this.src; this.src = "kettle"; this.explode(e.x, e.y - 6, 62, 32 * this.waveScale(), null, false); this.src = was; }
    }
    // Sludge comes apart in two smaller lumps.
    if (e.kind === "sludge" && !e.tier) for (let i = 0; i < 2; i++) { const x = e.x + (i ? 9 : -9), ok = !this.col.circleBlocked(x, e.y, 5); this.addEnemy("sludge", ok ? x : e.x, e.y, { tier: 1 }); }
    if (e.kind === "wisp" && !e.tier) for (let i = 0; i < 2; i++) this.addEnemy("wisp", e.x + (i ? 8 : -8), e.y, { tier: 1 });
    if (e.kind === "bandit" && e.loot > 0) { const n = Math.min(12, Math.ceil(e.loot / 4)); for (let i = 0; i < n; i++) this.drop("xp", e.x, e.y, Math.ceil((e.loot * 1.5) / n)); this.onEvent("toast", "STOLEN XP RECOVERED"); }
    this.kills++; this.toll += e.pay ?? 1;
    this.killsBy[e.kind] = (this.killsBy[e.kind] ?? 0) + 1;
    if (!e.def.boss && !e.def.structure) { this.recentKills.push(e.kind); if (this.recentKills.length > 40) this.recentKills.shift(); }
    if (e.soul !== undefined && this.time - e.soul < 2.5 && !e.def.boss && !e.def.structure) {
      const sig = this.skill("lantern");
      if (sig && this.rng.chance(0.35 + sig.level * 0.07)) this.raiseGhost(e.kind, e.x, e.y);
    }
    this.combo++;
    this.comboT = 2.5;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    for (const [n, label] of COMBO_TIERS) if (this.combo === n) this.onEvent("combo", label, n);
    if (this.ultT <= 0) this.chargeUlt(e.def.boss ? 0.3 : e.elite && !e.friend ? 0.06 : (e.pay ?? 1) / (90 + this.wave * 10));
    if (e.elite) this.hitStop = Math.max(this.hitStop, 0.06);
    this.score += Math.round((e.def.xp * 10 * (e.pay ?? 1) + (e.elite && !e.friend ? 200 : 0)) * this.heat * (this.has("rushhour") ? 1.4 : 1));
    if (this.has("vampire") && (this.feedKills += e.pay ?? 1) >= 6) { this.feedKills -= 6; this.heal(3); }
    if (this.has("minibombs") && !e.def.structure && this.rng.chance(0.18)) {
      const x = e.x, y = e.y, dmg = 14 * this.waveScale();
      this.telegraphs.push({ x, y, r: 28 * this.stats.area, t: 0, max: 0.7, color: "#ffb04a", onDone: () => this.explode(x, y, 28 * this.stats.area, dmg, "fire", false) });
    }
    fallen(this, e); if (this.hours.size) small.fell(this, e);
    this.burst(e.x, e.y - e.r, e.kind === "goldrat" ? "#ffd25c" : "#e8d8c8", e.def.boss ? 40 : 8, e.def.boss ? 160 : 70, "spark");
    this.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#ffffff", size: e.r * 1.6, kind: "ring" });
    // The body pops, flashes white and squashes flat before it fades (drawn by the renderer).
    if (!e.def.boss && !e.def.structure && this.particles.length < 880) this.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.46, max: 0.46, color: "#ffffff", size: e.face, kind: "corpse", text: e.kind, big: e.elite, ...fell(e, this.px, this.py) });
    // A painted poof where it stood (gfx/fxbook), like the death puffs in Vampire Survivors.
    if (!e.def.boss && !e.def.structure && this.particles.length < 760) this.particles.push({ x: e.x, y: e.y - e.r * 0.6, vx: 0, vy: -10, life: 0.45, max: 0.45, color: "#c8c0d8", size: Math.max(5, e.r * 0.9), kind: "fx", text: "puff", el: e.elite ? "#ffd25c" : "#b8b0c8" });
    if (this.stats.burnHeal && e.burnT > 0) this.burnHeal(1);
    const sp = this.skill("spraycan");
    if (sp?.evo && e.poisonT > 0) this.zones.push({ kind: "cloud", x: e.x, y: e.y, r: 18 * this.stats.area, dps: SKILLS.spraycan.damage * (1 + sp.level * 0.4), el: "toxic", t: 0, life: 1.6, tick: 0, hostile: false });
    // Drops. Whoever was beaten in an earlier stroke of the same Tower room has none left.
    if (!e.paid) this.spoils(e);
    // Cement Shoes: frozen enemies shatter into ice shards.
    const cement = this.skill("cementshoes");
    if (cement && e.freeze > 0) {
      const n = 3 + cement.level, dmg = SKILLS.cementshoes.damage * (1 + (cement.level - 1) * 0.32);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.shots.push({ kind: "shard", x: e.x, y: e.y - e.r, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 4, damage: dmg, el: "frost", life: 0.6, pierce: 1, hit: new Set([e.id]), hostile: false, t: 0 }); }
      this.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#bff0ff", size: 18, kind: "boom", el: "frost" });
      if (cement.evo) this.eachEnemyNear(e.x, e.y, 50, (o) => { if (!o.def.boss && !o.def.structure && Math.hypot(o.x - e.x, o.y - e.y) < 46) o.freeze = Math.max(o.freeze, 1.2); });
    }
    if (more) fight.firstFalls(this, e);
    else if (e.def.boss) {
      this.bossKills++;
      if ((this.bossKills - this.twos) % 2 === 0 && this.ultLevel < ULT_MAX) {
        this.ultLevel++;
        this.sound?.play("level");
        this.onEvent("ultup", this.ultLevel >= ULT_MAX ? `${ULTIMATES[this.classId].name.toUpperCase()} EVOLVED: IT GOES OFF TWICE` : `${ULTIMATES[this.classId].name.toUpperCase()} LEVEL ${this.ultLevel}`, this.ultLevel);
      }
      this.bossKinds.add(e.kind);
      this.drop("chest", e.x, e.y, 0);
      this.pickups[this.pickups.length - 1].rarity = "epic";
      this.dropMat("core", e.x - 14, e.y, 1);
      this.dropMat("neon", e.x + 14, e.y, 2);
      if (this.stage === "depths") this.dropMat("pearl", e.x, e.y + 14, 2);
      this.dropMat("wire", e.x, e.y + 12, 3);
      // Ascension relic: only once the signature skill has evolved, one per run.
      const sig = this.skill(this.cls.start);
      if (sig && sig.level === 6 && !this.pickups.some((p) => p.kind === "relic")) { this.drop("relic", e.x + 12, e.y, 0); this.onEvent("toast", "A GOLDEN RELIC FELL. ASCEND YOUR SIGNATURE!"); }
      this.score += 5000 * this.heat;
      this.shake = 1;
      this.hitStop = 0.25;
      // The fall: the body squashes and fades while a chain of blasts rips through it, then one white shockwave.
      // Visual only (particles and sound), so replays are untouched.
      const bx = e.x, by = e.y, br = e.r;
      this.particles.push({ x: bx, y: by, vx: 0, vy: 0, life: 1.3, max: 1.3, color: "#ffffff", size: e.face, kind: "corpse", text: e.kind, big: true });
      for (let i = 0; i < 6; i++) this.later(0.12 + i * 0.14, () => this.explodeFx(bx + (Math.random() - 0.5) * br * 2.2, by - br * 0.6 + (Math.random() - 0.5) * br * 1.6, 18 + Math.random() * 16, i % 2 ? "fire" : null));
      this.later(1.05, () => {
        this.explodeFx(bx, by - br * 0.6, br * 1.8, null);
        this.particles.push({ x: bx, y: by - 10, vx: 0, vy: 0, life: 0.7, max: 0.7, color: "#ffffff", size: 260, kind: "ring" });
        this.particles.push({ x: bx, y: by - br * 2 - 20, vx: 0, vy: -16, life: 1.6, max: 1.6, color: "#ffd25c", size: 1, kind: "text", text: "K.O.!", big: true });
        this.shake = 1;
      });
      if (e === this.boss) { if (this.turnNow) fight.over(this, e); this.boss = null; this.arena = null; }
      if (this.exfilPending && !this.indoors) { this.exfilPending = false; this.later(2.6, () => this.spawnExfil()); }
      // Owner 26.10.: Arcana are earned, not handed out at a wave start: beat the boss, pick a card.
      if (this.arcana.length < ARCANA_IDS.length && this.phase === "play") this.later(2.1, () => { if (this.phase === "play") this.openArcana(); }); // after the K.O. lands
      this.onEvent("toast", `${e.def.name.toUpperCase()} IS DOWN`);
      if (e.kind === "fatcat" && !this.fatcatDown) { this.fatcatDown = true; this.onEvent("toast", "THE CHAIRMAN FELL. THE NIGHT GOES ON."); }
      // The tenth boss closes the cycle: the city is yours, and the night turns endless (bosses return stronger).
      if (this.rules >= 2 && !this.dawn && this.dive && this.dive.floor === DEPTHS_BOSSES.length - 1) { this.dawn = "soon"; this.dawnT = 3.6; } // the last keeper of the way down: below him there is only the water
      if (e.kind === "landlord" && e.tier === 0) {
        this.score += 50000 * this.heat;
        if (this.rules >= 2 && this.stage === "city" && !this.dawn && !this.law?.has("staff")) { this.dawn = "soon"; this.dawnT = 3.6; } else this.later(1.3, () => this.onEvent("cityyours", ""));
      }
    }
    if (e.objective) this.onEvent("objective", e.kind);
  }
  private spoils(e: Enemy) {
    const rich = e.elite && !e.friend; // the friend of an elite pays like anybody else
    const gems = e.def.boss ? 30 : rich ? 6 : 1;
    const bossXp = e.def.boss ? this.needed() : 0, pay = e.pay ?? 1; if (e.pay) this.spare += e.def.xp * (pay - 1);
    const more = e.pay ? Math.floor(this.spare) : 0; this.spare -= more; // stones are whole; what is left over waits for the next one
    for (let i = 0; i < gems; i++) {
      const xp = e.def.boss
        ? Math.floor(bossXp / gems) + (i < bossXp % gems ? 1 : 0)
        : Math.max(1, Math.round(e.def.xp * (rich ? 2 : 1))) + more;
      if (xp > 0) this.drop("xp", e.x + this.rng.range(-8, 8), e.y + this.rng.range(-6, 6), xp);
    }
    const luck = this.stats.luck;
    // Owner 26.10.: dying came too easy; more heals again (enemy strength unchanged). Elites often drop one.
    if (this.rng.chance(((rich ? 0.5 : 0.014) + luck * 0.006) * pay)) this.drop("heal", e.x, e.y, rich ? 40 : 25);
    if (this.rng.chance((0.03 + luck * 0.02) * (1 + this.passive("bounty") * 0.3) * pay)) this.drop("caps", e.x, e.y, this.rng.between(1, 3));
    if (this.rng.chance((0.0025 + luck * 0.002) * pay)) this.drop("magnet", e.x, e.y, 0);
    if (this.rng.chance(0.002 * pay)) this.drop("bomb", e.x, e.y, 0); // owner 27.10.: screen clears stay a rare treat
    if (rich) this.randomChest(e.x, e.y, 0.15 + luck * 0.08 + this.passive("bounty") * 0.04);
    // Crafting materials.
    if (!e.def.boss && !e.def.structure) {
      if (rich) {
        if (this.rng.chance(0.6)) this.dropMat("wire", e.x + 6, e.y, 1);
        if (this.rng.chance(0.4)) this.dropMat("scrap", e.x - 6, e.y, 2);
        if (this.wave >= 5 && this.rng.chance(0.15)) this.dropMat("neon", e.x, e.y + 6, 1);
        if (this.stage === "depths" && this.wave >= 2 && this.rng.chance(0.2)) this.dropMat("pearl", e.x, e.y - 6, 1); // only down here
      } else if (this.rng.chance(0.015 * pay)) this.dropMat("scrap", e.x, e.y, 1);
    }
    if (e.kind === "goldrat") { this.goldRats++; if (this.law && !this.law.chest) { for (let i = 0; i < 4; i++) this.drop("caps", e.x + i * 6 - 9, e.y, 2); this.onEvent("toast", `GOLDEN RAT NUMBER ${this.goldRats}`); return; } this.drop("jackpot", e.x, e.y, 0); this.onEvent("toast", "THE GOLDEN RAT DROPPED A JACKPOT CHEST!"); }
  }
  ascend() {
    const sig = this.skill(this.cls.start);
    if (!sig || sig.level >= 7) return;
    sig.level = 7;
    sig.cd = 0.2;
    sig.data.length = 0;
    this.ultFlash = 1;
    this.hitStop = Math.max(this.hitStop, 0.4);
    this.shake = 1;
    this.particles.push({ x: this.px, y: this.py - 6, vx: 0, vy: 0, life: 0.9, max: 0.9, color: "#ffd25c", size: 260, kind: "ring" });
    this.particles.push({ x: this.px, y: this.py - 14, vx: 0, vy: 0, life: 0.8, max: 0.8, color: "#ffd25c", size: 110, kind: "flash" });
    this.sound?.play("c:ascend");
    this.onEvent("ascend", ASCENSIONS[this.classId].name.toUpperCase(), this.classId);
  }
  chargeUlt(v: number) {
    if (this.ult >= 1) return;
    this.ult = Math.min(1, this.ult + v * (1 + this.hourK("loud")));
    if (this.ult >= 1) { this.sound?.play("c:ready"); this.onEvent("ultready", ""); }
  }
  devGrantUlt() { this.log.events.push([this.tick, 6, 0]); this.ult = 1; }
  devSkipWave(i: number) {
    this.log.events.push([this.tick, 8, i]);
    if (this.rules >= 4 && this.stage === "city" && i > 3 && (i % 5 === 4 || i % 5 === 0)) this.plan.fix(Math.floor((i + 1) / 5) - 1, { wave: i - (i % 5 === 0 ? 1 : 0) }); // whoever skips to wave 5 wants to see somebody there
    this.startWave(i);
  }
  /** Tests, pictures and the console: who comes at a place in the row (0 the first), in which air, or which pair. Before the wave starts. */
  devTurn(n: number, t: { kind?: EnemyKind; air?: Turn["air"]; pair?: string }) {
    const v = n * 1e6 + (t.kind ? BOSS_CYCLE.indexOf(t.kind) + 1 : 0) * 1e4 + (t.air ? AIRS.indexOf(t.air) + 1 : 0) * 100 + PAIRS.findIndex((p) => p.id === t.pair) + 1;
    this.log.events.push([this.tick, 40, v]); this.fixTurn(v);
  }
  private fixTurn(v: number) {
    const n = Math.floor(v / 1e6), k = Math.floor(v / 1e4) % 100, a = Math.floor(v / 100) % 100, p = PAIRS[(v % 100) - 1];
    this.plan.fix(n, { ...(k ? { kind: BOSS_CYCLE[k - 1] } : {}), ...(a ? { air: AIRS[a - 1] } : {}), ...(p ? { kind: p.who[0], pair: p } : {}) });
  }
  // The intro freezes the fight (timers included); a boss killed by this dev hook mid-intro ends it, as no player
  // hit can land before the intro is over.
  devKillBoss() { this.log.events.push([this.tick, 11, 0]); if (this.boss) { this.boss.hp = 0; this.kill(this.boss); } this.bossIntro = 0; }
  devBossPhase() { this.log.events.push([this.tick, 13, 0]); if (this.boss) this.boss.hp = this.boss.max * 0.45; }
  devSetPassive(id: PassiveId, level: number) {
    const ids = Object.keys(PASSIVES) as PassiveId[];
    this.log.events.push([this.tick, 10, ids.indexOf(id) * 10 + level]);
    this.passives.set(id, level);
    this.recompute();
  }
  devSetSkill(id: SkillId, level: number) {
    const ids = Object.keys(SKILLS) as SkillId[];
    this.log.events.push([this.tick, 9, ids.indexOf(id) * 10 + level]);
    const fused = !!SKILLS[id].fusion;
    if (fused) this.skills = this.skills.filter((s) => !SKILLS[id].fusion!.includes(s.id));
    const s = this.skill(id);
    if (s) { s.level = level; s.evo = level >= 6; }
    else this.skills.push({ id, level, cd: 0.3, evo: level >= 6, t: 0, data: [], fused });
  }
  // Called between steps like choose(); recorded so replays fire it on the same tick.
  /** The Tower: end this stroke now. */
  strikeBell() {
    const at = this.tick; if (!this.tower?.strike()) return false;
    this.log.events.push([at, 14, 0]); return true;
  }
  /** The Depths: use the thing in the hand (game/finds). */
  useGadget() {
    const at = this.tick; if (!this.dive?.finds.use()) return false;
    this.log.events.push([at, 15, 0]); return true;
  }
  /** The ability of this Waker (game/abilities): event 30. A press that is refused is not written down. */
  useAbility() { const at = this.tick; if (!this.ability.press()) return false; this.log.events.push([at, 30, 0]); return true; }
  /** Who beat the player some night ago and is not done with it (game/rivals): event 31, before the first step. */
  remember(who: ClassId) { const i = CLASS_IDS.indexOf(who); if (this.tick || i < 0 || this.rules < 4) return; this.log.events.push([0, 31, i]); this.rivals.back = who; }
  triggerUltimate() {
    if (this.phase !== "play" || this.bossIntro > 0 || this.ult < 1 || this.ultT > 0) return false;
    this.log.events.push([this.tick, 5, 0]);
    this.ult = this.talent("encore") ? 0.25 : 0;
    this.rebuildHash();
    this.srcMark(); this.src = "ult";
    startUltimate(this);
    this.srcTag("ult"); this.src = "";
    return true;
  }
  burst(x: number, y: number, color: string, n: number, speed: number, kind: Particle["kind"] = "spark") {
    if (this.particles.length > 900) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.2, life: 0.3 + Math.random() * 0.35, max: 0.65, color, size: 1 + Math.floor(Math.random() * 2), kind, grav: 180 });
    }
  }
  dropMat(mat: MatId, x: number, y: number, n: number) {
    this.drop("mat", x, y, n);
    this.pickups[this.pickups.length - 1].mat = mat;
  }
  // Elite and crate chests: every chest this wave halves the odds of the next, and with four chests already
  // on the floor the drop becomes caps. Late waves spawn hundreds of elites; without this the floor fills with chests.
  randomChest(x: number, y: number, chance: number) {
    if (!this.rng.chance(chance / (1 + this.chestsWave))) return;
    if (this.pickups.filter((p) => p.kind === "chest").length >= 4) { this.drop("caps", x, y, this.rng.between(3, 6)); return; }
    this.chestsWave++;
    this.drop("chest", x, y, 0);
  }
  drop(kind: Pickup["kind"], x: number, y: number, v: number) {
    // Merge gems when the floor gets crowded. Review 11.11.: from wave 8 the street was a carpet of single gems that hid
    // the fight, so merging starts much earlier and reaches further the fuller the floor is. Worth stays the same.
    if (kind === "xp" && this.pickups.length > 120) {
      const reach = this.pickups.length > 420 ? 60 : this.pickups.length > 240 ? 44 : 28;
      const near = this.pickups.find((p) => p.kind === "xp" && !p.pulled && Math.abs(p.x - x) < reach && Math.abs(p.y - y) < reach);
      if (near) { near.v += v; return; }
    }
    const a = this.rng.next() * Math.PI * 2;
    this.pickups.push({ kind, x, y, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30 - 20, v, age: 0, pulled: false });
  }
  // Healing from hits and kills (Smoker's burning enemies, Bushido, Brawler rage): at most 2 HP per second in total (playtest 26.10.: with dozens of
  // enemies on fire it healed faster than anything could hurt).
  private burnWin = -1; private burnGot = 0;
  burnHeal(n: number) {
    if (this.time - this.burnWin >= 1) { this.burnWin = this.time; this.burnGot = 0; }
    const g = Math.min(n, 2 - this.burnGot);
    if (g > 0) { this.burnGot += g; this.heal(g); }
  }
  /** Every step the player makes or is pulled along: from rules 4 on he slips past posts and corners (world/glide). */
  walk(p: { x: number; y: number }, dx: number, dy: number, since = 4) { return this.rules >= since ? glide(this.col, p, dx, dy, 6, this.rules >= 5, this.rules >= 6) : this.col.move(p, dx, dy, 6); }
  heal(n: number) {
    if (this.hp <= 0 || this.law?.has("lives")) return;
    this.dive?.finds.overflow(this.hp + n - this.stats.maxHp);
    // Healing works at three quarters strength while a boss lives.
    this.hp = Math.min(this.stats.maxHp, this.hp + n * (this.boss ? 0.75 : 1));
  }
  // `pure` damage (the arena fire) ignores dash, armor and wave scaling.
  hurtPlayer(dmg: number, src?: { x: number; y: number }, pure = false) {
    if (this.iframes > 0 || (this.dashT > 0 && !pure) || this.phase !== "play" || this.dawn === "soon" || this.dawn === "open") return;
    if (!pure && this.ability.saves(src)) return;
    if (!pure && this.passive("loyal") && this.rng.chance(this.passive("loyal") * 0.04)) {
      this.iframes = 0.3;
      this.particles.push({ x: this.px, y: this.py - 34, vx: 0, vy: -30, life: 0.7, max: 0.7, color: "#d8f040", size: 1, kind: "text", text: "GOOD BOY!", big: true });
      return;
    }
    if (!pure && this.pals.block(this)) return;
    if (!pure && this.dive?.finds.block(src)) return;
    // Armor is flat but can never cut a hit below 30 %: stacked gear used to turn every late hit into 1 damage.
    const raw = dmg * this.heat * (1 + this.radioBuff.damage) * (1 + this.wave * 0.035) * (this.has("overclock") ? 1.35 : 1);
    const d = this.law?.has("lives") ? 1 : pure ? Math.round(dmg) : Math.max(1, Math.round(Math.max(raw * 0.3, raw - this.stats.armor)));
    this.lastHit = (src as Enemy | undefined)?.def ? (src as Enemy).kind : (src as { src?: string } | undefined)?.src || this.src || this.lastHit;
    this.hp -= d;
    if (this.hp <= 0) this.tower?.borrow();
    if (this.dive) { this.dive.finds.hurt(d); if (this.hp <= 0) this.dive.finds.ferry(); }
    if (this.hp <= 0 && this.passive("undying") && this.undyingWave !== this.wave) {
      this.undyingWave = this.wave;
      this.hp = Math.max(1, this.stats.maxHp * this.passive("undying") * 0.06);
      this.particles.push({ x: this.px, y: this.py - 40, vx: 0, vy: -24, life: 1, max: 1, color: "#8cf05a", size: 1, kind: "text", text: "UNDYING", big: true });
    }
    this.iframes = (this.law?.has("lives") ? 1.5 : 0.55) + this.hourK("skin");
    if (this.hp <= 0 && this.talent("nottonight") && !this.lastStandUsed) {
      this.lastStandUsed = true; this.hp = 1; this.iframes = 2; this.ult = 1; this.hitStop = 0.3;
      this.particles.push({ x: this.px, y: this.py - 6, vx: 0, vy: 0, life: 0.6, max: 0.6, color: "#ffd25c", size: 200, kind: "ring" });
      this.onEvent("toast", "NOT TONIGHT!"); this.onEvent("ultready", "");
    }
    this.hurtT = 0.25;
    this.shake = Math.min(1, this.shake + 0.35);
    if (src) { const d = Math.hypot(this.px - src.x, this.py - src.y); if (d > 0.5) this.blow = { x: (this.px - src.x) / d, y: (this.py - src.y) / d, at: this.time }; }
    if (this.classId === "bull") this.rage = Math.min(1, this.rage + 0.14 * (1 + this.passive("seeingred") * 0.12));
    // Spiked Collar: the nearest attacker takes damage back.
    const th = this.passive("thorns");
    if (th) {
      const e = this.nearest(src?.x ?? this.px, src?.y ?? this.py, 60, undefined, false);
      if (e) { const ps = this.src; this.src = "thorns"; this.dealDamage(e, th * 15 * (1 + this.wave * 0.1), null, { noCrit: true, knock: 220, kx: Math.sign(e.x - this.px) || 1, ky: 0 }); this.particles.push({ x: this.px, y: this.py - 10, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#e84a5a", size: 30, kind: "ring" }); this.src = ps; }
    }
    this.sound?.play("hurt");
    this.particles.push({ x: this.px, y: this.py - 34, vx: 0, vy: -30, life: 0.8, max: 0.8, color: "#ff5a5a", size: 1, kind: "text", text: `-${d}`, big: true });
    if (src) this.burst(this.px, this.py - 12, "#ff7a7a", 6, 60);
    if (this.hp <= 0 && this.has("secondwind") && !this.secondWindUsed) {
      this.secondWindUsed = true;
      this.hp = Math.round(this.stats.maxHp * 0.5);
      this.iframes = 2;
      this.shake = 1;
      this.hitStop = 0.3;
      this.particles.push({ x: this.px, y: this.py - 6, vx: 0, vy: 0, life: 0.6, max: 0.6, color: "#7ee08a", size: 220, kind: "ring" });
      this.particles.push({ x: this.px, y: this.py - 14, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#7ee08a", size: 70, kind: "flash" });
      for (const e of this.enemies) {
        if (e.dead || e.def.boss || e.def.structure) continue;
        const dx = e.x - this.px, dy = e.y - this.py, dd = Math.hypot(dx, dy);
        if (dd > 200 || dd < 1) continue;
        e.vx += (dx / dd) * 420 / Math.sqrt(e.def.mass); e.vy += (dy / dd) * 420 / Math.sqrt(e.def.mass); e.stun = Math.max(e.stun, 1);
      }
      this.onEvent("toast", "SECOND WIND!");
    }
    if (this.hp <= 0 && this.pals.rise(this)) return;
    if (this.hp <= 0) {
      this.hp = 0;
      this.phase = "dead";
      this.shake = 1;
      this.burst(this.px, this.py - 14, "#ff5a5a", 24, 140, "spark");
      this.sound?.play("end");
      this.onEvent("dead", "");
    }
  }
  /** Home with the first light, or back into the dark: from there on the night goes as it always went. */
  chooseDawn(home: boolean) {
    if (this.dawn !== "open") return;
    this.log.events.push([this.tick, 16, home ? 1 : 0]); this.dawn = home ? "home" : "stay";
    if (home) this.win(); else { this.iframes = Math.max(this.iframes, 1); if (this.stage === "city") this.onEvent("cityyours", ""); }
  }
  win() {
    this.phase = "victory";
    this.score += 25000 * this.heat;
    this.onEvent("victory", "");
  }

  // ------------------------------------------------------------ levelling
  gainXp(v: number) {
    if (this.law?.has("hand")) { this.score += v * 5; return; }
    if (this.level >= this.cap) { this.overflow += v; this.score += v * 5; return; }
    if (this.hours.has("sugar")) this.sugarT = small.SUGAR;
    this.xp += v * this.stats.xp;
    while (this.xp >= this.needed() && this.level < this.cap) {
      this.xp -= this.needed();
      this.level++;
      this.pendingLevels++;
      if (this.rules >= 4 && this.classId === "robot" && this.level > small.FROM && this.level % small.EVERY === 0) this.pendingLevels++; // his perk, since levels have no end
      if (this.passive("spareparts")) this.heal(this.stats.maxHp * this.passive("spareparts") * 0.03);
    }
    if (this.pendingLevels && this.phase === "play") this.openLevelUp();
  }
  openLevelUp() {
    // The ability grows in a moment of its own: two ways, no dice, and it costs no level.
    const grow = this.ability.due();
    if (!grow) this.pendingLevels--;
    this.choices = grow ? grow.map((g) => ({ type: "grow", id: g.id })) : this.rollChoices();
    this.phase = "levelup";
    this.sound?.play("level");
    this.onEvent("levelup", "");
  }
  /** Everything the next level-up could offer, with its weight. Rolls nothing, so the interface may look ahead. */
  choicePool(): [Choice, number][] {
    const pool: [Choice, number][] = [];
    for (const s of this.skills) {
      if (s.level < 5) pool.push([{ type: "skill", id: s.id, level: s.level + 1, evo: false }, this.talent("specialist") ? 6 : 3]);
      else if (s.level === 5 && !s.evo && this.evos < MAX_EVOS) pool.push([{ type: "skill", id: s.id, level: 6, evo: true }, 5]);
    }
    // Fusion: both ingredients at level 5 (evolved or not). Rare and loud, so weighted high.
    for (const id of FUSIONS) {
      const [a, b] = SKILLS[id].fusion!, sa = this.skill(a), sb = this.skill(b);
      if (sa && sb && sa.level >= 5 && sb.level >= 5) pool.push([{ type: "skill", id, level: 6, evo: true, fuse: true }, 8]);
    }
    if (this.skills.length < MAX_SKILLS)
      // New skills come from this run's deck (data/kits drawDeck).
      for (const id of Object.keys(SKILLS) as SkillId[]) if (!this.skill(id) && !SKILLS[id].signature && !SKILLS[id].fusion && this.deck.has(id)) pool.push([{ type: "skill", id, level: 1, evo: false }, this.affinity.includes(SKILLS[id].element!) ? 2.4 : 1.4]);
    for (const id of Object.keys(PASSIVES) as PassiveId[]) {
      if (!kitHasPassive(this.classId, id) || this.law?.useless(id)) continue;
      const n = this.passive(id);
      if (n >= PASSIVES[id].max) continue;
      if (!n && this.passives.size >= MAX_PASSIVES) continue;
      pool.push([{ type: "passive", id, level: n + 1 }, n ? 1.6 : 1]);
    }
    return pool;
  }
  rollChoices(): Choice[] {
    const pool = this.choicePool();
    const count = 3 + (this.stats.luck >= 0.3 ? 1 : 0);
    const out: Choice[] = [];
    while (out.length < count && pool.length) {
      const c = this.rng.weighted(pool.map((x, i) => [i, x[1]] as const));
      out.push(pool[c][0]);
      pool.splice(c, 1);
    }
    // Fill the rest with basic boosts so late levels still matter.
    if (this.rules >= 4 && out.length < count) for (const id of this.rng.shuffle([...HOUR_IDS])) { // the small hours: all but one of the empty places
      if (out.length >= Math.max(count - 1, 1) && !(out.length === count - 1 && pool.length === 0 && out[0]?.type !== "hour")) break;
      if ((id === "snack" && this.law?.has("lives")) || (id === "twice" && this.law?.mute)) continue; out.push({ type: "hour", id, level: (this.hours.get(id) ?? 0) + 1 });
    }
    const boosts = this.rng.shuffle(["damage", "hp", "speed", "area", "haste"] as BoostStat[]); if (this.law?.has("lives")) boosts.splice(boosts.indexOf("hp"), 1);
    while (out.length < count && boosts.length) out.push({ type: "boost", stat: boosts.pop()! });
    return out;
  }
  /** What the next boost of a kind is worth. Levels have no end since rules 4, so each one adds a little less. */
  boost(stat: BoostStat) { return BOOSTS[stat] * (this.rules >= 4 ? small.boostK(this.boosted[stat] ?? 0) : 1); }
  reroll() {
    if (this.rerolls <= 0 || this.phase !== "levelup" || this.choices[0]?.type === "grow") return false;
    this.log.events.push([this.tick, 2, 0]);
    this.rerolls--;
    this.choices = this.rollChoices();
    return true;
  }
  choose(i: number) {
    const c = this.choices[i];
    if (!c || this.phase !== "levelup") return;
    this.log.events.push([this.tick, 1, i]);
    // Level-up shockwave: a golden ring that shoves nearby enemies back, no damage.
    this.particles.push({ x: this.px, y: this.py - 6, vx: 0, vy: 0, life: 0.45, max: 0.45, color: "#ffd25c", size: 110, kind: "ring" });
    this.particles.push({ x: this.px, y: this.py - 14, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#ffd25c", size: 40, kind: "flash" });
    for (const e of this.enemies) {
      if (e.dead || e.def.boss || e.def.structure) continue;
      const dx = e.x - this.px, dy = e.y - this.py, d = Math.hypot(dx, dy);
      if (d > 110 || d < 1) continue;
      const k = (220 * (1 - d / 140)) / Math.sqrt(e.def.mass);
      e.vx += (dx / d) * k; e.vy += (dy / d) * k;
    }
    if (c.type === "skill" && c.fuse) {
      const parts = SKILLS[c.id].fusion!;
      this.skills = this.skills.filter((s) => !parts.includes(s.id));
      this.skills.push({ id: c.id, level: 6, cd: 0.3, evo: true, t: 0, data: [], fused: true });
      this.particles.push({ x: this.px, y: this.py - 6, vx: 0, vy: 0, life: 0.7, max: 0.7, color: "#ff4fd8", size: 200, kind: "ring" });
      this.particles.push({ x: this.px, y: this.py - 14, vx: 0, vy: 0, life: 0.6, max: 0.6, color: ELEMENT_COLOR[SKILLS[c.id].element ?? "none"], size: 80, kind: "flash" });
      this.shake = 1;
      this.onEvent("evo", SKILLS[c.id].name, c.id);
    } else if (c.type === "skill") {
      const s = this.skill(c.id);
      if (s) { s.level = c.level; if (c.evo) { s.evo = true; this.evos++; this.onEvent("evo", SKILLS[c.id].evo.name, c.id); this.sound?.play("chest"); } }
      else this.skills.push({ id: c.id, level: 1, cd: 0.3, evo: false, t: 0, data: [] });
    } else if (c.type === "passive") {
      this.passives.set(c.id, c.level);
      if (c.id === "nine") this.heal(20);
    } else if (c.type === "boost") {
      const k = this.boost(c.stat); this.boosted[c.stat] = (this.boosted[c.stat] ?? 0) + 1;
      if (c.stat === "hp") { this.bless.hp += k; this.heal(k); } else this.bless[c.stat] += k;
    } else if (c.type === "hour") this.hours.set(c.id, c.level);
    else if (c.type === "grow") { this.ability.grown.push(c.id); this.sound?.play("c:learn"); this.onEvent("grown", c.id, this.classId); }
    else if (c.type === "heal") this.heal(50);
    else this.caps += 25;
    this.recompute();
    this.phase = "play";
    if (this.pendingLevels) this.openLevelUp();
  }

  // ------------------------------------------------------------ loot
  /** Whether a find goes on at once instead of into the bag. */
  better(item: Item, cur?: Item) { const power = this.rules >= 1 ? wornPower : itemPower; return !cur || power(item) > power(cur); }
  openChest(p: Pickup) {
    const jackpot = p.kind === "jackpot";
    const floor = jackpot ? "epic" : p.rarity ?? (this.wave >= 8 ? "uncommon" : "common");
    const rarity = rollRarity(this.rng, this.stats.luck + (jackpot ? 0.5 : 0), floor);
    const item = rollItem(this.rng, 1 + this.wave * 2 + this.rng.between(0, 3), rarity, undefined, { mode: "nightshift", seed: this.seed, wave: this.wave + 1 });
    this.found.push(item);
    const cur = this.gear[item.slot];
    const equip = this.better(item, cur);
    if (equip) { this.gear[item.slot] = item; this.recompute(); }
    if (jackpot) { this.score += 20000 * this.heat; this.caps += 150; }
    this.caps += this.rng.between(5, 15);
    this.sound?.play("chest");
    this.burst(p.x, p.y - 8, "#ffd25c", 24, 120, "coin");
    // The reveal: a light column in the item's rarity colour, and its name in the air. Rarer drops hit harder.
    const col = RARITY_COLOR[item.rarity], tier = RARITIES.indexOf(item.rarity);
    this.particles.push({ x: p.x, y: p.y - 8, vx: 0, vy: 0, life: 0.55, max: 0.55, color: col, size: 70 + tier * 25, kind: "ring" });
    this.particles.push({ x: p.x, y: p.y - 10, vx: 0, vy: 0, life: 0.25, max: 0.25, color: col, size: 30 + tier * 8, kind: "flash" });
    for (let i = 0; i < 10 + tier * 6; i++) this.particles.push({ x: p.x + (Math.random() - 0.5) * (10 + tier * 4), y: p.y - 6, vx: (Math.random() - 0.5) * 12, vy: -110 - Math.random() * (120 + tier * 50), life: 0.8, max: 0.8, color: i % 3 ? col : "#ffffff", size: 2 + (tier >> 1), kind: "glow" });
    this.particles.push({ x: p.x, y: p.y - 44, vx: 0, vy: -22, life: 1.4, max: 1.4, color: col, size: 1, kind: "text", text: `${item.rarity.toUpperCase()}!`, big: tier >= 2 });
    const top = p.y - 150 - tier * 40;
    this.beams.push({ pts: [{ x: p.x, y: p.y - 4 }, { x: p.x, y: top }], life: 0.7, max: 0.7, color: col, width: 8 + tier * 3 });
    if (tier >= 3) { this.hitStop = Math.max(this.hitStop, 0.09); this.shake = Math.max(this.shake, 0.6); }
    this.onEvent("item", "", { item, equipped: equip, jackpot });
  }
  bucketKey(x: number, y: number) { return Math.floor(y / 128) * 1000 + Math.floor(x / 128); }
  // Area hits on breakable props: crates, bins and barrels.
  smash(x: number, y: number, r: number) {
    this.dive?.crack(x, y, r);
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const list = this.breakBuckets.get(this.bucketKey(x + i * 128, y + j * 128));
        if (!list) continue;
        for (const b of list) {
          if (!b.hp || b.hp <= 0) continue;
          if (Math.abs(b.x - x) > r + 8 || Math.abs(b.y - 4 - y) > r + 8) continue;
          b.hp = 0;
          this.col.stamp(b, 0);
          this.burst(b.x, b.y - 6, b.kind === "barrel" ? "#c8603a" : "#a07a58", 10, 80, "shard");
          this.sound?.play("hit");
          this.score += 15; this.deeds?.broke(this, b.x, b.y);
          const roll = this.rng.next();
          if (roll < 0.08 + this.stats.luck * 0.02) this.drop("heal", b.x, b.y, 30);
          else if (roll < 0.3) this.drop("caps", b.x, b.y, this.rng.between(1, 4));
          else if (roll < 0.33) this.drop("magnet", b.x, b.y, 0);
          else if (roll < 0.35) this.drop("bomb", b.x, b.y, 0);
          else if (roll < 0.37) this.randomChest(b.x, b.y, 1);
          else for (let k = 0; k < 3; k++) this.drop("xp", b.x, b.y, 2);
          if (this.rng.chance(0.3)) this.dropMat("scrap", b.x + 6, b.y, this.rng.between(1, 2));
          if (b.kind === "barrel") {
            this.explode(b.x, b.y - 4, 34, 30, "fire", false);
          }
        }
      }
  }
  explode(x: number, y: number, r: number, dmg: number, el: El, hostile: boolean, fx = true) {
    if (fx) this.explodeFx(x, y, r, el, hostile);
    if (hostile) {
      if (Math.hypot(this.px - x, this.py - y) < r + 6) this.hurtPlayer(dmg, { x, y });
      return;
    }
    this.smash(x, y, r);
    this.eachEnemyNear(x, y, r + 12, (e) => {
      if (Math.hypot(e.x - x, e.y - y) > r + e.r) return;
      const d = Math.hypot(e.x - x, e.y - y) || 1;
      this.dealDamage(e, dmg, el, { knock: 90, kx: (e.x - x) / d, ky: (e.y - y) / d, burn: el === "fire" ? dmg * 0.15 : 0, poison: el === "toxic" ? dmg * 0.15 : 0 });
    });
  }
  explodeFx(x: number, y: number, r: number, el: El, hostile = false) {
    this.sound?.play("boom");
    this.shake = Math.min(1, this.shake + 0.25);
    const col = el ? ELEMENT_COLOR[el] : "#ffd8a0";
    // Owner 26.10.: Tollan-style, bigger and punchier: a white core, a coloured flash and a second, wider shockwave.
    if (this.particles.length < 900) {
      // Small blasts (bouncing balls, bomblets) skip the white core, so a chain of them does not wash out to white.
      if (r >= 30) this.particles.push({ x, y, vx: 0, vy: 0, life: 0.08, max: 0.08, color: "#ffffff", size: r * 0.5, kind: "flash" });
      this.particles.push({ x, y, vx: 0, vy: 0, life: 0.16, max: 0.16, color: col, size: r * (r >= 30 ? 1.1 : 0.8), kind: "flash" });
      this.particles.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, color: col, size: r * 1.7, kind: "ring" });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.random() * 0.6, sp = 100 + r * 3 * Math.random(); this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, life: 0.35, max: 0.35, color: i % 2 ? "#ffffff" : col, size: 1 + (i % 2), kind: "spark" }); }
    }
    this.particles.push({ x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: col, size: r, kind: "ring" });
    this.particles.push({ x, y: y - 2, vx: 0, vy: 0, life: 0.42, max: 0.42, color: col, size: r, kind: "boom", el: el ?? (hostile ? "fire" : "none") });
    // A scorch mark stays on the street, and big blasts throw a second ring and burning chunks (owner 27.10.).
    this.particles.push({ x, y: y + 3, vx: 0, vy: 0, life: 3, max: 3, color: "#2a1a14", size: r * 1.1, kind: "fx", text: "scorch", el: el === "toxic" ? "toxic" : el === "frost" ? "frost" : "fire" });
    if (r >= 30 && this.particles.length < 800) {
      this.particles.push({ x, y, vx: 0, vy: 0, life: 0.55, max: 0.55, color: "#ffd25c", size: r * 2.2, kind: "ring" });
      for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2, d = r * (0.7 + Math.random() * 0.5); this.particles.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7, vx: 0, vy: 0, life: 0.45, max: 0.45, color: col, size: r * 0.3, kind: "fx", text: "blast", el: el === "frost" ? "frost" : el === "toxic" ? "toxic" : el === "volt" ? "volt" : "fire" }); }
    }
    // Painted smoke puffs (gfx/fxbook) drift up from the blast.
    for (let i = 0; i < (r >= 30 ? 3 : 2); i++) this.particles.push({ x: x + (Math.random() - 0.5) * r, y: y - r * 0.3 + (Math.random() - 0.5) * r * 0.5, vx: (Math.random() - 0.5) * 16, vy: -14 - Math.random() * 14, life: 0.9 + Math.random() * 0.3, max: 1.2, color: "#5a5468", size: 5 + Math.random() * Math.min(10, r * 0.25), kind: "fx", text: "smoke", el: el === "frost" ? "frost" : el === "toxic" ? "toxic" : el === "volt" ? "volt" : "fire" });
    this.burst(x, y, el ? ELEMENT_COLOR[el] : "#ffb04a", 10, 120, "ember");
  }

  // ------------------------------------------------------------ spatial
  rebuildHash() {
    this.head.fill(-1);
    if (this.next.length < this.enemies.length) this.next = new Int32Array(this.enemies.length * 2);
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const k = Math.floor(e.y / HASH) * HW + Math.floor(e.x / HASH);
      if (k < 0 || k >= this.head.length) continue;
      this.next[i] = this.head[k];
      this.head[k] = i;
    }
  }
  eachEnemyNear(x: number, y: number, r: number, fn: (e: Enemy) => void) {
    const x0 = Math.floor((x - r) / HASH), x1 = Math.floor((x + r) / HASH), y0 = Math.floor((y - r) / HASH), y1 = Math.floor((y + r) / HASH);
    for (let cy = y0; cy <= y1; cy++)
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cy < 0 || cx >= HW || cy >= HW) continue;
        for (let i = this.head[cy * HW + cx]; i !== -1; i = this.next[i]) {
          const e = this.enemies[i];
          if (e && !e.dead) fn(e);
        }
      }
  }
  nearest(x: number, y: number, range: number, skip?: Set<number>, includeStructures = true): Enemy | null {
    // Boss fights: aimed skills fired from the player go for the boss unless something is right in their face.
    const two = this.second, b = two && !two.dead && this.boss && (two.x - x) ** 2 + (two.y - y) ** 2 < (this.boss.x - x) ** 2 + (this.boss.y - y) ** 2 ? two : this.boss;
    if (b && !b.dead && !skip && Math.abs(x - this.px) < 30 && Math.abs(y - this.py) < 30 && (b.x - x) ** 2 + (b.y - y) ** 2 < range * range) {
      let close = false;
      for (const e of this.enemies) if (e !== b && !e.dead && e.spawn <= 0 && !e.def.structure && (e.x - x) ** 2 + (e.y - y) ** 2 < 36 * 36) { close = true; break; }
      if (!close) return b;
    }
    let best: Enemy | null = null, bd = range * range, bestS: Enemy | null = null, bds = range * range;
    for (const e of this.enemies) {
      if (e.dead || e.spawn > 0 || skip?.has(e.id)) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (e.def.structure) { if (includeStructures && d < bds) { bds = d; bestS = e; } continue; }
      if (d < bd) { bd = d; best = e; }
    }
    return best ?? bestS;
  }
  randomNear(x: number, y: number, range: number): Enemy | null {
    const list = this.enemies.filter((e) => !e.dead && e.spawn <= 0 && (e.x - x) ** 2 + (e.y - y) ** 2 < range * range);
    return list.length ? list[this.rng.int(list.length)] : null;
  }

  // ------------------------------------------------------------ main step
  step(dt: number, mx: number, my: number, dash: boolean) {
    if (this.phase !== "play") return;
    // Quantize and record input so a replay feeds the simulation exactly the same values.
    const qx = Math.max(-127, Math.min(127, Math.round(mx * 127))), qy = Math.max(-127, Math.min(127, Math.round(my * 127)));
    this.log.inputs.push(qx, qy, dash ? 1 : 0);
    this.tick++;
    mx = qx / 127; my = qy / 127;
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.15; }
    if (this.law) dt = this.law.pace(dt);
    this.time += dt;
    this.animT += dt;
    if (this.bossIntro > 0) {
      this.tickBossIntro(dt);
      if (this.bossIntro > 0) return;
    }
    if (this.tower?.state === "rewind") { this.tower.rewind(dt); this.updateParticles(dt); this.shake = Math.max(0, this.shake - dt * 2.5); return; }
    if (this.rules >= 6) { this.col.climbs = true; this.col.stand(this.px, this.py); }
    this.waveT += dt;
    if (this.dive) this.district = this.dive.floor % 5; else if (this.tower) this.district = this.tower.quarter; else { this.district = this.map.district[idx(Math.floor(this.px / TILE), Math.floor(this.py / TILE))]; this.explore(); }
    if (this.dive) this.dive.step(dt); else if (this.tower) this.tower.step(dt); else if (this.waveT >= WAVE_SECONDS && !this.law?.holds()) this.startWave(this.wave + 1);
    if (this.bossIntro > 0) {
      this.tickBossIntro(dt);
      if (this.bossIntro > 0) return;
    }
    // A duel stays a duel: the crowd and the Golden Rat wait until four seconds after the fall, or until the next wave rolls its own.
    if (this.rules >= 1 && this.boss) { if (this.eventT > 0) this.eventT = Math.max(this.eventT, this.waveT + 4); if (this.goldT > 0) this.goldT = Math.max(this.goldT, this.waveT + 4); }
    if (this.eventT > 0 && this.waveT >= this.eventT) { this.eventT = -1; this.swarmEvent(); }
    if (this.goldT > 0 && this.waveT >= this.goldT) {
      this.goldT = -1;
      const p = this.spawnPoint(200);
      this.addEnemy("goldrat", p.x, p.y);
      this.onEvent("toast", "A GOLDEN RAT IS NEAR. CATCH IT!");
    }
    if (this.indoors) { if (this.boss) this.spawnTick(dt); } else this.spawnTick(dt);
    this.street.step(this, dt);
    this.marks.step(this, dt);
    this.pals.step(this, dt);
    this.rivals.step(this, dt);
    this.cross?.step(dt); this.law?.step(dt);
    this.missions.step(this, dt);
    if (this.dawn === "soon" && (this.dawnT -= dt) <= 0) this.dawn = "open";
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    if (this.critT > 0) this.critT -= dt;
    if (this.classId === "bull") {
      const floor = (this.skill("fists")?.level ?? 0) >= 7 || this.ultT > 0 ? 1 : this.hp < this.stats.maxHp * 0.35 ? 0.5 : 0;
      this.rage = Math.max(floor, this.rage - dt * 0.05);
    }
    if (this.has("magnetar") && (this.magnetT -= dt) <= 0) { this.magnetT = 10; for (const q of this.pickups) if (q.kind === "xp") q.pulled = true; }
    if (this.exfil) {
      const x = this.exfil, gone = this.law?.holds() || (this.rules >= 5 && this.boss) ? 0 : dt; // it waits as long as a keeper holds the ring
      if (x.left > 10 && x.left - gone <= 10) { this.onEvent("toast", "VAN LEAVES IN 10s · GET IN"); this.sound?.play("honk"); }
      x.left -= gone;
      const inside = Math.hypot(this.px - x.x, (this.py - x.y) * 1.3) < EXFIL_RADIUS;
      x.channel = inside ? x.channel + dt : Math.max(0, x.channel - dt * 2);
      if (x.channel >= EXFIL_CHANNEL) {
        this.phase = "extracted";
        this.score += 2000 * this.heat;
        this.sound?.play("chest");
        this.onEvent("extracted", "");
        return;
      }
      if (x.left <= 0) { this.exfil = null; this.onEvent("toast", "THE VAN LEFT WITHOUT YOU"); }
    }

    // Player movement.
    this.iframes -= dt; this.hurtT -= dt; this.dashCd -= dt; this.castT -= dt; this.root -= dt; this.sugarT -= dt;
    // Bass Boost and Event Horizon tick with the player.
    const bass = this.passive("bassboost");
    if (bass && (this.bassT -= dt) <= 0) { this.bassT = 4; this.ring(this.px, this.py - 4, 60 + bass * 8, 260, bass * 8 * (1 + this.wave * 0.1), "toxic", "#8cf05a", { width: 6, knock: 80, smash: true }); this.sound?.play("bass"); }
    const eh = this.passive("eventhorizon");
    if (eh) { const R = 40 + eh * 6; this.eachEnemyNear(this.px, this.py, R + 10, (e) => { if (!e.def.boss && (e.x - this.px) ** 2 + (e.y - this.py) ** 2 < R * R) { e.slow = Math.max(e.slow, eh * 0.05); e.slowT = Math.max(e.slowT, 0.2); } }); }
    const l = Math.hypot(mx, my);
    this.moving = l > 0.1;
    if (this.moving) { this.aimX = mx / l; this.aimY = my / l; if (Math.abs(mx) > 0.15) this.face = this.lookFace = mx > 0 ? 1 : -1; }
    this.dashBuf = dash ? 0.25 : this.dashBuf - dt;
    if (this.dashBuf > 0 && this.dashCd <= 0 && this.root <= 0) {
      this.dashBuf = 0;
      this.dashT = this.dash.time ?? 0.2;
      this.dashHit.clear(); this.slipHits.clear();
      this.dashCd = this.stats.dashCd;
      this.lastDash = this.time;
      this.dashX = this.moving ? this.aimX : this.face;
      this.dashY = this.moving ? this.aimY : 0;
      this.sound?.play("dash");
      this.srcMark(); this.src = "dash";
      this.dash.start?.(this);
      this.srcTag("dash");
      if (this.talent("roadblock")) {
        this.particles.push({ x: this.px, y: this.py - 4, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#ffe2a0", size: 74, kind: "ring" });
        this.eachEnemyNear(this.px, this.py, 70, (e) => {
          const dx = e.x - this.px, dy = e.y - this.py, d = Math.hypot(dx, dy);
          if (e.dead || e.def.boss || e.def.structure || d > 70 || d < 1) return;
          e.vx += (dx / d) * 300 / Math.sqrt(e.def.mass); e.vy += (dy / d) * 300 / Math.sqrt(e.def.mass); e.stun = Math.max(e.stun, 0.6);
        });
      }
      const ht = this.skill("hottrail");
      this.src = "hottrail";
      if (ht?.evo) this.explode(this.px, this.py - 6, 46 * this.stats.area, SKILLS.hottrail.damage * (2 + ht.level), "fire", false);
      this.src = "";
    }
    let speed = this.stats.speed * (this.root > 0 ? 0.3 : 1) * (this.classId === "bull" && this.ultT > 0 ? 1.4 : 1) * (this.sugarT > 0 ? 1 + this.hourK("sugar") : 1) * (this.deeds?.pace ?? 1);
    let vx = mx * speed, vy = my * speed;
    if (this.dashT > 0) {
      this.dashT -= dt;
      vx = this.dashX * speed * (this.dash.speed ?? 3.4);
      vy = this.dashY * speed * (this.dash.speed ?? 3.4);
      this.srcMark(); this.src = "dash";
      this.dash.tick?.(this, dt); if (this.hours.size) small.skid(this);
      if (this.dashT <= 0) this.dash.end?.(this);
      this.srcTag("dash"); this.src = "";
      if (Math.random() < 0.6) this.particles.push({ x: this.px, y: this.py - 14, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#ffffff", size: 1, kind: "glow" });
      this.smash(this.px, this.py - 4, 10);
    }
    const pos = { x: this.px, y: this.py };
    if (!this.ability.walk(pos, vx, vy, dt)) this.walk(pos, vx * dt, vy * dt);
    this.px = pos.x; this.py = pos.y;
    if (this.arena) this.holdInArena(dt);
    if (this.stats.regen > 0) this.heal(this.stats.regen * dt);

    this.flowT -= dt;
    if (this.flowT <= 0) { this.flowT = 0.25; const foot = this.ability.foot; this.flow.update(foot.x, foot.y); }

    this.rebuildHash();
    if (this.talents.length) this.talentStep(dt);
    const cds = this.hours.has("twice") ? this.skills.map((s) => s.cd - dt) : null;
    if (!this.law?.mute) updateSkills(this, dt);
    if (cds) small.again(this, cds);
    if (this.tower) { this.src = ""; this.tower.cast(dt, updateSkills); }
    if (this.ultT > 0) {
      this.ultT -= dt; this.srcMark(); this.src = "ult"; updateUltimate(this, dt); this.srcTag("ult"); this.src = "";
      if (this.ultT <= 0) { this.ultEcho = !this.ultEcho && this.ultLevel >= ULT_MAX; if (this.ultEcho) startUltimate(this); }
    }
    if (this.classId === "dog") this.keepPets();
    if (this.allies.length) this.updateAllies(dt);
    if (this.rules >= 4) this.newfoes.step(dt);
    for (const e of this.enemies) if (!e.dead) { this.srcMark(); this.src = e.kind; updateEnemy(this, e, dt); this.srcTag(e.kind); }
    this.src = "";
    this.separate(dt);
    this.ability.step(dt);
    updateObjectives(this, dt);
    this.updateShots(dt);
    this.updateZones(dt);
    this.updateTelegraphs(dt);
    this.updateRings(dt);
    this.clampBossInArena();
    for (const t of this.timers) { t.t -= dt; if (t.t <= 0) { this.src = t.src; this.srcMark(); t.fn(); this.srcTag(t.src); } }
    this.src = "";
    this.timers = this.timers.filter((t) => t.t > 0);
    this.updatePickups(dt);
    this.updateParticles(dt);
    for (const b of this.beams) b.life -= dt;
    this.beams = this.beams.filter((b) => b.life > 0);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    if (this.sound) this.sound.intensity = Math.min(1, this.enemies.length / 160 + (this.boss ? 0.5 : 0));
  }

  private tickBossIntro(dt: number) {
    this.bossIntro = Math.max(0, this.bossIntro - dt);
    if (this.arena) this.arena.t = Math.min(1, this.arena.t + dt);
    for (const b of [this.boss, this.second]) if (b?.boss) { b.boss.inv = this.bossIntro; b.t = this.bossIntro; }
    this.clampBossInArena(); if (this.bossIntro <= 0 && this.turnNow) fight.begin(this);
  }

  // Crowd separation. Hot path at 400+ enemies (half of a late-wave step on phones): late crowds stack 15-30 deep
  // per 32 px cell, so it keeps its own 16 px grid, walks it inline (no closure), and pushes each enemy every other
  // tick with a doubled step (alternating halves by id).
  private sepHead = new Int32Array(SW * SW);
  private sepNext = new Int32Array(4096);
  private separate(dt: number) {
    const list = this.enemies, head = this.sepHead;
    head.fill(-1);
    if (this.sepNext.length < list.length) this.sepNext = new Int32Array(list.length * 2);
    const next = this.sepNext;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead || e.def.structure) continue;
      const cx = Math.floor(e.x / SEP), cy = Math.floor(e.y / SEP);
      if (cx < 0 || cy < 0 || cx >= SW || cy >= SW) continue;
      next[i] = head[cy * SW + cx];
      head[cy * SW + cx] = i;
    }
    // 22.12.: 120 lost against their own walk and late crowds stood in one heap; now they stand shoulder to shoulder.
    const k = 230 * dt, par = this.tick & 1;
    for (const e of list) {
      if (e.dead || e.def.structure || (e.id & 1) !== par) continue;
      let ox = 0, oy = 0;
      const rr = e.r + SEP_REACH, fly = !!e.def.flying, em = e.def.mass;
      const x0 = Math.max(0, Math.floor((e.x - rr) / SEP)), x1 = Math.min(SW - 1, Math.floor((e.x + rr) / SEP));
      const y0 = Math.max(0, Math.floor((e.y - rr) / SEP)), y1 = Math.min(SW - 1, Math.floor((e.y + rr) / SEP));
      for (let cy = y0; cy <= y1; cy++)
        for (let cx = x0; cx <= x1; cx++)
          for (let i = head[cy * SW + cx]; i !== -1; i = next[i]) {
            const o = list[i];
            if (o === e || !!o.def.flying !== fly) continue;
            const dx = e.x - o.x, dy = e.y - o.y, d2 = dx * dx + dy * dy, min = e.r + o.r;
            if (d2 > min * min) continue;
            if (d2 < 0.0001) { const a = e.id * 2.4; ox += Math.cos(a) * 0.5; oy += Math.sin(a) * 0.5; continue; } // exactly on top of each other
            const d = Math.sqrt(d2), push = ((min - d) / min) * (o.def.mass / (o.def.mass + em));
            ox += (dx / d) * push;
            oy += (dy / d) * push;
          }
      if (ox || oy) {
        if (e.def.flying || e.def.phasing) { e.x += ox * k; e.y += oy * k; }
        else this.col.move(e, ox * k, oy * k, e.r * 0.6);
      }
    }
  }



  private updateShots(dt: number) {
    let cur = "";
    this.srcMark();
    for (const s of this.shots) {
      this.srcTag(cur); this.srcMark();
      cur = this.src = s.src ?? "";
      if (s.hostile && this.ability.shot(s, dt)) continue;
      s.t += dt;
      s.life -= dt;
      if (s.boom) {
        if (s.life <= 0) { this.shotBoom(s); continue; }
        if (s.flare && this.particles.length < 850) this.particles.push({ x: s.x - s.vx * 0.02, y: s.y - s.vy * 0.02, vx: (Math.random() - 0.5) * 20, vy: -15, life: 0.3, max: 0.3, color: Math.random() < 0.4 ? "#ffffff" : s.flare, size: 2, kind: "ember" });
      }
      // Ticks also run on the frame life runs out (once), so an end-of-life check is `if (s.life > 0) return`.
      if (s.tick) { s.tick(s, dt); if (s.life <= 0) continue; }
      if (s.kind === "pigeon") {
        // Pigeon Air Force: fly straight over the target, bob a little, and drop payloads while over the crowd.
        s.x += s.vx * dt; s.y += Math.sin(s.t * 9) * 8 * dt;
        s.turn = (s.turn ?? 0) - dt;
        if ((s.bounce ?? 0) > 0 && s.turn <= 0 && Math.abs(s.x - s.tx!) < 80) {
          s.turn = 0.13; s.bounce = (s.bounce ?? 0) - 1;
          const lx = s.x + this.rng.range(-10, 10), ly = s.ty! + this.rng.range(-14, 14);
          this.shots.push({ kind: "poop", x: s.x, y: s.y, vx: 0, vy: 0, r: 3, damage: s.damage, el: "toxic", life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: s.x, sy: s.y, tx: lx, ty: ly, flight: 0.32, lv: s.lv, src: s.src });
        }
        continue;
      }
      if (s.flight !== undefined) {
        // Lobbed: travel along an arc to (tx, ty), resolve on landing.
        const k = Math.min(1, s.t / s.flight);
        s.x = s.sx! + (s.tx! - s.sx!) * k;
        s.y = s.sy! + (s.ty! - s.sy!) * k;
        if (k >= 1) { s.life = 0; this.landLob(s); }
        continue;
      }
      if (s.kind === "rocket" && s.target && !s.target.dead) {
        const dx = s.target.x - s.x, dy = s.target.y - s.target.r - s.y, d = Math.hypot(dx, dy) || 1;
        const sp = Math.min(320, Math.hypot(s.vx, s.vy) + 260 * dt);
        s.vx += ((dx / d) * sp - s.vx) * Math.min(1, dt * 5);
        s.vy += ((dy / d) * sp - s.vy) * Math.min(1, dt * 5);
        if (Math.random() < 0.7) this.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#ffb04a", size: 2, kind: "ember" });
      }
      if (s.wmode) this.wheelPath(s, dt);
      if (s.kind === "orb") {
        // Hellfire orbs drift up, then dive at their target with a wobble.
        if (!s.target || s.target.dead) s.target = this.nearest(s.x, s.y, 260, undefined, true);
        if (s.t > 0.25 && s.target) {
          const dx = s.target.x - s.x, dy = s.target.y - s.target.r - s.y, d = Math.hypot(dx, dy) || 1;
          const sp = 150 + s.t * 80;
          s.vx += ((dx / d) * sp - s.vx) * Math.min(1, dt * 4) + Math.cos(s.t * 14) * 6;
          s.vy += ((dy / d) * sp - s.vy) * Math.min(1, dt * 4) + Math.sin(s.t * 14) * 6;
        } else { s.vx *= 0.92; s.vy *= 0.92; }
        if (Math.random() < 0.8) this.particles.push({ x: s.x + (Math.random() - 0.5) * 4, y: s.y + (Math.random() - 0.5) * 4, vx: -s.vx * 0.1, vy: -s.vy * 0.1 - 10, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? "#ff6a2a" : "#ffd25c", size: s.evo ? 2 : 1, kind: "ember" });
      }
      if (s.kind === "soul") {
        // Souls drift out, then home in on a target.
        if (!s.target || s.target.dead) s.target = this.nearest(s.x, s.y, 260, undefined, false);
        if (s.t > 0.2 && s.target) {
          const dx = s.target.x - s.x, dy = s.target.y - s.target.r - s.y, d = Math.hypot(dx, dy) || 1, sp = 170 + s.t * 90;
          s.vx += ((dx / d) * sp - s.vx) * Math.min(1, dt * 5);
          s.vy += ((dy / d) * sp - s.vy) * Math.min(1, dt * 5);
        } else { s.vx *= 0.94; s.vy *= 0.94; }
        if (s.t > 0.3 && Math.random() < 0.3) this.particles.push({ x: s.x, y: s.y, vx: 0, vy: -8, life: 0.35, max: 0.35, color: "#5ad83a", size: 1, kind: "glow" });
      }
      if (s.kind === "duck") {
        // Ducks waddle on the ground toward their target.
        if (!s.target || s.target.dead) s.target = this.randomNear(s.x, s.y, 200);
        const tx = s.target ? s.target.x : s.x + s.vx, ty = s.target ? s.target.y - 4 : s.y + s.vy;
        const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy) || 1, sp = 78 + s.t * 30;
        s.vx = (dx / d) * sp; s.vy = (dy / d) * sp + Math.sin(s.t * 18) * 14;
        if (s.life <= 0.05) this.duckPop(s);
      }
      if (s.kind === "bigduck" && Math.random() < 0.5) this.particles.push({ x: s.x - s.vx * 0.05, y: s.y + 10, vx: 0, vy: -10, life: 0.6, max: 0.6, color: "#bff0ff", size: 2, kind: "shard" });
      if (s.kind === "missile") {
        const dx = this.px - s.x, dy = this.py - 10 - s.y, d = Math.hypot(dx, dy) || 1;
        s.vx += ((dx / d) * 110 - s.vx) * Math.min(1, dt * 1.6);
        s.vy += ((dy / d) * 110 - s.vy) * Math.min(1, dt * 1.6);
        if (Math.random() < 0.5) this.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#9aa0b0", size: 2, kind: "smoke" });
      }
      if (s.kind === "ball" && s.returning) {
        const dx = this.px - s.x, dy = this.py - 12 - s.y, d = Math.hypot(dx, dy) || 1;
        s.vx = (dx / d) * 320; s.vy = (dy / d) * 320;
        if (d < 12) s.life = 0;
      }
      if (s.kind === "frisbee") {
        if (!s.returning && s.t > 0.55 && !s.evo) { s.returning = true; s.hit.clear(); }
        if (s.returning) {
          const dx = this.px - s.x, dy = this.py - 12 - s.y, d = Math.hypot(dx, dy) || 1;
          s.vx = (dx / d) * 260; s.vy = (dy / d) * 260;
          if (d < 10) s.life = 0;
        }
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      // High-level player projectiles leave a glowing trail.
      if (!s.hostile && s.t > 0.06 && ((s.bounce ?? 0) >= 5 || s.evo) && Math.random() < 0.6) this.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.25, max: 0.25, color: s.el ? ELEMENT_COLOR[s.el] : "#fff6c0", size: 1, kind: "glow" });
      if (s.hostile) {
        if (Math.hypot(s.x - this.px, s.y - (this.py - 10)) < s.r + 7) {
          if (s.kind === "net") { if (this.dashT <= 0) { this.root = 1.2; this.onEvent("toast", "NETTED!"); } }
          else if (s.kind === "dart") { this.hurtPlayer(s.damage, s); this.root = Math.max(this.root, 0.5); }
          else this.hurtPlayer(s.damage, s);
          s.life = 0;
        }
        if (s.kind !== "coin" && this.col.blocked(s.x, s.y + 8)) s.life = 0;
        continue;
      }
      if (!s.ghost && s.kind !== "frisbee" && s.kind !== "snow" && s.kind !== "orb" && s.kind !== "soul" && s.kind !== "ball" && s.kind !== "dog" && s.kind !== "bigduck" && s.kind !== "wave" && this.col.blocked(s.x, s.y + 8)) {
        if (s.boom) { this.shotBoom(s); continue; }
        if (s.kind === "rocket") this.explode(s.x, s.y, 26 * this.stats.area, s.damage, "fire", false);
        if (s.kind === "duck") { this.duckPop(s); continue; }
        this.smash(s.x, s.y + 8, 6);
        s.life = 0;
        continue;
      }
      if (s.inert) continue;
      this.eachEnemyNear(s.x, s.y + 8, s.r + 30, (e) => {
        if (s.life <= 0 || s.hit.has(e.id) || e.spawn > 0) return;
        if (e.def.flying ? Math.hypot(e.x - s.x, e.y - 14 - s.y) > s.r + e.r : Math.hypot(e.x - s.x, e.y - e.r - s.y) > s.r + e.r) return;
        s.hit.add(e.id);
        this.onShotHit(s, e);
      });
    }
    this.srcTag(cur); this.src = "";
    this.shots = this.shots.filter((s) => s.life > 0);
  }
  // Skill shots that burst: on the first hit (unless they pierce), on a wall, or at the end of their flight.
  private shotBoom(s: Shot) {
    const b = s.boom!;
    s.boom = undefined; s.life = 0;
    this.explode(s.x, s.y + 6, b.r, s.damage, b.el, false, !b.fx);
    if (b.fx) impact(this, s.x, s.y + 6, b.r, b.fx, true);
  }
  private onShotHit(s: Shot, e: Enemy) {
    if (s.boom && !s.pierce) { this.shotBoom(s); return; }
    if (s.onHit) {
      s.onHit(e, s);
      if (s.ricochet) {
        const n = this.nearest(e.x, e.y, 150, s.hit, false);
        if (n) { s.ricochet--; const dx = n.x - s.x, dy = n.y - n.r - s.y, l = Math.hypot(dx, dy) || 1, sp = Math.hypot(s.vx, s.vy); s.vx = (dx / l) * sp; s.vy = (dy / l) * sp; s.life = Math.max(s.life, 0.6); return; }
      }
      if (s.pierce-- <= 0) s.life = 0;
      return;
    }
    if (s.kind === "knife") e.mark = this.time;
    const d = Math.hypot(s.vx, s.vy) || 1;
    const kx = s.vx / d, ky = s.vy / d;
    if (s.kind === "rocket") { this.explode(s.x, s.y, 26 * this.stats.area, s.damage, "fire", false); this.fireworkBurst(s.x, s.y, s.evo ? 40 : 22); s.life = 0; if (s.evo) this.bomblets(s.x, s.y, s.damage * 0.4); return; }
    if (s.kind === "dog") { this.dealDamage(e, s.damage, null, { knock: 260, kx, ky: ky - 0.5, stun: 0.6, shieldPierce: 0.6 }); return; }
    if (s.kind === "ball") {
      if (s.returning) return;
      this.dealDamage(e, s.damage, null, { knock: 80, kx, ky, shieldPierce: 0.3 });
      if (s.evo) this.explode(s.x, s.y + 6, 22 * this.stats.area, s.damage * 0.6, null, false);
      this.burst(s.x, s.y, "#d8f040", 4, 80, "spark");
      // Ricochet to the next enemy, or head home.
      s.bounce = (s.bounce ?? 0) - 1;
      const next = s.bounce > 0 ? this.nearest(e.x, e.y, 140, s.hit, false) : null;
      if (next) { const dx = next.x - s.x, dy = next.y - next.r - s.y, dd = Math.hypot(dx, dy) || 1; s.vx = (dx / dd) * 340; s.vy = (dy / dd) * 340; s.life = Math.max(s.life, 1); }
      else { s.returning = true; s.life = 3; }
      return;
    }
    if (s.kind === "soul") {
      s.life = 0;
      e.soul = this.time;
      this.dealDamage(e, s.damage, "toxic", { poison: s.damage * 0.2, knock: 40, kx, ky });
      this.burst(s.x, s.y, "#8cf05a", 5, 60, "spark");
      // Lich King souls split into two on their first hit.
      if (!s.returning && (s.bounce ?? 0) >= 7) for (let i = 0; i < 2; i++) {
        const a = Math.atan2(ky, kx) + (i ? 0.9 : -0.9);
        this.shots.push({ kind: "soul", x: s.x, y: s.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 5, damage: s.damage * 0.6, el: "toxic", life: 2, pierce: 0, hit: new Set([e.id]), hostile: false, t: 0.2, returning: true });
      }
      return;
    }
    if (s.kind === "orb") {
      s.life = 0;
      const r = (s.evo ? 30 : 22) * this.stats.area * (1 + (s.bounce ?? 0) * 0.08);
      this.explode(s.x, s.y + 8, r, s.damage, "fire", false);
      this.particles.push({ x: s.x, y: s.y + 4, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#ff6a2a", size: r, kind: "boom", el: "fire" });
      if (s.evo) {
        this.zones.push({ kind: "fire", x: s.x, y: s.y + 8, r: r * 0.7, dps: s.damage * 0.25, el: "fire", t: 0, life: 2.5 * this.stats.duration, tick: 0, hostile: false, evo: true });
        if (!s.returning) for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + this.time;
          this.shots.push({ kind: "orb", x: s.x, y: s.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, r: 4, damage: s.damage * 0.45, el: "fire", life: 2, pierce: 0, hit: new Set([e.id]), hostile: false, t: 0.1, evo: true, returning: true });
        }
      }
      return;
    }
    if (s.kind === "duck") { this.duckPop(s); return; }
    if (s.kind === "bigduck") { this.dealDamage(e, s.damage, "frost", { knock: 180, kx, ky, freeze: 1.6, slow: 0.5, slowT: 2 }); return; }
    // Blade waves: the katana's are neutral; Moon Crescent's are frost, slowing (and freezing when evolved).
    if (s.kind === "wave") { this.dealDamage(e, s.damage, s.el, { knock: 90, kx, ky, shieldPierce: 0.5, slow: s.el === "frost" ? 0.4 : 0, slowT: 1, freeze: s.el === "frost" && s.evo ? 0.6 : 0 }); return; }
    if (s.kind === "seed") { this.dealDamage(e, s.damage, null, { knock: 14, kx, ky }); if (s.pierce-- <= 0) s.life = 0; return; }
    this.dealDamage(e, s.damage, s.el, {
      knock: s.kind === "bolt" ? 40 : 60, kx, ky, stun: s.kind === "bolt" && s.evo ? 0.35 : 0,
      slow: s.el === "frost" ? 0.35 : 0, slowT: 1.2,
      freeze: s.kind === "shard" && s.evo ? 0.5 : 0,
      poison: s.el === "toxic" ? s.damage * 0.25 : 0,
    });
    if (s.kind === "shard") this.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#9ae8ff", size: s.evo ? 14 : 8, kind: "boom", el: "frost" });
    if (s.kind === "bolt" && (s.bounce ?? 0) >= 4) this.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#c39bff", size: s.evo ? 14 : 8, kind: "boom", el: "volt" });
    // Grandma's Slipper: about one hit in five is a proper SLAP that stuns.
    if (s.kind === "frisbee" && this.rng.chance(0.2)) {
      e.stun = Math.max(e.stun, e.def.boss ? 0.12 : 0.55);
      this.sound?.play("slap");
      if (this.particles.length < 820 && this.time - this.slapT > 0.5) { this.slapT = this.time; this.particles.push({ x: e.x, y: e.y - e.r * 2 - 6, vx: 0, vy: -26, life: 0.7, max: 0.7, color: "#ffe8f2", size: 1, kind: "text", text: "SLAP!", big: true }); }
      this.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#ffe8f2", size: 12, kind: "fx", text: "spark", el: "#ff8ab4" });
    }
    if (s.kind === "frisbee" && s.evo) {
      const n = this.nearest(e.x, e.y, 140, s.hit, false);
      if (n) { const dx = n.x - s.x, dy = n.y - n.r - s.y, l = Math.hypot(dx, dy) || 1; s.vx = (dx / l) * 280; s.vy = (dy / l) * 280; }
      if (s.hit.size > 6) s.hit.clear();
      return;
    }
    if (s.kind === "frisbee") return;
    if (s.ricochet) {
      const n = this.nearest(e.x, e.y, 150, s.hit, false);
      if (n) { s.ricochet--; const dx = n.x - s.x, dy = n.y - n.r - s.y, l = Math.hypot(dx, dy) || 1, sp = Math.hypot(s.vx, s.vy); s.vx = (dx / l) * sp; s.vy = (dy / l) * sp; s.life = Math.max(s.life, 0.6); return; }
    }
    if (s.pierce-- <= 0) s.life = 0;
  }
  // Multi-coloured firework sparks; purely cosmetic.
  fireworkBurst(x: number, y: number, n: number) {
    if (this.particles.length > 900) return;
    const hue = Math.random() * 360;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, sp = 90 + Math.random() * 60;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.8, life: 0.7, max: 0.7, color: `hsl(${(hue + (i % 3) * 120) % 360} 100% 70%)`, size: 2, kind: "spark", grav: 60 });
    }
  }
  duckPop(s: Shot) {
    if (s.life < -1) return;
    s.life = -2;
    const r = (s.evo ? 34 : 24) * this.stats.area;
    this.sound?.play("break");
    this.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.45, max: 0.45, color: "#9ae8ff", size: r, kind: "boom", el: "frost" });
    this.burst(s.x, s.y, "#e8faff", 12, 110, "shard");
    this.burst(s.x, s.y, "#ffd84a", 5, 80, "spark");
    this.smash(s.x, s.y + 4, r * 0.6);
    this.eachEnemyNear(s.x, s.y, r + 16, (e) => {
      const d = Math.hypot(e.x - s.x, e.y - s.y);
      if (d > r + e.r) return;
      this.dealDamage(e, s.damage, "frost", { knock: 70, kx: (e.x - s.x) / (d || 1), ky: (e.y - s.y) / (d || 1), slow: 0.45, slowT: 1.6, freeze: s.evo ? 0.8 : 0 });
    });
  }
  bomblets(x: number, y: number, dmg: number) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.shots.push({ kind: "bomblet", x, y, vx: 0, vy: 0, r: 4, damage: dmg, el: "fire", life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: x, sy: y, tx: x + Math.cos(a) * 40, ty: y + Math.sin(a) * 30, flight: 0.35 });
    }
  }
  private landLob(s: Shot) {
    if (s.land) { s.land(s); return; }
    const x = s.tx!, y = s.ty!;
    if (s.hostile) {
      if (s.kind === "net") return;
      this.explode(x, y, s.r, s.damage, null, true);
      if (s.kind === "shell") this.zones.push({ kind: "lava", x, y, r: s.r * 0.7, dps: s.damage * 0.25, el: "fire", t: 0, life: 2.5, tick: 0, hostile: true });
      if (s.kind === "bottle") this.zones.push({ kind: "acid", x, y, r: s.r * 0.8, dps: s.damage * 0.2, el: "toxic", t: 0, life: 2.2, tick: 0, hostile: true });
      return;
    }
    if (s.kind === "bottle") {
      const sk = this.skill("molotov");
      const evo = !!sk?.evo;
      this.sound?.play("boom");
      this.burst(x, y, "#ff9a4a", 10, 90, "ember");
      const lv = sk?.level ?? 1;
      this.zones.push({ kind: "fire", x, y, r: ((evo ? 30 : 18) + lv * 2.5) * this.stats.area, dps: s.damage, el: "fire", t: 0, life: (evo ? 4.5 : 3) * this.stats.duration, tick: 0, hostile: false, evo, lv });
      this.smash(x, y, 16);
    } else if (s.kind === "bomb") {
      this.explode(x, y, 30 * this.stats.area, s.damage, "toxic", false);
      this.zones.push({ kind: "acid", x, y, r: 22 * this.stats.area, dps: s.damage * 0.18, el: "toxic", t: 0, life: 3 * this.stats.duration, tick: 0, hostile: false });
    } else if (s.kind === "poop") {
      // A toxic splat: a small poison puddle with the white splat painted on top, and now and then a PLOP.
      const r = (12 + (s.lv ?? 1)) * this.stats.area;
      this.zones.push({ kind: "acid", x, y, r, dps: s.damage, el: "toxic", t: 0, life: 2.2 * this.stats.duration, tick: 0, hostile: false, bare: true });
      this.particles.push({ x, y: y + 1, vx: 0, vy: 0, life: 2.4, max: 2.4, color: "#f4f4ec", size: r, kind: "fx", text: "splat", el: "#f4f4ec" });
      this.burst(x, y - 2, "#f4f4ec", 4, 50, "spark");
      if (Math.random() < 0.18 && this.particles.length < 800) this.particles.push({ x, y: y - 14, vx: 0, vy: -22, life: 0.7, max: 0.7, color: "#f4f4ec", size: 1, kind: "text", text: "PLOP!", big: false });
      this.sound?.play("pop");
    } else if (s.kind === "glitter") {
      // Glitter Bomb: a pink blast, confetti everywhere, and everything caught is glittered (+25% damage taken).
      const R = 30 * this.stats.area;
      this.explode(x, y, R, s.damage, "toxic", false);
      impact(this, x, y - 4, R * 0.7, "confetti", !!s.evo);
      this.eachEnemyNear(x, y, R + 10, (e) => { if (Math.hypot(e.x - x, e.y - y) < R + e.r) e.mark = this.time; });
      this.zones.push({ kind: "glitter", x, y, r: 24 * this.stats.area, dps: s.damage * 0.18, el: "toxic", t: 0, life: 3.4 * this.stats.duration, tick: 0, hostile: false });
      if (Math.random() < 0.3 && this.particles.length < 800) this.particles.push({ x, y: y - 26, vx: 0, vy: -20, life: 0.9, max: 0.9, color: "#ff9ad8", size: 1, kind: "text", text: "GLITTER!", big: true });
    } else if (s.kind === "bomblet") {
      this.explode(x, y, 16 * this.stats.area, s.damage, "fire", false);
    } else if (s.kind === "pie") {
      // Cream pie: a blinding splat and a slippery puddle.
      this.particles.push({ x, y: y - 2, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#fff6f0", size: 20, kind: "ring" });
      this.burst(x, y - 4, "#fff6f0", 12, 110, "spark");
      this.eachEnemyNear(x, y, 34, (e) => { if (Math.hypot(e.x - x, e.y - y) < 26 + e.r) this.dealDamage(e, s.damage, null, { stun: 0.7, knock: 60, kx: (e.x - x) / 30, ky: (e.y - y) / 30 }); });
      this.zones.push({ kind: "cream", x, y, r: 26 * this.stats.area, dps: s.damage * 0.15, el: null, t: 0, life: 3 * this.stats.duration, tick: 0, hostile: false, evo: s.evo });
      this.sound?.play("hit");
    } else if (s.kind === "grav") {
      const w = this.spawnWell(x, y, s.r, s.damage, 1.5, s.evo ? 190 : 140, (s.bounce ?? 0) >= 7);
      if (s.evo) { const mate = this.spawnWell(x + 46, y + 10, s.r, s.damage, 1.5, 190); w.mate = mate; }
    }
  }
  private updateZones(dt: number) {
    let cur = "";
    this.srcMark();
    for (const z of this.zones) {
      this.srcTag(cur); this.srcMark();
      cur = this.src = z.src ?? "";
      z.t += dt;
      z.tick -= dt;
      if (z.kind === "well") { this.updateWell(z, dt); continue; }
      if (z.kind === "fire" && Math.random() < 0.3) this.particles.push({ x: z.x + (Math.random() - 0.5) * z.r * 1.6, y: z.y + (Math.random() - 0.5) * z.r, vx: 0, vy: -20 - Math.random() * 20, life: 0.5, max: 0.5, color: Math.random() < 0.5 ? "#ffb04a" : "#ff6a2a", size: 1 + Math.floor(Math.random() * 2), kind: "ember" });
      if (z.tick > 0) continue;
      z.tick = z.hostile ? 0.5 : 0.33;
      if (z.hostile) {
        if (z.kind === "cage") continue;
        if (Math.hypot(this.px - z.x, (this.py - z.y) * 1.4) < z.r) this.hurtPlayer(z.dps, z);
        continue;
      }
      if (z.kind === "fire" && this.skill("hottrail")?.evo && Math.hypot(this.px - z.x, this.py - z.y) < z.r) this.heal(0.4);
      this.eachEnemyNear(z.x, z.y, z.r + 16, (e) => {
        if (e.def.flying && z.kind !== "cloud" && z.kind !== "smoke") return;
        if (Math.hypot(e.x - z.x, (e.y - z.y) * 1.4) > z.r + e.r * 0.5) return;
        this.dealDamage(e, z.dps, z.el, {
          noCrit: true, quiet: e.def.boss ? false : z.kind !== "fire",
          burn: z.el === "fire" ? z.dps * 0.3 : 0, poison: z.el === "toxic" ? z.dps * 0.4 : 0, slow: z.kind === "frost" ? 0.4 : z.kind === "honey" ? 0.8 : z.kind === "foam" ? 0.5 : z.kind === "smoke" || z.kind === "cream" ? 0.6 : 0, slowT: 0.6, stun: z.kind === "hands" ? 0.45 : z.kind === "smoke" ? 0.2 : (z.kind === "cream" || z.kind === "crop") && z.evo ? 0.35 : 0,
        });
        if (z.kind === "hands" && z.evo) e.soul = this.time;
      });
      if (z.kind === "fire" && z.evo) this.smash(z.x, z.y, z.r);
    }
    this.srcTag(cur); this.src = "";
    this.zones = this.zones.filter((z) => z.t < z.life);
    if (this.zones.length > 260) this.zones.splice(0, this.zones.length - 260);
  }
  // ------------------------------------------------------------ ghosts (Grave Shift)
  ghostCap() {
    const s = this.skill("lantern");
    if (!s) return 0;
    return (4 + Math.min(6, s.level) + (s.evo ? 4 : 0)) * (s.level >= 7 ? 2 : 1);
  }
  raiseGhost(kind: EnemyKind, x: number, y: number, life = 7, dmg?: number, boom?: boolean) {
    const s = this.skill("lantern");
    const ult = this.classId === "zombie" && this.ultT > 0 ? 30 : 0;
    if (this.allies.length >= this.ghostCap() + ult) return;
    const lvl = Math.min(6, s?.level ?? 1);
    this.allies.push({
      id: this.nextId++, kind, x, y, r: ENEMIES[kind].radius, life: s && s.level >= 7 ? 9999 : life, max: life, cd: 0.3,
      dmg: dmg ?? 7 * (1 + lvl * 0.3) * (1 + this.wave * 0.06), boom: boom ?? !!s?.evo, target: null, retarget: 0, face: 1, t: 0,
      src: this.src === "ult" ? "ult" : "lantern",
    });
    this.particles.push({ x, y: y - 6, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#8cf05a", size: 26, kind: "ring" });
    this.burst(x, y - 6, "#c8ff9a", 8, 70, "spark");
    if (this.classId === "zombie") this.heal(1);
  }
  // Good Boy: keep the right number of permanent hounds at your side.
  private keepPets() {
    const sig = this.skill("fetch");
    const want = this.classId === "dog" ? (sig && sig.level >= 7 ? 3 : 1) : 0;
    let have = 0;
    for (const a of this.allies) if (a.pet && a.life > 1000) have++;
    for (; have < want; have++) this.allies.push({ id: this.nextId++, kind: "hound", x: this.px - 16 + have * 8, y: this.py + 6, r: 8, life: 1e9, max: 1e9, cd: 0.5, dmg: 0, boom: false, target: null, retarget: 0, face: 1, t: 0, pet: true });
  }
  private updateAllies(dt: number) {
    let cur = "";
    this.srcMark();
    for (const a of this.allies) {
      this.srcTag(cur); this.srcMark();
      cur = this.src = a.pet ? "pet" : a.src ?? "";
      a.life -= dt; a.cd -= dt; a.t += dt; a.retarget -= dt;
      if (!a.target || a.target.dead || a.retarget <= 0) { a.target = this.nearest(a.pet ? this.px : a.x, a.pet ? this.py : a.y, a.pet ? 170 : 220, undefined, false); a.retarget = 0.4; }
      const t = a.target;
      const tx = t ? t.x : this.px, ty = t ? t.y : this.py;
      const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1;
      if (t && d <= a.r + t.r + 3) {
        if (a.cd <= 0) {
          a.cd = a.pet ? 0.4 : 0.5;
          const lvl = Math.min(6, this.skill("fetch")?.level ?? 1);
          const dmg = a.pet && a.life > 1000 ? 7 * (1 + lvl * 0.35) * (1 + this.wave * 0.06) * (lvl >= 6 ? 1.4 : 1) : a.dmg;
          this.dealDamage(t, dmg, a.el !== undefined ? a.el : a.pet ? null : a.charm ? "volt" : "toxic", { noCrit: !a.pet, knock: a.pet ? 90 : 40, kx: dx / d, ky: dy / d, shieldPierce: a.pet ? 0.4 : 0 });
        }
      } else if (t || d > 70) {
        const pos = { x: a.x, y: a.y };
        // Pets sprint back if they drift far from you.
        const sp = a.pet ? (Math.hypot(a.x - this.px, a.y - this.py) > 220 ? 260 : 150) : 120;
        this.col.move(pos, (dx / d) * sp * dt, (dy / d) * sp * dt, a.r * 0.6);
        a.x = pos.x; a.y = pos.y;
      }
      if (Math.abs(dx) > 2) a.face = dx > 0 ? 1 : -1;
      if (a.life <= 0 && a.boom) this.explode(a.x, a.y - 4, 30 * this.stats.area, a.dmg * 2.5, a.el !== undefined ? a.el : a.charm ? "volt" : "toxic", false);
    }
    this.srcTag(cur); this.src = "";
    this.allies = this.allies.filter((a) => a.life > 0);
  }

  // Gravity wells (Graviton): pull enemies to the centre, then collapse harder the more they hold.
  spawnWell(x: number, y: number, r: number, dmg: number, life: number, pull: number, nova = false): Zone {
    const z: Zone = { kind: "well", x, y, r, dps: dmg, el: "volt", t: 0, life, tick: 0, hostile: false, pull, caught: 0, nova };
    this.zones.push(z);
    this.sound?.play("zap");
    return z;
  }
  private updateWell(z: Zone, dt: number) {
    let held = 0;
    this.eachEnemyNear(z.x, z.y, z.r + 20, (e) => {
      if (e.def.structure) return;
      const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy);
      if (d > z.r + e.r || d < 2) return;
      if (!e.def.boss) held++;
      const k = (e.def.boss ? 0.1 : 1) * z.pull! * dt * (0.5 + 0.5 * (d / z.r));
      this.col.move(e, (dx / d) * k, (dy / d) * k, e.r * 0.6);
    });
    z.caught = Math.max(z.caught ?? 0, held);
    if (z.tick <= 0) {
      z.tick = 0.33;
      this.eachEnemyNear(z.x, z.y, z.r + 30, (e) => {
        if (Math.hypot(e.x - z.x, e.y - z.y) < z.r * 0.5 + (e.def.boss ? e.r : 0))
          this.dealDamage(e, z.dps * 0.25 * (e.def.boss ? 0.25 : 1), "volt", { noCrit: true, quiet: true, slow: e.def.boss ? 0.16 : 0.4, slowT: 0.5 });
      });
      // Twin wells: a tether between the pair crushes whatever crosses it.
      const m = z.mate;
      if (m && m.t < m.life) {
        const len = Math.hypot(m.x - z.x, m.y - z.y) || 1, ux = (m.x - z.x) / len, uy = (m.y - z.y) / len;
        this.eachEnemyNear((z.x + m.x) / 2, (z.y + m.y) / 2, len / 2 + 16, (e) => {
          const along = Math.max(0, Math.min(len, (e.x - z.x) * ux + (e.y - z.y) * uy));
          if (Math.hypot(e.x - z.x - ux * along, e.y - z.y - uy * along) < 8 + e.r)
            this.dealDamage(e, z.dps * 0.6 * (e.def.boss ? 0.25 : 1), "volt", { noCrit: true, stun: e.def.boss ? 0 : 0.2 });
        });
        this.beams.push({ pts: [{ x: z.x, y: z.y - 6 }, { x: m.x, y: m.y - 6 }], life: 0.34, max: 0.34, color: "#8a4aff", width: 3, jag: 3 });
      }
    }
    if (z.t >= z.life) {
      const n = Math.min(20, z.caught ?? 0), dmg = z.dps * (1 + n * 0.2), r = z.r * (z.nova ? 1.6 : 0.9);
      this.explodeFx(z.x, z.y - 4, r, "volt");
      this.particles.push({ x: z.x, y: z.y - 4, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#c8a0ff", size: r * 1.4, kind: "ring" });
      this.eachEnemyNear(z.x, z.y, r + 16, (e) => {
        const d = Math.hypot(e.x - z.x, e.y - z.y);
        if (d > r + e.r) return;
        // Bosses resist gravity: capped boss share prevents stacked wells from skipping the boss fight.
        this.dealDamage(e, e.def.boss ? z.dps * 2.5 * 0.25 : dmg, "volt", { knock: z.nova ? 260 : 60, kx: (e.x - z.x) / (d || 1), ky: (e.y - z.y) / (d || 1), stun: e.def.boss ? 0 : 0.4 });
      });
      if (z.nova) { this.ring(z.x, z.y - 4, r * 2, 380, dmg * 0.6, "volt", "#e8d8ff", { knock: 240, width: 10, big: true, bossScale: 0.25 }); this.shake = 1; }
      if (n >= 8) this.hitStop = Math.max(this.hitStop, 0.05);
    }
  }
  later(t: number, fn: () => void) { const g = this.guise; this.timers.push({ t, fn: g ? () => g(fn) : fn, src: this.src }); }
  /** Set while a former self acts (game/tower): what it starts now, it also finishes. */
  guise: ((fn: () => void) => void) | null = null;
  ring(x: number, y: number, max: number, speed: number, damage: number, el: El, color: string, opts: Partial<Ring> = {}) {
    this.rings.push({ x, y, r: 4, max, speed, damage, el, color, hit: new Set(), knock: 120, width: 6, ...opts });
  }
  // Expanding shockwaves hit each enemy once as the front passes over it.
  private updateRings(dt: number) {
    let cur = "";
    this.srcMark();
    for (const g of this.rings) {
      this.srcTag(cur); this.srcMark();
      cur = this.src = g.src ?? "";
      g.r += g.speed * dt;
      if (g.hostile) {
        // Boss shockwaves hit the player once as the front passes; a dash goes through (hurtPlayer ignores dashing).
        const d = Math.hypot(this.px - g.x, (this.py - g.y) * 1.3);
        if (!g.hit.has(-1) && d < g.r + 4 && d > g.r - g.width - 4) { g.hit.add(-1); this.hurtPlayer(g.damage, g); }
        continue;
      }
      this.eachEnemyNear(g.x, g.y, g.r + 20, (e) => {
        if (g.hit.has(e.id)) return;
        const d = Math.hypot(e.x - g.x, (e.y - g.y) * 1.3);
        if (d > g.r + e.r || d < g.r - g.width * 3 - e.r) return;
        g.hit.add(e.id);
        this.dealDamage(e, g.damage * (e.def.boss ? g.bossScale ?? 1 : 1), g.el, { knock: g.knock, kx: (e.x - g.x) / (d || 1), ky: (e.y - g.y) / (d || 1), stun: g.stun, poison: g.poison ? g.damage * 0.3 : 0, slow: g.slow ?? 0, slowT: 1 });
      });
      if (g.smash) this.smash(g.x + g.r * Math.cos(this.time * 7), g.y + g.r * Math.sin(this.time * 7) * 0.7, 10);
    }
    this.srcTag(cur); this.src = "";
    this.rings = this.rings.filter((g) => g.r < g.max);
  }
  private updateTelegraphs(dt: number) {
    for (const t of this.telegraphs) {
      // A mark that only shows somebody's next move waits as long as that somebody is frozen or stunned.
      if (t.own !== undefined && !t.onDone) { const e = this.enemies.find((q) => q.id === t.own); if (e && (e.freeze > 0 || e.stun > 0)) continue; }
      t.t += dt;
      if (t.t >= t.max && t.onDone) { this.src = t.src ?? ""; this.srcMark(); t.onDone(); this.srcTag(this.src); this.src = ""; }
    }
    this.telegraphs = this.telegraphs.filter((t) => t.t < t.max);
  }
  private updatePickups(dt: number) {
    const range = this.stats.pickup;
    for (const p of this.pickups) {
      p.age += dt;
      // Anything left lying too long is gone (it blinks for the last 3 s). Keys and relics stay.
      if (!p.pulled && p.age > pickupLife(p.kind) && p.kind !== "key" && p.kind !== "relic") { p.age = -999; continue; }
      if (!p.pulled) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 0.9; p.vy = p.vy * 0.9 + 0;
        const d = Math.hypot(this.px - p.x, this.py - 8 - p.y);
        const reach = p.kind === "chest" || p.kind === "jackpot" || p.kind === "relic" ? 14 : p.kind === "mat" ? range * 1.3 : p.kind === "key" ? range * 1.5 : range;
        if (d < reach && p.age > 0.25) p.pulled = true;
      } else {
        // Speed ramps from the moment of the pull (not the gem's age, which shot old gems past the player so they
        // circled around them), is capped, and a step that would overshoot collects instead.
        const dx = this.px - p.x, dy = this.py - 8 - p.y, d = Math.hypot(dx, dy) || 1;
        p.pullT = (p.pullT ?? 0) + dt;
        const step = Math.min(700, 160 + p.pullT * 500) * dt;
        if (d < 8 || step >= d) { p.age = -999; this.collect(p); continue; }
        p.x += (dx / d) * step; p.y += (dy / d) * step;
      }
    }
    this.pickups = this.pickups.filter((p) => p.age >= 0);
  }
  collect(p: Pickup) {
    switch (p.kind) {
      case "xp": this.gainXp(p.v); this.sound?.play("gem"); break;
      case "heal": this.heal(this.has("vampire") ? p.v / 2 : p.v); this.burst(this.px, this.py - 14, "#7ee08a", 8, 50); this.sound?.play("gem"); break;
      case "caps": this.caps += this.classId === "dragon" ? Math.round(p.v * 1.25 + 0.25) : p.v; this.sound?.play("coin"); break;
      case "key": this.keys++; this.sound?.play("key"); this.onEvent("toast", "SHRINE KEY FOUND"); break;
      // The magnet pulls everything worth collecting except health, which stays where it fell for later.
      case "magnet": for (const q of this.pickups) if (q.kind === "xp" || q.kind === "chest" || q.kind === "jackpot" || q.kind === "caps" || q.kind === "mat") q.pulled = true; this.sound?.play("level"); break;
      case "bomb":
        this.sound?.play("boom");
        this.shake = 1;
        this.particles.push({ x: this.px, y: this.py, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#ffffff", size: 220, kind: "ring" });
        this.src = "bomb";
        for (const e of this.enemies) if (!e.def.boss && !e.def.structure && Math.hypot(e.x - this.px, e.y - this.py) < 260) this.dealDamage(e, 9999, null, { noCrit: true, quiet: true });
        this.src = "";
        break;
      case "chest": case "jackpot": this.openChest(p); break;
      case "relic": this.ascend(); break;
      case "mat": {
        const m = p.mat ?? "scrap";
        this.mats[m] += p.v;
        this.sound?.play("coin");
        if (this.particles.length < 800) this.particles.push({ x: this.px, y: this.py - 30, vx: 0, vy: -26, life: 0.8, max: 0.8, color: MATERIALS[m].color, size: 1, kind: "text", text: `+${p.v} ${MATERIALS[m].name.toUpperCase()}` });
        break;
      }
    }
  }
  textCount = 0;
  setParticleCap(cap: number) {
    const next = Math.max(120, Math.floor(cap));
    if (next === this.particleCap) return;
    this.particleCap = next;
    this.trimParticles();
  }
  private trimParticles() {
    const cap = this.particleCap;
    if (this.particles.length <= cap) return;
    const kept: Particle[] = [];
    const textCap = Math.min(180, Math.floor(cap * 0.28));
    let texts = 0;
    // Walk backward so a sudden burst sheds old debris first and keeps recent hit text readable.
    for (let i = this.particles.length - 1; i >= 0 && kept.length < cap; i--) {
      const p = this.particles[i];
      if (p.kind === "text" && texts >= textCap) continue;
      if (p.kind === "text") texts++;
      kept.push(p);
    }
    kept.reverse();
    this.particles = kept;
  }
  private updateParticles(dt: number) {
    this.textCount = 0;
    for (const p of this.particles) if (p.kind === "text") this.textCount++;
    let write = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.grav) p.vy += p.grav * dt;
      if (p.kind === "text") p.vy *= 0.9;
      else if (p.kind === "smoke") { p.vx *= 0.96; p.size += dt * 6; }
      else { p.vx *= 0.94; if (!p.grav) p.vy *= 0.94; }
      if (p.life > 0) this.particles[write++] = p;
    }
    this.particles.length = write;
    this.trimParticles();
  }

  // Cosmetic only: particles keep drifting in slow motion behind the death screen.
  afterlife(dt: number) { this.updateParticles(dt * 0.3); this.shake = Math.max(0, this.shake - dt); }
  // Under the city the air always hangs misty.
  get sky() { return this.stage === "depths" ? "mist" as const : this.stage === "tower" ? "clear" as const : skyOf(this.seed); }
  /** Room by room, with no street around it: The Depths and the Tower. */
  get indoors() { return !!this.dive || !!this.tower; }
  districtName() { return (this.stage === "depths" ? DEPTHS_NAMES : this.stage === "tower" ? TOWER_NAMES : DISTRICT_NAMES)[this.district]; }
  result(outcome: RunResult["outcome"]): RunResult {
    return { contentVersion: CONTENT_VERSION, seed: this.seed, classId: this.classId, heat: this.heat, locked: [...this.locked], ...(this.orders.length ? { orders: [...this.orders] } : {}), ...(this.stage !== "city" ? { stage: this.stage } : {}), ...(this.talents.length ? { talents: [...this.talents] } : {}), ...(this.pals.start ? { pal: this.pals.start } : {}), outcome, wave: this.wave + 1, kills: this.kills, score: Math.round(this.score), level: this.level, time: this.time, ticks: this.tick, log: { inputs: [...this.log.inputs], events: this.log.events.map((e) => [...e] as [number, number, number]), rules: this.log.rules } };
  }
  // Re-run a recorded run headlessly. Returns the replayed Run for comparison.
  static replay(classId: ClassId, gear: Partial<Record<Slot, Item>>, seed: number, heat: number, log: RunLog, hooks: { openShrine: (r: Run) => void; pickShrine: (r: Run, i: number) => void }, locked: readonly SkillId[] = [], orders: readonly ArcanaId[] = [], stage: StageId = "city", talents: readonly TalentId[] = [], pal: PalId | null = null): Run {
    const it = Run.replaySteps(classId, gear, seed, heat, log, hooks, locked, orders, stage, talents, pal);
    let n = it.next();
    while (!n.done) n = it.next();
    return n.value;
  }
  // The same replay in slices: yields the share done every `slice` ticks, so a long run can be restored (Save & quit)
  // without freezing the page. Returns the replayed Run.
  static *replaySteps(classId: ClassId, gear: Partial<Record<Slot, Item>>, seed: number, heat: number, log: RunLog, hooks: { openShrine: (r: Run) => void; pickShrine: (r: Run, i: number) => void }, locked: readonly SkillId[] = [], orders: readonly ArcanaId[] = [], stage: StageId = "city", talents: readonly TalentId[] = [], pal: PalId | null = null, slice = 2400): Generator<number, Run> {
    const r = new Run(classId, gear, seed, heat, locked, orders, stage, talents, pal, log.rules ?? 0); r.log.rules = log.rules;
    const ticks = log.inputs.length / 3;
    let ev = 0;
    const STEP = 1 / 60;
    for (let t = 0; t <= ticks; t++) {
      if (t % slice === 0 && t) yield t / ticks;
      while (ev < log.events.length && log.events[ev][0] === t) {
        const [, type, value] = log.events[ev++];
        if (type === 1) r.choose(value);
        else if (type === 2) r.reroll();
        else if (type === 3) hooks.openShrine(r);
        else if (type === 4) hooks.pickShrine(r, value);
        else if (type === 5) r.triggerUltimate();
        else if (type === 6) r.devGrantUlt();
        else if (type === 7) r.chooseArcana(value);
        else if (type === 8) r.devSkipWave(value);
        else if (type === 40) { r.log.events.push([r.tick, 40, value]); r.fixTurn(value); }
        else if (type === 11) r.devKillBoss();
        else if (type === 12) r.rerollArcana();
        else if (type === 13) r.devBossPhase();
        else if (type === 14) r.strikeBell();
        else if (type === 15) r.useGadget();
        else if (type === 30) r.useAbility();
        else if (type === 31) r.remember(CLASS_IDS[value]);
        else if (type === 16) r.chooseDawn(value === 1);
        else if (type === 20) r.pack(value);
        else if (type === 27) r.decree(value);
        else if (type === 25) r.missions.begin(r, value);
        else if (type === 26) r.missions.replay(r, value);
        else if (type === 10) r.devSetPassive((Object.keys(PASSIVES) as PassiveId[])[Math.floor(value / 10)], value % 10);
        else if (type === 9) r.devSetSkill((Object.keys(SKILLS) as SkillId[])[Math.floor(value / 10)], value % 10);
      }
      if (t === ticks) break;
      // Shrine menus pause the run; replay resumes them the same way the UI did.
      if (r.phase === "paused") r.phase = "play";
      r.step(STEP, log.inputs[t * 3] / 127, log.inputs[t * 3 + 1] / 127, log.inputs[t * 3 + 2] === 1);
    }
    return r;
  }
  sectionOf(x: number, y: number) {
    const sx = Math.max(0, Math.min(SECTIONS - 1, Math.floor(x / SECTION_PX))), sy = Math.max(0, Math.min(SECTIONS - 1, Math.floor(y / SECTION_PX)));
    return sy * SECTIONS + sx;
  }
  isRevealed(x: number, y: number) { return this.revealed[this.sectionOf(x, y)] === 1; }
  private explore() {
    for (const [dx, dy] of [[0, 0], [-VIEW_HX, 0], [VIEW_HX, 0], [0, -VIEW_HY], [0, VIEW_HY]]) {
      const i = this.sectionOf(this.px + dx, this.py + dy);
      if (!this.revealed[i]) { this.revealed[i] = 1; this.score += 100; }
    }
    if (!this.seenDistricts.has(this.district)) {
      this.seenDistricts.add(this.district);
      if (this.time > 1) this.onEvent("district", this.districtName());
    }
  }
}

export type { Objective };
