// One mechanic of its own per keeper (rules 4). Everything is called from the fight itself, in the city, in nights under
// rules 4 only, so a mechanic never has to ask for the rules. What it wants to remember goes into `e.boss.own` (plain
// numbers); dice are `run.rng` and nothing else. The picture belongs in gfx/mechanicart, by the same key.
//
//   begin  the keeper stands in his ring and the intro is over
//   step   every tick while he lives, before his own brain
//   busy   true while the mechanic has him: his own brain rests this tick, nothing else does
//   guard  what a hit on him is worth right now, 1 without it
//   turn   he turned to phase two, or took over from a fallen partner
//   fall   he fell (run.arena is still there)
//
// They are all built the same way: he does something only he would do, one can see what, and whoever answers it right
// stops him for a moment (airs.daze). Whoever does not pays, but never more than one of his ordinary blows. Two keepers
// at once already have a game of their own, taking turns, so a mechanic waits until one of them has fallen.
import type { EnemyKind } from "../data/content";
import { daze, tideComes } from "./airs";
import { overHead } from "./bosses";
import { nearFloor } from "./ringspot";
import type { Run } from "./run";
import type { Enemy } from "./types";

export type Mechanic = {
  /** Its name, called out when it starts. */ name: string;
  /** What the name card says about it, one short line. */ read: string;
  begin?(run: Run, e: Enemy): void; step?(run: Run, e: Enemy, dt: number): void; busy?(run: Run, e: Enemy): boolean; guard?(run: Run, e: Enemy): number;
  turn?(run: Run, e: Enemy): void; fall?(run: Run, e: Enemy): void;
};

// ---- numbers of the rules
export const FIRST = 7, AGAIN = 17;
export const CHEESE = { reach: 20, eat: 1.1, heal: 0.03, gift: 0.05, dazed: 2 };
export const LEASH = { warn: 0.9, r: 30, long: 96, pull: 0.9, time: 6, share: 0.14, dazed: 2.2 };
export const SAFE = { follow: 2, lock: 0.75, r: 36, share: 0.2, caps: 10, lies: 4, dazed: 2.5 };
export const LIDS = { far: 88, quiet: 0.8, time: 2.7, stand: 20, r: 54, share: 0.18, dazed: 2.4 };
export const STARE = { warn: 1, look: 1.2, still: 24, share: 0.12, dazed: 1.8 };
export const SHIELD = { time: 7.5, half: 1.05, turn: 1.05, front: 0.15, back: 1.35 };
export const CUPS = { gap: 78, show: 1.2, swap: 0.52, swaps: 3, pick: 1.7, reach: 26, share: 0.14, dazed: 2.6 };
export const BELT = { warn: 1, time: 11, wide: 58, speed: 64, press: 42, every: 2.8, share: 0.18, dazed: 2.4 };
export const LANTERN = { far: 120, reach: 20, waits: 9, lit: 4.5, more: 1.3 };
export const ROOM = { warn: 1.7, time: 9, every: 1, share: 0.05, key: 20, dazed: 2.2 };

