// Kiln's workshop: the tools on the pegboard are the tabs, the piece lies on the anvil, the blueprint says what changes.
import { NAMED_NPCS } from "../data/npcs";
import { MATERIALS, MAT_IDS, noMats, type MatId, type Mats } from "../data/materials";
import { ELEMENT_NAME, RARITIES, RARITY_COLOR, SLOTS, STAT_LABEL, type Rarity, type Slot } from "../data/content";
import { TOLL_COST, craftToll, fitWorks, takeWorks, worksCost } from "../game/workshop";
import { hasGift, homeStrokes } from "../data/bell";
import { HOUR, TOLLWORK, WORKS, WORKS_IDS, type WorksId } from "../data/works";
import { medalUrl, worksUrl } from "../gfx/bellart";
import { MAX_UPGRADE, RECIPES, affordable, craftItem, mats, reforgeCost, reforgeItem, salvageItem, salvageYield, upgradeCost, upgradeItem, type Cost } from "../game/workshop";
import { equippedItems, formatStat, wornPower, type Profile } from "../game/loot";
import type { Item } from "../game/types";
import { pickupSprite } from "../gfx/fx";
import { mix, Pix } from "../gfx/pixel";
import { bulb, INK, metal, wood } from "./decor";
import { $$, $1, esc, type Host } from "./host";
import { compare, formatDiff, gearImg, isLocked, meta, statLines, title } from "./item";
import { itemPicture, slotShape } from "./itemart";
import { burst, keep, raise, refuse, sew, speck, type Paint } from "./stage";

export type Tool = "upgrade" | "craft" | "reforge" | "works" | "salvage";
const TOOLS: [Tool, string][] = [["upgrade", "Upgrade"], ["craft", "Craft"], ["reforge", "Reforge"], ["works", "Works"], ["salvage", "Salvage"]];
const SAY: Record<Tool, string[]> = {
  upgrade: ["Hear that ring? That's better.", "Still warm. Don't lick it.", "One more hit and it starts humming."], craft: ["Made by claw. No two alike.", "Fresh off the anvil. Mind the edges."],
  reforge: ["Same bones, new soul.", "The pearl decides. I only hold the tongs."], works: ["It ticks. That is how you know it likes you.", "Three worlds in one jacket. Do not sit on it."], salvage: ["Back to scrap. No hard feelings.", "Everything was something else once."],
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];
let line = "", chosen = "", craftSlot: Slot = "jacket", armed = "", was: { id: string; it: Item } | null = null, made: Item | null = null;
let tollWorks: WorksId = "clock", hold = false; // what goes into the next Tollwork; whether a reforge keeps the element

