// The opening: how the thirteen strokes were lost, in under forty seconds and seven short sentences. The clock strikes, the
// people sleep, the Wakers own the street, the keepers carry the strokes off, the last one falls all the way down to
// Lowbell, and somebody opens their eyes. Every picture follows from the time alone, so each moment can be looked at.
import { settings } from "../core/settings";
import type { Cue } from "../core/audio";
import type { EnemyKind } from "../data/content";
import { TOLLS } from "../data/lore";
import { bellSprite, clapper, strokeMedal, swingBell } from "../gfx/bellart";
import { ctxText, textWidth } from "../gfx/font";
import { coin, giant, glow, shine, uncovered, under, wake, type Lamp, type Under } from "../gfx/openart";
import { SP_FOOT, SP_FRAMES, SP_W, SPECIES_IDS, type SpeciesId } from "../gfx/species";
import { pen, surface } from "../gfx/surface";
import { ROMAN } from "../gfx/towerart";
import { cloud, dice, lights, moonlit, roof, row, sky, starry, twinkle, type Sky } from "./title";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2, TOP = -Math.PI / 2, clamp = (v: number) => Math.max(0, Math.min(1, v)), soft = (v: number) => { v = clamp(v); return v * v * (3 - 2 * v); };

// ---------------------------------------------------------------- when what happens, in seconds
const strike = (n: number) => (n < 13 ? 2.2 + (n - 1) * 0.45 : 8);
const theft = (n: number) => 18 + (n - 1) * 0.6;
const CREW = 12, HOP = 0.55, up = (i: number) => 11.9 + i * 0.22, down = (i: number) => 16.7 + i * 0.09;
const LOOSE = 26.2, TIP = 28.1, LAND = 31, GONE = 32.6, EYES = 34.5, SHUT = 38.1;
export const LENGTH = 39.2;
/** What is said, from when, and the moment that stands for it when nothing may move. */
export const SAYS: { at: number; to: number; still: number; text: string }[] = [
  { at: 0.8, to: 7.7, still: 6.4, text: "The old clock of this city has thirteen strokes." },
  { at: 8.3, to: 11.7, still: 10.9, text: "At the thirteenth, people sleep. They never hear of it." },
  { at: 12, to: 16.2, still: 15.4, text: "Then, for one hour, the night belongs to whoever is awake." },
  { at: 16.9, to: 24.9, still: 21.55, text: "Until the Tollkeepers came. Every one of them took a stroke." },
  { at: 26.4, to: 29.4, still: 27.3, text: "The bell hangs empty." },
  { at: 30.2, to: 33.9, still: 32.5, text: "Down in Lowbell it has been quiet ever since." },
  { at: 34.9, to: 38.4, still: 36.9, text: "You just woke up. <b>And you are not paying.</b>" },
];
const CUES: [number, Cue][] = [[1.3, "tock"], [1.75, "tock"], ...Array.from({ length: 12 }, (_, i): [number, Cue] => [strike(i + 1), i % 3 ? `note:${i % 7}` : "toll"]), [8, "toll"], [8.02, "gong"], [9.9, "owl"],
  ...[0, 2, 4, 6, 8, 10].map((i): [number, Cue] => [up(i) + HOP, `note:${i % 7}`]), [15.9, "thump"], [16.4, "thump"], [16.9, "thump"], [17.45, "thump"],
  ...Array.from({ length: 12 }, (_, i): [number, Cue] => [theft(i + 1), i === 11 ? "tock" : i % 2 ? "thump" : "whoosh"]), ...Array.from({ length: 12 }, (_, i): [number, Cue] => [theft(i + 1) + 0.12, `note:${6 - (i % 7)}`]),
  [LOOSE + 0.42, "coin"], [LOOSE + 0.85, "tick"], [LOOSE + 1.1, "tick"], [TIP, "whoosh"], [LAND, "coin"], [LAND + 0.42, "coin"], [LAND + 0.72, "tick"], [EYES, "hint"], [EYES + 3.3, "star"]];
const EVENTS = CUES.sort((a, b) => a[0] - b[0]);

/** How each keeper goes by: where his feet are, how high his head is, how far in front of him the stroke is held, and how he moves. */
const WALK: Partial<Record<EnemyKind, [foot: number, head: number, hand: number, float?: number]>> = {
  ratking: [14, 112, 4], dogcatcher: [22, 128, 6], fatcat: [20, 127, -2], gatorking: [8, 64, -8], pigeonqueen: [34, 160, 4, 5], silverback: [20, 118, 10], scrapjaw: [34, 146, -6], mothmother: [36, 162, 0, 6], madamenine: [30, 156, 4, 4], landlord: [40, 162, -6], winder: [32, 152, 26],
};
const MURK = 10, PACE = 176;

