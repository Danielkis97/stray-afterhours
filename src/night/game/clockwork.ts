// Who lives in the Tower: seven small works and one large one, each with its own idea of time. None of them has a `from`
// in data/content, so no wave of the city and no room of The Depths ever rolls one; the Tower (game/tower) lets them in by
// floor. All of it runs inside Run.step on the run's own dice.
import type { EnemyKind } from "../data/content";
import { CLIMB } from "../world/tower";
import type { Run } from "./run";
import type { Enemy } from "./types";

/** From which floor on each of them turns up (one of them is new on every floor of the first climb), how often, how many
 *  come together, how many places in the crowd one takes up, and the most of them in one room. */
export type Kin = { kind: EnemyKind; floor: number; weight: number; pack: number; cost: number; most: number; swarm?: boolean };
export const KIN: Kin[] = [
  { kind: "windup", floor: 1, weight: 3, pack: 3, cost: 1, most: 18, swarm: true },
  { kind: "ticker", floor: 2, weight: 2.2, pack: 2, cost: 1.5, most: 8, swarm: true },
  { kind: "yesterhound", floor: 4, weight: 1.5, pack: 1, cost: 2, most: 3 },
  { kind: "dancer", floor: 5, weight: 1.8, pack: 2, cost: 1.5, most: 5 }, // no swarm: she would stand there while the seconds run
  { kind: "turnback", floor: 6, weight: 1.8, pack: 1, cost: 2, most: 4 },
  { kind: "gnomon", floor: 8, weight: 1.2, pack: 1, cost: 4, most: 3 },
  { kind: "secondhand", floor: 9, weight: 0.8, pack: 1, cost: 2, most: 2 },
];
/** The large one: never part of the crowd. While it stands, the hours of the dial strike. */
export const REGULATOR_FROM = 5;
export const kinOn = (floor: number, swarm = false) => KIN.filter((k) => floor >= k.floor && (!swarm || k.swarm));
/** Who is new on this floor; the first climb only. */
export const debut = (floor: number): EnemyKind | null => (floor < CLIMB ? KIN.find((k) => k.floor === floor)?.kind ?? null : null);
/** How much of a crowd is clockwork: a little at the bottom, most of it further up. */
export const kinShare = (floor: number) => (floor < 1 ? 0 : floor < 4 ? 0.34 : floor < 8 ? 0.46 : 0.56);

// ---- the numbers the pictures need too
export const SPRING = 5.2, SLACK = 2.6; // the mouse: seconds wound, seconds lying there
export const THRUST = 62; // the sentry's bayonet
export const BITE = 3; // the hound: how long it holds somebody you were
export const LIE = 2.6, HEEL = 17; // the watch: how long it lies there, and how near a foot has to come
export const SHADE = 100; // how long the gnomon's shadow is
export const SPIN_R = 30; // the dancer's kick
export const BEAT = 1.35; // the Regulator

type Go = (run: Run, e: Enemy, tx: number, ty: number, speed: number, dt: number) => void;
const say = (run: Run, e: Enemy, text: string, color: string) => { if (run.particles.length < 820) run.particles.push({ x: e.x, y: e.y - e.r * 2 - 14, vx: 0, vy: -18, life: 0.9, max: 0.9, color, size: 1, kind: "text", text }); };
/** The clock everybody in the room goes by: the running stroke, or the time of the run where there is none. */
const clock = (run: Run) => (run.tower ? run.tower.t : run.time);
const still = (run: Run) => !run.moving && run.dashT <= 0;

