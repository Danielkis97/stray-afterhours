// The journal and everything the stories say on the page: the talk at the foot of the picture, the book (key J, a button, View
// and the shoulder keys on a pad), the line under the name of the town, and the slip of paper that announces something new.
// Rules in game/questbook, the world in game/quests. The slip waits as long as anything else is open and never shows in a night.
import { MISSION, MISSIONS, TICKING } from "../data/missions";
import type { Run } from "../game/run";
import { ERRANDS, KEEPS, NIGHT_ITEMS, QUEST, QUESTS, type KeepId, type Quest, type QuestId, type Say, type Step } from "../data/quests";
import { FOLK, type FolkId } from "../data/folk";
import { active, bookOf, countOf, errand, errandsDone, finished, has, keepsOf, pathOf, pickOf, stateOf, stepOf } from "../game/questbook";
import type { Note, TalkScene } from "../game/quests";
import { dueChapter, TALE_COLOR } from "../game/taletown";
import { CHAPTERS, LAST } from "../data/tale";
import { hungOf, keeperName, toldOf } from "../data/bell";
import { TOLLS } from "../data/lore";
import { bellSprite } from "../gfx/bellart";
import type { Profile } from "../game/loot";
import { bustPix, lookOf, type Mien } from "../gfx/walker_bust";
import { keepPicture, panelPicture, questSign, signSprite, smallArt } from "../gfx/questart";
import { pickupSprite } from "../gfx/fx";
import { giverLook } from "../gfx/missionart";
import { REGIONS } from "../world/places";
import { goalLine } from "./goal";
import { esc } from "./host";

export type JournalHost = {
  profile(): Profile; save(): void; overlay(html: string, mode: "talk" | "journal"): void; close(): void;
  sound(c: "page" | "tick" | "click" | "scribble" | "level" | "star" | "hint"): void; key(id: string): string; touch(): boolean; map(): void; changed(): void;
};
const $1 = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const nameOf = (id: string) => FOLK.find((f) => f.id === id)?.name ?? "", roleOf = (id: string) => FOLK.find((f) => f.id === id)?.role ?? "";
const kept = new Map<string, string>(), face = (id: string, m: Mien = "calm") => { const k = `${id}:${m}`; let u = kept.get(k); if (!u) { const l = lookOf(id); if (!l) return ""; kept.set(k, (u = bustPix(l, m).url())); } return u; };
const jobFace = (k: (typeof MISSIONS)[number]["kind"]) => { const id = `job:${k}`; let u = kept.get(id); if (!u) kept.set(id, (u = bustPix(giverLook(k)).url())); return u; };

