// The bell of Lowbell (docs/LORE.md): it comes home stroke by stroke, and it ties the three worlds together. Which strokes
// are home is never saved twice: it follows from the keepers a player has beaten and how high they climbed, so an old save
// has them all at once. Keepsakes are the crossings: a thing found in one world that opens something in another. They too
// follow from what the save has always counted. Saved is only what the player decided (Profile.bell).
import { BOSS_CYCLE, ENEMIES, type EnemyKind, type Slot } from "./content";
import { feats, type Feats } from "./achievements";
import { TOLLS, strokeName, strokesOf } from "./lore";
import { TOLLWORK } from "./works";
import { CHAPTERS } from "./tale";
import type { StageId } from "../world/map";
import type { Profile } from "../game/loot";
import type { Run } from "../game/run";
import { DEPTHS_BOSSES } from "../game/dive";
import { TOWER_BOSSES, towerKeeper } from "../game/tower";
import { CLIMB, fixedGoal, quarterOf } from "../world/tower";

/** Decisions and what has been seen. Everything is optional: a save without it is a player who has not looked yet. */
export type BellSave = {
  hung?: number[]; // strokes hung back into the bell by hand
  ends?: string[]; // endings seen: "12", "13", "all"
  pack?: Partial<Record<StageId, KeepId[]>>; // what goes along into each world
  gold?: number[]; // strokes won a second time, on a wound night
  wind?: boolean; // the next night is wound up
  told?: number; // chapters of the story one has listened to (data/tale, game/taletown)
};
export const bellOf = (p: Profile): BellSave => (p.bell ??= {});

// ---------------------------------------------------------------- strokes
export type GiftKind = "print" | "pocket" | "undo" | "hold" | "swap" | "wind" | "plinth";
export type Gift = { kind: GiftKind; slot?: Slot; name: string; text: string };
const print = (slot: Slot): Gift => ({ kind: "print", slot, name: `Drawing: ${TOLLWORK[slot].name}`, text: `Kiln can make the ${TOLLWORK[slot].name}. It takes something from all three worlds.` });
const pocket: Gift = { kind: "pocket", name: "One more pocket", text: "Take one more keepsake along into every world." };
/** What each stroke opens once it is home, first to thirteenth. Doors, not numbers. */
export const GIFTS: Gift[] = [
  print("charm"), print("kicks"), print("jacket"), pocket, print("hat"),
  { kind: "undo", name: "Nothing forced", text: "Kiln can take works out of a piece again, and you get every part back." },
  print("gadget"), print("shades"), pocket,
  { kind: "hold", name: "One thread holds", text: "When Kiln reforges a piece you may keep its element." },
  { kind: "swap", name: "The landlord's ledger", text: "Swap pearls, cogs and neon for one another here at the bell." },
  { kind: "wind", name: "The winding key", text: "Wind a night up before you leave: tougher keepers, and each one pays in pearls, cogs and neon." },
  { kind: "plinth", name: "The empty plinth", text: "It is not empty any more. Go and look who stands there." },
];
export const giftOf = (n: number) => GIFTS[n - 1];

export function homeStrokes(p: Profile): number[] {
  const f = feats(p); // the Tower keeps the last two: 12 is its last landing, 13 is whoever waits above it
  return [...new Set([...strokesOf(p.bosses), ...((f.tower ?? 0) >= 12 ? [12] : []), ...((f.climbs ?? 0) >= 1 ? [13] : [])])].sort((a, b) => a - b);
}
export const isHome = (p: Profile, n: number) => homeStrokes(p).includes(n);
export const hasGift = (p: Profile, k: GiftKind) => { const home = homeStrokes(p); return GIFTS.some((g, i) => g.kind === k && home.includes(i + 1)); };
export const goldStrokes = (p: Profile) => { const home = homeStrokes(p); return (bellOf(p).gold ?? []).filter((n) => home.includes(n)); };
/** Home, but still lying at the foot of the bell. */
export const loose = (p: Profile) => { const hung = bellOf(p).hung ?? []; return homeStrokes(p).filter((n) => !hung.includes(n)); };
/** The strokes that hang in the bell: brought home, and put back by hand. */
export const hungOf = (p: Profile) => { const hung = bellOf(p).hung ?? []; return homeStrokes(p).filter((n) => hung.includes(n)); };
/** How many chapters of the story have been told (data/tale). */
export const toldOf = (p: Profile) => Math.max(0, Math.min(CHAPTERS.length, Math.floor(bellOf(p).told ?? 0) || 0));
export const pockets = (p: Profile) => 1 + homeStrokes(p).filter((n) => giftOf(n).kind === "pocket").length;

