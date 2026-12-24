// What the water kept: everything one can pull out of the five waters of Rope's End, the harbour on the beach. What the bell shakes loose sinks, and
// whatever lives down there has eaten a little of it, so every one of them keeps a beat of its own. The rod is a bell rope: one
// pulls when the beat arrives (game/fishing). Nothing here touches a run; it is a book, a tank and a few floats.
import type { WorldSave } from "../world/places";

export type WaterId = "canal" | "stream" | "sea" | "marsh" | "ice";
export const WATERS: Record<WaterId, { name: string; line: string }> = {
  canal: { name: "Harbour basin", line: "Everything the town drops comes down the canal and ends up here. Some of it learned to swim on the way." },
  stream: { name: "Tide mill", line: "The water goes through the wheel twice a night and comes out dizzy." },
  sea: { name: "The deep end", line: "It has more of everything, and gives back what it does not like." },
  marsh: { name: "Weed bank", line: "Here the marsh leaks into the sea. Neither of them has apologised." },
  ice: { name: "Stranded floe", line: "It came down from the Cold Store for a holiday and ran aground. It is still deciding." },
};
/** How it looks from above, and so what one throws at. `still` lies on the ground and does not come by itself; `toll` shines. */
export type Shade = "small" | "broad" | "long" | "still" | "toll";
export type Fish = {
  id: string; name: string; water: WaterId; shade: Shade;
  /** Told before one has it: where to throw, or what it is like. */
  hint: string;
  /** What there is to say once it hangs on the line. */
  line: string;
  /** From the smallest to the largest, in centimetres. */
  size: [number, number];
  /** Seconds from one beat to the next, over and over. */
  beat: number[];
  /** How many clean pulls it takes. */
  pulls: number;
};
const f = (id: string, water: WaterId, shade: Shade, name: string, size: [number, number], beat: number[], pulls: number, hint: string, line: string): Fish => ({ id, water, shade, name, size, beat, pulls, hint, line });
export const FISH: Fish[] = [
  f("penny", "canal", "small", "Penny bream", [6, 14], [1.1], 4, "Small shadows, close to the planks.", "Worth exactly one. Nobody can agree on one what."),
  f("tabby", "canal", "broad", "Tabby perch", [18, 34], [0.8, 1.2], 5, "A broad shadow that turns round for anything that falls in.", "Striped like the cats above it. Both sides deny it."),
  f("neon", "canal", "long", "Sign eel", [50, 96], [0.7, 0.7, 1.4], 6, "Long and thin. It likes the light that falls off the shop signs.", "Has eaten most of a shop sign. On a good night you can read OPEN."),
  f("doorbell", "canal", "still", "A doorbell", [9, 9], [1.5], 4, "Something lies on the ground and does not swim.", "It still works. Somewhere a door is not being answered."),
  f("bus", "canal", "toll", "The night bus", [140, 190], [0.6, 0.6, 0.6, 1.5], 9, "Comes once the others of this water have told it about you.", "Swallowed the stroke of one, and stops wherever somebody waits. Mind the step."),

  f("acorn", "stream", "small", "Acorn minnow", [4, 9], [1.0], 4, "Little ones, all facing the same way.", "Fell off a tree far upstream and has kept going ever since."),
  f("miller", "stream", "broad", "Miller's trout", [24, 48], [0.9, 0.9, 1.3], 5, "It stands in front of the wheel and pretends to be a stone.", "Dusty in the middle of the sea. Will not discuss the mill."),
  f("ribbon", "stream", "long", "Ribbon loach", [30, 62], [0.6, 1.2], 6, "A long one that lies in the current like something lost.", "Somebody's hair came undone, and this is what became of it."),
  f("teapot", "stream", "still", "A teapot", [16, 16], [1.4], 4, "Under the mill something round has not moved for years.", "Still warm."),
  f("oldmill", "stream", "toll", "Grandmother Wheel", [90, 130], [0.75, 0.75, 1.6], 9, "Comes once the others of this water have told it about you.", "Swallowed the stroke of four, and has gone round in circles since. She says it is good for the back."),

  f("sole", "sea", "small", "Sandpaper sole", [12, 26], [1.15], 4, "Small and flat, over the light sand.", "Lies on one side and has the other side's eyes as well."),
  f("clerk", "sea", "broad", "Pinstripe mackerel", [22, 40], [0.7, 1.1], 6, "They hurry. Throw ahead of them.", "Dressed for the office. There is no office."),
  f("ladder", "sea", "long", "Rope ladder eel", [80, 150], [0.55, 0.55, 1.3], 7, "Long, and never in a straight line.", "Has rungs. Do not ask where it goes up to."),
  f("snowglobe", "sea", "still", "A snow globe", [11, 11], [1.5], 4, "It lies where the planks end and catches the light.", "The town, as it was. Somebody very small waves from the bridge."),
  f("lighthouse", "sea", "toll", "The second lighthouse", [170, 240], [0.8, 0.5, 0.5, 1.6], 10, "Comes once the others of this water have told it about you.", "Swallowed the stroke of nine and shines with it. Ships are advised not to trust this one."),

  f("choir", "marsh", "small", "Choir tadpole", [3, 7], [0.9], 4, "Many small ones. The third from the left is flat.", "Sings the low part. Will be a frog as soon as somebody asks."),
  f("moss", "marsh", "broad", "Moss carp", [30, 66], [1.0, 1.0, 1.6], 6, "A broad one with something growing on its back.", "There is a small garden on it. It is better kept than yours."),
  f("nettle", "marsh", "long", "Nettle pike", [60, 118], [0.5, 1.0], 7, "Long, green, and already looking at you.", "A. Nettle says that they are not related. She said it twice."),
  f("gramophone", "marsh", "still", "A gramophone horn", [40, 40], [1.4], 5, "Now and then a bubble comes up, in time.", "Hold it to your ear and you hear the marsh. Hold it to the marsh and it hears you."),
  f("wispfish", "marsh", "toll", "The ferryman", [110, 160], [0.65, 0.65, 0.65, 1.5], 9, "Comes once the others of this water have told it about you.", "Swallowed the stroke of eleven. It carries a light in front of itself and has never once arrived."),

  f("sprat", "ice", "small", "Window sprat", [5, 10], [1.05], 4, "Little ones under the ice, clear as glass.", "You can see what it had for supper. It was another window sprat."),
  f("mitten", "ice", "still", "A mitten", [14, 14], [1.4], 4, "Something soft lies right under the hole.", "Dry inside. The other one is still looking for it."),
  f("woolly", "ice", "broad", "Woolly char", [26, 52], [0.85, 1.25], 6, "A broad one that is in no hurry. It is dressed for this.", "Grows a coat in winter and leaves it on in case."),
  f("icicle", "ice", "long", "Icicle gar", [44, 88], [0.6, 0.6, 1.2], 7, "Long and pointed. It hangs under the ice, nose down.", "Do not lick it. Somebody always does."),
  f("grandfather", "ice", "toll", "Grandfather Frost-Below", [120, 170], [0.9, 0.6, 1.7], 10, "Comes once the others of this water have told it about you.", "Swallowed the stroke of six and lay down on it. The hole was his. He wanted to see who it was."),
];
export const FISH_OF = Object.fromEntries(FISH.map((q) => [q.id, q])) as Record<string, Fish>;
export const fishOf = (w: WaterId) => FISH.filter((q) => q.water === w);

