// The skateboards of the open world (game/skate): sixteen decks. They all ride the same; only the picture, the wheels
// and the trail differ. The underside is a hand-set picture of 24 x 8 pixels with the nose on the right, painted by
// gfx/skateart from the palette next to it ("." is the wood).
import type { Profile } from "../game/loot";
import { emptyWorld, type WorldSave } from "../world/places";
import type { QuestId } from "./quests";
import { stateOf } from "../game/questbook";
import { fishCount } from "./fish";

export type DeckId = "alley" | "milk" | "koi" | "noodle" | "cheese" | "paint" | "petal" | "nine" | "trip" | "toybox" | "tag" | "comet" | "forty" | "small" | "way" | "scales";
export type Deck = {
  id: DeckId; name: string; line: string;
  /** One plain line: how to get it. */
  how: string; need: number; have: (p: Profile) => number;
  wood: string; edge: string; grip: string; tip: string; wheel: string;
  /** What it leaves behind at top speed: the bright middle and the colour round it. */
  trail: [string, string];
  pal: Record<string, string>; art: string[];
};

/** The open-world part of a save; older saves get an empty one. */
export const worldOf = (p: Profile): WorldSave => (p.world ??= emptyWorld());
const n = (v: unknown[] | undefined) => v?.length ?? 0;
const told = (p: Profile, id: QuestId) => (stateOf(p, id) === "done" ? 1 : 0);

