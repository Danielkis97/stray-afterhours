import { Pix, darken, lighten, type Color } from "./pixel";
import { text } from "./font";
import type { Species } from "../../model";
import { solid } from "./form";

// Chibi Strays, 36x40 frames, facing right (flip for left). Feet rest on y=37.
export const FRAME_W = 36;
export const FRAME_H = 40;
export const FOOT_Y = 37;
export type Anim = "idle" | "run" | "cast" | "hurt";
export const ANIM_FRAMES: Record<Anim, number> = { idle: 4, run: 6, cast: 3, hurt: 1 };
const INK = "#16121f";

type Pal = { fur: Color; furS: Color; furL: Color; top: Color; topS: Color; topL: Color; pants: Color; shoe: Color; sole: Color };
const PAL: Partial<Record<Species, Pal>> & Record<"cat" | "bear" | "bunny" | "devil" | "frog" | "robot", Pal> = {
  cat: { fur: "#78d2ad", furS: "#479a80", furL: "#b8f2d6", top: "#2d3654", topS: "#1d2238", topL: "#4a5778", pants: "#262c40", shoe: "#ece4d0", sole: "#9aa0ac" },
  bear: { fur: "#5f6678", furS: "#40465a", furL: "#8a92a6", top: "#d6563a", topS: "#9a3628", topL: "#f08a5a", pants: "#2e3446", shoe: "#3a3a44", sole: "#8a8a92" },
  bunny: { fur: "#ebe8f2", furS: "#b4b0c8", furL: "#ffffff", top: "#24232e", topS: "#14131c", topL: "#3e3c4e", pants: "#1c1b24", shoe: "#101016", sole: "#5a5a66" },
  devil: { fur: "#82c48e", furS: "#4f8a62", furL: "#b4e6b8", top: "#26252f", topS: "#15141c", topL: "#403e50", pants: "#1e1d26", shoe: "#2a1a1a", sole: "#6a5a5a" },
  frog: { fur: "#acd04a", furS: "#6f9a2a", furL: "#dcf08a", top: "#d8443a", topS: "#2e5ab0", topL: "#f2c43a", pants: "#2e3a5a", shoe: "#e8e4dc", sole: "#d8443a" },
  robot: { fur: "#f2ede4", furS: "#c4bcb0", furL: "#ffffff", top: "#ee8a2a", topS: "#b0581a", topL: "#ffb85a", pants: "#4a3a6a", shoe: "#3a2a4a", sole: "#8a7aa0" },
};

type Pose = { bob: number; lean: number; footF: number; footB: number; liftF: number; liftB: number; handF: number; handFy: number; handB: number; blink: boolean; cast: number; squash: number };

function pose(anim: Anim, f: number): Pose {
  const base: Pose = { bob: 0, lean: 0, footF: 0, footB: 0, liftF: 0, liftB: 0, handF: 0, handFy: 0, handB: 0, blink: false, cast: 0, squash: 0 };
  if (anim === "idle") return { ...base, bob: f >= 2 ? 1 : 0, handF: 0, handFy: f >= 2 ? 1 : 0, blink: f === 3 };
  if (anim === "run") {
    // Six-frame cycle: contact, down, pass, contact, down, pass.
    const cyc = [
      { footF: 3, footB: -3, liftF: 0, liftB: 1, bob: 0 },
      { footF: 1, footB: -1, liftF: 0, liftB: 2, bob: 1 },
      { footF: -1, footB: 1, liftF: 1, liftB: 0, bob: 0 },
      { footF: -3, footB: 3, liftF: 1, liftB: 0, bob: 0 },
      { footF: -1, footB: 1, liftF: 2, liftB: 0, bob: 1 },
      { footF: 1, footB: -1, liftF: 0, liftB: 1, bob: 0 },
    ][f % 6];
    return { ...base, ...cyc, lean: 1, handF: -cyc.footF, handB: -cyc.footB, handFy: 0 };
  }
  if (anim === "cast") return { ...base, lean: f === 1 ? 1 : 0, handF: 4 + f, handFy: -3 - (f === 1 ? 1 : 0), cast: f + 1, bob: f === 0 ? 1 : 0 };
  return { ...base, lean: -1, bob: 1, handF: -2, handFy: -2, handB: 2, squash: 1 };
}

