// The last page of a night as what it is in Lowbell: a slip from the toll office. The paper is painted in the raster of the
// game (two screen pixels to one), the figures on it are counted up line by line, and at the end somebody stamps it.
import { bellSprite } from "../gfx/bellart";
import { text, textWidth } from "../gfx/font";
import { darken, lighten, mix, Pix } from "../gfx/pixel";
import { hash2 } from "../core/rng";
import { esc } from "./host";

export type Outcome = "fell" | "left" | "home" | "dawn";
export type Slip = { how: Outcome; no: number; who: string; over: string; title: string; rows: [label: string, value: string][]; small: string };
const BAND: Record<Outcome, string> = { fell: "#8a2438", left: "#4c5478", home: "#2f7a5c", dawn: "#c07a24" }, STAMP: Record<Outcome, [string[], string]> = { fell: [["CAUGHT"], "#b01c34"], left: [["WALKED", "OFF"], "#46507e"], home: [["PAID", "IN FULL"], "#1d7a54"], dawn: [["THE SUN", "IS UP"], "#b8660c"] };
const PAPER = "#dccda4", INK = "#120c18", K = 2, HEAD = 41;

export const slipHtml = (s: Slip) => {
  const cell = ([l, v]: [string, string]) => `<div><small>${esc(l)}</small><b>${esc(v)}</b></div>`;
  return `<section class="slip ${s.how}"><canvas class="slip-art" aria-hidden="true"></canvas><div class="slip-no"><span>LOWBELL TOLL OFFICE</span><span>${esc(s.who.toUpperCase())}</span><span>No. ${String(s.no).padStart(4, "0")}</span></div>
    <h2>${esc(s.title)}</h2><div class="eyebrow">${esc(s.over)}</div><div class="report">${s.rows.slice(0, 4).map(cell).join("")}</div><div class="report">${s.rows.slice(4).map(cell).join("")}</div><p class="fine">${esc(s.small)}</p><canvas class="slip-stamp" aria-hidden="true"></canvas></section>`;
};

/** The paper: a band in the colour of the outcome, two bites where it is torn off, folds, stains and the bell as a watermark. */
function paper(w: number, h: number, FOOT: number, how: Outcome) {
  const p = new Pix(w, h), band = BAND[how], bites = [HEAD, h - FOOT];
  const inside = (x: number, y: number) => {
    if (x < 0 || x >= w) return false; const lip = 2 - Math.abs((x % 6) - 3) * (2 / 3); if (y < lip || y >= h - lip) return false; // torn along a row of holes
    for (const b of bites) for (const s of [-1, w]) if (Math.hypot(x - s, y - b) < 5.2) return false; return true;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) continue;
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) { p.set(x, y, INK); continue; }
    const grain = hash2(x >> 1, y, 31), blot = hash2(x >> 4, y >> 3, 7); let c = y < HEAD - 1 ? band : PAPER;
    if (y < HEAD - 1) { if (y < 5) c = lighten(c, 0.22); else if (y > HEAD - 5) c = darken(c, 0.24); if (grain > 0.93) c = darken(c, 0.12); }
    else {
      if (grain > 0.9) c = darken(c, 0.07); else if (grain < 0.05) c = lighten(c, 0.2); if (blot > 0.93) c = mix(c, "#a8854a", 0.16);
      if (x < 5 || x > w - 6 || y > h - 6) c = mix(c, "#a07c48", 0.28); if (y === HEAD || y === HEAD + 1) c = darken(c, 0.28);
      const fold = Math.round(w * 0.5 + Math.sin(y / 23) * 1.4); if (x === fold) c = darken(c, 0.12); else if (x === fold + 1) c = lighten(c, 0.24);
      if (y === h - FOOT && x > 6 && x < w - 7 && x % 4 < 2) c = darken(c, 0.42);
    }
    p.set(x, y, c);
  }
  return p.canvas();
}
/** A rubber stamp, put down at a slant: a frame of two lines, one strong word or two smaller lines, and where the rubber is worn nothing took. */
function stamp(how: Outcome, seed: number) {
  const [words, col] = STAMP[how], s = words.length > 1 ? 2 : 3, lead = 5 * s + 3, W = Math.max(...words.map((q) => textWidth(q, s))) + 18, H = lead * words.length - 3 + 14, flat = new Pix(W, H);
  for (const [i, t] of [[0, 2], [3, 1]]) { flat.rect(i + 2, i, W - 2 * i - 4, t, col); flat.rect(i + 2, H - i - t, W - 2 * i - 4, t, col); flat.rect(i, i + 2, t, H - 2 * i - 4, col); flat.rect(W - i - t, i + 2, t, H - 2 * i - 4, col); }
  words.forEach((q, i) => text(flat, q, (W - textWidth(q, s)) >> 1, 7 + i * lead, col, s));
  const a = -0.13, ca = Math.cos(a), sa = Math.sin(a), w = Math.ceil(W * ca + H * -sa) + 2, h = Math.ceil(W * -sa + H * ca) + 2, out = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x - w / 2, dy = y - h / 2, u = Math.round(dx * ca + dy * sa + W / 2 - 0.5), v = Math.round(-dx * sa + dy * ca + H / 2 - 0.5); if (flat.solid(u, v) && (words.length > 1 && u > 5 && u < W - 6 && v > 5 && v < H - 6 ? hash2(u, v, seed) > 0.03 : hash2(u, v, seed) > 0.1 && hash2(u >> 2, v >> 2, seed + 5) > 0.07)) out.set(x, y, col); }
  return out.canvas();
}

