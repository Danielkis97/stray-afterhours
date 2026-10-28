import { Pix, darken, lighten, type Color } from "./pixel";

// The twelve playable species, each drawn as its own game character (not the NFT portraits and
// not the avatar presets). 36x40 frames facing right, feet on y=37, same pose rig for all.
export type SpeciesId = "cat" | "bear" | "bunny" | "devil" | "frog" | "robot" | "human" | "dog" | "bull" | "zombie" | "dragon" | "alien";
export const SPECIES_IDS: SpeciesId[] = ["cat", "bear", "bunny", "devil", "frog", "robot", "human", "dog", "bull", "zombie", "dragon", "alien"];
export const SP_W = 36;
export const SP_H = 40;
export const SP_FOOT = 37;
// Ten animations per Stray (owner 26.10.: far more animation). attack has a style per weapon group (shooters aim,
// fire and recoil; blades wind up, swing and follow through; casters gather, raise and thrust), dash leans into a
// sprint, ult crouches and rises with arms up, die falls over and fades (built in the atlas), idle2 is a flourish
// played now and then while standing, victory a bounce with arms raised.
export type SpAnim = "idle" | "run" | "cast" | "hurt" | "attack" | "dash" | "ult" | "die" | "idle2" | "victory";
export const SP_FRAMES: Record<SpAnim, number> = { idle: 4, run: 6, cast: 3, hurt: 3, attack: 6, dash: 3, ult: 6, die: 7, idle2: 6, victory: 4 };
// One-shot animations play once and hold their last frame; the rest loop.
export const SP_ONCE: Partial<Record<SpAnim, boolean>> = { attack: true, ult: true, die: true, hurt: true, idle2: true };
export const SP_FPS: Record<SpAnim, number> = { idle: 5, run: 12, cast: 14, hurt: 14, attack: 16, dash: 14, ult: 10, die: 9, idle2: 8, victory: 8 };
type Style = "shoot" | "slash" | "cast";
const STYLE: Record<SpeciesId, Style> = { cat: "shoot", robot: "shoot", alien: "shoot", bear: "slash", dog: "slash", bull: "slash", devil: "cast", frog: "cast", zombie: "cast", bunny: "cast", dragon: "cast", human: "cast" };
const INK = "#16121f";

type Look = { skin: Color; skinS: Color; skinL: Color; top: Color; topS: Color; topL: Color; pants: Color; shoe: Color; sole: Color; wide?: number };
const LOOK: Record<SpeciesId, Look> = {
  cat: { skin: "#e8a85a", skinS: "#b0703a", skinL: "#ffd8a0", top: "#4a3a32", topS: "#2e241f", topL: "#6e584a", pants: "#2a2a36", shoe: "#5a3a2a", sole: "#2a1a14" },
  bear: { skin: "#7a5238", skinS: "#523422", skinL: "#a87a58", top: "#b8323a", topS: "#7a1e26", topL: "#e8585a", pants: "#2a2a36", shoe: "#3a2e24", sole: "#1a1410", wide: 1 },
  bunny: { skin: "#f2eef6", skinS: "#bab4cc", skinL: "#ffffff", top: "#3a2e4e", topS: "#241c34", topL: "#5a4a74", pants: "#2e2440", shoe: "#16121c", sole: "#4a4458" },
  devil: { skin: "#d8443a", skinS: "#982a26", skinL: "#ff7a5a", top: "#1e1c26", topS: "#121018", topL: "#3a3648", pants: "#1a1820", shoe: "#2a1414", sole: "#100808" },
  frog: { skin: "#6ad05a", skinS: "#3a8a3a", skinL: "#b0f08a", top: "#3a6ad8", topS: "#24449a", topL: "#6a9aff", pants: "#2a2a36", shoe: "#e8e4dc", sole: "#d8443a" },
  robot: { skin: "#b8c0cc", skinS: "#7a8494", skinL: "#e8eef6", top: "#e8842a", topS: "#a8561a", topL: "#ffb05a", pants: "#4a5060", shoe: "#2a2e38", sole: "#14161c" },
  human: { skin: "#e8c0a0", skinS: "#b88a6a", skinL: "#ffe0c8", top: "#262a40", topS: "#161828", topL: "#3e4466", pants: "#1c1e2c", shoe: "#14141c", sole: "#08080c" },
  dog: { skin: "#c8925a", skinS: "#8a5a32", skinL: "#f0c890", top: "#3a5aa0", topS: "#243a6a", topL: "#5a82d0", pants: "#2e2e3a", shoe: "#e8e4dc", sole: "#8a8a92" },
  bull: { skin: "#5a4038", skinS: "#3a2822", skinL: "#7e5e52", top: "#e8e4dc", topS: "#a8a49c", topL: "#ffffff", pants: "#a02a2a", shoe: "#2a2228", sole: "#120e10", wide: 2 },
  zombie: { skin: "#8ab07a", skinS: "#5a7a4a", skinL: "#b8d8a0", top: "#6a5a7a", topS: "#463a52", topL: "#8a7aa0", pants: "#3a3a2e", shoe: "#2a2420", sole: "#14100c" },
  dragon: { skin: "#4ab0a0", skinS: "#2a7a70", skinL: "#8ae0d0", top: "#d8a040", topS: "#9a6a20", topL: "#ffd27a", pants: "#2a3a44", shoe: "#2a3a44", sole: "#141c22" },
  alien: { skin: "#a8e8d8", skinS: "#6aa89a", skinL: "#e0fff6", top: "#b8c0d0", topS: "#7a8294", topL: "#eef2fa", pants: "#8a92a6", shoe: "#5a6274", sole: "#2a2e38" },
};

