// What the page says about the night's work (rules in game/deeds, words in data/deeds): the line in the list beside the
// map, the boons one has under the bar at the top left, the tips, the card when one is done, the last page and the codex.
import { BOONS, BOON_IDS, DEEDS, DEED_IDS, type BoonId } from "../data/deeds";
import { boonPic, deedPic } from "../gfx/deedart";
import type { Work } from "../game/deeds";
import type { Run } from "../game/run";
import { esc } from "./host";

/** For the list beside the map: one picture per piece of work and what it pays next to it, ticked when done. */
export function workLine(run: Run): string {
  const d = run.deeds; if (!d?.list.length) return "";
  const all = d.list.every((o) => o.done);
  return `<div class="ob-work${all ? " done" : ""}"><span>Tonight</span><b>${d.list.map((o) => `<i class="${o.done ? "ok" : ""}"><img src="${deedPic(o.deed.id, o.done ? "done" : run.isRevealed(o.x, o.y) || o.deed.met ? "near" : "far")}" alt="${esc(o.label)}"/>${o.done ? "" : `<img class="pay" src="${boonPic(o.deed.pays[0])}" alt="${esc(BOONS[o.deed.pays[0]].name)}"/>`}</i>`).join("")}</b></div>`;
}

let shown = "";
/** The boons of this night, each with a bar that says how far the next one is or whether it is working right now. */
export function boonBar(run: Run) {
  const el = document.getElementById("boons"); if (!el) return; const d = run.deeds, key = d ? d.boons.join() : "";
  if (key !== shown || (key && !el.firstChild)) { shown = key; el.innerHTML = (d?.boons ?? []).map((b) => `<div data-boon="${b}" style="--c:${BOONS[b].color}" title="${esc(`${BOONS[b].name}: ${BOONS[b].text}`)}"><img src="${boonPic(b)}" alt="${esc(BOONS[b].name)}"/><u><i></i></u></div>`).join(""); }
  if (d) for (const q of el.children as Iterable<HTMLElement>) { const b = q.dataset.boon as BoonId; q.classList.toggle("on", d.on(b)); (q.querySelector("i") as HTMLElement).style.transform = `scaleX(${Math.max(0, Math.min(1, d.gauge(b))).toFixed(3)})`; }
}

export type WorkHost = { toast(t: string, big?: boolean): void; introduce(color: string, over: string, name: string, line: string): void };
/** Said by the night: something was picked up, caught, missed or finished. */
export function workEvent(what: string, o: Work, h: WorkHost) {
  const q = o.deed;
  if (what === "lift") h.toast("CARRY IT TO ITS CLOCK · A DASH DROPS IT");
  else if (what === "caught") h.toast(q.n === 1 ? "ONCE. TWO TO GO" : "TWICE. ONE TO GO");
  else if (what === "late") h.toast("TOO LATE · THEY ALL START AGAIN");
  else if (what === "done" && q.took) { const b = BOONS[q.took]; h.introduce(b.color, `${DEEDS[q.id].done} · UNTIL MORNING`, b.name, b.text); }
}

/** The first time one stands before each kind of work. */
export function workTips(r: Run, tip: (id: string, html: string) => void) {
  if (!r.deeds) return; for (const o of r.deeds.list) if (!o.done && Math.hypot(o.x - r.px, o.y - r.py) < 190) { const b = BOONS[o.deed.pays[0]]; tip(`work-${o.deed.id}`, `<img class="px" src="${deedPic(o.deed.id, "near")}" alt=""/>${DEEDS[o.deed.id].tip}${o.deed.id === "scales" ? "" : ` It leaves you <b style="color:${b.color}">${esc(b.name)}</b> until morning.`}`); }
}

/** On the pause page and on the last page: what the night has left with you. */
export function boonPage(run: Run): string {
  const d = run.deeds; if (!d?.boons.length) return ""; const from = (b: BoonId) => d.list.find((o) => o.deed.took === b);
  return `<div class="boon-page"><div class="bp-head"><span>TONIGHT'S WORK</span><span>${d.list.filter((o) => o.done).length} / ${d.list.length}</span></div>${d.boons.map((b) => `<div class="boon-row" style="--c:${BOONS[b].color}"><img src="${boonPic(b)}" alt=""/><b>${esc(BOONS[b].name)}</b><span>${esc(BOONS[b].text)}</span>${from(b) ? `<img class="from" src="${deedPic(from(b)!.deed.id, "near")}" alt="${esc(from(b)!.label)}" title="${esc(from(b)!.label)}"/>` : ""}</div>`).join("")}</div>`;
}

/** The page in the codex: six things to do and eight things they may leave with you. */
export const workPage = () => `<div class="workbook"><div class="eyebrow">TONIGHT'S WORK</div><h2>Somebody has to do it.</h2>
  <p class="lede">Three or four of these are about every night, never the same ones and never in the same place. The picture over each of them is what it pays, and it counts until morning. While a Tollkeeper is about, all of it waits.</p>
  <div class="work-list">${DEED_IDS.map((id) => `<article data-pad tabindex="0"><img src="${deedPic(id, "near")}" alt=""/><b>${esc(DEEDS[id].name)}</b><small>${esc(DEEDS[id].task)}</small><p>${esc(DEEDS[id].note)}</p></article>`).join("")}</div>
  <div class="work-boons">${BOON_IDS.map((b) => `<div style="--c:${BOONS[b].color}" data-pad tabindex="0"><img src="${boonPic(b)}" alt=""/><span><b>${esc(BOONS[b].name)}</b>${esc(BOONS[b].text)}</span></div>`).join("")}</div>
  <div class="modal-actions"><button class="btn" id="to-codex">◀ Skill codex</button><button class="btn primary" id="close">Close</button></div></div>`;
