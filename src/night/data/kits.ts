import { PASSIVES, type ClassId, type PassiveId, type SkillId } from "./content";

// Character kits (owner 26.10.: "everything except the basic level-ups is per character").
// Shields only break to their element, so every kit reaches all four: two skills in its home element
// (together they fuse) and one in each other element. On top come the signature and the species-exclusive
// find. Passives: the basics below are shared by everyone; the four special ones are the character's own.
// Each element skill and each special passive belongs to four to seven kits, so no two kits are alike.
export type Kit = { skills: SkillId[]; passives: PassiveId[]; fusion: SkillId };

export const BASIC_PASSIVES: PassiveId[] = ["power", "haste", "reach", "nine", "sneakers", "magnet", "armor", "regen"];

export const KITS: Record<ClassId, Kit> = {
  cat: { fusion: "thunderdome", skills: ["livewire", "drones", "fireworks", "shards", "frisbee"], passives: ["sharpeye", "multi", "firststrike", "luck"] },
  robot: { fusion: "thunderdome", skills: ["livewire", "drones", "molotov", "snowglobe", "sewerbomb"], passives: ["multi", "greed", "duration", "sharpeye"] },
  alien: { fusion: "thunderdome", skills: ["livewire", "drones", "fireworks", "snowglobe", "frisbee"], passives: ["frostbite", "sharpeye", "bounty", "firststrike"] },
  bunny: { fusion: "blizzard", skills: ["shards", "snowglobe", "molotov", "neonbeam", "sewerbomb"], passives: ["greed", "bounty", "multi", "luck"] },
  bear: { fusion: "blizzard", skills: ["shards", "snowglobe", "hottrail", "livewire", "spraycan"], passives: ["overkill", "momentum", "laststand", "firststrike"] },
  human: { fusion: "blizzard", skills: ["shards", "snowglobe", "molotov", "neonbeam", "frisbee"], passives: ["sharpeye", "firststrike", "overkill", "luck"] },
  frog: { fusion: "biohazard", skills: ["spraycan", "sewerbomb", "hottrail", "coldshoulder", "neonbeam"], passives: ["duration", "frostbite", "thorns", "momentum"] },
  zombie: { fusion: "biohazard", skills: ["spraycan", "sewerbomb", "molotov", "coldshoulder", "drones"], passives: ["duration", "frostbite", "thorns", "laststand"] },
  dog: { fusion: "biohazard", skills: ["spraycan", "sewerbomb", "hottrail", "coldshoulder", "drones"], passives: ["thorns", "bounty", "momentum", "luck"] },
  devil: { fusion: "burningman", skills: ["molotov", "hottrail", "coldshoulder", "livewire", "sewerbomb"], passives: ["duration", "overkill", "laststand", "greed"] },
  dragon: { fusion: "burningman", skills: ["molotov", "hottrail", "shards", "livewire", "frisbee"], passives: ["frostbite", "greed", "multi", "bounty"] },
  bull: { fusion: "burningman", skills: ["molotov", "hottrail", "snowglobe", "neonbeam", "spraycan"], passives: ["thorns", "laststand", "momentum", "overkill"] },
};

// Whether a character may be offered this skill or passive on level-up.
export const kitHasSkill = (c: ClassId, id: SkillId) => KITS[c].skills.includes(id);
export const kitHasPassive = (c: ClassId, id: PassiveId) => PASSIVES[id].only ? PASSIVES[id].only === c : BASIC_PASSIVES.includes(id) || KITS[c].passives.includes(id);
