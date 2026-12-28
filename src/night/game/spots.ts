// Everything in the open world that one can use (world/places Spot), and the one rule for all of it: a small paw drop
// floats over it, lights up when somebody comes near and turns into the key with its name when they stand there. Each
// thing answers in its own way, and what it changes stays changed (the lanterns, the light, the wall, the garden of the
// Shelter). Cosmetic only. Words in data/placetexts, pictures in gfx/spotart.
//
// Other parts of the world can offer things too: `usables()` in their HubSystem. Panels and saving belong to the app: Host.
import type { Hub, HubSystem } from "./hub";
import type { Renderer } from "../gfx/renderer";
import type { GpuLight } from "../gfx/gpu";
import type { Cue } from "../core/audio";
import { Acts, type Leg, type P } from "./acts";
import { T, TILE, idx, type Prop, type PropKind } from "../world/map";
import { REGIONS, emptyWorld, regionAt, type RegionId, type Spot, type WorldSave } from "../world/places";
import { BOAT_LINES, BOAT_NAME, EPITAPHS, FOODS, LAST_LETTER, LETTERS, NINTH_PLOT, NOTICES, PAW_NOTES, PICTURES, PIM, SKY_H, SKY_W, STORIES, TOYS, boardNotes, type Epitaph, type Food, type Story } from "../data/placetexts";
import { ACT_TIME, crownOf, topOf, backPose, bigPetal, farBoat, floatSprite, BOAT_H, BOAT_W, BOAT_X, BOAT_Y, GOLD, INK, MOON_R, PAINTS, PIM_LOOK, bigBell, birdSprite, bloomSprite, boatArt, carryFrame, cloudSprite, dropSprite, emberPicture, fireFrame, foodSprite, ghostScene, halo, koiSprite, lensFrame, markSprite, moonSprite, petalSprite, plateSprite, printSprite, riser, saying, sitPose, skyCanvas, snowBall, snowStray, soakPose, stamperSprite, tickSprite, type Device } from "../gfx/spotart";
import { textWidth } from "../gfx/font";
import { AV_FOOT, AV_W, type View } from "../gfx/avatar";
import { figureAt } from "../gfx/walker";
import { propSprite } from "../gfx/props";
import { puff } from "../gfx/vfx";
import { drawPal } from "../gfx/palart";
import { bubble, tagText } from "../gfx/speech";
import { SPECIES_IDS } from "../gfx/species";
import { NPC_LOOKS } from "../gfx/walker_folk";
import { CLASSES, type ClassId } from "../data/content";

/** How the Stray looks while a system has a say in it. ax, ay: the point of the picture that lands on the feet, `lift` px up. */
export type HeroLook = { img: HTMLCanvasElement; ax: number; ay: number; lift?: number; flip?: boolean; shadow?: boolean };
/** Something one can use right now. `up`: how high the marker floats; `done`: nothing left to do, a calm tick; `quiet`: no key, one just does it. */
export type Usable = { id: string; kind?: string; x: number; y: number; up?: number; name: string; use: string; hint: string; reach?: number; done?: boolean; quiet?: boolean; act(): void };
/** Something to read, shown by the app as a card at the bottom of the screen. */
export type Card = { kind: "stone" | "wood" | "paper" | "story" | "toy" | "fish"; title: string; lines: { text: string; from?: string }[]; foot?: string; pic?: HTMLCanvasElement };
/** What the app does for the world: the save, the sound, the panels. */
export type Host = {
  world(): WorldSave; changed(): void; play(cue: Cue): void; device(): Device; key(): string; who(): string;
  read(card: Card | null): void; /** the book of everything one has pulled out of the water */ fish?(): void; passport(region: RegionId, fresh: boolean): void; boards(): void;
};
const blank = emptyWorld();
const NOBODY: Host = { world: () => blank, changed() {}, play() {}, device: () => "key", key: () => "E", who: () => "", read() {}, passport() {}, boards() {} };

type Bit = { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; col: string; size: number; img?: HTMLCanvasElement; add?: boolean };
type Rest = { kind: "sit" | "soak" | "fire"; back?: boolean; s: Spot; t: number; /** where one stands up again */ from: { x: number; y: number }; seat: number; flip: boolean; pal: number };
const TAU = Math.PI * 2, STATION_UP: Record<string, number> = { portal: 156, depths: 142, arena: 142, statue: 60, shelter: 84 };
const PEEK: Partial<Record<RegionId, [number, number]>> = { hall: [0, -76], graves: [-16, -84], woods: [-84, -44], meadow: [30, -46], beach: [0, 56], springs: [-56, 44], plaza: [0, -34], canal: [0, 50] };
const NOTE = ["#ff8ac0", "#ffb05a", "#ffe27a", "#8cf08a", "#6ae0ff", "#8ea0ff", "#d08aff"], BREW = ["#7cff9a", "#ff7ad0", "#6ad8ff", "#ffb84a", "#c08aff", "#ff6a5a"];
const FOOD_OF: Food[] = ["noodles", "cocoa", "blue", "nuts"];
const smooth = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };

