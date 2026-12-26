// The bell on screen: the panel in the belfry (strokes, keepsakes, ledger), the line before a night, the cards during one
// and the line after it. What is counted and what it opens stands in data/bell; nothing here decides about a run.
import { ENDINGS, KEEP, KEEPS, WORLD_COLOR, WORLD_NAME, bellOf, canWind, closer, dueEnding, giftOf, goldStrokes, hasGift, homeStrokes, keeperName, loose, missing, ownKeeps, packed, pockets, sawEnding, togglePack, tookLine, usable, whereOf, type KeepId, type Keepsake, type Mark } from "../data/bell";
import { MATERIALS, type MatId } from "../data/materials";
import { TOLLS, strokeName } from "../data/lore";
import { LAST } from "../data/tale";
import { SWAPS, SWAP_RATE, mats, swapMats } from "../game/workshop";
import type { Profile } from "../game/loot";
import type { Run } from "../game/run";
import type { StageId } from "../world/map";
import { bellSprite, clapper, keepUrl, medalUrl, swingBell } from "../gfx/bellart";
import { foeFace } from "../gfx/enemies";
import { pickupSprite } from "../gfx/fx";
import { mix } from "../gfx/pixel";
import { pen } from "../gfx/surface";
import { ROMAN } from "../gfx/towerart";
import { showEnding } from "./bellends";
import { metal } from "./decor";
import { $$, $1, esc, type Host } from "./host";
import { burst, keep, raise, refuse, setScale, speck, type Paint } from "./stage";

type Tab = "strokes" | "keeps" | "ledger" | "how";
const ALL = Array.from({ length: 13 }, (_, i) => i + 1), STAGES: StageId[] = ["city", "depths", "tower"], cap = (s: string) => s[0].toUpperCase() + s.slice(1);
let tab: Tab = "strokes", stroke = 1, kept: KeepId = "cellkey", push = 0;
const matUrl = (m: MatId) => pickupSprite(`mat:${m}`).toDataURL();
const faces = new Map<number, string>();
/** The keeper of a stroke; the last two are a shape nobody has a name for. */
function face(n: number, h: Host): string {
  const k = TOLLS[n - 1].keeper; if (n === 13 && homeStrokes(h.profile()).includes(13)) return h.me().toDataURL(); const met = !!k && (n < 12 || homeStrokes(h.profile()).includes(n)), id = met ? n : -n; let u = faces.get(id); if (u) return u;
  if (met) u = foeFace(k).toDataURL(); else { const c = document.createElement("canvas"); c.width = 48; c.height = 48; const x = pen(c); x.fillStyle = "#2a2348"; x.fillRect(14, 10, 20, 22); x.fillRect(8, 30, 32, 18); x.fillRect(14, 6, 5, 6); x.fillRect(29, 6, 5, 6); x.fillStyle = "#ffcf6a"; x.fillRect(19, 19, 3, 3); x.fillRect(27, 19, 3, 3); u = c.toDataURL(); }
  faces.set(id, u); return u;
}

