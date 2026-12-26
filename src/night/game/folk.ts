// The people of the open world at work: they walk their rounds along the paths, wait for each other, talk, notice who
// comes by and remember it. Who they are and what they say stands in data/folk.ts; how they look in gfx/folkart.ts.
// Everything is found on the map itself (props, spots, paths, shores), so it stays right when the map changes.
// Cosmetic only: nothing here touches a run.
import { isHome } from "../data/bell";
import { pixOval } from "../gfx/pixline";
import type { Renderer } from "../gfx/renderer";
import type { GpuLight } from "../gfx/gpu";
import type { Hub, HubSystem } from "./hub";
import type { Profile } from "./loot";
import type { Collision } from "../world/collision";
import { MAP_H, MAP_W, T, TILE, idx, isSolidTile, type Prop } from "../world/map";
import { REGIONS, emptyWorld, regionAt, type RegionId, type WorldSave } from "../world/places";
import { FOLK, HINTS, NINTH, NINTH_NOTE, SCENES, TALE, TALE_REGIONS, type FolkDef, type FolkId, type Hold, type Line, type Step } from "../data/folk";
import { FOLK_FOOT, FOLK_X, HEAD, MOVES, cartSprite, folkFrame, hasFrame, markSprite, mayPaintFolk, restful, walkFps, type Move } from "../gfx/folkart";
import { windOn } from "../gfx/walker";
import { deckFrame } from "../gfx/skateart";
import { ENEMIES } from "../data/content";
import { PALS, type PalId } from "../data/pals";
import { bubble, tagText } from "../gfx/speech";
import { topOf } from "../gfx/spotart";
import type { View } from "../gfx/avatar";

/** What the app lends the people: the save, how to keep it, and where a finished story is announced. */
export type FolkLink = { profile(): Profile; save(): void; tale(title: string, text: string, all: boolean): void; board?(): boolean; /** Stories come first (game/quests): true when it was about one. */ quest?(p: Person): boolean };
export const OUTER: RegionId[] = ["frost", "springs", "graves", "woods", "heights", "meadow", "beach", "marsh"];
type Goal = { x: number; y: number; ax: number; ay: number; seat: number; who?: Person }; // ax, ay: what it is about; seat: height of a bench, 0 for none
type Say = { text: string; t: number; life: number };
type Trick = { s: "ready" | "roll" | "air" | "slide" | "fall" | "sit" | "back" | "cheer"; t: number; x: number; z: number; ok: boolean };

export class Person {
  x = 0; y = 0; i = 0; left = 0; t = Math.random() * 9; face: 1 | -1 = 1; view: View = "front";
  mode: "act" | "plan" | "walk" = "act"; goal: Goal | null = null; path: number[] = []; pi = 0; wx = 0; wy = 0; tries = 0;
  say: Say | null = null; mark: { k: "!" | "?" | "heart" | "note" | "zz"; t: number } | null = null;
  next = new Map<number, number>(); wait = 0; alone = 0; hop = 0; hopX = 0; hopY = 0; hopCd = 0; wave = 0; greeted = false; passed = new Set<number>(); page = -1; hush = 0; acc = Math.random() * 0.5; said = 0n; last = -1;
  trick: Trick | null = null; mark2: number[] = []; seen = 0; img: HTMLCanvasElement | null = null; busy = 0;
  constructor(readonly d: FolkDef) {}
  get step(): Step { return this.d.round[this.i]; }
  get moving() { return this.mode === "walk" && this.busy <= 0; }
  readonly barkCd = 99; // they find their own words when a board comes (see notice)
}
const NEAR_X = 470, NEAR_Y = 400; // who counts as near enough to be worth every frame
const SEAT: Record<string, number> = { bench: 9, w_logseat: 7, w_log: 7, w_stump: 8, w_bleacher: 9, w_cafe: 9 };
const N = MAP_W * MAP_H;

export class Folk implements HubSystem {
  readonly people = FOLK.map((d) => new Person(d));
  private by = new Map<FolkId, Person>(this.people.map((p) => [p.d.id, p]));
  link: FolkLink | null = null;
  /** The one who can be talked to right now. */
  near: Person | null = null;
  private t = 0; private started = false; private view = { w: 640, h: 400 };
  private open = new Uint8Array(N); private cost = new Float32Array(N); private comp = new Uint8Array(N);
  private props = new Map<string, Prop[]>(); private bends = new Map<RegionId, { x: number; y: number }[]>();
  private search: Search; private queue: Person[] = [];
  private scene: { i: number; k: number; t: number; at: Person[] } | null = null; private sceneCd = 3; private sceneSaid = new Set<number>();
  private px = 0; private py = 0; private rode = -99; private still = 0; private walked = 0; private dirty = false; private empty = emptyWorld();
  constructor(private hub: Hub, private col: Collision) {
    this.search = new Search(this.open, this.cost);
    for (const p of this.people) p.page = -2;
  }