export const WORLD_NAME: Record<StageId, string> = { city: "Up top", depths: "The Depths", tower: "The Tower" };
export const WORLD_COLOR: Record<StageId, string> = { city: "#ff9a5a", depths: "#6fe6cc", tower: "#ffcf6a" };
/** The first floor of the Tower a keeper stands on, counted on through one climb after the other; 0 for whoever never does. */
const landing = (k: EnemyKind) => { for (let f = 0; f < CLIMB * TOWER_BOSSES.length; f++) if (fixedGoal(f) === "boss" && towerKeeper(Math.floor(f / CLIMB), quarterOf(f)) === k) return f + 1; return 0; };
/** The wave by which everybody but the Landlord has come, whatever order the night has shuffled (the ninth place, one wave late). */
const ALL_MET = (BOSS_CYCLE.length - 1) * 5 + 1;
/** Where the keeper of a stroke can be met, the nearest place of each world, read from the lists the worlds themselves go by. */
export function whereOf(n: number): { stage: StageId; text: string }[] {
  if (n === 12) return [{ stage: "tower", text: "the Tower, floor 12" }];
  if (n === 13) return [{ stage: "tower", text: "the Tower, floor 13" }];
  const k = TOLLS[n - 1].keeper!, out: { stage: StageId; text: string }[] = [], c = BOSS_CYCLE.indexOf(k), d = DEPTHS_BOSSES.indexOf(k), t = landing(k);
  if (c >= 0) out.push({ stage: "city", text: k === "landlord" ? "up top, wave 50" : `up top, by wave ${ALL_MET}` }); // nine of them in another order every night (game/keeperplan), the Landlord last
  if (d >= 0) out.push({ stage: "depths", text: `the Depths, floor ${d + 1}` });
  if (t) out.push({ stage: "tower", text: `the Tower, floor ${t}` });
  return out;
}
export const keeperName = (n: number) => { const k = TOLLS[n - 1].keeper; return k ? ENEMIES[k].name : "The Thirteenth Keeper"; };
const known = (n: number) => n < 12; // the last two are a rumour until one has met them
/** What is said of the keeper: the rumour while they have the stroke, the truth of the last two once it is home. */
export const tookLine = (n: number, home: boolean) => (home && n === 12 ? "Perpetua winds it. Somebody signs for her key, every night. The handwriting is yours." : home && n === 13 ? "You. It was always you. You climbed up every night, and forgot." : TOLLS[n - 1].took);

