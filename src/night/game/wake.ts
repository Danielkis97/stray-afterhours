// Who is awake. Only the store version asks (core/edition); everywhere else all twelve are. Four Wakers are up from the first
// night, eight still stand in the Hall with their eyes shut. A tree and not a row: each of the eight has two ways to be woken,
// one through the city, played as somebody who is awake already, and one through another part of the game, played as anybody.
//
//   Hotshot -> The Don -> Nightshade          Ronin -> Brother Bass -> Bareknuckle
//   Underdog -> Rattlejack -> Grave Shift     Backdraft -> Wyrm          five of them -> Graviton
//
// Everything is read from what the save keeps anyway, so whatever somebody has done before counts.
import { ALL_AWAKE } from "../core/edition";
import { FISH, hasFish } from "../data/fish";
import { QUESTS } from "../data/quests";
import type { Species } from "../../model";
import { classRecord, type Profile } from "./loot";

/** Four that play differently and forgive a mistake: one shoots, one cuts, one is not alone, one sets fire to things and heals on it. */
export const STARTERS: Species[] = ["cat", "bear", "dog", "devil"];

export type Where = "city" | "harbour" | "work" | "game" | "story" | "depths" | "tower";
export type Way = {
  where: Where; /** Has to be played as this one. */ as?: Species; goal: string;
  /** How far somebody is, and how far it is. */ at(p: Profile): [have: number, need: number];
};
export type Unlock = { ways: [city: Way, other: Way]; /** Both ways in one line. */ goal: string; /** Said when the eyes open. */ woke: string; done(p: Profile): boolean };

// ---------------------------------------------------------------- the numbers
export const NEED = { don: 8, bass: 1, jack: 10, wyrm: 2, knuckle: 2, shade: 12, shift: 3, grav: 5, gravWave: 10, water: 4, work: 4, landing: 4, hoard: 8, room: 8, games: 3, faces: 8 };

/** Most keepers in one night. A record from before that was counted: a keeper came on every fifth wave then. */
const row = (p: Profile, s: Species) => { const r = classRecord(p, s); return r.row ?? Math.floor(Math.max(0, r.bestWave - 1) / 5); };
const wave = (as: Species, name: string, n: number): Way => ({ where: "city", as, goal: `As ${name}, reach wave ${n}`, at: (p) => [classRecord(p, as).bestWave, n] });
const WORD = ["", "a Tollkeeper", "two Tollkeepers in one night", "three Tollkeepers in one night"];
const keepers = (as: Species, name: string, n: number): Way => ({ where: "city", as, goal: `As ${name}, beat ${WORD[n]}`, at: (p) => [row(p, as), n] });
const way = (where: Where, goal: string, need: number, have: (p: Profile) => number): Way => ({ where, goal, at: (p) => [have(p), need] });
/** The story somebody is furthest in, step by step. Of two branches only the one that was chosen counts, and the first until then. */
const story = (p: Profile): [number, number] => {
  let best: [number, number] = [0, 99];
  for (const q of QUESTS) {
    const w = p.quests?.pick?.[q.id] ?? q.steps.find((s) => s.only)?.only, at = p.quests?.at?.[q.id] ?? 0; let have = 0, need = 0; q.steps.forEach((s, i) => { if (s.only && s.only !== w) return; need++; if (i < at) have++; });
    if (have / need > best[0] / best[1] || (!have && !best[0] && need < best[1])) best = [have, need];
  }
  return best;
};
const unlock = (city: Way, other: Way, woke: string): Unlock => ({ ways: [city, other], goal: `${city.goal}. Or: ${other.goal}`, woke, done: (p) => [city, other].some((w) => { const [have, need] = w.at(p); return have >= need; }) });

