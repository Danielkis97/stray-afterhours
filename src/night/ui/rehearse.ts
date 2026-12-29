import { nextTurn } from "../game/keeperfight";
import { ringSpot } from "../game/ringspot";
import type { Run } from "../game/run";
import { ringGl } from "../gfx/ringgl";

// In the one picture in which a keeper appears the night looks for the place of his ring, in some 35,000 cells. The browser
// has to translate that code first, and it forgets it again when nobody has needed it for a while: 38 ms instead of 9.
const TIMES = 3; let night: Run | null = null, wave = -1, done = 0, still = 0;
/** Once per picture while cards are on the table and the fight stands still: in the wave before a keeper, and once the
 *  cards have come to rest, the place is looked for a few times for nothing. It only reads; the night does not notice.
 *  w, h: the size of the picture, for the painter of the ring. */
export function rehearse(run: Run, cards: boolean, w: number, h: number) {
  if (!cards) { still = 0; return; }
  if (++still < 60 || still % 20 || run.boss || nextTurn(run)?.wave !== run.wave + 1) return;
  if (night !== run || wave !== run.wave) { night = run; wave = run.wave; done = 0; } if (done >= TIMES) return;
  if (!done++) { void run.walls; ringGl()?.size(w, h); } ringSpot(run.col, run.px, run.py);
}
