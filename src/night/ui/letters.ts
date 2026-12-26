// A name without a keyboard: letters to walk over with the stick, A takes one, B takes one back. It writes into a field that is
// on the page already, so everything that belongs to the field stays as it is. A real key puts it away and types on.
import { focusEl, focusables, stepFocus, type Pad } from "../core/pad";
import { START, hit } from "../core/padkeys";

const ROWS = ["1234567890", "QWERTYUIOP", "ASDFGHJKL-", "ZXCVBNM.'!"];
let el: HTMLElement | null = null, field: HTMLInputElement, big = true, done: () => void;
export const lettersOpen = () => !!el;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const say = (s: string) => { field.value = s; field.dispatchEvent(new Event("input", { bubbles: true })); };

export function openLetters(into: HTMLInputElement, then: () => void = () => {}) {
  closeLetters(false); field = into; done = then; big = !into.value || /\s$/.test(into.value);
  el = document.createElement("div"); el.className = "letters"; el.id = "letters"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Write with the stick");
  el.innerHTML = `<div class="lt-paper"><p id="lt-text"></p><div class="lt-rows">${ROWS.map((r) => `<div>${[...r].map((c) => `<button data-l="${esc(c)}">${esc(c)}</button>`).join("")}</div>`).join("")}
    <div class="lt-last"><button data-do="big" aria-label="Capital or small letters">Aa</button><button data-do="space">Space</button><button data-do="back">Delete</button><button class="go" data-do="done">Done</button></div></div>
    <small><kbd data-btn="P">Enter</kbd> take a letter <kbd data-btn="B">Esc</kbd> take one back <kbd data-btn="S">OK</kbd> done</small></div>`;
  el.onclick = (e) => { const b = (e.target as HTMLElement).closest("button"); if (b) press(b); else if (e.target === el) closeLetters(true); };
  document.body.append(el); show(); focusEl(el.querySelector<HTMLElement>(into.value ? "[data-do='done']" : "[data-l='Q']")!); addEventListener("keydown", typed, true);
}
/** Puts it away. `ok`: the writing counts as finished. */
export function closeLetters(ok: boolean) {
  if (!el) return; el.remove(); el = null; removeEventListener("keydown", typed, true); if (field.isConnected && field.offsetParent) field.focus({ preventScroll: true }); if (ok) done();
}
function typed(e: KeyboardEvent) { if (!e.isTrusted) return; if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); } else if (["Tab", "Enter", " "].includes(e.key) && el!.contains(document.activeElement)) return; closeLetters(false); }
function show() {
  const max = field.maxLength > 0 ? field.maxLength : 99; el!.querySelector("#lt-text")!.innerHTML = `${esc(field.value)}<i></i>`; el!.classList.toggle("full", field.value.length >= max);
  for (const b of el!.querySelectorAll<HTMLElement>("[data-l]")) if (/[a-z]/i.test(b.dataset.l!)) b.textContent = big ? b.dataset.l!.toUpperCase() : b.dataset.l!.toLowerCase();
}
function press(b: HTMLElement) {
  const max = field.maxLength > 0 ? field.maxLength : 99, v = field.value;
  if (b.dataset.l) { if (v.length < max) { say(v + b.textContent); big = false; } }
  else if (b.dataset.do === "space") { if (v && v.length < max && !v.endsWith(" ")) { say(v + " "); big = true; } }
  else if (b.dataset.do === "big") big = !big;
  else if (b.dataset.do === "back") { say(v.slice(0, -1)); if (v.length < 2) big = true; }
  else { closeLetters(true); return; }
  show();
}
/** One picture with the pad. */
export function lettersStep(p: Pad) {
  if (!el) return; const list = focusables(el), cur = document.activeElement as HTMLElement | null;
  if (p.nav) { const was = cur; stepFocus(list, p.nav); if (was && document.activeElement === was && (p.nav === "left" || p.nav === "right")) { const row = [...(was.parentElement?.children ?? [])] as HTMLElement[]; focusEl(row[p.nav === "left" ? row.length - 1 : 0]); } }
  if (hit(p, "pick")) { if (cur && list.includes(cur)) cur.click(); else if (list[0]) focusEl(list[0]); if (!el) return; }
  if (hit(p, "back")) { if (field.value) press(el.querySelector<HTMLElement>("[data-do='back']")!); else { closeLetters(false); return; } }
  if (hit(p, "reroll")) press(el.querySelector<HTMLElement>("[data-do='big']")!);
  if (p.take(START)) closeLetters(true);
  p.pressed.clear(); p.nav = ""; p.vec.x = p.vec.y = 0;
}
