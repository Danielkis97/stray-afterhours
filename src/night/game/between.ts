// Between two steps. A night moves in sixty steps a second, a screen shows more pictures than that, or fewer, or never quite
// as many. So every picture is drawn as of a moment between the last two steps: whatever moves stands where it was then for
// as long as the drawing takes, and is put back to the very number it had. Nothing the rules read is ever changed.
import type { Run } from "./run";

type Spot = { x: number; y: number };
const FAR = 24; // pixels in one step; the fastest dash makes twelve. Further than this is no walk: it is there at once

export class Between {
  private run: Run | null = null;
  private things: Spot[] = []; private n = 0;
  private from = new Float64Array(4096); private to = new Float64Array(4096);
  // Single numbers that move as well: how high a boss jumps, how wide a wave is, bags on their way round the player.
  private bags: Record<string, number>[] = []; private names: string[] = []; private vals: number[] = []; private ends: number[] = []; private m = 0;
  private px = 0; private py = 0;

  private add(list: readonly Spot[]) {
    const need = (this.n + list.length) * 2;
    if (need > this.from.length) { const a = new Float64Array(need * 2); a.set(this.from); this.from = a; this.to = new Float64Array(need * 2); }
    for (const s of list) { const i = this.n++; this.things[i] = s; this.from[i * 2] = s.x; this.from[i * 2 + 1] = s.y; }
  }
  private one(s: Spot | null | undefined) { if (s) this.add([s]); }
  private value(bag: unknown, name: string | number) { const b = bag as Record<string, number>, i = this.m++; this.bags[i] = b; this.names[i] = name as string; this.vals[i] = b[name]; }

  /** What circles round somebody keeps its places itself. */
  private round(s: { id: string; data: number[] }) { if (s.id === "snowglobe" || s.id === "drones" || s.id === "thunderdome" || s.id === "blizzard") for (let i = 0; i < s.data.length; i++) this.value(s.data, i); }

  /** Before every step: where everything is now. */
  mark(run: Run) {
    this.run = run; this.n = this.m = 0; this.px = run.px; this.py = run.py;
    this.add(run.enemies); this.add(run.shots); this.add(run.pickups); this.add(run.particles); this.add(run.allies); this.add(run.zones); this.add(run.telegraphs); this.add(run.rings);
    this.add(run.pals.crew); this.one(run.rivals.friend); this.one(run.missions.cur?.walk); this.add(run.marks.crows); this.add(run.street.list);
    if (run.tower) this.add(run.tower.selves);
    this.add(run.ability.things); this.add(run.ability.frames);
    if (run.dive) { const f = run.dive.finds; this.add(f.motes); this.one(f.crab); this.one(f.diver); this.one(f.fish); }
    this.value(run, "lift"); this.value(run, "time"); // the van and the lifts read their way off the clock
    for (const r of run.rings) this.value(r, "r");
    for (const s of run.shots) if (s.flight !== undefined) this.value(s, "t"); // how high a lob is
    for (const e of run.enemies) if (e.boss?.z !== undefined) this.value(e.boss, "z");
    for (const s of run.skills) this.round(s); if (run.tower) for (const q of run.tower.selves) for (const s of q.skills) this.round(s);
    for (const t of run.telegraphs) if (t.drop) this.value(t, "t"); // how high a falling thing still is
  }
  /** Draws the run as it was `k` of the way from the step before the last to the last one. */
  show(run: Run, k: number, draw: () => void) {
    // After a fall the dust settles picture by picture, not in steps, and so does the street behind a van that has left.
    if (this.run !== run || run.phase === "dead" || run.phase === "extracted" || !(k < 1)) { draw(); return; }
    const { things, from, to, n, bags, names, vals, ends, m } = this, back = 1 - k, x = run.px, y = run.py;
    for (let i = 0, j = 0; i < n; i++, j += 2) {
      const s = things[i], sx = (to[j] = s.x), sy = (to[j + 1] = s.y), dx = from[j] - sx, dy = from[j + 1] - sy;
      if ((dx || dy) && Math.abs(dx) < FAR && Math.abs(dy) < FAR) { s.x = sx + dx * back; s.y = sy + dy * back; }
    }
    for (let i = 0; i < m; i++) { const b = bags[i], q = names[i], v = (ends[i] = b[q]), d = vals[i] - v; if (d && Math.abs(d) < FAR) b[q] = v + d * back; }
    if (Math.abs(this.px - x) < FAR && Math.abs(this.py - y) < FAR) { run.px = x + (this.px - x) * back; run.py = y + (this.py - y) * back; }
    try { draw(); } finally {
      run.px = x; run.py = y;
      for (let i = m - 1; i >= 0; i--) bags[i][names[i]] = ends[i];
      for (let i = n - 1; i >= 0; i--) { things[i].x = to[i * 2]; things[i].y = to[i * 2 + 1]; }
    }
  }
}
