// Fishing at Rope's End. One throws beside a shadow, waits, and then the line is a bell rope: whatever hangs on it sends its
// beat up to the tip of the rod as beads of light, and one pulls at the moment a bead arrives. No bars and no numbers: the
// water, the line and the figure show everything. Only looks, a book and a tank come of it (data/fish); no run is touched.
import { sitPose } from "../gfx/spotart";
import { ACT_N, actHand, actPose, type Act } from "../gfx/actart";
import { along, bucketSprite, drawRod, fishPortrait, floatSprite, holeSprite, linePath, miniFish, oval, plot, rodPath, shadeSprite, TANK_H, TANK_W, tankSprite, wriggle } from "../gfx/fishart";
import { EARLY, FISH, FISH_OF, fishCount, fishOf, floatOf, hasFish, keep, LATE, LOST, sizeOf, wellKnown, type Fish, type Shade, type WaterId } from "../data/fish";
import type { GpuLight } from "../gfx/gpu";
import type { Renderer } from "../gfx/renderer";
import { HOLE, WHEEL } from "../world/harbour";
import { idx, T, TILE, type Prop } from "../world/map";
import type { Spot } from "../world/places";
import type { Hub, HubSystem } from "./hub";
import type { HeroLook, Host, Usable } from "./spots";
import { tagText } from "../gfx/speech";

type P = [number, number];
const TAU = Math.PI * 2, IDS: WaterId[] = ["canal", "stream", "sea", "marsh", "ice"], smooth = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };
/** How long a bead of light takes up the line, how far off a pull may be, and how close it has to be to ring. */
export const BEAD = { way: 0.95, near: 0.17, true: 0.075 };
/** One that swims under the planks. */
type Swimmer = { shade: Shade; x: number; y: number; a: number; v: number; turn: number; t: number; shy: number; id?: string };
type Phase = "aim" | "throw" | "wait" | "fight" | "land" | "show" | "in";
type Trip = {
  s: Spot; water: WaterId; phase: Phase; t: number; face: 1 | -1; ice: boolean;
  /** Where the float is or will be. */
  x: number; y: number; ax: number; ay: number;
  /** Who is interested, how often it still tastes, when it does something next. */
  who: Swimmer | null; tastes: number; next: number; dip: number; bite: number; quiet: number;
  fish: Fish | null; cm: number; beads: { t: number; gone?: boolean }[]; n: number; gap: number; got: number; out: number; pull: number; ring: number; side: number;
  back: number; note: number; fresh: boolean; record: boolean; act: Act; j: number;
};
/** The middle of the water one can reach, seen from the feet, and how far around it. */
const REACH = { x: 78, y: 6, rx: 52, ry: 30 };

