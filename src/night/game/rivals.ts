// Rivals: from wave 7 on, every few waves one of the other Strays steps into the street and asks for a duel. They fight
// on the boss engine (game/bosses), each with moves of their own, and awaken at half health. Beaten, a rival sits down
// next to the bag they carried, and there is a choice to walk to: shake hands, and they turn up at the next boss to help;
// or take the bag, and they come back angrier. Own random stream for who, when and where. Words: data/rivals.
import { Rng } from "../core/rng";
import { MAP_H, MAP_W, TILE } from "../world/map";
import { BOSS_CYCLE, CLASS_IDS, ENEMIES, type ClassId } from "../data/content";
import { cage, chase, charge, circle, cross, fan, lane, leap, markCharge, rain, runBoss, shoot, spiral, wave, type BossDef } from "./bosses";
import type { Enemy } from "./types";
import type { Run } from "./run";

export const RIVAL_FIRST = 6, RIVAL_EVERY = 5, VERSUS_SECONDS = 2.4, RIVAL_HOLD = 0.8;
const PATIENCE = 90, SITS = 26, REACH = 26, HELPS = 4;
export const RIVAL_COLOR: Record<ClassId, string> = { cat: "#ffd25c", bear: "#ff5a5a", bunny: "#9ae8ff", devil: "#ff6a2a", frog: "#8cf05a", robot: "#5ad8ff", alien: "#5af0ff", dog: "#ffb04a", human: "#c39bff", dragon: "#5ad8a0", zombie: "#8cf05a", bull: "#ff4a3a" };

