// Arcana: run-changing rule cards, the reward for beating a boss (every five waves or so).
// Owner 26.10.: more often and harder choices, so gains and prices are both steep.
// Every card is a trade-off: a new rule plus a price. Effects live in run.ts hooks.
export type ArcanaId =
  | "glass" | "chain" | "minibombs" | "overclock" | "static" | "coldblood"
  | "vampire" | "biggame" | "secondwind" | "magnetar" | "rushhour" | "lucky";
export type ArcanaDef = { id: ArcanaId; name: string; numeral: string; color: string; icon: number; gain: string; cost: string };

export const ARCANA: Record<ArcanaId, ArcanaDef> = {
  glass: { id: "glass", numeral: "I", name: "Glass Cannon", color: "#ff7ab8", icon: 148, gain: "+60% damage.", cost: "-45% max health." },
  chain: { id: "chain", numeral: "II", name: "Chain Reaction", color: "#ff8a3a", icon: 149, gain: "Critical hits explode for 60% of the hit around the target.", cost: "-15% damage." },
  minibombs: { id: "minibombs", numeral: "III", name: "Mini Bombs", color: "#ffb04a", icon: 150, gain: "Kills have an 18% chance to leave a bomb that blows up a moment later.", cost: "-15% area." },
  overclock: { id: "overclock", numeral: "IV", name: "Overclock", color: "#5af0ff", icon: 151, gain: "Skills recharge 35% faster.", cost: "You take 35% more damage." },
  static: { id: "static", numeral: "V", name: "Static Field", color: "#c39bff", icon: 152, gain: "Every hit has a 20% chance to arc 50% of its damage to a nearby enemy.", cost: "-12% movement speed." },
  coldblood: { id: "coldblood", numeral: "VI", name: "Cold Blood", color: "#7ad8ff", icon: 153, gain: "Slowed and frozen enemies take 75% more damage.", cost: "Fire damage -40%." },
  vampire: { id: "vampire", numeral: "VII", name: "Night Feeder", color: "#e84a5a", icon: 154, gain: "Every 6th kill heals 3 health.", cost: "No passive regeneration; heal pickups restore half." },
  biggame: { id: "biggame", numeral: "VIII", name: "Big Game", color: "#ffd25c", icon: 155, gain: "+90% damage to elites and bosses.", cost: "-25% damage to everything else." },
  secondwind: { id: "secondwind", numeral: "IX", name: "Second Wind", color: "#7ee08a", icon: 156, gain: "Once, a killing blow leaves you at half health and blasts enemies away.", cost: "-25 max health." },
  magnetar: { id: "magnetar", numeral: "X", name: "Magnetar", color: "#9fe3ff", icon: 157, gain: "Pickup range x3; every 10s all gems fly to you.", cost: "-15% damage." },
  rushhour: { id: "rushhour", numeral: "XI", name: "Rush Hour", color: "#ff4fd8", icon: 158, gain: "+50% XP and +40% score.", cost: "Enemies spawn 50% faster." },
  lucky: { id: "lucky", numeral: "XII", name: "Lucky Seven", color: "#ffe08a", icon: 159, gain: "+20% crit chance; crits deal x3 instead of x2.", cost: "Non-critical hits deal 20% less." },
};
export const ARCANA_IDS = Object.keys(ARCANA) as ArcanaId[];
export const ARCANA_EVERY = 5;