// ---------------------------------------------------------------- a talk
/** One talk at a time: line by line, then the answers. Everything in it is a button, so that keys, pad and finger all do. */
export class TalkView {
  private s: TalkScene | null = null; private lines: Say[] = []; private i = 0; private shown = 0; private text = ""; private asking = false; private picked: string | null = null; private timer = 0; private who = ""; private mouth = 0;
  constructor(private h: JournalHost) {}
  get open() { return !!this.s; }
  show(s: TalkScene) { this.s = s; this.lines = s.say; this.i = -1; this.asking = false; this.picked = null; this.who = "-"; document.body.classList.add("talking"); this.h.overlay(`<div class="tk" style="--c:${s.color}"><div class="tk-face"><img class="px" alt=""/></div><div class="tk-box"><small>${esc(s.title)}</small><b></b><p></p><div class="tk-ways"></div></div><button class="tk-go" aria-label="Go on">▸</button></div>`, "talk"); $1("#overlay")!.classList.add("talk"); $1<HTMLButtonElement>(".tk-go")!.onclick = () => this.next(); $1(".tk")!.addEventListener("click", (e) => { if (!(e.target as Element).closest("button")) this.next(); }); if (s.say.length) this.next(); else this.ask(); }
  private line() {
    const q = this.lines[this.i], [id, words] = typeof q === "string" ? [this.s!.who as string, q] : q, box = $1(".tk")!; this.text = words; this.shown = 0; if (id !== this.who) { this.who = id; box.classList.toggle("tells", !id); $1(".tk-box b")!.textContent = id ? nameOf(id) : ""; const f = $1(".tk-face")!; if (id) { $1<HTMLImageElement>(".tk-face img")!.src = face(id); f.classList.remove("in"); void f.offsetWidth; f.classList.add("in"); } }
    this.type(); clearInterval(this.timer); this.timer = window.setInterval(() => this.type(), 26);
  }
  private type() {
    const p = $1(".tk-box p"); if (!p || !this.s) { clearInterval(this.timer); return; } this.shown = Math.min(this.text.length, this.shown + 1.35); const n = Math.floor(this.shown); p.innerHTML = `${esc(this.text.slice(0, n))}<i>${esc(this.text.slice(n))}</i>`;
    if (this.who) { const talk = n < this.text.length && Math.floor(n / 4) % 2 === 0; if (talk !== !!this.mouth) { this.mouth = talk ? 1 : 0; $1<HTMLImageElement>(".tk-face img")!.src = face(this.who, talk ? "talk" : "calm"); if (talk) this.h.sound("tick"); } }
    $1(".tk")!.classList.toggle("done", n >= this.text.length); if (n >= this.text.length) clearInterval(this.timer);
  }
  /** The key, A, a click: first the whole sentence, then the next one, then the answers, then the end. */
  next() {
    if (!this.s || this.asking) return; if (this.i >= 0 && this.shown < this.text.length) { this.shown = this.text.length; this.type(); return; }
    this.i++; if (this.i < this.lines.length) { this.line(); return; } if (this.s.choice && !this.picked) { this.ask(); return; } this.finish(this.picked ?? "");
  }
  private ask() {
    this.asking = true; const l = this.s!.choice ?? []; const box = $1(".tk-ways")!; $1(".tk")!.classList.add("asks"); box.innerHTML = l.map((c, i) => `<button class="btn" data-way="${i}">${this.h.touch() ? "" : `<kbd>${i + 1}</kbd>`}${esc(c.label)}</button>`).join("");
    box.querySelectorAll<HTMLButtonElement>("[data-way]").forEach((b) => (b.onclick = () => this.choose(+b.dataset.way!))); this.since = performance.now(); if (this.s!.offer) box.querySelector<HTMLButtonElement>("button")?.focus(); else (document.activeElement as HTMLElement | null)?.blur(); // what stays for good is not taken by hammering a key
  }
  private since = 0;
  choose(i: number) { const c = this.s?.choice?.[i]; if (!c || !this.asking || performance.now() - this.since < 450) return; this.asking = false; this.picked = c.id; this.h.sound(this.s!.offer ? "click" : "scribble"); $1(".tk")!.classList.remove("asks"); $1(".tk-ways")!.innerHTML = ""; $1<HTMLButtonElement>(".tk-go")!.focus(); this.lines = c.say; this.i = -1; if (c.say.length) this.next(); else this.finish(c.id); }
  /** Escape and B: past the words to the answers; past the answers it is "not now". */
  back() { if (!this.s) return; if (!this.asking) { if (this.s.choice && !this.picked) { this.i = this.lines.length; clearInterval(this.timer); const last = this.lines[this.lines.length - 1]; if (last) $1(".tk-box p")!.textContent = typeof last === "string" ? last : last[1]; this.ask(); } else this.finish(this.picked ?? (this.i < this.lines.length - 1 ? null : "")); } else this.finish(null); }
  key(k: string) {
    if (k === "escape") { this.back(); return; } if (this.asking) { const n = +k; if (n >= 1 && n <= 9) { this.choose(n - 1); return; } const l = Array.from(document.querySelectorAll<HTMLButtonElement>(".tk-ways button")), at = l.indexOf(document.activeElement as HTMLButtonElement); if (["w", "arrowup", "a", "arrowleft"].includes(k)) l[(at + l.length - 1) % l.length]?.focus(); else if (["s", "arrowdown", "d", "arrowright"].includes(k)) l[(at + 1) % l.length]?.focus(); else if (["e", "enter", " "].includes(k)) { if (at < 0) l[0]?.focus(); else l[at].click(); } return; }
    if (["e", "enter", " "].includes(k)) this.next();
  }
  private finish(c: string | null) { const s = this.s; this.stop(); this.h.close(); s?.end(c); }
  stop() { clearInterval(this.timer); this.s = null; document.body.classList.remove("talking"); $1("#overlay")?.classList.remove("talk"); }
}