type View = Sky & { k: number; dpr: number; bx: number; by: number; front: HTMLCanvasElement; clouds: HTMLCanvasElement[]; bar: number; low: number; room: number; crew: { id: SpeciesId; x: number; y: number; ph: number; n: number }[]; town: Under; y0: number; high: number; wide: number; deep: number; eyes: number[] };
const TOWN = 214, TOWN_H = 256, BELL_R = 32, HANG = -115; // world pixels: the ridge is 0, down is more

function build(pw: number, ph: number): View {
  const dpr = Math.max(1, Math.min(4, devicePixelRatio || 1)); let m = Math.floor(9 * dpr);
  const fits = (k: number) => { const h = ph / k; return h - Math.round(h * 0.07) - Math.round(h * 0.16) >= 194 && pw / k >= 176; }; while (m > 1 && !fits(m / dpr)) m--;
  const k = m / dpr, w = Math.ceil(pw / k), h = Math.ceil(ph / k), bar = Math.round(h * 0.07), low = Math.round(h * 0.16), room = h - bar - low, bx = w >> 1, y0 = Math.min(34 - room, -208) - 4, by = -y0;
  // `y0` is the world height of the first line of the sky; the moon and the houses lie in its own coordinates.
  const v = { w, h: 100 - y0, k, dpr, mx: bx, my: by - 98, mr: 96, edge: by + 24, back: surface(w, 100 - y0), stars: [], windows: [], bx, by, front: surface(w, 172 + TOWN + 8), clouds: [], bar, low, room, crew: [], y0, high: Math.min(34 - room / 2, -208 + room / 2), wide: 34 - room / 2, deep: 0, eyes: [] } as unknown as View;
  sky(v); starry(v, by - 50); row(v, 5, by + 4, 26, 66, "#3c2566", "#321e58", "#5c3a86", 0.4); const far = v.windows.length; row(v, 9, by + 8, 10, 42, "#20143e", "#180e30", "#4a327a", 0.46); uncovered(v.back, v.windows, "#180e30", far, v.windows.length); uncovered(v.back, v.windows, "#321e58", 0, far);
  v.clouds = [cloud(v, 3, 34, "#6a3f86", "#4c2c72"), cloud(v, 8, 26, "#9a4f86", "#6e3a7e")];
  roof({ w, h: v.front.height, by: 172, bx, edge: 196, front: v.front }); wall(pen(v.front), w, bx);
  const n = Math.max(3, Math.min(8, Math.floor((w - 40) / 46) + 1)), gap = Math.min(62, (w - 74) / (n - 1)), x0 = bx - (gap * (n - 1)) / 2, r = dice(5), order: SpeciesId[] = ["frog", "cat", "bear", "robot", "human", "dog", "bull", "dragon", "bunny", "devil", "zombie", "alien"].filter((s) => SPECIES_IDS.includes(s as SpeciesId)) as SpeciesId[];
  for (let i = 0; i < n; i++) v.crew.push({ id: order[i], x: Math.round(x0 + gap * i), y: 26, ph: r() * 9, n: 0 });
  for (let i = 0; i < n - 1 && i < CREW - n; i++) v.crew.push({ id: order[8 + (i % 4)], x: Math.round(x0 + gap * (i + 0.5)), y: 4, ph: r() * 9, n: 0 });
  if (v.crew.length > CREW) v.crew.length = CREW; if (n === 8) { const back = v.crew.splice(8); back.slice(0, 4).forEach((q, i) => { q.x = Math.round(x0 + gap * [0.5, 1.5, 5.5, 6.5][i]); v.crew.push(q); }); }
  [...v.crew].sort((a, b) => Math.abs(a.x - bx) - Math.abs(b.x - bx)).forEach((q, i) => (q.n = i));
  v.town = under(w, TOWN_H, bx); v.deep = TOWN + v.town.ground + 46 - room / 2;
  v.eyes = v.windows.map((q, i) => (q.off * 97) % 1 < 0.2 && q.h > 3 ? i : -1).filter((i) => i >= 0);
  return v;
}
/** What one sees of the wall on the way down: a window nobody lives behind, a pipe, a clock that stopped. */
function wall(c: Ctx, w: number, bx: number) {
  const px = (x: number, y: number, a: number, b: number, q: string) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), a, b); }, r = dice(19), top = 202;
  for (const [x, y] of [[bx - 96, 240], [bx + 78, 268], [bx - 190, 290], [bx + 176, 232]]) {
    px(x - 3, y - 2, 30, 48, "#1a1234"); for (let i = 0; i < 12; i++) px(x + i, y - 2 - Math.round(Math.sqrt(Math.max(0, 144 - (12 - i) ** 2))) + 0, 1, 14, "#1a1234"), px(x + 23 - i, y - 2 - Math.round(Math.sqrt(Math.max(0, 144 - (12 - i) ** 2))), 1, 14, "#1a1234");
    px(x + 1, y, 22, 42, "#0c0818"); px(x + 11, y - 8, 2, 50, "#2c2048"); px(x + 1, y + 18, 22, 2, "#2c2048"); px(x - 4, y + 44, 32, 4, "#6a5894"); px(x - 4, y + 44, 32, 1, "#a08cc8"); px(x + 3, y + 3, 3, 12, "#241a44"); px(x + 14, y + 22, 2, 15, "#1c1436");
  }
  const lx = bx + Math.min(132, (w / 2) * 0.8); for (let y = top; y < c.canvas.height; y += 1) { px(lx, y, 7, 1, "#140c26"); px(lx + 1, y, 5, 1, "#4a5a78"); px(lx + 1, y, 1, 1, "#8a9cc0"); px(lx + 5, y, 1, 1, "#2a3450"); } for (let y = top + 26; y < c.canvas.height; y += 46) { px(lx - 2, y, 11, 5, "#140c26"); px(lx - 1, y + 1, 9, 3, "#6a7a9c"); px(lx - 1, y + 1, 9, 1, "#b0c0dc"); }
  for (let i = 0; i < 9; i++) { const x = r() * w, y = top + 20 + r() * 150; px(x, y, 9 + Math.floor(r() * 5), 1, "#1a1234"); px(x + 4, y + 1, 1, 4, "#1a1234"); px(x + 5, y + 5, 7, 1, "#1a1234"); } // cracks
  for (let x = 4; x < w; x += 26 + Math.floor(r() * 60)) { const l = 14 + Math.floor(r() * 46); for (let j = 0; j < l; j++) { const o = Math.round(Math.sin(j * 0.5 + x) * 1.5); px(x + o, 201 + j, 2, 1, j % 5 < 2 ? "#4a7a5a" : "#345844"); if (j % 6 === 3) { px(x + o - 3, 201 + j, 3, 2, "#5a9466"); px(x + o + 2, 203 + j, 3, 2, "#3e6a4e"); } } } // ivy
}