  // ---------------------------------------------------------------- the save and what follows from it
  private get prof(): Profile | null { return this.link?.profile() ?? null; }
  private get world(): WorldSave { const p = this.prof; return p ? (p.world ??= emptyWorld()) : this.empty; }
  has(flag: string) { return this.world.seen.includes(flag); }
  private set(flag: string) { if (this.has(flag)) return; this.world.seen.push(flag); this.dirty = true; }
  /** What somebody told is kept at once: other parts of the app read the save anew at any time. */
  private keep() { if (this.dirty) { this.dirty = false; this.link?.save(); } }
  get known() { let n = 0; for (const r of TALE_REGIONS) if (this.has(`tale:${r}`)) n++; return n; }
  get regions() { let n = 0; for (const r of OUTER) if (this.has(`region:${r}`)) n++; return n; }
  private get hour() { return new Date().getHours(); }
  /** One of the small words in data/folk.ts: is it true right now? */
  private is(k: string, p: Person): boolean {
    const w = this.world, pr = this.prof, m = /^([a-z]+?)(\d+)$/.exec(k), n = m ? Number(m[2]) : 0;
    switch (m && ["stamps", "seen", "know", "lit", "pals", "wave"].includes(m[1]) ? m[1] : k) {
      case "first": return !this.has(`met:${p.d.id}`);
      case "again": return p.seen > 0 && this.has(`met:${p.d.id}`);
      case "late": return this.hour < 5;
      case "dawn": return this.hour >= 5 && this.hour < 8;
      case "stamp": return w.stamps.includes(p.d.region);
      case "stamps": return w.stamps.length >= n;
      case "seen": return this.regions >= n;
      case "know": return this.known >= n;
      case "lit": return w.lit.length >= n;
      case "boss": return !!pr?.bosses?.length;
      case "pal": return !!this.pal;
      case "pals": return Object.values(pr?.pals?.bond ?? {}).filter(Boolean).length >= n;
      case "wave": return (pr?.bestWave ?? 0) >= n;
      case "ride": return this.t - this.rode < 40;
      case "unseen": return this.regions < 8;
      case "allseen": return this.regions >= 8;
      case "ninth": return this.has("tale:ninth"); case "taken": return !!pr && isHome(pr, 13); /* somebody stands on the thirteenth plinth (game/belltown) */
      case "wait9": return this.known >= 8 && !this.has("tale:ninth");
    }
    const c = k.indexOf(":");
    if (c > 0) { const a = k.slice(0, c), b = k.slice(c + 1); return a === "boss" ? !!pr?.bosses?.includes(b) : a === "pal" ? this.pal === b : a === "know" ? this.has(`tale:${b}`) : this.has(k); }
    return this.has(`f:${k}`);
  }
  holds(cond: string | undefined, p: Person): boolean { return !cond || cond.split("+").every((k) => (k[0] === "!" ? !this.is(k.slice(1), p) : this.is(k, p))); }
  private get pal(): string | null { const q = this.prof?.pals; if (!q) return null; return q.pick ?? Object.keys(q.bond).find((k) => (q.bond as Record<string, number>)[k]) ?? null; }
  private fill(s: string) {
    if (!s.includes("{")) return s;
    const b = this.prof?.bosses, un = OUTER.find((r) => !this.has(`region:${r}`)) ?? "beach";
    return s.replace(/\{(\w+)\}/g, (_, k: string) => ({ boss: (ENEMIES as Record<string, { name: string } | undefined>)[b?.[b.length - 1] ?? ""]?.name ?? "that one", pal: PALS[this.pal as PalId]?.name ?? "your friend", known: ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"][this.known], lit: String(this.world.lit.length), unseen: REGIONS[un].name, hint: HINTS[un] ?? "", tries: String(this.tries()) })[k] ?? "");
  }
  private tryN = 0;
  private tries() { if (!this.tryN) this.tryN = Number(this.world.seen.find((s) => s.startsWith("n:scuff:"))?.slice(8)) || 412; return this.tryN; }
  private keepTries() { const s = this.world.seen, i = s.findIndex((q) => q.startsWith("n:scuff:")), v = `n:scuff:${this.tries()}`; if (i >= 0) s[i] = v; else s.push(v); }

  // ---------------------------------------------------------------- finding places on the map
  private start() {
    this.started = true; const m = this.hub.map;
    const WAY = new Set<number>([T.Road, T.Sidewalk, T.Plaza, T.Path, T.Bridge, T.Gravel, T.Alley, T.Yard, T.Quay]);
    for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) { const i = idx(x, y), t = m.tiles[i]; if (isSolidTile(t)) continue; this.open[i] = this.col.circleBlocked(x * TILE + 8, y * TILE + 8, 4) ? 0 : 1; this.cost[i] = WAY.has(t) ? 1 : t === T.Soil ? 4 : t === T.Ice ? 2.6 : 1.9; }
    // Everything that can be reached from the portal.
    const q = [this.tileNear(m.spawn.x, m.spawn.y)]; this.comp[q[0]] = 1;
    while (q.length) { const i = q.pop()!; for (const j of [i - 1, i + 1, i - MAP_W, i + MAP_W]) if (this.open[j] && !this.comp[j]) { this.comp[j] = 1; q.push(j); } }
    for (const p of m.props) { const k = `${regionAt(m, p.x, p.y - 4).id}/${p.kind}`, l = this.props.get(k); if (l) l.push(p); else this.props.set(k, [p]); }
    this.people.forEach((p, n) => {
      p.i = 0; const ok = p.d.round.map((s, i) => [s, i] as const).filter(([s]) => this.holds(s.when, p) && !s.at.startsWith("by:")); p.i = (ok[(n * 7) % Math.max(1, ok.length)] ?? [0, 0])[1];
      if (p.d.id === "tansy") p.i = 0;
      const g = this.goal(p, p.step); if (g) { p.x = g.x; p.y = g.y; } p.goal = g; this.begin(p); p.left *= 0.2 + ((n * 0.37) % 0.8);
      const said = this.world.seen.find((s) => s.startsWith(`s:${p.d.id}:`)); if (said) p.said = BigInt(`0x${said.slice(said.lastIndexOf(":") + 1)}`);
      if (this.has(`met:${p.d.id}`)) p.seen = 1;
    });
    for (const p of this.people) if (p.step.at.startsWith("by:")) this.plan(p);
  }
  private tileNear(x: number, y: number) { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const k = idx(tx + i, ty + j); if (tx + i > 0 && ty + j > 0 && tx + i < MAP_W - 1 && ty + j < MAP_H - 1 && this.open[k] && (!this.comp.some(Boolean) || this.comp[k])) return k; } return idx(tx, ty); }
  /** The nearest spot one can stand on and walk to. */
  private stand(x: number, y: number): { x: number; y: number } | null {
    for (let r = 0; r <= 72; r += 4) for (let a = 0; a < Math.max(1, r * 1.5); a += 4) { const w = (a / Math.max(1, r * 1.5)) * 6.283 + 1.571, u = Math.round(x + Math.cos(w) * r), v = Math.round(y + Math.sin(w) * r); if (this.col.circleBlocked(u, v, 4)) continue; const i = idx(Math.floor(u / TILE), Math.floor(v / TILE)); if (this.comp[i] || this.comp[i + 1] || this.comp[i - 1] || this.comp[i + MAP_W] || this.comp[i - MAP_W]) return { x: u, y: v }; }
    return null;
  }
  /** Bends of the ways in a region, far apart from each other, the first one in the middle of things. */
  private pathOf(r: RegionId): { x: number; y: number }[] {
    let out = this.bends.get(r); if (out) return out; this.bends.set(r, (out = []));
    const m = this.hub.map, all: [number, number][] = [], c = this.hub.spots.find((s) => s.region === r && s.kind === "stamp") ?? this.hub.spots.find((s) => s.region === r), cx = (c?.x ?? 0) / TILE, cy = (c?.y ?? 0) / TILE;
    for (let y = 3; y < MAP_H - 3; y += 2) for (let x = 3; x < MAP_W - 3; x += 2) { const i = idx(x, y); if (this.comp[i] && this.cost[i] === 1 && Math.hypot(x - cx, y - cy) < 46 && regionAt(m, x * TILE + 8, y * TILE + 8).id === r) all.push([x, y]); }
    if (!all.length) return out;
    let best = all.reduce((a, b) => (Math.hypot(a[0] - cx, a[1] - cy) <= Math.hypot(b[0] - cx, b[1] - cy) ? a : b)); const got: [number, number][] = [];
    for (let n = 0; n < 8 && best; n++) { got.push(best); out.push({ x: best[0] * TILE + 8, y: best[1] * TILE + 8 }); let d = 0; for (const a of all) { const k = Math.min(...got.map((g) => Math.hypot(a[0] - g[0], a[1] - g[1]))); if (k > d && k < 26) { d = k; best = a; } } }
    return out;
  }
  private goal(p: Person, s: Step): Goal | null {
    for (const alt of s.at.split("|")) {
      const m = /^(?:([a-z]+)\/)?([a-z]+)(?::([\w,]+))?(#next|@\d+)?(?:\+(-?\d+),(-?\d+))?$/.exec(alt.trim()); if (!m) continue;
      const reg = (m[1] ?? p.d.region) as RegionId, arg = m[3] ?? "", dx = Number(m[5] ?? 0), dy = Number(m[6] ?? 0); let x = 0, y = 0, who: Person | undefined;
      const choose = <Q extends { x: number; y: number }>(l: Q[]): Q | null => { if (!l.length) return null; if (m[4] === "#next") { const k = p.next.get(p.i) ?? (p.d.id.length * 3) % l.length; return tour(l)[k % l.length]; } return l[m[4] ? Math.min(l.length - 1, Number(m[4].slice(1))) : 0]; };
      let q: { x: number; y: number } | null = null;
      if (m[2] === "prop") q = choose(this.props.get(`${reg}/${arg}`) ?? []);
      else if (m[2] === "spot") q = choose(this.hub.spots.filter((o) => o.kind === arg && o.region === reg));
      else if (m[2] === "station") q = choose(this.hub.stations.filter((o) => o.id === arg));
      else if (m[2] === "path") { const l = this.pathOf(reg); q = l.length ? l[Number(arg) % l.length] : null; }
      else if (m[2] === "tile") { const [a, b] = arg.split(",").map(Number); q = { x: a * TILE + 8, y: b * TILE + 8 }; }
      else if (m[2] === "by") { who = this.by.get(arg as FolkId); if (who) q = who.mode === "act" || !who.goal ? { x: who.x, y: who.y } : { x: who.goal.x, y: who.goal.y }; }
      else if (m[2] === "water") q = this.shore(reg, p);
      else if (m[2] === "ice") q = this.ice(reg);
      else if (m[2] === "skate") q = this.rail(reg);
      if (!q) continue;
      x = q.x + dx; y = q.y + dy; let seat = 0;
      if (s.act === "sit" || s.act === "write" && m[2] === "spot") for (const o of this.hub.map.props) if (SEAT[o.kind] && Math.abs(o.x - x) < 22 && Math.abs(o.y - y) < 12) { seat = SEAT[o.kind]; if (o.kind !== "w_cafe") { y = o.y + 1; x = o.x + Math.max(-8, Math.min(8, dx)); } break; } // on the bench, wherever its marker is
      if (seat) return { x, y, ax: q.x, ay: q.y, seat, who };
      const f = this.stand(x, y); if (f) return { ...f, ax: q.x, ay: q.y, seat: 0, who };
    }
    return null;
  }
  private shore(r: RegionId, p: Person) {
    const m = this.hub.map, home = this.pathOf(r)[(p.d.id.length + p.i) % Math.max(1, this.pathOf(r).length)]; if (!home) return null; let best: { x: number; y: number } | null = null, bd = 1e9;
    for (let y = 2; y < MAP_H - 2; y++) for (let x = 2; x < MAP_W - 2; x++) { const i = idx(x, y); if (!this.comp[i] || m.tiles[i] === T.Bridge) continue; if (m.tiles[i + MAP_W] !== T.Water && m.tiles[i + 1] !== T.Water && m.tiles[i - 1] !== T.Water) continue; const d = Math.hypot(x * TILE - home.x, y * TILE - home.y); if (d < bd && regionAt(m, x * TILE, y * TILE).id === r) { bd = d; best = { x: x * TILE + 8, y: y * TILE + 11 }; } }
    return best;
  }
  /** The middle of the ice: as far from every shore as it gets. */
  private ice(r: RegionId) {
    const m = this.hub.map; let best: { x: number; y: number } | null = null, bd = 0;
    for (let y = 8; y < MAP_H - 8; y += 2) for (let x = 8; x < MAP_W - 8; x += 2) { if (m.tiles[idx(x, y)] !== T.Ice || regionAt(m, x * TILE, y * TILE).id !== r) continue; let d = 1; while (d < 10 && m.tiles[idx(x - d, y)] === T.Ice && m.tiles[idx(x + d, y)] === T.Ice && m.tiles[idx(x, y - (d >> 1))] === T.Ice && m.tiles[idx(x, y + (d >> 1))] === T.Ice) d++; if (d > bd) { bd = d; best = { x: x * TILE + 8, y: y * TILE + 8 }; } }
    return best;
  }
  /** Where Scuff practises: a rail with room in front and behind it. */
  private railAt: { x0: number; x1: number; y: number } | null = null;
  private rail(r: RegionId) {
    if (!this.railAt) for (const l of this.hub.map.skate?.rails ?? []) { if (Math.abs(l.y0 - l.y1) > 2 || regionAt(this.hub.map, l.x0, l.y0).id !== r) continue; const x0 = Math.min(l.x0, l.x1), x1 = Math.max(l.x0, l.x1), y = l.y0 + 8; let ok = true; for (let x = x0 - 72; x <= x1 + 60; x += 8) if (this.col.circleBlocked(x, y + 4, 4)) ok = false; if (ok) { this.railAt = { x0, x1, y: l.y0 + 2 }; break; } }
    const q = this.railAt; return q ? { x: q.x0 - 62, y: q.y + 5 } : null;
  }

  // ---------------------------------------------------------------- rounds
  private following(p: Person) { const r = p.d.round; for (let k = 1; k <= r.length; k++) { const i = (p.i + k) % r.length; if (this.holds(r[i].when, p)) return i; } return p.i; }
  private advance(p: Person) {
    p.next.set(p.i, (p.next.get(p.i) ?? (p.d.id.length * 3)) + 1); p.i = this.following(p); p.tries = 0; p.trick = null; this.plan(p);
  }
  private plan(p: Person) {
    const g = this.goal(p, p.step); if (!g) { p.goal = null; p.mode = "act"; p.left = 20; return; }
    p.goal = g; if (Math.hypot(g.x - p.x, g.y - p.y) < 6) { this.begin(p); return; }
    p.mode = "plan"; if (!this.queue.includes(p)) this.queue.push(p);
  }
  private begin(p: Person) {
    const s = p.step, g = p.goal; p.mode = "act"; p.left = s.t[0] + Math.random() * (s.t[1] - s.t[0]); p.alone = 0; p.t = 0; if (g?.seat) { p.x = g.x; p.y = g.y; }
    p.view = s.back ? "back" : FRONT.has(s.act) && !s.face ? "front" : "side"; p.face = s.face ?? (g && Math.abs(g.ax - p.x) > 3 ? (g.ax > p.x ? 1 : -1) : p.face);
    if (s.act === "trick") p.trick = { s: "ready", t: 0, x: p.x, z: 0, ok: false };
    if (s.scene && !this.partner(p) && FOLK.some((d) => d !== p.d && d.round.some((q) => q.scene === s.scene && this.holds(q.when, this.by.get(d.id)!)))) p.wait = 150; else p.wait = 0;
    if (p.d.id === "tallow" && s.act === "light") { this.walked = this.dist(p) < 130 ? this.walked + 1 : 0; if (this.walked >= 4) this.set("f:followed"); }
  }
  private partner(p: Person) { const s = p.step.scene; if (!s) return null; for (const q of this.people) if (q !== p && q.mode === "act" && q.step.scene === s && Math.hypot(q.x - p.x, q.y - p.y) < 130) return q; return null; }
  private dist(p: { x: number; y: number }) { return Math.hypot(p.x - this.hub.x, p.y - this.hub.y); }

  step(dt: number) {
    if (!this.started) this.start();
    this.t += dt; const h = this.hub, sk = h.skate;
    // What the player is doing, for those who notice such things.
    if (sk?.riding && sk.v > 90) this.rode = this.t;
    this.still = Math.hypot(h.x - this.px, h.y - this.py) < 0.5 ? this.still + dt : 0; this.px = h.x; this.py = h.y;
    this.keep();
    if ((this.look9 -= dt) <= 0) { this.look9 = 1; this.toTheLamp(); }
    // One way is searched at a time, a few hundred steps of it per frame.
    const q = this.queue[0];
    if (q) { if (!this.search.for) this.search.begin(q, this.tileNear(q.x, q.y), this.tileNear(q.goal!.x, q.goal!.y)); if (this.search.run(420)) { q.path = this.search.path; q.pi = 0; q.mode = "walk"; q.wx = q.x; q.wy = q.y; this.queue.shift(); this.search.for = null; if (!q.path.length) { q.x = q.goal!.x; q.y = q.goal!.y; this.begin(q); } } }
    let best = 34; this.near = null; const fast = (sk?.v ?? 0) > 170;
    for (const p of this.people) {
      const dx = p.x - h.x, dy = p.y - h.y, close = Math.abs(dx) < NEAR_X && Math.abs(dy) < NEAR_Y;
      if (!close) { if (p.greeted && this.dist(p) > 900) { p.greeted = false; p.passed.clear(); } if ((p.acc += dt) < 0.5) continue; this.live(p, p.acc, false); p.acc = 0; continue; }
      this.live(p, dt, true);
      if (fast) continue; const d = Math.hypot(dx, dy); if (d < best) { best = d; this.near = p; }
    }
    this.scenes(dt);
  }
  /** Once all eight have talked she waits at the lighthouse. Unless somebody sees her on the way she is simply there. */
  private look9 = 0;
  private toTheLamp() {
    const p = this.by.get("tansy")!; if (p.i === 0 && p.mode === "act" || p.mode === "plan" || !this.is("wait9", p) || this.dist(p) < 640) return;
    const g = this.goal(p, p.d.round[0]); if (!g || this.dist(g) < 560) return; p.i = 0; p.goal = g; p.path = []; p.x = g.x; p.y = g.y; this.begin(p);
  }
  private live(p: Person, dt: number, close: boolean) {
    p.t += dt; if (p.say && (p.say.t += dt) > p.say.life) { p.say = null; if (p.page >= 0 && this.dist(p) < 90) this.tell(p); }
    if (p.mark && (p.mark.t -= dt) <= 0) p.mark = null; p.hopCd -= dt; p.hush -= dt; p.wave -= dt; if (p.busy > 0) { p.busy -= dt; if (p.busy <= 0) p.view = p.mode === "act" ? (p.step.back ? "back" : FRONT.has(p.step.act) && !p.step.face ? "front" : "side") : p.view; }
    if (p.hop > 0) { p.hop -= dt; if (p.hop <= 0) p.hop = 0; }
    if (close) this.notice(p);
    if (p.mode === "walk") { if (p.busy <= 0) this.walk(p, dt, close); return; }
    if (p.mode !== "act") return;
    if (p.trick) this.practise(p, dt);
    if (p.step.act === "glide" && p.goal) this.glide(p, dt, close);
    if (p.wait > 0) { p.wait -= dt; if (this.partner(p)) p.wait = 0; else return; }
    if (this.scene?.at.includes(p) || p.busy > 0) return;
    if (p.trick && p.trick.s !== "ready") return;
    if ((p.left -= dt) <= 0) {
      if (p.step.act === "glide" && close && this.dist(p) < 220) this.set("f:watched");
      this.advance(p);
    }
  }
  private walk(p: Person, dt: number, close: boolean) {
    const s = p.step, g = p.goal!; let go = (s.ride ? 165 : p.d.speed ?? 34) * dt;
    if (s.ride && this.t % 1 < dt && close) p.t += 0;
    while (go > 0) {
      const dx = p.wx - p.x, dy = p.wy - p.y, d = Math.hypot(dx, dy);
      if (d > 0.01) { if (Math.abs(dx) > Math.abs(dy) * 0.75) { p.view = "side"; p.face = dx > 0 ? 1 : -1; } else p.view = dy > 0 ? "front" : "back"; }
      if (d > go) { p.x += (dx / d) * go; p.y += (dy / d) * go; return; }
      p.x = p.wx; p.y = p.wy; go -= d;
      if (p.pi >= p.path.length) {
        if (Math.hypot(g.x - p.x, g.y - p.y) > 1) { p.wx = g.x; p.wy = g.y; continue; }
        if (g.who && Math.hypot(g.who.x - p.x, g.who.y - p.y) > 80 && p.tries++ < 4) { this.plan(p); return; } // they have moved on: after them
        this.begin(p); return;
      }
      // Straight over what costs no more than the way itself; nobody walks from tile to tile.
      let k = p.pi; if (close) { const lim = this.cost[p.path[k]]; for (let j = Math.min(p.path.length - 1, k + 9); j > k; j--) if (this.clear(p.x, p.y, p.path[j], lim)) { k = j; break; } }
      p.pi = k + 1; const i = p.path[k], jx = close ? (((i * 7919) >> 4) % 7) - 3 : 0; p.wx = (i % MAP_W) * TILE + 8 + jx; p.wy = Math.floor(i / MAP_W) * TILE + 8 + jx;
      if (this.col.circleBlocked(p.wx, p.wy, 4)) { p.wx -= jx; p.wy -= jx; }
    }
  }
  private clear(x: number, y: number, to: number, lim: number) { const tx = (to % MAP_W) * TILE + 8, ty = Math.floor(to / MAP_W) * TILE + 8, n = Math.ceil(Math.hypot(tx - x, ty - y) / 7); for (let i = 1; i <= n; i++) { const u = x + ((tx - x) * i) / n, v = y + ((ty - y) * i) / n; if (this.cost[idx(Math.floor(u / TILE), Math.floor(v / TILE))] > lim + 0.01 || this.col.circleBlocked(u, v, 4)) return false; } return true; }

  /** Looking up, waving to somebody they know, jumping aside, saying what has been on their mind. */
  private notice(p: Person) {
    const h = this.hub, dx = h.x - p.x, dy = h.y - p.y, d = Math.hypot(dx, dy), v = h.skate?.v ?? 0;
    if (v > 130 && d < 46 && p.hopCd <= 0 && !p.trick && p.mode !== "plan" && p.step.act !== "sit" && p.step.act !== "glide") {
      p.hopCd = 34; p.hop = 0.42; const s = Math.sign(-dy) || 1; p.hopX = 0; p.hopY = this.col.circleBlocked(p.x, p.y + s * 12, 4) ? 0 : s * 11; p.face = dx > 0 ? 1 : -1; p.view = "side"; if (this.t > 3) this.speak(p, p.d.hop, 2.2); return;
    }
    if (d < 74 && !p.greeted && v < 120) {
      p.greeted = true; const met = this.has(`met:${p.d.id}`);
      if (met && p.mode === "act" && p.step.act !== "sit" && !p.trick) p.wave = 1.3;
      const l = p.d.pass?.findIndex((q, i) => !p.passed.has(i) && (typeof q === "string" || this.holds(q[0], p))) ?? -1;
      if (l >= 0 && !p.say && !this.scene) { p.passed.add(l); const q = p.d.pass![l]; this.speak(p, typeof q === "string" ? q : q[1]); }
    }
    if (d < 60 && p.mode === "act" && LOOKS.has(p.step.act) && !p.trick && !p.step.back && !(p.step.face && p.goal?.seat)) { if (!this.scene?.at.includes(p)) { p.view = Math.abs(dx) > 14 ? "side" : dy < -6 ? p.view : "front"; if (Math.abs(dx) > 14) p.face = dx > 0 ? 1 : -1; } }
    // A bench that belongs to two old friends, and somebody else on it.
    if (p.d.id === "plum" && p.goal?.seat && p.mode !== "act" && this.still > 4 && Math.hypot(p.goal.x - h.x, p.goal.y - h.y) < 24) this.set("f:ourbench");
  }
  speak(p: Person, text: string, life?: number) { const s = this.fill(text); p.say = { text: s, t: 0, life: life ?? 1.7 + s.length * 0.062 }; }

  // ---- small plays between two of them
  private scenes(dt: number) {
    const s = this.scene;
    if (s) {
      const [id, line] = SCENES[s.i].say[s.k] ?? []; void line;
      if ((s.t -= dt) > 0) return;
      s.k++; const nx = SCENES[s.i].say[s.k]; void id;
      if (!nx || this.dist(s.at[0]) > 420) { this.scene = null; this.sceneCd = 16 + Math.random() * 14; return; }
      this.line(s, nx[0], nx[1]); return;
    }
    if ((this.sceneCd -= dt) > 0) return; this.sceneCd = 0.7;
    for (const p of this.people) {
      if (p.mode !== "act" || !p.step.scene || p.say || p.busy > 0 || this.dist(p) > 210) continue; const o = this.partner(p); if (!o || o.say || o.busy > 0 || p.trick && p.trick.s !== "sit" || o.trick && o.trick.s !== "sit") continue;
      const pool = SCENES.map((q, i) => [q, i] as const).filter(([q]) => q.id === p.step.scene && this.holds(q.when, p)); if (!pool.length) continue;
      let fresh = pool.filter(([, i]) => !this.sceneSaid.has(i)); if (!fresh.length) { for (const [, i] of pool) this.sceneSaid.delete(i); fresh = pool; this.sceneCd = 40; }
      const [q, i] = fresh[0]; this.sceneSaid.add(i); this.scene = { i, k: 0, t: 0, at: [p, o] }; this.line(this.scene, q.say[0][0], q.say[0][1]); return;
    }
  }
  private line(s: { t: number; at: Person[] }, id: FolkId, text: string) {
    const p = this.by.get(id)!, o = s.at.find((q) => q !== p) ?? s.at[0]; if (!p.goal?.seat || !p.step.face) { p.face = o.x > p.x ? 1 : -1; if (!p.trick) p.view = "side"; }
    if (o !== p && !(o.goal?.seat && o.step.face) && !o.trick) { o.face = p.x > o.x ? 1 : -1; o.view = "side"; }
    this.speak(p, text); s.t = p.say!.life + 0.25; p.busy = Math.max(p.busy, s.t); o.busy = Math.max(o.busy, s.t);
  }

  // ---- Halvard draws an eight into the ice; Scuff tries it again
  private glide(p: Person, dt: number, close: boolean) {
    const g = p.goal!; p.alone += dt * 0.62; const a = p.alone, x = g.ax + Math.sin(a) * 58, y = g.ay + Math.sin(a * 2) * 19, dx = x - p.x; const k = Math.min(1, dt * 5); p.x += dx * k; p.y += (y - p.y) * k; p.view = "side"; if (Math.abs(dx) > 0.2) p.face = dx > 0 ? 1 : -1;
    if (close && (p.mark2.length === 0 || Math.hypot(p.mark2[p.mark2.length - 2] - p.x, p.mark2[p.mark2.length - 1] - p.y) > 3)) { p.mark2.push(Math.round(p.x), Math.round(p.y)); if (p.mark2.length > 260) p.mark2.splice(0, 2); }
  }
  private practise(p: Person, dt: number) {
    const k = p.trick!, r = this.railAt; if (!r) return; k.t += dt; const lane = r.y + 5, to = (s: Trick["s"]) => { k.s = s; k.t = 0; p.t = 0; };
    p.view = "side";
    switch (k.s) {
      case "ready": p.x = r.x0 - 62; p.y = lane; p.face = 1; if (k.t > 2.1 && p.busy <= 0 && !p.say) { this.tries(); this.tryN++; k.ok = this.has("f:landed") ? Math.random() < 0.7 : this.has("f:scuff2") && this.dist(p) < 190; to("roll"); } break;
      case "roll": p.x += 118 * dt; if (p.x > r.x0 - 14) { to("air"); k.x = p.x; } break;
      case "air": p.x += 112 * dt; k.z = Math.max(0, 118 * k.t - 260 * k.t * k.t); p.y = lane - Math.min(5, k.t * 26); if (k.t > 0.24) to("slide"); break;
      case "slide": { const end = k.ok ? r.x1 + 4 : r.x0 + 16 + ((this.tryN * 13) % 30); p.x += (k.ok ? 96 : 84) * dt; k.z = 11; p.y = r.y; if (p.x > end) { if (k.ok) { to("cheer"); } else { to("fall"); k.x = p.x; this.speak(p, OUCH[this.tryN % OUCH.length], 1.6); } } break; }
      case "fall": p.x += Math.max(0, 40 - k.t * 90) * dt; k.z = Math.max(0, 11 + 20 * k.t - 150 * k.t * k.t); p.y = Math.min(lane + 3, p.y + 24 * dt); if (k.t > 0.6) { k.z = 0; to("sit"); } break;
      case "sit": if (k.t > 2.4 && !this.scene) to("back"); break;
      case "back": { const dx = r.x0 - 62 - p.x, dy = lane - p.y, d = Math.hypot(dx, dy); p.face = dx > 0 ? 1 : -1; if (d < 2) to("ready"); else { p.x += (dx / d) * Math.min(d, 52 * dt); p.y += (dy / d) * Math.min(d, 52 * dt); } break; }
      case "cheer": {
        if (k.t < 0.5) { p.x += 88 * dt; k.z = Math.max(0, 11 - 46 * k.t); p.y = Math.min(lane, p.y + 16 * dt); } else k.z = 0;
        if (k.t > 0.6 && k.t - dt <= 0.6 && !this.has("f:landed")) {
          this.set("f:landed"); this.keepTries(); this.speak(p, "I... I LANDED IT! DID YOU SEE IT?", 4); p.mark = { k: "heart", t: 4 }; this.sceneCd = 9;
          const say = (id: FolkId, s: string, m: "heart" | "!") => { const q = this.by.get(id)!; if (Math.hypot(q.x - p.x, q.y - p.y) < 400) { q.mark = { k: m, t: 4 }; q.face = p.x > q.x ? 1 : -1; q.view = "side"; q.busy = 4; this.speak(q, s, 4); } }; say("nana", "THERE he is!", "heart"); say("drizzle", "Paint. In my eyes. Both of them.", "!");
        }
        if (k.t > 4.4) to("back"); break;
      }
    }
  }

  /** The way for the dots on the world map: asked once, worked out a little every frame. */
  private asking: Search | null = null;
  ask(x: number, y: number, tx: number, ty: number) { if (!this.started) this.start(); this.asking ??= new Search(this.open, this.cost); this.asking.begin(this.people[0], this.tileNear(x, y), this.tileNear(tx, ty)); }
  answer(steps: number): number[] | null { return this.asking?.run(steps) ? this.asking.path : null; }

  // ---------------------------------------------------------------- talking
  /** The nearest person one can talk to: the marker and the words over them come from game/spots. */
  folkNear(): { x: number; y: number; name: string; use: string; hint: string } | null { const p = this.near; return p ? { x: p.x, y: p.y, name: p.d.name, use: p.page >= 0 ? "Listen" : "Talk", hint: p.d.role } : null; }
  talk(p = this.near) {
    if (!p) return; const id = p.d.id, dx = this.hub.x - p.x;
    if (this.scene?.at.includes(p)) this.scene = null;
    if (!p.step.back || p.mode === "walk") { if (Math.abs(dx) > 10) { p.view = "side"; p.face = dx > 0 ? 1 : -1; } else p.view = "front"; }
    if (p.page >= 0) { this.tell(p); return; }
    if (this.link?.quest?.(p)) return;
    const met = this.has(`met:${id}`), tale = TALE[id];
    const nine = id === "tansy" && this.is("wait9", p);
    if (nine && !(p.i === 0 && p.mode === "act")) { // she tells it up there and nowhere else
      this.speak(p, "Eight of eight, then. Not out here. Come to the lamp and I will tell you."); p.busy = 3; if (p.i !== 0) { p.i = 0; this.plan(p); } return;
    }
    if (nine || met && tale && !this.has(`tale:${tale.region}`)) { p.page = 0; this.tell(p); return; }
    const L = p.d.lines, on = (l: Line) => typeof l === "string" || this.holds(l[0], p), said = (i: number) => (p.said >> BigInt(i)) & 1n;
    // What fits this very night comes first, then what they always wanted to say; nothing twice until all is said.
    let i = L.findIndex((l, k) => typeof l !== "string" && !said(k) && on(l)); if (i < 0) i = L.findIndex((l, k) => !said(k) && on(l));
    if (i < 0) { p.said = L.reduce((a, l, k) => (typeof l !== "string" && l[0] === "first" ? a | (1n << BigInt(k)) : a), 0n); i = L.findIndex((l, k) => !said(k) && k !== p.last && on(l)); }
    if (i < 0) return; const l = L[i]; p.said |= 1n << BigInt(i); p.last = i;
    this.speak(p, typeof l === "string" ? l : l[1]); p.busy = p.say!.life + 0.8; if (typeof l !== "string" && l[2]) this.set(`f:${l[2]}`);
    this.set(`met:${id}`); p.greeted = true; if (id === "scuff") this.keepTries();
    const w = this.world.seen, k = `s:${id}:`, at = w.findIndex((s) => s.startsWith(k)), v = k + p.said.toString(16); if (at >= 0) w[at] = v; else w.push(v); this.dirty = true; this.keep();
  }
  /** One page of a longer story; it goes on by itself, or with the same key. */
  private tell(p: Person) {
    const id = p.d.id, ninth = id === "tansy", tale = TALE[id], pages = ninth ? NINTH : tale!.pages;
    if (p.page >= pages.length) {
      p.page = -2; p.say = null; const flag = ninth ? "tale:ninth" : `tale:${tale!.region}`; if (this.has(flag)) return; this.set(flag); this.set(`met:${id}`); this.keep(); p.mark = { k: ninth ? "heart" : "note", t: 3 };
      this.link?.tale(ninth ? "THE NINTH CAT" : `${this.known} OF 8 KNOW SOMETHING`, ninth ? NINTH_NOTE : this.known >= 8 ? "All eight have talked. The lamp on the beach is lit. Go and see." : tale!.note, ninth || this.known >= 8); return;
    }
    this.speak(p, pages[p.page]); p.say!.life += 1.2; p.busy = p.say!.life + 1.5; p.page++;
  }

  // ---------------------------------------------------------------- the picture
  private look(p: Person, r: Renderer): { img: HTMLCanvasElement | null; lift: number } {
    const s = p.step, k = p.trick; let m: Move = p.mode === "act" ? s.act : p.mode === "walk" && p.busy <= 0 ? (s.ride ? "ride" : "walk") : "stand", h: Hold = p.mode === "act" ? s.hold ?? "none" : s.carry ?? "none", lift = 0, seat = 0;
    if (p.mode === "act" && s.act === "sit" && !p.goal?.seat) m = "ground"; if (p.mode === "act" && p.goal?.seat) { seat = p.goal.seat; m = h === "needles" ? "knit" : "sit"; }
    if (p.mode === "act" && (p.wait > 0 || p.busy > 0) && !p.goal?.seat && !SAMEWHILE.has(s.act)) m = m === "ground" ? m : "stand";
    if (k) { m = k.s === "ready" || k.s === "back" ? (k.s === "back" ? "walk" : "stand") : k.s === "fall" ? "hop" : k.s === "sit" ? "ground" : k.s === "cheer" && k.t > 0.6 ? "hop" : "ride"; h = k.s === "ready" || k.s === "back" ? "board" : "none"; lift = k.z + (m === "ride" ? 4 : k.s === "cheer" ? Math.abs(Math.sin(k.t * 7)) * 7 : 0); }
    if (p.hop > 0) { m = "hop"; lift += Math.sin((p.hop / 0.42) * 3.14) * 9; } else if (p.wave > 0 && p.mode === "act" && !k && !p.goal?.seat) { m = "wave"; h = "none"; }
    if (m === "ride" && !k) lift += 4; if (TWOFOLD.has(m) && p.view === "back" && m !== "walk") p.view = "side";
    const [n, fps] = MOVES[m], f = Math.floor(p.t * (m === "walk" ? walkFps(p.d) : fps)) % n, gust = restful(m) && r.onScreen(p.x, p.y, 0) ? windOn(p.d, this.hub.life.sky.wind(p.x, p.y), p.face < 0, p.t) : 0;
    // New pictures only while the painter has time in this frame; until then the last one stays.
    if (hasFrame(p.d, m, f, p.view, h, seat, gust) || mayPaintFolk()) p.img = folkFrame(p.d, m, f, p.view, h, seat, gust);
    return { img: p.img, lift: Math.round(lift) };
  }
  floor(r: Renderer) {
    this.view.w = r.w; this.view.h = r.h; const c = r.ctx;
    for (const p of this.people) if (p.mark2.length > 4 && r.onScreen(p.x, p.y, 200)) { const m = p.mark2; for (let i = 2; i < m.length; i += 2) { c.globalAlpha = 0.75 * (i / m.length); c.fillStyle = "#f4fbff"; const x0 = m[i - 2], y0 = m[i - 1], n = Math.max(1, Math.max(Math.abs(m[i] - x0), Math.abs(m[i + 1] - y0))); for (let j = 0; j < n; j++) c.fillRect(Math.round(x0 + ((m[i] - x0) * j) / n - r.ox), Math.round(y0 + ((m[i + 1] - y0) * j) / n - r.oy), 1, 1); } c.globalAlpha = 1; }
  }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    const c = r.ctx;
    for (const p of this.people) {
      if (!this.started || !r.onScreen(p.x, p.y, HEAD + 14)) continue;
      const { img, lift } = this.look(p, r), off = p.hop > 0 ? p.hopY * Math.sin(Math.min(1, (0.42 - p.hop) / 0.2) * 1.57) : 0, X = Math.round(p.x - r.ox), Y = Math.round(p.y + off - r.oy), seat = p.mode === "act" && !!p.goal?.seat, k = p.trick;
      add(p.y + (seat ? 0.6 : 0), () => {
        if (!seat) { c.fillStyle = "#0b0c1688"; pixOval(c, X, Y, Math.max(4, (p.d.small ? 6 : 7) - lift * 0.12), 3, c.fillStyle as string); }
        if (p.step.ride && p.mode === "walk" || k && k.s !== "ready" && k.s !== "back") {
          const loose = k && (k.s === "fall" || k.s === "sit"), d = deckFrame(p.d.id === "tansy" ? "nine" : "tag", p.face > 0 ? 0 : 8, loose && k.s === "fall" ? Math.floor(k.t * 22) : 0, k?.s === "air" ? 2 : 0), bx = loose ? Math.round(k.x + Math.min(34, (k.s === "fall" ? k.t : 0.6) * 58) - r.ox) : X; c.drawImage(d.img, bx - d.ax, Y - d.ay - (loose ? 0 : Math.round(k?.z ?? 0)));
        }
        if (p.d.cart) { const w = p.mode === "walk" && p.busy <= 0, back = p.view === "side" ? -p.face : p.face * -1, cx = X + back * 27; c.save(); c.translate(cx, Y - 28); if (back > 0) c.scale(-1, 1); c.drawImage(cartSprite(w ? Math.floor(p.t * 7) : 0), -21, 0); c.restore(); }
        c.save(); c.translate(X, Y - FOLK_FOOT - lift); if (p.face < 0) c.scale(-1, 1); if (img) c.drawImage(img, -FOLK_X, 0); c.restore();
      });
    }
  }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    for (const p of this.people) { const h = p.mode === "act" ? p.step.hold : p.step.carry; if ((h === "lantern" || h === "pole" || p.d.cart) && r.onScreen(p.x, p.y, 90)) add({ x: p.x + (p.d.cart ? -p.face * 30 : p.face * 8), y: p.y - (h === "pole" ? HEAD - 4 : Math.round(HEAD * 0.4)), r: h === "pole" ? 66 : 58, color: "#ffbe6a", a: 0.85 }); }
  }
  private heights = new Map<string, number>();
  /** From the soles to the tip of the ears or the hat: names, speech and keys begin above it. */
  tall(d: FolkDef): number { let t = this.heights.get(d.id); if (t === undefined) this.heights.set(d.id, (t = topOf(folkFrame(d, "stand", 0, "front", "none"), FOLK_FOOT) + 1)); return t; }
  labels(r: Renderer) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), s = innerWidth / r.w < 1.5 ? 2 : 1, free = !(this.hub.near || this.hub.nearSpot);
    for (const p of this.people) {
      if (!r.onScreen(p.x, p.y, HEAD + 14)) continue; const top = Y(p.y) - this.tall(p.d) - (p.trick ? Math.round(p.trick.z) : 0);
      if (p.d.music && p.mode === "act" && p.busy <= 0) for (let k = 0; k < 3; k++) { const ph = (this.t * 0.5 + k / 3) % 1; c.globalAlpha = 1 - ph; const m = markSprite("note"); c.drawImage(m, X(p.x) + 8 + Math.round(Math.sin(this.t * 2 + k * 2) * 5), top - 4 - Math.round(ph * 26)); c.globalAlpha = 1; }
      if (p.mark) c.drawImage(markSprite(p.mark.k), X(p.x) - 5, top - 12 - Math.round(Math.abs(Math.sin(p.mark.t * 5)) * 3) - (p.say ? 999 : 0));
      const tag = p === this.near && free && !p.trick?.z; let ty = tag ? this.hub.spotter.tagLow(r, p.x, p.y, this.tall(p.d), (p.d.name.length + p.d.role.length + 3) * 4 * s) : top;
      if (tag) { tagText(c, `${p.d.name} - ${p.d.role}`, X(p.x), ty - 5 * s, p.d.star ? "#ffd25c" : "#e4dcf0", s, r.w); ty -= 7 * s; }
      if (p.say) bubble(c, X(p.x), this.hub.spotter.aboveSign(X(p.x), ty), p.say.text, { alpha: Math.min(1, (p.say.life - p.say.t) * 5), shown: Math.floor(p.say.t * 46) + 1, scale: s, w: r.w, more: p.page >= 0 && p.page < (p.d.id === "tansy" ? NINTH.length : TALE[p.d.id]?.pages.length ?? 0) });
    }
  }
}
const FRONT = new Set(["stand", "wait", "serve", "sit", "write", "knit", "play", "conduct"]);
const LOOKS = new Set(["stand", "wait", "serve", "gaze"]);
const SAMEWHILE = new Set(["sit", "knit", "serve", "play", "glide", "trick", "wait"]); // goes on while they talk
const TWOFOLD = new Set<Move>(["sweep", "dig", "tap", "wave", "lay", "pick", "build", "dust", "listen"]);
const OUCH = ["Ow.", "That was the knee.", "I meant to do that.", "ALMOST!", "Ow. Ow. Ow.", "The ground again.", "Okay. Okay."];
/** The same things in the order one would walk them: always on to the nearest one left. */
const tours = new WeakMap<object, unknown[]>();
function tour<Q extends { x: number; y: number }>(l: Q[]): Q[] { const key = l[0]; let t = tours.get(key) as Q[] | undefined; if (t && t.length === l.length) return t; const left = [...l]; t = [left.shift()!]; while (left.length) { const a = t[t.length - 1]; let b = 0; left.forEach((q, i) => { if (Math.hypot(q.x - a.x, q.y - a.y) < Math.hypot(left[b].x - a.x, left[b].y - a.y)) b = i; }); t.push(left.splice(b, 1)[0]); } tours.set(key, t); return t; }

