// The book of the stories (data/quests): which step somebody is on, what has been found, what was decided. Rules and save
// only, no pictures and no town, so that a night, the journal and the tests can all read it. Everything in the save is
// optional: a save from before this simply has nobody waiting for anything yet.
import { ERRAND, ERRANDS, KEEPS, NIGHT_ITEMS, QUEST, QUESTS, isQuest, type ErrandId, type Find, type KeepId, type Quest, type QuestId, type Step, type Talk } from "../data/quests";
import { emptyWorld } from "../world/places";
import type { Profile } from "./loot";

export type QuestSave = {
  /** Index into the steps of a quest; as long as the list when the story is over. Missing: not taken yet. */
  at: Partial<Record<QuestId, number>>;
  /** What was decided, by quest. */
  pick: Partial<Record<QuestId, string>>;
  /** Everything found, asked or learned, as "quest:thing". */
  got: string[];
  /** The one that shows its marker, or none. */
  pin?: QuestId | null;
  /** Small counters: stops of a walk, pages read, best times. */
  n?: Record<string, number>;
  /** 1: one carries it, 2: done. */
  errands?: Partial<Record<ErrandId, 1 | 2>>;
  keep?: KeepId | null;
  /** People met in the middle of a night, by kind of mission: how often it went well (game/missions). */
  jobs?: Partial<Record<string, number>>;
};
const fresh = (): QuestSave => ({ at: {}, pick: {}, got: [] });
/** The part of the save that belongs to the stories; made on first use. */
export function bookOf(p: Profile): QuestSave { const b = (p.quests ??= fresh()); b.at ??= {}; b.pick ??= {}; b.got ??= []; return b; }

export type State = "new" | "on" | "done";
export function stateOf(p: Profile, id: QuestId): State { const at = p.quests?.at?.[id]; return at === undefined ? "new" : at >= QUEST[id].steps.length ? "done" : "on"; }
export function stepOf(p: Profile, id: QuestId): Step | null { const at = p.quests?.at?.[id]; return at === undefined ? null : QUEST[id].steps[at] ?? null; }
export const active = (p: Profile): Quest[] => QUESTS.filter((q) => stateOf(p, q.id) === "on");
export const finished = (p: Profile): Quest[] => QUESTS.filter((q) => stateOf(p, q.id) === "done");
export const pickOf = (p: Profile, id: QuestId): string | undefined => p.quests?.pick?.[id];
export const has = (p: Profile, id: QuestId, thing: string) => !!p.quests?.got?.includes(`${id}:${thing}`);
/** The steps one has gone or will go, without the way that was not taken. */
export const pathOf = (p: Profile, id: QuestId): Step[] => { const w = pickOf(p, id); return QUEST[id].steps.filter((s) => !s.only || s.only === w); };
/** What still waits at this step: the finds, or the people to ask. */
export const openFinds = (p: Profile, id: QuestId): Find[] => { const s = stepOf(p, id); return s?.kind === "find" ? s.finds.filter((f) => !has(p, id, f.id)) : []; };
export const openAsks = (p: Profile, id: QuestId): Talk[] => { const s = stepOf(p, id); return s?.kind === "ask" ? s.asks.filter((a) => !has(p, id, `ask-${a.who}`)) : []; };
/** How far a step is that wants several things: [have, need], or null. */
export function countOf(p: Profile, id: QuestId): [number, number] | null {
  const s = stepOf(p, id); if (s?.kind === "find" && s.need > 1) return [Math.min(s.need, s.finds.filter((f) => has(p, id, f.id)).length), s.need];
  if (s?.kind === "ask") return [s.asks.length - openAsks(p, id).length, s.asks.length];
  return null;
}
/** Who has to be talked to next in this story, and what about. */
export function talkOf(p: Profile, id: QuestId, who: string): Talk | null { const s = stepOf(p, id); return s?.kind === "talk" && s.talk.who === who ? s.talk : s?.kind === "ask" ? openAsks(p, id).find((a) => a.who === who) ?? null : null; }

