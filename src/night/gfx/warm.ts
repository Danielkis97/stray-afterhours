// Two things that must not happen for the first time in the middle of a fight.
//
// 1. Pipelines. The browser builds a small program for the graphics card for every combination of shape, colour source,
//    blend mode and kind of target, the first time it is drawn. That takes the graphics process 10 to 230 ms, and the page
//    stands still for as long although it has nothing to do. `Warm` draws every combination the game uses once while the
//    first town is loading: on canvases of the same kind as the game's own, and the cut-ins, cards and the HUD of the page
//    in a corner of the document nobody can find (closed shadow root) at an opacity that never reaches the screen.
//    The list comes from a trace of real nights, see TABLE. Drawing only: it knows nothing of the run or its dice.
// 2. Bosses. `bossSlices` paints every pose of the next boss a few milliseconds per frame, long before it walks in.
import { pen, surface } from "./surface";
import { noise } from "./airart";
import { bossRig, keepRigs } from "./bossrig";
import { foeSlices } from "./enemies";
import { FireRing } from "./firering";
import { flareFx, warmFlares } from "./flare";
import { ringGl } from "./ringgl";
import { ELEMENT_COLOR, type EnemyKind } from "../data/content";

type Pen = CanvasRenderingContext2D;
type Ink = (c: Pen, x: number, y: number) => void;
const W = 480, H = 270, S = 24; // large enough to live on the graphics card like the game's buffers