const scene: Paint = (r, at, { tall }) => {
  const W = r.w, H = r.h, sign = at(".stn-sign")!, b = at(".b-bell")!, side = at(".b-side")!, cx = Math.round(b.x + b.w / 2), foot = tall ? b.y + b.h + 8 : H - 10;
  // The loft: night outside, the stone of the belfry around it, beams overhead.
  for (let i = 0; i < 14; i++) r.rect(0, (i * H) / 14, W, H / 14 + 1, mix("#150f3a", "#6a3a78", i / 13)); for (let i = 0; i < 90; i++) r.rect(speck(i, 3) * W, speck(i, 5) * H * 0.7, 1, 1, speck(i, 7) > 0.7 ? "#fff4d0" : "#a89ae0");
  for (let x = 0, i = 0; x < W; i++) { const w = 12 + Math.floor(speck(i, 9) * 14), h = 16 + Math.floor(speck(i, 11) * 34); r.rect(x, H - h - 8, w, h + 8, "#241542"); r.rect(x, H - h - 8, w, 1, "#4a3068"); for (let y = H - h - 2; y < H; y += 6) for (let v = 2; v < w - 2; v += 4) if (speck(x + v, y) > 0.72) r.rect(x + v, y, 2, 2, "#ffc87a"); x += w; }
  const wall = (x: number, w: number) => { r.tex("block", "#6c6890", x, 0, w, H, 0.5); r.shade(x, 0, w, H, 0.12); };
  wall(0, Math.max(0, b.x - 12)); if (!tall) wall(cx + b.w / 2 + 12, W); else wall(b.x + b.w + 12, W); if (tall) r.tex("block", "#5a567a", 0, foot, W, H, 0.45);
  r.rect(b.x - 13, 0, 1, H, "#120c1e"); r.rect(b.x + b.w + 12, 0, 1, H, "#120c1e"); r.beam(0, b.y - 9, tall ? W : b.x + b.w + 40, 9, "#8a5638"); r.rect(cx - 8, b.y - 12, 16, 13, "#120c18"); r.rect(cx - 7, b.y - 11, 14, 11, "#c89038"); r.rect(cx - 7, b.y - 11, 14, 1, "#fff0b0");
  if (!tall) { r.boards(0, foot, W, H - foot, "#6a4230", 10); r.shade(0, foot, W, 3, 0.5); }
  metal(r, sign.x, sign.y, sign.w, sign.h, "#6a4a38"); r.shade(side.x - 4, side.y - 2, side.w + 10, side.h + 8, 0.42); metal(r, side.x - 5, side.y - 5, side.w + 10, side.h + 10, "#3c3a5e"); r.shade(side.x - 2, side.y - 2, side.w + 4, side.h + 4, 0.5);
  r.light("#5a5298", [{ x: cx, y: b.y + b.h * 0.6, r: b.w * 1.25, col: "#ffc070", a: 1 }, { x: side.x + side.w / 2, y: side.y + side.h * 0.4, r: Math.max(170, side.w * 0.7), col: "#ffd8a0", a: 0.55 }, { x: sign.x + sign.w / 2, y: sign.y + 8, r: 110, col: "#ffb060", a: 0.5 }]);
};