type Own = Record<string, number>;
const own = (e: Enemy): Own => (e.boss!.own ??= {});
/** The same measure his ordinary blows have (bosses.runBoss). */
const share = (run: Run, e: Enemy, k: number) => (run.stats.maxHp * k * (e.boss!.phase > 0 ? 1.45 : 1) * (1 + run.wave * 0.012)) / (1 + run.wave * 0.035);
const near = (run: Run, x: number, y: number, r: number) => Math.hypot(run.px - x, run.py - y) < r;
const say = (run: Run, x: number, y: number, text: string, color: string, big = true) => { run.particles.push({ x, y, vx: 0, vy: -9, life: 1.5, max: 1.5, color, size: 1, kind: "text", text, big }); };
/** A place in the ring. From rules 5 on one that high water and the kettle leave dry too: what has to be reached can always be reached. */
const floor = (run: Run, x: number, y: number, edge = 36) => nearFloor(run.col, x, y, run.arena!, edge + (run.rules >= 5 ? Math.max(run.arena!.air?.rise ?? 0, run.arena!.kettle?.by ?? 0) : 0)) ?? { x: run.arena!.x, y: run.arena!.y };
/** Moves somebody along, walls and all. The player is never carried into the border: it costs life there. */
const carry = (run: Run, who: Enemy | null, dx: number, dy: number) => { if (who) { run.col.move(who, dx, dy, who.r * 0.6); return; } const p = { x: run.px, y: run.py }; run.walk(p, dx, dy, 5); const a = run.arena; if (a) { const was = Math.hypot(run.px - a.x, run.py - a.y), d = Math.hypot(p.x - a.x, p.y - a.y); if (d > was && d > run.arenaRadius() - 14) return; } run.px = p.x; run.py = p.y; };
/** On his way to a place, nothing else in mind. True when he is there. */
function walk(run: Run, e: Enemy, x: number, y: number, speed: number, dt: number, close = 6) {
  const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d <= close) return true;
  const k = Math.min(d, speed * dt) / d; if (e.def.flying) { e.x += dx * k; e.y += dy * k; } else run.walls.move(e, dx * k, dy * k, e.r * 0.5); if (Math.abs(dx) > 2) e.face = dx > 0 ? 1 : -1; return false;
}
/** Every game of a keeper that somebody won tonight, once each. For the book after the night only: nothing in here reads it. */
const won = new WeakMap<Run, Set<Own>>();
export const outwitted = (run: Run) => won.get(run)?.size ?? 0;
const win = (run: Run, o: Own) => { const l = won.get(run); if (l) l.add(o); else won.set(run, new Set([o])); };
/** He was fooled. */
const fooled = (run: Run, e: Enemy, secs: number, line: string, color: string) => { win(run, own(e)); e.boss!.dazed = 0; daze(run, e, secs); say(run, e.x, e.y - overHead(e), line, color); run.shake = Math.max(run.shake, 0.5); run.sound?.play("c:own:win"); };

/** The frame all of them share: when one starts, that it stops when he changes, and that only one runs at a time. */
function game(name: string, read: string, g: { every?: number; start(run: Run, e: Enemy, o: Own): boolean | void; run(run: Run, e: Enemy, o: Own, dt: number): void; busy?(o: Own): boolean; guard?(run: Run, e: Enemy, o: Own): number }): Mechanic {
  const stop = (run: Run, e: Enemy) => { const o = own(e); if (o.on && o.hid) e.boss!.inv = 0; e.boss!.own = { n: run.time + 5, times: o.times ?? 0 }; };
  return {
    name, read,
    begin(run, e) { e.boss!.own = { n: run.time + FIRST, times: 0 }; },
    step(run, e, dt) {
      const o = e.boss?.own; if (!o || o.n === undefined || !run.arena || run.bossIntro > 0) return;
      if (run.duo && !run.duo.fell) { o.n = Math.max(o.n, run.time + 3); return; }
      if (o.on) { o.t += dt; g.run(run, e, o, dt); if (!o.on) e.boss!.own = { n: run.time + (g.every ?? AGAIN) * (e.boss!.phase > 0 ? 0.85 : 1), times: o.times }; return; }
      if (run.time < o.n || e.state !== 0 || (e.boss!.inv ?? 0) > 0 || run.time < (e.boss!.stars ?? 0)) return;
      const next: Own = { n: o.n, on: 1, t: 0, times: (o.times ?? 0) + 1 };
      if (g.start(run, e, next) === false) { o.n = run.time + 0.5; return; }
      e.boss!.own = next; e.cd = Math.max(e.cd, 0.8); say(run, e.x, e.y - overHead(e), name.toUpperCase(), "#fff0a8"); run.sound?.play("c:own:start");
    },
    busy: (_run, e) => { const o = e.boss?.own; return !!o?.on && !!g.busy?.(o); },
    guard: (run, e) => { const o = e.boss?.own; return o?.on && g.guard ? g.guard(run, e, o) : 1; },
    turn: stop, fall: stop,
  };
}