/** Every way the game puts something on a canvas. Opaque and see-through paint are two different programs. */
function inks(pic: HTMLCanvasElement): Record<string, Ink> {
  const path = (c: Pen, x: number, y: number, star: boolean) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, d = star && i % 2 ? 5 : 12; c.lineTo(x + 12 + Math.cos(a) * d, y + 12 + Math.sin(a) * d); } c.closePath(); };
  const turned = (c: Pen, x: number, y: number, f: () => void) => { c.save(); c.translate(x + 12, y + 12); c.rotate(0.4); f(); c.restore(); };
  const radial = (c: Pen, x: number, y: number) => { const g = c.createRadialGradient(x + 12, y + 12, 2, x + 12, y + 12, 12); g.addColorStop(0, "#ffd25cff"); g.addColorStop(0.4, "#ffd25c80"); g.addColorStop(1, "#ffd25c00"); return g; };
  const linear = (c: Pen, x: number, y: number) => { const g = c.createLinearGradient(x, y, x + 24, y); g.addColorStop(0, "#5af0ff80"); g.addColorStop(1, "#5af0ff00"); return g; };
  return {
    image: (c, x, y) => c.drawImage(pic, x, y),
    faint: (c, x, y) => { c.globalAlpha = 0.5; c.drawImage(pic, x, y); c.globalAlpha = 1; },
    scaled: (c, x, y) => { c.imageSmoothingEnabled = true; c.drawImage(pic, 0, 0, 6, 6, x, y, 19, 17); c.imageSmoothingEnabled = false; },
    turned: (c, x, y) => turned(c, x, y, () => c.drawImage(pic, -6, -6)),
    turnedFaint: (c, x, y) => turned(c, x, y, () => { c.globalAlpha = 0.5; c.drawImage(pic, -6, -6); c.globalAlpha = 1; }),
    fill: (c, x, y) => { c.fillStyle = "#ff8a3a"; c.fillRect(x, y, 8, 8); },
    glass: (c, x, y) => { c.fillStyle = "#ff8a3a80"; c.fillRect(x, y, 8, 8); },
    turnedFill: (c, x, y) => turned(c, x, y, () => { c.fillStyle = "#ff8a3a"; c.fillRect(-5, -5, 10, 10); c.fillStyle = "#ff8a3a80"; c.fillRect(-5, -5, 10, 10); }),
    radial: (c, x, y) => { c.fillStyle = radial(c, x, y); c.fillRect(x, y, 24, 24); },
    linear: (c, x, y) => { c.fillStyle = linear(c, x, y); c.fillRect(x, y, 24, 24); },
    disc: (c, x, y) => { for (const s of ["#ffd25c", "#ffd25c80"]) { c.fillStyle = s; c.beginPath(); c.ellipse(x + 12, y + 12, 11, 7, 0, 0, Math.PI * 2); c.fill(); } },
    // From here on: outlines. A canvas with one of these in a frame is drawn on a multisampled target, and everything else
    // of that frame with it: programs of their own again.
    shape: (c, x, y) => { for (const s of ["#ffd25c", "#ffd25c80", radial(c, x, y), linear(c, x, y)]) { c.fillStyle = s; path(c, x, y, false); c.fill(); } },
    star: (c, x, y) => { for (const s of ["#ffd25c", "#ffd25c80"]) { c.fillStyle = s; path(c, x, y, true); c.fill(); } },
    line: (c, x, y) => { c.lineWidth = 3; for (const s of ["#ffd25c", "#ffd25c80"]) for (const cap of ["butt", "round"] as const) { c.strokeStyle = s; c.lineCap = cap; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 20, y, x + 22, y + 20); c.stroke(); } c.lineCap = "butt"; },
    ring: (c, x, y) => { c.lineWidth = 2; for (const s of ["#ffd25c", "#ffd25c80"]) { c.strokeStyle = s; c.beginPath(); c.ellipse(x + 12, y + 12, 11, 7, 0, 0, Math.PI * 2); c.stroke(); } c.setLineDash([3, 2]); c.stroke(); c.setLineDash([]); },
    hole: (c, x, y) => { c.save(); path(c, x, y, true); c.clip(); c.fillStyle = "#ff8a3a80"; c.fillRect(x, y, 24, 24); c.drawImage(pic, x, y); c.restore(); },
    word: (c, x, y) => { c.fillStyle = "#fff6e6"; c.font = "bold 10px monospace"; c.fillText("Zz", x, y + 12); },
  };
}
const FLAT = ["image", "faint", "scaled", "fill", "glass", "turned", "turnedFaint", "turnedFill", "radial", "linear", "disc", "word"];
const ROUND = ["shape", "star", "line", "ring"];
/** Which of them meet which blend mode. `round`: also seen in one frame with outlines. */
const TABLE: { mode: GlobalCompositeOperation; use: string[]; round?: string[] }[] = [
  { mode: "source-over", use: FLAT, round: [...ROUND, "hole", ...FLAT] },
  { mode: "lighter", use: ["image", "faint", "scaled", "fill", "glass", "turned", "turnedFaint", "radial", "linear", "disc"], round: [...ROUND, "image", "faint", "scaled", "fill", "glass", "turned", "turnedFaint", "radial", "disc"] },
  { mode: "lighten", use: ["image", "faint"], round: ["image", "faint"] },
  { mode: "screen", use: ["image", "faint", "fill", "glass"], round: ["image", "faint", "fill", "glass"] },
  { mode: "multiply", use: ["image"] },
  { mode: "saturation", use: ["fill", "glass"], round: ["fill", "glass"] }, // the end of a run
  { mode: "color", use: ["fill", "glass"], round: ["fill", "glass"] }, // time runs back in the Tower
  { mode: "source-atop", use: ["image", "faint", "fill", "glass"] },
  { mode: "destination-out", use: ["image", "faint", "fill"] },
  { mode: "source-in", use: ["image", "fill"] },
  { mode: "destination-in", use: ["image"] },
  { mode: "copy", use: ["image"] },
];

