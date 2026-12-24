// What the player's own figure does when it uses something in the open world. Nobody is put anywhere: it walks there on its own
// feet, moves through the poses in between (gfx/actart) and gets up the same way, so the camera simply comes along.
import type { View } from "../gfx/avatar";
import { ACT_N, actPose, type Act } from "../gfx/actart";
import type { Hub } from "./hub";
import type { HeroLook } from "./spots";

export type P = [number, number];
export type Leg = {
  /** Seconds. */
  t: number; act: Act;
  /** Which part of the pictures it runs through, 0 to 1 (backwards is fine); `loop`: pictures a second, round and round. */
  span?: [number, number]; loop?: number; seat?: number; view?: View; flip?: boolean;
  /** Where the feet are, and how high above the ground. */
  go?: (k: number) => [number, number, number?];
  /** At this part of the leg something happens. It happens even when the rest is cut short. */
  at?: [number, () => void];
};
export class Acts {
  private walk: { pts: P[]; t: number; idle: number; x: number; y: number; then: () => void } | null = null;
  private legs: Leg[] = []; private t = 0; private z = 0; private fired = false; private end: (() => void) | null = null; private firm = false; private trip: Hub["travel"] = null;
  constructor(private hub: Hub) {}
  get busy() { return !!this.walk || !!this.legs.length; }
  /** On the way to something, not yet doing it. */
  get walking() { return !!this.walk; }

  /** Walks along these points, then goes on. Whoever pushes the stick meanwhile has changed their mind. */
  to(pts: P[], then: () => void) { this.finish(); this.hub.travel = null; this.walk = { pts, t: 0, idle: 0, x: this.hub.x, y: this.hub.y, then }; }
  /** Plays these legs. `firm`: they cannot be cut short by the stick. */
  play(legs: Leg[], end?: () => void, firm = false) { this.finish(); this.trip = this.hub.travel; this.hub.travel = null; this.legs = legs; this.t = 0; this.fired = false; this.end = end ?? null; this.firm = firm; this.begin(); }
  /** Cuts everything short: what was meant to happen has happened. */
  finish() { this.walk = null; const l = this.legs, e = this.end; if (!l.length) return; if (l[0].at && !this.fired) l[0].at[1](); for (const q of l.slice(1)) q.at?.[1](); const last = this.firm && [...l].reverse().find((q) => q.go); if (last && last.go) { const [x, y] = last.go(1); this.hub.x = x; this.hub.y = y; } this.legs = []; this.end = null; this.z = 0; e?.(); }

  private begin() { const l = this.legs[0]; if (!l) return; if (l.view) this.hub.view = l.view; if (l.flip !== undefined) this.hub.flip = l.flip; }
  step(dt: number) {
    const l = this.legs[0]; if (!l) return; this.t += dt; const k = Math.min(1, this.t / l.t);
    if (l.go) { const [x, y, z] = l.go(k); this.hub.x = x; this.hub.y = y; this.z = z ?? 0; }
    if (l.at && !this.fired && k >= l.at[0]) { this.fired = true; l.at[1](); }
    if (k < 1) return; this.legs.shift(); this.t = 0; this.fired = false; if (this.legs.length) { this.begin(); return; }
    const e = this.end, trip = this.trip; this.end = null; this.trip = null; this.z = 0; e?.(); if (trip && !this.busy) this.hub.travel = trip;
  }
  /** What the stick says while something is going on; null: it is free. */
  steer(mx: number, my: number, dt: number): [number, number] | null {
    const w = this.walk, h = this.hub, push = Math.hypot(mx, my) > 0.45;
    if (w) {
      w.t += dt; if (push && w.t > 0.35) { this.walk = null; return null; }
      const still = Math.hypot(h.x - w.x, h.y - w.y) < 20 * dt; w.idle = still ? w.idle + dt : 0; w.x = h.x; w.y = h.y;
      while (w.pts.length && Math.hypot(w.pts[0][0] - h.x, w.pts[0][1] - h.y) < 1.6) w.pts.shift();
      if (!w.pts.length || w.idle > 0.14 || w.t > 2) { this.walk = null; w.then(); return [0, 0]; } // something stands in the way: the last bit belongs to the movement itself
      const dx = w.pts[0][0] - h.x, dy = w.pts[0][1] - h.y, d = Math.hypot(dx, dy), v = Math.max(0.12, Math.min(1, d / Math.max(0.5, 105 * dt))); return [(dx / d) * v, (dy / d) * v];
    }
    if (!this.legs.length) return null; if (push && !this.firm && (this.fired || !this.legs[0].at) && this.t > 0.12) { this.finish(); return null; } return [0, 0];
  }
  hero(): HeroLook | null {
    const l = this.legs[0], h = this.hub; if (!l) return null; const n = ACT_N[l.act], [a, b] = l.span ?? [0, 1], k = a + (b - a) * Math.min(1, this.t / l.t), j = l.loop ? Math.floor(this.t * l.loop) % n : Math.min(n - 1, Math.floor(k * n)), p = actPose(h.look, l.act, l.view ?? h.view, j, l.seat);
    return { ...p, flip: l.flip ?? h.flip, lift: Math.round(this.z), shadow: true };
  }
}
