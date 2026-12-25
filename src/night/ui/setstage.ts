// The small stage on the settings page: a corner of the city where one fight goes on forever. It obeys the settings
// like the night does, so nobody has to guess what a word means. A picture only: it never touches a run.
import { ctxText } from "../gfx/font";
import { darken, mix } from "../gfx/pixel";
import { foeSprite } from "../gfx/enemies";
import { propSprite } from "../gfx/props";
import { atlasFrame } from "../gfx/streetatlas";
import { SP_FOOT, SP_FRAMES, SP_W, speciesAtlas } from "../gfx/species";
import { pen, surface } from "../gfx/surface";
import { elementMark } from "../game/render";
import { ELEMENT_COLOR } from "../data/content";
import { settings } from "../core/settings";

const W = 224, H = 132, FLOOR = 62, LAMP = { x: 62, y: 50 }, HERO = { x: 84, y: 104 }, FOE = { x: 158, y: 106 }, LOOP = 5.2;
// When the camera clicks in one round, what it does, and whether it is the big one.
const HITS: { t: number; n: number; big?: boolean }[] = [{ t: 0.7, n: 16 }, { t: 1.5, n: 18 }, { t: 2.3, n: 15 }, { t: 3.3, n: 64, big: true }];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let canvas: HTMLCanvasElement | null = null, born = 0, bump = 0, grounds: Partial<Record<"full" | "simple", HTMLCanvasElement>> = {}, veil: HTMLCanvasElement | null = null;