type Pose = { bob: number; lean: number; footF: number; footB: number; liftF: number; liftB: number; handF: number; handFy: number; handB: number; blink: boolean; cast: number; squash: number; f: number };
function pose(anim: SpAnim, f: number, sp: SpeciesId = "cat"): Pose {
  const base: Pose = { bob: 0, lean: 0, footF: 0, footB: 0, liftF: 0, liftB: 0, handF: 0, handFy: 0, handB: 0, blink: false, cast: 0, squash: 0, f };
  const st = STYLE[sp];
  if (anim === "attack") return { ...base, ...ATTACK[sp][f % 6] };
  if (anim === "dash") return { ...base, lean: 2, footF: 4, footB: -4, liftB: 2 - (f % 2), liftF: f % 2, handF: -3, handFy: 1, handB: -3, bob: f === 1 ? 1 : 0 };
  if (anim === "ult") return { ...base, ...[{ squash: 1, bob: 2, handF: -1, handFy: 2 }, { bob: 1, handFy: -2 }, { handF: 0, handFy: -9, cast: 1, liftF: 1, liftB: 1 }, { handF: 1, handFy: -10, cast: 2, liftF: 1, liftB: 1 }, { handF: 0, handFy: -10, cast: 1, liftF: 1, liftB: 1 }, { handF: 2, handFy: -7, cast: 2 }][f % 6] };
  if (anim === "hurt") return { ...base, lean: f === 1 ? -2 : -1, bob: 1, handF: -2, handFy: -2, handB: 2, squash: f === 2 ? 0 : 1, blink: f === 1 };
  if (anim === "die") return { ...base, lean: -2, bob: 2, handF: -3, handFy: 1, handB: 3, squash: 1, blink: true };
  if (anim === "idle2") {
    const I: Record<Style, Partial<Pose>[]> = {
      shoot: [{ handFy: -3 }, { handFy: -7, cast: 0 }, { handFy: -9, bob: 1 }, { handFy: -6 }, { handFy: -2, blink: true }, { handFy: 0 }],
      slash: [{ handF: -2, handFy: -4 }, { handF: -1, handFy: -9 }, { handF: 3, handFy: -6, lean: 1 }, { handF: 4, handFy: -2, lean: 1 }, { handF: 2, handFy: 0, blink: true }, {}],
      cast: [{ handF: 2, handFy: -2 }, { handF: 3, handFy: -4, cast: 1 }, { handF: 2, handFy: -5, cast: 2 }, { handF: 3, handFy: -4, cast: 1 }, { handF: 1, handFy: -1, blink: true }, {}],
    };
    return { ...base, ...I[st][f % 6] };
  }
  if (anim === "victory") return { ...base, bob: f % 2 ? 0 : -1, liftF: f % 2 ? 0 : 1, liftB: f % 2 ? 0 : 1, handF: 0, handFy: -10 + (f % 2), handB: -2, cast: f % 2 ? 2 : 0 };
  if (anim === "idle") return { ...base, bob: f >= 2 ? 1 : 0, handFy: f >= 2 ? 1 : 0, blink: f === 3 };
  if (anim === "run") {
    const cyc = [
      { footF: 3, footB: -3, liftF: 0, liftB: 1, bob: 0 }, { footF: 1, footB: -1, liftF: 0, liftB: 2, bob: 1 }, { footF: -1, footB: 1, liftF: 1, liftB: 0, bob: 0 },
      { footF: -3, footB: 3, liftF: 1, liftB: 0, bob: 0 }, { footF: -1, footB: 1, liftF: 2, liftB: 0, bob: 1 }, { footF: 1, footB: -1, liftF: 0, liftB: 1, bob: 0 },
    ][f % 6];
    return { ...base, ...cyc, lean: 1, handF: -cyc.footF, handB: -cyc.footB };
  }
  if (anim === "cast") return { ...base, lean: f === 1 ? 1 : 0, handF: 4 + f, handFy: -3 - (f === 1 ? 1 : 0), cast: f + 1, bob: f === 0 ? 1 : 0 };
  return { ...base, lean: -1, bob: 1, handF: -2, handFy: -2, handB: 2, squash: 1 };
}

const limb = (p: Pix, x0: number, y0: number, x1: number, y1: number, c: Color) => p.line(x0, y0, x1, y1, c, 3);
const hand = (sp: SpeciesId, k: Look) => (sp === "bull" ? "#d8303a" : sp === "robot" ? k.skinL : sp === "human" ? "#2a2a34" : k.skin);

export function paintSpecies(sp: SpeciesId, anim: SpAnim, f: number): Pix {
  const p = new Pix(SP_W, SP_H);
  const k = LOOK[sp], ps = pose(anim, f, sp), b = ps.bob, L = ps.lean, w = k.wide ?? 0;
  const hipY = 31 + b;
  // Behind the body: tails, wings, capes.
  behind(p, sp, k, b, ps);
  const legB = 15 + ps.footB, legF = 20 + ps.footF;
  p.rect(legB - 1, hipY, 3, SP_FOOT - hipY - ps.liftB, darken(k.pants, 0.25));
  p.rect(legB - 2, SP_FOOT - 2 - ps.liftB, 5, 2, darken(k.shoe, 0.25));
  p.hline(legB - 2, SP_FOOT - ps.liftB, 5, darken(k.sole, 0.2));
  const shY = 23 + b + ps.squash;
  limb(p, 14 + L - w, shY, 12 + L - w + ps.handB, 29 + b, darken(k.top, 0.3));
  p.rect(11 + L - w + ps.handB, 29 + b, 3 + (sp === "bull" ? 1 : 0), 2 + (sp === "bull" ? 1 : 0), darken(hand(sp, k), 0.25));
  // Torso.
  const ty = 22 + b + ps.squash, x = 12 + L - w;
  p.poly([[13 + L - w, ty], [23 + L + w, ty], [24 + L + w, ty + 3], [24 + L + w, hipY + 1], [12 + L - w, hipY + 1], [12 + L - w, ty + 3]], k.top);
  p.rect(12 + L - w, hipY - 1, 13 + w * 2, 2, k.topS);
  torso(p, sp, k, x, ty, hipY, w);
  p.rect(legF - 1, hipY, 3, SP_FOOT - hipY - ps.liftF, k.pants);
  p.vline(legF - 1, hipY, SP_FOOT - hipY - ps.liftF, lighten(k.pants, 0.15));
  p.rect(legF - 2, SP_FOOT - 2 - ps.liftF, 5, 2, k.shoe);
  p.hline(legF - 1, SP_FOOT - 2 - ps.liftF, 3, lighten(k.shoe, 0.3));
  p.hline(legF - 2, SP_FOOT - ps.liftF, 5, k.sole);
  const hx = 22 + L + w + ps.handF, hy = 28 + b + ps.handFy;
  held(p, sp, hx, hy, ps.cast, f);
  if (anim === "attack" || anim === "ult" || anim === "victory" || anim === "idle2") flourish(p, sp, anim, f, hx, hy, 18 + L, 24 + b);
  limb(p, 22 + L + w, shY, hx, hy, k.top);
  p.line(22 + L + w, shY, hx, hy, k.topL);
  const hc = hand(sp, k), big = sp === "bull" ? 1 : 0;
  p.rect(hx - 1 - big, hy - big, 3 + big * 2, 3 + big * 2, hc);
  p.set(hx - 1 - big, hy - big, lighten(hc, 0.3));
  head(p, sp, k, 18 + L, 14 + b, ps);
  p.rim("#fff3d6", "#0d0f1c", 0.3, 0.3);
  p.selout(INK);
  return p;
}

