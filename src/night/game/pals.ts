// The Lost Ones in the field. Every few waves Animal Control parks a pound wagon somewhere in the city, watched by dogs.
// Three dashes break the lock and whoever sat inside tags along for the rest of the night: up to three at a time. They
// cannot be hurt, act by themselves and get better the longer they are with you. When the ultimate goes off they all
// act at once. Their own random stream; damage follows the wave, not the build. Data and stories: data/pals.
import { Rng } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx } from "../world/map";
import { PAL_IDS, type PalId } from "../data/pals";
import type { Enemy } from "./types";
import type { Run } from "./run";

export const CREW_MAX = 3, LOCK_HITS = 3, WAGON_FIRST = 1, WAGON_EVERY = 4, RANK_WAVES = [2, 5];
const WAGON_STAY = 240, LOCK_REACH = 40;
export const PAL_FLIES: Partial<Record<PalId, boolean>> = { pip: true, echo: true };
/** Seconds between two turns, for each rank. */
export const PAL_REST: Record<PalId, [number, number, number]> = {
  biscuit: [5.5, 4.5, 3.8], duchess: [6.5, 6, 4.8], pip: [9, 8, 7], thimble: [6.5, 5.8, 5], shelly: [16, 12, 11], gran: [22, 17, 14], fingers: [14, 12, 11], echo: [8, 7.5, 6],
};
const BOUNCES = [5, 7, 9], HISS = [82, 98, 106], SCREAM = [120, 150, 160], ROUND = [230, 320, 400];

export type Pal = {
  id: PalId; x: number; y: number; vx: number; vy: number; face: number; t: number;
  rest: number; full: number; // until it can act again
  act: number; // seconds into what it is doing, -1 when it just follows
  prey: Enemy | null; left: number; hit: Set<number>;
  since: number; rank: number; // 0 to 2
  finds: number; joy: number; // joy: drawing only, a little hop
  moving: boolean;
};
export type Wagon = { x: number; y: number; pal: PalId; lock: number; open: boolean; t: number; hot: number; guarded: boolean; seen: boolean; face: number };

export class Pals {
  private rng: Rng;
  crew: Pal[] = [];
  wagon: Wagon | null = null;
  freed: PalId[] = [];
  private next = WAGON_FIRST;
  private hitCd = 0; private wait = 0;
  private ulted = false;
  risen = false; // Gran has used her trick tonight

  constructor(run: Run, readonly start: PalId | null) {
    this.rng = new Rng(((run.seed | 0) ^ 0x57aa9) >>> 0);
    if (start) this.join(run, start, run.px - 22, run.py + 8);
  }
  has(id: PalId) { return this.crew.find((p) => p.id === id); }
  private join(run: Run, id: PalId, x: number, y: number) {
    this.crew.push({ id, x, y, vx: 0, vy: 0, face: 1, t: 0, rest: 2, full: 2, act: -1, prey: null, left: 0, hit: new Set(), since: run.wave, rank: 0, finds: 0, joy: 1.2, moving: false });
  }
  /** After a change of place everybody stands around their Stray again. */
  regroup(run: Run) { for (const p of this.crew) { p.x = run.px + this.rng.range(-26, 26); p.y = run.py + this.rng.range(-6, 18); p.act = -1; p.prey = null; } this.wagon = null; }
  private scale(run: Run) { return run.waveScale() / Math.max(0.5, run.stats.damage); }

  step(run: Run, dt: number) {
    this.hitCd -= dt;
    if (!run.indoors) this.pound(run, dt);
    const ult = run.ultT > 0;
    if (ult && !this.ulted) for (const p of this.crew) if (p.act < 0) p.rest = 0;
    this.ulted = ult;
    this.crew.forEach((p, i) => this.live(run, p, i, dt));
  }

