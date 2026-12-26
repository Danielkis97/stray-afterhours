// The stories of Lowbell in the open world: who wants to talk, what lies about waiting to be found, the walk with Monday,
// the moth on the way to the sea, the thirteen small things nobody asks for, and everything that is different afterwards.
// Words and places in data/quests, rules and save in game/questbook, pictures in gfx/questart, the book in ui/journal.
// Cosmetic only: nothing here touches a run. What a night needs to know travels with it as a mask (game/missions).
import type { Hub, HubSystem } from "./hub";
import type { Renderer } from "../gfx/renderer";
import type { GpuLight } from "../gfx/gpu";
import type { Collision } from "../world/collision";
import type { Cue } from "../core/audio";
import type { Profile } from "./loot";
import type { Usable } from "./spots";
import type { Person } from "./folk";
import { CELL } from "../world/collision";
import { MAP_W, TILE } from "../world/map";
import { FOLK, type FolkId } from "../data/folk";
import { AFTER, BOAT_NAMES, DOOR_FAR, DOOR_NAME, DOOR_TOWN, ERRANDS, ERRAND, POSTCARDS, QUEST, QUESTS, SHELF, WELL_SAYS, WALL_WORD, type Choice, type Errand, type ErrandId, type Find, type Quest, type QuestId, type Say, type Step, type Talk } from "../data/quests";
import * as book from "./questbook";
import { sayOf, TALE_COLOR, tellChapter } from "./taletown";
import { CHAPTERS } from "../data/tale";
import { active, advance, bookOf, carriedFor, choose, count, countOf, errand, find, openAsks, openFinds, pickOf, setCount, setErrand, stateOf, stepOf, talkOf, type Turn } from "./questbook";
import * as pic from "../gfx/questart";
import type { Art } from "../gfx/questart";
import { fireFrame, FIRE_AT, crownOf } from "../gfx/spotart";
import { bigText } from "../gfx/worldmap";
import { hash2 } from "../core/rng";

/** A talk as the app shows it (ui/journal): who, what, and what can be answered. `end` gets the choice, "" when there was none, null when somebody walked away from one. */
export type TalkScene = { who: FolkId; title: string; color: string; say: Say[]; choice?: Choice[]; offer?: boolean; end(choice: string | null): void };
/** Something worth telling: a new story, the next step, the end of one, a small thing done. */
export type Note = { kind: "new" | "step" | "done" | "errand" | "word"; /** In place of the line above the title. */ over?: string; title: string; text: string; color: string; who?: FolkId | "curator"; gift?: string; caps?: number };
export type QuestLink = { profile(): Profile; save(): void; open(place: "depths" | "tower"): boolean; talk(s: TalkScene): void; tell(n: Note): void; changed(): void };
export type Target = { quest: QuestId; x: number; y: number; color: string; sign: "!" | "?"; /** Somewhere in this circle: one has to look. */ wide?: number };

const GOLD = "#ffd25c", CHALK = "#fff4e4";
type Thing = { art: Art; x: number; y: number; flat?: boolean; bob?: number; lift?: number };
type Body = { x: number; y: number; w: number; h: number };
const near = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

// Where the people go once their story is over. Their old rounds stay as they are; new stops only count when it has happened.
for (const d of FOLK) { const a = AFTER[d.id]; if (!a?.round) continue; if (a.instead) for (const s of d.round) s.when = s.when ? `${s.when}+!${a.instead}` : `!${a.instead}`; d.round.push(...a.round); }

/** A way on foot: asked for once (game/folk searches it), then walked bend by bend. */
class Way {
  path: number[] = []; i = 0; private to = -1; asked = 0;
  constructor(private hub: Hub) {}
  stop() { this.path = []; this.i = 0; this.to = -1; }
  /** Moves `q` along to x, y. False while the way is still being looked for. */
  go(q: { x: number; y: number }, x: number, y: number, step: number): boolean {
    const goal = Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE);
    if (goal !== this.to) { this.to = goal; this.path = []; this.i = 0; this.asked = 0; }
    if (!this.path.length) { if (this.asked <= 0) { this.hub.folk.ask(q.x, q.y, x, y); this.asked = 90; } this.asked--; const p = this.hub.folk.answer(1500); if (!p?.length) return false; const e = p[p.length - 1]; if (near(e % MAP_W, Math.floor(e / MAP_W), x / TILE, y / TILE) > 3) { this.asked = 0; return false; } this.path = p; this.i = 1; }
    while (step > 0) {
      const last = this.i >= this.path.length - 1, gx = last ? x : (this.path[this.i] % MAP_W) * TILE + 8, gy = last ? y : Math.floor(this.path[this.i] / MAP_W) * TILE + 8, d = near(q.x, q.y, gx, gy);
      if (d <= step) { q.x = gx; q.y = gy; step -= d; if (last) break; this.i++; } else { q.x += ((gx - q.x) / d) * step; q.y += ((gy - q.y) / d) * step; break; }
    }
    return true;
  }
}

/** How near one has to come to a moth that waits at a lamp: some lamps stand in thickets nobody can enter (80 pixels at most). */
const LOST_REACH = 120;

export class Quests implements HubSystem {
  link: QuestLink | null = null;
  private t = 0; private later: { t: number; f: () => void }[] = [];
  private stuff: Thing[] = []; private windows: Thing[] = []; private lamps: GpuLight[] = []; private walls = new Set<number>(); private shown = "";
  private list: Usable[] = []; private still = 0; private lx = 0; private ly = 0; private wait = new Map<string, number>(); private work = new Map<string, number>(); private busy = 0;
  private refused = new Map<QuestId, number>();
  /** Whoever is being talked to stands still for it. */
  private partner: Person | null = null;
  constructor(private hub: Hub, private col: Collision) { this.way = new Way(hub); }

  // ---------------------------------------------------------------- small helpers
  private get p(): Profile | null { return this.link?.profile() ?? null; }
  private play(c: Cue) { this.hub.spotter.host.play(c); }
  private after(t: number, f: () => void) { this.later.push({ t, f }); }
  private who(id: FolkId): Person { return this.hub.folk.people.find((q) => q.d.id === id)!; }
  private station(id: string) { return this.hub.stations.find((s) => s.id === id)!; }
  private far(x: number, y: number) { return near(this.hub.x, this.hub.y, x, y); }
  private card(title: string, text: string, foot = "", kind: "paper" | "story" | "wood" | "toy" = "paper", art?: Art | null) { const h = this.hub; h.spotter.show({ kind, title, lines: [{ text }], foot: foot || undefined, pic: art?.img }, h.x, h.y, 70); }
  /** The nearest free place to stand: the map may have put a tree there. */
  private snap(x: number, y: number): { x: number; y: number } { for (let r = 0; r < 60; r += 4) for (let a = 0; a < 6.28; a += r ? 4 / r : 7) { const u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (!this.col.circleBlocked(u, v, 6)) return { x: u, y: v }; } return { x, y }; }
  /** Where a find is: at its place, or with the person it belongs to. */
  private at(f: Find): { x: number; y: number } { if (f.by) { const q = this.who(f.by); return { x: q.x + (q.face || 1) * 20, y: q.y + 6 }; } return { x: f.x * TILE, y: f.y * TILE }; }
  private keep() { this.link?.save(); this.refresh(); this.link?.changed(); }

