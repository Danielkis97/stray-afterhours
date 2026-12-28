// What stands on a card: one number, large, and one short sentence (data/shorts). The whole text is on the card as well and
// comes up over the picture for whoever rests on it, reaches it with the keys or a pad, or keeps a finger on it.
import { ARCANA, type ArcanaId } from "../data/arcana";
import type { BoostStat } from "../game/types";
import { HOURS, hourAt, type HourId } from "../data/smallhours";
import { arcanaShort, type Gain } from "../data/shorts";
import { esc } from "./host";

export const gainHtml = (list: (Gain & { bad?: boolean })[]) => (list.length ? `<div class="ec-gain">${list.map((g) => `<span${g.bad ? ` class="bad"` : ""}><b>${g.from ? `<s>${esc(g.from)}</s>` : ""}${esc(g.to)}</b><i>${esc(g.what)}</i></span>`).join("")}</div>` : "");
/** `fresh`: a sentence this very level adds; it stands there instead of the usual one, because it is the news. */
export const sayHtml = (short: string, list: Gain[] = [], fresh = "") => `${gainHtml(list)}<p class="say${fresh ? " fresh" : ""}">${esc(fresh || short)}</p>`;
export const fullHtml = (text: string, more = "") => (text ? `<div class="ec-full" aria-hidden="true"><p>${esc(text)}</p>${more ? `<p class="more">${more}</p>` : ""}</div>` : "");

// ---------------------------------------------------------------- what is not a skill
const HOUR_WHAT: Record<HourId, string> = { twice: "CHANCE", fuse: "GO OFF", brake: "SLOWED", skin: "SAFE", sugar: "SPEED", chain: "JUMP ON", early: "WAIT", loud: "CHARGE", snack: "HEALTH", cold: "SLOWER", arm: "REACH", thirteen: "DAMAGE" };
export const hourGain = (id: HourId, had: number): Gain[] => [{ from: had ? HOURS[id].show(hourAt(id, had)) : "", to: HOURS[id].show(hourAt(id, had + 1)), what: HOUR_WHAT[id] }];
const BOOST: Record<BoostStat, [what: string, short: string]> = { damage: ["DAMAGE", "You hit a little harder."], hp: ["MAX HEALTH", "A little more of you."], speed: ["SPEED", "You run a little faster."], area: ["AREA", "Everything reaches a little further."], haste: ["FASTER", "Skills are ready a little sooner."] };
const plain = (n: number) => String(+n.toFixed(1));
export const boostSay = (stat: BoostStat, k: number) => sayHtml(BOOST[stat][1], [{ from: "", to: stat === "hp" ? `+${plain(k)}` : `+${plain(k * 100)}%`, what: BOOST[stat][0] }]);
// What a rule of the night gives and what it takes: [number, of what] twice. The numbers are those of data/arcana.
export const ARCANA_BIG: Record<ArcanaId, [string, string, string, string]> = {
  glass: ["+60%", "DAMAGE", "-45%", "MAX HEALTH"], chain: ["60%", "BLAST ON CRITS", "-15%", "DAMAGE"], minibombs: ["18%", "LEAVE A BOMB", "-15%", "AREA"], overclock: ["35%", "FASTER SKILLS", "35%", "MORE PAIN"],
  static: ["20%", "HITS JUMP ON", "-12%", "SPEED"], coldblood: ["75%", "MORE TO THE SLOW", "-40%", "FIRE DAMAGE"], vampire: ["3", "HEALTH, 6 KILLS", "half", "HEALTH PICKUPS"], biggame: ["+90%", "TO THE BIG ONES", "-25%", "TO THE REST"],
  secondwind: ["Once", "BACK AT HALF", "-25", "MAX HEALTH"], magnetar: ["x3", "PICKUP RANGE", "-15%", "DAMAGE"], rushhour: ["+50%", "XP", "50%", "MORE OF THEM"], lucky: ["+20%", "CRIT CHANCE", "20%", "LESS WITHOUT"],
};
export const arcanaSay = (id: ArcanaId) => { const [a, b, c, d] = ARCANA_BIG[id]; return `${gainHtml([{ from: "", to: a, what: b }, { from: "", to: c, what: d, bad: true }])}<p class="say">${esc(arcanaShort(id))}</p>`; };
export const arcanaFull = (id: ArcanaId) => fullHtml(ARCANA[id].gain, `Price: ${esc(ARCANA[id].cost)}`);

/** A finger that stays on a card turns the text up, and lifting it then picks nothing. */
export function tellCards(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(".ecard").forEach((el) => {
    if (!el.querySelector(".ec-full")) return; let timer = 0, told = false, x = 0, y = 0;
    const off = () => { clearTimeout(timer); timer = 0; };
    el.addEventListener("pointerdown", (e) => { told = false; if (e.pointerType === "mouse") return; x = e.clientX; y = e.clientY; off(); timer = window.setTimeout(() => { told = true; root.querySelectorAll(".ecard.tell").forEach((o) => o !== el && o.classList.remove("tell")); el.classList.add("tell"); }, 380); });
    el.addEventListener("pointermove", (e) => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) off(); });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(ev, off);
    el.addEventListener("contextmenu", (e) => { if (told || timer) e.preventDefault(); });
    el.addEventListener("click", (e) => { if (!told) return; told = false; e.preventDefault(); e.stopImmediatePropagation(); }, true);
  });
}
