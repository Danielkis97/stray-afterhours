import { Pix, darken, lighten, type Color } from "./pixel";

// Layered avatar system. A Rig gives anchor points for every animation frame and view;
// each layer paints relative to those anchors, so new layers animate for free.
export const AV_W = 36;
export const AV_H = 40;
export const AV_FOOT = 37;
const INK = "#16121f";

export type View = "side" | "front" | "back";
export type AvAnim = "idle" | "run" | "cast" | "hurt";
export const AV_FRAMES: Record<AvAnim, number> = { idle: 4, run: 6, cast: 3, hurt: 1 };
export const VIEWS: View[] = ["front", "side", "back"];

export type Rig = {
  view: View; bob: number; lean: number; hipY: number; shoulderY: number;
  legA: { x: number; lift: number }; legB: { x: number; lift: number }; // A is front/right leg
  handA: { x: number; y: number }; handB: { x: number; y: number };
  head: { x: number; y: number }; blink: boolean; cast: number; squash: number;
};

export function rig(view: View, anim: AvAnim, f: number): Rig {
  let bob = 0, lean = 0, footA = 0, footB = 0, liftA = 0, liftB = 0, hA = 0, hAy = 0, hB = 0, blink = false, cast = 0, squash = 0;
  if (anim === "idle") { bob = f >= 2 ? 1 : 0; hAy = f >= 2 ? 1 : 0; blink = f === 3; }
  else if (anim === "run") {
    const c = [[3, -3, 0, 1, 0], [1, -1, 0, 2, 1], [-1, 1, 1, 0, 0], [-3, 3, 1, 0, 0], [-1, 1, 2, 0, 1], [1, -1, 0, 1, 0]][f % 6];
    [footA, footB, liftA, liftB, bob] = c;
    lean = 1; hA = -footA; hB = -footB;
  } else if (anim === "cast") { lean = f === 1 ? 1 : 0; hA = 4 + f; hAy = -3 - (f === 1 ? 1 : 0); cast = f + 1; bob = f === 0 ? 1 : 0; }
  else { lean = -1; bob = 1; hA = -2; hAy = -2; hB = 2; squash = 1; }
  const hipY = 31 + bob;
  if (view === "side") {
    return { view, bob, lean, hipY, shoulderY: 23 + bob + squash, legA: { x: 20 + footA, lift: liftA }, legB: { x: 15 + footB, lift: liftB },
      handA: { x: 22 + lean + hA, y: 28 + bob + hAy }, handB: { x: 12 + lean + hB, y: 29 + bob }, head: { x: 18 + lean, y: 14 + bob }, blink, cast, squash };
  }
  // Front and back: legs alternate lifting, arms swing a little vertically.
  const swing = anim === "run" ? Math.sign(footA) : 0;
  return { view, bob, lean: 0, hipY, shoulderY: 23 + bob + squash, legA: { x: 21, lift: liftA }, legB: { x: 15, lift: liftB },
    handA: { x: 26 + (anim === "cast" ? 1 : 0), y: 28 + bob - swing + (anim === "cast" ? -3 : 0) }, handB: { x: 10, y: 28 + bob + swing }, head: { x: 18, y: 14 + bob }, blink, cast, squash };
}

// ---------------------------------------------------------------- appearance data
export type Archetype = "whiskered" | "round" | "longear" | "smooth";
export const ARCHETYPES: { id: Archetype; name: string }[] = [
  { id: "whiskered", name: "Whiskered" }, { id: "round", name: "Round ears" }, { id: "longear", name: "Long ears" }, { id: "smooth", name: "Smooth" },
];
export type ColorKey = "fur" | "top" | "pants" | "shoes" | "accent" | "hair" | "eyes";
export type SlotKey = "eyes" | "brows" | "mouth" | "hair" | "headwear" | "face" | "top" | "pants" | "shoes" | "back" | "held";
export type Appearance = { archetype: Archetype; colors: Record<ColorKey, Color>; layers: Record<SlotKey, string> };