  // ---------------------------------------------------------------- talking
  /** Somebody was spoken to: true when it was about a story. The first words of a stranger are always their own. */
  talk(q: Person): boolean {
    const p = this.p, L = this.link; if (!p || !L) return false; const id = q.d.id;
    const T = this.hub.tale, ch = T.due; if (ch?.who === id) { // the story of the game comes before everything else, even with a stranger
      this.partner = q; L.talk({ who: id, title: `Thirteen Tolls · ${ch.title}`, color: TALE_COLOR, say: sayOf(ch, T.hung), end: (c) => { this.partner = null; if (c === null || !tellChapter(p)) return; const w = this.hub.folk; if (!w.has(`met:${id}`)) p.world!.seen.push(`met:${id}`); this.play("star"); L.tell({ kind: ch === CHAPTERS[CHAPTERS.length - 1] ? "done" : "step", title: "Thirteen Tolls", text: ch.change, color: TALE_COLOR, who: id }); T.refresh(); this.keep(); } }); return true;
    }
    for (const Q of active(p)) { const t = talkOf(p, Q.id, id); if (t) { this.scene(q, Q, t); return true; } }
    const e = carriedFor(p, id); if (e) { this.partner = q; const E = ERRAND[e]; L.talk({ who: id, title: E.title, color: GOLD, say: E.thanks ?? [], end: () => { this.partner = null; this.finish(e); } }); return true; }
    const Q = this.offer(id); if (Q && this.t - (this.refused.get(Q.id) ?? -99) > 45) {
      this.partner = q; L.talk({ who: id, title: Q.title, color: Q.color, say: Q.offer, offer: true, choice: [{ id: "yes", label: Q.yes, say: [] }, { id: "no", label: "Not tonight.", say: [] }], end: (c) => { this.partner = null; if (c !== "yes") { this.refused.set(Q.id, this.t); return; } this.start(Q.id); } }); return true;
    }
    // What has changed is worth a word, each once; later now and then again.
    const l = AFTER[id]?.lines ?? [], said = bookOf(p).got, key = (i: number) => `said:${id}:${i}`, on = l.map((x, i) => [x, i] as const).filter(([x]) => typeof x === "string" || this.hub.folk.holds(x[0], q)); if (!on.length || !this.hub.folk.has(`met:${id}`)) return false;
    const fresh = on.find(([, i]) => !said.includes(key(i))) ?? (Math.random() < 0.25 ? on[Math.floor(Math.random() * on.length)] : null); if (!fresh) return false;
    const x = fresh[0]; this.hub.folk.speak(q, typeof x === "string" ? x : x[1]); q.busy = q.say!.life + 0.8; if (!said.includes(key(fresh[1]))) { said.push(key(fresh[1])); L.save(); } return true;
  }
  private scene(q: Person, Q: Quest, t: Talk) {
    this.partner = q; const w = this.hub.folk; if (!w.has(`met:${q.d.id}`)) this.p!.world!.seen.push(`met:${q.d.id}`);
    this.link!.talk({ who: q.d.id, title: Q.title, color: Q.color, say: t.say, choice: t.choice, end: (c) => {
      this.partner = null; const p = this.p; if (!p) return; if (t.choice) { if (!c) return; choose(p, Q.id, c); }
      const s = stepOf(p, Q.id); this.turned(s?.kind === "ask" ? find(p, Q.id, `ask-${q.d.id}`) : advance(p, Q.id), Q.id);
    } });
  }
  start(id: QuestId) { const p = this.p; if (!p || !book.begin(p, id)) return; const Q = QUEST[id]; this.play("scribble"); this.link!.tell({ kind: "new", title: Q.title, text: Q.steps[0].line, color: Q.color, who: Q.who }); this.keep(); }
  /** Which story somebody would tell if asked: only when one has met them, and only when it can be finished. */
  offer(id: FolkId): Quest | null { const p = this.p; if (!p || !this.hub.folk.has(`met:${id}`)) return null; return QUESTS.find((q) => q.who === id && stateOf(p, q.id) === "new" && (!q.needs || this.link!.open(q.needs))) ?? null; }
  /** A step was done, or a part of one. */
  turned(t: Turn | boolean | null, id: QuestId) {
    const p = this.p; if (!p || !t) return; const Q = QUEST[id];
    if (t === true) { const n = countOf(p, id); this.play("found"); if (n) this.hub.spotter.pop(this.hub.x, this.hub.y - crownOf(this.hub.look) - 6, `${n[0]} of ${n[1]}`, Q.color); }
    else if (t.over) { this.play("star"); this.link!.tell({ kind: "done", title: Q.title, text: typeof Q.end === "string" ? Q.end : Q.end[pickOf(p, id) ?? ""] ?? Object.values(Q.end)[0], color: Q.color, who: Q.who, gift: Q.gift, caps: Q.caps }); }
    else { this.play("found"); if (t.next) this.link!.tell({ kind: "step", title: Q.title, text: t.next.line, color: Q.color, who: Q.who }); }
    this.keep();
  }
  /** One of the small things is done. */
  private finish(id: ErrandId) { const p = this.p; if (!p || !setErrand(p, id, 2)) return; const E = ERRAND[id]; this.play("star"); this.link!.tell({ kind: "errand", title: E.title, text: E.end, color: GOLD, who: E.to, caps: E.caps || undefined }); this.keep(); }

