import { ENEMIES, type EnemyKind } from "../data/content";
import { Rng } from "../core/rng";
import { BOSSES } from "./bossdefs";
import { circle, shoot, type Ctx, type Late, type Move } from "./bosses";
import type { Run } from "./run";
import { kettleBy } from "./ringspot";

// ---------------------------------------------------------------- the Tollkeepers after wave 20 (owner 26.12.)
// Until then every keeper fights as before. From wave 20 on each brings one trick of its own that nobody has seen
// below, does it first so it can be learned, and does not go down quietly: at a quarter of its health it makes a last
// stand and strikes twice in a row. From the second round on (wave 55) the moves of phase two come from the first
// second, and one more trick is borrowed from another keeper. The numbers stay as they are: health, damage and speed
// are those of every other boss. No motion of the body in here (no leap, no charge), so a trick fits whoever borrows it.
// Every blow hits exactly where its mark lies, and every mark is there for at least 0.75 s.

export const LATE_WAVE = 19; // zero-based: shown as wave 20
/** The kettle: the mark lies there first, then the ring closes, stays shut and opens again. */
export const KETTLE_SECONDS = 7.4, KETTLE_MARK = 1.3;
export const kettleShut = (t: number) => { const k = t < KETTLE_MARK ? 0 : t < 2.9 ? (t - KETTLE_MARK) / 1.6 : t < 6.4 ? 1 : Math.max(0, 1 - (t - 6.4)); return k * k * (3 - 2 * k); };
const FLAT = 0.7; // how flat a round mark lies on the street (gfx/warnings)
const SOFT = 4; // the feet of a Waker

export type Trick = Move & {
  read: string; // what the name card says about it: how to get out
  pose: number; // the move of its own keeper whose drawing it uses
};

