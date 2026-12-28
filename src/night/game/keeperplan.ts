// Who comes tonight, when, and in what weather (rules 4). The keepers of the city come out of a bag shuffled by dice of
// their own, so that no other die of the night falls differently: nine of them in any order, nobody twice before the bag is
// empty, and the Landlord as the tenth and last. How strong a keeper is hangs on the place in the row, not on the face.
// Read by the night, the wave panel, the prep page and the tests. It never touches a run, it only knows the seed.
import { Rng } from "../core/rng";
import { BOSS_CYCLE, ENEMIES, waveDef, type EnemyKind, type WaveDef } from "../data/content";
import { AIRS, type AirKind } from "./airs";
import { PAIRS, type Pair } from "../data/pairs";

/** One keeper of the night: `wave` counts from zero like Run.wave, `n` is the place in the row, `tier` the round. */
export type Turn = { n: number; wave: number; kind: EnemyKind; tier: number; air: AirKind; pair?: Pair };
const LAST: EnemyKind = "landlord", ROUND = BOSS_CYCLE.length;
/** The places a pair may take, counted from zero: wave 30, 35 or 40. */
export const PAIR_FROM = 5, PAIR_TO = 7;
/** How many nights in a hundred have one. */
export const PAIR_NIGHTS = 60;
/** The wave a place in the row stands for; the keeper comes on it, the one before or the one after. */
export const turnWave = (n: number) => n * 5 + 4;

export class KeeperPlan {
  private list: Turn[] = []; private rng: Rng; private airs: AirKind[] = []; private set = new Map<number, Partial<Turn>>();
  constructor(seed: number) { this.rng = new Rng(((seed | 0) ^ 0x3be11) >>> 0); }
  /** For tests, pictures and the console: a certain keeper, pair or weather at a place in the row. */
  fix(n: number, t: Partial<Turn>) { this.set.set(n, { ...this.set.get(n), ...t }); }
  turn(n: number): Turn { while (this.list.length <= n) this.round(); const t = this.list[n], s = this.set.get(n); return s ? { ...t, pair: s.kind ? undefined : t.pair, ...s } : t; }
  /** Who comes on this wave. */
  at(wave: number): Turn | null { for (let n = Math.max(0, Math.floor((wave - 5) / 5)); turnWave(n) - 1 <= wave; n++) { const t = this.turn(n); if (t.wave === wave) return t; } return null; }
  /** Who comes on this wave or next after it. */
  next(wave: number): Turn { for (let n = Math.max(0, Math.floor((wave - 5) / 5)); ; n++) { const t = this.turn(n); if (t.wave >= wave) return t; } }
  /** The street of a wave: its keeper, and no night event on the wave he comes on. */
  wave(w: number): WaveDef {
    const t = this.at(w), d = waveDef(w, "city", !t, 4); d.boss = t?.kind; d.bossTier = t?.tier ?? 0; return d;
  }
  /** Ten at a time. */
  private round() {
    const g = this.rng, from = this.list.length, tier = from / ROUND, bag = g.shuffle(BOSS_CYCLE.filter((k) => k !== LAST));
    // Some nights two of them come together in the second half. They leave the bag together, so the last place before the
    // Landlord goes to somebody out of the next bag: one of the first three of the night, who has had time to think about it.
    const roll = g.int(100), at = g.between(PAIR_FROM, PAIR_TO), two = g.pick(PAIRS), pair = roll < PAIR_NIGHTS ? two : undefined, back = g.int(3);
    if (pair) { const rest = bag.filter((k) => !pair.who.includes(k)); rest.splice(at, 0, pair.who[0]); rest.push(rest[back]); bag.splice(0, bag.length, ...rest); }
    else g.next();
    bag.push(LAST);
    for (let i = 0; i < ROUND; i++) {
      const n = from + i, was = this.list[n - 1], late = was && was.wave > turnWave(n - 1), step = g.between(late || n === 0 ? 0 : -1, 1);
      if (!this.airs.length) { this.airs = g.shuffle([...AIRS]); if (this.airs[this.airs.length - 1] === was?.air) this.airs.reverse(); }
      // The Landlord is never early and never late.
      this.list.push({ n, wave: turnWave(n) + (bag[i] === LAST ? 0 : step), kind: bag[i], tier, air: this.airs.pop()!, ...(pair && i === at ? { pair } : {}) });
    }
  }
}
/** How much health a keeper has for a place in the row: that of whoever used to stand there. */
export const placeHp = (n: number, kind: EnemyKind) => ENEMIES[BOSS_CYCLE[n % ROUND]].hp / ENEMIES[kind].hp;
