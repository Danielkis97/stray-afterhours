import { SLOTS, SLOT_NAMES, type Slot } from "./content";
import { TOLLWORK } from "./works";

// Item definitions are the shared, versioned part of an item: what it is and how each
// game mode treats it. Instances (rolled, owned copies) reference a definition by defId.
export const ITEM_DEF_VERSION = 1;
export type GameMode = "nightshift" | "depths" | "pit" | "undercity";
export type ItemDef = {
  defId: string;
  version: number;
  category: "gear" | "material" | "blueprint" | "cosmetic" | "relic";
  slot: Slot | null;
  name: string;
  visual: string; // appearance layer key for the avatar composer
  tradeable: boolean;
  mintable: boolean;
  // Per-mode behaviour. Night Shift currently applies the rolled stat lines only.
  modes: Partial<Record<GameMode, { effect: string }>>;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const ITEM_DEFS: Record<string, ItemDef> = {};
for (const slot of SLOTS)
  for (const name of SLOT_NAMES[slot]) {
    const defId = `${slot}.${slug(name)}`;
    ITEM_DEFS[defId] = { defId, version: ITEM_DEF_VERSION, category: "gear", slot, name, visual: defId, tradeable: true, mintable: false, modes: { nightshift: { effect: "stats" } } };
  }

// Tollwork (data/works): definitions of their own, never in the pool that rollItem draws from, so old dice stay what they were.
for (const t of Object.values(TOLLWORK)) ITEM_DEFS[t.defId] = { defId: t.defId, version: ITEM_DEF_VERSION, category: "gear", slot: t.slot, name: t.name, visual: t.defId, tradeable: true, mintable: false, modes: { nightshift: { effect: "stats" }, depths: { effect: "stats" } } };

export const defIdFor = (slot: Slot, base: string) => `${slot}.${slug(base)}`;
// Best-effort lookup for items saved before definitions existed: match the base name at the end.
export function guessDefId(slot: Slot, name: string): string {
  const base = SLOT_NAMES[slot].find((b) => name.endsWith(b));
  return base ? defIdFor(slot, base) : `${slot}.unknown`;
}
