// What is heard of somebody in the street. This only reads the run: nothing here writes to it or rolls its dice, so a
// night and its replay do not notice whether anybody listens.
import type { Sound } from "../core/audio";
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