// ---------------------------------------------------------------- keepsakes
export type KeepId = "cellkey" | "tooth" | "watch" | "seconds" | "token" | "ball" | "clapper" | "crowkey" | "hook" | "tide";
export type Keepsake = {
  id: KeepId; bit: number; name: string; from: StageId; to: StageId; color: string;
  find: string; // how one comes by it
  line: string; // said when it is found
  does: string; // what it opens
  event: string; eventLine: string; // said when it happens
  have: (f: Feats) => boolean;
  now: (r: Run) => boolean; // true from the moment it is found in this run
  ready?: (f: Feats) => boolean; need?: string; // a way down or up only leads where one has been
  start?: boolean; // changes where the run starts: never packed without being asked
};
export const KEEPS: Keepsake[] = [
  { id: "cellkey", bit: 0, name: "Cell Key", from: "depths", to: "city", color: "#d8a070", find: "Break a cracked wall in the Depths. Dash at it.", line: "Somebody locked himself in and kept the key. Sensible.",
    does: "Opens the strongbox that stands somewhere up top, every night.", event: "The strongbox opens", eventLine: "Whoever filled it was thinking of somebody with your paws.", have: (f) => (f.cells ?? 0) > 0, now: (r) => (r.dive?.found ?? 0) > 0 },
  { id: "tooth", bit: 1, name: "Idol's Tooth", from: "depths", to: "city", color: "#e8dcc0", find: "Strike a bargain with the stone cat in the Depths.", line: "It came loose when you shook on it. Nobody has asked for it back.",
    does: "The stone cat sets up shop up top. One bargain a night.", event: "The stone cat nods", eventLine: "Same terms as downstairs. Better view.", have: (f) => (f.pacts ?? 0) > 0, now: (r) => (r.dive?.pacts ?? 0) > 0 },
  { id: "watch", bit: 2, name: "Stopped Watch", from: "tower", to: "city", color: "#9ad8ff", find: "Beat the first keeper of the Tower.", line: "It stopped at thirteen o'clock and sees no reason to go on.",
    does: "Once a night a street clock up top holds everybody near it for thirteen seconds. Not you.", event: "Thirteen o'clock", eventLine: "Nobody moves. Take your time, it is yours.", have: (f) => (f.tower ?? 0) >= 4, now: (r) => (r.tower?.best ?? 0) >= 4 },
  { id: "seconds", bit: 3, name: "Spare Seconds", from: "tower", to: "city", color: "#fff0a8", find: "Strike the bell of the Tower before its time.", line: "You did not need them up there. They keep.",
    does: "Every van up top waits thirteen seconds longer.", event: "The van waits", eventLine: "Thirteen seconds, out of your own pocket.", have: (f) => (f.early ?? 0) > 0, now: (r) => (r.tower?.early ?? 0) > 0 },
  { id: "token", bit: 4, name: "Lift Token", from: "city", to: "depths", color: "#ffcf6a", find: "Wake the Old Sluice up top. It washes things loose.", line: "Brass, both sides worn smooth. The liftman takes nothing else.",
    does: "The lift takes you straight to floor 2, five levels wiser.", event: "Going down", eventLine: "The liftman bites it, nods, and skips a floor.", have: (f) => !!f.marks?.includes("sluice"), now: (r) => woke(r, "sluice"),
    ready: (f) => (f.depths ?? 0) >= 6, need: "The lift only stops where you have been: reach floor 2 on foot first.", start: true },
  { id: "ball", bit: 5, name: "Mirror Ball", from: "city", to: "depths", color: "#ff8ae8", find: "Finish the dance on Neon Row up top.", line: "It was the only one still dancing.",
    does: "In a blackout one brazier burns before you are through the door.", event: "Somebody left a light on", eventLine: "It turns slowly. The dark does not know where to look.", have: (f) => (f.dances ?? 0) > 0, now: (r) => r.stage === "city" && r.marks.dances > 0 },
  { id: "clapper", bit: 6, name: "Bell Clapper", from: "tower", to: "depths", color: "#e8a83a", find: "Beat the second keeper of the Tower.", line: "The heart of a small bell. Hollow walls cannot keep quiet near it.",
    does: "On every floor one cracked wall comes down by itself.", event: "A hollow wall answers", eventLine: "One stroke, and the bricks remember they were a door.", have: (f) => (f.tower ?? 0) >= 8, now: (r) => (r.tower?.best ?? 0) >= 8 },
  { id: "crowkey", bit: 7, name: "Crow's Key", from: "city", to: "tower", color: "#c8b0ff", find: "Wake the Crow Oak up top. Crows keep what shines.", line: "They had it for years. It is still warm from somebody else's pocket.",
    does: "The climb starts on the first landing, six levels wiser, with a movement to choose.", event: "A side door", eventLine: "Four floors of stairs, and the crows knew a window.", have: (f) => !!f.marks?.includes("oak"), now: (r) => woke(r, "oak"),
    ready: (f) => (f.tower ?? 0) >= 4, need: "It fits a landing you have stood on: beat the first keeper once.", start: true },
  { id: "hook", bit: 8, name: "Crane Hook", from: "city", to: "tower", color: "#ff9a4a", find: "Wake the Night Crane up top.", line: "Rated for four tons. Nobody ever asked of what.",
    does: "A crate of city goods hangs over the first landing.", event: "The crane delivers", eventLine: "Down four streets and one bell tower. Not a scratch.", have: (f) => !!f.marks?.includes("crane"), now: (r) => woke(r, "crane") },
  { id: "tide", bit: 9, name: "Bottled Tide", from: "depths", to: "tower", color: "#6ad8ff", find: "Get past the first keeper of the Depths.", line: "Corked at the outfall. It still goes in and out, twice a day.",
    does: "Fills the dry font on the first landing. One long drink heals you completely.", event: "High water", eventLine: "It tastes of salt and of somewhere else entirely.", have: (f) => (f.depths ?? 0) >= 6, now: (r) => r.stage === "depths" && r.wave >= 5 },
];
const woke = (r: Run, k: string) => r.stage === "city" && r.marks.list.some((m) => m.kind === k && m.woken);
export const KEEP = Object.fromEntries(KEEPS.map((k) => [k.id, k])) as Record<KeepId, Keepsake>;
/** Event 20 of a run's log: one bit for every keepsake packed, and one for a wound night. */
export const WOUND = 1 << 12;

