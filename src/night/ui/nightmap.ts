// The large map of a night on M: the night stands still, the city lies on the table (gfx/nightmap), and beside it stands
// what there is to do and what it pays. In the Depths and in the Tower it is their own plan, large enough to read.
import { NightMap, catPic, type Sign } from "../gfx/nightmap";
import { boonPic, deedPic } from "../gfx/deedart";
import { obPic, type ObKind } from "../gfx/objart";
import { BOONS, DEEDS } from "../data/deeds";
import { DISTRICT_NAMES } from "../world/map";
import type { Run } from "../game/run";
import { REWARD_NAME, ROOMS_PER_FLOOR, ROOM_NAME, type Dive } from "../game/dive";
import { NOOK_HINT, NOOK_NAME } from "../game/nooks";
import { icon, signIcon } from "../gfx/diveart";
import { drawPlan } from "./dive";
import { drawWatch } from "./tower";
import { esc } from "./host";
import { uiNow } from "../core/settings";

type Hooks = { close(): void; sound(c: "page" | "tick"): void; keys: { map: string; close: string } };
const title = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (q) => q.toUpperCase());

export class NightMapPage {
  private map: NightMap | null = null; private cv: HTMLCanvasElement | null = null; private t = 0; private hot = -1; private told = ""; private seenW = 0; private seenH = 0; private host: HTMLElement | null = null;
  open = false;
  /** The city is drawn a little ahead, a slice in every picture, so that the first look at the map does not wait. */
  warm(run: Run, ms: number) { if (run.dive || run.tower || this.open) return; const m = this.mine(run); if (!m.warm(ms)) return; }
  /** How the page lies: beside each other, one above the other (a narrow window), or squeezed (a phone on its side). */
  private lies(): "" | "slim" | "low" { const u = uiNow(), w = innerWidth / u, h = innerHeight / u; return w < 760 || w < h ? "slim" : h < 520 ? "low" : ""; }
  /** Room for the drawing in real pixels of the screen, and how many of them make one of the page. */
  private room(): [number, number, number] { const d = Math.min(3, devicePixelRatio || 1), u = uiNow(), l = this.lies(); return [Math.floor((l === "slim" ? innerWidth - 30 * u : l === "low" ? innerWidth * 0.56 : innerWidth - 470 * u) * d), Math.floor((l === "slim" ? innerHeight * 0.5 : innerHeight - (l === "low" ? 24 : 40) * u) * d), d]; }
  private mine(run: Run) { const [w, h, d] = this.room(); if (!this.map || this.map.run !== run || !this.map.fits(w, h, d)) this.map = new NightMap(run, w, h, d); return this.map; }

