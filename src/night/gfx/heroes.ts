// The Strays' animations: which frames there are, how fast they play, and the pose for each frame. A Stray's own
// moves (attack, flourish) come from its file; everything else is shared motion on the common skeleton (gfx/hero).
import type { Pix } from "./pixel";
import { type Hero, type HPose, HBASE, MOTION, UPPER, paintHero } from "./hero";
// The bodies are the anime Strays (22.12.); weapons and moves still come from the hero_*.ts files they build on.
import { CAT } from "./fig_cat";
import { BEAR } from "./fig_bear";
import { BUNNY } from "./fig_bunny";
import { DEVIL } from "./fig_devil";
import { HUMAN } from "./fig_human";
import { DRAGON } from "./fig_dragon";
import { FROG } from "./fig_frog";
import { ROBOT } from "./fig_robot";
import { DOG } from "./fig_dog";
import { BULL } from "./fig_bull";
import { ZOMBIE } from "./fig_zombie";
import { ALIEN } from "./fig_alien";

export type HeroAnim = "idle" | "run" | "cast" | "hurt" | "attack" | "dash" | "ult" | "die" | "idle2" | "victory" | "stop";
export const HERO_FRAMES: Record<HeroAnim, number> = { idle: 8, run: 8, cast: 4, hurt: 4, attack: 8, dash: 4, ult: 10, die: 9, idle2: 9, victory: 8, stop: 4 };
export const HERO_FPS: Record<HeroAnim, number> = { idle: 7, run: 13, cast: 16, hurt: 14, attack: 20, dash: 14, ult: 12, die: 10, idle2: 12, victory: 10, stop: 17 };
/** The frame that shows a move at its peak (card art, the ultimate banner). */
export const HERO_KEY: Partial<Record<HeroAnim, number>> = { attack: 3, ult: 5, victory: 3 };

export const HEROES: Record<string, Hero> = { cat: CAT, bear: BEAR, bunny: BUNNY, devil: DEVIL, frog: FROG, robot: ROBOT, human: HUMAN, dog: DOG, bull: BULL, zombie: ZOMBIE, dragon: DRAGON, alien: ALIEN };

export function heroPose(h: Hero, anim: HeroAnim, i: number): HPose {
  const p = shared(h, anim, i), own = h.motion?.[anim];
  return own ? { ...p, ...own(i, p) } : p;
}
function shared(h: Hero, anim: HeroAnim, i: number): HPose {
  const rest = { ...HBASE, ...h.stance };
  switch (anim) {
    case "idle": { const m = MOTION.idle(i); return { ...rest, ...m, ay: rest.ay + (m.ay - HBASE.ay), by: rest.by + (m.by - HBASE.by) }; }
    case "run": return { ...rest, ...MOTION.run(i), ...h.carry?.(i / 8) };
    case "stop": { const m = MOTION.stop(i); return { ...rest, ...m, ax: rest.ax + m.ax, ay: rest.ay + m.ay, bx: rest.bx + m.bx, by: rest.by + m.by }; }
    case "attack": return { ...rest, ...h.attack.at(Math.min(h.attack.n - 1, i)) };
    case "cast": return { ...rest, ...h.attack.at(Math.min(h.attack.n - 1, i + 1)) };
    case "idle2": return h.idle2 ? { ...rest, ...h.idle2.at(Math.min(h.idle2.n - 1, i)) } : { ...rest, ...MOTION.idle2(i) };
    case "ult": return { ...rest, ...MOTION.ult(i), ...h.ult?.(i) };
    default: return { ...rest, ...MOTION[anim](i) };
  }
}
/** The attack played over the run: legs and lean from the stride, arms, weapon and effects from the attack. */
export function heroRunAttack(h: Hero, run: number, atk: number): HPose {
  const a = heroPose(h, "run", run), b = heroPose(h, "attack", atk);
  for (const k of UPPER) a[k] = b[k];
  a.t = b.t;
  return a;
}
export const heroPix = (sp: string, anim: HeroAnim, i: number): Pix => paintHero(HEROES[sp], heroPose(HEROES[sp], anim, i));
