// The map of the night on a page of its own (ui/nightmap): the whole city in the hand of the world map, as far as one has
// seen it, with its quarters and streets by name and every sign that leads to something. Pixels only; no rule reads it.
import { fbm } from "./noise";
import { ctxText } from "./font";
import { deedSign } from "./deedart";
import { obSprite, type ObKind } from "./objart";
import { missionTargets } from "./missionart";
import { MapPaint, bigText } from "./worldmap";
import { BOONS, DEEDS, type BoonId } from "../data/deeds";
import { MARK_COLOR, MARK_NAME } from "../game/landmarks";
import { SECTIONS, type Run } from "../game/run";
import type { Objective } from "../game/types";
import { DISTRICT_NAMES, MAP_H, MAP_W, T, TILE, type CityMap } from "../world/map";

/** One sign on the map: what it is, what one does there and what comes of it. */
export type Sign = { x: number; y: number; name: string; line: string; color: string; pays: BoonId[]; art: HTMLCanvasElement | "van" | "dot"; deed?: Objective; big?: boolean; mark?: boolean };
const LO = 8, HI = 248, SPAN = HI - LO; // the tiles worth showing: the rest is the dark around the city
const MARK_LINE: Record<string, string> = { gong: "Dash into it. Its sound knocks everybody around you over.", deck: "Step on the lit tile, then the next. Eight in a row.", oak: "Stand under it for a moment and the crows fight for you.", sluice: "Stand at the wheel until it turns. The canal does the rest.", crane: "Stand at the lever. It drops a container on the thickest crowd." };
const OB: Record<ObKind, [name: string, line: string, color: string]> = {
  hideout: ["Gang hideout", "Two towers drop shrine keys, the stash drops a chest.", "#ff7a3a"], radio: ["Pirate radio", "Smash the mast and the whole street calms down.", "#ff4fd8"],
  mortar: ["Mortar", "Break the tube and the shells stop.", "#c8b070"], mark: ["", "", ""] };

const cat = (() => { let c: HTMLCanvasElement | null = null; return () => { if (c) return c; c = document.createElement("canvas"); c.width = c.height = 11; const g = c.getContext("2d")!, rows = ["..o.....o..", ".owo...owo.", ".owwooowwo.", "owwwwwwwwwo", "owkwwwwwkwo", "owkwwwwwkwo", "owwwrrrwwwo", ".owwwrwwwo.", ".orrrrrrro.", "..owwgwwo..", "...ooooo..."], col: Record<string, string> = { o: "#1a1430", w: "#fff4e0", k: "#2a2030", r: "#ff5a5a", g: "#ffd25c" }; rows.forEach((r, y) => { for (let x = 0; x < 11; x++) if (col[r[x]]) { g.fillStyle = col[r[x]]; g.fillRect(x, y, 1, 1); } }); return c; }; })();

/** The Lucky Cat as a picture for the page. */
export const catPic = () => cat().toDataURL();