export const PALETTES: Record<ColorKey, Color[]> = {
  fur: ["#78d2ad", "#5f6678", "#ebe8f2", "#82c48e", "#acd04a", "#e8a840", "#c87a5a", "#8a6a9a", "#5a8ad8", "#d86a8a", "#3a3a48", "#f0d8b0"],
  top: ["#2d3654", "#d6563a", "#24232e", "#3a8a5a", "#e8c040", "#c83a8a", "#5a8ad8", "#e8e4dc", "#7a4a2a", "#4a2a6a", "#ee8a2a", "#1a6a6a"],
  pants: ["#262c40", "#2e3446", "#1c1b24", "#4a3a6a", "#5a4a3a", "#3a5a8a", "#6a6a6a", "#8a2a2a"],
  shoes: ["#ece4d0", "#3a3a44", "#101016", "#e8443a", "#3a6ad0", "#f0c040"],
  accent: ["#e8b84a", "#ff4fd8", "#5af0ff", "#8cf05a", "#ff7a3a", "#c39bff", "#ffffff", "#e84a5a"],
  hair: ["#16151e", "#6a4a2a", "#e8c070", "#c83a3a", "#5af0ff", "#ff4fd8", "#e8e4dc", "#8cf05a"],
  eyes: ["#1a1a24", "#3a6ad8", "#2e8a4a", "#8a3a2a", "#c39bff", "#e8b84a"],
};

type Paint = (p: Pix, r: Rig, a: Appearance) => void;
type Layer = { id: string; name: string; paint: Paint; fits?: Archetype[]; hides?: SlotKey[] };
const side = (r: Rig) => r.view === "side";
const front = (r: Rig) => r.view === "front";
const back = (r: Rig) => r.view === "back";
const shade = (c: Color) => darken(c, 0.3);
const light = (c: Color) => lighten(c, 0.25);
const limb = (p: Pix, x0: number, y0: number, x1: number, y1: number, c: Color) => p.line(x0, y0, x1, y1, c, 3);

// ---------------------------------------------------------------- base body
function paintLegs(p: Pix, r: Rig, a: Appearance, which: "A" | "B") {
  const leg = which === "A" ? r.legA : r.legB, dim = side(r) && which === "B";
  const pants = dim ? shade(a.colors.pants) : a.colors.pants, shoe = dim ? shade(a.colors.shoes) : a.colors.shoes;
  const h = AV_FOOT - r.hipY - leg.lift;
  if (a.layers.pants === "shorts") { p.rect(leg.x - 1, r.hipY, 3, 3, pants); p.rect(leg.x - 1, r.hipY + 3, 3, Math.max(0, h - 3), dim ? shade(a.colors.fur) : a.colors.fur); }
  else { p.rect(leg.x - 1, r.hipY, 3, h, pants); if (!dim) p.vline(leg.x - 1, r.hipY, h, light(pants)); if (a.layers.pants === "track") p.vline(leg.x + 1, r.hipY, h, a.colors.accent); }
  const sy = AV_FOOT - 2 - leg.lift, sw = side(r) ? 5 : 4, sx = side(r) ? leg.x - 2 : leg.x - 2 + (which === "A" ? 0 : 0);
  if (a.layers.shoes === "boots") { p.rect(sx, sy - 2, sw, 4, shade(shoe)); p.hline(sx, sy - 2, sw, shoe); }
  else if (a.layers.shoes === "slides") { p.hline(sx, sy + 1, sw, shoe); p.hline(sx, sy, sw, a.colors.fur); }
  else { p.rect(sx, sy, sw, 2, shoe); p.hline(sx + 1, sy, 3, light(shoe)); p.hline(sx, AV_FOOT - leg.lift, sw, "#9aa0ac"); }
}
function paintArm(p: Pix, r: Rig, a: Appearance, which: "A" | "B") {
  const hand = which === "A" ? r.handA : r.handB, dim = side(r) && which === "B";
  const sx = side(r) ? (which === "A" ? 22 + r.lean : 14 + r.lean) : which === "A" ? 23 : 13;
  const sleeve = a.layers.top === "tee" ? a.colors.fur : a.colors.top;
  limb(p, sx, r.shoulderY, hand.x, hand.y, dim ? shade(sleeve) : sleeve);
  if (a.layers.top === "tee") p.rect(sx - 1, r.shoulderY - 1, 3, 3, dim ? shade(a.colors.top) : a.colors.top);
  p.rect(hand.x - 1, hand.y, 3, 3, dim ? shade(a.colors.fur) : a.colors.fur);
}
function paintTorso(p: Pix, r: Rig, a: Appearance) {
  const L = side(r) ? r.lean : 0, ty = 22 + r.bob + r.squash, x = side(r) ? 12 + L : 12, c = a.colors.top;
  p.poly([[x + 1, ty], [x + 11, ty], [x + 12, ty + 3], [x + 12, r.hipY + 1], [x, r.hipY + 1], [x, ty + 3]], c);
  p.rect(x, r.hipY - 1, 13, 2, shade(c));
  const cx = x + 6;
  const t = a.layers.top;
  if (back(r)) {
    if (t === "hoodie" || t === "colorblock") p.poly([[cx - 4, ty - 1], [cx + 5, ty - 1], [cx + 3, ty + 4], [cx - 2, ty + 4]], shade(c));
    if (t === "bomber") p.hline(x, ty + 1, 13, a.colors.accent);
    return;
  }
  if (t === "hoodie") { p.rect(x + 2, ty + 5, 9, 3, shade(c)); p.vline(cx - 2, ty + 1, 4, "#f0ece0"); p.vline(cx + 2, ty + 1, 4, "#f0ece0"); }
  else if (t === "bomber") { p.vline(cx, ty + 1, r.hipY - ty - 1, a.colors.accent); p.hline(x, ty, 13, light(c)); p.rect(x, r.hipY - 1, 13, 2, a.colors.accent); }
  else if (t === "tux") { p.poly([[cx - 2, ty], [cx + 3, ty], [cx + 1, ty + 6]], "#f2efe8"); p.rect(cx - 1, ty + 1, 4, 2, a.colors.accent); p.set(cx + 1, ty + 4, "#d8d4cc"); }
  else if (t === "tee") { p.rect(x + 3, ty + 3, 7, 4, a.colors.accent); p.hline(x + 4, ty + 4, 5, light(a.colors.accent)); }
  else if (t === "colorblock") { p.rect(x, ty + 3, 13, 2, a.colors.accent); p.rect(x + 7, ty + 5, 6, r.hipY - ty - 5, shade(c)); }
}