export const DECKS: Record<DeckId, Deck> = {
  alley: {
    id: "alley", name: "Alley Standard", line: "Found behind a noodle bar. Still smells of broth.",
    how: "Yours from the first night.", need: 0, have: () => 0,
    wood: "#d99a5c", edge: "#f0c088", grip: "#34313f", tip: "#e8764a", wheel: "#f4ead0", trail: ["#fff0d0", "#ff9a5a"],
    pal: { a: "#5a2c26", b: "#e8764a", c: "#fff0d0" },
    art: [
      "...bb...............bb..",
      "...bb....aa..aa.....bb..",
      "...bb..aa.a..a.aa...bb..",
      "...bb..aa.aaaa.aa...bb..",
      "...bb....aaaaaa.....bb..",
      "...bb...aaaaaaaa....bb..",
      "...bb...aaa..aaa....bb..",
      "...bb...............bb..",
    ],
  },
  milk: {
    id: "milk", name: "Moon Milk", line: "Poured at midnight, best before sunrise.",
    how: "Reach wave 10 up in the city.", need: 10, have: (p) => p.bestWave,
    wood: "#26306a", edge: "#8a9af0", grip: "#23263c", tip: "#a8c0ff", wheel: "#dfe8ff", trail: ["#f4f8ff", "#7a9aff"],
    pal: { a: "#fff6d8", b: "#d8c890", c: "#5a74d8", d: "#a8c0ff" },
    art: [
      "......a.......aaaa......",
      "...a........aaaaab......",
      "...........aaaab....a...",
      "..ccc......aaab.........",
      ".cdddccc...aaab....cc...",
      "cdddddddc..aaaab..cddcc.",
      "dddddddddcccaaaaabdddddd",
      "ddddddddddddddaaaadddddd",
    ],
  },
  koi: {
    id: "koi", name: "Canal Koi", line: "It followed the boat. Nobody had the heart to say no.",
    how: "Find 3 lost toys out in the world.", need: 3, have: (p) => n(p.world?.toys),
    wood: "#0e6a72", edge: "#5ad8d0", grip: "#1c3038", tip: "#ff8a3a", wheel: "#ffb070", trail: ["#e0fff8", "#3ad0c8"],
    pal: { a: "#ff7a2a", b: "#fff4e0", c: "#14161e", d: "#2aa0a0", e: "#ffb45a" },
    art: [
      "..dd.........aa.....dd..",
      ".d...........aea......d.",
      "....a....aabbaaaabb.....",
      "...aaa.abbaaaabbaaabb...",
      "....aabbbbaaabbbaaabcb..",
      "...aaa.abbaaaabbaaabbb..",
      "..a.a....aabbaaabbb.....",
      "..ddd......ae.ae....ddd.",
    ],
  },
  noodle: {
    id: "noodle", name: "Neon Noodle", line: "Open late. Slides well on spilled soup.",
    how: "Land a line worth 1,000 points.", need: 1000, have: (p) => p.world?.best ?? 0,
    wood: "#15121f", edge: "#ff4fd8", grip: "#1d1a2c", tip: "#5af0ff", wheel: "#ff7ae4", trail: ["#ffe0fa", "#ff4fd8"],
    pal: { a: "#ff4fd8", b: "#5af0ff", c: "#ffe07a", d: "#8a2a9a" },
    art: [
      "..b.......c.......b.....",
      ".b.b...c.c.c.c...b.b...b",
      "b...b.c.c.c.c.c.b...b.b.",
      ".....aaaaaaaaaaa.....b..",
      ".....addddddddda........",
      "bb....addddddda....bbbb.",
      "......aadddddaa.........",
      "........aaaaa...........",
    ],
  },
  cheese: {
    id: "cheese", name: "Big Cheese", line: "He will want it back.",
    how: "Defeat Big Cheese up in the city.", need: 1, have: (p) => (p.bosses.includes("ratking") ? 1 : 0),
    wood: "#ffc83a", edge: "#fff0a0", grip: "#3a3226", tip: "#ffc83a", wheel: "#e84a3a", trail: ["#fff8d0", "#ffc23a"],
    pal: { a: "#d8901a", b: "#fff0a0", c: "#b86a10" },
    art: [
      "bbbbbbbbbbbbbbbbbbbbbbbb",
      "...ccc.........cc.......",
      "..caaab....c..caab..cc..",
      "..caaab...cab..bb..caaac",
      "...bbb.....b.......caaab",
      ".c......ccc.....c...bbb.",
      "cab....caaab...cab......",
      ".b......bbb.....b.......",
    ],
  },
  paint: {
    id: "paint", name: "Wet Paint", line: "Do not touch. Too late.",
    how: "Spray your mark on 3 walls.", need: 3, have: (p) => Object.keys(p.world?.tags ?? {}).filter((k) => k.startsWith("wall")).length,
    wood: "#e8e6ee", edge: "#ffffff", grip: "#2e2c36", tip: "#8cf05a", wheel: "#5ab0ff", trail: ["#ffffff", "#8cf05a"],
    pal: { a: "#ff4a6a", b: "#3a9aff", c: "#5ad84a", d: "#ffd23a", e: "#b8b4c8" },
    art: [
      "aaaaa..bbbbbb...ccccc.dd",
      "aaaaaabbbbbbbb.ccccccddd",
      ".aaaa..bbbbbb..cccc.dddd",
      ".a.aa..b.bb.b..c.cc..ddd",
      ".a..a....b..b....c...d.d",
      "....a....b..e....c...d..",
      ".e..a....b.......c......",
      "....e....e.......e...e..",
    ],
  },
  petal: {
    id: "petal", name: "Blossom Drift", line: "Lands softer than it looks.",
    how: "Light the nine stone lanterns of Blossom Springs.", need: 9, have: (p) => n(p.world?.lit),
    wood: "#ffd0dc", edge: "#fff0f4", grip: "#4a2a40", tip: "#ff8ab8", wheel: "#ffffff", trail: ["#fff4f8", "#ff8ab8"],
    pal: { a: "#6a3a3a", b: "#ff6a9a", c: "#ffffff", d: "#ffb02a", e: "#ff9ec0" },
    art: [
      "a.......bb.........e....",
      "aaa....bcdb...e.........",
      ".aaaa...bbaa.......bb...",
      "...aaaaaaaaaaaaa..bcdb..",
      ".e.....aa...bb.aaaabb...",
      "......bb...bcdb...aaaa..",
      "..e..bcdb...bb.......aa.",
      "......bb.........e......",
    ],
  },
  nine: {
    id: "nine", name: "Nine Lives", line: "Eight scratches so far.",
    how: "Defeat 5 different bosses.", need: 5, have: (p) => p.bosses.length,
    wood: "#1a1820", edge: "#e84a5a", grip: "#15131a", tip: "#e84a5a", wheel: "#f0ece0", trail: ["#ffffff", "#e8344a"],
    pal: { a: "#f0ece0", b: "#b0a898", c: "#e84a5a" },
    art: [
      "........aa....aa........",
      ".c..c...aaaaaaaa...aaa..",
      ".c..c..aaaaaaaaaa..a.a..",
      "c..c..aac.aaaa.caa.aaa..",
      "c..c..aaccaaaaccaa...a..",
      ".......aaaaccaaaa..aaa..",
      "..c.....baaaaaab........",
      "..c......a.aa.a.........",
    ],
  },
  trip: {
    id: "trip", name: "Round Trip", line: "Stamped at every border, twice at the fun ones.",
    how: "Collect 6 paw stamps for the passport.", need: 6, have: (p) => n(p.world?.stamps),
    wood: "#f0e0bc", edge: "#c8a878", grip: "#3a3a34", tip: "#3a6ad0", wheel: "#c83a3a", trail: ["#fff6e0", "#5a8aff"],
    pal: { a: "#c83a3a", b: "#3a6ad0", c: "#2e8a5a", d: "#a89468" },
    art: [
      "..aaaa..........cccccc..",
      ".a....a.....bb..c....c..",
      "a.a..a.a...b..b.c.cc.c..",
      "a..aa..a.dbdbbdb.d..d.d.",
      "a.aaaa.ad..b..b.c.cc.c..",
      ".a....a.....bb..c....c..",
      "..aaaa..........cccccc..",
      "........................",
    ],
  },
  toybox: {
    id: "toybox", name: "Toy Box", line: "Some assembly required. Some already lost.",
    how: "Find 6 lost toys out in the world.", need: 6, have: (p) => n(p.world?.toys),
    wood: "#3a8ae8", edge: "#a8d8ff", grip: "#2a3a5a", tip: "#ffd23a", wheel: "#ff5a4a", trail: ["#fffbe0", "#ffcf3a"],
    pal: { a: "#ffd23a", b: "#ff8a2a", c: "#16121f", d: "#ff5a4a", e: "#ffffff", f: "#5ad06a" },
    art: [
      "ddd.........aaa......fff",
      "ded........aacaa.....fef",
      "ddd........aaaabbb...fff",
      ".fff..aa...aaaa.....ddd.",
      ".fef..aaaaaaaaaa....ded.",
      ".fff...aaaeeeaaa....ddd.",
      "ddd.....aaaaaaa......fff",
      "ded..eeeeeeeeeeeee...fef",
    ],
  },
  tag: {
    id: "tag", name: "Lost & Found", line: "If found, ride it home.",
    how: "Free 4 of the Lost Ones from the pound.", need: 4, have: (p) => Object.keys(p.pals?.bond ?? {}).length,
    wood: "#c8443a", edge: "#ffb09a", grip: "#3a2226", tip: "#ffd25c", wheel: "#ffd25c", trail: ["#fff0d8", "#ff6a4a"],
    pal: { a: "#ffd25c", b: "#a8721a", c: "#fff4c8", d: "#8a2622", e: "#fff4e8" },
    art: [
      "d..d..d..d..d..d..d..d..",
      "........................",
      "..ee.ee...aaaaa....ee...",
      ".eeeeeee.accaaaa..eeee..",
      ".eeeeeee.acabbaa.eeeeee.",
      "..eeeee..aaabbaa..eeee..",
      "...eee....aaaaa....ee...",
      "....e.....bbbb..........",
    ],
  },
  comet: {
    id: "comet", name: "Last Comet", line: "Seen once in nine lives.",
    how: "Land a line worth 10,000 points.", need: 10000, have: (p) => p.world?.best ?? 0,
    wood: "#1c0f3a", edge: "#ffd25c", grip: "#1a1230", tip: "#ffd25c", wheel: "#fff0b0", trail: ["#ffffff", "#c07aff"],
    pal: { a: "#ffffff", b: "#ffe07a", c: "#ff8a5a", d: "#c04ad8", e: "#5a2aa8", f: "#8ad8ff" },
    art: [
      "...f.........f.......f..",
      "eee........dddccbb......",
      "...eeeeddddddccbbbaaa...",
      ".f....eeeddddcccbbaaaaa.",
      "eeeeeeeeeedddccbbbaaaaa.",
      "....eeeeddddddccbbbaaa..",
      "..f........ddddccbb.....",
      ".......f..........f.....",
    ],
  },
  forty: {
    id: "forty", name: "Forty Feet", line: "Three dead boards and one good reason. She counted the feet.",
    how: "Finish Odessa's story.", need: 1, have: (p) => told(p, "boat"),
    wood: "#6a4a34", edge: "#e8c088", grip: "#3a3a3a", tip: "#e8a060", wheel: "#c8d8d0", trail: ["#fff0d0", "#e8a060"],
    pal: { a: "#c8543a", b: "#4a8a8a", c: "#e0b04a", d: "#d8d4c8", e: "#f4ead0" },
    art: [
      "aaaaaa.bbbbbbb.ccccccccc",
      "a.aaaa.b..bbbb.cccc.cccc",
      "aaaaaadbbbbbbbdccccccccc",
      "aeaaaaddbbb.bbddcccceccc",
      "aaaeaadbbbbbbbdccecccccc",
      "aaaaaa.bbbb..b.ccccccccc",
      "aa.aaa.bbbbbbb.cccccc.cc",
      "aaaaaa.bbbbbbb.ccccccccc",
    ],
  },
  small: {
    id: "small", name: "Small Things", line: "Nobody asked for any of it.",
    how: "Put 9 small things right around the town.", need: 9, have: (p) => Object.values(p.quests?.errands ?? {}).filter((v) => v === 2).length,
    wood: "#2f3a5a", edge: "#8ab0e0", grip: "#242a40", tip: "#f4ead0", wheel: "#ffd25c", trail: ["#ffffff", "#8ab0e0"],
    pal: { a: "#ffd25c", b: "#f4ead0", c: "#e87a8a", d: "#8ce0b4", e: "#8ab0e0" },
    art: [
      "........................",
      "..a.....bbb.......c.....",
      "..a....b.b.b.....ccc....",
      "aaaaa..bbbbb.dd.ccccc...",
      "..a....b.b.b.dd..ccc....",
      "..a.....bbb.......c.....",
      "....e...........e.......",
      "........................",
    ],
  },
  way: {
    id: "way", name: "Right of Way", line: "Somebody up there needed a minute. You had one.",
    how: "Help 12 people by the road, up in the city.", need: 12, have: (p) => Object.values(p.quests?.jobs ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0),
    wood: "#3a3a48", edge: "#c8c8d8", grip: "#24242e", tip: "#ffd23a", wheel: "#f0f0f0", trail: ["#ffffff", "#ffd23a"],
    pal: { a: "#f0ece0", b: "#ff5a4a", c: "#e8a060", d: "#ffd23a" },
    art: [
      "dddddddddddddddddddddddd",
      "........................",
      "aaa..aaa..aaa..aaa.....b",
      "........................",
      ".............ccc.......b",
      "aaa..aaa..aaaccc..aaa..b",
      ".............ccc........",
      "dddddddddddddddddddddddd",
    ],
  },
  scales: {
    id: "scales", name: "One That Got Away", line: "It was this long. It still is.",
    how: "Pull 10 different things out of the water at Rope's End.", need: 10, have: (p) => (p.world ? fishCount(p.world) : 0),
    wood: "#1c5a78", edge: "#8ae8e0", grip: "#16283a", tip: "#ff9a5a", wheel: "#f4ead0", trail: ["#e8fffa", "#4ac8d8"],
    pal: { a: "#8ae8e0", b: "#3aa0b0", c: "#ff9a5a", d: "#f4ead0", e: "#101826", f: "#d8604a" },
    art: [
      "c........abbabbabb......",
      "cc.....bbabbabbabbaaa...",
      "fcc..bbabbabbabbabcaaaa.",
      ".fccbabbabbabbabbacadeaa",
      ".fccabbabbabbabbabcaaaaa",
      "fcc..babbabbabbabbacddff",
      "cc.....abbabbabbabaddd..",
      "c.......ccf..ccf........",
    ],
  },
};
export const DECK_IDS = Object.keys(DECKS) as DeckId[];
export const isDeck = (v: unknown): v is DeckId => typeof v === "string" && Object.hasOwn(DECKS, v);
export const deckOpen = (p: Profile, id: DeckId) => DECKS[id].need === 0 || DECKS[id].have(p) >= DECKS[id].need || !!p.world?.boards?.includes(id);
/** The deck under this player's feet. */
export const deckOf = (p: Profile): DeckId => { const b = p.world?.board; return isDeck(b) && deckOpen(p, b) ? b : "alley"; };
/** Writes newly earned decks into the save and returns them. Once earned, a deck stays. */
export function claimDecks(p: Profile): DeckId[] {
  let fresh: DeckId[] | null = null;
  for (const id of DECK_IDS) if (DECKS[id].need > 0 && !p.world?.boards?.includes(id) && DECKS[id].have(p) >= DECKS[id].need) (fresh ??= []).push(id);
  if (!fresh) return NONE;
  const w = worldOf(p); w.boards = [...(w.boards ?? []), ...fresh];
  return fresh;
}
const NONE: DeckId[] = [];