// Hits are a share of the player's health, about two thirds of what a boss deals.
const MOVES: Record<ClassId, BossDef["moves"]> = {
  cat: [
    { name: "Two Pistols", at: "far", windup: 0.55, go: (c) => { fan(c, "bullet", 3, 0.4, 215, 0.07, { r: 4 }); c.run.later(0.3, () => { if (!c.e.dead) fan(c, "bullet", 4, 0.6, 215, 0.07, { r: 4 }); }); return 0.7; } },
    { name: "Pounce", at: "mid", windup: 0.55, tele: markCharge(200, 26), go: (c) => { charge(c, 0.14, 200, 470); return 0.4; } },
    { name: "Nine Shots", at: "any", windup: 0.7, p2: true, go: (c) => { for (let i = 0; i < 9; i++) c.run.later(i * 0.08, () => { if (!c.e.dead) shoot(c, "bullet", c.ang + (i / 8 - 0.5) * 1.5, 230, 0.07, { r: 4 }); }); return 1; } },
  ],
  bear: [
    { name: "Draw", at: "mid", windup: 0.7, tele: markCharge(240, 24), go: (c) => { charge(c, 0.16, 240, 620); return 0.6; } },
    { name: "Three Cuts", at: "near", windup: 0.5, go: (c) => { for (let i = 0; i < 3; i++) lane(c, c.ang + (i - 1) * 0.6, 150, 22, 0.5 + i * 0.16, 0.12, c.col); return 0.8; } },
    { name: "Falling Petals", at: "any", windup: 0.7, p2: true, go: (c) => { for (let i = 0; i < 6; i++) lane(c, (i / 6) * Math.PI * 2 + 0.26, 190, 20, 0.7 + (i % 2) * 0.35, 0.13, i % 2 ? "#ffffff" : c.col); return 1.1; } },
  ],
  bunny: [
    { name: "Protection Money", at: "far", windup: 0.6, go: (c) => { spiral(c, "coin", 3, 1.2, 0.14, 110, 0.06, 0.4); return 1; } },
    { name: "The Family", at: "near", windup: 0.55, go: (c) => { cage(c, 64, 8, 20, 1, 0.12, c.col); return 0.8; } },
    { name: "An Offer", at: "any", windup: 0.7, p2: true, go: (c) => { circle(c, "snow", 16, 105, 0.07, 0.9); chase(c, 3, 0.4, 24, 0.7, 0.12, c.col); return 1.1; } },
  ],
  devil: [
    { name: "Ash Cross", at: "mid", windup: 0.6, go: (c) => { cross(c, c.e.x, c.e.y, 4, 5, 32, 20, 0.11, c.col, c.run.rng.range(0, 1.5)); return 0.9; } },
    { name: "Smoke Ring", at: "near", windup: 0.5, go: (c) => { wave(c, 0.11, c.col, 130); return 0.6; } },
    { name: "Hell of a Night", at: "any", windup: 0.7, p2: true, go: (c) => { rain(c, 9, 100, 22, 0.12, c.col); c.run.later(0.5, () => { if (!c.e.dead) circle(c, "spit", 14, 100, 0.07, 0.9, { r: 5 }); }); return 1.1; } },
  ],
  frog: [
    { name: "Bass", at: "near", windup: 0.5, go: (c) => { wave(c, 0.1, c.col, 120, 150); c.run.later(0.55, () => { if (!c.e.dead) wave(c, 0.1, "#ffffff", 150, 190); }); return 1; } },
    { name: "Stage Dive", at: "far", windup: 0.5, go: (c) => { leap(c, 0.15); return 0.5; } },
    { name: "Encore", at: "any", windup: 0.6, p2: true, go: (c) => { for (let i = 0; i < 3; i++) c.run.later(i * 0.45, () => { if (!c.e.dead) circle(c, "spit", 14, 115, 0.07, 1, { r: 5 }); }); return 1.4; } },
  ],
  robot: [
    { name: "Seeds", at: "far", windup: 0.6, go: (c) => { spiral(c, "bullet", 2, 1.3, 0.09, 130, 0.06, 0.32, { r: 4 }); return 1.2; } },
    { name: "Pie", at: "mid", windup: 0.55, go: (c) => { chase(c, 3, 0.35, 26, 0.65, 0.12, c.col); return 0.8; } },
    { name: "Punchline", at: "any", windup: 0.7, p2: true, go: (c) => { spiral(c, "bullet", 4, 1.2, 0.12, 120, 0.06, 0.25, { r: 4 }); spiral(c, "bullet", 4, 1.2, 0.12, 120, 0.06, -0.25, { r: 4 }); return 1.4; } },
  ],
  dog: [
    { name: "Fetch", at: "far", windup: 0.55, tele: markCharge(260, 28), go: (c) => { charge(c, 0.14, 260, 460); return 0.4; } },
    { name: "Dig", at: "near", windup: 0.5, go: (c) => { rain(c, 6, 60, 20, 0.11, c.col); return 0.8; } },
    { name: "Zoomies", at: "any", windup: 0.5, p2: true, go: (c) => { leap(c, 0.14, 3); return 0.6; } },
  ],
  human: [
    { name: "Knives", at: "far", windup: 0.5, go: (c) => { fan(c, "dart", 5, 0.9, 200, 0.07); return 0.6; } },
    { name: "Behind You", at: "mid", windup: 0.45, go: (c) => { const r = c.run, x = r.px - r.face * 46, y = r.py; if (!r.col.circleBlocked(x, y, 10)) { r.burst(c.e.x, c.e.y - 12, "#3a2a5a", 14, 80, "smoke"); c.e.x = x; c.e.y = y; r.burst(x, y - 12, c.col, 12, 90, "spark"); } lane(c, Math.atan2(r.py - c.e.y, r.px - c.e.x), 90, 26, 0.5, 0.14, c.col); return 0.8; } },
    { name: "All at Once", at: "any", windup: 0.7, p2: true, go: (c) => { const r = c.run; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; r.later(i * 0.09, () => { if (!c.e.dead) lane(c, a + Math.PI, 150, 14, 0.75, 0.11, c.col, { x: r.px + Math.cos(a) * 110, y: r.py + Math.sin(a) * 90 }); }); } return 1.4; } },
  ],
  dragon: [
    { name: "Breath", at: "mid", windup: 0.65, go: (c) => { for (let i = 0; i < 5; i++) lane(c, c.ang + (i / 4 - 0.5) * 0.9, 180, 20, 0.45 + i * 0.1, 0.12, c.col); return 0.9; } },
    { name: "Hoard", at: "far", windup: 0.55, go: (c) => { fan(c, "coin", 7, 1.2, 160, 0.06); return 0.6; } },
    { name: "Wingbeat", at: "any", windup: 0.6, p2: true, go: (c) => { leap(c, 0.15); c.run.later(1.6, () => { if (!c.e.dead) cross(c, c.e.x, c.e.y, 6, 4, 34, 20, 0.11, c.col); }); return 0.8; } },
  ],
  zombie: [
    { name: "Open Graves", at: "far", windup: 0.6, go: (c) => { rain(c, 7, 80, 22, 0.12, c.col); return 0.9; } },
    { name: "Lantern", at: "near", windup: 0.5, go: (c) => { circle(c, "spit", 12, 85, 0.07, 0.9, { r: 5 }); return 0.7; } },
    { name: "Double Shift", at: "any", windup: 0.7, p2: true, go: (c) => { chase(c, 5, 0.32, 24, 0.7, 0.12, c.col); circle(c, "spit", 12, 80, 0.07, 1, { r: 5 }); return 1.3; } },
  ],
  bull: [
    { name: "Straight", at: "mid", windup: 0.6, tele: markCharge(210, 34), go: (c) => { charge(c, 0.17, 210, 480); return 0.5; } },
    { name: "Haymaker", at: "near", windup: 0.6, go: (c) => { lane(c, c.ang, 90, 46, 0.35, 0.17, c.col); return 0.7; } },
    { name: "Seeing Red", at: "any", windup: 0.6, p2: true, go: (c) => { leap(c, 0.16, 2); return 0.6; } },
  ],
  alien: [
    { name: "Orbit", at: "near", windup: 0.55, go: (c) => { cage(c, 70, 9, 18, 0.95, 0.12, c.col); return 0.8; } },
    { name: "Slow Light", at: "far", windup: 0.6, go: (c) => { circle(c, "snow", 14, 80, 0.07, 0.9); c.run.later(0.4, () => { if (!c.e.dead) circle(c, "snow", 14, 130, 0.07, 0.9); }); return 0.9; } },
    { name: "Collapse", at: "any", windup: 0.7, p2: true, go: (c) => { cage(c, 96, 11, 20, 1, 0.12, c.col); c.run.later(0.55, () => { if (!c.e.dead) cage(c, 50, 7, 18, 0.9, 0.12, "#ffffff"); }); return 1.4; } },
  ],
};