// ---------------------------------------------------------------- head
function paintEars(p: Pix, r: Rig, a: Appearance, behind: boolean) {
  const { x: hx, y: hy } = r.head, f = a.colors.fur, inner = "#f0a0b8";
  if (a.layers.headwear === "beanie" || a.layers.headwear === "bucket") return;
  if (a.archetype === "whiskered" && !behind) {
    p.poly([[hx - 8, hy - 3], [hx - 7, hy - 10], [hx - 3, hy - 6]], f); p.poly([[hx + 3, hy - 6], [hx + 7, hy - 10], [hx + 8, hy - 3]], f);
    if (!back(r)) { p.set(hx - 7, hy - 7, inner); p.set(hx - 6, hy - 6, inner); p.set(hx + 6, hy - 7, inner); p.set(hx + 6, hy - 6, inner); }
  } else if (a.archetype === "round" && behind) {
    p.disc(hx - 6, hy - 6, 3, f); p.disc(hx + 6, hy - 6, 3, f); if (!back(r)) { p.disc(hx - 6, hy - 6, 1, shade(f)); p.disc(hx + 6, hy - 6, 1, shade(f)); }
  } else if (a.archetype === "longear" && behind) {
    const s = r.bob ? 1 : 0;
    p.ellipse(hx - 4 - s, hy - 11, 2, 6, f); p.ellipse(hx + 3, hy - 12, 2, 6, f);
    if (!back(r)) { p.ellipse(hx - 4 - s, hy - 11, 1, 4, inner); p.ellipse(hx + 3, hy - 12, 1, 4, inner); }
  }
}
function paintSkull(p: Pix, r: Rig, a: Appearance) {
  const { x: hx, y: hy } = r.head, f = a.colors.fur;
  const rx = a.archetype === "smooth" ? 9 : 8.5;
  p.ball(hx, hy + 1, rx, 6.5, f, light(f), shade(f));
  p.ball(hx, hy, rx - 0.5, 7.5, f, light(f), shade(f));
  if (front(r) && a.archetype !== "smooth") p.ellipse(hx, hy + 4, 4, 2, lighten(f, 0.35));
  if (side(r) && a.archetype !== "smooth") p.ellipse(hx + 5, hy + 3, 3, 2, lighten(f, 0.35));
}
// Face features sit at fx (eye centre line); side view shifts them right for three-quarter.
const faceX = (r: Rig) => (side(r) ? r.head.x + 2 : r.head.x);
function eyePair(r: Rig): [number, number] { const fx = faceX(r); return side(r) ? [fx - 2, fx + 4] : [fx - 4, fx + 4]; }
const LAYERS: Record<SlotKey, Layer[]> = {
  eyes: [
    { id: "dot", name: "Dots", paint: (p, r, a) => { if (back(r)) return; const y = r.head.y; for (const x of eyePair(r)) r.blink ? p.hline(x - 1, y, 3, INK) : p.rect(x - 1, y - 1, 2, 2, a.colors.eyes); } },
    { id: "big", name: "Big", paint: (p, r, a) => { if (back(r)) return; const y = r.head.y; for (const x of eyePair(r)) { if (r.blink) { p.hline(x - 1, y, 3, INK); continue; } p.disc(x, y, 2, "#f6f4ec"); p.rect(x, y - 1, 2, 2, a.colors.eyes); p.set(x, y - 1, "#ffffff"); } } },
    { id: "sleepy", name: "Sleepy", paint: (p, r, a) => { if (back(r)) return; const y = r.head.y; for (const x of eyePair(r)) { p.hline(x - 1, y, 3, a.colors.eyes); p.hline(x - 1, y - 1, 3, shade(a.colors.fur)); } } },
    { id: "happy", name: "Happy", paint: (p, r, a) => { if (back(r)) return; const y = r.head.y; for (const x of eyePair(r)) { p.set(x - 1, y, a.colors.eyes); p.set(x, y - 1, a.colors.eyes); p.set(x + 1, y, a.colors.eyes); } } },
    { id: "glow", name: "Glow", paint: (p, r, a) => { if (back(r)) return; const y = r.head.y; for (const x of eyePair(r)) { p.rect(x - 1, y - 1, 3, 2, lighten(a.colors.accent, 0.2)); p.set(x, y - 1, "#ffffff"); } } },
  ],
  brows: [
    { id: "none", name: "None", paint: () => {} },
    { id: "flat", name: "Flat", paint: (p, r, a) => { if (back(r)) return; for (const x of eyePair(r)) p.hline(x - 1, r.head.y - 3, 3, shade(a.colors.fur)); } },
    { id: "angry", name: "Angry", paint: (p, r, a) => { if (back(r)) return; const [l, rr] = eyePair(r); p.line(l - 2, r.head.y - 4, l + 1, r.head.y - 3, darken(a.colors.fur, 0.5)); p.line(rr - 1, r.head.y - 3, rr + 2, r.head.y - 4, darken(a.colors.fur, 0.5)); } },
  ],
  mouth: [
    { id: "smile", name: "Smile", paint: (p, r) => { if (back(r)) return; const fx = side(r) ? faceX(r) + 2 : faceX(r), y = r.head.y + 5; p.hline(fx - 1, y, 3, INK); p.set(fx - 2, y - 1, INK); p.set(fx + 2, y - 1, INK); } },
    { id: "grin", name: "Grin", paint: (p, r) => { if (back(r)) return; const fx = side(r) ? faceX(r) + 2 : faceX(r), y = r.head.y + 4; p.rect(fx - 2, y, 5, 2, INK); p.hline(fx - 1, y, 3, "#ffffff"); } },
    { id: "flat", name: "Flat", paint: (p, r) => { if (back(r)) return; const fx = side(r) ? faceX(r) + 2 : faceX(r); p.hline(fx - 1, r.head.y + 5, 3, INK); } },
    { id: "open", name: "Open", paint: (p, r) => { if (back(r)) return; const fx = side(r) ? faceX(r) + 2 : faceX(r); p.rect(fx - 1, r.head.y + 4, 3, 2, "#7a2a3a"); } },
    { id: "wide", name: "Wide", paint: (p, r, a) => { if (back(r)) return; const fx = side(r) ? faceX(r) : faceX(r); p.hline(fx - 5, r.head.y + 4, 11, shade(a.colors.fur)); } },
  ],
  hair: [
    { id: "none", name: "None", paint: () => {} },
    { id: "pomp", name: "Pompadour", paint: (p, r, a) => { const { x, y } = r.head; p.ellipse(x - (side(r) ? 1 : 0), y - 6, 7, 3, a.colors.hair); p.ellipse(x + (side(r) ? 2 : 0), y - 7, 5, 2, light(a.colors.hair)); } },
    { id: "mohawk", name: "Mohawk", paint: (p, r, a) => { const { x, y } = r.head; for (let i = -2; i <= 2; i++) p.rect(x + i * (side(r) ? 2 : 0) - 1, y - 9 + Math.abs(i), 2, 3, i % 2 ? a.colors.hair : light(a.colors.hair)); } },
    { id: "bob", name: "Bob", paint: (p, r, a) => { const { x, y } = r.head; p.ellipse(x, y - 4, 9, 4, a.colors.hair); if (!side(r)) { p.rect(x - 9, y - 4, 3, 8, a.colors.hair); p.rect(x + 7, y - 4, 3, 8, a.colors.hair); } else p.rect(x - 9, y - 4, 4, 8, a.colors.hair); if (back(r)) p.ellipse(x, y, 9, 6, a.colors.hair); } },
    { id: "spikes", name: "Spikes", paint: (p, r, a) => { const { x, y } = r.head; for (let i = 0; i < 5; i++) p.poly([[x - 7 + i * 3, y - 5], [x - 6 + i * 3, y - 10 + (i % 2)], [x - 4 + i * 3, y - 5]], i % 2 ? a.colors.hair : light(a.colors.hair)); } },
  ],
  headwear: [
    { id: "none", name: "None", paint: () => {} },
    { id: "cap", name: "Cap", paint: (p, r, a) => { const { x, y } = r.head; p.ball(x, y - 6, 8, 3.5, a.colors.accent, light(a.colors.accent), shade(a.colors.accent)); if (side(r)) p.rect(x + 2, y - 4, 9, 2, shade(a.colors.accent)); else if (front(r)) p.rect(x - 6, y - 3, 12, 2, shade(a.colors.accent)); } },
    { id: "beanie", name: "Beanie", paint: (p, r, a) => { const { x, y } = r.head; p.ball(x, y - 5, 8.5, 5, a.colors.accent, light(a.colors.accent), shade(a.colors.accent)); p.hline(x - 8, y - 2, 17, shade(a.colors.accent)); p.disc(x, y - 11, 2, "#f0ece0"); } },
    { id: "bucket", name: "Bucket hat", paint: (p, r, a) => { const { x, y } = r.head; p.ellipse(x, y - 3, 11, 2, shade(a.colors.accent)); p.ball(x, y - 6, 7, 4, a.colors.accent, light(a.colors.accent), shade(a.colors.accent)); } },
    { id: "bunnyband", name: "Bunny band", paint: (p, r) => { const { x, y } = r.head; p.hline(x - 6, y - 6, 12, "#f4f0e8"); p.ellipse(x - 3, y - 12, 2, 5, "#f4f0e8"); p.ellipse(x + 3, y - 12, 2, 5, "#f4f0e8"); if (!back(r)) { p.vline(x - 3, y - 15, 5, "#f0a0b8"); p.vline(x + 3, y - 15, 5, "#f0a0b8"); } } },
    { id: "crown", name: "Crown", paint: (p, r) => { const { x, y } = r.head; p.poly([[x - 6, y - 6], [x - 6, y - 11], [x - 3, y - 8], [x, y - 12], [x + 3, y - 8], [x + 6, y - 11], [x + 6, y - 6]], "#f0c040"); p.hline(x - 6, y - 6, 13, "#c08a20"); p.set(x, y - 9, "#ff4a6a"); } },
    { id: "bandana", name: "Bandana", paint: (p, r, a) => { const { x, y } = r.head; p.ellipse(x, y - 5, 8.5, 3, a.colors.accent); p.hline(x - 8, y - 3, 17, shade(a.colors.accent)); if (side(r) || back(r)) { p.line(x - 8, y - 3, x - 11, y + 1, a.colors.accent, 2); } } },
  ],
  face: [
    { id: "none", name: "None", paint: () => {} },
    { id: "aviators", name: "Aviators", paint: (p, r, a) => { if (back(r)) return; const y = r.head.y - 1; const [l, rr] = eyePair(r); for (const x of [l, rr]) { p.rect(x - 2, y, 5, 3, a.colors.accent); p.rect(x - 1, y + 1, 3, 2, "#1a1c2a"); p.set(x - 1, y + 1, "#c8e0ff"); } p.hline(l + 3, y, rr - l - 5, a.colors.accent); } },
    { id: "specs", name: "Round specs", paint: (p, r) => { if (back(r)) return; const [l, rr] = eyePair(r); for (const x of [l, rr]) { p.disc(x, r.head.y, 2, "#f0f4f8"); p.set(x, r.head.y, INK); } } },
    { id: "visor", name: "Visor", paint: (p, r, a) => { if (back(r)) return; const [l, rr] = eyePair(r); p.rect(l - 3, r.head.y - 1, rr - l + 7, 3, a.colors.eyes); p.hline(l - 2, r.head.y - 1, rr - l + 4, lighten(a.colors.eyes, 0.6)); } },
    { id: "mask", name: "Bandit mask", paint: (p, r) => { if (back(r)) return; const [l, rr] = eyePair(r); p.rect(l - 3, r.head.y - 2, rr - l + 7, 4, "#1a1a24"); for (const x of [l, rr]) p.rect(x - 1, r.head.y - 1, 2, 2, "#f0e0c0"); } },
  ],
  top: [
    { id: "hoodie", name: "Hoodie", paint: () => {} }, { id: "bomber", name: "Bomber", paint: () => {} }, { id: "tux", name: "Tux", paint: () => {} },
    { id: "tee", name: "Tee", paint: () => {} }, { id: "colorblock", name: "Colour block", paint: () => {} },
  ],
  pants: [{ id: "jeans", name: "Jeans", paint: () => {} }, { id: "shorts", name: "Shorts", paint: () => {} }, { id: "track", name: "Track pants", paint: () => {} }],
  shoes: [{ id: "sneakers", name: "Sneakers", paint: () => {} }, { id: "boots", name: "Boots", paint: () => {} }, { id: "slides", name: "Slides", paint: () => {} }],
  back: [
    { id: "none", name: "None", paint: () => {} },
    { id: "backpack", name: "Backpack", paint: (p, r, a) => { const y = 23 + r.bob; if (back(r)) { p.rect(13, y, 10, 9, shade(a.colors.accent)); p.rect(14, y + 1, 8, 4, a.colors.accent); } else if (side(r)) p.rect(9 + r.lean, y, 4, 8, shade(a.colors.accent)); } },
    { id: "katana", name: "Katana", paint: (p, r) => { const y = 24 + r.bob; if (back(r)) { p.line(10, y + 8, 26, y - 8, "#2a2a34", 2); p.line(24, y - 6, 27, y - 10, "#d8b050", 2); } else { const x = side(r) ? 11 + r.lean : 11; p.line(x, y, x - 4, y - 10, "#2a2a34", 2); p.line(x - 3, y - 9, x - 5, y - 12, "#d8b050", 2); } } },
    { id: "cape", name: "Cape", paint: (p, r, a) => { const y = 22 + r.bob; if (back(r)) p.poly([[12, y], [24, y], [26, 36], [10, 36]], a.colors.accent); else if (side(r)) p.poly([[12 + r.lean, y], [15 + r.lean, y], [11, 35], [7, 34]], shade(a.colors.accent)); } },
  ],
  held: [
    { id: "none", name: "None", paint: () => {} },
    { id: "camera", name: "Instant camera", paint: (p, r) => { if (back(r)) return; const { x, y } = r.handA; p.rect(x - 4, y - 3, 9, 7, "#ece6d4"); p.rect(x - 4, y + 2, 9, 2, "#2a2e3a"); p.disc(x + 1, y, 2, "#2a3040"); p.set(x + 1, y, "#7ab8d0"); for (let i = 0; i < 5; i++) p.set(x - 3 + i, y + 2, ["#e04a3a", "#f09a2a", "#f0d040", "#40a060", "#3a6ad0"][i]); } },
    { id: "duck", name: "Rubber duck", paint: (p, r) => { if (back(r)) return; const { x, y } = r.handA; p.disc(x, y - 1, 3, "#f8d030"); p.disc(x + 1, y - 4, 2, "#f8d030"); p.set(x + 3, y - 4, "#f08a20"); p.set(x + 1, y - 5, INK); } },
    { id: "mic", name: "Microphone", paint: (p, r) => { if (back(r)) return; const { x, y } = r.handA; p.vline(x + 1, y - 2, 5, "#2a2a34"); p.disc(x + 1, y - 4, 2, "#9aa0ac"); } },
    { id: "coffee", name: "Coffee", paint: (p, r) => { if (back(r)) return; const { x, y } = r.handA; p.rect(x - 1, y - 4, 4, 6, "#e8e4dc"); p.rect(x - 1, y - 2, 4, 2, "#7a4a2a"); p.rect(x - 1, y - 5, 4, 1, "#3a3a44"); } },
    { id: "melon", name: "Watermelon", paint: (p, r) => { if (back(r)) return; const { x, y } = r.handA; p.poly([[x - 4, y - 1], [x + 5, y - 1], [x + 1, y + 4]], "#3a8a3a"); p.poly([[x - 3, y - 1], [x + 4, y - 1], [x + 1, y + 3]], "#e8484a"); p.set(x, y, INK); p.set(x + 2, y, INK); } },
  ],
};
export const SLOT_ORDER: SlotKey[] = ["top", "pants", "shoes", "eyes", "brows", "mouth", "hair", "headwear", "face", "back", "held"];
export const SLOT_LABEL: Record<SlotKey, string> = { eyes: "Eyes", brows: "Brows", mouth: "Mouth", hair: "Hair", headwear: "Headwear", face: "Face", top: "Top", pants: "Pants", shoes: "Shoes", back: "Back", held: "Held item" };
export const layerOptions = (slot: SlotKey) => LAYERS[slot].map((l) => ({ id: l.id, name: l.name }));

