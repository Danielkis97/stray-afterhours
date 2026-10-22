import type { Species } from "../../model";

export type Element = "fire" | "frost" | "volt" | "toxic";
export const ELEMENTS: Element[] = ["fire", "frost", "volt", "toxic"];
export const ELEMENT_COLOR: Record<Element | "none", string> = { fire: "#ff7a3a", frost: "#7ad8ff", volt: "#c39bff", toxic: "#8cf05a", none: "#f2e6c8" };
export const ELEMENT_NAME: Record<Element, string> = { fire: "FIRE", frost: "FROST", volt: "VOLT", toxic: "TOXIC" };

// ---------------------------------------------------------------- skills
export type SkillId =
  | "snapshot" | "molotov" | "fireworks" | "hottrail" | "shards" | "coldshoulder" | "snowglobe"
  | "livewire" | "neonbeam" | "drones" | "spraycan" | "sewerbomb" | "frisbee";
export type SkillDef = {
  id: SkillId;
  name: string;
  element: Element | null;
  cooldown: number;
  damage: number;
  icon: number;
  describe: (level: number) => string;
  evo: { name: string; text: string };
};
const lv = (n: number, base: number, step: number) => Math.round(base + step * (n - 1));
export const SKILLS: Record<SkillId, SkillDef> = {
  snapshot: { id: "snapshot", name: "Snapshot", element: null, cooldown: 0.62, damage: 12, icon: 0,
    describe: (n) => `Fire ${1 + Math.floor((n - 1) / 2)} flash bolt${n > 2 ? "s" : ""} at the nearest enemy for ${lv(n, 12, 4)} damage.`,
    evo: { name: "Paparazzi", text: "Bolts fire in a five-way burst and pierce everything." } },
  molotov: { id: "molotov", name: "Molotov", element: "fire", cooldown: 3.2, damage: 9, icon: 1,
    describe: (n) => `Lob ${1 + Math.floor(n / 3)} bottle${n >= 3 ? "s" : ""} that leave burning puddles for ${lv(n, 9, 3)} damage per tick.`,
    evo: { name: "Inferno Party", text: "Puddles grow, merge and set everything inside ablaze." } },
  fireworks: { id: "fireworks", name: "Fireworks", element: "fire", cooldown: 2.4, damage: 22, icon: 2,
    describe: (n) => `Launch ${1 + Math.floor(n / 2)} homing rocket${n >= 2 ? "s" : ""} that burst for ${lv(n, 22, 7)} area damage.`,
    evo: { name: "Grand Finale", text: "Every rocket scatters a ring of crackling bomblets." } },
  hottrail: { id: "hottrail", name: "Hot Trail", element: "fire", cooldown: 0.12, damage: 6, icon: 3,
    describe: (n) => `Your steps leave fire for ${lv(n, 6, 2)} damage per tick. Lasts ${(1.4 + n * 0.25).toFixed(1)}s.`,
    evo: { name: "Phoenix Run", text: "Dashing releases a fire wave and the trail heals you." } },
  shards: { id: "shards", name: "Ice Shards", element: "frost", cooldown: 1.3, damage: 11, icon: 4,
    describe: (n) => `Fan ${2 + n} shards at the nearest enemy for ${lv(n, 11, 3)} damage. Hits chill.`,
    evo: { name: "Blizzard Fan", text: "Shards fire in every direction and shatter frozen enemies." } },
  coldshoulder: { id: "coldshoulder", name: "Cold Shoulder", element: "frost", cooldown: 1.0, damage: 7, icon: 5,
    describe: (n) => `A frost aura slows nearby enemies by ${20 + n * 5}% and deals ${lv(n, 7, 3)} damage per second.`,
    evo: { name: "Absolute Zero", text: "The aura freezes enemies solid every few seconds." } },
  snowglobe: { id: "snowglobe", name: "Snowglobe", element: "frost", cooldown: 0, damage: 10, icon: 6,
    describe: (n) => `${1 + Math.ceil(n / 2)} snowballs orbit you for ${lv(n, 10, 3)} damage and chill.`,
    evo: { name: "Hailstorm", text: "Orbit widens, doubles and drops hail on struck enemies." } },
  livewire: { id: "livewire", name: "Live Wire", element: "volt", cooldown: 1.8, damage: 14, icon: 7,
    describe: (n) => `Lightning jumps between ${2 + n} enemies for ${lv(n, 14, 4)} damage.`,
    evo: { name: "Storm Cell", text: "Each bounce can split into a second chain." } },
  neonbeam: { id: "neonbeam", name: "Neon Beam", element: "volt", cooldown: 3.4, damage: 8, icon: 8,
    describe: (n) => `Sweep a neon beam for ${(0.8 + n * 0.15).toFixed(1)}s, ${lv(n, 8, 3)} damage per tick.`,
    evo: { name: "Laser Show", text: "Three beams sweep in a rotating star." } },
  drones: { id: "drones", name: "Tesla Drones", element: "volt", cooldown: 0.9, damage: 9, icon: 9,
    describe: (n) => `${1 + Math.ceil(n / 2)} drones zap enemies near them for ${lv(n, 9, 3)} damage.`,
    evo: { name: "Swarm", text: "Drones multiply and link with arcs of electricity." } },
  spraycan: { id: "spraycan", name: "Spray Can", element: "toxic", cooldown: 0.5, damage: 5, icon: 10,
    describe: (n) => `Spray a toxic cloud ahead for ${lv(n, 5, 2)} damage per tick. Poisons.`,
    evo: { name: "Masterpiece", text: "Spray in a full circle; poisoned enemies spread clouds on death." } },
  sewerbomb: { id: "sewerbomb", name: "Sewer Bomb", element: "toxic", cooldown: 2.8, damage: 26, icon: 11,
    describe: (n) => `Lob ${1 + Math.floor(n / 3)} bomb${n >= 3 ? "s" : ""} for ${lv(n, 26, 8)} damage that leave acid.`,
    evo: { name: "Toxic Rain", text: "Bombs rain down around you constantly." } },
  frisbee: { id: "frisbee", name: "Acid Frisbee", element: "toxic", cooldown: 2.0, damage: 15, icon: 12,
    describe: (n) => `Throw ${1 + Math.floor(n / 2)} returning frisbee${n >= 2 ? "s" : ""} that pierce for ${lv(n, 15, 4)} damage.`,
    evo: { name: "Frisbee Golf", text: "Frisbees ricochet between enemies and never stop." } },
};

