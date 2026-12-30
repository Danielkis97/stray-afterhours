import { pixPath, pixOval, pixPoly } from "../gfx/pixline";
import { Collision } from "../world/collision";
import { glide } from "../world/glide";
import { Bump } from "../gfx/bump";
import { pen } from "../gfx/surface";
import { generateHub, type Station } from "../world/hub";
import type { GpuLight } from "../gfx/gpu";
import type { CityMap, Prop } from "../world/map";
import type { Renderer } from "../gfx/renderer";
import { propSprite } from "../gfx/props";
import { underMoon } from "../gfx/streetatlas";
import { Moonlight, rgb01 } from "../gfx/moonlight";
import { Paces } from "../gfx/steam";
import { settings } from "../core/settings";
import { Weather } from "../gfx/weather";
import { Ambience } from "../gfx/ambience";
import { AV_FOOT, AV_TOP, AV_W, type Appearance, type View } from "../gfx/avatar";
import { Front } from "../gfx/front";
import { Prints } from "../gfx/prints";
import { figureAt, warmFigure, windOn, type WAnim } from "../gfx/walker";
import { speciesAtlas, SPECIES_IDS, SP_W, SP_H, SP_FOOT, type SpeciesId } from "../gfx/species";
import { drawSleep, drawStir, stoneOf } from "../gfx/wakeart";
import { CLASSES, type ClassId } from "../data/content";
import { ctxText } from "../gfx/font";
import { FlowField } from "../world/flow";
import { boatSprite } from "../gfx/fx";
import { NAMED_NPCS, type NamedNpc, type NpcId } from "../data/npcs";
import { QUARTERS, HUB_X0, HUB_Y0 } from "../world/hub";
import type { Spot } from "../world/places";
import { TILE } from "../world/map";
import type { Presence } from "../net/presence";
import { drawPal } from "../gfx/palart";
import { PAL_FLIES } from "./pals";
import type { PalId } from "../data/pals";
import { Spots, type HeroLook, type Usable } from "./spots";
import { Falls } from "../gfx/falls";
import { MoonGate } from "../gfx/moongate";
import { BellTown } from "./belltown";
import { TaleTown } from "./taletown";
import { OddTown } from "./oddtown";
import { DECK_TOP } from "../gfx/skateart";
import { Skate } from "./skate";
import { Life } from "./life";
import { Folk } from "./folk";
import { Fishing } from "./fishing";
import { Quests } from "./quests";
import { bubble } from "../gfx/speech";
import { crownOf, topOf } from "../gfx/spotart";
import { NPC_LOOKS } from "../gfx/walker_folk";

// Named characters stand at their station and talk when you come close.
type Named = { npc: NamedNpc; x: number; y: number; flip: boolean; t: number; /** since when somebody stands before them */ hi?: number; /** the line of this visit, since when, and which of their own comes next */ line?: string; lt: number; i: number };
const NEAR = 70, GONE = 118;
/** The light of a gate has the colour of its veil: sealed or open. */
const gateGlow = (st: { id: string; soon?: unknown }) => (st.id === "arena" ? (st.soon ? "#ff6a3a" : "#ffc45a") : st.soon ? "#a07aff" : "#6aff9a");

/** One part of the open world (game/spots, game/skate, game/life ...). The hub calls whatever a system offers, in this order. */
export interface HubSystem {
  step?(dt: number): void;
  /** Flat on the ground, before anything stands there. */
  floor?(r: Renderer): void;
  /** Whatever stands around: sorted by its feet with everything else. */
  things?(r: Renderer, add: (y: number, draw: () => void) => void): void;
  lights?(r: Renderer, add: (l: GpuLight) => void): void;
  /** After the night has darkened the picture: what glows, falls and drifts. */
  glow?(r: Renderer, dt: number): void;
  /** Last of all: markers and words. */
  labels?(r: Renderer): void;
  /** Over everything, even names and speech: the view through a telescope. */
  over?(r: Renderer, dt: number): void;
  /** The stick before anybody walks; a system that needs it for itself returns [0, 0]. */
  steer?(mx: number, my: number, dt: number): [number, number];
  /** How the player looks right now if this system has a say in it: sitting, bathing, on a board. The first answer counts. */
  hero?(): HeroLook | null;
  /** Things of this system one can use right now; game/spots puts the marker, the key and the words over them. */
  usables?(add: (u: Usable) => void): void;
}