function layer(slot: SlotKey, a: Appearance) {
  return LAYERS[slot].find((l) => l.id === a.layers[slot]) ?? LAYERS[slot][0];
}

// Fixed paint order; back view reverses what sits in front of the body.
export function paintAvatar(a: Appearance, view: View, anim: AvAnim, f: number): Pix {
  const p = new Pix(AV_W, AV_H);
  const r = rig(view, anim, f);
  const hasBack = a.layers.back !== "none";
  if (!back(r) && hasBack) layer("back", a).paint(p, r, a);
  if (side(r)) { paintLegs(p, r, a, "B"); paintArm(p, r, a, "B"); }
  if (side(r) && (a.archetype === "whiskered")) { p.line(12, 30 + r.bob, 8, 28 + r.bob - (f % 2), a.colors.fur, 2); p.line(8, 28 + r.bob - (f % 2), 7, 24 + r.bob, a.colors.fur, 2); }
  if (back(r) && a.archetype === "whiskered") { p.line(18, 30 + r.bob, 18 + (f % 2 ? 2 : -2), 34, a.colors.fur, 2); }
  if (!side(r)) { paintLegs(p, r, a, "B"); paintLegs(p, r, a, "A"); paintArm(p, r, a, "B"); }
  paintTorso(p, r, a);
  if (side(r)) paintLegs(p, r, a, "A");
  if (back(r) && hasBack) layer("back", a).paint(p, r, a);
  layer("held", a).paint(p, r, a);
  paintArm(p, r, a, "A");
  paintEars(p, r, a, true);
  paintSkull(p, r, a);
  paintEars(p, r, a, false);
  for (const s of ["eyes", "brows", "mouth", "hair", "headwear", "face"] as SlotKey[]) {
    if (s === "hair" && ["beanie", "bucket", "cap"].includes(a.layers.headwear) && a.layers.hair !== "bob") continue;
    layer(s, a).paint(p, r, a);
  }
  p.rim("#fff3d6", "#0d0f1c", 0.18, 0.25);
  p.outline(INK);
  if (anim === "hurt") p.silhouette("#fff6e8");
  return p;
}

