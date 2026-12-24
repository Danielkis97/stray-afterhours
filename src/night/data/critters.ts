// Who else is awake: the animals of the open world (their lives are in game/life.ts) as the passport knows them, and what one
// may carry once the page of a region is full. Nothing here touches a run.
import type { RegionId, WorldSave } from "../world/places";
import { pageFacts } from "./placetexts";
import { fishCount, fishOf, hasFish, WATERS, type WaterId } from "./fish";

export type CritterId = "cat" | "sparrow" | "pigeon" | "hedgehog" | "duck" | "fox" | "koi" | "bather" | "crow" | "ghost" | "owl" | "squirrel" | "bat" | "rabbit" | "moth" | "crab" | "gull" | "deep" | "frog" | "wisp";
export type Critter = {
  id: CritterId; name: string; region: RegionId;
  /** Its habit, told before one has met it: enough to find it. */
  hint: string;
  /** What there is to say once one has. */
  note: string;
};
const c = (id: CritterId, name: string, region: RegionId, hint: string, note: string): Critter => ({ id, name, region, hint, note });
export const CRITTERS: Critter[] = [
  c("cat", "Roof cat", "market", "Look up. The warm places over the stalls are taken.", "It saw you first. It will not bring it up."),
  c("sparrow", "Sparrow", "market", "Small, brown and many. They stay where the crumbs fall.", "One startles, all leave. The boldest is back first, and it is always the same one."),
  c("pigeon", "Pigeon", "plaza", "Crosses the plaza on foot, as if it had an appointment.", "Has sat on every roof in Lowbell and recommends none of them."),
  c("hedgehog", "Hedgehog", "plaza", "Between the rails and the water, on the same round every night.", "Rolls up when wheels come. Unrolls for anybody who can wait."),
  c("duck", "Duck family", "canal", "Two grown ones and a great many children, where the canal is widest.", "He pretends to know the way. She knows the way."),
  c("fox", "Snow fox", "frost", "Crosses the snow when nothing moves. Stand still for longer than feels sensible.", "It hunts by ear. It heard you arrive, and decided that you were weather."),
  c("koi", "Koi", "springs", "They keep to the middle of the pond. Whoever waits at the edge gets company.", "The white one is the oldest. It lets the others go first and still eats most."),
  c("bather", "The bather", "springs", "Asleep on a warm stone, close to the steam.", "Came for one bath, years ago. Has not found a reason to dry off."),
  c("crow", "Crow", "graves", "Six of them share one dead tree. They keep count of who comes by.", "They never forget a face. Yours is down as quiet."),
  c("ghost", "Small ghost", "graves", "Nobody in a hurry has ever seen one.", "It only wanted somebody to sit next to."),
  c("owl", "Old owl", "woods", "High up beside the hollow giant, for as long as anyone remembers.", "Changes its branch without a sound. If you felt a draught, that was it."),
  c("squirrel", "Squirrel", "woods", "At the foot of a tree until you come, then round the back of it.", "Has buried a thousand nuts and knows where nine of them are."),
  c("bat", "Bat", "heights", "Round the lamps of the heights, where the moths are.", "Steers by its own voice. You cannot hear it. It thinks you are rude."),
  c("rabbit", "Rabbit", "meadow", "Three holes in the grass, and somebody who thumps when you hurry.", "The one that looked out first is on watch. It has been on watch since spring."),
  c("moth", "Dusk moth", "meadow", "Sits on white flowers until a better light comes past.", "It does not want the light. It wants to know who left it on."),
  c("crab", "Crab", "beach", "Holes in the wet sand, open while nobody stamps.", "Two of them have not been on speaking terms for years. They meet daily to say so."),
  c("gull", "Gull", "beach", "Loud, white and sure that your supper is its own.", "It has never stolen anything. Things were simply left near it."),
  c("deep", "The big one", "beach", "Stand at the very end of the pier. Longer. A little longer.", "It passed underneath and took no notice, which is the nicest thing it could do."),
  c("frog", "Frog", "marsh", "They sing until somebody walks, and begin again when somebody stops.", "The first voice always asks. The others only agree."),
  c("wisp", "Marsh light", "marsh", "Always a little way ahead. Running does not help.", "It was leading you somewhere. It would have been politer to say so."),
];
export const CRITTER = Object.fromEntries(CRITTERS.map((q) => [q.id, q])) as Record<CritterId, Critter>;
/** Which of them a picture of gfx/lifeart belongs to. */
const OF: Record<string, CritterId> = { sparrow: "sparrow", pigeon: "pigeon", gull: "gull", crow: "crow", owl: "owl", owlfly: "owl", hen: "duck", drake: "duck", duckling: "duck", rabbit: "rabbit", squirrel: "squirrel", climber: "squirrel", hedgehog: "hedgehog", frog: "frog", crab: "crab", fox: "fox", bat: "bat", moth: "moth" };
export const critterOf = (kind: string): CritterId | null => OF[kind] ?? (kind.startsWith("cat") ? "cat" : null);
export const met = (w: WorldSave, id: CritterId) => !!w.critters?.includes(id);
export const crittersOf = (r: RegionId) => CRITTERS.filter((q) => q.region === r);

