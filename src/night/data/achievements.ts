// Achievements: goals across all runs, checked when a run ends and when the town pays out. They only reward the
// feeling of progress (a toast, a trophy wall); none of them changes the game. Kept in the profile (Profile.feats).
import { FINDS, PAIRS } from "./finds";
import { goldStrokes, homeStrokes, ownKeeps, toldOf } from "./bell";
import { CHAPTERS } from "./tale";
import { LAW_IDS, LAWS } from "./oddnights";
import { NOTES } from "./notes";
import { ENEMIES, TOWER_ONLY } from "./content";
import { SPECIES_IDS } from "../gfx/species";
import type { Profile } from "../game/loot";
import { EPITAPHS, LETTERS, PICTURES, STORIES } from "./placetexts";
import { ERRANDS, QUESTS } from "./quests";
import { MISSION_KINDS } from "./missions";
import { FISH, hasFish } from "./fish";
import { errandsDone, finished as told } from "../game/questbook";

/** Lifetime counters the profile does not keep elsewhere. */
export type Feats = {
  got: Record<string, number>; // achievement id -> when it was earned (ms)
  goldRats?: number; // Golden Rats caught
  cells?: number; // walled-off cells opened in The Depths
  notes?: number[]; // notes from below that were found (index into data/notes)
  kept?: string[]; pairs?: string[]; // lost property carried at least once in The Depths, and the pairs that met (data/finds)
  marks?: string[]; // landmarks ever woken
  bells?: number; // nights in which all five were awake
  dances?: number; // dance floors finished
  pacts?: number; // bargains struck with the idol
  contracts?: number; // contracts claimed at the board
  legendaries?: number; // legendary items carried out
  topLevel?: number; // highest level reached in one run
  topEvos?: number; // most evolutions in one run
  topKills?: number; // most kills in one run
  heat?: Record<string, number>; // best wave per heat
  extracted?: number; // runs that got their loot out
  fullGear?: boolean; // ever ran with all six slots filled
  bestiary?: Record<string, number>; // kills per enemy kind, all runs
  depths?: number; // deepest room in The Depths
  tower?: number; // highest floor of the Tower
  climbs?: number; struck?: number; early?: number; // how often to the very top; bells heard; bells struck before their time
  minutes?: number; jammed?: number; // the missing minute found; Perpetua's key jammed
  work?: number; outwit?: number; // pieces of the night's work finished; keepers beaten at their own games (both for game/wake)
};
export const feats = (p: Profile): Feats => (p.feats ??= { got: {} });

export type Achievement = { id: string; name: string; text: string; need: number; have: (p: Profile, f: Feats) => number; group: string };

const BOSS_KINDS = Object.values(ENEMIES).filter((e) => e.boss && e.kind !== "rival" && !TOWER_ONLY.includes(e.kind)).map((e) => e.kind as string);
const bossName = (k: string) => ENEMIES[k as keyof typeof ENEMIES]?.name ?? k;
const heatWave = (f: Feats, h: number) => f.heat?.[String(h)] ?? 0;
// Being awake is no feat, whether all twelve are from the start or some have been woken: a night played as somebody counts.
const strays = (p: Profile) => SPECIES_IDS.filter((s) => (p.perClass?.[s]?.runs ?? 0) > 0).length;
const straysAt = (p: Profile, w: number) => SPECIES_IDS.filter((s) => (p.perClass?.[s]?.bestWave ?? 0) >= w).length;

const A: Achievement[] = [];
const add = (group: string, id: string, name: string, text: string, need: number, have: Achievement["have"]) => A.push({ id, name, text, need, have, group });