function limb(p: Pix, x0: number, y0: number, x1: number, y1: number, c: Color) {
  p.line(x0, y0, x1, y1, c, 3);
}

export function paintStray(sp: Species, anim: Anim, f: number): Pix {
  const p = new Pix(FRAME_W, FRAME_H);
  const k = PAL[sp] ?? PAL.cat;
  const ps = pose(anim, f);
  const b = ps.bob, L = ps.lean;
  const hipY = 31 + b;
  // Back leg and shoe.
  const legB = 15 + ps.footB, legF = 20 + ps.footF;
  p.rect(legB - 1, hipY, 3, FOOT_Y - hipY - ps.liftB, darken(k.pants, 0.25));
  p.rect(legB - 2, FOOT_Y - 2 - ps.liftB, 5, 2, darken(k.shoe, 0.25));
  p.hline(legB - 2, FOOT_Y - ps.liftB, 5, darken(k.sole, 0.2));
  // Tail behind the body.
  if (sp === "cat" || sp === "devil") {
    const tc = sp === "devil" ? "#c8443a" : k.fur;
    p.line(12, 30 + b, 8, 28 + b - (f % 2), tc, 2); p.line(8, 28 + b - (f % 2), 7, 24 + b, tc, 2);
    if (sp === "devil") p.poly([[5, 22 + b], [9, 22 + b], [7, 19 + b]], "#c8443a");
  }
  if (sp === "bunny" || sp === "bear") p.disc(12, 30 + b, 2, k.furL);
  // Back arm.
  const shY = 23 + b + Math.round(ps.squash);
  limb(p, 14 + L, shY, 12 + L + ps.handB, 29 + b, darken(k.top, 0.3));
  p.rect(11 + L + ps.handB, 29 + b, 3, 2, darken(sp === "robot" ? "#e8e4dc" : k.fur, 0.25));
  // Torso.
  const ty = 22 + b + ps.squash;
  p.poly([[13 + L, ty], [23 + L, ty], [24 + L, ty + 3], [24 + L, hipY + 1], [12 + L, hipY + 1], [12 + L, ty + 3]], k.top);
  p.rect(12 + L, hipY - 1, 13, 2, k.topS);
  torsoDetail(p, sp, k, 12 + L, ty, hipY);
  // Front leg and shoe.
  p.rect(legF - 1, hipY, 3, FOOT_Y - hipY - ps.liftF, k.pants);
  p.vline(legF - 1, hipY, FOOT_Y - hipY - ps.liftF, lighten(k.pants, 0.15));
  p.rect(legF - 2, FOOT_Y - 2 - ps.liftF, 5, 2, k.shoe);
  p.hline(legF - 1, FOOT_Y - 2 - ps.liftF, 3, lighten(k.shoe, 0.3));
  p.hline(legF - 2, FOOT_Y - ps.liftF, 5, k.sole);
  // Held item and front arm.
  const hx = 22 + L + ps.handF, hy = 28 + b + ps.handFy;
  heldItem(p, sp, hx, hy, ps.cast);
  limb(p, 22 + L, shY, hx, hy, k.top);
  p.line(22 + L, shY, hx, hy, k.topL);
  p.rect(hx - 1, hy, 3, 3, sp === "robot" ? "#ece6dc" : sp === "bunny" ? "#ffffff" : k.fur);
  p.set(hx - 1, hy, lighten(sp === "robot" ? "#ece6dc" : k.fur, 0.3));
  // Head on top.
  head(p, sp, k, 18 + L, 14 + b, ps);
  p.rim("#fff3d6", "#0d0f1c", 0.18, 0.25);
  p.outline(INK);
  return p;
}

