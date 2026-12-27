// In late waves one's own blasts covered the whole street, and nobody could see what was coming any more. So all of one's
// effects share the picture: as long as they fill little of it they burn at full strength, and the more of it they fill the
// more they let the street show through. The first blow of a blast always keeps its punch, and whatever flies at the player
// is drawn elsewhere and never gets thinner. Drawing only: nothing here is read by the simulation.
import { settings } from "../core/settings";

type Fx = { x: number; y: number; size: number; kind: string; life: number; max: number };
/** The share of the picture effects may fill before they step back, how thin they get at most, and how thin "light" always is. */
const ROOM = 0.22, THIN = 0.42, LIGHT = 0.5;
/** How strong effects are drawn when they would fill this share of the picture. */
export const strength = (filled: number, mode: typeof settings.fx) => (mode === "full" ? 1 : Math.min(mode === "less" ? LIGHT : 1, Math.max(THIN, filled <= ROOM ? 1 : Math.sqrt(ROOM / filled))));
export class Veil {
  /** 1: everything as it is; below: how much of an effect is left. */
  now = 1;
  private ids = new WeakMap<object, number>(); private n = 0;
  measure(list: readonly Fx[], rings: readonly { r: number; max: number; width: number }[], w: number, h: number, on: (x: number, y: number, pad: number) => boolean, dt: number) {
    let area = 0;
    for (const p of list) if ((p.kind === "boom" || p.kind === "fx" || p.kind === "flash" || p.kind === "ring" || p.kind === "slash") && p.size >= 10 && on(p.x, p.y, p.size)) area += p.size * p.size * (p.kind === "boom" ? 5 : p.kind === "fx" ? 2.4 : p.kind === "slash" ? 1.6 : 1.2) * Math.min(1, (p.life / p.max) * 1.6);
    for (const g of rings) area += g.r * g.width * 6;
    const to = strength(area / (w * h), settings.fx); this.now += (to - this.now) * Math.min(1, dt * (to < this.now ? 9 : 2.5)); // quickly out of the way, slowly back
  }
  /** How strong a blast is drawn at this point of its life (0 at its start, 1 at its end). */
  of(k: number) { return k < 0.18 ? Math.max(this.now, 0.85) : this.now; }
  /** The stroke of a blade is large and white: once it has been seen it goes further back than the rest. */
  swing(k: number) { return this.now > 0.97 ? 1 : k < 0.18 ? Math.max(this.now, 0.7) : this.now * 0.8; }
  /** Whether a loose spark is left out: always the same ones, so that nothing flickers. */
  skip(p: object) { if (this.now > 0.97) return false; let i = this.ids.get(p); if (i === undefined) this.ids.set(p, (i = this.n++ & 7)); return i / 8 >= this.now; }
}
