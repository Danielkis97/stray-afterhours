// The wave before a keeper comes his traces lie in the street, wherever one walks: cheese rinds, feathers, wet prints,
// letters from the landlord. The picture strews them with dice of its own; the night does not know that they are there.
import type { EnemyKind } from "../data/content";
import { nextTurn } from "../game/keeperfight";
import type { Run } from "../game/run";
import { OMENS } from "./gags";

type At = (v: number) => number;
const EVERY = 58, MOST = 16, FADE = 5;
/** Who is on the way and comes with the next wave, if anybody. */
export const onTheWay = (run: Run) => { if (run.boss || run.exfil && run.exfil.left > 40 || run.stage !== "city") return null; const t = nextTurn(run); return t && t.wave === run.wave + 1 ? t : null; };
export class Omens {
  private list: { x: number; y: number; img: () => HTMLCanvasElement; flip: boolean; t: number; end: number }[] = []; private lx = 0; private ly = 0; private n = 0;
  draw(c: CanvasRenderingContext2D, run: Run, X: At, Y: At, dt: number) {
    const t = onTheWay(run), dx = run.px - this.lx, dy = run.py - this.ly, d = Math.hypot(dx, dy);
    if (d > 400) { this.lx = run.px; this.ly = run.py; } // set down somewhere else
    else if (d > EVERY) {
      this.lx = run.px; this.ly = run.py; const who = t ? (t.pair ? t.pair.who : [t.kind]) : [];
      if (who.length && run.waveT > 3) for (let i = 0; i < 6; i++) {
        const far = 90 + Math.random() * 90, side = (Math.random() - 0.5) * 130, x = run.px + (dx / d) * far - (dy / d) * side, y = run.py + (dy / d) * far + (dx / d) * side, img = OMENS[who[this.n % who.length] as EnemyKind];
        if (!img || run.col.circleBlocked(x, y, 7) || this.list.some((o) => Math.hypot(o.x - x, o.y - y) < 34)) continue;
        this.list.push({ x, y, img, flip: Math.random() < 0.5, t: 0, end: 0 }); this.n++; if (this.list.length > MOST) this.list.shift(); break;
      }
    }
    if (!this.list.length) return;
    for (const o of this.list) {
      o.t += dt; if (!t) o.end += dt; const s = o.img(), x = X(o.x), y = Y(o.y); if (x < -20 || y < -20 || x > c.canvas.width + 20 || y > c.canvas.height + 20) continue;
      c.globalAlpha = Math.min(1, o.t * 2) * Math.max(0, 1 - o.end / FADE); c.fillStyle = "#05060e"; c.fillRect(x - (s.width >> 1) + 1, y + 1, s.width - 2, 2);
      if (o.flip) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), 2 - s.height); c.restore(); } else c.drawImage(s, x - (s.width >> 1), y + 2 - s.height);
    }
    c.globalAlpha = 1; if (!t) this.list = this.list.filter((o) => o.end < FADE);
  }
  clear() { this.list.length = 0; }
}