/** What its keeper said when the stroke was gone. */
const lastWord = (n: number) => { const k = TOLLS[n - 1].keeper; return (k && LAST[k]) ?? ""; };
function strokeCard(p: Profile, h: Host) {
  const n = stroke, home = homeStrokes(p).includes(n), gold = goldStrokes(p).includes(n), g = giftOf(n), where = whereOf(n);
  return `<section class="b-card" data-dress="paper:${n}"><div class="b-face${home ? "" : " dark"}" data-dress="metal"><img src="${face(n, h)}" alt=""/></div>
    <div class="b-txt"><h3>${ROMAN[n]} <span>${esc(cap(strokeName(n)))}</span>${home ? `<em class="${gold ? "gold" : ""}">${gold ? "GOLD" : "HOME"}</em>` : ""}</h3><b>${esc(n > 11 && !home ? "Nobody has a name for them" : keeperName(n))}</b><p>${esc(tookLine(n, home))}</p>${home && lastWord(n) ? `<p class="b-last">"${esc(lastWord(n))}"</p>` : ""}
    <p class="b-where">${home ? (gold ? "Won twice. It will not be taken again." : canWind(p) ? (n === 12 ? "Climb to floor 12 on a wound night to turn it to gold." : n === 13 ? "Beat yourself on a wound night to turn it to gold." : "Beat its keeper on a wound night to turn it to gold.") : "It hangs where it belongs.") : `Find ${n === 13 ? "yourself" : "them"}: ${where.map((w) => `<i style="--c:${WORLD_COLOR[w.stage]}">${esc(w.text)}</i>`).join(" ")}`}</p></div></section>
    <section class="b-gift${home ? " on" : ""}" data-dress="blue:${n}"><img src="${medalUrl(n, gold ? "gold" : home ? "home" : "gone")}" alt=""/><div><small>${home ? "It opened" : "It will open"}</small><h3>${esc(g.name)}</h3><p>${esc(g.text)}</p></div>${home && (n === 12 || n === 13) ? `<button class="btn" data-again="${n}">See it again</button>` : ""}</section>
    <div class="b-all">${ALL.map((i) => { const on = homeStrokes(p).includes(i); return `<span class="${on ? "on" : ""}${i === n ? " at" : ""}"><b>${ROMAN[i]}</b>${esc(giftOf(i).name)}</span>`; }).join("")}</div>`;
}
const keepState = (p: Profile, k: Keepsake) => { const own = ownKeeps(p).includes(k); return { own, can: usable(p, k), in: packed(p, k.to).includes(k.id) }; };
function keepsPage(p: Profile) {
  const k = KEEP[kept], s = keepState(p, k), n = pockets(p);
  return `<div class="b-rows">${STAGES.map((to) => `<div class="b-row" style="--c:${WORLD_COLOR[to]}"><small><b>${WORLD_NAME[to]}</b>${packed(p, to).length} / ${n} pocket${n > 1 ? "s" : ""}</small>${KEEPS.filter((q) => q.to === to).map((q) => { const t = keepState(p, q); return `<button class="b-keep${q.id === kept ? " at" : ""}${t.in ? " in" : ""}" data-keep="${q.id}" aria-pressed="${q.id === kept}" title="${esc(t.own ? q.name : "Not found yet")}" aria-label="${esc(t.own ? `${q.name}${t.in ? ", packed" : ""}` : "Not found yet")}"><img src="${keepUrl(q.id, !t.own)}" alt=""/></button>`; }).join("")}</div>`).join("")}</div>
    <section class="b-card keep" data-dress="paper:${k.bit + 20}"><img class="b-pic" src="${keepUrl(k.id, !s.own)}" alt=""/><div class="b-txt"><h3>${s.own ? esc(k.name) : "Still out there"}</h3><b><i style="--c:${WORLD_COLOR[k.from]}">${WORLD_NAME[k.from]}</i> → <i style="--c:${WORLD_COLOR[k.to]}">${WORLD_NAME[k.to]}</i></b><p>${esc(s.own ? k.line : k.find)}</p><p class="b-where">${esc(k.does)}</p></div>
    ${s.can ? `<button class="btn${s.in ? "" : " primary"}" data-pack="${k.id}">${s.in ? "Leave it here" : "Take it along"}</button>` : s.own ? `<small class="b-need">${esc(k.need ?? "")}</small>` : ""}</section>`;
}
const ledger = (p: Profile) => `<p class="b-lead">Two of one world for one of another. The Landlord called it a favour.</p><div class="b-swaps">${SWAPS.flatMap((a) => SWAPS.filter((b) => b !== a).map((b) => `<button class="btn b-swap" data-swap="${a}.${b}"${mats(p)[a] < SWAP_RATE ? ` aria-disabled="true"` : ""}><span><img src="${matUrl(a)}" alt="${MATERIALS[a].name}"/>${SWAP_RATE}</span><s>→</s><span><img src="${matUrl(b)}" alt="${MATERIALS[b].name}"/>1</span></button>`)).join("")}</div><p class="b-have">${SWAPS.map((m) => `<span><img src="${matUrl(m)}" alt=""/><b>${mats(p)[m]}</b><em>${MATERIALS[m].name}. ${MATERIALS[m].blurb}</em></span>`).join("")}</p>`;
const HOW: [string, string, string][] = [
  [medalUrl(1, "home"), "Thirteen strokes", "Every Tollkeeper has one. Beat them anywhere, up top, in the Depths or in the Tower, and it hangs here for good, even if you never make it home that night."],
  [medalUrl(7, "gone"), "Each opens something", "A pocket, a drawing for Kiln, a way to do things. Doors, not numbers."],
  [keepUrl("cellkey"), "Keepsakes", "Something found in one world opens something in another. Pack them here or on your way out."],
  [medalUrl(13, "gold"), "Wound nights", "The twelfth stroke brings the winding key. A wound night is harder and pays better, and a keeper beaten in one turns their stroke to gold."],
];