/** A round blow. A small one (fx false) lands without the big blast, so rows of them stay readable and cheap. */
function strike(c: Ctx, x: number, y: number, r: number, delay: number, k: number, color: string, fx = true, then?: () => void) {
  const run = c.run;
  run.telegraphs.push({ x, y, r, t: 0, max: delay, color, own: c.e.id, onDone: () => {
    if (fx) run.explodeFx(x, y, r, null, true); else { run.burst(x, y - 4, color, 4, 80, "shard"); run.shake = Math.max(run.shake, 0.25); }
    if (Math.hypot(run.px - x, (run.py - y) / FLAT) < r + SOFT) run.hurtPlayer(c.hit(k), { x, y });
    then?.();
  } });
}
/** A straight or wide one: everything `w` broad along `len` from here. */
function bar(c: Ctx, x: number, y: number, ang: number, len: number, w: number, delay: number, k: number, color: string, beam = Math.max(4, w / 3), look?: "room") {
  const run = c.run, ux = Math.cos(ang), uy = Math.sin(ang);
  run.telegraphs.push({ x, y, r: 8, t: 0, max: delay, color, own: c.e.id, look, line: { dx: ux, dy: uy, len, w }, onDone: () => {
    const rx = run.px - x, ry = run.py - y, along = rx * ux + ry * uy;
    if (along > -SOFT && along < len + SOFT && Math.abs(rx * uy - ry * ux) < w / 2 + SOFT) run.hurtPlayer(c.hit(k), { x, y });
    if (beam) run.beams.push({ pts: [{ x, y: y - 6 }, { x: x + ux * len, y: y - 6 + uy * len }], life: 0.26, max: 0.26, color, width: beam });
    run.shake = Math.min(1, Math.max(run.shake, 0.35));
  } });
}
/** One tooth: it stands where its gum is and bites `len` far. */
function fang(c: Ctx, x: number, y: number, ang: number, len: number, w: number, delay: number, k: number, color: string) {
  const run = c.run, dx = Math.cos(ang), dy = Math.sin(ang);
  run.telegraphs.push({ x, y, r: 8, t: 0, max: delay, color, own: c.e.id, look: "tooth", line: { dx, dy, len, w }, onDone: () => {
    const rx = run.px - x, ry = run.py - y, along = rx * dx + ry * dy;
    if (along > -SOFT && along < len + SOFT && Math.abs(rx * dy - ry * dx) < (w / 2) * (1 - Math.max(0, Math.min(1, along / len)) ** 1.6) + SOFT) run.hurtPlayer(c.hit(k), { x, y });
    run.particles.push({ x, y, vx: 0, vy: 0, life: 0.34, max: 0.34, color, size: w, kind: "fang", angle: ang, arc: len });
    run.burst(x + dx * len * 0.7, y + dy * len * 0.7, "#ffffff", 2, 70, "shard");
  } });
}
/** Four fields of a roulette wheel with eight, from the hub to the fire: every second one. `rot` is the middle of the first. */
const HUB = 22;
function fields(c: Ctx, x: number, y: number, rot: number, far: number, delay: number, k: number, color: string) {
  const run = c.run;
  run.telegraphs.push({ x, y, r: 8, t: 0, max: delay, color, own: c.e.id, look: "wheel", line: { dx: Math.cos(rot), dy: Math.sin(rot), len: far, w: 0 }, onDone: () => {
    const rx = run.px - x, ry = run.py - y, d = Math.hypot(rx, ry), q = Math.PI / 2, off = Math.abs((((Math.atan2(ry, rx) - rot) % q) + q * 1.5) % q - q / 2);
    if (d > HUB - SOFT && d < far + SOFT && off < Math.PI / 8 + SOFT / Math.max(d, HUB)) run.hurtPlayer(c.hit(k), { x, y });
    for (let i = 0; i < 4; i++) for (const [j, big] of [[0.35, 0], [0.62, 1], [0.88, 0]]) { const a = rot + i * q, bx = x + Math.cos(a) * far * j, by = y + Math.sin(a) * far * j; if (big) run.explodeFx(bx, by, 34, null, true); else run.burst(bx, by, color, 6, 110, "coin"); }
    run.shake = Math.min(1, Math.max(run.shake, 0.6));
  } });
}
const ring = (c: Ctx) => c.run.arena ?? { x: c.e.x, y: c.e.y, r: 260, t: 1 };
const alive = (c: Ctx, t: number, fn: () => void) => c.run.later(t, () => { if (!c.e.dead) fn(); });
const say = (c: Ctx, text: string, x: number, y: number, color: string, life = 0.9) => c.run.particles.push({ x, y, vx: 0, vy: -10, life, max: life, color, size: 1, kind: "text", text, big: true });