// Composed frames cached per appearance; repaint only when the appearance changes.
const cache = new Map<string, Record<View, Record<AvAnim, HTMLCanvasElement[]>>>();
export const appearanceKey = (a: Appearance) => JSON.stringify([a.archetype, a.colors, a.layers]);
export function avatarAtlas(a: Appearance) {
  const key = appearanceKey(a);
  let hit = cache.get(key);
  if (hit) return hit;
  hit = {} as Record<View, Record<AvAnim, HTMLCanvasElement[]>>;
  for (const v of VIEWS) {
    hit[v] = {} as Record<AvAnim, HTMLCanvasElement[]>;
    for (const an of Object.keys(AV_FRAMES) as AvAnim[]) hit[v][an] = Array.from({ length: AV_FRAMES[an] }, (_, f) => paintAvatar(a, v, an, f).canvas());
  }
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  cache.set(key, hit);
  return hit;
}

// ---------------------------------------------------------------- defaults and randomiser
export const DEFAULT_APPEARANCE: Appearance = {
  archetype: "whiskered",
  colors: { fur: "#78d2ad", top: "#2d3654", pants: "#262c40", shoes: "#ece4d0", accent: "#e8b84a", hair: "#16151e", eyes: "#1a1a24" },
  layers: { eyes: "dot", brows: "none", mouth: "smile", hair: "none", headwear: "bunnyband", face: "aviators", top: "bomber", pants: "jeans", shoes: "sneakers", back: "none", held: "camera" },
};
export function randomAppearance(rand: () => number = Math.random): Appearance {
  const pick = <T,>(l: readonly T[]) => l[Math.floor(rand() * l.length)];
  const colors = {} as Record<ColorKey, Color>;
  for (const k of Object.keys(PALETTES) as ColorKey[]) colors[k] = pick(PALETTES[k]);
  const layers = {} as Record<SlotKey, string>;
  for (const s of SLOT_ORDER) layers[s] = pick(LAYERS[s]).id;
  return { archetype: pick(ARCHETYPES).id, colors, layers };
}
// Another player's look as it came over the network: anything not on our own lists falls back to the default,
// so a hand-made message can never make the painter draw something it does not know.
export function sanitizeAppearance(v: unknown): Appearance {
  const o = (v && typeof v === "object" ? v : {}) as { archetype?: unknown; colors?: Record<string, unknown>; layers?: Record<string, unknown> };
  const d = DEFAULT_APPEARANCE;
  const archetype = ARCHETYPES.some((a) => a.id === o.archetype) ? (o.archetype as Archetype) : d.archetype;
  const colors = {} as Record<ColorKey, Color>;
  for (const k of Object.keys(PALETTES) as ColorKey[]) { const c = o.colors?.[k]; colors[k] = PALETTES[k].includes(c as Color) ? (c as Color) : d.colors[k]; }
  const layers = {} as Record<SlotKey, string>;
  for (const k of SLOT_ORDER) { const l = o.layers?.[k]; layers[k] = LAYERS[k].some((x) => x.id === l) ? (l as string) : d.layers[k]; }
  return { archetype, colors, layers };
}
// Six presets that recreate the original Strays.
export const PRESETS: { name: string; a: Appearance }[] = [
  { name: "Alley Cat", a: DEFAULT_APPEARANCE },
  { name: "Ronin Bear", a: { archetype: "round", colors: { fur: "#5f6678", top: "#d6563a", pants: "#2e3446", shoes: "#3a3a44", accent: "#e8b84a", hair: "#16151e", eyes: "#1a1a24" }, layers: { eyes: "dot", brows: "flat", mouth: "smile", hair: "none", headwear: "none", face: "specs", top: "hoodie", pants: "jeans", shoes: "boots", back: "katana", held: "none" } } },
  { name: "The Don", a: { archetype: "longear", colors: { fur: "#ebe8f2", top: "#24232e", pants: "#1c1b24", shoes: "#101016", accent: "#c83a3a", hair: "#16151e", eyes: "#3a6ad8" }, layers: { eyes: "big", brows: "none", mouth: "flat", hair: "pomp", headwear: "none", face: "visor", top: "tux", pants: "jeans", shoes: "sneakers", back: "none", held: "duck" } } },
  { name: "Smoker", a: { archetype: "smooth", colors: { fur: "#82c48e", top: "#26252f", pants: "#1e1d26", shoes: "#3a3a44", accent: "#d8443a", hair: "#16151e", eyes: "#1a1a24" }, layers: { eyes: "big", brows: "angry", mouth: "flat", hair: "none", headwear: "cap", face: "none", top: "tux", pants: "jeans", shoes: "boots", back: "none", held: "none" } } },
  { name: "Mic Drop", a: { archetype: "smooth", colors: { fur: "#acd04a", top: "#d8443a", pants: "#3a5a8a", shoes: "#ece4d0", accent: "#3a6ad0", hair: "#16151e", eyes: "#1a1a24" }, layers: { eyes: "big", brows: "none", mouth: "wide", hair: "none", headwear: "cap", face: "none", top: "colorblock", pants: "jeans", shoes: "sneakers", back: "none", held: "mic" } } },
  { name: "Clown Bot", a: { archetype: "smooth", colors: { fur: "#f0d8b0", top: "#ee8a2a", pants: "#4a3a6a", shoes: "#3a3a44", accent: "#ee8a2a", hair: "#e8443a", eyes: "#3a6ad8" }, layers: { eyes: "dot", brows: "flat", mouth: "grin", hair: "none", headwear: "cap", face: "none", top: "colorblock", pants: "track", shoes: "boots", back: "none", held: "melon" } } },
];

