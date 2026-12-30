// How often a picture is due, and what one costs to make. Pictures may come slowly because the player, the screen or a
// battery setting wants it so. Only the work behind one says whether the computer keeps up, so only that is measured.
export const LIMITS = [30, 40, 60, 90, 120, 0] as const; // pictures a second; 0: as many as the screen can show
const FULL = 1000 / 60; // sixty a second is what we aim for, on faster screens too
/** The time there is for one picture. Whoever asks for fewer gives each of them more. */
export const budget = (limit: number) => (limit > 0 ? Math.max(FULL, 1000 / limit) : FULL);

export class Pace {
  /** Fewer effects: the computer is too slow for all of them. */
  low = false;
  /** Milliseconds one picture costs, smoothed. */
  work = 8;
  private beat = FULL; private seen = 0; private next = 0; // how the screen ticks, and when the next picture is due
  private t0 = 0; private took = 8; private bell: MessageChannel | null = null;
  private slowT = 0; private fastT = 0; private heavyT = 0; private wait = 8; private age = 0; private upAt = -1e9;

  /** Asked at every tick of the screen: is it time for a picture? Half a tick early counts as on time. */
  due(now: number, limit: number) {
    const gone = now - this.seen; this.seen = now;
    if (gone > 0 && gone < 100) this.beat += (gone - this.beat) * 0.1;
    if (!(limit > 0)) { this.next = now; return true; }
    const gap = 1000 / limit;
    if (now + Math.min(this.beat, gap) / 2 < this.next) return false;
    this.next += gap; if (this.next < now) this.next = now + gap;
    return true;
  }
  /** The work begins. */
  begin() { this.t0 = performance.now(); }
  private spare = 0;
  /** Milliseconds of this picture that are left for work which can wait (something painted ahead of its time): `want` at most.
   *  A picture that has already taken half of its time gets none of it; every fourth of those does a little all the same, so
   *  that a slow computer has the next boss ready in time too. Nothing at all in one that takes much longer than the others. */
  room(want: number, limit = 0) {
    const B = budget(limit), took = performance.now() - this.t0, left = B * 0.5 - took; if (left > 0.4) return Math.min(want, left); if (took > Math.max(B, this.work * 1.5)) return 0;
    return ++this.spare % 4 ? 0 : Math.min(want, 0.5);
  }
  /** Our part is done. The page still has to lay it out and hand it over: a note to ourselves comes back right after that. */
  end() {
    if (!this.bell) { this.bell = new MessageChannel(); this.bell.port1.onmessage = () => { this.took = performance.now() - this.t0; }; }
    this.bell.port2.postMessage(0);
  }
  /** Once for every picture. `calm`: a good moment to bring effects back; `late`: the graphics card was not done with the last
   *  one when this one began. True once in a while: that did not help, the light itself has to become simpler. */
  judge(dt: number, calm: boolean, limit = 0, late = false, took = this.took) {
    const B = budget(limit), gap = dt * 1000; this.age += dt;
    const ms = Math.min(60, Math.max(took, late && gap > B * 1.14 ? gap : 0));
    this.work += (ms - this.work) * (1 - Math.exp(-dt * 3));
    if (this.work > B * 0.92) { this.slowT += dt; this.fastT = 0; if (!this.low && this.slowT > 1.25) { this.low = true; if (this.age - this.upAt < 60) this.wait = Math.min(240, this.wait * 4); } }
    else if (this.work < B * 0.72) { this.fastT += dt; this.slowT = 0; if (this.low && calm && this.fastT > this.wait) { this.low = false; this.upAt = this.age; } }
    else this.slowT = this.fastT = 0;
    this.heavyT = this.low && this.work > B * 1.44 ? this.heavyT + dt : 0;
    if (this.heavyT > 4) { this.heavyT = 0; return true; }
    return false;
  }
}
