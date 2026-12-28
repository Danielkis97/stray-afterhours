// What there is to choose, and who looks how: the options of every slot with their names, the colours, the outfits a random
// Stray is dressed from, and the presets. Outfits are put together by hand, because taste cannot be rolled with dice.
import type { Color } from "./pixel";
import type { AnySlot, Appearance, Archetype, ColorKey, SlotKey } from "./avatar";
import { BACK, HAIR_OPTIONS, HATS, HELD, NECK, PANTS, SHOES, STANCES, TOPS } from "./walker";

type Opt = { id: string; name: string };
const of = (r: Record<string, { name: string; folk?: boolean }>): Opt[] => Object.entries(r).filter(([, v]) => !v.folk).map(([id, v]) => ({ id, name: v.name }));
const list = (s: string): Opt[] => s.split(",").map((x) => { const [id, name] = x.trim().split(":"); return { id, name }; });
export const OPTIONS: Record<AnySlot, Opt[]> = {
  hair: ["none", "crop", "wolfcut", ...HAIR_OPTIONS.map((h) => h.id).filter((h) => !["none", "crop", "wolfcut"].includes(h))].map((id) => HAIR_OPTIONS.find((h) => h.id === id)!),
  eyes: list("big:Bright, sharp:Sharp, dot:Small, sleepy:Sleepy, happy:Happy, slit:Slit pupils, star:Starry, tired:Tired, wink:Winking, dark:All black, odd:One of each, glow:Glowing"),
  brows: list("flat:Level, none:None, angry:Fierce, thick:Thick, worried:Worried, raised:Raised, cut:Scarred"),
  mouth: list("smile:Smile, grin:Grin, smirk:Smirk, flat:Straight, open:Open, wide:Wide, fang:Fang, pout:Pout, tongue:Tongue out, lips:Lipstick, lolly:Lollipop, straw:Blade of grass, gum:Bubble gum"),
  face: list("none:None, aviators:Aviators, shades:Shades, specs:Round glasses, visor:Neon visor, mask:Dark mask, bandit:Bandit mask, eyepatch:Eye patch, facemask:Face mask, bandaid:Plaster, nose:Nose plaster, warpaint:War paint, scar:Scar, blush:Blush, freckles:Freckles, monocle:Monocle, oni:Oni mask, goggles:Goggles, tear:Painted tear, tache:Moustache, goatee:Goatee, beard:Full beard"),
  top: of(TOPS), pants: of(PANTS), shoes: of(SHOES), headwear: of(HATS), back: of(BACK), neck: of(NECK), held: of(HELD),
  hands: list("none:Bare, gloves:Gloves, fingerless:Fingerless gloves, claws:Claws"),
  build: list("slim:Slim, athletic:Athletic, broad:Broad, tall:Tall, stout:Stout"),
  stance: [{ id: "own", name: "Up to me" }, ...Object.entries(STANCES).map(([id, s]) => ({ id, name: s.name }))],
};
export const KINDS: { id: Archetype; name: string }[] = [
  { id: "whiskered", name: "Cat" }, { id: "fox", name: "Fox" }, { id: "wolf", name: "Wolf" }, { id: "dog", name: "Dog" }, { id: "round", name: "Bear" }, { id: "longear", name: "Bunny" }, { id: "raccoon", name: "Raccoon" }, { id: "deer", name: "Deer" },
  { id: "bull", name: "Bull" }, { id: "dragon", name: "Dragon" }, { id: "imp", name: "Imp" }, { id: "frog", name: "Frog" }, { id: "owl", name: "Owl" }, { id: "moth", name: "Moth" }, { id: "robot", name: "Robot" }, { id: "smooth", name: "Human" },
];
export const SKINS: Color[] = ["#f8dccc", "#f6d4c4", "#f4c8a8", "#f2c09a", "#e8b490", "#d8976a", "#c98a62", "#b0744e", "#8e5a3c", "#6e4430", "#a8d8a0", "#a8c4e8", "#c8b0e8", "#c8ccd8"];
/** All colours that were ever on offer stay valid; the new ones stand in front. */
export const COLOURS: Record<ColorKey, Color[]> = {
  fur: ["#e88a3a", "#e8a840", "#f0d8b0", "#c89060", "#c87a5a", "#8a5a3a", "#5a3a2a", "#ebe8f2", "#8a8494", "#5f6678", "#3a3a48", "#23202e", "#c83a3a", "#d86a8a", "#8a6a9a", "#5a8ad8", "#2a9a80", "#78d2ad", "#82c48e", "#acd04a"],
  top: ["#23263a", "#2d3654", "#24232e", "#5a5f78", "#e8e4dc", "#d8c4a0", "#d6563a", "#b83a30", "#ee8a2a", "#e8c040", "#3a8a5a", "#4a6a4a", "#1a6a6a", "#5a8ad8", "#3a4a9a", "#4a2a6a", "#8a5ac8", "#c83a8a", "#f0a0b8", "#7a4a2a"],
  pants: ["#23242e", "#262c40", "#2e3446", "#1c1b24", "#3a5a8a", "#3a4058", "#4a3a6a", "#5a2438", "#8a2a2a", "#5a4a3a", "#c8b48a", "#e8e0d4", "#6a6a6a", "#3a5a4a"],
  shoes: ["#ece4d0", "#3a3a44", "#101016", "#6a4430", "#8a5a3a", "#e8443a", "#ee8a2a", "#f0c040", "#3a9a6a", "#3a6ad0", "#8a5ac8", "#f08ab0"],
  accent: ["#e0403a", "#e84a5a", "#ff7a3a", "#e8b84a", "#f0d060", "#8cf05a", "#4ab86a", "#3ad8c0", "#5af0ff", "#4a8af0", "#c39bff", "#8a5ae0", "#ff4fd8", "#f0689a", "#ffffff", "#3a3a4a"],
  hair: ["#16151e", "#3a2420", "#6a4a2a", "#8a5a3a", "#c87a3a", "#e88a3a", "#e8c070", "#f0ece4", "#b8b8c8", "#5f6678", "#c83a3a", "#f08ab0", "#ff4fd8", "#8a5ae0", "#3a4a8a", "#4a8af0", "#5af0ff", "#1a8a80", "#4ab86a", "#8cf05a", "#e8e4dc"],
  eyes: ["#2e8a4a", "#3ad070", "#e8a030", "#e8b84a", "#8a3a2a", "#f04858", "#e03a9a", "#8a5af0", "#c39bff", "#3a6ad8", "#58b8f0", "#5af0d0", "#1a1a24", "#a8b0c0"],
};