  // ---------------------------------------------------------------- what stands where, by what has happened
  /** Read once after every change: the pictures, the lights, and what one cannot walk through. */
  refresh() {
    const p = this.p; if (!p) return; const S: Thing[] = [], W: Thing[] = [], G: GpuLight[] = [], B: Body[] = [], put = (art: Art | null, x: number, y: number, o: Partial<Thing> = {}) => { if (art) S.push({ art, x: Math.round(x * TILE), y: Math.round(y * TILE), ...o }); }, light = (x: number, y: number, r: number, color: string, a = 0.9) => G.push({ x: x * TILE, y: y * TILE, r, color, a });
    const st = (q: QuestId) => stateOf(p, q), step = (q: QuestId) => stepOf(p, q)?.id ?? "", past = (q: QuestId, s: string) => st(q) === "done" || st(q) === "on" && QUEST[q].steps.findIndex((x) => x.id === s) < (p.quests!.at[q] ?? 0);
    for (const Q of active(p)) for (const f of openFinds(p, Q.id)) if (f.art && !f.by && f.art !== "chalk" && f.art !== "leaf") put(pic.smallArt(f.art), f.x, f.y, { flat: ["hole", "leaves", "salt"].includes(f.art), bob: f.art === "frame" ? 2 : 0 });
    // The forty-first lamp
    const lamp = pickOf(p, "lamp"), flame: pic.Flame = lamp === "stay" && past("lamp", "fit") ? "pink" : lamp === "sea" && past("lamp", "lead") ? "flame" : st("lamp") === "new" ? "dark" : "moth"; put(pic.oldLamp(flame), 236, 33.6); B.push({ x: 236, y: 33.6, w: 10, h: 6 });
    if (flame === "pink") light(236, 31.6, 96, "#ff8ad8"); else if (flame === "flame") light(236, 31.6, 84, "#ffbe6a");
    // The boat, whole or in two
    const way = pickOf(p, "boat"), off = way === "wall" ? past("boat", "bang") : way === "saw" ? past("boat", "saw") : false, sea = way === "wall" && past("boat", "launch"), bow = way === "saw" && past("boat", "bow"), name = past("boat", "name") && way ? BOAT_NAMES[way] : "";
    if (!off) { put(pic.hullYard(past("boat", "three") ? 9 : 6), 161.2, 137.6); B.push({ x: 160.2, y: 137.6, w: 136, h: 18 }); }
    else if (way === "saw") { put(pic.sternHome(), 159.6, 137.6); B.push({ x: 158.6, y: 137.6, w: 88, h: 18 }); light(162.8, 135.6, 84, "#ffc070"); }
    if (way === "wall" && off && !sea) { put(pic.hullYard(9), 137, 214.6); B.push({ x: 137, y: 214.6, w: 150, h: 16 }); }
    if (sea) { put(pic.hullSea(name), 138, 222.4, { bob: 1 }); light(139, 217, 90, "#ffc070"); }
    if (way === "saw" && off && !bow) put(pic.bowSea(name), 107.6, 149.4); if (bow) { put(pic.bowSea(name), 107.6, 152.2, { bob: 1 }); light(108.4, 148, 80, "#ffc070"); }
    put(pic.quayWall(way === "wall" && past("boat", "bang")), 174, 149);
    // A window that has a light in it
    if (past("suitcase", "end") && pickOf(p, "suitcase") === "stay") { W.push({ art: pic.windowHome(), x: 149.6 * TILE, y: 143 * TILE }); light(149.6, 142.6, 74, "#ffc880"); }
    if (pickOf(p, "lantern") === "dot" && past("lantern", "dot")) { W.push({ art: pic.windowLantern(), x: 69.6 * TILE, y: 122.6 * TILE }); light(69.6, 122.2, 78, "#ffc870"); }
    // Doors
    if (past("door", "where")) { const f = DOOR_FAR[pickOf(p, "door") ?? "sea"], open = step("door") === "step"; for (const [x, y] of [DOOR_TOWN, f]) { put(pic.doorMat(), x, y + 0.5, { flat: true }); put(pic.doorSprite("whole"), x, y); B.push({ x, y, w: 30, h: 8 }); light(x, y - 1, open ? 84 : 56, open ? "#8af0e0" : "#ffd88a", 0.7); } }
    else if (!past("door", "where")) { put(pic.doorSprite("leaf"), 47.8, 156.8); B.push({ x: 47.8, y: 156.8, w: 24, h: 6 }); }
    // The shelf, the soup, the dog's blanket, the lights for a song
    if (st("page") === "done") { put(pic.shelf(3), 134.2, 139.4); B.push({ x: 134.2, y: 139.4, w: 34, h: 8 }); light(134.2, 138, 46, "#ffd8a0", 0.6); }
    if (step("soup") === "cook" || step("soup") === "end" || st("soup") === "done") { put(pic.pot(), 96.4, 120.8); light(96.4, 120.6, 50, "#ff9a4a", 0.8); } if (st("soup") === "done") put(pic.soupBoard(), 91.2, 120.6);
    if (st("monday") === "done" && pickOf(p, "monday") === "stay") put(pic.blanket(), 222.5, 43.9, { flat: true });
    if (st("verse") === "done") { if (pickOf(p, "verse") === "name") { put(pic.chair(), 129.9, 136); put(pic.candle(0), 129.4, 136.5); light(129.4, 136, 34, "#ffc070", 0.7); } else for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.34, x = 134.5 + Math.cos(a) * 3.1, y = 135 + Math.sin(a) * 1.15; put(pic.candle(i), x, y); if (i % 2 === 0) light(x, y - 0.3, 30, "#ffc070", 0.7); } }
    // The long wall
    if (book.finished(p).length || active(p).length) { const done = QUESTS.filter((q) => st(q.id) === "done").map((q) => q.id as string); if (done.length === QUESTS.length) done.push("you"); put(pic.longWall(done), 151, 131); B.push({ x: 151, y: 131, w: 118, h: 8 }); light(151, 130.6, 70, "#d8c8ff", 0.5); }
    // Small things
    for (const e of ERRANDS) { const s = errand(p, e.id); if (s === 0 && e.to && e.id !== "umbrella") put(pic.smallArt(e.art), e.x, e.y); }
    if (errand(p, "jar") === 2) put(pic.smallArt("jarlid"), 74.8, 125.2, { lift: 12 });
    if (errand(p, "bike") === 2) put(pic.bicycle(), 38.6, 27.2);
    if (errand(p, "cup") === 0) put(pic.smallArt("cup"), 55.9, 41.2, { lift: 6 });
    put(pic.signSprite(count(p, "sign")), 60.6, 127.8); B.push({ x: 60.6, y: 127.8, w: 6, h: 5 });
    if (errand(p, "ember") !== 2) put(pic.smallArt("wood"), 106, 208.4);
    this.stuff = S; this.windows = W; this.lamps = G; this.shown = JSON.stringify(p.quests ?? null).length + ":" + p.caps; this.block(B);
  }
  /** Things of these stories one cannot walk through. Only what was free before is freed again. */
  private block(l: Body[]) {
    const g = this.col.grid, w = (MAP_W * TILE) / CELL; for (const i of this.walls) g[i] = 0; this.walls.clear();
    for (const b of l) { const x = b.x * TILE, y = b.y * TILE; for (let v = Math.floor((y - b.h) / CELL); v < Math.ceil(y / CELL); v++) for (let u = Math.floor((x - b.w / 2) / CELL); u < Math.ceil((x + b.w / 2) / CELL); u++) { const i = v * w + u; if (!g[i]) { g[i] = 1; this.walls.add(i); } } }
    // Whoever sits stays seated: what has to be free is the place where they will stand up.
    const h = this.hub, o = h.spotter.rest?.from ?? h; if (this.col.circleBlocked(o.x, o.y, 6)) { const q = this.snap(o.x, o.y); o.x = q.x; o.y = q.y; }
  }

  // ---------------------------------------------------------------- every moment
  step(dt: number) {
    const p = this.p; if (!p) return; this.t += dt; this.busy -= dt; const h = this.hub; if (!this.shown) this.refresh();
    this.still = near(h.x, h.y, this.lx, this.ly) < 0.6 && !h.skate.on ? this.still + dt : 0; this.lx = h.x; this.ly = h.y;
    if (this.later.length) { for (const l of this.later) l.t -= dt; const due = this.later.filter((l) => l.t <= 0); if (due.length) { this.later = this.later.filter((l) => l.t > 0); for (const l of due) l.f(); } }
    if (this.partner && !this.hub.quiet) this.partner = null; // the talk was closed by something else
    if (this.partner) { this.partner.busy = Math.max(this.partner.busy, 0.3); this.partner.hush = 2; }
    this.listen(p, dt); this.dogStep(p, dt); this.mothStep(p, dt); this.errands(p, dt);
    this.list = this.offers(p);
  }
  usables(add: (u: Usable) => void) { for (const u of this.list) if (Math.abs(u.x - this.hub.x) < 620 && Math.abs(u.y - this.hub.y) < 460) add(u); }
  /** Some things only answer to somebody who stands still. */
  private listen(p: Profile, dt: number) {
    for (const Q of active(p)) for (const f of openFinds(p, Q.id)) {
      if (!f.still) continue; const a = this.at(f), k = `${Q.id}:${f.id}`, v = this.wait.get(k) ?? 0, here = this.far(a.x, a.y) < (f.by ? 74 : 46) && this.still > 0.25, n = Math.max(0, here ? v + dt : v - dt * 1.5); if (here && f.by) { const w = this.who(f.by); w.busy = Math.max(w.busy, 0.4); } /* and whoever makes the sound stays, too */ if (!n && !v) continue; this.wait.set(k, n);
      if (here && f.art === "" && Math.floor(n / 0.55) !== Math.floor(v / 0.55)) this.play(Q.id === "door" ? (n > 1.6 && n < 3.4 ? "thump" : "tick") : f.id === "frogs" ? "croak" : f.id === "pipe" ? "whistle" : "hum");
      if (n >= f.still) { this.wait.delete(k); this.got(Q, f); }
    }
  }
  private got(Q: Quest, f: Find) {
    const p = this.p!, r = find(p, Q.id, f.id); if (!r) return; const n = r === true ? countOf(p, Q.id) : null, a = this.at(f);
    this.card(f.name, f.got, n ? `${Q.title} · ${n[0]} of ${n[1]}` : Q.title, "paper", f.art && f.art !== "frame" && f.art !== "chalk" ? pic.smallArt(f.art) : null); this.hub.spotter.burst(a.x, a.y - 10, 10, [Q.color, "#ffffff"]); if (f.art === "frame") { this.play("click"); this.flash = 1; } this.turned(r, Q.id);
  }
  private flash = 0;

  // ---------------------------------------------------------------- what can be used right now
  private offers(p: Profile): Usable[] {
    const out: Usable[] = [], h = this.hub;
    for (const Q of active(p)) {
      const s = stepOf(p, Q.id)!;
      if (s.kind === "find") for (const f of openFinds(p, Q.id)) { const a = this.at(f); if (f.by === "bram" && this.who("bram").mode === "walk") continue; out.push({ id: `q:${Q.id}:${f.id}`, x: a.x, y: a.y, up: f.art === "" ? 52 : 30, reach: f.still ? (f.by ? 74 : 46) : 30, name: f.name, use: f.use, hint: f.riddle ?? s.line, quiet: !!f.still, act: () => this.got(Q, f) }); }
      else if (s.kind === "work") { const w = this.workAt(p, Q.id, s), n = Math.min(s.use.length - 1, this.work.get(Q.id) ?? 0); if (this.busy <= 0) out.push({ id: `q:${Q.id}:${s.id}`, x: w.x, y: w.y, up: 44, reach: 38, name: s.name, use: s.use[n], hint: s.line, act: () => this.press(Q, s) }); }
      else if (s.kind === "follow" && this.dog.on) out.push({ id: "q:monday", x: this.dog.x, y: this.dog.y, up: 34, reach: 60, name: "Monday", use: this.dog.scare > 0 ? "He cannot bear wheels" : "Go where he goes", hint: s.line, quiet: true, act() {} });
      else if (s.kind === "lead") out.push({ id: "q:moth", x: this.moth.x, y: this.moth.y + 12, up: 34, reach: this.moth.lost ? LOST_REACH : 44, name: "A small moth", use: this.moth.lost ? "She has found a lamp" : "She comes along", hint: s.line, quiet: true, act() {} });
    }
    const st = (q: QuestId) => stateOf(p, q);
    if (this.doorOpen(p)) { const f = DOOR_FAR[pickOf(p, "door") ?? "sea"], n = DOOR_NAME[pickOf(p, "door") ?? "sea"], go = (to: [number, number], where: string, from: [number, number]) => out.push({ id: `q:door:${from[0]}`, x: from[0] * TILE, y: (from[1] + 0.7) * TILE, up: 74, reach: 28, name: "A whole door", use: `To ${where}`, hint: "Door here, door there. It is one door.", done: true, act: () => this.pass(to) }); go(f, n, DOOR_TOWN); go(DOOR_TOWN, "the Night Plaza", f); }
    if (st("page") === "done") out.push({ id: "q:shelf", x: 134.2 * TILE, y: 139.9 * TILE, up: 48, name: "Poppet's shelf", use: "Take a book", hint: "Everybody at the Shelter has an opinion about what comes next.", done: count(p, "shelf") >= SHELF.length, act: () => { const n = count(p, "shelf") % SHELF.length, b = SHELF[n]; setCount(p, "shelf", count(p, "shelf") + 1); this.play("page"); this.card(b.title, b.text, `Book ${n + 1} of ${SHELF.length}`, "story"); this.keep(); } });
    if (st("suitcase") === "done" && pickOf(p, "suitcase") === "go") out.push({ id: "q:post", x: 160.5 * TILE, y: 148 * TILE, up: 40, name: "Marlowe's bench", use: "Read the postcard", hint: "Somebody has stuck a postcard to the bench. It is addressed to the bench.", done: count(p, "post") >= POSTCARDS.length, act: () => { const n = count(p, "post") % POSTCARDS.length; setCount(p, "post", count(p, "post") + 1); this.play("page"); this.card("To the bench by the canal", POSTCARDS[n]); this.keep(); } });
    if (st("soup") === "done") out.push({ id: "q:soup", x: 91.2 * TILE, y: 121 * TILE, up: 42, name: "Sunday Soup", use: "Have a bowl", hint: "It tastes of coming in.", done: true, act: () => { h.skate.stow(true); h.spotter.hold = { food: "noodles", t: 90 }; this.play("sip"); h.spotter.pop(h.x, h.y - crownOf(h.look) - 4, "too much salt. exactly right."); } });
    if (book.finished(p).length || active(p).length) { const d = book.finished(p); out.push({ id: "q:wall", x: 151 * TILE, y: 131.4 * TILE, up: 62, reach: 44, name: "The long wall", use: "Look closer", hint: "Somebody is painting what you have been up to. Ten fields, and somebody knows what goes into them.", done: d.length === QUESTS.length, act: () => { this.play("page"); this.card("The long wall", d.length ? d.map((q) => WALL_WORD[q.id]).join(" · ") + (d.length === QUESTS.length ? ` · ${WALL_WORD.you}` : "") : "Ten fields in chalk. In the corner it says: wet. It is not wet. It has not been started.", `${d.length} of ${QUESTS.length} painted · Drizzle`, "wood"); } }); }
    if (st("boat") === "done") { const w = pickOf(p, "boat") === "wall"; out.push(w ? { id: "q:boat", x: 134.6 * TILE, y: 217 * TILE, up: 60, reach: 60, name: BOAT_NAMES.wall, use: "She does not leak", hint: "Forty feet, oak, on the water.", quiet: true, act() {} } : { id: "q:boat", x: 163.2 * TILE, y: 138 * TILE, up: 60, reach: 40, name: "Half a boat", use: "Knock", hint: "One knocks on the wood here. From the canal somebody knocks back.", done: true, act: () => { this.play("thump"); this.after(0.8, () => this.play("thunk")); } }); }
    if (this.dog.on && this.dog.pet) out.push({ id: "q:pet", x: this.dog.x, y: this.dog.y, up: 30, reach: 26, name: "Monday", use: "Say hello", hint: "He does not come when called. He is already there.", done: true, act: () => { this.dog.glad = 3; this.play("bark"); h.spotter.pop(this.dog.x, this.dog.y - 24, "thump thump thump", "#ffb0c8"); } });
    this.errandOffers(p, out); return out;
  }
  private workAt(p: Profile, id: QuestId, s: Step & { kind: "work" }) { if (id === "door" && s.x < 0) { const f = DOOR_FAR[pickOf(p, "door") ?? "sea"]; return { x: f[0] * TILE, y: (f[1] + 0.8) * TILE }; } return { x: s.x * TILE, y: s.y * TILE }; }
  private doorOpen(p: Profile) { return stateOf(p, "door") === "done" || stepOf(p, "door")?.id === "end"; }
  /** Through the door: one step, and it smells of somewhere else. */
  private pass(to: [number, number]) { const h = this.hub; h.skate.stow(true); h.travel = null; const q = this.snap(to[0] * TILE, (to[1] + 1.4) * TILE); h.x = q.x; h.y = q.y; h.net?.jump(); h.view = "front"; h.arrival = 1; this.lx = q.x; this.ly = q.y; this.play("whoosh"); }
  /** One press at a piece of work: its sentence, and after the last one the step is done. */
  private press(Q: Quest, s: Step & { kind: "work" }) {
    const n = this.work.get(Q.id) ?? 0, last = n >= s.use.length - 1, p = this.p!, a = this.workAt(p, Q.id, s), h = this.hub; h.skate.stow(true); this.work.set(Q.id, n + 1); this.busy = last ? 1.6 : 0.5;
    this.play(last || s.cue !== "boom" ? s.cue : "tick"); this.card(s.name, s.says[n], `${n + 1} of ${s.use.length}`, "paper"); h.spotter.burst(a.x, a.y - 14, last ? 26 : 8, [Q.color, "#ffffff", "#ffe0a0"], last ? 110 : 60); if (!last) return;
    this.work.delete(Q.id); this.after(1.2, () => {
      const p = this.p; if (!p || stepOf(p, Q.id)?.id !== s.id) return; // the book may have been read anew in the meantime
      if (s.id === "bang") { this.play("boom"); this.flash = 1; for (let i = 0; i < 4; i++) h.spotter.burst((172 + i * 1.3) * TILE, 147.6 * TILE, 22, ["#964e44", "#c07060", "#ffd25c", "#8a86a0"], 170); h.life.noise(174 * TILE, 148 * TILE, 500); }
      if (s.id === "launch" || s.id === "bow") { h.life.sky.splash(a.x, a.y + 40, 26); h.life.sky.splash(a.x + 40, a.y + 50, 26); this.play("splash"); }
      if (s.id === "step") this.pass(DOOR_FAR[pickOf(p, "door") ?? "sea"]);
      this.turned(advance(p, Q.id), Q.id);
    });
  }

  // ---------------------------------------------------------------- Monday
  /** `at`: the stop he stands at or comes from; `told`: how long ago its sentence was said, -1 not yet. */
  readonly dog = { on: false, pet: false, x: 0, y: 0, face: 1, a: "sit", t: 0, at: 0, told: -1, scare: 0, glad: 0, sniff: 0, warned: -9, stage: "", i: 0, rest: 3 };
  private way: Way;
  private dogStep(p: Profile, dt: number) {
    const d = this.dog, h = this.hub, s = stepOf(p, "monday"), done = stateOf(p, "monday") === "done", pick = pickOf(p, "monday"), stage = s?.kind === "follow" ? "follow" : done ? pick ?? "stay" : s?.id === "end" ? "gate" : s?.id === "digby" || s?.id === "end2" ? "grave" : "";
    d.t += dt; d.glad -= dt; d.sniff -= dt; d.on = !!stage; d.pet = stage === "home" || stage === "stay" || stage === "grave" || stage === "gate"; if (!stage) { d.stage = ""; return; }
    const fresh = stage !== d.stage; d.stage = stage; const set = (x: number, y: number) => { d.x = x * TILE; d.y = y * TILE; };
    if (stage === "grave" || stage === "stay") { if (fresh) set(222.5, 43.8); const me = this.far(d.x, d.y); d.a = d.glad > 0 ? "wag" : me < 80 ? "up" : "lie"; if (me < 80) d.face = h.x > d.x ? 1 : -1; return; }
    if (stage === "gate") { if (fresh) set(133, 143.4); d.a = d.glad > 0 || this.far(d.x, d.y) < 70 ? "wag" : "sit"; d.face = 1; return; }
    if (stage === "home") { // asleep by the red kennel, until the washing is dry
      const R: [number, number][] = [[144.2, 140.2], [142.6, 143], [140, 142.9], [137.4, 141], [140.4, 142.6], [143.4, 143.2], [144.2, 140.2]]; if (fresh) { set(...R[0]); d.i = 0; d.rest = 6; }
      if (d.i === 0) { d.a = d.glad > 0 ? "wag" : this.far(d.x, d.y) < 60 ? "sit" : "lie"; d.face = -1; if ((d.rest -= dt) <= 0 && d.glad <= 0) { d.i = 1; if (this.far(d.x, d.y) < 300) this.play("bark"); } return; }
      const [gx, gy] = [R[d.i][0] * TILE, R[d.i][1] * TILE], l = near(d.x, d.y, gx, gy), v = 132 * dt; d.a = "run"; d.face = gx > d.x ? 1 : -1; if (l <= v) { if (++d.i >= R.length) { d.i = 0; d.rest = 16 + Math.random() * 20; } } else { d.x += ((gx - d.x) / l) * v; d.y += ((gy - d.y) / l) * v; } if (d.i === 2 && Math.random() < dt * 14) h.spotter.bit({ x: d.x, y: d.y - 16, vx: (Math.random() - 0.5) * 60, vy: -40, g: 60, life: 0.8, col: ["#ff8ab0", "#8ac8ff", "#ffffff"][Math.floor(Math.random() * 3)], size: 2 }); return;
    }
    // The walk
    const f = s as Step & { kind: "follow" }, me = () => this.far(d.x, d.y); if (fresh) { d.at = Math.min(f.stops.length - 1, count(p, "monday")); const q = this.snap(f.stops[d.at][0] * TILE, f.stops[d.at][1] * TILE); d.x = q.x; d.y = q.y; d.told = -1; this.way.stop(); }
    const wheels = h.skate.on && me() < 120; if (wheels && d.scare <= 0) { d.scare = 1.3; if (this.t - d.warned > 6) { d.warned = this.t; h.life.cry("yip", d.x, d.y, 0.9); h.spotter.pop(d.x, d.y - 26, "wheels!", "#ffb0a0"); } } d.scare -= dt;
    if (d.told < 0) { d.a = "sit"; d.face = h.x > d.x ? 1 : -1; if (me() < 66 && !h.skate.on) { d.told = 0; const last = d.at === f.stops.length - 1; if (last) h.life.cry("shimmer", d.x, d.y, 0.9); else this.play("bark"); this.card("Monday", f.stops[d.at][2], `${d.at + 1} of ${f.stops.length}`, "story"); if (last) this.after(3.2, () => { const q = this.p; if (q && stepOf(q, "monday")?.kind === "follow") { setCount(q, "monday", 0); this.turned(advance(q, "monday"), "monday"); } }); } return; }
    d.told += dt; if (d.at === f.stops.length - 1) { d.a = "lie"; return; } if (d.told < 2.6) { d.a = "wag"; return; }
    if (d.sniff > 0) { d.a = "sniff"; return; } const far = me(); if (far > 165 && d.scare <= 0) { d.a = "sit"; d.face = h.x > d.x ? 1 : -1; return; }
    const g = this.snap(f.stops[d.at + 1][0] * TILE, f.stops[d.at + 1][1] * TILE), ox = d.x, oy = d.y, v = d.scare > 0 ? 190 : far < 100 ? 98 : 70; if (!this.way.go(d, g.x, g.y, v * dt)) { d.a = "stand"; return; }
    if (Math.abs(d.x - ox) > 0.05) d.face = d.x > ox ? 1 : -1; d.a = v > 120 ? "run" : "walk"; if (Math.floor(d.t * 2) !== Math.floor((d.t - dt) * 2)) h.life.print(d.x, d.y, Math.atan2(d.y - oy, d.x - ox), "paw");
    if (d.scare <= 0) for (const l of h.map.lights) if (Math.abs(l.x - d.x) < 22 && Math.abs(l.y - d.y) < 50 && this.lampSeen !== l) { this.lampSeen = l; d.sniff = 1.1; break; }
    if (near(d.x, d.y, g.x, g.y) < 6) { d.at++; d.told = -1; this.way.stop(); setCount(p, "monday", d.at); this.link!.save(); }
  }
  private lampSeen: unknown = null;

  // ---------------------------------------------------------------- the moth
  readonly moth = { on: false, x: 0, y: 0, z: 26, rest: 0, cool: 3, lost: true, up: 0, seen: new Set<unknown>() };
  private mothStep(p: Profile, dt: number) {
    const m = this.moth, h = this.hub, s = stepOf(p, "lamp"); if (s?.kind !== "lead") { m.on = false; return; }
    if (!m.on) { m.on = true; m.lost = true; m.up = 0; m.seen.clear(); m.x = (count(p, "mothx") || s.from[0]) * TILE; m.y = (count(p, "mothy") || s.from[1]) * TILE; }
    const go = (x: number, y: number, v: number) => { const l = near(m.x, m.y, x, y); if (l > 1) { const k = Math.min(l, v * dt); m.x += ((x - m.x) / l) * k; m.y += ((y - m.y) / l) * k; } return l; };
    if (m.up > 0) { m.up += dt; m.z += dt * 46; go(173 * TILE, 230 * TILE, 30); if (m.up > 3.4) { m.on = false; setCount(p, "mothx", 0); setCount(p, "mothy", 0); this.turned(advance(p, "lamp"), "lamp"); } return; }
    const me = this.far(m.x, m.y); m.cool -= dt; m.z += ((m.rest > 0 ? 44 : 30) - m.z) * Math.min(1, dt * 3);
    if (m.lost) { if (me < LOST_REACH) { m.lost = false; m.cool = 4; h.life.cry("shimmer", m.x, m.y, 0.9); h.spotter.pop(m.x, m.y - m.z - 8, "she comes along", "#ffe0a0"); } return; }
    if (m.rest > 0) { m.rest -= dt; if (me > 230) this.lose(p); return; }
    if (me > 230) { this.lose(p); return; } go(h.x - (h.view === "side" ? (h.flip ? -1 : 1) * 18 : 14), h.y - 2, 128);
    if (m.cool <= 0) for (const l of h.map.lights) if (Math.abs(l.x - m.x) < 40 && Math.abs(l.y - m.y) < 46 && !m.seen.has(l)) { m.seen.add(l); m.rest = 1.7; m.cool = 5; m.x = l.x; setCount(p, "mothx", m.x / TILE); setCount(p, "mothy", m.y / TILE); break; }
    if (near(m.x, m.y, s.to[0] * TILE, s.to[1] * TILE) < 60) { m.up = 0.01; this.play("beacon"); this.card("Up there", s.arrive, QUEST.lamp.title, "story"); }
  }
  /** Too fast for her: she stays at the nearest light and waits there. */
  private lose(p: Profile) { const m = this.moth; m.lost = true; m.rest = 0; const x0 = m.x, y0 = m.y; let b = 400; for (const l of this.hub.map.lights) { const d = near(l.x, l.y, x0, y0); if (d < b) { b = d; m.x = l.x; m.y = l.y + 14; } } const q = this.snap(m.x, m.y); m.x = q.x; m.y = q.y; setCount(p, "mothx", m.x / TILE); setCount(p, "mothy", m.y / TILE); this.hub.spotter.pop(this.hub.x, this.hub.y - 60, "she has found a lamp. go back for her.", "#ffe0a0"); this.link!.changed(); }

  // ---------------------------------------------------------------- small things on the way
  private carry: { id: "ember" | "cup"; t: number; full: number } | null = null;
  private snail = 0; private crossing = false; private tower: { n: number; offs: number[]; t: number; fall: number } | null = null; private kiteT = 0;
  /** What is being carried against the clock, for the HUD of the town. */
  get race() { return this.carry; }
  private errandOffers(p: Profile, out: Usable[]) {
    const h = this.hub, on = (e: Errand, o: Partial<Usable> & { act(): void }) => out.push({ id: `e:${e.id}`, x: e.x * TILE, y: e.y * TILE, up: 28, reach: 28, name: e.name, use: e.use, hint: e.hint, ...o });
    for (const e of ERRANDS) {
      const s = errand(p, e.id);
      if (e.to) { if (s || e.id === "umbrella" && h.life.sky.rain < 0.45) continue; on(e, { act: () => { if (!setErrand(p, e.id, 1)) return; this.play("found"); this.card(e.name, e.got, e.title, "toy", pic.smallArt(e.art)); this.keep(); } }); }
      else if (e.id === "snail") { if (s !== 2 && !this.crossing) on(e, { x: e.x * TILE + this.snail, up: 20, act: () => { this.crossing = true; this.play("hint"); this.card(e.name, e.got, e.title, "toy", pic.smallArt("snail")); } }); }
      else if (e.id === "ember") {
        if (s !== 2) on(e, { up: 30, reach: 40, use: this.carry?.id === "ember" ? "Light it" : e.use, act: () => { if (this.carry?.id !== "ember") { this.play("thunk"); this.card(e.name, e.hint, e.title); return; } this.carry = null; this.play("fire"); h.spotter.burst(e.x * TILE, e.y * TILE - 20, 34, ["#ffd25c", "#ff7a3a", "#fff4c8"], 120); this.finish("ember"); } });
        if (s !== 2 && this.carry?.id !== "ember") out.push({ id: "e:ember2", x: 213.4 * TILE, y: 224 * TILE, up: 30, reach: 30, name: "The reed cutter's fire", use: "Take a piece of ember", hint: "It wants to be carried somewhere where it is needed.", act: () => { this.carry = { id: "ember", t: 32, full: 32 }; this.play("crackle"); this.card("Ember on a shovel", e.got, e.title, "toy"); } });
      } else if (e.id === "cup") { const best = count(p, "cup"); if (this.carry?.id !== "cup") on(e, { done: s === 2, hint: s === 2 ? `Another one for Nana Grind? Your best: ${best.toFixed(1)} seconds.` : e.hint, act: () => { this.carry = { id: "cup", t: 30, full: 30 }; this.play("sip"); this.card("A cup to go", e.got, best ? `Best so far: ${best.toFixed(1)} s` : e.title, "toy", pic.smallArt("cup")); this.link!.changed(); } }); }
      else if (e.id === "kite") { if (s !== 2) on(e, { up: 74, reach: 60, quiet: true, act() {} }); }
      else if (e.id === "sign") { if (s !== 2) on(e, { up: 60, act: () => { const n = Math.min(3, count(p, "sign") + 1); setCount(p, "sign", n); this.play("squeak"); if (n === 3) this.finish("sign"); else { h.spotter.pop(e.x * TILE, e.y * TILE - 62, n === 1 ? "to the woods" : "to your nose", CHALK); this.keep(); } } }); }
      else if (e.id === "cairn") { if (s !== 2) on(e, { up: 74, reach: 34, use: this.tower ? "Let go" : e.use, act: () => this.pile() }); }
      else if (e.id === "well") { const n = count(p, "well"); if (s !== 2) on(e, { up: 46, act: () => { if (p.caps < 1) { this.play("thunk"); return; } p.caps--; setCount(p, "well", n + 1); this.play("coin"); this.card(e.name, WELL_SAYS[Math.min(2, n)], e.title); if (n >= 2) { p.caps += 40; this.play("chest"); h.spotter.burst(h.x, h.y - 30, 24, [GOLD, "#fff4c8"], 90); this.finish("well"); } else this.keep(); } }); }
    }
  }
  private errands(p: Profile, dt: number) {
    const h = this.hub, c = this.carry; this.kiteT += dt;
    if (c) {
      const was = c.t; c.t -= dt * (c.id === "ember" && this.still > 0.6 ? 2 : 1); if (Math.ceil(c.t) !== Math.ceil(was) && c.t < 6) this.play("tick");
      if (c.id === "cup") { const q = this.who("nana"); if (near(q.x, q.y, h.x, h.y) < 40) { const s = c.full - c.t, old = count(p, "cup"); this.carry = null; if (!old || s < old) setCount(p, "cup", Math.round(s * 10) / 10); h.spotter.pop(q.x, q.y - 66, `${s.toFixed(1)} seconds`, GOLD); this.hub.folk.speak(q, errand(p, "cup") === 2 ? (s < old ? "Hotter than the last one. Show-off." : "Warm. Not hot. But warm.") : "It is WARM. Who are you?"); if (errand(p, "cup") !== 2) this.finish("cup"); else { this.play("star"); this.keep(); } } }
      if (this.carry && c.t <= 0) { this.carry = null; this.play("puff"); h.spotter.pop(h.x, h.y - crownOf(h.look) - 6, c.id === "cup" ? "cold. like every night." : "it has gone out", "#b8c4e0"); this.link!.changed(); }
    }
    if (this.crossing) { const e = ERRAND.snail, x = e.x * TILE + this.snail; if (this.far(x, e.y * TILE) < 64) { this.snail += dt * 5; } if (this.snail > 72) { this.crossing = false; this.finish("snail"); } }
    if (errand(p, "kite") !== 2 && h.skate.air && h.skate.z > 9 && near(h.x, h.y, ERRAND.kite.x * TILE, ERRAND.kite.y * TILE) < 34) { this.kiteT = 0; this.finish("kite"); h.spotter.burst(h.x, h.y - 50, 20, ["#ff7a5a", GOLD], 90); }
    const w = this.tower; if (w) { w.t += dt; if (w.fall > 0 && (w.fall -= dt) <= 0) this.tower = null; else if (this.far(ERRAND.cairn.x * TILE, ERRAND.cairn.y * TILE) > 90) this.tower = null; }
  }
  /** Where the next stone hangs right now. */
  private swing(w: { n: number; t: number }) { return Math.sin(w.t * (1.7 + w.n * 0.35)) * (13 + w.n); }
  private pile() {
    const w = this.tower; if (!w) { this.tower = { n: 0, offs: [0], t: 0, fall: 0 }; this.play("thunk"); return; } if (w.fall > 0) return;
    const x = this.swing(w), last = w.offs[w.offs.length - 1]; if (Math.abs(x - last) > 6.4 - w.n * 0.35) { w.fall = 1; this.play("rattle"); this.hub.spotter.pop(ERRAND.cairn.x * TILE, ERRAND.cairn.y * TILE - 60, "again", "#c0b8d0"); return; }
    w.offs.push(x); w.n++; w.t = Math.random() * 6; this.play("clink"); if (w.n >= 5) { setCount(this.p!, "cairn", 1); this.kept = w.offs; this.tower = null; this.finish("cairn"); }
  }
  private kept = [0, 1, -1, 0, 1, 0];

  // ---------------------------------------------------------------- for the map
  /** Where the stories want one to go: the people, the places, or roughly the region when one has to look. */
  /** Has somebody something to say that one came for? Then they go before a statue or a stall right next to them. */
  wants(id: string) { const p = this.link?.profile(); return !!p && (this.hub.tale.due?.who === id || active(p).some((Q) => !!talkOf(p, Q.id, id as never)) || !!carriedFor(p, id)); }
  targets(all = true): Target[] {
    const p = this.p, out: Target[] = []; if (!p) return out; const pin = p.quests?.pin, add = (q: Quest, x: number, y: number, sign: "!" | "?" = "?", wide?: number) => out.push({ quest: q.id, x, y, color: q.color, sign, wide });
    for (const Q of active(p)) {
      if (!all && Q.id !== pin) continue; const s = stepOf(p, Q.id)!;
      if (s.kind === "talk") { const q = this.who(s.talk.who); add(Q, q.x, q.y); } else if (s.kind === "ask") for (const a of openAsks(p, Q.id)) { const q = this.who(a.who); add(Q, q.x, q.y); }
      else if (s.kind === "find") openFinds(p, Q.id).forEach((f, i) => { const a = this.at(f), n = Q.id.length * 7 + i; if (f.riddle && !f.by) add(Q, a.x + (hash2(n, 1, 71) - 0.5) * 150, a.y + (hash2(n, 2, 71) - 0.5) * 150, "?", 150); else add(Q, a.x, a.y); });
      else if (s.kind === "work") { const a = this.workAt(p, Q.id, s); add(Q, a.x, a.y); } else if (s.kind === "follow") add(Q, this.dog.on ? this.dog.x : s.from[0] * TILE, this.dog.on ? this.dog.y : s.from[1] * TILE);
      else if (s.kind === "lead") { const m = this.moth, go = m.on && !m.lost; add(Q, go ? s.to[0] * TILE : m.on ? m.x : s.from[0] * TILE, go ? s.to[1] * TILE : m.on ? m.y : s.from[1] * TILE); }
      else { const g = this.station(s.kind === "below" ? "depths" : s.kind === "clock" ? "arena" : "portal"); add(Q, g.x, g.y); }
    }
    const ch = this.hub.tale.due; if (ch && (all || !pin)) { const q = this.who(ch.who); out.push({ quest: "toll" as QuestId, x: q.x, y: q.y, color: TALE_COLOR, sign: "!" }); }
    if (all) for (const Q of QUESTS) if (stateOf(p, Q.id) === "new" && this.offer(Q.who)?.id === Q.id) { const q = this.who(Q.who); add(Q, q.x, q.y, "!"); }
    return out;
  }
  /** Drawn by both maps (gfx/worldmap): X and Y turn the world into their picture, w and h are its size. */
  pins(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, w: number, h: number, k: number, big: boolean) {
    const pin = this.p?.quests?.pin; for (const t of this.targets(big)) {
      let x = X(t.x), y = Y(t.y); const on = x > -4 && y > -4 && x < w + 4 && y < h + 4, mine = t.quest === pin; if (t.sign === "!" && !big) continue;
      if (t.wide) { const r = Math.round((t.wide / TILE) * k), a = 0.55 + Math.sin(this.t * 3) * 0.2; if (on || x > -r && y > -r && x < w + r && y < h + r) { c.globalAlpha = a * (mine ? 0.42 : 0.24); c.fillStyle = t.color; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.globalAlpha = Math.min(1, a * 1.4); for (let i = 0; i < 16; i++) { const g = i / 16 * 6.283 + this.t * 0.25, u = Math.round(x + Math.cos(g) * r), v = Math.round(y + Math.sin(g) * r); c.fillStyle = "#120e1c"; c.fillRect(u - 2, v - 2, 4, 4); c.fillStyle = t.color; c.fillRect(u - 1, v - 1, 2, 2); } c.globalAlpha = 1; continue; } }
      if (!on) { if (big || !mine) continue; x = Math.max(7, Math.min(w - 8, x)); y = Math.max(12, Math.min(h - 4, y)); }
      const b = t.sign === "!" ? pic.questSign("!", t.color) : pic.mapPin(t.color, big && mine), up = mine && Math.sin(this.t * 5) > 0 ? 1 : 0; c.globalAlpha = on || Math.sin(this.t * 6) > -0.4 ? 1 : 0.4; c.drawImage(b, x - (b.width >> 1), y - b.height + (t.sign === "!" ? -6 : 1) - up); c.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- the picture
  floor(r: Renderer) {
    const p = this.p; if (!p) return; const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    for (const w of this.windows) if (r.onScreen(w.x, w.y, 40)) c.drawImage(w.art.img, X(w.x) - w.art.ax, Y(w.y) - w.art.ay);
    for (const s of this.stuff) if (s.flat && r.onScreen(s.x, s.y, 40)) c.drawImage(s.art.img, X(s.x) - s.art.ax, Y(s.y) - s.art.ay);
    // Poppet's letters stay where they were found, in chalk.
    if (stateOf(p, "page") !== "new") for (const s of QUEST.page.steps) if (s.kind === "find") for (const f of s.finds) if (book.has(p, "page", f.id) && r.onScreen(f.x * TILE, f.y * TILE, 20)) { const g = bigText(f.id, 2, CHALK); c.globalAlpha = 0.85; c.drawImage(g, X(f.x * TILE + 16) - (g.width >> 1), Y(f.y * TILE) - 4); c.globalAlpha = 1; }
  }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    const p = this.p; if (!p) return; const c = r.ctx, h = this.hub, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), t = this.t;
    const put = (a: Art | null, x: number, y: number, z = 0, sort = y) => { if (a && r.onScreen(x, y, 130)) add(sort, () => c.drawImage(a.img, X(x) - a.ax, Y(y) - a.ay - Math.round(z))); };
    for (const s of this.stuff) if (!s.flat) { put(s.art, s.x, s.y, (s.lift ?? 0) + (s.bob ? Math.round(Math.sin(t * 1.5 + s.x) * s.bob) : 0), s.y + (s.lift ? 9 : 0)); if (s.bob === 1 && r.onScreen(s.x, s.y, 130)) add(s.y + 0.1, () => pic.wake(c, X(s.x) - s.art.ax + 4, Y(s.y) + 1, s.art.img.width - 12, t)); }
    // The shy leaf looks whether somebody is standing still.
    const leaf = openFinds(p, "soup").find((f) => f.art === "leaf"); if (leaf) { const w = (this.wait.get("soup:leaf") ?? 0) / leaf.still!; put(pic.leafSprite(w > 0.7 ? 2 : w > 0.3 ? 1 : 0), leaf.x * TILE, (leaf.y - 0.9) * TILE); }
    const d = this.dog; if (d.on && r.onScreen(d.x, d.y, 30)) { const fps: Record<string, number> = { walk: 8, run: 9, sniff: 3, wag: 7, lie: 1, sit: 0 }, f = d.a === "sit" ? (d.t % 3.4 < 0.14 ? 2 : 0) : d.t * (fps[d.a] ?? 0); add(d.y, () => pic.drawBeastAt(c, pic.monday(), d.a, f, X(d.x), Y(d.y), d.face)); }
    // Errands
    const e = (id: ErrandId) => errand(p, id), E = ERRAND;
    if (e("umbrella") === 0 && h.life.sky.rain > 0.45) put(pic.smallArt("umbrella"), E.umbrella.x * TILE, E.umbrella.y * TILE - 2);
    if (e("umbrella") === 2 && h.life.sky.rain > 0.4) { const q = this.who("tank"); if (q.mode === "act") put(pic.smallArt("umbrellaOpen"), q.x + q.face * 15, q.y + 2, 14, q.y - 0.5); }
    const over = e("snail") === 2, sx = E.snail.x * TILE + (over ? 72 : this.snail), sy = E.snail.y * TILE; put(pic.smallArt("snail"), sx + (over ? Math.sin(t * 0.05) * 6 : 0), sy);
    const lit = e("ember") === 2, bx = E.ember.x * TILE, by = 208.4 * TILE; if (lit && r.onScreen(bx, by, 60)) { add(by, () => { const w = pic.smallArt("wood")!; c.drawImage(w.img, X(bx) - w.ax, Y(by) - w.ay); c.drawImage(fireFrame(Math.floor(t * 12)), X(bx) - (FIRE_AT.w >> 1), Y(by) - FIRE_AT.h - 4); }); for (let i = 0; i < 5; i++) { const a = i * 1.256 + 0.4 + Math.sin(t * 0.2 + i) * 0.2; h.life.beast(r, add, "crab", Math.sin(t * 0.7 + i * 2) > 0.5 ? "walk" : "idle", t * 5 + i, bx + Math.cos(a) * 44, by + 6 + Math.sin(a) * 22, 0, Math.cos(a) > 0 ? -1 : 1, 7); } }
    const kx = E.kite.x * TILE, ky = E.kite.y * TILE; if (r.onScreen(kx, ky, 130)) { for (const s of [-46, 46]) add(ky + 1, () => { c.fillStyle = "#120e1c"; c.fillRect(X(kx + s) - 2, Y(ky) - 72, 5, 73); c.fillStyle = "#5a4438"; c.fillRect(X(kx + s) - 1, Y(ky) - 71, 3, 71); c.fillStyle = "#8a6a50"; c.fillRect(X(kx + s) - 1, Y(ky) - 71, 1, 71); }); add(ky + 1.1, () => { c.fillStyle = "#1c1828"; for (let i = -45; i <= 45; i++) c.fillRect(X(kx + i), Y(ky) - 68 + Math.round((1 - (i / 45) ** 2) * 6), 1, 1); const k = pic.smallArt("kite")!, free = e("kite") === 2, up = free ? 74 + Math.min(1, this.kiteT / 2) * 34 : 60, wx = free ? Math.round(Math.sin(t * 0.8) * 14) : Math.round(Math.sin(t * 2)); if (free) { c.fillStyle = "#e8e0f0"; for (let i = 0; i < up - 62; i += 2) c.fillRect(X(kx) + Math.round((wx * i) / (up - 62)), Y(ky) - 62 - i, 1, 1); } c.drawImage(k.img, X(kx) - k.ax + wx, Y(ky) - up - k.ay); }); }
    // The pile of stones, and the one that is still in the air
    const cx = E.cairn.x * TILE, cy = 92 * TILE, w = this.tower; if (r.onScreen(cx, cy, 60)) add(cy, () => { const o = e("cairn") === 2 ? this.kept : w ? w.offs : [0]; let z = 0; o.forEach((q, i) => { const s = pic.stone(i), fall = w && w.fall > 0 ? (1 - w.fall) * (i + 1) * 9 * (i % 2 ? 1 : -1) : 0; c.drawImage(s.img, X(cx + q + (i ? fall : 0)) - s.ax, Y(cy) - s.ay - (i && w && w.fall > 0 ? Math.max(0, z - (1 - w.fall) * z * 1.6) : z)); z += pic.stoneH(i); }); if (w && w.fall <= 0) { const s = pic.stone(w.n + 1); c.drawImage(s.img, X(cx + this.swing(w)) - s.ax, Y(cy) - s.ay - z - 16); } });
  }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    const p = this.p; if (!p) return; for (const l of this.lamps) if (r.onScreen(l.x, l.y, l.r)) add(l); const h = this.hub, m = this.moth;
    if (m.on && r.onScreen(m.x, m.y, 60)) add({ x: m.x, y: m.y - m.z, r: 44, color: "#ffc880", a: 0.8 });
    if (errand(p, "ember") === 2) add({ x: ERRAND.ember.x * TILE, y: 207.4 * TILE, r: 128 + Math.sin(this.t * 9) * 5, color: "#ff9a4a", a: 1 });
    if (this.carry?.id === "ember") add({ x: h.x, y: h.y - 24, r: 70, color: "#ff8a3a", a: 0.5 + 0.5 * (this.carry.t / this.carry.full), own: true });
    if (p.quests?.keep === "glow" && stateOf(p, "lantern") === "done") add({ x: h.x, y: h.y - 26, r: 96, color: "#ffc870", a: 0.6, own: true });
    if (stateOf(p, "lantern") === "done" && pickOf(p, "lantern") === "rook") { const q = this.who("rook"); add({ x: q.x + q.face * 8, y: q.y - 22, r: 104, color: "#ffd07a", a: 0.95 }); }
  }
  glow(r: Renderer, dt: number) {
    const p = this.p; if (!p) return; const c = r.ctx, h = this.hub, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), t = this.t, m = this.moth;
    const moth = (x: number, y: number, warm = true) => { const s = pic.mothSprite(Math.floor(t * 14), warm); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.5; c.drawImage(r.glow(warm ? "#ffc070" : "#ff8ad8", 14), X(x) - 14, Y(y) - 14); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.drawImage(s.img, X(x) - s.ax, Y(y) - s.ay); };
    if (m.on && r.onScreen(m.x, m.y, 60)) { const o = m.rest > 0 || m.lost ? 11 : 4; moth(m.x + Math.sin(t * 5) * o, m.y - m.z + Math.cos(t * 6.3) * o * 0.6); }
    if (pickOf(p, "lamp") === "stay" && stateOf(p, "lamp") !== "new" && r.onScreen(236 * TILE, 32 * TILE, 60)) moth(236 * TILE + Math.sin(t * 2.1) * 13, 31.4 * TILE + Math.cos(t * 2.9) * 7, false);
    if (stateOf(p, "lamp") === "done" && pickOf(p, "lamp") === "sea" && r.onScreen(173 * TILE, 220 * TILE, 160)) moth(173 * TILE + Math.sin(t * 1.4) * 20, 230 * TILE - 150 + Math.cos(t * 1.9) * 8);
    // What keeps one company. On the board it has to hold on.
    const k = p.quests?.keep, top = h.y - crownOf(h.look) - (h.skate.on ? 8 + h.skate.z : 0); if (k && !h.spotter.rest) {
      if (k === "moth") moth(h.x + Math.sin(t * 1.7) * 17, top + 14 + Math.cos(t * 2.3) * 8); else if (k === "crane") { const s = pic.crane(Math.floor(t * 5)), left = Math.cos(t * 1.1) < 0; c.save(); c.translate(X(h.x + Math.sin(t * 1.1) * 24), Y(top + 12 + Math.sin(t * 2.2) * 5)); if (left) c.scale(-1, 1); c.drawImage(s.img, -s.ax, -s.ay); c.restore(); }
      else if (k === "notes" && (h.moving || h.skate.on || t % 6 < 2)) for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; c.globalAlpha = Math.sin(u * 3.14); c.fillStyle = ["#a8e07a", "#ffe27a", "#8ad8ff"][i]; const x = X(h.x) - (h.flip ? -1 : 1) * (8 + Math.round(u * 20)) + Math.round(Math.sin(t * 3 + i) * 2), y = Y(top) + 16 - Math.round(u * 18); c.fillRect(x, y, 3, 2); c.fillRect(x + 2, y - 5, 1, 6); c.fillRect(x + 3, y - 5, 2, 1); c.globalAlpha = 1; }
      else if (k === "steam") for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; c.globalAlpha = (1 - u) * 0.6; c.fillStyle = "#ffe4c8"; for (let j = 0; j < 4; j++) c.fillRect(X(h.x) - 6 + i * 6 + Math.round(Math.sin(t * 2 + j * 0.8 + i) * 2), Y(top) + 4 - Math.round(u * 16) - j * 2, 1, 2); c.globalAlpha = 1; }
      else if (k === "glow") { c.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) { const u = (t * 0.25 + i / 5) % 1; c.globalAlpha = Math.sin(u * 3.14) * 0.8; c.fillStyle = "#ffd88a"; c.fillRect(X(h.x) + Math.round(Math.sin(i * 2.4 + t * 0.7) * 15), Y(h.y) - 6 - Math.round(u * 44), 1 + (i & 1), 1 + (i & 1)); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    }
    if (this.flash > 0) { c.globalAlpha = this.flash * 0.75; c.fillStyle = "#fff8e8"; c.fillRect(0, 0, r.w, r.h); c.globalAlpha = 1; this.flash -= dt * 3.4; }
  }
  labels(r: Renderer) {
    const p = this.p; if (!p) return; const c = r.ctx, h = this.hub, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), z = innerWidth / r.w < 1.5 ? 2 : 1, t = this.t;
    if (h.spotter.rest || h.skate.v > 200 || this.partner) return;
    // Over heads: "!" somebody has something on their mind, "?" somebody waits for an answer.
    for (const q of h.folk.people) {
      if (q.say || !r.onScreen(q.x, q.y, 80)) continue; let col = "", s: "!" | "?" = "?"; if (h.tale.due?.who === q.d.id) { col = TALE_COLOR; s = "!"; } if (!col) for (const Q of active(p)) if (talkOf(p, Q.id, q.d.id)) col = Q.color; if (!col && carriedFor(p, q.d.id)) col = GOLD; if (!col) { const Q = this.offer(q.d.id); if (Q) { col = Q.color; s = "!"; } } if (!col) continue;
      const b = pic.questSign(s, col), mine = q === h.folk.near && !h.near && !h.nearSpot, up = h.folk.tall(q.d) + (mine ? 42 * z : 7) + Math.abs(Math.sin(t * 2.6)) * 3, x = X(q.x), y = Y(q.y) - Math.round(up); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.45; c.drawImage(r.glow(col, 18), x - 18, y - 9 * z - 18); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.drawImage(b, x - Math.round((b.width * z) / 2), y - b.height * z, b.width * z, b.height * z);
    }
    // How long one still has to stand still.
    for (const Q of active(p)) for (const f of openFinds(p, Q.id)) { const v = this.wait.get(`${Q.id}:${f.id}`); if (!v || !f.still) continue; const k = Math.min(1, v / f.still), x = X(h.x), y = Y(h.y) - crownOf(h.look) - 12; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 - 1.571; c.fillStyle = "#120e1c"; c.fillRect(x + Math.round(Math.cos(a) * 9) - 2, y + Math.round(Math.sin(a) * 9) - 2, 4, 4); c.fillStyle = i / 12 < k ? Q.color : "#4a4660"; c.fillRect(x + Math.round(Math.cos(a) * 9) - 1, y + Math.round(Math.sin(a) * 9) - 1, 2, 2); } }
    // What is being carried, and for how much longer.
    const q = this.carry; if (q) { const k = Math.max(0, q.t / q.full), w = 34, x = X(h.x) - (w >> 1), y = Y(h.y) - crownOf(h.look) - 14 - (h.skate.on ? 10 + Math.round(h.skate.z) : 0), hot = q.id === "ember" ? "#ff8a3a" : "#ffb45a"; c.fillStyle = "#120e1c"; c.fillRect(x - 1, y - 1, w + 2, 6); c.fillStyle = "#3a3450"; c.fillRect(x, y, w, 4); c.fillStyle = k < 0.25 && Math.sin(t * 16) > 0 ? "#ffffff" : hot; c.fillRect(x, y, Math.round(w * k), 4); if (q.id === "cup") { const a = pic.smallArt("cup")!; c.drawImage(a.img, x - 18, y - 7); } else c.drawImage(fireFrame(Math.floor(t * 12)), 6, 14, 14, 20, x - 17, y - 11, 14, 20); }
    // The way to the pinned story, at the edge of the picture.
    const pin = this.targets(false)[0]; if (pin && !pin.wide) { const x = pin.x - r.ox, y = pin.y - 30 - r.oy; if (x < 0 || y < 0 || x > r.w || y > r.h) { const m = 24 * z, dx = x - r.w / 2, dy = y - r.h / 2, k = Math.min((r.w / 2 - m) / Math.abs(dx || 1), (r.h / 2 - m * 1.6) / Math.abs(dy || 1)), px = Math.round(r.w / 2 + dx * k), py = Math.round(r.h / 2 + dy * k), b = pic.mapPin(pin.color); c.globalAlpha = 0.8; c.drawImage(b, px - (b.width * z >> 1), py - (b.height * z >> 1) + (Math.sin(t * 4) > 0 ? 1 : 0), b.width * z, b.height * z); const a = Math.atan2(dy, dx); c.fillStyle = pin.color; for (let i = 0; i < 3; i++) c.fillRect(px + Math.round(Math.cos(a) * (14 + i * 3) * z), py + Math.round(Math.sin(a) * (14 + i * 3) * z), 2 * z, 2 * z); c.globalAlpha = 1; } }
  }
}
