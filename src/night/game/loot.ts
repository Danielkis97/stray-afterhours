import type { PalSave } from "../data/pals";
import type { RivalSave } from "../data/rivals";
import { CRED_CAPS, TIERS, credFor, credLevel, credOf, type TalentId } from "../data/mastery";
import { Rng } from "../core/rng";
import { kept } from "../core/store";
import type { OrdersRecord } from "../data/orders";
import type { Feats } from "../data/achievements";
import { ELEMENTS, RARITIES, SLOTS, SLOT_NAMES, SLOT_STATS, type Rarity, type Slot, type Stat } from "../data/content";
import type { Item } from "./types";
import { ITEM_DEF_VERSION, defIdFor, guessDefId } from "../data/items";
import type { Species } from "../../model";
import type { Appearance } from "../gfx/avatar";
import type { TownState } from "./town";
import type { Mats } from "../data/materials";

// A player-made avatar. Appearance only; the combat class is chosen per run.
export type Character = { id: string; name: string; appearance: Appearance; created: number };

// Per-point value of each stat at item level 1, common rarity.
const STAT_BASE: Record<Stat, number> = { damage: 0.04, haste: 0.03, area: 0.04, maxhp: 8, speed: 0.025, pickup: 0.08, luck: 0.04, armor: 0.5, regen: 0.12, crit: 0.02, xp: 0.04, elemental: 0.06 };
const RARITY_MULT: Record<Rarity, number> = { common: 1, uncommon: 1.45, rare: 2.1, epic: 2.9, legendary: 4 };
const RARITY_LINES: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 2, epic: 3, legendary: 3 };
const PREFIX: Record<Rarity, string[]> = {
  common: ["Worn", "Thrifted", "Plain", "Street"],
  uncommon: ["Fresh", "Clean", "Lucky", "Tagged"],
  rare: ["Limited", "Signed", "Neon", "Vintage"],
  epic: ["Grail", "Prototype", "Midnight", "Bootleg"],
  legendary: ["Mythic", "One-of-one", "Crowned", "Afterhours"],
};

export function rollRarity(rng: Rng, luck: number, floor: Rarity = "common"): Rarity {
  const w: [Rarity, number][] = [["common", 60], ["uncommon", 26 + luck * 20], ["rare", 10 + luck * 14], ["epic", 3 + luck * 6], ["legendary", 0.6 + luck * 2]];
  const min = RARITIES.indexOf(floor);
  return rng.weighted(w.filter(([r]) => RARITIES.indexOf(r) >= min));
}

export function rollItem(rng: Rng, level: number, rarity: Rarity, slot?: Slot, origin: Item["origin"] = null): Item {
  const s = slot ?? rng.pick(SLOTS);
  const pool = rng.shuffle([...SLOT_STATS[s]]);
  const lines = RARITY_LINES[rarity];
  const element = rarity !== "common" && rng.chance(0.4) ? rng.pick(ELEMENTS) : null;
  const scale = RARITY_MULT[rarity] * (1 + level * 0.06);
  const stats = pool.slice(0, lines).map((stat) => {
    const raw = STAT_BASE[stat] * scale * rng.range(0.8, 1.2);
    const value = stat === "maxhp" ? Math.round(raw) : stat === "armor" ? Math.max(1, Math.round(raw)) : Math.round(raw * 1000) / 1000;
    return { stat, value };
  });
  if (element && !stats.some((x) => x.stat === "elemental")) stats.push(elementLine(rarity, level));
  const base = rng.pick(SLOT_NAMES[s]);
  return {
    id: `${Date.now().toString(36)}-${rng.int(1e9).toString(36)}`,
    defId: defIdFor(s, base), defVersion: ITEM_DEF_VERSION, origin, state: "runbag",
    slot: s,
    name: `${rng.pick(PREFIX[rarity])} ${base}`,
    rarity, level, element, stats, found: Date.now(),
  };
}

/** The line every piece with an element has at least. */
export const elementLine = (rarity: Rarity, level: number) => ({ stat: "elemental" as Stat, value: Math.round(STAT_BASE.elemental * (RARITY_MULT[rarity] * (1 + level * 0.06)) * 1000) / 1000 });
export function itemPower(i: Item) {
  return RARITY_MULT[i.rarity] * 10 + i.level + i.stats.length * 3;
}
/** The same with the work of the Workshop in it: every step of an upgrade makes a piece 15 % stronger, so it counts as much. */
export function wornPower(i: Item) {
  return (RARITY_MULT[i.rarity] * 10 + i.level) * (1 + 0.15 * (i.upgrade ?? 0)) + i.stats.length * 3;
}