export function openBell(h: Host, to?: Tab) {
  const p = h.load(), home = homeStrokes(p), first = !$1(".stn-bell"), waiting = loose(p); if (to) tab = to; if (tab === "ledger" && !hasGift(p, "swap")) tab = "strokes";
  if (first && !to) { tab = "strokes"; stroke = waiting[0] ?? ALL.find((n) => !home.includes(n)) ?? 13; const own = ownKeeps(p); if (own.length && !own.some((k) => k.id === kept)) kept = own[0].id; }
  const tabs: [Tab, string][] = [["strokes", "Strokes"], ["keeps", "Keepsakes"], ...(hasGift(p, "swap") ? [["ledger", "Ledger"] as [Tab, string]] : []), ["how", "How it works"]], gold = goldStrokes(p), s = setScale(), R = s.tall ? 48 : s.low ? 46 : 62, look = () => ({ hung: homeStrokes(p).filter((n) => !loose(p).includes(n)), gold: goldStrokes(p) }), size = bellSprite(R, look());
  h.overlay(`<div class="stn stn-bell"><header class="stn-sign" data-set><h2>The Bell</h2><small>${home.length === 13 ? (gold.length === 13 ? "Thirteen strokes, all of them gold" : `All thirteen are home · ${gold.length} gold`) : `${home.length} of 13 strokes are home`}</small></header>
    <canvas class="b-bell" data-set width="${size.w + 24}" height="${size.h + 13}" style="--w:${size.w + 24};--h:${size.h + 13}" aria-hidden="true"></canvas>
    <div class="b-medals" role="group" aria-label="The thirteen strokes">${ALL.map((n) => `<button class="b-medal${n === stroke && tab === "strokes" ? " at" : ""}" data-stroke="${n}" aria-pressed="${n === stroke}" aria-label="${esc(`${strokeName(n)}, ${gold.includes(n) ? "gold" : home.includes(n) ? "home" : "missing"}`)}"><img src="${medalUrl(n, gold.includes(n) ? "gold" : home.includes(n) && !waiting.includes(n) ? "home" : "gone")}" alt=""/></button>`).join("")}</div>
    <div class="b-tabs" role="tablist">${tabs.map(([t, w]) => `<button class="btn${t === tab ? " primary" : ""}" role="tab" aria-selected="${t === tab}" data-tab="${t}">${w}</button>`).join("")}</div>
    <div class="b-side t-${tab}" data-set data-scroll="side">${tab === "strokes" ? strokeCard(p, h) : tab === "keeps" ? keepsPage(p) : tab === "ledger" ? ledger(p) : `<div class="b-how">${HOW.map(([i, a, b]) => `<section><img src="${i}" alt=""/><div><b>${a}</b><p>${b}</p></div></section>`).join("")}</div>`}</div>
    <footer class="stn-foot">${canWind(p) ? `<button class="btn b-wind${bellOf(p).wind ? " on" : ""}" id="b-wind" aria-pressed="${!!bellOf(p).wind}">${bellOf(p).wind ? "Tonight is wound up" : "Wind the night up"}</button>` : ""}${home.length === 13 ? `<button class="btn" data-again="all">Let it ring</button>` : ""}<button class="btn" id="b-close">Leave</button></footer></div>`, "stash");
  raise("bell", scene); swinging(look, R); if (first) push = 3.4;
  const again = (t?: Tab) => keep(() => openBell(h, t ?? tab));
  for (const b of $$("[data-tab]")) b.onclick = () => { h.sound("page"); again(b.dataset.tab as Tab); };
  for (const b of $$("[data-stroke]")) b.onclick = () => { stroke = Number(b.dataset.stroke); push += homeStrokes(p).includes(stroke) ? 2.6 : 0; h.sound(homeStrokes(p).includes(stroke) ? `note:${(stroke - 1) % 7}` : "thunk"); again("strokes"); };
  for (const b of $$("[data-keep]")) b.onclick = () => { kept = b.dataset.keep as KeepId; h.sound("tock"); again("keeps"); };
  for (const b of $$("[data-pack]")) b.onclick = () => { const id = b.dataset.pack as KeepId, on = togglePack(p, id); h.save(); h.sound(on ? "clink" : "tock"); again("keeps"); };
  for (const b of $$("[data-swap]")) b.onclick = () => { const [a, c] = b.dataset.swap!.split(".") as MatId[]; if (!swapMats(p, a, c)) { h.sound("thunk"); refuse(b); return; } h.save(); h.sound("coin"); again("ledger"); burst($1(`[data-swap="${a}.${c}"]`), "coin", 10); };
  for (const b of $$("[data-again]")) b.onclick = () => showEnding(h, ENDINGS[b.dataset.again!], () => openBell(h, "strokes"));
  const w = $1("#b-wind"); if (w) w.onclick = () => { const b = bellOf(p); b.wind = !b.wind; h.save(); h.sound(b.wind ? "tick" : "tock"); if (b.wind) setTimeout(() => h.sound("tock"), 160); h.toast(b.wind ? "TONIGHT IS WOUND UP" : "AN ORDINARY NIGHT"); again(); };
  $1("#b-close")!.onclick = h.close;
  if (first && waiting.length) hang(h, waiting);
}
/** The strokes that came home go back into the bell one after the other, each with its own sound. */
function hang(h: Host, list: number[]) {
  const n = list[0], wait = list.length > 5 ? 330 : 620;
  setTimeout(() => {
    const p = h.profile(); if (!$1(".stn-bell")) return; const b = bellOf(p); b.hung = [...(b.hung ?? []), n]; h.save(); push += 4.2; stroke = n; h.sound("gong"); setTimeout(() => h.sound(`note:${(n - 1) % 7}`), 120);
    if (tab === "strokes") keep(() => openBell(h, "strokes")); else { const i = $1<HTMLImageElement>(`[data-stroke="${n}"] img`); if (i) i.src = medalUrl(n, "home"); } burst($1(`[data-stroke="${n}"]`), "spark", 26);
    if (list.length > 1) { hang(h, list.slice(1)); return; }
    h.toast(`IT OPENED: ${giftOf(n).name.toUpperCase()}`, true); setTimeout(() => { if ($1(".stn-bell")) endings(h); }, 1500);
  }, wait);
}
/** Swings a little by itself, and a lot when a stroke goes in. */
function swinging(look: () => { hung: number[]; gold: number[] }, R: number) {
  const cv = $1<HTMLCanvasElement>(".b-bell")!, c = pen(cv); c.imageSmoothingEnabled = false; let s = 0, v = 0, last = performance.now(), shown = NaN, key = "", tolled = 0;
  const frame = (now: number) => {
    if (!cv.isConnected) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; v += push; if (push) tolled = 1; push = 0; v += (-s * 16 - v * 0.7) * dt; s = Math.max(-1, Math.min(1, s + v * dt)); tolled = Math.max(0, tolled - dt * 0.7);
    const l = look(), b = bellSprite(R, l), x = s + Math.sin(now / 1500) * 0.05, q = Math.round(x * 40) + tolled, k = `${l.hung.length}.${l.gold.length}`;
    if (q !== shown || k !== key) { shown = q; key = k; c.clearRect(0, 0, cv.width, cv.height); clapper(c, 12 + (b.w >> 1) - Math.round(x * 11), b.h + 3, 8); swingBell(c, b.img, 12, 0, x, 12); if (tolled > 0) { c.globalCompositeOperation = "source-atop"; c.globalAlpha = tolled * 0.3; c.fillStyle = "#fff0b0"; c.fillRect(0, 0, cv.width, cv.height); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; } }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
/** An ending that has been earned and not been seen yet. True when one is on screen now. */
export function endings(h: Host): boolean {
  const e = dueEnding(h.profile()); if (!e) return false; sawEnding(h.profile(), e.id); h.save(); // seen is seen, even if somebody presses it away
  showEnding(h, e, () => { if (!endings(h)) { if (homeStrokes(h.profile()).length === 13 || loose(h.profile()).length) openBell(h, "strokes"); else h.close(); } }); return true;
}

// ---------------------------------------------------------------- on the way out: what this world still has for you, and what goes along
export function prepBell(h: Host, stage: StageId) {
  const text = document.getElementById("prep-text"); if (!text) return; let el = document.getElementById("prep-bell"); if (!el) { el = document.createElement("div"); el.id = "prep-bell"; text.after(el); }
  const p = h.profile(), miss = missing(p, stage), can = KEEPS.filter((k) => k.to === stage && ownKeeps(p).includes(k)), n = pockets(p), inn = packed(p, stage), wound = !!bellOf(p).wind;
  let pack = document.getElementById("prep-pack"); if (!pack) { pack = document.createElement("div"); pack.id = "prep-pack"; (text.parentElement?.querySelector(".heat") ?? el).after(pack); }
  el.innerHTML = miss.length ? `<small>STILL HERE</small>${miss.map((m) => { const [w, id] = m.icon.split(":"); return `<span><img src="${w === "keep" ? keepUrl(id as KeepId, true) : medalUrl(Number(id), "gone")}" alt=""/>${esc(m.text)}</span>`; }).join("")}` : `<small>THE BELL</small><span><img src="${medalUrl(13, "gold")}" alt=""/>All of it is home. You go for the night itself.</span>`;
  pack.innerHTML = `${can.length ? `<div class="pb-pack"><small>POCKET${n > 1 ? "S" : ""} ${inn.length}/${n}</small>${can.map((k) => { const ok = usable(p, k), on = inn.includes(k.id); return `<button type="button" class="pb-keep${on ? " on" : ""}${ok ? "" : " no-way"}" data-prep-keep="${k.id}" aria-pressed="${on}" title="${esc(`${k.name}. ${ok ? k.does : k.need ?? ""}`)}"><img src="${keepUrl(k.id)}" alt=""/><span>${esc(k.name)}</span></button>`; }).join("")}</div>` : ""}
    ${canWind(p) ? `<button type="button" class="pb-wind${wound ? " on" : ""}" aria-pressed="${wound}"><b>${wound ? "Tonight is wound up" : "Wind the night up"}</b><small>Tougher keepers. Each pays in pearls, cogs and neon${wound ? ", and in gold for the bell" : ""}.</small></button>` : ""}<p class="pb-say" aria-live="polite"></p>`;
  const say = (t: string) => { const q = pack!.querySelector(".pb-say"); if (q) q.textContent = t; };
  for (const b of Array.from(pack.querySelectorAll<HTMLElement>("[data-prep-keep]"))) b.onclick = () => { const p = h.profile(), k = KEEP[b.dataset.prepKeep as KeepId]; if (!usable(p, k)) { h.sound("thunk"); say(k.need ?? ""); return; } const on = togglePack(p, k.id); h.save(); h.sound(on ? "clink" : "tock"); prepBell(h, stage); pack!.querySelector<HTMLElement>(`[data-prep-keep="${k.id}"]`)?.focus({ preventScroll: true }); say(on ? k.does : `${k.name} stays here.`); };
  const w = pack.querySelector<HTMLElement>(".pb-wind"); if (w) w.onclick = () => { bellOf(h.profile()).wind = !wound; h.save(); h.sound("tock"); prepBell(h, stage); pack!.querySelector<HTMLElement>(".pb-wind")?.focus({ preventScroll: true }); };
}

// ---------------------------------------------------------------- during a night: a small card with a picture
let cardTimer = 0, cardAt = 0; const cards: { pic: string; over: string; name: string; line: string; color: string }[] = [];
function card(c: (typeof cards)[number]) { cards.push(c); if (cards.length === 1) next(); else if (cards.length === 2) { clearTimeout(cardTimer); cardTimer = window.setTimeout(drop, Math.max(0, cardAt + 2600 - performance.now())); } }
function drop() { document.getElementById("keep-card")?.classList.remove("play"); cards.shift(); next(); }
function next() {
  const c = cards[0]; if (!c) return; let el = document.getElementById("keep-card"); if (!el) { el = document.createElement("div"); el.id = "keep-card"; el.setAttribute("role", "status"); (document.getElementById("place")?.parentElement ?? document.body).append(el); }
  el.style.setProperty("--c", c.color); el.innerHTML = `<img src="${c.pic}" alt=""/><div><small>${esc(c.over)}</small><b>${esc(c.name)}</b><em>${esc(c.line)}</em></div>`; el.classList.remove("play"); void el.offsetWidth; el.classList.add("play");
  clearTimeout(cardTimer); cardAt = performance.now(); cardTimer = window.setTimeout(drop, cards.length > 1 ? 2600 : 5200);
}
export function clearCards() { cards.length = 0; clearTimeout(cardTimer); document.getElementById("keep-card")?.classList.remove("play"); }
/** Something carried over from another world has just done its work. */
export function crossCard(id: string) {
  document.getElementById("place")?.classList.remove("play"); // one card at a time in the middle of the screen
  if (id === "wound") { card({ pic: medalUrl(12, "gold"), over: "A WOUND NIGHT", name: "The keeper slept badly", line: "Harder to beat. Pays in pearls, cogs and neon.", color: "#ffcf6a" }); return; }
  const k = KEEP[id as KeepId]; if (k) card({ pic: keepUrl(k.id), over: `${k.name.toUpperCase()} · FROM ${k.from === "city" ? "UP TOP" : WORLD_NAME[k.from].toUpperCase()}`, name: k.event, line: k.eventLine, color: k.color });
}
let watched: { run: Run; told: Set<KeepId>; at: number } | null = null;
/** Looks at the run now and then: a keepsake found for the first time says what it is. Changes nothing in the run. */
export function bellWatch(run: Run, p: Profile) {
  if (watched?.run !== run) { clearCards(); watched = { run, told: new Set(ownKeeps(p).map((k) => k.id)), at: 0 }; } if (run.time < watched.at) return; watched.at = run.time + 0.5;
  for (const k of KEEPS) if (!watched.told.has(k.id) && k.now(run)) { watched.told.add(k.id); card({ pic: keepUrl(k.id), over: `KEEPSAKE FOUND · FOR ${k.to === "city" ? "UP TOP" : WORLD_NAME[k.to].toUpperCase()}`, name: k.name, line: k.line, color: k.color }); }
}

// ---------------------------------------------------------------- after it
export function endBell(was: Mark | null, p: Profile): string {
  if (!was) return ""; const c = closer(was, p), it = [...c.strokes.map((n) => `<span class="eb"><img src="${medalUrl(n, "home")}" alt=""/><b>The ${esc(strokeName(n))}</b><small>${esc(giftOf(n).name)}</small></span>`), ...c.gold.map((n) => `<span class="eb"><img src="${medalUrl(n, "gold")}" alt=""/><b>Gold: the ${esc(strokeName(n))}</b><small>Won a second time</small></span>`), ...c.keeps.map((k) => `<span class="eb"><img src="${keepUrl(k)}" alt=""/><b>${esc(KEEP[k].name)}</b><small>For ${KEEP[k].to === "city" ? "up top" : WORLD_NAME[KEEP[k].to].toLowerCase()}</small></span>`)];
  return `<div class="end-bell"><p>${it.length ? "BROUGHT CLOSER" : "THE BELL"} · ${c.home} / 13 STROKES HOME</p>${it.length ? `<div>${it.join("")}</div>` : ""}</div>`;
}
