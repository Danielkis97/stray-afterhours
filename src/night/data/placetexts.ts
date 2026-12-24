// What there is to read and to hear in the open world. Every line was left by somebody for a reason, and it belongs to the
// one story that the inhabitants tell (data/folk): the old cat with eight graves who keeps the light on, her sister who is
// running late, the brothers and their goose. Words only; game/spots shows them and lets things answer.
//
// For the map: a Spot of kind "read" names its text with `text`: "grave-0" .. "grave-7" are EPITAPHS, everything else is a
// key of NOTICES. The town's notice board ("board") is put together from what the player has done (boardNotes).
import type { RegionId, WorldSave } from "../world/places";

/** What comes back for a moment when a stone is read (gfx/spotart): eight memories of the same cat. */
export type GhostAct = "stairs" | "storm" | "fire" | "step" | "ladder" | "saucers" | "matches" | "window" | "ninth";
export type Epitaph = { name: string; text: string; from: string; act: GhostAct; stone: number };
const E = (stone: number, act: GhostAct, name: string, text: string, from: string): Epitaph => ({ name, text, from, act, stone });
/** `stone` is the w_tomb variant the words were written for. */
export const EPITAPHS: Epitaph[] = [
  E(8, "stairs", "The Keeper's Cat", "She was never the keeper's. She only liked the stairs.", "the old harbour"),
  E(4, "storm", "Storm", "Named after the night she came. It was the same wind on the night she went, and the lamp stayed on for both.", "the ferrymen"),
  E(7, "fire", "Old Smoky", "The fire took the curtains, the logbook and her. It did not get the lamp.", "the fire watch"),
  E(0, "step", "Fourth Step", "We never learned her name. We did mend the step.", "the carpenters"),
  E(5, "ladder", "Captain No", "She was asked to come down. She was asked very nicely.", "the rescue boat"),
  E(6, "saucers", "Everybody's", "Twelve of us came to say goodbye. Each of us had thought we were the only one feeding her.", "Harbour Street"),
  E(1, "matches", "Matches", "Went up with a full box in a high wind. Nobody who knew her was surprised.", "the lamp oil shop"),
  E(2, "window", "Hattie", "Went out at ten, as always. The kitchen window is still open. It is cold in here and I do not care.", "J."),
];
/** Under the text of every stone: the same print. What one notices about it, by how many one has read. */
export const PAW_NOTES = ["Under it, a paw print.", "Under it, a paw print. The left toe has a nick.", "The same print as on the other two.", "The same print again.", "Again the nick in the left toe.", "It is the same paw. It is always the same paw.", "Seven names. One paw.", "Eight stones, eight names, one paw. So who is lying here?"];
export const NINTH_PLOT: Epitaph = E(-1, "ninth", "The ninth plot", "Paid for. Raked on Tuesdays. Nobody has come to use it.", "Digby");

