import { Pix } from "../gfx/pixel";
import type { ClassId, Element, SkillDef } from "../data/content";
import type { Run } from "../game/run";
import type { Enemy, OwnedSkill, Shot } from "../game/types";
import type { Fx } from "../game/skills";

// Each Stray's own skill pack lives in its own file (owner 29.10.: 16 own skills per Stray, every one with an
// evolution). A pack brings the skill data, what each skill does, its sprites, its icons and its sound; the
// game picks them up through strays/index. Behaviour gets the shared helpers from game/skills as `k`, so packs
// never import game code (that would be an import cycle through data/content).

export const lv = (n: number, base: number, step: number) => Math.round(base + step * (n - 1));

// Sprite painter with a cache and the Strays' ink outline, like gfx/fun.
const cache = new Map<string, HTMLCanvasElement>();
export function sprite(key: string, w: number, h: number, paint: (p: Pix) => void, outline = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(w, h);
  paint(p);
  // One light for everything a Stray throws (owner 13.11.): lit from the upper left, shaded on the far side, like the
  // figures themselves.
  if (outline) { p.rim("#fff3d6", "#0d0f1c", 0.34, 0.32); p.outline("#14111f"); }
  const cv = p.canvas();
  cache.set(key, cv);
  return cv;
}

type Hit = Parameters<Run["dealDamage"]>[3];
export type Kit = {
  shot: (run: Run, kind: Shot["kind"], x: number, y: number, dx: number, dy: number, speed: number, damage: number, el: Shot["el"], extra?: Partial<Shot>) => Shot;
  junk: (run: Run, art: string, x: number, y: number, vx: number, vy: number, damage: number, el: Shot["el"], extra?: Partial<Shot>) => Shot;
  toss: (run: Run, art: string, tx: number, ty: number, damage: number, el: Shot["el"], flight: number, land: (s: Shot) => void, extra?: Partial<Shot>) => Shot;
  dropOn: (run: Run, art: string, tx: number, ty: number, damage: number, el: Shot["el"], flight: number, land: (s: Shot) => void, extra?: Partial<Shot>) => Shot;
  blast: (run: Run, x: number, y: number, r: number, dmg: number, el: Element | null, opts?: Hit, knock?: number) => void;
  impact: (run: Run, x: number, y: number, r: number, fx: Fx, heavy?: boolean, color?: string) => void;
  cone: (run: Run, ang: number, range: number, arc: number, dmg: number, el: Element | null, opts?: Hit) => void;
  lineHit: (run: Run, x0: number, y0: number, ux: number, uy: number, len: number, w: number, dmg: number, el: Element | null, opts?: Hit) => void;
  drag: (run: Run, x: number, y: number, r: number, speed: number, dt: number) => void;
  crowd: (run: Run, x: number, y: number, range: number) => Enemy | null;
  toward: (run: Run, e: Enemy) => { x: number; y: number };
  lunge: (run: Run, ux: number, uy: number, t: number) => void;
  quip: (run: Run, x: number, y: number, text: string, color: string, p?: number) => void;
  // Per-skill memory of when each enemy was last hit (enemy id -> run time), for "once per x seconds" contact hits.
  memo: (s: OwnedSkill) => Map<number, number>;
};
// What a skill sees each tick. `px, py` is the player's chest; `st` the run stats (haste, area, duration, multi...).
// Shot ticks also run once on the frame their life runs out, so an end-of-life effect checks `if (s.life > 0) return`.
export type Ctx = { run: Run; s: OwnedSkill; def: SkillDef; dmg: number; evo: boolean; dt: number; px: number; py: number; st: Run["stats"] };
// `fuse`: street packs only, the two skill ids this one is fused from (a fusion is never offered as a new skill).
export type StraySkill = Omit<SkillDef, "id" | "only" | "signature" | "fusion"> & { act: (k: Kit, c: Ctx) => void; sound?: string; fuse?: [string, string] };
export type Synth = { tone: (from: number, to: number, dur: number, vol: number, type?: OscillatorType, delay?: number) => void; hiss: (dur: number, vol: number, freq: number, delay?: number) => void };
export type Pack = {
  // The Stray that owns these skills; a street pack (no cls) is open to everyone.
  cls?: ClassId;
  skills: Record<string, StraySkill>;
  art: Record<string, (frame: number) => HTMLCanvasElement>;
  // icon index -> [sprite, x, y] placed on the 24 px icon tile. Each pack owns ten indexes (see strays/index).
  icons: Record<number, () => [HTMLCanvasElement, number, number]>;
  // Sound name -> synth recipe; r is a small random pitch factor around 1.
  sounds: Record<string, (a: Synth, r: number) => void>;
};
