import { ELEMENT_COLOR } from "../data/content";
import { hourAt } from "../data/smallhours";
import type { Run } from "./run";
import type { Enemy } from "./types";

// What the cards of the small hours do (rules 4, words and numbers in data/smallhours). Everything here asks first whether
// anybody holds the card: a night without one rolls no die for it.
/** The boosts go on for ever as well, so each one of a kind adds a little less than the one before. */
export const boostK = (n: number) => 8 / (8 + n);
export const SUGAR = 1.5, FROM = 60, EVERY = 4;

/** After the skills had their turn: whichever has just gone off may be ready again. */
export function again(r: Run, before: number[]) {
  const p = r.hourK("twice"); if (!p) return;
  r.skills.forEach((s, i) => { if (before[i] !== undefined && before[i] <= 0.0001 && s.cd > 0.25 && r.rng.chance(p)) { s.cd = 0.12; if (r.particles.length < 700) r.particles.push({ x: r.px, y: r.py - 40, vx: 0, vy: -20, life: 0.5, max: 0.5, color: "#c39bff", size: 1, kind: "text", text: "AGAIN", big: false }); } });
}
/** Somebody fell. */
export function fell(r: Run, e: Enemy) {
  if (e.def.structure || r.hourBusy) return; r.hourBusy = true; const was = r.src; r.src = "hours";
  const fuse = r.hourK("fuse"), chain = r.hourK("chain"), snack = r.hourK("snack"), bell = r.hourK("thirteen");
  if (fuse && !e.def.boss && r.rng.chance(fuse)) r.explode(e.x, e.y - 4, 34, 10 + r.level * 1.2, "fire", false);
  if (chain && (e.burnT > 0 || e.poisonT > 0) && r.rng.chance(chain)) {
    const near = r.enemies.filter((o) => o !== e && !o.dead && o.spawn <= 0 && !o.def.structure && Math.hypot(o.x - e.x, o.y - e.y) < 80).sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y) || p.id - q.id).slice(0, 2);
    for (const o of near) {
      if (e.burnT > 0) { o.burn = Math.max(o.burn, e.burn); o.burnT = Math.max(o.burnT, 3); } if (e.poisonT > 0) { o.poison = Math.max(o.poison, e.poison); o.poisonT = Math.max(o.poisonT, 3); }
      r.beams.push({ pts: [{ x: e.x, y: e.y - e.r }, { x: o.x, y: o.y - o.r }], life: 0.16, max: 0.16, color: ELEMENT_COLOR[e.burnT > 0 ? "fire" : "toxic"], width: 1 });
    }
  }
  if (snack && r.kills % 50 === 0) { r.heal(snack); r.particles.push({ x: r.px, y: r.py - 34, vx: 0, vy: -26, life: 0.8, max: 0.8, color: "#7ee08a", size: 1, kind: "text", text: "SNACK", big: false }); }
  if (bell && r.kills % 13 === 0) { r.ring(r.px, r.py - 4, 96, 380, bell, null, "#fff0b0", { knock: 220, width: 8 }); r.sound?.play("gong"); }
  r.src = was; r.hourBusy = false;
}
/** The dash of whoever leaves skid marks. */
export function skid(r: Run) {
  const k = r.hourK("brake"); if (!k) return;
  for (const e of r.enemies) { if (e.dead || e.spawn > 0 || e.def.structure || e.def.boss) continue; const dx = e.x - r.px, dy = e.y - r.py, d = Math.hypot(dx, dy); if (d > 22 + e.r) continue; if (e.slowT < 0.05) { const s = Math.sign(dx * -r.dashY + dy * r.dashX) || 1; e.vx += -r.dashY * s * 150; e.vy += r.dashX * s * 150; } e.slow = Math.max(e.slow, 0.5); e.slowT = Math.max(e.slowT, k); }
}
export { hourAt };