/** Notes and signs. More than one hand means that somebody answered. */
export type Notice = { title: string; lines: { text: string; from?: string }[]; on: "wood" | "paper" };
const N = (on: Notice["on"], title: string, ...lines: [string, string?][]): Notice => ({ title, on, lines: lines.map(([text, from]) => ({ text, from })) });
export const NOTICES: Record<string, Notice> = {
  delivery: N("paper", "Delivery note", ["Forty blocks of ice, one bicycle. To: Big Cheese, Old Subway. He pays on Thursday.", "Dispatch"], ["It is Thursday.", "Dispatch"], ["It has been Thursday for six years. The bicycle would like to go home.", "Gasket"]),
  bath: N("wood", "House rules", ["1. Shoes off. 2. Weapons left, worries right. 3. The ninth hook is taken."], ["My mother lit all nine lanterns before the first guest came, and the whole valley waited for it. My knees say six. If yours are younger: please.", "Pumice"]),
  stones: N("wood", "Three stones", ["The prints go round the first stone, then the second, then the third, and back to the first. Whoever it was is still walking."], ["Walked along for a while. Good company.", "Hush"]),
  notice: N("wood", "City notice", ["This basin is closed."], ["So is the city hall. We checked."], ["NANA DROPPED IN HERE, AGED 71, AND LANDED IT"]),
  card: N("paper", "Supper on Sunday", ["Both of you. At the same table. I have had it made longer.", "Mother"], ["I will come if he comes.", "Barley"], ["I will come if he comes.", "Rusk"]),
  log: N("paper", "Log of the Second Helping", ["Fog. A light to starboard, very pretty. We are following it."], ["There are eleven lights now. None of them is a harbour."], ["All off, all wet. One passenger took the small boat and rowed on. Grey, no hat, would not be told. Somebody is waiting for her, she says, and he must not melt."]),
  harbour: N("wood", "Rope's End", ["1. Throw NEXT to a shadow. Not on it. You would not like that either. 2. A nibble is not a bite. 3. The string is a bell rope. The fish rings, and you pull when it gets to you. 4. They go back in. Unless they want to see the town.", "Urchin, Harbour Master"], ["What are the ones that lie still?", "Pim"], ["Things. They bite too.", "Urchin"]),
  witch: N("wood", "Crooked sign", ["HERBALIST. There are no witches here. If the hut is gone, it will be back by four.", "Aunt Nettle"], ["Plank ninety lies.", "Wader"]),
};
/** The notice board on the plaza talks about what you did. */
export function boardNotes(w: WorldSave): Notice {
  const n: [string, string?][] = [], back = w.toys.length, boat = w.tags.boat ?? 0;
  if (boat >= 3) n.push(["Arrived: one boat, one suitcase, forty years late. I have it in writing.", "Urchin, Harbour Master"]);
  else if (boat > 0) n.push(["To whoever turned on the big light: my bedroom faces the sea. It is wonderful. Never stop.", "a neighbour"]);
  if (w.lit.includes("valley")) n.push(["Found in my soup tonight: petals. From the SPRINGS.", "Gravy"]);
  if (w.notes?.includes("bell")) n.push(["The bell rang. My dog barked at nothing for an hour, and then he wagged.", "a neighbour"]);
  if (w.tags.wall) n.push(["To the artist at the free wall: one eye is higher than the other. Leave it.", "Drizzle"]);
  const bare = [w.tags["wall:workshop"] ? "" : "behind Workshop Row", w.tags["wall:canal"] ? "" : "on the canal quay, between the gates"].filter(Boolean);
  if (w.tags.wall && bare.length) n.push([`There ${bare.length > 1 ? "are two more walls" : "is one more wall"} nobody minds: ${bare.join(", and ")}. Bring your own can.`, "Drizzle"]);
  if (!n.length) n.push(["Lost: one oil can. Found: one oil can. Whoever you are, you were very quick.", "Barrow"]);
  const toys: [string, string] = [back >= 16 ? "All sixteen toys are back. We counted twice. Come and watch their faces." : back ? `${back === 1 ? "One toy is" : `${back} toys are`} back, ${16 - back} still out there. Come and watch their faces.` : "Gone from the garden: sixteen toys, all of them chewed. No reward. But bring one and watch their faces.", "the Shelter"];
  return N("paper", "What the town is saying", toys, ...n.slice(0, 2));
}

/** The lost toys, by the variant of w_toy: what they are called, and where they have been. */
export const TOYS: { name: string; line: string }[] = [
  { name: "Captain Quack", line: "Frozen into a puddle. Still smiling." },
  { name: "The good ball", line: "There were others. This was the good one." },
  { name: "Half a jumper", line: "Somebody wanted it back. Somebody else disagreed." },
  { name: "Buried treasure", line: "Buried for later. Then they built a tea house on it." },
  { name: "Mister Fish", line: "He squeaks when you hug him. Out here nobody minded." },
  { name: "Grey Mouse", line: "Her tail has been sewn back on four times." },
  { name: "The one that flew too far", line: "Thrown on a Sunday. They searched until Wednesday." },
  { name: "Tug rope", line: "It takes two. That was the whole idea." },
  { name: "Number Seven", line: "Won every race on the kitchen floor." },
  { name: "Kevin", line: "He screams when you sit on him. So would you." },
  { name: "Jingle", line: "For a cat who could not see. She always found it." },
  { name: "Mister Patches", line: "One ear is gone. It was loved off." },
  { name: "The Unsinkable", line: "Folded from a shopping list. Milk, candles, come home." },
  { name: "Carrot", line: "Some other snowman wanted to see the sea. This is all of him." },
  { name: "Old Wobbly", line: "It fell over every time, and every time they cheered." },
  { name: "Unit Four", line: "Batteries not included. They did the voice themselves." },
];

