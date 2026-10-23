export type Species = "cat" | "frog" | "robot" | "bear" | "bunny" | "devil" | "alien" | "bull" | "zombie" | "dragon" | "human" | "dog";
export type Stray = {
  id: string;
  name: string;
  species: Species;
  image: string;
  color: number;
  description: string;
  tokenId?: bigint;
  owned?: boolean;
  nftSpecies?: string; // species trait as written in the NFT metadata
  playable?: boolean; // false when that species has no class yet (cosmetic recognition only)
};
// All twelve collection species. Those mapped to null have no playable character yet.
export const NFT_SPECIES: Record<string, Species | null> = { cat: "cat", bear: "bear", bunny: "bunny", devil: "devil", frog: "frog", robot: "robot", human: "human", dog: "dog", bull: "bull", zombie: "zombie", dragon: "dragon", alien: "alien" };
export const STRAYS: Stray[] = [
  {
    id: "demo-cat",
    name: "The alley cat",
    species: "cat",
    image: "/strays/cat.webp",
    color: 0x9bcaa4,
    description: "Quick feet. Nine lives would be overkill.",
  },
  {
    id: "demo-frog",
    name: "The night crawler",
    species: "frog",
    image: "/strays/frog.webp",
    color: 0xb9ce65,
    description: "A little slower. A lot harder to kill.",
  },
  {
    id: "demo-robot",
    name: "The loose cannon",
    species: "robot",
    image: "/strays/robot.webp",
    color: 0x91b6cb,
    description: "Less subtlety. More firepower.",
  },
];
export type Phase = "lobby" | "playing" | "upgrade" | "paused" | "defeat";
export type UpgradeId =
  | "damage"
  | "rate"
  | "multishot"
  | "speed"
  | "health"
  | "magnet"
  | "nova"
  | "pierce"
  | "orbit"
  | "arc"
  | "regen";
export type Upgrade = {
  id: UpgradeId;
  name: string;
  description: string;
  icon: string;
  tag: string;
};
export const UPGRADES: Upgrade[] = [
  {
    id: "orbit",
    name: "Bodyguards",
    description:
      "Unlock two orbiting drones. Further ranks add a drone and increase their damage.",
    icon: "◌",
    tag: "NEW WEAPON / ORBIT DRONES",
  },
  {
    id: "arc",
    name: "Chain reaction",
    description:
      "Discharge lightning every 3 seconds. Higher ranks add chain targets and damage.",
    icon: "ϟ",
    tag: "NEW WEAPON / ARC COIL",
  },
  {
    id: "regen",
    name: "Catch your breath",
    description: "Recover 0.5 health per second. Healing stops at full health.",
    icon: "✚",
    tag: "HEALTH REGEN +0.5 / SEC",
  },
  {
    id: "damage",
    name: "Heavy metal",
    description: "Every shot hits 30% harder.",
    icon: "✦",
    tag: "Damage +30%",
  },
  {
    id: "rate",
    name: "Loose trigger",
    description: "Fire 20% faster. Keep them moving.",
    icon: "ϟ",
    tag: "Fire rate +20%",
  },
  {
    id: "multishot",
    name: "Split decision",
    description: "Add a projectile to every attack.",
    icon: "⋔",
    tag: "Extra projectile",
  },
  {
    id: "speed",
    name: "Street legs",
    description: "Move 15% faster. Dash recharges sooner.",
    icon: "↗",
    tag: "Speed +15%",
  },
  {
    id: "health",
    name: "Second wind",
    description: "Add 25 max health and recover 40 health.",
    icon: "+",
    tag: "Health +25",
  },
  {
    id: "magnet",
    name: "Sticky fingers",
    description: "Collect scraps from 50% farther away.",
    icon: "◎",
    tag: "Pickup range +50%",
  },
  {
    id: "nova",
    name: "Bad frequency",
    description: "Shockwave hits 40% harder with a wider radius.",
    icon: "◉",
    tag: "Stronger shockwave",
  },
  {
    id: "pierce",
    name: "Back to back",
    description: "Shots pass through one more enemy.",
    icon: "→",
    tag: "Piercing +1",
  },
];
export type Stats = {
  damage: number;
  fireDelay: number;
  projectiles: number;
  speed: number;
  maxHp: number;
  magnet: number;
  nova: number;
  pierce: number;
  dashDelay: number;
  orbit: number;
  arc: number;
  regen: number;
};
export const BOSS_INTERVAL = 120;
export const initialStats = (species: Species): Stats => ({
  damage: species === "robot" ? 31 : 25,
  fireDelay: 0.44,
  projectiles: 1,
  speed: species === "cat" || species === "bunny" ? 8 : 7,
  maxHp: species === "frog" || species === "bear" ? 125 : 100,
  magnet: 2.7,
  nova: 1,
  pierce: 0,
  dashDelay: 1.6,
  orbit: 0,
  arc: 0,
  regen: 0,
});
export function threatAt(seconds: number) {
  const wave = Math.floor(seconds / 30) + 1;
  return {
    wave,
    health: 1.14 ** Math.min(100, wave - 1),
    spawnDelay: Math.max(0.32, 1.65 - Math.log2(wave + 1) * 0.25),
    pack: Math.min(4, 1 + Math.floor(wave / 4)),
    speed: Math.min(1.8, 1 + (wave - 1) * 0.035),
  };
}
export function applyStatUpgrade(stats: Stats, id: UpgradeId) {
  switch (id) {
    case "orbit":
      stats.orbit = Math.min(4, stats.orbit + 1);
      break;
    case "arc":
      stats.arc = Math.min(5, stats.arc + 1);
      break;
    case "regen":
      stats.regen = Math.min(3, stats.regen + 0.5);
      break;
    case "damage":
      stats.damage *= 1.3;
      break;
    case "rate":
      stats.fireDelay = Math.max(0.11, stats.fireDelay / 1.2);
      break;
    case "multishot":
      stats.projectiles = Math.min(7, stats.projectiles + 1);
      break;
    case "speed":
      stats.speed = Math.min(15, stats.speed * 1.15);
      stats.dashDelay = Math.max(0.6, stats.dashDelay * 0.9);
      break;
    case "health":
      stats.maxHp += 25;
      break;
    case "magnet":
      stats.magnet = Math.min(12, stats.magnet * 1.5);
      break;
    case "nova":
      stats.nova *= 1.4;
      break;
    case "pierce":
      stats.pierce = Math.min(5, stats.pierce + 1);
      break;
  }
}
export type Snapshot = {
  phase: Phase;
  hp: number;
  maxHp: number;
  time: number;
  kills: number;
  score: number;
  level: number;
  xp: number;
  needed: number;
  wave: number;
  dash: number;
  nova: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  enemies: number;
  bossHp: number | null;
  bossMaxHp: number;
  wardens: number;
  nextWarden: number;
  physics: string;
};
