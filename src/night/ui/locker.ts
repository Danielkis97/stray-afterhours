// The locker: its door stands open, you are in it with six hooks around you, and what you own lies on the shelves beside.
import { RARITY_COLOR, SLOTS, STAT_LABEL, type Rarity, type Slot, type Stat } from "../data/content";
import { STASH_MAX, equippedItems, formatStat } from "../game/loot";
import { mix } from "../gfx/pixel";
import { bulb, INK, metal } from "./decor";
import { $$, $1, esc, type Host } from "./host";
import { isLocked, itemCard, ORDERS, setLocked, sorted, type Order } from "./item";
import { itemPicture, slotShape } from "./itemart";
import { burst, keep, raise, sew, speck, type Paint, type Room } from "./stage";

const NAMES: Record<Slot, string> = { hat: "Hats", shades: "Shades", jacket: "Jackets", kicks: "Kicks", charm: "Charms", gadget: "Gadgets" };
let order: Order = "new", fresh = new Set<string>();

function hook(r: Room, x: number, y: number) { r.rect(x - 4, y, 9, 4, INK); r.rect(x - 3, y, 7, 3, "#c4cce0"); r.rect(x - 3, y, 7, 1, "#ffffff"); r.rect(x - 1, y + 3, 3, 4, INK); r.rect(x, y + 3, 1, 3, "#c4cce0"); }
sew("hook", (r, _s, arg) => { const [rar, on] = arg.split("."), c = RARITY_COLOR[rar as Rarity]; r.rect(0, 1, r.w, r.h - 2, INK); r.rect(1, 0, r.w - 2, r.h, INK); r.rect(1, 1, r.w - 2, r.h - 2, c ? mix(c, "#141830", 0.72) : "#1c2340"); r.rect(1, 1, r.w - 2, 1, c ? mix(c, "#141830", 0.35) : "#34406a"); r.rect(1, r.h - 3, r.w - 2, 2, c ? mix(c, "#141830", 0.2) : "#2a3358"); if (on) { r.rect(1, 1, r.w - 2, 1, "#ffe9a8"); r.rect(1, r.h - 2, r.w - 2, 1, "#ffe9a8"); r.rect(1, 1, 1, r.h - 2, "#ffe9a8"); r.rect(r.w - 2, 1, 1, r.h - 2, "#ffe9a8"); } hook(r, r.w >> 1, 1); });
// A thing on a shelf: the plate in the colour of its rarity, the board it lies on.
sew("good", (r, _s, arg) => {
  const [rar, on] = arg.split("."), c = RARITY_COLOR[rar as Rarity] ?? "#6a6a8a", h = r.h - 5, bg = on ? "#33304c" : "#22243c"; r.rect(0, 0, r.w, h, INK); r.rect(1, 1, r.w - 2, h - 1, bg); r.rect(1, 1, r.w - 2, 1, mix(bg, "#ffffff", 0.16)); r.rect(1, 1, 3, h - 1, c); r.rect(1, 1, 1, h - 1, mix(c, "#ffffff", 0.5));
  if (on) { r.rect(1, 1, r.w - 2, 1, "#ffd25c"); r.rect(r.w - 2, 1, 1, h - 1, "#ffd25c"); } r.beam(0, h, r.w, 5, "#5a6a86"); r.shade(0, h - 2, r.w, 2, 0.35);
});
sew("lock", (r, _s, on) => { const c = on ? "#ffd25c" : "#7c80a4", x = (r.w - 9) >> 1, y = (r.h - 11) >> 1; if (on) { r.rect(x + 2, y, 5, 1, c); r.rect(x + 1, y + 1, 1, 4, c); r.rect(x + 7, y + 1, 1, 4, c); } else { r.rect(x + 4, y - 1, 4, 1, c); r.rect(x + 3, y, 1, 3, c); r.rect(x + 8, y, 1, 3, c); r.rect(x + 1, y + 4, 0, 0, c); r.rect(x + 3, y + 3, 1, 2, c); } r.rect(x, y + 5, 9, 6, c); r.rect(x, y + 5, 9, 1, mix(c, "#ffffff", 0.5)); r.rect(x + 4, y + 7, 1, 2, INK); });

