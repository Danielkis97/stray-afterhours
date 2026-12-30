import { HW, HH, HCX, HGY, paintHero, solve, type Look, type HPose } from "./hero";
import { HEROES, HERO_FRAMES, HERO_FPS, HERO_KEY, heroPose, heroRunAttack } from "./heroes";
import { pen } from "./surface";
import { aimPose, HELD, POINTS } from "./aimpose";

// The twelve playable species, each drawn as its own game character (not the NFT portraits and not the avatar
// presets). Since 12.11. they are posed, lit figures on one shared skeleton (gfx/hero, one file per Stray); this
// module is what the game sees of them: frame size, the animations and a lazily painted atlas per Stray.
export type SpeciesId = "cat" | "bear" | "bunny" | "devil" | "frog" | "robot" | "human" | "dog" | "bull" | "zombie" | "dragon" | "alien";
export const SPECIES_IDS: SpeciesId[] = ["cat", "bear", "bunny", "devil", "frog", "robot", "human", "dog", "bull", "zombie", "dragon", "alien"];
// Frames face right; the figure stands in the middle of the frame with its feet on SP_FOOT.
export const SP_W = HW;
export const SP_H = HH;
export const SP_FOOT = HGY;
// Ten animations per Stray (owner 26.10.: far more animation). attack is each Stray's own move with its own weapon,
// dash a low sprint, ult gathers and rises into the light, die staggers and falls, idle2 is a flourish played now and
// then while standing, victory a jump with a fist in the air. cast is the middle of the attack.
export type SpAnim = "idle" | "run" | "cast" | "hurt" | "attack" | "dash" | "ult" | "die" | "idle2" | "victory" | "stop";
export const SP_FRAMES: Record<SpAnim, number> = HERO_FRAMES;
export const SP_FPS: Record<SpAnim, number> = HERO_FPS;
// One-shot animations play once and hold their last frame; the rest loop.
export const SP_ONCE: Partial<Record<SpAnim, boolean>> = { attack: true, ult: true, die: true, hurt: true, idle2: true, stop: true };
/** The frame that shows a move at its peak (card art, the ultimate banner). */
export const SP_KEY = HERO_KEY;

