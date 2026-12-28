// A tree crown, the old oak or a tall crate in front of the player turns to glass until he has come out again. It fades
// in a quarter of a second, and only what really covers him does it.
import type { Prop } from "../world/map";

const THIN = 0.36, SPEED = 4;
export class Crowns {
  private at = new Map<Prop, number>();
  private last = 0;
  private step = 0;
  /** Once a frame, before anything asks. */
  begin(t: number) { this.step = Math.max(0, Math.min(0.1, t - this.last)) * SPEED; this.last = t; }
  /** How solid this thing is drawn: 1 as always. `top`: rows above its foot, `w`: its width. */
  of(p: Prop, w: number, top: number, px: number, py: number) {
    const hides = w >= 22 && top > 28 && p.y > py && p.y - top < py - 12 && Math.abs(p.x - px) < w / 2 + 2, now = this.at.get(p);
    if (!hides && now === undefined) return 1;
    const v = (now ?? 1) + (hides ? -this.step : this.step); if (v >= 1) { this.at.delete(p); return 1; }
    const k = Math.max(THIN, v); this.at.set(p, k); return k;
  }
}