function behind(p: Pix, sp: SpeciesId, k: Look, b: number, ps: Pose) {
  const wag = ps.f % 2;
  if (sp === "cat") {
    p.line(12, 30 + b, 8, 27 + b - wag, k.skin, 2); p.line(8, 27 + b - wag, 6, 22 + b, k.skin, 2);
    p.set(8, 27 + b - wag, k.skinS); p.set(6, 23 + b, k.skinS);
  } else if (sp === "devil") {
    p.line(12, 30 + b, 7, 29 + b - wag, k.skinS, 2); p.line(7, 29 + b - wag, 5, 24 + b, k.skinS, 2);
    p.poly([[3, 23 + b], [8, 23 + b], [5, 19 + b]], k.skin);
  } else if (sp === "dog") {
    p.line(12, 29 + b, 8, 25 + b - wag * 2, k.skin, 2); p.set(8, 25 + b - wag * 2, k.skinL);
  } else if (sp === "dragon") {
    // Tail with back spikes and folded wings.
    p.line(12, 31 + b, 6, 33 + b, k.skin, 3); p.line(6, 33 + b, 2, 30 + b - wag, k.skin, 2);
    p.set(5, 31 + b, k.topL); p.set(3, 29 + b - wag, k.topL);
    p.poly([[13, 22 + b], [4, 12 + b - wag], [6, 20 + b], [3, 19 + b - wag], [10, 26 + b]], k.skinS);
    p.line(13, 22 + b, 4, 12 + b - wag, k.skinL);
  } else if (sp === "human") {
    // Scarf tail streaming back.
    p.poly([[14, 21 + b], [5, 22 + b + wag], [4, 25 + b + wag], [14, 24 + b]], "#8a2ad8");
    p.hline(6, 23 + b + wag, 6, "#b05aff");
  } else if (sp === "zombie") {
    p.rect(10, 26 + b, 3, 6, k.topS);
  } else if (sp === "bull") {
    p.line(11, 30 + b, 8, 33 + b, k.skinS, 1); p.rect(7, 33 + b, 2, 2, INK);
  } else if (sp === "bunny" || sp === "bear") {
    p.disc(11, 30 + b, 2, sp === "bunny" ? k.skinL : k.skinS);
  }
}

function torso(p: Pix, sp: SpeciesId, k: Look, x: number, ty: number, hipY: number, w: number) {
  const cx = x + 6 + w;
  switch (sp) {
    case "cat":
      // Long duster coat with a gun belt.
      p.rect(x - 1, hipY - 2, 3, 5, k.top); p.rect(x + 11, hipY - 2, 3, 5, k.top);
      p.line(cx - 2, ty, cx, hipY, k.topL); p.hline(x, hipY - 3, 13, "#8a5a2a"); p.set(cx + 3, hipY - 3, "#e8c04a");
      p.poly([[x, ty], [x + 3, ty - 2], [x + 4, ty + 2]], k.topL);
      break;
    case "bear":
      // Haori with white trim and an obi belt.
      p.line(cx - 3, ty, cx + 1, hipY - 2, "#f0ece0"); p.line(cx + 3, ty, cx + 1, hipY - 2, "#f0ece0");
      p.rect(x, hipY - 4, 13 + w * 2, 2, "#2a2a36"); p.set(cx, hipY - 4, "#e8c04a");
      break;
    case "bunny":
      // Pinstripe suit, red shirt, gold chain.
      for (let i = 0; i < 4; i++) p.vline(x + 2 + i * 3, ty + 3, hipY - ty - 3, k.topL);
      p.poly([[cx - 2, ty], [cx + 3, ty], [cx + 1, ty + 6]], "#c8303a");
      p.line(cx - 3, ty + 2, cx + 4, ty + 2, "#e8c04a"); p.set(cx + 1, ty + 3, "#ffe08a");
      break;
    case "devil":
      // Hoodie with a glowing sigil.
      p.hline(x, ty, 13, k.topL); p.rect(x + 3, ty + 5, 7, 3, k.topS);
      p.set(cx, ty + 3, "#ff8a3a"); p.set(cx - 1, ty + 4, "#ff8a3a"); p.set(cx + 1, ty + 4, "#ff8a3a"); p.set(cx, ty + 5, "#ffd25c");
      break;
    case "frog":
      // Rapper hoodie: drawstrings, a kangaroo pocket and a gold chain.
      p.vline(cx - 2, ty + 1, 4, "#f0f0f0"); p.vline(cx + 2, ty + 1, 4, "#f0f0f0");
      p.line(cx - 4, ty + 1, cx, ty + 5, "#e8c04a"); p.line(cx, ty + 5, cx + 4, ty + 1, "#e8c04a"); p.set(cx, ty + 6, "#ffe08a");
      p.rect(x + 3, hipY - 5, 7, 3, k.topS); p.hline(x + 3, hipY - 5, 7, k.topL);
      break;
    case "robot":
      // Chest plate with vents and a core light.
      p.rect(x + 2, ty + 2, 9, 5, k.skinS); p.rect(x + 3, ty + 3, 7, 3, "#2a2e38");
      p.disc(cx, ty + 4, 1, "#5af0ff"); for (let i = 0; i < 3; i++) p.hline(x + 3, hipY - 4 + i, 7, i % 2 ? k.topS : k.topL);
      break;
    case "human":
      // Hooded cloak with straps and a belt of throwing knives.
      p.line(x + 1, ty + 1, x + 11, hipY - 3, "#4a3a2a"); p.hline(x, hipY - 3, 13, "#2a2a34");
      for (let i = 0; i < 3; i++) p.set(x + 3 + i * 3, hipY - 4, "#d8dce8");
      break;
    case "dog":
      // Varsity jacket with a big letter.
      p.rect(x, ty, 3, hipY - ty, "#f0ece0"); p.rect(x + 10, ty, 3, hipY - ty, "#f0ece0");
      p.rect(cx - 1, ty + 3, 3, 4, "#f0ece0"); p.set(cx, ty + 4, k.top);
      break;
    case "bull":
      // Tank top and a champion belt.
      p.rect(x + 2 + w, ty, 9, 3, k.skin); p.set(cx, ty + 1, k.skinS);
      p.rect(x, hipY - 4, 13 + w * 2, 3, "#e8c04a"); p.rect(cx - 2, hipY - 5, 5, 4, "#ffd25c"); p.set(cx, hipY - 4, "#d8303a");
      break;
    case "zombie":
      // Torn shirt, ribs showing through, stitches.
      p.poly([[x + 7, ty + 2], [x + 12, ty + 2], [x + 11, ty + 7], [x + 8, ty + 6]], k.skin);
      p.hline(x + 8, ty + 3, 3, k.skinS); p.hline(x + 8, ty + 5, 3, k.skinS);
      for (let i = 0; i < 3; i++) p.set(x + 2 + i * 2, hipY - 2 + (i % 2), k.topS);
      break;
    case "dragon":
      // Gold scale chest plate.
      p.poly([[cx - 4, ty], [cx + 5, ty], [cx + 3, hipY - 1], [cx - 2, hipY - 1]], k.top);
      for (let r = 0; r < 3; r++) p.hline(cx - 3 + r, ty + 2 + r * 2, 7 - r * 2, k.topL);
      break;
    case "alien":
      // Silver jumpsuit with a glowing badge and a seam.
      p.vline(cx, ty, hipY - ty, k.topS); p.disc(cx - 3, ty + 3, 1, "#5af0a0"); p.hline(x, hipY - 3, 13, k.topL);
      break;
  }
}

