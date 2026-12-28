// The town opens step by step. Whoever begins a new save finds the violet arch, the locker and the mirror; after the first
// night the merchant and the contracts open, after the second the workshop and the shelter, and the books on the bar come the
// same way. Nothing is ever taken away: a save that was begun before this rule, and everybody after two nights, has it all.
import type { Profile } from "./loot";

type Shop = "merchant" | "board" | "workshop" | "shelter";
type Tile = "codex" | "journal" | "trophies" | "passport" | "orders";
export const SHOPS: Record<Shop, number> = { merchant: 1, board: 1, workshop: 2, shelter: 2 };
export const TILES: Record<Tile, number> = { codex: 1, journal: 1, trophies: 1, passport: 2, orders: 2 };
/** Nights until nothing is shut any more. */
export const ALL_OPEN = 2;
const nights = (p: Profile) => (p.first?.steps ? p.runs : ALL_OPEN);
/** What the sign on a shut door says, or undefined when the door is open. Whoever has freed somebody already may visit them. */
export const shutSign = (p: Profile, id: string): string | undefined => { const n = SHOPS[id as Shop]; return n === undefined || nights(p) >= n || (id === "shelter" && Object.keys(p.pals?.bond ?? {}).length > 0) ? undefined : n === 1 ? "Opens after your first night up top." : "Opens after your second night up top."; };
/** Is this button on the bar yet? A book somebody already has something in is never hidden. */
export const tileOpen = (p: Profile, id: string): boolean => {
  const n = TILES[id as Tile]; if (n === undefined || nights(p) >= n) return true;
  return (id === "journal" && Object.keys(p.quests?.at ?? {}).length + (p.quests?.got?.length ?? 0) > 0) || (id === "passport" && (p.world?.stamps?.length ?? 0) > 0);
};
const NEWS = [
  { title: "Two shutters go up", text: "Ma Bodega sells gear now, and Static has three jobs a day on the board. Your Codex, Journal and Trophies are on the bar above." },
  { title: "The whole town is awake", text: "Kiln makes your gear stronger, and the animals you free move into the Shelter. Passport and Orders are on the bar above." },
];
/** What has opened since the last visit, told once. Changes the save when there is something to tell. */
export function freshlyOpen(p: Profile): { title: string; text: string } | null {
  const f = p.first; if (!f?.steps) return null; const n = Math.min(ALL_OPEN, p.runs); if (n <= (f.told ?? 0)) return null;
  f.told = n; return NEWS[n - 1];
}
