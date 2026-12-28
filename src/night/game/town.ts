import { Rng } from "../core/rng";
import { CLASSES, CLASS_IDS, type ClassId, type Rarity } from "../data/content";
import { isUnlocked, rollItem, rollRarity, type Profile } from "./loot";
import type { Item } from "./types";

// Undercity services: the merchant's daily stock and the contract board. Both reset each day
// and are seeded by the date, so everyone sees the same offers on the same day. Local only;
// nothing here is a trusted reward (see the M8 infrastructure plan).
export const dayKey = () => new Date().toISOString().slice(0, 10);
const daySeed = (d: string) => d.split("-").reduce((n, part) => (n * 131 + Number(part)) >>> 0, 7);

export type TownState = { day: string; bought: number[]; done: number[]; claimed: number[]; /** Whom a contract asks for today, once it has been read. */ sp?: ClassId };
function town(p: Profile, day: string): TownState {
  if (!p.town || p.town.day !== day) p.town = { day, bought: [], done: [], claimed: [] };
  return p.town;
}

// ---------------------------------------------------------------- merchant
const PRICE: Record<Rarity, number> = { common: 60, uncommon: 140, rare: 320, epic: 750, legendary: 1800 };
export type Offer = { item: Item; price: number; sold: boolean };
export function shopStock(p: Profile, day = dayKey()): Offer[] {
  const rng = new Rng(daySeed(day) ^ 0x5eed);
  const level = Math.max(1, Math.min(40, p.bestWave));
  const t = town(p, day);
  return Array.from({ length: 5 }, (_, i) => {
    const rarity = i === 4 ? rollRarity(rng, 0.6, "rare") : rollRarity(rng, 0.3, "uncommon");
    const item = rollItem(rng, level, rarity, undefined, { mode: "shop", day });
    item.id = `shop-${day}-${i}`;
    return { item, price: Math.round(PRICE[rarity] * (1 + level * 0.04)), sold: t.bought.includes(i) };
  });
}
export function buyOffer(p: Profile, i: number, day = dayKey()) {
  const offer = shopStock(p, day)[i];
  const t = town(p, day);
  if (!offer || offer.sold || p.caps < offer.price) return false;
  p.caps -= offer.price;
  p.stash.push({ ...offer.item, state: "stash" });
  t.bought.push(i);
  p.unseen = (p.unseen ?? 0) + 1;
  return true;
}

// ---------------------------------------------------------------- contracts
export type Contract = { kind: "wave" | "kills" | "extract" | "species" | "boss"; n: number; sp?: ClassId; reward: number; text: string };
export type RunStats = { wave: number; kills: number; extracted: boolean; classId: ClassId; bosses: number };
/** Three a day, the same for everybody. Only whoever is still asleep is never asked for: then it is somebody of those who are awake, and it stays that one all day. */
export function contracts(p: Profile, day = dayKey()): Contract[] {
  const rng = new Rng(daySeed(day) ^ 0xc0ffee);
  const kinds = rng.shuffle(["wave", "kills", "extract", "species", "boss"] as Contract["kind"][]).slice(0, 3);
  return kinds.map((kind) => {
    if (kind === "wave") { const n = rng.pick([6, 8, 10, 12]); return { kind, n, reward: 60 + n * 15, text: `Reach wave ${n}` }; }
    if (kind === "kills") { const n = rng.pick([300, 500, 800]); return { kind, n, reward: Math.round(n / 4), text: `Defeat ${n} enemies in one run` }; }
    if (kind === "extract") return { kind, n: 1, reward: 150, text: "Extract with the van" };
    if (kind === "species") { const sp = awake(p, day, rng.pick(CLASS_IDS)); return { kind, n: 5, sp, reward: 120, text: `Reach wave 5 as ${CLASSES[sp].title}` }; }
    return { kind, n: 1, reward: 160, text: "Defeat a boss" };
  });
}
function awake(p: Profile, day: string, sp: ClassId): ClassId {
  const t = town(p, day); if (t.sp) return t.sp; if (isUnlocked(p, sp)) return sp;
  const up = CLASS_IDS.filter((c) => isUnlocked(p, c)); return (t.sp = up[daySeed(day) % up.length]);
}
// Marks contracts this run completed; returns their indexes.
export function recordContracts(p: Profile, s: RunStats, day = dayKey()): number[] {
  const t = town(p, day), fresh: number[] = [];
  contracts(p, day).forEach((c, i) => {
    if (t.done.includes(i)) return;
    const ok = c.kind === "wave" ? s.wave >= c.n : c.kind === "kills" ? s.kills >= c.n : c.kind === "extract" ? s.extracted : c.kind === "species" ? s.classId === c.sp && s.wave >= c.n : s.bosses >= 1;
    if (ok) { t.done.push(i); fresh.push(i); }
  });
  return fresh;
}
export function contractState(p: Profile, day = dayKey()) {
  const t = town(p, day);
  return contracts(p, day).map((c, i) => ({ ...c, done: t.done.includes(i), claimed: t.claimed.includes(i) }));
}
export function claimContract(p: Profile, i: number, day = dayKey()) {
  const t = town(p, day), c = contracts(p, day)[i];
  if (!c || !t.done.includes(i) || t.claimed.includes(i)) return 0;
  t.claimed.push(i);
  p.caps += c.reward;
  return c.reward;
}