/** What the sea brings, in this order: two people write to each other round the whole world. The last one waits for the boat. */
export const LETTERS: string[] = [
  "Dear stranger. If this reaches you across the ocean, tell me: is it dark over there as well? Q.",
  "Dear Q. Yes, very dark. Also damp. I did not know that people over there have the same moon. W.",
  "Dear W. Today I saw smoke far behind the reeds and thought of you. You would like it here. There is a bar. Q.",
  "Dear Q. How strange, we have reeds as well. Somebody behind ours shouts at commas. One must not complain. W.",
  "Dear W. Do your frogs also stop at three? Ours have a conductor. I think that they are professionals. Q.",
  "Dear Q. I have ironed your letter. One word had run, but I know which word it was. W.",
  "Dear W. How many weeks is the crossing? I get seasick, but I would sit at the back. Q.",
  "To whoever keeps that light on: I can see it now. It is further than it looks. P.",
];
export const LAST_LETTER = LETTERS.length - 1;
/** The boat that comes a little nearer on every visit on which the big light burns, and who stands at the rail. */
export const BOAT_NAME = "RUNNING LATE", PIM = "PIM", BOAT_LINES = ["Is he still standing?", "I said: back before he melts. I never said which winter.", "EIGHT funerals? I was only gone for a moment!"];

/** Fires remember who sat by them, and the sparks draw it: three sentences, one picture each (gfx/spotart). */
export type Story = { id: string; at: "woods" | "frost" | "workshop" | "marsh"; title: string; beats: [string, string, string] };
export const STORIES: Story[] = [
  { id: "small", at: "woods", title: "The one who feeds me", beats: ["Every night a small one brings me wood, one stick at a time.", "He thinks that he is quiet. The whole forest pretends not to hear him.", "I have been a bigger fire. I have never been so well looked after."] },
  { id: "tents", at: "woods", title: "One more night", beats: ["Two friends put up two tents. One night, they said. They had work on Monday.", "In the morning one of them said: one more night. Then the other one said it.", "That was nine summers ago. Nobody has mentioned Monday since."] },
  { id: "heater", at: "frost", title: "The café heater", beats: ["I used to stand outside a café. People leaned towards me, as if I had something to say.", "The café closed. Somebody carried me up here, next to a snowman who must not get warm.", "So I look the other way. It is the hardest thing that I have ever done."] },
  { id: "barrel", at: "workshop", title: "A drum with a job", beats: ["I was an oil drum. Then Kiln had an idea, and after that Kiln had no eyebrows.", "Now the night shift stands round me. Nobody ever says that they are tired.", "They say: only until I am warm. They have been saying it since 1988."] },
  { id: "reeds", at: "marsh", title: "Not a pretty light", beats: ["Everybody out here follows the lights. They are very pretty, and they lie.", "I am not pretty. My wood is wet, and I smoke, and I spit.", "But nobody has ever drowned on the way to me."] },
];

/** What a cart puts into your paws. */
export const FOODS = {
  noodles: { art: 0, line: "The bowl warms your paws first. Then the rest of you." },
  cocoa: { art: 1, line: "One size. The cup is also your glove." },
  nuts: { art: 2, line: "Hot, salty, and most of them never make it round the corner." },
  blue: { art: 3, line: "Something blue in a coconut. It is not a coconut. It is a bowl." },
};
export type Food = keyof typeof FOODS;

