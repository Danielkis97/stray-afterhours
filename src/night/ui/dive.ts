// The Depths on the display: the floor plan with its side rooms, what the Waker carries, the thing in the hand and its
// button, the card that shows a new find for a moment, the pause panel and the register in the Codex. Reads the run and
// never changes it; the only way in is the gadget button, and that goes through the game's own `use`.
import { BANDS, FIND, FINDS, GADGET, PAIRS, TIN, type FindId, type GadgetId, type Pair, type TinId } from "../data/finds";
import type { Dive } from "../game/dive";
import type { Finds } from "../game/finds";
import { WATCH_CD } from "../game/finds";
import { NOOK_HINT, type Side } from "../game/nooks";
import type { Run } from "../game/run";
import { icon, signIcon } from "../gfx/diveart";
import { findIcon, gadgetIcon, iconUrl, tinIcon } from "../gfx/findart";
import { NCOL } from "../gfx/nookart";
import { mix } from "../gfx/pixel";
import type { Room } from "../world/depths";

/** What this file needs from the game around it. */
export type DiveHost = {
  toast(text: string, big?: boolean): void;
  introduce(color: string, over: string, name: string, line: string): void;
  /** The key that uses the gadget, as the player knows it. */
  key(): string;
  press(): string;
  use(): void;
};
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const $ = (id: string) => document.getElementById(id);

