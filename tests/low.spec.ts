import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Rules 6: nobody gets stuck on the things of the street (world/low), and the keepers of the Depths fight in the whole of
// their hall instead of a ring of fire.
/* eslint-disable @typescript-eslint/no-explicit-any */
const SETUP = `(async () => {
  const [{ Run, RULES }, { Rng }, { glide }, { T }, { softness, Hop }, D, Dep, { ENEMIES }] = await Promise.all(["game/run", "core/rng", "world/glide", "world/map", "world/low", "game/dive", "world/depths", "data/content"].map((p) => globalThis.load(p)));
  const make = (seed, rules = RULES, stage = "city", cls = "bull") => { const r = new Run(cls, {}, seed, 1, [], [], stage, [], null, rules); r.log.rules = rules; r.onEvent = () => {}; return r; };
  /** In front of a keeper of the Depths, with the grates down behind the player. */
  const hall = (floor, rules = RULES, seed = 7) => { const r = make(seed, rules, "depths"), m = Dep.generateDepths(seed * 13 + floor, floor), q = m.dive.rooms.find((x) => x.kind === "boss"); r.dive.floor = floor; r.setMap(m); r.dive.setup(); r.phase = "play"; r.px = (q.x + q.w / 2) * 16; r.py = (q.y + 2.5) * 16; r.dive.enter(r.dive.rooms[q.id]); return r; };
  globalThis.G = { Run, RULES, Rng, glide, T, softness, Hop, D, make, hall, ENEMIES };
})()`;
test.afterAll(shut);

test("a thousand straight lines: nothing on the street stops anybody but houses, water and big iron", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, T = G.T, rng = new G.Rng(77), bad: string[] = [], held: Record<string, number> = {}; let lines = 0, met = 0, way5 = 0, way6 = 0;
    const cities = [5, 4242, 90210, 311, 77, 2026, 880, 12345].map((s) => G.make(s));
    while (lines < 1000) { const r = cities[lines % 8], c = r.col, m = r.map, tx = 20 + rng.int(216), ty = 20 + rng.int(216), t = m.tiles[ty * 256 + tx];
      if (t !== T.Road && t !== T.Sidewalk && t !== T.Plaza && t !== T.Grass && t !== T.Alley && t !== T.Parking) continue; const x0 = tx * 16 + rng.next() * 16, y0 = ty * 16 + rng.next() * 16; if (c.circleBlocked(x0, y0, 6)) continue; lines++;
      const a = rng.chance(0.6) ? rng.int(8) * (Math.PI / 4) : rng.next() * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), v = 128 / 60;
      for (const now of [false, true]) { const e = { x: x0, y: y0 }; let over = false; for (let i = 0; i < 150; i++) { const x = e.x, y = e.y; G.glide(c, e, ux * v, uy * v, 6, true, now); const got = Math.hypot(e.x - x, e.y - y); if (now) way6 += (e.x - x) * ux + (e.y - y) * uy; else way5 += (e.x - x) * ux + (e.y - y) * uy;
          if (!now) continue; if (got > v * 1.06 + 0.4) bad.push(`a step of ${got.toFixed(1)}`); if (c.under(e.x, e.y)) over = true; if (c.blocked(e.x, e.y) && !c.under(e.x, e.y)) bad.push("in a wall");
          if (got < v * 0.3) { let hard = false; for (const k of [5, 7, 10]) for (const s of [-6, -3, 0, 3, 6]) { const X = e.x + ux * k - uy * s, Y = e.y + uy * k + ux * s; if (c.blocked(X, Y) && !c.under(X, Y)) { hard = true; const p = r.walls.blocked(X, Y) ? null : m.props.find((q: any) => q.w && Math.abs(q.x - X) < q.w / 2 + 5 && Y < q.y + 5 && Y > q.y - q.h - 5); held[p ? p.kind : "wall"] = (held[p ? p.kind : "wall"] ?? 0) + 1; } } if (!hard) bad.push(`held by nothing at ${Math.round(e.x)},${Math.round(e.y)} in ${m.seed}`); } }
        if (over) met++; } }
    return { lines, met, way5: Math.round(way5 / lines), way6: Math.round(way6 / lines), held: Object.keys(held).sort(), bad: bad.slice(0, 5), n: bad.length }; });
  console.log(JSON.stringify(out)); expect(out.bad).toEqual([]); expect(out.met).toBeGreaterThan(60); expect(out.way6).toBeGreaterThan(out.way5);
  for (const k of ["car", "bench", "crate", "barrel", "trash", "dumpster", "planter", "stall", "vending", "phone_booth", "lamp", "tree"]) expect(out.held).not.toContain(k);
});

