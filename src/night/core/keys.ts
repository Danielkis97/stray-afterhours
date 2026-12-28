// Key rebinding (Steam plan): every action has a canonical key the game listens for (w a s d, space, e, q, r).
// A binding maps the player's chosen key onto that canonical key; the canonical key itself then stops working for
// it, so two actions never share a key. Escape is fixed, so there is always a way out of every screen.
export type KeyAction = { id: string; label: string; canon: string };
export const KEY_ACTIONS: KeyAction[] = [
  { id: "up", label: "Move up", canon: "w" },
  { id: "left", label: "Move left", canon: "a" },
  { id: "down", label: "Move down", canon: "s" },
  { id: "right", label: "Move right", canon: "d" },
  { id: "dash", label: "Dash", canon: " " },
  { id: "use", label: "Use shrine / station", canon: "e" },
  { id: "ult", label: "Ultimate", canon: "q" },
  { id: "ability", label: "Ability (the key above does it too)", canon: "f" },
  { id: "reroll", label: "Reroll cards", canon: "r" },
  { id: "skate", label: "Skateboard (in town)", canon: "b" },
  { id: "map", label: "World map (in town)", canon: "m" },
  { id: "journal", label: "Journal (in town)", canon: "j" },
];
import { kept } from "./store";
const KEY = "stray-night-keys";
// chosen key -> canonical key
const load = (): Record<string, string> => { try { const m = JSON.parse(localStorage.getItem(kept.name(KEY)) ?? "{}"); return Object.fromEntries(Object.entries(m ?? {}).filter(([k, c]) => /^(.|[a-z0-9]{1,24})$/su.test(k) && KEY_ACTIONS.some((a) => a.canon === c))) as Record<string, string>; } catch { return {}; } };
let map = load();
const save = () => { try { localStorage.setItem(kept.name(KEY), JSON.stringify(map)); } catch { /* private mode */ } };
/** Another save was chosen: its keys, or for a fresh one those that are in use. */
export function recallKeys(fresh: boolean) { if (fresh) save(); else map = load(); }

/** The key the game should see for a pressed key (lower case, as KeyboardEvent.key). */
export function translate(k: string): string {
  if (k in map) return map[k];
  // A canonical key that now belongs to another binding, or whose action moved away, does nothing.
  if (KEY_ACTIONS.some((a) => a.canon === k && keyFor(a) !== k)) return "";
  return k;
}
/** The key currently bound to an action. */
export function keyFor(a: KeyAction): string {
  for (const [k, c] of Object.entries(map)) if (c === a.canon) return k;
  return a.canon in map ? "" : a.canon; // its own key was taken by another action and it has no new one
}
export function bindKey(a: KeyAction, k: string) {
  for (const [key, c] of Object.entries(map)) if (c === a.canon || key === k) delete map[key];
  if (k !== a.canon) map[k] = a.canon;
  // The canonical key of this action now goes to whatever it was given to, if anything; otherwise it stays free.
  save();
}
export function resetKeys() { map = {}; save(); }
export function keyLabel(k: string): string {
  if (!k) return "unbound";
  if (k === " ") return "SPACE";
  const arrows: Record<string, string> = { arrowup: "↑", arrowdown: "↓", arrowleft: "←", arrowright: "→" };
  return arrows[k] ?? k.toUpperCase();
}
