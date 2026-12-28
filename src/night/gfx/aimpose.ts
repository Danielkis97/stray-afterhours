// Figures that point at what they shoot (rules 4, 28.12.). A shot goes where the target is, all the way round, but the
// gun in the picture always lay level: the drawn hand and the shot disagreed. Here the attack of whoever carries a gun,
// or breathes, is posed again for seven heights of aim, from straight up to straight down. Drawing only.
import { UPPER, clamp, solve, type HPose } from "./hero";
import { HEROES, heroPose } from "./heroes";

export const PITCH = Math.PI / 6, STEPS = 3; // a step of 30 degrees, three up and three down
/** Whose weapon can be pointed: for everybody else the side is enough. */
export const POINTS: Partial<Record<string, true>> = { robot: true, cat: true, dragon: true };
/** The step of aim for an angle on the street, whichever side it is on. */
export const pitchOf = (a: number) => clamp(Math.round(Math.atan2(Math.sin(a), Math.abs(Math.cos(a))) / PITCH), -STEPS, STEPS);

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** One arm of three points: up, level, down. */
const three = (q: number, up: number, mid: number, down: number) => (q < 0 ? mix(mid, up, -q) : mix(mid, down, q));

/** The attack `atk` aimed `step` steps below (or above, less than nought) the line of the street. */
export function aimPose(sp: string, atk: number, step: number, run = -1): HPose {
  const h = HEROES[sp], b = heroPose(h, "attack", atk), q = step / STEPS, wa = clamp(step * PITCH, -1.38, 1.38); // straight up would hide the face behind the barrel
  const p: HPose = run < 0 ? { ...b } : heroPose(h, "run", run);
  if (run >= 0) { for (const k of UPPER) p[k] = b[k]; p.t = b.t; }
  if (sp === "robot") {
    const kick = atk >= 2 && atk <= 5 ? atk % 2 : 0;
    p.ax = three(q, 11.2, 9, 9.4) - kick * 1.4 * Math.cos(wa); p.ay = three(q, -1.6, 5.6, 6.4) - kick * 1.4 * Math.sin(wa); p.ab = three(q, 1, b.ab, b.ab);
    p.wa = wa + (b.wa ?? 0) * Math.cos(wa); p.lean = p.lean - q * -0.05 + (q < 0 ? q * 0.1 : 0);
    if (q < 0) { p.bx = mix(p.bx, 4, -q); p.by = mix(p.by, 6, -q); p.tilt = p.tilt + q * 0.2; }
  } else if (sp === "cat") {
    p.ax = three(q, 8.4, b.ax, 8.4); p.ay = three(q, -4.6, b.ay, 7.6); p.wa = wa + (b.wa ?? 0) * (0.35 + 0.65 * Math.cos(wa));
  } else if (sp === "dragon") {
    // The neck goes where the fire goes; the flame itself is thrown by the renderer, so none is painted at the mouth.
    p.e = 0; p.fl = 1; p.mo = 1; p.wb = 0.8;
    p.hx = three(q, 3, 7.2, 6.4); p.hy = three(q, -2.6, 4, 9); p.tilt = three(q, -1.15, 0.02, 1.0); p.lean = run < 0 ? three(q, -0.06, 0.2, 0.3) : p.lean + q * 0.08;
  }
  return p;
}
const tips = new Map<string, [number, number]>();
/** The muzzle, or the mouth, of an aimed figure that looks to the right: seen from the point between its feet. */
export function tipOf(sp: string, step: number): [number, number] {
  const k = sp + step; let t = tips.get(k); if (t) return t;
  const p = aimPose(sp, 3, step), c = solve(p, HEROES[sp].build, null as never, {}), l = sp === "robot" ? 13 : 10;
  t = sp === "dragon" ? (c.hp(16, 5.5) as [number, number]) : [c.HA[0] + Math.cos(p.wa) * l, c.HA[1] + Math.sin(p.wa) * l]; tips.set(k, t); return t;
}
/** The pictures of the attack a held trigger (or a long breath) goes round in, instead of starting to swing again and again. */
export const HELD: Partial<Record<string, number[]>> = { robot: [2, 3, 4, 5], dragon: [3, 4] };
