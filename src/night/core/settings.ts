// Player settings that change only how the game looks and feels, never the simulation: screen shake, damage
// numbers, full-screen flashes, pad rumble. Kept in localStorage next to the sound preferences.
export type Settings = {
  shake: number; // 0..1 of the full screen shake
  numbers: "all" | "crits" | "off"; // damage numbers: every hit, only crits and callouts, or none
  calmFlash: boolean; // soften full-screen flashes (ultimates, getting hurt) for light-sensitive players
  rumble: boolean; // pad rumble on hits and big moments
  tips: boolean; // first-time hints during runs
  marks: boolean; // a shape per element over shielded enemies, so shields read without colour
};
const KEY = "stray-night-settings";
const DEFAULTS: Settings = { shake: 1, numbers: "all", calmFlash: false, rumble: true, tips: true, marks: true };

function load(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return { ...DEFAULTS }; }
}
export const settings: Settings = load();
export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode */ } }

/** A short pad rumble, if the pad and the player want one. */
export function rumble(strong: number, weak: number, ms: number) {
  if (!settings.rumble || typeof navigator === "undefined" || !navigator.getGamepads) return;
  for (const p of navigator.getGamepads()) {
    const a = (p as (Gamepad & { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } }) | null)?.vibrationActuator;
    if (a?.playEffect) { a.playEffect("dual-rumble", { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); return; }
  }
}