// ---------------------------------------------------------------- small pictures
const tools = new Map<Tool, string>();
function toolArt(t: Tool): string {
  const hit = tools.get(t); if (hit) return hit; const p = new Pix(32, 32), W = "#a8683a", WL = "#d8985a", WD = "#6a3a22", S = "#b8c2dc", SL = "#f0f6ff", SD = "#66708e";
  if (t === "upgrade") { p.rect(14, 11, 4, 20, W); p.vline(14, 11, 20, WL); p.vline(17, 11, 20, WD); p.rect(13, 25, 6, 6, "#c8402e"); p.vline(13, 25, 6, "#ff7a5a"); p.rect(6, 3, 18, 9, S); p.rect(6, 3, 18, 2, SL); p.rect(6, 10, 18, 2, SD); p.rect(24, 5, 3, 5, SD); p.rect(4, 2, 4, 11, S); p.vline(4, 2, 11, SL); p.vline(7, 2, 11, SD); }
  else if (t === "craft") { p.line(7, 28, 22, 10, S, 4); p.line(6, 27, 20, 9, SL); p.disc(23, 8, 6, S); p.disc(22, 7, 4, SL); p.disc(23, 8, 3, SD); p.poly([[22, 8], [24, 0], [31, 4], [27, 9]], "#000000"); p.disc(7, 27, 4, S); p.disc(7, 27, 1.6, SD); p.line(9, 5, 24, 26, "#5a6280", 2); p.line(20, 20, 27, 29, "#ffb03a", 5); p.line(19, 20, 25, 28, "#ffe07a"); p.rect(6, 2, 4, 3, SL); }
  else if (t === "works") return worksUrl("hour");
  else if (t === "reforge") { p.rect(12, 14, 9, 17, "#3a8a9a"); p.vline(12, 14, 17, "#7ae0e0"); p.vline(13, 14, 17, "#5ab8c0"); p.vline(20, 14, 17, "#1e5060"); p.rect(12, 20, 9, 4, "#f0e8d0"); p.rect(14, 10, 5, 4, SD); p.rect(14, 7, 12, 4, S); p.hline(14, 7, 12, SL); p.poly([[26, 3], [31, 9], [26, 14]], "#5ac8ff"); p.poly([[26, 6], [29, 9], [26, 12]], "#ffffff"); p.rect(10, 9, 4, 3, "#ffb03a"); }
  else { p.poly([[2, 8], [23, 8], [23, 14], [2, 11]], S); p.hline(2, 8, 21, SL); for (let x = 3; x < 23; x += 3) { p.set(x, 12 + Math.round(x / 9), SD); p.set(x + 1, 13 + Math.round(x / 9), SD); } p.rect(21, 5, 9, 17, "#c8402e"); p.rect(24, 9, 3, 8, "#000000"); p.vline(21, 5, 17, "#ff7a5a"); p.hline(21, 5, 9, "#ff9a7a"); p.vline(29, 5, 17, "#7a1c1a"); p.poly([[4, 20], [12, 18], [15, 25], [7, 29]], SD); p.line(5, 21, 12, 19, SL); p.rect(16, 27, 7, 3, S); }
  const black = 0xff000000; for (let i = 0; i < p.data.length; i++) if (p.data[i] === black) p.data[i] = 0;
  p.outline(INK); const u = p.canvas().toDataURL(); tools.set(t, u); return u;
}
const matUrl = new Map<string, string>(), matIcon = (m: string) => { let u = matUrl.get(m); if (!u) matUrl.set(m, (u = pickupSprite(m === "caps" ? "caps" : `mat:${m}`).toDataURL())); return u; };
const chip = (m: MatId | "caps", n: number, have?: number) => `<span class="mt${have !== undefined && have < n ? " short" : ""}" title="${m === "caps" ? "Caps" : MATERIALS[m].name}"><img src="${matIcon(m)}" alt="${m === "caps" ? "Caps" : MATERIALS[m].name}"/>${n}${have !== undefined && have < n ? `<em>· ${n - have} short</em>` : ""}</span>`;
const costHtml = (c: Cost, p: Profile) => `<div class="w-cost">${MAT_IDS.filter((m) => c.mats[m]).map((m) => chip(m, c.mats[m]!, mats(p)[m])).join("")}${chip("caps", c.caps, p.caps)}</div>`;
const yieldHtml = (y: Mats) => `<span class="w-cost">${MAT_IDS.filter((m) => y[m]).map((m) => chip(m, y[m])).join("")}</span>`;
const missing = (c: Cost, p: Profile) => [...MAT_IDS.filter((m) => mats(p)[m] < (c.mats[m] ?? 0)).map((m) => MATERIALS[m].name), ...(p.caps < c.caps ? ["caps"] : [])];

/** The same piece one upgrade on, worked out by the workshop's own rules on a copy. */
function next(it: Item): Item { const copy = structuredClone(it); upgradeItem({ stash: [copy], equipped: {}, caps: 1e9, materials: { scrap: 1e9, wire: 1e9, neon: 1e9, core: 1e9, pearl: 1e9 } } as unknown as Profile, copy.id); return copy; }

