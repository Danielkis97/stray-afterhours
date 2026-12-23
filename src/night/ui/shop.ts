// Ma Bodega's stall: five things on the counter, each with a paper tag that says what it does for you.
import { NAMED_NPCS } from "../data/npcs";
import { RARITY_COLOR } from "../data/content";
import { equippedItems } from "../game/loot";
import { buyOffer, shopStock } from "../game/town";
import { mix } from "../gfx/pixel";
import { bulb, fairy, INK, wood } from "./decor";
import { $$, $1, esc, type Host } from "./host";
import { gearImg, meta, statLines, title, wornLine } from "./item";
import { burst, keep, raise, refuse, type Paint } from "./stage";

const SOLD = ["No refunds, no regrets.", "Good eye. Wear it like you stole it.", "Pleasure, sugar. It's already in your locker."], SHORT = ["You're {n} caps short, sugar.", "{n} more caps and it's yours.", "Come back with {n} more. I'll pretend I kept it for you."];
let line = "";
const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];

const STOCK: [string, number][] = [["cardbox", 0], ["w_jars", 0], ["w_goods", 4], ["w_candles", 1], ["cardbox", 1], ["w_goods", 3], ["w_spraycans", 0], ["w_jars", 1], ["w_boombox", 0], ["w_goods", 2], ["w_basket", 1], ["w_bottle", 0]];
const scene: Paint = (r, at, { tall }) => {
  const shop = at(".shop")!, sign = at(".stn-sign")!, who = at(".stn-who")!, W = r.w, H = r.h, goods = $$(".good").map((e) => at(e)!), top = tall ? who.y + who.h : goods[0].y + goods[0].h, y0 = sign.y + sign.h, aw = y0 - 6;
  r.boards(0, 0, W, tall ? H : top, "#5a3a4e", 15, true, 4);
  // Shelves in the back, full of things that are not for sale today. They stay in the dark behind the goods.
  const shelf = (y: number, x0: number, x1: number, seed: number) => { r.shade(x0, y - 27, x1 - x0, 27, 0.35); for (let x = x0 + 16, i = seed; x < x1 - 12; x += 27 + ((i * 7) % 9), i++) r.prop(STOCK[i % STOCK.length][0], STOCK[i % STOCK.length][1], x, y - 1); r.beam(x0, y, x1 - x0, 5, "#8a5a3c"); r.shade(x0, y + 5, x1 - x0, 5, 0.4); };
  if (tall) { shelf(y0 + 44, 92, W - 4, 2); r.shade(0, top, W, H - top, 0.35); r.beam(0, top, W, 5, "#a8683e"); }
  else {
    for (let y = top - 30, i = 0; y > y0 + 22; y -= 38, i += 5) shelf(y, shop.x - 2, W - 8, i);
    r.shade(shop.x - 2, y0, W, top - y0, 0.5, "#140c26");
    // The counter: a worn top, a front of planks, and the street it stands on.
    const foot = H - 17; r.boards(0, top + 9, W, foot - top - 9, "#8a5638", 17, false, 2); r.shade(0, top + 9, W, 7, 0.42);
    for (const x of [2, shop.x - 7, W - 9]) r.post(x, top + 9, 7, foot - top - 9, "#6a3f2c");
    r.beam(0, foot - 5, W, 6, "#5a3426"); r.tex("cobble", "#6a6284", 0, foot + 1, W, H - foot, 0.5); r.shade(0, foot + 1, W, 5, 0.5);
    r.beam(0, top - 3, W, 12, "#b87a4a"); for (let i = 0; i < W / 9; i++) r.rect(i * 9 + ((i * 5) % 7), top - 1 + ((i * 3) % 6), 5, 1, "#9a6038"); r.rect(0, top + 8, W, 1, INK);
    for (const [n, v, x] of [["cardbox", 2, 24], ["w_basket", 0, 52], ["w_jars", 2, shop.x + 34], ["cardbox", 1, W - 26], ["w_goods", 1, W - 62]] as const) { r.shade(x - 12, H - 6, 26, 3, 0.4); r.prop(n, v, x, H - 5); }
  }
  // The awning in the colours of the stand outside.
  const st = 16; for (let i = -1; i * st < W; i++) {
    const col = i & 1 ? "#ffc23a" : "#8a4ad0", x = i * st + Math.round((W % (st * 2)) / 2), dk = (t: number) => mix(col, "#1a1030", t);
    for (let y = 0; y < aw; y++) r.rect(x, y, st, 1, y < 2 ? mix(col, "#ffffff", 0.35) : y < aw * 0.4 ? mix(col, "#ffffff", 0.1) : dk(Math.floor((y / aw) * 6) * 0.035));
    r.rect(x, 0, 1, aw, dk(0.35)); r.rect(x, aw, st, 5, col); r.rect(x + 1, aw + 5, st - 2, 2, dk(0.12)); r.rect(x + 3, aw + 7, st - 6, 1, dk(0.25)); r.rect(x, aw, st, 1, dk(0.4)); r.rect(x + 1, aw + 7, 2, 1, INK); r.rect(x + st - 3, aw + 7, 2, 1, INK); r.rect(x + 3, aw + 8, st - 6, 1, INK);
  }
  r.shade(0, aw + 9, W, 6, 0.45); wood(r, sign.x, sign.y, sign.w, sign.h, 3, "#7a4a34"); for (const x of [sign.x + 8, sign.x + sign.w - 10]) { r.rect(x, 0, 2, sign.y + 1, "#c4cce0"); r.rect(x + 1, 0, 1, sign.y + 1, "#5a6280"); }
  if (!tall) for (const g of goods) { r.shade(g.x + 5, top + 1, g.w - 10, 3, 0.45); r.shade(g.x + 9, top + 4, g.w - 18, 1, 0.3); }
  const lamps = tall ? [W - 14] : [shop.x + Math.round(shop.w * 0.62), W - 14];
  r.light("#4a4080", tall ? [{ x: 46, y: y0 + 20, r: 120, col: "#ffb46a", a: 1.05 }, { x: W - 30, y: y0 + 90, r: 170, col: "#ff9a5a", a: 0.8 }, { x: 40, y: H - 60, r: 170, col: "#ffae6a", a: 0.8 }]
    : [{ x: 46, y: y0 + 24, r: 150, col: "#ffb46a", a: 1 }, { x: shop.x + shop.w * 0.2, y: top - 40, r: 150, col: "#ffb46a", a: 0.75 }, ...lamps.map((x) => ({ x, y: y0 + 8, r: 170, ry: 200, col: "#ffbe78", a: 0.95 }))]);
  fairy(r, tall ? 0 : shop.x - 10, W, aw + 10, 7, true, 19); for (const x of lamps) bulb(r, x, aw + 8, y0 + 7);
};