export type Rival = { id: ClassId; e: Enemy; t: number; angry: boolean };
/** Beaten, sitting next to the bag. hand and take: how long the player has stood there. */
export type Seated = { id: ClassId; x: number; y: number; bx: number; by: number; t: number; hand: number; take: number; angry: boolean };
export type Friend = { id: ClassId; x: number; y: number; face: number; t: number; state: "run" | "hit" | "bye"; left: number; cd: number };

export class Rivals {
  private rng: Rng;
  foe: Rival | null = null;
  down: Seated | null = null;
  /** Shook hands: waits for the next boss. */
  owes: ClassId | null = null;
  friend: Friend | null = null;
  private grudge: ClassId | null = null;
  /** Robbed for how long already: since rules 4 the same one comes back twice at most, and then lets it go. */ private sore = 0;
  /** Beat the player some night ago (game/grudge): the first duel is his. */
  back: ClassId | null = null; remembered: ClassId | null = null;
  private next = RIVAL_FIRST; private wait = 0; private bossT = 0;
  readonly met: { id: ClassId; hand: boolean }[] = [];
  readonly fought: ClassId[] = [];
  constructor(run: Run) { this.rng = new Rng(((run.seed | 0) ^ 0x21a7b) >>> 0); }

  /** An odd night (game/law): a duel in every wave from the second on. */
  often() { this.every = 1; this.next = 1; }
  private every = RIVAL_EVERY;
  /** Nearly half of what a boss of this hour has, read off the curve of the boss cycle. */
  private health(wave: number) {
    const at = (i: number) => { const w = i * 5 + 4; return ENEMIES[BOSS_CYCLE[Math.min(BOSS_CYCLE.length - 1, Math.max(0, i))]].hp * (1 + w * 0.1) * 3 * (1.35 + w * 0.02); };
    const f = Math.max(0, (wave - 4) / 5), i = Math.floor(f);
    return 0.42 * at(i) * Math.pow(at(i + 1) / at(i), f - i);
  }
  step(run: Run, dt: number) {
    if (run.indoors) { if (this.foe) this.foe.t += dt; return; }
    this.help(run, dt);
    if (this.foe) {
      const f = this.foe; f.t += dt;
      if (run.boss || f.t > PATIENCE) this.leave(run, run.boss ? "" : "TOO SLOW. ANOTHER NIGHT.");
      return;
    }
    if (this.down) { this.sit(run, this.down, dt); return; }
    if (run.wave < this.next || run.law?.has("staff") || run.boss || run.exfil || run.waveT < 5 || (this.wait -= dt) > 0) return;
    for (let k = 0; k < 40; k++) {
      const a = this.rng.range(0, Math.PI * 2), x = run.px + Math.cos(a) * 125, y = run.py + Math.sin(a) * 80;
      if (x < 200 || y < 200 || x > MAP_W * TILE - 200 || y > MAP_H * TILE - 200 || run.col.circleBlocked(x, y, 14) || !run.col.clearLine(run.px, run.py - 4, x, y - 4)) continue;
      this.start(run, x, y); return;
    }
    this.wait = 1;
  }
  private start(run: Run, x: number, y: number) {
    const angry = !!this.grudge, again = !angry && !!this.back, rest = CLASS_IDS.filter((c) => c !== run.classId && c !== this.owes && !this.fought.includes(c));
    const id = this.grudge ?? this.back ?? this.rng.pick(rest.length ? rest : CLASS_IDS.filter((c) => c !== run.classId));
    if (id === this.back) { this.remembered = id; this.back = null; } this.grudge = null; this.next = run.wave + this.every; this.fought.push(id);
    // The street makes room.
    for (const o of run.enemies) if (!o.dead && !o.def.structure && !o.elite && Math.hypot(o.x - run.px, o.y - run.py) < 170) { o.dead = true; run.burst(o.x, o.y - 6, "#8a7a68", 5, 60, "smoke"); }
    const e = run.addEnemy("rival", x, y);
    e.max = e.hp = this.health(run.wave) * run.heat * (angry ? 1.25 : 1) * (run.law ? Math.min(1, 0.3 + run.wave * 0.12) : 1);
    e.boss = { phase: angry ? 1 : 0, pattern: 0, inv: VERSUS_SECONDS }; e.spawn = 0; e.state = 9; e.t = 0.5; e.tell = false; e.face = x < run.px ? 1 : -1;
    this.foe = { id, e, t: 0, angry };
    run.bossIntro = VERSUS_SECONDS;
    run.sound?.play("c:rival");
    run.onEvent("rival", id, again ? "again" : angry);
  }
  /** The top of the Tower: somebody with your face and your moves, as strong as a boss, who does not leave. */
  mirror(run: Run, x: number, y: number, hp: number) {
    const e = run.addEnemy("rival", x, y);
    e.max = e.hp = hp; e.boss = { phase: 0, pattern: 0, inv: VERSUS_SECONDS }; e.spawn = 0; e.state = 9; e.t = 0.5; e.face = x < run.px ? 1 : -1;
    this.foe = { id: run.classId, e, t: 0, angry: true };
    run.bossIntro = VERSUS_SECONDS; run.sound?.play("c:rival"); run.onEvent("mirror", run.classId);
  }
  /** Called for the rival instead of the usual enemy brain. */
  think(run: Run, e: Enemy, dt: number, dist: number, speed: number) {
    const f = this.foe; if (!f || f.e !== e) { e.dead = true; return; }
    const b = e.boss!;
    if (b.phase === 0 && e.hp < e.max * 0.5) { // awakens: a short breath, not a boss's long one
      b.phase = 1; b.inv = 1.3; b.z = 0; b.mk = 0; b.held = false; e.state = 9; e.t = 1.3; e.tell = false;
      run.ring(e.x, e.y, 120, 220, 0, null, RIVAL_COLOR[f.id], { width: 9, knock: 200, hostile: false });
      run.shake = 1; run.sound?.play("c:awake"); run.onEvent("rivalup", f.id);
      return;
    }
    runBoss(run, e, dt, dist, speed, { color: RIVAL_COLOR[f.id], phase2: "", moves: MOVES[f.id], voice: ["whoosh", "blade"] });
  }
  private leave(run: Run, text: string) {
    const f = this.foe; if (!f) return;
    f.e.dead = true; this.foe = null; run.burst(f.e.x, f.e.y - 14, "#3a3450", 18, 90, "smoke");
    if (text) run.onEvent("toast", text);
  }
  /** Health gone: nobody dies here. */
  yield(run: Run, e: Enemy) {
    const f = this.foe; e.dead = true; if (!f || f.e !== e) return;
    this.foe = null; run.law?.duel();
    if (run.tower) { run.shake = 1; run.hitStop = 0.35; run.ring(e.x, e.y, 260, 320, 0, null, RIVAL_COLOR[f.id], { width: 9 }); run.burst(e.x, e.y - 14, RIVAL_COLOR[f.id], 30, 170, "spark"); return; } // the Tower takes it from here
    let bx = e.x + 84, by = e.y; // the bag lands a few steps away, on the side with more room
    for (const [dx, dy] of [[84, 0], [-84, 0], [0, 70], [0, -70], [60, 50], [-60, 50], [60, -50], [-60, -50]]) if (!run.col.circleBlocked(e.x + dx, e.y + dy, 10) && run.col.clearLine(e.x, e.y - 4, e.x + dx, e.y + dy - 4)) { bx = e.x + dx; by = e.y + dy; break; }
    this.down = { id: f.id, x: e.x, y: e.y, bx, by, t: 0, hand: 0, take: 0, angry: f.angry };
    run.shots = run.shots.filter((s) => !s.hostile); run.telegraphs = run.telegraphs.filter((t) => t.src !== "rival");
    run.score += 3000 * run.heat; run.shake = 1; run.hitStop = 0.35;
    run.ring(e.x, e.y, 190, 320, 0, null, RIVAL_COLOR[f.id], { width: 9, knock: 280, stun: 1.2 });
    run.burst(e.x, e.y - 14, RIVAL_COLOR[f.id], 26, 160, "spark");
    const xp = run.needed() * 0.5; for (let i = 0; i < 12; i++) run.drop("xp", e.x + this.rng.range(-30, 30), e.y + this.rng.range(-20, 20), Math.max(1, Math.round(xp / 12)));
    run.sound?.play("chest");
    run.onEvent("rivaldown", f.id);
  }
  private sit(run: Run, d: Seated, dt: number) {
    d.t += dt;
    if (d.t < 1.2) return; // time to read what is on offer
    const near = (x: number, y: number) => Math.hypot(run.px - x, (run.py - y) * 1.3) < REACH;
    d.hand = near(d.x, d.y) ? d.hand + dt : Math.max(0, d.hand - dt * 2);
    d.take = near(d.bx, d.by) ? d.take + dt : Math.max(0, d.take - dt * 2);
    if (d.hand >= RIVAL_HOLD) {
      this.met.push({ id: d.id, hand: true }); this.owes = d.id; this.down = null;
      run.heal(run.stats.maxHp * 0.3); run.burst(d.x, d.y - 16, "#fff2c8", 20, 110, "spark"); run.sound?.play("key");
      run.onEvent("rivalhand", d.id);
    } else if (d.take >= RIVAL_HOLD) {
      this.met.push({ id: d.id, hand: false }); this.sore = d.angry ? this.sore + 1 : 0; const over = run.rules >= 4 && this.sore >= 2; if (!over) this.grudge = d.id; this.down = null;
      run.drop("chest", d.bx, d.by, 0); run.pickups[run.pickups.length - 1].rarity = d.angry ? "epic" : "rare";
      run.drop("key", d.bx + 12, d.by + 4, 0);
      for (let i = 0; i < 6; i++) run.drop("caps", d.bx + this.rng.range(-22, 22), d.by + this.rng.range(-14, 14), 2);
      run.burst(d.x, d.y - 14, "#3a3450", 18, 90, "smoke"); run.sound?.play("coin");
      run.onEvent("rivalbag", d.id, over ? "over" : undefined);
    } else if (d.t > SITS && d.hand <= 0 && d.take <= 0) { this.met.push({ id: d.id, hand: false }); this.down = null; run.burst(d.x, d.y - 14, "#3a3450", 18, 90, "smoke"); }
  }

