import type { Element, EnemyDef, EnemyKind, PassiveId, Rarity, SkillId, Slot, Stat } from "../data/content";
import type { Prop } from "../world/map";
import type { MatId } from "../data/materials";
import type { HourId } from "../data/smallhours";
import type { Fx } from "./skills";
import type { Late } from "./bosses";

export type El = Element | null;

export type Affix = "swift" | "volatile" | "splitter" | "mender";
export type Enemy = {
  id: number;
  /** Elite trait rolled by the street (game/street): swift, volatile, splitter or mender. */
  affix?: Affix;
  /** Heat (rules 2): a second trait from 2x on, and the friend an elite brings along from 1.5x on (it pays like anybody else). */
  affix2?: Affix; friend?: boolean;
  t2?: number;
  def: EnemyDef;
  kind: EnemyKind;
  x: number; y: number;
  vx: number; vy: number; // knockback velocity
  hp: number; max: number;
  r: number;
  elite: boolean;
  shield: { el: Element; hp: number; max: number } | null;
  flash: number;
  slow: number; slowT: number;
  burn: number; burnT: number;
  poison: number; poisonT: number;
  freeze: number;
  stun: number;
  state: number; // AI phase
  t: number; // phase timer
  cd: number; // attack cooldown
  dx: number; dy: number; // locked attack direction
  face: number;
  anim: number;
  tell: boolean;
  dead: boolean;
  buff: number; // hype aura timer
  spawn: number; // spawn-in timer
  life: number; // seconds alive
  objective?: Objective;
  // inv: seconds of invulnerability (phase change); z: jump height in px; queue: this phase's attack order.
  boss?: { phase: number; pattern: number; inv?: number; z?: number; queue?: number[]; held?: boolean; last?: number[]; v?: number; waves?: number; air?: number; tx?: number; ty?: number;
    mk?: number; ma?: number; mt?: number; mspd?: number; mdmg?: number; mhit?: boolean; late?: Late;
    /** rules 4: the place in the row (0 the first); dazed until; stars over the head until; whose colour the last of a pair wears; what a mechanic keeps for itself (game/mechanics) */
    place?: number; dazed?: number; stars?: number; wears?: EnemyKind; own?: Record<string, number> }; // late: what it brings from wave 20 on (game/late)
  tick: number; // DOT tick accumulator
  tier: number; // boss cycle or split generation
  loot: number; // XP stolen by bandits
  ax?: number; ay?: number; // where a dweller's move starts: the head of the ghost car's line
  numAcc: number; numT: number; numCrit: boolean; // aggregated damage numbers
  pay?: number; // rules 5: leaves as much as this many of its kind (game/crowd)
  soul?: number; // time a Grave Shift soul last touched it; dying soon after raises a ghost
  mark?: number; // time an Alley Shade knife marked it; marked enemies take more damage
  // The Tower (game/tower): its line in the room's roster, one of those who must fall together, and beaten before (pays nothing more).
  entry?: number; twin?: boolean; paid?: boolean;
  lead?: number; // a sheep: who stands in front (game/newfoes), -1 at the front
};

export type Shot = {
  kind: "bolt" | "shard" | "rocket" | "frisbee" | "bottle" | "bomb" | "snow" | "spit" | "net" | "bullet" | "coin" | "shell" | "bomblet" | "feather" | "dart" | "sniper" | "missile" | "orb" | "duck" | "bigduck" | "seed" | "wave" | "grav" | "soul" | "knife" | "ball" | "dog" | "pie" | "wheel" | "pigeon" | "poop" | "glitter" | "junk";
  x: number; y: number; vx: number; vy: number;
  r: number;
  damage: number;
  el: El;
  life: number;
  pierce: number;
  hit: Set<number>;
  hostile: boolean;
  t: number;
  // lobbed projectiles travel to a target point
  sx?: number; sy?: number; tx?: number; ty?: number; flight?: number;
  wmode?: "straight" | "curve" | "boomerang" | "bounce"; turn?: number; // boss wheel paths
  target?: Enemy | null;
  bounce?: number;
  returning?: boolean;
  evo?: boolean;
  ricochet?: number; // hops left to the next nearest enemy after a hit
  boom?: { r: number; el: El; fx?: Fx }; // explodes on the first hit, on a wall or at the end of its flight
  flare?: string; // glow and trail colour
  lv?: number; // the firing skill's level, for looks that grow with it
  src?: string; // who fired it: skill id, "ult" or enemy kind (damage meter, end screen)
  former?: boolean; // fired by a former self in the Tower: drawn fainter
  // "junk" shots (character junk skills): drawn from gfx/fun ART by name; behaviour comes from the hooks below.
  art?: string; spin?: number; drop?: boolean; scale?: number;
  inert?: boolean; // never touches enemies by itself (props, mines that check on their own)
  ghost?: boolean; // flies through walls
  tick?: (s: Shot, dt: number) => void;
  land?: (s: Shot) => void; // lobbed/dropped: called on landing instead of the usual landing
  onHit?: (e: Enemy, s: Shot) => void; // replaces the usual hit; pierce and ricochet still apply
};