/** Fur, hair and eyes that belong together, by kind. "=" in hair: the colour of the fur. */
const COATS: Record<Archetype, [fur: string, hair: string, skin: string, eyes: string][]> = {
  whiskered: [["#e88a3a", "=", "#f2c09a", "#3ad070"], ["#23202e", "=", "#d8976a", "#e8b84a"], ["#ebe8f2", "=", "#f8dccc", "#58b8f0"], ["#8a8494", "#b8b8c8", "#f4c8a8", "#e8a030"], ["#c89060", "#3a2420", "#c98a62", "#3ad070"], ["#f0d8b0", "#f08ab0", "#f8dccc", "#e03a9a"]],
  fox: [["#e88a3a", "#c87a3a", "#f6d4c4", "#e8a030"], ["#e88a3a", "#f0ece4", "#f8dccc", "#e8b84a"], ["#c83a3a", "=", "#e8b490", "#3ad070"], ["#ebe8f2", "=", "#f6d4c4", "#8a5af0"]],
  wolf: [["#5f6678", "#3a4a8a", "#d8976a", "#58b8f0"], ["#8a8494", "#f0ece4", "#e8b490", "#e8a030"], ["#23202e", "=", "#b0744e", "#e8b84a"], ["#5a3a2a", "#3a2420", "#c98a62", "#3ad070"]],
  dog: [["#c89060", "#e8c070", "#f2c09a", "#58b8f0"], ["#5a3a2a", "#8a5a3a", "#c98a62", "#e8a030"], ["#f0d8b0", "#c87a3a", "#f4c8a8", "#2e8a4a"], ["#3a3a48", "#16151e", "#8e5a3c", "#e8b84a"]],
  round: [["#8a5a3a", "#3a2420", "#c98a62", "#e8a030"], ["#5a3a2a", "=", "#8e5a3c", "#e8b84a"], ["#ebe8f2", "#b8b8c8", "#f6d4c4", "#3a6ad8"], ["#3a3a48", "#f0ece4", "#e8b490", "#f04858"]],
  longear: [["#ebe8f2", "#f08ab0", "#f8dccc", "#e03a9a"], ["#ebe8f2", "=", "#f6d4c4", "#f04858"], ["#c89060", "#6a4a2a", "#e8b490", "#2e8a4a"], ["#3a3a48", "#16151e", "#b0744e", "#c39bff"], ["#f0d8b0", "#e8c070", "#f4c8a8", "#58b8f0"]],
  raccoon: [["#8a8494", "#5f6678", "#e8b490", "#e8b84a"], ["#5f6678", "#16151e", "#c98a62", "#3ad070"], ["#c87a5a", "#8a5a3a", "#f2c09a", "#e8a030"]],
  deer: [["#c89060", "#8a5a3a", "#f4c8a8", "#2e8a4a"], ["#8a5a3a", "#3a2420", "#b0744e", "#e8a030"], ["#f0d8b0", "#e8c070", "#f6d4c4", "#58b8f0"]],
  bull: [["#5a3a2a", "#3a2420", "#c98a62", "#e8a030"], ["#23202e", "#16151e", "#8e5a3c", "#f04858"], ["#c87a5a", "#c83a3a", "#e8b490", "#3ad070"]],
  dragon: [["#2a9a80", "#1a8a80", "#e8b490", "#e8a030"], ["#c83a3a", "#16151e", "#d8976a", "#e8b84a"], ["#8a6a9a", "#8a5ae0", "#f6d4c4", "#5af0d0"], ["#5a8ad8", "#f0ece4", "#f4c8a8", "#58b8f0"]],
  imp: [["#23202e", "#f0ece4", "#f6d4c4", "#f04858"], ["#c83a3a", "#c83a3a", "#c98a62", "#e8b84a"], ["#8a6a9a", "#16151e", "#e8b490", "#c39bff"]],
  frog: [["#82c48e", "#4ab86a", "#d8976a", "#e8b84a"], ["#78d2ad", "#16151e", "#f2c09a", "#e8a030"], ["#acd04a", "#c87a3a", "#c98a62", "#2e8a4a"]],
  owl: [["#8a5a3a", "#6a4a2a", "#e8b490", "#e8a030"], ["#ebe8f2", "#b8b8c8", "#f6d4c4", "#e8b84a"], ["#5f6678", "#3a4a8a", "#c98a62", "#e8b84a"]],
  moth: [["#f0d8b0", "#f0ece4", "#f8dccc", "#e03a9a"], ["#8a6a9a", "#8a5ae0", "#e8b490", "#5af0d0"], ["#c89060", "#e8c070", "#f4c8a8", "#1a1a24"]],
  robot: [["#8a8494", "#5af0ff", "#c8ccd8", "#5af0d0"], ["#5a8ad8", "#4a8af0", "#a8c4e8", "#e8b84a"], ["#ebe8f2", "#f08ab0", "#f6d4c4", "#e03a9a"]],
  smooth: [["#6e4430", "#16151e", "#6e4430", "#e8a030"], ["#f2c09a", "#c83a3a", "#f2c09a", "#2e8a4a"], ["#b0744e", "#3a2420", "#b0744e", "#8a3a2a"], ["#f8dccc", "#e8c070", "#f8dccc", "#58b8f0"], ["#8e5a3c", "#8a5ae0", "#8e5a3c", "#c39bff"], ["#f4c8a8", "#3a4a8a", "#f4c8a8", "#3a6ad8"]],
};
/** Outfits: what goes together, in the colours it was made for (top, trousers, shoes, accent). */
type Fit = { top: string; pants: string[]; shoes: string[]; neck?: string[]; head?: string[]; back?: string[]; held?: string[]; cols: [string, string, string, string][] };
const FITS: Fit[] = [
  { top: "longcoat", pants: ["ripped", "jeans", "leather"], shoes: ["combat", "boots"], neck: ["longscarf", "scarf", "none"], head: ["none", "fedora", "none"], back: ["none", "katana", "guitar"], cols: [["#23263a", "#262c40", "#3a3a44", "#e0403a"], ["#5a4a3a", "#23242e", "#3a3a44", "#e8b84a"].map((c) => (c === "#5a4a3a" ? "#7a4a2a" : c)) as [string, string, string, string], ["#e8e4dc", "#23242e", "#101016", "#4a8af0"], ["#4a2a6a", "#1c1b24", "#101016", "#ff4fd8"], ["#1a6a6a", "#2e3446", "#6a4430", "#f0d060"]] },
  { top: "bomber", pants: ["jeans", "cargo", "joggers"], shoes: ["hightops", "sneakers"], neck: ["none", "chain", "phones"], head: ["cap", "none", "beanie", "capback"], back: ["none", "board", "backpack"], cols: [["#3a8a5a", "#23242e", "#ece4d0", "#ff7a3a"], ["#23263a", "#c8b48a", "#ece4d0", "#e0403a"], ["#b83a30", "#262c40", "#ece4d0", "#e8b84a"], ["#8a5ac8", "#1c1b24", "#ece4d0", "#5af0ff"]] },
  { top: "varsity", pants: ["jeans", "joggers", "skirt"], shoes: ["hightops", "sneakers"], neck: ["none", "chain"], head: ["none", "capback", "headphones"], back: ["none", "backpack", "satchel"], cols: [["#b83a30", "#262c40", "#ece4d0", "#e8b84a"], ["#3a4a9a", "#23242e", "#ece4d0", "#e84a5a"], ["#4a2a6a", "#1c1b24", "#f08ab0", "#f0689a"], ["#1a6a6a", "#e8e0d4", "#ece4d0", "#ff7a3a"]] },
  { top: "kimono", pants: ["hakama", "hakama", "joggers"], shoes: ["geta", "bare"], neck: ["none", "none", "scarf"], head: ["none", "kasa", "foxmask", "flowers"], back: ["none", "katana", "scroll"], held: ["none", "fan", "lantern"], cols: [["#e8e4dc", "#5a2438", "#6a4430", "#e0403a"], ["#3a4a9a", "#23242e", "#6a4430", "#f0d060"], ["#f0a0b8", "#4a3a6a", "#6a4430", "#ffffff"], ["#24232e", "#8a2a2a", "#3a3a44", "#e8b84a"], ["#1a6a6a", "#e8e0d4", "#6a4430", "#ff7a3a"]] },
  { top: "tech", pants: ["tech", "cargo"], shoes: ["runners", "combat"], neck: ["none", "phones"], head: ["none", "headphones", "goggles", "hood"], back: ["none", "jetpack", "twinblades"], cols: [["#24232e", "#23242e", "#3a3a44", "#5af0ff"], ["#e8e4dc", "#2e3446", "#ece4d0", "#ff7a3a"], ["#5a5f78", "#1c1b24", "#3a3a44", "#8cf05a"], ["#2d3654", "#23242e", "#ece4d0", "#ff4fd8"]] },
  { top: "leather", pants: ["leather", "ripped", "jeans"], shoes: ["combat", "boots"], neck: ["collar", "chain", "none"], head: ["none", "none", "beret"], back: ["none", "guitar"], cols: [["#24232e", "#1c1b24", "#101016", "#e0403a"], ["#b83a30", "#23242e", "#3a3a44", "#f0d060"], ["#24232e", "#5a2438", "#101016", "#c39bff"], ["#7a4a2a", "#262c40", "#6a4430", "#e8b84a"]] },
  { top: "hoodie", pants: ["joggers", "jeans", "ripped", "shorts"], shoes: ["sneakers", "hightops", "slides"], neck: ["none", "phones", "chain"], head: ["none", "hood", "cap", "beanie"], back: ["none", "board", "backpack", "speaker"], cols: [["#e8c040", "#262c40", "#ece4d0", "#e0403a"], ["#d6563a", "#23242e", "#ece4d0", "#f0d060"], ["#f0a0b8", "#e8e0d4", "#ece4d0", "#8a5ae0"], ["#4a6a4a", "#c8b48a", "#6a4430", "#ff7a3a"], ["#5a8ad8", "#23242e", "#ece4d0", "#ffffff"]] },
  { top: "sweater", pants: ["jeans", "flares", "skirt"], shoes: ["boots", "loafers", "hightops"], neck: ["none", "scarf"], head: ["none", "beret", "beanie", "clip"], back: ["none", "satchel", "plush"], held: ["none", "coffee", "book"], cols: [["#d8c4a0", "#5a4a3a", "#6a4430", "#e0403a"], ["#b83a30", "#3a4058", "#6a4430", "#f0d060"], ["#1a6a6a", "#c8b48a", "#6a4430", "#ff7a3a"], ["#e8e4dc", "#3a5a8a", "#6a4430", "#4a8af0"]] },
  { top: "puffer", pants: ["joggers", "cargo"], shoes: ["sneakers", "boots", "runners"], neck: ["none", "scarf"], head: ["beanie", "none", "headphones"], back: ["none", "board"], cols: [["#ee8a2a", "#262c40", "#ece4d0", "#5af0ff"], ["#4a6a4a", "#c8b48a", "#6a4430", "#ff7a3a"], ["#8a5ac8", "#23242e", "#ece4d0", "#f0d060"], ["#e8c040", "#2e3446", "#ece4d0", "#e84a5a"]] },
  { top: "cloak", pants: ["jeans", "leather", "armor"], shoes: ["boots", "combat"], neck: ["none"], head: ["none", "flowers", "headband"], back: ["none", "lamp"], held: ["none", "lantern"], cols: [["#1a6a6a", "#5a4a3a", "#6a4430", "#e8b84a"], ["#8a2a2a", "#23242e", "#3a3a44", "#f0d060"].map((c) => (c === "#8a2a2a" ? "#b83a30" : c)) as [string, string, string, string], ["#4a2a6a", "#1c1b24", "#3a3a44", "#c39bff"], ["#4a6a4a", "#5a4a3a", "#6a4430", "#ffffff"]] },
  { top: "ronin", pants: ["hakama", "armor"], shoes: ["bare", "combat", "geta"], neck: ["none", "scarf"], head: ["headband", "kasa", "none"], back: ["katana", "twinblades"], cols: [["#23263a", "#2e3446", "#3a3a44", "#e0403a"], ["#b83a30", "#23242e", "#3a3a44", "#e8b84a"], ["#1a6a6a", "#1c1b24", "#3a3a44", "#f0d060"]] },
  { top: "overalls", pants: ["jeans", "cargo"], shoes: ["boots", "rubber", "sneakers"], neck: ["none", "bandana"], head: ["none", "strawhat", "cap", "sprout"], back: ["none", "backpack"], cols: [["#e8e4dc", "#3a5a8a", "#6a4430", "#e0403a"], ["#e8c040", "#3a5a4a", "#6a4430", "#ff7a3a"], ["#f0a0b8", "#3a4058", "#ece4d0", "#ffffff"]] },
  { top: "flannel", pants: ["ripped", "jeans", "cargo"], shoes: ["boots", "hightops"], neck: ["none", "chain"], head: ["none", "beanie", "flatcap"], back: ["none", "guitar", "board"], cols: [["#b83a30", "#262c40", "#6a4430", "#e8b84a"], ["#3a8a5a", "#23242e", "#ece4d0", "#f0d060"], ["#5a8ad8", "#5a4a3a", "#6a4430", "#ff7a3a"]] },
  { top: "tank", pants: ["track", "shorts", "cargo"], shoes: ["hightops", "slides", "runners"], neck: ["chain", "phones", "none"], head: ["headband", "capback", "none"], back: ["none"], cols: [["#e8e4dc", "#4a3a6a", "#ece4d0", "#e8b84a"], ["#24232e", "#8a2a2a", "#ece4d0", "#ffffff"], ["#3a8a5a", "#1c1b24", "#ece4d0", "#8cf05a"]] },
  { top: "dress", pants: ["leather", "leather"], shoes: ["boots", "combat", "loafers"], neck: ["none", "bow"], head: ["clip", "none", "beret", "flowers"], back: ["none", "satchel", "wings"], cols: [["#24232e", "#1c1b24", "#101016", "#e84a5a"], ["#8a5ac8", "#23242e", "#3a3a44", "#f0d060"], ["#b83a30", "#23242e", "#6a4430", "#ffffff"], ["#1a6a6a", "#23242e", "#3a3a44", "#f0689a"]] },
  { top: "tux", pants: ["leather", "track"], shoes: ["loafers"], neck: ["none"], head: ["none", "topper", "fedora"], back: ["none", "cape"], cols: [["#24232e", "#1c1b24", "#101016", "#e0403a"], ["#e8e4dc", "#23242e", "#101016", "#8a5ae0"], ["#4a2a6a", "#1c1b24", "#101016", "#f0d060"]] },
  { top: "poncho", pants: ["jeans", "joggers"], shoes: ["boots", "bare"], neck: ["none"], head: ["strawhat", "none", "kasa"], back: ["none", "scroll"], held: ["none", "guitar"], cols: [["#d6563a", "#5a4a3a", "#6a4430", "#f0d060"], ["#1a6a6a", "#2e3446", "#6a4430", "#ff7a3a"], ["#d8c4a0", "#3a4058", "#6a4430", "#e0403a"]] },
  { top: "colorblock", pants: ["track", "joggers", "shorts"], shoes: ["runners", "sneakers"], neck: ["none", "phones"], head: ["none", "visor", "headband", "cap"].filter((x) => x !== "visor"), back: ["none", "satchel", "speaker"], cols: [["#4a2a6a", "#23242e", "#ece4d0", "#3ad8c0"], ["#2d3654", "#2e3446", "#ece4d0", "#ff7a3a"], ["#1a6a6a", "#1c1b24", "#ece4d0", "#f0689a"], ["#3a4a9a", "#23242e", "#ece4d0", "#f0d060"]] },
  { top: "wraps", pants: ["hakama", "cargo", "ripped"], shoes: ["bare", "geta", "combat"], neck: ["none", "longscarf"], head: ["headband", "none"], back: ["none", "scroll", "katana"], cols: [["#b83a30", "#23242e", "#3a3a44", "#f0d060"], ["#23263a", "#5a2438", "#3a3a44", "#e0403a"], ["#3a8a5a", "#2e3446", "#6a4430", "#ffffff"]] },
  { top: "tee", pants: ["cargo", "shorts", "ripped"], shoes: ["sneakers", "hightops", "skates"], neck: ["none", "chain", "phones"], head: ["cap", "bucket", "none", "capback"], back: ["none", "board", "backpack"], cols: [["#24232e", "#c8b48a", "#ece4d0", "#e0403a"], ["#e8e4dc", "#3a5a8a", "#e8443a", "#4a8af0"], ["#ee8a2a", "#262c40", "#ece4d0", "#ffffff"], ["#3a8a5a", "#23242e", "#ece4d0", "#f0d060"]] },
];
const HAIRS = ["none", "none", "spikes", "wolfcut", "bob", "long", "ponytail", "twintails", "braid", "undercut", "afro", "bun", "hime", "dreads", "wavy", "slick", "emo", "topknot", "mohawk", "pomp", "drills"];
/** A Stray one might really meet: a coat of its kind, one outfit in colours made for it, and seldom more than two extras. */
export function rollLook(rand: () => number, kind?: Archetype): Appearance {
  const pick = <T,>(l: readonly T[]): T => l[Math.floor(rand() * l.length) % l.length], some = (l: string[] | undefined, p: number) => (l && rand() < p ? pick(l) : "none");
  const archetype = kind ?? pick(KINDS).id, [fur, hair, skin, eyes] = pick(COATS[archetype]), f = pick(FITS), [top, pants, shoes, accent] = pick(f.cols);
  const headwear = some(f.head, 0.55), wild = rand() < 0.16 ? pick(["#f08ab0", "#8a5ae0", "#1a8a80", "#4a8af0", "#c83a3a"]) : hair;
  return {
    archetype, colors: { fur, skin, hair: wild === "=" ? fur : wild, eyes, top, pants, shoes, accent },
    layers: {
      top: f.top, pants: pick(f.pants), shoes: pick(f.shoes), neck: some(f.neck, 0.75), headwear, back: some(f.back, 0.45), held: some(f.held, 0.4), hair: pick(HAIRS),
      eyes: pick(["big", "big", "big", "sharp", "sharp", "dot", "sleepy", "slit"]), brows: pick(["flat", "flat", "none", "angry", "raised", "thick"]), mouth: pick(["smile", "smile", "grin", "smirk", "flat", "fang"]),
      face: rand() < 0.2 ? pick(["specs", "shades", "bandaid", "freckles", "eyepatch", "warpaint", "scar", "aviators", "blush"]) : "none", hands: rand() < 0.16 ? pick(["fingerless", "gloves"]) : "none", build: pick(["slim", "slim", "athletic", "athletic", "broad", "tall", "stout"]), stance: "own",
    },
  };
}
type Mini = [archetype: Archetype, colors: [fur: string, hair: string, skin: string, eyes: string, top: string, pants: string, shoes: string, accent: string], layers: string];
const BASE: Record<SlotKey, string> = { eyes: "big", brows: "flat", mouth: "smile", hair: "none", headwear: "none", face: "none", top: "hoodie", pants: "jeans", shoes: "sneakers", back: "none", held: "none" };
/** A look in one line: "slot:id slot:id ...". */
export function dress([archetype, [fur, hair, skin, eyes, top, pants, shoes, accent], layers]: Mini): Appearance {
  const l: Record<string, string> = { ...BASE, neck: "none", hands: "none", build: "slim", stance: "own" }; for (const x of layers.split(" ")) { const [k, v] = x.split(":"); if (v) l[k] = v; }
  return { archetype, colors: { fur, hair, skin, eyes, top, pants, shoes, accent }, layers: l as Appearance["layers"] };
}
export const LOOKS: { name: string; a: Appearance }[] = ([
  ["Hotshot", ["whiskered", ["#e88a3a", "#e88a3a", "#f2c09a", "#3ad070", "#23263a", "#262c40", "#3a3a44", "#e0403a"], "hair:wolfcut top:longcoat pants:ripped shoes:combat neck:longscarf brows:angry mouth:smirk stance:hip"]],
  ["Ronin Bear", ["round", ["#5a3a2a", "#3a2420", "#c98a62", "#e8a030", "#b83a30", "#23242e", "#3a3a44", "#e8b84a"], "hair:topknot top:ronin pants:hakama shoes:geta back:katana brows:thick mouth:flat build:broad stance:crossed face:scar"]],
  ["The Don", ["longear", ["#ebe8f2", "#16151e", "#f6d4c4", "#f04858", "#24232e", "#1c1b24", "#101016", "#e0403a"], "hair:pomp top:tux pants:leather shoes:loafers back:cape held:duck brows:raised mouth:smirk eyes:sharp"]],
  ["Neon Runner", ["wolf", ["#5f6678", "#5af0ff", "#d8976a", "#58b8f0", "#e8e4dc", "#2e3446", "#ece4d0", "#ff4fd8"], "hair:undercut top:tech pants:tech shoes:runners headwear:headphones brows:thick mouth:flat build:athletic stance:ready hands:fingerless"]],
  ["Brother Bass", ["frog", ["#82c48e", "#4ab86a", "#d8976a", "#e8b84a", "#e8c040", "#4a3a6a", "#ece4d0", "#e0403a"], "hair:mohawk top:puffer pants:cargo shoes:hightops held:mic neck:chain mouth:grin face:shades build:athletic"]],
  ["Night Imp", ["imp", ["#23202e", "#f0ece4", "#f6d4c4", "#f04858", "#24232e", "#5a2438", "#101016", "#e84a5a"], "hair:emo top:leather pants:leather shoes:combat neck:collar back:batwings eyes:slit brows:raised mouth:fang"]],
  ["Shrine Fox", ["fox", ["#e88a3a", "#f0ece4", "#f8dccc", "#e8a030", "#e8e4dc", "#8a2a2a", "#6a4430", "#e0403a"], "hair:long top:kimono pants:hakama shoes:geta headwear:foxmask held:lantern eyes:sharp mouth:lips brows:none"]],
  ["Bubblegum", ["longear", ["#ebe8f2", "#f08ab0", "#f8dccc", "#e03a9a", "#4a2a6a", "#23242e", "#ece4d0", "#f0689a"], "hair:twintails top:varsity pants:skirt shoes:hightops mouth:gum back:plush brows:raised face:blush"]],
  ["Sky Dragon", ["dragon", ["#2a9a80", "#1a8a80", "#e8b490", "#e8a030", "#1a6a6a", "#1c1b24", "#3a3a44", "#f0d060"], "hair:slick top:cloak pants:armor shoes:combat brows:angry mouth:fang build:athletic stance:hip"]],
  ["Lamplight Deer", ["deer", ["#c89060", "#8a5a3a", "#f4c8a8", "#2e8a4a", "#d8c4a0", "#5a4a3a", "#6a4430", "#e8b84a"], "hair:braid top:sweater pants:flares shoes:boots back:lamp neck:scarf mouth:smile brows:worried"]],
  ["Rattlejack", ["robot", ["#8a8494", "#c83a3a", "#c8ccd8", "#5af0d0", "#ee8a2a", "#4a3a6a", "#e8443a", "#5af0ff"], "hair:afro top:colorblock pants:track shoes:runners held:balloon face:tear mouth:grin eyes:odd"]],
  ["Golden Hour", ["smooth", ["#8e5a3c", "#16151e", "#8e5a3c", "#8a5af0", "#e8e4dc", "#4a3a6a", "#ece4d0", "#e8b84a"], "hair:dreads top:tank pants:track shoes:slides neck:chain mouth:grin build:athletic headwear:headband"]],
] as [string, Mini][]).map(([name, m]) => ({ name, a: dress(m) }));