/** Wall, kerb and paving, once with the shadows and once without. */
function ground(kind: "full" | "simple"): HTMLCanvasElement {
  const done = grounds[kind]; if (done) return done;
  const g = surface(W, H), c = pen(g), px = (x: number, y: number, w: number, h: number, q: string) => { c.fillStyle = q; c.fillRect(x, y, w, h); };
  px(0, 0, W, FLOOR, "#4a3a62");
  for (let y = 0, r = 0; y < FLOOR - 8; y += 6, r++) for (let x = (r % 2) * -6; x < W; x += 12) { const v = (x * 13 + y * 29) % 7; px(x, y, 11, 5, v < 1 ? "#6a527e" : v < 3 ? "#5c4872" : "#534168"); px(x, y, 11, 1, "#735a88"); }
  px(0, FLOOR - 8, W, 8, "#3a2e50"); px(0, FLOOR - 8, W, 1, "#8a72a0"); px(0, FLOOR - 1, W, 1, "#1c1430");
  px(0, FLOOR, W, H - FLOOR, "#443c5c");
  for (let y = FLOOR, r = 0; y < H; y += 14, r++) for (let x = (r % 2) * -14; x < W; x += 28) { const v = (x * 7 + y * 11) % 5; px(x, y, 27, 13, v < 1 ? "#5e5478" : v < 3 ? "#544b6e" : "#4d4566"); px(x, y, 27, 1, "#6c6288"); px(x, y, 1, 13, "#625880"); }
  const shade = (x: number, y: number, w: number, n: number) => { c.fillStyle = "#0a0818aa"; for (let i = 0; i < n; i++) c.fillRect(Math.round(x + i * 1.5), y - (i >> 2), Math.max(3, w - (i >> 2)), 1); };
  if (kind === "full") { shade(FOE.x - 8, FOE.y, 18, 26); shade(HERO.x - 6, HERO.y, 13, 22); shade(192, 76, 26, 18); }
  else for (const [x, y, r] of [[HERO.x, HERO.y, 9], [FOE.x, FOE.y, 11]]) { c.fillStyle = "#0a081888"; for (let j = -3; j <= 3; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 3.4) ** 2)); c.fillRect(x - w, y + j, w * 2, 1); } }
  const stand = (s: { img: HTMLCanvasElement; ax: number; ay: number } | null, x: number, y: number) => { if (s) c.drawImage(s.img, Math.round(x - s.ax), Math.round(y - s.ay)); };
  type P = Parameters<typeof propSprite>[0]; const prop = (kind: string, variant = 0) => propSprite({ kind, variant, x: 0, y: 0, r: 0, light: kind === "lamp" ? { color: "#ffc890", radius: 70 } : undefined } as unknown as P);
  stand(atlasFrame("dumpster") ?? prop("dumpster"), 200, 78); stand(prop("lamp"), LAMP.x, FLOOR + 14); stand(prop("hydrant"), 22, 88);
  return (grounds[kind] = g);
}
/** The night over it: pools of light in steps, or one plain dusk. */
function night(): HTMLCanvasElement {
  if (veil) return veil;
  const g = surface(W, H), c = pen(g), d = c.createImageData(W, H);
  const pool = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.max(0, 1 - Math.hypot((x - cx) / rx, (y - cy) / ry));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const l = Math.min(1, pool(x, y, LAMP.x, 78, 96, 62) * 1.5 + pool(x, y, HERO.x, HERO.y - 12, 44, 34) * 0.7 + pool(x, y, LAMP.x, 30, 34, 34) * 0.9 + pool(x, y, FOE.x, FOE.y - 14, 46, 40) * 0.85);
    const step = Math.min(5, Math.floor(l * 5 + (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16)), i = (y * W + x) * 4;
    d.data[i] = 8; d.data[i + 1] = 6; d.data[i + 2] = 26; d.data[i + 3] = [176, 138, 96, 56, 20, 0][step];
  }
  c.putImageData(d, 0, 0); return (veil = g);
}
function draw(c: CanvasRenderingContext2D, t: number, dt: number) {
  const at = t % LOOP, full = settings.light === "full", last = HITS.reduce<(typeof HITS)[number] | null>((b, h) => (at >= h.t ? h : b), null), since = last ? at - last.t : 9;
  if (last?.big && since < dt * 1.5) bump = 1;
  const still = settings.shake * bump, ox = Math.round(Math.sin(t * 71) * 5 * still), oy = Math.round(Math.cos(t * 57) * 4 * still); bump = Math.max(0, bump - dt * 2.6);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#0a0818"; c.fillRect(0, 0, W, H); c.translate(ox, oy);
  c.drawImage(ground(full ? "full" : "simple"), 0, 0);
  // the hero raises the camera a moment before it clicks
  const a = speciesAtlas("cat"), next = HITS.find((h) => at < h.t && h.t - at < 0.16), pose = next ? 0 : since < 0.34 ? Math.min(SP_FRAMES.attack - 1, 1 + Math.floor(since * 14)) : -1;
  const himg = pose >= 0 ? a.frames.attack[pose] : a.frames.idle[Math.floor(t * 6) % SP_FRAMES.idle];
  const s = foeSprite("bruiser"), hurt = since < 0.09, back = since < 0.3 ? Math.round((last?.big ? 7 : 3) * (1 - since / 0.3)) : 0;
  const fimg = hurt ? s.flash : s.frames[Math.floor(t * 5) % s.frames.length], fx = FOE.x + back;
  c.drawImage(himg, Math.round(HERO.x - SP_W / 2), HERO.y - SP_FOOT);
  c.save(); c.translate(fx * 2, 0); c.scale(-1, 1); c.drawImage(fimg, Math.round(fx - s.ax), FOE.y - s.ay); c.restore();
  // the flash bolt on its way
  const fly = HITS.find((h) => at >= h.t - 0.12 && at < h.t); if (fly) { const k = 1 - (fly.t - at) / 0.12, x = Math.round(HERO.x + 14 + (FOE.x - HERO.x - 24) * k), b = fly.big ? 3 : 2; c.fillStyle = "#7a4ad0"; c.fillRect(x - 12, HERO.y - 16 - b, 14, b * 2); c.fillStyle = "#e0c8ff"; c.fillRect(x - 5, HERO.y - 16 - b + 1, 9, b * 2 - 2); }
  if (full) c.drawImage(night(), 0, 0); else { c.fillStyle = "#0c0a2458"; c.fillRect(0, 0, W, H); }
  if (full) { c.globalCompositeOperation = "lighter"; for (const [r, q] of [[13, "#1c1206"], [8, "#3a240c"], [4, "#8a5a24"]] as [number, string][]) { c.fillStyle = q; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); c.fillRect(LAMP.x + 8 - w, 35 + j, w * 2, 1); } } c.globalCompositeOperation = "source-over"; }
  if (full && since < 0.12) { c.globalCompositeOperation = "lighter"; c.fillStyle = since < 0.05 ? "#5a3a9a" : "#32205a"; for (let j = -14; j <= 14; j++) { const w = Math.round(22 * Math.sqrt(1 - (j / 15) ** 2)); c.fillRect(FOE.x - w, FOE.y - 16 + j, w * 2, 1); } c.globalCompositeOperation = "source-over"; }
  // sparks in whole pixels
  if (since < 0.36) for (let i = 0; i < (last?.big ? 14 : 7); i++) { const q = i * 2.399, r = 6 + since * (60 + (i % 3) * 22), g = since < 0.2 ? 2 : 1; c.fillStyle = i % 3 ? "#c39bff" : "#ffffff"; c.fillRect(Math.round(FOE.x - 2 + Math.cos(q) * r), Math.round(FOE.y - 16 + Math.sin(q) * r * 0.7), g, g); }
  // the shield: a bar in the colour of what breaks it, and its shape above when shapes are on
  const col = ELEMENT_COLOR.volt, top = FOE.y - (s.top ?? s.ay) - 6, left = Math.max(0, 1 - HITS.filter((h) => at >= h.t).length * 0.22);
  c.fillStyle = "#16121f"; c.fillRect(fx - 14, top, 28, 7); c.fillStyle = "#4a1a24"; c.fillRect(fx - 13, top + 4, 26, 2); c.fillStyle = "#ff5a4a"; c.fillRect(fx - 13, top + 4, 26, 2); c.fillStyle = darken(col, 0.55); c.fillRect(fx - 13, top + 1, 26, 2); c.fillStyle = mix(col, "#ffffff", 0.15); c.fillRect(fx - 13, top + 1, Math.round(26 * left), 2);
  if (settings.marks) elementMark(c, "volt", fx, top - 9, col);
  if (settings.numbers !== "off") for (const h of HITS) {
    const age = at - h.t; if (age < 0 || age > 0.9 || (!h.big && settings.numbers !== "all")) continue;
    const k = h.big ? (age < 0.07 ? 3 : 2) : 1, txt = `${h.n}${h.big ? "!" : ""}`, x = Math.round(FOE.x - txt.length * 2 * k + (h.big ? 0 : h.n % 2 ? 20 : -20)), y = Math.round(top - (h.big ? 26 : 4) - age * 14);
    c.globalAlpha = Math.min(1, (0.9 - age) * 4); ctxText(c, txt, x + k, y + k, "#16121f", k); ctxText(c, txt, x, y, h.big ? "#ffd25c" : "#f2e6c8", k); c.globalAlpha = 1;
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (last?.big && since < 0.32) { c.globalAlpha = (1 - since / 0.32) * (settings.calmFlash ? 0.18 : 0.75); c.fillStyle = "#fff6e8"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
/** Lets the ground shake at once: for the hand on the slider. */
export const joltStage = () => { bump = 1; };
/** Puts the stage into the page. It stands still as soon as the page is gone. */
export function mountStage(host: HTMLElement) {
  const running = !!canvas?.isConnected;
  if (!canvas) { canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "A small fight that shows what the settings do"); born = performance.now(); }
  host.append(canvas); if (running) return;
  const c = canvas.getContext("2d")!; let was = performance.now(), due = 0;
  const step = (now: number) => {
    if (!canvas!.isConnected) { live = false; return; }
    requestAnimationFrame(step); if (now < due) return; due = now + 30;
    const dt = Math.min(0.1, (now - was) / 1000); was = now; draw(c, Math.max(0, now - born) / 1000, dt); // the first picture may carry a time from before the birth
  };
  if (!live) { live = true; requestAnimationFrame(step); }
}
let live = false;
