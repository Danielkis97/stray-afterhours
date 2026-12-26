// Night Orders: one fixed run per week, the same for every player. Same city seed, the same two arcana from the
// start, no gear, 1x heat. Only the Stray is the player's choice. The best result of the week is kept locally;
// a shared leaderboard can read the same week key once there is a server for it.
import { Rng } from "../core/rng";
import { ARCANA_IDS, type ArcanaId } from "./arcana";
import type { LawId } from "./oddnights";

/** The week as "2026-W52" (ISO weeks, UTC, starting Monday). */
export function weekKey(d = new Date()): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}
/** When the current week's orders end (next Monday 00:00 UTC). */
export function weekEnds(d = new Date()): Date {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + ((8 - (t.getUTCDay() || 7)) % 7 || 7));
  return t;
}
export function seedOf(key: string) { let h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

/** `week`: what it says on the paper. With `day` it is Tonight's Order, with `odd` one of the odd nights (data/oddnights). */
export type Orders = { week: string; seed: number; arcana: ArcanaId[]; day?: string; odd?: boolean; law?: LawId };
export function ordersFor(week = weekKey()): Orders {
  const seed = seedOf(`night-orders/${week}`);
  const arcana = new Rng(seed ^ 0x5bd1e995).shuffle([...ARCANA_IDS]).slice(0, 2);
  return { week, seed, arcana };
}
export type OrdersRecord = { week: string; score: number; wave: number; tries: number };
