import type { EnemyKind } from "../data/content";
import type { Cue } from "../core/audio";
import type { Run } from "./run";
import type { Enemy, Shot } from "./types";
import { keeperMove, mayStrike, turnLine, turnsNow, walkTo } from "./pair";
import { MECHANICS } from "./mechanics";

// ---------------------------------------------------------------- the boss engine (owner 26.10.)
// Every boss from wave 10 on runs here, built to the Rat King's standard: two phases with three attacks each,
// variants rolled per attack, weighted by distance, never the same attack three times running, windups of varying
// length and the odd held swing. Everything is marked on the ground first and can be dodged by a player who reads
// it ("skill based, not a dice roll"). Phase 2 at half health: a roar, a six-second invulnerable cinematic, then 45 % harder
// hits, shorter breaks, faster on foot and 25 % less damage taken. Few minions: the fight is about the boss.
// Hits are a share of the player's max health, so a boss is never a one-shot but always hurts.

export type Ctx = { run: Run; e: Enemy; p2: boolean; hit: (k: number) => number; ang: number; dist: number; col: string };
export type Move = {
  name: string;
  // Preferred range: "near" under 100 px, "far" over 170 px.
  at: "near" | "mid" | "far" | "any";
  windup: number;
  p2?: boolean; // phase 2 only
  p1?: boolean; // phase 1 only: dropped at half health, when the phase-two moves take its place (owner 17.11.)
  tele?: (c: Ctx, wind: number) => void; // marks the ground when the windup starts
  go: (c: Ctx) => number; // fires the attack; returns the recovery time
  free?: (c: Ctx) => boolean; // may it start now? Without it: always
};
/** What a keeper brings from wave 20 on (game/late). `moves` is its whole list, its own tricks from `base` on. */
export type Late = { moves: Move[]; base: number; tricks: (Move & { read: string; pose: number })[]; lent?: string; mixed: boolean; n: number; stand: boolean; pair: boolean };
/** Below this share of its health a late keeper makes its last stand. */
export const STAND_AT = 0.25;
// voice: what is heard when it winds up, and when it lets go; the ear gets the same warning as the eye.
export type BossDef = { color: string; phase2: string; voice?: [Cue, Cue]; moves: Move[]; shift?: (c: Ctx) => void };
export const BOSS_CUT_SECONDS = 5;
export const BOSS_BANNER_DELAY_SECONDS = 0.4;
export const BOSS_BANNER_SECONDS = 1.6;
/** The change of phase is shown while the fight goes on, so it is short and leaves the ring in sight. */
export const BOSS_PHASE_CUT_SECONDS = 2.8;
export const BOSS_INTRO_SECONDS = BOSS_CUT_SECONDS + BOSS_BANNER_DELAY_SECONDS + BOSS_BANNER_SECONDS;

export function slam(run: Run, x: number, y: number, r: number, dmg: number, delay: number, color = "#ff5a4a") {
  run.telegraphs.push({ x, y, r, t: 0, max: delay, color, onDone: () => run.explode(x, y, r, dmg, null, true) });
}

