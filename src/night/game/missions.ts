// Somebody up in the city needs a hand for a minute (words in data/missions, pictures in gfx/missionart). Now and then a
// person stands by the road with something on their mind. Whoever walks past walks past; whoever says yes has thirty to
// sixty seconds. Also here: the few things that lie up there because a story in the town needs them (data/quests).
//
// Part of the simulation. All dice come from an own generator, and none of it is thrown unless the app has called begin()
// at the start of the night: a night without it is the same as it always was, to the last tick. What the player does here
// is written into the log of the run: 25 begin (which things the town needs), 26 the key (what it did).
import { Rng } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx } from "../world/map";
import { FlowField } from "../world/flow";
import { ENEMIES, type EnemyKind } from "../data/content";
import { NIGHT_ITEMS } from "../data/quests";
import { CASES, DOORS, FLEES, MISSION, MISSION_KINDS, TICKING, type MissionKind } from "../data/missions";
import type { Run } from "./run";
import type { Enemy } from "./types";

export type Act = 0 | 1 | 2 | 3 | 4; // yes, the left one, the right one, throw it, let the net go
export type Mission = {
  kind: MissionKind; id: number; x: number; y: number; face: number; n: number;
  state: "offer" | "on" | "won" | "lost" | "off"; t: number; left: number; full: number;
  /** Where to, and what is on its way: the one who is walked home, the one who runs away. */
  tx: number; ty: number; walk: { x: number; y: number; vx: number; vy: number; face: number; moving: boolean; hurt: number; trip: number; down: boolean } | null;
  hearts: number; hp: number; count: number; tries: number; show: number; order: number[]; plates: { x: number; y: number; lit: number; on: boolean }[];
  /** Doors still to come after this one. */ legs: number; sx: number; sy: number;
  guilty: 1 | 2; ticking: boolean; armed: number; fall: number; foes: Set<Enemy>; next: number;
  say: { text: string; t: number; at: "giver" | "walk" | "left" | "right" | "me" } | null;
};
export type NightThing = { bit: number; x: number; y: number; t: number };
export const NET_R = 50, PLATE_AT: [number, number][] = [[-52, 8], [-19, 44], [19, 44], [52, 8]], BOOM_R = 84;
const BOSS_EVERY = 5, WAVE = 60;
/** Seconds a job may take at the most. Nobody asks when a Tollkeeper would be there before it is done. */
const NEED: Record<MissionKind, number> = { parcel: 66, walk: 72, net: 52, wire: 50, liar: 42, thief: 34, shutter: 32, bet: 27 };
const near = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

export class Missions {
  on = false; mask = 0; items: NightThing[] = [];
  /** What came home for the stories (bits of data/quests NIGHT_ITEMS), and which jobs were done tonight. */
  found = 0; won: Partial<Record<MissionKind, number>> = {}; lost = 0;
  cur: Mission | null = null; nextT = 0; private rng: Rng; private id = 1; private bag: MissionKind[] = []; private hp = 0; private solo: MissionKind | null = null;
  constructor(run: Run) { this.rng = new Rng(((run.seed | 0) ^ 0x2c9277b5) >>> 0); }

  /** Called once by the app before the first tick of a night in the city. */
  begin(run: Run, mask: number) {
    if (this.on || run.indoors || run.tick > 0) return; run.log.events.push([run.tick, 25, mask]);
    this.on = true; this.mask = mask; this.nextT = 64 + this.rng.range(0, 16); this.hp = run.hp;
    if (mask) { const field = new FlowField(run.map, Math.max(MAP_W, MAP_H)); field.update(run.px, run.py); for (const it of NIGHT_ITEMS) if (mask & (1 << it.bit)) { const q = this.lay(run, field, it.district); if (q) this.items.push({ bit: it.bit, ...q, t: 0 }); } }
  }
  /** Only for tests and bots: the next one who stands there is this one. */
  only(kind: MissionKind | null) { this.solo = kind; }