// ---- the book: how many of each, and the largest
export type FishLog = Record<string, [number, number]>;
export const caught = (w: WorldSave): FishLog => w.fish ?? {};
export const hasFish = (w: WorldSave, id: string) => !!w.fish?.[id];
export const fishCount = (w: WorldSave) => FISH.filter((q) => hasFish(w, q.id)).length;
/** The great one of a water comes once somebody has met all the others there. */
export const wellKnown = (w: WorldSave, water: WaterId) => fishOf(water).every((q) => q.shade === "toll" || hasFish(w, q.id));
/** Writes a catch into the book. */
export function keep(w: WorldSave, id: string, cm: number): { fresh: boolean; record: boolean } {
  const log = (w.fish ??= {}), q = log[id]; if (!q) { log[id] = [1, cm]; return { fresh: true, record: false }; }
  const record = cm > q[1]; log[id] = [q[0] + 1, Math.max(q[1], cm)]; return { fresh: false, record };
}
/** Half of all are close to the middle; the largest are rare. */
export const sizeOf = (q: Fish, a: number, b: number) => Math.round((q.size[0] + (q.size[1] - q.size[0]) * Math.min(1, (a + b) / 2 + (a > 0.94 ? 0.18 : 0))) * 10) / 10;

// ---- what swims on top
export type FloatId = "cork" | "duck" | "lantern" | "paper" | "bell" | "moon";
export const FLOATS: { id: FloatId; name: string; need: number; line: string }[] = [
  { id: "cork", name: "Cork", need: 0, line: "Red above, white below, no questions." },
  { id: "duck", name: "Small duck", need: 4, line: "The canal ducks do not know what to say." },
  { id: "paper", name: "Paper boat", need: 8, line: "Folded from an old timetable. It is on time." },
  { id: "lantern", name: "Floating lantern", need: 13, line: "Lets the fish read." },
  { id: "bell", name: "Tiny bell", need: 18, line: "Rings when somebody is at the door." },
  { id: "moon", name: "Half a moon", need: 25, line: "The other half is where it belongs." },
];
export const floatOf = (w: WorldSave): FloatId => { const q = FLOATS.find((x) => x.id === w.float); return q && fishCount(w) >= q.need ? q.id : "cork"; };

/** What somebody says to themselves when nothing comes of it. */
export const EARLY = ["It was only tasting", "Too early", "It has noticed you noticing", "Not yet"];
export const LATE = ["It has eaten and left", "Too late", "It says thank you", "Gone, with the crumb"];
export const LOST = ["It had other plans", "Off it goes", "It keeps its own time", "Next time, on the beat"];