export const ownKeeps = (p: Profile) => { const f = feats(p); return KEEPS.filter((k) => k.have(f)); };
export const usable = (p: Profile, k: Keepsake) => k.have(feats(p)) && (!k.ready || k.ready(feats(p)));
/** What goes along into a world: as chosen, or as long as nobody chose, whatever fits and leaves the start where it is. */
export function packed(p: Profile, to: StageId): KeepId[] {
  const can = KEEPS.filter((k) => k.to === to && usable(p, k)), set = bellOf(p).pack?.[to];
  return (set ? can.filter((k) => set.includes(k.id)) : can.filter((k) => !k.start)).slice(0, pockets(p)).map((k) => k.id);
}
/** In or out of the pocket. With every pocket full the one that went in first makes room. */
export function togglePack(p: Profile, id: KeepId): boolean {
  const k = KEEP[id]; if (!usable(p, k)) return false;
  const now = packed(p, k.to), was = (bellOf(p).pack?.[k.to] ?? now).filter((q) => now.includes(q)), next = was.includes(id) ? was.filter((q) => q !== id) : [...was, id].slice(-pockets(p));
  bellOf(p).pack = { ...bellOf(p).pack, [k.to]: next }; return next.includes(id);
}
export const canWind = (p: Profile) => hasGift(p, "wind");
/** The number that goes into the log of a run; 0 is a run like any other. */
export const packBits = (p: Profile, to: StageId) => packed(p, to).reduce((n, id) => n | (1 << KEEP[id].bit), 0) | (canWind(p) && bellOf(p).wind ? WOUND : 0);

// ---------------------------------------------------------------- what is still missing, what came closer
/** One line for the way out: what this world can give that is not home yet. */
export function missing(p: Profile, stage: StageId): { icon: string; text: string }[] {
  const home = homeStrokes(p), out: { icon: string; text: string }[] = [];
  const order = Array.from({ length: 13 }, (_, i) => i + 1).map((n) => ({ n, w: whereOf(n).find((w) => w.stage === stage) })).filter((q) => q.w && !home.includes(q.n)).sort((a, b) => depth(a.w!.text) - depth(b.w!.text));
  if (order.length) { const { n, w } = order[0], at = w!.text.split(", ")[1]; out.push({ icon: `stroke:${n}`, text: `${strokeName(n)[0].toUpperCase()}${strokeName(n).slice(1)}: ${known(n) ? keeperName(n) : "nobody knows who"}, ${at}` }); }
  const f = feats(p), k = KEEPS.find((q) => q.from === stage && !q.have(f));
  if (k) out.push({ icon: `keep:${k.id}`, text: `${k.name}: ${k.find.replace(/ (up top|in the Depths|of the Depths|of the Tower)\b/, "").replace(/\. .*$/, "").replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase())}` });
  if (!order.length && !out.length) {
    const gold = goldStrokes(p), again = Array.from({ length: 13 }, (_, i) => i + 1).filter((n) => !gold.includes(n) && whereOf(n).some((w) => w.stage === stage));
    if (again.length && canWind(p)) out.push({ icon: `stroke:${again[0]}`, text: `Gold: ${known(again[0]) ? keeperName(again[0]) : `the ${strokeName(again[0])}`} on a wound night` });
  }
  return out;
}
/** The stroke that comes next for the whole bell: what the city still has, then the Depths, then the Tower. */
export function nextStroke(p: Profile): { n: number; who: string; where: string } | null {
  // Nobody knows which of the nine comes first tonight. As long as more than one of them still has a stroke, whoever comes may be the one.
  const home = homeStrokes(p), open = TOLLS.filter((t) => t.keeper && t.keeper !== "landlord" && BOSS_CYCLE.includes(t.keeper) && !home.includes(t.n)); if (open.length > 1) return { n: open[0].n, who: "a new keeper", where: "up top, from wave 5" };
  for (const stage of ["city", "depths", "tower"] as StageId[]) { const m = missing(p, stage)[0], n = m?.icon.startsWith("stroke:") && !m.text.startsWith("Gold") ? Number(m.icon.slice(7)) : 0; if (n) return { n, who: known(n) ? keeperName(n) : "nobody knows who", where: whereOf(n).find((w) => w.stage === stage)!.text }; }
  return null;
}
const depth = (s: string) => Number(s.match(/\d+/)?.[0] ?? 0);