// ---- attack building blocks
export function shoot(c: Ctx, kind: Shot["kind"], ang: number, speed: number, k: number, opts: Partial<Shot> = {}, from?: { x: number; y: number }) {
  const x = from?.x ?? c.e.x, y = from?.y ?? c.e.y - c.e.r;
  c.run.shots.push({ kind, x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: 6, damage: c.hit(k), el: null, life: 3, pierce: 0, hit: new Set(), hostile: true, t: 0, ...opts });
}
// A fan aimed at the player.
export function fan(c: Ctx, kind: Shot["kind"], n: number, spread: number, speed: number, k: number, opts: Partial<Shot> = {}) {
  for (let i = 0; i < n; i++) shoot(c, kind, c.ang + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), speed, k, opts);
}
// A full circle of shots with one gap to slip through; the gap sits at a random angle.
export function circle(c: Ctx, kind: Shot["kind"], n: number, speed: number, k: number, gap = 0.7, opts: Partial<Shot> = {}, from?: { x: number; y: number }) {
  const g = c.run.rng.range(0, Math.PI * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let d = Math.abs(a - g); d = Math.min(d, Math.PI * 2 - d);
    if (d < gap / 2) continue;
    shoot(c, kind, a, speed, k, opts, from);
  }
}
// Arms of shots turning over time.
export function spiral(c: Ctx, kind: Shot["kind"], arms: number, dur: number, every: number, speed: number, k: number, spin: number, opts: Partial<Shot> = {}) {
  const steps = Math.floor(dur / every);
  for (let s = 0; s < steps; s++) c.run.later(s * every, () => {
    if (c.e.dead) return;
    for (let i = 0; i < arms; i++) shoot(c, kind, s * spin + (i / arms) * Math.PI * 2, speed, k, opts);
  });
}
// A straight lane: marked, then it strikes along its length.
export function lane(c: Ctx, ang: number, len: number, w: number, delay: number, k: number, color: string, from?: { x: number; y: number }) {
  const run = c.run, x0 = from?.x ?? c.e.x, y0 = from?.y ?? c.e.y, ux = Math.cos(ang), uy = Math.sin(ang);
  run.telegraphs.push({ x: x0, y: y0, r: 8, t: 0, max: delay, color, line: { dx: ux, dy: uy, len, w }, onDone: () => {
    const rx = run.px - x0, ry = run.py - y0, along = rx * ux + ry * uy;
    if (along > -6 && along < len && Math.abs(rx * uy - ry * ux) < w / 2 + 4) run.hurtPlayer(c.hit(k), { x: x0, y: y0 });
    run.beams.push({ pts: [{ x: x0, y: y0 - 10 }, { x: x0 + ux * len, y: y0 - 10 + uy * len }], life: 0.3, max: 0.3, color, width: Math.max(4, w / 3) });
    run.shake = Math.min(1, run.shake + 0.3);
  } });
}
// Ground strikes that follow the player, one after another.
export function chase(c: Ctx, n: number, gap: number, r: number, delay: number, k: number, color: string) {
  for (let i = 0; i < n; i++) c.run.later(i * gap, () => { if (!c.e.dead) slam(c.run, c.run.px, c.run.py, r, c.hit(k), delay, color); });
}
// A ring of strikes closing in on the player, with one gap.
export function cage(c: Ctx, rad: number, n: number, r: number, delay: number, k: number, color: string) {
  const skip = c.run.rng.int(n);
  for (let i = 0; i < n; i++) { if (i === skip) continue; const a = (i / n) * Math.PI * 2; slam(c.run, c.run.px + Math.cos(a) * rad, c.run.py + Math.sin(a) * rad * 0.75, r, c.hit(k), delay, color); }
}
// Strikes along arms from a centre, rolling outward.
export function cross(c: Ctx, x: number, y: number, arms: number, steps: number, step: number, r: number, k: number, color: string, rot = 0) {
  for (let s = 0; s < steps; s++) c.run.later(s * 0.13, () => { for (let i = 0; i < arms; i++) { const a = rot + (i / arms) * Math.PI * 2; slam(c.run, x + Math.cos(a) * s * step, y + Math.sin(a) * s * step * 0.8, r, c.hit(k), 0.7, color); } });
}
// Strikes raining around the player.
export function rain(c: Ctx, n: number, spread: number, r: number, k: number, color: string) {
  for (let i = 0; i < n; i++) slam(c.run, c.run.px + c.run.rng.range(-spread, spread), c.run.py + c.run.rng.range(-spread * 0.7, spread * 0.7), r, c.hit(k), 0.75 + c.run.rng.range(0, 0.7), color);
}
// A shockwave that a dash slips through; small and slow enough that a good dash outruns it.
export function wave(c: Ctx, k: number, color: string, max = 150, speed = 175) {
  c.run.ring(c.e.x, c.e.y, max, speed, c.hit(k), null, color, { hostile: true, width: 5 });
}
export function summon(c: Ctx, kinds: EnemyKind[], n: number) {
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.run.addEnemy(c.run.rng.pick(kinds), c.e.x + Math.cos(a) * 60, c.e.y + Math.sin(a) * 45); }
}
// Motions handled frame by frame by the runner: a leap that locks its landing spot, and a charge down a marked lane.
export function leap(c: Ctx, k: number, chain = 1) { const b = c.e.boss!; b.mk = 1; b.air = undefined; b.pattern = chain; b.mdmg = k; c.e.state = 3; c.e.t = 0; }
export function charge(c: Ctx, k: number, len = 260, speed = 420) {
  const b = c.e.boss!; b.mk = 2; b.ma = c.ang; b.mt = len / speed; b.mspd = speed; b.mdmg = k; b.mhit = false; c.e.state = 3; c.e.t = 0;
}