sew("blue", (r, seed) => {
  r.rect(0, 1, r.w, r.h - 2, INK); r.rect(1, 0, r.w - 2, r.h, INK); r.rect(1, 1, r.w - 2, r.h - 2, "#1f3f86"); for (let x = 7; x < r.w - 1; x += 8) r.rect(x, 1, 1, r.h - 2, "#27498f"); for (let y = 7; y < r.h - 1; y += 8) r.rect(1, y, r.w - 2, 1, "#27498f");
  r.rect(3, 3, r.w - 6, 1, "#8fb4f0"); r.rect(3, r.h - 4, r.w - 6, 1, "#8fb4f0"); r.rect(3, 3, 1, r.h - 6, "#8fb4f0"); r.rect(r.w - 4, 3, 1, r.h - 6, "#8fb4f0"); r.rect(1, r.h - 2, r.w - 2, 1, "#132a5e"); r.rect(1, 1, r.w - 2, 1, "#4a72c0");
  for (const [x, y] of [[0, 0], [r.w - 11, 0]]) { r.rect(x, y, 11, 5, "#e8d8a0"); r.rect(x, y, 11, 1, "#fff6d0"); r.rect(x + 2 + (seed % 3), y + 2, 6, 1, "#c8b070"); }
});
sew("tool", (r, seed, on) => { r.shade(1, 2, r.w - 2, r.h - 2, on ? 0 : 0.18); if (on) { r.rect(0, 2, r.w, r.h - 4, "#ffd25c"); r.rect(2, 0, r.w - 4, r.h, "#ffd25c"); r.rect(1, 2, r.w - 2, r.h - 4, "#3a2a22"); r.rect(2, 1, r.w - 4, r.h - 2, "#3a2a22"); r.rect(2, 1, r.w - 4, 1, "#7a5a3a"); } const x = 18; r.rect(x - 3, 1, 7, 2, "#66708e"); r.rect(x - 1, 2, 3, 3, "#b8c2dc"); r.rect(x, 4 + (seed & 1), 1, 1, INK); });
sew("jar", (r, seed, arg) => {
  const [m, n] = arg.split("."), w = r.w, h = r.h, have = +n, x0 = Math.floor((w - 22) / 2); r.shade(x0 + 2, h - 1, 20, 1, 0.5);
  if (m === "caps") { r.rect(x0, 5, 22, h - 6, INK); r.rect(x0 + 1, 6, 20, h - 8, "#b83a3a"); r.rect(x0 + 1, 6, 2, h - 8, "#f07a6a"); r.rect(x0 + 18, 6, 3, h - 8, "#7a1e2a"); r.rect(x0 + 1, 11, 20, 6, "#f0e0b8"); r.rect(x0 + 5, 13, 12, 2, "#8a4a2a"); r.rect(x0 - 1, 3, 24, 4, INK); r.rect(x0, 4, 22, 2, "#d8d8e8"); if (have) for (let i = 0; i < 5; i++) r.sprite(pickupSprite("caps"), x0 + 1 + i * 3, -2 + ((i * 3) % 3)); return; }
  r.rect(x0 + 1, 5, 20, h - 6, INK); r.rect(x0, 8, 22, h - 11, INK); r.rect(x0 + 1, 8, 20, h - 11, "#3a5a78"); r.rect(x0 + 2, 6, 18, h - 8, "#3a5a78"); const s = pickupSprite(`mat:${m}`), k = have ? Math.min(7, 1 + Math.floor(Math.log2(have + 1))) : 0;
  r.c.save(); r.c.beginPath(); r.c.rect(x0 + 2, 6, 18, h - 9); r.c.clip(); for (let i = 0; i < k; i++) r.sprite(s, x0 + 1 + Math.round(speck(i, seed) * (20 - s.width)), h - 3 - s.height - Math.floor(i / 2) * 5); r.c.restore();
  r.rect(x0 + 2, 8, 2, h - 14, "#c8ecff"); r.rect(x0 + 5, 9, 1, 5, "#8ac0e0"); r.rect(x0 + 18, 10, 1, h - 16, "#6a9ac0"); r.rect(x0 + 1, 2, 20, 4, INK); r.rect(x0 + 2, 3, 18, 2, "#c8a050"); r.rect(x0 + 2, 3, 18, 1, "#ffe09a");
});
sew("tile", (r, _s, arg) => { const [rar, on] = arg.split("."), c = RARITY_COLOR[rar as Rarity] ?? "#6a6a8a"; r.rect(0, 1, r.w, r.h - 2, INK); r.rect(1, 0, r.w - 2, r.h, INK); r.rect(1, 1, r.w - 2, r.h - 2, mix(c, "#15132a", on ? 0.55 : 0.78)); r.rect(1, 1, r.w - 2, 1, mix(c, "#15132a", 0.45)); r.rect(1, r.h - 3, r.w - 2, 2, mix(c, "#15132a", on ? 0 : 0.35)); if (on) { r.rect(1, 1, 1, r.h - 2, "#ffe9a8"); r.rect(r.w - 2, 1, 1, r.h - 2, "#ffe9a8"); r.rect(1, 1, r.w - 2, 1, "#ffe9a8"); r.rect(1, r.h - 2, r.w - 2, 1, "#ffe9a8"); } });

