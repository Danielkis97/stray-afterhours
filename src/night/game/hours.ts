// The hours strike: a part of the dial lights up, and a moment later it goes off. The Regulator calls three of the twelve
// with every beat, Perpetua calls whole quarters. Marked long before it hits and always the same: a slice of the dial from
// here to there. A dash goes through it like through everything else. Part of Run.step, so no dice and no clock in here.
import type { TowerMap } from "../world/tower";
import type { Run } from "./run";

/** h: the hour in the middle of the slice, w: half its width in hours, from..to: how far out it reaches (0 middle, 1 rim). */
export type Hour = { h: number; w: number; from: number; to: number; t: number; max: number; part: number; color: string; src: string; own?: number; hit: number };
export const AFTER = 0.3; // seconds a struck hour keeps glowing
type Dial = Pick<TowerMap, "cx" | "cy" | "rx" | "ry">;

/** Which hour a spot lies in (0..12, 0 at the twelve) and how far out it is. */
export function hourOf(d: Dial, x: number, y: number) {
  const u = (x - d.cx) / d.rx, v = (y - d.cy) / d.ry, h = (Math.atan2(v, u) / (Math.PI * 2)) * 12 + 3;
  return { h: ((h % 12) + 12) % 12, f: Math.hypot(u, v) };
}
/** The way from one hour to the other, -6..6. */
export const apart = (a: number, b: number) => ((((a - b) % 12) + 18) % 12) - 6;

export class Hours {
  list: Hour[] = [];
  constructor(private run: Run, private dial: () => Dial) {}
  call(h: number, delay: number, part: number, o: Partial<Hour> = {}) {
    if (this.list.length > 60) return;
    this.list.push({ h: ((h % 12) + 12) % 12, w: 0.5, from: 0.13, to: 0.95, t: 0, max: delay, part, color: "#ffb04a", src: "hours", hit: 0, ...o });
  }
  /** Everything, or only what one of them has called. */
  hush(own?: number) { this.list = own === undefined ? [] : this.list.filter((q) => q.own !== own || q.hit > 0); }
  covers(q: Hour, x: number, y: number) { const p = hourOf(this.dial(), x, y); return p.f > q.from && p.f < q.to && Math.abs(apart(p.h, q.h)) < q.w; }
  step(dt: number) {
    if (!this.list.length) return;
    const run = this.run; let struck = false;
    for (const q of this.list) {
      if (q.hit > 0) { q.hit -= dt; if (q.hit <= 0) q.hit = -1; continue; }
      if ((q.t += dt) < q.max) continue;
      q.hit = AFTER; struck = true;
      if (run.dashT <= 0 && this.covers(q, run.px, run.py)) { const was = run.src; run.src = q.src; run.hurtPlayer((run.stats.maxHp * q.part) / (1 + run.wave * 0.035), { x: run.px, y: run.py }); run.src = was; }
    }
    if (struck) { run.sound?.play("tock"); run.shake = Math.max(run.shake, 0.16); }
    this.list = this.list.filter((q) => q.hit >= 0);
  }
}
