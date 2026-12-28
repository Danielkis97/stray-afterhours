// Player settings that change only how the game looks and feels, never the simulation: screen shake, damage
// numbers, full-screen flashes, pad rumble. Kept in localStorage next to the sound preferences.
import { kept } from "./store";
export type Settings = {
  shake: number; // 0..1 of the full screen shake
  numbers: "all" | "crits" | "off"; // damage numbers: every hit, only crits and callouts, or none
  calmFlash: boolean; // soften full-screen flashes (ultimates, getting hurt) for light-sensitive players
  rumble: boolean; // pad rumble on hits and big moments
  tips: boolean; // first-time hints during runs
  fx: "auto" | "full" | "less"; // own blasts: they step back when they fill the picture (gfx/veil), never, or always
  marks: boolean; // a shape per element over shielded enemies, so shields read without colour
  light: "full" | "simple"; // real shadows, relief and bloom on the graphics card, or the plain night
  ui: number; // interface size: menus and HUD scale (0.9..1.3)
  farSound: boolean; // keep playing while the tab is hidden
  pads: "auto" | "xbox" | "playstation" | "nintendo"; // whose buttons are drawn (core/padkeys); auto: those of the pad in the hand
  fps: number; // so many pictures a second at most (core/pace LIMITS); 0: as many as the screen shows
};
const KEY = "stray-night-settings";
const DEFAULTS: Settings = { shake: 1, numbers: "all", fx: "auto", calmFlash: false, rumble: true, tips: true, marks: true, light: "full", ui: 1, farSound: false, pads: "auto", fps: 0 };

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
/** How much larger a big window draws menus and bars, before the player's own size counts: in half steps like the picture of
 *  the world, and only where a page keeps at least the room it has at 1360x800. */
export const roomUi = (w: number, h: number) => Math.max(1, Math.min(4, Math.floor(Math.min(w / 1360, h / 800) * 2) / 2));
export const uiNow = () => roomUi(innerWidth, innerHeight) * settings.ui;
/** Applies the interface size to the page (menus, HUD, town): `--room` is the window's part of it, `--ui` all of it.
 *  The cards of a level-up are dealt as large as three or four of them fit, so that their small print can be read.
 *  `low`: there is little room left over them, a tip has to make itself thin. */
/** How large four cards stand side by side in a page this wide; "2x2" where only two rows of two have room (a tablet held upright). */
export const fourUi = (w: number, h: number, k: number) => k === 2 ? (w >= 1110 ? "2" : h >= 960 ? "2x2" : w >= 982 ? "1.75" : w >= 740 ? "1.35" : "1.2") : w >= 1622 ? String(k) : w >= 1366 ? "2.5" : "2.25";
export function applyUi() { const s = document.documentElement.style, r = roomUi(innerWidth, innerHeight), w = innerWidth / r / settings.ui, h = innerHeight / r / settings.ui; s.setProperty("--room", String(r)); s.setProperty("--ui", String(r * settings.ui)); const d = document.documentElement.dataset, k = w < 1240 || h < 680 ? 2 : h < 770 ? 2.5 : 3; d.cards = String(k); d.low = String(w > 640 && h > 500 && h < (w < 900 ? 1100 : 880)); d.four = fourUi(w, h, k); }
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