export function formatStat(stat: Stat, value: number) {
  if (stat === "maxhp") return `+${value}`;
  if (stat === "armor") return `+${value}`;
  if (stat === "regen") return `+${value.toFixed(2)}/s`;
  if (stat === "haste") return `-${Math.round(value * 100)}%`;
  return `+${Math.round(value * 100)}%`;
}

// ---------------------------------------------------------------- profile
export type Profile = {
  version: 3;
  rivals?: RivalSave; // duels with the other Strays (data/rivals)
  nemesis?: import("./grudge").Grudge; // who beat you and comes back for more (game/grudge)
  world?: import("../world/places").WorldSave; // stamps, toys and boards of the open world; cosmetic only
  pals?: PalSave; // the Lost Ones: nights together and who comes along (data/pals)
  accountId: string; // local profile id; not an authenticated account
  stash: Item[];
  equipped: Partial<Record<Slot, string>>;
  caps: number;
  best: number;
  runs: number;
  wins: number;
  days: Record<string, number>;
  bestWave: number;
  unlocked: Species[];
  bosses: string[];
  kills: number;
  characters: Character[];
  activeCharacter: string | null;
  unseen: number; // items secured since the locker was last opened
  town?: TownState; // today's merchant purchases and contracts
  materials?: Mats; // crafting materials in the bank
  perClass?: Partial<Record<Species, ClassRecord>>; // records per playable Stray, for the unlock chain
  feats?: Feats; // achievements and the lifetime counters behind them (data/achievements)
  orders?: OrdersRecord; // this week's Night Orders best (data/orders)
  tonight?: import("../data/oddnights").DayRecord; // the best of Tonight's Order, and how many nights one went out for it
  odd?: Partial<Record<import("../data/oddnights").LawId, import("../data/oddnights").OddRecord>>; // the eight odd nights
  history?: RunEntry[]; // the last 20 runs, newest first
  bell?: import("../data/bell").BellSave; // strokes hung, endings seen, what is packed (data/bell)
  first?: { opening?: boolean; molt?: boolean; /** this save sees the town open step by step (game/shutters) */ steps?: boolean; told?: number }; // what a new save has been shown once (ui/opening, ui/goal)
  quests?: import("./questbook").QuestSave; // the stories of the town, errands and keepsakes (data/quests); cosmetic only
};
// runs, kills and bestEvos feed the skill codex (data/codex); older saves simply lack them.
// One finished run in the history list (trophy wall).
export type RunEntry = { at: number; cls: string; wave: number; score: number; kills: number; time: number; how: "extracted" | "won" | "died" | "abandoned"; by?: string; orders?: boolean; law?: string; depths?: boolean; tower?: number };
export type ClassRecord = { /** most keepers beaten in one night */ row?: number; dawns?: number; dawnHeat?: number; bottoms?: number; bestWave: number; best: number; bosses: string[]; runs?: number; kills?: number; bestEvos?: number; cred?: number; talents?: TalentId[] };
export const classRecord = (p: Profile, s: Species): ClassRecord => p.perClass?.[s] ?? { bestWave: 0, best: 0, bosses: [] };
/** This Waker saw the sun come up over the city: how often, and at which heat at best. */
export function recordDawn(p: Profile, s: Species, heat: number) { const r = classRecord(p, s); p.perClass = { ...p.perClass, [s]: { ...r, dawns: (r.dawns ?? 0) + 1, dawnHeat: Math.max(r.dawnHeat ?? 0, heat) } }; }
/** This Waker stood at the bottom of the Depths. */
export function recordBottom(p: Profile, s: Species) { const r = classRecord(p, s); p.perClass = { ...p.perClass, [s]: { ...r, bottoms: (r.bottoms ?? 0) + 1 } }; }
export const dawnsOf = (p: Profile) => Object.values(p.perClass ?? {}).filter((r) => r?.dawns).length;
export function recordRun(p: Profile, s: Species, wave: number, score: number, bosses: Iterable<string>, kills = 0, evos = 0, finished = true) {
  const r = { ...classRecord(p, s) };
  // Only a run played to its end counts as one: an abandoned run still adds its kills and records.
  if (finished) r.runs = (r.runs ?? 0) + 1;
  r.kills = (r.kills ?? 0) + kills;
  r.bestEvos = Math.max(r.bestEvos ?? 0, evos);
  r.bestWave = Math.max(r.bestWave, wave);
  r.best = Math.max(r.best, score);
  bosses = [...bosses]; r.row = Math.max(r.row ?? 0, (bosses as string[]).length); r.bosses = [...new Set([...r.bosses, ...bosses])];
  p.perClass = { ...p.perClass, [s]: r };
}