// Breathing in: everyone in front of the mouth is dragged towards it, then it snaps shut. Behind her there is no pull,
// and a dash is stronger than any breath.
export const DRAIN_REACH = 300;
export function drain(c: Ctx, k: number, secs: number, r = 46) {
  const b = c.e.boss!, x = c.e.x + c.e.face * 50, y = c.e.y + 2;
  b.mk = 3; b.mt = secs; c.e.state = 3; c.e.t = 0; c.run.sound?.play("inhale");
  c.run.telegraphs.push({ x, y, r, t: 0, max: secs, color: c.col, onDone: () => { if (!c.e.dead) c.run.explode(x, y, r, c.hit(k), null, true); } });
}

// ---- the runner
/** The breath between two moves. Heat 3x takes most of it away, and in a last stand every other one. */
export function breath(run: Run, e: Enemy) {
  const L = e.boss!.late, k = run.hot(3) && (run.boss === e || run.second === e) ? 0.4 : 1;
  if (!L?.stand) return k;
  L.pair = !L.pair; return L.pair ? 0.12 : k;
}
/** A quarter left: it stops, roars, and from here on strikes twice in a row. True while that begins. */
export function lastStand(run: Run, e: Enemy, color: string) {
  const b = e.boss!, L = b.late;
  if (!L || L.stand || b.phase === 0 || e.hp >= e.max * STAND_AT) return false;
  L.stand = true; b.inv = 1.4; b.z = 0; b.held = false; e.state = 9; e.t = 1.4; e.tell = true;
  run.ring(e.x, e.y, 210, 260, 0, null, color, { width: 9, knock: 160, hostile: false });
  run.shake = 1; run.sound?.play(`c:stand:${e.kind}`); run.onEvent("laststand", e.def.name, e.kind);
  return true;
}
/** Which move comes next for a late keeper: its own new trick first, the borrowed one third, afterwards the dice. */
export function lateFirst(b: NonNullable<Enemy["boss"]>, c: Ctx) {
  const L = b.late; if (!L) return undefined;
  const n = L.n++ % 6, i = n === 0 ? 0 : n === 2 && L.tricks[1] ? 1 : -1;
  return i >= 0 && (L.tricks[i].free?.(c) ?? true) ? L.base + i : undefined;
}