test("on the roof of a car nobody is safe: the crowd comes up, shots reach in and out, and everybody gets down again", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, res: any[] = [];
    for (const seed of [5, 4242, 311, 2026]) { const r = G.make(seed); r.phase = "play"; r.skills.length = 0; const cars = r.map.props.filter((p: any) => p.kind === "car" && r.flow && [[-40, 0], [40, 0], [0, 30], [0, -50]].every(([x, y]) => !r.col.circleBlocked(p.x + x, p.y + y, 9))); if (!cars.length) continue; const p = cars[0], X = p.x, Y = p.y - p.h / 2;
      r.px = X; r.py = Y; for (let i = 0; i < 3; i++) { r.iframes = 9; r.step(1 / 60, 0, 0, false); } const on = !!r.col.under(r.px, r.py);
      const foes = [0, 1, 2, 3, 4, 5].map((i) => { const w = i * 1.05, e = r.addEnemy("rat", X + Math.cos(w) * 46, Y + Math.sin(w) * 46); e.spawn = 0; return e; }), near = new Set<number>();
      r.shots.push({ x: X - 40, y: Y - 10, vx: 130, vy: 0, life: 2, t: 0, r: 4, damage: 5, kind: "junk", hostile: true }); let hit = false; const was = r.hurtPlayer; r.hurtPlayer = (n: number) => { if (n) hit = true; };
      for (let i = 0; i < 240; i++) { r.iframes = 0; r.step(1 / 60, 0, 0, false); if (r.phase === "levelup") r.choose(0); for (const e of foes) { e.hp = e.max; e.dead = false; if (Math.hypot(e.x - r.px, e.y - r.py) < e.r + 9) near.add(e.id); } } r.hurtPlayer = was;
      // Off again, far away: nobody stays up there.
      r.px = X + 130; r.py = Y + 40; const from = foes.map((e: any) => [e.x, e.y]); for (let i = 0; i < 180; i++) { r.iframes = 9; r.step(1 / 60, 0, 0, false); if (r.phase === "levelup") r.choose(0); for (const e of foes) e.hp = e.max; } const left = foes.filter((e: any, i: number) => !e.dead && Math.hypot(e.x - from[i][0], e.y - from[i][1]) < 6 && r.col.under(e.x, e.y)).length;
      res.push({ seed, on, came: near.size, hit, left }); }
    return res; });
  console.log(JSON.stringify(out)); expect(out.length).toBeGreaterThan(1); for (const q of out) { expect(q.on).toBe(true); expect(q.came).toBeGreaterThan(3); expect(q.hit).toBe(true); expect(q.left).toBe(0); }
});

test("feet leave the ground before the edge, stand on the roof, and come down again", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, h = new G.Hop(), z: number[] = []; let lands = 0; const go = (n: number, on: number, next: number) => { for (let i = 0; i < n; i++) { if (h.step(1 / 60, on, next)) lands++; z.push(h.z); } };
    go(5, 0, 0); const flat = h.z; go(6, 0, 12); const before = h.z; go(40, 12, 12); const roof = h.z; go(40, 0, 0); return { flat, before, roof, down: h.z, lands, top: Math.max(...z) }; });
  expect(out.flat).toBe(0); expect(out.before).toBeGreaterThan(8); expect(out.roof).toBe(12); expect(out.down).toBe(0); expect(out.lands).toBe(2); expect(out.top).toBeLessThan(20);
});