  html(run: Run) {
    const city = !run.dive && !run.tower, p = run.map.plan, eyebrow = city ? "THE CITY OF THIS NIGHT" : run.dive ? "THE DEPTHS" : "THE TOWER", name = city ? p?.name ?? "The Old City" : title(run.districtName()), line = city ? p?.line ?? "The way it always was. It does not plan on changing." : "";
    return `<div class="nmap${city ? "" : " small"}"><div class="nm-sheet"><canvas id="night-map"></canvas><p class="nm-tip"></p></div><aside><div class="eyebrow">${eyebrow}</div><h2>${esc(name)}</h2>${line ? `<p class="nm-line">${esc(line)}</p>` : ""}${city ? this.work(run) + this.rest(run) : run.dive ? this.rooms(run.dive) : `<div class="objectives nm-notes">${document.getElementById("objectives")?.innerHTML ?? ""}</div>`}
      <div class="modal-actions"><button class="btn primary" id="nm-close">${city ? "Back to the street" : "Back to it"} <kbd data-btn="V">${esc(this.hooks.keys.map)}</kbd></button></div></aside></div>`;
  }
  /** The night's work with its pay, written out. */
  private work(run: Run) {
    const l = run.deeds?.list ?? []; if (!l.length) return ""; const held = run.deeds!.held(run);
    return `<div class="nm-head"><span>TONIGHT'S WORK</span><span>${l.filter((o) => o.done).length} / ${l.length}</span></div>${held ? `<p class="nm-wait">Waits until the Tollkeeper has gone.</p>` : ""}<div class="nm-work">${l.map((o, i) => { const q = DEEDS[o.deed.id], took = o.deed.took;
      return `<button class="nm-row${o.done ? " done" : ""}" data-deed="${i}"${o.done ? " disabled data-pad" : ""}><img src="${deedPic(o.deed.id, o.done ? "done" : "near")}" alt=""/><span><b>${esc(q.name)}</b><small>${o.done ? "Done" : esc(q.task)}</small></span><span class="nm-pay">${(took ? [took] : o.deed.pays).map((b) => `<i style="--c:${BOONS[b].color}"><img src="${boonPic(b)}" alt=""/>${esc(BOONS[b].name)}</i>`).join(`<em>or</em>`)}</span></button>`; }).join("")}</div>`;
  }
  /** Everything else in the city, counted as far as it is known. */
  private rest(run: Run) {
    const row = (k: ObKind, name: string, pays: string) => { const l = run.objectives.filter((o) => o.kind === k); if (!l.length) return ""; return `<div><img src="${obPic(k, "near")}" alt=""/><b>${name}</b><span>${pays}</span><i>${l.filter((o) => o.done).length} / ${l.length}</i></div>`; }, cats = run.objectives.filter((o) => o.kind === "shrine");
    return `<div class="nm-rest">${row("hideout", "Hideouts", "shrine keys and a chest")}${row("radio", "Radios", "calmer enemies")}${row("mortar", "Mortars", "no more shells")}<div><img src="${obPic("mark", "near", "#ffd25c")}" alt=""/><b>Landmarks</b><span>each helps in its own way</span><i>${run.marks.woken} / 5</i></div><div><img src="${catPic()}" alt=""/><b>Lucky Cats</b><span>a blessing for a key</span><i>${cats.filter((o) => o.used).length} / ${cats.length}</i></div></div>`;
  }

  /** What the signs on the plan of the Depths stand for: every room of this floor once, and the side rooms one can see. */
  private rooms(d: Dive) {
    const l = new Map<string, { pic: string; what: string; n: number }>(), add = (name: string, pic: HTMLCanvasElement | null, what: string) => { const had = l.get(name); if (had) had.n++; else if (pic) l.set(name, { pic: pic.toDataURL(), what, n: 1 }); }, low = (s: string) => s.toLowerCase().replace(/(^|\. )[a-z]/g, (q) => q.toUpperCase());
    for (const q of d.rooms) if (q.kind === "boss" || q.kind === "vault" || q.kind === "altar") add(low(ROOM_NAME[q.kind]), signIcon(q), q.kind === "boss" ? "the way down is behind it" : ""); else if (q.kind !== "camp") add(REWARD_NAME[q.reward], signIcon(q), "for a room that is won");
    for (const s of d.nooks.sides) if (s.kind !== "hollow" || s.way) add(low(NOOK_NAME[s.kind]), icon(`n${s.kind}`), low(NOOK_HINT[s.kind]));
    return `<div class="nm-head"><span>ON THIS FLOOR</span><span>${d.cleared.size} / ${ROOMS_PER_FLOOR}</span></div><div class="nm-rest nm-rooms">${[...l].filter(([n]) => n).map(([n, q]) => `<div><img src="${q.pic}" alt=""/><b>${esc(n)}</b><span>${esc(q.what)}</span><i>${q.n > 1 ? `x${q.n}` : ""}</i></div>`).join("")}</div>`;
  }