// Every Stray attacks its own way with its own weapon (owner 26.10.: "each one is its own class"). Six frames
// each; the matching effect is painted by attackFx.
const ATTACK: Record<SpeciesId, Partial<Pose>[]> = {
  // Alley Cat, revolver: fans the hammer with the off hand, three quick shots, a kick of recoil each.
  cat: [{ handF: 4, handFy: -2 }, { handF: 4, handFy: -2, handB: 6, cast: 1, lean: -1 }, { handF: 3, handFy: -3, handB: 5 }, { handF: 4, handFy: -2, handB: 6, cast: 2, lean: -1 }, { handF: 3, handFy: -3, handB: 5, cast: 1 }, { handF: 2, handFy: -1 }],
  // Clown Bot, gatling arm: braces, the barrels spin up, a long burst that shoves it back.
  robot: [{ squash: 1, handF: 2 }, { squash: 1, handF: 3, cast: 0 }, { lean: -1, handF: 3, cast: 1 }, { lean: -2, handF: 2, cast: 2, bob: 1 }, { lean: -2, handF: 2, cast: 1 }, { lean: -1, handF: 2 }],
  // Graviton, gravity orb: lifts the orb overhead, it swells, then it is hurled forward.
  alien: [{ handF: 0, handFy: -3 }, { handF: -1, handFy: -9, liftF: 1 }, { handF: 0, handFy: -11, liftF: 1, liftB: 1, cast: 1 }, { lean: 2, handF: 7, handFy: -4, cast: 2 }, { lean: 1, handF: 5, handFy: -2 }, { handF: 2 }],
  // Ronin, katana: crouched iaido stance, then one flat cut straight across, blade held out after.
  bear: [{ squash: 1, bob: 2, handF: -3, handFy: 2, footF: 2 }, { squash: 1, bob: 2, handF: -4, handFy: 1, footF: 3 }, { lean: 2, handF: 8, handFy: -1, cast: 1, footF: 4, footB: -3 }, { lean: 2, handF: 8, handFy: -1, cast: 2, footF: 4, footB: -3 }, { lean: 1, handF: 6, handFy: 0 }, { handF: 2, handFy: 1 }],
  // Good Boy, spiked bat: a full overhead home-run swing from behind the shoulder down to the ground.
  dog: [{ lean: -2, handF: -6, handFy: -9 }, { lean: -2, handF: -5, handFy: -11, liftF: 1 }, { lean: 1, handF: 2, handFy: -8, cast: 1 }, { lean: 2, handF: 7, handFy: 2, cast: 2, squash: 1 }, { lean: 2, handF: 6, handFy: 4, squash: 1 }, { handF: 2, handFy: 1 }],
  // Brawler, fists: a jab with the front fist, a cross with the back fist, an uppercut to finish.
  bull: [{ lean: 1, handF: 7, handFy: -2, cast: 1 }, { handF: 2, handB: 2 }, { lean: 2, handF: 1, handB: 10, cast: 2, footF: 2 }, { handF: 2, handB: 3 }, { lean: 1, handF: 5, handFy: -8, cast: 1, liftF: 1 }, { handF: 1 }],
  // Smoker, hellfire: a flame kindles in the cupped hand, grows into a fireball, thrown side-arm.
  devil: [{ handF: 1, handFy: 1, squash: 1 }, { handF: 2, handFy: -1, cast: 1 }, { handF: -2, handFy: -2, cast: 2, lean: -1 }, { lean: 2, handF: 7, handFy: -3, cast: 1 }, { lean: 1, handF: 6, handFy: -2 }, { handF: 2 }],
  // Mic Drop, microphone: mic up to the mouth, a breath, then the bass drop booms out in rings.
  frog: [{ handF: -1, handFy: -6 }, { handF: -2, handFy: -8, squash: 1 }, { handF: -2, handFy: -8, cast: 1, lean: 1 }, { handF: -2, handFy: -8, cast: 2, lean: 1, bob: 1 }, { handF: -1, handFy: -7, cast: 1 }, { handF: 1, handFy: -2 }],
  // Grave Shift, soul lantern: raises the lantern, it flares green and souls spill out.
  zombie: [{ handF: 1, handFy: -2 }, { handF: 1, handFy: -7 }, { handF: 2, handFy: -10, cast: 1 }, { handF: 2, handFy: -10, cast: 2, bob: 1 }, { handF: 2, handFy: -8, cast: 1 }, { handF: 1, handFy: -2 }],
  // The Don, rubber ducks: an underhand lob, the duck sails out of the hand.
  bunny: [{ handF: -3, handFy: 3, squash: 1 }, { handF: -2, handFy: 4, squash: 1 }, { lean: 1, handF: 4, handFy: -4, cast: 1 }, { lean: 1, handF: 6, handFy: -7, cast: 2 }, { handF: 4, handFy: -4 }, { handF: 1 }],
  // Wyrm, breath: rears back, chest swells, then breathes fire forward with both claws braced.
  dragon: [{ lean: -2, bob: -1, handFy: -2 }, { lean: -2, squash: 1, handF: -1, handB: -1 }, { lean: 2, handF: 3, handB: 3, cast: 1 }, { lean: 2, handF: 3, handB: 3, cast: 2 }, { lean: 2, handF: 3, handB: 3, cast: 1 }, { lean: 1, handF: 1 }],
  // Alley Shade, shadow knives: arms cross over the chest, then snap open to fling knives both ways.
  human: [{ handF: -4, handFy: -3, handB: 4 }, { handF: -5, handFy: -4, handB: 5, squash: 1 }, { lean: 1, handF: 8, handFy: -4, handB: -4, cast: 1 }, { lean: 1, handF: 8, handFy: -2, handB: -5, cast: 2 }, { handF: 5, handFy: -1, handB: -2 }, { handF: 1 }],
};

