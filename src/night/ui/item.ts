// How a piece of gear is shown everywhere: its picture, its stats and what changes against the piece worn in that slot.
import { worksLine } from "./tollart";
import { ELEMENT_NAME, RARITIES, RARITY_COLOR, STAT_LABEL, type Slot, type Stat } from "../data/content";
import { formatStat, itemPower } from "../game/loot";
import type { Item } from "../game/types";
import { esc } from "./host";
import { itemFoot, itemPicture } from "./itemart";

export type Line = { stat: Stat; value: number; diff: number };
// What the player reads is rounded, so the difference is taken between the numbers as they are shown.
const shown = (stat: Stat, v: number) => (stat === "maxhp" || stat === "armor" ? v : stat === "regen" ? Math.round(v * 100) : Math.round(v * 100));
/** The stats of a piece against the one worn: its own lines first, then what would be lost. */
export function compare(it: Item, worn?: Item | null): Line[] {
  const had = new Map((worn?.stats ?? []).map((s) => [s.stat, s.value])), own = it.stats.map((s) => ({ stat: s.stat, value: s.value, diff: worn === undefined ? 0 : shown(s.stat, s.value) - shown(s.stat, had.get(s.stat) ?? 0) }));
  for (const s of it.stats) had.delete(s.stat);
  return [...own, ...Array.from(had, ([stat, v]) => ({ stat, value: 0, diff: -shown(stat, v) }))];
}
/** A difference in the player's units. A shorter cooldown is a gain and is written with a minus. */
export function formatDiff(stat: Stat, d: number): string {
  if (!d) return "="; const up = stat === "haste" ? d < 0 : d > 0, n = Math.abs(d);
  return `${up ? "+" : "-"}${stat === "maxhp" || stat === "armor" ? n : stat === "regen" ? (n / 100).toFixed(2) : `${n}%`}`;
}
export const powerDiff = (it: Item, worn?: Item | null) => Math.round(itemPower(it)) - (worn ? Math.round(itemPower(worn)) : 0);
/** The stat lines. `worn`: the piece in that slot, null for an empty slot, undefined to leave the comparison out. */
export function statLines(it: Item, worn?: Item | null): string {
  const same = !!worn && worn.id === it.id;
  return `<ul class="it-stats">${compare(it, same || worn === null ? undefined : worn).map((l) => `<li class="${l.value ? "" : "gone"}" data-stat="${l.stat}"><span>${STAT_LABEL[l.stat]}</span><b>${l.value ? formatStat(l.stat, l.value) : "none"}</b>${worn && !same ? `<i class="${l.diff > 0 ? "up" : l.diff < 0 ? "dn" : ""}">${formatDiff(l.stat, l.diff)}</i>` : ""}</li>`).join("")}</ul>${worksLine(it)}`;
}
export const meta = (it: Item, slot = false) => `${it.rarity.toUpperCase()} · LV ${it.level}${slot ? ` · ${it.slot.toUpperCase()}` : ""}${it.element ? ` · ${ELEMENT_NAME[it.element]}` : ""}`;
export const title = (it: Item) => `${esc(it.name)}${it.upgrade ? ` <span class="upg">+${it.upgrade}</span>` : ""}`;
/** One line under the stats: what hangs on the hook now, and whether this one is stronger. */
export function wornLine(it: Item, worn?: Item | null): string {
  if (worn === undefined) return ""; if (worn?.id === it.id) return `<p class="it-worn on">You wear this</p>`;
  const d = powerDiff(it, worn); return `<p class="it-worn"><i class="${d > 0 ? "up" : d < 0 ? "dn" : ""}">${d > 0 ? "▲" : d < 0 ? "▼" : "±0"}${d ? ` ${Math.abs(d)}` : ""}</i>${worn ? `<span>worn: ${esc(worn.name)}${worn.upgrade ? ` +${worn.upgrade}` : ""}</span>` : "<span>nothing worn there</span>"}</p>`;
}
export const gearImg = (it: Item, n = 2) => `<img class="gear-pic" style="--n:${n};--low:${itemFoot(it)}" src="${itemPicture(it)}" width="${32 * n}" height="${32 * n}" alt=""/>`;
/** The whole card. */
export function itemCard(it: Item, worn?: Item | null, o: { slot?: boolean; n?: number } = {}): string {
  return `<div class="it r-${it.rarity}" style="--rarity:${RARITY_COLOR[it.rarity]}"><span class="it-pic">${gearImg(it, o.n)}</span><div class="it-txt"><b>${title(it)}</b><small>${meta(it, o.slot)}</small>${statLines(it, worn)}${wornLine(it, worn)}</div></div>`;
}

/** A locked piece is safe from the saw, and from a locker that has to let something go (game/loot). */
type Lockable = Item & { locked?: boolean };
export const isLocked = (i: Item) => !!(i as Lockable).locked;
export function setLocked(i: Item, on: boolean) { if (on) (i as Lockable).locked = true; else delete (i as Lockable).locked; }

export type Order = "new" | "power" | "rarity";
export const ORDERS: [Order, string][] = [["new", "Newest"], ["power", "Power"], ["rarity", "Rarity"]];
/** The locker's contents in the wanted order; the save keeps them oldest first. */
export function sorted(stash: readonly Item[], by: Order, slot?: Slot): Item[] {
  const l = [...stash].reverse().filter((i) => !slot || i.slot === slot);
  if (by === "power") l.sort((a, b) => itemPower(b) - itemPower(a) || (b.upgrade ?? 0) - (a.upgrade ?? 0));
  if (by === "rarity") l.sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) || b.level - a.level);
  return l;
}