export type Mark = { home: number[]; gold: number[]; keeps: KeepId[] };
export const markBell = (p: Profile): Mark => ({ home: homeStrokes(p), gold: goldStrokes(p), keeps: ownKeeps(p).map((k) => k.id) });
/** What a run changed at the bell. */
export function closer(was: Mark, p: Profile) {
  const now = markBell(p);
  return { strokes: now.home.filter((n) => !was.home.includes(n)), gold: now.gold.filter((n) => !was.gold.includes(n)), keeps: now.keeps.filter((k) => !was.keeps.includes(k)), home: now.home.length };
}
/** A wound night gilds the strokes of the keepers beaten in it. Called with the run's result already in the profile. */
export function gild(p: Profile, bosses: Iterable<string>, floor: number, climbs: number) {
  const won = strokesOf([...bosses]); if (floor >= 12) won.push(12); // Perpetua: by name, or by the landing behind her
  if (climbs > 0) won.push(13);
  if (won.length) bellOf(p).gold = [...new Set([...(bellOf(p).gold ?? []), ...won])].sort((a, b) => a - b);
}

// ---------------------------------------------------------------- the endings
export type Ending = { id: string; n: number; over: string; title: string; lines: string[]; go: string };
export const ENDINGS: Record<string, Ending> = {
  "12": { id: "12", n: 12, over: "THE TWELFTH STROKE", title: "The chair is still warm.", go: "Take the key",
    lines: ["Perpetua has gone to lie down, for the first time in a hundred years. She left the lamp on, a cup of tea, and the winding key in a hollow that a paw has worn into the wood.", "Next to it her book. Whoever hands her the key has to sign for it, night after night.", "Every line is in the same handwriting. You know it. The last one is dated tomorrow."] },
  "13": { id: "13", n: 13, over: "THE THIRTEENTH STROKE", title: "So it was you.", go: "Let it ring",
    lines: ["Every night you climbed up, signed for the key so that everybody had their hour, kept the last stroke for yourself so that nobody could sell it, and forgot.", "Down in the Hall they never knew what to carve on the thirteenth plinth. They did look at you a lot.", "This time nobody winds it. You let it ring."] },
  all: { id: "all", n: 0, over: "ALL THIRTEEN", title: "The bell is whole.", go: "Stay awake",
    lines: ["Thirteen strokes over Lowbell, one after the other, and nobody holds out a hand.", "The people sleep. The street is full. An hour every night, free of charge, for whoever is awake.", "The keepers want their old jobs back, of course. Wind a night up: they will bring gold."] },
};
/** Which ending is due, if any: first the chair, then the mirror, then the whole bell. */
export function dueEnding(p: Profile): Ending | null {
  const home = homeStrokes(p), seen = bellOf(p).ends ?? [];
  for (const id of ["12", "13"]) if (home.includes(Number(id)) && !seen.includes(id)) return ENDINGS[id];
  return home.length === 13 && !seen.includes("all") ? ENDINGS.all : null;
}
export const sawEnding = (p: Profile, id: string) => { const b = bellOf(p); if (!b.ends?.includes(id)) b.ends = [...(b.ends ?? []), id]; };