export const UNLOCKS: Partial<Record<Species, Unlock>> = {
  bunny: unlock(wave("cat", "Hotshot", NEED.don),
    way("harbour", `Pull ${NEED.water} different things out of the water at Rope's End`, NEED.water, (p) => (p.world ? FISH.filter((q) => hasFish(p.world!, q.id)).length : 0)),
    "The Don opens one eye. The ducks have been up for hours."),
  frog: unlock(keepers("bear", "Ronin", NEED.bass),
    way("work", `Finish ${NEED.work} pieces of the night's work up top`, NEED.work, (p) => p.feats?.work ?? 0),
    "Brother Bass hums one low note, and all twelve plinths hum along."),
  robot: unlock(wave("dog", "Underdog", NEED.jack),
    way("tower", `Beat the keeper on floor ${NEED.landing} of the Tower`, NEED.landing, (p) => p.feats?.tower ?? 0),
    "Rattlejack was never asleep. Somebody had only wound him down."),
  dragon: unlock(keepers("devil", "Backdraft", NEED.wyrm),
    way("depths", `Carry ${NEED.hoard} different things the water kept, down in the Depths`, NEED.hoard, (p) => p.feats?.kept?.length ?? 0),
    "Wyrm yawns, and the candles in the Hall are lit again."),
  bull: unlock(keepers("frog", "Brother Bass", NEED.knuckle),
    way("depths", `Reach room ${NEED.room} in the Depths`, NEED.room, (p) => p.feats?.depths ?? 0),
    "Bareknuckle heard a bell and came out swinging."),
  human: unlock(wave("bunny", "The Don", NEED.shade),
    way("game", `Beat the Tollkeepers at their own games, ${NEED.games} times`, NEED.games, (p) => p.feats?.outwit ?? 0),
    "Nightshade has been awake for a week. Nobody noticed."),
  zombie: unlock(keepers("robot", "Rattlejack", NEED.shift),
    { where: "story", goal: "See one story of Lowbell through to its end", at: story },
    "Grave Shift gets up. The alarm went off some years ago."),
  alien: unlock({ where: "city", goal: `Reach wave ${NEED.gravWave} as five different Wakers`, at: (p) => [Object.values(p.perClass ?? {}).filter((r) => (r?.bestWave ?? 0) >= NEED.gravWave).length, NEED.grav] },
    way("tower", `Beat the keeper on floor ${NEED.faces} of the Tower`, NEED.faces, (p) => p.feats?.tower ?? 0),
    "Graviton wakes. Every cap in the Hall rolls one step closer."),
};
/** The eight, in the order of the tree. */
export const SLEEPERS = Object.keys(UNLOCKS) as Species[];

// ---------------------------------------------------------------- who is awake
/** Somebody has been out with this one before: nobody who was once awake goes back to sleep, whatever a later version asks for. */
const played = (p: Profile, s: Species) => { const r = p.perClass?.[s]; return (!!r && ((r.runs ?? 0) > 0 || r.bestWave > 0 || (r.kills ?? 0) > 0)) || !!p.history?.some((h) => h.cls === s); };
export const isUnlocked = (p: Profile, s: Species) => ALL_AWAKE || STARTERS.includes(s) || p.unlocked.includes(s) || played(p, s);
/** Writes down everybody who has been earned, and returns those who were asleep until now. */
export function checkUnlocks(p: Profile): Species[] {
  const fresh: Species[] = [];
  for (const s of SLEEPERS) if (!p.unlocked.includes(s) && UNLOCKS[s]!.done(p)) { if (!isUnlocked(p, s)) fresh.push(s); p.unlocked.push(s); }
  return fresh;
}

// ---------------------------------------------------------------- how far the next one is
/** Which gates of the town are open. */
export type Gates = { depths: boolean; tower: boolean };
export type Step = { who: Species; way: Way; have: number; need: number; /** 0..1 of the way. */ share: number; /** More than before the night. */ more: number; /** Nobody can go this way yet: whoever it asks for is asleep, or the gate is shut. */ shut?: "asleep" | "gate" };
/** What stood where before a night, to tell afterwards what moved. */
export type WayMark = Record<string, number>;
export const markWays = (p: Profile): WayMark => Object.fromEntries(SLEEPERS.flatMap((s) => UNLOCKS[s]!.ways.map((w, i) => [`${s}${i}`, w.at(p)[0]])));
export const stepsOf = (p: Profile, s: Species, open: Gates, was?: WayMark): Step[] => (UNLOCKS[s]?.ways ?? []).map((w, i) => {
  const [have, need] = w.at(p), shut = w.as && !isUnlocked(p, w.as) ? "asleep" : (w.where === "depths" || w.where === "tower") && !open[w.where] ? "gate" : undefined;
  return { who: s, way: w, have: Math.min(have, need), need, share: Math.min(1, have / need), more: was ? Math.max(0, Math.min(have, need) - Math.min(need, was[`${s}${i}`] ?? have)) : 0, shut };
});
/** How far somebody asleep is, on the better of the two ways. */
export const stirring = (p: Profile, s: Species) => Math.max(0, ...(UNLOCKS[s]?.ways ?? []).map((w) => { const [have, need] = w.at(p); return Math.min(1, have / need); }));
/** Whoever is closest to waking. What moved tonight counts for more than what has been lying there. */
export function nearest(p: Profile, open: Gates, was?: WayMark): Step | null {
  const all = SLEEPERS.filter((s) => !isUnlocked(p, s)).flatMap((s) => stepsOf(p, s, open, was)).filter((q) => !q.shut), worth = (q: Step) => q.share + (q.more ? 0.5 : 0);
  return all.reduce<Step | null>((a, b) => (a && worth(a) >= worth(b) ? a : b), null);
}