export class Fishing implements HubSystem {
  trip: Trip | null = null;
  private t = 0; private rings: { x: number; y: number; t: number; r: number }[] = []; private drops: { x: number; y: number; vx: number; vy: number; t: number; floor: number }[] = []; private pops: { x: number; y: number; t: number; text: string; col: string }[] = [];
  private pools = new Map<string, Swimmer[]>(); private spots: Spot[]; private tank: { x: number; y: number }; private tanked: { id: string; x: number; y: number; v: number; d: number; t: number }[] = [];
  private away = 0;
  constructor(private hub: Hub, private host: () => Host) {
    this.spots = hub.spots.filter((s) => s.kind === "fish"); const g = hub.stations.find((s) => s.id === "shelter")!;
    // A big tank stands beside the garden of the Shelter; whatever was caught first of its kind lives there.
    this.tank = { x: g.x - 176, y: g.y + 82 }; for (const [dx, dy] of [[-176, 82], [128, 34], [-132, 58], [0, 92]]) { const x = g.x + dx, y = g.y + dy; let ok = true; for (let i = -3; i <= 3 && ok; i++) for (let j = -1; j <= 1 && ok; j++) ok = !hub.col.circleBlocked(x + i * 16, y + j * 10, 6); if (ok) { this.tank = { x, y }; break; } }
    hub.col.stamp({ kind: "w_tank" as Prop["kind"], x: this.tank.x, y: this.tank.y, w: TANK_W - 6, h: 12, r: 0, variant: 0 } as Prop, 1);
  }
  get busy() { return !!this.trip; }
  private get w() { return this.host().world(); }
  private water(x: number, y: number) { return this.hub.map.tiles[idx(Math.floor(x / TILE), Math.floor(y / TILE))] === T.Water; }
  private at(s: Spot): P { return s.region && s.n === 4 ? [HOLE.x, HOLE.y] : [s.x + (s.face ?? 1) * REACH.x, s.y + REACH.y]; }
  private ring(x: number, y: number, r = 9) { this.rings.push({ x, y, t: 0, r }); }
  private splash(x: number, y: number, n: number, v = 60) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.35 + Math.random() * 0.65); this.drops.push({ x, y, vx: Math.cos(a) * q * 0.7, vy: -Math.abs(Math.sin(a)) * q - v * 0.4, t: 0, floor: y + (Math.random() - 0.3) * 6 }); } }
  private pop(text: string, col = "#ffe27a", x = this.hub.x, y = this.hub.y - 66) { this.pops = this.pops.filter((q) => q.y !== y || q.t > 0.4); this.pops.push({ x, y, text: text.toUpperCase(), col, t: 0 }); }

  // ---------------------------------------------------------------- who swims there
  private shoal(s: Spot): Swimmer[] {
    let l = this.pools.get(s.id); if (l) return l; l = []; this.pools.set(s.id, l); return l;
  }
  private stock(s: Spot, l: Swimmer[]) {
    const [cx, cy] = this.at(s), ice = s.n === 4, want: Shade[] = ["small", "small", "small", "broad", "broad", "long"], have = (k: Shade) => l.filter((q) => q.shade === k).length;
    if ((this.bare.get(s.id) ?? 0) <= this.t) want.push("still");
    if (wellKnown(this.w, IDS[s.n ?? 0]) && this.great !== "gone") want.push("toll");
    for (const k of new Set(want)) if (have(k) < want.filter((q) => q === k).length) {
      for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()), x = cx + Math.cos(a) * r * (ice ? 60 : REACH.rx + 14), y = cy + Math.sin(a) * r * (ice ? 24 : REACH.ry + 6); if (!ice && !this.water(x, y)) continue; if (k === "still" && (Math.hypot(x - cx, (y - cy) * 1.6) > REACH.rx * 0.8)) continue; l.push({ shade: k, x, y, a, v: 0, turn: 0, t: Math.random() * 9, shy: 0 }); break; }
    }
  }
  /** What lay on the ground is gone for a while once it has been picked up. */
  private bare = new Map<string, number>();
  /** The great one stays away for a while after it has been met. */
  private great: "here" | "gone" = "here"; private greatT = 0;
  private swim(q: Swimmer, s: Spot, dt: number) {
    q.t += dt; q.shy = Math.max(0, q.shy - dt); if (q.shade === "still") return; const [cx, cy] = this.at(s), ice = s.n === 4, rx = ice ? 60 : REACH.rx + 16, ry = ice ? 24 : REACH.ry + 8;
    if ((q.turn -= dt) < 0) { q.turn = 1 + Math.random() * 2.6; q.v = (q.shade === "small" ? 16 : q.shade === "toll" ? 9 : 12) * (0.6 + Math.random() * 0.8); q.a += (Math.random() - 0.5) * 1.5; }
    const far = Math.hypot((q.x - cx) / rx, (q.y - cy) / ry); if (far > 1) { const to = Math.atan2(cy - q.y, cx - q.x); let d = to - q.a; d = Math.atan2(Math.sin(d), Math.cos(d)); q.a += d * dt * 2.4; }
    this.go(q, q.a, q.shy > 0 ? 70 : q.v, dt, ice);
  }
  private go(q: Swimmer, a: number, v: number, dt: number, ice: boolean) { const x = q.x + Math.cos(a) * v * dt, y = q.y + Math.sin(a) * v * 0.7 * dt; if (ice || this.water(x + Math.cos(a) * 8, y + Math.sin(a) * 6)) { q.x = x; q.y = y; } else q.a += dt * 5; }

  // ---------------------------------------------------------------- the key
  /** While somebody fishes the key belongs to the rod. */
  takes(): Usable | null {
    const f = this.trip, h = this.hub; if (!f) return null; const say = f.phase === "aim" ? "Throw" : f.phase === "fight" ? "Pull on the beat" : f.phase === "show" ? "Let it go and throw again" : f.phase === "wait" ? (f.bite > 0 ? "Now!" : "Wait for the bite") : f.phase === "in" ? "Reel it in" : f.phase === "land" ? "Here it comes" : "Out it goes";
    const hint = f.phase === "aim" ? "Move the ring next to a shadow. Walk back to land to put the rod away." : f.phase === "fight" ? "Pull when a bead of light reaches the tip of the rod." : ""; return { id: "rod", x: h.x, y: h.y, name: f.s.name, use: say, hint, quiet: true, act: () => this.press() };
  }
  start(s: Spot) {
    const h = this.hub; if (this.trip || h.skate.on) h.skate.stow(true); const face = (s.face ?? 1) as 1 | -1, [cx, cy] = this.at(s);
    h.spotter.drop(); h.spotter.acts.to([[s.x, s.y]], () => {
      h.view = "side"; h.flip = face < 0; this.host().play("rattle"); this.away = 0;
      this.trip = { s, water: IDS[s.n ?? 0], phase: "aim", t: 0, face, ice: s.n === 4, x: cx, y: cy, ax: cx, ay: cy, who: null, tastes: 0, next: 0, dip: 0, bite: 0, quiet: 0, fish: null, cm: 0, beads: [], n: 0, gap: 0, got: 0, out: 0, pull: 0, ring: 0, side: 0, back: 0, note: 0, fresh: false, record: false, act: "rod", j: 0 };
      if (this.trip.ice) this.cast(); h.spotter.view(this.trip?.ice ? face * 24 : face * 58, innerHeight > innerWidth ? 74 : 14);
    });
  }
  stop() { if (!this.trip) return; this.trip = null; this.hub.spotter.view(0, 0); this.host().read(null); this.host().play("sit"); }
  private set(p: Phase) { const f = this.trip!; f.phase = p; f.t = 0; }
  private cast() { const f = this.trip!; f.who = null; f.fish = null; f.bite = 0; f.dip = 0; f.beads = []; this.set("throw"); this.host().play("whoosh"); }
  /** The key. What it means depends on what the line is doing. */
  press() {
    const f = this.trip; if (!f) return; const H = this.host();
    if (f.phase === "aim" && f.t > 0.15) { this.cast(); return; }
    if (f.phase === "show" && f.t > 0.5) { H.read(null); if (f.ice) this.cast(); else this.set("aim"); return; }
    if (f.phase === "wait" && f.t > 0.3) {
      if (f.bite > 0) { this.hook(); return; }
      if (f.who && f.next < 9 && (f.dip > 0 || Math.hypot(f.who.x - f.x, f.who.y - f.y) < 16)) { f.who.shy = 1.6; f.who.a = Math.atan2(f.who.y - f.y, f.who.x - f.x); this.pop(EARLY[Math.floor(Math.random() * EARLY.length)], "#cfe0ff"); }
      this.reel(); return;
    }
    if (f.phase === "fight") this.tug();
  }
  /** The line comes in without anything on it. */
  private reel() { const f = this.trip!; f.who = null; f.pull = 1; this.set("in"); this.host().play("lens"); }
  private hook() {
    const f = this.trip!, q = f.who!, own = fishOf(f.water).find((x) => x.shade === q.shade)!; f.fish = own; f.cm = sizeOf(own, Math.random(), Math.random()); f.bite = 0; f.beads = []; f.n = 0; f.gap = 0.35; f.got = 0; f.out = 0; f.pull = 1; f.ring = 0; f.note = 0; f.back = 0;
    this.set("fight"); this.host().play("splash"); this.splash(f.x, f.y, 14, 70); this.ring(f.x, f.y, 16);
  }
  /** A pull: clean when a bead is at the tip, and it rings when it is exactly there. */
  private tug() {
    const f = this.trip!, H = this.host(), b = f.beads.filter((q) => !q.gone).sort((a, c) => Math.abs(a.t - BEAD.way) - Math.abs(c.t - BEAD.way))[0], off = b ? Math.abs(b.t - BEAD.way) : 9; f.pull = 1;
    if (off <= BEAD.near) { b.gone = true; const ring = off <= BEAD.true; f.got += ring ? 1.5 : 1; f.ring = ring ? 1 : 0.55; H.play(`note:${f.note++ % 7}`); if (ring) H.play("star"); this.splash(f.x, f.y, ring ? 8 : 4, 46); if (f.got >= f.fish!.pulls) this.land(); return; }
    this.slack(); H.play("slip");
  }
  /** It takes some line. After four of those it has all of it. */
  private slack() { const f = this.trip!; f.out++; f.back = 1; if (f.out < 4) return; const q = f.who!; q.shy = 2.4; q.a = Math.atan2(q.y - this.hub.y, q.x - this.hub.x); this.pop(LOST[Math.floor(Math.random() * LOST.length)], "#cfe0ff"); this.splash(f.x, f.y, 10); this.reel(); }
  private land() {
    const f = this.trip!, H = this.host(), id = f.fish!.id, l = this.shoal(f.s), i = l.indexOf(f.who!); if (i >= 0) l.splice(i, 1); f.who = null; if (f.fish!.shade === "still") this.bare.set(f.s.id, this.t + 50); if (f.fish!.shade === "toll") { this.great = "gone"; this.greatT = 90; for (const p of this.pools.values()) { const k = p.findIndex((q) => q.shade === "toll"); if (k >= 0) p.splice(k, 1); } }
    const r = keep(this.w, id, f.cm); f.fresh = r.fresh; f.record = r.record; H.changed(); this.splash(f.x, f.y, 24, 96); this.ring(f.x, f.y, 22); H.play("splash"); this.set("land");
  }
  private showCard() {
    const f = this.trip!, q = f.fish!, w = this.w, n = fishCount(w), H = this.host(), had = w.fish?.[q.id]?.[0] ?? 1, foot = f.fresh ? `New in the book: ${n} of ${FISH.length}.` : f.record ? "Your largest so far." : `The ${had}${had % 10 === 2 && had % 100 !== 12 ? "nd" : had % 10 === 3 && had % 100 !== 13 ? "rd" : had % 10 === 1 && had % 100 !== 11 ? "st" : "th"} of its kind.`;
    H.play(q.shade === "toll" ? "toll" : "found"); if (f.fresh) this.pop("New", "#ffe27a", this.hub.x, this.hub.y - 74 - fishPortrait(q.id).height); H.read({ kind: "fish", title: q.name, lines: [{ text: q.line }], foot: q.shade === "still" ? foot : `${f.cm} cm. ${foot}`, pic: fishPortrait(q.id) });
  }

  // ---------------------------------------------------------------- every step
  step(dt: number) {
    this.t += dt; const h = this.hub; for (const q of this.rings) q.t += dt; this.rings = this.rings.filter((q) => q.t < 1.1); for (const q of this.pops) q.t += dt; this.pops = this.pops.filter((q) => q.t < 1.9);
    for (const d of this.drops) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 230 * dt; } this.drops = this.drops.filter((d) => d.t < 1.4 && (d.vy < 0 || d.y < d.floor));
    if (this.great === "gone" && (this.greatT -= dt) <= 0) this.great = "here";
    for (const s of this.spots) if (Math.abs(s.x - h.x) < 460 && Math.abs(s.y - h.y) < 320) { const l = this.shoal(s); this.stock(s, l); for (const q of l) if (q !== this.trip?.who) this.swim(q, s, dt); }
    if (Math.abs(this.tank.x - h.x) < 420 && Math.abs(this.tank.y - h.y) < 320) this.fill(dt);
    const f = this.trip; if (!f) return; if (h.travel) { this.stop(); return; }
    f.t += dt; f.pull = Math.max(0, f.pull - dt * 2.6); f.ring = Math.max(0, f.ring - dt * 1.8); f.back = Math.max(0, f.back - dt * 1.6); f.dip = Math.max(0, f.dip - dt * 3);
    if (f.phase === "throw" && f.t >= 0.86) { this.set("wait"); this.host().play("cork"); this.ring(f.x, f.y, 14); this.splash(f.x, f.y, 6, 40); f.quiet = 0; f.next = 0.5; f.tastes = Math.floor(Math.random() * 3); for (const q of this.shoal(f.s)) if (q.shade !== "still" && Math.hypot(q.x - f.x, (q.y - f.y) * 1.4) < 9) { q.shy = 1.4; q.a = Math.atan2(q.y - f.y, q.x - f.x); } }
    else if (f.phase === "wait") this.wait(f, dt); else if (f.phase === "fight") this.fight(f, dt);
    else if (f.phase === "land" && f.t >= 0.75) { this.set("show"); this.showCard(); }
    else if (f.phase === "in" && f.t >= 0.5) { if (f.ice) { if (f.t >= 0.7) this.cast(); } else this.set("aim"); }
    this.pose(f);
  }
  private wait(f: Trip, dt: number) {
    if (f.bite > 0) { if ((f.bite -= dt) <= 0) { f.who!.shy = 1.8; f.who!.a = Math.random() * TAU; f.who = null; this.pop(LATE[Math.floor(Math.random() * LATE.length)], "#cfe0ff"); f.next = 1.4; } return; }
    if ((f.next -= dt) > 0 && !f.who) return;
    if (!f.who) { // the closest one that has noticed; what lies still has to be hit
      const l = this.shoal(f.s).filter((q) => q.shy <= 0), d = (q: Swimmer) => Math.hypot(q.x - f.x, (q.y - f.y) * 1.4), reach = f.ice ? 90 : 46 + f.t * 5, best = l.filter((q) => d(q) < (q.shade === "still" ? (f.ice ? 6 + f.t * 2 : 12) : reach)).sort((a, b) => (a.shade === "still" && !f.ice ? -40 : 0) + d(a) - ((b.shade === "still" && !f.ice ? -40 : 0) + d(b)))[0];
      if (!best) { f.next = 0.5; return; } f.who = best; f.next = 0.2; f.tastes = best.shade === "still" ? 0 : Math.floor(Math.random() * 3); return;
    }
    const q = f.who, d = Math.hypot(q.x - f.x, q.y - f.y), to = Math.atan2(f.y + 3 - q.y, f.x - q.x); if (q.shade === "still") { if (f.next < -0.7) this.bites(f); return; }
    let turn = to - q.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); q.a += turn * Math.min(1, dt * 5); q.t += dt;
    if (d > 9) { this.go(q, q.a, Math.min(26, 8 + d), dt, f.ice); if (d > 11) { f.next = 0.35; return; } }
    if (f.next > 0) return; if (f.tastes > 0) { f.tastes--; f.dip = 1; f.next = 0.55 + Math.random() * 0.9; this.host().play("slip"); this.ring(f.x, f.y, 6); } else this.bites(f);
  }
  private bites(f: Trip) { f.bite = 0.95; f.dip = 1; this.host().play("splash"); this.ring(f.x, f.y, 12); this.splash(f.x, f.y, 5, 34); }
  private fight(f: Trip, dt: number) {
    const q = f.fish!, s = this.hub; if ((f.gap -= dt) <= 0) { f.beads.push({ t: 0 }); f.gap += q.beat[f.n++ % q.beat.length]; }
    for (const b of f.beads) { b.t += dt; if (!b.gone && b.t > BEAD.way + BEAD.near) { b.gone = true; if (f.t > 1.4) this.slack(); if (f.phase !== "fight") return; } } f.beads = f.beads.filter((b) => !b.gone);
    // It comes closer with every pull and darts from side to side meanwhile.
    f.side += (Math.sin(this.t * 1.7 + q.pulls) * 13 + Math.sin(this.t * 3.1) * 5 - f.side) * Math.min(1, dt * 5); const k = Math.max(0, Math.min(1, (f.got - f.out * 0.5) / q.pulls)), nx = s.x + f.face * (f.ice ? 0 : 30), tx = f.ice ? HOLE.x : f.ax + (nx - f.ax) * k * 0.8 + f.side * 0.3, ty = f.ice ? HOLE.y + 1 : f.ay + (s.y + 8 - f.ay) * k * 0.7 + f.side * 0.8;
    const ox = f.x, oy = f.y; f.x += (tx - f.x) * Math.min(1, dt * 5); f.y += (ty - f.y) * Math.min(1, dt * 5); if (!f.ice && !this.water(f.x, f.y)) { f.x = ox; f.y = oy; } if (f.who) { f.who.x = f.x; f.who.y = f.y + 3; f.who.a = Math.atan2(f.y - oy + 0.01, f.x - ox - f.face * 0.2); f.who.t += dt * 2; } if (Math.random() < dt * 5) this.ring(f.x, f.y, 7); if (Math.random() < dt * 4) this.splash(f.x, f.y, 2, 30);
  }
  /** Which picture of which movement. */
  private pose(f: Trip) {
    const n = (a: Act, k: number) => { f.act = a; f.j = Math.max(0, Math.min(ACT_N[a] - 1, Math.floor(k * ACT_N[a]))); };
    if (f.phase === "aim") { f.act = "cast"; f.j = f.t < 0.12 ? 0 : 1; } else if (f.phase === "throw") n("cast", f.t < 0.24 ? 0.12 + (f.t / 0.24) * 0.3 : 0.45 + ((f.t - 0.24) / 0.5) * 0.55);
    else if (f.phase === "land") { if (f.t < 0.3) n("heave", 0.2 + f.t * 1.6); else n("lift", ((f.t - 0.3) / 0.45) * 0.6); } else if (f.phase === "show") { f.act = "lift"; f.j = 3 + (Math.floor(f.t * 4) % 3); }
    else if (f.phase === "fight") { f.act = "heave"; f.j = f.pull > 0.8 ? 1 : f.pull > 0.45 ? 2 : f.pull > 0.25 ? 3 : f.pull > 0.08 ? 4 : f.back > 0.3 ? 0 : 5; }
    else if (f.phase === "in" || f.pull > 0.1) { f.act = "heave"; f.j = f.pull > 0.6 ? 2 : f.pull > 0.3 ? 3 : 4; } else { f.act = "rod"; f.j = Math.floor(this.t * 6) % ACT_N.rod; }
  }
  steer(mx: number, my: number, dt: number): [number, number] {
    const f = this.trip; if (!f) return [mx, my]; const l = Math.hypot(mx, my);
    if (f.phase === "aim") {
      if (l > 0.2) { const [cx, cy] = this.at(f.s), v = 96 * dt; let x = f.x + (mx / Math.max(1, l)) * v, y = f.y + (my / Math.max(1, l)) * v * 0.8; const d = Math.hypot((x - cx) / REACH.rx, (y - cy) / REACH.ry), back = -mx * f.face; if (d > 1) { x = cx + (x - cx) / d; y = cy + (y - cy) / d; } const wet = this.water(x, y); this.away = back > 0.5 && (d > 1 || !wet) ? this.away + dt : 0; if (wet) { f.x = x; f.y = y; } f.ax = f.x; f.ay = f.y; if (this.away > 0.3) { this.stop(); return [mx, my]; } } else this.away = 0;
      return [0, 0];
    }
    // Anywhere else a long push means: enough for today.
    this.away = l > 0.6 ? this.away + dt : 0; if (this.away > (f.phase === "fight" ? 1.1 : 0.4)) { if (f.who) f.who.shy = 1; this.away = 0; this.stop(); return [mx, my]; } return [0, 0];
  }
  hero(): HeroLook | null {
    const f = this.trip; if (!f) return null; const show = f.act === "lift", p = actPose(this.hub.look, f.act, show ? "front" : "side", f.j); return { ...p, flip: !show && f.face < 0, shadow: true };
  }
  /** Somebody else who stands exactly at a bucket is fishing. */
  seated(x: number, y: number, look: Parameters<typeof sitPose>[0]): (HeroLook & { rod: P[] }) | null {
    const s = this.spots.find((q) => Math.abs(q.x - x) < 2 && Math.abs(q.y - y) < 2); if (!s) return null; const face = s.face ?? 1, j = Math.floor(this.t * 6) % ACT_N.rod, p = actPose(look, "rod", "side", j), [hx, hy] = actHand(look, "rod", "side", j); return { ...p, flip: face < 0, shadow: true, rod: rodPath(x + hx * face, y + hy, face > 0 ? 0.8 : Math.PI - 0.8, 34, x + face * 90, y, 4) };
  }

  // ---------------------------------------------------------------- pictures
  /** Which way the rod points in every picture of a movement, in radians from straight ahead upwards. */
  private rod(f: Trip): { pts: P[]; tip: P } {
    const h = this.hub, [hx, hy] = actHand(h.look, f.act, "side", f.j), A: Partial<Record<Act, number[]>> = { rod: [0.74], cast: [1.6, 2.2, 2.5, 2.62, 1.5, 0.2, 0.12, 0.34, 0.6], heave: [0.9, 1.2, 1.42, 1.34, 1.14, 1.0] }, l = A[f.act] ?? [0.74], a = l[Math.min(l.length - 1, f.j)], x = h.x + hx * f.face, y = h.y + hy;
    const load = f.phase === "fight" ? 9 + f.pull * 9 + f.ring * 3 : f.phase === "in" ? 5 : f.bite > 0 ? 8 : f.dip > 0 ? 4 : f.phase === "wait" ? 2 : 0, pts = rodPath(x, y, f.face > 0 ? a : Math.PI - a, 38, f.x, f.y, load); return { pts, tip: pts[pts.length - 1] };
  }
  /** Where the end of the line is right now, and how high above the water. */
  private lure(f: Trip, tip: P): [number, number, number] {
    if (f.phase === "aim") return [tip[0], tip[1] + 9 + Math.sin(this.t * 3), 0]; if (f.phase === "throw") { const k = (f.t - 0.3) / 0.56; if (k <= 0) return [tip[0], tip[1] + 6, 0]; const h = this.hub, x0 = h.x + f.face * 30, y0 = h.y - 44; return [x0 + (f.x - x0) * k, y0 + (f.y - y0) * k - Math.sin(Math.PI * k) * (f.ice ? 8 : 30), 0]; }
    if (f.phase === "in") { const k = smooth(f.t / 0.5); return [f.x + (tip[0] - f.x) * k, f.y + (tip[1] + 9 - f.y) * k - Math.sin(Math.PI * k) * 14, 0]; } return [f.x, f.y, 1];
  }
  floor(r: Renderer) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), f = this.trip;
    for (const s of this.spots) {
      const [cx, cy] = this.at(s); if (!r.onScreen(cx, cy, 130)) continue; const ice = s.n === 4; if (ice) { const g = holeSprite(); c.drawImage(g, X(HOLE.x) - 22, Y(HOLE.y) - 13); c.save(); c.beginPath(); c.ellipse(X(HOLE.x), Y(HOLE.y) + 1, 16, 7.6, 0, 0, TAU); c.clip(); }
      for (const q of this.pools.get(s.id) ?? []) { if (!r.onScreen(q.x, q.y, 24)) continue; const g = shadeSprite(q.shade, Math.atan2(Math.sin(q.a) * 0.7, Math.cos(q.a)), Math.floor(q.t * (q.shy > 0 ? 14 : q.shade === "small" ? 8 : 5))); c.globalAlpha = q.shade === "still" ? 0.9 : 0.82; c.drawImage(g, X(q.x) - (g.width >> 1), Y(q.y) - (g.height >> 1)); c.globalAlpha = 1; if (q.shade === "still" && this.t * 0.7 % 3 < 0.5) { c.fillStyle = "#ffffff"; c.fillRect(X(q.x) - 1, Y(q.y) - 2, 1, 1); } }
      if (ice) c.restore();
    }
    for (const q of this.rings) { const k = q.t / 1.1; c.globalAlpha = (1 - k) * 0.8; oval(c, X(q.x), Y(q.y), 2 + q.r * k, (2 + q.r * k) * 0.5, "#dff2ff"); } c.globalAlpha = 1;
    if (f?.phase === "aim") { const x = X(f.x), y = Y(f.y), k = 1 + 0.12 * Math.sin(this.t * 5); oval(c, x, y, 9 * k, 4.6 * k, "#171226", 3); oval(c, x, y, 9 * k, 4.6 * k, "#ffe27a"); c.fillStyle = "#ffffff"; c.fillRect(x, y, 1, 1); }
  }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), h = this.hub, f = this.trip, off = (p: P[]): P[] => p.map(([x, y]) => [x - r.ox, y - r.oy]);
    for (const s of this.spots) if (r.onScreen(s.x, s.y, 60)) { const x = s.x - (s.face ?? 1) * 20; add(s.y - 3, () => { const g = bucketSprite(s.n === 4); if (f?.s === s || this.guest(s)) { c.drawImage(g, 0, 26, 24, g.height - 26, X(x) - 12, Y(s.y) - 18, 24, g.height - 26); } else { c.save(); c.translate(X(x), Y(s.y)); if ((s.face ?? 1) > 0) c.scale(-1, 1); c.drawImage(g, -12, -44); c.restore(); } }); }
    if (r.onScreen(WHEEL.x, WHEEL.y, 60)) add(WHEEL.y + 2, () => this.wheel(c, X(WHEEL.x), Y(WHEEL.y)));
    const o = this.tank; if (r.onScreen(o.x, o.y, 80)) add(o.y, () => { const x = X(o.x) - (TANK_W >> 1), y = Y(o.y) - TANK_H; c.drawImage(tankSprite(false), x, y); for (const q of this.tanked) { const g = miniFish(q.id), still = FISH_OF[q.id].shade === "still"; c.save(); c.translate(x + Math.round(q.x), y + Math.round(q.y)); if (q.d < 0) c.scale(-1, 1); c.drawImage(g, -(g.width >> 1), still ? -g.height : -(g.height >> 1)); c.restore(); } for (let i = 0; i < 4; i++) { const k = (this.t * 0.4 + i * 0.27) % 1; c.fillStyle = "#c8f0ff"; c.fillRect(x + 20 + i * 17 + Math.round(Math.sin(this.t * 3 + i) * 1), y + 42 - Math.round(k * 32), 1, 1); } c.drawImage(tankSprite(true), x, y); });
    for (const d of this.drops) add(d.floor + 4, () => { c.fillStyle = d.t < 0.12 ? "#ffffff" : "#bfe8ff"; c.fillRect(X(d.x), Y(d.y), d.t < 0.3 ? 2 : 1, d.t < 0.3 ? 2 : 1); });
    for (const o of h.net?.others.values() ?? []) if (!o.moving) { const q = this.seated(o.x, o.y, o.look); if (q) add(o.y + 0.6, () => { drawRod(c, off(q.rod)); const t = q.rod[q.rod.length - 1], face = q.flip ? -1 : 1; plot(c, off(linePath(t, [o.x + face * 74, o.y + 8], 9)), "#dfeaff90"); }); }
    if (!f) return; const lift = f.act === "lift";
    if (!lift) {
      const { pts, tip } = this.rod(f), [lx, ly, swims] = this.lure(f, tip), tight = f.phase === "fight" || f.bite > 0 || f.phase === "in" || f.phase === "land", path = linePath(tip, [lx, ly - (swims ? 6 : 0)], tight ? 1 + f.back * 9 : f.phase === "wait" ? 12 : 2);
      add(h.y + 0.6, () => { plot(c, off(path), "#eaf2ffb8"); drawRod(c, off(pts)); });
      if (f.phase !== "land") add(swims ? ly + 2 : h.y + 0.7, () => { const g = floatSprite(floatOf(this.w)), down = f.bite > 0 || f.phase === "fight" ? 11 : f.dip > 0 ? 4 : swims ? Math.round(Math.sin(this.t * 2.6)) + 1 : 0; const x = X(lx) - 6, y = Y(ly) - (swims ? 11 : 3); if (!swims) { c.drawImage(g, x, y); return; } const vis = Math.max(0, 12 - down); if (vis > 0) c.drawImage(g, 0, 0, 13, vis, x, y + down, 13, vis); c.fillStyle = "#dff2ffb0"; c.fillRect(x + 2, y + 12, 9, 1); });
    }
    if (f.fish && (f.phase === "land" || f.phase === "show")) { const q = f.fish, [hx, hy] = actHand(h.look, "lift", "front", 3), k = f.phase === "show" ? 1 : smooth(f.t / 0.62), hi = fishPortrait(q.id).height, x1 = h.x + hx, y1 = h.y + Math.min(hy, -60) - (hi >> 1) + 2, x = f.x + (x1 - f.x) * k, y = f.y + (y1 - f.y) * k - Math.sin(Math.PI * k) * 40; add(h.y + 0.8, () => wriggle(c, q.id, X(x), Y(y), this.t, f.phase === "show" ? Math.max(0.6, 3 - f.t * 1.6) : 4)); }
  }
  private guest(s: Spot) { for (const o of this.hub.net?.others.values() ?? []) if (!o.moving && Math.abs(o.x - s.x) < 2 && Math.abs(o.y - s.y) < 2) return true; return false; }
  /** The wheel of the tide mill: eight paddles, turned by the water in twelfths of a paddle. */
  private wheel(c: CanvasRenderingContext2D, x: number, y: number) {
    const R = 27, a0 = (Math.floor(this.t * 9) / 72) * TAU; c.fillStyle = "#171226"; c.fillRect(x - 2, y - 32, 72, 7); c.fillStyle = "#6a4228"; c.fillRect(x - 1, y - 31, 70, 5); c.fillStyle = "#a8703e"; c.fillRect(x - 1, y - 31, 70, 2); c.fillStyle = "#171226"; c.fillRect(x + 24, y - 34, 4, 11); c.fillStyle = "#8a96a8"; c.fillRect(x + 25, y - 33, 2, 9);
    for (const [w, col] of [[4, "#171226"], [2, "#8a5a34"]] as [number, string][]) { const pts: P[] = []; for (let i = 0; i <= 24; i++) pts.push([x + Math.cos((i / 24) * TAU) * R * 0.62, y - 29 + Math.sin((i / 24) * TAU) * R]); plot(c, pts, col, w); const inner = pts.map(([a, b]): P => [x + (a - x) * 0.55, y - 29 + (b - y + 29) * 0.55]); plot(c, inner, col, w); }
    for (let i = 0; i < 8; i++) { const a = a0 + (i / 8) * TAU, px = x + Math.cos(a) * (R + 3) * 0.62, py = y - 29 + Math.sin(a) * (R + 3); plot(c, [[x, y - 29], [px, py]], "#171226", 3); plot(c, [[x, y - 29], [px, py]], i % 2 ? "#a8703e" : "#c8905a", 1); c.fillStyle = "#171226"; c.fillRect(Math.round(px) - 6, Math.round(py) - 4, 12, 7); c.fillStyle = Math.sin(a) > 0.55 ? "#5a7a9a" : "#c8905a"; c.fillRect(Math.round(px) - 5, Math.round(py) - 3, 10, 5); c.fillStyle = Math.sin(a) > 0.55 ? "#86a8c8" : "#e8b878"; c.fillRect(Math.round(px) - 5, Math.round(py) - 3, 10, 1); if (Math.sin(a) < 0.5 && Math.cos(a) < 0) { c.fillStyle = "#bfe8ff"; c.fillRect(Math.round(px) - 2, Math.round(py) + 3 + (Math.floor(this.t * 14 + i) % 5), 1, 2); } }
    c.fillStyle = "#171226"; c.fillRect(x - 4, y - 33, 8, 8); c.fillStyle = "#ffd878"; c.fillRect(x - 3, y - 32, 6, 6); c.fillStyle = "#fff4c8"; c.fillRect(x - 3, y - 32, 3, 2); c.fillStyle = "#dff2ff"; for (let i = 0; i < 6; i++) c.fillRect(x - 19 + ((Math.floor(this.t * 16) + i * 7) % 40), y - 1 + (i % 3), 5, 1);
  }
  private fill(dt: number) {
    const w = this.w, W = TANK_W, H = TANK_H; if (this.tanked.length !== fishCount(w)) { this.tanked = this.tanked.filter((q) => hasFish(w, q.id)); let still = this.tanked.filter((q) => FISH_OF[q.id].shade === "still").length; for (const q of FISH) if (hasFish(w, q.id) && !this.tanked.some((x) => x.id === q.id)) { const lies = q.shade === "still"; this.tanked.push({ id: q.id, x: lies ? 14 + still++ * 15 : 16 + Math.random() * (W - 32), y: lies ? H - 15 : 14 + Math.random() * (H - 36), v: 3 + Math.random() * 6, d: Math.random() < 0.5 ? 1 : -1, t: Math.random() * 9 }); } }
    for (const q of this.tanked) { if (FISH_OF[q.id].shade === "still") continue; q.t += dt; const m = miniFish(q.id).width / 2 + 5; q.x += q.d * q.v * dt; q.y += Math.sin(q.t * 0.9) * dt * 2.4; if (q.x < m) q.d = 1; if (q.x > W - m) q.d = -1; q.y = Math.max(13, Math.min(H - 21, q.y)); if (Math.random() < dt * 0.08) q.d = -q.d as 1 | -1; }
  }
  usables(add: (u: Usable) => void) { const o = this.tank, n = fishCount(this.w); if (Math.abs(o.x - this.hub.x) < 90) add({ id: "tank", kind: "tank", x: o.x, y: o.y + 6, up: TANK_H + 12, reach: 34, name: "The tank", use: "What the water kept", hint: n ? `${n} of ${FISH.length} have moved in so far.` : "It is ready for whoever comes. The harbour is on the beach.", act: () => this.host().fish?.() }); }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    const o = this.tank; if (r.onScreen(o.x, o.y, 120)) add({ x: o.x, y: o.y - 34, r: 74, color: "#7ad8ff", a: 0.9 });
    const f = this.trip; if (f && floatOf(this.w) === "lantern" && f.phase === "wait") add({ x: f.x, y: f.y - 6, r: 40, color: "#ffb85a", a: 0.8 });
    for (const s of this.spots) for (const q of this.pools.get(s.id) ?? []) if (q.shade === "toll" && s.n !== 4 && r.onScreen(q.x, q.y, 40)) add({ x: q.x, y: q.y, r: 34, color: "#ffd98a", a: 0.6 });
  }
  glow(r: Renderer) {
    const f = this.trip, c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy); if (!f || f.act === "lift") return; const { tip } = this.rod(f);
    if (f.phase === "fight") {
      const path = linePath([f.x, f.y - 4], tip, 1), x = X(tip[0]), y = Y(tip[1]), soon = f.beads.some((b) => Math.abs(b.t - BEAD.way) < BEAD.near);
      oval(c, x, y, 6, 6, "#171226", 3); oval(c, x, y, 6, 6, soon ? "#ffffff" : "#ffd25c");
      if (f.ring > 0) { const k = 1 - f.ring; c.globalAlpha = f.ring; oval(c, x, y, 6 + k * 22, 6 + k * 22, "#fff6c0"); c.globalAlpha = 1; }
      for (const b of f.beads) { const k = b.t / BEAD.way; for (let i = 3; i >= 0; i--) { const [px, py] = along(path, k - i * 0.05); if (k - i * 0.05 < 0) continue; c.globalAlpha = 1 - i * 0.24; c.fillStyle = i ? "#ffd25c" : "#ffffff"; const s = i ? 2 : 3; if (!i) { c.fillStyle = "#171226"; c.fillRect(X(px) - 3, Y(py) - 3, 6, 6); c.fillStyle = "#ffe89a"; c.fillRect(X(px) - 2, Y(py) - 2, 4, 4); c.fillStyle = "#ffffff"; } c.fillRect(X(px) - (s >> 1), Y(py) - (s >> 1), s, s); } } c.globalAlpha = 1;
    } else if (f.bite > 0) { const x = X(f.x), y = Y(f.y) - 26 - (Math.floor(this.t * 10) & 1); c.fillStyle = "#171226"; c.fillRect(x - 3, y - 1, 6, 15); c.fillStyle = "#ffe27a"; c.fillRect(x - 2, y, 4, 8); c.fillRect(x - 2, y + 10, 4, 3); }
  }
  labels(r: Renderer) {
    for (const q of this.pops) { r.ctx.globalAlpha = Math.min(1, (1.9 - q.t) * 2.4); tagText(r.ctx, q.text, Math.round(q.x - r.ox), Math.round(q.y - r.oy - 8 * smooth(q.t * 6)), q.col, innerWidth / r.w < 1.5 ? 2 : 1, r.w); r.ctx.globalAlpha = 1; }
  }
}