const scene: Paint = (r, at, { tall }) => {
  const W = r.w, H = r.h, sign = at(".stn-sign")!, who = at(".stn-who")!, peg = at(".w-tools")!, body = at(".w-body")!, anvil = at(".anvil"), jars = at(".jars")!;
  r.tex("block", "#525c7c", 0, 0, W, H, 0.5); r.shade(0, 0, W, H, 0.16);
  if (!tall) {
    // The forge behind Kiln: brick, an arch, and the fire in it.
    const fx = who.x - 2, fw = who.w + 6, top = who.y + who.h, fy = who.y - 8; r.tex("brick", "#8a4a44", fx, fy, fw, top - fy, 0.55); r.beam(fx - 1, fy - 4, fw + 2, 5, "#6a4a52"); r.post(fx + fw - 2, fy, 3, top - fy, "#5a3440"); r.tex("brick", "#7a4040", fx + fw / 2 - 16, 0, 32, fy - 4, 0.5); r.shade(fx + fw / 2 + 12, 0, 4, fy - 4, 0.35);
    const cx = fx + fw / 2, cy = top - 28; for (let y = -44; y <= 28; y++) { const w = y < 0 ? Math.round(Math.sqrt(1 - (y / 44) ** 2) * 40) : 40; r.rect(cx - w, cy + y, w * 2, 1, "#1a0c12"); if (w > 4) r.rect(cx - w + 3, cy + y, w * 2 - 6, 1, y < -28 ? "#5a1a1a" : y < -10 ? "#a8321a" : y < 8 ? "#e86a1a" : "#ffb03a"); }
    for (let i = 0; i < 22; i++) { const x = cx - 36 + Math.floor(speck(i, 3) * 72), h = 10 + Math.floor(speck(i, 5) * 26); for (let y = 0; y < h; y++) { const w = Math.max(1, Math.round((1 - y / h) * 5)); r.rect(x - w / 2, top - 4 - y, w, 1, y < h * 0.35 ? "#fff0a0" : y < h * 0.7 ? "#ffb03a" : "#ff6a1a"); } }
    // The floor, the bench in front, the shelf with the jars.
    r.tex("slab", "#5c5878", 0, H - 12, W, 12, 0.5); r.shade(0, H - 12, W, 3, 0.5); wood(r, 0, top - 2, who.x + who.w + 4, 8, 9, "#9a6a48"); r.tex("corr", "#5a6480", 2, top + 6, who.x + who.w, H - top - 14, 0.4); r.shade(2, top + 6, who.x + who.w, 5, 0.5);
    for (const b of $$(".jar")) { const j = at(b)!; if (j.x < jars.x + 4) r.beam(jars.x - 2, at(b.querySelector(".glass"))!.y + at(b.querySelector(".glass"))!.h, jars.w + 4, 3, "#a8703e"); }
  }
  // The pegboard with its rows of holes.
  r.shade(peg.x - 1, peg.y + 2, peg.w + 5, peg.h + 2, 0.5); r.rect(peg.x - 4, peg.y - 4, peg.w + 8, peg.h + 8, INK); r.rect(peg.x - 3, peg.y - 3, peg.w + 6, peg.h + 6, "#b8884e"); r.rect(peg.x - 3, peg.y - 3, peg.w + 6, 1, "#f0c890"); r.rect(peg.x - 3, peg.y + peg.h + 1, peg.w + 6, 2, "#7a5230"); for (let y = peg.y + 1; y < peg.y + peg.h; y += 5) for (let x = peg.x + 1; x < peg.x + peg.w; x += 5) { r.rect(x, y, 1, 1, "#5a3820"); r.rect(x, y + 1, 1, 1, "#d8a868"); }
  if (!tall) { r.shade(body.x - 3, body.y + 2, body.w + 8, body.h + 2, 0.4); metal(r, body.x - 4, body.y - 4, body.w + 8, body.h + 8, "#3c425e"); r.shade(body.x - 1, body.y - 1, body.w + 2, body.h + 2, 0.45); }
  if (anvil && !tall) {
    const cx = Math.round(anvil.x + anvil.w / 2), b = anvil.y + anvil.h, y = b - 34; r.tex("block", "#7a6a70", anvil.x + 1, anvil.y, anvil.w - 2, anvil.h, 0.35); r.tex("slab", "#6a5a68", anvil.x + 1, b - 8, anvil.w - 2, 8, 0.5); r.rect(anvil.x + 1, b - 9, anvil.w - 2, 1, "#2a2034"); // horn left, foot on a stump
    r.shade(cx - 32, b - 3, 66, 4, 0.5); r.rect(cx - 21, b - 13, 43, 13, INK); r.boards(cx - 20, b - 13, 41, 12, "#7a5038", 7, true, 3); r.rect(cx - 20, b - 9, 41, 2, "#4a4a5e"); r.rect(cx - 20, b - 9, 41, 1, "#8a8ea8");
    const part = (x: number, yy: number, w: number, h: number, c: string) => { r.rect(x - 1, yy, w + 2, h, INK); r.rect(x, yy, w, h, c); r.rect(x, yy, w, 1, mix(c, "#ffffff", 0.5)); r.rect(x, yy + h - 1, w, 1, mix(c, "#0c0816", 0.5)); };
    part(cx - 17, b - 18, 36, 5, "#5c6482"); part(cx - 9, b - 24, 20, 6, "#4c5474"); part(cx - 20, y + 3, 46, 7, "#737c9c"); r.rect(cx - 21, y - 1, 48, 1, INK); r.rect(cx - 20, y, 46, 3, "#aab4d0"); r.rect(cx - 20, y, 46, 1, "#eef4ff"); for (let i = 0; i < 14; i++) { r.rect(cx - 21 - i, y + (i >> 2), 1, 8 - (i >> 1), i > 12 ? INK : i & 1 ? "#737c9c" : "#838cac"); r.rect(cx - 21 - i, y + (i >> 2), 1, 1, "#d8e0f4"); }
  }
  metal(r, sign.x, sign.y, sign.w, sign.h, "#6a4038"); if (!tall) for (const x of [sign.x + 10, sign.x + sign.w - 12]) r.rect(x, 0, 2, sign.y + 1, "#14101e");
  const lamps = tall ? [] : [sign.x - 16, W - 22];
  r.light("#4a4684", tall ? [{ x: 30, y: who.y + 30, r: 150, col: "#ff9a4a", a: 0.9 }, { x: W * 0.6, y: H * 0.6, r: 230, col: "#ffb87a", a: 0.7 }]
    : [{ x: who.x + who.w / 2, y: who.y + who.h - 10, r: 150, ry: 130, col: "#ff8a3a", a: 1.15 }, ...lamps.map((x) => ({ x, y: peg.y - 4, r: 190, ry: 200, col: "#ffcf96", a: 0.75 })), ...(anvil ? [{ x: anvil.x + anvil.w / 2, y: anvil.y + anvil.h - 50, r: 74, ry: 90, col: "#ffa04a", a: 1 }] : [])]);
  for (const x of lamps) bulb(r, x, 0, Math.max(9, sign.y + 4), "#7a5a3a");
};

