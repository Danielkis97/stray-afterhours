// What a posed boss figure is made of (see gfx/bossrig): a base pose, named animations that return poses, and a
// painter that turns a pose into pixels through the lit-sprite painter (gfx/rig). Drawing only.
import type { Pix } from "./pixel";

// Every figure is painted on the same canvas; its feet stand at (FCX, FGY).
export const FW = 208, FH = 178, FCX = 102, FGY = 172;

export type Pose = Record<string, number>;
export type Anim = { n: number; fps: number; hold?: number; loop?: boolean; at: (i: number) => Pose };
export type Figure = {
  base: Pose;
  /** Pose fields that switch instead of fading when two poses are blended. */
  switches?: string[];
  anims: Record<string, Anim>;
  paint: (p: Pose, rage: boolean) => Pix;
  /** What a move throws (muzzle flash, coins, smoke), painted over the rendered figure of gfx/bossatlas. */
  fx?: (p: Pose, rage: boolean) => Pix;
  /** The last touch on a rendered picture with its effects (fading out, dissolving). */
  finish?: (out: Pix, p: Pose) => void;
  /**
   * How the boss's states map to animations. "moves" (the bosses in game/bossdefs): wind<n>, go<n>, rel<n> for the
   * move it picked. "states" (the Rat King's own state machine): windA/windB/crouch+air for states 1/2/3 and
   * relA/relB/land right after.
   */
  scheme: "moves" | "states";
  /** Fields forced in phase two outside the phase change (a cap that stays off, a crown that stays askew). */
  rage?: Pose;
};

export const ease = (t: number) => t * t * (3 - 2 * t);
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const hex2 = (a: number) => Math.round(Math.max(0, Math.min(255, a))).toString(16).padStart(2, "0");

// The rendered bosses are seen from 14 degrees above: where a point of a pose shows, `near` pixels in front of the middle.
export const seen = (y: number, near = 0) => y * 0.97 + near * 0.242;

// Blend two (partial) poses of a figure.
export function blender(base: Pose, switches: string[] = []) {
  return (a: Pose, b: Pose, t: number): Pose => {
    const A = { ...base, ...a }, B = { ...base, ...b }, o: Pose = {};
    for (const k in base) o[k] = A[k] + (B[k] - A[k]) * t;
    for (const k of switches) o[k] = t < 0.5 ? A[k] : B[k];
    return o;
  };
}