function torsoDetail(p: Pix, sp: Species, k: Pal, x: number, ty: number, hipY: number) {
  const cx = x + 6;
  if (sp === "cat") {
    p.vline(cx, ty + 1, hipY - ty - 1, k.topL);
    p.hline(x + 1, ty, 11, k.topL);
  } else if (sp === "bear") {
    // Hoodie with drawstrings and a pouch pocket.
    p.rect(x + 2, ty + 5, 9, 3, k.topS);
    p.vline(cx - 2, ty + 1, 4, "#f0ece0"); p.vline(cx + 2, ty + 1, 4, "#f0ece0");
    p.hline(x, ty, 13, k.topL);
    // Katana grip over the back shoulder.
    p.line(x - 1, ty + 2, x - 5, ty - 8, "#2a2a34", 2); p.line(x - 4, ty - 7, x - 6, ty - 10, "#d8b050", 2);
  } else if (sp === "bunny" || sp === "devil") {
    // Tuxedo: white shirt wedge, lapels, bow tie.
    p.poly([[cx - 2, ty], [cx + 3, ty], [cx + 1, ty + 6]], "#f2efe8");
    p.line(cx - 3, ty, cx, ty + 6, k.topL); p.line(cx + 4, ty, cx + 1, ty + 6, k.topL);
    const tie = sp === "bunny" ? "#c8303a" : "#14131c";
    p.rect(cx - 1, ty + 1, 4, 2, tie); p.set(cx + 1, ty + 1, lighten(tie, 0.3));
    p.set(cx + 1, ty + 4, "#d8d4cc"); p.set(cx + 1, ty + 7, k.topL);
  } else if (sp === "frog") {
    // Colour-block hoodie: red, blue sleeve side, yellow stripe.
    p.rect(x, ty + 3, 13, 2, k.topL);
    p.rect(x + 7, ty + 5, 6, hipY - ty - 5, k.topS);
    p.vline(cx - 1, ty + 1, 2, "#f0ece0"); p.vline(cx + 2, ty + 1, 2, "#f0ece0");
  } else if (sp === "robot") {
    // Clown ruff collar and purple buttons.
    for (let i = 0; i < 7; i++) p.disc(x + 1 + i * 2, ty, 2, i % 2 ? "#f2ede4" : "#ffb85a");
    p.set(cx, ty + 4, "#6a3aa0"); p.set(cx, ty + 7, "#6a3aa0");
  }
}

function heldItem(p: Pix, sp: Species, hx: number, hy: number, cast: number) {
  if (sp === "cat") {
    // Instant camera with rainbow stripe; flash on cast.
    p.rect(hx - 4, hy - 3, 9, 7, "#ece6d4"); p.hline(hx - 4, hy - 3, 9, "#ffffff"); p.rect(hx - 4, hy + 2, 9, 2, "#2a2e3a");
    p.disc(hx + 1, hy, 2, "#2a3040"); p.set(hx + 1, hy, "#7ab8d0"); p.set(hx, hy - 1, "#c8f0ff");
    for (let i = 0; i < 5; i++) p.set(hx - 3 + i, hy + 2, ["#e04a3a", "#f09a2a", "#f0d040", "#40a060", "#3a6ad0"][i]);
    p.rect(hx - 3, hy - 2, 2, 1, cast === 1 || cast === 2 ? "#ffffff" : "#c8c0a8");
    if (cast === 1 || cast === 2) { p.rect(hx - 3, hy - 5, 3, 2, "#fffbe0"); }
  } else if (sp === "bunny") {
    p.disc(hx, hy - 1, 3, "#f8d030"); p.disc(hx + 1, hy - 4, 2, "#f8d030"); p.set(hx + 3, hy - 4, "#f08a20"); p.set(hx + 1, hy - 5, INK);
  } else if (sp === "frog") {
    p.vline(hx + 1, hy - 2, 5, "#2a2a34"); p.disc(hx + 1, hy - 4, 2, "#9aa0ac"); p.set(hx, hy - 5, "#d8dce4");
  } else if (sp === "robot") {
    p.poly([[hx - 4, hy - 1], [hx + 5, hy - 1], [hx + 1, hy + 4]], "#3a8a3a");
    p.poly([[hx - 3, hy - 1], [hx + 4, hy - 1], [hx + 1, hy + 3]], "#e8484a");
    p.set(hx - 1, hy, INK); p.set(hx + 2, hy, INK); p.set(hx + 1, hy + 1, INK);
  } else if (sp === "devil" && cast) {
    p.disc(hx + 1, hy - 2, 2, "#ff8a3a"); p.set(hx + 1, hy - 2, "#fff0a0");
  } else if (sp === "bear" && cast) {
    p.line(hx, hy, hx + 8, hy - 8, "#d8dce8"); p.line(hx + 1, hy, hx + 9, hy - 8, "#9aa0b0");
  }
}

