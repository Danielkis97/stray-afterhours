import type { Profile } from "../game/loot";
import type { Cue } from "../core/audio";

/** What a station needs from the game around it. */
export type Host = {
  /** The save as it is on disk now; the game goes on with this one. */
  load(): Profile;
  save(): void;
  /** The save in the player's hands, without reading it again. */
  profile(): Profile;
  /** Pays a finished contract and counts it for the trophies. */
  claim(i: number, pay: (i: number) => number): number;
  overlay(html: string, mode: "stash" | "help"): void;
  close(): void;
  sound(c: Cue): void;
  toast(text: string, big?: boolean): void;
  /** Something was added to the locker or looked at. */
  badge(): void;
  gear(): void;
  /** You, as you walk through town. */
  me(): HTMLCanvasElement;
  /** Off to the start of a night. */
  night(): void;
};
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const $$ = <T extends HTMLElement = HTMLElement>(sel: string) => Array.from(document.querySelectorAll<T>(`#overlay ${sel}`));
export const $1 = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(`#overlay ${sel}`);