// ---------------------------------------------------------------- class look (hybrid)
// In a run the class supplies the silhouette: outfit, footwear, back item and weapon.
// The avatar keeps its head: archetype, fur, eyes, hair, headwear and face; its accent tints the outfit.
type Outfit = Pick<Appearance["layers"], "top" | "pants" | "shoes" | "back" | "held"> & { top_color: Color; pants_color: Color; shoes_color: Color };
export const CLASS_OUTFITS: Record<string, Outfit> = {
  cat: { top: "bomber", pants: "jeans", shoes: "sneakers", back: "none", held: "camera", top_color: "#2d3654", pants_color: "#262c40", shoes_color: "#ece4d0" },
  bear: { top: "hoodie", pants: "jeans", shoes: "boots", back: "katana", held: "none", top_color: "#d6563a", pants_color: "#2e3446", shoes_color: "#3a3a44" },
  bunny: { top: "tux", pants: "jeans", shoes: "sneakers", back: "none", held: "duck", top_color: "#24232e", pants_color: "#1c1b24", shoes_color: "#101016" },
  devil: { top: "tux", pants: "jeans", shoes: "boots", back: "cape", held: "none", top_color: "#26252f", pants_color: "#1e1d26", shoes_color: "#3a3a44" },
  frog: { top: "colorblock", pants: "jeans", shoes: "sneakers", back: "none", held: "mic", top_color: "#d8443a", pants_color: "#3a5a8a", shoes_color: "#ece4d0" },
  robot: { top: "colorblock", pants: "track", shoes: "boots", back: "backpack", held: "melon", top_color: "#ee8a2a", pants_color: "#4a3a6a", shoes_color: "#3a3a44" },
};
export function classLook(a: Appearance, classId: string): Appearance {
  const o = CLASS_OUTFITS[classId];
  if (!o) return a;
  return {
    archetype: a.archetype,
    colors: { ...a.colors, top: o.top_color, pants: o.pants_color, shoes: o.shoes_color },
    layers: { ...a.layers, top: o.top, pants: o.pants, shoes: o.shoes, back: o.back, held: o.held },
  };
}
