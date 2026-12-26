// The board with the orders: the one night of the week, tonight's, and the eight odd nights (data/orders, data/oddnights).
// Which page is open is kept while the game runs. Everything is a button, so keys, pad and finger all do.
import type { ArcanaId } from "../data/arcana";
import type { ClassId } from "../data/content";
import { dayKey, dayLeft, LAW_IDS, LAWS, oddNight, tonight, type LawId } from "../data/oddnights";
import { ordersFor, weekEnds, type Orders } from "../data/orders";
import type { Profile } from "../game/loot";
import { medalUrl } from "../gfx/bellart";
import { oddUrl } from "../gfx/oddart";
import { esc } from "./host";

export type OrdersHost = {
  profile(): Profile; who(): ClassId; /** The row of twelve faces, drawn by the app. */ faces(): string; cards(ids: ArcanaId[], dealt: boolean): string; ready(again: () => void): void;
  title(id: ClassId): string; free(): boolean; overlay(html: string): void; close(): void; start(o: Orders): void; sound(c: "click" | "thunk" | "page"): void;
};
export type OrdersTab = "week" | "day" | "odd";
let tab: OrdersTab = "week", law: LawId = "lives";
const TABS: [OrdersTab, string][] = [["week", "This week"], ["day", "Tonight"], ["odd", "Odd nights"]];
const each = (sel: string, f: (b: HTMLElement) => void) => document.querySelectorAll<HTMLElement>(sel).forEach((b) => (b.onclick = () => f(b)));
const report = (l: [string, string][]) => `<div class="report">${l.map(([a, b]) => `<div><small>${a}</small><b>${esc(b)}</b></div>`).join("")}</div>`, num = (n?: number) => (n ? n.toLocaleString("en") : "-");
export const oddDone = (p: Profile) => LAW_IDS.filter((id) => p.odd?.[id]?.done);