const scene: Paint = (r, at, { tall }) => {
  const W = r.w, H = r.h, sign = at(".stn-sign")!, box = at(".l-locker")!, side = at(".l-side")!, floor = tall ? H : H - 18;
  r.tex("panel", "#4a6076", 0, 0, W, floor, 0.32); r.shade(0, 0, W, H, 0.1);
  // The row of lockers along the wall; yours is the open one.
  const shut = (x: number, y: number, w: number, h: number, c: string, n: number) => { r.rect(x, y, w, h, INK); r.rect(x + 1, y + 1, w - 2, h - 2, c); r.rect(x + 1, y + 1, 1, h - 2, mix(c, "#ffffff", 0.35)); r.rect(x + 1, y + 1, w - 2, 1, mix(c, "#ffffff", 0.35)); r.rect(x + w - 3, y + 2, 2, h - 3, mix(c, "#0c0816", 0.35)); for (let i = 0; i < 4; i++) { r.rect(x + 6, y + 8 + i * 4, w - 12, 1, mix(c, "#0c0816", 0.55)); r.rect(x + 6, y + 9 + i * 4, w - 12, 1, mix(c, "#ffffff", 0.18)); } r.rect(x + w - 8, y + (h >> 1), 3, 8, "#c4cce0"); r.rect(x + w - 8, y + (h >> 1), 1, 8, "#ffffff"); r.rect(x + (w >> 1) - 5, y + 30, 10, 6, "#efe4c8"); r.rect(x + (w >> 1) - 3 + (n % 3), y + 32, 5, 2, "#4a4058"); };
  const top = box.y - 4, bot = box.y + box.h + (tall ? 0 : 5);
  if (!tall) { for (let x = box.x + box.w + 24, i = 0; x < W; x += 34, i++) shut(x, top, 34, floor - top, i % 3 === 1 ? "#3e6a78" : "#4a6890", i); r.tex("slab", "#5c5878", 0, floor, W, H - floor, 0.5); r.shade(0, floor, W, 4, 0.5); }
  // Both doors swung wide, stickers on the inside.
  if (!tall) for (const s of [-1, 1]) { const x0 = s < 0 ? box.x - 6 : box.x + box.w + 5; for (let i = 0; i < 18; i++) { const x = x0 + s * i, y = top - Math.round(i * 0.35), h = bot - top + Math.round(i * 0.7), c = i > 15 ? "#2a4058" : mix("#5c84a8", "#0c0816", 0.12 + i * 0.012); r.rect(x, y, 1, h, c); r.rect(x, y, 1, 1, "#a8d0ec"); r.rect(x, y + h - 1, 1, 1, INK); if (i > 3 && i < 14) for (let q = 0; q < 4; q++) r.rect(x, y + 9 + q * 4, 1, 1, "#20344a"); } const st = [["#ff5a9a", 40, 10], ["#ffd25c", 62, 8], ["#5af0c8", 84, 11], ["#ff8a3a", 112, 9]] as const; for (const [c, y, w] of st) if (top + y + 14 < bot) { const x = s < 0 ? x0 - 4 - w : x0 + 4; r.rect(x, top + y + s * 5, w, 9, INK); r.rect(x + 1, top + y + 1 + s * 5, w - 2, 7, c); r.rect(x + 3, top + y + 3 + s * 5, w - 6, 2, mix(c, "#1a1030", 0.6)); } }
  r.rect(box.x - 7, top - 1, box.w + 14, bot - top + 2, INK); r.rect(box.x - 6, top, box.w + 12, bot - top, "#6a94b8"); r.rect(box.x - 6, top, box.w + 12, 1, "#c8ecff"); r.rect(box.x - 6, top, 1, bot - top, "#a8d0ec"); r.rect(box.x + box.w + 3, top + 1, 2, bot - top - 1, "#3a5878");
  r.rect(box.x - 1, box.y - 1, box.w + 2, box.h + 2, INK); r.tex("corr", "#2c3a58", box.x, box.y, box.w, box.h, 0.35); r.shade(box.x, box.y, box.w, 6, 0.5); r.shade(box.x, box.y, 5, box.h, 0.4); r.shade(box.x + box.w - 5, box.y, 5, box.h, 0.4);
  const mid = box.x + box.w / 2, foot = box.y + box.h; r.beam(box.x, foot - 7, box.w, 7, "#5a6a86"); r.shade(mid - 24, foot - 6, 48, 3, 0.5);
  if (!tall) { r.rect(mid - 26, box.y, 52, 3, INK); r.rect(mid - 25, box.y, 50, 2, "#e8fbff"); }
  // The rack the shelves hang in.
  if (!tall) { r.rect(side.x - 5, side.y - 5, side.w + 10, side.h + 10, INK); r.tex("panel", "#2a2f4c", side.x - 4, side.y - 4, side.w + 8, side.h + 8, 0.3); for (const x of [side.x - 4, side.x + side.w]) { r.post(x, side.y - 4, 4, side.h + 8, "#6a7a98"); for (let y = side.y + 2; y < side.y + side.h; y += 6) r.rect(x + 1, y, 1, 2, INK); } }
  metal(r, sign.x, sign.y, sign.w, sign.h, "#3f6480"); if (!tall) for (const x of [sign.x + 10, sign.x + sign.w - 12]) r.rect(x, 0, 2, sign.y + 1, "#14101e");
  if ($1(".l-empty")) { for (let i = 0; i < 9; i++) for (let k = 0; k < 9 - i; k++) if ((i + k) % 3 === 0 || i === k) { r.rect(side.x + 1 + i * 3, side.y + 1 + k * 3, 1, 1, "#9aa0c0"); } for (let i = 0; i < 26; i++) { r.rect(side.x + i, side.y + (i >> 1), 1, 1, "#7a80a4"); r.rect(side.x + (i >> 1), side.y + i, 1, 1, "#7a80a4"); } }
  r.light("#4c4a86", tall ? [{ x: mid, y: box.y + 20, r: 150, col: "#c8e8ff", a: 0.95 }, { x: W * 0.5, y: H * 0.65, r: 240, col: "#ffc48a", a: 0.65 }] : [{ x: mid, y: box.y + 10, r: 150, ry: 190, col: "#d0ecff", a: 1.05 }, { x: side.x + side.w * 0.25, y: side.y - 6, r: 190, col: "#ffca90", a: 0.85 }, { x: W - 26, y: 16, r: 190, col: "#ffca90", a: 0.8 }]);
  if (!tall) { bulb(r, W - 26, 0, 10, "#5a6a8a"); r.rect(mid - 25, box.y, 50, 2, "#f4ffff"); for (let i = 0; i < 12; i++) if (speck(i, 9) > 0.5) r.rect(mid - 24 + i * 4, box.y + 2, 2, 1, "#c8f4ff"); }
};

