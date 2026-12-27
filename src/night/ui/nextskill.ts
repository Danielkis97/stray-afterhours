// Every Waker has eight skills of its own to earn, one goal each (data/codex). On the last page of a night stands what has just
// been earned, with what it does, and the one that is closest now: how far it is and what is still missing.
import "./nextskill.css";
import { closest, type CodexStats } from "../data/codex";
import { SKILLS, type ClassId, type SkillId } from "../data/content";
import { esc } from "./host";

export function nextSkillHtml(cls: ClassId, rec: CodexStats, fresh: SkillId[], icon: (n: number) => string): string {
  const n = closest(cls, rec), num = (v: number) => v.toLocaleString("en");
  const got = fresh.map((id, i) => `<div class="ns-new" style="--i:${i}"><img class="px" src="${icon(SKILLS[id].icon)}" alt=""/><div><small>NEW SKILL · DEALT FROM YOUR NEXT NIGHT ON</small><b>${esc(SKILLS[id].name)}</b><p>${esc(SKILLS[id].describe(1))}</p></div></div>`).join("");
  const next = n ? `<div class="ns-next"><img class="px" src="${icon(SKILLS[n.id].icon)}" alt=""/><div><small>NEXT SKILL${n.left > 1 ? ` · ${n.left} TO EARN` : " · THE LAST ONE"}</small><b>${esc(SKILLS[n.id].name)}</b></div><div class="ns-way"><span><i style="width:${Math.round((n.have / n.goal.need) * 100)}%"></i></span><small>${esc(n.goal.text)} · ${num(n.have)} / ${num(n.goal.need)}</small></div></div>` : "";
  return got || next ? `<div class="ns">${got}${next}</div>` : "";
}