/** Pays a run's Street Cred to its Stray; levels between two talent slots pay caps. */
export function payCred(p: Profile, s: Species, wave: number, kills: number, bosses: number) {
  const r = { ...classRecord(p, s) }, before = credOf(r), gain = credFor(wave, kills, bosses), from = credLevel(before);
  r.cred = before + gain;
  const to = credLevel(r.cred), slots = TIERS.filter((t) => t.level > from && t.level <= to);
  let caps = 0;
  for (let l = from + 1; l <= to; l++) if (!TIERS.some((t) => t.level === l)) caps += CRED_CAPS;
  p.caps += caps;
  p.perClass = { ...p.perClass, [s]: r };
  return { gain, from, to, cred: r.cred, slots, caps };
}

// ---------------------------------------------------------------- unlocks
export const STARTERS: Species[] = ["cat", "bear"];
// A chain (owner 26.10.): each Stray is earned by playing an earlier one. Cat and Bear start, Graviton is last.
// The keepers used to stand in a fixed row. Now they come in another order every night, so a certain one or as many in one
// night as it took to get to him count the same. Who has beaten him in an old save keeps what that opened.
export type Unlock = { goal: string; done: (p: Profile) => boolean; progress: (p: Profile) => string };
const reach = (s: Species, wave: number) => (p: Profile) => classRecord(p, s).bestWave >= wave;
const beat = (s: Species, boss: string, row: number) => (p: Profile) => classRecord(p, s).bosses.includes(boss) || (classRecord(p, s).row ?? 0) >= row;
const best = (s: Species) => (p: Profile) => `best with it: wave ${classRecord(p, s).bestWave}`;
export const UNLOCKS: Partial<Record<Species, Unlock>> = {
  devil: { goal: "As Hotshot, reach wave 8", done: reach("cat", 8), progress: best("cat") },
  frog: { goal: "As Ronin, defeat a Tollkeeper", done: beat("bear", "ratking", 1), progress: best("bear") },
  bunny: { goal: "As Backdraft, reach wave 12", done: reach("devil", 12), progress: best("devil") },
  bull: { goal: "As Brother Bass, defeat The Dogcatcher, or two Tollkeepers in one night", done: beat("frog", "dogcatcher", 2), progress: best("frog") },
  dog: { goal: "As The Don, reach wave 15", done: reach("bunny", 15), progress: best("bunny") },
  robot: { goal: "As Bareknuckle and as Underdog, reach wave 18", done: (p) => reach("bull", 18)(p) && reach("dog", 18)(p), progress: (p) => `best: Bareknuckle wave ${classRecord(p, "bull").bestWave}, Underdog wave ${classRecord(p, "dog").bestWave}` },
  zombie: { goal: "As Rattlejack, defeat Chairman Fatcat, or three Tollkeepers in one night", done: beat("robot", "fatcat", 3), progress: best("robot") },
  human: { goal: "As Grave Shift, reach wave 22", done: reach("zombie", 22), progress: best("zombie") },
  dragon: { goal: "As Nightshade, defeat Gnasher, the Sewer King, or four Tollkeepers in one night", done: beat("human", "gatorking", 4), progress: best("human") },
  alien: { goal: "As Wyrm, reach wave 40, or score 1,000,000 in one run", done: (p) => reach("dragon", 40)(p) || p.best >= 1_000_000, progress: (p) => `best: Wyrm wave ${classRecord(p, "dragon").bestWave}, top score ${p.best.toLocaleString()}` },
};
const DEV_ALL = (import.meta.env?.DEV || import.meta.env?.MODE === "bench") && typeof location !== "undefined" && new URLSearchParams(location.search).has("all");
// Owner 26.10.: every Stray playable while testing. Set to false to bring the unlock chain back.
const TEST_ALL_STRAYS = true;
/** As long as everybody is playable from the start, nothing may talk of waking or unlocking them. */
export const ALL_AWAKE = TEST_ALL_STRAYS || DEV_ALL;
export const isUnlocked = (p: Profile, s: Species) => TEST_ALL_STRAYS || DEV_ALL || p.unlocked.includes(s);
// Grants every milestone the profile has reached; returns the newly unlocked species.
export function checkUnlocks(p: Profile): Species[] {
  const fresh: Species[] = [];
  for (const [s, u] of Object.entries(UNLOCKS) as [Species, Unlock][]) if (!p.unlocked.includes(s) && u.done(p)) { p.unlocked.push(s); fresh.push(s); }
  return fresh;
}
const KEY = "stray-night-profile-v3";
const LEGACY_KEYS = ["stray-night-profile-v2"];
export const DAILY_RUNS = 3;
const localId = () => `local-${Math.floor(Math.random() * 1e12).toString(36)}`;
export { empty as emptyProfile };
const empty = (): Profile => ({ version: 3, accountId: localId(), stash: [], equipped: {}, caps: 0, best: 0, runs: 0, wins: 0, days: {}, bestWave: 0, unlocked: [...STARTERS], bosses: [], kills: 0, characters: [], activeCharacter: null, unseen: 0 });

