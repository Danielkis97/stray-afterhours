import { SKILLS, type ClassId, type SkillId } from "./content";
import { STRAY_DEFS } from "../strays";

// Skill unlocks (owner 31.10.): every Stray starts with its first eight own skills (the signature and the seven it
// always had). The eight newer ones from its pack (src/night/strays) unlock one by one by playing that Stray, in
// pack order. The goals climb from "finish a run" to "reach wave 25", so a new Stray opens up over a few evenings.

// What the codex needs to know about a Stray's runs; kept in the profile per Stray (game/loot ClassRecord).
export type CodexStats = { bestWave: number; bosses: string[]; runs?: number; kills?: number; bestEvos?: number };
export type Goal = { text: string; have: (r: CodexStats) => number; need: number };

export const GOALS: Goal[] = [
  { text: "Finish a night", have: (r) => r.runs ?? (r.bestWave > 0 ? 1 : 0), need: 1 },
  { text: "Reach wave 5", have: (r) => r.bestWave, need: 5 },
  { text: "Take down 500 enemies", have: (r) => r.kills ?? 0, need: 500 },
  { text: "Defeat a boss", have: (r) => r.bosses.length, need: 1 },
  { text: "Evolve a skill in a run", have: (r) => r.bestEvos ?? 0, need: 1 },
  { text: "Reach wave 15", have: (r) => r.bestWave, need: 15 },
  { text: "Defeat 3 different bosses", have: (r) => r.bosses.length, need: 3 },
  { text: "Reach wave 25", have: (r) => r.bestWave, need: 25 },
];

// The Stray's own skills in codex order: signature, the always-open finds, then the pack skills that unlock.
export function ownSkills(cls: ClassId): { id: SkillId; goal: Goal | null }[] {
  const ids = Object.keys(SKILLS) as SkillId[];
  const sig = ids.filter((id) => SKILLS[id].signature === cls);
  const pack = new Set(Object.keys(STRAY_DEFS));
  const base = ids.filter((id) => SKILLS[id].only?.includes(cls) && !pack.has(id));
  const fresh = ids.filter((id) => SKILLS[id].only?.includes(cls) && pack.has(id));
  return [...sig, ...base].map((id) => ({ id, goal: null as Goal | null })).concat(fresh.map((id, i) => ({ id, goal: GOALS[Math.min(i, GOALS.length - 1)] })));
}
export const goalDone = (g: Goal | null, r: CodexStats) => !g || g.have(r) >= g.need;
// The skills a run may not offer yet: the pack skills whose goal is still open.
export function lockedSkills(cls: ClassId, r: CodexStats, all = false): SkillId[] {
  return all ? [] : ownSkills(cls).filter((s) => !goalDone(s.goal, r)).map((s) => s.id);
}
/** The skill whose goal is closest to done, or null when a Waker has them all. */
export function closest(cls: ClassId, rec: CodexStats): { id: SkillId; goal: Goal; have: number; left: number } | null {
  const open = ownSkills(cls).filter((s): s is { id: SkillId; goal: Goal } => !!s.goal && !goalDone(s.goal, rec)); let best: { id: SkillId; goal: Goal } | null = null, share = -1;
  for (const s of open) { const k = s.goal.have(rec) / s.goal.need; if (k > share + 1e-6) { share = k; best = s; } }
  return best && { ...best, have: Math.min(best.goal.have(rec), best.goal.need), left: open.length };
}