export function runBoss(run: Run, e: Enemy, dt: number, dist: number, speed: number, def: BossDef) {
  const b = e.boss!, p2 = b.phase > 0;
  // Damage as a share of max health, with the wave's own damage growth taken back out (hurtPlayer adds it again).
  const hit = (k: number) => (run.stats.maxHp * k * (p2 ? 1.45 : 1) * (1 + run.wave * 0.012)) / (1 + run.wave * 0.035);
  const c: Ctx = { run, e, p2, hit, ang: Math.atan2(run.py - e.y, run.px - e.x), dist, col: def.color };
  // A motion (state 3) counts its own time up. Counting down here as well stopped the clock: from the first leap or
  // charge on a boss stood there until half health, and in phase two for good.
  if (e.state !== 3) e.t -= dt;
  if (b.inv) b.inv = Math.max(0, b.inv - dt);
  if (b.phase === 0 && turnsNow(run, e)) {
    b.phase = 1; b.inv = BOSS_CUT_SECONDS; b.z = 0; b.mk = 0; b.held = false;
    e.state = 9; e.t = BOSS_CUT_SECONDS; e.tell = true;
    run.onEvent("phase2", turnLine(run, e, def.phase2), e.kind);
    run.shake = 1; run.sound?.play(`c:turn:${e.kind}`); if (run.turnNow) MECHANICS[e.kind]?.turn?.(run, e);
    wave({ ...c, p2: true }, 0.12, def.color);
    def.shift?.({ ...c, p2: true });
    return;
  }
  if (e.state === 9) { if (e.t <= 0) { e.state = 0; e.cd = 0.8; e.tell = false; } return; }
  if (e.state === 3) { motion(run, c, dt); return; }
  if ((e.state === 0 || e.state === 2) && lastStand(run, e, def.color)) return;
  if (e.state === 2) { if (e.t <= 0) { e.state = 0; e.cd = (p2 ? 1.1 : 1.8) * run.rng.range(0.8, 1.25) * breath(run, e); e.tell = false; } return; }
  if (e.state === 0) {
    const to = walkTo(run, e); moveToward(run, e, to.x, to.y, speed * (p2 ? 1.5 : 1), dt);
    if (dist < e.r + 8) run.hurtPlayer(hit(0.12), e);
    if (e.cd > 0 || !mayStrike(run, e)) return;
    const L = b.late, moves = L?.moves ?? def.moves;
    const pool = moves.map((m, i) => [i, m] as const).filter(([, m]) => (p2 ? !m.p1 : !m.p2 || L?.mixed) && (m.free?.(c) ?? true));
    const want = dist > 170 ? "far" : dist < 100 ? "near" : "mid";
    const last = b.last ?? [];
    const w = pool.map(([i, m]) => [i, last.length >= 2 && last[0] === i && last[1] === i ? 0 : m.at === "any" ? 1.4 : m.at === want ? 3 : 0.7] as const);
    const pick = lateFirst(b, c) ?? run.rng.weighted(w as unknown as [number, number][]);
    b.v = pick; b.last = [pick, ...last].slice(0, 2); b.held = false;
    const m = moves[pick];
    e.state = 1; e.tell = true;
    e.t = m.windup * (p2 ? 0.8 : 1) * run.rng.range(0.85, 1.3);
    e.dx = Math.cos(c.ang); e.dy = Math.sin(c.ang);
    m.tele?.(c, e.t);
    if (def.voice) run.sound?.play(def.voice[0]);
    if (L && pick >= L.base) callOut(run, e, m.name, def.color);
    return;
  }
  // Windup: aim stays where it was when the windup began.
  if (e.t > 0) return;
  if (!b.held && run.rng.chance(p2 ? 0.25 : 0.15)) { b.held = true; e.t = run.rng.range(0.25, 0.5); return; }
  const m = (b.late?.moves ?? def.moves)[b.v ?? 0];
  if (def.voice) run.sound?.play(def.voice[1]);
  const rec = m.go({ ...c, ang: Math.atan2(e.dy, e.dx) });
  if (e.state === 1) { e.state = 2; e.t = rec; }
}

/** How far above his feet there is room for a word: over the hat, not across the face. */
export const overHead = (e: Enemy) => (e.def.flying ? 176 : Math.max(e.r * 3 + 34, 138));
/** A new trick is called by its name while it winds up. */
export const callOut = (run: Run, e: Enemy, name: string, color: string) => { run.particles.push({ x: e.x, y: e.y - overHead(e), vx: 0, vy: -7, life: 1.5, max: 1.5, color, size: 1, kind: "text", text: name.toUpperCase(), big: true }); };