const flag = (p: Profile, f: string) => { const w = (p.world ??= emptyWorld()); if (!w.seen.includes(f)) w.seen.push(f); };
export type Turn = { quest: QuestId; done: Step; next: Step | null; over: boolean };
export function begin(p: Profile, id: QuestId): boolean { const b = bookOf(p); if (b.at[id] !== undefined) return false; b.at[id] = 0; b.pin = id; return true; }
/** On to the next step that belongs to the chosen way. The end pays, and leaves its flags for everybody to talk about. */
export function advance(p: Profile, id: QuestId): Turn | null {
  const b = bookOf(p), q = QUEST[id], at = b.at[id], done = at === undefined ? undefined : q.steps[at]; if (at === undefined || !done) return null;
  let i = at + 1; while (i < q.steps.length && q.steps[i].only && q.steps[i].only !== b.pick[id]) i++;
  b.at[id] = i; const over = i >= q.steps.length;
  if (over) {
    p.caps += q.caps; flag(p, `q:${id}`); if (b.pick[id]) flag(p, `q:${id}-${b.pick[id]}`); flag(p, "q:one"); if (finished(p).length === QUESTS.length) flag(p, "q:wall");
    if (b.pin === id) b.pin = active(p)[0]?.id ?? null;
    const k = (Object.keys(KEEPS) as KeepId[]).find((k) => KEEPS[k].from === id); if (k && b.keep === undefined) b.keep = k;
  }
  return { quest: id, done, next: q.steps[i] ?? null, over };
}
export function choose(p: Profile, id: QuestId, what: string): void { bookOf(p).pick[id] = what; }
/** One thing found or one person asked. The turn when that was the last one needed, true when it only counts, false when it is not wanted. */
export function find(p: Profile, id: QuestId, thing: string): Turn | boolean {
  const b = bookOf(p), s = stepOf(p, id), k = `${id}:${thing}`; if (!s || b.got.includes(k)) return false;
  if (s.kind === "find" && s.finds.some((f) => f.id === thing)) { b.got.push(k); return s.finds.filter((f) => has(p, id, f.id)).length >= s.need ? advance(p, id)! : true; }
  if (s.kind === "ask" && s.asks.some((a) => `ask-${a.who}` === thing)) { b.got.push(k); return openAsks(p, id).length ? true : advance(p, id)!; }
  return false;
}
export const count = (p: Profile, k: string) => p.quests?.n?.[k] ?? 0;
export function setCount(p: Profile, k: string, v: number) { (bookOf(p).n ??= {})[k] = v; }
/** Finished stories in the order of the list, for the wall. */
export const keepsOf = (p: Profile): KeepId[] => (Object.keys(KEEPS) as KeepId[]).filter((k) => stateOf(p, KEEPS[k].from) === "done");

// ---------------------------------------------------------------- small things on the way
export const errand = (p: Profile, id: ErrandId): 0 | 1 | 2 => p.quests?.errands?.[id] ?? 0;
export const errandsDone = (p: Profile) => ERRANDS.filter((e) => errand(p, e.id) === 2).length;
export function setErrand(p: Profile, id: ErrandId, v: 1 | 2): boolean {
  const e = (bookOf(p).errands ??= {}); if ((e[id] ?? 0) >= v) return false; e[id] = v; if (v === 2) { p.caps += ERRAND[id].caps; flag(p, `e:${id}`); } return true;
}
export const carriedFor = (p: Profile, who: string): ErrandId | null => ERRANDS.find((e) => e.to === who && errand(p, e.id) === 1)?.id ?? null;

// ---------------------------------------------------------------- a night and the stories
/** What lies up in the city tonight because somebody down here needs it. Fixed when the night begins, so that its replay
 *  and a night that was put away find the same things in the same places. */
export function nightMask(p: Profile): number { let m = 0; for (const it of NIGHT_ITEMS) { const s = stepOf(p, it.quest); if (s?.kind === "night" && s.item.bit === it.bit) m |= 1 << it.bit; } return m; }
/** Only what is read of a run, so that a finished night and a test can both hand it in. */
export type NightReport = { stage: string; goldRats: number; missions?: { found: number; won: Partial<Record<string, number>> }; wave: number; tower?: { best: number } | null };
/** After a night: which stories went on. Whatever was found comes home, however the night ended. */
export function questRun(p: Profile, r: NightReport): Turn[] {
  const out: Turn[] = [], go = (id: QuestId) => { const t = advance(p, id); if (t) out.push(t); };
  for (const q of QUESTS) {
    const s = stepOf(p, q.id); if (!s) continue;
    if (s.kind === "night" && r.stage === "city" && (r.missions?.found ?? 0) & (1 << s.item.bit)) go(q.id);
    else if (s.kind === "rat" && r.goldRats > 0) go(q.id);
    else if (s.kind === "below" && r.stage === "depths" && r.wave >= s.room /* a room is a wave down there */) go(q.id);
    else if (s.kind === "clock" && r.stage === "tower" && (r.tower?.best ?? 0) >= s.floor) go(q.id);
  }
  for (const [k, n] of Object.entries(r.missions?.won ?? {})) if (n) { const j = (bookOf(p).jobs ??= {}); j[k] = (j[k] ?? 0) + n; }
  return out;
}
/** A save may come from a later or an earlier version: what nobody knows here is left alone, what is wrong is put right. */
export function mend(p: Profile): void {
  const b = p.quests; if (!b) return; bookOf(p);
  for (const k of Object.keys(b.at)) { const v = b.at[k as QuestId]; if (!isQuest(k)) continue; if (typeof v !== "number" || !(v >= 0)) delete b.at[k]; }
  if (b.pin && (!isQuest(b.pin) || stateOf(p, b.pin) !== "on")) b.pin = active(p)[0]?.id ?? null;
}