// ---------------------------------------------------------------- passives
export type PassiveId = "power" | "haste" | "reach" | "nine" | "sneakers" | "magnet" | "luck" | "armor" | "regen" | "multi" | "duration" | "greed";
export type PassiveDef = { id: PassiveId; name: string; max: number; icon: number; describe: (n: number) => string };
export const PASSIVES: Record<PassiveId, PassiveDef> = {
  power: { id: "power", name: "Heavy Hitter", max: 5, icon: 20, describe: () => "+10% damage." },
  haste: { id: "haste", name: "Quick Hands", max: 5, icon: 21, describe: () => "Skills recharge 8% faster." },
  reach: { id: "reach", name: "Big Energy", max: 5, icon: 22, describe: () => "+10% area of effect." },
  nine: { id: "nine", name: "Nine Lives", max: 5, icon: 23, describe: () => "+20 max health and heal 20." },
  sneakers: { id: "sneakers", name: "Fresh Kicks", max: 5, icon: 24, describe: () => "+8% movement speed." },
  magnet: { id: "magnet", name: "Sticky Fingers", max: 5, icon: 25, describe: () => "+30% pickup range." },
  luck: { id: "luck", name: "Lucky Paw", max: 5, icon: 26, describe: () => "+10% luck: crits, drops and rarer chests." },
  armor: { id: "armor", name: "Thick Skin", max: 5, icon: 27, describe: () => "Take 1 less damage from every hit." },
  regen: { id: "regen", name: "Catnap", max: 5, icon: 28, describe: () => "Recover 0.4 health per second." },
  multi: { id: "multi", name: "Double Take", max: 3, icon: 29, describe: () => "+1 projectile for every skill that fires them." },
  duration: { id: "duration", name: "Slow Burn", max: 5, icon: 30, describe: () => "Effects last 12% longer." },
  greed: { id: "greed", name: "Pockets", max: 5, icon: 31, describe: () => "+12% XP and caps." },
};

