import type { SpeciesId } from "../gfx/species";

// Named Undercity characters who run the town's services, and the barks townsfolk say in passing.
export type NpcId = "merchant" | "fixer" | "barber" | "gatekeeper" | "curator" | "banker" | "tinker";
export type NamedNpc = { id: NpcId; name: string; title: string; species: SpeciesId; station: string; lines: string[] };

export const NAMED_NPCS: Record<NpcId, NamedNpc> = {
  merchant: { id: "merchant", name: "Ma Bodega", title: "Merchant", species: "bunny", station: "merchant", lines: [
    "Fresh stock every midnight, sugar. Yesterday's is somebody else's problem.",
    "Caps up front. The Night Shift doesn't do credit.",
    "That jacket? Pulled it off a Bin Bruiser myself. Barely bloodstained.",
  ] },
  fixer: { id: "fixer", name: "Static", title: "The Fixer", species: "robot", station: "board", lines: [
    "Three jobs a day. Do them, get paid. Don't ask who's paying.",
    "Contracts close when your run does. Extract or not, I keep score.",
    "Somebody wants a boss dead. Somebody always wants a boss dead.",
  ] },
  barber: { id: "barber", name: "Lady Clipz", title: "Barber", species: "human", station: "mirror", lines: [
    "Sit. New look, same Stray. Nobody up top will recognise you.",
    "The mirror only changes how you look out here. Down in the Night Shift you fight as yourself.",
  ] },
  gatekeeper: { id: "gatekeeper", name: "Old Rivets", title: "Gatekeeper", species: "bull", station: "depths", lines: [
    "These gates were sealed before I was born. Something behind them is waking up.",
    "When the chains glow, stand back. That's all I'm allowed to say.",
    "I've held this gate since before the Chairman got fat.",
  ] },
  curator: { id: "curator", name: "Professor Molt", title: "Hall Curator", species: "frog", station: "statue", lines: [
    "Twelve Strays, twelve ways to survive the night. Touch a plinth to walk in their shoes.",
    "The dark statues? Earn them, or carry their mark on your wallet.",
    "Every legend in this hall started with one bad night.",
  ] },
  tinker: { id: "tinker", name: "Kiln", title: "Tinker", species: "dragon", station: "workshop", lines: [
    "Bring me scrap and I'll make it sing. Bring me a boss core and I'll make it scream.",
    "Five upgrades per piece. After that the metal starts to argue.",
    "Don't need it? Salvage it. Nothing goes to waste in the Undercity.",
  ] },
  banker: { id: "banker", name: "Vault", title: "Banker", species: "alien", station: "locker", lines: [
    "Whatever you extract lands here. Whatever you lose stays in the city.",
    "Your locker, your gear. Equip it before you head out.",
  ] },
};

// Short barks townsfolk say when you walk past.
export const BARKS = [
  "Van leaves in forty-five, don't miss it.",
  "Heard the Golden Rat's out tonight.",
  "Rat King's been quiet. Too quiet.",
  "You smell like the Spillway.",
  "Nice look. Lady Clipz?",
  "Don't trust the possums.",
  "Big Cheese took my lunch money.",
  "I extracted with three chests once. Once.",
  "The Dogcatcher's got a new net.",
  "Neon Row's lit up again.",
  "Ma Bodega's got new kicks.",
  "Who keeps feeding the pigeons?",
];
