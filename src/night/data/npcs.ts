import type { SpeciesId } from "../gfx/species";
import { ALL_AWAKE } from "../core/edition";

// Named Undercity characters who run the town's services, and the barks townsfolk say in passing.
export type NpcId = "merchant" | "fixer" | "barber" | "gatekeeper" | "curator" | "banker" | "tinker";
export type NamedNpc = { id: NpcId; name: string; title: string; species: SpeciesId; station: string; lines: string[] };

export const NAMED_NPCS: Record<NpcId, NamedNpc> = {
  merchant: { id: "merchant", name: "Ma Bodega", title: "Merchant", species: "bunny", station: "merchant", lines: [
    "Fresh stock every midnight, sugar. Yesterday's is somebody else's problem.",
    "Caps up front. The thirteenth hour doesn't do credit.",
    "That jacket? Pulled it off a Bin Bruiser myself. Barely bloodstained.",
  ] },
  fixer: { id: "fixer", name: "Static", title: "The Fixer", species: "robot", station: "board", lines: [
    "Three jobs a day. Do them, get paid. Don't ask who's paying.",
    "Contracts close when your run does. Extract or not, I keep score.",
    "Somebody wants a boss dead. Somebody always wants a boss dead.",
  ] },
  barber: { id: "barber", name: "Lady Clipz", title: "Barber", species: "human", station: "mirror", lines: [
    "Sit. New look, same you. Nobody down here will be fooled.",
    "The mirror changes who you are down here. Up there a Waker goes out for you.",
  ] },
  gatekeeper: { id: "gatekeeper", name: "Old Rivets", title: "Gatekeeper", species: "bull", station: "depths", lines: [
    "These gates were sealed before I was born. Something behind them is waking up.",
    "When the chains glow, stand back. That's all I'm allowed to say.",
    "I've held this gate since before the Chairman got fat.",
    "Show me you can last ten waves up top, and I'll lift the bar for you. The sewers don't forgive.",
    "The other gate? Not mine. It drops its own chains for whoever brings a stroke of the bell home.",
    "I went up that tower once. Met myself on the stairs. We agreed not to talk about it.",
  ] },
  curator: { id: "curator", name: "Professor Molt", title: "Hall Curator", species: "frog", station: "statue", lines: [
    "Twelve Wakers, twelve ways to survive the night. Touch a plinth to walk in their shoes.",
    ALL_AWAKE ? "The plinth at the end? Nobody ever told me what to carve on it. I only dust it." : "A dark statue is only asleep. It wants a reason. Two are carved on every plinth, and one is enough.",
    "Every legend in this hall started with one bad night.",
  ] },
  tinker: { id: "tinker", name: "Kiln", title: "Tinker", species: "dragon", station: "workshop", lines: [
    "Bring me scrap and I'll make it sing. Bring me a boss core and I'll make it scream.",
    "Five upgrades per piece. After that the metal starts to argue.",
    "Don't need it? Salvage it. Nothing goes to waste in Lowbell.",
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

// Townsfolk roles: every wandering Stray has a name, a job and things worth hearing.
export type TownRole = { role: string; stay?: boolean; music?: boolean; speed?: number; lines: string[] };
export const TOWN_ROLES: TownRole[] = [
  { role: "Scout", lines: [
    "The Rat King calls a swarm when he's hurt. Clear the rats, then hit him.",
    "The Dogcatcher throws nets. Dash the moment you see the shadow.",
    "Chairman Fatcat charges in a straight line. Step aside and punish.",
    "Gnasher dives under the street. Watch for the bubbles.",
  ] },
  { role: "Veteran", lines: [
    "The van comes after every keeper. Miss it and you keep fighting.",
    "Shields only break fast to their own element. Check the colour.",
    "Elites drop wire, bosses drop cores. Kiln pays off both.",
    "An Arcana card always has a price. Read it before you pick.",
  ] },
  { role: "Busker", stay: true, music: true, lines: [
    "This one's for everyone who didn't make the van.",
    "Tips welcome. Caps, not compliments.",
    "Brother Bass taught me everything. Well, the loud parts.",
  ] },
  { role: "Night Watch", speed: 30, lines: [
    "Gates stay shut. Orders from above. Well, below.",
    "Quiet tonight. Too quiet. Stay sharp.",
    "If you see the Golden Rat out there, don't let it get away.",
  ] },
  { role: "Noodle Cook", stay: true, lines: [
    "Noodles! Best in Lowbell. Only noodles in Lowbell.",
    "Extra spicy for anyone who survived wave twenty.",
  ] },
  { role: "Runner Kid", speed: 70, lines: [
    "Race you to the fountain!",
    "One day I'm gonna have a statue in the Hall.",
    "Is it true the Wyrm can breathe four elements?",
  ] },
  { role: "Gossip", lines: [
    "Heard Ma Bodega gets her stock from the Spillway. Don't ask.",
    "Static the Fixer used to be a vending machine. True story.",
    "Somebody saw lights behind the sealed gates last night.",
  ] },
  { role: "Collector", lines: [
    "Every Waker in the Hall was a nobody once.",
    "A +5 legendary? I'd trade my tail for one.",
    "Salvage is for quitters. Upgrade everything.",
  ] },
];
export const TOWN_NAMES = ["Dizzy", "Pockets", "Mumbles", "Spike", "Lulu", "Tank", "Pixel", "Gravy", "Sable", "Jinx", "Clover", "Rook", "Moth", "Kettle", "Bingo", "Vex", "Nacho", "Ziggy", "Pebble", "Wren", "Biscuit", "Fuse", "Juno", "Rascal", "Tofu", "Marlowe", "Ash", "Pip"];