/** The canvases. One yield is one frame: what was drawn until then goes to the card together. */
function* canvases(): Generator<void, void, void> {
  const pic = surface(12, 12), p = pen(pic); p.fillStyle = "#ffffff"; p.fillRect(2, 2, 8, 8);
  const all = inks(pic), pair = [0, 1].map(() => { const cv = surface(W, H), c = cv.getContext("2d")!; c.imageSmoothingEnabled = false; return { cv, c }; });
  // Two canvases that take turns: a picture is only sent to the card when somebody needs it, so each draws the other.
  let on = 0; const turn = () => { const a = pair[on], b = pair[(on ^= 1)]; b.c.globalCompositeOperation = "source-over"; b.c.drawImage(a.cv, 0, 0, 1, 1, W - 1, H - 1, 1, 1); };
  const draw = (mode: GlobalCompositeOperation, names: string[], start: "" | "clear" | "load") => {
    const c = pair[on].c; if (start === "clear") { c.fillStyle = "#0b0c16"; c.fillRect(0, 0, W, H); }
    const wedge = () => { if (start) { c.fillStyle = "#ffd25c"; c.beginPath(); c.moveTo(2, H - 30); c.lineTo(30, H - 4); c.lineTo(4, H - 9); c.fill(); } }; wedge();
    c.globalCompositeOperation = mode; names.forEach((n, i) => all[n](c, 4 + (i % 14) * (S + 6), 4 + Math.floor(i / 14) * (S + 6))); c.globalCompositeOperation = "source-over"; wedge(); turn(); // some modes read what is there and end the pass: outlines before and after
  };
  try {
    for (const t of TABLE) for (let i = 0; i < t.use.length; i += 4) { draw(t.mode, t.use.slice(i, i + 4), ""); yield; }
    for (const start of ["load", "clear"] as const) for (const t of TABLE) if (t.round) for (let i = 0; i < t.round.length; i += 4) { draw(t.mode, t.round.slice(i, i + 4), start); yield; }
    const ring = new FireRing(); for (let i = 0; i < 3; i++) { ring.update(0.05); ring.draw(pair[on].c, W / 2, H / 2, 110, W, H); turn(); yield; }
    for (const key of ["fog", "water"] as const) { const n = noise(); yield; ringGl()?.ready(key, n); yield; }
    turn(); yield; turn(); yield;
    // The big flashes every night has: a dash, a level, a heal, the five elements.
    for (const _ of warmFlares()) yield;
    for (const [color, size] of [["#ffffff", 70], ["#ffd25c", 110], ["#7ee08a", 70], ...Object.values(ELEMENT_COLOR).map((q) => [q, 80])] as [string, number][]) for (const _ of flareFx(color, size)) yield;
  } finally { for (const q of pair) q.cv.width = q.cv.height = 0; }
}

/** Sheets of plain page: every kind of box, edge, gradient, picture, word and blur the interface is put together from. A
 *  tile of the page with a cut-out shape in it is drawn multisampled, and again by another program when only a part of it
 *  changes: hence the same boxes twice, and `touch`. */