/** Lays the paper under the words, counts, and stamps. A click or a key goes straight to the end of it; `calm`: no movement at all. */
export function runSlip(box: HTMLElement, s: Slip, hung: readonly number[], gold: readonly number[], calm: boolean, sound: (cue: "tick" | "heavy") => void) {
  const el = box.querySelector<HTMLElement>(".slip")!, art = el.querySelector<HTMLCanvasElement>(".slip-art")!, seal = el.querySelector<HTMLCanvasElement>(".slip-stamp")!, foot = el.querySelector<HTMLElement>(".fine")!; let size = "";
  const lay = () => {
    if (!el.isConnected) { seen.disconnect(); return; } const w = Math.round(el.offsetWidth / K), h = Math.round(el.offsetHeight / K); if (!w || !h || size === `${w},${h}`) return; size = `${w},${h}`;
    art.width = w; art.height = h; const c = art.getContext("2d")!; c.imageSmoothingEnabled = false; const FOOT = Math.max(12, h - Math.round(foot.offsetTop / K) + 3); c.drawImage(paper(w, h, FOOT, s.how), 0, 0);
    const bell = bellSprite(Math.max(12, Math.min(34, (h - HEAD - FOOT) >> 1) - 3), { hung, gold }).img; c.globalAlpha = 0.09; c.drawImage(bell, (w - bell.width) >> 1, HEAD + ((h - HEAD - FOOT - bell.height) >> 1)); c.globalAlpha = 1;
  };
  // The stamp first: the small print beside it makes room for it.
  const mark = stamp(s.how, s.no + 11); seal.width = mark.width; seal.height = mark.height; seal.getContext("2d")!.drawImage(mark, 0, 0); seal.style.width = `${mark.width * K}px`; seal.style.height = `${mark.height * K}px`;
  el.style.setProperty("--seal-w", `${mark.width * K + 10}px`); el.style.setProperty("--seal-h", `${mark.height * K + 2}px`);
  const seen = new ResizeObserver(lay); seen.observe(el); lay();
  // Figures run up one after the other; what is no plain number (a time) appears when it is its turn.
  const cells = [...el.querySelectorAll<HTMLElement>(".report b")].map((b) => ({ b, end: b.textContent!, n: /^[\d,]+$/.test(b.textContent!) ? Number(b.textContent!.replace(/,/g, "")) : NaN }));
  const LINE = 0.11, RUN = 0.42, last = 0.35 + cells.length * LINE + RUN; let t0 = 0, done = false, said = -1;
  const finish = () => { if (done) return; done = true; for (const q of cells) q.b.textContent = q.end; el.classList.add("sealed"); if (!calm) sound("heavy"); for (const ev of ["pointerdown", "keydown"]) removeEventListener(ev, finish, true); };
  if (calm) { el.classList.add("calm"); finish(); return; }
  for (const q of cells) q.b.textContent = "\u00a0"; for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, finish, true);
  const step = (now: number) => {
    if (done) return; if (!el.isConnected) { done = true; for (const ev of ["pointerdown", "keydown"]) removeEventListener(ev, finish, true); return; }
    t0 ||= now; const t = (now - t0) / 1000; if (t >= last) { finish(); return; } requestAnimationFrame(step);
    cells.forEach((q, i) => { const k = (t - 0.35 - i * LINE) / RUN; if (k <= 0) return; const v = Number.isNaN(q.n) || k >= 1 ? q.end : Math.round(q.n * (1 - (1 - k) ** 3)).toLocaleString("en"); if (q.b.textContent !== v) q.b.textContent = v; });
    const beat = Math.floor((t - 0.35) / 0.07); if (beat >= 0 && beat !== said) { said = beat; sound("tick"); }
  };
  requestAnimationFrame(step);
}
