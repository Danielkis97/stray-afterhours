// Three rooms of the Tower that nobody can do alone, not even twice over: a pair of scales, a flame that burns whoever
// carries it for too long, and a night watch that has to be looking at somebody else. The Tower (game/tower) owns the
// strokes, the bell and the crowd; in here is only what the room asks for. Same dice, same ticks, no drawing.
import { dialAt } from "../world/tower";
import type { Run } from "./run";
import type { Person, Tower } from "./tower";

const near = (p: { x: number; y: number }, x: number, y: number, r: number) => Math.hypot(p.x - x, (p.y - y) * 1.3) < r;

// ---------------------------------------------------------------- in the balance
/** iron: what lies on it from the start, on: how many of you stand on it, k: how deep it hangs, 0..1. */
export type Pan = { x: number; y: number; iron: number; on: number; k: number };
export const EVEN = 1.4;
/** Both pans must carry the same, and enough of it. Too many on one side is mended on the other. */
export class Scales {
  pans: Pan[]; need: number; even = 0; tilt = 0; // tilt: -1 left is heavier .. 1
  constructor(tw: Tower, run: Run) {
    const hard = tw.quarter + tw.climb >= 2, iron = hard ? run.rng.int(2) + 1 : 1, side = run.rng.int(2);
    this.need = hard ? 3 : 2;
    this.pans = [9.5, 2.5].map((h, i) => ({ ...dialAt(tw.dial, h, 0.66), iron: i === side ? iron : 0, on: 0, k: 0.5 }));
  }
  load(i: number) { return this.pans[i].iron + this.pans[i].on; }
  begin() { this.even = 0; for (const p of this.pans) p.on = 0; }
  step(tw: Tower, run: Run, dt: number) {
    const all = tw.people();
    for (const p of this.pans) { const n = all.filter((q) => near(q, p.x, p.y, 23)).length; if (n > p.on) run.sound?.play("thunk"); p.on = n; }
    const a = this.load(0), b = this.load(1), d = Math.max(-1, Math.min(1, (b - a) / 2));
    this.tilt += (d - this.tilt) * Math.min(1, dt * 6); this.pans[0].k = 0.5 - this.tilt * 0.5; this.pans[1].k = 0.5 + this.tilt * 0.5;
    const ok = a === b && a >= this.need, was = this.even; this.even = ok ? this.even + dt : 0;
    if (ok && !was) run.sound?.play("clink");
    return this.even > EVEN;
  }
}

// ---------------------------------------------------------------- pass it on
export type Lamp = { x: number; y: number; lit: boolean; t: number };
export const BURN = 3, OUT = 3.6; // seconds in one hand; seconds on the floor before it goes home
/** The flame lights every lamp it is carried past. Nobody holds it for longer than three seconds, and nobody takes it twice
 *  in a row: it has to go from you to who you were, or the other way round. */
