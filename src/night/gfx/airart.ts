// What the borders of a keeper's ring look like (rules in game/airs): the fog off the harbour, the power cut with its live
// cable and its four lamps, the high water, the tape of the city. The ring of fire has its own file (gfx/firering). Every
// border is drawn twice: its body on the ground or among the figures, and once more as a clear line above the light, so
// that nobody has to guess where it ends. Looks only, no rule reads anything in here.
import { AIR_TEXT, fogClear, LAMP_FLASH, LAMP_HOLD, LAMP_REACH, LAMP_REST, tide, TIDE, TIDE_IN, TIDE_MARK, type AirKind } from "../game/airs";
import { BOSSES } from "../game/bossdefs";
import type { Run } from "../game/run";
import type { Enemy } from "../game/types";
import type { GpuLight } from "./gpu";
import { mix, Pix } from "./pixel";
import { pixArc, pixBand, pixPath } from "./pixline";
import { ringGl, waterSteps } from "./ringgl";
import { pen, surface } from "./surface";

type C = CanvasRenderingContext2D;
type At = (v: number) => number;
type Push = (y: number, draw: () => void) => void;
const TAU = Math.PI * 2, DARK = "#0c0914";
/** The kind of border a run has right now, or null without a ring. The Depths, the Tower and old nights know only fire. */
/** What the border of the fight is made of; null where there is none: no fight, or a hall whose walls are enough (the Depths). */
export const airOf = (run: Run): AirKind | null => (run.arena && !run.arena.hall ? run.arena.air?.kind ?? "fire" : null);
/** The street lamps are out: a blackout of the street, or the power cut of a keeper. */
export const powerCut = (run: Run) => run.street.blackout > 0 || airOf(run) === "dark";
/** The light the border throws onto the edge of the screen when it is near. */
export const edgeTint = (run: Run): [string, number] => (({ fire: ["255,110,30", 1], fog: ["176,196,232", 0.6], dark: ["90,200,255", 0.55], flood: ["60,190,214", 0.6], cordon: ["236,170,60", 0.4] }) as Record<AirKind, [string, number]>)[airOf(run) ?? "fire"];
export const airColor = (run: Run) => (run.arena?.hall ? "#9ab4c8" : AIR_TEXT[airOf(run) ?? "fire"].color);

