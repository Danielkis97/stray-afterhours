// How a street enemy moves in the picture: it crouches while it really aims, strikes when the blow really leaves, holds the
// strike through a charge, and its legs go as fast as the ground passes under them. Looks only: this reads the enemy and
// never writes to it, so a run and its replay do not notice.
import { SPEAKS } from "./ears";
import type { Enemy } from "./types";

type Foe = Pick<Enemy, "id" | "kind" | "x" | "y" | "vx" | "vy" | "r" | "t" | "cd" | "state" | "tell" | "freeze" | "stun" | "def" | "anim" | "elite">;
type Seen = { x: number; y: number; at: number; step: number; slow: number; aim: boolean; rel: number; bite: number; /** it has been heard winding up */ said?: boolean };
/** What a wind-up runs on: the timer it counts down, from how much, and in which state (none: whenever `tell` is on). */
type Wind = { on: "t" | "cd"; from: number; state?: number; go?: number };
export const WINDS: Partial<Record<Enemy["kind"], Wind>> = {
  hound: { on: "t", from: 0.5, state: 1, go: 2 }, skater: { on: "t", from: 0.7, state: 1, go: 2 }, seagull: { on: "t", from: 0.6, state: 1, go: 2 }, lamprey: { on: "t", from: 0.75, state: 1, go: 2 },
  catcher: { on: "t", from: 0.7, state: 1 }, chihuahua: { on: "t", from: 0.25, state: 1 }, bulldog: { on: "t", from: 0.8, state: 1 }, sniper: { on: "t", from: 1.1, state: 1 }, officer: { on: "t", from: 0.5, state: 2 },
  gator: { on: "t", from: 0.7, state: 2 }, mimic: { on: "t", from: 0.35, state: 1 }, skunk: { on: "t", from: 0.6, state: 1 },
  slinger: { on: "cd", from: 0.35 }, drone: { on: "cd", from: 0.3 }, bomber: { on: "cd", from: 0.4 }, tagger: { on: "cd", from: 0.4 }, crow: { on: "cd", from: 0.3 }, shaman: { on: "cd", from: 0.5 }, k9: { on: "cd", from: 0.4 },
};
/** Whoever fights with its teeth bites when it gets there; the hypeman shouts on his own beat. */
const BITES = new Set<Enemy["kind"]>(["rat", "pigeon", "roach", "moth", "plaguerat", "bandit", "sludge", "possum", "ghostcat", "hound", "bulldog", "chihuahua", "k9", "gator", "skunk", "bruiser", "mimic"]);
const STRIKE = 0.12, REST = 0.17, BITE = 0.34, AGAIN = 0.8, SHOUT = 1.2;

export class FoeView {
  /** Somebody in the picture begins to wind up. */
  tells: ((e: Foe) => void) | null = null;
  private seen = new WeakMap<object, Seen>();
  private of(e: Foe, now: number) { let v = this.seen.get(e); if (!v) this.seen.set(e, (v = { x: e.x, y: e.y, at: now, step: e.id * 0.37 + 100, slow: 0, aim: false, rel: -9, bite: -9 })); return v; }
  /** Once a frame per enemy, on the run's own clock. `back`: time runs back (the Tower), and so do the legs. */
  look(e: Foe, now: number, px: number, py: number, back = false) {
    const v = this.of(e, now), dt = now - v.at;
    if (dt > 0) {
      const d = Math.hypot(e.x - v.x, e.y - v.y), shoved = Math.abs(e.vx) + Math.abs(e.vy) > 20, stride = Math.max(3, e.def.speed / 7);
      if (d > 60 || dt > 0.25) v.slow = 0; // it was somewhere else: a blink, or nobody looked
      else if (!shoved) { v.step += (back ? -1 : 1) * Math.min(d / stride, dt * 17); v.slow = d < dt * 7 ? v.slow + dt : 0; }
      v.x = e.x; v.y = e.y; v.at = now;
      const w = WINDS[e.kind], held = e.freeze > 0 || e.stun > 0, aim = !!w && !held && (w.state === undefined ? e.tell : e.state === w.state);
      if (v.aim && !aim && !held && (w!.on === "t" || e.cd > w!.from)) v.rel = now;
      v.aim = aim;
      const told = !held && (aim || (!w && e.tell)); if (told && !v.said && !back && !SPEAKS.has(e.kind)) this.tells?.(e); v.said = told;
      if (!aim && now - v.bite > (e.kind === "hypeman" ? SHOUT : AGAIN) && !held && (e.kind === "hypeman" || (BITES.has(e.kind) && Math.hypot(e.x - px, e.y - py) < e.r + 14))) v.bite = now;
    }
    return v;
  }
  /** Standing still, for longer than a stumble. */
  rests(e: Foe) { return (this.seen.get(e)?.slow ?? 0) > 0.09; }
  step(e: Foe) { return this.seen.get(e)?.step ?? 0; }
  /** Which picture of its move it shows, of `n` (four: crouch, crouch, strike, recover; six: two or three to aim, two to strike, one to rest); -1 while it walks. */
  pose(e: Foe, now: number, n: number): number {
    const v = this.seen.get(e), w = WINDS[e.kind]; if (!v || e.freeze > 0 || e.stun > 0) return -1;
    const aims = n >= 6 ? 3 : n - 2, hit = aims, last = n - 1;
    if (v.aim && w) return Math.min(aims - 1, Math.floor((1 - Math.max(0, Math.min(1, e[w.on] / w.from))) * aims));
    if (w?.go !== undefined && e.state === w.go) return hit;
    const since = now - v.rel;
    if (since < STRIKE) return hit;
    if (since < STRIKE + REST) return n >= 6 && since < STRIKE + REST * 0.5 ? hit + 1 : last;
    const b = (now - v.bite) / BITE; if (b >= 0 && b < 1) return Math.min(last, Math.floor(b * n));
    return -1;
  }
}
