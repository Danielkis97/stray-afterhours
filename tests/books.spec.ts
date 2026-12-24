import { test, expect } from "@playwright/test";
import { DECKS, deckOpen, deckOf } from "../src/night/data/boards";
import { CRITTERS, crittersOf, KEEPSAKES, lent, pageFull, pageOf, ROD_AT } from "../src/night/data/critters";
import { FISH, FISH_OF, fishCount, fishOf, FLOATS, floatOf, keep, sizeOf, wellKnown, WATERS, type WaterId } from "../src/night/data/fish";
import type { Profile } from "../src/night/game/loot";
import type { WorldSave } from "../src/night/world/places";

// What the books of the open world count, without a browser: walls, animals, fish and what is lent for a full page.
const world = (w: Partial<WorldSave> = {}): WorldSave => ({ stamps: [], toys: [], seen: [], lit: [], tags: {}, ...w });
const who = (w: WorldSave) => ({ world: w }) as unknown as Profile;

test("only walls count for the deck of wet paint, and a deck once won stays", () => {
  const some = who(world({ tags: { snow: 3, boat: 3, wall: 4 } })); expect(DECKS.paint.have(some)).toBe(1); expect(deckOpen(some, "paint")).toBe(false);
  const all = who(world({ tags: { wall: 1, "wall:workshop": 1, "wall:canal": 1 } })); expect(DECKS.paint.have(all)).toBe(3); expect(deckOpen(all, "paint")).toBe(true);
  const old = who(world({ tags: { snow: 3, boat: 3, wall: 1 }, boards: ["paint"], board: "paint" })); expect(deckOpen(old, "paint")).toBe(true); expect(deckOf(old)).toBe("paint");
});

test("a region lends its thing once the page is full, and keeps its word when the page grows", () => {
  const w = world({ stamps: ["marsh"] }); expect(pageFull("marsh", w, [3])).toBe(false);
  w.toys = ["3"]; w.critters = crittersOf("marsh").map((c) => c.id); const open = pageOf("marsh", w, [3]).filter(([, n, m]) => n < m).map(([t]) => t);
  expect(open, "nothing of the animals or the toys is missing any more").not.toEqual(expect.arrayContaining(["Awake here", "Lost toys"]));
  expect(lent(world({ notes: ["gift:beach"] }))).toEqual([KEEPSAKES.beach.held]); // the page of the beach has grown since
  expect(new Set(CRITTERS.map((c) => c.id)).size).toBe(CRITTERS.length);
});

test("five waters with five different things each, and every beat can be followed", () => {
  for (const w of Object.keys(WATERS) as WaterId[]) expect(fishOf(w).map((f) => f.shade).sort()).toEqual(["broad", "long", "small", "still", "toll"]);
  for (const f of FISH) { expect(Math.min(...f.beat), f.id).toBeGreaterThanOrEqual(0.5); expect(f.pulls).toBeGreaterThan(2); for (const k of [0, 0.5, 1]) { const cm = sizeOf(f, k, k); expect(cm).toBeGreaterThanOrEqual(f.size[0]); expect(cm).toBeLessThanOrEqual(f.size[1]); } }
});

test("the book keeps count and the largest, the great one waits for four others, floats and the rod come with it", () => {
  const w = world(); expect(keep(w, "penny", 9)).toMatchObject({ fresh: true }); expect(keep(w, "penny", 7)).toMatchObject({ fresh: false, record: false }); expect(keep(w, "penny", 12)).toMatchObject({ record: true });
  expect(w.fish!.penny).toEqual([3, 12]); expect(fishCount(w)).toBe(1); expect(wellKnown(w, "canal")).toBe(false);
  for (const f of fishOf("canal")) if (f.shade !== "toll") keep(w, f.id, f.size[0]); expect(wellKnown(w, "canal")).toBe(true); expect(wellKnown(w, "sea")).toBe(false);
  w.float = "moon"; expect(floatOf(w)).toBe("cork"); w.float = "duck"; expect(floatOf(w)).toBe("duck"); expect(FLOATS[0].need).toBe(0);
  expect(lent(w)).not.toContain("rod"); for (const f of FISH.slice(0, ROD_AT)) keep(w, f.id, f.size[0]); expect(lent(w)).toContain("rod"); expect(FISH_OF.penny.water).toBe("canal");
});