/** What the people of a region lend to whoever has filled its page: one of the things they hold themselves (gfx/walker_props). */
export const KEEPSAKES: Record<RegionId, { held: string; say: string }> = {
  hall: { held: "duster", say: "Rascal lends you the second best duster" },
  plaza: { held: "coin", say: "Bram owes you a coin and pays" },
  market: { held: "lid", say: "Mortimer gives you a lid, no extra" },
  workshop: { held: "wrench", say: "Fuse has a wrench to spare" },
  canal: { held: "pole", say: "Rook leaves you a lamplighter's pole" },
  frost: { held: "shovel", say: "Gasket hands you a shovel" },
  springs: { held: "towels", say: "Pumice trusts you with the towels" },
  graves: { held: "flowers", say: "Digby cuts you some night flowers" },
  woods: { held: "stick", say: "acorn found you a very good stick" },
  heights: { held: "brush", say: "N. Grind passes you the brush, darling" },
  meadow: { held: "can", say: "Barley lets you do the watering" },
  beach: { held: "shell", say: "Urchin salutes and gives you a shell" },
  marsh: { held: "bottle", say: "A. Nettle has filled you a bottle. Do not ask" },
};
/** Everything there is to finish in a region besides the stamp. `toys`: the numbers of the lost toys that lie there. */
export function pageOf(id: RegionId, w: WorldSave, toys: number[]): [string, number, number][] {
  const out = pageFacts(id, w), live = crittersOf(id);
  if (id === "hall") out.push(["Who else is awake", CRITTERS.filter((q) => met(w, q.id)).length, CRITTERS.length]);
  if (id === "plaza") out.push(["Stamps in this book", w.stamps.length, Object.keys(KEEPSAKES).length]);
  if (id === "beach") out.push(["Waters with a bite", (Object.keys(WATERS) as WaterId[]).filter((q) => fishOf(q).some((x) => hasFish(w, x.id))).length, Object.keys(WATERS).length]);
  if (toys.length) out.push(["Lost toys", toys.filter((n) => w.toys.includes(String(n))).length, toys.length]);
  if (live.length) out.push(["Awake here", live.filter((q) => met(w, q.id)).length, live.length]);
  return out;
}
export const pageFull = (id: RegionId, w: WorldSave, toys: number[]) => w.stamps.includes(id) && pageOf(id, w, toys).every(([, n, m]) => n >= m);
/** The things lent out so far, as ids of what a hand can hold. Kept in the save, so that a page that grows takes nothing back. */
export const lent = (w: WorldSave) => (Object.keys(KEEPSAKES) as RegionId[]).filter((r) => w.notes?.includes(`gift:${r}`)).map((r) => KEEPSAKES[r].held).concat(fishCount(w) >= ROD_AT ? ["rod"] : []);
/** So many different things out of the water, and the rod is yours to carry home. */
export const ROD_AT = 10;
