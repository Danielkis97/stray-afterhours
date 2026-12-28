// What the player sees of waking the twelve (rules in game/wake): the two ways on the statue and on the class page, and on the
// last page of a night who woke up, or how far the next one is. Nothing of it is ever shown while all twelve are awake.
import "./waking.css";
import { CLASSES, type ClassId } from "../data/content";
import { ULTIMATES } from "../game/ultimates";
import { isUnlocked, nearest, SLEEPERS, stepsOf, UNLOCKS, type Gates, type WayMark, type Step, type Where } from "../game/wake";
import type { Profile } from "../game/loot";
import type { Note } from "../game/quests";
import { headshot } from "../gfx/species";
import { pixelSign } from "../gfx/icons";
import type { Species } from "../../model";
import { esc } from "./host";

const PLACE: Record<Where, [name: string, color: string]> = {
  city: ["Up top", "#ffb45a"], harbour: ["The harbour", "#5ad8e8"], work: ["The night's work", "#ffd25c"], game: ["Keepers' games", "#ff8a6a"],
  story: ["A story", "#c39bff"], depths: ["The Depths", "#6ad8a0"], tower: ["The Tower", "#e8b46a"],
};
const LOCK = `<img class="px sign" src="${pixelSign("lock")}" alt=""/>`;
const name = (s: Species) => CLASSES[s as ClassId].title, num = (n: number) => n.toLocaleString("en");
const face = (s: Species, n: number) => headshot(s, n).toDataURL();
const bar = (q: Step) => `<span class="wk-bar"><i style="width:${Math.round(q.share * 100)}%"></i></span><em>${num(q.have)} / ${num(q.need)}</em>`;
/** Why nobody can go this way yet. */
const note = (q: Step) => (q.shut === "asleep" ? `${name(q.way.as!)} is still asleep as well.` : q.shut === "gate" ? "That gate is still shut." : "");
/** Both ways, each with its place, what to do and how far it is. */
export const waysHtml = (p: Profile, s: Species, open: Gates) => `<div class="wk-ways">${stepsOf(p, s, open).map((q) => `<div class="wk-way${q.shut ? " shut" : ""}" style="--c:${PLACE[q.way.where][1]}"><small>${PLACE[q.way.where][0]}</small><p>${esc(q.way.goal)}${q.shut ? ` <i>${esc(note(q))}</i>` : ""}</p>${bar(q)}</div>`).join("")}</div>`;
/** The line at the foot of a statue. */
export const statueHtml = (p: Profile, s: Species, open: Gates) => `${LOCK} <b>${esc(name(s))}</b> · still asleep${waysHtml(p, s, open)}`;
export const STATUE_HINT = "Either of the two opens these eyes.";
/** The class page of somebody who cannot go out yet. */
export const sleeperPanel = (p: Profile, s: Species, open: Gates) => `<div class="wk-panel"><b>${LOCK} STILL ASLEEP</b><span>Two ways to wake ${esc(name(s))}. One is enough.</span>${waysHtml(p, s, open)}</div>`;
/** In the Codex, one line. */
export function sleeperLine(p: Profile, s: Species, open: Gates) { const q = stepsOf(p, s, open).filter((x) => !x.shut).sort((a, b) => b.share - a.share)[0] ?? stepsOf(p, s, open)[0]; return `STILL ASLEEP · ${esc(q.way.goal.toUpperCase())} · ${num(q.have)}/${num(q.need)}`; }

/** The last page of a night: who opened their eyes, and who is next. */
export function wakeReport(p: Profile, fresh: Species[], open: Gates, was: WayMark): string {
  const left = SLEEPERS.filter((s) => !isUnlocked(p, s)).length, q = nearest(p, open, was);
  const up = fresh.map((s, i) => `<div class="wk-new" style="--c:${ULTIMATES[s as ClassId].color};--i:${i}"><img src="${face(s, 32)}" alt=""/><div><small>SOMEBODY WOKE UP IN THE HALL</small><b>${esc(name(s))}</b><p>${esc(UNLOCKS[s]!.woke)}</p></div></div>`).join("");
  const next = q ? `<div class="wk-next" style="--c:${PLACE[q.way.where][1]}"><img src="${face(q.who, 32)}" alt=""/><div><small>STILL ASLEEP${left > 1 ? ` · ${left} IN THE HALL` : " · THE LAST ONE"}</small><b>${esc(name(q.who))}</b></div><div class="wk-how"><p>${esc(q.way.goal)}</p>${bar(q)}${q.more ? `<u>+${num(q.more)} tonight</u>` : ""}</div></div>` : "";
  return up || next ? `<div class="wk">${up}${next}</div>` : "";
}
/** The same down in the town, after a fish or the end of a story; an old save may bring several at once. */
export function wokeNote(up: Species[]): Note {
  const names = up.map(name), all = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
  return { kind: "word", over: "SOMEBODY WOKE UP IN THE HALL", color: up.length > 1 ? "#ffd25c" : ULTIMATES[up[0] as ClassId].color, title: up.length > 3 ? `${up.length} Wakers` : all, text: up.length > 1 ? `You had earned ${up.length > 3 ? all : up.length > 2 ? "all of them" : "both of them"} already. They stand in the Hall and pretend that nothing happened.` : `${UNLOCKS[up[0]]!.woke} Go and say hello.` };
}
