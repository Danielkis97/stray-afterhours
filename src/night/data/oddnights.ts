// The odd nights: eight nights with a house rule of their own, pinned to the board next to the Night Orders. Each has one
// goal; reaching it once lights a sign over the board in Lowbell and puts a trophy on the wall. Tonight's Order takes one
// of the same rules, another every day, the same for everybody. The rules themselves are in game/law.
import { Rng } from "../core/rng";
import { ARCANA_IDS, type ArcanaId } from "./arcana";
import { seedOf, type Orders } from "./orders";

export const LAW_IDS = ["dark", "dash", "lives", "staff", "fast", "hand", "gold", "rivals"] as const;
export type LawId = (typeof LAW_IDS)[number];
export type LawDef = { id: LawId; name: string; color: string; /** The rule, in one or two plain sentences. */ rule: string; /** What has to happen. */ goal: string; of: number; unit: string; /** Said when the night begins. */ start: string; /** Pinned to the sign once it is done. */ done: string };
export const LAWS: Record<LawId, LawDef> = {
  dark: { id: "dark", name: "Unpaid Bill", color: "#8a9aff", of: 10, unit: "wave", goal: "Reach wave 10.", start: "NOBODY PAID FOR THE LIGHT",
    rule: "The city has not paid for its electricity. No lamp burns all night. Whatever is far away from you creeps, and what is close has already seen you.", done: "The bill was paid by somebody who wants to stay unknown." },
  dash: { id: "dash", name: "Hands Full", color: "#5af0e0", of: 8, unit: "wave", goal: "Reach wave 8.", start: "YOUR DASH DOES THE WORK",
    rule: "You carry the shopping. Your skills stay silent and your dash does the work. It comes back three times as fast, and every skill level you take makes it hit harder.", done: "Nothing was dropped. One egg." },
  lives: { id: "lives", name: "Three Lives", color: "#ff5a8a", of: 10, unit: "wave", goal: "Reach wave 10.", start: "THREE LIVES. NO MORE",
    rule: "Every hit costs one of your three lives, however small it is. Nothing heals. Every new wave gives one back, and every Tollkeeper you beat gives back all of them.", done: "The other six are still in the drawer." },
  staff: { id: "staff", name: "Staff Meeting", color: "#ffb04a", of: 5, unit: "keeper", goal: "Beat five Tollkeepers.", start: "THE KEEPERS COME ONE AFTER THE OTHER",
    rule: "The Tollkeepers have a meeting, and you are on the agenda. One comes every wave. You begin with eight level-ups, and each of them leaves you two more. No strokes tonight: they left them at home.", done: "Minutes of the meeting: it went badly." },
  fast: { id: "fast", name: "Overwound", color: "#ffe25a", of: 10, unit: "wave", goal: "Reach wave 10.", start: "THE CLOCK RUNS TOO FAST",
    rule: "Somebody has wound the clock too far. Everything runs a third faster: they do, you do, and so does the night.", done: "Home before one had left." },
  hand: { id: "hand", name: "Sealed Hand", color: "#c08aff", of: 10, unit: "wave", goal: "Reach wave 10.", start: "THESE ARE YOUR CARDS",
    rule: "No level-ups tonight. You are dealt six skills and four talents, and that is your hand. It gets better with every second wave, and each Tollkeeper you beat evolves one skill.", done: "One plays what one is dealt." },
  gold: { id: "gold", name: "Payday", color: "#ffd23a", of: 13, unit: "rat", goal: "Catch thirteen Golden Rats.", start: "ALL THE GOLDEN RATS ARE OUT",
    rule: "The Golden Rats have been paid and are out on the town, one after the other. They run. The first three carry a chest, the rest only change.", done: "Thirteen. They want a union now." },
  rivals: { id: "rivals", name: "Old Colleagues", color: "#ff7a4a", of: 6, unit: "rival", goal: "Win six duels.", start: "EVERYBODY WANTS A WORD WITH YOU",
    rule: "All the other Wakers are awake tonight, and every one of them wants to know who is better. A new duel every wave.", done: "They all say they let you win." },
};
/** Cards whose price or gift means nothing under a rule: they are not dealt that night. */
export const IDLE_CARDS: Partial<Record<LawId, readonly ArcanaId[]>> = { lives: ["glass", "vampire", "secondwind", "overclock"], dash: ["overclock", "coldblood"], hand: ["rushhour"] };
/** Gifts of a shrine and deals of the alley dealer (by their place in DEALS) that would be empty or free under a rule. */
export const IDLE_GIFTS: Partial<Record<LawId, readonly string[]>> = { lives: ["hp", "armor"], dash: ["multi", "haste"], hand: ["reroll"] };
export const IDLE_DEALS: Partial<Record<LawId, readonly number[]>> = { lives: [0, 2, 4, 5], dash: [1, 2] };
export const lawBits = (ids: readonly LawId[]) => ids.reduce((n, id) => n | (1 << LAW_IDS.indexOf(id)), 0);
export const lawsOf = (bits: number) => LAW_IDS.filter((_, i) => bits & (1 << i));

export const dayKey = (d = new Date()) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
/** Seconds until the next night is posted (midnight UTC, like the weekly one). */
export const dayLeft = (d = new Date()) => 864e5 - (d.getTime() % 864e5);
/** Tonight's Order: a city, one card and one house rule. Eight days show all eight rules, in an order of their own. */
export function tonight(day = dayKey()): Orders {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 864e5), round = Math.floor(n / 8), order = (k: number) => new Rng(seedOf(`odd-round/${k}`)).shuffle([...LAW_IDS]);
  const now = order(round), before = order(round - 1); if (now[0] === before[7]) [now[0], now[1]] = [now[1], now[0]]; // never the same one twice in a row
  const seed = seedOf(`tonight/${day}`), law = now[((n % 8) + 8) % 8]; return { week: day, day, seed, arcana: new Rng(seed ^ 0x3c6ef372).shuffle(ARCANA_IDS.filter((a) => !IDLE_CARDS[law]?.includes(a))).slice(0, 1), law };
}
/** An odd night: always the same city, so that one can learn it. */
export const oddNight = (id: LawId): Orders => ({ week: LAWS[id].name, odd: true, seed: seedOf(`odd/${id}`), arcana: [], law: id });
export type OddRecord = { done?: number; score: number; best: number; tries: number };
export type DayRecord = { day: string; score: number; wave: number; tries: number; /** Different days somebody went out for it. */ days: number };