// ---- Noise that repeats every 128 pixels, 0 to 255, soft enough for clouds and long enough not to be seen repeating.
let cloud: Uint8Array | null = null;
export function noise() {
  if (cloud) return cloud; const n = 128, out = new Float32Array(n * n); let seed = 71; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x7fffff;
  for (const [cell, amp] of [[32, 0.52], [16, 0.3], [8, 0.18]]) {
    const m = n / cell, g = Array.from({ length: m * m }, rnd), s = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / cell, Y = y / cell, i = Math.floor(X), j = Math.floor(Y), u = s(X - i), v = s(Y - j), q = (a: number, b: number) => g[(b % m) * m + (a % m)]; out[y * n + x] += amp * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v); }
  }
  let lo = 1, hi = 0; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return (cloud = Uint8Array.from(out, (v) => Math.round(((v - lo) / (hi - lo)) * 255)));
}
/** The steps of the fog from near to far, and of the bank that closes it off. */
const steps = (...l: [string, number][]) => Uint32Array.from([0, ...l.map(([c, a]) => word(c, a))]);
const word = (hex: string, a: number) => { const v = parseInt(hex.slice(1), 16); return ((Math.round(a * 255) << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0; };

const IN = steps(["#8c9cc4", 0.2], ["#7484b0", 0.42], ["#5f6f9c", 0.62], ["#50608c", 0.8]), WALL = Uint32Array.from([word("#e8f0ff", 0.97), word("#b4c4e6", 0.97), word("#94a6d0", 0.98), word("#7789b6", 1), word("#5f7099", 1), word("#4c5b82", 1)]);
/** Foam, lip, glint, shoal, middle, deep. */
const WATER = Uint32Array.from([word("#c8f0f0", 0.92), word("#58b4c4", 0.92), word("#3a93aa", 0.95), word("#2c7c92", 0.86), word("#1d5f7c", 0.93), word("#154a68", 0.96)]);
const lits = new Map<string, Uint32Array>();
/** The same steps with somebody's light in them. */
const lit = (col: string) => { let l = lits.get(col); if (!l) lits.set(col, (l = steps([mix("#8c9cc4", col, 0.6), 0.26], [mix("#7484b0", col, 0.5), 0.44], [mix("#5f6f9c", col, 0.4), 0.6], [mix("#50608c", col, 0.32), 0.74]))); return l; };

// ---- Things that stand along the ring, each painted once.
const kept = new Map<string, HTMLCanvasElement>();
const once = (key: string, w: number, h: number, paint: (p: Pix) => void) => { let c = kept.get(key); if (!c) { const p = new Pix(w, h); paint(p); p.outline(DARK, false); c = p.canvas(); kept.set(key, c); } return c; };
/** A pole of the works: the live cable runs from one to the next. */
const pole = () => once("pole", 13, 26, (p) => { p.rect(5, 8, 3, 15, "#5a6076"); p.vline(5, 8, 15, "#8a92ac"); p.rect(3, 22, 7, 2, "#3a4056"); p.rect(4, 5, 5, 4, "#7a4a3a"); p.hline(4, 5, 5, "#b87a58"); p.rect(5, 2, 3, 3, "#c8f4ff"); p.rect(3, 13, 7, 5, "#ffd23a"); p.line(6, 14, 5, 16, "#14111f"); p.line(5, 16, 7, 16, "#14111f"); });
/** A street lamp on its last breath: 0 dead, 1 waiting, 2 bright. */
const lamp = (v: number) => once(`lamp${v}`, 19, 50, (p) => {
  const glass = ["#3a4056", "#ffcf6a", "#fff6d0"][v], in2 = ["#2a3044", "#fff0b0", "#ffffff"][v];
  p.rect(8, 14, 3, 31, "#4a5068"); p.vline(8, 14, 31, "#7a84a4"); p.rect(6, 43, 7, 3, "#3a4056"); p.hline(6, 43, 7, "#6a7490"); p.rect(5, 46, 9, 2, "#2a3044"); p.rect(7, 26, 5, 2, "#6a7490");
  p.poly([[4, 6], [15, 6], [13, 15], [6, 15]], glass); p.rect(8, 8, 3, 5, in2); p.rect(3, 4, 13, 2, "#4a5068"); p.hline(3, 4, 13, "#8a92ac"); p.rect(7, 2, 5, 2, "#3a4056");
});
/** What floats on the high water: a buoy, now and then a barrel, and one rubber duck. */
const floats = (v: number, up: number) => once(`float${v}${up}`, 21, 24, (p) => {
  const y = up;
  if (v === 2) { p.ellipse(10, 15 + y, 6, 3.4, "#ffd23a"); p.ellipse(13, 10 + y, 3, 3, "#ffd23a"); p.hline(6, 13 + y, 6, "#fff0a0"); p.set(14, 9 + y, "#14111f"); p.rect(16, 10 + y, 2, 1, "#ff7a3a"); p.set(5, 12 + y, "#ffd23a"); }
  else if (v === 1) { p.rect(5, 9 + y, 11, 9, "#8a5a3a"); p.hline(5, 9 + y, 11, "#c8905c"); p.hline(5, 12 + y, 11, "#4a3a3a"); p.hline(5, 16 + y, 11, "#4a3a3a"); }
  else { p.ellipse(10, 16 + y, 7, 3.4, "#d83a3a"); p.hline(5, 14 + y, 9, "#ff8a7a"); p.poly([[7, 15 + y], [13, 15 + y], [11, 6 + y], [9, 6 + y]], "#f0ece0"); p.rect(8, 9 + y, 4, 2, "#d83a3a"); p.rect(9, 3 + y, 2, 3, "#ffe08a"); }
  for (let x = 2; x < 19; x += 1) if ((x * 7) % 5 < 3) p.set(x, 19 + ((x * 3) % 2), "#9ae8f0");
});
/** A barrier of the city with its lamp, lit or not. */
const barrier = (lit: boolean) => once(`barrier${lit}`, 31, 25, (p) => {
  p.rect(5, 9, 2, 14, "#8a92ac"); p.rect(24, 9, 2, 14, "#6a7490"); p.rect(3, 22, 6, 1, "#5a6076"); p.rect(22, 22, 6, 1, "#5a6076");
  for (let x = 2; x < 29; x++) for (let y = 10; y < 16; y++) p.set(x, y, ((x + y) >> 2) & 1 ? "#f4f0e4" : "#d83a3a"); p.hline(2, 10, 27, "#ffffff"); for (let x = 5; x < 26; x++) p.set(x, 19, "#8a92ac");
  p.rect(13, 4, 5, 5, lit ? "#ffb02a" : "#7a4a2a"); if (lit) p.rect(14, 5, 3, 3, "#fff4c0"); p.rect(14, 9, 3, 1, "#3a4056");
});
const star = () => once("star", 9, 9, (p) => { p.vline(4, 1, 7, "#ffe25a"); p.hline(1, 4, 7, "#ffe25a"); p.rect(3, 3, 3, 3, "#ffffff"); });
const jag = (i: number, t: number) => { const v = Math.sin(i * 127.1 + Math.floor(t * 12) * 311.7) * 43758.5453; return v - Math.floor(v); };

export class AirArt {
  private buf = surface(1, 1); private ctx = pen(this.buf); private img: ImageData | null = null; private px: Uint32Array | null = null; private far = new Float64Array(1024); private soup = new Uint8Array(16384); private stirred = ""; private tide = new Int32Array(1536); private high = NaN;
  private fresh(w: number, h: number) { if (this.buf.width !== w || this.buf.height !== h || !this.img) { this.buf.width = w; this.buf.height = h; this.img = this.ctx.createImageData(w, h); this.px = new Uint32Array(this.img.data.buffer); } return this.px!; }
  private lay(c: C) { this.ctx.putImageData(this.img!, 0, 0); c.drawImage(this.buf, 0, 0); }

  /** On the ground, under everybody. False: nobody has painted anything, the scorched ground of the fire is still missing. */
  ground(c: C, run: Run, X: At, Y: At, w: number, h: number, t: number): boolean {
    const k = airOf(run), a = run.arena!; if (!k || k === "fire") return false;
    const rr = run.arenaRadius(), cx = X(a.x), cy = Y(a.y), air = a.air!;
    if (k === "flood") {
      this.water(c, cx, cy, rr, w, h, t);
      // Where the tide will stop, long enough before it comes.
      const q = air.t % TIDE; if (air.rise && q > TIDE_MARK && tide(air.t) < 1 && q < TIDE_IN + 2) { const to = a.r - air.rise, on = Math.floor(t * 6) % 2; pixArc(c, cx, cy, to, to, 5, DARK, 0, TAU, [12, 7], t * 12); pixArc(c, cx, cy, to, to, 3, on ? "#d8fbff" : "#4ac8d8", 0, TAU, [12, 7], t * 12); for (let i = 0; i < 16; i++) { const g = (i / 16) * TAU, d = to + 10 + (1 - ((t * 1.3) % 1)) * Math.max(0, rr - to - 18), gx = Math.cos(g), gy = Math.sin(g); c.fillStyle = "#4ac8d8"; for (let n = -3; n <= 3; n++) c.fillRect(Math.round(cx + gx * (d + Math.abs(n) * 1.5) - gy * n * 2), Math.round(cy + gy * (d + Math.abs(n) * 1.5) + gx * n * 2), 2, 2); } }
    } else if (k === "dark") {
      c.globalAlpha = 0.55; pixBand(c, cx, cy, rr + 9, rr + 9, 18, "#05060e"); c.globalAlpha = 1; pixArc(c, cx, cy, rr, rr, 5, "#07080e"); pixArc(c, cx, cy, rr, rr, 3, "#2a3048"); pixArc(c, cx, cy - 1, rr, rr, 1, "#566080", Math.PI, TAU);
      for (const l of air.lamps) { const x = X(l.x), y = Y(l.y), R = LAMP_REACH, on = !l.rest; pixArc(c, x, y, R, R / 1.3, 3, DARK, 0, TAU, [7, 5], t * 6); pixArc(c, x, y, R, R / 1.3, 1, on ? "#ffcf6a" : "#4a5068", 0, TAU, [7, 5], t * 6); }
    } else if (k === "cordon") { c.globalAlpha = 0.5; pixBand(c, cx, cy, rr + 7, rr + 7, 14, "#0c0d18"); c.globalAlpha = 0.85; pixArc(c, cx, cy, rr, rr, 2, "#c8b060", 0, TAU, [16, 6]); c.globalAlpha = 1; }
    else { c.globalAlpha = 0.5; pixBand(c, cx, cy, rr + 7, rr + 7, 14, "#2a3452"); c.globalAlpha = 1; }
    return true;
  }
  /** Everything beyond the line is under water, and it moves. */
  private water(c: C, cx: number, cy: number, rr: number, w: number, h: number, t: number) {
    if (Math.hypot(Math.max(Math.abs(cx), Math.abs(w - cx)), Math.max(Math.abs(cy), Math.abs(h - cy))) < rr - 8) return;
    const n = noise(), ax = Math.floor(t * 9), ay = Math.floor(t * 5), wx = -cx & 127, wy = -cy & 127; if (ringGl()?.water(c, n, WATER, cx, cy, rr, w, h, ax, ay)) return;
    const px = this.fresh(w, h), [FOAM, LIP, GLINT, SHOAL, MID, DEEP] = WATER, inner = (rr - 7) * (rr - 7), S = this.tide; if (this.high !== rr) waterSteps(S, (this.high = rr));
    for (let y = 0, i = 0; y < h; y++) {
      const dy = y - cy, yy = dy * dy, r1 = ((y + wy + ay) & 127) << 7, r2 = ((y * 2 + wy - ax) & 127) << 7;
      for (let x = 0; x < w; x++, i++) {
        const dx = x - cx, dd = dx * dx + yy; if (dd < inner) { px[i] = 0; continue; }
        const m = n[r1 | ((x + wx + ax) & 127)];
        if (dd < S[m]) px[i] = 0; else if (dd < S[m | 256]) px[i] = FOAM; else if (dd < S[m | 512]) px[i] = LIP;
        else { const q = m + n[r2 | ((x + wx - ay) & 127)]; px[i] = q > 247 && q < 265 ? GLINT : dd < S[m | 768] ? SHOAL : dd < S[m | 1024] ? MID : DEEP; }
      }
    }
    this.lay(c);
  }
  /** What stands along the ring, in between the figures. */
  objects(push: Push, c: C, run: Run, X: At, Y: At, t: number, on: (x: number, y: number, m?: number) => boolean) {
    const k = airOf(run); if (!k || k === "fire" || k === "fog") return; const a = run.arena!, rr = run.arenaRadius(), air = a.air!;
    if (k === "dark") {
      const n = Math.max(10, Math.round((TAU * rr) / 86));
      for (let i = 0; i < n; i++) { const g = (i / n) * TAU, x = a.x + Math.cos(g) * rr, y = a.y + Math.sin(g) * rr; if (on(x, y, 30)) push(y, () => c.drawImage(pole(), X(x) - 6, Y(y) - 23)); }
      for (const l of air.lamps) if (on(l.x, l.y, 60)) { const v = l.flash ? 2 : l.rest ? 0 : l.hold ? 2 : Math.sin(t * 23 + l.x) > 0.93 ? 0 : 1; push(l.y, () => c.drawImage(lamp(v), X(l.x) - 9, Y(l.y) - 47)); }
    } else if (k === "flood") {
      const n = Math.max(10, Math.round((TAU * rr) / 104));
      for (let i = 0; i < n; i++) { const g = (i / n) * TAU + Math.sin(t * 0.4 + i) * 0.02, x = a.x + Math.cos(g) * (rr + 9), y = a.y + Math.sin(g) * (rr + 9), v = i === 3 ? 2 : i % 5 === 4 ? 1 : 0; if (on(x, y, 30)) push(y, () => c.drawImage(floats(v, Math.sin(t * 2.2 + i * 1.7) > 0 ? 0 : 1), X(x) - 10, Y(y) - 19)); }
    } else {
      const n = Math.max(12, Math.round((TAU * rr) / 64)), hit = air.fling ? Math.atan2(-air.fling.y, -air.fling.x) : null, P = Array.from({ length: n }, (_, i) => { const g = (i / n) * TAU; return { x: a.x + Math.cos(g) * rr, y: a.y + Math.sin(g) * rr, g }; });
      P.forEach((p, i) => {
        if (!on(p.x, p.y, 80)) return; const q = P[(i + 1) % n], g = p.g + Math.PI / n, off = hit === null ? 9 : Math.abs(Math.atan2(Math.sin(g - hit), Math.cos(g - hit))), pull = off < 0.2 ? 14 * (1 - off / 0.2) : 0;
        push(p.y, () => c.drawImage(barrier((Math.floor(t * 2.4) + i) % 2 === 0), X(p.x) - 15, Y(p.y) - 22));
        // Two tapes that sag between the barriers, striped, and stretch where somebody has just run into them.
        push(Math.max(p.y, q.y) - 1, () => { for (const up of [15, 8]) { const N = 10, at = (s: number) => { const bow = Math.sin(s * Math.PI), sag = bow * (3 + Math.sin(t * 2.6 + i + up) * 1.2); return { x: X(p.x + (q.x - p.x) * s + Math.cos(g) * (pull * bow + bow * 3)), y: Y(p.y + (q.y - p.y) * s + Math.sin(g) * (pull * bow + bow * 3)) - up + sag }; }; for (let s = 0; s < N; s++) { const A = at(s / N), B = at((s + 1) / N); pixPath(c, [{ x: A.x, y: A.y + 1 }, { x: B.x, y: B.y + 1 }], 4, DARK); } for (let s = 0; s < N; s++) pixPath(c, [at(s / N), at((s + 1) / N)], 2, s % 2 ? "#ffd23a" : "#2a2636"); } });
      });
    }
  }
  /** The light of the border. False: the fire still has to bring its own. */
  lights(out: GpuLight[], run: Run, t: number): boolean {
    const k = airOf(run); if (!k || k === "fire") return false; const a = run.arena!, rr = run.arenaRadius(), air = a.air!, ring = (n: number, f: (i: number) => { r: number; color: string; a: number } | null, up = 8) => { for (let i = 0; i < n; i++) { const g = (i / n) * TAU, l = f(i); if (l) out.push({ x: a.x + Math.cos(g) * rr, y: a.y + Math.sin(g) * rr - up, ...l }); } };
    if (k === "fog") ring(18, (i) => ({ r: 80, color: "#8a9cc8", a: 0.34 + Math.sin(t * 0.9 + i) * 0.06 }));
    else if (k === "flood") ring(22, (i) => ({ r: 62, color: i % 4 ? "#3ab0c8" : "#ffb08a", a: 0.5 + Math.sin(t * 2.2 + i * 1.7) * 0.12 }));
    else if (k === "cordon") { ring(26, () => ({ r: 50, color: "#ffe2a0", a: 0.75 })); const n = Math.floor(t * 3) % 2; ring(6, (i) => ({ r: 170, color: (i + n) % 2 ? "#ff4a4a" : "#4a7aff", a: 0.85 }), 20); }
    else {
      ring(24, (i) => ({ r: 54, color: "#5ac8ff", a: 0.35 + jag(i, t) * 0.5 }));
      for (const l of air.lamps) out.push(l.flash ? { x: l.x, y: l.y - 30, r: LAMP_FLASH * 1.7, color: "#fff4d0", a: 1.4 * (l.flash / 0.6) } : l.rest ? { x: l.x, y: l.y - 34, r: 20, color: "#a86a3a", a: 0.3 } : { x: l.x, y: l.y - 26, r: 96 + (l.hold / LAMP_HOLD) * 60, color: "#ffd890", a: (0.85 + (l.hold / LAMP_HOLD) * 0.5) * (Math.sin(t * 23 + l.x) > 0.93 ? 0.45 : 1) });
      out.push({ x: run.px, y: run.py - 14, r: 104, color: "#c8d4ff", a: 0.55, own: true }); // one always sees where one stands
    }
    return true;
  }
  /** The fog itself, above the light and under the marks: near is clear, further off it stands in steps, and a keeper who
   *  winds up lights it from inside in his own colour. */
  veil(c: C, run: Run, X: At, Y: At, w: number, h: number, t: number, wind: (e: Enemy) => number) {
    if (airOf(run) !== "fog") return; const a = run.arena!, rr = run.arenaRadius(), cx = X(a.x), cy = Y(a.y), n = noise(), R0 = 116 + fogClear(a.air!.t) * 210, x0 = X(run.px), y0 = Y(run.py) - 12;
    const who = [run.boss, run.second].filter((e): e is Enemy => !!e && !e.dead).map((e) => { const k = e.tell ? 0.35 + 0.65 * wind(e) : 0; return { x: X(e.x), y: Y(e.y) - 34, R: 58 + k * 74, k, tone: k ? lit(BOSSES[e.kind]?.color ?? "#8cf05a") : IN }; });
    const ax = Math.floor(t * 7), ay = Math.floor(t * 3), wx = -cx & 127, wy = -cy & 127, rim = Math.max(0, rr - 22), rim2 = rim * rim, near = Math.max(0, R0 - 76), near2 = near * near;
    if (ringGl()?.fog(c, n, WALL, IN, who, cx, cy, rr, x0, y0, R0, w, h, ax, ay)) return; const px = this.fresh(w, h);
    // Two sheets of noise drift through each other: mixed once a drift, seven times a second, and only read below.
    const M = this.soup; if (this.stirred !== `${ax}:${ay}`) { this.stirred = `${ax}:${ay}`; for (let q = 0; q < 128; q++) for (let p = 0; p < 128; p++) M[(q << 7) | p] = (n[(((q + ay) & 127) << 7) | ((p + ax) & 127)] + n[(((q - ay * 2) & 127) << 7) | ((p - ax * 2) & 127)]) >> 1; }
    // How far off a step of the fog begins, squared, for every shade of the noise: the picture itself needs no root then.
    const far = this.far; for (let m = 0; m < 256; m++) for (let k = 0; k < 4; k++) { const T = R0 + 27 * (k - (m - 128) / 46); far[m * 4 + k] = T < 0 ? -1 : T * T; }
    const row = (y: number, from: number, to: number, b: (typeof who)[0] | null) => {
      const dy = y - cy, yy = dy * dy, py = (y - y0) * 1.2, pp = py * py, r1 = ((y + wy) & 127) << 7, r3 = ((y + 41 + wy + ay * 2) & 127) << 7;
      for (let x = from, i = y * w + from; x < to; x++, i++) {
        const dx = x - cx, dd = dx * dx + yy, qx = x - x0, dq = qx * qx + pp;
        if (dd <= rim2 && dq < near2) { px[i] = 0; continue; }
        const m = M[r1 | ((x + wx) & 127)];
        if (dd > rim2) {
          const d = Math.sqrt(dd) - rr + (m - 118) / 7;
          // The bank: heads of cloud with a light top, darker the deeper one looks in.
          if (d > 0) { const v = n[r3 | ((x + 57 + wx - ax) & 127)], q = d < 3 ? 0 : 1 + (((d > 90 ? 90 : d) / 34 + (290 - m - v) / (52 + (d > 120 ? 120 : d) * 0.6)) | 0); px[i] = WALL[q < 1 && d >= 3 ? 1 : q > 5 ? 5 : q]; continue; }
        }
        if (!b) { const f = m << 2; px[i] = dq <= far[f] ? 0 : dq <= far[f | 1] ? IN[1] : dq <= far[f | 2] ? IN[2] : dq <= far[f | 3] ? IN[3] : IN[4]; continue; }
        let s = (Math.sqrt(dq) - R0) / 27 + (m - 128) / 46, tone: Uint32Array = IN;
        for (const o of who) { const bx = x - o.x, by = y - o.y, q = bx * bx + by * by; if (q < o.R * o.R) { const u = 1 - Math.sqrt(q) / o.R; s -= u * (2.2 + o.k * 2.4); if (o.k > 0 && u + (m - 128) / 500 > 0.1) tone = o.tone; } }
        px[i] = tone[s <= 0 ? 0 : s >= 4 ? 4 : Math.ceil(s)];
      }
    };
    for (let y = 0; y < h; y++) row(y, 0, w, null);
    // Round a keeper once more, with his light in it.
    for (const b of who) for (let y = Math.max(0, Math.ceil(b.y - b.R)), to = Math.min(h, b.y + b.R); y < to; y++) { const half = Math.sqrt(Math.max(0, b.R * b.R - (y - b.y) ** 2)); row(y, Math.max(0, Math.floor(b.x - half)), Math.min(w, Math.ceil(b.x + half) + 1), b); }
    this.lay(c);
  }
  /** The line itself, above the light. False: it is the fire. */
  front(c: C, run: Run, X: At, Y: At, w: number, h: number, t: number): boolean {
    const k = airOf(run); if (!k || k === "fire") return false; const a = run.arena!, rr = run.arenaRadius(), cx = X(a.x), cy = Y(a.y), air = a.air!;
    if (k === "flood") { pixArc(c, cx, cy, rr + 3, rr + 3, 3, "#0a2c3c"); pixArc(c, cx, cy, rr + 2, rr + 2, 2, "#8ae4ec"); for (let i = 0; i < 3; i++) { const d = ((t * 5 + i * 12) % 36); c.globalAlpha = 0.75 * (d / 36); pixArc(c, cx, cy, rr + 40 - d, rr + 40 - d, 1, "#b8f4f8", i, TAU + i, [22 - i * 4, 26 + i * 7], i * 31); } c.globalAlpha = 1; }
    else if (k === "fog") { pixArc(c, cx, cy, rr, rr, 1, "#f0f6ff", 0, TAU, [9, 13], t * 9); const g = air.gone; if (g && run.time - g.at < 0.7) for (const [x, y, d] of [[g.x, g.y, 1], [g.tx, g.ty, -1]]) { const q = (run.time - g.at) / 0.7, R = d > 0 ? 8 + q * 30 : 38 - q * 30; c.globalAlpha = 1 - q; pixArc(c, X(x), Y(y), R, R * 0.6, 3, DARK); pixArc(c, X(x), Y(y), R, R * 0.6, 2, "#eaf2ff"); c.globalAlpha = 1; } }
    else if (k === "cordon") pixArc(c, cx, cy, rr, rr, 1, "#ffe08a", 0, TAU, [10, 10], t * 5);
    else {
      pixArc(c, cx, cy, rr, rr, 3, "#0a1c34", 0, TAU, [30, 9], -t * 70); pixArc(c, cx, cy, rr, rr, 1, "#7ae0ff", 0, TAU, [26, 13], -t * 70);
      // Now and then it jumps from pole to pole.
      const n = Math.max(10, Math.round((TAU * rr) / 86)); for (let i = 0; i < n; i++) if (jag(i, t * 0.5) > 0.6) { const A = (i / n) * TAU, B = ((i + 1) / n) * TAU, way = Array.from({ length: 8 }, (_, s) => { const g = A + (B - A) * (s / 7), o = s % 7 ? (jag(i * 9 + s, t) - 0.5) * 16 : 0; return { x: cx + Math.cos(g) * (rr + o), y: cy + Math.sin(g) * (rr + o) - 19 + (s % 7 ? o * 0.5 : 0) }; }); if (way[0].x < -60 && way[7].x < -60 || way[0].x > w + 60 && way[7].x > w + 60 || way[0].y < -60 || way[0].y > h + 60) continue; pixPath(c, way, 3, "#1a5a9a"); pixPath(c, way, 1, "#e8fbff"); }
      for (const l of air.lamps) { const x = X(l.x), y = Y(l.y), R = LAMP_REACH; if (l.rest) { const u = 1 - l.rest / LAMP_REST; pixArc(c, x, y, R, R / 1.3, 1, "#8a7a5a", -Math.PI / 2, -Math.PI / 2 + TAU * u); } else if (l.hold) { const u = Math.min(1, l.hold / LAMP_HOLD); pixArc(c, x, y, R, R / 1.3, 5, DARK, -Math.PI / 2, -Math.PI / 2 + TAU * u); pixArc(c, x, y, R, R / 1.3, 3, "#fff0b0", -Math.PI / 2, -Math.PI / 2 + TAU * u); } else { const y1 = y - 56 + Math.round(Math.sin(t * 4) * 2); c.fillStyle = DARK; c.fillRect(x - 4, y1 - 1, 9, 4); c.fillRect(x - 2, y1 + 3, 5, 3); c.fillStyle = "#ffcf6a"; c.fillRect(x - 3, y1, 7, 2); c.fillRect(x - 1, y1 + 2, 3, 2); c.fillRect(x, y1 + 4, 1, 1); } }
    }
    for (const e of [run.boss, run.second]) if (e && !e.dead && (e.boss?.stars ?? 0) > run.time) for (let i = 0; i < 4; i++) { const g = t * 4 + (i / 4) * TAU, x = X(e.x) + Math.round(Math.cos(g) * 26), y = Y(e.y) - e.r * 2 - 58 + Math.round(Math.sin(g) * 8); c.drawImage(star(), x - 4, y - 4); }
    return true;
  }
}