// the night
const finished = (p: Profile) => SPECIES_IDS.reduce((n, s) => n + (p.perClass?.[s]?.runs ?? 0), 0); // runs played to their end
add("The night", "first-night", "Clocked In", "Live through your first thirteenth hour.", 1, (p) => finished(p));
const WAVE_NAMES: Record<number, string> = { 5: "Warming Up", 10: "Night Owl", 15: "Past Midnight", 20: "Night Veteran", 25: "Still Standing", 30: "Dawn Patrol", 40: "Endless Night" };
for (const w of [5, 10, 15, 20, 25, 30, 40]) add("The night", `wave-${w}`, WAVE_NAMES[w], `Reach wave ${w}.`, w, (p) => p.bestWave);
add("The night", "extract-1", "Out with the Goods", "Get your loot out of the city once.", 1, (_, f) => f.extracted ?? 0);
const dawns = (p: Profile) => Object.values(p.perClass ?? {}).filter((r) => r?.dawns);
add("The night", "dawn-1", "First Light", "Beat the Landlord and go home with the sun.", 1, (p) => dawns(p).length);
add("The night", "dawn-12", "Twelve Mornings", "See the sun come up with every Waker.", 12, (p) => dawns(p).length);
add("The night", "dawn-hot", "Red Morning", "See the sun come up on 3x heat.", 3, (p) => Math.max(0, ...dawns(p).map((r) => r!.dawnHeat ?? 0)));
add("The night", "extract-25", "Regular", "Get your loot out 25 times.", 25, (_, f) => f.extracted ?? 0);
add("The night", "runs-100", "Lifer", "Finish 100 nights.", 100, (p) => finished(p));
add("The night", "marks-all", "Sightseeing", "Wake all five landmarks of the city, one night or many.", 5, (_, f) => f.marks?.length ?? 0);
add("The night", "dance", "Last One Standing", "Finish the dance on Neon Row.", 1, (_, f) => f.dances ?? 0);
add("The night", "pal-1", "Not My Department", "Free somebody from a pound wagon.", 1, (p) => Object.keys(p.pals?.bond ?? {}).length);
add("The night", "pal-8", "Full House", "Bring all eight Lost Ones to the Shelter.", 8, (p) => Object.keys(p.pals?.bond ?? {}).length);
add("The night", "pal-bond", "Family", "Win the full trust of one of the Lost Ones.", 6, (p) => Math.max(0, ...Object.values(p.pals?.bond ?? {})));
add("The night", "rival-1", "Whose Block?", "Beat a rival Waker in a duel.", 1, (p) => Object.values(p.rivals ?? {}).reduce((s, r) => s + r!.won, 0));
add("The night", "rival-hands", "Good Hands", "Shake hands with five different rivals.", 5, (p) => Object.values(p.rivals ?? {}).filter((r) => r!.hands > 0).length);
add("The night", "rival-all", "Nobody Left to Ask", "Beat eleven of the twelve Wakers in a duel.", 11, (p) => Object.values(p.rivals ?? {}).filter((r) => r!.won > 0).length);
add("The night", "bell", "The Thirteenth Bell", "Wake all five landmarks in a single night.", 1, (_, f) => f.bells ?? 0);
// fighting
for (const [n, name] of [[1000, "Pest Control"], [10000, "Street Sweeper"], [50000, "Citywide Cleanup"], [250000, "Nobody Left"]] as const) add("Fighting", `kills-${n}`, name, `Take down ${n.toLocaleString("en")} enemies in total.`, n, (p) => p.kills);
add("Fighting", "kills-run-1500", "Crowd Control", "Take down 1,500 enemies in a single run.", 1500, (_, f) => f.topKills ?? 0);
const FOES = Object.values(ENEMIES).filter((e) => !e.boss && !e.structure && e.kind !== "goldrat" && !TOWER_ONLY.includes(e.kind)).map((e) => e.kind as string);
add("Fighting", "bestiary", "Know Your Enemy", "Take down every kind of street enemy at least once.", FOES.length, (_, f) => FOES.filter((k) => (f.bestiary?.[k] ?? 0) > 0).length);
add("Fighting", "goldrat", "Jackpot", "Catch the Golden Rat.", 1, (_, f) => f.goldRats ?? 0);
add("Fighting", "goldrat-10", "Rat Catcher", "Catch the Golden Rat 10 times.", 10, (_, f) => f.goldRats ?? 0);
// bosses
add("Bosses", "boss-1", "Giant Slayer", "Defeat a boss.", 1, (p) => p.bosses.length);
for (const k of BOSS_KINDS) add("Bosses", `boss-${k}`, `Down Goes ${bossName(k)}`, `Defeat ${bossName(k)}.`, 1, (p) => (p.bosses.includes(k) ? 1 : 0));
add("Bosses", "boss-all", "The City Is Ours", "Defeat every boss at least once.", BOSS_KINDS.length, (p) => BOSS_KINDS.filter((k) => p.bosses.includes(k)).length);
// builds
add("Builds", "evo-1", "Evolution", "Evolve a skill.", 1, (_, f) => f.topEvos ?? 0);
add("Builds", "evo-2", "Fully Evolved", "Evolve two skills in one run.", 2, (_, f) => f.topEvos ?? 0);
add("Builds", "level-20", "Seasoned", "Reach level 20 in a run.", 20, (_, f) => f.topLevel ?? 0);
add("Builds", "level-40", "No Ceiling", "Reach level 40 in a run.", 40, (_, f) => f.topLevel ?? 0);
// strays
add("Wakers", "strays-4", "Gang of Four", "Finish a night as 4 different Wakers.", 4, (p) => strays(p));
add("Wakers", "strays-8", "Full Crew", "Finish a night as 8 different Wakers.", 8, (p) => strays(p));
add("Wakers", "strays-12", "Nobody Sleeps", "Finish a night as every one of the 12 Wakers.", 12, (p) => strays(p));
add("Wakers", "versatile", "Versatile", "Reach wave 10 with 6 different Wakers.", 6, (p) => straysAt(p, 10));
add("Wakers", "master-of-all", "Master of All", "Reach wave 20 with all 12 Wakers.", 12, (p) => straysAt(p, 20));
// the depths
add("The Depths", "depths-1", "Down the Drain", "Go down into The Depths.", 1, (_, f) => (f.depths ? 1 : 0));
add("The Depths", "depths-10", "Tunnel Rat", "Reach the 10th room in The Depths.", 10, (_, f) => f.depths ?? 0);
add("The Depths", "bottom-1", "What the Bell Dropped", "Stand at the bottom of the Depths and come back up.", 1, (p) => Object.values(p.perClass ?? {}).filter((r) => r?.bottoms).length);
add("The Depths", "nest-broodmother", "Bad Eggs", "Defeat Mother Murk, the First Nest, on the second floor of The Depths.", 1, (p) => (p.bosses.includes("broodmother") ? 1 : 0));
add("The Depths", "pact-1", "Small Print", "Strike a bargain with the idol.", 1, (_, f) => f.pacts ?? 0);
add("The Depths", "cells-1", "Draughty", "Break into a walled-off cell in The Depths.", 1, (_, f) => f.cells ?? 0);
add("The Depths", "cells-25", "House Hunter", "Break into 25 walled-off cells.", 25, (_, f) => f.cells ?? 0);
add("The Depths", "notes-1", "Dear Whoever", "Find a note from below in a walled-off cell.", 1, (_, f) => f.notes?.length ?? 0);
add("The Depths", "notes-all", "It Knocks When We Are Late", "Find all 15 notes from below.", NOTES.length, (_, f) => f.notes?.length ?? 0);
add("The Depths", "depths-25", "King of the Sewers", "Reach the 25th room in The Depths.", 25, (_, f) => f.depths ?? 0);
// the tower
add("The Tower", "tower-1", "Somebody Winds It Up", "Solve a room in the clock tower.", 1, (_, f) => (f.tower ? 1 : 0));
add("The Tower", "tower-4", "First Landing", "Beat the first keeper of the Tower.", 4, (_, f) => f.tower ?? 0);
add("The Tower", "tower-8", "Four Faces, None of Them Yours", "Beat the second keeper of the Tower.", 8, (_, f) => f.tower ?? 0);
add("The Tower", "tower-13", "The Thirteenth Keeper", "Climb all thirteen floors and beat whoever sits at the top.", 1, (_, f) => f.climbs ?? 0);
add("The Tower", "tower-26", "Once More From the Top", "Climb the Tower to the very top three times.", 3, (_, f) => f.climbs ?? 0);
add("The Tower", "tower-early", "No Time to Waste", "Strike the bell before its time, 50 times.", 50, (_, f) => f.early ?? 0);
add("The Tower", "tower-bells", "It Tolls for You", "Hear the bell of the Tower 169 times.", 169, (_, f) => f.struck ?? 0);
// the clockwork of the Tower
const WORKS = TOWER_ONLY.filter((k) => !ENEMIES[k].boss);
add("Clockwork", "clock-kin", "Batteries Not Included", "Take down every kind of clockwork in the Tower.", WORKS.length, (_, f) => WORKS.filter((k) => (f.bestiary?.[k] ?? 0) > 0).length);
add("Clockwork", "clock-regulator", "Objection to the Hour", "Bring down ten Regulators.", 10, (_, f) => f.bestiary?.regulator ?? 0);
add("Clockwork", "clock-dealer", "No Refunds", "Catch 13 Second-Hand Dealers.", 13, (_, f) => f.bestiary?.secondhand ?? 0);
add("Clockwork", "clock-winder", "Who Winds Whom", "Beat Perpetua, who winds it up every night.", 1, (p) => (p.bosses.includes("winder") ? 1 : 0));
add("Clockwork", "clock-jam", "Spanner", "Stand where Perpetua was and jam her key, five times.", 5, (_, f) => f.jammed ?? 0);
add("Clockwork", "clock-minute", "The Minute That Is Missing", "Find the minute nobody counts.", 1, (_, f) => f.minutes ?? 0);
// heat
for (const [h, name] of [[1.5, "Turning Up"], [2, "Hot Night"], [3, "Inferno"]] as const) add("Heat", `heat-${h}`, name, `Reach wave 15 on ${h}x heat.`, 15, (_, f) => heatWave(f, h));
// loot and town
add("Loot & town", "full-gear", "Dressed to Kill", "Run with all six gear slots filled.", 1, (_, f) => (f.fullGear ? 1 : 0));
add("Loot & town", "legendary", "Legend Found", "Carry a legendary item out of the city.", 1, (_, f) => f.legendaries ?? 0);
add("Loot & town", "legendary-10", "Collector", "Carry out 10 legendary items.", 10, (_, f) => f.legendaries ?? 0);
add("Loot & town", "contract-1", "Fixer's Friend", "Claim a contract at the board.", 1, (_, f) => f.contracts ?? 0);
add("Loot & town", "contract-30", "On the Payroll", "Claim 30 contracts.", 30, (_, f) => f.contracts ?? 0);
add("Loot & town", "caps-10000", "Fat Wallet", "Hold 10,000 caps at once.", 10000, (p) => p.caps);
// the open world (game/spots, game/skate)
const noted = (p: Profile, k: string) => p.world?.notes?.filter((n) => n.startsWith(k)).length ?? 0;
add("Out there", "world-stamps", "Thirteen Times Inked", "Fill every page of the Waker Passport.", 13, (p) => p.world?.stamps.length ?? 0);
add("Out there", "world-toys", "Whose Is This?", "Find all 16 lost toys for the garden of the Shelter.", 16, (p) => p.world?.toys.length ?? 0);
add("Out there", "world-lanterns", "The Whole Valley", "Light all nine stone lanterns of Blossom Springs.", 9, (p) => p.world?.lit.filter((l) => l !== "valley").length ?? 0);
add("Out there", "world-graves", "One Cat", "Read all eight old stones in Nine Lives Cemetery.", EPITAPHS.length, (p) => noted(p, "grave:"));
add("Out there", "world-boat", "Running Late", "Turn on the lighthouse until somebody comes home.", 3, (p) => p.world?.tags.boat ?? 0);
add("Out there", "world-letters", "Dear Heron", "Read every letter the sea brings.", LETTERS.length, (p) => noted(p, "letter:"));
add("Out there", "world-stories", "Until the Embers", "Stay to the end of every fire's story.", STORIES.length, (p) => noted(p, "story:"));
add("Out there", "world-sky", "Joined-Up Stars", "Find every picture in the sky over Moon Meadow.", PICTURES.length, (p) => noted(p, "sky:"));
add("Out there", "world-choir", "Sung Back", "Play the wood a tune it can remember.", 1, (p) => (p.world?.notes?.includes("choir") ? 1 : 0));
add("Out there", "world-line", "Still Standing On It", "Land your first line of tricks on the skateboard.", 1, (p) => ((p.world?.best ?? 0) > 0 ? 1 : 0));
// the five waters of Rope's End (data/fish)
const pulled = (p: Profile, of = FISH) => (p.world ? of.filter((q) => hasFish(p.world!, q.id)).length : 0), GREAT = FISH.filter((q) => q.shade === "toll"), STILL = FISH.filter((q) => q.shade === "still");
add("Rope's End", "fish-1", "Something Is Pulling Back", "Pull anything out of the water at Rope's End.", 1, (p) => pulled(p));
add("Rope's End", "fish-13", "Thirteen on a Rope", "Pull 13 different things out of the water.", 13, (p) => pulled(p));
add("Rope's End", "fish-25", "What the Water Kept", "Fill every page of the fish book.", FISH.length, (p) => pulled(p));
add("Rope's End", "fish-still", "It Did Not Put Up a Fight", "Pull out all five things that do not swim.", STILL.length, (p) => pulled(p, STILL));
add("Rope's End", "fish-great", "They Swallowed the Hours", "Meet the great one of every water.", GREAT.length, (p) => pulled(p, GREAT));
add("Rope's End", "fish-long", "We Need a Longer Pier", "Pull out something longer than two metres.", 200, (p) => Math.max(0, ...Object.values(p.world?.fish ?? {}).map((q) => Math.floor(q[1]))));
add("Rope's End", "fish-100", "Rope Burn", "Pull 100 things out of the water.", 100, (p) => Object.values(p.world?.fish ?? {}).reduce((n, q) => n + q[0], 0));
// lost property (data/finds)
add("Lost property", "kept-1", "Finders", "Pick up something the water kept.", 1, (_, f) => f.kept?.length ?? 0);
add("Lost property", "kept-18", "Half the Shelf", "Carry 18 different things the water kept, over any number of dives.", 18, (_, f) => f.kept?.length ?? 0);
add("Lost property", "kept-all", "Returned to Owner", "Carry every single thing the water kept.", FINDS.length, (_, f) => f.kept?.length ?? 0);
add("Lost property", "pairs-1", "They Have Met", "Carry two finds that know each other.", 1, (_, f) => f.pairs?.length ?? 0);
add("Lost property", "pairs-all", "The Matchmaker", "Introduce all 15 pairs.", PAIRS.length, (_, f) => f.pairs?.length ?? 0);
// the bell (data/bell)
for (const id of LAW_IDS) add("The Orders", `odd-${id}`, LAWS[id].name, `${LAWS[id].goal.replace(/\.$/, "")} in the odd night "${LAWS[id].name}".`, 1, (p) => (p.odd?.[id]?.done ? 1 : 0));
add("The Orders", "odd-all", "House Rules", "Reach the goal of all eight odd nights.", LAW_IDS.length, (p) => LAW_IDS.filter((id) => p.odd?.[id]?.done).length);
add("The Orders", "tonight-1", "Punctual", "Take Tonight's Order once.", 1, (p) => p.tonight?.days ?? 0);
add("The Orders", "tonight-13", "The Usual", "Take Tonight's Order on thirteen different days.", 13, (p) => p.tonight?.days ?? 0);
add("The Bell", "bell-1", "A Start", "Bring the first stroke home to the bell.", 1, (p) => homeStrokes(p).length);
add("The Bell", "bell-7", "Half Past", "Bring seven strokes home.", 7, (p) => homeStrokes(p).length);
add("The Bell", "bell-13", "Free of Charge", "Bring all thirteen strokes home.", 13, (p) => homeStrokes(p).length);
add("The Bell", "bell-gold", "They Asked for It", "Turn all thirteen strokes to gold.", 13, (p) => goldStrokes(p).length);
add("The Bell", "tale-1", "It Rang", "Hear what Rascal has to say about the first stroke.", 1, (p) => toldOf(p));
add("The Bell", "tale-6", "Whoever Was Awake", "Hear the story of the thirteen tolls to its end.", CHAPTERS.length, (p) => toldOf(p));
add("The Bell", "bell-keeps", "Deep Pockets", "Find all ten keepsakes.", 10, (p) => ownKeeps(p).length);
add("The Bell", "bell-hour", "The Thirteenth Hour", "Wear clockwork, tidework and neonwork at once.", 3, (p) => new Set(p.stash.filter((i) => i.works && Object.values(p.equipped).includes(i.id)).map((i) => i.works)).size);
// The people of the town (data/quests) and those by the road up in the city (data/missions).
const jobs = (p: Profile) => Object.values(p.quests?.jobs ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0);
add("Lowbell", "story-1", "Somebody Asked", "See the first story of the town through to its end.", 1, (p) => told(p).length);
add("Lowbell", "story-5", "One of Us", "See five stories of the town through to their end.", 5, (p) => told(p).length);
add("Lowbell", "story-all", "Everybody's Business", "See every story of the town through to its end.", QUESTS.length, (p) => told(p).length);
add("Lowbell", "small-5", "Nobody Asked", "Put five small things right around the town.", 5, errandsDone);
add("Lowbell", "small-all", "Not One Left Lying", "Put every small thing right around the town.", ERRANDS.length, errandsDone);
add("Lowbell", "road-1", "Got a Minute?", "Help somebody by the road, up in the city.", 1, jobs);
add("Lowbell", "road-25", "Known on Every Corner", "Help people by the road 25 times.", 25, jobs);
add("Lowbell", "road-kinds", "All Kinds of People", "Help every kind of person by the road once.", MISSION_KINDS.length, (p) => MISSION_KINDS.filter((k) => p.quests?.jobs?.[k]).length);
export const ACHIEVEMENTS = A;

