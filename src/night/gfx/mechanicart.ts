// The picture side of game/mechanics: what a keeper's own mechanic looks like. One entry per keeper, called with the run
// and the screen, drawn after the light like the marks of the moves. Empty until somebody brings the first one.
import type { EnemyKind } from "../data/content";
import type { Run } from "../game/run";
import type { Enemy } from "../game/types";

type C = CanvasRenderingContext2D;
type At = (v: number) => number;
export type MechanicArt = { /** on the ground, under everybody */ ground?(c: C, run: Run, e: Enemy, X: At, Y: At, t: number): void; /** above the light */ front?(c: C, run: Run, e: Enemy, X: At, Y: At, t: number): void };
export const MECHANIC_ART: Partial<Record<EnemyKind, MechanicArt>> = {};
/** Called by the picture twice a frame, for every keeper who stands in the ring. */
export function mechanicArt(when: keyof MechanicArt, c: C, run: Run, X: At, Y: At, t: number) {
  for (const e of [run.boss, run.second]) if (e && !e.dead) MECHANIC_ART[e.kind]?.[when]?.(c, run, e, X, Y, t);
}