  constructor(private hooks: Hooks) {}
  show(host: HTMLElement, run: Run) {
    this.open = true; this.t = 0; this.hot = -1; this.told = "-"; this.host = host; this.cv = host.querySelector("#night-map"); const cv = this.cv!; this.hooks.sound("page");
    host.querySelector<HTMLElement>("#nm-close")!.onclick = () => this.hooks.close();
    this.size(run); if (this.map && !run.dive && !run.tower) this.map.look(run.px, run.py);
    host.querySelectorAll<HTMLElement>("[data-deed]").forEach((b) => { const o = run.deeds!.list[+b.dataset.deed!], on = () => { if (!this.map || o.done) return; this.hot = this.map.signs.findIndex((s) => s.deed === o); this.map.look(o.x, o.y); }; b.onpointerenter = b.onfocus = b.onclick = on; b.onpointerleave = b.onblur = () => { this.hot = -1; }; });
    let drag: { x: number; y: number; moved: boolean } | null = null; const at = (e: PointerEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height]; };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); const [x, y] = at(e); drag = { x, y, moved: false }; this.hot = this.map?.pick(x, y, e.pointerType === "touch" ? 24 : 14) ?? -1; };
    cv.onpointermove = (e) => { const [x, y] = at(e); if (drag) { if (Math.hypot(x - drag.x, y - drag.y) > 3 || drag.moved) { this.map?.push(x - drag.x, y - drag.y); drag = { x, y, moved: true }; } } else if (e.pointerType !== "touch") this.hot = this.map?.pick(x, y) ?? -1; };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; }; cv.onpointerleave = () => { if (!drag) this.hot = -1; };
  }
  hide() { this.open = false; this.cv = null; this.host = null; }
  private size(run: Run) {
    const cv = this.cv; if (!cv) return; const page = this.host?.querySelector(".nmap"), l = this.lies(); page?.classList.toggle("slim", l === "slim"); page?.classList.toggle("low", l === "low"); this.seenW = innerWidth; this.seenH = innerHeight; const [w, h, d] = this.room();
    if (run.dive || run.tower) { const n = Math.max(1, Math.floor(Math.min(w, h, 160 * 5 * d) / 160)); cv.width = cv.height = 160 * n; cv.style.width = cv.style.height = `${(160 * n) / d}px`; return; }
    const m = this.mine(run); cv.width = m.W; cv.height = m.H; cv.style.width = `${(m.W * m.z) / d}px`; cv.style.height = `${(m.H * m.z) / d}px`;
  }
  draw(run: Run, dt: number) {
    if (!this.cv) return; this.t += dt; if (innerWidth !== this.seenW || innerHeight !== this.seenH) this.size(run); const c = this.cv.getContext("2d")!;
    if (run.dive || run.tower) { const n = this.cv.width / 160; c.setTransform(n, 0, 0, n, 0, 0); if (run.dive) drawPlan(c, run.dive, this.t); else drawWatch(c, run.tower!, run, this.t); return; }
    const m = this.map!; m.draw(c, this.t, this.hot); this.tell(m.signs[this.hot], run);
  }
  private tell(s: Sign | undefined, run: Run) {
    const key = s ? `${s.name}${s.x}` : "", tip = this.host?.querySelector<HTMLElement>(".nm-tip"); if (key === this.told || !tip) return; this.told = key;
    this.host!.querySelectorAll<HTMLElement>("[data-deed]").forEach((b) => b.classList.toggle("hot", !!s?.deed && run.deeds!.list[+b.dataset.deed!] === s.deed));
    tip.classList.toggle("on", !!s); if (s) { tip.style.setProperty("--c", s.color); tip.innerHTML = `<b>${esc(s.name)}</b><span>${esc(s.line)}</span>${s.pays.map((b) => `<i style="--c:${BOONS[b].color}"><img src="${boonPic(b)}" alt=""/>${esc(BOONS[b].text)}</i>`).join("")}`; } else tip.innerHTML = `<span>${DISTRICT_NAMES[run.district] ? `You are in ${esc(title(DISTRICT_NAMES[run.district]))}.` : ""}</span>`;
  }
}