  // ---------------------------------------------------------------- places
  private free(run: Run, x: number, y: number, r = 8) { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx < 12 || ty < 12 || tx >= MAP_W - 12 || ty >= MAP_H - 12) return false; const t = run.map.tiles[idx(tx, ty)]; return t !== T.Building && t !== T.Water && t !== T.Void && !run.col.circleBlocked(x, y, r); }
  private quiet(run: Run, x: number, y: number) { return !run.marks.near(x, y, 110) && !run.street.list.some((h) => near(h.x, h.y, x, y) < 90) && !run.street.claws.some((c) => near(c.x, c.y, x, y) < 60) && !run.objectives.some((o) => near(o.x, o.y, x, y) < 110) && !(this.cur && near(this.cur.x, this.cur.y, x, y) < 60); }
  private lay(run: Run, f: FlowField, district: number) {
    const any = !!run.map.plan && !run.map.district.includes(district); // tonight that district is missing: then anywhere
    for (let k = 0; k < 900; k++) { const tx = 14 + this.rng.int(MAP_W - 28), ty = 14 + this.rng.int(MAP_H - 28), x = tx * TILE + 8, y = ty * TILE + 8; if ((!any && run.map.district[idx(tx, ty)] !== district) || near(x, y, run.px, run.py) < 320 || f.at(x, y) === 65535 || !this.free(run, x, y, 12) || !this.quiet(run, x, y)) continue; return { x, y }; }
    return null;
  }
  /** Open ground of this size all around. */
  private open(run: Run, x: number, y: number, r: number) { if (!this.free(run, x, y)) return false; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; for (const k of r > 30 ? [0.5, 1] : [1]) if (!this.free(run, x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.8 * k, 6)) return false; } return true; }
  private spot(run: Run, min: number, max: number, r: number) { for (let k = 0; k < 40; k++) { const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(min, max), x = run.px + Math.cos(a) * d, y = run.py + Math.sin(a) * d * 0.8; if (this.open(run, x, y, r) && run.flow.at(x, y) < 26 && this.quiet(run, x, y)) return { x: Math.round(x), y: Math.round(y) }; } return null; }
  /** The foot of a house front with room before it, so many steps away from the player. */
  private door(run: Run, min: number, max: number, wide = 1) {
    let best: { x: number; y: number } | null = null, n = 0; const R = Math.min(44, max + 2), cx = Math.floor(run.px / TILE), cy = Math.floor(run.py / TILE), m = run.map.tiles;
    for (let ty = Math.max(12, cy - R); ty < Math.min(MAP_H - 12, cy + R); ty++) for (let tx = Math.max(12, cx - R); tx < Math.min(MAP_W - 12, cx + R); tx++) {
      if (m[idx(tx, ty)] === T.Building || m[idx(tx, ty - 1)] !== T.Building) continue; const x = tx * TILE + 8, y = ty * TILE + 10, d = run.flow.at(x, y); if (d < min || d > max) continue;
      let ok = true; for (let i = -wide; i <= wide && ok; i++) ok = m[idx(tx + i, ty - 1)] === T.Building && m[idx(tx + i, ty - 3)] === T.Building && this.free(run, x + i * TILE, y + 6, 6) && this.free(run, x + i * TILE, y + 22, 6); if (!ok || !this.quiet(run, x, y)) continue;
      n++; if (this.rng.int(n) === 0) best = { x, y: ty * TILE + 1 }; // every door is as likely as the next one
    }
    return best;
  }
  /** Seconds until the next Tollkeeper walks in. */
  room(run: Run) { const to = BOSS_EVERY - 1 - (run.wave % BOSS_EVERY); return to * WAVE - run.waveT; }
  private calm(run: Run) { return !run.arena && !run.boss && run.bossIntro <= 0 && !run.exfil && !run.rivals.foe && run.street.blackout <= 0; }

  // ---------------------------------------------------------------- somebody stands there
  private offer(run: Run): boolean {
    if (!this.bag.length) this.bag = this.rng.shuffle(MISSION_KINDS.slice()); const kind = this.solo ?? this.bag[this.bag.length - 1]; if (this.room(run) < NEED[kind] + 22) { if (!this.solo) this.rng.shuffle(this.bag); return false; }
    const at = kind === "shutter" ? this.door(run, 7, 16, 2) : this.spot(run, 110, 210, kind === "net" || kind === "wire" ? 62 : kind === "liar" ? 48 : 20); if (!at) { if (!this.solo) this.rng.shuffle(this.bag); return false; }
    let to = { x: at.x, y: at.y }; if (kind === "parcel" || kind === "walk") { const d = kind === "walk" ? this.door(run, 18, 34) : this.door(run, 22, 42); if (!d) return false; to = d; }
    if (!this.solo) this.bag.pop();
    this.cur = { kind, id: this.id++, x: at.x, y: kind === "shutter" ? at.y + 9 : at.y, face: run.px < at.x ? -1 : 1, n: this.rng.int(3), state: "offer", t: 0, left: 30, full: 30, tx: to.x, ty: to.y, walk: null, legs: 1, sx: at.x, sy: at.y, hearts: 3, hp: 100, count: 0, tries: 0, show: 0, order: [], plates: [], guilty: this.rng.chance(0.5) ? 1 : 2, ticking: kind === "parcel" && this.rng.chance(0.25), armed: 0, fall: 0, foes: new Set(), next: 0, say: null };
    if (kind === "shutter") this.cur.x += 34;
    this.say(MISSION[kind].ask, "giver"); run.onEvent("job", kind, "offer"); run.sound?.play("hint"); return true;
  }
  private say(text: string, at: NonNullable<Mission["say"]>["at"]) { if (this.cur) this.cur.say = { text, t: 0, at }; }

  // ---------------------------------------------------------------- the key
  /** What the key would do here right now, or null. Walking on is always allowed. */
  can(run: Run): { act: Act; use: string } | null {
    const m = this.cur; if (!m || run.phase !== "play" || run.bossIntro > 0) return null; const d = near(run.px, run.py, m.x, m.y);
    if (m.state === "offer") return d < 42 ? { act: 0, use: MISSION[m.kind].use } : null; if (m.state !== "on") return null;
    if (m.kind === "liar") { if (m.t < 3.2) return null; /* let them speak first */ const l = near(run.px, run.py, m.x - 46, m.y + 6), r = near(run.px, run.py, m.x + 46, m.y + 6); return Math.min(l, r) > 28 ? null : l < r ? { act: 1, use: "It was this one" } : { act: 2, use: "It was this one" }; }
    if (m.kind === "parcel" && m.armed > 0) return { act: 3, use: TICKING.use };
    if (m.kind === "net" && m.fall <= 0 && m.armed <= 0 && near(run.px, run.py, m.tx, m.ty) < 170) return { act: 4, use: "Let the net go" };
    return null;
  }
  /** The key was pressed: true when it was for this. */
  press(run: Run): boolean { const c = this.can(run); if (!c) return false; run.log.events.push([run.tick, 26, c.act]); this.act(run, c.act); return true; }
  /** The same from the log of a replay. */
  replay(run: Run, act: number) { const c = this.can(run); if (c && c.act === act) { run.log.events.push([run.tick, 26, act]); this.act(run, c.act); } }
  private act(run: Run, a: Act) {
    const m = this.cur!; if (a === 0) { this.accept(run, m); return; }
    if (a === 1 || a === 2) { const c = CASES[m.n]; if (a === m.guilty) { this.say(FLEES, a === 1 ? "left" : "right"); this.end(run, true); } else { this.say(c.liar.split(".")[0] + ".", m.guilty === 1 ? "left" : "right"); this.ambush(run, m.x, m.y, 5); this.end(run, false); } return; }
    if (a === 3) { // into the thick of them, or simply away
      const e = run.enemies.filter((q) => !q.dead && !q.def.structure && near(q.x, q.y, run.px, run.py) < 200).sort((p, q) => near(p.x, p.y, run.px, run.py) - near(q.x, q.y, run.px, run.py))[2] ?? null; m.tx = e ? e.x : run.px + (run.face || 1) * 130; m.ty = e ? e.y : run.py; m.armed = 0; m.fall = 0.5; m.show = 1; m.sx = run.px; m.sy = run.py; run.sound?.play("throw"); return;
    }
    m.fall = 0.42; run.sound?.play("whoosh");
  }
  private accept(run: Run, m: Mission) {
    m.state = "on"; m.t = 0; this.hp = run.hp; this.say(MISSION[m.kind].yes, "giver"); run.sound?.play("found"); run.onEvent("job", m.kind, "on"); const time = (s: number) => { m.left = m.full = s; };
    if (m.kind === "parcel") { time(this.clock(run, m)); if (m.ticking) m.next = m.full * 0.55; }
    if (m.kind === "walk") { time(70); m.walk = this.body(m.x, m.y); m.walk.hurt = 1.5; m.next = 4; }
    if (m.kind === "thief") { time(32); const a = Math.atan2(m.y - run.py, m.x - run.px); m.walk = this.body(m.x, m.y); m.next = 2.4; for (const d of [130, 100, 70, 45]) { const x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d * 0.8; if (this.free(run, x, y, 6) && run.flow.at(x, y) < 24) { m.walk.x = x; m.walk.y = y; break; } } /* he has a head start */ }
    if (m.kind === "shutter") { time(30); m.next = 0.6; }
    if (m.kind === "liar") { time(40); m.next = 2.4; }
    if (m.kind === "wire") { time(48); m.order = this.rng.shuffle([0, 1, 2, 3]); m.plates = PLATE_AT.map(([x, y]) => ({ x: m.x + x, y: m.y + y, lit: 0, on: false })); m.show = -1.2; }
    if (m.kind === "net") { time(50); m.tx = m.x + (m.face > 0 ? 66 : -66); m.ty = m.y + 10; if (!this.open(run, m.tx, m.ty, 40)) { m.tx = m.x; m.ty = m.y + 34; } m.hp = 6 + Math.min(4, Math.floor(run.wave / 3)); m.next = 1; }
    if (m.kind === "bet") { time(25); m.next = 2; }
  }
  /** How long a way across the street may take: a good half more than it takes without anybody in it. */
  private clock(run: Run, m: Mission) { return Math.round(Math.min(40, Math.max(16, (Math.min(60, run.flow.at(m.tx, m.ty + 10)) * TILE * 1.75) / run.stats.speed + 8))); }
  /** The first door is never the right one. */
  private onward(run: Run, m: Mission, min: number, max: number) { if (m.legs <= 0) return false; m.legs = 0; const d = this.door(run, min, max); if (!d) return false; m.tx = d.x; m.ty = d.y; run.sound?.play("hint"); return true; }
  private body(x: number, y: number): NonNullable<Mission["walk"]> { return { x, y, vx: 0, vy: 0, face: 1, moving: false, hurt: 0, trip: 0, down: false }; }
  private kindOf(run: Run): EnemyKind { const l = run.waveDef.pool.filter(([k]) => { const d = ENEMIES[k]; return !d.structure && !d.boss && !d.flying; }); return l.length ? this.rng.weighted(l) : "rat"; }
  private ambush(run: Run, x: number, y: number, n: number) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + this.rng.range(0, 1), u = x + Math.cos(a) * 90, v = y + Math.sin(a) * 66; if (!run.col.circleBlocked(u, v, 8)) { run.addEnemy(this.kindOf(run), u, v); run.burst(u, v - 8, "#5a4a7a", 8, 60, "smoke"); } } }
  /** A few more of them, and these know where they want to go. */
  private send(run: Run, m: Mission, n: number) { for (let i = 0; i < n && m.foes.size < 14; i++) { const p = run.spawnPoint(0); m.foes.add(run.addEnemy(this.kindOf(run), p.x, p.y)); } }

  // ---------------------------------------------------------------- every tick
  step(run: Run, dt: number) {
    if (!this.on) return;
    for (const q of this.items) { q.t += dt; if (near(q.x, q.y, run.px, run.py) < 24) { this.found |= 1 << q.bit; const it = NIGHT_ITEMS.find((n) => n.bit === q.bit)!; this.items = this.items.filter((o) => o !== q); run.burst(q.x, q.y - 10, "#ffe9a0", 18, 90); run.sound?.play("star"); run.onEvent("questitem", it.name, it); break; } }
    const m = this.cur; if (m) this.play(run, m, dt); this.hp = run.hp;
    if (!this.cur && run.time >= this.nextT) { this.nextT = run.time + 2; if (this.calm(run) && run.wave >= 1 && this.room(run) > 50 && run.waveT > 4) this.offer(run); }
  }
  private play(run: Run, m: Mission, dt: number) {
    m.t += dt; if (m.say) { m.say.t += dt; if (m.say.t > (m.state === "offer" ? 7 : 4.4)) m.say = null; }
    if (m.state === "offer") {
      if (!m.say && m.t % 9 < dt && near(run.px, run.py, m.x, m.y) < 150) this.say(MISSION[m.kind].ask, "giver");
      if (!this.calm(run) || this.room(run) < NEED[m.kind] || m.t > m.left && near(run.px, run.py, m.x, m.y) > 90 || m.t > m.left + 12 || near(run.px, run.py, m.x, m.y) > 620) { this.cur = null; this.nextT = run.time + 26 + this.rng.range(0, 12); } return;
    }
    if (m.state !== "on") { if (m.walk) this.walker(run, m, dt, true); if (m.t > 4.6) { this.cur = null; this.nextT = run.time + 34 + this.rng.range(0, 16); } return; }
    if (run.arena || run.bossIntro > 0 || run.boss) { m.state = "off"; m.t = 0; this.say(MISSION[m.kind].off, m.kind === "walk" ? "walk" : "giver"); run.onEvent("job", m.kind, "off"); return; }
    if (run.rivals.foe) return; // two of them want to fight it out: everybody else holds their breath
    m.left -= dt; if (m.kind !== "parcel") m.next -= dt; /* there it is the moment when the parcel begins to tick */ const hit = run.hp < this.hp - 0.5, late = m.left <= 0;
    switch (m.kind) {
      case "parcel": {
        if (m.fall > 0) { if ((m.fall -= dt) <= 0) this.bang(run, m, true); return; }
        if (m.armed > 0) { if ((m.armed -= dt) <= 0) { m.tx = run.px; m.ty = run.py; this.bang(run, m, false); } return; }
        if (m.ticking && m.left < m.next) { m.armed = 9; this.say(TICKING.say, "me"); run.onEvent("job", m.kind, "ticks"); run.sound?.play("tick"); return; }
        if (near(run.px, run.py, m.tx, m.ty + 10) < 22) { if (!m.ticking && this.onward(run, m, 20, 42)) { m.left = m.full = this.clock(run, m); this.say(DOORS.parcel, "me"); } else this.end(run, true); } else if (late) this.end(run, false); return;
      }
      case "walk": this.walker(run, m, dt, false); if (m.state !== "on") return; if (m.next <= 0 && m.count < 3) { m.count++; m.next = 11; this.send(run, m, 2 + Math.min(3, Math.floor(run.wave / 4))); } if (near(m.walk!.x, m.walk!.y, m.tx, m.ty + 10) < 26) { if (this.onward(run, m, 18, 36)) this.say(DOORS.walk, "walk"); else this.end(run, true); } else if (late) this.end(run, false); this.steer(run, m, m.walk!.x, m.walk!.y, dt); return;
      case "thief": { this.thief(run, m, dt); const w = m.walk!, d = near(w.x, w.y, run.px, run.py); if (d < 17) { w.down = true; m.tx = w.x; m.ty = w.y; this.say(FLEES, "walk"); run.burst(w.x, w.y - 12, "#ffd25c", 16, 100); this.end(run, true); } else if (late || d > 560) this.end(run, false); return; }
      case "shutter": {
        if (m.next <= 0 && m.left > 5) { m.next = 6.5; this.send(run, m, 3 + Math.min(4, Math.floor(run.wave / 3))); } const x = m.x - 34, y = m.y - 2; this.steer(run, m, x, y + 6, dt); let n = 0; run.eachEnemyNear(x, y, 34, (e) => { if (!e.def.structure && Math.abs(e.x - x) < 30 && Math.abs(e.y - y) < 24) n++; });
        if (n) { const was = m.hp; m.hp -= Math.min(4, n) * 3.1 * dt; m.hearts = 0.3; if (Math.floor(was / 6) !== Math.floor(m.hp / 6)) { run.burst(x + this.rng.range(-18, 18), y - 8, "#c8d0e0", 4, 60, "shard"); run.sound?.play("clink"); } } m.hearts = Math.max(0, m.hearts - dt);
        if (m.hp <= 0) this.end(run, false); else if (late) { run.shake = Math.max(run.shake, 0.3); this.end(run, true); } return;
      }
      case "liar": if (m.next <= 0) { const c = CASES[m.n]; m.count++; m.next = 5; const g = m.count % 2 ? m.guilty : 3 - m.guilty; this.say(g === m.guilty ? c.liar : c.other, g === 1 ? "left" : "right"); } if (late) this.end(run, false); return;
      case "wire": this.wires(run, m, dt); if (m.state === "on" && late) this.end(run, false); return;
      case "net": {
        m.armed = Math.max(0, m.armed - dt); if (m.next <= 0) { m.next = 7; if (run.enemies.length < 30) this.send(run, m, 4); } m.count = 0; run.eachEnemyNear(m.tx, m.ty, NET_R + 10, (e) => { if (!e.def.structure && !e.def.boss && this.inRing(m, e.x, e.y)) m.count++; });
        if (m.fall > 0 && (m.fall -= dt) <= 0) this.drop(run, m); else if (late && m.state === "on") this.end(run, false); return;
      }
      case "bet": if (m.next <= 0) { m.next = 6; this.send(run, m, 3); } if (hit) this.end(run, false); else if (late) this.end(run, true); return;
    }
  }
  inRing(m: Mission, x: number, y: number) { return Math.hypot(x - m.tx, (y - m.ty) / 0.66) < NET_R; }

  /** Those who were sent go for what they were sent for, not for the player. */
  private steer(run: Run, m: Mission, x: number, y: number, dt: number) {
    for (const e of m.foes) { if (e.dead) { m.foes.delete(e); continue; } if (e.stun > 0 || e.freeze > 0 || e.spawn > 0 || run.flow.at(e.x, e.y) > 22) continue; const d = near(e.x, e.y, x, y); if (d < 12 || d > 260) continue; const v = e.def.speed * (d < 26 ? 0.9 : 1.25) * dt, px = run.px - e.x, py = run.py - e.y, l = Math.hypot(px, py) || 1, k = d < 200 ? 0.8 : 0; run.col.move(e, ((x - e.x) / d) * v - (px / l) * v * k, ((y - e.y) / d) * v - (py / l) * v * k, e.r * 0.6); }
  }
  /** Pea walks next to one, a little slower, and stands still when left behind. */
  private walker(run: Run, m: Mission, dt: number, over: boolean) {
    const w = m.walk!; w.hurt = Math.max(0, w.hurt - dt); if (m.kind !== "walk" || over) { w.moving = false; return; }
    const d = near(w.x, w.y, run.px, run.py), goal = near(w.x, w.y, m.tx, m.ty + 10), ox = w.x, oy = w.y; let vx = 0, vy = 0;
    if (goal < 60) { vx = (m.tx - w.x) / goal; vy = (m.ty + 10 - w.y) / goal; } else if (d > 26 && d < 260) { const f = run.col.clearLine(w.x, w.y, run.px, run.py) ? null : run.flow.dir(w.x, w.y); vx = f ? f.x : (run.px - w.x) / d; vy = f ? f.y : (run.py - w.y) / d; }
    const v = d > 34 ? run.stats.speed * 0.9 : 60; if (vx || vy) run.col.move(w, vx * v * dt, vy * v * dt, 5); w.moving = near(ox, oy, w.x, w.y) > 0.2 * dt * v; if (Math.abs(w.x - ox) > 0.05) w.face = w.x > ox ? 1 : -1; w.vx = vx; w.vy = vy;
    if (d > 200 && !m.say) this.say("Not so fast. I have got short legs.", "walk");
    if (w.hurt <= 0) { /* right next to one the crowd does not see him; only those who came for him do */ const held = d < 46; let e: Enemy | null = null; run.eachEnemyNear(w.x, w.y, 22, (q) => { if (!e && (!held || m.foes.has(q)) && !q.def.structure && q.spawn <= 0 && q.stun <= 0 && near(q.x, q.y, w.x, w.y) < q.r + 7) e = q; }); if (e) { w.hurt = 3.4; m.hearts--; run.eachEnemyNear(w.x, w.y, 34, (q) => { if (!q.def.boss && !q.def.structure) q.stun = Math.max(q.stun, 0.9); }); /* he shouts, and they flinch */ run.burst(w.x, w.y - 16, "#ff6a7a", 10, 80); run.sound?.play("hurt"); if (m.hearts <= 0) this.end(run, false); else this.say(m.hearts === 2 ? "OW. That one started it." : "I would like to be at home NOW.", "walk"); } }
  }
  /** The one with the case runs to wherever the player is not, and stumbles. */
  private thief(run: Run, m: Mission, dt: number) {
    const w = m.walk!; if (w.trip > 0) { w.trip -= dt; w.moving = false; return; }
    if (m.next <= 0) { m.next = 3 + this.rng.range(0, 1.4); w.trip = 0.6; run.burst(w.x, w.y - 2, "#c8b8a0", 6, 50, "smoke"); if (this.rng.chance(0.4)) this.say(this.rng.pick(["My shoe!", "Whose bin is THIS?", "I am NOT stumbling. I am dancing.", "It smells so GOOD."]), "walk"); return; }
    const tx = Math.floor(w.x / TILE), ty = Math.floor(w.y / TILE), l = Math.hypot(w.vx, w.vy) || 1; let best = -1e9, bx = 0, by = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const x = (tx + i + 0.5) * TILE, y = (ty + j + 0.5) * TILE, f = run.flow.at(x, y); if (f > 60000 || run.col.circleBlocked(x, y, 6) || i && j && (run.col.circleBlocked((tx + i + 0.5) * TILE, w.y, 5) || run.col.circleBlocked(w.x, (ty + j + 0.5) * TILE, 5))) continue; const s = f * 1.6 + ((i * w.vx + j * w.vy) / l / Math.hypot(i, j)) * 1.4 + near(x, y, run.px, run.py) * 0.02; if (s > best) { best = s; bx = x - w.x; by = y - w.y; } }
    const d = Math.hypot(bx, by) || 1, k = Math.min(1, dt * 9); w.vx += (bx / d - w.vx) * k; w.vy += (by / d - w.vy) * k; const v = run.stats.speed * (m.left > 14 ? 1.04 : 0.9), ox = w.x, oy = w.y; run.col.move(w, w.vx * v * dt, w.vy * v * dt, 5); w.moving = true; if (Math.abs(w.vx) > 0.2) w.face = w.vx > 0 ? 1 : -1;
    if (near(ox, oy, w.x, w.y) < v * dt * 0.25) { const q = w.vx; w.vx = -w.vy; w.vy = q; }
  }
  /** Four plates: the box shows the order, then it is the player's turn. A wrong one bites, and it is shown again. */
  private wires(run: Run, m: Mission, dt: number) {
    for (const p of m.plates) p.lit = Math.max(0, p.lit - dt * 1.7);
    if (m.show < 4) { const a = Math.floor(m.show); m.show += dt * 1.55; const b = Math.floor(m.show); if (b !== a && b >= 0 && b < 4) { m.plates[m.order[b]].lit = 1; run.sound?.play("click"); } if (m.show >= 4) { m.count = 0; for (const p of m.plates) p.on = near(run.px, run.py, p.x, p.y) < 15; } return; }
    m.plates.forEach((p, i) => {
      const here = near(run.px, run.py, p.x, p.y) < (m.order[m.count] === i ? 16 : 10); /* a wrong one only bites whoever really stands on it */ if (here && !p.on && m.state === "on" && m.show >= 4) {
        if (m.order[m.count] === i) { m.count++; p.lit = 1.6; run.sound?.play("tick"); run.burst(p.x, p.y, "#5af0ff", 8, 60); if (m.count >= 4) { run.shake = Math.max(run.shake, 0.4); run.sound?.play("zap"); run.eachEnemyNear(m.x, m.y, 170, (e) => { if (!e.def.boss) { run.dealDamage(e, this.power(run, 9), "volt", { stun: 2, quiet: true }); run.burst(e.x, e.y - 10, "#5af0ff", 5, 70); } }); this.end(run, true); } }
        else if (m.count === 0 || m.order[m.count - 1] !== i) { m.tries++; m.show = -0.9; run.sound?.play("zap"); run.burst(p.x, p.y, "#ffe27a", 14, 110); run.hurtPlayer(5, p); run.shake = Math.max(run.shake, 0.25); if (m.tries >= 3) this.end(run, false); else this.say(m.tries === 1 ? "Not that one. That is the one I meant." : "Once more. The box is getting angry.", "giver"); }
      } p.on = here;
    });
  }
  private power(run: Run, k: number) { return (k * run.waveScale()) / Math.max(0.5, run.stats.damage); }
  private drop(run: Run, m: Mission) {
    const l: Enemy[] = []; run.eachEnemyNear(m.tx, m.ty, NET_R + 10, (e) => { if (!e.def.structure && !e.def.boss && this.inRing(m, e.x, e.y)) l.push(e); }); run.shake = Math.max(run.shake, 0.3); run.sound?.play("slam");
    for (const e of l) { run.dealDamage(e, this.power(run, 14), null, { stun: 3.2 }); } if (this.inRing(m, run.px, run.py)) { run.root = Math.max(run.root, 0.9); run.onEvent("toast", "THAT INCLUDES YOU"); }
    m.count = l.length; m.armed = 1.2; if (l.length >= m.hp) this.end(run, true); else if (++m.tries >= 3) this.end(run, false); else this.say(l.length === 0 ? "Nobody. It was a very good throw." : l.length === 1 ? "One. That is not a net, that is a blanket." : `${l.length}. I need ${m.hp}. Once more.`, "giver");
  }
  private bang(run: Run, m: Mission, thrown: boolean) {
    run.shake = Math.max(run.shake, 0.6); run.sound?.play("boom"); run.burst(m.tx, m.ty - 6, "#ffb45a", 30, 190); run.burst(m.tx, m.ty - 6, "#5a5068", 18, 90, "smoke"); m.show = 2; run.eachEnemyNear(m.tx, m.ty, BOOM_R, (e) => run.dealDamage(e, this.power(run, 20), "fire", { stun: 0.6 }));
    if (!thrown) run.hurtPlayer(run.stats.maxHp * 0.12, { x: m.tx, y: m.ty - 4 }, true); this.end(run, thrown);
  }

  private end(run: Run, won: boolean) {
    const m = this.cur!; if (m.state !== "on") return; m.state = won ? "won" : "lost"; m.t = 0; m.foes.clear(); const tick = m.kind === "parcel" && m.ticking && m.show > 0;
    const at = m.kind === "walk" ? "walk" : m.kind === "parcel" ? "me" : "giver", line = tick ? (won ? TICKING.won : TICKING.lost) : won ? MISSION[m.kind].won : MISSION[m.kind].lost; if (m.say && m.say.t < 0.1 && (m.kind === "liar" || m.kind === "thief")) { const w = m; run.later(2, () => { if (this.cur === w) this.say(line, "giver"); }); } else this.say(line, at);
    run.onEvent("job", m.kind, won ? "won" : "lost"); run.sound?.play(won ? "level" : "thunk"); if (!won) { this.lost++; return; }
    this.won[m.kind] = (this.won[m.kind] ?? 0) + 1; const x = m.kind === "thief" ? m.walk!.x : run.px, y = m.kind === "thief" ? m.walk!.y : run.py, caps = 14 + this.rng.int(7) + Math.min(20, run.wave) + (m.kind === "bet" ? 10 : 0); run.score += 500 * run.heat;
    for (let i = 0; i < 6; i++) run.drop("caps", x + (i - 2.5) * 7, y - 6, Math.ceil(caps / 6)); if (m.kind === "parcel" && !tick || m.kind === "thief" || m.kind === "liar") run.drop("heal", x, y + 8, 25); if (m.kind === "walk") run.drop("key", x + 14, y + 6, 0); if (m.kind === "wire") run.drop("magnet", x, y + 8, 0); if (m.kind === "shutter") run.drop("chest", m.x - 34, m.y + 14, 0);
  }
}