// The effect each Stray's attack throws, painted into its frames.
function attackFx(p: Pix, sp: SpeciesId, f: number, hx: number, hy: number, cx: number, cy: number) {
  const [c0, c1, c2] = AURA[sp];
  const star = (x: number, y: number, r: number) => { p.disc(x, y, r, c2); p.disc(x, y, Math.max(0, r - 1), c1); p.set(x, y, c0); for (const [dx, dy] of [[r + 1, 0], [-r - 1, 0], [0, r + 1], [0, -r - 1]]) p.set(x + dx, y + dy, c1); };
  switch (sp) {
    case "cat": if (f === 1 || f === 3 || f === 4) { star(hx + 10, hy - 2, f === 4 ? 1 : 2); p.set(hx + 3, hy - 4, "#ffd25c"); } break;
    case "robot":
      if (f >= 2 && f <= 4) { star(hx + 12, hy - 1 + (f % 2) * 2, 2); p.set(hx + 15, hy - 3 + f, c1); }
      if (f === 3 || f === 4) { p.rect(hx + 2, hy - 6 - f, 2, 1, "#ffd25c"); p.rect(hx + 5, hy - 4 - f, 2, 1, "#c89a20"); } // shell casings
      break;
    case "alien":
      if (f === 2) { p.disc(hx + 2, hy - 6, 4, "#3a1a6a"); p.disc(hx + 2, hy - 6, 3, c2); p.disc(hx + 2, hy - 6, 1, c0); }
      if (f === 3) for (let a = 0; a < Math.PI * 2; a += 0.4) p.set(hx + 4 + Math.cos(a) * 6, hy - 4 + Math.sin(a) * 6, c1);
      break;
    case "bear":
      if (f === 2 || f === 3) for (let x = -8; x <= 16; x++) { if (f === 3 && x < 2) continue; p.set(cx + x, cy - 1, c0); p.set(cx + x, cy, c1); if (x % 3) p.set(cx + x, cy + 1, c2); }
      break;
    case "dog":
      if (f === 2 || f === 3) for (let a = -2.2; a <= (f === 2 ? -0.6 : 0.9); a += 0.06) for (let t = 0; t < 3; t++) { const r = 14 - t; p.set(cx + Math.cos(a) * r + 1, cy - 2 + Math.sin(a) * r, t ? c1 : c0); }
      if (f === 4) for (const dx of [-3, 0, 3]) p.set(hx + 6 + dx, hy + 6, "#c8b090");
      break;
    case "bull":
      if (f === 0) star(hx + 5, hy - 1, 2);
      if (f === 2) star(cx + 12, cy + 4, 3);
      if (f === 4) star(hx + 3, hy - 6, 2);
      break;
    case "devil":
      if (f >= 1 && f <= 2) { p.disc(hx + 1, hy - 4, f + 1, "#ff6a2a"); p.disc(hx + 1, hy - 5, f, "#ffd25c"); p.set(hx + 1, hy - 8 - f, "#ffb04a"); }
      if (f === 3) { p.disc(hx + 8, hy - 4, 3, "#e8501e"); p.disc(hx + 8, hy - 4, 2, "#ffb03a"); p.set(hx + 8, hy - 4, "#fff6c8"); p.line(hx + 1, hy - 4, hx + 5, hy - 4, "#ff9a2a"); }
      break;
    case "frog":
      if (f >= 2 && f <= 4) for (let k = 0; k < f - 1; k++) { const r = 5 + k * 4; for (let a = -0.9; a <= 0.9; a += 0.15) p.set(cx + 8 + Math.cos(a) * r, cy - 9 + Math.sin(a) * r, k % 2 ? c1 : c2); }
      break;
    case "zombie":
      if (f >= 2 && f <= 4) for (let i = 0; i < f; i++) { const a = f * 0.9 + i * 2.1; p.disc(hx + 1 + Math.cos(a) * (4 + i * 2), hy - 6 + Math.sin(a) * 3 - i * 2, 1, c1); p.set(hx + 1 + Math.cos(a) * (4 + i * 2), hy - 7 + Math.sin(a) * 3 - i * 2, c0); }
      break;
    case "bunny":
      if (f === 3) { p.disc(hx + 4, hy - 9, 3, "#f8d030"); p.disc(hx + 5, hy - 12, 2, "#f8d030"); p.set(hx + 7, hy - 12, "#f08a20"); p.set(hx + 5, hy - 13, "#16121f"); }
      if (f === 4) { p.disc(hx + 9, hy - 12, 2, "#f8d030"); p.set(hx + 10, hy - 14, "#f8d030"); }
      break;
    case "dragon":
      // Fire cone from the mouth (head front is around cx + 8, cy - 12).
      if (f >= 2 && f <= 4) for (let x = 0; x < 10 + f * 2; x++) { const h = Math.floor(x / 3); for (let y = -h; y <= h; y++) p.set(cx + 10 + x, cy - 11 + y, x < 3 ? "#fff6c8" : Math.abs(y) < h / 2 ? "#ffb03a" : "#e8501e"); }
      break;
    case "human":
      if (f === 2 || f === 3) { const d = (f - 1) * 5; p.line(hx + 2, hy - 2, hx + 2 + d, hy - 5, c1); p.set(hx + 3 + d, hy - 5, c0); p.line(cx - 6, cy, cx - 6 - d, cy - 3, c1); p.set(cx - 7 - d, cy - 3, c0); }
      break;
  }
}

// Element colour per Stray for its effects: core, mid, edge.
const AURA: Record<SpeciesId, [Color, Color, Color]> = {
  cat: ["#ffffff", "#e0c8ff", "#9a6aff"], bear: ["#ffffff", "#d8eaff", "#8ab8ff"], bunny: ["#ffffff", "#bff0ff", "#4aa8f0"], devil: ["#fff6c8", "#ffb03a", "#e8501e"],
  frog: ["#f4ffd0", "#8cf05a", "#2e9a3a"], robot: ["#fff6c8", "#ffd25c", "#e8842a"], human: ["#f0e0ff", "#b05aff", "#6a2ab8"], dog: ["#ffffff", "#f0d8a8", "#c8945a"],
  bull: ["#fff6c8", "#ff7a5a", "#c8261a"], zombie: ["#e0ffc0", "#8cf05a", "#3a8a3a"], dragon: ["#fff6c8", "#ffb04a", "#4ab0a0"], alien: ["#e0fff6", "#5af0ff", "#8a4aff"],
};
// Effects baked into the frames so they read even at 36 px: a white crescent on a blade swing, an energy ball
// growing in a caster's hand, an aura around the body on the ultimate, sparkles on victory and flourishes.
function flourish(p: Pix, sp: SpeciesId, anim: SpAnim, f: number, hx: number, hy: number, cx: number, cy: number) {
  const [c0, c1, c2] = AURA[sp];
  if (anim === "attack") attackFx(p, sp, f, hx, hy, cx, cy);
  if (anim === "ult" && f >= 2) {
    // Aura ring around the body, pulsing between frames, and a spark above the raised hand.
    const r = f % 2 ? 15 : 14;
    for (let a = 0; a < Math.PI * 2; a += 0.12) if (((a * 10) | 0) % 3 !== (f % 3)) p.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.1, (a * 10 | 0) % 2 ? c1 : c2);
    p.disc(hx + 1, hy - 3, 2, c1); p.set(hx + 1, hy - 3, c0);
  }
  if (anim === "victory") for (let i = 0; i < 3; i++) { const x = cx - 10 + ((i * 11 + f * 7) % 22), y = 4 + ((i * 5 + f * 3) % 8); p.set(x, y, c0); p.set(x - 1, y, c1); p.set(x + 1, y, c1); p.set(x, y - 1, c1); p.set(x, y + 1, c1); }
  if (anim === "idle2" && (f === 2 || f === 3)) p.set(hx + 1, hy - 8 - f, c0);
}