export function openWorkshop(h: Host, tab: Tool = "upgrade", say?: string) {
  tab ||= "upgrade";
  const p = h.load(), have = mats(p), eq = new Set(Object.values(p.equipped)), worn = equippedItems(p), first = !$1(".stn-work"), n = NAMED_NPCS.tinker; if (say || !line || first) line = say ?? pick(n.lines); if (first) { was = made = null; armed = ""; }
  const items = [...p.stash].sort((a, b) => wornPower(b) - wornPower(a)), loose = items.filter((i) => !eq.has(i.id)), free = loose.filter((i) => !isLocked(i)), it = items.find((i) => i.id === chosen) ?? items[0]; chosen = it?.id ?? "";
  const none = `<div class="w-empty"><b>Nothing to work on yet.</b><p>Bring gear home from a night, or make your first piece from scrap.</p><button class="btn primary" data-tab="craft">Craft something</button></div>`;
  const grid = `<div class="w-grid" data-scroll="grid" role="group" aria-label="Your gear">${items.map((i) => `<button class="tile" data-pick="${esc(i.id)}" data-dress="tile:0:${i.rarity}.${i.id === chosen ? "on" : ""}" aria-pressed="${i.id === chosen}" title="${esc(i.name)}" aria-label="${esc(`${i.name}, ${i.rarity}, level ${i.level}${i.upgrade ? `, plus ${i.upgrade}` : ""}${eq.has(i.id) ? ", worn" : ""}`)}"><img src="${itemPicture(i)}" alt=""/>${i.upgrade ? `<em>+${i.upgrade}</em>` : ""}${eq.has(i.id) ? "<u>worn</u>" : ""}</button>`).join("")}</div>`;
  const pips = (u: number) => `<span class="w-pips" role="img" aria-label="Upgrade ${u} of ${MAX_UPGRADE}">${Array.from({ length: MAX_UPGRADE }, (_, i) => `<i class="${i < u ? "on" : i === u ? "next" : ""}"></i>`).join("")}</span>`;
  const act = (attr: string, id: string | number, words: string, c: Cost) => `<button class="btn${affordable(p, c) ? " primary" : ""}" ${attr}="${esc(id)}" ${affordable(p, c) ? "" : `aria-disabled="true"`}>${words}</button>`;
  let body = "";
  if (tab === "upgrade" || tab === "reforge") {
    if (!it) body = none; else {
      const u = it.upgrade ?? 0, max = u >= MAX_UPGRADE, up = tab === "upgrade" && !max ? next(it) : null, old = tab === "reforge" && was?.id === it.id ? was.it : null, c = tab === "upgrade" ? upgradeCost(it) : reforgeCost(it);
      const rows = up ? compare(up, it).map((l) => `<li><span>${STAT_LABEL[l.stat]}</span><b>${formatStat(l.stat, it.stats.find((s) => s.stat === l.stat)?.value ?? 0)}</b><s>→</s><b class="${l.diff ? "up" : ""}">${formatStat(l.stat, l.value)}</b></li>`)
        : old ? compare(it, old).map((l) => `<li><span>${STAT_LABEL[l.stat]}</span><b>${l.value ? formatStat(l.stat, l.value) : "gone"}</b><s></s><b class="${l.diff > 0 ? "up" : l.diff < 0 ? "dn" : ""}">${formatDiff(l.stat, l.diff)}</b></li>`)
        : it.stats.map((s) => `<li><span>${STAT_LABEL[s.stat]}</span><b>${formatStat(s.stat, s.value)}</b>${tab === "reforge" ? "<s>→</s><b>?</b>" : "<s></s><b></b>"}</li>`);
      if (tab === "reforge" && !old) rows.push(`<li><span>Element</span><b>${it.element ? ELEMENT_NAME[it.element] : "none"}</b><s>→</s><b>?</b></li>`);
      body = `${grid}<div class="anvil" data-set>${gearImg(it, 2)}</div><section class="blue" data-dress="blue:${tab.length}"><i class="blue-pic">${gearImg(it, 1)}</i><h3 class="r-${it.rarity}">${title(it)}</h3><small>${meta(it)}${eq.has(it.id) ? " · WORN" : ""}</small>${tab === "upgrade" ? pips(u) : ""}<ul class="w-lines">${rows.join("")}</ul>
        ${max && tab === "upgrade" ? `<p class="w-max">MAX +${MAX_UPGRADE}. The metal argues back.</p>` : `${tab === "reforge" ? `<p>${old ? "Fresh from the tongs. Roll again?" : "Every stat and the element are rolled anew. Name, level and upgrades stay."}</p>` : ""}${tab === "reforge" && it.element && hasGift(p, "hold") ? `<button class="btn w-hold${hold ? " on" : ""}" id="ws-hold" aria-pressed="${hold}">${hold ? "Keeps" : "Keep"} ${ELEMENT_NAME[it.element]}</button>` : ""}${costHtml(c, p)}${tab === "upgrade" ? act("data-up", it.id, `Upgrade to +${u + 1}`, c) : act("data-reforge", it.id, "Reforge", c)}`}</section>`;
    }
  }
  if (tab === "works") body = it ? worksPage(p, it, grid, eq.has(it.id), worn, act) : none;
  if (tab === "craft") body = `<div class="w-slots" role="group" aria-label="What to make">${SLOTS.map((s) => `<button class="tile slot" data-slot-pick="${s}" data-dress="tile:0:.${s === craftSlot ? "on" : ""}" aria-pressed="${s === craftSlot}"><img src="${slotShape(s, s === craftSlot ? "#ffd25c" : "#9a96c0")}" alt=""/><span>${cap(s)}</span></button>`).join("")}
      ${made ? `<div class="w-made"><small>Just made</small><b class="r-${made.rarity}">${title(made)}</b>${statLines(made, worn[made.slot] ?? null)}</div>` : `<p class="fine">The anvil picks the style, the name and the stats. Your best wave sets the level.</p>`}</div>
    <div class="w-recipes">${RECIPES.map((q, i) => `<section class="blue recipe" data-dress="blue:${i}"><h3 class="r-${q.rarity}">${cap(q.rarity)} ${craftSlot}</h3><img class="gear-pic" src="${slotShape(craftSlot, RARITY_COLOR[q.rarity])}" alt=""/><small>LV ${Math.max(1, Math.min(40, p.bestWave))}</small>${costHtml(q.cost, p)}${act("data-craft", i, "Craft", q.cost)}</section>`).join("")}${tollCard(p, act)}</div>`;
  if (tab === "salvage") {
    const heaps = RARITIES.map((q) => { const l = free.filter((i) => i.rarity === q), y = noMats(); for (const i of l) { const s = salvageYield(i); for (const m of MAT_IDS) y[m] += s[m]; } return { q, l, y }; }).filter((x) => x.l.length);
    body = !loose.length ? (items.length ? `<div class="w-empty"><b>Nothing lies around.</b><p>What you wear is safe from the saw. Take it off in the locker first.</p></div>` : none) : `<div class="w-rows" data-scroll="rows">${loose.map((i) => { const care = i.rarity === "epic" || i.rarity === "legendary" || !!i.upgrade || !!i.works, sure = armed === i.id;
      return `<div class="w-row r-${i.rarity}"><span class="tile" data-dress="tile:0:${i.rarity}."><img src="${itemPicture(i)}" alt=""/></span><div><b>${title(i)}</b><small>${meta(i)}</small>${yieldHtml(salvageYield(i))}</div>${isLocked(i) ? `<em class="w-safe">Locked</em>` : `<button class="btn${sure ? " sure" : ""}" data-salv="${esc(i.id)}"${care ? " data-care" : ""} aria-label="${sure ? "Really salvage" : "Salvage"} ${esc(i.name)}">${sure ? "Sure?" : "Salvage"}</button>`}</div>`; }).join("")}</div>
      <section class="blue heaps" data-dress="blue:1"><h3>By the heap</h3><small>What you wear or locked stays</small>${heaps.map(({ q, l, y }) => `<div class="heap r-${q}"><b>${l.length} ${q}</b>${yieldHtml(y)}<button class="btn${armed === `all:${q}` ? " sure" : ""}" data-bulk="${q}" aria-label="${armed === `all:${q}` ? "Really salvage" : "Salvage"} all ${l.length} ${q} pieces">${armed === `all:${q}` ? `Sure? All ${l.length}` : `Salvage ${l.length > 1 ? "all" : "it"}`}</button></div>`).join("")}</section>`;
  }
  h.overlay(`<div class="stn stn-work"><header class="stn-sign" data-set><h2>The Workshop</h2><small>Upgrade, craft, reforge, fit works, salvage</small></header>
    <div class="stn-who small" data-who="tinker" data-set></div><div class="stn-say" data-dress="paper:9"><b>${esc(n.name)}</b><q>${esc(line)}</q></div>
    <div class="w-tools" data-set role="tablist">${TOOLS.map(([t, words], i) => `<button class="tool${t === tab ? " on" : ""}" role="tab" aria-selected="${t === tab}" data-tab="${t}" data-dress="tool:${i}:${t === tab ? "on" : ""}"><img src="${toolArt(t)}" alt=""/><span>${words}</span></button>`).join("")}</div>
    <div class="jars" data-set>${[...MAT_IDS, "caps" as const].map((m, i) => { const v = m === "caps" ? p.caps : have[m]; return `<div class="jar" title="${m === "caps" ? "Caps from your nights" : MATERIALS[m].blurb}"><i class="glass" data-dress="jar:${i}:${m}.${v}"></i><img src="${matIcon(m)}" alt=""/><b>${v}</b><small>${m === "caps" ? "Caps" : MATERIALS[m].name.replace("Copper ", "").replace("Brass ", "").replace(" Tube", "").replace("Boss ", "").replace("Sewer ", "")}</small></div>`; }).join("")}</div>
    <div class="w-body t-${tab}" data-set data-scroll="body">${body}</div>
    <footer class="stn-foot"><button class="btn" id="ws-close">Leave</button></footer></div>`, "stash");
  $1(".stn-work")!.dataset.look = tab; raise("workshop", scene); if (first) h.sound("clink");

  const again = (t: Tool, words?: string) => keep(() => openWorkshop(h, t, words)), bubble = (words: string) => { line = words; const q = $1(".stn-say q"); if (q) q.textContent = words; };
  const cannot = (b: HTMLElement, c: Cost) => { if (affordable(p, c)) return false; h.sound("thunk"); refuse(b.closest(".blue")); const m = missing(c, p); bubble(`Not enough ${m.length > 1 ? `${m.slice(0, -1).join(", ")} and ${m[m.length - 1]}` : m[0]}. Come back with more.`); return true; };
  for (const b of $$("[data-tab]")) b.onclick = () => { armed = ""; was = null; made = null; h.sound(b.dataset.tab === "salvage" ? "rattle" : "clink"); again(b.dataset.tab as Tool); };
  for (const b of $$("[data-pick]")) b.onclick = () => { chosen = b.dataset.pick!; h.sound("tock"); again(tab); };
  for (const b of $$("[data-slot-pick]")) b.onclick = () => { craftSlot = b.dataset.slotPick as Slot; again("craft"); };
  for (const b of $$("[data-up]")) b.onclick = () => { if (cannot(b, upgradeCost(it)) || !upgradeItem(p, b.dataset.up!)) return; h.save(); h.gear(); h.sound("crack"); setTimeout(() => h.sound("clink"), 90); h.toast("UPGRADED", true); again("upgrade", pick(SAY.upgrade)); strike(); };
  for (const b of $$("[data-reforge]")) b.onclick = () => { if (cannot(b, reforgeCost(it))) return; was = { id: it.id, it: structuredClone(it) }; if (!reforgeItem(p, b.dataset.reforge!, Date.now(), hold && hasGift(p, "hold"))) return; h.save(); h.gear(); h.sound("kettle"); h.toast("REFORGED", true); again("reforge", pick(SAY.reforge)); strike("glow"); };
  for (const b of $$("[data-craft]")) b.onclick = () => { const i = Number(b.dataset.craft); if (cannot(b, RECIPES[i].cost)) return; const got = craftItem(p, craftSlot, i); if (!got) return; made = got; h.save(); h.badge(); h.sound("crack"); setTimeout(() => h.sound("level"), 120); h.toast(`CRAFTED: ${got.name.toUpperCase()}`, true); again("craft", pick(SAY.craft)); burst($1(`[data-craft="${i}"]`), "spark", 34); };
  const saw = (ids: string[], from: HTMLElement) => { const got = noMats(); let c = 0; for (const id of ids) { const y = salvageItem(p, id); if (y) { c++; for (const m of MAT_IDS) got[m] += y[m]; } } if (!c) return; h.save(); h.sound("smash"); h.toast(`${c > 1 ? `${c} PIECES ` : ""}SALVAGED · ${MAT_IDS.filter((m) => got[m]).map((m) => `+${got[m]} ${MATERIALS[m].name.toUpperCase()}`).join(" · ")}`); burst(from, "scrap", Math.min(60, 14 + c * 6)); armed = ""; again("salvage", pick(SAY.salvage)); };
  // Works and Tollwork (data/works).
  const keepIt = $1("#ws-hold"); if (keepIt) keepIt.onclick = () => { hold = !hold; h.sound("tock"); again("reforge"); };
  for (const b of $$("[data-fit]")) b.onclick = () => { const w = b.dataset.fit as WorksId; if (cannot(b, worksCost(w)) || !fitWorks(p, it.id, w)) return; h.save(); h.gear(); h.sound("crack"); setTimeout(() => h.sound("tick"), 160); setTimeout(() => h.sound("tock"), 320); h.toast(`${WORKS[w].name.toUpperCase()} FITTED`, true); again("works", pick(SAY.works)); burst($1(".wk-now img"), "spark", 30); };
  for (const b of $$("[data-take]")) b.onclick = () => { const back = takeWorks(p, it.id); if (!back) return; h.save(); h.gear(); h.sound("rattle"); h.toast(`TAKEN OUT · ${MAT_IDS.filter((m) => back[m]).map((m) => `+${back[m]} ${MATERIALS[m].name.toUpperCase()}`).join(" · ")}`); again("works"); };
  for (const b of $$("[data-toll-works]")) b.onclick = () => { tollWorks = b.dataset.tollWorks as WorksId; h.sound("tock"); again("craft"); };
  for (const b of $$("[data-toll]")) b.onclick = () => { if (cannot(b, TOLL_COST)) return; const got = craftToll(p, craftSlot, tollWorks); if (!got) return; made = got; h.save(); h.badge(); h.sound("gong"); setTimeout(() => h.sound("level"), 160); h.toast(`TOLLWORK: ${got.name.toUpperCase()}`, true); again("craft", "That one I sign."); burst($1("[data-toll]"), "spark", 44); };
  // Good pieces and whole heaps ask once more; the question goes away by itself when something else is pressed.
  for (const b of $$("[data-salv]")) b.onclick = () => { const id = b.dataset.salv!; if ("care" in b.dataset && armed !== id) { armed = id; h.sound("tock"); again("salvage"); return; } saw([id], b); };
  for (const b of $$("[data-bulk]")) b.onclick = () => { const key = `all:${b.dataset.bulk}`; if (armed !== key) { armed = key; h.sound("tock"); again("salvage"); return; } saw(free.filter((i) => i.rarity === b.dataset.bulk).map((i) => i.id), b); };
  $1("#ws-close")!.onclick = h.close;
}
function strike(kind: "spark" | "glow" = "spark") { const a = $1(".anvil .gear-pic") ?? $1(".blue-pic"); burst(a, kind, 42); a?.classList.add("struck"); }

// ---------------------------------------------------------------- works and Tollwork
type Act = (attr: string, id: string | number, words: string, c: Cost) => string;
/** What ticks in this piece, and the three kinds that can be set into it. */
function worksPage(p: Profile, it: Item, grid: string, worn: boolean, own: Partial<Record<Slot, Item | null>>, act: Act): string {
  const on = SLOTS.map((s) => own[s]?.works).filter(Boolean) as WorksId[], now = it.works ? WORKS[it.works] : null, out = hasGift(p, "undo");
  return `${grid}<section class="blue wk" data-dress="blue:4"><div class="wk-now"><img src="${now ? worksUrl(now.id) : itemPicture(it)}" alt=""/><div><h3 class="r-${it.rarity}">${title(it)}</h3><small>${meta(it)}${worn ? " · WORN" : ""}</small><p>${now ? `<b style="color:${now.color}">${now.name}</b> ${now.does}` : "Nothing ticks in here yet."}</p></div>${now ? (out ? `<button class="btn" data-take="${esc(it.id)}">Take it out</button>` : `<small class="wk-note">New works push the old ones out</small>`) : ""}</div>
    <div class="wk-list">${WORKS_IDS.map((w) => { const d = WORKS[w], n = on.filter((x) => x === w).length; return `<div class="wk-row" style="--w:${d.color}"><img src="${worksUrl(w)}" alt=""/><div><b>${d.name}</b>${n ? `<i class="wk-n">${n} worn</i>` : ""}<p>${d.does} <em>${d.more}.</em></p></div><div class="wk-pay">${it.works === w ? `<span class="wk-in">In here</span>` : `${costHtml(worksCost(w), p)}${act("data-fit", w, "Fit", worksCost(w))}`}</div></div>`; }).join("")}</div>
    <p class="wk-hour${WORKS_IDS.every((w) => on.includes(w)) ? " on" : ""}"><img src="${worksUrl("hour")}" alt=""/><span><b>${HOUR.name}</b> ${HOUR.does}</span></p></section>`;
}
/** The fourth card of the anvil: a piece with a name, for whoever has brought its drawing home. */
function tollCard(p: Profile, act: Act): string {
  const t = TOLLWORK[craftSlot], open = homeStrokes(p).includes(t.stroke), pic = itemPicture({ slot: t.slot, defId: t.defId, rarity: "epic" });
  if (!open) return `<section class="blue recipe toll shut" data-dress="blue:7"><h3>Tollwork</h3><img class="gear-pic" src="${medalUrl(t.stroke, "gone")}" alt=""/><p>Kiln has no drawing for this one. It is kept with stroke ${t.stroke} of the bell.</p></section>`;
  return `<section class="blue recipe toll" data-dress="blue:7"><h3 class="r-epic">${esc(t.name)}</h3><img class="gear-pic" src="${pic}" alt=""/><small>${esc(t.line)}</small><div class="toll-pick" role="group" aria-label="Works inside">${WORKS_IDS.map((w) => `<button class="wpick${w === tollWorks ? " on" : ""}" data-toll-works="${w}" aria-pressed="${w === tollWorks}" title="${esc(`${WORKS[w].name}: ${WORKS[w].does}`)}" aria-label="${WORKS[w].name}"><img src="${worksUrl(w)}" alt=""/></button>`).join("")}</div>${costHtml(TOLL_COST, p)}${act("data-toll", craftSlot, "Craft", TOLL_COST)}</section>`;
}
