// Everything the page says about a keeper: who is on the way (the wave panel, the radio), the line on the name card and
// the two of a pair on it, the two bars of a pair, and what the border of the ring does the first time one meets it.
// Words, pictures and sound only: no rule knows about it. The line is drawn with the dice of the picture, never those of
// the night, and the one that came last does not come again.
import { kept } from "../core/store";
import { ENEMIES, type EnemyKind } from "../data/content";
import { ENTRANCES, RADIO_TWO } from "../data/entrances";
import { AIR_TEXT } from "../game/airs";
import { BOSSES } from "../game/bossdefs";
import { MECHANICS } from "../game/mechanics";
import type { Run } from "../game/run";
import { airOf } from "../gfx/airart";
import { bossRig, type Box } from "../gfx/bossrig";
import { obPic } from "../gfx/objart";
import { onTheWay } from "../gfx/omens";
import { aheadPic } from "./aheadart";
import { esc } from "./host";

const $1 = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
// ---------------------------------------------------------------- the line
const LAST = "stray-night-keeperlines";
let last: Record<string, number> | null = null;
/** One of `list`, not the one of last time. Remembered over nights, per keeper. */
function fresh(key: string, list: string[]) {
  if (!list.length) return ""; if (!last) try { last = JSON.parse(kept.read(LAST) ?? "{}") as Record<string, number>; } catch { last = {}; }
  const was = last![key] ?? -1, i = list.length < 2 ? 0 : (was + 1 + Math.floor(Math.random() * (list.length - (was < 0 ? 0 : 1)))) % list.length; last![key] = i; kept.write(LAST, JSON.stringify(last)); return list[i];
}
export const entranceLine = (kind?: EnemyKind) => (kind ? fresh(kind, ENTRANCES[kind]?.say ?? []) : "");

// ---------------------------------------------------------------- the card
/** What the banner after the card says: how the ring is closed, and what one has to know about it. */
export const ringWords = (run: Run | null) => { const k = run && airOf(run), T = AIR_TEXT[k || "fire"]; return run?.arena?.hall ? { card: "THE GATES FALL SHUT", read: "" } : { card: T.card, read: run?.arena?.air ? T.read : "" }; };
/** The game only he plays (game/mechanics), for the card. Two at once have none until one of them has fallen. */
export const ownGame = (run: Run | null) => (run?.boss && run.turnNow && !run.duo ? MECHANICS[run.boss.kind] : undefined);
/** Two of them on one card, at whole pixels: the first in front on the right, the second a step behind on the left, face to
 *  face. Returns a painter, or null as long as somebody has no pictures. */
export function twoOnStage(cv: HTMLCanvasElement, who: [EnemyKind, EnemyKind], anims: string[], ms: number): ((t: number) => void) | null {
  const rigs = who.map((k) => bossRig(k, 0)); if (!rigs[0] || !rigs[1]) return null; const [A, B] = rigs as [NonNullable<(typeof rigs)[0]>, NonNullable<(typeof rigs)[0]>], sa = A.reach(["idle"], 0), sb = B.reach(["idle"], 0); if (!sa || !sb) return null;
  const tall = innerHeight > innerWidth, gap = Math.round((sa.w + sb.w) * 0.4), W = sa.w + sb.w + 120, up = 178, H = up + 8, whole = gap + (sa.w + sb.w) / 2, k = Math.max(1, Math.min(Math.floor((innerHeight * (tall ? 0.36 : 0.58)) / Math.max(sa.h, sb.h)), Math.floor((innerWidth * (tall ? 0.92 : 0.6)) / whole)));
  cv.width = W; cv.height = H; cv.style.width = `${W * k}px`; cv.style.height = `${H * k}px`; cv.style.margin = `0 ${tall ? 0 : Math.round(gap * k * 0.34)}px ${-8 * k}px 0`;
  const c = cv.getContext("2d")!, mid = (s: Box) => s.x + s.w / 2, feet = (s: Box) => s.y + s.h, listA = anims.filter((a) => A.has(a)), listB = anims.filter((a) => B.has(a)); let shown = "";
  return (t) => {
    // They act one after the other, as they will out there.
    const at = (l: string[], off: number) => { const per = ms / l.length, i = Math.max(0, Math.min(l.length - 1, Math.floor((t - off) / per))); return { a: l[i], s: Math.max(0, t - off - i * per) / 1000 }; }, qa = at(listA, 0), qb = at(listB, ms * 0.22), ka = A.at(qa.a, qa.s).k, kb = B.at(qb.a, qb.s).k, key = `${qa.a}${ka}|${qb.a}${kb}`;
    if (key === shown) return; shown = key; c.clearRect(0, 0, W, H);
    c.drawImage(B.frame(qb.a, kb), Math.round(W / 2 - gap / 2 - mid(sb)), up - feet(sb) - 5);
    c.save(); c.translate(Math.round(W / 2 + gap / 2), 0); c.scale(-1, 1); c.drawImage(A.frame(qa.a, ka), Math.round(-mid(sa)), up - feet(sa)); c.restore();
  };
}