export function openStash(h: Host, slot?: Slot) {
  const first = !$1(".stn-locker"), p = h.load(); if (first) fresh = new Set(p.unseen ? p.stash.slice(-p.unseen).map((i) => i.id) : []); if (p.unseen) { p.unseen = 0; h.save(); h.badge(); }
  const worn = equippedItems(p), all = sorted(p.stash, order, slot), on = slot && worn[slot], list = on ? [on, ...all.filter((i) => i !== on)] : all, sum = new Map<Stat, number>(); for (const s of SLOTS) for (const q of worn[s]?.stats ?? []) sum.set(q.stat, (sum.get(q.stat) ?? 0) + q.value);
  const hooks = (l: Slot[]) => `<div class="l-hooks">${l.map((s) => { const it = worn[s]; return `<button class="hook" data-filter="${s}" data-dress="hook:0:${it?.rarity ?? ""}.${s === slot ? "on" : ""}" aria-pressed="${s === slot}" title="${it ? esc(it.name) : `No ${s}`}" aria-label="${it ? `${s}: ${esc(it.name)}` : `${s}: empty hook`}. Show ${NAMES[s].toLowerCase()}"><img src="${it ? itemPicture(it) : slotShape(s, "#4a5684")}" alt=""/></button>`; }).join("")}</div>`;
  const n = p.stash.length, none = slot ? `<b>No ${NAMES[slot].toLowerCase()} yet.</b><p>Chests, elites and hideouts drop them. Ma Bodega may have one today, and Kiln can make you one.</p><button class="btn" data-filter="all">Show everything</button>` : `<b>Empty hooks, for now.</b><p>Chests, elites, hideouts and the Golden Rat drop gear during a night. Get home with the van and it hangs here.</p><button class="btn primary" id="l-night">Start a night</button>`;
  h.overlay(`<div class="stn stn-locker"><header class="stn-sign" data-set><h2>Your Locker</h2><small>${n} ${n === 1 ? "piece" : "pieces"}${n > STASH_MAX * 0.8 ? ` of ${STASH_MAX}` : ""} · ${p.caps} caps</small></header>
    <div class="l-locker" data-set>${hooks(["hat", "jacket", "charm"])}<div class="l-me" aria-hidden="true"></div>${hooks(["shades", "kicks", "gadget"])}</div>
    <p class="l-sum">${sum.size ? `<b>All you wear</b> ${Array.from(sum, ([s, v]) => `<span>${STAT_LABEL[s]} ${formatStat(s, v)}</span>`).join("")}` : "Nothing on the hooks. Pick something from the shelf and it goes with you."}</p>
    <section class="l-side" data-set><div class="l-head"><h3>${slot ? NAMES[slot] : "Everything"}</h3><button class="btn" data-filter="all" aria-pressed="${!slot}">All ${n}</button><span class="l-order" role="group" aria-label="Order">${ORDERS.map(([o, words]) => `<button class="btn" data-order="${o}" aria-pressed="${o === order}">${words}</button>`).join("")}</span></div>
      ${list.length ? `<div class="l-list" data-scroll="list">${list.map((i) => { const mine = worn[i.slot]?.id === i.id, safe = isLocked(i); return `<article class="l-card r-${i.rarity}${mine ? " mine" : ""}" data-dress="good:0:${i.rarity}.${mine ? "on" : ""}"><button class="l-wear" data-item="${esc(i.id)}" aria-pressed="${mine}" aria-label="${mine ? "Take off" : "Wear"} ${esc(i.name)}">${itemCard(i, worn[i.slot] ?? null, { slot: !slot })}</button><button class="l-lock" data-lock="${esc(i.id)}" data-dress="lock:0:${safe ? "on" : ""}" aria-pressed="${safe}" title="${safe ? "Locked: the saw keeps off" : "Lock it, so the saw keeps off"}" aria-label="${safe ? "Unlock" : "Lock"} ${esc(i.name)}"></button>${fresh.has(i.id) ? `<u class="l-new">NEW</u>` : ""}</article>`; }).join("")}</div>` : `<div class="w-empty l-empty">${none}</div>`}</section>
    <footer class="stn-foot"><button class="btn primary" id="close">Done</button></footer></div>`, "stash");
  const me = h.me(); me.setAttribute("aria-hidden", "true"); $1(".l-me")!.append(me); raise("locker", scene); if (first) h.sound("clink");
  const again = (s = slot) => keep(() => openStash(h, s));
  for (const b of $$("[data-filter]")) b.onclick = () => { const s = b.dataset.filter === "all" ? undefined : (b.dataset.filter as Slot); h.sound("tock"); again(s === slot ? undefined : s); const l = $1(".l-list"); if (l) l.scrollTop = 0; };
  for (const b of $$("[data-order]")) b.onclick = () => { order = b.dataset.order as Order; h.sound("page"); again(); const l = $1(".l-list"); if (l) l.scrollTop = 0; };
  for (const b of $$("[data-item]")) b.onclick = () => {
    const it = p.stash.find((i) => i.id === b.dataset.item); if (!it) return; const off = p.equipped[it.slot] === it.id;
    p.equipped[it.slot] = off ? undefined : it.id; h.save(); h.gear(); h.sound(off ? "thud" : "clink"); again(); if (!off) { const hk = $1(`.hook[data-filter="${it.slot}"]`); hk?.classList.add("hung"); burst(hk, "glow", 20); }
  };
  for (const b of $$("[data-lock]")) b.onclick = () => { const it = p.stash.find((i) => i.id === b.dataset.lock); if (!it) return; setLocked(it, !isLocked(it)); h.save(); h.sound(isLocked(it) ? "key" : "tock"); again(); };
  const go = $1("#l-night"); if (go) go.onclick = () => { h.close(); h.night(); };
  $1("#close")!.onclick = h.close;
}