export class Flame {
  home: { x: number; y: number }; lamps: Lamp[];
  x = 0; y = 0; by = -1; last = -1; hot = 0; lie = 0; atHome = true; // by: who carries it, 0 you, n a former self, -1 nobody
  constructor(tw: Tower, run: Run) {
    const q = tw.quarter + tw.climb, form = run.rng.pick(q < 1 ? [[8.5, 1.5], [3.5, 10.5]] : q < 2 ? [[9, 12.2, 3.6], [3, 11.8, 8.4]] : [[8, 11, 2, 4.6], [4, 1, 10, 7.4]]);
    this.home = dialAt(tw.dial, form[0], 0.7); this.lamps = form.slice(1).map((h) => ({ ...dialAt(tw.dial, h, 0.72), lit: false, t: -9 }));
    this.begin();
  }
  begin() { this.x = this.home.x; this.y = this.home.y; this.by = this.last = -1; this.hot = this.lie = 0; this.atHome = true; for (const l of this.lamps) l.lit = false; }
  private take(p: Person, run: Run) { this.last = this.by; this.by = p.n; this.hot = 0; this.lie = 0; this.atHome = false; run.sound?.play("fire"); if (run.particles.length < 800) run.particles.push({ x: p.x, y: p.y - 14, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#ffb04a", size: 34, kind: "ring" }); }
  step(tw: Tower, run: Run, dt: number) {
    const all = tw.people(), held = this.by >= 0 ? all.find((p) => p.n === this.by) : undefined;
    if (this.by >= 0) {
      if (held) { this.x = held.x; this.y = held.y; } // somebody held fast by a hound lets it fall
      this.hot += dt;
      for (const l of this.lamps) if (!l.lit && near(this, l.x, l.y, 24)) { l.lit = true; l.t = tw.t; run.sound?.play(`lamp:${this.lamps.filter((q) => q.lit).length}`); run.particles.push({ x: l.x, y: l.y - 22, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#ffd27a", size: 70, kind: "ring" }); }
      const next = this.hot > 0.4 ? all.find((p) => p.n !== this.by && p.n !== this.last && near(p, this.x, this.y, 18)) : undefined;
      if (next) this.take(next, run);
      else if (!held || this.hot >= BURN) { this.last = this.by; this.by = -1; this.lie = 0; run.sound?.play("puff"); }
    } else {
      if (!this.atHome && (this.lie += dt) > OUT) { this.x = this.home.x; this.y = this.home.y; this.atHome = true; this.last = -1; run.sound?.play("puff"); }
      const p = all.find((q) => q.n !== this.last && near(q, this.x, this.y, 19)); if (p) { const was = this.last; this.take(p, run); this.last = was; }
    }
    return this.lamps.every((l) => l.lit);
  }
}

// ---------------------------------------------------------------- the night watch
export type Lock = { x: number; y: number; p: number; by: number; caught: number };
export const PICK = 4.2, SIGHT = 0.36; // seconds to a lock; half the width of its look, radians
/** One big eye in the middle. It looks at whoever stands nearest to it, and no lock turns under its look. */
export class Watch {
  locks: Lock[]; a = Math.PI / 2; on = 0; blink = 0; // a: where it looks, on: at whom
  constructor(tw: Tower, run: Run) {
    const hours = tw.quarter + tw.climb < 2 ? run.rng.pick([[10, 2], [9, 1], [11, 3]]) : run.rng.pick([[9, 12, 3], [8, 11, 2], [10, 1, 4]]);
    this.locks = hours.map((h) => ({ ...dialAt(tw.dial, h, 0.74), p: 0, by: 0, caught: 0 }));
  }
  begin() { this.a = Math.PI / 2; this.on = 0; for (const l of this.locks) { l.p = 0; l.by = 0; l.caught = 0; } }
  sees(tw: Tower, x: number, y: number) { const d = tw.dial, a = Math.atan2((y - d.cy) / d.ry, (x - d.cx) / d.rx); return Math.abs(turn(a, this.a)) < SIGHT; }
  step(tw: Tower, run: Run, dt: number) {
    const d = tw.dial, all = tw.people(), far = (p: Person) => Math.hypot((p.x - d.cx) / d.rx, (p.y - d.cy) / d.ry);
    let best: Person | undefined, bd = 9; for (const p of all) { const k = far(p) - (p.n === this.on ? 0.03 : 0); if (k < bd) { bd = k; best = p; } }
    if (best) { this.on = best.n; const to = Math.atan2((best.y - d.cy) / d.ry, (best.x - d.cx) / d.rx), k = turn(to, this.a), v = 3.4 * dt; this.a += Math.max(-v, Math.min(v, k)); }
    for (const l of this.locks) {
      const at = all.filter((p) => near(p, l.x, l.y, 25)), seen = at.length > 0 && this.sees(tw, l.x, l.y); l.by = seen || l.p >= 1 ? 0 : at.length;
      const was = Math.floor(l.p * 6);
      if (l.p < 1) l.p = Math.max(0, Math.min(1, l.p + (seen ? -0.25 : l.by / PICK) * dt));
      if (Math.floor(l.p * 6) > was) run.sound?.play(l.p >= 1 ? "clink" : "tock");
      // Caught with a hand on it: that costs something, but only you, and only once in a while.
      l.caught = Math.max(0, l.caught - dt);
      if (seen && at.some((p) => p.n === 0) && l.p < 1 && tw.t > 1 && l.caught <= 0) { l.caught = 1.6; run.src = "watch"; if (run.dashT <= 0) run.hurtPlayer((run.stats.maxHp * 0.06) / (1 + run.wave * 0.035), { x: d.cx, y: d.cy }); run.src = ""; run.sound?.play("whistle"); }
    }
    return this.locks.every((l) => l.p >= 1);
  }
}
const turn = (a: number, b: number) => { const k = (((a - b) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI; return k; };