// Storage adapter: local today, an API client later. Callers only use loadProfile/saveProfile. write says whether it worked.
export type ProfileStore = { read(key: string, slot?: number): string | null; write(key: string, value: string, slot?: number): boolean | void };
export const localStore: ProfileStore = { read: (k, s) => kept.read(k, s), write: (k, v, s) => kept.write(k, v, s) };
let store: ProfileStore = localStore;
export const setProfileStore = (s: ProfileStore) => { store = s; };

// Upgrades older saves step by step to the current schema.
export function migrateProfile(raw: Record<string, unknown>): Profile {
  const p = { ...raw } as Record<string, unknown> & Partial<Profile>;
  if ((p.version as number) === 2) {
    p.version = 3;
    p.accountId = localId();
    p.stash = (p.stash ?? []).map((i) => ({ ...i, defId: i.defId ?? guessDefId(i.slot, i.name), defVersion: i.defVersion ?? ITEM_DEF_VERSION, origin: i.origin ?? null, state: i.state ?? "stash" }));
  }
  return { ...empty(), ...(p as Profile) };
}

/** Which of the three saves a profile was read from. It is written back there and nowhere else, whatever is chosen in between. */
const homeOf = new WeakMap<Profile, number>();
export function loadProfile(): Profile { const p = readProfile(); homeOf.set(p, kept.slot); return p; }
function readProfile(): Profile {
  try {
    const cur = store.read(KEY);
    if (cur) {
      const good = parseSave(cur);
      if (good) return good;
      const back = parseSave(store.read(BACKUP) ?? "");
      store.write(KEY + ".broken", cur); // keep what could not be read; never overwrite it silently
      rescue = { text: cur, from: back ? "backup" : "nothing" };
      if (back) return back;
    }
    for (const k of LEGACY_KEYS) {
      const old = store.read(k);
      if (old) { const p = migrateProfile(JSON.parse(old)); saveProfile(p); return p; }
    }
  } catch {
    // Corrupt or blocked storage: play continues with a fresh profile.
  }
  return empty();
}
// Save safety (Steam plan 8): once a day the last good save is copied aside, a save that cannot be read falls back to
// that copy, and the player can export and import the whole profile from the settings.
const BACKUP = KEY + ".bak";
/** Set once a save could not be read: its text, and whether yesterday's copy took its place. */
export let rescue: { text: string; from: "backup" | "nothing" } | null = null;
export const forgetRescue = () => { rescue = null; };
export function parseSave(text: string): Profile | null {
  try { const p = JSON.parse(text); return p?.version === 3 && Array.isArray(p.stash) && typeof p.caps === "number" ? { ...empty(), ...p } : null; } catch { return null; }
}
export function exportProfile(): string { return store.read(KEY) ?? JSON.stringify(empty()); }
/** Replaces the profile with an exported one; the current one is kept as the backup. False if the file is not a save. */
export function importProfile(text: string): boolean {
  // The file comes from outside: nothing in it may ever be read as a piece of the page.
  let clean: string; try { clean = JSON.stringify(JSON.parse(text, (_k, v) => (typeof v === "string" ? v.replace(/[<>"]/g, "") : v))); } catch { return false; }
  const p = parseSave(clean);
  if (!p) return false;
  const cur = store.read(KEY);
  if (cur) store.write(BACKUP, cur);
  store.write(KEY, JSON.stringify(p));
  return true;
}
/** False if the browser did not take it; the profile is then held in memory (core/store) and tried again later. */
export function saveProfile(p: Profile): boolean {
  const at = homeOf.get(p) ?? kept.slot, cur = store.read(KEY, at), day = new Date().toISOString().slice(0, 10);
  if (cur && store.read(BACKUP + ".day", at) !== day && parseSave(cur)) { store.write(BACKUP, cur, at); store.write(BACKUP + ".day", day, at); }
  const gone = trimStash(p);
  for (const i of p.stash) i.state = Object.values(p.equipped).includes(i.id) ? "equipped" : "stash";
  const ok = store.write(KEY, JSON.stringify(p), at) !== false;
  if (gone.length) onTrim(gone);
  return ok;
}
export const STASH_MAX = 400, STASH_WARN = 350;
let onTrim: (gone: Item[]) => void = () => {};
/** Who tells the player that the locker had to let something go. */
export const onStashTrim = (f: (gone: Item[]) => void) => { onTrim = f; };
/** A full locker lets the weakest common things go first, those with work in them (upgrades, works) later. What is worn, legendary or locked stays, and so does the newest find. */
export function trimStash(p: Profile): Item[] {
  const over = p.stash.length - STASH_MAX; if (over <= 0) return [];
  const worn = new Set(Object.values(p.equipped)), newest = p.stash[p.stash.length - 1], rank = (i: Item) => RARITIES.indexOf(i.rarity);
  const gone = new Set(p.stash.filter((i) => !worn.has(i.id) && i.rarity !== "legendary" && !(i as Item & { locked?: boolean }).locked && i !== newest)
    .sort((a, b) => Number(!!(a.upgrade || a.works)) - Number(!!(b.upgrade || b.works)) || rank(a) - rank(b) || itemPower(a) - itemPower(b) || a.found - b.found).slice(0, over));
  p.stash = p.stash.filter((i) => !gone.has(i));
  return [...gone];
}
const today = () => new Date().toISOString().slice(0, 10);
// Owner 26.10.: no daily limit while the game is in testing. Set to false to bring the 3 runs per day back.
const TEST_PHASE = true;
const UNLIMITED = TEST_PHASE || !!import.meta.env?.DEV || import.meta.env?.MODE === "playtest" || import.meta.env?.MODE === "bench";
export function runsLeft(p: Profile) {
  if (UNLIMITED) return 99;
  return Math.max(0, DAILY_RUNS - (p.days[today()] ?? 0));
}
export function spendRun(p: Profile) {
  if (UNLIMITED) return true;
  if (runsLeft(p) <= 0) return false;
  p.days = { [today()]: (p.days[today()] ?? 0) + 1 };
  return true;
}
export const activeCharacter = (p: Profile) => p.characters.find((c) => c.id === p.activeCharacter) ?? p.characters[0] ?? null;
export function saveCharacter(p: Profile, name: string, appearance: Appearance, id?: string): Character {
  const existing = id ? p.characters.find((c) => c.id === id) : undefined;
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 18) || "Waker";
  if (existing) { existing.name = clean; existing.appearance = structuredClone(appearance); p.activeCharacter = existing.id; return existing; }
  const c: Character = { id: `char-${Math.floor(Math.random() * 1e12).toString(36)}`, name: clean, appearance: structuredClone(appearance), created: Date.now() };
  p.characters.push(c);
  p.activeCharacter = c.id;
  return c;
}
export function equippedItems(p: Profile): Partial<Record<Slot, Item>> {
  const out: Partial<Record<Slot, Item>> = {};
  for (const s of SLOTS) {
    const id = p.equipped[s];
    const it = id ? p.stash.find((i) => i.id === id) : undefined;
    if (it) out[s] = it;
  }
  return out;
}
