// Two keepers at once (rules 4, data/pairs). They share what one of them would have alone: each has half the health of
// the place in the row, and they take turns. Whoever has just struck steps back and lets the other one, so there is never
// more than one attack to read. When one falls, the other goes on alone: he turns to phase two at once, wears the colour
// of the one who fell and brings the trick the other one would have shown.
// Nothing in here reads the moves themselves (handing one over is done in game/keeperfight).
import type { EnemyKind } from "../data/content";
import type { Pair } from "../data/pairs";
import type { Run } from "./run";
import type { Enemy } from "./types";

export type Duo = { pair: Pair; ids: [number, number]; kinds: [EnemyKind, EnemyKind]; /** whose turn it is, and whether he has begun */ turn: number; busy: boolean; t: number; /** who went first */ fell?: EnemyKind };
/** Seconds one of them may hold on to his turn without striking. */
const PATIENCE = 5, KEEP_OFF = 150;

export const duoOf = (run: Run, e: Enemy) => (run.duo && run.duo.ids.includes(e.id) ? run.duo : null);
export const other = (run: Run, e: Enemy) => { const o = e === run.boss ? run.second : run.boss; return o && o !== e && !o.dead ? o : null; };

/** May this keeper begin a move now? Alone always; in a pair only when it is his turn and nothing of the other one is under way. */
export const mayStrike = (run: Run, e: Enemy) => { const d = duoOf(run, e), o = d && other(run, e); return !d || !o || (d.turn === e.id && (o.state === 0 || o.state === 2)); };
/** Does this keeper turn to phase two now? Alone at half his health, in a pair when he is the last of the two. */
export const turnsNow = (run: Run, e: Enemy) => (duoOf(run, e) ? !other(run, e) && !!run.duo!.fell : e.hp < e.max * 0.5);
/** The line for it. */
export const turnLine = (run: Run, e: Enemy, line: string) => { const d = duoOf(run, e); return d?.fell ? d.pair.alone[d.kinds.indexOf(e.kind)] : line; };
/** Where he walks: to the player, or, while the other one has his turn, to the far side of the player and not too close. */
export function walkTo(run: Run, e: Enemy): { x: number; y: number } {
  const d = duoOf(run, e), o = d && other(run, e); if (!d || !o || d.turn === e.id) return { x: run.px, y: run.py };
  const a = Math.atan2(run.py - o.y, run.px - o.x), x = run.px + Math.cos(a) * KEEP_OFF, y = run.py + Math.sin(a) * KEEP_OFF;
  return Math.hypot(x - e.x, y - e.y) < 14 ? { x: e.x, y: e.y } : { x, y };
}

/** Once a tick: the turn passes on when a move is over, or when nothing came of it. */
export function duoStep(run: Run, dt: number) {
  const d = run.duo; if (!d) return; if (!run.boss && !run.second) { run.duo = null; return; }
  const a = [run.boss, run.second].find((e) => e && e.id === d.turn) ?? null, o = a && other(run, a);
  if (!a || a.dead) { const left = run.boss ?? run.second; if (left) d.turn = left.id; d.busy = false; return; }
  if (!o) return;
  d.t += dt; const acts = a.state !== 0 && a.state !== 9;
  if (d.busy ? !acts : d.t > PATIENCE && !acts) { d.busy = false; d.t = 0; d.turn = o.id; o.cd = Math.max(0.35, Math.min(o.cd, a.cd * 0.75)); return; }
  if (acts && !d.busy) { d.busy = true; d.t = 0; }
}

/** How a keeper gets about in his ring (rules 4): walls stop him, cars, benches and stalls do not, and what breaks, breaks. */
export function keeperMove(run: Run, e: Enemy, dx: number, dy: number) {
  if (run.rules < 4 || !run.arena?.floor || !e.def.boss) return run.col.move(e, dx, dy, e.r * 0.6);
  const w = run.walls, r = e.r * 0.6, x = e.x, y = e.y;
  // Somebody who came down in a tight spot gets out of it with his elbows in.
  const hit = w.move(e, dx, dy, w.circleBlocked(x, y, r) ? 3 : r);
  if (e.x !== x || e.y !== y) run.smash(e.x, e.y, e.r * 0.5);
  return hit;
}