/** A* over the tiles, a few hundred at a time, so that nobody's errand ever costs a frame. */
class Search {
  for: Person | null = null; path: number[] = [];
  private g = new Float32Array(N); private from = new Int32Array(N); private mark = new Uint16Array(N); private done = new Uint16Array(N); private stamp = 0;
  private heap: number[] = []; private key: number[] = []; private to = 0;
  constructor(private open: Uint8Array, private cost: Float32Array) {}
  begin(p: Person, a: number, b: number) { this.for = p; this.to = b; this.stamp++; this.heap.length = this.key.length = 0; this.path = []; this.g[a] = 0; this.from[a] = -1; this.mark[a] = this.stamp; this.push(a, this.h(a)); }
  private h(i: number) { const dx = Math.abs((i % MAP_W) - (this.to % MAP_W)), dy = Math.abs(((i / MAP_W) | 0) - ((this.to / MAP_W) | 0)); return Math.max(dx, dy) + Math.min(dx, dy) * 0.414; }
  /** True when it has found the way (or that there is none: then the path stays empty). */
  run(n: number): boolean {
    while (n-- > 0) {
      const i = this.pop(); if (i < 0) return true;
      if (i === this.to) { const out: number[] = []; for (let k = i; k >= 0; k = this.from[k]) out.push(k); this.path = out.reverse(); return true; }
      if (this.done[i] === this.stamp) continue; this.done[i] = this.stamp;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        if (!u && !v) continue; const j = i + u + v * MAP_W; if (j < 0 || j >= N || !this.open[j] || this.done[j] === this.stamp) continue; if (u && v && (!this.open[i + u] || !this.open[i + v * MAP_W])) continue;
        const g = this.g[i] + this.cost[j] * (u && v ? 1.414 : 1); if (this.mark[j] === this.stamp && this.g[j] <= g) continue;
        this.mark[j] = this.stamp; this.g[j] = g; this.from[j] = i; this.push(j, g + this.h(j));
      }
    }
    return false;
  }
  private push(v: number, k: number) { const H = this.heap, K = this.key; let i = H.length; H.push(v); K.push(k); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; H[i] = H[p]; K[i] = K[p]; i = p; } H[i] = v; K[i] = k; }
  private pop(): number { const H = this.heap, K = this.key; if (!H.length) return -1; const r = H[0], v = H.pop()!, k = K.pop()!; if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && K[c + 1] < K[c]) c++; if (K[c] >= k) break; H[i] = H[c]; K[i] = K[c]; i = c; } H[i] = v; K[i] = k; } return r; }
}