// ---------------------------------------------------------------- classes
export type ClassDef = { species: Species; title: string; start: SkillId; perk: string; drawback: string; hp: number; speed: number; mods: Partial<Record<string, number>> };
export const CLASSES: Record<Species, ClassDef> = {
  cat: { species: "cat", title: "Alley Cat", start: "livewire", hp: 85, speed: 1.12, perk: "+12% speed, +10% crit chance", drawback: "-15 max health", mods: { crit: 0.1 } },
  bear: { species: "bear", title: "Ronin", start: "molotov", hp: 140, speed: 0.92, perk: "+40 max health, 2 armor, heavier knockback", drawback: "-8% speed", mods: { armor: 2, knock: 0.5 } },
  bunny: { species: "bunny", title: "The Don", start: "snowglobe", hp: 100, speed: 1.05, perk: "Dash recharges 35% faster, frost skills +1 projectile", drawback: "-8% damage", mods: { dashCd: -0.35, damage: -0.08 } },
  devil: { species: "devil", title: "Smoker", start: "fireworks", hp: 80, speed: 1, perk: "Burning enemies heal you, fire +15% damage", drawback: "-20 max health", mods: { burnHeal: 1, fire: 0.15 } },
  frog: { species: "frog", title: "Mic Drop", start: "sewerbomb", hp: 110, speed: 0.95, perk: "+20% area, poison lasts 50% longer", drawback: "-5% speed", mods: { area: 0.2, poison: 0.5 } },
  robot: { species: "robot", title: "Clown Bot", start: "drones", hp: 100, speed: 1, perk: "+20% XP, level cap 55", drawback: "Cannot regenerate health", mods: { xp: 0.2, noRegen: 1 } },
};

// ---------------------------------------------------------------- enemies
export type EnemyKind = "rat" | "pigeon" | "hound" | "slinger" | "hypeman" | "bruiser" | "catcher" | "drone" | "skunk" | "goldrat"
  | "ratking" | "dogcatcher" | "fatcat" | "lookout" | "mortar" | "radio" | "stash";
export type EnemyDef = { kind: EnemyKind; name: string; hp: number; speed: number; damage: number; radius: number; xp: number; flying?: boolean; boss?: boolean; structure?: boolean; mass: number };
export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  rat: { kind: "rat", name: "Sewer Rat", hp: 14, speed: 46, damage: 6, radius: 6, xp: 1, mass: 1 },
  pigeon: { kind: "pigeon", name: "Pigeon", hp: 9, speed: 62, damage: 4, radius: 5, xp: 1, flying: true, mass: 0.6 },
  hound: { kind: "hound", name: "Alley Hound", hp: 34, speed: 50, damage: 11, radius: 8, xp: 3, mass: 2 },
  slinger: { kind: "slinger", name: "Gutter Slinger", hp: 30, speed: 36, damage: 10, radius: 7, xp: 3, mass: 1.5 },
  hypeman: { kind: "hypeman", name: "Hype Man", hp: 60, speed: 32, damage: 6, radius: 8, xp: 6, mass: 2 },
  bruiser: { kind: "bruiser", name: "Bin Bruiser", hp: 140, speed: 30, damage: 18, radius: 11, xp: 10, mass: 6 },
  catcher: { kind: "catcher", name: "Dog Catcher", hp: 90, speed: 34, damage: 12, radius: 9, xp: 8, mass: 4 },
  drone: { kind: "drone", name: "Control Drone", hp: 40, speed: 44, damage: 8, radius: 7, xp: 4, flying: true, mass: 1 },
  skunk: { kind: "skunk", name: "Stink Bomb", hp: 22, speed: 58, damage: 24, radius: 7, xp: 2, mass: 1 },
  goldrat: { kind: "goldrat", name: "Golden Rat", hp: 220, speed: 74, damage: 0, radius: 7, xp: 30, mass: 2 },
  ratking: { kind: "ratking", name: "Big Cheese, Rat King", hp: 2600, speed: 34, damage: 22, radius: 22, xp: 120, boss: true, mass: 40 },
  dogcatcher: { kind: "dogcatcher", name: "The Dogcatcher", hp: 6200, speed: 38, damage: 28, radius: 20, xp: 220, boss: true, mass: 40 },
  fatcat: { kind: "fatcat", name: "Chairman Fatcat", hp: 16000, speed: 30, damage: 32, radius: 26, xp: 400, boss: true, mass: 60 },
  lookout: { kind: "lookout", name: "Lookout Tower", hp: 420, speed: 0, damage: 10, radius: 12, xp: 15, structure: true, mass: 999 },
  mortar: { kind: "mortar", name: "Mortar Rig", hp: 520, speed: 0, damage: 20, radius: 12, xp: 15, structure: true, mass: 999 },
  radio: { kind: "radio", name: "Pirate Radio", hp: 900, speed: 0, damage: 0, radius: 12, xp: 30, structure: true, mass: 999 },
  stash: { kind: "stash", name: "Gang Stash", hp: 700, speed: 0, damage: 0, radius: 14, xp: 25, structure: true, mass: 999 },
};

