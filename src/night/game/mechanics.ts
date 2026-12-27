// One mechanic of its own per keeper: the place to hook it in (rules 4). Everything is called from the fight itself, in the
// city, in nights under rules 4 only, so a mechanic never has to ask for the rules. What it wants to remember goes into
// `e.boss.own` (plain numbers); dice are `run.rng` and nothing else. The picture belongs in gfx/mechanicart, by the same key.
//
//   begin  the keeper stands in his ring and the intro is over
//   step   every tick while he lives, before his own brain
//   busy   true while the mechanic has him: his own brain rests this tick, nothing else does
//   turn   he turned to phase two, or took over from a fallen partner
//   fall   he fell (run.arena is still there)
//
// In a pair both have theirs; `run.duo` and game/pair.mayStrike tell whose turn it is.
import type { EnemyKind } from "../data/content";
import type { Run } from "./run";
import type { Enemy } from "./types";

export type Mechanic = {
  /** What the name card says about it, one short line. */ read?: string;
  begin?(run: Run, e: Enemy): void; step?(run: Run, e: Enemy, dt: number): void; busy?(run: Run, e: Enemy): boolean;
  turn?(run: Run, e: Enemy): void; fall?(run: Run, e: Enemy): void;
};
export const MECHANICS: Partial<Record<EnemyKind, Mechanic>> = {};
