// Three that came with rules 4, each a thing to do something with and not only something to shoot:
// - The Toll Collector puts a barrier across your way. Dash over it for nothing, or walk through and pay.
// - The Runaway Cart marks its lane and rolls. Whoever hits it hard enough before it stops sends it back through its friends.
// - Counted Sheep walk in single file. Whoever falls is closed up for; when the front falls, all of them stand still a moment.
// Part of the simulation: only the dice of the run, no clock, nothing of the picture.
import type { EnemyKind } from "../data/content";
import type { Run } from "./run";
import type { Enemy } from "./types";

export const NEW_FOES: readonly EnemyKind[] = ["tollman", "cart", "sheep"];
/** The barrier: how long it is, how long it stands, how many stand at once, what it asks, and what it does to empty pockets. */
export const BAR = { long: 116, time: 7, most: 4, caps: 3, hurt: 7, slow: 0.4 };
/** The cart: seconds of warning, of rolling, how fast, and which share of its health turns it round. */
export const CART = { warn: 0.65, roll: 1.05, speed: 235, back: 330, share: 0.16, lane: 240 };
/** The queue: the gap between two of them, and how long they stand when the front falls. */
export const QUEUE = { gap: 16, stand: 1.3, reach: 130, lost: 170 };
export type Bar = { x: number; y: number; dx: number; dy: number; t: number; owner: number; /** 0 while it comes down, 1 when it is down */ down: number; paid: number };

