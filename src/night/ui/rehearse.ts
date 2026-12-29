import { nextTurn } from "../game/keeperfight";
import { ringSpot } from "../game/ringspot";
import type { Run } from "../game/run";

// In the one picture in which a keeper appears the night looks for the place of his ring, in some 35,000 cells. The browser
// has to translate that code first, and it forgets it again when nobody has needed it for a while: 38 ms instead of 9.
let night: Run | null = null, wave = -1, still = 0;
/** Once per picture while cards are on the table and the fight stands still: in the wave before a keeper, and once the
 *  cards have come to rest, the place is looked for once for nothing. It only reads; the night does not notice. */
export function rehearse(run: Run, cards: boolean) {
  if (!cards) { still = 0; return; }
  if (++still !== 60 || (night === run && wave === run.wave) || run.boss || nextTurn(run)?.wave !== run.wave + 1) return;
  night = run; wave = run.wave; ringSpot(run.col, run.px, run.py);
}