/** The sky over the meadow, seen through the telescope. Points on a sky of SKY_W x SKY_H; lines join them by index. */
export const SKY_W = 760, SKY_H = 440;
export type Picture = { id: string; name: string; line: string; at: [number, number][]; lines: [number, number][] };
export const PICTURES: Picture[] = [
  { id: "ball", name: "The Good Ball", line: "Thrown once. Still going.", at: [[118, 96], [130, 80], [150, 78], [164, 92], [160, 112], [142, 120], [124, 112], [196, 70], [226, 54]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [3, 7], [7, 8]] },
  { id: "goose", name: "The Goose", line: "Rusk says that it is a swan. It does have a lot of neck.", at: [[256, 204], [280, 214], [312, 212], [330, 196], [322, 176], [326, 156], [340, 148], [354, 154], [290, 192]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 8], [8, 3]] },
  { id: "snowman", name: "The Snowman", line: "He has not melted.", at: [[84, 288], [92, 303], [112, 303], [120, 288], [112, 273], [92, 273], [92, 262], [96, 250], [108, 250], [112, 262], [94, 240], [110, 240]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 6], [6, 7], [7, 8], [8, 9], [9, 4], [10, 11], [7, 10], [8, 11]] },
  { id: "mailboat", name: "The Mail Boat", line: "One night, there and back. That was forty years ago.", at: [[430, 116], [444, 134], [496, 134], [512, 114], [470, 114], [470, 74], [500, 106], [444, 104]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [5, 7]] },
  { id: "van", name: "The Last Van", line: "Leaves at dawn, with or without you.", at: [[222, 340], [222, 314], [262, 314], [276, 326], [290, 328], [290, 342], [236, 348], [276, 348]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 7], [7, 6], [6, 0]] },
  { id: "bell", name: "The Thirteenth Bell", line: "Hold very still and you can hear it.", at: [[648, 254], [636, 276], [632, 300], [618, 312], [682, 310], [668, 298], [662, 276], [650, 324]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [3, 7], [7, 4]] },
  { id: "lamp", name: "The Lamp", line: "Two hundred and twelve steps. Mind the fourth.", at: [[456, 352], [462, 300], [478, 300], [484, 352], [460, 286], [480, 286], [470, 274], [520, 268], [524, 300]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [2, 5], [4, 6], [6, 5], [5, 7], [5, 8]] },
];

// ---------------------------------------------------------------- the passport
/** What somebody from there has written next to the stamp. */
export const HANDS: Record<RegionId, { text: string; by: string }> = {
  hall: { text: "Do not lean on the empty plinth. I have just done it.", by: "Rascal, dusts the legends" },
  plaza: { text: "Issued at the chess table. I was losing anyway.", by: "Bram" },
  market: { text: "Valid at every stall. Lids are extra.", by: "Mortimer" },
  workshop: { text: "The stamp squeaked, so I oiled it. Sorry about the edge.", by: "Fuse" },
  canal: { text: "Seen at three in the morning. Gave no reason.", by: "Rook, night watch" },
  frost: { text: "Inspected on arrival. Temperature of visitor: too high.", by: "Gasket, night engineer" },
  springs: { text: "Bathed. Left no sand in the pool.", by: "Pumice" },
  graves: { text: "Came in, walked about, left again. The best kind of visitor.", by: "Digby" },
  woods: { text: "hush says you were quiet. i say you were ok", by: "acorn" },
  heights: { text: "Fell down, got up. That is the whole trick, darling.", by: "N. Grind" },
  meadow: { text: "Shut the gate behind them. Thank you.", by: "Barley" },
  beach: { text: "arived on foot. no boat. very suspishus", by: "Urchin, harber master" },
  marsh: { text: "Was told not to step in it. Stepped in it.", by: "A. Nettle" },
};
/** What there is to finish in a region: words, how much is done, how much there is. */
export function pageFacts(id: RegionId, w: WorldSave): [string, number, number][] {
  const n = (p: string) => w.notes?.filter((q) => q.startsWith(p)).length ?? 0, story = (q: Story["at"]) => { const l = STORIES.filter((s) => s.at === q); return [l.length > 1 ? "Stories the fire told" : "The story in the embers", l.filter((s) => w.notes?.includes(`story:${s.id}`)).length, l.length] as [string, number, number]; };
  switch (id) {
    case "frost": return [["Snow cat, in balls of snow", w.tags.snow ?? 0, 3], story("frost")];
    case "springs": return [["Stone lanterns burning", Math.min(9, w.lit.filter((q) => q !== "valley").length), 9]];
    case "graves": return [["Old stones read", n("grave:"), EPITAPHS.length]];
    case "woods": return [["The wood sang back", w.notes?.includes("choir") ? 1 : 0, 1], story("woods")];
    case "heights": return [["Your mark on the wall", w.tags.wall ? 1 : 0, 1]];
    case "canal": return [["Your mark on the quay wall", w.tags["wall:canal"] ? 1 : 0, 1]];
    case "meadow": return [["Pictures found in the sky", n("sky:"), PICTURES.length]];
    case "beach": return [["Letters from the sea", n("letter:"), LETTERS.length], ["What the big light called in", w.tags.boat ?? 0, 3]];
    case "marsh": return [story("marsh")];
    case "workshop": return [["Your mark on the back wall", w.tags["wall:workshop"] ? 1 : 0, 1], story("workshop")];
    default: return [];
  }
}