type Move = (e: Enemy, tx: number, ty: number, speed: number, dt: number) => void;
export class NewFoes {
  bars: Bar[] = [];
  private lx = 0; private ly = 0; private seen = false;
  constructor(private run: Run) {}
  /** After the player has moved, before the enemies do. */
  step(dt: number) {
    const { run } = this, alive = new Set<number>(); for (const e of run.enemies) if (!e.dead && e.kind === "tollman") alive.add(e.id);
    for (const b of this.bars) { b.t -= dt; b.down = Math.min(1, b.down + dt * 3.2); if (b.paid > 0) b.paid += dt; else if (!alive.has(b.owner)) b.t = Math.min(b.t, 0.35); }
    if (this.seen && this.bars.length) for (const b of this.bars) if (b.down >= 1 && !b.paid && b.t > 0.35 && this.crossed(b)) this.toll(b);
    this.bars = this.bars.filter((b) => b.t > 0 && b.paid < 0.5); this.lx = run.px; this.ly = run.py; this.seen = true;
    this.line();
  }
  /** Did the last step of the player go through the bar? A jump by a door or a blink does not count. */
  private crossed(b: Bar) {
    const { run } = this, side = (x: number, y: number) => (x - b.x) * b.dy - (y - b.y) * b.dx, a = side(this.lx, this.ly), c = side(run.px, run.py);
    if (a === 0 || a > 0 === c > 0 || Math.hypot(run.px - this.lx, run.py - this.ly) > 40) return false;
    const k = a / (a - c), x = this.lx + (run.px - this.lx) * k, y = this.ly + (run.py - this.ly) * k; return Math.abs((x - b.x) * b.dx + (y - b.y) * b.dy) <= BAR.long / 2;
  }
  private toll(b: Bar) {
    const { run } = this; if (run.dashT > 0 || run.lift > 0.1 || run.iframes > 0) return; // over it, not through it
    b.paid = 0.001; const pays = run.caps >= BAR.caps;
    if (pays) { run.caps -= BAR.caps; run.sound?.play("coin"); } else { const was = run.src; run.src = "tollman"; run.hurtPlayer(BAR.hurt); run.src = was; run.root = Math.max(run.root, BAR.slow); }
    run.particles.push({ x: run.px, y: run.py - 40, vx: 0, vy: -20, life: 0.9, max: 0.9, color: pays ? "#ffd25c" : "#ff8a8a", size: 1, kind: "text", text: pays ? `TOLL -${BAR.caps}` : "NO CAPS", big: true });
  }
  /** Whoever joins the line: the last one in reach that nobody stands behind yet. */
  private line() {
    const all = this.run.enemies.filter((e) => e.kind === "sheep" && !e.dead); if (!all.length) return; const by = new Map(all.map((e) => [e.id, e]));
    for (const e of all) { const o = e.lead !== undefined && e.lead >= 0 ? by.get(e.lead) : undefined; if (o && Math.hypot(o.x - e.x, o.y - e.y) > QUEUE.lost) e.lead = undefined; } // out of sight: find another line
    for (const e of all) if (e.lead !== undefined && e.lead >= 0 && !by.has(e.lead)) this.closeUp(e, by);
    if (!all.some((e) => e.lead === undefined)) return;
    const taken = new Set(all.map((e) => e.lead)), behind = (o: Enemy, e: Enemy) => { for (let q: Enemy | undefined = o, i = 0; q && i < 80; i++) { if (q === e) return true; q = q.lead !== undefined ? by.get(q.lead) : undefined; } return false; };
    for (const e of all) if (e.lead === undefined) {
      let best: Enemy | null = null, d0 = QUEUE.reach; for (const o of all) { if (o === e || o.lead === undefined || taken.has(o.id) || behind(o, e)) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < d0) { d0 = d; best = o; } }
      e.lead = best ? best.id : -1; taken.add(e.lead);
    }
  }
  /** The one in front is gone. Behind a gap they close up; at the front everybody stops and looks who is next. */
  private closeUp(e: Enemy, by: Map<number, Enemy>) {
    const ahead = this.gone.get(e.lead!); let lead = ahead?.lead ?? -1; for (let i = 0; i < 40 && lead >= 0 && !by.has(lead); i++) lead = this.gone.get(lead)?.lead ?? -1;
    e.lead = lead; if (lead >= 0) return;
    let q: Enemy | undefined = e; for (let i = 0; q && i < 40; i++) { q.stun = Math.max(q.stun, QUEUE.stand); const id: number = q.id; q = [...by.values()].find((o) => o.lead === id); }
    if (this.run.time - this.shout < 0.8) return; this.shout = this.run.time;
    this.run.particles.push({ x: e.x, y: e.y - 30, vx: 0, vy: -16, life: 0.9, max: 0.9, color: "#f2e6c8", size: 1, kind: "text", text: "NEXT!", big: false });
  }
  private shout = -9;
  private gone = new Map<number, { lead: number }>();
  /** Called for every enemy that falls. */
  fell(e: Enemy) { if (e.kind === "sheep") { this.gone.set(e.id, { lead: e.lead ?? -1 }); if (this.gone.size > 400) this.gone.delete(this.gone.keys().next().value!); } }
  /** Called with every hit: enough of them turn a cart round while it warns or rolls. */
  struck(e: Enemy, dmg: number) {
    if (e.hp <= 0 || (e.state !== 1 && e.state !== 2)) return; e.loot += dmg; if (e.loot < e.max * CART.share) return;
    const { run } = this, d = Math.hypot(e.x - run.px, e.y - run.py) || 1; e.state = 4; e.t = CART.roll; e.tell = false; e.dx = (e.x - run.px) / d; e.dy = (e.y - run.py) / d; e.loot = 0; this.ran.set(e.id, new Set([e.id]));
    run.sound?.play("break"); run.particles.push({ x: e.x, y: e.y - 26, vx: 0, vy: -20, life: 0.7, max: 0.7, color: "#ffd25c", size: 1, kind: "text", text: "RETURN TO SENDER", big: false });
  }
  private ran = new Map<number, Set<number>>();
  /** One step of one of the three; `false` for everybody else. */
  update(e: Enemy, dt: number, speed: number, dist: number, move: Move, contact: () => void): boolean {
    const { run } = this, px = run.px, py = run.py;
    if (e.kind === "tollman") {
      const want = 135; if (e.state === 0) {
        if (dist > want + 25) move(e, px, py, speed, dt); else if (dist < want - 45) move(e, e.x * 2 - px, e.y * 2 - py, speed, dt);
        contact(); if (e.cd <= 0 && dist < 230 && this.bars.length < BAR.most && !this.bars.some((b) => b.owner === e.id)) { e.state = 1; e.t = 0.7; e.tell = true; }
      } else if ((e.t -= dt) <= 0) {
        // across the way the player is walking, or between the two of them when he stands
        const dx = run.moving ? run.aimX : (e.x - px) / (dist || 1), dy = run.moving ? run.aimY : (e.y - py) / (dist || 1), at = run.moving ? 62 : 48, x = px + dx * at, y = py + dy * at;
        e.state = 0; e.tell = false; e.cd = 6.5; if (this.bars.length < BAR.most && run.col.clearLine(px, py - 4, x, y - 4)) { this.bars.push({ x, y, dx: -dy, dy: dx, t: BAR.time, owner: e.id, down: 0, paid: 0 }); run.sound?.play("thunk"); } else e.cd = 1.2;
      }
      return true;
    }
    if (e.kind === "cart") {
      if (e.state === 0) {
        move(e, px, py, speed, dt); contact();
        if (e.cd <= 0 && dist < 190 && run.col.clearLine(e.x, e.y - 4, px, py - 4)) { e.state = 1; e.t = CART.warn; e.tell = true; e.loot = 0; e.dx = (px - e.x) / (dist || 1); e.dy = (py - e.y) / (dist || 1); e.face = e.dx > 0 ? 1 : -1; run.telegraphs.push({ x: e.x, y: e.y, r: 7, t: 0, max: CART.warn, color: "#ff5a4a", line: { dx: e.dx, dy: e.dy, len: CART.lane, w: 16 }, own: e.id }); }
      } else if (e.state === 1) { if ((e.t -= dt) <= 0) { e.state = 2; e.t = CART.roll; e.tell = false; } }
      else if (e.state === 2 || e.state === 4) {
        const v = e.state === 4 ? CART.back : CART.speed, ox = e.x, oy = e.y; e.t -= dt; run.col.move(e, e.dx * v * dt, e.dy * v * dt, e.r * 0.6); e.face = e.dx > 0 ? 1 : -1;
        if (e.state === 2) contact(); else this.bowl(e);
        if (e.t <= 0 || Math.hypot(e.x - ox, e.y - oy) < v * dt * 0.3) { e.state = 3; e.t = 0.9; this.ran.delete(e.id); } // out of breath, or into a wall
      } else if ((e.t -= dt) <= 0) { e.state = 0; e.cd = 2.6; e.loot = 0; }
      return true;
    }
    if (e.kind === "sheep") {
      const ahead = e.lead !== undefined && e.lead >= 0 ? run.enemies.find((o) => o.id === e.lead && !o.dead) : undefined;
      if (!ahead) move(e, px, py, speed, dt); else { const d = Math.hypot(ahead.x - e.x, ahead.y - e.y); if (d > QUEUE.gap) move(e, ahead.x, ahead.y, speed * (d > QUEUE.gap * 2 ? 1.5 : 1.1), dt); else e.face = ahead.face; }
      contact(); return true;
    }
    return false;
  }
  /** A cart on its way back goes through everybody once. */
  private bowl(e: Enemy) {
    const { run } = this, hit = this.ran.get(e.id); if (!hit) return; const was = run.src; run.src = "cart";
    run.eachEnemyNear(e.x, e.y, 26, (o) => { if (hit.has(o.id) || o.dead || Math.hypot(o.x - e.x, o.y - e.y) > e.r + o.r + 4) return; hit.add(o.id); run.dealDamage(o, 34 * (1 + run.wave * 0.16), null, { knock: 190, kx: e.dx, ky: e.dy, stun: 0.5, noCrit: true }); });
    run.src = was;
  }
}
/** Which picture of its move one of them shows; -1 while it walks (game/render). */
export function newPose(e: Enemy): number {
  if (e.kind === "tollman") return e.state === 1 ? (e.t > 0.4 ? 0 : 1) : e.cd > 5.8 ? 2 : e.cd > 5.3 && e.life > 6 ? 3 : -1;
  if (e.kind === "cart") return e.state === 1 ? (e.t > CART.warn * 0.5 ? 0 : 1) : e.state === 2 ? 2 : e.state >= 3 ? 3 : -1;
  if (e.kind === "sheep") return e.stun > 0 && e.lead === -1 ? (Math.floor(e.stun * 3) & 1) : -1;
  return -1;
}
