// The first hour of the nights: what the hidden things in the city are, said once and at the moment it matters. The list
// beside the map in pictures and plain words, the voices of the pirate radios, and the tips for the first hand of cards,
// the first evolution, the first fusion and the first arcana. Words, pictures and sound only: no rule knows about it.
import { ARCANA } from "../data/arcana";
import { SKILLS, type SkillId } from "../data/content";
import { icon } from "../gfx/icons";
import { nearestRadio, obPic, type ObKind } from "../gfx/objart";
import { MARK_COLOR } from "../game/landmarks";
import type { Run } from "../game/run";
import type { Objective } from "../game/types";
import { esc } from "./host";
import { workLine, workTips } from "./deeds";

type Buff = NonNullable<Objective["buff"]>;
// ---------------------------------------------------------------- the list beside the map
/** What a radio does to everybody out there, without a number. */
const DOES: Record<Buff, string> = { damage: "hit harder", hp: "last longer", speed: "run faster" };
export function cityList(run: Run): string {
  const pics = (k: ObKind) => run.objectives.filter((o) => o.kind === k).map((o) => `<img src="${obPic(k, o.done ? "done" : run.isRevealed(o.x, o.y) ? "near" : "far")}" alt="${o.done ? "done" : run.isRevealed(o.x, o.y) ? "found" : "not found yet"}"/>`).join("") || "–";
  const all = (k: ObKind) => run.objectives.some((o) => o.kind === k) && run.objectives.filter((o) => o.kind === k).every((o) => o.done), line = (label: string, v: string, done = false) => `<div class="${done ? "done" : ""}"><span>${label}</span><b>${v}</b></div>`;
  const air = (["damage", "hp", "speed"] as Buff[]).filter((b) => run.objectives.some((o) => o.kind === "radio" && !o.done && o.buff === b)).map((b) => DOES[b]);
  return workLine(run) + line("Radios", pics("radio"), all("radio")) + (air.length ? `<p class="ob-air">On the air: enemies ${air.length > 1 ? `${air.slice(0, -1).join(", ")} and ${air[air.length - 1]}` : air[0]}.</p>` : "")
    + line("Mortars", pics("mortar"), all("mortar")) + line("Hideouts", pics("hideout"), all("hideout"))
    + line("Landmarks", run.marks.list.map((m) => `<img src="${obPic("mark", m.woken || run.isRevealed(m.x, m.y) ? "near" : "far", m.woken || run.isRevealed(m.x, m.y) ? MARK_COLOR[m.kind] : "")}" class="${m.woken ? "" : "rest"}" alt=""/>`).join(""), run.marks.woken === 5)
    + line("Shrines used", String(run.objectives.filter((o) => o.kind === "shrine" && o.used).length)) + line("Rerolls", String(run.rerolls));
}

// ---------------------------------------------------------------- the radios speak
type Station = { name: string; color: string; hello: string; near: string; last: string };
export const STATIONS: Record<Buff, Station> = {
  damage: { name: "Knuckle FM", color: "#ff6a5a", hello: "This one goes out to all of you with teeth. Use them.", near: "Somebody is at my mast. Would somebody else please bite them?", last: "And after the break, a song about brea" },
  hp: { name: "Thick Hide Radio", color: "#ffb04a", hello: "Breathe in. That did not hurt. Nothing hurts. Good vermin.", near: "There is a visitor. Stay calm. Stand in the way.", last: "Repeat after me: nothing can hur" },
  speed: { name: "Radio Hurry", color: "#8af4ff", hello: "Legs, legs, legs! Nobody asked you where!", near: "They are here they are here run at them run!", last: "Faster! Faster! Fas" },
};
export type AirHost = { say(text: string, life: number, make: () => HTMLElement): void; radio(near: number, side: number, voice: number): void; cue(): void };
const FIRST_WORD = 13, PAUSE = 7, EAR = 460;
type Air = { next: number; said: Set<Objective>; met: Set<Objective>; off: Set<Objective> };
const airs = new WeakMap<Run, Air>();
const card = (s: Station, small: string, text: string) => () => {
  const el = document.createElement("div"); el.className = "intel-card frame word radio"; el.style.setProperty("--c", s.color);
  el.innerHTML = `<img src="${obPic("radio", small === "OFF THE AIR" ? "done" : "near")}" alt=""/><div><small>${small}</small><b>${esc(s.name)}</b><span>"${esc(text)}"</span></div>`; return el;
};
/** Once a picture: whoever is closest speaks first, complains when you stand at the mast, and stops in the middle of a word. */
export function radioStep(run: Run, h: AirHost) {
  const n = run.phase === "play" ? nearestRadio(run) : null, b = n?.o.buff; let a = airs.get(run); if (!a) airs.set(run, (a = { next: Math.max(FIRST_WORD, run.time + 4), said: new Set(), met: new Set(), off: new Set(run.objectives.filter((o) => o.done)) }));
  h.radio(n ? Math.max(0, 1 - n.d / EAR) : 0, n ? (n.o.x - run.px) / 200 : 0, b ? (["hp", "damage", "speed"] as Buff[]).indexOf(b) : 0);
  if (run.phase !== "play") return;
  for (const o of run.objectives) if (o.kind === "radio" && o.done && !a.off.has(o)) { a.off.add(o); a.next = run.time + PAUSE; const s = STATIONS[o.buff!]; h.say(s.name + "off", 5200, card(s, "OFF THE AIR", s.last)); }
  if (!n || !b || run.boss || run.bossIntro > 0 || run.time < a.next) return; const s = STATIONS[b];
  if (n.d < 190 && !a.met.has(n.o)) { a.met.add(n.o); a.said.add(n.o); a.next = run.time + PAUSE; h.say(s.name + "near", 5200, card(s, "PIRATE RADIO", s.near)); }
  else if (!a.said.has(n.o)) { a.said.add(n.o); a.next = run.time + PAUSE; h.cue(); h.say(s.name, 5600, card(s, `ON THE AIR · THEY ${DOES[b].toUpperCase()}`, s.hello)); }
}

