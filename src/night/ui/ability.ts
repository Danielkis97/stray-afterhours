// The ability of a Waker outside of the night's picture: its button in the HUD, its row on the page before a night and its
// place in the codex. What it does is in data/abilities and game/abilities.
import { ABILITIES, GROW, LEARN } from "../data/abilities";
import type { ClassId } from "../data/content";
import type { Run } from "../game/run";
import { icon } from "../gfx/icons";
import { esc } from "./host";
const $ = (id: string) => document.getElementById(id)!;

export const abilityButton = `<button class="frame hidden" id="btn-abil"><img alt=""/><span></span><kbd data-btn="LB"></kbd><i class="cd"></i></button>`;
let shown = "", noT = 0;
/** `key`: what the player presses right now. Where E belongs to something else tonight, the ability shows its own key. */
export function abilityHud(r: Run, key: string) {
  const b = $("btn-abil"), a = r.ability, d = a.def, off = r.rules < 4, now = off ? "" : `${r.classId}:${a.known ? a.grown.length : -1}:${key}`;
  if (now !== shown) {
    shown = now; b.classList.toggle("hidden", off); if (off) return;
    b.style.setProperty("--c", d.color); (b.children[0] as HTMLImageElement).src = icon(d.icon); b.children[1].textContent = a.known ? "" : `LV ${LEARN}`; b.children[2].textContent = key;
    b.classList.toggle("asleep", !a.known); const ways = d.grows.flat().filter((g) => a.has(g.id)); b.title = a.known ? `${d.name}: ${d.text}${ways.map((g) => ` ${g.name}: ${g.text}`).join("")}` : `${d.name}, from level ${LEARN}`; b.setAttribute("aria-label", d.name);
  }
  if (off) return; const again = a.on && a.second, k = a.on ? 1 - Math.min(1, a.t / a.span) : a.known ? Math.min(1, Math.max(0, a.cd / (a.wait || 1))) : 1;
  b.classList.toggle("ready", a.ready || again); b.classList.toggle("on", a.on); (b.children[3] as HTMLElement).style.transform = `scaleY(${k.toFixed(3)})`;
  const left = a.known && !a.on && a.cd > 0 ? String(Math.ceil(a.cd)) : a.known ? "" : `LV ${LEARN}`; if (b.children[1].textContent !== left) b.children[1].textContent = left;
}
/** Pressed too early: the button shakes its head, the run knows nothing about it. */
export function abilityRefused() { const b = $("btn-abil"); if (b.classList.contains("hidden")) return; b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); clearTimeout(noT); noT = window.setTimeout(() => b.classList.remove("no"), 260); }
/** Its row on the page before a night, under the signature. */
export const abilityPrep = (id: ClassId, key: string) => { const d = ABILITIES[id]; return `<div class="start abil" title="${esc(d.text)}"><img src="${icon(d.icon)}" alt=""/><span>Ability: <b>${esc(d.name)}</b> · ${key}, from level ${LEARN}<br><small>${esc(d.short)}</small></span></div>`; };
export const abilityChip = (id: ClassId) => `<button class="chip own abil" data-abil="${id}" aria-label="${esc(ABILITIES[id].name)}" style="--c:${ABILITIES[id].color}"><img src="${icon(ABILITIES[id].icon)}" alt=""/></button>`;
/** All about it, the two moments at which it grows and both ways of each. */
export const abilityTip = (id: ClassId) => { const d = ABILITIES[id], way = (n: 0 | 1) => `<span><i>Level ${GROW[n]}</i> ${d.grows[n].map((g) => `<b class="way">${esc(g.name)}</b> ${esc(g.short)}`).join(" <em>or</em> ")}</span>`; return `<b>${esc(d.name)}</b><small>ABILITY · FROM LEVEL ${LEARN} · EVERY ${d.cd}s</small><span>${esc(d.text)}${d.again ? ` A second press ${esc(d.again)}.` : ""}</span>${way(0)}${way(1)}`; };