// ---------------------------------------------------------------- the book
type Tab = "stories" | "small" | "street" | "company";
let tab: Tab = "stories", sel: QuestId | "toll" | "asks" | null = null;
const TABS: [Tab, string][] = [["stories", "Stories"], ["small", "Small Things"], ["street", "Up Top"], ["company", "Company"]];
/** What a step still wants, one line each: the riddle, the person, or where it lies. */
function wants(p: Profile, q: Quest, s: Step): string {
  const li = (ok: boolean, t: string) => `<li class="${ok ? "ok" : ""}">${esc(t)}</li>`;
  if (s.kind === "find" && s.finds.length > 1) return `<ul>${s.finds.map((f) => { const ok = has(p, q.id, f.id); return li(ok, ok ? f.name : f.riddle ?? f.name); }).join("")}</ul>`; if (s.kind === "find" && s.finds[0].riddle) return `<ul>${li(false, s.finds[0].riddle)}</ul>`;
  if (s.kind === "ask") return `<ul>${s.asks.map((a) => li(has(p, q.id, `ask-${a.who}`), nameOf(a.who))).join("")}</ul>`; if (s.kind === "night") return `<ul>${li(false, `${NIGHT_ITEMS.find((n) => n.bit === s.item.bit)!.name}. It is marked on the way through the city.`)}</ul>`; return "";
}
/** The empty book: nine people who carry a story, as pencil sketches, and where they are to be found. A face one knows is a photograph. */
function blank(p: Profile, met: (id: string) => boolean | undefined): string {
  const one = (q: Quest, i: number) => { const f = FOLK.find((x) => x.id === q.who)!, known = !!met(q.who); return `<figure class="jr-ask${known ? " met" : ""}" style="--t:${[-2, 1.4, -0.8, 1.8, -1.6, 0.8, -1.2, 2, -0.6][i % 9]}deg"><i><img class="px" src="${face(q.who)}" alt=""/></i><figcaption><b>${known ? esc(f.name) : "Somebody"}</b><small>${esc(REGIONS[f.region].name)}</small></figcaption></figure>`; };
  return `<div class="jr-none"><b>Nothing written yet.</b><p>The first page is always the hardest. These people have something on their mind. Say good evening, twice.</p><div class="jr-asks">${QUESTS.filter((q) => stateOf(p, q.id) === "new").map(one).join("")}</div></div>`;
}
function page(p: Profile, q: Quest): string {
  const st = stateOf(p, q.id), over = st === "done", way = pathOf(p, q.id), now = stepOf(p, q.id), at = now ? way.indexOf(now) : way.length, n = countOf(p, q.id), end = typeof q.end === "string" ? q.end : q.end[pickOf(p, q.id) ?? ""] ?? "", pin = p.quests?.pin === q.id;
  return `<div class="jr-head" style="--c:${q.color}"><div class="jr-photo"><img class="px" src="${face(q.who)}" alt=""/></div><div><small>${esc(nameOf(q.who))} · ${esc(roleOf(q.who))}</small><h2>${esc(q.title)}</h2>${over ? `<span class="jr-seal">TOLD TO THE END</span>` : `<span class="jr-part">Part ${at + 1} of ${way.length}</span>`}</div>${over ? `<img class="px jr-panel" src="${panelPicture(q.id)}" alt=""/>` : ""}</div>
    <ol class="jr-steps">${way.slice(0, at).map((s) => `<li>${esc(s.done)}</li>`).join("")}</ol>${now ? `<div class="jr-now" style="--c:${q.color}"><b>${esc(now.line)}</b>${n ? `<em>${n[0]} of ${n[1]}</em>` : ""}${wants(p, q, now)}</div><div class="jr-do"><button class="btn${pin ? " on" : ""}" data-pin="${q.id}">${pin ? "On your mind" : "Keep in mind"}</button><button class="btn" data-map>Show on the map</button></div>` : `<div class="jr-end"><p>${esc(end)}</p><small>${esc(q.gift)}</small></div>`}`;
}
/** The story of the game, always the first page: what was told, what is different since, and where it goes on. */
function tollPage(p: Profile): string {
  const n = toldOf(p), hung = hungOf(p), due = dueChapter(p, hung), last = CHAPTERS[n - 1], next = CHAPTERS[n], words = TOLLS.filter((t) => t.keeper && hung.includes(t.n) && LAST[t.keeper]);
  const now = due ? `<b>${esc(due.call)}</b>` : next ? `<b>${esc(last?.next ?? "Beat a Tollkeeper, bring the stroke home and hang it back into the bell, at the head of the Hall.")}</b>${next.stroke ? "" : `<em>${hung.filter((i) => i < 12).length} of ${next.need} strokes</em>`}` : `<b>${esc(last.next)}</b>`;
  return `<div class="jr-head" style="--c:${TALE_COLOR}"><div class="jr-photo jr-bell"><img class="px" src="${pic(`bell${hung.join()}`, bellSprite(30, { hung, gold: [] }).img)}" alt=""/></div><div><small>The Bell · ${hung.length} of 13 strokes</small><h2>Thirteen Tolls</h2>${next ? `<span class="jr-part">Chapter ${n + 1} of ${CHAPTERS.length}</span>` : `<span class="jr-seal">TOLD TO THE END</span>`}</div></div>
    <div class="jr-now" style="--c:${TALE_COLOR}">${now}</div>${due ? `<div class="jr-do"><button class="btn" data-tollmap>Show on the map</button></div>` : ""}
    <ol class="jr-steps jr-toll">${CHAPTERS.slice(0, n).map((c) => `<li><b>${esc(c.title)}.</b> ${esc(c.done)}<i>${esc(c.change)}</i></li>`).reverse().join("")}${n ? "" : `<li>The old clock has thirteen strokes. The bell that made them hangs empty, and nobody in Lowbell likes to look up.</li>`}</ol>
    ${words.length ? `<h3 class="jr-h">Their last words</h3><ul class="jr-last">${words.map((t) => `<li><b>${esc(keeperName(t.n))}</b> "${esc(LAST[t.keeper!]!)}"</li>`).join("")}</ul>` : ""}`;
}
export function openJournal(h: JournalHost, at?: QuestId | "toll") {
  const p = h.profile(), on = active(p), done = finished(p), met = (id: string) => p.world?.seen.includes(`met:${id}`); if (at) { sel = at; tab = "stories"; } if (!sel || (sel !== "toll" && sel !== "asks" && stateOf(p, sel) === "new")) sel = (p.quests?.pin as QuestId) ?? "toll";
  const tollRow = `<button class="jr-row jr-first${sel === "toll" ? " on" : ""}" data-q="toll" style="--c:${TALE_COLOR}"><img class="px" src="${pic("bellrow", bellSprite(11, { hung: [], gold: [] }).img)}" alt=""/><span><b>Thirteen Tolls</b><small>${dueChapter(p) ? "Somebody wants a word" : toldOf(p) === CHAPTERS.length ? "Told to the end" : `Chapter ${toldOf(p) + 1} of ${CHAPTERS.length}`}</small></span></button>`, asks = QUESTS.length - on.length - done.length;
  const askRow = asks ? `<button class="jr-row jr-askrow${sel === "asks" ? " on" : ""}" data-q="asks" style="--c:#b09a70"><img class="px" src="${pic("asksign", questSign("!", "#e8a83a"))}" alt=""/><span><b>${on.length + done.length ? "Who else" : "Nothing written yet"}</b><small>${asks} ${asks === 1 ? "person has" : "people have"} a story</small></span></button>` : "";
  const row = (q: Quest) => { const over = stateOf(p, q.id) === "done", n = countOf(p, q.id); return `<button class="jr-row${sel === q.id ? " on" : ""}${over ? " over" : ""}" data-q="${q.id}" style="--c:${q.color}"><img class="px" src="${over ? panelPicture(q.id) : face(q.who)}" alt=""/><span><b>${esc(q.title)}</b><small>${over ? "Told to the end" : esc(nameOf(q.who)) + (n ? ` · ${n[0]}/${n[1]}` : "")}</small></span>${p.quests?.pin === q.id ? `<i title="On your mind"></i>` : ""}</button>`; };
  const left = QUESTS.length - on.length - done.length, ready = QUESTS.filter((q) => stateOf(p, q.id) === "new" && met(q.who)).length;
  let body = "";
  if (tab === "stories") body = `<section class="jr-list">${tollRow}${on.map(row).join("")}${askRow}${done.length ? `<h3>Told to the end</h3>${done.map(row).join("")}` : ""}<p class="jr-hint">${left ? (ready ? `${ready === 1 ? "Somebody" : "Some people"} in Lowbell ${ready === 1 ? "has" : "have"} something on their mind. Look for the mark over their head.` : "Talk to people. Whoever knows you tells you more the second time.") : "Nobody in Lowbell has anything on their mind. For the moment."}</p></section><section class="jr-page">${sel === "toll" ? tollPage(p) : sel === "asks" || !sel ? blank(p, met) : page(p, QUEST[sel])}</section>`;
  else if (tab === "small") { const known = ERRANDS.filter((e) => errand(p, e.id)), small = (e: (typeof ERRANDS)[number]) => pic(`e:${e.id}`, (e.id === "sign" ? signSprite(2) : e.id === "well" ? null : smallArt(e.art))?.img ?? pickupSprite("caps")); body = `<section class="jr-wide"><p class="jr-lead">${errandsDone(p)} of ${ERRANDS.length}. Nobody asked for any of it. The rest still lies about out there.</p>${known.length ? `<div class="jr-grid">${known.map((e) => `<div class="jr-card s${errand(p, e.id)}"><img class="px${e.id === "sign" ? " wide" : ""}" src="${small(e)}" alt=""/><b>${esc(e.title)}</b><small>${errand(p, e.id) === 2 ? esc(e.end) : `With you. It belongs to ${esc(e.to ? nameOf(e.to) : "somebody")}, by the look of it.`}</small></div>`).join("")}</div>` : ""}<div class="jr-shades">${ERRANDS.filter((e) => !errand(p, e.id)).map((e) => `<i><img class="px" src="${small(e)}" alt="?"/></i>`).join("")}</div></section>`;
  } else if (tab === "street") { const j = p.quests?.jobs ?? {}, all = Object.values(j).reduce<number>((a, b) => a + (b ?? 0), 0); body = `<section class="jr-wide"><p class="jr-lead">${all ? `${all} ${all === 1 ? "time" : "times"} somebody up in the city was glad you came by.` : "Up in the city people stand by the road and need a hand for a minute. Whoever says yes has something to write down here."}</p><div class="jr-grid faces">${MISSIONS.map((m) => { const n = j[m.kind] ?? 0; return `<div class="jr-card s${n ? 2 : 0}" style="--c:${m.color}"><img class="px" src="${jobFace(m.kind)}" alt=""/><b>${n ? esc(m.name) : "? ? ?"}</b>${n ? `<em>${esc(m.who)} · ${n}×</em>` : ""}<small>${n ? esc(m.about) : "Not met yet."}</small></div>`; }).join("")}</div></section>`; }
  else { const mine = keepsOf(p), on2 = p.quests?.keep ?? null; body = `<section class="jr-wide"><p class="jr-lead">Something of a story stays with you in town, if you like. It does nothing. It is there.</p><div class="jr-grid">${(Object.keys(KEEPS) as KeepId[]).map((k) => { const ok = mine.includes(k); return `<button class="jr-card s${ok ? 2 : 0}${on2 === k ? " on" : ""}" ${ok ? `data-keep="${k}"` : "disabled"}><img class="px" src="${keepPicture(k)}" alt=""/><b>${ok ? esc(KEEPS[k].name) : "? ? ?"}</b><small>${ok ? esc(KEEPS[k].line) : `From a story of ${esc(met(QUEST[KEEPS[k].from].who) ? nameOf(QUEST[KEEPS[k].from].who) : "somebody you have not met")}.`}</small>${on2 === k ? `<em>With you</em>` : ""}</button>`; }).join("")}</div></section>`; }
  h.overlay(`<div class="journal"><div class="jr-tabs">${TABS.map(([t, n]) => `<button data-tab="${t}" class="${tab === t ? "on" : ""}">${n}</button>`).join("")}</div><div class="jr-book t-${tab}">${body}</div><div class="modal-actions"><button class="btn" id="jr-close">Close</button></div></div>`, "journal");
  const again = (c: "page" | "click" = "page") => { h.sound(c); openJournal(h); }, each = (s: string, f: (b: HTMLButtonElement) => void) => document.querySelectorAll<HTMLButtonElement>(`.journal ${s}`).forEach((b) => (b.onclick = () => f(b)));
  each("[data-tab]", (b) => { tab = b.dataset.tab as Tab; again(); }); each("[data-q]", (b) => { sel = b.dataset.q as typeof sel; again(); }); each("[data-tollmap]", () => { h.close(); h.map(); }); each("[data-pin]", (b) => { const s = bookOf(p); s.pin = s.pin === b.dataset.pin ? null : (b.dataset.pin as QuestId); h.save(); h.changed(); again("click"); }); each("[data-map]", () => { if (sel && sel !== "toll" && sel !== "asks") { bookOf(p).pin = sel; h.save(); h.changed(); } h.close(); h.map(); });
  each("[data-keep]", (b) => { const s = bookOf(p); s.keep = s.keep === b.dataset.keep ? null : (b.dataset.keep as KeepId); h.save(); again("click"); }); each("#jr-close", () => h.close());
}
/** The shoulder keys of a pad and the arrow keys turn to the next tab. */
export function turnJournal(h: JournalHost, d: number) { const i = TABS.findIndex(([t]) => t === tab); tab = TABS[(i + d + TABS.length) % TABS.length][0]; h.sound("page"); openJournal(h); }
const pic = (k: string, c: HTMLCanvasElement) => { let u = kept.get(k); if (!u) kept.set(k, (u = c.toDataURL())); return u; };