// ---------------------------------------------------------------- waves
export type WaveDef = { pool: [EnemyKind, number][]; rate: number; cap: number; boss?: EnemyKind; elite: number };
export const WAVE_SECONDS = 60;
export const WAVES: WaveDef[] = [
  { pool: [["rat", 1]], rate: 1.6, cap: 40, elite: 0 },
  { pool: [["rat", 3], ["pigeon", 2]], rate: 2.4, cap: 60, elite: 0 },
  { pool: [["rat", 3], ["pigeon", 1], ["hound", 1]], rate: 3, cap: 80, elite: 0.01 },
  { pool: [["rat", 3], ["hound", 1], ["slinger", 1], ["skunk", 1]], rate: 3.6, cap: 100, elite: 0.02 },
  { pool: [["rat", 4], ["pigeon", 2], ["slinger", 1]], rate: 3.6, cap: 100, boss: "ratking", elite: 0.02 },
  { pool: [["rat", 3], ["hound", 2], ["hypeman", 0.5], ["skunk", 1]], rate: 4.4, cap: 130, elite: 0.03 },
  { pool: [["rat", 3], ["pigeon", 2], ["bruiser", 0.6], ["slinger", 1.2]], rate: 5, cap: 150, elite: 0.03 },
  { pool: [["hound", 2], ["catcher", 0.6], ["drone", 1], ["rat", 3]], rate: 5.4, cap: 170, elite: 0.04 },
  { pool: [["rat", 3], ["bruiser", 1], ["hypeman", 0.7], ["skunk", 1.5], ["drone", 1]], rate: 6, cap: 190, elite: 0.04 },
  { pool: [["rat", 4], ["hound", 2], ["catcher", 0.8]], rate: 5.5, cap: 180, boss: "dogcatcher", elite: 0.05 },
  { pool: [["pigeon", 3], ["drone", 2], ["slinger", 2], ["hound", 1]], rate: 6.8, cap: 220, elite: 0.05 },
  { pool: [["rat", 4], ["bruiser", 1.4], ["catcher", 1], ["hypeman", 1]], rate: 7.2, cap: 240, elite: 0.06 },
  { pool: [["hound", 3], ["skunk", 2], ["drone", 2], ["slinger", 2]], rate: 7.8, cap: 260, elite: 0.06 },
  { pool: [["rat", 5], ["bruiser", 2], ["catcher", 1.5], ["hypeman", 1], ["pigeon", 3]], rate: 8.5, cap: 280, elite: 0.07 },
  { pool: [["rat", 5], ["hound", 3], ["bruiser", 2], ["drone", 2], ["skunk", 2], ["catcher", 1.5]], rate: 9.5, cap: 300, elite: 0.08 },
];

// ---------------------------------------------------------------- gear
export type Slot = "hat" | "shades" | "jacket" | "kicks" | "charm" | "gadget";
export const SLOTS: Slot[] = ["hat", "shades", "jacket", "kicks", "charm", "gadget"];
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export const RARITIES: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];
export const RARITY_COLOR: Record<Rarity, string> = { common: "#c8c4b8", uncommon: "#7ee08a", rare: "#6ab4ff", epic: "#c38cff", legendary: "#ffb84a" };
export type Stat = "damage" | "haste" | "area" | "maxhp" | "speed" | "pickup" | "luck" | "armor" | "regen" | "crit" | "xp" | "elemental";
export const STAT_LABEL: Record<Stat, string> = { damage: "Damage", haste: "Cooldown", area: "Area", maxhp: "Max health", speed: "Speed", pickup: "Pickup", luck: "Luck", armor: "Armor", regen: "Regen", crit: "Crit", xp: "XP", elemental: "Element damage" };
export const SLOT_STATS: Record<Slot, Stat[]> = {
  hat: ["maxhp", "armor", "xp", "luck"],
  shades: ["crit", "damage", "luck", "elemental"],
  jacket: ["maxhp", "armor", "regen", "area"],
  kicks: ["speed", "pickup", "haste", "regen"],
  charm: ["luck", "xp", "elemental", "crit"],
  gadget: ["haste", "area", "damage", "elemental"],
};
export const SLOT_NAMES: Record<Slot, string[]> = {
  hat: ["Snapback", "Beanie", "Bucket Hat", "Trucker Cap", "Bandana", "Crown"],
  shades: ["Aviators", "Round Specs", "Visor", "Night Goggles", "Cat Eyes", "Monocle"],
  jacket: ["Hoodie", "Bomber", "Tux Jacket", "Raincoat", "Varsity", "Puffer"],
  kicks: ["High-tops", "Slides", "Runners", "Boots", "Skate Shoes", "Platforms"],
  charm: ["Lucky Coin", "Rubber Duck", "Fish Bone", "Dice", "Bell Collar", "Four Leaf"],
  gadget: ["Walkman", "Polaroid", "Pager", "Lighter", "Spray Nozzle", "Pocket Radio"],
};
