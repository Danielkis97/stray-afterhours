// What nobody is held up by any more (rules 6). In a crowd the way out was shut by a lamp, a bin, a parked car: the owner and
// his brother both got stuck there. The player now goes straight on: over what is low he hops, and stands on it if he
// stays; past what is thin he simply walks. Houses, water, containers, wagons and landmarks hold him as ever. The crowd
// walks round everything as before, except where he stands on something: there they come up after him (Collision.perch).
import type { Prop } from "./map";

/** How high one stands on it, in pixels. */
const OVER: Partial<Record<Prop["kind"], number>> = { bench: 6, crate: 11, barrel: 12, trash: 11, dumpster: 13, planter: 8, car: 12 };
const PAST = new Set<Prop["kind"]>(["lamp", "tree", "hydrant", "cone", "bollard", "bush", "neon", "vending", "phone_booth", "stall"]);

/** 0: it holds him up. 1: he walks past it. More: he hops on to it, one less in pixels. */
export function softness(p: Prop): number { const h = OVER[p.kind]; return h ? h + 1 : PAST.has(p.kind) ? 1 : 0; }

// ---- the picture of it. Nothing here feeds back into the night.
const FALL = 900, CLEAR = 4;
/** Feet that leave the ground a moment before the edge, and come down again. In pixels and seconds. */
export class Hop {
  z = 0; private v = 0; private under = 0;
  /** `on` how high the thing under the feet is, `next` how high the one he reaches in a blink. Returns true when he lands. */
  step(dt: number, on: number, next: number) {
    dt = Math.min(dt, 0.05); this.under = on; const to = Math.max(on, next);
    if (this.z <= on + 0.01 && this.v <= 0 && to > this.z + 0.5) this.v = Math.sqrt(2 * FALL * (to - this.z + CLEAR));
    if (this.v === 0 && this.z <= on) { this.z = on; return false; }
    this.v -= FALL * dt; this.z += this.v * dt;
    if (this.v <= 0 && this.z <= on) { const hard = this.v < -60; this.z = on; this.v = 0; return hard; }
    return false;
  }
  /** In the air, and not standing on something. */
  get up() { return this.z > this.under + 1.5; }
  /** How high the ground under him is: that is where his shadow lies. */
  get floor() { return this.under; }
  reset() { this.z = this.v = this.under = 0; }
}