  // ---------------------------------------------------------------- the wagon
  private open(run: Run, x: number, y: number) {
    for (let j = -2; j <= 1; j++) for (let i = -3; i <= 3; i++) {
      const tx = Math.floor(x / TILE) + i, ty = Math.floor(y / TILE) + j;
      if (tx < 3 || ty < 3 || tx >= MAP_W - 3 || ty >= MAP_H - 3) return false;
      const t = run.map.tiles[idx(tx, ty)];
      if (t === T.Building || t === T.Water || t === T.Void) return false;
    }
    return !run.col.circleBlocked(x, y, 16) && !run.marks.near(x, y, 120) && !run.street.claws.some((k) => Math.hypot(k.x - x, k.y - y) < 80) && !run.objectives.some((o) => Math.hypot(o.x - x, o.y - y) < 110) && !run.map.props.some((p) => Math.abs(p.x - x) < 44 && p.y - y > -26 && p.y - y < 34);
  }
  private pound(run: Run, dt: number) {
    const w = this.wagon;
    if (!w) {
      if (run.wave < this.next || this.crew.length >= CREW_MAX || run.boss || (this.wait -= dt) > 0) return;
      const free = PAL_IDS.filter((id) => !this.has(id));
      for (let k = 0; k < 60; k++) {
        const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(330, 560), x = Math.round(run.px + Math.cos(a) * d), y = Math.round(run.py + Math.sin(a) * d);
        if (!this.open(run, x, y)) continue;
        this.wagon = { x, y, pal: this.rng.pick(free), lock: LOCK_HITS, open: false, t: 0, hot: 9, guarded: false, seen: false, face: x > run.px ? -1 : 1 };
        this.next = run.wave + WAGON_EVERY;
        run.onEvent("pound", "ANIMAL CONTROL");
        return;
      }
      this.wait = 1.5; return; // nowhere to park just now: it tries again in a moment
    }
    w.t += dt; w.hot += dt;
    const dx = run.px - w.x, dy = run.py - w.y, d = Math.hypot(dx, dy);
    if (w.open) { if (w.hot > 25 && d > 330) this.wagon = null; return; }
    if (w.t > WAGON_STAY && d > 420) { this.wagon = null; return; }
    if (d < 230) w.seen = true;
    if (!w.guarded && d < 210 && !run.turnNow) { // rules 4: the guards wait until the keeper has fallen
      w.guarded = true;
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.7, x = w.x + Math.cos(a) * 46, y = w.y + 8 + Math.sin(a) * 30; if (!run.col.circleBlocked(x, y, 8)) run.addEnemy("k9", x, y, { elite: i === 0 }); }
    }
    if (run.dashT > 0 && this.hitCd <= 0 && Math.hypot(dx, dy * 1.2) < LOCK_REACH) {
      this.hitCd = 0.4; w.lock--; w.hot = 0;
      run.shake = Math.max(run.shake, 0.35);
      run.burst(w.x, w.y - 14, "#ffd27a", 14, 130, "spark");
      if (w.lock > 0) { run.sound?.play("clink"); run.ring(w.x, w.y, 62, 240, 0, null, "#c8d0e4", { width: 4, knock: 120, src: "pals" }); return; }
      this.free(run, w);
    }
  }
  private free(run: Run, w: Wagon) {
    w.open = true; w.hot = 0;
    this.freed.push(w.pal);
    this.join(run, w.pal, w.x, w.y + 10);
    run.score += 500;
    run.ring(w.x, w.y, 170, 300, 34 * this.scale(run), null, "#ffe6a0", { width: 8, knock: 260, stun: 1, src: "pals", smash: true });
    run.burst(w.x, w.y - 16, "#ff8ab8", 14, 120, "spark"); run.burst(w.x, w.y - 16, "#8a92ac", 16, 170, "shard");
    run.shake = Math.max(run.shake, 0.6); run.sound?.play("chest");
    for (let i = 0; i < 6; i++) run.drop("xp", w.x + (i - 2.5) * 10, w.y + 16, 2 + run.wave * 0.6);
    run.onEvent("pal", w.pal);
  }

  // ---------------------------------------------------------------- the crew
  private go(run: Run, p: Pal, tx: number, ty: number, speed: number, dt: number) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, s = Math.min(speed * dt, d), pos = { x: p.x, y: p.y };
    if (PAL_FLIES[p.id]) { pos.x += (dx / d) * s; pos.y += (dy / d) * s; } else run.col.move(pos, (dx / d) * s, (dy / d) * s, 5);
    p.moving = Math.hypot(pos.x - p.x, pos.y - p.y) > 0.25;
    if (Math.abs(dx) > 3) p.face = dx > 0 ? 1 : -1;
    p.x = pos.x; p.y = pos.y;
    return d;
  }
  private follow(run: Run, p: Pal, i: number, dt: number) {
    const n = this.crew.length, a = Math.PI / 2 + (i - (n - 1) / 2) * 1.15, r = 34 + (PAL_FLIES[p.id] ? 6 : 0);
    const tx = run.px + Math.cos(a) * r - run.face * 8, ty = run.py + Math.sin(a) * r * 0.55 + 2, d = Math.hypot(tx - p.x, ty - p.y);
    if (d > 380) { p.x = tx; p.y = ty; run.burst(tx, ty - 6, "#e8e0ff", 6, 60); return; }
    p.moving = false;
    if (d > 9) this.go(run, p, tx, ty, d > 130 ? 300 : 80 + d * 1.6, dt);
    else if (!run.moving) p.face = run.face;
  }
  private live(run: Run, p: Pal, i: number, dt: number) {
    p.t += dt; p.joy = Math.max(0, p.joy - dt);
    const rank = run.wave - p.since >= RANK_WAVES[1] ? 2 : run.wave - p.since >= RANK_WAVES[0] ? 1 : 0;
    if (rank > p.rank) { p.rank = rank; p.joy = 1.2; run.onEvent("palrank", p.id, rank + 1); }
    if (p.act >= 0) { p.act += dt; this.doing(run, p, i, dt); return; }
    this.follow(run, p, i, dt);
    if (p.id === "shelly" && p.rest <= 0) return; // she holds the shell until something hits it
    p.rest = Math.max(0, p.rest - dt);
    if (p.rest > 0) return;
    if (this.begin(run, p)) { p.act = 0; p.full = p.rest = PAL_REST[p.id][p.rank]; }
    else p.rest = 0.3;
  }
  private done(p: Pal) { p.act = -1; p.prey = null; p.hit.clear(); }

  private crowd(run: Run, x: number, y: number, r: number) { let n = 0; run.eachEnemyNear(x, y, r, (e) => { if (!e.dead && e.spawn <= 0 && !e.def.structure && Math.hypot(e.x - x, e.y - y) < r) n += e.elite || e.def.boss ? 3 : 1; }); return n; }
  /** The next one within reach, without those it has already met. */
  private target(run: Run, x: number, y: number, range: number, skip: Set<number>, strongest: boolean) {
    let best: Enemy | null = null, top = -1e9;
    run.eachEnemyNear(x, y, range, (e) => {
      if (e.dead || e.spawn > 0 || e.def.structure || skip.has(e.id)) return;
      const d = Math.hypot(e.x - x, e.y - y); if (d > range || Math.hypot(e.x - run.px, e.y - run.py) > 300) return;
      const v = strongest ? (e.def.boss ? 900 : e.elite ? 500 : 0) + Math.min(300, e.hp * 0.2) - d : -d;
      if (v > top) { top = v; best = e; }
    });
    return best as Enemy | null;
  }
  private begin(run: Run, p: Pal): boolean {
    switch (p.id) {
      case "biscuit": { p.prey = this.target(run, p.x, p.y, 230, p.hit, true); if (!p.prey) return false; const dx = p.prey.x - p.x, dy = p.prey.y - p.y, d = Math.hypot(dx, dy) || 1; p.vx = dx / d; p.vy = dy / d; p.face = dx > 0 ? 1 : -1; run.sound?.play("thud"); return true; }
      case "thimble": p.prey = this.target(run, p.x, p.y, 170, p.hit, false); p.left = BOUNCES[p.rank]; return !!p.prey;
      case "duchess": return this.crowd(run, run.px, run.py, 72) >= 4;
      case "echo": return this.crowd(run, run.px, run.py, 130) >= 5 || run.shots.some((s) => s.hostile && Math.hypot(s.x - run.px, s.y - run.py) < 110);
      case "pip": { let n = 0; for (const q of run.pickups) if (!q.pulled && this.brings(q.kind) && Math.hypot(q.x - run.px, q.y - run.py) < ROUND[p.rank]) n++; if (n < 5) return false; run.sound?.play("coo"); return true; }
      case "gran": return !run.law?.has("lives") && run.hp < run.stats.maxHp * 0.75;
      case "fingers": return !run.boss;
      default: return false;
    }
  }
  private brings(k: string) { return k === "xp" || k === "caps" || k === "mat"; }

  private doing(run: Run, p: Pal, i: number, dt: number) {
    const k = this.scale(run);
    switch (p.id) {
      case "biscuit": {
        if (p.act < 0.28) { p.moving = false; return; } // he paws the ground first
        const pos = { x: p.x, y: p.y }; run.col.move(pos, p.vx * 340 * dt, p.vy * 340 * dt, 5);
        const stuck = Math.hypot(pos.x - p.x, pos.y - p.y) < 340 * dt * 0.3; p.x = pos.x; p.y = pos.y; p.moving = true;
        run.eachEnemyNear(p.x, p.y, 30, (e) => {
          if (e.dead || e.def.structure || p.hit.has(e.id) || Math.hypot(e.x - p.x, e.y - p.y) > 17 + e.r) return;
          p.hit.add(e.id); run.src = "pals"; run.dealDamage(e, (24 + p.rank * 8) * k, null, { noCrit: true, knock: 250, kx: p.vx + (e.x - p.x) * 0.03, ky: p.vy + (e.y - p.y) * 0.03, stun: p.rank > 1 ? 1.1 : 0.6 }); run.src = "";
        });
        if (p.act > 0.95 || stuck) this.done(p);
        return;
      }
      case "thimble": {
        if (!p.prey || p.prey.dead) p.prey = this.target(run, p.x, p.y, 150, p.hit, false);
        if (!p.prey || p.left <= 0 || p.act > 4) { this.done(p); return; }
        const e = p.prey; if (this.go(run, p, e.x, e.y, p.rank > 1 ? 380 : 310, dt) > e.r + 9) { if (p.act > 0.6 && !p.moving) p.hit.add(e.id), p.prey = null; return; }
        p.hit.add(e.id); p.left--; p.prey = null; run.src = "pals";
        run.dealDamage(e, (15 + p.rank * 3) * k, null, { noCrit: true, quiet: true, knock: 110, kx: p.face, ky: 0, stun: 0.25 }); run.src = "";
        run.burst(p.x, p.y - 8, "#ffe6b0", 4, 80); run.sound?.play("boing");
        return;
      }
      case "duchess": {
        this.follow(run, p, i, dt);
        if (p.left === 0 && p.act > 0.25) { p.left = 1; run.ring(run.px, run.py, HISS[p.rank], 260, (p.rank > 1 ? 16 : 6) * k, null, "#ffb0d4", { width: 7, knock: 250, slow: 0.5, src: "pals" }); run.sound?.play("spray"); }
        if (p.act > 0.8) { p.left = 0; this.done(p); }
        return;
      }
      case "echo": {
        this.follow(run, p, i, dt);
        if (p.left === 0 && p.act > 0.25) {
          p.left = 1; const r = SCREAM[p.rank];
          run.ring(run.px, run.py, r, 420, 8 * k, null, "#7af0ff", { width: 5, knock: 0, stun: 0.9 + p.rank * 0.15, src: "pals" }); run.ring(run.px, run.py, r * 0.7, 300, 0, null, "#c39bff", { width: 3, knock: 0, src: "pals" });
          let n = 0; run.shots = run.shots.filter((s) => { if (!s.hostile || Math.hypot(s.x - run.px, s.y - run.py) > r) return true; if (n++ < 14) run.burst(s.x, s.y, "#7af0ff", 4, 60); return false; });
          run.sound?.play("squeak");
        }
        if (p.act > 0.8) { p.left = 0; this.done(p); }
        return;
      }
      case "pip": {
        const r = ROUND[p.rank], a = p.act * 5.2 - Math.PI / 2, w = Math.min(120, r * 0.4);
        this.go(run, p, run.px + Math.cos(a) * w, run.py + Math.sin(a) * w * 0.7, 520, dt);
        if (p.left === 0 && p.act > 0.5) {
          p.left = 1; for (const q of run.pickups) if (this.brings(q.kind) && Math.hypot(q.x - run.px, q.y - run.py) < r) q.pulled = true;
          if (p.rank > 1 && ++p.finds % 2 === 0) { const e = this.target(run, run.px, run.py, 200, p.hit, true); if (e) { const x = e.x, y = e.y; run.telegraphs.push({ x, y, r: 46, t: 0, max: 0.8, color: "#8fd0ff", src: "pals", onDone: () => { run.src = "pals"; run.explode(x, y, 46, 48 * this.scale(run), null, false); run.src = ""; } }); } }
        }
        if (p.act > 1.3) { p.left = 0; this.done(p); }
        return;
      }
      case "gran": {
        this.go(run, p, run.px + run.face * 16, run.py + 3, 260, dt);
        if (p.act > 0.7) { run.heal(run.stats.maxHp * 0.08); run.burst(run.px, run.py - 20, "#ffb0c8", 8, 50); run.particles.push({ x: run.px, y: run.py - 34, vx: 0, vy: -26, life: 0.9, max: 0.9, color: "#ffd0e0", size: 1, kind: "text", text: "SOUP", big: true }); run.sound?.play("glug"); this.done(p); }
        return;
      }
      case "fingers": {
        if (p.left === 0) { const a = this.rng.range(0, Math.PI * 2); p.vx = run.px + Math.cos(a) * 58; p.vy = run.py + Math.sin(a) * 40; p.left = 1; }
        if (p.left === 1) { if (this.go(run, p, p.vx, p.vy, 210, dt) < 8 || p.act > 1.1) { p.left = 2; p.act = 2; } return; }
        p.moving = false; // rummaging
        if (p.act > 2.9) {
          p.finds++; const best = p.finds % 5 === 0;
          if (best && p.rank > 1) run.drop("chest", p.x + 8, p.y + 4, 0); else if (best && p.rank > 0) run.drop("key", p.x + 8, p.y + 4, 0);
          else { run.drop("caps", p.x + 8, p.y + 2, 1); for (let j = 0; j < 2; j++) run.drop("xp", p.x + j * 8 - 4, p.y + 6, 1 + run.wave * 0.5); }
          run.burst(p.x, p.y - 4, "#b8a890", 8, 80, "shard"); run.sound?.play("clink"); p.left = 0; p.joy = 0.6; this.done(p);
        }
        return;
      }
      default: this.done(p);
    }
  }

  // ---------------------------------------------------------------- what they take off you
  /** Shelly's shell: true if the hit is gone. */
  block(run: Run) {
    const p = this.has("shelly"); if (!p || p.rest > 0 || p.act >= 0) return false;
    p.full = p.rest = PAL_REST.shelly[p.rank]; p.act = 0; p.joy = 0.6; p.x = run.px + run.face * 14; p.y = run.py + 3;
    run.iframes = Math.max(run.iframes, 0.6);
    run.ring(run.px, run.py, p.rank > 1 ? 96 : 52, 260, p.rank > 1 ? 40 * this.scale(run) : 0, null, "#7affc8", { width: 6, knock: p.rank > 1 ? 240 : 120, src: "pals" });
    run.particles.push({ x: run.px, y: run.py - 34, vx: 0, vy: -26, life: 0.8, max: 0.8, color: "#7affc8", size: 1, kind: "text", text: "SHELL!", big: true });
    run.sound?.play("thunk");
    return true;
  }
  /** Gran's trick: everybody lies down, and then nobody was dead after all. */
  rise(run: Run) {
    const p = this.has("gran"); if (!p || this.risen) return false;
    this.risen = true; p.joy = 1.2;
    run.hp = Math.round(run.stats.maxHp * (p.rank > 1 ? 0.7 : 0.4)); run.iframes = 2.5; run.shake = 1; run.hitStop = 0.3;
    run.ring(run.px, run.py, 150, 280, 0, null, "#ff8ab8", { width: 9, knock: 320, stun: 1.5, src: "pals" });
    run.burst(run.px, run.py - 14, "#ffb0c8", 26, 150, "spark");
    run.onEvent("palrise", "NOBODY WAS DEAD");
    return true;
  }
}
