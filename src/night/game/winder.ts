// Perpetua, who winds the clock up every night: the keeper of the twelfth stroke. A snail with the mainspring for a shell
// and the great key in her hands. She fights with the dial itself: whole quarters strike where she points, the hours run
// round like a tune, the big hand turns when she turns it, and what you did to her in the last few seconds she takes back,
// unless somebody stands where she was. Runs on the boss engine (game/bosses); the Tower ticks her memory.
import type { Run } from "./run";
import type { Enemy } from "./types";
import { chase, charge, slam, wave, type BossDef, type Ctx } from "./bosses";
import { hourOf } from "./hours";

export const MEMORY = 5, STOP_R = 25; // how far back she goes, seconds; how near to that spot you have to be
/** Where she will be again when the key has turned. stopped: somebody stands there. */
export type Recall = { x: number; y: number; hp: number; t: number; max: number; hold: number; stopped: boolean; own: number };
type Past = { t: number; x: number; y: number; hp: number };
const past = new WeakMap<Enemy, Past[]>();

/** Every tick of her hall (game/tower): she remembers, and somebody may stand on her memory. */
export function windWinder(run: Run, e: Enemy, dt: number) {
  const tw = run.tower!; let list = past.get(e); if (!list) past.set(e, (list = []));
  const last = list[list.length - 1]; if (!last || run.time - last.t >= 0.25) list.push({ t: run.time, x: e.x, y: e.y, hp: e.hp });
  while (list.length > 1 && run.time - list[1].t >= MEMORY) list.shift();
  const r = tw.recall; if (!r) return;
  r.t += dt; if (e.dead || e.state === 9 || r.t > r.max + 1.2) { tw.recall = null; return; }
  if (r.stopped) return;
  r.hold = tw.people().some((p) => Math.hypot(p.x - r.x, (p.y - r.y) * 1.2) < STOP_R) ? r.hold + dt : Math.max(0, r.hold - dt * 2);
  if (r.hold > 0.3) { r.stopped = true; run.sound?.play("crack"); run.particles.push({ x: r.x, y: r.y - 10, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#8affa0", size: 90, kind: "ring" }); }
}

/** The quarter of the dial somebody stands in, struck as a whole. */
function quarter(c: Ctx, h: number, delay: number, k: number) { const tw = c.run.tower; if (tw) for (let i = -1; i <= 1; i++) tw.hours.call(h + i, delay, k, { own: c.e.id, color: c.col, src: c.e.kind }); }
const mine = (c: Ctx) => (c.run.tower ? hourOf(c.run.tower.dial, c.run.px, c.run.py).h : 0);
const share = (c: Ctx, k: number) => k * (c.p2 ? 1.2 : 1);

/** Rolled up in her own spring, from wall to wall; every roll is marked before it starts. */
function roll(c: Ctx, left: number) {
  const { run, e } = c; if (e.dead || e.state === 9) return;
  const len = 290, speed = c.p2 ? 520 : 440, ang = Math.atan2(run.py - e.y, run.px - e.x);
  charge({ ...c, ang }, 0.17, len, speed);
  if (left > 1) run.later(len / speed + 0.08, () => {
    if (e.dead || e.state === 9) return;
    e.state = 2; e.t = 1; const a = Math.atan2(run.py - e.y, run.px - e.x);
    run.telegraphs.push({ x: e.x, y: e.y, r: 8, t: 0, max: 0.5, color: c.col, own: e.id, line: { dx: Math.cos(a), dy: Math.sin(a), len, w: 34 } });
    run.later(0.5, () => { if (e.dead || e.state === 9) return; charge({ ...c, ang: a }, 0.17, len, speed); if (left > 2) run.later(len / speed + 0.08, () => roll(c, left - 2)); });
  });
}

export const WINDER: BossDef = {
  color: "#ffb04a", phase2: "SHE HAS WOUND IT TOO FAR", voice: ["tock", "slam"],
  moves: [
    // 0: she points with the key, and the quarter you are standing in strikes. Later on the one across follows.
    { name: "Quarter Past", at: "any", windup: 0.8, tele: (c, wind) => quarter(c, mine(c), wind + 0.35, share(c, 0.15)), go: (c) => {
      if (c.p2) quarter(c, mine(c), 0.95, share(c, 0.14));
      if (!c.run.tower) slam(c.run, c.run.px, c.run.py, 46, c.hit(0.15), 0.8, c.col);
      return 0.8;
    } },
    // 1: all twelve, one after the other, round the dial. Walk with them, or step over behind them.
    { name: "Strike Twelve", at: "mid", windup: 0.8, p1: true, go: (c) => {
      const tw = c.run.tower, dir = c.run.rng.chance(0.5) ? 1 : -1, h = mine(c) - dir * 3;
      if (tw) for (let i = 0; i < 12; i++) tw.hours.call(h + dir * i, 0.7 + i * 0.17, 0.15, { own: c.e.id, color: c.col, src: c.e.kind, w: 0.55 }); else chase(c, 3, 0.5, 30, 0.7, 0.15, c.col);
      return 1.7;
    } },
    // 2: into the shell, and off.
    { name: "Unwinding", at: "far", windup: 0.75, tele: (c, wind) => { c.run.telegraphs.push({ x: c.e.x, y: c.e.y, r: 8, t: 0, max: wind + 0.05, color: c.col, own: c.e.id, line: { dx: Math.cos(c.ang), dy: Math.sin(c.ang), len: 290, w: 34 } }); }, go: (c) => {
      const { run, e } = c, len = 290, speed = c.p2 ? 520 : 440; charge(c, 0.17, len, speed); // the first one goes where it was marked
      run.later(len / speed + 0.08, () => { if (e.dead || e.state === 9) return; e.state = 2; e.t = 0.6; const a = Math.atan2(run.py - e.y, run.px - e.x); run.telegraphs.push({ x: e.x, y: e.y, r: 8, t: 0, max: 0.5, color: c.col, own: e.id, line: { dx: Math.cos(a), dy: Math.sin(a), len, w: 34 } }); run.later(0.5, () => { if (!e.dead && e.state !== 9) charge({ ...c, ang: a }, 0.17, len, speed); }); if (c.p2) run.later(0.5 + len / speed + 0.08, () => roll(c, 1)); });
      return 0.6;
    } },
    // 3: she winds up a handful of mice.
    { name: "Small Works", at: "any", windup: 0.9, p1: true, go: (c) => {
      const run = c.run, up = run.enemies.filter((q) => q.kind === "windup" && !q.dead).length;
      for (let i = 0; i < Math.min(5, 9 - up); i++) { const a = (i / 5) * Math.PI * 2, x = c.e.x + Math.cos(a) * 46, y = c.e.y + Math.sin(a) * 34; run.addEnemy("windup", x, y); }
      wave(c, 0.09, c.col, 110, 150); return 0.8;
    } },
    // 4: the key turns the other way: back to where she was, and how. Stand there first and it jams.
    { name: "Take It Back", at: "any", windup: 1.7, tele: (c, wind) => {
      // Of all the places she was in the last seconds, the one furthest from you: getting there first is the game.
      const tw = c.run.tower, far = (q: Past) => Math.hypot(q.x - c.run.px, q.y - c.run.py); let p: Past | undefined; for (const q of past.get(c.e) ?? []) if (!p || far(q) > far(p)) p = q;
      if (!tw || !p || far(p) < 60) return; // she has not been anywhere
      // The ring of fire closes: a place outside it is moved in, or nobody could stand there.
      const a = c.run.arena, off = a ? Math.hypot(p.x - a.x, p.y - a.y) : 0, k = a && off > a.r - 34 ? Math.max(0, a.r - 34) / off : 1;
      tw.recall = { x: a ? a.x + (p.x - a.x) * k : p.x, y: a ? a.y + (p.y - a.y) * k : p.y, hp: p.hp, t: 0, max: wind, hold: 0, stopped: false, own: c.e.id };
    }, go: (c) => {
      const { run, e } = c, tw = run.tower, r = tw?.recall; if (!tw || !r) { wave(c, 0.1, c.col); return 0.6; }
      tw.recall = null;
      if (r.stopped) { tw.jammed++; run.particles.push({ x: e.x, y: e.y - 60, vx: 0, vy: -14, life: 1.4, max: 1.4, color: "#8affa0", size: 1, kind: "text", text: "JAMMED", big: true }); run.sound?.play("break"); run.shake = 0.6; run.dealDamage(e, e.max * 0.02 / Math.max(0.2, run.stats.damage), null, { noCrit: true }); return 3.2; }
      for (const [x, y] of [[e.x, e.y], [r.x, r.y]]) run.particles.push({ x, y: y - 20, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#8ae0ff", size: 120, kind: "ring" });
      e.x = r.x; e.y = r.y; e.hp = Math.min(e.max * (c.p2 ? 0.5 : 1), Math.max(e.hp, Math.min(r.hp, e.hp + e.max * 0.06))); run.sound?.play("inhale"); wave(c, 0.12, "#8ae0ff", 130, 190);
      return 0.7;
    } },
    // 5: she puts the key on the axle and turns the hands herself. Near the middle they are slow.
    { name: "Turn the Hands", at: "any", windup: 1.1, p2: true, tele: (c, wind) => c.run.tower?.crank(wind + 0.1, 3.4, (c.run.rng.chance(0.5) ? 1 : -1) * 1.55, share(c, 0.14), c.e.kind), go: (c) => { if (!c.run.tower) chase(c, 4, 0.4, 30, 0.7, 0.14, c.col); return 1.2; } },
    // 6: one of the people you were gets wound the wrong way round.
    { name: "Old Company", at: "any", windup: 0.9, p2: true, go: (c) => {
      const tw = c.run.tower, free = tw?.selves.filter((s) => s.turned <= 0) ?? [];
      if (free.length) { const s = c.run.rng.pick(free); s.turned = 9; c.run.particles.push({ x: s.x, y: s.y - 12, vx: 0, vy: 0, life: 0.6, max: 0.6, color: "#ff4a6a", size: 80, kind: "ring" }); c.run.onEvent("toast", "ONE OF YOU HAS CHANGED SIDES"); }
      else quarter(c, mine(c) + 6, 1, share(c, 0.14));
      quarter(c, mine(c), 0.9, share(c, 0.13)); return 0.7;
    } },
    // 7: every hour but one. Twice, and the free one moves.
    { name: "One Hour Left", at: "any", windup: 1, p2: true, tele: (c, wind) => gap(c, wind + 0.75), go: (c) => { c.run.later(0.75, () => { if (!c.e.dead && c.e.state !== 9) gap(c, 1.35); }); return 2.2; } },
  ],
  shift: (c) => { const tw = c.run.tower; if (!tw) return; tw.hours.hush(); tw.recall = null; for (const e of c.run.enemies) if (e.kind === "windup" && !e.dead) { e.state = 1; e.t = 6; } },
};
/** All twelve but a gap of two hours, no further than a quarter from where you stand. */
function gap(c: Ctx, delay: number) {
  const tw = c.run.tower; if (!tw) return; const free = Math.round(mine(c)) + (c.run.rng.chance(0.5) ? 1 : -1) * c.run.rng.pick([2, 3]);
  for (let h = 0; h < 12; h++) if (h !== ((free % 12) + 12) % 12 && h !== (((free + 1) % 12) + 12) % 12) tw.hours.call(h, delay, share(c, 0.15), { own: c.e.id, color: c.col, src: c.e.kind, from: 0.05, to: 1.02 });
}