function held(p: Pix, sp: SpeciesId, hx: number, hy: number, cast: number, f: number) {
  const fire = cast === 1 || cast === 2;
  switch (sp) {
    case "cat":
      // Revolver; muzzle flash crackles with volt.
      p.rect(hx, hy - 2, 7, 2, "#3a3a44"); p.hline(hx, hy - 2, 7, "#8a8a9a"); p.rect(hx + 1, hy, 2, 3, "#6a4a2a"); p.disc(hx + 3, hy - 1, 1, "#5a5a66");
      if (fire) { p.set(hx + 8, hy - 2, "#ffffff"); p.set(hx + 9, hy - 3, "#c39bff"); p.set(hx + 9, hy - 1, "#c39bff"); p.set(hx + 10, hy - 2, "#e8d8ff"); }
      break;
    case "bear":
      p.line(hx, hy + 1, hx + (fire ? 11 : 6), hy - (fire ? 6 : 11), "#e8eef6"); p.line(hx + 1, hy + 1, hx + (fire ? 12 : 7), hy - (fire ? 5 : 10), "#9aa0b0");
      p.rect(hx - 1, hy, 2, 2, "#e8c04a");
      break;
    case "bunny":
      // A rubber duck henchman.
      p.disc(hx + 1, hy - 1, 3, "#f8d030"); p.disc(hx + 2, hy - 4, 2, "#f8d030"); p.set(hx + 4, hy - 4, "#f08a20"); p.set(hx + 2, hy - 5, INK);
      break;
    case "devil":
      p.disc(hx + 1, hy - 3, fire ? 3 : 2, "#ff6a2a"); p.disc(hx + 1, hy - 3, 1, "#fff0a0"); p.set(hx + 1, hy - 6 - (f % 2), "#ffb04a");
      break;
    case "frog":
      p.vline(hx + 1, hy - 3, 6, "#2a2a34"); p.ball(hx + 1, hy - 5, 2, 2, "#9aa0ac", "#e8ecf4", "#5a6070");
      if (fire) { p.set(hx + 4, hy - 7, "#8cf05a"); p.set(hx + 5, hy - 5, "#8cf05a"); p.set(hx + 4, hy - 3, "#8cf05a"); }
      break;
    case "robot":
      // Gatling arm.
      p.rect(hx, hy - 2, 9, 5, "#5a6070"); for (let i = 0; i < 3; i++) p.hline(hx + 1, hy - 2 + i * 2, 9, i === (f % 3) ? "#e8eef6" : "#2a2e38");
      if (fire) p.rect(hx + 10, hy - 2, 2, 5, "#ffd25c");
      break;
    case "human":
      p.line(hx + 1, hy, hx + 6, hy - 5, "#d8dce8"); p.set(hx + 6, hy - 5, "#ffffff"); p.rect(hx, hy, 2, 2, "#4a3a2a");
      if (fire) { p.set(hx + 7, hy - 7, "#b05aff"); p.set(hx + 8, hy - 6, "#8a2ad8"); }
      break;
    case "dog":
      // Spiked baseball bat.
      p.line(hx, hy + 1, hx + 4, hy - 9, "#b0804a", 2); p.line(hx + 3, hy - 6, hx + 5, hy - 10, "#c8945a", 3);
      p.set(hx + 6, hy - 8, "#d8dce8"); p.set(hx + 2, hy - 9, "#d8dce8");
      break;
    case "bull":
      if (fire) { p.set(hx + 4, hy - 1, "#ffffff"); p.set(hx + 5, hy, "#ffd25c"); p.set(hx + 4, hy + 2, "#ffffff"); }
      break;
    case "zombie":
      // Grave lantern with a green flame.
      p.vline(hx + 1, hy - 3, 3, "#3a3a44"); p.rect(hx - 1, hy - 1, 5, 6, "#3a3a44"); p.rect(hx, hy, 3, 4, "#8cf05a"); p.set(hx + 1, hy + 1, "#e0ffc0");
      break;
    case "dragon":
      if (fire) { p.disc(hx + 2, hy - 2, 2, "#ffb04a"); p.set(hx + 2, hy - 2, "#fff0a0"); }
      break;
    case "alien":
      // Floating gravity orb with an orbiting speck.
      p.disc(hx + 2, hy - 5, 3, "#3a1a6a"); p.disc(hx + 2, hy - 5, 2, "#8a4aff"); p.set(hx + 1, hy - 6, "#e8d8ff");
      p.set(hx + 2 + [4, 0, -4, 0][f % 4], hy - 5 + [0, 3, 0, -3][f % 4], "#5af0ff");
      break;
  }
}

function eyes(p: Pix, fx: number, y: number, ps: Pose, white: Color, pupil: Color = INK) {
  p.disc(fx - 1, y, 2, white); p.disc(fx + 4, y, 2, white);
  if (!ps.blink) { p.set(fx - 1, y, pupil); p.set(fx + 4, y, pupil); p.set(fx, y, pupil); p.set(fx + 5, y, pupil); }
  else { p.hline(fx - 3, y, 4, INK); p.hline(fx + 2, y, 4, INK); }
}