/** Everything one could go to, as far as it is known. The night's work is known from the start, like in the list. */
export function signsOf(run: Run): Sign[] {
  const out: Sign[] = [], seen = (o: { x: number; y: number }) => run.isRevealed(o.x, o.y);
  for (const q of missionTargets(run.missions)) out.push({ x: q.x, y: q.y, name: "Somebody by the road", line: "A small favour, paid at once.", color: q.color, pays: [], art: "dot", big: q.big });
  for (const m of run.marks.list) if (seen(m) || m.woken) out.push({ x: m.x, y: m.y, name: MARK_NAME[m.kind], line: m.rest > 0 ? "It is resting." : MARK_LINE[m.kind], color: MARK_COLOR[m.kind], pays: [], art: obSprite("mark", "near", MARK_COLOR[m.kind]), mark: true });
  for (const o of run.objectives) {
    if (o.deed) { if (!o.done) out.push({ x: o.x, y: o.y, name: DEEDS[o.deed.id].name, line: `${DEEDS[o.deed.id].task}.`, color: BOONS[o.deed.pays[0]].color, pays: o.deed.pays, art: deedSign(o.deed.id, seen(o) || o.deed.met ? "near" : "far"), deed: o }); continue; }
    if (!seen(o)) continue; if (o.kind === "shrine") { out.push({ x: o.x, y: o.y, name: "Lucky Cat", line: o.used ? "It has had its key." : "One key, and you pick one of three blessings.", color: o.used ? "#8a86a4" : "#ffd25c", pays: [], art: cat() }); continue; }
    if (o.done) continue; const q = OB[o.kind as ObKind]; if (q) out.push({ x: o.x, y: o.y, name: q[0], line: q[1], color: q[2], pays: [], art: obSprite(o.kind as ObKind, "near") });
  }
  const w = run.pals.wagon; if (w && !w.open) out.push({ x: w.x, y: w.y, name: "The animal van", line: "Somebody in there would like to come along.", color: "#ffcf4a", pays: [], art: "van" });
  if (run.exfil) out.push({ x: run.exfil.x, y: run.exfil.y, name: "Your van", line: "It takes you and everything you found home.", color: "#5af0a0", pays: [], art: "van", big: true });
  for (const e of run.enemies) if (e.def.boss && !e.dead) out.push({ x: e.x, y: e.y, name: e.def.name, line: "The work waits until this is settled.", color: "#ff3a3a", pays: [], art: "dot", big: true });
  return out;
}
/** Where the quarters lie. A city from before the plans has five, always in the same places. */
function quartersOf(map: CityMap) {
  if (map.plan) return map.plan.quarters; const sum = new Map<number, [number, number, number]>();
  for (let y = LO; y < HI; y += 4) for (let x = LO; x < HI; x += 4) { const d = map.district[y * MAP_W + x], s = sum.get(d) ?? [0, 0, 0]; s[0] += x; s[1] += y; s[2]++; sum.set(d, s); }
  return [...sum].map(([d, [x, y, n]]) => ({ d, x: x / n, y: y / n, n: n * 16 }));
}
// The world map paints every paved thing alike. In a city it is the streets one steers by, so each kind of ground has its own colour here.
const hex = (s: string) => (0xff000000 | (parseInt(s.slice(5, 7), 16) << 16) | (parseInt(s.slice(3, 5), 16) << 8) | parseInt(s.slice(1, 3), 16)) >>> 0, tones = (...l: string[]) => l.map(hex);
const PAVED = tones("#4c4670", "#5b5582", "#6b6594", "#7f79a8", "#5e587e", "#6e688e", "#807aa0", "#9690b4"), step = (v: number) => { let b = 0, d = 1e9; for (let i = 0; i < 8; i++) for (const m of [1, 0.88]) { const q = PAVED[i], e = Math.abs((q & 255) * m - (v & 255)) + Math.abs(((q >> 8) & 255) * m - ((v >> 8) & 255)) + Math.abs(((q >> 16) & 255) * m - ((v >> 16) & 255)); if (e < d) { d = e; b = i & 3; } } return d < 4 ? b : -1; };
const GROUND: Record<number, number[]> = { [T.Road]: tones("#242644", "#282b4a", "#2d3052", "#343860"), [T.Alley]: tones("#34304e", "#3a3558", "#423c62", "#4b456e"), [T.Sidewalk]: tones("#6c6892", "#76729c", "#807ca8", "#8e8ab6"), [T.Plaza]: tones("#8c6c74", "#9a7a7c", "#a88886", "#b89a92"), [T.Parking]: tones("#3e4468", "#444a70", "#4c527a", "#565e88"), [T.Quay]: tones("#6a7a9a", "#7686a6", "#8494b2", "#96a6c2"), [T.Yard]: tones("#565670", "#60607a", "#6a6a86", "#787894"), [T.Gravel]: tones("#544a58", "#5e5362", "#695d6c", "#766a78"), [T.Rail]: tones("#4a3e4c", "#544656", "#8a7a86", "#9a8a92") };
const VAN = ["..ggggggg..", ".gGGGGGGgg.", ".gGGGGGGgbg", "ggGGGGGGgbg", "gGGGGGGGggg", "gGGGGGGGGGg", "gkkGGGGGkkg", ".kk.....kk."];