  // ---------------------------------------------------------------- the one who owes you
  private help(run: Run, dt: number) {
    const b = run.boss && !run.boss.dead && run.bossIntro <= 0 ? run.boss : null;
    if (this.owes && b) {
      this.bossT += dt;
      if (this.bossT > 5) {
        const a = this.rng.range(0, Math.PI * 2);
        this.friend = { id: this.owes, x: b.x + Math.cos(a) * 150, y: b.y + Math.sin(a) * 100, face: 1, t: 0, state: "run", left: HELPS, cd: 0.4 };
        run.burst(this.friend.x, this.friend.y - 14, RIVAL_COLOR[this.owes], 22, 130, "spark"); run.sound?.play("dash");
        run.onEvent("rivalhelp", this.owes); this.owes = null; this.bossT = 0;
      }
    } else if (!b) this.bossT = 0;
    const f = this.friend; if (!f) return;
    f.t += dt; f.cd -= dt;
    if (f.state === "bye" || !b) { if (f.state !== "bye") { f.state = "bye"; f.t = 0; } if (f.t > 1.4) { run.burst(f.x, f.y - 14, RIVAL_COLOR[f.id], 16, 110, "spark"); this.friend = null; } return; }
    const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 4) f.face = dx > 0 ? 1 : -1;
    if (f.state === "hit") {
      if (f.t < 0.3) return;
      run.src = "friend"; run.dealDamage(b, b.max * 0.03, null, { noCrit: true }); run.src = "";
      run.ring(b.x, b.y, 60, 260, 0, null, RIVAL_COLOR[f.id], { width: 6 }); run.burst(b.x, b.y - 20, RIVAL_COLOR[f.id], 16, 150, "spark");
      run.shake = Math.max(run.shake, 0.5); run.sound?.play("blade");
      f.left--; f.cd = 1.9; f.t = 0; f.state = f.left > 0 ? "run" : "bye"; return;
    }
    // Circles out of reach, then goes in.
    const want = f.cd > 0 ? 96 : b.r + 16;
    if (f.cd <= 0 && d < want + 6) { if ((b.boss?.inv ?? 0) > 0 || (b.boss?.z ?? 0) > 12) return; f.state = "hit"; f.t = 0; return; }
    const v = Math.max(-140, Math.min(f.cd > 0 ? 170 : 430, (d - want) * 6)), side = f.cd > 0 ? 70 : 0;
    f.x += ((dx / d) * v - (dy / d) * side) * dt; f.y += ((dy / d) * v + (dx / d) * side) * dt;
  }
}
