// What the buttons of a pad do, and what is printed on them. Every action has a list of buttons, the first is the one that is
// shown. Buttons may do one thing in a fight, another in the town and a third in a menu, but never two at once. Start is fixed:
// it pauses, leaves a page and reaches for the buttons of the town, so there is always a way out.
import { kept } from "./store";
import { settings } from "./settings";
import type { Pad } from "./pad";

export type PadSet = "xbox" | "playstation" | "nintendo";
export const PAD_SETS: PadSet[] = ["xbox", "playstation", "nintendo"];
type Where = "fight" | "town" | "menu";
export type PadAct = "dash" | "use" | "ult" | "ability" | "pause" | "board" | "map" | "journal" | "pick" | "back" | "reroll" | "prev" | "next";
/** `key` is the row of the keys (core/keys) the action stands in; those without one stand on their own. */
export const PAD_ACTIONS: { id: PadAct; at: Where[]; on: number[]; key?: string; label?: string }[] = [
  { id: "dash", at: ["fight"], on: [0, 5, 7], key: "dash" },
  { id: "use", at: ["fight", "town"], on: [2], key: "use" },
  { id: "ult", at: ["fight"], on: [3, 6], key: "ult" },
  { id: "ability", at: ["fight"], on: [4], key: "ability" },
  { id: "pause", at: ["fight"], on: [1] },
  { id: "board", at: ["town"], on: [3], key: "skate" },
  { id: "map", at: ["fight", "town"], on: [8], key: "map" },
  { id: "journal", at: ["town"], on: [5, 4], key: "journal" },
  { id: "pick", at: ["menu", "town"], on: [0], label: "Pick (in menus)" },
  { id: "back", at: ["menu"], on: [1], label: "Back (in menus)" },
  { id: "reroll", at: ["menu"], on: [3], key: "reroll" },
  { id: "prev", at: ["menu"], on: [4, 6] },
  { id: "next", at: ["menu"], on: [5, 7] },
];
export const START = 9;
const KEY = "stray-night-pad", ANY = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 17, 18, 19, 20];
type Lists = Record<PadAct, number[]>;
const act = (id: PadAct) => PAD_ACTIONS.find((a) => a.id === id)!;
const meet = (a: PadAct, b: PadAct) => a !== b && act(a).at.some((w) => act(b).at.includes(w));
/** Whoever holds a pad with the A on the right picks with A and goes back with B, as on every console of that house. */
const given = (set: PadSet): Lists => { const l = Object.fromEntries(PAD_ACTIONS.map((a) => [a.id, [...a.on]])) as Lists; if (set === "nintendo") { l.pick = [1]; l.back = [0]; } return l; };
function load(): Lists | null {
  try {
    const m = JSON.parse(localStorage.getItem(kept.name(KEY)) ?? "null"); if (!m || typeof m !== "object") return null;
    const l = {} as Lists; for (const a of PAD_ACTIONS) { const v = (m as Record<string, unknown>)[a.id]; l[a.id] = Array.isArray(v) ? [...new Set(v.filter((n) => ANY.includes(n as number)) as number[])] : [...a.on]; }
    return settle(l);
  } catch { return null; }
}
/** No button twice in one place, the earlier row wins, and nothing that has to have a button goes without. */
function settle(l: Lists, wish: Partial<Record<PadAct, number>> = {}): Lists {
  const taken = (id: PadAct, n: number) => PAD_ACTIONS.some((o) => meet(id, o.id) && l[o.id].includes(n));
  PAD_ACTIONS.forEach((a, i) => { l[a.id] = l[a.id].filter((n) => !PAD_ACTIONS.slice(0, i).some((o) => meet(a.id, o.id) && l[o.id].includes(n))); });
  for (const a of PAD_ACTIONS) if (!l[a.id].length && a.id !== "pause") { const n = [wish[a.id], ...a.on, ...ANY].find((n) => n !== undefined && !taken(a.id, n)); if (n !== undefined) l[a.id] = [n]; }
  return l;
}
let own = load(), set: PadSet = "xbox", onChange: () => void = () => {};
/** Who draws the buttons anew when something about them changed. */
export const onPadChange = (f: () => void) => { onChange = f; f(); };
const lists = () => own ?? given(set);
const save = () => { try { if (own) localStorage.setItem(kept.name(KEY), JSON.stringify(own)); else localStorage.removeItem(kept.name(KEY)); } catch { /* private mode */ } onChange(); };
export function recallPad(fresh: boolean) { if (fresh) save(); else { own = load(); onChange(); } }
export function resetPad() { own = null; save(); }
export const padOwn = () => !!own;
export const padFor = (id: PadAct): number[] => lists()[id];
/** Gives an action a new first button. Whatever had it there lets it go, and takes the old one if it would stand empty. */
export function bindPad(id: PadAct, n: number): boolean {
  if (!ANY.includes(n)) return false;
  const l = structuredClone(lists()), was = l[id][0], wish: Partial<Record<PadAct, number>> = {};
  l[id] = [n, ...l[id].slice(1).filter((q) => q !== n)];
  for (const o of PAD_ACTIONS) if (meet(id, o.id) && l[o.id].includes(n)) { l[o.id] = l[o.id].filter((q) => q !== n); wish[o.id] = was; }
  own = settle(l, wish); save(); return true;
}
/** Was one of its buttons pushed in this picture? It counts once. */
export function hit(p: Pad, id: PadAct): boolean { let yes = false; for (const n of padFor(id)) yes = p.take(n) || yes; return yes; }
export const holds = (p: Pad, id: PadAct) => padFor(id).some((n) => p.down(n));

// ---------------------------------------------------------------- which pad it is
/** Read off the name a pad gives itself. Whatever nobody knows looks like the most common one. */
export function kindOf(id: string): PadSet {
  if (/054c|playstation|dualsense|dualshock|\bps[345]\b/i.test(id)) return "playstation";
  if (/057e|nintendo|joy-?con|switch|^pro controller/i.test(id)) return "nintendo";
  return "xbox";
}
let seen: PadSet = "xbox";
export function padSeen(id: string) { seen = kindOf(id); pickSet(); }
/** The player's word counts, else what is plugged in. */
export function pickSet() { const s = (PAD_SETS as string[]).includes(settings.pads) ? (settings.pads as PadSet) : seen; if (s !== set) { set = s; onChange(); } }
export const padSet = () => set;
export const padSeenSet = () => seen;
const NAMES: Record<PadSet, string[]> = {
  xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "VIEW", "MENU", "LEFT STICK", "RIGHT STICK"],
  playstation: ["CROSS", "CIRCLE", "SQUARE", "TRIANGLE", "L1", "R1", "L2", "R2", "CREATE", "OPTIONS", "L3", "R3"],
  nintendo: ["B", "A", "Y", "X", "L", "R", "ZL", "ZR", "MINUS", "PLUS", "LEFT STICK", "RIGHT STICK"],
};
export const buttonName = (n: number, s: PadSet = set) => NAMES[s][n] ?? `P${n - 16}`;
/** The word for the button of an action: for messages that hold no picture. */
export const padWord = (id: PadAct) => buttonName(padFor(id)[0]);