export function openShop(h: Host, say?: string) {
  const p = h.load(), offers = shopStock(p), worn = equippedItems(p), n = NAMED_NPCS.merchant; if (say || !line || !$1(".stn-shop")) line = say ?? pick(n.lines); const first = !$1(".stn-shop");
  h.overlay(`<div class="stn stn-shop"><header class="stn-sign" data-set><h2>The Merchant</h2><small>Today's stock · new gear every midnight UTC</small></header>
    <div class="stn-who" data-who="merchant"></div><div class="stn-say" data-dress="paper:4"><b>${esc(n.name)}</b><q>${esc(line)}</q></div>
    <div class="shop" data-set data-scroll="shop">${offers.map((o, i) => { const it = o.item, w = worn[it.slot] ?? null, miss = o.price - p.caps;
      return `<div class="offer r-${it.rarity}${o.sold ? " sold" : ""}" style="--rarity:${RARITY_COLOR[it.rarity]}" data-dress="shelf"><div class="good" data-set>${o.sold ? `<span class="gone">SOLD</span>` : gearImg(it, 2)}</div><div class="tag" data-dress="tag:${i + 1}"><b>${title(it)}</b><small>${meta(it)}</small>${o.sold ? `<p class="it-worn on">It hangs in your locker</p>` : statLines(it, w) + wornLine(it, w)}
        <button class="btn price${o.sold ? "" : miss > 0 ? " dear" : " primary"}" data-buy="${i}" ${o.sold ? "disabled" : ""}${miss > 0 && !o.sold ? ` aria-disabled="true"` : ""}>${o.sold ? "Sold" : `Buy · ${o.price} caps`}${miss > 0 && !o.sold ? `<em>${miss} short</em>` : ""}</button></div></div>`; }).join("")}</div>
    <footer class="stn-foot"><p class="purse" data-dress="metal"><i class="cap-ico"></i><b>${p.caps}</b> caps</p><p class="fine">What you buy goes straight into your locker.</p><button class="btn" id="shop-close">Leave</button></footer></div>`, "stash");
  raise("shop", scene); if (first) h.sound("jingle");
  for (const b of $$<HTMLButtonElement>("[data-buy]")) b.onclick = () => {
    const i = Number(b.dataset.buy), o = offers[i], good = b.closest(".offer")!.querySelector<HTMLElement>(".good")!;
    if (p.caps < o.price) { h.sound("thunk"); refuse(b.closest(".tag")); line = pick(SHORT).replace("{n}", String(o.price - p.caps)); const q = $1(".stn-say q"); if (q) q.textContent = line; return; }
    if (!buyOffer(p, i)) return;
    h.save(); h.sound("coin"); setTimeout(() => h.sound("jingle"), 90); h.toast("BOUGHT · IN YOUR LOCKER"); h.badge(); burst(b, "coin", 22);
    good.classList.add("hop"); b.disabled = true; setTimeout(() => { if (b.isConnected) keep(() => openShop(h, pick(SOLD))); }, 420);
  };
  $1("#shop-close")!.onclick = h.close;
}