// ---------------------------------------------------------------- the line and the slip
let lineShown = "";
/** Under the name of the town: the story one has in mind and its next step. */
export function questLine(p: Profile, h: JournalHost) {
  const el = $1("#hub-quest"); if (!el) return; const id = p.quests?.pin as QuestId | undefined, q = id && stateOf(p, id) === "on" ? QUEST[id] : null, s = q ? stepOf(p, q.id) : null, n = q ? countOf(p, q.id) : null;
  const html = q && s ? `<img class="px" src="${face(q.who)}" alt=""/><span><small>${esc(q.title)}${n ? ` · ${n[0]}/${n[1]}` : ""}</small>${esc(s.line)}</span>` : ""; el.classList.toggle("hidden", !html); goalLine(p, !!html); if (html === lineShown) return; const step = lineShown && html; lineShown = html; el.innerHTML = html; if (q) el.style.setProperty("--c", q.color); if (step) { el.classList.remove("new"); void el.offsetWidth; el.classList.add("new"); } el.onclick = () => openJournal(h, q?.id);
}
const slips: Note[] = []; let until = 0;
export const tellNote = (n: Note) => { if (n.kind === "step") slips.splice(0, slips.length, ...slips.filter((s) => s.kind !== "step" || s.title !== n.title)); slips.push(n); };
export const slipsWaiting = () => slips.length;
/** Every picture. `free`: nothing else wants to be read right now. */
export function noteTick(now: number, free: boolean, h: JournalHost) {
  if (!until && slips[0]?.kind === "word" && document.querySelector("#toasts .toast")) return; // the welcome first, then the word
  const el = $1("#quest-note"); if (!el) return; if (!free) { if (until && now < until) until = now + 400; el.classList.add("wait"); return; } el.classList.remove("wait"); if (now < until + 260) { if (now >= until) el.classList.remove("in"); return; } if (until) { until = 0; el.classList.remove("in"); return; }
  const n = slips.shift(); if (!n) return; const big = n.kind === "new" || n.kind === "done", over = n.over ?? { new: "A NEW STORY", step: "GOES ON", done: "TOLD TO THE END", errand: "SMALL THING, DONE", word: "A WORD FROM THE HALL" }[n.kind]; until = now + { new: 5200, step: 3600, done: 7600, errand: 5200, word: 9500 }[n.kind];
  el.className = `quest-note ${n.kind}${big ? " big" : ""}`; el.style.setProperty("--c", n.color); const q = QUESTS.find((x) => x.title === n.title);
  el.innerHTML = `${n.who ? `<div class="qn-face"><img class="px" src="${face(n.who)}" alt=""/></div>` : ""}<div class="qn-text"><small>${over}</small><b>${esc(n.title)}</b><p>${esc(n.text)}</p>${n.gift || n.caps ? `<em>${n.gift ? esc(n.gift) : ""}${n.caps ? `${n.gift ? " · " : ""}+${n.caps} caps` : ""}</em>` : ""}${n.kind === "new" && !h.touch() ? `<i><kbd data-btn='RB'>${h.key("journal")}</kbd> journal</i>` : ""}</div>${n.kind === "done" && q ? `<img class="px qn-panel" src="${panelPicture(q.id)}" alt=""/>` : ""}`; void el.offsetWidth; el.classList.add("in"); if (n.kind === "done") h.sound("level");
}