// The Undercity: your avatar, the stations, the townsfolk and, when the town server is reachable, the other real
// players in your instance (net/presence).
export class Hub {
  lowFx = false; // set by the frame loop on slow devices
  readonly map: CityMap;
  readonly stations: Station[];
  readonly col: Collision;
  private readonly bump = new Bump();
  private walk: { x: number; y: number }[];
  named: Named[] = [];
  private flow: FlowField | null = null;
  // Fast travel destination picked on the minimap; any manual input cancels it.
  travel: { x: number; y: number } | null = null;
  // Props are not in the tile field, so travel sidesteps when it bumps into one.
  private sidestep = 0;
  private sideSign = 1;
  x: number; y: number;
  view: View = "front";
  flip = false;
  moving = false;
  t = 0;
  private weather = new Weather("rain"); private moonlight = new Moonlight(); private rung = -1; private oclock = -1; private paces = new Paces();
  private amb = new Ambience();
  near: Station | null = null;
  private own = 0.5; // how bright one's own light is right now
  arrival = 0;
  /** During a talk at the foot of the picture: no keys over anything. */
  quiet = false;
  // Set by the app: which species can be played, and which one is selected.
  unlocked = new Set<string>(); /** 0..1 how far those still asleep have been earned (game/wake). */ stir: Partial<Record<string, number>> = {};
  // Shown on the plaza records screen; set by the app.
  records = { wave: 0, score: 0, kills: 0, runs: 0 };
  /** The freed ones that live around the Shelter; set by the app. */
  private yard: { id: PalId; x: number; y: number; tx: number; ty: number; wait: number; t: number; face: number; moving: boolean }[] = [];
  setYard(ids: PalId[]) {
    const s = this.stations.find((q) => q.id === "shelter")!;
    this.yard = ids.map((id, i) => this.yard.find((q) => q.id === id) ?? { id, x: s.x - 60 + i * 17, y: s.y + 16 + (i % 3) * 9, tx: s.x - 60 + i * 17, ty: s.y + 16 + (i % 3) * 9, wait: 1 + i, t: i, face: i % 2 ? 1 : -1, moving: false });
  }
  get palIds(): PalId[] { return this.yard.map((q) => q.id); }
  private stepYard(dt: number) {
    const s = this.stations.find((q) => q.id === "shelter")!;
    for (const p of this.yard) {
      p.t += dt; const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); p.moving = d > 2;
      if (p.moving) { const v = Math.min(d, 34 * dt); p.x += (dx / d) * v; p.y += (dy / d) * v; p.face = dx > 0 ? 1 : -1; this.spotter.nudge(p.x, p.y, p.face); continue; }
      if ((p.wait -= dt) > 0) continue;
      const toy = this.spotter.playAt(); if (toy) { p.wait = 0.4 + Math.random() * 2; p.tx = toy.x; p.ty = toy.y; continue; } // somebody left a toy in the grass
      p.wait = 1.5 + Math.random() * 5; p.tx = s.x + (Math.random() - 0.5) * 170; p.ty = s.y + 14 + Math.random() * 42;
    }
  }
  private fireworks: { x: number; y: number; vy: number; t: number; boom: number; hue: number }[] = [];
  private fwT = 6;
  selected: string = "cat";
  readonly systems: HubSystem[] = [];
  /** Everything in the open world that can be used (world/places). */
  spots: Spot[] = [];
  readonly spotter: Spots;
  readonly skate: Skate;
  /** The rod and whoever hangs on it (game/fishing). */
  readonly fishing: Fishing;
  /** Weather, wind, water, animals (game/life). */
  readonly life: Life;
  /** Everybody who lives out here, in the town and in the regions (game/folk). */
  readonly folk: Folk;
  /** The belfry at the head of the Hall (game/belltown). */
  readonly bell: BellTown;
  /** The story of the thirteen tolls: who wants a word, and what is different since (game/taletown). */
  readonly tale: TaleTown;
  readonly odd: OddTown;
  /** The stories of the town: talks, finds, errands and what they change (game/quests). */
  readonly quests: Quests;
  /** The same people for other systems: where they are and whether they walk. They shout for themselves (barkCd). */
  get npcs(): { x: number; y: number; moving: boolean; barkCd: number; say: { text: string; life: number } | null }[] { return this.folk?.people ?? []; }
  constructor(public look: Appearance) {
    const h = generateHub();
    this.map = h.map;
    this.stations = h.stations;
    this.walk = h.walk;
    this.spots = h.spots;
    this.col = new Collision(this.map); this.col.rows();
    this.x = this.map.spawn.x;
    this.y = this.map.spawn.y;
    for (const n of Object.values(NAMED_NPCS)) {
      const st = n.station === "statue" ? { x: (HUB_X0 + 54) * TILE, y: (HUB_Y0 + 18.6) * TILE } : this.stations.find((s) => s.id === n.station)!;
      const side = n.station === "depths" ? -66 : n.station === "statue" ? 0 : -24;
      this.named.push({ npc: n, x: st.x + side, y: st.y + (n.station === "statue" ? 0 : 4), flip: side < 0 ? false : true, t: Math.random() * 10, lt: 0, i: 0 });
    }
    this.systems.push((this.spotter = new Spots(this)));
    this.systems.push((this.skate = new Skate(this, this.col)));
    this.systems.push((this.fishing = new Fishing(this, () => this.spotter.host)));
    this.systems.push((this.life = new Life(this)));
    this.systems.push((this.folk = new Folk(this, this.col)));
    this.systems.push((this.quests = new Quests(this, this.col)));
    this.systems.push(new Falls());
    this.systems.push(new MoonGate(this));
    this.systems.push((this.bell = new BellTown(this, this.col)));
    this.systems.push((this.tale = new TaleTown(this, this.col)));
    this.systems.push((this.odd = new OddTown(this, this.col)));
  }
  // Put the player back at the portal after a run, with an arrival flash.
  arriveAtPortal() {
    this.fishing.stop(); this.spotter.leave();
    const p = this.stations.find((s) => s.id === "portal")!;
    this.skate.stow(true); this.x = p.x; this.y = p.y + 30; this.view = "front"; this.arrival = 1;
  }
  /** Goes there alone: a few steps on foot, everything else on the skateboard. */
  travelTo(x: number, y: number) {
    const to = this.skate.plan(x, y); if (!to) return;
    if (!this.skate.on && Math.hypot(to.x - this.x, to.y - this.y) < 90) { this.flow ??= new FlowField(this.map, 140); this.flow.update(to.x, to.y); }
    this.travel = to;
  }
  step(dt: number, mx: number, my: number) {
    this.t += dt; this.stepYard(dt);
    for (const s of this.systems) s.step?.(dt);
    for (const s of this.systems) if (s.steer) [mx, my] = s.steer(mx, my, dt);
    this.arrival = Math.max(0, this.arrival - dt);
    const rides = this.skate.drive(dt, mx, my); // the board moves the Stray itself
    if (rides) mx = my = 0;
    else if (Math.hypot(mx, my) > 0.1) this.travel = null;
    else if (this.travel && this.flow) {
      // Follow the distance field toward the picked spot.
      const d = Math.hypot(this.travel.x - this.x, this.travel.y - this.y);
      const dir = d > 18 ? this.flow.dir(this.x, this.y) : null;
      if (!dir) this.travel = null;
      else if (this.sidestep > 0) { this.sidestep -= dt; mx = dir.x * 0.3 - dir.y * this.sideSign; my = dir.y * 0.3 + dir.x * this.sideSign; }
      else { mx = dir.x; my = dir.y; }
    }
    const l = Math.hypot(mx, my);
    if (!rides) this.moving = l > 0.1;
    if (this.moving && !rides) {
      if (Math.abs(mx) > Math.abs(my) * 0.8) { this.view = "side"; this.flip = mx < 0; }
      else this.view = my < 0 ? "back" : "front";
      const sp = 105 * dt;
      const pos = { x: this.x, y: this.y };
      glide(this.col, pos, (mx / Math.max(1, l)) * sp, (my / Math.max(1, l)) * sp, 6); // round trunks and lamps, past the corner of a bench
      this.bump.feel(this.col, pos.x, pos.y, mx, my, Math.hypot(pos.x - this.x, pos.y - this.y), sp, dt);
      if (this.travel && this.sidestep <= 0 && Math.hypot(pos.x - this.x, pos.y - this.y) < sp * 0.2) { this.sidestep = 0.35; this.sideSign = -this.sideSign; }
      this.x = pos.x; this.y = pos.y;
    }
    else this.bump.feel(this.col, this.x, this.y, 0, 0, 0, 0, dt);
    this.near = null;
    let best = 1; // 0 right at it, 1 just within reach; the gate is wide and reaches further than a locker
    for (const s of this.stations) { const gate = s.id === "portal", d = Math.hypot((s.x - this.x) / (gate ? 72 : 40), (s.y + 6 - this.y) / (gate ? 54 : 40)); if (d < best) { best = d; this.near = s; } }
    // Townsfolk you can talk to when no station is closer.
    this.nearNpc = null;
    const who = this.folk.near; if (who && this.near && (Math.hypot(who.x - this.x, who.y - this.y) / 34 < best - 0.3 || this.quests.wants(who.d.id))) this.near = null; // clearly at them, not at the thing behind them; or they have waited for somebody
    if (!this.near && who) this.nearNpc = { name: who.d.name, role: { role: who.d.role } };
    this.nearSpot = this.spotter.pick(this.near ? best : this.nearNpc ? (this.quests.wants(who!.d.id) ? 0 : 1.2) : 1.5);
    if (this.nearSpot) this.near = this.nearNpc = null;
    if (this.skate.v > 170) this.near = this.nearNpc = this.nearSpot = null; // rushing past is not stopping by
    for (const n of this.named) {
      n.t += dt; const d = Math.hypot(n.x - this.x, n.y - this.y); if (n.line) n.lt += dt;
      if (d < NEAR && !n.line) { n.line = this.news?.(n.npc.id) ?? n.npc.lines[n.i++ % n.npc.lines.length]; n.lt = 0; } else if (d > GONE) n.line = undefined; // one line for each visit
    }
    if (this.mySay && (this.mySay.life -= dt) <= 0) this.mySay = null;
    if (this.myEmote && (this.myEmote.life -= dt) <= 0) this.myEmote = null;
    if (this.net) {
      if (this.net.fix) { this.x = this.net.fix.x; this.y = this.net.fix.y; this.net.fix = null; }
      this.net.update(dt, this.x, this.y, this.flip, this.moving, this.skate.state());
    }
  }
  /** Somebody to talk to (game/folk) when no station is closer. */
  nearNpc: { name: string; role: { role: string } } | null = null;
  /** The thing of the open world in reach (game/spots); then `near` and `nearNpc` are empty. */
  nearSpot: Usable | null = null;
  // Shared town (owner 27.10.): other real players, plus your own chat line and emote as everyone sees them.
  net: Presence | null = null;
  /** What a keeper has heard about the last run (game/keepers); each says it once. */
  news: ((id: NpcId) => string | null) | null = null;
  mySay: { text: string; life: number } | null = null;
  myEmote: { e: string; life: number } | null = null;
  talk() { if (this.nearNpc) this.folk.talk(); }
  // Which quarter you are standing in, for the minimap label.
  quarter() {
    const tx = this.x / TILE - HUB_X0, ty = this.y / TILE - HUB_Y0;
    return QUARTERS.find((q) => tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h) ?? null;
  }
  // Big moments: the selected Stray as a hologram over the Hall, the plaza records screen and fireworks.
  private setPieces(r: Renderer, dt: number) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    const hx = (HUB_X0 + 60) * TILE, hy = (HUB_Y0 + 17) * TILE;
    if (r.onScreen(hx, hy, 160)) {
      const sp = this.selected as SpeciesId, idle = speciesAtlas(sp).frames.idle, img = idle[Math.floor(this.t * 6) % idle.length];
      c.globalCompositeOperation = "lighter";
      // Projector beam from the floor.
      c.globalAlpha = 0.18; c.fillStyle = "#5af0ff";
      pixPoly(c, [[X(hx) - 6, Y(hy + 40)], [X(hx) - 54, Y(hy - 20)], [X(hx) + 54, Y(hy - 20)], [X(hx) + 6, Y(hy + 40)]]);
      const flick = Math.random() < 0.04 ? 0.25 : 0.7;
      c.globalAlpha = flick; c.drawImage(img, X(hx) - SP_W * 1.5, Y(hy) + 11 - SP_FOOT * 3, SP_W * 3, SP_H * 3);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 0.35; c.fillStyle = "#05060c";
      for (let y = 24; y < SP_H * 3; y += 3) c.fillRect(X(hx) - 54, Y(hy) + 11 - SP_FOOT * 3 + y + Math.floor(this.t * 20) % 3, 108, 1);
      c.globalAlpha = 1;
      const name = (CLASSES[sp as ClassId]?.title ?? sp).toUpperCase();
      ctxText(c, name, X(hx) - name.length * 4 + 1, Y(hy) + 27, "#16121f", 2); ctxText(c, name, X(hx) - name.length * 4, Y(hy) + 26, "#5af0ff", 2);
    }
    // Records screen on the front of the record shop.
    const sx = (HUB_X0 + 75.5) * TILE, sy = (HUB_Y0 + 28.4) * TILE;
    if (r.onScreen(sx, sy, 120)) {
      const w = 96, h = 44, x0 = X(sx) - w / 2, y0 = Y(sy) - h;
      c.fillStyle = "#16121f"; c.fillRect(x0 - 3, y0 - 3, w + 6, h + 6); c.fillStyle = "#0a1020"; c.fillRect(x0, y0, w, h);
      const blink = Math.floor(this.t * 2) % 2 ? "#ffd25c" : "#ff9a4a";
      ctxText(c, "RECORDS OF THE HOUR", x0 + 10, y0 + 4, blink);
      ctxText(c, `BEST WAVE  ${this.records.wave}`, x0 + 6, y0 + 14, "#5af0ff");
      ctxText(c, `BEST SCORE ${this.records.score}`, x0 + 6, y0 + 22, "#5af0ff");
      ctxText(c, `KILLS      ${this.records.kills}`, x0 + 6, y0 + 30, "#5af0ff");
      ctxText(c, `RUNS       ${this.records.runs}`, x0 + 6, y0 + 38, "#c8c0d8");
    }
    // Fireworks over the plaza every so often.
    this.fwT -= dt;
    if (this.fwT <= 0) {
      this.fwT = 14 + Math.random() * 10;
      for (let i = 0; i < 4; i++) this.fireworks.push({ x: (HUB_X0 + 46 + i * 9) * TILE, y: (HUB_Y0 + 60) * TILE, vy: -260 - Math.random() * 60, t: -i * 0.35, boom: 0, hue: Math.random() * 360 });
    }
    c.globalCompositeOperation = "lighter";
    for (const f of this.fireworks) {
      f.t += dt;
      if (f.t < 0) continue;
      if (!f.boom) { f.y += f.vy * dt; f.vy += 160 * dt; if (f.vy > -40) f.boom = 0.001; c.globalAlpha = 1; c.fillStyle = "#fff0c0"; c.fillRect(X(f.x), Y(f.y), 2, 3); continue; }
      f.boom += dt;
      const k = f.boom / 1.4;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, d = 6 + k * 70, px2 = f.x + Math.cos(a) * d, py2 = f.y + Math.sin(a) * d + k * k * 30;
        c.globalAlpha = Math.max(0, 1 - k); c.fillStyle = `hsl(${(f.hue + (i % 3) * 40) % 360} 100% 65%)`;
        c.fillRect(X(px2), Y(py2), 2, 2);
      }
    }
    this.fireworks = this.fireworks.filter((f) => f.boom < 1.4);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  /** Everything standing near the picture. The open world has thousands of things; they are sorted into squares once. */
  private squares: Prop[][] | null = null; private glass = new Map<Prop, number>();
  private *around(r: Renderer) {
    const Z = 256, N = Math.ceil((256 * TILE) / Z); if (!this.squares) { this.squares = Array.from({ length: N * N }, () => []); for (const p of this.map.props) this.squares[Math.min(N - 1, Math.max(0, Math.floor(p.y / Z))) * N + Math.min(N - 1, Math.max(0, Math.floor(p.x / Z)))].push(p as Prop); }
    const x0 = Math.max(0, Math.floor((r.ox - 170) / Z)), x1 = Math.min(N - 1, Math.floor((r.ox + r.w + 170) / Z)), y0 = Math.max(0, Math.floor((r.oy - 40) / Z)), y1 = Math.min(N - 1, Math.floor((r.oy + r.h + 260) / Z));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) yield* this.squares[j * N + i];
  }
  private drawLook(c: CanvasRenderingContext2D, x: number, y: number, l: HeroLook) {
    if (l.shadow !== false) { c.fillStyle = "#0b0c1688"; pixOval(c, x, y, 8, 3, c.fillStyle as string); }
    c.save(); c.translate(x, y - (l.lift ?? 0)); if (l.flip) c.scale(-1, 1); c.drawImage(l.img, -l.ax, -l.ay); c.restore();
    this.front.stand(l.img, l.flip ? x + l.ax - l.img.width : x - l.ax, y - (l.lift ?? 0) - l.ay, y, l.flip);
  }
  /** Somebody on their own two feet: the shadow and the picture of this moment. */
  private drawStray(c: CanvasRenderingContext2D, x: number, y: number, look: Appearance, view: View, flip: boolean, [anim, at]: [WAnim, number], wind: number) {
    c.fillStyle = "#0b0c1688"; pixOval(c, x, y, 10, 3.5, c.fillStyle as string);
    const img = figureAt(look, view, anim, at, anim === "idle" ? windOn(look, wind, flip, at) : 0); if (!img) return;
    c.save(); c.translate(x, y - AV_FOOT); if (flip) c.scale(-1, 1); c.drawImage(img, -AV_W / 2, 0); c.restore();
    this.front.stand(img, x - AV_W / 2, y - AV_FOOT, y, flip);
  }
  private prints: Prints | null = null;
  private *onFoot() { if (!this.skate.on) yield this; for (const o of this.net?.others.values() ?? []) if (!o.ride) yield o; for (const p of this.folk?.people ?? []) if (p.mode === "walk") yield p; }
  private front = new Front(); // who hides what shines behind them
  draw(r: Renderer, dt: number) {
    this.front.begin();
    this.skate.aim(r); this.spotter.aim(r);
    underMoon(r.full); r.ground();
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    this.prints ??= new Prints(this.map); this.prints.step(dt, this.onFoot()); this.prints.draw(c, X, Y, (x, y, m) => r.onScreen(x, y, m)); // the trails in snow, sand and mud belong to the ground
    for (const s of this.systems) s.floor?.(r);
    const list: { y: number; draw: () => void }[] = [];
    const glow: [HTMLCanvasElement, number, number, number, number][] = [];
    for (const p of this.around(r)) {
      const still = propSprite(p as Prop), x0 = p.x - still.ax - r.ox, y0 = p.y - still.ay - r.oy; if (x0 > r.w || y0 > r.h || x0 + still.img.width < 0 || y0 + still.img.height < 0) continue;
      const s = this.life.sky.bend(p as Prop, still); // plants give way to the wind
      if (s.emit) glow.push([s.emit, X(p.x - s.ax), Y(p.y - s.ay), Y(p.y), !r.full ? 1 : p.light ? this.moonlight.burns(p.x, p.y + p.light.y, p.light.y < -11) : 1 - 0.7 * this.moonlight.front(p.x, p.y)]); // windows go down for a moment as the stroke of the bell passes
      // Whoever walks behind a tree or a house stays visible: what stands in front of them turns to glass for as long.
      const hides = p.y > this.y + 2 && still.img.height > 44 && this.x > p.x - still.ax + 8 && this.x < p.x - still.ax + still.img.width - 8 && this.y - 20 > p.y - still.ay + 4 && this.y - 26 < p.y && this.life.covers(p as Prop, this.x, this.y - 20), f = this.glass.get(p as Prop) ?? 1;
      if (hides || f < 1) { const n = hides ? Math.max(0.34, f - dt * 4) : Math.min(1, f + dt * 3); if (n >= 1) this.glass.delete(p as Prop); else this.glass.set(p as Prop, n); }
      const a = this.glass.get(p as Prop) ?? 1;
      list.push({ y: p.y, draw: () => { if (a < 1) c.globalAlpha = a; c.drawImage(s.img, X(p.x - s.ax), Y(p.y - s.ay)); if (a < 1) c.globalAlpha = 1; } });
    }
    // Sealed gates: a moving energy veil in the opening, chains and padlock on top.
    for (const st of this.stations) {
      if ((st.id !== "depths" && st.id !== "arena") || !r.onScreen(st.x, st.y - 60, 120)) continue;
      const red = st.id === "arena", open = !st.soon, chains = propSprite({ kind: "gate", x: 0, y: 0, r: 0, variant: red ? 11 : 10 } as Prop);
      list.push({ y: st.y + 0.5, draw: () => {
        const ox = X(st.x - 26), oy = Y(st.y - 80);
        for (let i = 0; i < 52; i += 2) {
          const wave = Math.sin(this.t * 3 + i * 0.35) * 0.5 + 0.5, h = 72;
          c.fillStyle = red && open ? (wave > 0.6 ? "#ffd27a" : "#4a2a0c") : red ? (wave > 0.6 ? "#ff5a3a" : "#7a1a1a") : open ? (wave > 0.6 ? "#7aff9a" : "#0e2a1c") : (wave > 0.6 ? "#8a4aff" : "#2a1a5a");
          c.globalAlpha = 0.35 + wave * 0.45;
          const top = Math.round((Math.sin(this.t * 2 + i * 0.6) * 0.5 + 0.5) * 18);
          c.fillRect(ox + i, oy + top, 2, h - top);
        }
        c.globalAlpha = 1;
        if (!open) c.drawImage(chains.img, X(st.x - chains.ax), Y(st.y - 82)); // an opened gate has dropped its chains
      } });
    }
    // Statues: the species figure on its plinth; those still asleep are stone.
    for (const st of this.stations) {
      if (st.id !== "statue" || !r.onScreen(st.x, st.y, 60)) continue;
      const sp = st.species!, open = this.unlocked.has(sp), frames = speciesAtlas(sp).frames.idle;
      const img = open ? frames[Math.floor(this.t * 6 + SPECIES_IDS.indexOf(sp)) % frames.length] : stoneOf(sp);
      list.push({ y: st.y + 1, draw: () => {
        c.drawImage(img, X(st.x - SP_W / 2), Y(st.y - 12 - SP_FOOT));
        if (!open) { drawStir(c, sp, X(st.x - SP_W / 2), Y(st.y - 12 - SP_FOOT), this.stir[sp] ?? 0); drawSleep(c, sp, X(st.x), Y(st.y - 12 - SP_FOOT), this.t + SPECIES_IDS.indexOf(sp) * 0.7); }
        if (this.selected === sp) { c.strokeStyle = "#ffd25c"; c.lineWidth = 1; c.strokeRect(X(st.x - 15) + 0.5, Y(st.y - 3) + 0.5, 30, 4); }
      } });
    }
    for (const p of this.yard) if (r.onScreen(p.x, p.y, 40)) list.push({ y: p.y, draw: () => {
      c.fillStyle = "#0b0c1688"; pixOval(c, X(p.x), Y(p.y), 9, 3.5, c.fillStyle as string);
      const fly = PAL_FLIES[p.id]; drawPal(c, X(p.x), Y(p.y), p.id, p.moving || fly ? Math.floor(p.t * (fly ? 10 : 8)) % 6 : 0, p.face, fly ? 14 + Math.sin(p.t * 3) * 2 : 0);
    } });
    for (const n of this.named) {
      if (!r.onScreen(n.x, n.y, 40)) continue;
      // They look at whoever comes to them, and wave once.
      const dx = this.x - n.x, d = Math.hypot(dx, this.y - n.y); if (d < 80) n.hi ??= n.t; else if (d > 170) n.hi = undefined;
      const view: View = d < 110 && Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(this.y - n.y) * 0.8 ? "side" : "front", flip = view === "side" ? dx < 0 : n.flip, hi = n.hi === undefined ? 9 : n.t - n.hi;
      list.push({ y: n.y, draw: () => this.drawStray(c, X(n.x), Y(n.y), NPC_LOOKS[n.npc.id], view, flip, hi < 1.3 ? ["wave", hi] : doing(n.t, false, null), this.life.sky.wind(n.x, n.y)) });
    }
    // A lantern boat drifts along the canal.
    const boatX = (HUB_X0 - 4) * TILE + ((this.t * 22) % ((128) * TILE)), boatY = (HUB_Y0 + 68) * TILE;
    if (r.onScreen(boatX, boatY, 60)) {
      const b = boatSprite();
      list.push({ y: boatY - 40, draw: () => {
        // The boat passes under the three bridges (hub columns 18, 57, 96, six tiles wide): clip those spans away.
        c.save();
        c.beginPath();
        let from = X(boatX - 40);
        for (const bx of [18, 57, 96]) {
          const s = X((HUB_X0 + bx) * TILE), e = X((HUB_X0 + bx + 6) * TILE);
          if (s > from) c.rect(from, 0, s - from, c.canvas.height);
          from = Math.max(from, e);
        }
        c.rect(from, 0, Math.max(0, X(boatX + 40) - from), c.canvas.height);
        c.clip();
        c.drawImage(b.img, X(boatX - b.ax), Y(boatY + 4 - b.ay + Math.round(Math.sin(this.t * 2) * 1)));
        c.restore();
      } });
    }
    // Other players: their own avatars, a white name tag (townsfolk get a grey dot), a bounce while they dance.
    for (const o of this.net?.others.values() ?? []) {
      if (!r.onScreen(o.x, o.y, 40)) continue;
      if (o.ride) { const ride = o.ride; list.push({ y: o.y, draw: () => this.skate.drawOther(c, X(o.x), Y(o.y), o.look, ride, o.flip) }); continue; }
      const rests = o.moving ? null : this.spotter.seated(o.x, o.y, o.look) ?? this.fishing.seated(o.x, o.y, o.look); if (rests) { list.push({ y: o.y, draw: () => this.drawLook(c, X(o.x), Y(o.y), rests) }); continue; }
      const ax = Math.abs(o.tx - o.x), up = o.ty - o.y, view: View = !o.moving ? "front" : Math.abs(up) > ax * 1.25 + 0.5 ? (up < 0 ? "back" : "front") : "side";
      list.push({ y: o.y, draw: () => this.drawStray(c, X(o.x), Y(o.y), o.look, view, o.flip && view === "side", doing(o.t, o.moving, o.emote), this.life.sky.wind(o.x, o.y)) });
    }
    let as: HeroLook | null = null; if (!this.skate.on) for (const s of this.systems) if ((as = s.hero?.() ?? null)) break;
    if (as) { const look = as; list.push({ y: this.y, draw: () => this.drawLook(c, X(this.x), Y(this.y), look) }); }
    else if (!this.skate.on) list.push({ y: this.y, draw: () => this.drawStray(c, X(this.x), Y(this.y), this.look, this.view, this.flip, doing(this.t, this.moving, this.myEmote), this.life.sky.wind(this.x, this.y)) });
    warmFigure(this.look); // the rest of your own moves, with what is left of the painter's time
    for (const s of this.systems) s.things?.(r, (y, draw) => list.push({ y, draw }));
    list.sort((a, b) => a.y - b.y);
    r.under();
    for (const d of list) d.draw();
    r.occluders.length = r.shocks.length = 0; r.low = this.lowFx; r.lift = 1.35;
    if (r.full) {
      for (const o of [this, ...(this.net?.others.values() ?? []), ...this.named.map((n) => n.npc && this.stations.find((s) => s.id === n.npc.station)).filter((s) => !!s)]) r.occluders.push({ x: o.x, y: o.y - 1, r: 7, h: 58, w: 24 });
      for (const p of this.around(r)) if (r.onScreen(p.x, p.y, 90)) { const s = propSprite(p); if (p.r > 0 || s.ay > 12) r.occluders.push({ x: p.x, y: p.y - (p.r > 0 ? 3 : 1), r: p.kind === "lamp" ? 4 : Math.min(16, p.r), h: s.ay, w: Math.max(s.ax, s.img.width - s.ax) }); }
    }
    // Labels: big stations always; the one you stand at has its plate with name and key instead (game/spots), and so do statues.
    for (const s of this.stations) {
      if (!r.onScreen(s.x, s.y, 80)) continue;
      if (s.id === "statue" || this.near === s) continue;
      // Stations run by a named NPC show that NPC's name tag instead.
      if (this.named.some((n) => n.npc.station === s.id)) continue;
      const text = s.label.toUpperCase(); // a shut gate says so in its name
      const w = text.length * 4;
      const y = Y(s.y) - (s.id === "portal" ? 150 : s.id === "depths" || s.id === "arena" ? 136 : s.id === "shelter" ? 78 : 46);
      ctxText(c, text, X(s.x) - w / 2 + 1, y + 1, "#16121f");
      ctxText(c, text, X(s.x) - w / 2, y, s.soon || s.shut ? "#8a8aa0" : "#c8c0d8");
    }
    const lights: GpuLight[] = this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r)).map((l) => ({ ...l, a: 0.95 }));
    const edge = this.bump.lamp(this.col); if (edge) lights.push(edge);
    // One's own light: out in the wild it is all there is, under the lamps of the town it would only wash out the face.
    const lit = lights.reduce((m, l) => Math.max(m, 1 - Math.hypot(l.x - this.x, l.y - this.y) / (l.r + 40)), 0); this.own += (0.5 - Math.min(1, lit * 1.6) * 0.3 - this.own) * 0.06;
    lights.push({ x: this.x, y: this.y - 12, r: 80, color: "#b8c4ff", a: this.own, own: true });
    if (r.onScreen(boatX, boatY, 80)) lights.push({ x: boatX + 5, y: boatY - 10, r: 60, color: "#ff9a4a", a: 0.9 });
    for (const st of this.stations) if ((st.id === "depths" || st.id === "arena") && r.onScreen(st.x, st.y - 60, 200)) lights.push({ x: st.x, y: st.y - 60, r: 170 + Math.sin(this.t * 2.5) * 20, color: gateGlow(st), a: 1 });
    lights.push({ x: (HUB_X0 + 75.5) * TILE, y: (HUB_Y0 + 28.4) * TILE - 20, r: 84, color: "#8ae8ff", a: 0.9, own: true }); // the records screen shines by itself
    for (const s of this.systems) s.lights?.(r, (l) => lights.push(l));
    const amb = this.life.sky.ambient(clockAmbient()), now = new Date(), wet = this.life.sky.wetAt(this.x, this.y);
    const hour = now.getHours(); if (hour !== this.oclock) { if (this.oclock >= 0) this.bell.toll(); this.oclock = hour; } // the town's bell strikes the hour
    if (this.bell.struck !== this.rung) { if (this.rung >= 0) this.moonlight.ring0(this.bell.x, this.bell.y); this.rung = this.bell.struck; } if (r.full) this.moonlight.lamps(lights);
    if (r.full) { this.paces.step(dt, [this, ...(this.net?.others.values() ?? [])].filter((q) => r.onScreen(q.x, q.y, 20)), null); this.moonlight.air.paces = this.paces.list; } // rings where somebody walks through a puddle
    r.quiet = 0.6; r.grade = this.life.sky.grade(); r.lighting(amb, lights, r.full ? this.moonlight.step(dt, { sky: wet > 0.5 ? "rain" : "clear", hour: hour % 13, bell: this.bell, amb: rgb01(amb), x: this.x, y: this.y, calm: settings.calmFlash, wet: Math.max(0.35, wet), pours: this.life.sky.rain, mist: this.life.sky.banks(), lift: 1.3 }) : undefined, true); // nobody fights here: the land may speak up more than a street does
    r.emissive();
    c.globalCompositeOperation = "lighter";
    for (const [img, gx, gy, foot, a] of glow) { c.globalAlpha = 0.75 * a; c.drawImage(this.front.seen(img, gx, gy, foot), gx, gy); }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    // The plaza is always wet from a soft rain: every lamp throws its streak on the stones.
    if (!r.full || r.low) this.weather.reflections(c, r, this.map, this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r) && this.life.sky.wetAt(l.x, l.y) > 0.5), this.t);
    this.bump.draw(c, X, Y, this.col, this);
    this.amb.glow(c, r, this.map, this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r)), this.t);
    if (this.arrival > 0) { c.globalAlpha = this.arrival; c.drawImage(r.glow("#c39bff", 60), X(this.x) - 60, Y(this.y) - 72); }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    this.setPieces(r, dt);
    // Sealed gates glow: shimmer over the veil, embers rising, cracks in the ground.
    c.globalCompositeOperation = "lighter";
    for (const st of this.stations) {
      if ((st.id !== "depths" && st.id !== "arena") || !r.onScreen(st.x, st.y - 80, 150)) continue;
      const col = gateGlow(st), pulse = 0.6 + Math.sin(this.t * 2.5) * 0.25;
      c.globalAlpha = 0.5 * pulse; c.drawImage(r.glow(col, 48), X(st.x) - 64, Y(st.y - 48) - 64, 128, 128);
      // A short pillar of light over the keystone: bold at the stone, frayed out long before the bridges. Runes rise in it.
      const top = Y(st.y - 112), mid = X(st.x);
      for (let j = 0; j < 56; j++) {
        const q = Math.min(3, Math.floor((j / 56) * 4 + (j & 1 ? 0.35 : 0))), hw = Math.round(6 - j / 14), a = [0.52, 0.36, 0.2, 0.09][q] * pulse;
        c.globalAlpha = a; c.fillStyle = col; c.fillRect(mid - hw, top - j, hw * 2, 1); if (hw > 2) { c.globalAlpha = a * 0.7; c.fillStyle = "#ffffff"; c.fillRect(mid - hw + 2, top - j, hw * 2 - 4, 1); }
      }
      for (let i = 0; i < 4; i++) { const ph = (this.t * 0.2 + i * 0.25) % 1, x = mid + Math.round(Math.sin(i * 2.1 + this.t * 0.8) * 6), y = top - Math.round(ph * 58); c.globalAlpha = Math.min(1, (1 - ph) * 1.6) * 0.9; c.fillStyle = "#ffffff"; c.fillRect(x - 1, y - 2, 3, 1); c.fillRect(x, y - 2, 1, 5); c.fillRect(x + (i & 1 ? 1 : -1), y + 1, 1, 1); }
      // Runes orbiting the arch.
      for (let i = 0; i < 8; i++) {
        const a = this.t * 0.6 + (i / 8) * Math.PI * 2, rx = X(st.x + Math.cos(a) * 62), ry = Y(st.y - 70 + Math.sin(a) * 40);
        c.globalAlpha = 0.55 + 0.4 * Math.sin(this.t * 3 + i); c.fillStyle = col;
        c.fillRect(rx - 1, ry - 3, 3, 1); c.fillRect(rx, ry - 3, 1, 6); c.fillRect(rx - 2, ry + 1, 2, 1); c.fillRect(rx + 1, ry - 1, 2, 1);
      }
      for (let i = 0; i < 18; i++) {
        const ph = (this.t * 0.35 + i * 0.137) % 1, ex = st.x - 40 + ((i * 29) % 80) + Math.sin(this.t + i) * 4;
        c.globalAlpha = (1 - ph) * 0.9; c.fillStyle = i % 3 ? col : "#ffffff";
        c.fillRect(X(ex), Y(st.y - 6 - ph * 120), 1 + (i % 2), 1 + (i % 2));
      }
      c.globalAlpha = 0.6 * pulse; 
      for (let k = -1; k <= 1; k += 2) pixPath(c, [{ x: X(st.x + k * 10), y: Y(st.y + 2) }, { x: X(st.x + k * 30), y: Y(st.y + 10) }, { x: X(st.x + k * 44), y: Y(st.y + 9) }], 1, col);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    for (const s of this.systems) s.glow?.(r, dt);
    for (const s of this.systems) if (!this.quiet || s !== this.spotter) s.labels?.(r);
    // Names and speech, drawn last so they stay readable.
    for (const n of this.named) {
      if (!r.onScreen(n.x, n.y, 60)) continue;
      const tag = `${n.npc.name.toUpperCase()} - ${n.npc.title.toUpperCase()}`, w = tag.length * 4, ty = this.spotter.tagLow(r, n.x, n.y, crownOf(NPC_LOOKS[n.npc.id]), w) - 6;
      ctxText(c, tag, X(n.x) - w / 2 + 1, ty + 1, "#16121f");
      ctxText(c, tag, X(n.x) - w / 2, ty, "#ffd25c");
      const life = 2.6 + (n.line?.length ?? 0) / 14; if (n.line && n.lt < life) bubble(c, X(n.x), this.spotter.aboveSign(X(n.x), ty - 4), n.line, { alpha: Math.min(1, (life - n.lt) * 4), shown: Math.floor(n.lt * 46) + 1 });
    }
    for (const o of this.net?.others.values() ?? []) {
      if (!r.onScreen(o.x, o.y, 60)) continue;
      const tag = o.name.toUpperCase(), w = tag.length * 4, top = Y(o.y) - crownAt(o.ride);
      ctxText(c, tag, X(o.x) - w / 2 + 1, top - 5, "#16121f"); ctxText(c, tag, X(o.x) - w / 2, top - 6, "#ffffff");
      if (o.emote) emote(c, X(o.x), top - 16, o.emote.e, o.emote.life, this.t);
      if (o.say) bubble(c, X(o.x), top - (o.emote ? 26 : 10), o.say.text, Math.min(1, o.say.life * 2));
    }
    const mine = Y(this.y) - crownAt(this.skate.on ? this.skate : null);
    if (this.myEmote) emote(c, X(this.x), mine - 6, this.myEmote.e, this.myEmote.life, this.t);
    if (this.mySay) bubble(c, X(this.x), mine - (this.myEmote ? 16 : 2), this.mySay.text, Math.min(1, this.mySay.life * 2));
    r.vignette();
    for (const s of this.systems) s.over?.(r, dt);
    r.present();
  }
}