function head(p: Pix, sp: SpeciesId, k: Look, hx: number, hy: number, ps: Pose) {
  const fx = hx + 2, ey = hy;
  // Things behind the skull.
  if (sp === "bunny") {
    p.ellipse(hx - 4, hy - 12, 2, 6, k.skin); p.ellipse(hx - 4, hy - 12, 1, 4, "#f0a0b8");
    p.poly([[hx + 1, hy - 6], [hx + 4, hy - 6], [hx + 9, hy - 14], [hx + 6, hy - 16]], k.skin); p.line(hx + 3, hy - 7, hx + 7, hy - 14, "#f0a0b8");
  }
  if (sp === "cat") { p.poly([[hx - 8, hy - 3], [hx - 7, hy - 11], [hx - 2, hy - 6]], k.skin); p.poly([[hx + 3, hy - 6], [hx + 7, hy - 11], [hx + 8, hy - 3]], k.skin); p.set(hx + 6, hy - 8, "#f0a0b8"); }
  if (sp === "bear") { p.disc(hx - 6, hy - 6, 3, k.skin); p.disc(hx + 6, hy - 6, 3, k.skin); p.disc(hx + 6, hy - 6, 1, k.skinS); }
  if (sp === "dog") { p.ellipse(hx - 7, hy + 1, 3, 6, k.skinS); p.ellipse(hx - 7, hy + 2, 2, 4, darken(k.skinS, 0.2)); }
  if (sp === "bull") {
    p.poly([[hx - 7, hy - 3], [hx - 14, hy - 7], [hx - 13, hy - 12], [hx - 10, hy - 6]], "#f0ece0");
    p.poly([[hx + 7, hy - 3], [hx + 14, hy - 7], [hx + 13, hy - 12], [hx + 10, hy - 6]], "#f0ece0");
    p.set(hx - 13, hy - 11, "#c8c0b0"); p.set(hx + 13, hy - 11, "#c8c0b0");
  }
  if (sp === "dragon") { p.poly([[hx - 5, hy - 5], [hx - 10, hy - 12], [hx - 3, hy - 7]], "#f0e0b0"); p.poly([[hx + 1, hy - 7], [hx + 2, hy - 14], [hx + 5, hy - 6]], "#f0e0b0"); }
  if (sp === "alien") { p.line(hx - 3, hy - 9, hx - 6, hy - 15, k.skinS); p.disc(hx - 6, hy - 15, 1, "#5af0a0"); p.line(hx + 3, hy - 9, hx + 6, hy - 15, k.skinS); p.disc(hx + 6, hy - 15, 1, "#5af0a0"); }
  if (sp === "devil") { p.poly([[hx - 5, hy - 6], [hx - 9, hy - 13], [hx - 2, hy - 8]], "#2a2028"); p.poly([[hx + 2, hy - 8], [hx + 7, hy - 14], [hx + 6, hy - 6]], "#2a2028"); p.set(hx - 8, hy - 12, "#5a4a5a"); }
  if (sp === "frog") { p.ball(fx - 2, hy - 6, 3.5, 3, k.skin, k.skinL, k.skinS); p.ball(fx + 5, hy - 6, 3.5, 3, k.skin, k.skinL, k.skinS); }

  // Skull.
  const rx = sp === "alien" ? 9.5 : sp === "frog" ? 9.5 : sp === "bull" ? 9 : 8.5, ry = sp === "alien" ? 9 : sp === "frog" ? 6.5 : 7.5;
  p.ball(hx, hy + 1, rx, ry - 1, k.skin, k.skinL, k.skinS);
  p.ball(hx, hy, rx - 0.5, ry, k.skin, k.skinL, k.skinS);

  switch (sp) {
    case "cat":
      // Wide-brim gunslinger hat, a little "w" cat mouth, sly eyes.
      p.ellipse(hx + 1, hy - 5, 12, 2, "#3a2a22"); p.rect(hx - 5, hy - 10, 11, 5, "#4a362a"); p.hline(hx - 5, hy - 7, 11, "#c8303a"); p.hline(hx - 5, hy - 10, 11, "#6a4e3a");
      for (let i = 0; i < 3; i++) p.set(hx - 6 + i * 3, hy - 2, k.skinS);
      eyes(p, fx, ey, ps, "#f0f0a0"); p.set(fx + 2, ey + 3, "#f08aa0");
      p.set(fx + 1, ey + 4, INK); p.set(fx + 2, ey + 5, INK); p.set(fx + 3, ey + 4, INK); p.set(fx + 4, ey + 5, INK); p.set(fx + 5, ey + 4, INK);
      break;
    case "bear":
      // Straw kasa hat, calm eyes.
      p.poly([[hx - 12, hy - 4], [hx + 13, hy - 4], [hx + 1, hy - 13]], "#d8b870"); p.line(hx - 12, hy - 4, hx + 13, hy - 4, "#a8884a"); p.line(hx - 5, hy - 7, hx + 7, hy - 7, "#e8d090");
      p.ellipse(fx + 2, ey + 4, 4, 3, k.skinL); eyes(p, fx, ey, ps, "#f0ece0");
      p.rect(fx + 1, ey + 2, 3, 2, INK);
      break;
    case "bunny":
      // Fedora between the ears, half-lidded boss eyes, cigar.
      p.ellipse(hx, hy - 6, 10, 2, "#241c34"); p.rect(hx - 6, hy - 11, 12, 5, "#2e2440"); p.hline(hx - 6, hy - 8, 12, "#c8303a");
      eyes(p, fx, ey, ps, "#ffffff"); p.hline(fx - 3, ey - 2, 4, k.skinS); p.hline(fx + 2, ey - 2, 4, k.skinS);
      p.set(fx + 2, ey + 3, "#f0a0b8"); p.hline(fx + 3, ey + 5, 6, "#8a5a3a"); p.set(fx + 9, ey + 5, "#ff6a2a");
      break;
    case "devil":
      // Hood up, glowing eyes, goatee.
      p.poly([[hx - 9, hy + 6], [hx - 9, hy - 3], [hx - 3, hy - 9], [hx + 6, hy - 8], [hx + 9, hy - 2], [hx + 4, hy - 5], [hx - 4, hy - 4], [hx - 6, hy + 6]], "#1e1c26");
      p.rect(fx - 3, ey - 1, 3, 2, "#ffd25c"); p.rect(fx + 3, ey - 1, 3, 2, "#ffd25c"); p.set(fx - 2, ey - 1, "#ffffff"); p.set(fx + 4, ey - 1, "#ffffff");
      p.hline(fx, ey + 4, 5, INK); p.poly([[fx + 1, ey + 5], [fx + 4, ey + 5], [fx + 2, ey + 8]], "#2a1414");
      break;
    case "frog":
      // Big eye bulbs on top, a pale throat, and a wide smug grin with a tongue tip.
      p.disc(fx - 2, hy - 6, 2, "#f6f4ec"); p.disc(fx + 5, hy - 6, 2, "#f6f4ec");
      if (!ps.blink) { p.rect(fx - 1, hy - 7, 2, 2, INK); p.rect(fx + 6, hy - 7, 2, 2, INK); p.set(fx - 1, hy - 7, "#ffffff"); p.set(fx + 6, hy - 7, "#ffffff"); }
      else { p.hline(fx - 4, hy - 6, 5, k.skinS); p.hline(fx + 3, hy - 6, 5, k.skinS); }
      p.ellipse(hx + 1, hy + 4, 7, 2, "#e8d878"); p.hline(hx - 4, hy + 5, 10, "#c8b050");
      p.hline(fx - 5, ey + 2, 13, INK); p.set(fx - 6, ey + 1, INK); p.set(fx + 8, ey + 1, INK); p.set(fx + 4, ey + 3, "#f07a9a"); p.set(fx + 5, ey + 3, "#f07a9a");
      p.set(fx - 4, ey, "#9ae07a"); p.set(fx + 7, ey, "#9ae07a");
      break;
    case "robot":
      // Square head plate with an LED visor scanning across.
      p.rect(hx - 8, hy - 7, 17, 14, k.skin); p.rect(hx - 8, hy - 7, 17, 2, k.skinL); p.rect(hx - 8, hy + 5, 17, 2, k.skinS);
      p.rect(hx - 5, ey - 2, 14, 5, "#14161c"); p.rect(hx - 4 + ((ps.f * 3) % 10), ey - 1, 4, 3, "#ff3a4a"); p.hline(hx - 5, ey - 2, 14, "#3a3e4a");
      p.vline(hx, hy - 12, 5, k.skinS); p.disc(hx, hy - 13, 2, "#ffd25c"); p.rect(hx - 10, hy - 2, 2, 5, k.topS);
      break;
    case "human":
      // A person under a deep hood: hair fringe, plain human eyes, a cloth mask over mouth and chin only.
      p.poly([[hx - 10, hy + 7], [hx - 10, hy - 2], [hx - 4, hy - 10], [hx + 6, hy - 10], [hx + 10, hy - 2], [hx + 10, hy + 4], [hx + 4, hy - 4], [hx - 4, hy - 4], [hx - 6, hy + 7]], "#262a40");
      p.line(hx - 4, hy - 9, hx + 5, hy - 9, "#3e4466");
      p.hline(hx - 4, hy - 4, 9, "#2a1a14"); p.set(hx - 4, hy - 3, "#2a1a14"); p.set(hx + 1, hy - 3, "#2a1a14"); p.set(hx + 4, hy - 3, "#2a1a14");
      eyes(p, fx, ey, ps, "#ffffff"); p.hline(fx - 3, ey - 2, 3, "#2a1a14"); p.hline(fx + 3, ey - 2, 3, "#2a1a14");
      p.rect(fx - 4, ey + 3, 12, 4, "#3a2a4a"); p.hline(fx - 4, ey + 3, 12, "#5a4a6a");
      break;
    case "dog":
      // Snout, nose, backwards cap, spiked collar.
      p.ellipse(fx + 5, ey + 3, 4, 3, k.skinL); p.rect(fx + 7, ey + 1, 3, 2, INK); p.hline(fx + 3, ey + 5, 5, INK);
      eyes(p, fx - 1, ey - 1, ps, "#ffffff");
      p.ellipse(hx - 1, hy - 6, 8, 3, "#3a5aa0"); p.rect(hx - 11, hy - 6, 4, 2, "#243a6a");
      p.hline(hx - 6, hy + 8, 12, "#c8303a"); for (let i = 0; i < 4; i++) p.set(hx - 5 + i * 3, hy + 9, "#d8dce8");
      break;
    case "bull":
      // Heavy brow, wide muzzle, gold nose ring.
      p.ellipse(fx + 3, ey + 4, 6, 3, "#8a6a5e"); p.set(fx + 1, ey + 3, INK); p.set(fx + 5, ey + 3, INK);
      p.disc(fx + 3, ey + 7, 2, "#e8c04a"); p.disc(fx + 3, ey + 7, 1, "#8a6a5e");
      p.hline(fx - 4, ey - 3, 12, k.skinS); p.rect(fx - 2, ey - 2, 2, 2, "#ff5a4a"); p.rect(fx + 4, ey - 2, 2, 2, "#ff5a4a");
      p.rect(hx - 4, hy - 9, 6, 3, "#2a1a14");
      break;
    case "zombie":
      // Mismatched eyes, stitched scalp, exposed brain patch.
      p.ellipse(hx - 2, hy - 6, 5, 2, "#e88aa0"); p.set(hx - 3, hy - 6, "#c86a80"); p.set(hx, hy - 7, "#c86a80");
      p.line(hx + 2, hy - 7, hx + 7, hy - 2, k.skinS); for (let i = 0; i < 3; i++) p.set(hx + 3 + i * 2, hy - 7 + i * 2, INK);
      p.disc(fx - 1, ey, 3, "#f0f0d0"); p.set(fx - 1, ey, INK); p.disc(fx + 5, ey, 1, "#f0f0d0"); p.set(fx + 5, ey, "#c8303a");
      p.hline(fx - 1, ey + 4, 6, INK); p.set(fx + 1, ey + 5, "#f0f0d0"); p.set(fx + 3, ey + 5, "#f0f0d0");
      break;
    case "dragon":
      // Long snout with nostrils, slit eyes, a lick of fire on cast.
      p.ellipse(fx + 6, ey + 3, 5, 3, k.skin); p.hline(fx + 3, ey + 5, 8, k.skinS); p.set(fx + 9, ey + 1, INK);
      p.disc(fx, ey - 1, 2, "#ffd25c"); if (!ps.blink) p.vline(fx, ey - 2, 3, INK);
      p.hline(hx - 6, hy - 4, 8, k.skinL);
      if (ps.cast) { p.set(fx + 12, ey + 3, "#ffb04a"); p.set(fx + 13, ey + 2, "#ff6a2a"); p.set(fx + 13, ey + 4, "#ffd25c"); }
      break;
    case "alien":
      // Huge black almond eyes, tiny mouth.
      p.poly([[fx - 5, ey - 1], [fx - 1, ey - 3], [fx, ey + 1], [fx - 3, ey + 3]], INK); p.poly([[fx + 3, ey + 1], [fx + 4, ey - 3], [fx + 8, ey - 1], [fx + 6, ey + 3]], INK);
      p.set(fx - 2, ey - 1, "#8af0ff"); p.set(fx + 5, ey - 1, "#8af0ff");
      p.hline(fx + 1, ey + 5, 2, k.skinS);
      break;
  }
}