// ---------------------------------------------------------------- tips
/** In the fight, in the bar at the bottom like the others. */
export function cityTips(r: Run, tip: (id: string, html: string) => void) {
  if (r.indoors || r.boss) return; const near = (o: Objective, d: number) => !o.done && Math.hypot(o.x - r.px, o.y - r.py) < d, pic = (k: ObKind) => `<img class="px" src="${obPic(k, "near")}" alt=""/>`;
  if (r.time > FIRST_WORD && nearestRadio(r)) tip("radio", `${pic("radio")}A <b>pirate radio</b> makes every enemy tougher. Follow the <b class="air">pink arrow</b> and smash the mast.`);
  workTips(r, tip);
  if (r.objectives.some((o) => o.kind === "mortar" && near(o, 290))) tip("mortar", `${pic("mortar")}A <b>mortar</b> has you in range. The shell comes down in the circle, so step out of it. Then go and break the tube.`);
  if (r.objectives.some((o) => o.kind === "hideout" && near(o, 270))) tip("hideout", `${pic("hideout")}A <b>gang hideout</b>. The two towers drop shrine keys, the stash drops a chest. It wakes up when you come close.`);
}
export type PageTip = { id: string; pics: string[]; html: string };
/** Above the cards: what is on the table for the first time. The rarest thing speaks. */
export function handTip(r: Run, green: boolean): PageTip | null {
  const has = (f: (c: { type: "skill"; id: SkillId; evo: boolean; fuse?: boolean }) => boolean) => { for (const c of r.choices) if (c.type === "skill" && f(c as never)) return c.id; return null; }, name = (id: SkillId) => `<b>${esc(SKILLS[id].name)}</b>`;
  const fuse = has((c) => !!c.fuse); if (fuse) { const [a, b] = SKILLS[fuse].fusion!; return { id: "c-fuse", pics: [icon(SKILLS[a].icon), icon(SKILLS[b].icon)], html: `${name(a)} and ${name(b)} belong together. The fusion makes them one skill, frees a slot and costs no evolution.` }; }
  const evo = has((c) => c.evo); if (evo) return { id: "c-evo", pics: [icon(SKILLS[evo].icon)], html: `${name(evo)} has learned all it can. The gold card evolves it into <b>${esc(SKILLS[evo].evo.name)}</b>, which is far stronger. You get two of these a night.` };
  return green ? { id: "c-first", pics: [icon(SKILLS[r.skills[0].id].icon)], html: "Take one. Skills fire on their own. The same card again makes a skill stronger, and after level 5 it can <b>evolve</b>." } : null;
}
export const arcanaTip = (r: Run): PageTip => ({ id: "c-arcana", pics: [icon(ARCANA[r.arcanaChoices[0]].icon)], html: "An arcana is a rule for the <b>rest of the night</b>. The upper line is what you gain, the lower line is what it costs. Both count." });
export const pageTip = (t: PageTip) => `<div class="page-tip" data-tip="${t.id}"><i>TIP</i>${t.pics.map((p) => `<img class="px" src="${p}" alt=""/>`).join("")}<span>${t.html}</span></div>`;
/** The cards are laid out to the last line of the window. Where the tip does not fit on top of them the headline makes room, and then the tip gets small. */
export function fitTip() {
  const page = document.querySelector<HTMLElement>(".levelup:has(.page-tip)"), box = document.getElementById("overlay"), foot = page?.querySelector(".modal-actions"); if (!page || !box || !foot) return;
  page.classList.remove("tight", "tighter"); for (const c of ["tight", "tighter"]) if (foot.getBoundingClientRect().bottom + box.scrollTop > box.clientHeight - 6) page.classList.add(c);
}