// ---------------------------------------------------------------- the bars of a pair
/** One bar for each, in his colour; who has fallen stays there, struck out. */
export function pairBar(run: Run) {
  const el = $1("boss"), d = run.duo; el.classList.toggle("duo", !!d); if (!d) return;
  let box = el.querySelector<HTMLElement>(".duo-bars"); if (!box) { box = document.createElement("div"); box.className = "duo-bars"; el.append(box); }
  const key = d.pair.id; if (box.dataset.pair !== key) { box.dataset.pair = key; box.innerHTML = d.kinds.map((k) => `<div style="--c:${BOSSES[k]?.color ?? "#8cf05a"}"><b>${esc(ENEMIES[k].name)}</b><div class="bar"><i></i></div></div>`).join(""); }
  $1("boss-name").textContent = d.pair.name.toUpperCase(); $1("boss-title").textContent = d.fell ? "One left" : "Two at once";
  d.ids.forEach((id, i) => { const e = [run.boss, run.second].find((q) => q?.id === id && !q.dead), cell = box!.children[i] as HTMLElement; cell.classList.toggle("fell", !e); cell.classList.toggle("turn", !!e && !d.fell && d.turn === id); (cell.querySelector("i") as HTMLElement).style.transform = `scaleX(${e ? Math.max(0, e.hp / e.max) : 0})`; });
}

// ---------------------------------------------------------------- somebody is on the way
export type AheadHost = { met(k: EnemyKind): boolean; say(text: string, life: number, make: () => HTMLElement): void; cue(): void };
let shown = "", told = "";
/** Whether the wave panel counts down to a keeper. */
export const soon = (run: Run) => (run.rules >= 4 && run.stage === "city" ? !!onTheWay(run) : (run.wave + 2) % 5 === 0);
/** Once a picture. Under the wave: his shape, his name if one has met him before, and what the air is like already. */
export function ahead(run: Run, h: AheadHost) {
  const el = $1("ahead"), t = run.phase === "play" || run.phase === "levelup" || run.phase === "paused" ? onTheWay(run) : null; el.classList.toggle("hidden", !t); if (!t) { shown = ""; return; }
  const who = t.pair ? [...t.pair.who] : [t.kind], known = who.every((k) => h.met(k)), key = `${run.seed}:${t.n}:${t.wave}:${known}`;
  if (key !== shown) { shown = key; el.style.setProperty("--c", BOSSES[who[0]]?.color ?? "#8cf05a"); el.dataset.air = t.air; const pic = aheadPic(who, BOSSES[who[0]]?.color ?? "#8cf05a", t.air), say = document.createElement("span"); say.innerHTML = `<b>${known ? esc(t.pair?.name ?? ENEMIES[t.kind].name) : t.pair ? "Two of them" : "Somebody big"}</b><small>${esc(AIR_TEXT[t.air].hint)}</small>`; el.replaceChildren(pic, say); }
  if (run.waveT < 9 || told === key || run.phase !== "play" || run.law?.has("staff")) return; told = key;
  const line = t.pair ? fresh("two", RADIO_TWO) : fresh(`r:${t.kind}`, ENTRANCES[t.kind]?.radio ?? []); if (!line) return;
  h.cue(); h.say(`ahead${key}`, 6000, () => { const c = document.createElement("div"); c.className = "intel-card frame word radio"; c.style.setProperty("--c", BOSSES[who[0]]?.color ?? "#ffd25c"); c.innerHTML = `<img src="${obPic("radio", "near")}" alt=""/><div><small>LOWBELL RADIO</small><b>On the way</b><span>"${esc(line)}"</span></div>`; return c; });
}

// ---------------------------------------------------------------- the first time
/** In the bar at the bottom like every other first word: what this border does, and how a pair works. */
export function ringTips(run: Run, tip: (id: string, html: string) => void) {
  const k = airOf(run), air = run.arena?.air; if (!run.boss || run.bossIntro > 0 || !air) return;
  if (k !== "fire" && air.t > 1.2) tip(`air-${k}`, { fog: "The <b>fog</b> lets nobody out. Walk into it and you come out on the other side of the ring. When the horn blows it lifts for a moment.", dark: "A <b>power cut</b>. Four lamps have some light left: stand by one until the ring round your feet is full, and it flares. That stops a keeper for a moment. The cable is live.", flood: "<b>High water</b>. The dashed line shows how far the tide comes in. It goes out again. The water pulls and hurts.", cordon: "The <b>cordon</b>. The tape throws you back into the ring and the city takes caps for it. A keeper who runs into it gets tangled up." }[k!]);
  for (const e of [run.boss, run.second]) { const m = e?.boss?.own?.on ? MECHANICS[e.kind] : undefined; if (m) tip(`own-${e!.kind}`, `<b>${m.name}</b>. ${m.read}`); }
  if (run.duo && !run.duo.fell && air.t > 3) tip("pair", "<b>Two at once</b>. They take turns, so watch whoever has just moved. When one falls, the other gets angry and takes over a trick of the first.");
}