function head(p: Pix, sp: Species, k: Pal, hx: number, hy: number, ps: Pose) {
  const eyeY = hy;
  if (sp === "bunny") {
    // Tall ears, pink inside, sway with the bob.
    const sway = ps.bob ? 1 : 0;
    p.ellipse(hx - 4 - sway, hy - 11, 2, 6, k.fur); p.ellipse(hx - 4 - sway, hy - 11, 1, 4, "#f0a0b8");
    p.ellipse(hx + 2, hy - 12, 2, 6, k.fur); p.ellipse(hx + 2, hy - 12, 1, 4, "#f0a0b8");
  }
  if (sp === "cat") {
    p.poly([[hx - 8, hy - 3], [hx - 7, hy - 10], [hx - 3, hy - 6]], k.fur);
    p.poly([[hx + 3, hy - 6], [hx + 7, hy - 10], [hx + 8, hy - 3]], k.fur);
    p.set(hx - 7, hy - 7, "#f0a0b8"); p.set(hx - 6, hy - 6, "#f0a0b8"); p.set(hx + 6, hy - 7, "#f0a0b8"); p.set(hx + 6, hy - 6, "#f0a0b8");
  }
  if (sp === "devil") {
    p.poly([[hx - 7, hy - 1], [hx - 13, hy - 4], [hx - 7, hy + 2]], k.fur);
    p.poly([[hx + 7, hy - 1], [hx + 13, hy - 4], [hx + 7, hy + 2]], k.fur);
    p.set(hx - 11, hy - 3, k.furS); p.set(hx + 11, hy - 3, k.furS);
  }
  if (sp === "bear") { p.disc(hx - 6, hy - 6, 3, k.fur); p.disc(hx + 6, hy - 6, 3, k.fur); p.disc(hx - 6, hy - 6, 1, k.furS); p.disc(hx + 6, hy - 6, 1, k.furS); }
  // Skull: one lit ball plus a slightly wider jaw for chibi cheeks.
  const rx = sp === "frog" ? 9.5 : 8.5, ry = sp === "frog" ? 7 : 7.5;
  p.ball(hx, hy + 1, rx, ry - 1, k.fur, k.furL, k.furS);
  p.ball(hx, hy, rx - 0.5, ry, k.fur, k.furL, k.furS);
  if (sp !== "robot" && sp !== "frog") p.set(fxBlush(hx) , hy + 3, mixBlush(k.fur));
  // Face, shifted to the right for a three-quarter view.
  const fx = hx + 2;
  if (sp === "cat") {
    goldShades(p, fx, eyeY - 1, "#1a1c2a", "#e8b84a");
    p.set(fx + 3, eyeY + 3, "#f08aa0");
    p.set(fx + 2, eyeY + 5, INK); p.set(fx + 4, eyeY + 5, INK); p.set(fx + 3, eyeY + 4, INK);
    p.hline(hx + 7, eyeY + 3, 3, k.furL); p.hline(hx + 7, eyeY + 5, 2, k.furL);
    // Rabbit-ear headband.
    p.hline(hx - 6, hy - 6, 12, "#f4f0e8");
    p.ellipse(hx - 3, hy - 12, 2, 5, "#f4f0e8"); p.vline(hx - 3, hy - 15, 5, "#f0a0b8");
    p.ellipse(hx + 3, hy - 12, 2, 5, "#f4f0e8"); p.vline(hx + 3, hy - 15, 5, "#f0a0b8");
  } else if (sp === "bear") {
    p.ellipse(fx + 2, eyeY + 4, 4, 3, k.furL);
    p.disc(fx - 2, eyeY, 2, "#f0f4f8"); p.disc(fx + 4, eyeY, 2, "#f0f4f8"); p.hline(fx, eyeY, 2, "#f0f4f8");
    if (!ps.blink) { p.set(fx - 2, eyeY, INK); p.set(fx + 4, eyeY, INK); }
    p.rect(fx + 1, eyeY + 2, 3, 2, INK);
    p.hline(fx - 1, eyeY + 4, 7, INK); p.set(fx - 2, eyeY + 5, INK); p.set(fx + 6, eyeY + 5, INK);
    p.disc(hx - 8, hy + 7, 2, "#f8d030"); p.set(hx - 6, hy + 7, "#f08a20");
  } else if (sp === "bunny") {
    // Black pompadour and blue shades.
    p.ellipse(hx - 1, hy - 6, 7, 3, "#16151e"); p.ellipse(hx + 2, hy - 7, 5, 2, "#2a2838"); p.hline(hx - 2, hy - 8, 5, "#4a4860");
    goldShades(p, fx, eyeY - 1, "#3a6ad8", "#16151e");
    p.set(fx + 3, eyeY + 3, "#f08aa0"); p.hline(fx + 2, eyeY + 5, 3, INK);
  } else if (sp === "devil") {
    p.set(hx - 4, hy - 7, "#e8e0d0"); p.set(hx + 4, hy - 7, "#e8e0d0");
    // Backwards red cap.
    p.ellipse(hx, hy - 5, 8, 3, "#d8443a"); p.hline(hx - 7, hy - 4, 14, "#b0302a"); p.rect(hx - 10, hy - 4, 4, 2, "#b0302a");
    p.disc(fx - 1, eyeY, 2, "#f6f2e0"); p.disc(fx + 4, eyeY, 2, "#f6f2e0");
    if (!ps.blink) { p.set(fx - 1, eyeY, INK); p.set(fx + 4, eyeY, INK); }
    p.hline(fx - 2, eyeY - 3, 3, k.furS); p.hline(fx + 3, eyeY - 3, 3, k.furS);
    p.vline(fx + 2, eyeY + 1, 3, k.furS);
    p.hline(fx, eyeY + 5, 4, INK);
    // Pipe.
    p.hline(fx + 3, eyeY + 5, 4, "#7a4a2a"); p.rect(fx + 6, eyeY + 2, 3, 4, "#7a4a2a"); p.set(fx + 7, eyeY + 2, "#ff9a4a");
    p.set(hx - 8, hy + 2, "#e8c04a"); p.set(hx - 8, hy + 3, "#e8c04a");
  } else if (sp === "frog") {
    // Two-tone FEW cap sits on the crown; the bulging eyes peek out under the brim.
    p.ball(hx, hy - 7, 7.5, 4, "#d8443a", "#f06a5a", "#a02a26");
    p.rect(hx, hy - 11, 8, 5, "#2e5ab0"); p.hline(hx, hy - 11, 7, "#4a7ad8");
    p.rect(hx + 2, hy - 4, 9, 2, "#2e5ab0"); p.hline(hx + 2, hy - 4, 9, "#4a7ad8");
    text(p, "FEW", hx - 5, hy - 10, "#f6f4ec");
    p.ball(fx - 3, eyeY - 1, 3, 3, "#f6f4ec", "#ffffff", "#c8c4bc"); p.ball(fx + 4, eyeY - 1, 3, 3, "#f6f4ec", "#ffffff", "#c8c4bc");
    if (!ps.blink) { p.rect(fx - 2, eyeY - 1, 2, 2, INK); p.rect(fx + 5, eyeY - 1, 2, 2, INK); }
    else { p.hline(fx - 5, eyeY - 1, 5, k.furS); p.hline(fx + 2, eyeY - 1, 5, k.furS); }
    p.hline(fx - 6, eyeY + 4, 12, k.furS); p.set(fx + 6, eyeY + 3, k.furS); p.set(fx - 7, eyeY + 3, k.furS);
    p.ellipse(fx, eyeY + 6, 5, 1, "#e0eca8");
    p.disc(hx - 9, hy + 6, 2, "#f8d030"); p.set(hx - 11, hy + 6, "#f08a20"); p.set(hx - 9, hy + 5, INK);
  } else if (sp === "robot") {
    // Clown face: blue diamonds, red nose, painted grin.
    p.set(fx - 2, eyeY - 2, "#4a6ad8"); p.set(fx - 2, eyeY + 2, "#4a6ad8"); p.set(fx + 4, eyeY - 2, "#4a6ad8"); p.set(fx + 4, eyeY + 2, "#4a6ad8");
    if (!ps.blink) { p.rect(fx - 2, eyeY - 1, 1, 2, INK); p.rect(fx + 4, eyeY - 1, 1, 2, INK); } else { p.hline(fx - 3, eyeY, 3, INK); p.hline(fx + 3, eyeY, 3, INK); }
    p.disc(fx + 1, eyeY + 2, 2, "#e0303a"); p.set(fx, eyeY + 1, "#ff8a8a");
    p.hline(fx - 3, eyeY + 5, 9, "#d8303a"); p.hline(fx - 2, eyeY + 6, 7, "#d8303a"); p.hline(fx - 1, eyeY + 5, 5, "#ffffff");
    // Headphones and APE IN cap.
    p.rect(hx - 9, hy - 2, 3, 6, "#f09a2a"); p.rect(hx + 7, hy - 2, 3, 6, "#f09a2a");
    p.ellipse(hx, hy - 6, 8, 3, "#f0a030"); p.rect(hx + 2, hy - 5, 9, 2, "#d08020"); p.hline(hx - 8, hy - 7, 16, "#ffd080");
  }
}