/** Every free wall keeps its own mark; the first one, in the Heights, has the name it always had. */
const wallOf = (s: Spot) => (s.region === "heights" ? "wall" : `wall:${s.region}`);
export class Spots implements HubSystem {
  host: Host = NOBODY;
  /** What the Stray is doing: sitting, bathing, listening to a fire. */
  rest: Rest | null = null;
  /** What the figure does with its own body: walking up to something, sitting down, reaching out (game/acts). */
  readonly acts: Acts;
  private t = 0;
  private own = new Map<string, Prop>(); // the prop that belongs to a spot
  private shine = new Map<string, { a: number; b: number }>(); // how awake each marker is
  private bits: Bit[] = [];
  private pops: { x: number; y: number; text: string; col: string; t: number }[] = [];
  private later: { t: number; f: () => void }[] = [];
  private eye = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, hold: 0 };
  private pressed = 0; // the key is down for a moment
  private scene: { e: Epitaph; x: number; y: number; t: number } | null = null;
  private card = ""; private cardAt = { x: 0, y: 0, r: 0 };
  hold: { food: Food; t: number } | null = null;

  constructor(private hub: Hub) {
    this.acts = new Acts(hub);
    const props = hub.map.props, near = (s: Spot, kinds: PropKind[], d = 24) => props.filter((p) => kinds.includes(p.kind) && Math.hypot(p.x - s.x, p.y - s.y) < d).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    const KIND: Partial<Record<Spot["kind"], PropKind[]>> = { stamp: ["w_stamp"], lantern: ["w_stonelantern"], shroom: ["w_bigshroom", "w_shroom"], bell: ["w_belltower"], bottle: ["w_bottle"], campfire: ["w_campfire", "w_brazier", "w_heater"], tag: ["w_tagwall"], beacon: ["w_lighthouse"], cauldron: ["w_cauldron"], telescope: ["w_telescope"], read: ["w_tomb"] };
    for (const s of hub.spots) { const k = KIND[s.kind], p = k && near(s, k, s.kind === "beacon" ? 60 : 24); if (p) this.own.set(s.id, p); const e = s.kind === "read" ? this.epitaph(s) : null; if (e && p) p.variant = e.stone; }
    // The ninth plot is open, and somebody will want to know why.
    const pit = props.find((p) => p.kind === "w_opengrave"); if (pit && !hub.spots.some((s) => s.id === "graves-ninth")) hub.spots.push({ id: "graves-ninth", kind: "read", region: "graves", x: pit.x, y: pit.y + 10, name: "The ninth plot", use: "Look in", hint: "It has been open for a long time, and it is very tidy.", text: "ninth", up: 34 });
    // The eight old stones say who they are for, once one has read them.
    for (const p of props) if (p.kind === "w_tomb" && ![...this.own.values()].includes(p)) this.hill.push(p); else if (p.kind === "w_candles" || p.kind === "w_graveLamp") this.flames.push(p);
  }
  private hill: Prop[] = []; private flames: Prop[] = []; // everybody else on the hill, and the lights left for them
  private get w() { return this.host.world(); }
  private note(id: string) { const n = (this.w.notes ??= []); if (n.includes(id)) return false; n.push(id); this.host.changed(); return true; }
  private knows(id: string) { return !!this.w.notes?.includes(id); }
  private count(prefix: string) { return this.w.notes?.filter((n) => n.startsWith(prefix)).length ?? 0; }
  private epitaph(s: Spot): Epitaph | null { return s.text === "ninth" ? NINTH_PLOT : s.text?.startsWith("grave-") ? EPITAPHS[Number(s.text.slice(6))] ?? null : null; }
  private after(t: number, f: () => void) { this.later.push({ t, f }); }
  pop(x: number, y: number, text: string, col = GOLD) { this.pops.push({ x, y, text: text.toUpperCase(), col, t: 0 }); }
  bit(b: Partial<Bit> & { x: number; y: number }) { if (this.bits.length < 420) this.bits.push({ vx: 0, vy: 0, g: 0, t: 0, life: 1, col: "#ffffff", size: 1, ...b }); }
  burst(x: number, y: number, n: number, cols: string[], v = 60, g = 120, size = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.4 + Math.random() * 0.6); this.bit({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.7 - v * 0.5, g, life: 0.5 + Math.random() * 0.5, col: cols[i % cols.length], size: Math.random() < 0.4 ? size : 1, add: true }); } }
  /** Both hands are needed: whatever was in them is put away. */
  drop() { this.hold = null; this.close(); }
  /** For other systems: the camera leans that way until it is told 0, 0. */
  view(x: number, y: number) { this.look(x, y); }
  /** The camera looks at something else for a while. */
  look(x: number, y: number, hold = 0) { this.eye.tx = Math.max(-190, Math.min(190, x)); this.eye.ty = Math.max(-165, Math.min(120, y)); this.eye.hold = hold; }
  private water(x: number, y: number) { return this.hub.map.tiles[idx(Math.floor(x / TILE), Math.floor(y / TILE))] === T.Water; }
  /** The nearest place with water all round it. */
  private pool(x: number, y: number, far = 8, room = 1): { x: number; y: number } | null {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); let best: { x: number; y: number } | null = null, bd = 1e9;
    for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) { const d = i * i + j * j; if (d >= bd) continue; let ok = true; for (let q = -room; q <= room && ok; q++) for (let p = -room; p <= room && ok; p++) ok = this.water((tx + i + p + 0.5) * TILE, (ty + j + q + 0.5) * TILE); if (ok) { bd = d; best = { x: (tx + i + 0.5) * TILE, y: (ty + j + 0.5) * TILE }; } }
    return best;
  }

  // ---------------------------------------------------------------- what can be used, and what happens then
  /** What a spot offers right now, or null when there is nothing there at the moment. */
  private offer(s: Spot): Usable | null {
    const w = this.w, u: Usable = { id: s.id, kind: s.kind, x: s.x, y: s.y, up: s.up ?? 34, name: s.name, use: s.use, hint: s.hint, act: () => this.use(s) };
    switch (s.kind) {
      case "stamp": u.up = 44; if (w.stamps.includes(s.region)) { u.done = true; u.use = "Open your passport"; } else u.hint = `Your stamp for ${REGIONS[s.region].name}. There are thirteen, one for every part of this world.`; break;
      case "toy": if (w.toys.includes(String(s.n))) return null; u.name = TOYS[s.n ?? 0]?.name ?? s.name; break;
      case "read": { const e = this.epitaph(s); if (e) { const i = EPITAPHS.indexOf(e); u.done = i >= 0 && this.knows(`grave:${i}`); if (u.done) u.name = e.name; else if (i >= 0) u.hint = "Eight old stones stand in this row. This is one of them."; } break; }
      case "lantern": if (w.lit.includes(String(s.n))) { const n = w.lit.filter((q) => q !== "valley").length; u.done = true; u.use = "Turn it up"; u.hint = n >= 9 ? "All nine burn again, and the water has noticed." : `${n} of nine burn again.`; } else u.hint = `Nine of these stand in the valley. ${w.lit.length ? `${Math.min(9, w.lit.length)} burn again.` : "Nobody has lit them in a long time."}`; break;
      case "shroom": u.quiet = true; u.use = "Step on it"; u.reach = 30; break;
      case "beacon": if (this.beam.on) { u.done = true; u.use = "Turn it off"; u.hint = this.boatStage >= 3 ? "Somebody found the way home by it." : "Somebody far out can see it now."; } u.reach = 34; break;
      case "bottle": { if (this.gone.has(s.id)) return null; const n = this.count("letter:"); if (n > LAST_LETTER || (n === LAST_LETTER && (w.tags.boat ?? 0) < 2)) return null; break; }
      case "snowman": { const n = w.tags.snow ?? 0; u.use = this.roll ? "It is rolling" : ["Roll the first ball", "Roll a second one", "Give it a head", "Say good evening"][n]; u.done = n >= 3; u.up = n >= 3 ? 58 : 34; break; }
      case "tag": if (w.tags[wallOf(s)]) { u.use = "Paint over it"; u.done = true; } u.reach = 40; break;
      case "campfire": u.reach = 34; break;
      case "food": u.reach = 32; break;
      case "fish": u.reach = 32; break;
      case "bell": u.reach = 34; break;
      default: break;
    }
    return u;
  }
  /** Something close by that needs no key, only a word about what it does. */
  about: Usable | null = null;
  /** Called by the hub on every step: the thing in reach that beats everything else, measured in parts of its reach. */
  pick(max: number): Usable | null {
    const h = this.hub, r = this.rest, rod = h.fishing.takes(); if (rod) return rod;
    if (this.lens) return { id: "lens", x: h.x, y: h.y, name: "Telescope", use: "Step back", hint: "Move to look around. Pictures in the sky show themselves when you find their middle.", quiet: true, act: () => this.leaveSky() };
    if (r) {
      const st = this.tale; if (r.kind === "fire" && st) return { id: "rest", x: h.x, y: h.y, name: st.story.title, use: st.beat < 2 ? "Listen on" : "Look into the fire", hint: "", quiet: true, act: () => this.nextBeat() };
      if (r.kind === "fire") return { id: "rest", x: h.x, y: h.y, name: r.s.name, use: "One more story", hint: "", quiet: true, act: () => this.startTale(r.s) };
      return { id: "rest", x: h.x, y: h.y, name: r.s.name, use: "Get up", hint: "", quiet: true, act: () => this.getUp() };
    }
    let best: Usable | null = null, bd = max, still = 1; this.about = null;
    const test = (u: Usable | null) => { if (!u) return; const d = Math.hypot(u.x - h.x, u.y + 5 - h.y) / (u.reach ?? 26); if (u.quiet) { if (d < still) { still = d; this.about = u; } } else if (d < 1 && d < bd) { bd = d; best = u; } };
    for (const s of h.spots) if (Math.abs(s.x - h.x) < 48 && Math.abs(s.y - h.y) < 52) test(this.offer(s));
    for (const q of h.systems) q.usables?.(test);
    return best;
  }
  /** The key was pressed at it: the cap goes down, and the first time counts as seen. */
  press(u: Usable) { this.pressed = 0.14; u.act(); }
  /** The figure turns to a thing and does something with its hands; `f` happens when they get there. */
  private gesture(act: Leg["act"], s: { x: number; y: number }, t: number, f: () => void, at = 0.34, more: Partial<Leg> = {}) {
    const h = this.hub, dx = s.x - h.x, dy = s.y - h.y, side = Math.abs(dx) > Math.abs(dy) * 0.8; if (h.skate.on) { f(); return; }
    this.acts.play([{ t, act, view: side ? "side" : dy < 0 ? "back" : "front", flip: side && dx < 0, at: [at, f], ...more }]);
  }
  private use(s: Spot) {
    const w = this.w, h = this.hub, H = this.host;
    if (s.kind !== "read" && s.kind !== "bottle") this.close();
    switch (s.kind) {
      case "stamp": {
        if (w.stamps.includes(s.region)) { H.passport(s.region, false); break; }
        if (this.slam) break; this.slam = { s, t: 0 }; this.gesture("reach", s, 0.95, () => {}, 0.6); H.play("boing"); break;
      }
      case "toy": {
        const n = s.n ?? 0, toy = TOYS[n]; if (w.toys.includes(String(n))) break; this.gesture("pick", s, 1, () => {}, 0.3, { view: "front", flip: false }); w.toys.push(String(n)); H.changed(); H.play("found");
        this.hop = { n, x: s.x, y: s.y, t: 0 }; this.burst(s.x, s.y - 6, 14, ["#fff6c8", GOLD, "#ff9ac4"], 70); this.pop(h.x, h.y - this.crown - 3, `${w.toys.length} / 16`);
        this.show({ kind: "toy", title: toy.name, lines: [{ text: toy.line }], foot: w.toys.length === 16 ? "That was the last one. Go and look at the garden of the Shelter." : "It lies in the garden of the Shelter now.", pic: propSprite({ kind: "w_toy", variant: n, x: 0, y: 0, r: 0 } as Prop).img }, s.x, s.y, 70); break;
      }
      case "sit": this.sitDown(s, "sit"); break;
      case "soak": this.sitDown(s, "soak"); break;
      case "campfire": this.sitDown(s, "fire"); break;
      case "read": this.readIt(s); break;
      case "bottle": {
        const n = this.count("letter:"); this.gone.add(s.id); this.gesture("pick", s, 0.9, () => {}, 0.3, { view: "front", flip: false }); H.play("cork"); this.burst(s.x, s.y - 4, 8, ["#d8fff0", "#7ae0c0"], 40); this.note(`letter:${n}`);
        this.show({ kind: "paper", title: n === LAST_LETTER ? "A letter with salt on it" : "A letter in a bottle", lines: [{ text: LETTERS[n] }], foot: n < LAST_LETTER - 1 ? "The sea will bring the answer." : undefined }, s.x, s.y, 80); break;
      }
      case "lantern": this.gesture("reach", s, 0.5, () => this.light(s)); break;
      case "bell": this.gesture("pull", s, 1, () => this.toll(s), 0.3, { view: "side", flip: s.x < h.x }); break;
      case "beacon": this.gesture("reach", s, 0.5, () => this.switch(s)); break;
      case "telescope": this.acts.to([[s.x, s.y + 3]], () => this.gesture("peer", { x: s.x, y: s.y - 20 }, 0.42, () => this.intoSky(s), 0.9)); break;
      case "food": this.gesture("reach", s, 0.55, () => this.serve(s), 0.5); break;
      case "cauldron": this.stir(s); this.gesture("stir", s, 1.4, () => {}, 0.9, { loop: 9 }); break;
      case "tag": if (!this.spray) { const old = w.tags[wallOf(s)], way = old ? ((old - 1) % 10 + 1) % PAINTS : Math.floor(Math.random() * PAINTS), sp = Math.max(0, SPECIES_IDS.indexOf(h.selected as (typeof SPECIES_IDS)[number])); const go = () => { this.spray = { s, t: 0, next: sp * 10 + way + 1 }; h.view = "back"; H.play("rattle"); }; if (h.skate.on) { go(); break; }
        const y = Math.max(s.y + 7, Math.min(s.y + 16, h.y)); this.acts.to([[s.x - 18, y]], () => { const a = h.x, b = h.y; go(); this.acts.play([{ t: 0.5, act: "reach", view: "back", flip: false }, { t: 1.9, act: "spray", loop: 9, view: "back", flip: false, go: (k) => [a + (s.x + 18 - a) * k, b + (y - b) * k] }]); }); } break;
      case "snowman": this.snow(s); break;
      case "fish": h.fishing.start(s); break;
      case "boards": H.boards(); break;
      default: break;
    }
  }
  // ---- cards
  show(c: Card, x: number, y: number, r: number) { this.card = c.title; this.cardAt = { x, y, r }; this.host.read(c); }
  private close() { if (this.card) { this.card = ""; this.host.read(null); } }
  private readIt(s: Spot) {
    const H = this.host, e = this.epitaph(s);
    if (e) {
      if (this.scene?.e === e && this.scene.t < 2) return;
      const i = EPITAPHS.indexOf(e), fresh = i >= 0 && this.note(`grave:${i}`), n = this.count("grave:"); this.scene = { e, x: s.x, y: s.y - (i < 0 ? 4 : 5), t: 0 }; H.play(i < 0 ? "boing" : "ghost");
      this.show({ kind: "stone", title: e.name, lines: [{ text: e.text, from: e.from }], foot: i < 0 ? undefined : PAW_NOTES[Math.min(7, Math.max(0, n - 1))] }, s.x, s.y, 76);
      if (fresh && n === EPITAPHS.length) this.after(ACT_TIME[e.act] + 0.4, () => this.allEight());
      return;
    }
    const t = s.text === "board" ? boardNotes(this.w) : NOTICES[s.text ?? ""]; H.play("page");
    this.show(t ? { kind: t.on, title: t.title, lines: t.lines } : { kind: "wood", title: s.name, lines: [{ text: s.text ?? "" }] }, s.x, s.y, 70);
  }
  /** All eight are read: eight lamps rise from eight stones and find that they are one. */
  private eight: { from: { x: number; y: number }[]; x: number; y: number; t: number } | null = null;
  private allEight() {
    const from = this.hub.spots.filter((s) => s.text?.startsWith("grave-")).map((s) => ({ x: s.x, y: s.y - 14 })), pit = this.hub.spots.find((s) => s.text === "ninth"); if (!from.length) return;
    this.eight = { from, x: pit?.x ?? from[0].x, y: (pit?.y ?? from[0].y) - 30, t: 0 }; this.host.play("lamp:4");
  }

  // ---- sitting, bathing
  private sitDown(s: Spot, kind: Rest["kind"]) {
    const h = this.hub, H = this.host, from = { x: h.x, y: h.y }, p = PEEK[s.region] ?? [0, -30]; h.travel = null; h.skate.stow(true);
    let seat = s.n ?? 9, back = false, flip = (s.face ?? (p[0] < 0 ? -1 : 1)) < 0, x = h.x, y = h.y;
    if (kind === "soak") return this.bathe(s);
    if (kind === "fire") { const f = this.own.get(s.id), log = this.hub.map.props.find((q) => q.kind === "w_logseat" && f && Math.abs(q.x - f.x) < 12 && q.y > f.y && q.y - f.y < 48); if (log) { x = log.x - 1; y = log.y + 1; seat = 4; back = true; } else { x = (f?.x ?? s.x) - 30; y = (f?.y ?? s.y) + 5; seat = 0; } flip = false; }
    else {
      // Somebody sits here already? There is room beside them; and if not, there is always the ground.
      const taken = (x: number) => h.folk.people.some((o) => Math.abs(o.x - x) < 9 && Math.abs(o.y - s.y) < 12) || [...(h.net?.others.values() ?? [])].some((o) => Math.abs(o.x - x) < 9 && Math.abs(o.y - s.y) < 8), dx = [0, 11, -11, 24, -24].find((d) => !taken(s.x + d)) ?? 0; if (Math.abs(dx) > 20) seat = 0;
      x = s.x + dx; y = s.y + 1; }
    // In front of it one turns round and lets oneself down; behind it one goes round it first.
    const out = this.beside(x, y, seat ? 8 : 0, from), pts: P[] = [[out.x, out.y]]; if (h.y < y - 4 && seat) { const side = h.x < x ? -1 : 1; pts.unshift([x + side * 30, h.y], [x + side * 30, y + 9]); }
    this.acts.to(pts, () => {
      const a = h.x, b = h.y, view: View = back ? "back" : "side"; this.look(kind === "fire" ? 0 : p[0], kind === "fire" ? -36 : p[1]);
      this.acts.play([{ t: 0.5, act: "lower", seat: seat && !back ? seat : 0, view, flip, go: (k) => { const q = smooth(k * 1.5); return [a + (x - a) * q, b + (y - b) * q]; }, at: [0.72, () => { H.play("sit"); for (let i = 0; i < 5; i++) this.bit({ x: x + (Math.random() - 0.5) * 14, y: y - 1, vx: (Math.random() - 0.5) * 34, vy: -8, g: 30, life: 0.35, col: "#b8a890" }); }] }], () => {
        this.rest = { kind, back, s, t: 0, from: out, seat, flip, pal: Math.floor(Math.random() * 99) }; h.view = view; h.flip = flip; h.moving = false; if (s.region === "springs" && kind === "sit") this.koi = { ...(this.pool(s.x, s.y, 9, 1) ?? s), t: 0 }; if (kind === "fire") this.startTale(s);
      }, true);
    });
  }
  /** The nearest free place to stand in front of a seat: where one turns round before sitting down, and where one gets up. */
  private beside(x: number, y: number, deep: number, from: { x: number; y: number }) {
    const free = (u: number, v: number) => !this.hub.life.col.circleBlocked(u, v, 6);
    for (const [u, v] of [[0, deep], [0, deep + 4], [-9, deep], [9, deep], [0, deep + 9], [-20, deep], [20, deep], [-14, deep + 9], [14, deep + 9], [-26, 0], [26, 0]]) if (free(x + u, y + v)) return { x: x + u, y: y + v };
    return from;
  }
  /** To the edge of the warm water, and in with a jump. */
  private bathe(s: Spot) {
    const h = this.hub, H = this.host, q = this.pool(s.x, s.y, 7, 1) ?? this.pool(s.x, s.y, 7, 0); if (!q) return; const d = Math.max(1, Math.hypot(h.x - q.x, h.y - q.y)); let e = { x: h.x, y: h.y };
    for (let i = 0; i < d; i += 2) { const x = q.x + ((h.x - q.x) * i) / d, y = q.y + ((h.y - q.y) * i) / d; if (!this.water(x, y + 2) && !this.water(x, y - 5) && !h.life.col.circleBlocked(x, y, 6)) { e = { x, y }; break; } }
    this.acts.to([[e.x, e.y]], () => {
      const a = h.x, b = h.y, flip = q.x < a, up = Math.abs(q.y - b) > Math.abs(q.x - a) * 1.6; this.look(0, 20); H.play("boing");
      this.acts.play([{ t: 0.62, act: "leap", view: up ? (q.y < b ? "back" : "front") : "side", flip: !up && flip, go: (k) => { const u = Math.max(0, (k - 0.16) / 0.84); return [a + (q.x - a) * u, b + (q.y - b) * u, 26 * Math.sin(Math.PI * u)]; } }], () => {
        this.rest = { kind: "soak", s, t: 0, from: e, seat: 0, flip: false, pal: Math.floor(Math.random() * 99) }; h.view = "side"; h.flip = false; h.moving = false; this.ring(q.x, q.y, 26, "#d8f8ff"); this.ring(q.x, q.y, 14, "#ffffff"); this.burst(q.x, q.y, 22, ["#ffffff", "#bfeaff"], 80); H.play("splash");
      }, true);
    });
  }
  getUp() {
    const r = this.rest; if (!r) return; const h = this.hub, a = h.x, b = h.y, { x, y } = r.from; this.rest = null; this.tale = null; this.close(); this.look(0, 0);
    if (r.kind === "soak") {
      this.ring(h.x, h.y, 18, "#ffffff"); this.burst(h.x, h.y, 16, ["#ffffff", "#bfeaff"], 60); this.host.play("splash"); const up = Math.abs(y - b) > Math.abs(x - a) * 1.6;
      this.acts.play([{ t: 0.46, act: "leap", span: [0.2, 1], view: up ? (y < b ? "back" : "front") : "side", flip: !up && x < a, go: (k) => [a + (x - a) * k, b + (y - b) * k, 20 * Math.sin(Math.PI * k)], at: [0.95, () => this.burst(x, y - 3, 8, ["#dff6ff", "#9ad8f0"], 34)] }], undefined, true); return;
    }
    this.acts.play([{ t: 0.3, act: "lower", span: [0.82, 0], seat: r.seat && !r.back ? r.seat : 0, view: r.back ? "back" : "side", flip: r.flip, go: (k) => { const q = smooth(k); return [a + (x - a) * q, b + (y - b) * q]; } }], undefined, true);
  }
  /** The app dims its buttons while somebody just sits there. */
  get calm() { return !!this.lens || (!!this.rest && this.rest.t > 3.5); }

  // ---- the fire tells, the sparks draw
  private tale: { story: Story; beat: number; t: number; x: number; y: number; pts: [number, number][]; old: [number, number][] } | null = null;
  private startTale(s: Spot) {
    const at = (["woods", "frost", "workshop", "marsh"] as const).find((q) => q === s.region) ?? "woods", list = STORIES.filter((q) => q.at === at), story = list.find((q) => !this.knows(`story:${q.id}`)) ?? list[Math.floor(this.t) % list.length], f = this.own.get(s.id) ?? s;
    this.tale = { story, beat: -1, t: 0, x: f.x, y: f.y - (f.x === s.x && "kind" in f && f.kind === "w_heater" ? 74 : 66), pts: [], old: [] }; this.nextBeat();
  }
  private nextBeat() {
    const a = this.tale; if (!a) return; a.beat++; a.old = a.pts; a.t = 0;
    if (a.beat > 2) { this.note(`story:${a.story.id}`); this.close(); this.host.play("crackle"); this.tale = null; return; }
    a.pts = emberPicture(a.story.id, a.beat); this.host.play("crackle"); this.show({ kind: "story", title: a.story.title, lines: [{ text: a.story.beats[a.beat] }] }, this.hub.x, this.hub.y, 60);
  }

  // ---- nine lanterns
  private storm = 0; private wake: { x: number; y: number; t: number }[] = [];
  private petals: { x: number; y: number; v: number; s: number; f: number; w: boolean }[] = []; private floats: { x: number; y: number; s: number }[] | null = null; private cherries: Prop[] = []; private blows = false;
  /** How hard the great wind blows right now, 0 to 1. */
  private get gale() { return this.storm > 0 ? smooth(Math.min((24 - this.storm) / 1.6, this.storm / 7)) : 0; }
  private startStorm() {
    this.storm = 24; if (this.blows) return; this.blows = true; const sky = this.hub.life.sky, wind = sky.wind.bind(sky); this.cherries = this.hub.map.props.filter((p) => p.kind === "w_cherry" || p.kind === "w_blossom");
    sky.wind = (x, y) => { const g = this.gale; return g ? Math.max(wind(x, y), g * (0.72 + Math.sin(this.t * 3 + x * 0.02) * 0.28)) : wind(x, y); }; // every tree and every pond feels it
  }
  /** Lights on the water, there for good once all nine burn. */
  private afloat() {
    if (this.floats) return this.floats; const at: { x: number; y: number; s: number }[] = [], L = this.hub.spots.filter((s) => s.kind === "lantern"); if (!L.length) return (this.floats = at);
    const x0 = Math.min(...L.map((s) => s.x)) - 300, x1 = Math.max(...L.map((s) => s.x)) + 200, y0 = Math.min(...L.map((s) => s.y)) - 160, y1 = Math.max(...L.map((s) => s.y)) + 60;
    for (let i = 0; i < 1400 && at.length < 34; i++) { const x = x0 + ((i * 0.6180339) % 1) * (x1 - x0), y = y0 + ((i * 0.7548776) % 1) * (y1 - y0); if ([[0, 0], [-18, 0], [18, 0], [0, -16], [0, 16]].every(([a, b]) => this.water(x + a, y + b)) && at.every((q) => Math.hypot(q.x - x, q.y - y) > 46)) at.push({ x, y, s: i }); }
    return (this.floats = at);
  }
  private crowning = false; // the ninth lantern burns, the valley is about to answer
  private light(s: Spot) {
    const w = this.w, id = String(s.n); this.wake.push({ x: s.x, y: s.y - 22, t: 0 });
    const had = w.lit.includes(id), lost = had && !this.crowning && !w.lit.includes("valley") && w.lit.length >= 9; // all nine burn, but the page was closed before the valley answered
    if (had && !lost) { this.host.play(`lamp:${Math.min(8, s.n ?? 0)}`); this.burst(s.x, s.y - 24, 16, ["#ffd8ea", "#ff9ac4", "#fff0d8"], 46, 20); return; }
    if (!had) w.lit.push(id); const n = w.lit.filter((q) => q !== "valley").length; this.dress(); this.host.changed(); this.host.play(`lamp:${Math.min(8, n - 1)}`); this.burst(s.x, s.y - 24, 18, ["#fff6c8", GOLD, "#ff9a3a"], 60, 60); this.pop(s.x, s.y - 52, `${n} / 9`);
    if (n < 9) return;
    // The ninth: one spark runs up the valley, and then the trees let go.
    const all = this.hub.spots.filter((q) => q.kind === "lantern").sort((a, b) => b.y - a.y); all.forEach((q, i) => this.after(0.8 + i * 0.16, () => { this.wake.push({ x: q.x, y: q.y - 22, t: 0 }); this.host.play(`lamp:${i}`); }));
    this.crowning = true; this.after(2.6, () => { this.crowning = false; this.startStorm(); this.host.play("petals"); this.pop(this.hub.x, this.hub.y - this.crown - 3, "The whole valley", "#ffd8ea"); const now = this.w; if (!now.lit.includes("valley")) now.lit.push("valley"); this.host.changed(); }); // the save may be a new object by now
  }
  /** The picture follows the save: lit lanterns are the lit ones, opened bottles are gone. */
  private dress() { const lit = this.w.lit; for (const s of this.hub.spots) if (s.kind === "lantern") { const p = this.own.get(s.id); if (p) p.variant = lit.includes(String(s.n)) ? 1 : 0; } }

  // ---- the bell
  private ringing: { x: number; y: number; t: number; swing: number } | null = null; private waves: { x: number; y: number; t: number }[] = []; private birds: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  private toll(s: Spot) {
    const p = this.own.get(s.id), x = p?.x ?? s.x, y = p?.y ?? s.y; if (this.ringing && this.ringing.t < 1.1) return;
    this.ringing = { x, y, t: 0, swing: Math.min(1.4, (this.ringing?.swing ?? 0) * 0.5 + 1) }; this.waves.push({ x, y: y - 6, t: 0 }); this.host.play("toll"); this.note("bell"); this.look(70, -160, 6.5);
    for (let i = 0; i < 16; i++) this.birds.push({ x: x + (Math.random() - 0.5) * 60, y: y - 60 - Math.random() * 30, vx: (Math.random() - 0.5) * 120 - 20, vy: -30 - Math.random() * 50, t: -Math.random() * 0.4 });
    if (this.later.some((q) => q.f === this.answer)) return; this.after(5.2, this.answer);
  }
  /** Somebody always hears it. */
  private answer = () => { this.host.play("answer"); const h = this.hub; this.pop(h.x, h.y - 60, "... and far away, another one", "#bfeaff"); };

  // ---- the mushrooms
  private down = -1; private tune: { n: number; t: number }[] = []; private quiet = 0; private echo: { list: { n: number; t: number }[]; t: number; i: number; far: boolean } | null = null; private glowT = new Map<string, number>(); private eyes: { x: number; y: number; t: number }[] = [];
  private stepShrooms(dt: number) {
    const h = this.hub; let on = -1, any = false;
    for (const s of h.spots) if (s.kind === "shroom") {
      const g = (this.glowT.get(s.id) ?? 0) - dt; this.glowT.set(s.id, Math.max(0, g)); const p = this.own.get(s.id); if (p) p.y = s.y - (g > 0.75 ? 0 : g > 0 ? Math.round(Math.abs(Math.sin((0.75 - g) * 9)) * 5 * g) : 0) + (g > 0.75 ? 1 : 0);
      if (Math.hypot(s.x - h.x, s.y - h.y) < 200) any = true; if (Math.abs(s.x - h.x) < 13 && Math.abs(s.y - 1 - h.y) < 9) on = s.n ?? 0;
    }
    if (!any) { this.tune.length = 0; this.echo = null; return; }
    if (on !== this.down) { this.down = on; if (on >= 0) { this.sing(on, false); if (!this.echo) { this.tune.push({ n: on, t: this.t }); this.quiet = 0; } } }
    if (this.echo) {
      const e = this.echo; e.t += dt; while (e.i < e.list.length && e.t >= e.list[e.i].t) { this.sing(e.list[e.i].n, true); e.i++; }
      if (e.i >= e.list.length && e.t > e.list[e.list.length - 1].t + 1.1) { this.echo = null; this.note("choir"); if (new Set(e.list.map((q) => q.n)).size >= 7) { this.host.play("owl"); this.burst(h.x, h.y - 20, 50, NOTE, 110, -10); for (const s of h.spots) if (s.kind === "shroom") this.glowT.set(s.id, 1); } }
    } else if (this.tune.length && (this.quiet += dt) > 2.2) {
      const list = this.tune.slice(-16); this.tune = []; if (list.length < 4) return; const t0 = list[0].t; this.echo = { list: list.map((q) => ({ n: q.n, t: Math.min(20, q.t - t0) + 0.9 })), t: 0, i: 0, far: true };
      this.pop(h.x, h.y - this.crown - 3, "The wood sings it back", "#b8ffc8"); const c = this.middle(); this.eyes = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + Math.random() * 0.4; return { x: c.x + Math.cos(a) * (150 + Math.random() * 50), y: c.y + Math.sin(a) * (92 + Math.random() * 26), t: -i * 0.35 }; });
    }
  }
  private middle() { let x = 0, y = 0, n = 0; for (const s of this.hub.spots) if (s.kind === "shroom") { x += s.x; y += s.y; n++; } return { x: x / (n || 1), y: y / (n || 1) }; }
  private sing(n: number, far: boolean) {
    this.host.play(far ? `echo:${n}` : `note:${n}`); const s = this.hub.spots.find((q) => q.kind === "shroom" && q.n === n); if (!s) return;
    this.glowT.set(s.id, 0.9); this.ring(s.x, s.y - 2, 30, NOTE[n % 7]); for (let i = 0; i < 9; i++) this.bit({ x: s.x + (Math.random() - 0.5) * 24, y: s.y - 30, vx: (Math.random() - 0.5) * 26, vy: -14 - Math.random() * 26, g: 6, life: 1 + Math.random(), col: i % 3 ? NOTE[n % 7] : "#ffffff", size: i % 4 ? 1 : 2, add: true });
  }

  // ---- the big light, and who sees it
  beam = { on: false, a: 0.4, k: 0 }; private boat = { t: 0, from: 0, say: -1, sayT: 0 };
  /** Where the boat is on its way home: 0 nobody out there, 1 a light, 2 a boat, 3 moored. */
  get boatStage() { return this.w.tags.boat ?? 0; }
  private switch(s: Spot) {
    if (this.beam.on) { this.beam.on = false; this.host.play("click"); return; }
    this.beam.on = true; this.host.play("beacon"); const w = this.w, st = this.boatStage; this.boat = { t: 0, from: st, say: -1, sayT: 0 };
    if (st >= 3 || this.sailed) return; this.sailed = true; w.tags.boat = st + 1; this.host.changed();
    this.after(4.2, () => { const b = this.boatPos(); this.look(b.x - s.x, b.y - s.y, 6.5); this.watch = true; this.host.play("horn"); this.pop(this.hub.x, this.hub.y - this.crown - 3, ["Out there, something blinks back", "It has come closer", "Somebody is coming in"][st], "#fff0c8"); });
  }
  private sailed = false; private turned = false; private watch = false; // the eyes stay on the boat until one walks on
  private lamp() { const s = this.hub.spots.find((q) => q.kind === "beacon"); if (!s) return null; const p = this.own.get(s.id); return { x: p?.x ?? s.x, y: (p?.y ?? s.y - 16) - 142, fx: s.x, fy: s.y }; }
  private boatPos() {
    const l = this.lamp()!, P: [number, number][] = [[330, 210], [252, 138], [196, 112], [-150, 78]], st = this.boatStage, k = this.beam.on && st > this.boat.from ? smooth((this.boat.t - 4.2) / (st === 3 ? 13 : 9)) : 1, a = P[Math.min(st, this.boat.from)] ?? P[0], b = P[st] ?? P[0], f = st > this.boat.from ? a : b;
    return { x: l.fx + f[0] + (b[0] - f[0]) * k, y: l.fy + f[1] + (b[1] - f[1]) * k + (st === 3 && k < 1 ? Math.sin(k * Math.PI) * 104 : 0), k, home: st === 3 && k >= 1 };
  }

  // ---- the telescope
  private lens: { x: number; y: number; t: number; s: Spot; found: string; ft: number; moon: number; stars: { x: number; y: number; t: number }[]; next: number } | null = null;
  private intoSky(s: Spot) { const h = this.hub; h.view = "back"; h.moving = false; h.travel = null; h.skate.stow(true); this.lens = { x: 470, y: 210, t: 0, s, found: "", ft: 0, moon: 0, stars: [], next: 2.4 }; this.host.play("lens"); }
  /** The hero is taken elsewhere: whatever was going on here ends without walking back to it. */
  leave() { this.acts.finish(); this.rest = null; this.tale = null; this.lens = null; this.close(); this.look(0, 0); }
  private leaveSky() { this.lens = null; this.host.play("lens"); }
  private stepSky(dt: number) {
    const l = this.lens; if (!l) return; l.t += dt; l.ft += dt; let best = "", bd = 40;
    for (const p of PICTURES) { const [cx, cy] = mid(p.at), d = Math.hypot(cx - l.x, cy - l.y); if (d < bd) { bd = d; best = p.id; } }
    if (best !== l.found) { l.found = best; l.ft = 0; if (best) this.host.play("star"); }
    if (best && l.ft > 1.1 && this.note(`sky:${best}`)) this.host.play("feat");
    l.moon = Math.hypot(MOON[0] - l.x, MOON[1] - l.y) < 42 ? l.moon + dt : 0;
    if ((l.next -= dt) < 0) { l.next = 3 + Math.random() * 5; l.stars.push({ x: l.x + (Math.random() - 0.2) * 150, y: l.y - 40 - Math.random() * 70, t: 0 }); }
    for (const q of l.stars) q.t += dt; l.stars = l.stars.filter((q) => q.t < 1.1);
  }

  // ---- something warm, something bright, something cold
  private serve(s: Spot) { const food: Food = s.region === "beach" ? "blue" : s.region === "market" && s.n === 3 ? "nuts" : FOOD_OF[s.n ?? 0] ?? "cocoa"; this.hold = { food, t: 90 }; this.host.play(food === "nuts" ? "page" : "sip"); this.hub.skate.stow(true); this.pop(this.hub.x, this.hub.y - this.crown - 3, food === "blue" ? "Something blue" : food, "#ffe0b8"); this.after(0.7, () => this.show({ kind: "wood", title: s.name, lines: [{ text: FOODS[food].line }] }, s.x, s.y, 60)); }
  private brew = { i: -1, t: 0, x: 0, y: 0, turn: 0 }; private prints: { x: number; y: number; t: number; a: number; col: string; side: number }[] = [];
  private stir(s: Spot) { let i = this.brew.i; while (i === this.brew.i) i = Math.floor(Math.random() * BREW.length); this.brew = { i, t: 120, x: this.hub.x, y: this.hub.y, turn: 1.4 }; this.host.play("brew"); this.burst(s.x, s.y - 26, 26, [BREW[i], "#ffffff", BREW[i]], 70, 60); this.after(0.9, () => this.pop(this.hub.x, this.hub.y - 48, "Now walk", BREW[i])); }
  private roll: { s: Spot; t: number } | null = null; private track: { x: number; y: number }[] = []; private nod = 0;
  private snow(s: Spot) { const n = this.w.tags.snow ?? 0; if (this.roll) return; if (n >= 3) { this.nod = 1.2; this.host.play("snow"); this.burst(s.x, s.y - 40, 10, ["#ffffff", "#cfe0ff"], 40); return; } const go = () => { this.track = []; this.roll = { s, t: 0 }; this.host.play("snow"); }, h = this.hub; if (h.skate.on) { go(); return; }
    // Behind the ball the whole way round, both hands on it.
    const at = (k: number): [number, number] => { const t = k * 2.2, p = this.rollAt(t), q = this.rollAt(t + 0.06), d = Math.max(0.01, Math.hypot(q.x - p.x, q.y - p.y)); return [s.x + p.x - ((q.x - p.x) / d) * (p.r + 8), s.y + p.y - ((q.y - p.y) / d) * (p.r + 4) + 1]; };
    this.acts.to([at(0)], () => { go(); const x0 = h.x, y0 = h.y, leg = (a: number, b: number): Leg => { const p = at(a), q = at(b), side = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) * 0.8; return { t: 2.2 * (b - a), act: "push", loop: 13, view: side ? "side" : q[1] < p[1] ? "back" : "front", flip: side && q[0] < p[0], go: (k) => { const [x, y] = at(a + (b - a) * k), m = Math.min(1, (a + (b - a) * k) * 6); return [x0 + (x - x0) * m, y0 + (y - y0) * m]; } }; }; this.acts.play(Array.from({ length: 11 }, (_, i) => leg((i * 0.86) / 11, ((i + 1) * 0.86) / 11)), undefined, true); }); }
  private rollAt(t: number) { const k = smooth(t / 2.1), a = -0.6 + k * 5.4, R = 54 * (1 - k * k); return { x: Math.cos(a) * R, y: Math.sin(a) * R * 0.55 + 2, r: Math.round(3 + k * (this.w.tags.snow ? 5 : 8)) }; }
  private spray: { s: Spot; t: number; next: number } | null = null;
  private slam: { s: Spot; t: number } | null = null; private hop: { n: number; x: number; y: number; t: number } | null = null; private gone = new Set<string>(); private koi: { x: number; y: number; t: number } | null = null;
  private rings: { x: number; y: number; r: number; t: number; col: string }[] = [];
  private ring(x: number, y: number, r: number, col: string) { this.rings.push({ x, y, r, t: 0, col }); }

  // ---- the garden of the Shelter: found toys lie here, and somebody plays with them
  private toys: { n: number; x: number; y: number; vx: number; vy: number; z: number; vz: number }[] = [];
  private garden() {
    const g = this.hub.stations.find((s) => s.id === "shelter"); if (!g) return; const have = this.w.toys.map(Number); if (have.length === this.toys.length) return;
    for (const n of have) if (!this.toys.some((q) => q.n === n)) this.toys.push({ n, x: g.x - 70 + ((n * 37) % 141), y: g.y + 20 + ((n * 23) % 38), vx: 0, vy: 0, z: 0, vz: 0 }); this.toys = this.toys.filter((q) => have.includes(q.n));
  }
  /** Where one of the freed ones would like to go: to a toy, more often than not. */
  playAt(): { x: number; y: number } | null { return this.toys.length && Math.random() < 0.62 ? this.toys[Math.floor(Math.random() * this.toys.length)] : null; }
  /** A nose, a paw: whatever lies in the way gets a push. */
  nudge(x: number, y: number, face: number) { const g = this.hub.stations.find((s) => s.id === "shelter")!; for (const q of this.toys) if (q.z <= 0 && Math.abs(q.x - x) < 9 && Math.abs(q.y - y) < 7) { const back = Math.abs(q.x - g.x) > 80 ? Math.sign(g.x - q.x) : face; q.vx = back * (34 + Math.random() * 40); q.vy = (g.y + 38 - q.y) * 0.8 + (Math.random() - 0.5) * 26; q.vz = 46 + Math.random() * 40; if (Math.hypot(this.hub.x - q.x, this.hub.y - q.y) < 150 && q.n !== 13) this.host.play(q.n === 0 || q.n === 9 ? "squeak" : "tick"); } }

  // ---------------------------------------------------------------- every step
  private last: WorldSave | null = null;
  step(dt: number) {
    const h = this.hub, w = this.w; this.t += dt; this.pressed = Math.max(0, this.pressed - dt);
    if (w !== this.last) { this.last = w; this.dress(); } this.garden();
    for (const q of this.later) q.t -= dt; const due = this.later.filter((q) => q.t <= 0); if (due.length) { this.later = this.later.filter((q) => q.t > 0); for (const q of due) q.f(); }
    // Where the camera looks: slowly there, a little quicker back.
    const e = this.eye; if (e.hold > 0 && (e.hold -= dt) <= 0) { e.tx = e.ty = 0; } const f = e.tx || e.ty ? 2.6 : 3.6, q = Math.min(dt, 1 / 30); e.vx += (f * f * (e.tx - e.x) - 2 * f * e.vx) * q; e.vy += (f * f * (e.ty - e.y) - 2 * f * e.vy) * q; e.x += e.vx * q; e.y += e.vy * q; if (!e.tx && !e.ty && Math.hypot(e.x, e.y) < 0.5 && Math.hypot(e.vx, e.vy) < 4) e.x = e.y = e.vx = e.vy = 0; // starts softly and comes to rest softly
    if (this.card && Math.hypot(h.x - this.cardAt.x, h.y - this.cardAt.y) > this.cardAt.r) this.close();
    this.acts.step(dt); if (this.rest) { this.rest.t += dt; if (h.travel) this.getUp(); }
    if (this.lens && (h.travel || h.skate.on)) this.leaveSky();
    if (this.koi) { this.koi.t += this.rest ? dt : -dt * 2; if (this.koi.t < 0) this.koi = null; else this.koi.t = Math.min(6, this.koi.t); }
    if (this.tale) { this.tale.t += dt; if (this.tale.t > 9.5) this.nextBeat(); }
    if (this.hold && (this.hold.t -= dt) <= 0) this.hold = null;
    if (this.scene && (this.scene.t += dt) > ACT_TIME[this.scene.e.act]) this.scene = null;
    if (this.eight && (this.eight.t += dt) > 11) this.eight = null;
    if (this.slam) { const s = this.slam, t0 = s.t; s.t += dt; if (t0 < 0.62 && s.t >= 0.62) { this.host.play("thump"); this.burst(s.s.x, s.s.y - 22, 22, [REGIONS[s.s.region].color, "#ffffff"], 80); if (!w.stamps.includes(s.s.region)) w.stamps.push(s.s.region); this.host.changed(); } if (s.t > 1.05) { if (h.quiet) s.t = 1.05; /* the book waits until the talk is over */ else { this.slam = null; this.host.passport(s.s.region, true); } } }
    if (this.hop && (this.hop.t += dt) > 0.7) this.hop = null;
    if (this.ringing && (this.ringing.t += dt) > 9) this.ringing = null;
    if (this.storm > 0) this.storm = Math.max(0, this.storm - dt);
    this.stepShrooms(dt); this.stepSky(dt);
    if (this.beam.on) { this.beam.a += dt * 0.5; this.beam.k = Math.min(1, this.beam.k + dt * 0.7); this.boat.t += dt; } else this.beam.k = Math.max(0, this.beam.k - dt * 1.4);
    if (this.watch && this.lamp()) { const b = this.boatPos(), far = b.k < 1 || (this.boatStage === 3 && this.boat.from < 3); if (far) this.look(b.x - h.x, b.y - h.y - (b.home ? 20 : 0), 2.5); else this.watch = false; }
    if (this.beam.on && this.boatStage === 3 && this.boat.from < 3 && this.boatPos().home) { const b = this.boat; b.sayT += dt; const i = Math.floor(b.sayT / 4.2); if (i !== b.say && i < BOAT_LINES.length) { b.say = i; this.host.play("coo"); } if (b.sayT > 4.2 * BOAT_LINES.length + 1) { b.from = 3; b.say = -1; this.look(0, 0); } }
    // Rolling, spraying, stirring, and the tracks of a stirred Stray.
    if (this.roll) { const r = this.roll, p = this.rollAt(r.t); r.t += dt; if (Math.hypot((this.track.at(-1)?.x ?? 999) - p.x, (this.track.at(-1)?.y ?? 0) - p.y) > 3) this.track.push({ x: p.x, y: p.y }); if (Math.random() < dt * 24) this.bit({ x: r.s.x + p.x, y: r.s.y + p.y, vx: (Math.random() - 0.5) * 30, vy: -20, g: 90, life: 0.5, col: "#ffffff" }); if (r.t > 2.3) { this.roll = null; w.tags.snow = Math.min(3, (w.tags.snow ?? 0) + 1); this.host.changed(); this.host.play("thump"); this.burst(r.s.x, r.s.y - 8 * w.tags.snow, 18, ["#ffffff", "#cfe0ff"], 60); if (w.tags.snow === 3) this.after(0.5, () => { this.pop(r.s.x, r.s.y - 66, "It has your ears", "#e8f2ff"); this.host.play("star"); }); } }
    if (this.nod > 0) this.nod -= dt;
    if (this.spray) { const s = this.spray, t0 = s.t; s.t += dt; if (Math.floor(s.t / 0.42) > Math.floor(t0 / 0.42) && s.t > 0.4 && s.t < 2.4) this.host.play("spray"); if (s.t > 0.6 && t0 <= 0.6) { w.tags[wallOf(s.s)] = s.next; this.host.changed(); } if (s.t > 2.8) this.spray = null; }
    if (this.brew.turn > 0) this.brew.turn -= dt;
    if (this.brew.t > 0) { const b = this.brew; b.t -= dt; const d = Math.hypot(h.x - b.x, h.y - b.y); if (d > 40) { b.x = h.x; b.y = h.y; } else if (d > 13) { const a = Math.atan2(h.y - b.y, h.x - b.x), side = this.prints.length % 2 ? 1 : -1; this.prints.push({ x: h.x - Math.sin(a) * 3 * side, y: h.y + Math.cos(a) * 2 * side, t: 0, a, col: BREW[b.i], side }); if (this.prints.length > 90) this.prints.shift(); b.x = h.x; b.y = h.y; } }
    for (const p of this.prints) p.t += dt; if (this.prints[0]?.t > 14) this.prints.shift();
    for (const b of this.birds) { b.t += dt; if (b.t < 0) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 14 * dt; b.vx += Math.sin(b.t * 2 + b.y) * 20 * dt; } this.birds = this.birds.filter((b) => b.t < 6);
    for (const v of this.waves) v.t += dt; this.waves = this.waves.filter((v) => v.t < 6.5); for (const q of this.wake) q.t += dt; this.wake = this.wake.filter((q) => q.t < 1.6);
    for (const q of this.rings) q.t += dt; this.rings = this.rings.filter((q) => q.t < 0.8); for (const q of this.pops) q.t += dt; this.pops = this.pops.filter((q) => q.t < 2.6); for (const q of this.eyes) q.t += dt; this.eyes = this.eyes.filter((q) => q.t < 9);
    for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; } this.bits = this.bits.filter((b) => b.t < b.life);
    for (const q of this.toys) { if (q.z > 0 || q.vz > 0) { q.z = Math.max(0, q.z + q.vz * dt); q.vz -= 210 * dt; if (q.z <= 0 && q.vz < 0) { q.vz = q.vz < -40 ? -q.vz * 0.45 : 0; } } q.x += q.vx * dt; q.y += q.vy * dt; const s = Math.exp(-dt * (q.z > 0 ? 0.6 : 4)); q.vx *= s; q.vy *= s; }
  }
  steer(mx: number, my: number, dt: number): [number, number] {
    const l = this.lens;
    if (l) { l.x = Math.max(60, Math.min(SKY_W - 60, l.x + mx * dt * 92)); l.y = Math.max(60, Math.min(SKY_H - 74, l.y + my * dt * 92)); return [0, 0]; }
    if (this.rest) { if (Math.hypot(mx, my) < 0.35 || this.rest.t < 0.35) return [0, 0]; this.getUp(); }
    const busy = this.acts.steer(mx, my, dt); if (busy) return busy;
    else if (this.eye.hold > 0 && Math.hypot(mx, my) > 0.35) { this.watch = false; this.look(0, 0); }
    return [mx, my];
  }
  hero(): HeroLook | null {
    const h = this.hub, r = this.rest, now = this.acts.hero(); if (now) return now;
    if (r) { const p = r.kind === "soak" ? soakPose(h.look) : r.back ? backPose(h.look) : sitPose(h.look, r.seat); return { img: p.frames[Math.floor(this.t * 5) % p.frames.length], ax: p.ax, ay: p.ay, lift: r.kind === "soak" ? (Math.sin(this.t * 1.6) > 0 ? 1 : 0) : r.seat, flip: r.flip, shadow: r.kind !== "soak" }; }
    if (this.hold && !h.skate.on) { const f = Math.floor(h.t * (h.moving ? 15 : 6)); return { img: carryFrame(h.look, h.view, h.moving ? "run" : "idle", f, FOODS[this.hold.food].art), ax: AV_W / 2, ay: AV_FOOT, flip: h.flip, shadow: true }; }
    return null;
  }
  /** Somebody else on a bench: whoever stands exactly there and does not move is sitting. */
  seated(x: number, y: number, look: Parameters<typeof sitPose>[0]): HeroLook | null {
    for (const s of this.hub.spots) if (s.kind === "sit" && Math.abs(y - s.y - 1) < 2 && (Math.abs(x - s.x) < 2 || Math.abs(x - s.x - 11) < 2)) { const p = sitPose(look, s.n ?? 9); return { img: p.frames[Math.floor(this.t * 5) % p.frames.length], ax: p.ax, ay: p.ay, lift: s.n ?? 9, flip: (s.face ?? ((PEEK[s.region]?.[0] ?? 0) < 0 ? -1 : 1)) < 0, shadow: true }; }
    return null;
  }
  aim(r: Renderer) { const e = this.eye; if (e.x || e.y) r.follow(r.camX + r.w / 2 + Math.round(e.x), r.camY + r.h / 2 + Math.round(e.y)); }

  // ---------------------------------------------------------------- pictures
  floor(r: Renderer) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    if (this.track.length) { const s = this.hub.spots.find((q) => q.kind === "snowman"); if (s && r.onScreen(s.x, s.y, 80)) for (const q of this.track) { c.fillStyle = "#8fa6dc"; c.fillRect(X(s.x + q.x) - 3, Y(s.y + q.y) - 1, 7, 3); c.fillStyle = "#b8ccf4"; c.fillRect(X(s.x + q.x) - 3, Y(s.y + q.y) + 2, 7, 1); } }
    if (this.koi) { const k = smooth(this.koi.t / 4); for (let i = 0; i < 6; i++) { const a = this.t * (0.55 + i * 0.05) + i * 1.05, R = 14 + i * 3 + (1 - k) * 90, x = this.koi.x + Math.cos(a) * R, y = this.koi.y + Math.sin(a) * R * 0.5; if (!this.water(x, y)) continue; const s = koiSprite(i, Math.floor(this.t * 5 + i)); c.save(); c.globalAlpha = 0.9; c.translate(X(x), Y(y)); if (Math.sin(a) > 0) c.scale(-1, 1); c.drawImage(s, -4, -1); c.restore(); } }
  }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), w = this.w, h = this.hub;
    const toy = (n: number, x: number, y: number, z = 0) => { const s = propSprite({ kind: "w_toy", variant: n, x: 0, y: 0, r: 0 } as Prop); c.fillStyle = "#0b0c1666"; c.fillRect(X(x) - 4, Y(y) - 1, 9, 2); c.drawImage(s.img, X(x) - s.ax, Y(y - z) - s.ay); };
    for (const s of h.spots) {
      if (!r.onScreen(s.x, s.y, 120)) continue;
      if (s.kind === "toy" && !w.toys.includes(String(s.n))) add(s.y, () => toy(s.n ?? 0, s.x, s.y));
      else if (s.kind === "campfire") { const p = this.own.get(s.id); if (!p || p.kind === "w_heater") continue; const small = p.kind === "w_brazier"; add(p.y + 0.4, () => { const f = fireFrame(Math.floor(this.t * 13)); if (small) c.drawImage(f, 0, 0, 26, 34, X(p.x) - 7, Y(p.y) - 36, 14, 22); else c.drawImage(f, X(p.x) - 13, Y(p.y) - 37); }); }
      else if (s.kind === "snowman") {
        const n = w.tags.snow ?? 0; if (n) add(s.y, () => { const dx = h.x - s.x, caught = Math.abs(dx) < 60 && h.y > s.y && h.view === "back" ? 0 : Math.sign(Math.round(dx / 14)), img = snowStray(n, h.look, n > 2 ? caught : 0), tip = this.nod > 0 && Math.floor(this.nod * 5) % 2 ? 1 : 0; c.drawImage(img, X(s.x) - 16, Y(s.y) - 45 + tip); });
        if (this.roll?.s === s) { const q = this.rollAt(this.roll.t), up = this.roll.t > 1.9 ? smooth((this.roll.t - 1.9) / 0.4) * [0, 12, 24][n] : 0; add(s.y + q.y + 1, () => { const b = snowBall(q.r); c.drawImage(b, X(s.x + q.x) - q.r - 1, Y(s.y + q.y - up) - q.r * 2); }); }
      } else if (s.kind === "tag") {
        const cur = this.spray?.s === s ? this.spray : null, v = w.tags[wallOf(s)] ?? 0, y = (this.own.get(s.id)?.y ?? s.y) + 0.5; if (!v && !cur) continue;
        add(y, () => { const put = (val: number, done: number) => { const m = markSprite(SPECIES_IDS[Math.floor((val - 1) / 10)] ?? "cat", (val - 1) % 10, done); c.drawImage(m, X(s.x) - (m.width >> 1), Y(y) - 46); return m; }; if (cur && cur.t > 0.6) put(cur.next, Math.min(1, (cur.t - 0.6) / 1.8)); else if (v) put(v, 1); });
      } else if (s.kind === "bell" && this.ringing) { const b = this.ringing; add(b.y + 0.5, () => { const sw = Math.sin(b.t * 4.4) * b.swing * Math.exp(-b.t * 0.42) * 3.2; c.drawImage(bigBell(Math.round(sw)), X(b.x) - 19, Y(b.y) - 56); }); }
    }
    if (this.gone.size) for (const id of this.gone) { const p = this.own.get(id); if (p && p.x > 0) p.x -= 1e5; }
    for (const q of this.toys) if (r.onScreen(q.x, q.y, 20)) add(q.y, () => toy(q.n, q.x, q.y, q.z));
    if (this.hop) { const q = this.hop, k = q.t / 0.7; add(h.y + 1, () => toy(q.n, q.x + (h.x - q.x) * k, q.y + (h.y - 14 - q.y) * k, Math.sin(k * Math.PI) * 34)); }
    if (this.slam) { const s = this.slam.s, t = this.slam.t, z = t < 0.62 ? 46 * (1 - (t / 0.62) ** 3) + (t < 0.2 ? -8 * (t / 0.2) : -8 + ((t - 0.2) / 0.42) * 8) : Math.max(0, Math.sin((t - 0.62) * 9)) * 5; add(s.y + 2, () => c.drawImage(stamperSprite(), X(s.x) - 12, Y(s.y - 18 - Math.max(0, z)) - 32)); }
    // The boat on its way, and whoever stands at the rail.
    const l = this.boatStage ? this.lamp() : null; if (l && this.boatStage > 0) { const b = this.boatPos(); if (r.onScreen(b.x, b.y, 90)) add(b.y, () => {
      if (this.boatStage === 1) return; const bob = Math.round(Math.sin(this.t * 1.5)), face = -1 as const;
      const img = boatArt(face, BOAT_NAME, true), pim = figureAt(PIM_LOOK, "side", "idle", this.t); c.save(); c.beginPath(); c.rect(X(b.x) - BOAT_W, Y(b.y) - BOAT_H - 20, BOAT_W * 2, BOAT_H + 20 + 1); c.clip();
      c.save(); c.translate(X(b.x) + face * 20, Y(b.y) - 13 + bob - AV_FOOT); if (face < 0) c.scale(-1, 1); if (pim) c.drawImage(pim, -AV_W / 2, 0); c.restore(); c.drawImage(img, face > 0 ? X(b.x) - BOAT_X : X(b.x) - (BOAT_W - BOAT_X), Y(b.y) - BOAT_Y + bob); c.restore();
      c.fillStyle = "#8ad8ff"; for (let i = 0; i < 7; i++) { const k = (this.t * 0.8 + i * 0.29) % 1; c.globalAlpha = (1 - k) * 0.7; c.fillRect(X(b.x) - 38 + i * 12 - Math.round(k * 6) * face, Y(b.y) + (i % 3), 7, 1); } c.globalAlpha = 1;
    }); }
    if (this.rest?.kind === "soak" && this.rest.t > 5) { const y = h.y + 3, x = h.x + 27, pals = h.palIds; if (pals.length) add(y, () => { const k = smooth((this.rest ? this.rest.t - 5 : 0) / 1.4); c.save(); c.beginPath(); c.rect(X(x) - 24, Y(y) - 50, 48, 50); c.clip(); drawPal(c, X(x) + Math.round((1 - k) * 40), Y(y) + 9 + (Math.sin(this.t * 1.7) > 0 ? 1 : 0), pals[this.rest!.pal % pals.length], 0, -1, 0); c.restore(); }); }
  }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    const w = this.w;
    for (const s of this.hub.spots) {
      if (!r.onScreen(s.x, s.y, 130)) continue;
      if (s.kind === "lantern" && w.lit.includes(String(s.n))) add({ x: s.x, y: s.y - 16, r: 104 + Math.sin(this.t * 5 + s.x) * 3, color: "#ffb45a", a: 0.72 });
      else if (s.kind === "campfire") { const p = this.own.get(s.id) ?? s, snow = "kind" in p && p.kind === "w_heater"; add({ x: p.x, y: p.y - (snow ? 26 : 14), r: ((this.rest?.s === s ? 150 : 110) + Math.sin(this.t * 11) * 4 + Math.sin(this.t * 7.3) * 3) * (snow ? 0.72 : 1), color: snow ? "#e0662a" : "#ff9a4a", a: snow ? 0.42 : 0.8 }); } // snow throws the light back: less is enough
      else if (s.kind === "shroom") { const g = this.glowT.get(s.id) ?? 0; if (g > 0) add({ x: s.x, y: s.y - 18, r: 90 * g + 20, color: NOTE[(s.n ?? 0) % 7], a: 1 }); }
      else if (s.kind === "cauldron" && this.brew.t > 0) add({ x: s.x, y: s.y - 20, r: 84, color: BREW[this.brew.i], a: 1 });
    }
    const up = this.risen; if (up) for (const f of this.afloat()) if (r.onScreen(f.x, f.y, 50)) add({ x: f.x, y: f.y - 3, r: 44 * up, color: "#ffae62", a: 0.8 });
    if (this.ringing) { const v = this.ringing; for (const p of this.flames) { const at = v.t - Math.hypot(p.x - v.x, (p.y - v.y) / 0.6) / 150; if (at > 0 && at < 1.6 && r.onScreen(p.x, p.y, 90)) add({ x: p.x, y: p.y - 10, r: 100 * (1 - at / 1.6) + 20, color: "#ffd890", a: 1 }); } }
    if (this.scene) add({ x: this.scene.x + 10, y: this.scene.y - 10, r: 80, color: "#ffc070", a: 0.9 * smooth(Math.min(this.scene.t * 2, ACT_TIME[this.scene.e.act] - this.scene.t)) });
    for (const p of this.prints) if (p.t < 6 && r.onScreen(p.x, p.y, 20) && Math.round(p.x) % 2) add({ x: p.x, y: p.y, r: 20, color: p.col, a: 0.6 * (1 - p.t / 6) });
    const l = this.beam.k > 0 ? this.lamp() : null; if (l && r.onScreen(l.fx, l.fy, 520)) { const k = this.beam.k, dx = Math.cos(this.beam.a), dy = Math.sin(this.beam.a) * 0.6; for (let i = 1; i < 6; i++) add({ x: l.fx + dx * i * 78, y: l.fy + dy * i * 78 - 10, r: (44 + i * 17) * k, color: "#fff0c0", a: 1 }); add({ x: l.x, y: l.y, r: 90 * k, color: "#ffe9a8", a: 1 }); }
    if (l && this.boatStage > 1) { const b = this.boatPos(); if (r.onScreen(b.x, b.y, 90)) add({ x: b.x, y: b.y - 20, r: 70, color: "#ffc070", a: 0.9 }); }
  }
  glow(r: Renderer, dt: number) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), h = this.hub, w = this.w, t = this.t, lean = r.low || !r.full; let puffs = 0;
    const steam = (x: number, y: number, seed: number, high = 22, a = 0.5) => { if (puffs++ > 24) return; for (let i = 0; i < 2; i++) { const k = (t * 0.55 + seed * 0.37 + i * 0.5) % 1; c.globalAlpha = a * Math.sin(k * Math.PI); c.drawImage(puff("#dfe6f4", i), X(x) - 7 + Math.round(Math.sin(k * 5 + seed) * 4), Y(y) - 6 - Math.round(k * high)); } c.globalAlpha = 1; };
    // Paw prints of light; behind them something small grows and is gone again.
    for (const p of this.prints) { if (!r.onScreen(p.x, p.y, 10)) continue; c.globalAlpha = Math.min(1, (14 - p.t) / 3); if (p.t < 5) { c.globalAlpha *= 1 - (p.t / 5) * 0.8; c.save(); c.translate(X(p.x), Y(p.y)); c.rotate((Math.round((p.a + Math.PI / 2) / (Math.PI / 2)) * Math.PI) / 2); c.drawImage(printSprite(p.col), -2, -2); c.restore(); } if (p.t > 1.2) { const st = p.t < 11 ? Math.min(4, Math.floor((p.t - 1.2) * 3)) : Math.max(0, 4 - Math.floor((p.t - 11) * 2)), b = bloomSprite(p.col, st); c.globalAlpha = 1; c.drawImage(b, X(p.x) - 1 + p.side * 2, Y(p.y) - b.height + 1); } } c.globalAlpha = 1;
    c.globalCompositeOperation = "lighter";
    for (const s of h.spots) {
      if (!r.onScreen(s.x, s.y, 90)) continue;
      if (s.kind === "lantern" && w.lit.includes(String(s.n))) { c.globalAlpha = 0.24 + Math.sin(t * 6 + s.x) * 0.05; c.drawImage(r.glow("#ffb45a", 26), X(s.x) - 26, Y(s.y - 18) - 26); c.globalAlpha = 1; }
      if (s.kind === "campfire") { const p = this.own.get(s.id) ?? s, y = p.y - ("kind" in p && p.kind === "w_campfire" ? 14 : 24); c.globalAlpha = 0.26 + Math.sin(t * 9) * 0.05; c.drawImage(r.glow("#ff8a3a", 46), X(p.x) - 46, Y(y) - 46); c.globalAlpha = 1; if (Math.random() < dt * (lean ? 5 : 12) && !("kind" in p && p.kind === "w_heater")) this.bit({ x: p.x + (Math.random() - 0.5) * 14, y: y - 4, vx: (Math.random() - 0.5) * 14, vy: -26 - Math.random() * 30, g: -6, life: 0.9 + Math.random() * 0.9, col: ["#ffe08a", "#ff9a3a", "#ff6a2a"][Math.floor(Math.random() * 3)], add: true }); }
      if (s.kind === "shroom") { const g = this.glowT.get(s.id) ?? 0; if (g > 0) { c.globalAlpha = g * 0.8; c.drawImage(r.glow(NOTE[(s.n ?? 0) % 7], 40), X(s.x) - 40, Y(s.y - 24) - 40); c.globalAlpha = 1; } }
    }
    for (const q of this.wake) { const k = q.t / 1.6; c.globalAlpha = 1 - k; c.drawImage(r.glow("#ffd890", 60), X(q.x) - 60, Y(q.y) - 60); c.globalAlpha = 1; }
    this.drawBeam(r, dt);
    c.globalCompositeOperation = "source-over";
    // Far out: a small dark boat. When the light finds it, it answers and turns round.
    if (this.boatStage === 1 && this.lamp()) { const b = this.boatPos(), l = this.lamp()!; if (r.onScreen(b.x, b.y, 20)) { const a = Math.atan2((b.y - l.fy) / 0.6, b.x - l.fx), off = Math.abs(((this.beam.a - a) % TAU + TAU + Math.PI) % TAU - Math.PI), lit = this.beam.k > 0.5 && off < 0.3; if (lit) this.turned = true; const x = X(b.x), y = Y(b.y) + Math.round(Math.sin(t * 1.3)), img = farBoat(lit); c.save(); c.translate(x, y); if (this.turned) c.scale(-1, 1); c.drawImage(img, -7, -8); c.restore(); if (Math.floor(t * 1.6) % 5 < 2 || lit) { c.fillStyle = "#fff6d8"; c.fillRect(x - 1, y - 11, 3, 3); c.fillStyle = "#ffcf7a"; for (let i = 0; i < 5; i++) { c.globalAlpha = 0.7 - i * 0.12; c.fillRect(x - 2 + ((i + Math.floor(t * 3)) % 2), y + 2 + i * 2, 5 - (i >> 1), 1); } c.globalAlpha = 1; } } }
    if (this.beam.k > 0 && this.boatStage > 0) { const b = this.boatPos(), on = this.boatStage > 1 || Math.floor(t * 1.6) % 5 < 2; if (r.onScreen(b.x, b.y, 40) && on) halo(c, X(b.x) + (this.boatStage === 1 ? 0 : -13), Y(b.y) - (this.boatStage === 1 ? 12 : 44), this.boatStage === 1 ? 5 : 9, "#ffd890", 0.6); }
    for (const q of this.rings) { const k = q.t / 0.8; this.oval(c, X(q.x), Y(q.y), q.r * smooth(k * 1.3), 0.5, q.col, 1 - k); }
    // The toll goes over the hill; candles flare, and everybody who lies there sits up. At eight stones nobody does.
    for (const v of this.waves) for (let i = 0; i < 3; i++) { const R = (v.t - i * 0.16) * 150; if (R > 4) this.oval(c, X(v.x), Y(v.y), R, 0.6, i ? "#ffe9b0" : "#ffffff", Math.max(0, 1 - v.t / 6.2) * (i ? 0.4 : 0.8)); }
    if (this.ringing || this.waves.length) for (let i = 0; i < this.hill.length; i++) { const p = this.hill[i], v = this.ringing; if (!v || !r.onScreen(p.x, p.y, 30)) continue; const at = v.t - Math.hypot(p.x - v.x, (p.y - v.y) / 0.6) / 150, up = smooth(Math.min(at * 2.2, (4.4 + (i % 4) * 0.4 - at) * 1.6)); if (at > 0 && up > 0) { c.globalAlpha = 0.85; riser(c, i, X(p.x) + (i % 2 ? 12 : -12), Y(p.y) + 5, t, up); c.globalAlpha = 1; } }
    for (const b of this.birds) if (b.t > 0 && r.onScreen(b.x, b.y, 10)) c.drawImage(birdSprite(Math.floor(b.t * 11)), X(b.x) - 5, Y(b.y) - 3);
    if (this.scene) ghostScene(c, this.scene.e.act, X(this.scene.x), Y(this.scene.y), this.scene.t);
    if (this.eight) this.drawEight(c, X, Y);
    for (const q of this.eyes) if (q.t > 0 && r.onScreen(q.x, q.y, 10)) { const blink = (q.t * 0.9 + q.x) % 2.6 > 2.45; c.globalAlpha = Math.min(1, q.t * 3, (9 - q.t) * 2); c.fillStyle = "#ffe98a"; if (blink) { c.fillRect(X(q.x) - 4, Y(q.y) + 1, 3, 1); c.fillRect(X(q.x) + 2, Y(q.y) + 1, 3, 1); } else { c.fillRect(X(q.x) - 4, Y(q.y), 3, 3); c.fillRect(X(q.x) + 2, Y(q.y), 3, 3); c.fillStyle = "#1a1430"; c.fillRect(X(q.x) - 3, Y(q.y), 1, 3); c.fillRect(X(q.x) + 3, Y(q.y), 1, 3); } c.globalAlpha = 1; }
    if (this.tale) this.drawTale(c, X, Y);
    // Warm water, warm cups.
    if (this.rest?.kind === "soak") { for (let i = 0; i < 5; i++) steam(h.x - 34 + i * 17, h.y + ((i * 7) % 11) - 4, i, 30, 0.4); const k = (t * 0.45) % 1; this.oval(c, X(h.x), Y(h.y) + 1, 12 + k * 16, 0.42, "#e8fbff", (1 - k) * 0.7); }
    if (this.hold && !this.rest && this.hold.food !== "blue" && this.hold.food !== "nuts") steam(h.x + (h.view === "side" ? (h.flip ? -7 : 7) : 0), h.y - 14, 3, 14, 0.55);
    if (this.rest?.kind === "sit" && this.rest.s.region === "beach") for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; this.oval(c, X(h.x) + 9, Y(h.y) + 3, 5 + k * 34, 0.4, i % 2 ? "#5affe0" : "#b0fff4", (1 - k) * 0.9); }
    if (this.rest?.kind === "sit" && this.rest.s.region === "meadow") { const k = (t * 0.16) % 1; if (k < 0.12) { const q = k / 0.12, x = r.w * (0.9 - q * 0.6), y = r.h * (0.05 + q * 0.4); for (let i = 0; i < 16; i++) { c.globalAlpha = (1 - i / 16) * (1 - q * 0.5); c.fillStyle = i < 2 ? "#ffffff" : "#bfd8ff"; c.fillRect(Math.round(x + i * 3), Math.round(y - i * 2), i < 3 ? 2 : 1, i < 3 ? 2 : 1); } c.globalAlpha = 1; } }
    const up = this.risen; if (up) for (const f of this.afloat()) if (r.onScreen(f.x, f.y, 12)) { const x = X(f.x + Math.sin(t * 0.23 + f.s) * 9), y = Y(f.y + Math.sin(t * 0.31 + f.s * 2) * 4), k = smooth(up * 3 - (f.s % 7) * 0.28); if (k <= 0) continue; c.globalAlpha = k; const bob = Math.sin(t * 1.7 + f.s) > 0 ? 1 : 0; c.fillStyle = "#ffb86a"; for (let i = 0; i < 4; i++) { c.globalAlpha = k * (0.5 - i * 0.1); c.fillRect(x - 3 + i + (Math.floor(t * 2 + i + f.s) % 2), y + 2 + i * 2, 7 - i * 2, 1); } c.globalAlpha = k; c.drawImage(floatSprite(Math.floor(t * 5 + f.s)), x - 4, y - 5 + bob); c.globalAlpha = 1; }
    this.drawPetals(r, dt, lean);
    for (const b of this.bits) { if (!r.onScreen(b.x, b.y, 4)) continue; c.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2.2); c.fillStyle = b.col; c.fillRect(X(b.x), Y(b.y), b.size, b.size); } c.globalAlpha = 1;
    if (this.spray && this.spray.t > 0.6 && this.spray.t < 2.4) { const k = (this.spray.t - 0.6) / 1.8, x = this.spray.s.x - 18 + k * 36, y = this.spray.s.y - 40 + Math.sin(this.spray.t * 13) * 12; for (let i = 0; i < 3; i++) this.bit({ x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 30, vy: Math.random() * 16, g: 20, life: 0.4, col: ["#ff4fa8", "#7ce85a", "#ff9a2a", "#4ac8ff"][((this.spray.next - 1) % 10) % 4], size: 2 }); }
  }
  /** A ring of whole pixels, broken here and there. */
  private oval(c: CanvasRenderingContext2D, x: number, y: number, R: number, flat: number, col: string, a: number) { if (a <= 0 || R < 1) return; c.globalAlpha = a; c.fillStyle = col; const n = Math.min(220, Math.ceil(R * 3.2)); for (let i = 0; i < n; i++) { if (R > 40 && i % 5 > 2) continue; const q = (i / n) * TAU; c.fillRect(Math.round(x + Math.cos(q) * R), Math.round(y + Math.sin(q) * R * flat), R > 60 ? 2 : 1, 1); } c.globalAlpha = 1; }
  private drawTale(c: CanvasRenderingContext2D, X: (v: number) => number, Y: (v: number) => number) {
    const a = this.tale!, C = ["#fff0a8", "#ffc04a", "#ff8a2a"], bx = X(a.x), by = Y(a.y);
    a.old.forEach(([px, py], i) => { const k = a.t * 1.3 - (i % 7) * 0.05; if (k < 1) { const q = Math.max(0, k); c.globalAlpha = 1 - q; c.fillStyle = C[i % 3]; c.fillRect(Math.round(bx + px * 2 + Math.sin(i + q * 4) * q * 14), Math.round(by + py * 2 - q * 34), 2, 2); } });
    a.pts.forEach(([px, py], i) => { const k = smooth((a.t - 0.25 - (i % 23) * 0.028) * 1.25), sway = Math.sin(a.t * 3 + i * 1.7) * (1 - k) * 12, x = bx + px * 2 * k + sway, y = by + 46 * (1 - k) + py * 2 * k; c.globalAlpha = Math.min(1, k * 3); c.fillStyle = C[(i + Math.floor(a.t * 7 + (i % 5))) % 3]; c.fillRect(Math.round(x), Math.round(y), 2, 2); }); c.globalAlpha = 1;
  }
  private drawEight(c: CanvasRenderingContext2D, X: (v: number) => number, Y: (v: number) => number) {
    const e = this.eight!, k = smooth((e.t - 1.2) / 4.6), end = Math.min(1, (11 - e.t) * 0.8);
    e.from.forEach((p, i) => { const a = (i / e.from.length) * TAU + e.t * 0.9, R = 30 * k * (1 - smooth((e.t - 6) / 2)), lift = Math.min(1, e.t) * 16, x = p.x + (e.x + Math.cos(a) * R - p.x) * k, y = p.y - lift + (e.y + Math.sin(a) * R * 0.6 - p.y + lift) * k; halo(c, X(x), Y(y), 8, "#ffc060", 0.5 * end); c.globalAlpha = end; c.fillStyle = "#fff6d8"; c.fillRect(X(x) - 1, Y(y) - 2, 3, 4); c.globalAlpha = 1; });
    if (e.t > 7.6) { const g = Math.min(1, (e.t - 7.6) * 1.6) * end; halo(c, X(e.x), Y(e.y), 24, "#ffd98a", 0.5 * g); c.globalAlpha = g; const tick = "one cat.", tw = textWidth(tick.toUpperCase()); saying(c, tick.toUpperCase(), X(e.x) - (tw >> 1), Y(e.y) - 38, "#fff0c8"); c.globalAlpha = 1; }
  }
  private drawBeam(r: Renderer, dt: number) {
    const l = this.beam.k > 0 ? this.lamp() : null; if (!l || !r.onScreen(l.fx, l.fy, 560)) return; const c = r.ctx, k = this.beam.k, x = l.x - r.ox, y = l.y - r.oy, a = this.beam.a, far = 460 * k;
    for (const [w, al] of [[0.17, 0.1], [0.11, 0.12], [0.05, 0.16]] as const) { c.globalAlpha = al * k; c.fillStyle = "#fff2c4"; c.beginPath(); c.moveTo(x, y); for (const s of [-1, 1]) c.lineTo(x + Math.cos(a + s * w) * far, y + 132 * Math.min(1, k) + Math.sin(a + s * w) * far * 0.6); c.closePath(); c.fill(); }
    c.globalAlpha = 0.9 * k; c.drawImage(r.glow("#fff0b8", 34), Math.round(x) - 34, Math.round(y) - 34); c.globalAlpha = 1;
    // Where it touches the sea the water answers.
    for (let i = 0; i < 5; i++) { const d = 90 + Math.random() * 370, q = a + (Math.random() - 0.5) * 0.3, wx = l.fx + Math.cos(q) * d, wy = l.fy + Math.sin(q) * d * 0.6; if (r.onScreen(wx, wy, 0) && this.water(wx, wy)) this.bit({ x: wx, y: wy, vy: -3, life: 0.7 + Math.random() * 1.6, col: Math.random() < 0.4 ? "#ffffff" : Math.random() < 0.5 ? "#8affea" : "#5ad8ff", size: Math.random() < 0.3 ? 2 : 1 }); } void dt;
  }
  /** How many of the lights are on the water already. */
  private get risen() { return this.w.lit.includes("valley") ? (this.storm > 0 ? smooth((24 - this.storm - 2) / 8) : 1) : 0; }
  private drawPetals(r: Renderer, dt: number, lean: boolean) {
    const k = this.gale, want = Math.round(k * (lean ? 170 : 460)); if (!want && !this.petals.length) return;
    const c = r.ctx, W = r.w + 48, H = r.h + 40, front = W * (1 - (24 - this.storm) / 1.5), wind = 130 + (0.5 + Math.sin(this.t * 0.9) * 0.5) * 190;
    while (this.petals.length < want) this.petals.push({ x: Math.random() * W, y: Math.random() * H, v: 0.5 + Math.random(), s: Math.random() * 9, f: Math.floor(Math.random() * 4), w: Math.random() < 0.22 }); if (this.petals.length > want) this.petals.length = Math.max(want, this.petals.length - Math.ceil(dt * 120));
    for (const p of this.petals) { p.x -= wind * p.v * dt; p.y += (24 * p.v + Math.sin(this.t * 2.6 + p.x * 0.021 + p.s * 0.3) * 62) * dt; const x = (((p.x - r.ox) % W) + W) % W - 24, y = (((p.y - r.oy) % H) + H) % H - 20; if (this.storm > 20 && x < front) continue; const f = p.f + Math.floor(this.t * 7 * p.v + p.s); c.drawImage(p.v > 1.05 ? bigPetal(f, p.w) : petalSprite(f, p.w), Math.round(x), Math.round(y)); }
    for (const p of this.cherries) if (r.onScreen(p.x, p.y - 30, 30) && Math.random() < dt * 9 * k) this.bit({ x: p.x + (Math.random() - 0.5) * 50, y: p.y - 36 - Math.random() * 26, vx: -90 - Math.random() * 110, vy: -10 + Math.random() * 34, g: 14, life: 1.2 + Math.random(), col: Math.random() < 0.5 ? "#ff94c0" : "#ffe2ef", size: 2 });
  }

  // ---------------------------------------------------------------- markers and words
  labels(r: Renderer) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), h = this.hub, dev = this.host.device(), key = this.host.key();
    const z = this.big(r);
    if (!this.rest && !this.acts.busy && !this.lens && h.skate.v < 170) {
      this.faces(r); const list: { u: Usable; d: number }[] = [], put = (u: Usable | null) => { if (u && r.onScreen(u.x, u.y - (u.up ?? 34), 6)) list.push({ u, d: Math.hypot(u.x - h.x, u.y + 5 - h.y) }); };
      for (const s of h.spots) if (r.onScreen(s.x, s.y, 90)) put(this.offer(s));
      for (const s of h.stations) if (r.onScreen(s.x, s.y, 150)) put(this.station(s));
      const who = h.near || h.nearSpot ? null : h.folk.near; // their name tag is game/folk's; the key floats above it
      for (const n of h.folk.people) if (Math.hypot(n.x - h.x, n.y - h.y) < 84 && !n.say && !n.trick) put({ id: `npc:${n.d.id}`, x: n.x, y: n.y, up: h.folk.tall(n.d) + (n === who ? 9 * z : 3), name: "", use: "Talk", hint: "", act: () => h.talk() });
      for (const q of h.systems) q.usables?.(put);
      list.sort((a, b) => a.d - b.d); const now = h.nearSpot?.id ?? (h.near ? `st:${h.near.id}${h.near.species ?? ""}` : h.nearNpc ? `npc:${h.folk.near?.d.id}` : ""); let loud = 0, shown = 0;
      for (const { u, d } of list) {
        const m = this.shine.get(u.id) ?? { a: 0, b: 0 }; this.shine.set(u.id, m); const at = u.id === now, first = !at && !now && !loud && !u.quiet && d < 104 && !u.done && ++loud > 0, full = shown < 7; shown++;
        m.a += ((at || !full ? 0 : 1) - m.a) * 0.18; m.b += ((first ? 1 : 0) - m.b) * 0.18; if (this.shine.size > 160) this.shine.clear();
        const x = X(u.x), big = !u.done && m.b > 0.45, y = at ? Y(u.y - (u.up ?? 34)) : this.clear(r, x, Y(u.y - (u.up ?? 34)), big ? 15 * z : 7, big ? 18 * z : 7), bob = Math.round(Math.sin(this.t * 2.1 + u.x * 0.05) * 1.4);
        if (at) { if (!this.card) this.plate(c, r, u, x, y, dev, key); continue; } if (m.a < 0.06) continue;
        if (u.done) { c.globalAlpha = 0.6 * m.a * Math.max(0.35, 1 - d / 420); c.drawImage(tickSprite(), x - 4, y - 7); c.globalAlpha = 1; continue; }
        if (m.b > 0.45) { c.globalAlpha = 0.55 * m.b; c.globalCompositeOperation = "lighter"; c.drawImage(r.glow(GOLD, 24), x - 24, y - 9 * z - 25 + bob); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; const d = dropSprite(true); c.drawImage(d, x - 7 * z, y - 18 * z + bob, d.width * z, d.height * z); }
        else { c.globalAlpha = (0.62 + Math.sin(this.t * 2.6 + u.y) * 0.2) * m.a; c.drawImage(dropSprite(false), x - 3, y - 7 + bob); c.globalAlpha = 1; }
      }
    }
    for (const q of this.pops) { const k = q.t / 2.6, s = this.sign, tw = q.text.length * 2 * z; let y = Y(q.y) - Math.round(smooth(q.t * 2) * 10); if (this.t - s.t < 0.1 && y > s.y - 7 * z && y < s.y + s.h && X(q.x) + tw > s.x && X(q.x) - tw < s.x + s.w) y = s.y - 8 * z; c.globalAlpha = Math.min(1, q.t * 6, (1 - k) * 4); tagText(c, q.text, X(q.x), y, q.col, z, r.w); c.globalAlpha = 1; }
    if (this.boatStage === 3 && this.beam.on && this.boat.from < 3 && this.boat.say >= 0) { const b = this.boatPos(); tagText(c, PIM, X(b.x) - 20, Y(b.y) - 54, GOLD, z, r.w); bubble(c, X(b.x) - 20, Y(b.y) - 54 - 3 * z, BOAT_LINES[Math.min(BOAT_LINES.length - 1, this.boat.say)], { scale: z, w: r.w, shown: Math.floor((this.boat.sayT % 4.2) * 46) + 1 }); }
  }
  /** On a phone one point of the picture is one point of the screen: words and signs are drawn twice as large there. */
  private big(r: Renderer): 1 | 2 { return innerWidth / r.w < 1.5 ? 2 : 1; }
  private plate(c: CanvasRenderingContext2D, r: Renderer, u: Usable, x: number, y: number, dev: Device, key: string) {
    const z = this.big(r), p = plateSprite(dev, key, u.name.toUpperCase(), u.use.toUpperCase()), w = p.w * z, h = p.h * z, mid = x - (w >> 1), px = Math.max(3, Math.min(r.w - w - 3, mid)), py = Math.max(18, this.clear(r, px + w / 2, y + 2, w, h) - h), cut = px === mid ? p.h : p.h - 4;
    c.drawImage(this.pressed > 0 ? p.down : p.img, 0, 0, p.w, cut, px, py, w, cut * z); this.sign = { x: px, y: py, w, h, t: this.t };
  }
  private station(s: Hub["stations"][number]): Usable { const n = s.id === "statue" ? CLASSES[s.species as ClassId]?.title ?? s.label : s.label; return { id: `st:${s.id}${s.species ?? ""}`, x: s.x, y: s.y, up: STATION_UP[s.id] ?? 50, name: n, use: s.id === "statue" ? (this.hub.unlocked.has(s.species!) ? (this.hub.selected === s.species ? "That is you" : "Play as this Waker") : "Still asleep") : s.soon ? "Sealed" : s.shut ? "Closed" : s.prompt, hint: s.shut ?? s.hint ?? "", done: s.id === "statue" && this.hub.selected !== s.species && this.hub.unlocked.has(s.species!), act() {} }; }
  private sign = { x: 0, y: 0, w: 0, h: 0, t: -1 };
  /** How tall the Stray is right now, with ears, hat and board. */
  private get crown() { return crownOf(this.hub.look) + (this.hub.skate.on ? 8 : 0); }
  private heads: { x: number; y: number; top: number }[] = [];
  /** Everybody whose face a sign could cover: oneself first, then townsfolk, traders and other players. */
  private faces(r: Renderer) {
    const h = this.hub, l = this.heads; l.length = 0; l.push({ x: h.x, y: h.y, top: this.crown });
    for (const p of h.folk.people) if (r.onScreen(p.x, p.y, 60)) l.push({ x: p.x, y: p.y, top: p === h.folk.near ? p.y - r.oy - this.tagLow(r, p.x, p.y, h.folk.tall(p.d), (p.d.name.length + p.d.role.length + 3) * 4 * this.big(r)) + 7 * this.big(r) : h.folk.tall(p.d) });
    for (const n of h.named) if (r.onScreen(n.x, n.y, 60)) l.push({ x: n.x, y: n.y, top: n.y - r.oy - this.tagLow(r, n.x, n.y, crownOf(NPC_LOOKS[n.npc.id]), (n.npc.name.length + n.npc.title.length + 3) * 4) + 8 });
    for (const o of h.net?.others.values() ?? []) if (r.onScreen(o.x, o.y, 60)) l.push({ x: o.x, y: o.y, top: crownOf(o.look) + 8 });
  }
  /** Lower edge (buffer pixels) of a name w wide over somebody `tall`: above their own head, and above mine when I stand in its way. */
  tagLow(r: Renderer, x: number, y: number, tall: number, w: number): number {
    const h = this.hub, low = Math.round(y - r.oy - tall) - 1, top = Math.round(h.y - r.oy - this.crown) - 1;
    return Math.abs(x - h.x) < w / 2 + 11 && low > top && low < top + 36 ? top : low;
  }
  /** Is there anything to read between two lines of the picture, in its middle: the sign one stands under, a bubble, a trader's name? */
  reads(r: Renderer, y0: number, y1: number): boolean {
    const s = this.sign, h = this.hub, hit = (x: number, a: number, b: number) => b > y0 && a < y1 && x > r.w * 0.14 && x < r.w * 0.86; if (this.t - s.t < 0.1 && hit(s.x + s.w / 2, s.y - 4, s.y + s.h + 4)) return true;
    for (const p of h.folk.people) if (p.say && r.onScreen(p.x, p.y, 40)) { const top = p.y - r.oy - h.folk.tall(p.d); if (hit(p.x - r.ox, top - 44, top)) return true; }
    for (const n of h.named) if (r.onScreen(n.x, n.y, 60)) { const top = n.y - r.oy - 44, near = Math.hypot(n.x - h.x, n.y - h.y) < 70; if (hit(n.x - r.ox, top - (near ? 46 : 10), top)) return true; }
    return !!h.mySay && hit(h.x - r.ox, h.y - r.oy - 90, h.y - r.oy - 40);
  }
  /** Where a speech bubble may begin: above the sign one stands under, if it would cover it. x, y in buffer pixels. */
  aboveSign(x: number, y: number): number { const s = this.sign; return this.t - s.t < 0.1 && x + 84 > s.x && x - 84 < s.x + s.w && y > s.y && y - 34 < s.y + s.h ? s.y - 2 : y; }
  /** No sign on a face: the lower edge of a sign (w wide, h high, buffer pixels) goes up until every head is free. */
  private clear(r: Renderer, x: number, low: number, w: number, h: number): number {
    for (let pass = 0; pass < 4; pass++) { let hit = false; for (const f of this.heads) { const fx = f.x - r.ox, top = Math.round(f.y - r.oy - f.top) - 2; if (x - w / 2 < fx + 12 && x + w / 2 > fx - 12 && low > top && low - h < top + 30) { low = top; hit = true; } } if (!hit) break; }
    return Math.round(low);
  }
  /** A finger on the picture (buffer pixels): "here" on the sign one stands under, or the far thing whose drop was hit. */
  tap(r: Renderer, x: number, y: number): Usable | "here" | null {
    if (this.rest || this.lens) return null; const s = this.sign; if (this.t - s.t < 0.1 && x > s.x - 4 && x < s.x + s.w + 4 && y > s.y - 4 && y < s.y + s.h + 4) return "here";
    let best: Usable | null = null, bd = 22; const h = this.hub, test = (u: Usable | null) => { if (!u) return; const d = Math.hypot(u.x - r.ox - x, u.y - (u.up ?? 34) - 8 - r.oy - y); if (d < bd) { bd = d; best = u; } };
    for (const s of h.spots) if (r.onScreen(s.x, s.y, 60)) test(this.offer(s)); for (const s of h.stations) if (r.onScreen(s.x, s.y, 150)) test(this.station(s)); return best;
  }

  // ---------------------------------------------------------------- through the telescope
  over(r: Renderer) {
    const l = this.lens; if (!l) return; const c = r.ctx, R = Math.min(168, (Math.min(r.w, r.h - 16) >> 1) - 14), cx = r.w >> 1, cy = (r.h >> 1) - 8, ox = Math.round(cx - l.x), oy = Math.round(cy - l.y), M = 120, sky = skyCanvas(SKY_W + M * 2, SKY_H + M + 90), hill = SKY_H + 90, open = smooth(l.t * 2.4);
    c.fillStyle = "#0a0716"; c.fillRect(0, 0, r.w, r.h); c.drawImage(sky, ox - M, oy - M); r.low = true; // no bloom: the moon keeps its face
    for (let i = 0; i < 26; i++) { const x = (i * 97) % SKY_W, y = (i * 61) % 330; if (Math.floor(this.t * 3 + i * 1.7) % 7 === 0) { c.fillStyle = "#ffffff"; c.fillRect(ox + x - 1, oy + y, 3, 1); c.fillRect(ox + x, oy + y - 1, 1, 3); } }
    c.drawImage(moonSprite(l.moon > 1.6 && l.moon % 7 < 3.4, Math.floor(this.t * 0.8) % 5 === 0 ? 1 : 0), ox + MOON[0] - MOON_R - 4, oy + MOON[1] - MOON_R - 4);
    if (this.beam.k > 0) { c.globalAlpha = 0.5; c.fillStyle = "#fff0b8"; const w = Math.round(Math.cos(this.beam.a) * 70); c.fillRect(ox + 605 - M + Math.min(0, w), oy + hill - 69, Math.abs(w), 1); c.globalAlpha = 0.25; c.fillRect(ox + 605 - M + Math.min(0, w), oy + hill - 70, Math.abs(w), 3); c.globalAlpha = 1; }
    for (const p of PICTURES) {
      const on = p.id === l.found, k = on ? l.ft * 1.4 : 9, seen = on || this.knows(`sky:${p.id}`), beat = Math.floor(this.t * 2.2) % 2; for (const [x, y] of p.at) { c.fillStyle = on ? "#ffffff" : "#ffe9a0"; c.fillRect(ox + x - 1, oy + y, 3, 1); c.fillRect(ox + x, oy + y - 1, 1, 3); if (on && beat) { c.globalAlpha = 0.5; c.fillRect(ox + x - 2, oy + y, 5, 1); c.fillRect(ox + x, oy + y - 2, 1, 5); c.globalAlpha = 1; } }
      if (seen) p.lines.forEach(([a, b], i) => { const q = Math.max(0, Math.min(1, k - i * 0.13)), [x0, y0] = p.at[a], [x1, y1] = p.at[b], n = Math.round(Math.hypot(x1 - x0, y1 - y0) * q); c.fillStyle = on ? GOLD : "#8a86d0"; c.globalAlpha = on ? 0.95 : 0.55; for (let j = 3; j < n - 2; j++) if (on || j % 3) c.fillRect(Math.round(ox + x0 + ((x1 - x0) * j) / Math.max(1, n / q)), Math.round(oy + y0 + ((y1 - y0) * j) / Math.max(1, n / q)), 1, 1); c.globalAlpha = 1; });
    }
    for (const q of l.stars) for (let i = 0; i < 22; i++) { const k = q.t * 150 - i * 3; if (k < 0) continue; c.globalAlpha = (1 - i / 22) * Math.min(1, (1.1 - q.t) * 3); c.fillStyle = i < 3 ? "#ffffff" : "#bfd0ff"; c.fillRect(Math.round(ox + q.x - k), Math.round(oy + q.y + k * 0.42), i < 3 ? 2 : 1, i < 3 ? 2 : 1); } c.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const s = cloudSprite(i), x = ((i * 260 + this.t * (5 + i)) % (SKY_W + 440)) - 280, y = 60 + i * 92; c.globalAlpha = 0.8; c.drawImage(s, ox + Math.round(x), oy + y); } c.globalAlpha = 1;
    c.drawImage(lensFrame(r.w, r.h, R), 0, 0); if (open < 1) { c.fillStyle = "#0a0716"; c.globalAlpha = 1 - open; c.fillRect(0, 0, r.w, r.h); c.globalAlpha = 1; }
    const mid2 = (s: string, y: number, col: string) => saying(c, s, cx - (textWidth(s) >> 1), y, col), got = PICTURES.filter((p) => this.knows(`sky:${p.id}`)).length, pic = PICTURES.find((p) => p.id === l.found && l.ft > 0.5), top = cy - R + 24, side = r.w > R * 2 + 80;
    if (pic) { const w = Math.max(textWidth(pic.name.toUpperCase()), textWidth(pic.line.toUpperCase())) + 14; c.fillStyle = INK; c.fillRect(cx - (w >> 1), top, w, 22); c.fillStyle = GOLD; c.fillRect(cx - (w >> 1), top, w, 1); c.fillRect(cx - (w >> 1), top + 21, w, 1); mid2(pic.name.toUpperCase(), top + 5, GOLD); mid2(pic.line.toUpperCase(), top + 14, "#f2ecdc"); }
    else if (l.moon > 1.6) { const s = l.moon % 7 < 3.4 ? "SHE HAS SEEN YOU." : "SHE HAS GONE BACK TO SLEEP."; c.fillStyle = INK; c.fillRect(cx - (textWidth(s) >> 1) - 7, top + 4, textWidth(s) + 14, 13); mid2(s, top + 8, "#fff0c8"); }
    for (let i = 0; i < PICTURES.length; i++) { const x = side ? cx + R + 26 : cx - 30 + i * 10, y = side ? cy - 33 + i * 11 : cy + R + 22; c.fillStyle = i < got ? GOLD : "#4a3c78"; c.fillRect(x - 1, y, 5, 1); c.fillRect(x + 1, y - 2, 1, 5); if (i < got) c.fillRect(x, y - 1, 3, 3); }
  }
}
const MOON: [number, number] = [612, 118];
const mid = (a: [number, number][]): [number, number] => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of a) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [(x0 + x1) / 2, (y0 + y1) / 2]; };