// ---------------------------------------------------------------- floor plan
const PX = 26, PY = 26, OX = 28, OY = 15;
/** Where a side room lies on the plan: beside its door, or between the two it can be reached from. */
function sideAt(d: Dive, s: Side): [number, number] {
  const at = (id: number) => { const q = d.rooms[id]; return [OX + q.col * PX, OY + q.row * PY]; };
  if (s.doors.length > 1) { const [a, b] = [at(s.doors[0].room), at(s.doors[1].room)]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  const [x, y] = at(s.doors[0].room); return [x + (s.doors[0].side < 0 ? -18 : 18), y];
}
/** The floor as a plan: rooms from the camp down to the boss, the way taken in gold, the doors open now blinking, and
 *  the side rooms as smaller tiles in their own colour. A drowned closet only appears once its wall is open. */
export function drawPlan(c: CanvasRenderingContext2D, d: Dive, t: number) {
  c.imageSmoothingEnabled = false; c.fillStyle = "#0a0814"; c.fillRect(0, 0, 160, 160);
  const at = (q: Room) => [OX + q.col * PX, OY + q.row * PY] as const, inside = d.nooks.inside;
  const open = new Set(d.gates.filter((g) => g.exit && g.open && g.from === d.cur.id).map((g) => g.to)), blink = Math.sin(t * 6) > -0.2;
  for (const q of d.rooms) for (const n of q.next) {
    const [x0, y0] = at(q), [x1, y1] = at(d.rooms[n]), walked = d.path.includes(q.id) && d.path.includes(n), next = q === d.cur && open.has(n);
    c.strokeStyle = walked ? "#ffd25c" : next ? (blink ? "#ffffff" : "#8a86a0") : "#3a3650"; c.lineWidth = walked || next ? 2 : 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  for (const s of d.nooks.sides) {
    if (s.kind === "hollow" && !s.way) continue;
    const [x, y] = sideAt(d, s).map(Math.round), col = NCOL[s.kind], live = s.seen || s.doors.some((q) => d.rooms[q.room].row >= d.cur.row && (d.rooms[q.room].row > d.cur.row || q.room === d.cur.id));
    c.globalAlpha = live ? 1 : 0.28;
    for (const q of s.doors) { const [hx, hy] = at(d.rooms[q.room]); c.fillStyle = s.open && q.room === d.cur.id ? (blink ? "#ffffff" : col) : "#3a3650"; c.fillRect(Math.min(hx, x), hy - 1, Math.abs(hx - x), 2); }
    c.fillStyle = inside === s ? "#ffffff" : col; c.fillRect(x - 7, y - 6, 14, 12); c.fillRect(x - 6, y - 7, 12, 14);
    c.fillStyle = s.seen ? mix(col, "#15121f", 0.62) : "#15121f"; c.fillRect(x - 6, y - 6, 12, 12);
    const img = icon(`n${s.kind}`), k = Math.min(1, 11 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k); c.drawImage(img, x - (w >> 1), y - (h >> 1), w, h);
    c.globalAlpha = 1;
  }
  for (const q of d.rooms) {
    const [x, y] = at(q), here = q === d.cur, been = d.cleared.has(q.id) || q.id === 0, far = q.row > d.cur.row, live = here || been || far, s = q.kind === "boss" ? 12 : 9;
    c.globalAlpha = live ? 1 : 0.35;
    c.fillStyle = here ? "#ffffff" : open.has(q.id) && blink ? "#fff4c0" : been ? "#ffd25c" : q.kind === "boss" ? "#ff3a5a" : "#5a5672"; c.fillRect(x - s - 1, y - s - 1, s * 2 + 2, s * 2 + 2);
    c.fillStyle = been && !here ? "#4a3a18" : "#15121f"; c.fillRect(x - s, y - s, s * 2, s * 2);
    const img = signIcon(q); if (img) { const k = Math.min(1, 15 / Math.max(img.width, img.height)); c.drawImage(img, Math.round(x - img.width * k / 2), Math.round(y - img.height * k / 2), Math.round(img.width * k), Math.round(img.height * k)); }
    c.globalAlpha = 1;
  }
  const [hx, hy] = inside ? sideAt(d, inside) : at(d.cur), s = inside ? 6 : d.cur.kind === "boss" ? 12 : 9, k = (t * 1.2) % 1;
  c.globalAlpha = 1 - k; c.strokeStyle = "#ffffff"; c.lineWidth = 1.5; c.strokeRect(hx - s - 2 - k * 7, hy - s - 2 - k * 7, (s + 2 + k * 7) * 2, (s + 2 + k * 7) * 2); c.globalAlpha = 1;
}

// ---------------------------------------------------------------- what is carried
/** The small number on a find, and how much of it is still in the dark (0 to 1). */
function tally(f: Finds, id: FindId, floor: number): [string, number] {
  const wait = (cd: number, all: number): [string, number] => (cd > 0 ? [String(Math.ceil(cd)), Math.ceil((cd / all) * 12) / 12] : ["", 0]);
  switch (id) {
    case "umbrella": return wait(f.umbrellaCd, f.knows("indoors") ? 9 : 14);
    case "watch": return wait(f.watchCd, WATCH_CD);
    case "cog": return [f.wind ? `${f.wind}` : "", 0];
    case "barnacles": return [f.shells ? `${f.shells}` : "", f.shells ? 0 : 1];
    case "wishes": return [f.stock ? `${f.stock}` : "", 0];
    case "letter": return [f.love ? `${f.love}` : "", 0];
    case "tongue": return [`${13 - f.chimes}`, 0];
    case "ferry": return ["", f.ferried === floor ? 1 : 0];
    default: return ["", 0];
  }
}
let bagShown = "", handShown = "", lastRun: Run | null = null;
/** Called with the rest of the HUD: the strip under the plan and the button for the thing in the hand. */
export function diveHud(run: Run | null, host: DiveHost) {
  const map = document.querySelector<HTMLElement>(".hud-map"), row = document.querySelector<HTMLElement>(".hud-buttons"); if (!map || !row) return;
  let bag = $("dive-bag"), hand = $("btn-gadget") as HTMLButtonElement | null;
  if (!bag) { bag = document.createElement("div"); bag.id = "dive-bag"; map.append(bag); }
  if (!hand) {
    hand = document.createElement("button"); hand.id = "btn-gadget"; hand.className = "frame hidden"; hand.innerHTML = `<img alt=""/><u></u><kbd data-btn="X"></kbd><i class="cd"></i>`;
    hand.onclick = () => host.use(); row.prepend(hand);
  }
  const d = run?.dive;
  begins(run);
  if (!d) { if (bagShown) bag.innerHTML = bagShown = ""; if (handShown) { hand.classList.add("hidden"); handShown = ""; } return; }
  const f = d.finds, paired = new Set(f.pairs.flatMap((p) => p.of));
  const html = f.owned.map((id) => { const [n, dark] = tally(f, id, d.floor), q = FIND[id]; return `<i class="${paired.has(id) ? "two" : ""}" style="--c:${q.color}" title="${esc(q.name)}: ${esc(q.does)}"><img src="${iconUrl(findIcon(id))}" alt=""/>${dark ? `<u style="height:${Math.round(dark * 100)}%"></u>` : ""}${n ? `<b>${n}</b>` : ""}</i>`; }).join("");
  if (html !== bagShown) bag.innerHTML = bagShown = html;
  const key = f.gadget ? `${f.gadget}:${f.charge}:${host.key()}` : "";
  if (key === handShown) return;
  const fresh = handShown.split(":")[0] !== f.gadget; handShown = key; hand.classList.toggle("hidden", !f.gadget); if (!f.gadget) return;
  const g = GADGET[f.gadget]; hand.classList.toggle("ready", f.ready); hand.style.setProperty("--c", g.color); hand.title = `${g.name}: ${g.does}`; hand.setAttribute("aria-label", g.name);
  if (fresh) (hand.firstElementChild as HTMLImageElement).src = iconUrl(gadgetIcon(f.gadget));
  hand.querySelector("u")!.innerHTML = Array.from({ length: g.rooms }, (_, i) => `<i class="${i < f.charge ? "on" : ""}"></i>`).join(""); hand.querySelector("kbd")!.textContent = host.key();
  (hand.lastElementChild as HTMLElement).style.transform = `scaleY(${1 - f.charge / g.rooms})`;
}

// ---------------------------------------------------------------- cards for new things
type Card = { over: string; name: string; line: string; does: string; color: string; pics: HTMLCanvasElement[]; secs: number; cls?: string };
let queue: Card[] = [], timer = 0, since = 0;
function clearCards() { queue = []; clearTimeout(timer); timer = 0; $("kept")?.classList.remove("play"); $("hud")?.classList.remove("showing"); }
function show(card: Card) {
  // What is up stays long enough to be read; a line of verse makes room for anything better.
  if (timer && queue.length < 4) { queue.push(card); const left = 1900 - (performance.now() - since); clearTimeout(timer); timer = window.setTimeout(next, Math.max(60, left)); return; }
  queue = [card]; next();
}
function next() {
  const q = queue.shift(), hud = $("hud"); clearTimeout(timer); timer = 0; if (!hud) return;
  let el = $("kept"); if (!el) { el = document.createElement("div"); el.id = "kept"; el.setAttribute("aria-live", "polite"); hud.append(el); }
  el.classList.remove("play"); hud.classList.toggle("showing", !!q); if (!q) return;
  el.className = q.cls ?? ""; el.style.setProperty("--c", q.color); el.style.setProperty("--s", `${q.secs}s`);
  el.innerHTML = `${q.pics.length ? `<div class="pics">${q.pics.map((p) => `<img src="${iconUrl(p)}" alt=""/>`).join("")}</div>` : ""}<div><small>${esc(q.over)}</small><b>${esc(q.name)}</b>${q.line ? `<em>${esc(q.line)}</em>` : ""}${q.does ? `<p>${esc(q.does)}</p>` : ""}</div>`;
  void el.offsetWidth; el.classList.add("play"); since = performance.now(); timer = window.setTimeout(next, queue.length ? 1900 : q.secs * 1000);
}
/** The cards of the last dive go when a new one begins: with its first picture or its first event, whichever is earlier, so that nothing of the new one is thrown away. */
function begins(run: Run | null) { if (run !== lastRun) { lastRun = run; clearCards(); } }
let tides = 0;
/** Everything the finds and the side rooms have to say. */
export function diveEvent(run: Run, kind: string, text: string, data: unknown, host: DiveHost) {
  if (!run.dive) return;
  begins(run); if (kind === "room") tides = 0;
  if (kind === "find") { const q = FIND[data as FindId]; show({ over: q.deep ? "FROM UNDER THE HALL" : "THE WATER KEPT THIS", name: q.name, line: q.line, does: q.does, color: q.color, pics: [findIcon(q.id)], secs: 4.6 }); }
  if (kind === "pair") { const p = data as Pair; show({ over: "THESE TWO KNOW EACH OTHER", name: p.name, line: "", does: p.does, color: "#ffd25c", pics: p.of.map(findIcon), secs: 5, cls: "two" }); }
  if (kind === "gadget") { const q = GADGET[data as GadgetId]; show({ over: `FOR ONE HAND · ${host.press()}`, name: q.name, line: q.line, does: q.does, color: q.color, pics: [gadgetIcon(q.id)], secs: 4.6 }); }
  if (kind === "tin") { const { band, id } = data as { band: number; id: TinId }; show({ over: `THE ${BANDS[band][0]} BAND IS`, name: TIN[id].name, line: "", does: TIN[id].does, color: BANDS[band][1], pics: [tinIcon(band)], secs: 3.4, cls: "small" }); }
  if (kind === "verse" && !timer) show({ over: "THE NEXT LINE READS", name: text, line: "", does: String(data), color: "#7ad8c8", pics: [], secs: 3.4, cls: "verse" });
  if (kind === "wound") host.toast(`${text.toUpperCase()} IS READY · ${host.press()}`);
  if (kind === "nouse") host.toast(text);
  if (kind === "tide" && tides++ < 2) host.toast(text, true);
  if (kind === "nook") host.toast(NOOK_HINT[(data as Side).kind]);
  if (kind === "lodger") host.introduce("#ffb84a", "SOMEBODY LIVES HERE", text, String(data));
  if (kind === "undertow") show({ over: text.toUpperCase(), name: "The undertow noticed", line: "It does not often do that.", does: "Three things from further down. It takes the price out of you.", color: "#ff5a7a", pics: [], secs: 5 });
}
/** Learned once each, like all tips. */
export function diveTips(run: Run, tip: (id: string, html: string) => void, press: string) {
  const d = run.dive; if (!d) return; const f = d.finds, n = d.nooks, side = n.inside;
  if (side?.kind === "find") tip("kn-find", "What the water kept stays with you for the <b>whole dive</b>. Stand on one of the two to take it. Some of these things <b>know each other</b>.");
  if (side?.kind === "lockers") tip("kn-lockers", "Two keys, five doors. One <b>glows</b>, one <b>hums</b>, one <b>drips</b>, one <b>rattles</b>, one does nothing at all. Only one of them bites.");
  if (d.state === "fight" && f.ready && d.roomT > 2) tip("kn-gadget", `Something is in your hand: ${press} uses it. <b>Clearing rooms</b> gets it ready again.`);
  if (d.state === "clear" && !side && n.sides.some((s) => s.kind === "hollow" && !s.way && s.doors.some((q) => q.room === d.cur.id))) tip("kn-hollow", "Wet <b>footprints</b> that end at a wall. Walls do not stop anybody down here. Dash into it.");
  if (d.state === "clear" && !side && n.sides.some((s) => s.kind !== "hollow" && !s.seen && s.open && s.doors.some((q) => q.room === d.cur.id))) tip("kn-side", "The small <b>door at the side</b> costs nothing to look into. It shuts for good when you take a way down.");
  if (d.state === "fight" && d.roomT > 1.5) {
    if (n.clock) tip("kn-clock", "The <b>long hand</b> jumps an hour ahead and takes along whoever stands in between, them as well. At <b>twelve</b> it strikes for you.");
    if (n.tide) tip("kn-tide", "The room fills up. <b>Get on a stone</b> while the arrows show, and leave the others to swim.");
    if (n.bells.length) tip("kn-bells", "<b>Dash through a bell</b> to ring it. All three close together, and the whole room kneels.");
    if (n.steps) tip("kn-steps", "The puddle shows the <b>five stones</b> in the order somebody once crossed. Walk it the same way.");
  }
}

// ---------------------------------------------------------------- pause, end, Codex
const thing = (img: HTMLCanvasElement, color: string, name: string, line: string, does: string, cls = "") => `<div class="kp ${cls}" style="--c:${color}"><img src="${iconUrl(img)}" alt=""/><div><b>${esc(name)}</b>${line ? `<em>${esc(line)}</em>` : ""}<p>${esc(does)}</p></div></div>`;
export function divePanel(run: Run): string {
  const d = run.dive; if (!d) return ""; const f = d.finds; if (!f.owned.length && !f.gadget) return "";
  const total = Object.values(run.dmgBy).reduce((a, b) => a + b, 0) || 1, share = Math.round(((run.dmgBy.finds ?? 0) + (run.dmgBy.gadget ?? 0)) / total * 100);
  return `<div class="kept-panel"><div class="eyebrow"><span>WHAT THE WATER KEPT · ${f.owned.length}</span><span>${share ? `${share}% OF YOUR DAMAGE` : ""}</span></div>
    <div class="kps">${f.gadget ? thing(gadgetIcon(f.gadget), GADGET[f.gadget].color, `${GADGET[f.gadget].name} · ${Math.min(f.charge, GADGET[f.gadget].rooms)}/${GADGET[f.gadget].rooms}`, GADGET[f.gadget].line, GADGET[f.gadget].does, "hand") : ""}${f.pairs.map((p) => `<div class="kp two" style="--c:#ffd25c"><span class="duo">${p.of.map((id) => `<img src="${iconUrl(findIcon(id))}" alt=""/>`).join("")}</span><div><b>${esc(p.name)}</b><p>${esc(p.does)}</p></div></div>`).join("")}${f.owned.map((id) => thing(findIcon(id), FIND[id].color, FIND[id].name, FIND[id].line, FIND[id].does)).join("")}</div>
    ${f.known.size ? `<p class="fine">Tins you know: ${[...f.known].map((b) => `<span style="color:${BANDS[b][1]}">${BANDS[b][0].toLowerCase()}</span> is ${esc(TIN[f.tins[b]].name)}`).join(", ")}.</p>` : ""}<p class="fine">It all goes back to the water when the dive ends. A Tollkeeper feels only part of it.</p></div>`;
}
/** On the report after a dive: everything that was carried, at a glance. */
export function diveCarried(run: Run): string {
  const f = run.dive?.finds; if (!f || !f.owned.length) return "";
  return `<div class="kept-row"><small>THE WATER TAKES BACK</small>${f.owned.map((id) => `<img src="${iconUrl(findIcon(id))}" title="${esc(FIND[id].name)}" alt="${esc(FIND[id].name)}"/>`).join("")}</div>`;
}
/** The register of lost property: everything carried at least once, over all dives. */
export type Kept = { kept?: string[]; pairs?: string[] };
export function noteKept(w: Kept, kind: string, data: unknown): boolean {
  const add = (l: string[], id: string) => (l.includes(id) ? false : (l.push(id), true));
  return kind === "find" ? add((w.kept ??= []), String(data)) : kind === "pair" ? add((w.pairs ??= []), (data as Pair).id) : false;
}
export function keptPage(w: Kept): string {
  const own = new Set(w.kept), two = new Set(w.pairs);
  return `<div class="kept-page"><div class="eyebrow">LOST PROPERTY · ${FINDS.filter((q) => own.has(q.id)).length} / ${FINDS.length} HANDED IN · ${PAIRS.filter((p) => two.has(p.id)).length} / ${PAIRS.length} PAIRS</div><h2>Has anybody lost a boot?</h2>
    <div class="kps">${FINDS.map((q) => (own.has(q.id) ? `<div data-pad tabindex="0">${thing(findIcon(q.id), q.color, q.name, q.line, q.does)}</div>` : `<div data-pad tabindex="0"><div class="kp none"><img src="${iconUrl(findIcon(q.id))}" alt=""/><div><b>Still down there</b><p>${q.deep ? "Only the undertow has it." : "Somebody is looking for it."}</p></div></div></div>`)).join("")}</div>
    <h3>Things that know each other</h3><div class="kps">${PAIRS.map((p) => (two.has(p.id) ? `<div data-pad tabindex="0"><div class="kp two" style="--c:#ffd25c"><span class="duo">${p.of.map((id) => `<img src="${iconUrl(findIcon(id))}" alt=""/>`).join("")}</span><div><b>${esc(p.name)}</b><p>${esc(p.does)}</p></div></div></div>` : `<div data-pad tabindex="0"><div class="kp none two"><span class="duo">${p.of.map((id) => `<img src="${iconUrl(findIcon(id))}" class="${own.has(id) ? "had" : ""}" alt=""/>`).join("")}</span><div><b>Not yet introduced</b><p>${p.of.every((id) => own.has(id)) ? "You have carried both. Never together." : "They have not met."}</p></div></div></div>`)).join("")}</div>
    <div class="modal-actions"><button class="btn" id="to-codex">◀ Skill codex</button><button class="btn primary" id="close">Close</button></div></div>`;
}
