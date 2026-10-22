// Arcana: run-changing rule cards offered at the start of waves 10, 20, 30, ...
// Every card is a trade-off: a new rule plus a price. Effects live in run.ts hooks.
export type ArcanaId =
  | "glass" | "chain" | "minibombs" | "overclock" | "static" | "coldblood"
  | "vampire" | "biggame" | "secondwind" | "magnetar" | "rushhour" | "lucky";
export type ArcanaDef = { id: ArcanaId; name: string; numeral: string; color: string; icon: number; gain: string; cost: string };

export const ARCANA: Record<ArcanaId, ArcanaDef> = {
  glass: { id: "glass", numeral: "I", name: "Glass Cannon", color: "#ff7ab8", icon: 20, gain: "+40% damage.", cost: "-35% max health." },
  chain: { id: "chain", numeral: "II", name: "Chain Reaction", color: "#ff8a3a", icon: 2, gain: "Critical hits explode for 40% of the hit around the target.", cost: "-10% damage." },
  minibombs: { id: "minibombs", numeral: "III", name: "Mini Bombs", color: "#ffb04a", icon: 11, gain: "Kills have a 10% chance to leave a bomb that blows up a moment later.", cost: "-10% area." },
  overclock: { id: "overclock", numeral: "IV", name: "Overclock", color: "#5af0ff", icon: 21, gain: "Skills recharge 25% faster.", cost: "You take 20% more damage." },
  static: { id: "static", numeral: "V", name: "Static Field", color: "#c39bff", icon: 7, gain: "Every hit has a 12% chance to arc 50% of its damage to a nearby enemy.", cost: "-8% movement speed." },
  coldblood: { id: "coldblood", numeral: "VI", name: "Cold Blood", color: "#7ad8ff", icon: 4, gain: "Slowed and frozen enemies take 50% more damage.", cost: "Fire damage -25%." },
  vampire: { id: "vampire", numeral: "VII", name: "Night Feeder", color: "#e84a5a", icon: 28, gain: "Every 8th kill heals 2 health.", cost: "No passive regeneration; heal pickups restore half." },
  biggame: { id: "biggame", numeral: "VIII", name: "Big Game", color: "#ffd25c", icon: 13, gain: "+60% damage to elites and bosses.", cost: "-15% damage to everything else." },
  secondwind: { id: "secondwind", numeral: "IX", name: "Second Wind", color: "#7ee08a", icon: 23, gain: "Once, a killing blow leaves you at half health and blasts enemies away.", cost: "-15 max health." },
  magnetar: { id: "magnetar", numeral: "X", name: "Magnetar", color: "#9fe3ff", icon: 25, gain: "Pickup range x2.5; every 10s all gems fly to you.", cost: "-10% damage." },
  rushhour: { id: "rushhour", numeral: "XI", name: "Rush Hour", color: "#ff4fd8", icon: 31, gain: "+35% XP and +25% score.", cost: "Enemies spawn 30% faster." },
  lucky: { id: "lucky", numeral: "XII", name: "Lucky Seven", color: "#ffe08a", icon: 26, gain: "+15% crit chance; crits deal x2.5 instead of x2.", cost: "Non-critical hits deal 10% less." },
};
export const ARCANA_IDS = Object.keys(ARCANA) as ArcanaId[];
export const ARCANA_EVERY = 10;