export type OpeningHost = { sound(c: Cue): void; hush(): void; pad(): boolean; device(): "key" | "pad" | "touch" };
export type Opening = { stop(): void; at(t: number | null): void; now(): number };
export const openingPage = (hint: string) => `<div class="opening"><canvas id="op-art" aria-hidden="true"></canvas><p class="op-say" aria-live="polite"></p><button class="op-skip" id="op-skip">${hint}</button></div>`;
export const skipHint = (d: "key" | "pad" | "touch") => (d === "pad" ? "Any button skips" : d === "touch" ? "Tap to skip" : "Any key skips");

/** Plays into the page above and calls `done` once: at its end, or as soon as anything is pressed. */
export function runOpening(h: OpeningHost, done: () => void): Opening {
  const page = document.querySelector<HTMLElement>(".opening")!, canvas = page.querySelector<HTMLCanvasElement>("#op-art")!, say = page.querySelector<HTMLElement>(".op-say")!, c = canvas.getContext("2d")!, still = settings.shake === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let v = build(innerWidth, innerHeight), size = `${innerWidth}x${innerHeight}`, t = 0, last = performance.now(), begun = last, over = false, cue = 0, line = -1, held: number | null = null, due = 0;
  const fit = () => { canvas.width = v.w; canvas.height = canvasH(v); canvas.style.width = `${v.w * v.k}px`; canvas.style.height = `${canvasH(v) * v.k}px`; page.style.setProperty("--low", `${Math.round(v.low * v.k)}px`); }; fit();
  // All keepers are painted behind the dark it opens from, one a frame.
  const queue: (() => void)[] = TOLLS.filter((q) => q.keeper).map((q) => () => { for (let f = 0; f < 4; f++) for (const lit of q.n === 12 ? (["none"] as const) : (["moon", "gold"] as const)) giant(q.keeper!, f, lit, q.n === MURK); });
  for (const q of v.crew) queue.push(() => { for (let f = 0; f < SP_FRAMES.idle; f++) moonlit(q.id, f, false); });
  const finish = () => { if (over) return; over = true; stop(); done(); };
  const key = (e: KeyboardEvent) => { if (["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "NumLock", "PrintScreen", "ScrollLock", "ContextMenu"].includes(e.key) || /^(F\d+|Audio|Media|Volume|Brightness)/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && performance.now() - begun > 450) finish(); };
  const click = (e: Event) => { e.stopPropagation(); if (performance.now() - begun > 450) finish(); };
  const stop = () => { over = true; removeEventListener("keydown", key, true); page.removeEventListener("click", click); };
  addEventListener("keydown", key, true); page.addEventListener("click", click); h.hush(); page.querySelector<HTMLElement>("#op-skip")!.focus({ preventScroll: true });
  const talk = (now: number) => { const i = SAYS.findIndex((s) => now >= s.at && now < s.to); if (i === line) return; line = i; say.innerHTML = i < 0 ? "" : `<span>${SAYS[i].text}</span>`; };
  const step = (now: number) => {
    if (over) return; if (!page.isConnected) { stop(); return; } requestAnimationFrame(step);
    if (h.pad() && now - begun > 450) { finish(); return; } // a button is new for one picture only, so it is asked for in every one, also in those a fast screen leaves out
    if (now < due) return; due = now + 1000 / 62 - 4; const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    const s = `${innerWidth}x${innerHeight}`; if (s !== size) { size = s; v = build(innerWidth, innerHeight); fit(); }
    const job = queue.shift(); if (job) { job(); c.fillStyle = "#05060c"; c.fillRect(0, 0, v.w, canvasH(v)); if (held === null) return; }
    if (held === null) t += dt; else t = held;
    while (held === null && cue < EVENTS.length && EVENTS[cue][0] <= t) { if (t - EVENTS[cue][0] < 0.3) h.sound(EVENTS[cue][1]); cue++; }
    talk(t); const shown = SAYS.find((q) => t < q.to) ?? SAYS[SAYS.length - 1]; paint(c, v, still ? shown.still : t, still);
    if (t >= LENGTH && held === null) finish();
  };
  requestAnimationFrame(step);
  return { stop, at: (q) => { held = q; if (q !== null) { queue.splice(0).forEach((f) => f()); t = q; talk(q); paint(c, v, q, still); } }, now: () => t };
}

/** One moment of it. `still`: nothing flashes and nothing shakes. */
function paint(c: Ctx, v: View, t: number, still: boolean) {
  const { bx, bar, room } = v, fall = soft((t - TIP - 0.15) / (LAND - TIP - 0.35)), hit = [...Array(12).keys()].map((i) => t - theft(i + 1)).filter((q) => q >= 0 && q < 0.16).length;
  const jolt = !still && (hit || [15.9, 16.4, 16.9, 17.45].some((q) => t > q && t < q + 0.09)) ? (Math.floor(t * 30) % 2 ? 1 : 0) * Math.min(1, settings.shake * 1.4) : 0;
  const cam = v.high + (v.wide - v.high) * soft((t - 8.7) / 2.6) + (v.deep - v.wide) * fall, off = Math.round(bar + room / 2 - cam + jolt), Y = (y: number) => Math.round(y + off), gone = (n: number) => t >= (n < 13 ? theft(n) : LOOSE), low = Y(TOWN) < bar + room;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#05060c"; c.fillRect(0, 0, v.w, canvasH(v)); c.save(); c.beginPath(); c.rect(0, bar, v.w, room); c.clip();
  const back = Math.round(bar + room / 2 - v.wide + v.y0 - (cam - v.wide) * (cam > v.wide ? 0.55 : 1) + jolt), seen = back + v.back.height > bar && Y(0) > bar;
  if (seen) {
    c.save(); c.translate(0, back); c.drawImage(v.back, 0, 0); twinkle(c, v, t); dial(c, v, t);
    lights(c, v, t * 0.4, t < strike(13) ? -1 : (t - strike(13)) * 0.42); if (t > strike(13)) sleepers(c, v, t);
    v.clouds.forEach((g, i) => { const span = g.width, x = Math.round(((t * (3.4 + i * 2.6) + i * 170 + 60) % (span + v.w)) - span), y = Math.round(v.my + (i ? 34 : -46)); c.drawImage(g, x, y); if (x > 0) c.drawImage(g, x - span - 40, y); });
    // the night gets deeper when the people sleep, and once more when the keepers come
    const deep = soft((t - 8) / 1.2) * 0.28 + soft((t - 16) / 1.6) * 0.3; if (deep > 0) { c.globalCompositeOperation = "multiply"; c.globalAlpha = Math.round(deep * 12) / 12; c.fillStyle = "#3a2470"; c.fillRect(0, 0, v.w, v.back.height); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    c.restore();
    if (t > 15.6 && t < 27) parade(c, v, t, Y);
    c.drawImage(v.front, 0, Y(-172));
    const late = Math.round(soft((t - 16) / 1.6) * 8) / 8; if (late > 0) { c.globalCompositeOperation = "multiply"; c.globalAlpha = late * 0.34; c.fillStyle = "#3a2470"; c.fillRect(0, bar, v.w, room); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    if (Y(-40) > bar) bell(c, v, t, Y, gone);
    if (t > up(0) && t < down(CREW) + 1.4) crew(c, v, t, Y);
  } else c.drawImage(v.front, 0, Y(-172));
  if (low) lowbell(c, v, t, Y);
  if (t > theft(1)) medals(c, v, t, Y);
  if (seen && t >= strike(1) && t < strike(13) + 1.6) rings(c, v, t, Y, still);
  c.restore();
  iris(c, v, t, still);
}
const canvasH = (v: View) => v.bar + v.room + v.low;

/** The hands move up to thirteen; every stroke lights its number, and every theft puts it out. After the last they just hang. */
function dial(c: Ctx, v: View, t: number) {
  const hand = (a: number, len: number, wide: number, q: string) => { c.fillStyle = q; for (let i = -8; i <= len; i++) c.fillRect(Math.round(v.mx + Math.cos(a) * i - wide / 2), Math.round(v.my + Math.sin(a) * i - wide / 2), wide, wide); };
  const near = Math.floor(clamp((t - 0.9) / 1.1) * 3) / 3, slump = t - theft(12) - 0.5, hang = (k: number) => (slump < 0 ? 0 : Math.PI * (1 - Math.exp(-0.95 * slump * k) * Math.cos(2.9 * slump * k)));
  hand(TOP - 0.483 * (1 - soft((t - 2) / 6)) - hang(0.86), v.mr * 0.5, 3, "#4a3a84"); hand(TOP - 0.22 * (1 - near) + hang(1.1), v.mr * 0.72, 2, "#5a4896");
  for (let n = 1; n <= 13; n++) {
    const on = t - strike(n), off = t - (n < 13 ? theft(n) : LOOSE); if (on < 0 || off > 0.12) continue;
    const a = (n / 13) * TAU + TOP, s = ROMAN[n], w = textWidth(s), x = Math.round(v.mx + Math.cos(a) * v.mr * 0.88 - w / 2), y = Math.round(v.my + Math.sin(a) * v.mr * 0.88 - 3), hot = on < 0.14 || off > 0;
    c.fillStyle = "#5a2410"; c.fillRect(x - 3, y - 3, w + 6, 11); c.fillStyle = hot ? "#fffbe0" : n === 13 ? "#ffb03a" : "#ffcf4a"; c.fillRect(x - 2, y - 2, w + 4, 9); c.fillStyle = "#fff4bc"; c.fillRect(x - 2, y - 2, w + 4, 1); ctxText(c, s, x, y, hot ? "#c8502c" : "#5a1c0c");
  }
}
/** Behind the dark windows: the breath of the sleepers, and here and there a pair of eyes. */
function sleepers(c: Ctx, v: View, t: number) {
  const q = t - 9.1; if (q < 0) return;
  v.eyes.forEach((i, k) => { const w = v.windows[i], open = q - k * 0.07 > 0 && Math.sin(t * 1.1 + i * 2.7) > -0.94 && t < 16.4 + (k % 7) * 0.12; if (!open) return; c.fillStyle = "#0a0618"; c.fillRect(w.x - 1, w.y, w.w + 2, w.h); c.fillStyle = k % 3 ? "#ffe07a" : "#a8f0a0"; c.fillRect(w.x - 1, w.y + 1, 2, 2); c.fillRect(w.x + w.w - 1, w.y + 1, 2, 2); });
  for (let i = 0; i < 9 && t < 16; i++) { const w = v.windows[(i * 37 + 5) % v.windows.length], p = (q * 0.32 + i * 0.37) % 1; if (!w || q < i * 0.18) continue; c.globalAlpha = p < 0.8 ? 0.9 : 0.4; ctxText(c, "Z", w.x + Math.round(Math.sin(p * 7 + i) * 3) + p * 5, w.y - 4 - p * 22, "#cfc0ff", 1); c.globalAlpha = 1; }
}
/** How far the bell hangs over, -1 to 1: every stroke and every theft gives it a push. */
function sway(t: number): number {
  let s = Math.sin(t * 1.15) * 0.07; const push = (at: number, a: number, w: number, d: number) => { const q = t - at; if (q > 0 && q < 5) s += a * Math.exp(-q * d) * Math.sin(q * w); };
  for (let n = 1; n <= 13; n++) push(strike(n), n < 13 ? (n % 2 ? 0.34 : -0.34) : 0.8, 7, n < 13 ? 1.8 : 0.8); for (let n = 1; n <= 12; n++) push(theft(n), 0.42, 8, 2); push(LOOSE, -0.5, 6, 0.8);
  return Math.max(-1, Math.min(1, s));
}
function bell(c: Ctx, v: View, t: number, Y: (y: number) => number, gone: (n: number) => boolean) {
  const hung = [...Array(13).keys()].map((i) => i + 1).filter((n) => !gone(n)), b = bellSprite(BELL_R, { hung, gold: hung }), s = sway(t), top = Y(HANG), far = 11;
  if (hung.length) { const g = glow(56 + Math.round(hung.length * 1.6), "#4a2a0c"); if (hung.length > 4) shine(c, g, v.bx, top + 34); }
  clapper(c, v.bx + Math.round(s * -far * 0.7), top + b.h + 1, 5); swingBell(c, b.img, v.bx - (b.w >> 1), top, s, far);
  if (hung.length > 6) { const p = (t * 0.28) % 1, x = v.bx - 26 + p * 60; if (p < 0.8) { c.fillStyle = "#fffbe8"; for (const [a, d] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) c.fillRect(Math.round(x + a), top + 30 + Math.round(Math.sin(p * 9) * 12) + d, 1, 1); } } // a glint wanders over it
}
/** They come up over the edge from the street, stand there as long as the hour is theirs, and scatter when the ground shakes. */
function crew(c: Ctx, v: View, t: number, Y: (y: number) => number) {
  for (const m of [...v.crew].sort((a, b) => a.y - b.y)) {
    const a = (t - up(m.n)) / HOP, z = t - down(m.n); if (a < 0) continue; const f = Math.floor((t + m.ph) * 6) % SP_FRAMES.idle; let y = m.y, x = m.x;
    if (a < 1) { y = m.y + (1 - a) * 96 - Math.sin(a * Math.PI) * 34; } else if (z > 0) { const s = m.x < v.bx ? -1 : 1; x += s * z * 46; y += -96 * z + 420 * z * z; }
    else { const land = a - 1; if (land < 0.4) y += land < 0.2 ? 1 : 0; const j = Math.max(0, Math.sin((t - 14.6) * 6 - Math.abs(m.x - v.bx) / 60)); if (t > 14.6 + Math.abs(m.x - v.bx) / 360 && t < 15.6) y -= Math.round(j * 4); c.fillStyle = "#0d082288"; c.fillRect(m.x - 9, Y(m.y) - 1, 18, 2); }
    if (Y(y) - SP_FOOT > v.bar + v.room) continue; c.drawImage(moonlit(m.id, f, m.x > v.bx), Math.round(x - SP_W / 2), Y(y) - SP_FOOT);
  }
}
const placeOf = (n: number, v: View, t: number) => { const k = TOLLS[n - 1].keeper!, q = t - theft(n), [foot, head, hand, float] = WALK[k]!, x = v.bx + q * PACE, y = foot + (float ? Math.sin(t * 5 + n) * float : -Math.abs(Math.sin(t * 7.2 + n)) * 2); return { k, x, y, hx: x + hand, hy: y - head - 9 }; };
/** Behind the roof and in front of the moon they go by, one after the other, and each reaches out once. */
function parade(c: Ctx, v: View, t: number, Y: (y: number) => number) {
  { // Mother Murk does not come by. She comes up, and it falls to her.
    const q = t - theft(MURK), k = soft((q + 0.75) / 0.6) - soft((q - 0.75) / 0.6); if (k > 0) { const g = giant("broodmother", Math.floor(t * 6), q > 0.45 ? "gold" : "moon", true); c.drawImage(g, Math.round(v.bx + Math.min(158, v.w / 2 - 46) - g.width / 2), Y(156 - k * 118) - g.height); }
  }
  for (let n = 12; n >= 1; n--) {
    if (n === MURK) continue; const p = placeOf(n, v, t); if (p.x < -100 || p.x > v.w + 100) continue; const q = t - theft(n), f = Math.floor(t * 7 + n), g = giant(p.k, f, n === 12 ? "none" : q > 0.38 ? "gold" : "moon"), ax = g.width >> 1;
    c.drawImage(g, Math.round(p.x) - ax, Y(p.y) - g.height + 3);
  }
}
const medal = (n: number, squeeze = 1) => { const img = strokeMedal(n, "gold"); return { img, w: Math.max(4, Math.round((30 * squeeze) / 2) * 2) }; };
const put = (c: Ctx, n: number, x: number, y: number, squeeze = 1) => { const m = medal(n, squeeze); if (m.w < 26) { c.fillStyle = "#7a3a10"; c.fillRect(Math.round(x - m.w / 2) + (squeeze > 0 ? 1 : -1), Math.round(y - 14), m.w, 28); } c.drawImage(m.img, Math.round(x - m.w / 2), Math.round(y - 15), m.w, 30); };
/** The strokes that are on their way, and the last one, which nobody took. */
function medals(c: Ctx, v: View, t: number, Y: (y: number) => number) {
  const from = HANG + 32;
  for (let n = 1; n <= 12; n++) {
    const q = t - theft(n), a = clamp(q / 0.42); if (q < 0) continue; let x: number, y: number;
    if (n === MURK) { if (q > 0.62) continue; const g = clamp(q / 0.6); x = v.bx + (Math.min(158, v.w / 2 - 46) - 62) * g; y = from + (-62 - from) * g - Math.sin(g * Math.PI) * 40; }
    else { const p = placeOf(n, v, t); if (p.x > v.w + 40) continue; x = v.bx + (p.hx - v.bx) * a; y = from + (p.hy - from) * a - Math.sin(a * Math.PI) * 26; }
    shine(c, glow(30, "#5a3410"), x, Y(y)); put(c, n, x, Y(y), a < 1 ? Math.cos(a * TAU) : 1); if (q < 0.3) sparks(c, v.bx, Y(from), q / 0.3, n);
  }
  const q = t - LOOSE; if (q < 0) return; const G = TOWN + v.town.ground + 12, end = v.w + 40; let x = v.bx + 1, y = from, s = 1, on = 1;
  if (t < TIP) { // down onto the edge of the roof, two small jumps, and a long time to think about it
    const a = clamp(q / 0.42); y = q < 0.42 ? from + (12 - from) * a * a : q < 0.78 ? 12 - Math.sin(((q - 0.42) / 0.36) * Math.PI) * 13 : q < 1.02 ? 12 - Math.sin(((q - 0.78) / 0.24) * Math.PI) * 5 : 12; s = q < 0.42 ? Math.cos(q * 9) : 1; if (q > 1.02) x += Math.round(Math.sin((q - 1.02) * 9) * 2.4);
  } else if (t < LAND) { const p = (t - TIP) / (LAND - TIP); y = 12 + (G - 27 - 12) * p ** 1.75; x += Math.round(Math.sin(p * 5) * 6); s = Math.cos(p * 34); for (let i = 1; i < 9; i++) { const z = Math.max(0, p - i * 0.012); c.fillStyle = i < 4 ? "#ffd86a" : i < 7 ? "#c8782a" : "#6a3a1c"; c.fillRect(Math.round(x + Math.sin(i * 5.1 + t * 9) * 5), Y(12 + (G - 39) * z ** 1.75 - 12), i < 4 ? 2 : 1, i < 4 ? 2 : 1); } }
  else { // it jumps twice, rolls past the box, and is gone in the dark
    const z = t - LAND; y = G - 27 - (z < 0.42 ? Math.sin((z / 0.42) * Math.PI) * 24 : z < 0.72 ? Math.sin(((z - 0.42) / 0.3) * Math.PI) * 9 : 0); x = v.bx + 1 + (z < 0.72 ? z * 18 : 13 + (end - v.bx - 13) * ((z - 0.72) / (GONE - LAND - 0.72)) ** 1.35); on = clamp(1 - (z - 0.9) / 0.9); y += 17; if (z < 0.3) sparks(c, v.bx + 2, Y(G), z / 0.3, 5); if (x > v.w + 20) return;
  }
  if (t < LAND + 0.05 || on > 0) shine(c, glow(on > 0.5 ? 34 : 24, on > 0.5 ? "#6a3e12" : "#3a220c"), x, Y(y)); if (t > LAND) coin(c, x, Y(y) + 1, (x - v.bx) / 13); else put(c, 13, x, Y(y), s);
}
function sparks(c: Ctx, x: number, y: number, p: number, seed: number) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + seed, r = 8 + p * (18 + ((i * 7 + seed) % 5) * 5); c.fillStyle = p < 0.4 ? "#fff8d8" : p < 0.75 ? "#ffcf5a" : "#b8682a"; const z = p < 0.6 ? 2 : 1; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8), z, z); } }
/** Rings run out from the bell: one for each stroke, three for the thirteenth. */
function rings(c: Ctx, v: View, t: number, Y: (y: number) => number, still: boolean) {
  const at = Y(HANG + 34);
  for (let n = 1; n <= 13; n++) { const o = t - strike(n); if (o < 0 || o > (n < 13 ? 0.8 : 1.6)) continue; for (let i = 0; i < (n < 13 ? 1 : 3); i++) { const p = o - i * 0.16; if (p < 0) continue; const R = 30 + p * (n < 13 ? 190 : 320), k = Math.round(R * 1.4), z = n < 13 ? (p > 0.4 ? 1 : 2) : 3 - i; c.fillStyle = n < 13 ? (p > 0.5 ? "#b06a4a" : "#ffd27a") : ["#fff2c0", "#ffcf6a", "#e08a4a"][i]; for (let j = 0; j < k; j++) { if (j % 4 === 3 || (p > 0.45 && j % 2)) continue; const a = (j / k) * TAU; c.fillRect(Math.round(v.bx + Math.cos(a) * R), Math.round(at + Math.sin(a) * R * 0.86), z, z); } } }
  const f = t - strike(13); if (f >= 0 && f < 0.1 && !settings.calmFlash && !still) { c.globalAlpha = 0.5 * (1 - f / 0.1); c.fillStyle = "#fff4d0"; c.fillRect(0, v.bar, v.w, v.room); c.globalAlpha = 1; }
}
/** A paper lantern on its string, or the lamp of the street when it is a big one. */
function lantern(c: Ctx, l: Lamp, y0: number, t: number, dark: boolean) {
  const big = l.r > 20, x = l.x + (big ? 0 : Math.round(Math.sin(t * 1.3 + l.x))), y = y0 + l.y, px = (dx: number, dy: number, w: number, h: number, q: string) => { c.fillStyle = q; c.fillRect(x + dx, y + dy, w, h); };
  if (big) { px(-3, -4, 7, 9, dark ? "#2a2040" : "#fff0b8"); if (!dark) px(-3, 2, 7, 3, l.c); } else { px(-3, -3, 7, 8, "#120c22"); px(-2, -2, 5, 6, dark ? "#33264c" : l.c); px(-1, -1, 2, 3, dark ? "#43345f" : "#fff6d0"); }
  if (!dark) shine(c, glow(l.r, big ? "#6a4414" : "#4a2c12"), x, y);
}
/** The town below: lanterns that go out one after the other, and a box in which somebody opens their eyes. */
function lowbell(c: Ctx, v: View, t: number, Y: (y: number) => number) {
  const u = v.town, y = Y(TOWN), out = (o: number) => t > LAND + 1 + o * 2.2; c.drawImage(u.img, 0, y);
  for (const w of u.windows) if (!out(w.off * 0.9)) { c.fillStyle = w.c; c.fillRect(w.x, y + w.y, w.w, w.h); c.fillStyle = "#fff0c0"; c.fillRect(w.x, y + w.y, w.w, 1); }
  c.drawImage(u.props, 0, y); for (const l of u.lamps) lantern(c, l, y, t, out(l.off));
  const night = Math.round(soft((t - LAND - 1.2) / 2.2) * 10) / 10; if (night > 0) { c.globalCompositeOperation = "multiply"; c.globalAlpha = night * 0.62; c.fillStyle = "#2c2468"; c.fillRect(0, y, v.w, TOWN_H); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
  if (night > 0.5) shine(c, glow(64, "#1c1838", 0.62), u.boxX, y + u.ground - 6);
  // dust of the hour comes down through the vault
  for (let i = 0; i < 16; i++) { const p = (i * 0.618 + t * 0.045) % 1, a = Math.sin(p * Math.PI); c.fillStyle = a > 0.6 ? "#a89ad8" : "#5a4c8c"; c.fillRect(Math.round(v.bx + Math.sin(i * 2.4 + t * 0.5) * (14 + i * 2)), Math.round(y + 26 + p * (u.ground - 20)), 1, 1); }
  const e = t - EYES; if (e > 0) { const blink = (at: number) => 1 - Math.max(0, 1 - Math.abs(e - at) / 0.1), o = clamp(e / 0.5) * (e < 0.9 ? 0.45 : clamp(0.45 + (e - 0.9) / 0.25)) * blink(0.75) * blink(2.3) * blink(2.55), look = e < 1.2 ? 0 : e < 1.75 ? 2 : e < 2.15 ? -2 : 0; if (e > 1) shine(c, glow(26, "#2a1c08", 0.6), u.boxX - 1, y + u.ground - 2); wake(c, u.boxX - 1, y + u.ground - 3, Math.max(0.08, o), look); }
}
/** It opens like an eye and closes like one, the last time around the two that are awake. */
function iris(c: Ctx, v: View, t: number, still: boolean) {
  const o = still ? 1 : t < 1.1 ? soft(t / 1.1) : t > SHUT ? 1 - soft((t - SHUT) / 0.8) : 1; if (o >= 1) return; const R = Math.hypot(v.w, v.room) * 0.62 * o, x0 = t > SHUT ? v.town.boxX - 1 : v.bx, y0 = t > SHUT ? v.bar + v.room / 2 - v.deep + TOWN + v.town.ground - 3 : v.bar + v.room * 0.42; c.fillStyle = "#05060c";
  for (let y = 0; y < v.bar + v.room; y += 2) { const e = R * R - ((y - y0) * 1.25) ** 2, x = e > 0 ? Math.round(Math.sqrt(e) / 2) * 2 : 0; c.fillRect(0, y, Math.max(0, x0 - x), 2); c.fillRect(x0 + x, y, v.w, 2); }
}
