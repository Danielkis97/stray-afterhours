import { ELEMENTS, SKILLS, type Element } from "../data/content";
import type { Look } from "./hero";
import { HEROES } from "./heroes";

// How far the Stray has awakened, read off its build (drawing only, nothing feeds back into the run). The element with
// the most skill levels gives the colour; levels, evolutions and the ascension give the rank.
const COLS: Record<Element, [string, string, string]> = {
  fire: ["#fff3b0", "#ff9a3a", "#e8401e"], frost: ["#ffffff", "#7ad8ff", "#2a7ae0"], volt: ["#ffffff", "#c39bff", "#7a3aff"],
  toxic: ["#f4ffd0", "#8cf05a", "#2e9a3a"], cash: ["#fffbe0", "#ffd23a", "#d8861e"],
};
export const lookFor = (sp: string, rank: number, el: Element | "none" = "none"): Look => ({ rank, el, cols: el === "none" ? HEROES[sp].aura : COLS[el] });
/** What Street Cred shows on a Stray from the first second of a run: lit eyes at level 5, burning hair at level 10. */
export const credRank = (level: number) => (level >= 10 ? 2 : level >= 5 ? 1 : 0);

type Build = { classId: string; evos: number; skills: { id: keyof typeof SKILLS; level: number; evo: boolean }[]; cls: { start: string } };
export function lookOf(run: Build, base: number, prev?: Look): Look {
  const sum = {} as Record<Element, number>;
  for (const el of ELEMENTS) sum[el] = 0;
  let ascended = false;
  for (const s of run.skills) { const el = SKILLS[s.id].element; if (el) sum[el] += s.level + (s.evo ? 2 : 0); if (s.id === run.cls.start && s.level >= 7) ascended = true; }
  let el: Element | "none" = "none";
  for (const e of ELEMENTS) if (sum[e] >= 3 && (el === "none" || sum[e] > sum[el])) el = e;
  // the colour only changes when another element is clearly ahead, not on every tie
  if (prev && prev.el !== "none" && el !== prev.el && el !== "none" && sum[el] < sum[prev.el as Element] + 2) el = prev.el as Element;
  const best = el === "none" ? 0 : sum[el], rank = Math.max(base, ascended || run.evos >= 2 ? 3 : best >= 10 || run.evos >= 1 ? 2 : best >= 4 ? 1 : 0);
  return prev && prev.rank === rank && prev.el === el ? prev : lookFor(run.classId, rank, el);
}
