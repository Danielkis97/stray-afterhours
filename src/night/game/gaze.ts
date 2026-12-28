// Where the figure looks while it shoots. Walking turned it away from what it aimed at: the shot went back, the gun went on
// ahead. The skills leave a note of what they last aimed at, only the drawing reads it, the rules never do.
import type { Run } from "./run";
import type { Shot } from "./types";
import { SKILLS, CLASSES } from "../data/content";

/** `a` the way it aims on the street, `side` where the figure turns to, `t` when, `every` how long since the time before. */
export type Aim = { a: number; side: 1 | -1; t: number; every: number; own: boolean };
const notes = new WeakMap<object, Aim>(); // one for each set of skills: former selves in the Tower carry their own
let shots = 0, parts = 0, beams = 0, cast = 0, face = 1;
const known = new WeakSet<Shot>();
let x = 0, y = 0, n = 0;
const add = (dx: number, dy: number) => { const l = Math.hypot(dx, dy); n++; if (l > 0) { x += dx / l; y += dy / l; } };
/** The way of one shot, if it left the figure's own hands: turrets, pets and grills shoot for themselves. */
function count(run: Run, s: Shot, far: number) {
  known.add(s); const cy = run.py - 14, lob = s.flight !== undefined && s.sx !== undefined;
  if (s.hostile || s.drop || s.damage <= 0 || Math.hypot((lob ? s.sx! : s.x) - run.px, (lob ? s.sy! : s.y) - cy) > far) return;
  if (s.target && !s.target.dead) add(s.target.x - run.px, s.target.y - s.target.r - cy); else if (lob) add(s.tx! - run.px, s.ty! - cy); else if (Math.hypot(s.vx, s.vy) > 40) add(s.vx, s.vy);
}
/** Once before all skills: volleys whose later shots were on a timer. */
export function lateAims(run: Run) {
  let id = "";
  for (const s of run.shots) if (s.t < 0.02 && !s.hostile && !known.has(s)) { if (s.src !== id) { settle(run, id); id = s.src ?? ""; } count(run, s, 22); }
  settle(run, id);
}

/** Before a skill has its turn. */
export function markAim(run: Run) { shots = run.shots.length; parts = run.particles.length; beams = run.beams.length; cast = run.castT; face = run.face; }

/** After it: did it aim at something, and where? Rings and shots to all sides are no aim. */
export function noteAim(run: Run, id: string) {
  if (!id) return;
  const cy = run.py - 14;
  if (id === "breath" || id === "breathmint") { if (!(run.castT > cast)) return; const a = run.skill(id as never)?.data[0] ?? 0; add(Math.cos(a), Math.sin(a)); }
  else {
    for (let i = shots; i < run.shots.length; i++) count(run, run.shots[i], 34);
    if (!n && run.castT > cast) {
      for (let i = parts; i < run.particles.length; i++) { const p = run.particles[i]; if (p.kind === "slash" && (p.arc ?? 9) < 4 && Math.hypot(p.x - run.px, p.y - cy) < 20) add(Math.cos(p.angle ?? 0), Math.sin(p.angle ?? 0)); }
      for (let i = beams; !n && i < run.beams.length; i++) { const p = run.beams[i].pts, q = p[p.length - 1]; if (Math.hypot(p[0].x - run.px, p[0].y - cy) < 24) add(q.x - run.px, q.y - cy); }
      if (!n && run.face !== face) add(run.face, 0);
    }
  }
  settle(run, id);
}
function settle(run: Run, id: string) {
  const vx = x, vy = y, m = n; x = y = n = 0; if (!m || Math.hypot(vx, vy) < m * 0.5) return;
  const own = SKILLS[id as keyof typeof SKILLS]?.signature === run.classId || CLASSES[run.classId]?.start === id, was = notes.get(run.skills);
  if (was && was.own && !own && run.time - was.t < hold(was)) return; // the own weapon comes first
  const a = Math.atan2(vy, vx), side = Math.abs(Math.cos(a)) > 0.17 ? (vx > 0 ? 1 : -1) : was && run.time - was.t < 1 ? was.side : run.lookFace > 0 ? 1 : -1;
  notes.set(run.skills, { a, side, t: run.time, every: was && was.own === own && run.time - was.t < 2 ? run.time - was.t : own ? SKILLS[id as keyof typeof SKILLS]?.cooldown ?? 9 : 9, own });
}
/** A quick weapon keeps the figure turned from shot to shot; after a slow one it looks ahead again once the swing is over. */
const hold = (n: Aim) => (n.own && n.every < 0.65 ? Math.max(0.3, n.every * 1.3) : 0.36);
export function gazeOf(run: Run, skills: object = run.skills): Aim | null { const n = notes.get(skills); return n && Math.abs(run.time - n.t) < hold(n) ? n : null; } // a picture is drawn a little before the last step, so the clock may stand before the note