// Death: the slumped pose tips over backwards around the feet, lies flat, then fades out. The frame is wider
// than the others (SP_W + 40) so the body never gets cut off; draw it centred on its own width.
export const SP_DIE_W = SP_W + 40;
function dieFrame(sp: SpeciesId, f: number): HTMLCanvasElement {
  const src = paintSpecies(sp, "die", f).canvas();
  const c = document.createElement("canvas");
  c.width = SP_DIE_W; c.height = SP_H;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const ang = [0.15, 0.45, 0.85, 1.25, 1.5, 1.57, 1.57][f], alpha = [1, 1, 1, 1, 1, 0.6, 0.25][f];
  g.globalAlpha = alpha;
  // Lying flat the body is about 24 px thick around the pivot, so the pivot rises as it tips over.
  g.translate(SP_DIE_W - 18, SP_FOOT - 12 * Math.sin(ang));
  g.rotate(-ang);
  g.drawImage(src, -SP_W / 2, -SP_FOOT);
  return c;
}

export type SpeciesAtlas = { frames: Record<SpAnim, HTMLCanvasElement[]>; flash: HTMLCanvasElement };
const atlas = new Map<SpeciesId, SpeciesAtlas>();
export function speciesAtlas(sp: SpeciesId): SpeciesAtlas {
  let a = atlas.get(sp);
  if (a) return a;
  const frames = {} as Record<SpAnim, HTMLCanvasElement[]>;
  for (const anim of Object.keys(SP_FRAMES) as SpAnim[]) frames[anim] = Array.from({ length: SP_FRAMES[anim] }, (_, f) => anim === "die" ? dieFrame(sp, f) : paintSpecies(sp, anim, f).canvas());
  const fl = paintSpecies(sp, "hurt", 0);
  fl.silhouette("#fff6e8");
  a = { frames, flash: fl.canvas() };
  atlas.set(sp, a);
  return a;
}