export class NightMap {
  readonly k: 2 | 4; private paint: MapPaint; private town: HTMLCanvasElement | null = null; private job: Generator<void, void, void>; private sheet: HTMLCanvasElement | null = null; private seen = "";
  /** The canvas in its own pixels: `z` screen pixels each. */
  W = 0; H = 0; z = 1; private ox = 0; private oy = 0; signs: Sign[] = [];
  constructor(readonly run: Run, wide: number, high: number, dpr: number) {
    // As large as the window allows, in whole pixels. On a small screen it does not fit as a whole and can be pushed about.
    const z0 = dpr >= 1.5 ? 2 : 1; let k = 2; this.z = z0; for (const z of [z0, z0 + 1]) for (const n of [2, 3, 4]) if (SPAN * n * z <= Math.min(high, wide) && n * z > k * this.z) { k = n; this.z = z; }
    this.k = k as 2 | 4; this.paint = new MapPaint(run.map, this.k); this.job = this.lay(); this.W = Math.min(SPAN * k, Math.floor(wide / this.z)); this.H = Math.min(SPAN * k, Math.floor(high / this.z)); this.look(run.px, run.py);
  }
  /** A slice of the drawing at a time; true once there is nothing left to do. */
  warm(ms: number): boolean { if (this.town) return true; if (!this.paint.canvas) return this.paint.warm(ms) && ms > 1000 && this.warm(ms); const t = performance.now(); while (performance.now() - t < ms) if (this.job.next().done) return true; return false; }
  private fray!: Float32Array; private sky!: Float32Array;
  /** The whole city at night, and the noise of the clouds: neither changes while the night lasts. */
  private *lay(): Generator<void, void, void> {
    const k = this.k, S = SPAN * k, cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d", { willReadFrequently: true })!, { tiles, plan } = this.run.map; c.imageSmoothingEnabled = false; c.drawImage(this.paint.canvas!, -LO * k, -LO * k); yield;
    // The lines on the roads: 1 a crossing, 2 a dash.
    const p = plan?.paint, line = new Uint8Array(S * S), set = (x: number, y: number, v: number) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < S && y < S) line[y * S + x] = v; };
    if (p) for (let i = 0; i < p.length; i += 5) { const x = (p[i] / TILE - LO) * k, y = (p[i + 1] / TILE - LO) * k, a = p[i + 2] / 1000, ux = Math.cos(a), uy = Math.sin(a); if (p[i + 3] === 1) { const h = (p[i + 4] / TILE) * k * 0.5; for (let q = -h + 1; q <= h - 1; q += 2) set(x - uy * q, y + ux * q, 1); } else for (let q = 0; q < k - 1; q++) set(x + ux * q, y + uy * q, 2); } yield;
    // Ground in its own colour, the lines on it, and the night over all of it: a strip at a time.
    const band = 12, known = new Map<number, number>(); for (let y0 = 0; y0 < S; y0 += band) {
      const img = c.getImageData(0, y0, S, band), px = new Uint32Array(img.data.buffer);
      for (let y = 0; y < band; y++) for (let x = 0; x < S; x++) { const i = y * S + x, t = tiles[(LO + Math.floor((y0 + y) / k)) * MAP_W + LO + Math.floor(x / k)], g = GROUND[t]; let v = px[i]; if (g) { let s = known.get(v); if (s === undefined) known.set(v, (s = step(v))); if (s >= 0) { const l = t === T.Road ? line[(y0 + y) * S + x] : 0; v = l === 1 ? 0xff74645e : l ? 0xff7a6e6a : g[s]; } } px[i] = (0xff000000 | (((v >>> 16) & 255) * 0.925 << 16) | (((v >>> 8) & 255) * 0.737 << 8) | ((v & 255) * 0.769)) >>> 0; }
      c.putImageData(img, 0, y0); yield;
    }
    this.fray = new Float32Array(S * S); this.sky = new Float32Array(S * S); for (let y = 0; y < S; y++) { for (let x = 0; x < S; x++) { const tx = LO + (x + 0.5) / k, ty = LO + (y + 0.5) / k; this.fray[y * S + x] = fbm(tx * 7, ty * 7, 641) * 7; this.sky[y * S + x] = fbm(tx * 9 + 300, ty * 13, 642) * 4.6 - 0.5; } if (!(y & 3)) yield; }
    this.town = cv;
  }
  fits(wide: number, high: number, dpr: number) { const q = Math.min(SPAN * this.k, Math.floor(wide / this.z)), h = Math.min(SPAN * this.k, Math.floor(high / this.z)); return q === this.W && h === this.H && (dpr >= 1.5 ? this.z >= 2 : true); }
  look(x: number, y: number) { this.push(0, 0, (x / TILE - LO) * this.k - this.W / 2, (y / TILE - LO) * this.k - this.H / 2); }
  push(dx: number, dy: number, ox = this.ox, oy = this.oy) { const f = (v: number, n: number) => Math.round(Math.max(0, Math.min(SPAN * this.k - n, v))); this.ox = f(ox - dx, this.W); this.oy = f(oy - dy, this.H); }
  /** Where something of the world lies on the canvas. */
  at(x: number, y: number): [number, number] { return [Math.round((x / TILE - LO) * this.k - this.ox), Math.round((y / TILE - LO) * this.k - this.oy)]; }
  /** The sign under the hand. */
  pick(x: number, y: number, reach = 13): number { let b = -1, d = reach; this.signs.forEach((s, i) => { const [X, Y] = this.at(s.x, s.y), q = Math.hypot(X - x, Y - y) - (s.deed ? 2 : 0); if (q < d) { d = q; b = i; } }); return b; }

  /** City, night, fog and names. Made again only when more of the city has been seen. */
  private base(): HTMLCanvasElement {
    const run = this.run, key = run.revealed.join(""); if (this.sheet && key === this.seen) return this.sheet; this.seen = key; while (!this.warm(9000));
    const k = this.k, S = SPAN * k, cv = this.sheet ?? document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d", { willReadFrequently: true })!; c.imageSmoothingEnabled = false;
    c.drawImage(this.town!, 0, 0);
    // What nobody has seen yet lies under cloud: the sections of the small map, their edges frayed by noise.
    const img = c.getImageData(0, 0, S, S), px = new Uint32Array(img.data.buffer), sec = MAP_W / SECTIONS, open = (x: number, y: number) => x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? 0 : run.revealed[Math.floor(y / sec) * SECTIONS + Math.floor(x / sec)];
    const near = (tx: number, ty: number) => { let d = 9; const sx = Math.floor(tx / sec), sy = Math.floor(ty / sec); if (open(tx, ty)) return 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (open((sx + i + 0.5) * sec, (sy + j + 0.5) * sec)) { const x0 = (sx + i) * sec, y0 = (sy + j) * sec, dx = Math.max(x0 - tx, 0, tx - x0 - sec), dy = Math.max(y0 - ty, 0, ty - y0 - sec); d = Math.min(d, Math.hypot(dx, dy)); } return d; };
    const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], sky = [0xff2c1712, 0xff381e18, 0xff46261f, 0xff553028];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const tx = LO + (x + 0.5) / k, ty = LO + (y + 0.5) / k, d = near(tx, ty) - this.fray[y * S + x]; if (d <= 0) continue; const b = (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
      if (d < 1.6 && d / 1.6 < b) { if (d < 0.5) continue; const v = px[y * S + x]; px[y * S + x] = (0xff000000 | (((v >>> 16) & 255) * 0.5 << 16) | (((v >>> 8) & 255) * 0.4 << 8) | ((v & 255) * 0.4)) >>> 0; continue; }
      px[y * S + x] = sky[Math.max(0, Math.min(3, Math.floor(this.sky[y * S + x] + b)))]; if (d < 2.2) px[y * S + x] = 0xff8a5a4e;
    }
    c.putImageData(img, 0, 0);
    // Names, the quarters first, then what one steers by; a street that would run into another name goes without.
    const put: number[][] = [], free = (x: number, y: number, w: number, h: number, g = 4) => x > 4 && y > 4 && x + w < S - 4 && y + h < S - 4 && !put.some((q) => x < q[0] + q[2] + g + 2 && x + w + g + 2 > q[0] && y < q[1] + q[3] + g && y + h + g > q[1]);
    for (const s of this.signs = signsOf(run)) { const X = (s.x / TILE - LO) * k, Y = (s.y / TILE - LO) * k; put.push([X - 13, Y - 13, 26, 26]); } put.push([(run.px / TILE - LO) * k - 14, (run.py / TILE - LO) * k - 14, 28, 44]);
    const done = new Map<number, number>(); for (const q of quartersOf(run.map).slice().sort((a, b) => b.n - a.n)) {
      if (q.n < 500 || (done.get(q.d) ?? 0) > 1) continue; const t = bigText(DISTRICT_NAMES[q.d], 2, ["#ffb07a", "#d89aff", "#9ae0a0", "#8ae0e8", "#ffd08a"][q.d]), X0 = (q.x - LO) * k - t.width / 2, Y0 = (q.y - LO) * k - t.height / 2;
      for (let n = 0; n < 40; n++) { const a = n * 2.4, r = n * 3.2, x = Math.round(X0 + Math.cos(a) * r), y = Math.round(Y0 + Math.sin(a) * r * 0.7), mx = LO + (x + t.width / 2) / k, my = LO + (y + t.height / 2) / k; if (!open(mx, my) || !free(x, y, t.width, t.height)) continue; c.drawImage(t, x, y); put.push([x, y, t.width, t.height]); done.set(q.d, (done.get(q.d) ?? 0) + 1); break; }
    }
    const word = (s: string, x: number, y: number, col: string, big: number) => { const t = s.toUpperCase(); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) ctxText(c, t, x + i * big, y + j * big, "#16102a", big); ctxText(c, t, x, y, col, big); }, big = k > 2 ? 2 : 1;
    for (const s of this.signs) if (s.mark) { const w = s.name.length * 4 * big, h = 5 * big, X = (s.x / TILE - LO) * k, Y = (s.y / TILE - LO) * k; for (const [x, y] of [[X - w / 2, Y + 18], [X - w / 2, Y - 18 - h], [X + 20, Y - h / 2], [X - 20 - w, Y - h / 2]]) { if (!free(Math.round(x), Math.round(y), w, h)) continue; word(s.name, Math.round(x), Math.round(y), s.color, big); put.push([x, y, w, h]); break; } }
    for (const s of (run.map.plan?.streets ?? []).slice().sort((a, b) => b.len - a.len)) {
      const w = s.name.length * 4 * big, h = 5 * big; if (s.len * k < w * 1.2) continue; for (const f of [0, 0.2, -0.2, 0.34, -0.34]) { const mx = s.x + Math.cos(s.a) * s.len * f, my = s.y + Math.sin(s.a) * s.len * f, x = Math.round((mx - LO) * k - w / 2), y = Math.round((my - LO) * k - h / 2); if (!open(mx, my) || !free(x, y, w, h, 7 * k)) continue; word(s.name, x, y, "#cfc8ee", big); put.push([x, y, w, h]); break; }
    }
    return (this.sheet = cv);
  }

  draw(c: CanvasRenderingContext2D, t: number, hot: number) {
    const run = this.run, base = this.base(); this.signs = signsOf(run); c.imageSmoothingEnabled = false; c.drawImage(base, -this.ox, -this.oy);
    const dot = (x: number, y: number, r: number, col: string) => { c.fillStyle = "#120e1c"; c.fillRect(x - r - 1, y - r, r * 2 + 3, r * 2 + 1); c.fillRect(x - r, y - r - 1, r * 2 + 1, r * 2 + 3); c.fillStyle = col; c.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1); c.fillRect(x - r + 1, y - r, r * 2 - 1, r * 2 + 1); };
    const box = (x: number, y: number, r: number, col: string) => { c.fillStyle = "#120e1c"; for (const d of [r + 1, r - 1]) { c.fillRect(x - d, y - d, d * 2 + 1, 1); c.fillRect(x - d, y + d, d * 2 + 1, 1); c.fillRect(x - d, y - d, 1, d * 2 + 1); c.fillRect(x + d, y - d, 1, d * 2 + 1); } c.fillStyle = col; const n = 6; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.fillRect(i < 0 ? x - r : x + r - n, y + j * r, n, 1); c.fillRect(x + i * r, j < 0 ? y - r : y + r - n, 1, n); } };
    this.signs.forEach((s, i) => {
      const [x, y] = this.at(s.x, s.y); if (x < -20 || y < -20 || x > this.W + 20 || y > this.H + 20) return;
      if (s.art === "dot") dot(x, y, s.big ? 4 : 3, s.color);
      else if (s.art === "van") { c.fillStyle = "#120e1c"; c.fillRect(x - 12, y - 9, 26, 20); VAN.forEach((r, j) => { for (let n = 0; n < 11; n++) { const q = r[n]; if (q === ".") continue; c.fillStyle = q === "k" ? "#0a0814" : q === "b" ? "#fff4c0" : q === "G" ? s.color : "#2a6a50"; c.fillRect(x - 10 + n * 2, y - 7 + j * 2, 2, 2); } }); }
      else { const w = s.art.width * 2, h = s.art.height * 2; c.drawImage(s.art, x - (w >> 1), y - (h >> 1), w, h); }
      if (i === hot || s.big && Math.floor(t * 2) & 1) box(x, y, 15, i === hot ? "#ffffff" : s.color);
    });
    // Oneself, on top of everything.
    const [x, y] = this.at(run.px, run.py), a = run.moving ? Math.atan2(run.aimY, run.aimX) : run.face > 0 ? 0 : Math.PI, up = Math.floor(t * 2.4) & 1; dot(x, y, 5, "#ffffff"); dot(x, y, 2, "#ff5a7a");
    const tx = Math.round(x + Math.cos(a) * 9), ty = Math.round(y + Math.sin(a) * 9); dot(tx, ty, 1, "#ffffff"); if (up) box(x, y, 12, "#ffffff"); for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) ctxText(c, "YOU", x - 11 + i, y + 17 + j, "#16102a", 2); ctxText(c, "YOU", x - 11, y + 17, "#ffffff", 2);
  }
}