/** How far above the ground a head ends: a name and a word go up with whoever jumps on a board. */
export const crownAt = (ride: { z: number } | null) => AV_TOP + (ride ? DECK_TOP + Math.round(ride.z) : 0);
/** What somebody does right now, and since when: on the move, showing a feeling, or standing about with a small gesture now and then. */
const SHOWN: Record<string, WAnim> = { wave: "wave", dance: "dance", gg: "cheer", laugh: "cheer", heart: "gesture" };
function doing(t: number, moving: boolean, e: { e: string; life: number } | null): [WAnim, number] {
  if (moving) return ["run", t]; if (e && SHOWN[e.e]) return [SHOWN[e.e], 2.5 - e.life];
  const u = t % 13; return u > 11.75 ? ["gesture", u - 11.75] : ["idle", t];
}
// The Undercity's light follows the real clock: deep blue at night, purple at dusk and dawn.
function clockAmbient() {
  const h = new Date().getHours();
  return h >= 21 || h < 5 ? "#4a5288" : h < 8 || h >= 18 ? "#6a5a8e" : "#6e78a0";
}
// Emotes over a player's head, pixel-drawn: a waving hand, a beating heart, HAHA, music notes, GG, an anger mark.
function emote(c: CanvasRenderingContext2D, x: number, y: number, e: string, life: number, t: number) {
  c.globalAlpha = Math.min(1, life * 3);
  const px = (dx: number, dy: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, h); };
  const word = (s: string, col: string) => { const w = s.length * 4; ctxText(c, s, x - w / 2 + 1, y - 2, "#16121f"); ctxText(c, s, x - w / 2, y - 3, col); };
  if (e === "heart") { const k = Math.sin(t * 8) > 0 ? 1 : 0; px(-4 - k, -4, 3 + k, 3, "#ff4f7a"); px(1, -4, 3 + k, 3, "#ff4f7a"); px(-4 - k, -2, 8 + k * 2, 2, "#ff4f7a"); px(-3, 0, 6, 2, "#ff4f7a"); px(-1, 2, 2, 1, "#ff4f7a"); px(-3, -3, 1, 1, "#ffd0dc"); }
  else if (e === "wave") { const k = Math.round(Math.sin(t * 12) * 2); px(-2 + k, -5, 5, 6, "#f0d8b0"); for (let i = 0; i < 4; i++) px(-2 + k + i, -8, 1, 3, "#f0d8b0"); px(3 + k, -3, 2, 1, "#f0d8b0"); }
  else if (e === "laugh") word("HAHA", "#ffd25c");
  else if (e === "gg") word("GG", "#8cf05a");
  else if (e === "dance") { for (let i = 0; i < 2; i++) { const ph = (t * 0.8 + i * 0.5) % 1; c.globalAlpha = Math.min(1, life * 3) * (1 - ph); ctxText(c, "#", x - 6 + i * 8, y - Math.round(ph * 10), i ? "#5af0ff" : "#ff4fd8"); } }
  else if (e === "angry") { px(-4, -5, 2, 3, "#ff3a3a"); px(2, -5, 2, 3, "#ff3a3a"); px(-4, 0, 2, 3, "#ff3a3a"); px(2, 0, 2, 3, "#ff3a3a"); }
  c.globalAlpha = 1;
}
// The emote as a small pixel picture for the emote bar buttons.
const emoteIcons = new Map<string, string>();
export function emoteIcon(e: string): string {
  let url = emoteIcons.get(e);
  if (url) return url;
  const cv = document.createElement("canvas");
  cv.width = 20; cv.height = 16;
  const c = pen(cv);
  emote(c, 10, 10, e, 9, 0.2);
  url = cv.toDataURL();
  emoteIcons.set(e, url);
  return url;
}
