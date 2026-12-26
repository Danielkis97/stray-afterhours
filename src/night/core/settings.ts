// Player settings that change only how the game looks and feels, never the simulation: screen shake, damage
// numbers, full-screen flashes, pad rumble. Kept in localStorage next to the sound preferences.
import { kept } from "./store";
export type Settings = {
  shake: number; // 0..1 of the full screen shake
  numbers: "all" | "crits" | "off"; // damage numbers: every hit, only crits and callouts, or none
  calmFlash: boolean; // soften full-screen flashes (ultimates, getting hurt) for light-sensitive players
  rumble: boolean; // pad rumble on hits and big moments
  tips: boolean; // first-time hints during runs
  marks: boolean; // a shape per element over shielded enemies, so shields read without colour
  light: "full" | "simple"; // real shadows, relief and bloom on the graphics card, or the plain night
  ui: number; // interface size: menus and HUD scale (0.9..1.3)
  farSound: boolean; // keep playing while the tab is hidden
  pads: "auto" | "xbox" | "playstation" | "nintendo"; // whose buttons are drawn (core/padkeys); auto: those of the pad in the hand
  fps: number; // so many pictures a second at most (core/pace LIMITS); 0: as many as the screen shows
};
const KEY = "stray-night-settings";
const DEFAULTS: Settings = { shake: 1, numbers: "all", calmFlash: false, rumble: true, tips: true, marks: true, light: "full", ui: 1, farSound: false, pads: "auto", fps: 0 };

function load(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(kept.name(KEY)) ?? "{}") } as Settings;
    for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) if (typeof s[k] !== typeof DEFAULTS[k] || (typeof s[k] === "number" && !(s[k] as number >= 0))) (s as Record<string, unknown>)[k] = DEFAULTS[k]; // a file from somewhere else may hold anything
    return s;
  } catch { return { ...DEFAULTS }; }
}
/** Another save was chosen: how it is set, or for a fresh one how the game is set right now. */
export function recallSettings(fresh: boolean) { if (fresh) saveSettings(); else { chosen = null; decided = false; Object.assign(settings, load()); } applyUi(); }
export const settings: Settings = load();
/** Applies the interface size to the page (menus, HUD, town). */
export function applyUi() { document.documentElement.style.setProperty("--ui", String(settings.ui)); }
export function saveSettings() { try { localStorage.setItem(kept.name(KEY), JSON.stringify({ ...settings, light: chosen ?? settings.light })); } catch { /* private mode */ } }
// A machine that cannot keep up gets the simple light for this session. What the player picked stays in the save, and
// once they pick again it is their word that counts.
let chosen: Settings["light"] | null = null, decided = false;
export function easeLight() { if (decided || chosen || settings.light === "simple") return false; chosen = settings.light; settings.light = "simple"; return true; }
export function pickLight(l: Settings["light"]) { chosen = null; decided = true; settings.light = l; }

/** A short pad rumble, if the pad and the player want one. */
export function rumble(strong: number, weak: number, ms: number) {
  if (!settings.rumble || typeof navigator === "undefined" || !navigator.getGamepads) return;
  for (const p of navigator.getGamepads()) {
    const a = (p as (Gamepad & { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } }) | null)?.vibrationActuator;
    if (a?.playEffect) { a.playEffect("dual-rumble", { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); return; }
  }
}