function motion(run: Run, c: Ctx, dt: number) {
  const e = c.e, b = e.boss!;
  if (b.mk === 1) {
    // Leap: follows the player for the first 35 % of the air time, then the landing spot locks and is marked.
    // Chained leaps wait a real pause in between (e.t counts up from below zero).
    if (e.t < 0) { e.t += dt; return; }
    if (b.air === undefined) { b.air = (c.p2 ? 0.95 : 1.1) * run.rng.range(0.9, 1.1); b.tx = undefined; e.t = 0; }
    e.t += dt;
    const air = e.t, lockAt = b.air * 0.35;
    b.z = Math.min(140, (b.z ?? 0) + dt * 600);
    if (air < lockAt) { e.x += (run.px - e.x) * Math.min(1, dt * 2.2); e.y += (run.py - e.y) * Math.min(1, dt * 2.2); return; }
    if (b.tx === undefined) { b.tx = run.px; b.ty = run.py; run.telegraphs.push({ x: b.tx, y: b.ty, r: 46, t: 0, max: b.air - air, color: "#ff5a4a", own: e.id }); }
    const left = Math.max(dt, b.air - air);
    e.x += (b.tx - e.x) * Math.min(1, dt / left); e.y += (b.ty! - e.y) * Math.min(1, dt / left);
    if (air < b.air) return;
    b.z = 0; b.air = undefined; e.x = b.tx; e.y = b.ty!;
    run.explode(e.x, e.y, 46, c.hit(b.mdmg ?? 0.22), null, true);
    if (b.pattern <= 1) wave(c, 0.1, c.col); // only the last landing of a chain sends a shockwave
    run.shake = 1;
    b.pattern--;
    if (b.pattern > 0) { e.state = 3; b.mk = 1; e.t = -run.rng.range(0.75, 1); return; }
  } else if (b.mk === 2) {
    // Charge down the lane that was marked during the windup.
    e.t += dt;
    const ux = Math.cos(b.ma ?? 0), uy = Math.sin(b.ma ?? 0), step = (b.mspd ?? 400) * dt;
    keeperMove(run, e, ux * step, uy * step);
    e.face = ux >= 0 ? 1 : -1;
    if (run.particles.length < 850) run.particles.push({ x: e.x - ux * e.r, y: e.y, vx: -ux * 40, vy: -20, life: 0.4, max: 0.4, color: "#8a7a68", size: 4, kind: "smoke" });
    if (!b.mhit && Math.hypot(run.px - e.x, run.py - e.y) < e.r + 10) { b.mhit = true; run.hurtPlayer(c.hit(b.mdmg ?? 0.25), e); }
    if (e.t < (b.mt ?? 0.6)) return;
    run.explode(e.x, e.y, 34, c.hit(0.12), null, true);
  } else if (b.mk === 3) {
    e.t += dt;
    const mx = e.x + e.face * 50, my = e.y + 2, dx = mx - run.px, dy = my - run.py, d = Math.hypot(dx, dy) || 1;
    if ((run.px - e.x) * e.face > -8 && d < DRAIN_REACH && run.dashT <= 0) {
      const v = Math.min(d / dt, (62 + 44 * (1 - d / DRAIN_REACH)) * Math.min(1, e.t * 3)), p = { x: run.px, y: run.py };
      run.col.move(p, (dx / d) * v * dt, (dy / d) * v * dt, 6); run.px = p.x; run.py = p.y;
    }
    for (let i = 0; i < 3 && run.particles.length < 850; i++) {
      const a = (Math.random() - 0.5) * 2.4, l = 90 + Math.random() * 190, x = mx + Math.cos(a) * l * e.face, y = my + Math.sin(a) * l * 0.7;
      run.particles.push({ x, y, vx: (mx - x) * 1.7, vy: (my - y) * 1.7, life: 0.55, max: 0.55, color: i ? "#7af0d8" : "#ffffff", size: i ? 2 : 3, kind: "glow" });
    }
    run.shake = Math.max(run.shake, 0.18);
    if (e.t < (b.mt ?? 1.3)) return;
  }
  b.mk = 0; e.state = 2; e.t = 0.5;
}

function moveToward(run: Run, e: Enemy, tx: number, ty: number, speed: number, dt: number) {
  let dx = tx - e.x, dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d; dy /= d;
  if (!e.def.flying && d > 40) {
    const f = run.flow.dir(e.x, e.y);
    if (f && !run.col.clearLine(e.x, e.y - 4, tx, ty - 4)) { dx = f.x; dy = f.y; }
  }
  if (e.def.flying) { e.x += dx * speed * dt; e.y += dy * speed * dt; }
  else keeperMove(run, e, dx * speed * dt, dy * speed * dt);
  if (Math.abs(dx) > 0.2) e.face = dx > 0 ? 1 : -1;
}
// The charge lane, marked for the whole windup.
export const markCharge = (len = 260, w = 34) => (c: Ctx, wind: number) => c.run.telegraphs.push({ x: c.e.x, y: c.e.y, r: 8, t: 0, max: wind + 0.05, color: c.col, own: c.e.id, line: { dx: Math.cos(c.ang), dy: Math.sin(c.ang), len, w } });
