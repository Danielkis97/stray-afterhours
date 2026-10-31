import type { ClassId, SkillDef } from "../data/content";
import type { Kit, Ctx, Pack, Synth } from "./api";
import { cat } from "./cat";
import { street } from "./street";
import { human } from "./human";
import { dog } from "./dog";
import { bunny } from "./bunny";
import { robot } from "./robot";
import { alien } from "./alien";
import { bear } from "./bear";
import { devil } from "./devil";
import { frog } from "./frog";
import { bull } from "./bull";
import { zombie } from "./zombie";
import { dragon } from "./dragon";
import { street2 } from "./street2";

// All skill packs. Icon indexes (arcana end at 159): street2 (more street skills) 280-289, street (CASH street
// skills; street packs are open to every Stray) 290-299,
// cat 300-309, bear 310-319, devil 320-329, frog 330-339, bunny 340-349, robot 350-359, alien 360-369, bull 370-379,
// zombie 380-389, dragon 390-399, human 400-409, dog 410-419.
const PACKS = [street, street2, cat, human, dog, bunny, robot, alien, bear, devil, frog, bull, zombie, dragon] as const;

type Skills = (typeof PACKS)[number]["skills"];
type KeysOf<T> = T extends unknown ? keyof T : never;
export type StraySkillId = KeysOf<Skills> & string;

export const STRAY_DEFS = {} as Record<StraySkillId, Omit<SkillDef, "id"> & { id: StraySkillId; only?: ClassId[] }>;
export const STRAY_ACT: Partial<Record<string, (k: Kit, c: Ctx) => void>> = {};
export const STRAY_CUE: Partial<Record<string, string>> = {};
export const STRAY_ART: Record<string, (frame: number) => HTMLCanvasElement> = {};
export const STRAY_ICONS: Record<number, () => [HTMLCanvasElement, number, number]> = {};
export const STRAY_SOUNDS: Record<string, (a: Synth, r: number) => void> = {};
for (const p of PACKS as readonly Pack[]) {
  for (const [id, sk] of Object.entries(p.skills)) {
    if (id in STRAY_DEFS) throw Error(`skill id ${id} is in two packs`);
    const { act, sound, fuse, ...def } = sk as typeof sk & { sound?: string; fuse?: [string, string] };
    (STRAY_DEFS as Record<string, unknown>)[id] = { ...def, id, ...(p.cls ? { only: [p.cls] } : {}), ...(fuse ? { fusion: fuse } : {}) };
    STRAY_ACT[id] = act as (k: Kit, c: Ctx) => void;
    if (sound) STRAY_CUE[id] = `s:${sound}`;
  }
  Object.assign(STRAY_ART, p.art);
  Object.assign(STRAY_ICONS, p.icons);
  Object.assign(STRAY_SOUNDS, p.sounds);
}