export type Zone = {
  kind: "fire" | "acid" | "cloud" | "frost" | "lava" | "cage" | "well" | "hands" | "smoke" | "cream" | "glitter" | "honey" | "foam" | "crop";
  x: number; y: number; r: number;
  dps: number;
  el: El;
  t: number; life: number;
  tick: number;
  hostile: boolean;
  evo?: boolean;
  lv?: number; // skill level that made it; flames grow with it
  pull?: number; // gravity wells: pull speed toward the centre
  caught?: number; // gravity wells: most enemies held at once
  mate?: Zone; // twin wells share a damaging tether
  nova?: boolean; // ascended wells end in a supernova
  bare?: boolean; // drawn by something else (pigeon splats): no puffs of its own
  src?: string;
};

export type Ring = { x: number; y: number; r: number; max: number; speed: number; damage: number; el: El; color: string; hit: Set<number>; knock: number; width: number; hostile?: boolean; stun?: number; poison?: boolean; slow?: number; smash?: boolean; big?: boolean; bossScale?: number; src?: string };

export type Telegraph = { x: number; y: number; r: number; t: number; max: number; color: string; line?: { dx: number; dy: number; len: number; w: number }; drop?: "meteor" | "duck"; look?: "tooth" | "room" | "free" | "wheel"; onDone?: () => void; src?: string; own?: number }; // own: the enemy whose move this marks; it goes when that enemy does

export type Pickup = {
  kind: "xp" | "heal" | "magnet" | "bomb" | "caps" | "key" | "chest" | "jackpot" | "relic" | "mat";
  mat?: MatId;
  x: number; y: number; vx: number; vy: number;
  v: number;
  age: number;
  pulled: boolean;
  pullT?: number;
  rarity?: Rarity;
};

export type Particle = {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number;
  color: string;
  size: number;
  kind: "spark" | "puff" | "ring" | "text" | "ember" | "shard" | "smoke" | "flash" | "coin" | "glow" | "slash" | "boom" | "cut" | "star" | "corpse" | "fang" | "fx"; // fx: a gfx/fxbook flipbook named by text, ramp in el
  angle?: number;
  arc?: number;
  el?: string;
  text?: string;
  grav?: number;
  big?: boolean;
};

export type Beam = { pts: { x: number; y: number }[]; life: number; max: number; color: string; width: number; jag?: number; rainbow?: boolean; cable?: boolean; style?: "laser" | "water" | "tongue" };

// An owned item instance. `id` is the instance uid (server-issued later); `defId` points to the shared definition.
export type ItemState = "stash" | "equipped" | "runbag";
export type Item = {
  id: string;
  defId: string;
  defVersion: number;
  origin: { mode: "nightshift"; seed: number; wave: number } | { mode: "shop"; day: string } | { mode: "workshop"; day: string } | null;
  state: ItemState;
  slot: Slot;
  name: string;
  rarity: Rarity;
  level: number;
  element: Element | null;
  stats: { stat: Stat; value: number }[];
  found: number;
  upgrade?: number; // workshop level 0..5
  base?: { stat: Stat; value: number }[]; // stats before any upgrade
  works?: import("../data/works").WorksId; // what Kiln has set into it (data/works)
};

export type OwnedSkill = { id: SkillId; level: number; cd: number; evo: boolean; t: number; data: number[]; fused?: boolean };

export type Objective = {
  kind: "hideout" | "shrine" | "radio" | "mortar" | "deed";
  x: number; y: number;
  done: boolean;
  label: string;
  buff?: "damage" | "hp" | "speed";
  enemies?: Enemy[];
  guardT?: number;
  used?: boolean;
  deed?: import("./deeds").Deed; // work that is not a fight (rules 4)
};

export type Choice =
  | { type: "skill"; id: SkillId; level: number; evo: boolean; fuse?: boolean }
  | { type: "passive"; id: PassiveId; level: number }
  | { type: "heal" }
  | { type: "caps" }
  | { type: "boost"; stat: BoostStat }
  | { type: "hour"; id: HourId; level: number } // the cards of the small hours (data/smallhours)
  | { type: "grow"; id: string }; // one of the two ways an ability can grow (data/abilities)
// Basic upgrades every Stray shares; they fill level-ups once skills and passives run out.
export type BoostStat = "damage" | "hp" | "speed" | "area" | "haste";

// Contract between the hub and a run (used from M3; defined now so the data shape is stable).
export type ExpeditionTicket = { characterId: string; classId: string; loadout: string[]; mode: "standard" | "nightmare" | "weekly" | "endless"; seed: number; contentVersion: string };

export type Breakable = Prop & { broken?: boolean };
// A raised ghost fighting for the player (Grave Shift). Uses the look of the enemy it was.
export type Ally = { id: number; kind: EnemyKind; x: number; y: number; r: number; life: number; max: number; cd: number; dmg: number; boom: boolean; target: Enemy | null; retarget: number; face: number; t: number; pet?: boolean; src?: string; charm?: boolean; art?: string; el?: El };