// ---------------------------------------------------------------- up in the city
let jobShown = "";
/** The strip under the wave while a job runs: what to do and how long there is for it. */
export function jobLine(run: Run) {
  const el = $1("#job"); if (!el) return; const m = run.missions.cur, on = !!m && !run.arena && run.bossIntro <= 0 && (m.state === "on" || m.t < 2.6 && m.state !== "offer" && m.state !== "off"), D = m ? MISSION[m.kind] : null;
  el.classList.toggle("hidden", !on); if (!on || !m || !D) { jobShown = ""; return; } const task = m.state === "won" ? "Done" : m.state === "lost" ? "Not tonight" : m.kind === "parcel" && m.armed > 0 ? TICKING.task : m.kind === "wire" && m.show < 4 ? "Watch the order" : m.kind === "net" && m.count >= m.hp ? "It is full. Step out and let go" : D.task;
  const html = `<img class="px" src="${jobFace(m.kind)}" alt=""/><span><small>${esc(D.name)}</small>${esc(task)}</span><b></b>`; if (html !== jobShown) { jobShown = html; el.innerHTML = `${html}<i></i>`; el.style.setProperty("--c", D.color); } el.className = `hud-job ${m.state}${m.state === "on" && m.left < 8 && m.kind !== "bet" && m.kind !== "shutter" ? " late" : ""}`;
  el.querySelector("b")!.textContent = m.state === "on" ? String(Math.max(0, Math.ceil(m.kind === "parcel" && m.armed > 0 ? m.armed : m.left))) : ""; (el.querySelector("i") as HTMLElement).style.transform = `scaleX(${m.state === "on" ? Math.max(0, m.left / m.full) : m.state === "won" ? 1 : 0})`;
}