const fxBlush = (hx: number) => hx + 7;
const mixBlush = (fur: Color) => lighten(fur === "#ebe8f2" ? "#f0a0b8" : "#e88a8a", 0.1);

function goldShades(p: Pix, fx: number, y: number, lens: Color, frame: Color) {
  p.rect(fx - 4, y, 5, 3, frame); p.rect(fx + 2, y, 5, 3, frame); p.hline(fx + 1, y, 1, frame);
  p.rect(fx - 3, y + 1, 3, 2, lens); p.rect(fx + 3, y + 1, 3, 2, lens);
  p.set(fx - 3, y + 1, "#c8e0ff"); p.set(fx + 3, y + 1, "#c8e0ff");
  p.hline(fx - 7, y, 3, frame);
}

export type StrayAtlas = { frames: Record<Anim, HTMLCanvasElement[]>; flash: HTMLCanvasElement };
const atlas = new Map<Species, StrayAtlas>();
export function strayAtlas(sp: Species): StrayAtlas {
  let a = atlas.get(sp);
  if (a) return a;
  const frames = {} as Record<Anim, HTMLCanvasElement[]>;
  for (const anim of Object.keys(ANIM_FRAMES) as Anim[]) frames[anim] = Array.from({ length: ANIM_FRAMES[anim] }, (_, f) => solid(paintStray(sp, anim, f)).canvas());
  const fl = paintStray(sp, "hurt", 0);
  fl.silhouette("#fff6e8");
  a = { frames, flash: fl.canvas() };
  atlas.set(sp, a);
  return a;
}
