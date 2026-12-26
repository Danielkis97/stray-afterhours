// What is heard of somebody in the street. This only reads the run: nothing here writes to it or rolls its dice, so a
// night and its replay do not notice whether anybody listens.
import type { Sound } from "../core/audio";
import { T } from "../world/map";
import type { Enemy } from "./types";

type Heard = Pick<Enemy, "kind" | "x" | "y" | "elite">;
/** The voice of `e`, from its own side of the picture. */
export function voice(s: Sound, what: "wind" | "fall" | "fell", e: Heard) { s.at = e.x; s.play(`c:${what}:${e.kind}${e.elite && what !== "fell" ? ":e" : ""}`); s.at = null; }
/** Somebody is down: a keeper takes two seconds over it, whoever is in the picture has a voice of its own, and from
 *  outside it comes the small knock there always was. */
export function fallen(run: { sound: Sound | null; inView(x: number, y: number): boolean }, e: Enemy) {
  const s = run.sound; if (!s) return;
  if (e.def.boss) voice(s, "fell", e); else if (run.inView(e.x, e.y)) voice(s, "fall", e); else s.play("kill");
}
/** These say it themselves (game/ai, game/clockwork). */
export const SPEAKS = new Set<Enemy["kind"]>(["kettle", "conductor", "regulator"]);

const SOLE: Partial<Record<T, string>> = { [T.Grass]: "grass", [T.Yard]: "grass", [T.Litter]: "grass", [T.Soil]: "sand", [T.Sand]: "sand", [T.Gravel]: "gravel", [T.Rail]: "gravel", [T.Path]: "gravel", [T.Bridge]: "wood", [T.Grate]: "metal", [T.Tunnel]: "wet", [T.Mud]: "wet", [T.Water]: "wet", [T.Sewage]: "wet" };
/** One step on the ground `t`. Snow has its own voice already (game/life). */
export function step(s: Sound | null, t: T, wet: boolean, loud = 1) { if (!s || t === T.Snow) return; const on = SOLE[t] ?? "stone"; s.soft = loud; s.play(`c:step:${on === "stone" && wet ? "wet" : on}`); s.soft = 1; }
/** The player's own steps in a night: heard on an empty street, hardly any more once somebody is close. */
export function tread(run: { sound: Sound | null; px: number; py: number; enemies: Enemy[]; sky: string; stage: string; district: number }, t: T) {
  let near = 0; for (const e of run.enemies) if (!e.dead && Math.abs(e.x - run.px) < 170 && Math.abs(e.y - run.py) < 130 && ++near >= 8) break;
  // The tower: gratings in the works, boards in the belfry, stone above.
  step(run.sound, run.stage !== "tower" ? t : run.district === 0 ? T.Grate : run.district === 1 ? T.Bridge : T.Plaza, run.sky === "rain", 1 - near * 0.1);
}