/** Marks every newly reached achievement as earned and returns them. */
export function checkAchievements(p: Profile, now = Date.now()): Achievement[] {
  const f = feats(p), fresh: Achievement[] = [];
  if (f.got["boss-broodmother"]) f.got["nest-broodmother"] ??= f.got["boss-broodmother"]; // two trophies shared one id until 26.12.: who has one has both
  for (const a of A) if (!f.got[a.id] && a.have(p, f) >= a.need) { f.got[a.id] = now; fresh.push(a); }
  return fresh;
}

/** What a finished run adds to the lifetime counters. */
export type RunFeats = { stage?: string; floor?: number; climbs?: number; struck?: number; early?: number; minutes?: number; jammed?: number; work?: number; outwit?: number; killsBy?: Record<string, number>; level: number; evos: number; kills: number; heat: number; wave: number; goldRats: number; cells?: number; marks?: string[]; bell?: boolean; dances?: number; pacts?: number; extracted: boolean; legendaries: number; fullGear: boolean };
export function recordFeats(p: Profile, r: RunFeats) {
  const f = feats(p);
  f.topLevel = Math.max(f.topLevel ?? 0, r.level);
  f.topEvos = Math.max(f.topEvos ?? 0, r.evos);
  f.topKills = Math.max(f.topKills ?? 0, r.kills);
  f.goldRats = (f.goldRats ?? 0) + r.goldRats;
  f.cells = (f.cells ?? 0) + (r.cells ?? 0);
  f.pacts = (f.pacts ?? 0) + (r.pacts ?? 0);
  if (r.work) f.work = (f.work ?? 0) + r.work;
  if (r.outwit) f.outwit = (f.outwit ?? 0) + r.outwit;
  if (r.marks?.length) f.marks = [...new Set([...(f.marks ?? []), ...r.marks])];
  if (r.bell) f.bells = (f.bells ?? 0) + 1;
  if (r.dances) f.dances = (f.dances ?? 0) + r.dances;
  if (r.extracted) { f.extracted = (f.extracted ?? 0) + 1; f.legendaries = (f.legendaries ?? 0) + r.legendaries; }
  if (r.fullGear) f.fullGear = true;
  if (r.stage === "depths") f.depths = Math.max(f.depths ?? 0, r.wave);
  if (r.stage === "tower") { f.tower = Math.max(f.tower ?? 0, r.floor ?? 0); f.climbs = (f.climbs ?? 0) + (r.climbs ?? 0); f.struck = (f.struck ?? 0) + (r.struck ?? 0); f.early = (f.early ?? 0) + (r.early ?? 0); if (r.minutes) f.minutes = (f.minutes ?? 0) + r.minutes; if (r.jammed) f.jammed = (f.jammed ?? 0) + r.jammed; }
  if (r.killsBy) { const b = (f.bestiary ??= {}); for (const [k, n] of Object.entries(r.killsBy)) b[k] = (b[k] ?? 0) + n; }
  if (r.stage !== "depths" && r.stage !== "tower") f.heat = { ...f.heat, [String(r.heat)]: Math.max(heatWave(f, r.heat), r.wave) };
}