/** One tick of one of them; false if it is not one of the Tower's. */
export function updateClockwork(run: Run, e: Enemy, dt: number, dist: number, speed: number, contact: () => void, go: Go): boolean {
  const px = run.px, py = run.py, tw = run.tower;
  switch (e.kind) {
    // Wind-Up Mouse. 1: wound, fast and all over the place, slower and slower; 2: run down, the key turns itself back.
    case "windup": {
      e.t -= dt;
      if (e.state !== 2) {
        if (e.state === 0) { e.state = 1; e.t = SPRING * (0.75 + (e.id % 5) * 0.09); }
        const k = Math.max(0.12, Math.min(1, e.t / 3)), a = Math.atan2(py - e.y, px - e.x) + Math.sin(e.life * 6.5 + e.id * 1.7) * 0.75;
        e.anim -= dt * 7 * (1 - k); // its feet slow down with the spring
        go(run, e, e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60, speed * k * 1.15, dt);
        contact();
        if (e.t <= 0) { e.state = 2; e.t = SLACK; }
      } else if (e.t <= 0) { e.state = 1; e.t = SPRING; run.sound?.play("scratch"); }
      return true;
    }
    // Tin Sentry. Moves on the full second only: three hops, and on the fourth tick the bayonet, down a line it has marked.
    case "ticker": {
      const n = Math.floor(clock(run)); e.t -= dt;
      if (n !== e.t2) {
        e.t2 = n; const beat = (n + e.id) % 4;
        if (e.state === 2) { // the thrust
          e.state = 3; e.t = 0.26; e.tell = false;
          const along = (px - e.x) * e.dx + (py - e.y) * e.dy, off = Math.abs((px - e.x) * e.dy - (py - e.y) * e.dx);
          if (along > -6 && along < THRUST && off < 11) run.hurtPlayer(e.def.damage * 1.5 * (e.elite ? 1.5 : 1), e);
          run.sound?.play("clink");
        } else if (beat === 2 && dist < 92) {
          const d = dist || 1; e.state = 2; e.t = 1; e.tell = true; e.dx = (px - e.x) / d; e.dy = (py - e.y) / d; e.face = e.dx > 0 ? 1 : -1;
          run.telegraphs.push({ x: e.x, y: e.y, r: 6, t: 0, max: 1, color: "#ff8a5a", own: e.id, line: { dx: e.dx, dy: e.dy, len: THRUST, w: 16 } });
        } else { e.state = 1; e.t = 0.24; }
      }
      if (e.state === 1) { if (e.t > 0) { if (dist > 24) go(run, e, px, py, speed, dt); contact(); } else e.state = 0; }
      else if (e.state === 3 && e.t <= 0) e.state = 0;
      e.anim = e.state === 1 ? 1 + (e.t2 ?? 0) % 2 * 2 : 0;
      return true;
    }
    // Yesterhound. Goes for whoever you were: holds one of them fast, and somebody held counts for nothing and does nothing.
    case "yesterhound": {
      e.t -= dt;
      const prey = tw?.selves.find((s) => s.n === e.t2);
      if (e.state === 2) { // it has one
        if (!prey || !tw || tw.state !== "stroke" || e.t <= 0) { e.state = 3; e.t = 2.4; e.tell = false; e.t2 = undefined; return true; }
        prey.held = 0.2; e.x += (prey.x - e.face * 9 - e.x) * Math.min(1, dt * 12); e.y += (prey.y + 1 - e.y) * Math.min(1, dt * 12);
        return true;
      }
      if (e.state === 3) { if (e.t <= 0) e.state = 0; go(run, e, px, py, speed * 0.3, dt); contact(); return true; } // out of breath
      if (tw && tw.selves.length && tw.state === "stroke") {
        let best: { n: number; x: number; y: number } | null = null, bd = 1e9;
        for (const s of tw.selves) { if (s.held > 0 && s.n !== e.t2) continue; const d = Math.hypot(s.x - e.x, s.y - e.y); if (d < bd) { bd = d; best = s; } }
        if (best) {
          e.t2 = best.n; go(run, e, best.x, best.y, speed, dt); contact();
          if (bd < 15 && e.cd <= 0) { e.state = 2; e.t = BITE; e.cd = 5; e.tell = true; e.face = best.x >= e.x ? 1 : -1; run.sound?.play("crack"); say(run, e, "GOTCHA", "#8ad8ff"); }
          return true;
        }
      }
      e.t2 = undefined; go(run, e, px, py, speed * 0.62, dt); contact(); // nobody to smell yet but you
      return true;
    }
    // Music-Box Dancer. Turns only while you stand still. Walk, and she is a figurine.
    case "dancer": {
      e.t -= dt;
      if (e.state === 2) {
        if (e.t > 0) return true;
        e.state = 3; e.t = 0.3; e.tell = false; e.cd = 1.5;
        if (dist < SPIN_R + 5) run.hurtPlayer(e.def.damage * 1.4 * (e.elite ? 1.5 : 1), e);
        return true;
      }
      if (e.state === 3) { if (e.t <= 0) e.state = 0; return true; }
      const m = (e.t2 = Math.max(0, Math.min(1, (e.t2 ?? 0) + (still(run) ? dt * 3.4 : -dt * 7))));
      e.state = m > 0.05 ? 1 : 0; e.anim -= dt * 7; if (m > 0.05) e.anim += dt * 13 * m;
      if (m <= 0.05) return true;
      go(run, e, px, py, speed * m, dt); if (m > 0.4) contact();
      if (dist < 25 && e.cd <= 0 && m > 0.6) { e.state = 2; e.t = 0.45; e.tell = true; run.telegraphs.push({ x: e.x, y: e.y, r: SPIN_R, t: 0, max: 0.45, color: "#ff9ad8", own: e.id }); }
      return true;
    }
    // Turnback. Falls once and winds itself back to where it was a while ago, unless somebody's heel stops it. Any of you will do.
    case "turnback": {
      e.t -= dt;
      if (e.state === 9) {
        if (e.t < LIE - 0.3) for (const p of tw ? tw.people() : [{ x: px, y: py }]) if (Math.hypot(p.x - e.x, (p.y - e.y) * 1.2) < HEEL) { e.state = 10; e.spawn = 0; run.sound?.play("break"); say(run, e, "STOPPED", "#ffe08a"); run.kill(e); return true; }
        if (e.t > 0) return true;
        run.particles.push({ x: e.x, y: e.y - 8, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#8ae0ff", size: 40, kind: "ring" }, { x: e.ax ?? e.x, y: (e.ay ?? e.y) - 8, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#8ae0ff", size: 52, kind: "ring" });
        e.x = e.ax ?? e.x; e.y = e.ay ?? e.y; e.state = 0; e.hp = e.max * 0.55; e.t2 = 1; e.cd = 1.2; run.sound?.play("inhale");
        return true;
      }
      if (e.state === 1) { // the lid is up: one note, in a ring
        if (e.t > 0) return true;
        e.state = 0; e.tell = false; e.cd = 4.2; run.ring(e.x, e.y, 62, 120, e.def.damage * (e.elite ? 1.5 : 1), null, "#ffd27a", { hostile: true, width: 5, src: e.kind }); run.sound?.play("jingle");
        return true;
      }
      // Where it was a while ago, twice over: dx, dy is on its way to becoming ax, ay.
      if (e.t <= 0) { e.ax = e.dx || e.x; e.ay = e.dy || e.y; e.dx = e.x; e.dy = e.y; e.t = 1.6; }
      go(run, e, px, py, speed, dt); contact();
      if (dist < 58 && e.cd <= 0) { e.state = 1; e.t = 0.6; e.tell = true; run.telegraphs.push({ x: e.x, y: e.y, r: 62, t: 0, max: 0.6, color: "#ffd27a", own: e.id }); }
      return true;
    }
    // Gnomon. The shadow it throws points where the big hand points, and it is cold in there.
    case "gnomon": {
      e.t2 = Math.min(1, (e.t2 ?? 0) + dt * 0.8);
      if (dist > 74) go(run, e, px, py, speed, dt); else e.face = px > e.x ? 1 : -1;
      contact();
      const a = shadowOf(run), ux = Math.cos(a), uy = Math.sin(a) * 0.8, l = Math.hypot(ux, uy), along = ((px - e.x) * ux + (py - e.y) * uy) / l, off = Math.abs((px - e.x) * uy - (py - e.y) * ux) / l;
      if (along > e.r && along < SHADE * e.t2 && off < 8) run.hurtPlayer(e.def.damage * (e.elite ? 1.5 : 1), e);
      return true;
    }
    // Second-Hand Dealer. Takes a second out of your stroke and runs. Whoever catches it gets them all back.
    case "secondhand": {
      e.t -= dt;
      if (e.state === 1) { // off with it
        const a = Math.atan2(e.y - py, e.x - px) + Math.sin(e.life * 2 + e.id) * 0.9;
        go(run, e, e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60, speed * 0.92, dt);
        if (e.t <= 0) e.state = 0;
        return true;
      }
      const a = Math.atan2(py - e.y, px - e.x) + Math.sin(e.life * 4 + e.id) * (dist > 60 ? 0.6 : 0.1);
      go(run, e, e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60, speed, dt);
      if (dist < e.r + 9 && e.cd <= 0 && run.dashT <= 0) {
        contact(); e.cd = 1.4; e.state = 1; e.t = 3.4;
        if (tw?.steal(1)) { e.loot++; run.sound?.play("slip"); say(run, e, "-1 SECOND", "#8af4ff"); }
      }
      return true;
    }
    // The Regulator. With every beat three hours of the dial light up, one step further each time, until it falls.
    case "regulator": {
      if (e.state === 0) { e.state = 1; e.t = BEAT; e.t2 = (e.id * 5) % 12; }
      if (dist > 46) go(run, e, px, py, speed, dt);
      contact(); e.t -= dt; e.tell = e.t < 0.3;
      if (e.t > 0) return true;
      e.t += BEAT; e.t2 = ((e.t2 ?? 0) + 1) % 12; run.sound?.play("tock");
      if (tw) for (let i = 0; i < 3; i++) tw.hours.call(e.t2 + i * 4, BEAT - 0.05, 0.1, { own: e.id, color: "#ff8a5a" });
      else run.ring(e.x, e.y, 90, 130, e.def.damage, null, "#ff8a5a", { hostile: true, width: 5, src: e.kind });
      return true;
    }
  }
  return false;
}
/** Every shadow in the room points the same way: along the big hand. */
export const shadowOf = (run: Run) => (run.tower ? run.tower.hand() : run.time * 0.5);

/** What a blow is worth right now: nothing on a watch that is winding itself back, double on a mouse that has run down. */
export const clockworkOpen = (e: Enemy) => (e.kind === "turnback" && e.state === 9 ? 0 : e.kind === "windup" && e.state === 2 ? 2 : 1);

/** Run.kill asks first. True: it does not die yet. */
export function clockworkFalls(run: Run, e: Enemy): boolean {
  if (e.kind === "turnback" && e.state < 9 && !e.t2) {
    e.state = 9; e.t = LIE; e.hp = 1; e.shield = null; e.burnT = e.poisonT = 0; e.tell = false; e.freeze = e.stun = 0; e.vx = e.vy = 0;
    if (e.ax === undefined || !e.ax) { e.ax = e.x; e.ay = e.y; }
    run.telegraphs = run.telegraphs.filter((t) => t.own !== e.id); say(run, e, "STEP ON IT", "#8ae0ff"); run.sound?.play("rattle");
    return true;
  }
  if (e.kind === "ticker" || e.kind === "dancer" || e.kind === "turnback") run.telegraphs = run.telegraphs.filter((t) => t.own !== e.id);
  if (e.kind === "secondhand" && e.loot > 0) { run.tower?.giveBack(e.loot); say(run, e, `+${e.loot} SECOND${e.loot > 1 ? "S" : ""}`, "#8affc0"); }
  if (e.kind === "regulator") { run.tower?.hours.hush(e.id); if (run.tower) run.onEvent("toast", "THE HOURS FALL SILENT"); }
  return false;
}