function sheets(): string[] {
  const pic = surface(40, 30), c = pen(pic); c.fillStyle = "#ff8a3a"; c.fillRect(6, 4, 26, 22); c.fillStyle = "#ffffff80"; c.fillRect(12, 8, 10, 10);
  const url = pic.toDataURL(), i = (css: string, inner = "") => `<i style="display:inline-block;position:relative;width:34px;height:22px;margin:3px;vertical-align:top;${css}">${inner}</i>`, img = (css: string) => `<img src="${url}" alt="" style="width:40px;height:30px;margin:3px;image-rendering:pixelated;${css}"/>`;
  const mix = "color-mix(in srgb, #ffd25c 60%, #0000)", more = (a: string) => `linear-gradient(90deg,#123${a},#a83${a} 15%,#fd8${a} 40%,#248${a} 60%,#a83${a} 80%,#123${a})`;
  const paints = ["#345", "#3458", "linear-gradient(#456,#123)", "linear-gradient(#4568,#1230)", "radial-gradient(#456,#123)", "radial-gradient(#4568,#1230)", more(""), more("8"), `linear-gradient(90deg,#ffd25c,${mix})`, `radial-gradient(#fff,${mix} 30%,#0000 78%)`, `url(${url}) center/cover`];
  const boxes = paints.map((p) => i(`background:${p}`) + i(`background:${p};border-radius:6px`) + i(`background:${p};border-radius:5px;border:2px solid #f0c060`) + i("overflow:hidden;border-radius:7px", i(`margin:-4px;width:60px;height:40px;background:${p}`))).join("")
    + i("border:2px solid #f0c060") + i("border-radius:50%;border:2px solid #f0c06080") + i("border-radius:4px;box-shadow:0 0 0 2px #fd8,0 0 12px #86ea,inset 0 0 0 1px #05060c,inset 0 0 14px #fff8") + i("box-shadow:0 0 12px #86e,0 3px 0 #000a,inset 0 0 14px #fff4") + i("background:#345;box-shadow:0 0 12px #86e") + i("background:#345;border-radius:5px;box-shadow:0 0 12px #86e")
    + i("overflow:hidden;border-radius:7px", i("margin:-4px;box-shadow:0 0 12px #86e;background:#345") + img("margin:-20px 0 0")) + img("") + img("border-radius:6px") + img("transform:rotate(8deg)") + img("opacity:.5") + i("transform:skewX(-10deg);background:#345") + i("transform:rotate(5deg);background:linear-gradient(#456,#123)")
    + `<b style="font-size:14px">Ab</b><b style="font-family:var(--display);font-size:60px;line-height:1">Ab</b><b style="display:inline-block;transform:skewX(-10deg) scale(1.3);font-family:var(--display);font-size:90px;line-height:1">Ab</b><span>▶ 🎧</span>`;
  const cut = i("background:#7a5;clip-path:polygon(10% 0,100% 20%,80% 100%,30% 70%,0 90%)") + i("background:linear-gradient(#7a5,#123);clip-path:polygon(10% 0,100% 20%,80% 100%)");
  const tile = (inner: string) => `<div style="position:absolute;left:0;top:0;width:900px;height:520px;will-change:transform;color:#fff">${inner}<u style="position:absolute;left:3px;top:3px;width:880px;height:240px;background:#0001"></u></div>`;
  // Layers of their own: behind a rounded edge, fading as a group, coloured by filters; straight and a little off the grid.
  const own = "position:absolute;left:4px;top:3px;width:77px;height:51px;will-change:transform,opacity,filter;", group = '<i style="position:absolute;inset:0;background:#345"></i><i style="position:absolute;inset:9px;background:#fd88;will-change:transform"></i>';
  const layer = (y: number, at: string) => ["", "opacity:.7;", "filter:drop-shadow(0 0 3px #fd8);", "filter:brightness(3.2) saturate(0);", "filter:brightness(1.1) drop-shadow(0 0 2px #000) drop-shadow(0 0 14px #fd8);opacity:.7;"].map((css, n) => ["overflow:hidden;border-radius:9px;", ""].map((edge, m) =>
    `<div style="position:absolute;left:${910 + n * 96}px;top:${y + m * 66}px;width:90px;height:60px;${edge}"><div style="${own}${css}${at}">${n % 2 ? group : img("")}</div></div>`).join("") + `<div style="position:absolute;left:${910 + n * 96}px;top:${y + 132}px;${own.slice(27)}${css}${at}">${n % 2 ? "" : group}<b>A</b></div>`).join("");
  const blurs = [0.7, 1, 1.4, 2, 3, 4, 6, 8, 10, 12, 14, 18, 22, 24, 30, 40], rung = (b: number) => `<b style="font-size:26px;text-shadow:0 0 ${b}px #fd8">Ab</b><b style="font-family:var(--display);font-size:52px;line-height:1;text-shadow:0 0 ${b}px #fd8">NO WAY OUT</b>` + img(`filter:drop-shadow(0 0 ${b}px #fd8)`) + i(`filter:brightness(1.1) drop-shadow(2px 2px 0 #000) drop-shadow(0 0 ${b}px #fd8);background:#345`) + i(`border-radius:3px 9px 2px 12px;background:#345;box-shadow:0 0 ${b}px #86e,inset 0 0 ${b}px #fff8`) + i(`filter:blur(${b / 2}px);background:radial-gradient(#fd8,#0000)`) + i(`filter:blur(${b / 2}px);opacity:.8;will-change:transform;background:radial-gradient(closest-side,#fd8,#0000);transform:scale(.7)`);
  const blends = ["screen", "soft-light", "overlay"].map((m) => [`url(${url})`, "#345", "radial-gradient(#4568,#1230)"].map((p) => i(`mix-blend-mode:${m};background:${p}`) + i(`mix-blend-mode:${m};opacity:.6;background:${p};transform:rotate(4deg)`) + i(`mix-blend-mode:${m};opacity:.6;background:${p}`)).join("")).join("");
  const masks = i(`background:linear-gradient(#456,#123);-webkit-mask-image:url(${url});mask-image:url(${url})`) + ["brightness(.5)", "grayscale(1) brightness(.45)", "brightness(3.2) saturate(0)", "brightness(0) drop-shadow(0 0 2px #fd8) drop-shadow(0 0 14px #fd8)"].map((f) => img(`filter:${f}`) + img(`filter:${f};transform:rotate(6deg)`)).join("");
  return [tile(boxes) + layer(0, "") + layer(210, "transform:rotate(3deg)"), tile(cut + boxes), tile(blurs.slice(0, 8).map(rung).join("")), tile(blurs.slice(8).map(rung).join("")),
    `<div style="background:#234;isolation:isolate">${blends}</div>` + tile(masks) + `<div style="position:absolute;left:910px;top:0;width:90px;height:60px;backdrop-filter:blur(2px);background:#0004"></div>`];
}