test("the keepers of the Depths have no ring of fire any more: the hall is theirs, and older dives keep the ring", async () => {
  test.setTimeout(170_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, res: any[] = [];
    for (let floor = 0; floor < G.D.DEPTHS_BOSSES.length; floor++) { const r = G.hall(floor), h = r.arena?.hall, who = r.boss?.kind; let flames = 0, out = 0, moves = 0, far = 0, last = -1; const was = r.hurtPlayer.bind(r); r.hurtPlayer = (n: number, s: any, p: any) => { if (r.src === "flames") flames++; if (p) flames++; void was; void n; void s; };
      // Round the hall along its walls, where the fire used to be, for forty seconds.
      const x0 = h.x0 + 20, x1 = h.x1 - 20, y0 = h.y0 + 20, y1 = h.y1 - 20, way = [[x1, y0], [x1, y1], [x0, y1], [x0, y0]]; let w = 0;
      for (let i = 0; i < 60 * 40; i++) { const [tx, ty] = way[w % 4], dx = tx - r.px, dy = ty - r.py, d = Math.hypot(dx, dy); if (d < 30) w++; r.step(1 / 60, dx / (d || 1), dy / (d || 1), false); if (r.phase === "levelup") r.choose(0); const b = r.boss; if (!b) break; b.hp = b.max; far = Math.max(far, Math.abs(r.px - r.arena.x)); if (b.x < h.x0 || b.x > h.x1 || b.y < h.y0 || b.y > h.y1) out++; if (b.tell && last === 0) moves++; last = b.tell ? 1 : 0; for (const e of r.enemies) if (!e.dead && !e.def.boss && (e.x < h.x0 - 30 || e.x > h.x1 + 30 || e.y < h.y0 - 40 || e.y > h.y1 + 30)) out++; }
      r.devKillBoss(); for (let i = 0; i < 120; i++) { r.step(1 / 60, 0, 0, false); if (r.phase === "levelup") r.choose(0); }
      res.push({ who, flames, out, moves, corners: w, far: Math.round(far), done: !r.boss && !r.arena && !!r.dive.shaft }); }
    const old = G.hall(0, 5); return { res, old: { hall: !!old.arena.hall, r: old.arena.r } }; });
  for (const q of out.res) console.log(JSON.stringify(q)); expect(out.old).toEqual({ hall: false, r: 218 });
  for (const q of out.res) { expect(q.flames, q.who).toBe(0); expect(q.out, q.who).toBe(0); expect(q.moves, q.who).toBeGreaterThan(3); expect(q.corners, q.who).toBeGreaterThan(2); expect(q.far, q.who).toBeGreaterThan(240); expect(q.done, q.who).toBe(true); }
});

test("two nights with the same keys are the same night, on the street and in a hall", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G; const play = (r: any) => { let k = 0; for (let i = 0; i < 60 * 45; i++) { if (i % 50 === 0) k = (k * 7 + 3) % 8; r.iframes = 9; r.hp = r.stats.maxHp; r.step(1 / 60, Math.cos(k * 0.785), Math.sin(k * 0.785), i % 170 === 0); if (r.phase === "levelup") r.choose(0); } return [r.px, r.py, r.kills, r.enemies.length, Math.round(r.enemies.reduce((a: number, e: any) => a + e.x + e.y, 0) * 100)]; };
    const start = (s: number) => { const r = G.make(s); r.phase = "play"; return r; }; return { a: [play(start(9)), play(start(9))], b: [play(G.hall(2)), play(G.hall(2))] }; });
  console.log(JSON.stringify(out)); expect(out.a[0]).toEqual(out.a[1]); expect(out.b[0]).toEqual(out.b[1]);
});
