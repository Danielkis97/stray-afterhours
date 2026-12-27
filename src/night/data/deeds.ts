// The night's work (rules 4): six things to do up there that are not a fight, and what doing them leaves with you until
// the morning. Which of them are about, and what each one pays, is dealt anew every night (game/deeds); words only here.

export const DEED_IDS = ["hour", "weight", "minute", "scales", "round", "lamps"] as const;
export type DeedId = (typeof DEED_IDS)[number];
export type DeedDef = { name: string; /** What to do, in the bar and on the map. */ task: string; /** The tip when one stands before it for the first time. */ tip: string; /** Said when it is done. */ done: string; /** In the codex. */ note: string };
export const DEEDS: Record<DeedId, DeedDef> = {
  hour: { name: "The Stuck Hour", task: "Stand by the clock until it goes", tip: "This clock is stuck. It only moves while you <b>stand in its ring</b>, and somebody out there likes it stuck.", done: "THE CLOCK GOES AGAIN",
    note: "A street clock that stopped at twelve and is not sorry. It goes as long as somebody keeps it company." },
  weight: { name: "A Weight off the Clock", task: "Carry the weight to its clock", tip: "A <b>clock weight</b>. Walk over it to pick it up and carry it to the clock it fell out of. It is slow work, and a dash drops it.", done: "THE WEIGHT HANGS AGAIN",
    note: "Somebody took it for gold, then for a doorstop. The clock two streets on has been light-headed since." },
  minute: { name: "The Runaway Minute", task: "Catch it three times", tip: "A <b>runaway minute</b>. It bolts when you come close and has to catch its breath. Touch it three times. Shooting at it is rude and does nothing.", done: "A MINUTE BACK",
    note: "Small, brass, wound up. It left between 11:59 and midnight and has been late ever since." },
  scales: { name: "The Scales", task: "Stand on the side you want", tip: "The <b>scales</b> offer two things and give one. Stand on the side you want. The other side takes it personally.", done: "WEIGHED AND PAID",
    note: "The Tollkeepers weighed the first tolls on them. They still give, but never both." },
  round: { name: "Five Small Bells", task: "Ring all five in thirteen seconds", tip: "Five <b>small bells</b>. Run past one and it rings. Ring the other four before the thirteen seconds are over.", done: "ALL FIVE RANG",
    note: "Practice bells. Whoever learned to ring the big one learned it here, out of breath." },
  lamps: { name: "Four Dead Lamps", task: "Stand under each until it burns", tip: "Four <b>dead lamps</b>. Stand under one for a moment and it burns again. Light brings company.", done: "THE STREET HAS LIGHT",
    note: "The lamplighter is asleep like everybody else. The ladder is still leaning somewhere." },
};

/** What a finished piece of work leaves with you. Each of them asks for another way to walk through the night. */
export const BOON_IDS = ["stroke", "lead", "lamp", "still", "late", "door", "boards", "change"] as const;
export type BoonId = (typeof BOON_IDS)[number];
export type BoonDef = { name: string; color: string; /** What it does, one sentence. */ text: string; /** Two or three words for a sign. */ short: string };
export const BOONS: Record<BoonId, BoonDef> = {
  stroke: { name: "Thirteenth Stroke", color: "#ffd25c", text: "Every thirteenth kill rings a bell around you.", short: "EVERY 13TH KILL RINGS" },
  lead: { name: "Dead Weight", color: "#c8b0a0", text: "Your dash comes down like a clock weight and hits everybody around you.", short: "YOUR DASH HITS THE GROUND" },
  lamp: { name: "Lamplighter", color: "#ffb84a", text: "Next to a burning street lamp your skills come back a quarter faster.", short: "FASTER NEXT TO A LAMP" },
  still: { name: "Stopped Clock", color: "#8ad8ff", text: "Stand still for a second and everybody around you slows down.", short: "STAND STILL TO SLOW THEM" },
  late: { name: "Running Late", color: "#7ee08a", text: "Three seconds without a stop, and you run faster and gems come from further away.", short: "KEEP RUNNING" },
  door: { name: "Side Door", color: "#c08aff", text: "A second dash right after the first, once every thirteen seconds.", short: "A SECOND DASH" },
  boards: { name: "Loose Boards", color: "#e0a060", text: "Crates and barrels you break fly at somebody.", short: "WHAT YOU BREAK FLIES" },
  change: { name: "Keep the Change", color: "#ffe27a", text: "Every handful of caps you pick up flies at somebody.", short: "CAPS FLY AT SOMEBODY" },
};