/** One thing of the page to show for a moment: what, in which class, and at which moments of its animation (0 to 1). */
export type Scene = { html: string; at: number[] };
const VEIL = 0.0015; // times 255 it rounds to nothing, but the compositor still draws it

function* scenes(get: () => Scene[] | null, host: HTMLElement, root: ShadowRoot): Generator<void, void, void> {
  // The page's own styles, so that a changed card is warmed as it is.
  for (const s of document.querySelectorAll('link[rel="stylesheet"], style')) root.append(s.cloneNode(true));
  const box = document.createElement("div"); box.style.cssText = `position:absolute;inset:0;opacity:${VEIL};overflow:hidden`; root.append(box);
  document.body.append(host); yield; yield;
  for (const html of sheets()) { box.innerHTML = html; yield; for (let k = 0; k < 8; k++) { yield; for (const u of box.querySelectorAll("u")) u.style.background = k % 2 ? "#0001" : "#0002"; } yield; }
  let list = get(); while (!list) { yield; list = get(); } // the pictures in them are still loading
  for (const s of list) {
    box.innerHTML = s.html; for (const c of box.querySelectorAll("canvas")) { const g = c.getContext("2d"); if (g) { g.fillStyle = "#808080"; g.fillRect(c.width >> 2, c.height >> 2, c.width >> 1, c.height >> 1); } }
    for (const at of s.at) {
      for (const a of root.getAnimations()) { const t = a.effect?.getComputedTiming(), d = Number(t?.duration) || 0; a.pause(); a.currentTime = (t?.delay ?? 0) + d * at; }
      yield; yield;
    }
  }
}

export class Warm {
  /** For tests and measuring. */
  readonly log = { steps: 0, ms: 0, took: 0, failed: "" };
  done = false;
  private host = document.createElement("div"); private work: Generator<void, void, void>; private began = performance.now(); private beat = 0; private root: ShadowRoot;
  constructor(list: () => Scene[] | null) {
    this.host.setAttribute("aria-hidden", "true"); this.host.inert = true; this.host.style.cssText = "position:fixed;inset:0;z-index:99;pointer-events:none;contain:strict";
    const root = (this.root = this.host.attachShadow({ mode: "closed" })), host = this.host;
    this.work = (function* () { yield* canvases(); yield* scenes(list, host, root); })();
  }
  /** Once per frame. While people look at a moving picture (`live`) only every third frame does something. */
  step(live = false) {
    if (this.done || (live && this.beat++ % 3)) return;
    const t = performance.now(); this.log.steps++;
    try { if (this.work.next().done) this.end(); } catch (e) { this.log.failed = String(e); console.warn("warm-up stopped:", e); this.end(); } // only a comfort: the game goes on without it
    this.log.ms += performance.now() - t;
  }
  private end() { this.done = true; this.host.remove(); this.root.replaceChildren(); this.log.took = Math.round(performance.now() - this.began); }
}

// ---------------------------------------------------------------- the next boss
/** What the entrance shows, and the change to phase two. */
export const ENTRANCE = ["idle", "wind0", "rel0", "idle"], CHANGE = ["shift", "idle"];
/** Every pose of a boss, one per yield: the entrance first, then its walk and its attacks, then the same for phase two.
 *  `also`: whoever is still on the street; the poses of all others are let go. */
export function* bossSlices(kind: EnemyKind, also?: string): Generator<void, void, void> {
  keepRigs([kind, also ?? kind]);
  for (const v of [0, 1]) {
    const rig = bossRig(kind, v);
    if (rig) for (const a of new Set([...(v ? CHANGE : ENTRANCE), "walk", ...rig.anims])) if (rig.has(a)) for (let k = 0; k < rig.count(a); k++) { rig.frame(a, k); yield; }
    yield* foeSlices(kind, v);
  }
}
