import { Rng } from "../core/rng";
import type { Rarity, Slot } from "../data/content";
import { MAT_IDS, noMats, type Mats } from "../data/materials";
import { rollItem, type Profile } from "./loot";
import type { Item } from "./types";

// The Workshop: upgrade gear with materials and caps, salvage gear into materials, craft new gear.
// Local and untrusted like every other playtest economy (see the M8 plan).
export const MAX_UPGRADE = 5;
const RARITY_COST: Record<Rarity, number> = { common: 1, uncommon: 1.4, rare: 2, epic: 3, legendary: 4.5 };
export type Cost = { caps: number; mats: Partial<Mats> };

export const mats = (p: Profile): Mats => {
  const m = (p.materials ??= noMats());
  for (const id of MAT_IDS) m[id] ??= 0; // banks from before a material existed
  return m;
};
export function affordable(p: Profile, c: Cost) {
  const m = mats(p);
  return p.caps >= c.caps && MAT_IDS.every((id) => m[id] >= (c.mats[id] ?? 0));
}
function pay(p: Profile, c: Cost) {
  const m = mats(p);
  p.caps -= c.caps;
  for (const id of MAT_IDS) m[id] -= c.mats[id] ?? 0;
}

// ---------------------------------------------------------------- upgrade
export function upgradeCost(it: Item): Cost {
  const u = it.upgrade ?? 0, k = RARITY_COST[it.rarity];
  return {
    caps: Math.round(40 * (u + 1) * k),
    mats: { scrap: 5 * (u + 1), wire: u >= 1 ? u : 0, neon: u >= 3 ? u - 2 : 0, core: u >= 4 ? 1 : 0 },
  };
}
// Each upgrade adds 15% of the item's base values (armor and health stay whole numbers).
function applyUpgrade(it: Item) {
  it.base ??= it.stats.map((s) => ({ ...s }));
  const u = it.upgrade ?? 0;
  it.stats = it.base.map((s) => {
    const raw = s.value * (1 + u * 0.15);
    const value = s.stat === "maxhp" ? Math.round(raw) : s.stat === "armor" ? Math.max(s.value, Math.round(s.value * (1 + u * 0.25))) : Math.round(raw * 1000) / 1000;
    return { stat: s.stat, value };
  });
}
export function upgradeItem(p: Profile, id: string) {
  const it = p.stash.find((i) => i.id === id);
  if (!it || (it.upgrade ?? 0) >= MAX_UPGRADE) return false;
  const c = upgradeCost(it);
  if (!affordable(p, c)) return false;
  pay(p, c);
  it.upgrade = (it.upgrade ?? 0) + 1;
  applyUpgrade(it);
  return true;
}

// ---------------------------------------------------------------- reforge
// Sewer Pearls from The Depths roll an item's stats and element anew. Slot, rarity, level, name and upgrade stay.
const PEARLS: Record<Rarity, number> = { common: 1, uncommon: 1, rare: 2, epic: 3, legendary: 5 };
export function reforgeCost(it: Item): Cost {
  return { caps: Math.round(30 * RARITY_COST[it.rarity]), mats: { pearl: PEARLS[it.rarity] } };
}
export function reforgeItem(p: Profile, id: string, seed = Date.now()) {
  const it = p.stash.find((i) => i.id === id);
  if (!it) return false;
  const c = reforgeCost(it);
  if (!affordable(p, c)) return false;
  pay(p, c);
  const fresh = rollItem(new Rng((seed ^ hashId(it.id)) >>> 0), it.level, it.rarity, it.slot);
  it.element = fresh.element;
  it.base = fresh.stats.map((s) => ({ ...s }));
  applyUpgrade(it);
  return true;
}
const hashId = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h; };

// ---------------------------------------------------------------- salvage
const SALVAGE: Record<Rarity, Partial<Mats>> = {
  common: { scrap: 3 }, uncommon: { scrap: 5, wire: 1 }, rare: { scrap: 8, wire: 2, neon: 1 },
  epic: { scrap: 12, wire: 3, neon: 2 }, legendary: { scrap: 20, wire: 5, neon: 4, core: 1 },
};
export function salvageYield(it: Item): Mats {
  const y = { ...noMats(), ...SALVAGE[it.rarity] }, u = it.upgrade ?? 0;
  // Half of the scrap and wire that went into upgrades comes back.
  y.scrap += Math.floor((5 * u * (u + 1)) / 4);
  y.wire += Math.floor((u * (u - 1)) / 4);
  return y;
}
export function salvageItem(p: Profile, id: string) {
  const i = p.stash.findIndex((x) => x.id === id);
  if (i < 0 || Object.values(p.equipped).includes(id)) return null;
  const y = salvageYield(p.stash[i]), m = mats(p);
  for (const k of MAT_IDS) m[k] += y[k];
  p.stash.splice(i, 1);
  return y;
}

// ---------------------------------------------------------------- craft
export type Recipe = { rarity: Rarity; cost: Cost };
export const RECIPES: Recipe[] = [
  { rarity: "uncommon", cost: { caps: 80, mats: { scrap: 20, wire: 4 } } },
  { rarity: "rare", cost: { caps: 200, mats: { scrap: 35, wire: 8, neon: 2 } } },
  { rarity: "epic", cost: { caps: 500, mats: { scrap: 60, wire: 14, neon: 6, core: 1 } } },
];
export function craftItem(p: Profile, slot: Slot, recipe: number, seed = Date.now()) {
  const r = RECIPES[recipe];
  if (!r || !affordable(p, r.cost)) return null;
  pay(p, r.cost);
  const day = new Date().toISOString().slice(0, 10);
  const it = rollItem(new Rng(seed >>> 0), Math.max(1, Math.min(40, p.bestWave)), r.rarity, slot, { mode: "workshop", day });
  it.state = "stash";
  p.stash.push(it);
  p.unseen = (p.unseen ?? 0) + 1;
  return it;
}
