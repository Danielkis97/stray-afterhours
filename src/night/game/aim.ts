// Rules 4 (28.12.): what is aimed goes where the target is. A breath used to blow only left or right, a gun fired from the
// chest, and a few things were put down on the side one walked to instead of the side the crowd was on. All of it is part
// of the rules: only the run is read here, never the picture.
import type { Run } from "./run";
import type { Enemy, OwnedSkill } from "./types";

/** How fast a breather's head turns: a turn and a quarter in a second, so right about takes two fifths of one. */
export const TURN = Math.PI * 2.5;
const NEAR = 70; // it starts to turn towards somebody this much before the breath reaches
const wrap = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const turnTo = (from: number, to: number, most: number) => { const d = wrap(to - from); return wrap(Math.abs(d) <= most ? to : from + Math.sign(d) * most); };

/** Every step: the head (kept in data[0]) follows the nearest enemy, and goes back to the walking side when there is none. */
export function turnHead(run: Run, s: OwnedSkill, reach: number, dt: number): number {
  const e = run.nearest(run.px, run.py - 14, reach + NEAR), rest = run.lookFace < 0 ? Math.PI : 0;
  const to = e ? Math.atan2(e.y - e.r - (run.py - 16), e.x - run.px) : rest;
  return (s.data[0] = turnTo(s.data[0] ?? rest, to, TURN * dt));
}
/** Is the head on somebody, for a breath that is spent in one go? */
export const headOn = (run: Run, e: Enemy, ang: number) => Math.abs(wrap(Math.atan2(e.y - e.r - (run.py - 16), e.x - run.px) - ang)) < 0.3;

// Where a gun is held: height of the hand, how much higher when it points up and lower when down, and from there to the muzzle.
const GUNS = { seedgun: { h: 15.5, up: 7, down: 0, len: 13 }, snapshot: { h: 25.5, up: 9, down: 6, len: 10 } } as const;
/** The muzzle of a gun aimed at `e`, and the line from there to it. */
export function muzzle(run: Run, id: keyof typeof GUNS, e: Enemy): { x: number; y: number; a: number } {
  const g = GUNS[id], dx = e.x - run.px, tx = e.x, ty = e.y - e.r, side = Math.abs(dx) < 3 ? run.lookFace : dx > 0 ? 1 : -1;
  const a0 = Math.atan2(ty - (run.py - g.h), dx), s0 = Math.sin(a0);
  // The hand is a little out to the side, and higher when it points up. The line runs through it and the target.
  const hx = run.px + side * Math.min(5, Math.abs(dx)), hy = run.py - g.h + s0 * (s0 < 0 ? g.up : g.down);
  // Somebody closer than the hand is long is shot at from the chest, or the shot would start behind him.
  const near = Math.hypot(tx - hx, ty - hy) < g.len + 4, ox = near ? run.px : hx, oy = near ? run.py - 14 : hy, a = Math.atan2(ty - oy, tx - ox), l = near ? 4 : g.len;
  return { x: ox + Math.cos(a) * l, y: oy + Math.sin(a) * l, a };
}

/** Where something is put down `d` pixels ahead: towards the nearest enemy, before rules 4 on the side one looks to. */
export function ahead(run: Run, d: number, reach: number): { x: number; y: number } {
  const e = run.rules >= 4 ? run.nearest(run.px, run.py - 14, reach) : null; if (!e) return { x: run.face * d, y: 0 };
  const dx = e.x - run.px, dy = e.y - run.py, l = Math.hypot(dx, dy) || 1, k = Math.min(d, l) / l;
  return { x: dx * k, y: dy * k };
}