export const MECHANICS: Partial<Record<EnemyKind, Mechanic>> = {
  // A cheese lies between the two of you. He forgets everything else. So does whoever takes it from under his nose.
  ratking: game("Midnight Snack", "He drops everything for cheese. Get to it first.", {
    start(run, e, o) {
      const a = Math.atan2(run.py - e.y, run.px - e.x) + (run.rng.chance(0.5) ? 1 : -1) * run.rng.range(1, 1.5), mx = (run.px + e.x) / 2, my = (run.py + e.y) / 2, p = floor(run, mx + Math.cos(a) * 110, my + Math.sin(a) * 110); o.x = p.x; o.y = p.y;
    },
    run(run, e, o, dt) {
      if (o.t < 0.7) return; // it has to land first
      if (!o.eat && near(run, o.x, o.y, CHEESE.reach)) { if (run.rules < 5 || !run.law?.has("lives")) run.hp = Math.min(run.stats.maxHp, run.hp + run.stats.maxHp * CHEESE.gift); fooled(run, e, CHEESE.dazed, "MY CHEESE!", "#ffd25c"); o.on = 0; return; }
      if (o.eat) { if ((o.eat += dt) > CHEESE.eat) { e.hp = Math.min(e.max, e.hp + e.max * CHEESE.heal); say(run, e.x, e.y - e.r * 2 - 30, "BURP", "#8cf05a"); run.sound?.play("c:own:lose"); o.on = 0; } return; }
      if (walk(run, e, o.x, o.y, e.def.speed * 1.25, dt, 10)) o.eat = 0.01; else if (o.t > 9) o.on = 0;
    },
    busy: () => true,
  }),
  // A rope round the neck. It holds until somebody pulls longer than he can.
  dogcatcher: game("On the Leash", "Caught? Walk away from him until the leash snaps.", {
    start(run, _e, o) { o.x = run.px; o.y = run.py; },
    run(run, e, o, dt) {
      if (!o.tied) {
        if (o.t < LEASH.warn) return; if (!near(run, o.x, o.y, LEASH.r)) { o.on = 0; return; }
        o.tied = 1; o.t = 0; o.pull = 0; run.sound?.play("c:own:tie"); run.onEvent("toast", "ON THE LEASH: PULL UNTIL IT SNAPS"); return;
      }
      const dx = run.px - e.x, dy = run.py - e.y, d = Math.hypot(dx, dy) || 1, over = d - LEASH.long;
      if (over > 0) { carry(run, null, (-dx / d) * over, (-dy / d) * over); o.pull += dt * (run.dashT > 0 ? 3 : 1); } else o.pull = Math.max(0, o.pull - dt * 0.4);
      if (o.pull >= LEASH.pull) { fooled(run, e, LEASH.dazed, "SNAP!", "#5af0ff"); o.on = 0; return; }
      if (o.t < LEASH.time) return;
      run.hurtPlayer(share(run, e, LEASH.share), e); run.sound?.play("c:own:lose"); o.on = 0;
    },
    busy: (o) => !o.tied,
  }),
  // His own safe, on its way down. It looks for you, and it does not care who stands there in the end.
  fatcat: game("The Safe", "The shadow follows you. Stand by him when it stops, then step out.", {
    start(run, _e, o) { o.x = run.px; o.y = run.py; },
    run(run, e, o, dt) {
      const at = SAFE.follow + SAFE.lock;
      if (o.t < SAFE.follow) { const k = Math.min(1, dt * 3.4); o.x += (run.px - o.x) * k; o.y += (run.py - o.y) * k; return; }
      if (o.t < at) return;
      if (!o.down) {
        o.down = 1; run.shake = 1; run.sound?.play("c:own:drop"); run.burst(o.x, o.y - 4, "#c8b890", 14, 120, "smoke");
        const got = Math.hypot(e.x - o.x, e.y - o.y) < SAFE.r + e.r * 0.5; if (near(run, o.x, o.y, SAFE.r)) run.hurtPlayer(share(run, e, SAFE.share), { x: o.x, y: o.y });
        if (got) { fooled(run, e, SAFE.dazed, "MY MONEY!", "#ffd25c"); for (let i = 0; i < SAFE.caps; i++) { const a = (i / SAFE.caps) * Math.PI * 2; run.drop("caps", o.x + Math.cos(a) * 30, o.y + Math.sin(a) * 22, 1); } }
      }
      if (o.t > at + SAFE.lies) o.on = 0;
    },
  }),
  // Down one hole and up another. A lid with somebody on it does not open.
  gatorking: game("Three Lids", "He dives. Stand on the lid that rattles.", {
    start(run, e, o) {
      const a = run.rng.range(0, Math.PI * 2); for (let i = 0; i < 3; i++) { const w = a + (i / 3) * Math.PI * 2, p = floor(run, run.px + Math.cos(w) * LIDS.far, run.py + Math.sin(w) * LIDS.far * 0.85); o[`x${i}`] = p.x; o[`y${i}`] = p.y; }
      o.lid = run.rng.int(3); o.hid = 1; e.boss!.inv = 0.1; run.burst(e.x, e.y - 6, "#6ad8a0", 18, 130, "glow");
    },
    run(run, e, o, dt) {
      const x = o[`x${o.lid}`], y = o[`y${o.lid}`], b = e.boss!;
      if (o.t < LIDS.time) { b.inv = Math.max(b.inv ?? 0, dt * 2); if (o.t > 0.4) { e.x = x; e.y = y; } return; }
      b.inv = 0; o.hid = 0; o.on = 0; run.shake = 1;
      if (near(run, x, y, LIDS.stand)) { const p = floor(run, x + 46, y, 24); e.x = p.x; e.y = p.y; fooled(run, e, LIDS.dazed, "BONK!", "#6ad8a0"); return; }
      run.explode(x, y, LIDS.r, share(run, e, LIDS.share), null, true); run.sound?.play("c:own:lose");
    },
    busy: () => true,
  }),
  // The whole flock turns its head. Nobody has ever been pecked for standing still.
  pigeonqueen: game("Statue", "When the eye opens, stand still.", {
    // Only with nothing in the air: standing still must always be the right answer.
    start: (run) => (run.rules < 5 || !tideComes(run.arena?.air, STARE.warn + STARE.look + 0.2)) && !run.telegraphs.length && !run.shots.some((s) => s.hostile) && !run.rings.some((r) => r.hostile),
    run(run, e, o, dt) {
      const moved = o.px === undefined ? 0 : Math.hypot(run.px - o.px, run.py - o.py) / dt; o.px = run.px; o.py = run.py;
      if (o.t < STARE.warn) return;
      if (o.t > STARE.warn + 0.12 && moved > STARE.still) { run.hurtPlayer(share(run, e, STARE.share), e); say(run, run.px, run.py - 40, "IT MOVED!", "#ff9ad0"); run.sound?.play("c:own:lose"); o.on = 0; return; }
      if (o.t >= STARE.warn + STARE.look) { fooled(run, e, STARE.dazed, "JUST A STATUE", "#e8d8ff"); o.on = 0; }
    },
    busy: () => true,
  }),
  // The front of him is a door. He turns, but not fast.
  silverback: game("Riot Shield", "Hits on the shield bounce off. Get behind him.", {
    start(run, e, o) { o.ang = Math.atan2(run.py - e.y, run.px - e.x); },
    run(run, e, o, dt) {
      const to = Math.atan2(run.py - e.y, run.px - e.x), off = Math.atan2(Math.sin(to - o.ang), Math.cos(to - o.ang)); o.ang += Math.max(-SHIELD.turn * dt, Math.min(SHIELD.turn * dt, off)); o.hit = Math.max(0, (o.hit ?? 0) - dt);
      if (o.t > SHIELD.time) o.on = 0;
    },
    guard(run, e, o) { const to = Math.atan2(run.py - e.y, run.px - e.x), off = Math.abs(Math.atan2(Math.sin(to - o.ang), Math.cos(to - o.ang))); if (off < SHIELD.half) { o.hit = 0.15; return SHIELD.front; } if (off > Math.PI / 2) { win(run, o); return SHIELD.back; } return 1; },
  }),
  // Three cards, one star. She has done this since before there were cards.
  madamenine: game("Find the Star", "Watch the star, then stand on its card.", {
    start(run, _e, o) {
      const w = run.rng.range(-0.35, 0.35); for (let i = 0; i < 3; i++) { const p = floor(run, run.px + Math.cos(w) * CUPS.gap * (i - 1), run.py - 58 + Math.sin(w) * CUPS.gap * (i - 1)); o[`x${i}`] = p.x; o[`y${i}`] = p.y; }
      if (Math.hypot(o.x0 - o.x1, o.y0 - o.y1) < 50 || Math.hypot(o.x2 - o.x1, o.y2 - o.y1) < 50 || Math.hypot(o.x2 - o.x0, o.y2 - o.y0) < 50) return false;
      o.star = run.rng.int(3); o.k = 0; o.a = o.b = -1; return true;
    },
    run(run, e, o) {
      const swaps = CUPS.swaps + (e.boss!.phase > 0 ? 1 : 0), from = CUPS.show, until = from + swaps * CUPS.swap;
      if (o.t < from) return;
      if (o.t < until) {
        const k = Math.floor((o.t - from) / CUPS.swap) + 1; if (k === o.k) return;
        o.k = k; const keep = run.rng.int(3); o.a = (keep + 1) % 3; o.b = (keep + 2) % 3; if (o.star === o.a) o.star = o.b; else if (o.star === o.b) o.star = o.a; run.sound?.play("c:own:card"); return; // `star` is already where it will be
      }
      o.a = o.b = -1; if (o.t < until + CUPS.pick) return;
      const on = [0, 1, 2].find((i) => near(run, o[`x${i}`], o[`y${i}`], CUPS.reach)); o.on = 0;
      if (on === o.star) { fooled(run, e, CUPS.dazed, "HOW?", "#a8a4e8"); return; }
      say(run, o[`x${o.star}`], o[`y${o.star}`] - 26, "IT WAS HERE", "#a8a4e8"); run.hurtPlayer(share(run, e, CUPS.share), e); run.sound?.play("c:own:lose");
    },
    busy: () => true,
  }),
  // The belt runs, and at the end of it is the press.
  scrapjaw: game("The Belt", "The belt carries you both into the press. Let it have him.", {
    start(run, _e, o) {
      const a = run.arena!; o.dx = run.rng.chance(0.5) ? 1 : 0; o.dy = o.dx ? 0 : 1; const s = run.rng.chance(0.5) ? 1 : -1; o.dx *= s; o.dy *= s;
      o.x = o.dx ? a.x : run.px; o.y = o.dx ? run.py : a.y; const off = o.dx ? o.y - a.y : o.x - a.x, far = a.r - 60, cut = Math.max(-far * 0.6, Math.min(far * 0.6, off)); if (o.dx) o.y = a.y + cut; else o.x = a.x + cut;
      o.half = Math.sqrt(far * far - cut * cut); o.beat = BELT.warn + BELT.every;
    },
    run(run, e, o, dt) {
      const a = run.arena!, cut = o.dx ? o.y - a.y : o.x - a.x, room = run.arenaRadius() - 44; o.half = Math.max(40, Math.min(o.half, Math.sqrt(Math.max(0, room * room - cut * cut)))); // water that rises pushes the press inwards
      const h = a.hall; if (h) o.half = Math.min(o.half, (o.dx ? Math.min(o.x - h.x0, h.x1 - o.x) : Math.min(o.y - h.y0, h.y1 - o.y)) - 12); // in a hall the press stands in front of the wall
      if (o.t < BELT.warn) return; if (o.t > BELT.time) { o.on = 0; return; }
      const on = (x: number, y: number) => { const rx = x - o.x, ry = y - o.y, along = rx * o.dx + ry * o.dy, side = Math.abs(rx * o.dy - ry * o.dx); return side < BELT.wide / 2 && Math.abs(along) < o.half; };
      if (on(run.px, run.py) && run.dashT <= 0) carry(run, null, o.dx * BELT.speed * dt, o.dy * BELT.speed * dt);
      if (on(e.x, e.y) && (e.boss!.z ?? 0) < 4 && e.state !== 3) carry(run, e, o.dx * BELT.speed * dt, o.dy * BELT.speed * dt);
      if (o.t < o.beat) return; o.beat += BELT.every;
      const x = o.x + o.dx * o.half, y = o.y + o.dy * o.half; run.shake = Math.max(run.shake, 0.6); run.sound?.play("c:own:drop"); run.burst(x, y - 4, "#ffb04a", 10, 120, "spark");
      if (near(run, x, y, BELT.press)) run.hurtPlayer(share(run, e, BELT.share), { x, y });
      if (Math.hypot(e.x - x, e.y - y) < BELT.press + e.r * 0.4 && (e.boss!.z ?? 0) < 4) { fooled(run, e, BELT.dazed, "CRUNCH!", "#ffb04a"); o.on = 0; }
    },
  }),
  // She knows better. She has known better every single night.
  mothmother: game("The Lantern", "Touch the lantern. She cannot leave a light alone.", {
    start(run, _e, o) { const a = run.rng.range(0, Math.PI * 2), p = floor(run, run.px + Math.cos(a) * LANTERN.far, run.py + Math.sin(a) * LANTERN.far); o.x = p.x; o.y = p.y; },
    run(run, e, o, dt) {
      if (!o.lit) { if (o.t > 0.5 && near(run, o.x, o.y, LANTERN.reach)) { o.lit = 1; o.t = 0; win(run, o); run.telegraphs = run.telegraphs.filter((t) => t.own !== e.id); e.state = 0; e.tell = false; e.boss!.mk = 0; e.boss!.z = 0; run.sound?.play("c:own:win"); say(run, o.x, o.y - 34, "OOH, A LIGHT", "#ffe08a"); } else if (o.t > LANTERN.waits) o.on = 0; return; }
      if (o.t > LANTERN.lit) { o.on = 0; return; }
      const a = o.t * 2.6; walk(run, e, o.x + Math.cos(a) * 26, o.y + Math.sin(a) * 16, e.def.speed * 3, dt, 2);
    },
    busy: (o) => !!o.lit, guard: (_run, _e, o) => (o.lit ? LANTERN.more : 1),
  }),
  // A quarter of the ring has a new tenant. The key is somewhere in the other three.
  landlord: game("Evicted", "One quarter is locked. Find the key and the door hits him.", {
    start(run, _e, o) {
      const a = run.arena!; o.room = (run.px < a.x ? 0 : 1) + (run.py < a.y ? 0 : 2); const q = o.room ^ 3, side = run.rng.chance(0.5) ? q : q ^ (run.rng.chance(0.5) ? 1 : 2), p = floor(run, a.x + (side & 1 ? 1 : -1) * a.r * 0.45, a.y + (side & 2 ? 1 : -1) * a.r * 0.45, 40); o.x = p.x; o.y = p.y; o.pay = ROOM.warn + 0.4;
    },
    run(run, e, o) {
      const a = run.arena!; if (o.t < ROOM.warn) return;
      if (near(run, o.x, o.y, ROOM.key)) { fooled(run, e, ROOM.dazed, "THE DOOR!", "#ff4a6a"); o.on = 0; return; }
      if (o.t > ROOM.warn + ROOM.time) { o.on = 0; return; }
      if (o.t >= o.pay && (run.px < a.x ? 0 : 1) + (run.py < a.y ? 0 : 2) === o.room) { o.pay = o.t + ROOM.every; run.hurtPlayer(share(run, e, ROOM.share), { x: a.x, y: a.y }); }
    },
  }),
};