export const LATE_TRICKS: Partial<Record<EnemyKind, Trick>> = {
  // Wave 20. Two rows of teeth close over the spot he was looking at; the corners of the mouth stay open.
  gatorking: { name: "The Big Bite", at: "any", windup: 0.7, pose: 0, read: "Two rows of teeth close on you. Leave through the corners of the mouth.", go: (c) => {
    const { px, py } = c.run, a = c.ang, ux = Math.cos(a), uy = Math.sin(a);
    // Upper and lower jaw stand half a tooth apart, so they close into each other; the last row meets in the middle.
    [132, 90, 40].forEach((off, row) => alive(c, row * 0.42, () => {
      for (const side of [-1, 1]) for (let i = -2; i <= 2; i++) { const along = (i + side * 0.25) * 42, out = side * off * (1 - 0.055 * i * i); fang(c, px + ux * along - uy * out, py + uy * along + ux * out, a - side * Math.PI / 2, 44, 40, 0.95, 0.17, c.col); }
      alive(c, 0.95, () => { c.run.sound?.play(row === 2 ? "slam" : "heavy"); c.run.shake = Math.min(1, Math.max(c.run.shake, 0.3 + row * 0.25)); });
    }));
    return 1.4;
  } },

  // Wave 25. Her flock crosses the ring three times in line abreast. One gap in each line.
  pigeonqueen: { name: "Fly-Past", at: "any", windup: 0.7, pose: 0, read: "Three lines of birds cross the ring. Every line has one gap.", go: (c) => {
    const a = ring(c), ang = c.run.rng.range(0, Math.PI * 2), ux = Math.cos(ang), uy = Math.sin(ang), n = Math.floor((a.r * 0.94) / 22), sp = 118;
    let gap = c.run.rng.between(-n + 4, n - 4);
    for (let row = 0; row < 3; row++) {
      const g = gap, x0 = a.x - ux * a.r * 0.94, y0 = a.y - uy * a.r * 0.94;
      alive(c, row * 1.25, () => {
        for (const [from, to] of [[-n, g - 2], [g + 2, n]]) if (to > from) bar(c, x0 - uy * from * 22, y0 + ux * from * 22, ang + Math.PI / 2, (to - from) * 22, 9, 0.85, 0, c.col, 0);
        alive(c, 0.85, () => { for (let i = -n; i <= n; i++) if (Math.abs(i - g) > 1) shoot(c, "feather", ang, sp, 0.09, { r: 5, life: (a.r * 1.9) / sp }, { x: x0 - uy * i * 22, y: y0 + ux * i * 22 }); c.run.sound?.play("whoosh"); });
      });
      gap = Math.max(-n + 3, Math.min(n - 3, gap + c.run.rng.pick([-4, -3, 3, 4])));
    }
    return 1.6;
  } },

  // Wave 30. What the police do to a crowd: the ring itself closes to half, stays, and opens again.
  silverback: { name: "The Kettle", at: "any", windup: 0.8, pose: 2, read: "The ring closes in to the dashed line. Get inside it before it moves.", free: (c) => !!c.run.arena && !c.run.arena.kettle, go: (c) => {
    const a = c.run.arena; if (!a) return 0.5;
    a.kettle = { t: 0, by: a.floor ? kettleBy(c.run.col, a) : Math.min(a.r - 118, a.r * 0.45) };
    return 1.3;
  } },

  // Wave 35. Nine candles go up around the ring, one after the other. Each one looks for you, once.
  madamenine: { name: "Nine Candles", at: "any", windup: 0.7, pose: 3, read: "Nine candles light up in turn, and each aims where you stand. Keep walking.", go: (c) => {
    const a = ring(c), run = c.run, first = run.rng.range(0, Math.PI * 2), dir = run.rng.chance(0.5) ? 1 : -1;
    for (let i = 0; i < 9; i++) { const q = first + dir * i * (Math.PI * 2 / 9), x = a.x + Math.cos(q) * (a.r - 22), y = a.y + Math.sin(q) * (a.r - 22);
      alive(c, i * 0.24, () => { run.burst(x, y - 8, "#ffe0a0", 8, 50, "ember"); say(c, String(i + 1), x, y - 20, "#ffe0a0", 1); bar(c, x, y, Math.atan2(run.py - y, run.px - x), a.r * 1.7, 18, 0.9, 0.15, i === 8 ? "#5af0ff" : c.col); }); }
    return 1.7;
  } },

  // Wave 40. A scrap press: strips from both sides, inward, and last of all the one in the middle.
  scrapjaw: { name: "The Press", at: "any", windup: 0.8, pose: 2, read: "It closes from both sides to the middle, and the middle goes last. In, then out again.", go: (c) => {
    const a = ring(c), up = c.run.rng.chance(0.5), n = Math.max(3, Math.floor((a.r - 24) / 42)), w = (a.r - 24) / n;
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const off = side * (a.r - w * (i + 0.5)), half = Math.sqrt(Math.max(0, a.r * a.r - (Math.abs(off) - w / 2) ** 2));
      alive(c, Math.max(0, i * 0.4 - 0.5), () => up ? bar(c, a.x + off, a.y - half, Math.PI / 2, half * 2, w - 2, 0.95 + Math.min(0.5, i * 0.4), 0.18, c.col) : bar(c, a.x - half, a.y + off, 0, half * 2, w - 2, 0.95 + Math.min(0.5, i * 0.4), 0.18, c.col));
    }
    const last = (n - 1) * 0.4 + 0.95;
    alive(c, last - 0.1, () => up ? bar(c, a.x, a.y - a.r, Math.PI / 2, a.r * 2, 46, 0.95, 0.2, "#ffffff") : bar(c, a.x - a.r, a.y, 0, a.r * 2, 46, 0.95, 0.2, "#ffffff"));
    alive(c, last + 0.85, () => c.run.sound?.play("slam"));
    return 2.2;
  } },

  // Wave 45. She turns like the lamp of a lighthouse: two beams, half a turn. Near her one can walk along.
  mothmother: { name: "Lighthouse", at: "any", windup: 0.7, pose: 5, read: "Two beams turn like a lamp. Walk with them close to the middle, or dash through.", go: (c) => {
    const run = c.run, x = c.e.x, y = c.e.y, a = ring(c), dir = run.rng.chance(0.5) ? 1 : -1, from = c.ang + dir * 0.7;
    for (let i = 0; i < 10; i++) alive(c, i * 0.27, () => { for (const half of [0, Math.PI]) bar(c, x, y, from + dir * i * 0.32 + half, a.r * 1.15, 20, 0.8, 0.17, i % 2 ? c.col : "#fff0c8"); });
    return 2.4;
  } },

  // Wave 50. The ring becomes a floor plan. One room is to let; the others are cleared, three times, and the free one moves next door.
  landlord: { name: "One Room Left", at: "any", windup: 0.8, pose: 0, read: "Every room is cleared but one. It moves next door, three times.", go: (c) => {
    const a = ring(c), run = c.run, W = 104, H = 88, nx = Math.ceil(a.r / W), ny = Math.ceil(a.r / H), inside = (i: number, j: number) => Math.hypot(i * W, j * H) < a.r - 40;
    const spots: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    let cx = Math.round((run.px - a.x) / W), cy = Math.round((run.py - a.y) / H); if (!inside(cx, cy)) { cx = 0; cy = 0; }
    for (let k = 0; k < 3; k++) {
      const next = run.rng.shuffle(spots.slice()).find(([i, j]) => inside(cx + i, cy + j)) ?? [0, 0]; cx += next[0]; cy += next[1];
      const fx = cx, fy = cy, wait = k ? 1.45 : 1.6;
      alive(c, k ? 1.65 + (k - 1) * 1.5 : 0, () => {
        say(c, "TO LET", a.x + fx * W, a.y + fy * H, "#ffd25c", wait);
        for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) {
          if ((i === fx && j === fy) || Math.hypot(Math.max(0, Math.abs(i * W) - W / 2), Math.max(0, Math.abs(j * H) - H / 2)) > a.r - 8) continue;
          bar(c, a.x + i * W - W / 2 + 2, a.y + j * H, 0, W - 4, H - 4, wait, 0.18, c.col, 0, "room");
        }
        run.telegraphs.push({ x: a.x + fx * W - W / 2 + 2, y: a.y + fy * H, r: 8, t: 0, max: wait, color: "#ffd25c", own: c.e.id, look: "free", line: { dx: 1, dy: 0, len: W - 4, w: H - 4 } });
        alive(c, wait, () => { run.sound?.play("slam"); run.shake = 1; for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) if ((i !== fx || j !== fy) && Math.hypot(i * W, j * H) < a.r) run.burst(a.x + i * W, a.y + j * H, (i + j) % 2 ? "#ffd8c8" : c.col, 5, 120, "shard"); });
      });
    }
    return 3;
  } },

  // Wave 55, second round. Two dice, later three. Each lands on you, and as many wheels roll out as it shows.
  ratking: { name: "Loaded Dice", at: "any", windup: 0.8, pose: 0, read: "The dice land on you, then as many wheels roll out as they show.", go: (c) => {
    const run = c.run;
    for (let i = 0; i < (c.p2 ? 3 : 2); i++) alive(c, i * 0.55, () => { const x = run.px, y = run.py, n = run.rng.between(3, 6), q = run.rng.range(0, Math.PI * 2);
      say(c, String(n), x, y - 26, "#ffffff", 0.95);
      strike(c, x, y, 40, 0.95, 0.17, c.col, true, () => { for (let j = 0; j < n; j++) shoot(c, "wheel", q + (j / n) * Math.PI * 2, 185, 0.13, { r: 11, life: 1.5 }, { x, y: y - 6 }); }); });
    return 1.5;
  } },

  // Wave 60, second round. Fences fall around you, a wide one, a narrow one, then the spot itself.
  dogcatcher: { name: "Round-Up", at: "any", windup: 0.7, pose: 2, read: "Two fences fall around you, then the spot between them. Stay in, then get out.", go: (c) => {
    const { px, py } = c.run, fence = (h: number, rot: number, delay: number, color: string) => { for (let i = 0; i < 4; i++) { const q = rot + i * Math.PI / 2, x = px + Math.cos(q) * h * Math.SQRT2, y = py + Math.sin(q) * h * Math.SQRT2; bar(c, x, y, q + Math.PI * 0.75, h * 2, 20, delay, 0.16, color); } };
    fence(104, Math.PI / 4, 0.95, "#3a8aff"); fence(56, 0, 1.55, "#ff3a4a"); strike(c, px, py, 46, 2.35, 0.2, "#ffd25c");
    return 1.5;
  } },

  // Wave 65, second round. The ring is a roulette wheel: every red field, then every silver one, then the ball.
  fatcat: { name: "Red, Then Silver", at: "any", windup: 0.7, pose: 1, read: "First every red field strikes, then every silver one. Change fields in between.", go: (c) => {
    const a = ring(c), rot = c.run.rng.range(0, Math.PI / 4);
    fields(c, a.x, a.y, rot, a.r - 8, 1.1, 0.17, "#ff3a4a"); fields(c, a.x, a.y, rot + Math.PI / 4, a.r - 8, 2.05, 0.17, "#c8d0e8");
    alive(c, 1.1, () => c.run.sound?.play("slam")); alive(c, 2.05, () => c.run.sound?.play("slam"));
    alive(c, 2.3, () => circle(c, "coin", 14, 120, 0.08, 0.9, {}, { x: a.x, y: a.y }));
    return 2.1;
  } },
};

const KEEPERS = Object.keys(LATE_TRICKS) as EnemyKind[];
/** Whether this keeper has learned something new. Only in the city, only from wave 20, only in nights under rules 2. */
export function lateKit(run: Run, kind: EnemyKind, tier: number, place?: number): Late | undefined {
  const own = LATE_TRICKS[kind]; // place: the place in the row (rules 4); the fourth one is the first with a trick, whether he comes a wave early or not
  if (run.rules < 2 || run.stage !== "city" || (place === undefined ? run.wave < LATE_WAVE : place < 3) || !own) return undefined;
  // Whose trick it borrowed is drawn from a stream of its own, so nothing else in the night moves.
  const lent = tier > 0 ? new Rng((run.seed ^ (run.wave * 0x9e3779b1)) >>> 0).pick(KEEPERS.filter((k) => k !== kind)) : undefined;
  const mine = BOSSES[kind]?.moves ?? [], tricks = lent ? [own, LATE_TRICKS[lent]!] : [own];
  return { moves: [...mine, ...tricks], base: mine.length, tricks, lent: lent && ENEMIES[lent].name, mixed: tier > 0, n: 0, stand: false, pair: false };
}