export type SpeciesAtlas = {
  frames: Record<SpAnim, HTMLCanvasElement[]>;
  flash: HTMLCanvasElement;
  /** The attack played over the run: stride frame and attack frame. */
  runAttack: (run: number, atk: number) => HTMLCanvasElement;
  /** The attack pointed up or down (gfx/aimpose): run -1 while standing. */
  aimed: (run: number, atk: number, step: number) => HTMLCanvasElement;
  /** Paints one aimed picture that is still missing, so that none of them has to be made in the middle of a fight. */
  aimAhead: () => boolean;
  /** The first idle frame cropped to the figure, for portraits. */
  portrait: HTMLCanvasElement;
};
/** The face, n x n pixels of the standing figure round its head: for tiles and frames too small for all of it. */
const shots = new Map<string, HTMLCanvasElement>();
export function headshot(sp: SpeciesId, n: number): HTMLCanvasElement {
  const hit = shots.get(sp + n); if (hit) return hit;
  const h = HEROES[sp], [x, y] = solve({ ...heroPose(h, "idle", 0) }, h.build, null as never, {}).H, cv = document.createElement("canvas"); cv.width = cv.height = n;
  pen(cv).drawImage(speciesAtlas(sp).frames.idle[0], Math.round(n / 2 - HCX - x - 1), Math.round(n * 0.56 - HGY + (h.build.hover ?? 0) - y)); shots.set(sp + n, cv); return cv;
}
/** Every pose a fight asks for, the most common ones first: how he moves and strikes, then the strikes on the run, for whoever points his weapon at every height. */
function* poses(a: SpeciesAtlas, sp: SpeciesId) {
  const atks = POINTS[sp] ? (HELD[sp] ?? [0, 1, 2, 3, 4, 5, 6, 7]) : [];
  for (const m of ["run", "attack", "stop", "hurt", "dash", "ult"] as const) for (let i = 0; i < SP_FRAMES[m]; i++) yield a.frames[m][i];
  if (POINTS[sp]) for (const k of atks) for (let r = -1; r < SP_FRAMES.run; r++) yield a.aimed(r, k, 0);
  for (let k = 0; k < SP_FRAMES.attack; k++) for (let r = 0; r < SP_FRAMES.run; r++) yield a.runAttack(r, k);
  for (const step of [1, -1, 2, -2, 3, -3]) for (const k of atks) for (let r = -1; r < SP_FRAMES.run; r++) yield a.aimed(r, k, step);
}
const atlas = new Map<string, SpeciesAtlas>();
export function speciesAtlas(sp: SpeciesId, look?: Look): SpeciesAtlas {
  const id = look?.rank ? `${sp}:${look.rank}:${look.el}` : sp;
  let a = atlas.get(id);
  if (a) return a;
  let painted = 0; const paint = (h: typeof hero, p: HPose) => { painted++; return paintHero(h, p, look?.rank ? look : undefined); }, hero = HEROES[sp], frames = {} as Record<SpAnim, HTMLCanvasElement[]>, built: Partial<Record<SpAnim, HTMLCanvasElement[]>> = {};
  // Each frame is painted the first time it is asked for, so a new look never holds the game up for a whole set.
  for (const anim of Object.keys(SP_FRAMES) as SpAnim[]) Object.defineProperty(frames, anim, {
    enumerable: true,
    get: () => {
      if (built[anim]) return built[anim];
      const list = new Array<HTMLCanvasElement>(SP_FRAMES[anim]);
      for (let i = 0; i < list.length; i++) Object.defineProperty(list, i, { configurable: true, enumerable: true, get: () => { const cv = paint(hero, heroPose(hero, anim, i)).canvas(); Object.defineProperty(list, i, { value: cv, enumerable: true }); return cv; } });
      return (built[anim] = list);
    },
  });
  const combo = new Map<number, HTMLCanvasElement>(); let ahead: Generator<unknown, void, void> | null = null;
  let flash: HTMLCanvasElement | null = null, portrait: HTMLCanvasElement | null = null;
  a = {
    frames,
    get flash() {
      if (!flash) { const p = paintHero(hero, heroPose(hero, "hurt", 0)); p.silhouette("#fff6e8"); flash = p.canvas(); }
      return flash;
    },
    runAttack(run, atk) {
      const r = run % SP_FRAMES.run, k = Math.min(SP_FRAMES.attack - 1, atk);
      let c = combo.get(r * 16 + k);
      if (!c) combo.set(r * 16 + k, (c = paint(hero, heroRunAttack(hero, r, k)).canvas()));
      return c;
    },
    aimed(run, atk, step) {
      const r = run < 0 ? SP_FRAMES.run : run % SP_FRAMES.run, k = Math.min(SP_FRAMES.attack - 1, atk), id = 1000 + (step + 3) * 256 + r * 16 + k;
      let c = combo.get(id);
      if (!c) combo.set(id, (c = paint(hero, aimPose(sp, k, step, r === SP_FRAMES.run ? -1 : r)).canvas()));
      return c;
    },
    aimAhead() {
      const was = painted; ahead ??= poses(a!, sp); // whatever is there already costs nothing and is passed over
      while (!ahead.next().done) if (painted > was) return true;
      return false;
    },
    get portrait() {
      if (!portrait) {
        const src = frames.idle[0], d = src.getContext("2d")!.getImageData(0, 0, src.width, src.height).data;
        let x0 = src.width, x1 = 0, y0 = src.height, y1 = 0;
        for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (d[(y * src.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const n = Math.max(x1 - x0, y1 - y0) + 3;
        portrait = document.createElement("canvas");
        portrait.width = portrait.height = n;
        pen(portrait).drawImage(src, Math.round((n - (x1 - x0 + 1)) / 2) - x0, n - 2 - y1);
      }
      return portrait;
    },
  };
  atlas.set(id, a);
  return a;
}
