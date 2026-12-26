// Three saves side by side, and the file that carries one of them. The first slot keeps the names everything always had
// (core/store), so a save from before there were slots simply is slot one. Nothing in here writes before all of it is checked.
import { kept } from "../core/store";
import { CLASSES, RARITIES, SLOTS, type ClassId } from "../data/content";
import type { Appearance } from "../gfx/avatar";
import { homeStrokes, goldStrokes } from "../data/bell";
import { emptyProfile, migrateProfile, parseSave, type Profile } from "./loot";

const PROFILE = "stray-night-profile-v3", NIGHT = "stray-night-suspend", TIPS = "stray-night-tips", PLAYED = "stray-night-played";
/** How the game is set: a fresh slot takes this over from the one before, so nobody is met by full loudness or a bright flash. */
const SET = { settings: "stray-night-settings", keys: "stray-night-keys", pad: "stray-night-pad", sound: "stray-night-sound" };
/** Everything a slot holds. */
const ALL = [PROFILE, `${PROFILE}.bak`, `${PROFILE}.bak.day`, `${PROFILE}.broken`, "stray-night-profile-v2", NIGHT, TIPS, PLAYED, ...Object.values(SET)];

// ---------------------------------------------------------------- the time played
/** Seconds in the town and in the night. They have a key of their own: counting them never touches the save itself. */
export const playClock = {
  own: 0, dirty: 0,
  load() { this.own = playedIn(kept.slot); this.dirty = 0; },
  tick(dt: number) { this.own += dt; this.dirty += dt; if (this.dirty >= 30) this.flush(); },
  flush() { if (this.dirty < 1 || kept.closed) return; this.dirty = 0; kept.write(PLAYED, String(Math.round(this.own))); },
};
/** Saves from before the clock start with the nights that are still in their books. */
export function playedIn(slot: number, p?: Profile | null): number {
  const t = Number(kept.read(PLAYED, slot)); if (t > 0 && Number.isFinite(t)) return t;
  const q = p ?? parseSave(kept.read(PROFILE, slot) ?? ""); return (Array.isArray(q?.history) ? q!.history : []).reduce((n, h) => n + (Number(h?.time) || 0), 0);
}
export const clockText = (s: number) => (s < 60 ? "under 1 min" : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} min`);

// ---------------------------------------------------------------- what is in a slot
export type SlotInfo = { slot: number; state: "empty" | "new" | "ok" | "torn"; name: string; look: Appearance | null; home: number[]; gold: number[]; played: number; night: boolean };
/** Only looks. Whatever is wrong in there stays as it is until somebody plays it. */
export function peek(slot: number): SlotInfo {
  const text = kept.read(PROFILE, slot) ?? kept.read("stray-night-profile-v2", slot), none = { slot, name: "", look: null, home: [], gold: [], played: 0, night: false };
  if (!text) return { ...none, state: "empty" };
  try {
    const p = parseSave(text) ?? parseSave(kept.read(`${PROFILE}.bak`, slot) ?? "") ?? old(text); if (!p) return { ...none, state: "torn" };
    const who = p.characters.find((c) => c.id === p.activeCharacter) ?? p.characters[0];
    return { slot, state: who ? "ok" : "new", name: who?.name ?? "", look: who?.appearance ?? null, home: homeStrokes(p), gold: goldStrokes(p), played: playedIn(slot, p), night: !!kept.read(NIGHT, slot) };
  } catch { return { ...none, state: "torn" }; }
}
function old(text: string): Profile | null { try { const r = JSON.parse(text); return r?.version === 2 && Array.isArray(r.stash) ? migrateProfile(r) : null; } catch { return null; } }

/** Empties a slot and hands back what was in it, so that it can still be undone. */
export function wipe(slot: number): Map<string, string> {
  const was = new Map<string, string>(); for (const k of ALL) { const v = kept.read(k, slot); if (v !== null) { was.set(k, v); kept.remove(k, slot); } } return was;
}
export function unwipe(slot: number, was: Map<string, string>) { for (const [k, v] of was) kept.write(k, v, slot); }
export const isSet = (slot: number) => Object.values(SET).some((k) => kept.read(k, slot) !== null);

// ---------------------------------------------------------------- the file
const GAME = "thirteen-tolls", FORMAT = 1;
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v), num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const json = (text: string | null): unknown => { try { return text ? JSON.parse(text) : null; } catch { return null; } };
/** All of the slot that is being played, in one file. */
export function packSave(now = new Date()): string {
  return JSON.stringify({ game: GAME, save: FORMAT, at: now.toISOString(), profile: json(kept.read(PROFILE)) ?? emptyProfile(), night: json(kept.read(NIGHT)), played: Math.round(playedIn(kept.slot)), tips: json(kept.read(TIPS)),
    set: Object.fromEntries(Object.entries(SET).map(([k, key]) => [k, json(kept.read(key))])) });
}
export type Unpacked = { error: string } | { error: null; whole: boolean; night: boolean; name: string; write(): boolean };
const STAYS = " Nothing was changed.";
/** Reads a file. It is either right from end to end, or refused with a reason; nothing is written before `write` is called. */
export function unpackSave(text: string): Unpacked {
  const no = (why: string): Unpacked => ({ error: why + STAYS });
  // The file comes from outside: nothing in it may ever be read as a piece of the page.
  let d: unknown; try { d = JSON.parse(text.replace(/^\uFEFF/, ""), (_k, v) => (typeof v === "string" ? v.replace(/[<>"]/g, "") : v)); } catch { return no(/^\s*\{/.test(text) ? "This save is torn: a part of the file is missing." : "That file is not a Thirteen Tolls save."); }
  if (!obj(d)) return no("That file is not a Thirteen Tolls save.");
  const whole = d.game === GAME;
  if (whole && !num(d.save)) return no("This save is torn: a part of the file is missing.");
  if (whole && (d.save as number) > FORMAT) return no("This save comes from a newer version of the game.");
  const raw = whole ? d.profile : d;
  if (!obj(raw) || !("version" in raw) || !("stash" in raw)) return no(whole ? "This save is torn: the locker is missing." : "That file is not a Thirteen Tolls save.");
  if (num(raw.version) && raw.version > 3) return no("This save comes from a newer version of the game.");
  const why = wrong(raw); if (why) return no(`This save is damaged: ${why}`);
  let p: Profile | null, flat = ""; try { p = raw.version === 2 ? migrateProfile(raw) : parseSave(JSON.stringify(raw)); flat = JSON.stringify(p); homeStrokes(p!); } catch { p = null; }
  if (!p) return no("This save is damaged: its records do not add up.");
  const night = whole ? d.night ?? null : null; if (night !== null && !nightOk(night)) return no("This save is damaged: the open night in it cannot be read.");
  const set = whole && obj(d.set) ? d.set : {}, put = new Map<string, string | null>();
  put.set(PROFILE, flat);
  if (whole) {
    put.set(NIGHT, night ? JSON.stringify(night) : null); put.set(PLAYED, num(d.played) && d.played > 0 ? String(Math.round(d.played)) : null);
    if (d.tips === null || Array.isArray(d.tips)) put.set(TIPS, d.tips ? JSON.stringify((d.tips as unknown[]).filter((t) => typeof t === "string")) : null);
    for (const [k, key] of Object.entries(SET)) if (obj(set[k]) || set[k] === null) put.set(key, set[k] ? JSON.stringify(set[k]) : null); // who reads them knows what fits
  }
  const who = p.characters.find((c) => c.id === p!.activeCharacter) ?? p.characters[0];
  return { error: null, whole, night: !!night, name: who?.name ?? "", write() {
    const cur = kept.read(PROFILE); if (cur && parseSave(cur)) kept.write(`${PROFILE}.bak`, cur); // what was there stays as the copy
    let ok = true; for (const [k, v] of put) ok = (v === null ? kept.remove(k) : kept.write(k, v)) && ok; return ok;
  } };
}
/** What does not fit in the records of a player, or nothing. Fields it does not know are let through: old and new saves differ. */
function wrong(raw: Record<string, unknown>): string {
  const like = emptyProfile() as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(like)) {
    const q = raw[k]; if (q === undefined || (k === "activeCharacter" && (q === null || typeof q === "string")) || k === "version") continue;
    if (Array.isArray(v) ? !Array.isArray(q) : typeof v === "number" ? !num(q) : typeof v === "object" ? !obj(q) : typeof q !== typeof v) return `"${k}" cannot be read.`;
  }
  if (!num(raw.caps)) return "the caps cannot be read.";
  for (const i of raw.stash as unknown[]) if (!itemOk(i)) return "a piece in the locker cannot be read.";
  for (const c of (raw.characters ?? []) as unknown[]) if (!obj(c) || typeof c.id !== "string" || typeof c.name !== "string" || !obj(c.appearance) || !obj((c.appearance as Record<string, unknown>).layers)) return "the Waker in it cannot be read.";
  for (const k of ["perClass", "materials", "town", "world", "pals", "rivals", "feats", "orders", "bell", "quests"]) if (raw[k] !== undefined && raw[k] !== null && !obj(raw[k])) return `"${k}" cannot be read.`;
  if (raw.history !== undefined && !Array.isArray(raw.history)) return "the list of nights cannot be read.";
  return "";
}
const itemOk = (i: unknown) => obj(i) && typeof i.id === "string" && typeof i.name === "string" && (SLOTS as string[]).includes(i.slot as string) && (RARITIES as string[]).includes(i.rarity as string) && Array.isArray(i.stats) && i.stats.every((s) => obj(s) && typeof s.stat === "string" && num(s.value));
function nightOk(n: unknown): boolean {
  if (!obj(n) || n.v !== 1 || typeof n.content !== "string" || typeof n.classId !== "string" || !((n.classId as ClassId) in CLASSES)) return false;
  if (![n.seed, n.heat, n.wave, n.time].every(num) || !Array.isArray(n.locked) || !obj(n.gear) || !Object.entries(n.gear).every(([s, i]) => (SLOTS as string[]).includes(s) && (!i || itemOk(i)))) return false;
  if (typeof n.inputs !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(n.inputs) || n.inputs.length % 4) return false;
  if (!Array.isArray(n.events) || !n.events.every((e) => Array.isArray(e) && e.every(num))) return false;
  if (n.orders && (!obj(n.orders) || typeof n.orders.week !== "string")) return false;
  return !n.bag || (obj(n.bag) && Array.isArray(n.bag.found) && n.bag.found.every(itemOk));
}