export function openOrders(h: OrdersHost, at?: OrdersTab, dealt = false) {
  if (at) tab = at; const p = h.profile(), free = h.free(), who = h.title(h.who()), done = oddDone(p);
  const tabs = `<div class="ord-tabs" role="tablist">${TABS.map(([id, n]) => `<button role="tab" data-ord="${id}" aria-selected="${id === tab}">${n}${id === "odd" ? `<i>${done.length}/${LAW_IDS.length}</i>` : ""}</button>`).join("")}</div>`;
  const acts = (o: string) => `<div class="modal-actions"><button class="btn primary" id="orders-go" ${free ? "" : "disabled"}>${o}</button><button class="btn" id="close">Not now</button></div>`;
  let night: Orders, left: string, right: string;
  if (tab === "week") {
    night = ordersFor(); const rec = p.orders?.week === night.week ? p.orders : null, ms = Math.max(0, weekEnds().getTime() - Date.now()), d = Math.floor(ms / 864e5), hr = Math.floor((ms % 864e5) / 36e5), day = Math.min(6, Math.max(0, 6 - d));
    left = `<div class="eyebrow">NIGHT ORDERS · ${night.week}</div><h2>One city. Same for everyone.</h2>
      <p class="lede">This week every Waker runs the same city with the same two arcana from the first second. No gear, 1x heat. Pick your Waker and beat your best before Monday.</p>
      <div class="ord-week" role="img" aria-label="${d} days and ${hr} hours left">${["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((n, i) => `<span class="${i < day ? "gone" : i === day ? "now" : ""}"><img src="${medalUrl(i + 1, i < day ? "gone" : i === day ? "gold" : "home")}" alt=""/>${n}</span>`).join("")}<b>${d ? `${d} day${d === 1 ? "" : "s"} ` : ""}${hr} h left</b></div>
      ${h.faces()}${report([["YOUR BEST", num(rec?.score)], ["WAVE", num(rec?.wave)], ["TRIES", `${rec?.tries ?? 0}`], ["WAKER", who]])}${acts("Take the orders ▶")}`;
    right = h.cards(night.arcana, dealt);
  } else if (tab === "day") {
    night = tonight(); const L = LAWS[night.law!], rec = p.tonight?.day === dayKey() ? p.tonight : null, hr = Math.floor(dayLeft() / 36e5), min = Math.floor((dayLeft() % 36e5) / 6e4);
    left = `<div class="eyebrow">TONIGHT'S ORDER · ${new Date(`${night.day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}</div><h2 style="color:${L.color}">${L.name}</h2>
      <p class="lede">${L.rule}</p><p class="ord-note">The same city, the same card and the same rule for everybody, until midnight. ${hr ? `${hr} h ` : ""}${min} min left. Tomorrow it is another one.</p>
      ${h.faces()}${report([["YOUR BEST", num(rec?.score)], ["WAVE", num(rec?.wave)], ["TRIES", `${rec?.tries ?? 0}`], ["NIGHTS IN ALL", `${p.tonight?.days ?? 0}`]])}${acts("Take tonight's order ▶")}`;
    right = `<div class="ord-plate"><img class="px" src="${oddUrl(night.law!, true)}" alt=""/></div>${h.cards(night.arcana, dealt)}`;
  } else {
    night = oddNight(law); const L = LAWS[law], rec = p.odd?.[law];
    left = `<div class="eyebrow">ODD NIGHTS · ${done.length} OF ${LAW_IDS.length} SIGNS BURN</div><h2 style="color:${L.color}">${L.name}</h2>
      <p class="lede">${L.rule}</p><div class="ord-goal${rec?.done ? " ok" : ""}"><b>${rec?.done ? "Done." : L.goal}</b><span>${rec?.done ? esc(L.done) : "No gear, 1x heat, always the same city. Reach the goal once, and its sign burns in Lowbell for good."}</span></div>
      ${h.faces()}${report([[L.unit === "wave" ? "BEST WAVE" : L.unit === "keeper" ? "KEEPERS" : L.unit === "rat" ? "RATS" : "DUELS", `${rec?.best ?? 0} / ${L.of}`], ["SCORE", num(rec?.score)], ["TRIES", `${rec?.tries ?? 0}`], ["WAKER", who]])}${acts("Go out like this ▶")}`;
    right = `<div class="ord-board">${LAW_IDS.map((id) => `<button data-law="${id}" aria-pressed="${id === law}" style="--c:${LAWS[id].color}" class="${p.odd?.[id]?.done ? "lit" : ""}"><img class="px" src="${oddUrl(id, !!p.odd?.[id]?.done || id === law)}" alt=""/><b>${LAWS[id].name}</b></button>`).join("")}</div>`;
  }
  h.overlay(`<div class="orders t-${tab}"><div class="ord-say">${tabs}${left}</div><div class="ord-cards${dealt ? " dealt" : ""}">${right}</div></div>`);
  const again = (keep = true) => openOrders(h, undefined, keep); h.ready(again);
  const go = document.querySelector<HTMLButtonElement>("#orders-go")!; go.onclick = () => { h.close(); h.start(night); }; document.querySelector<HTMLButtonElement>("#close")!.onclick = () => h.close();
  each("[data-ord]", (b) => { tab = b.dataset.ord as OrdersTab; h.sound("page"); again(false); document.querySelector<HTMLElement>(`[data-ord="${tab}"]`)?.focus(); });
  each("[data-law]", (b) => { law = b.dataset.law as LawId; h.sound("click"); again(); document.querySelector<HTMLElement>(`[data-law="${law}"]`)?.focus(); });
}

/** What a night left behind: the best of the week, of the day, or a sign that burns now. True when it is a new best or a first. */
export function bookOrders(p: Profile, o: Orders, r: { score: number; wave: number; reached: number; met: boolean }): { best: boolean; first: boolean } {
  const score = Math.round(r.score); let best = false, first = false;
  if (o.odd && o.law) {
    const e = ((p.odd ??= {})[o.law] ??= { score: 0, best: 0, tries: 0 }); e.tries++; if (score > e.score) { e.score = score; best = true; } e.best = Math.max(e.best, r.reached); if (r.met && !e.done) { e.done = Date.now(); first = true; }
  } else if (o.day) {
    const same = p.tonight?.day === o.day, e = same ? p.tonight! : { day: o.day, score: 0, wave: 0, tries: 0, days: (p.tonight?.days ?? 0) + 1 }; e.tries++; if (score > e.score) { e.score = score; e.wave = r.wave; best = true; } p.tonight = e;
  } else {
    const e = p.orders?.week === o.week ? p.orders : { week: o.week, score: 0, wave: 0, tries: 0 }; e.tries++; if (score > e.score) { e.score = score; e.wave = r.wave; best = true; } p.orders = e;
  }
  return { best, first };
}
