import { test, expect } from "@playwright/test";
import { load, room, shut } from "./bare";

// The night's work (game/deeds): what is about, that somebody on foot can do every piece of it, what it leaves behind, and
// that it waits while a keeper is there. No page: nights are walked in this process by somebody who only knows the streets.
const SETUP = `(async () => {
  const [{ Run }, D, W, { MAP_W, TILE }] = await Promise.all(["game/run", "game/deeds", "data/deeds", "world/map"].map((p) => ((globalThis.load ?? ((q) => import("/src/night/" + q + ".ts")))(p))));
  const make = (seed, rules = 4, law = 0) => { const r = new Run("cat", {}, seed, 1, [], [], "city", [], null, rules); r.said = []; r.onEvent = (k, t) => r.said.push(k + ":" + t); if (law) r.decree(law); r.hurtPlayer = () => {}; return r; };
  // The way on foot to a point: rings from there outward, once per target tile.
  const field = (r, x, y) => { const dist = new Int32Array(MAP_W * MAP_W).fill(-1), s = Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE); let ring = [s]; dist[s] = 0; for (let d = 1; ring.length; d++) { const next = []; for (const i of ring) for (const n of [i - 1, i + 1, i - MAP_W, i + MAP_W]) { if (n < 0 || n >= dist.length || dist[n] !== -1) continue; if (r.col.circleBlocked((n % MAP_W) * TILE + 8, Math.floor(n / MAP_W) * TILE + 8, 6)) { dist[n] = -2; continue; } dist[n] = d; next.push(n); } ring = next; } return dist; };
  // One step of a tenth of a second towards (x, y). Nobody else is about unless asked for.
  const walker = (r) => { let f = null, fx = -1, fy = -1; return (x, y, dash = false) => {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx !== fx || ty !== fy) { f = field(r, x, y); fx = tx; fy = ty; }
    for (let k = 0; k < 6; k++) { const cx = Math.floor(r.px / TILE), cy = Math.floor(r.py / TILE); let gx = x, gy = y;
      if (Math.hypot(x - r.px, y - r.py) > 22) { let best = 1e9; for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const v = f[(cy + dy) * MAP_W + cx + dx]; if (v < 0 || (dx && dy && (f[cy * MAP_W + cx + dx] < 0 || f[(cy + dy) * MAP_W + cx] < 0))) continue; if (v < best) { best = v; gx = (cx + dx) * TILE + 8; gy = (cy + dy) * TILE + 8; } } }
      const d = Math.hypot(gx - r.px, gy - r.py), go = d > 1.5; r.step(1 / 60, go ? (gx - r.px) / d : 0, go ? (gy - r.py) / d : 0, dash && k === 0); r.phase = "play"; r.xp = 0; r.hp = r.stats.maxHp; } return Math.hypot(x - r.px, y - r.py); }; };
  const calm = (r) => { r.spawnTick = () => {}; r.eventT = r.goldT = -1; r.waveDef.boss = undefined; r.missions.step = () => {}; r.rivals.step = () => {}; r.street.step = () => {}; r.addEnemy = ((old) => (k, x, y, o) => { const e = old.call(r, k, x, y, o); r.came = (r.came ?? 0) + 1; e.dead = !r.keep; return e; })(r.addEnemy); r.waveT = -1e9; return r; };
  // Does the work the way somebody would who has read the tip.
  const work = (r, o, most = 240) => { const go = walker(r), q = o.deed; let t = 0; for (; t < most * 10 && !o.done; t++) {
    if (q.id === "hour") go(o.x, o.y); else if (q.id === "weight") { if (q.held) go(q.spots[0].x, q.spots[0].y); else go(o.x, o.y); } else if (q.id === "minute") go(o.x, o.y, t % 23 === 0); else if (q.id === "scales") go(q.spots[r.side ?? 1].x, q.spots[r.side ?? 1].y);
    else { const open = q.spots.filter((s) => !s.on).sort((a, b) => Math.hypot(a.x - r.px, a.y - r.py) - Math.hypot(b.x - r.px, b.y - r.py))[0]; if (open) go(open.x, open.y); } } return t / 10; };
  globalThis.G = { Run, D, W, make, walker, calm, work, field };
})()`;
test.afterAll(shut);

test("every night deals other work: kinds, numbers and pay, all of it within reach", async () => {
  test.setTimeout(240_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, seen: Record<string, number> = {}, pays: Record<string, number> = {}, hands = new Set<string>(), bad: string[] = [], sums = { hideout: 0, shrine: 0, radio: 0, mortar: 0, deed: 0 } as Record<string, number>; let ms = 0;
    const N = 80; for (let s = 1; s <= N; s++) {
      const seed = s * 7919, r = G.make(seed), work = r.objectives.filter((o: any) => o.deed), n = (k: string) => r.objectives.filter((o: any) => o.kind === k).length; for (const k in sums) sums[k] += n(k);
      if (work.length < 3) bad.push(`${seed}: only ${work.length}`); const paid = work.flatMap((o: any) => o.deed.pays); if (new Set(paid).size !== paid.length) bad.push(`${seed}: pays twice`);
      const f = G.field(r, r.px, r.py), at = (x: number, y: number) => f[Math.floor(y / 16) * 256 + Math.floor(x / 16)]; let first = 1e9;
      for (const o of work) { seen[o.deed.id] = (seen[o.deed.id] ?? 0) + 1; for (const b of o.deed.pays) pays[b] = (pays[b] ?? 0) + 1; for (const p of [o, ...o.deed.spots]) if (at(p.x, p.y) < 0) bad.push(`${seed}: ${o.deed.id} out of reach`); first = Math.min(first, at(o.x, o.y)); }
      if (first > 90) bad.push(`${seed}: the nearest is ${first} tiles away`);
      hands.add([...work.map((o: any) => o.deed.id + o.deed.pays), n("hideout"), n("radio"), n("mortar"), n("shrine")].join()); const t = performance.now(); new G.D.Deeds(r, r.objectives.filter((o: any) => !o.deed), 4); ms += performance.now() - t;
    } return { seen, pays, hands: hands.size, bad, mean: Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, v / N])), ms: ms / N }; });
  console.log(JSON.stringify(out)); expect(out.bad).toEqual([]); expect(Object.keys(out.seen).length).toBe(6); expect(Object.keys(out.pays).length).toBe(8); expect(out.hands).toBeGreaterThan(75);
});

test("a night from before rules 4 keeps three hideouts, five shrines, three radios, three mortars and nothing else", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G; return [0, 1, 2, 3].map((rules) => { const r = G.make(4242, rules), n = (k: string) => r.objectives.filter((o: any) => o.kind === k).length; return [n("hideout"), n("shrine"), n("radio"), n("mortar"), n("deed"), !!r.deeds].join(); }); });
  expect(out).toEqual(Array(4).fill("3,5,3,3,0,false"));
});

test("somebody on foot can do each of the six, and it pays what it showed", async () => {
  test.setTimeout(300_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, need = new Map<string, number>(G.W.DEED_IDS.map((d: string) => [d, 3])), res: any[] = [];
    for (let s = 1; s < 60 && [...need.values()].some((n) => n > 0); s++) { const seed = s * 104729;
      for (let i = 0; i < 4; i++) { const r = G.calm(G.make(seed)), o = r.deeds.list[i]; if (!o || !(need.get(o.deed.id)! > 0)) continue; need.set(o.deed.id, need.get(o.deed.id)! - 1);
        // From the edge of the screen: the way through the whole city is another test's business.
        const way = G.field(r, o.x, o.y); let best = [o.x, o.y]; for (let k = 0; k < way.length; k++) if (way[k] === 18) { best = [(k % 256) * 16 + 8, Math.floor(k / 256) * 16 + 8]; break; } [r.px, r.py] = best; r.side = seed % 2; const score = r.score, t = G.work(r, o);
        res.push({ id: o.deed.id, seed, t, done: o.done, boon: r.deeds.boons.join(), right: r.deeds.boons.length === 1 && o.deed.pays.includes(r.deeds.boons[0]) && r.deeds.boons[0] === o.deed.took, score: r.score - score >= 3000, came: r.came ?? 0 }); } }
    return res; });
  for (const r of out) console.log(`${r.id.padEnd(7)} ${String(r.seed).padStart(8)}  ${r.t.toFixed(1)} s  ${r.done ? r.boon : "NOT DONE"}  company ${r.came}`);
  expect(out.length).toBe(18); expect(out.filter((r: any) => !r.done || !r.right || !r.score)).toEqual([]);
});

test("the clock slips back, a dash drops the weight, late bells begin again, the scales give only one", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, find = (id: string) => { for (let s = 1; s < 80; s++) { const r = G.calm(G.make(s * 31337)), o = r.deeds.list.find((q: any) => q.deed.id === id); if (o) return { r, o, q: o.deed }; } throw id; }, still = (r: any, s: number) => { for (let i = 0; i < s * 60; i++) { r.step(1 / 60, 0, 0, false); r.phase = "play"; } };
    const h = find("hour"); h.r.px = h.o.x; h.r.py = h.o.y; still(h.r, 6); const six = h.q.t; h.r.px += 100; still(h.r, 5); const slip = h.q.t; h.r.px -= 100; still(h.r, 8); const nearly = h.o.done; still(h.r, 2.5);
    const w = find("weight"); w.r.px = w.o.x; w.r.py = w.o.y; still(w.r, 0.1); const up = w.q.held, pace = w.r.deeds.pace; w.r.step(1 / 60, 1, 0, true); w.r.step(1 / 60, 1, 0, false); const dropped = !w.q.held;
    const b = find("round"); b.r.px = b.q.spots[0].x; b.r.py = b.q.spots[0].y; still(b.r, 0.1); const one = b.q.n; b.r.px = b.o.x; b.r.py = b.o.y; still(b.r, 13.2); const none = b.q.n, dark = b.q.spots.every((s: any) => !s.on);
    const c = find("scales"); c.r.keep = true; c.r.px = c.q.spots[0].x; c.r.py = c.q.spots[0].y; const foes = c.r.enemies.filter((e: any) => e.elite).length; still(c.r, 1.6);
    return { six, slip, nearly, done: h.o.done, up, pace, dropped, one, none, dark, got: c.r.deeds.boons.length, first: c.r.deeds.boons[0] === c.q.pays[0], cross: c.r.enemies.filter((e: any) => e.elite).length - foes }; });
  expect(out.six).toBeCloseTo(6, 1); expect(out.slip).toBeCloseTo(4, 1); expect(out).toMatchObject({ nearly: false, done: true, up: true, pace: 0.8, dropped: true, one: 1, none: 0, dark: true, got: 1, first: true, cross: 1 });
});

test("while a keeper is about the work waits: nothing moves on, nothing is lost, the guns are quiet", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G; for (let s = 1; s < 80; s++) { const r = G.calm(G.make(s * 2221)), o = r.deeds.list.find((q: any) => q.deed.id === "hour"), m = r.objectives.find((q: any) => q.kind === "mortar"); if (!o || !m) continue;
      r.keep = true; r.px = o.x; r.py = o.y; const wait = (n: number) => { for (let i = 0; i < n * 60; i++) { r.step(1 / 60, 0, 0, false); r.phase = "play"; r.xp = 0; r.hp = 100; } }; wait(4); const before = o.deed.t; r.spawnBoss("landlord"); r.boss.hp = r.boss.max = 1e9; wait(4); const during = o.deed.t; r.px = m.x + 60; r.py = m.y; let shells = 0; for (let i = 0; i < 300; i++) { r.step(1 / 60, 0, 0, false); shells += r.shots.filter((q: any) => q.kind === "shell" && q.t < 1 / 50).length; r.phase = "play"; r.hp = 100; }
      r.boss.dead = true; r.enemies = r.enemies.filter((e: any) => !e.def.boss); r.boss = null; r.arena = null; r.bossIntro = 0; r.px = o.x; r.py = o.y; wait(1); return { before, during, after: o.deed.t, shells }; } return null; });
  expect(out).not.toBeNull(); expect(out!.during).toBeCloseTo(out!.before, 5); expect(out!.after).toBeGreaterThan(out!.before + 0.9); expect(out!.shells).toBe(0);
});

test("each boon changes how one plays", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, B = G.D.BOON;
    const night = (boon: string | null) => { const r = G.calm(G.make(777)); r.keep = true; r.enemies = []; r.skills = []; const s = r.map.plan.opens[0]; r.px = s.x; r.py = s.y; if (boon) r.deeds.boons.push(boon); r.stats.crit = 0; r.step(1 / 60, 0, 0, false); return r; }, run = (r: any, s: number, mx = 0, dash = false) => { for (let i = 0; i < Math.round(s * 60); i++) { r.step(1 / 60, mx && Math.floor(i / 40) % 2 ? -mx : mx, 0, dash && i === 0); r.phase = "play"; r.hp = 100; } };
    const foe = (r: any, dx: number, hp = 1e6) => { const e = r.addEnemy("rat", r.px + dx, r.py); e.spawn = 0; e.hp = e.max = hp; e.cd = 99; e.stun = 99; r.rebuildHash(); return e; }, hurt = (e: any) => Math.round(e.max - e.hp);
    const both = (boon: string, f: (r: any) => number) => [f(night(null)), f(night(boon))];
    return {
      stroke: both("stroke", (r) => { const e = foe(r, 60); r.kills += 12; run(r, 0.6); const early = hurt(e); r.kills += 1; run(r, 0.6); return early ? -1 : hurt(e); }),
      lead: both("lead", (r) => { const e = foe(r, 30); run(r, 0.8, 0, true); return hurt(e); }),
      lamp: both("lamp", (r) => { const p = r.map.props.find((q: any) => q.kind === "lamp" && !r.col.circleBlocked(q.x + 14, q.y + 6, 6)); r.px = p.x + 14; r.py = p.y + 6; const s = { id: r.cls.start, level: 1, cd: 10, evo: false, t: 0, data: [] }; r.skills = [s]; run(r, 4); return Math.round((10 - s.cd) * 10) / 10; }),
      still: both("still", (r) => { const e = foe(r, 70); e.stun = 0; run(r, 0.8); const early = e.slow; run(r, 0.5); return early ? -1 : Math.round(e.slow * 100); }),
      late: both("late", (r) => { let way = 0; for (let i = 0; i < 60 * 8; i++) { const x = r.px, y = r.py; r.step(1 / 60, Math.cos(i / 40), Math.sin(i / 40), false); r.phase = "play"; way += Math.hypot(r.px - x, r.py - y); } return Math.round(way / r.stats.speed * 100) / 100; }),
      door: both("door", (r) => { let n = 0, was = 0; for (let i = 0; i < 90; i++) { r.step(1 / 60, 1, 0, true); r.phase = "play"; if (r.dashT > 0 && was <= 0) n++; was = r.dashT; } return n; }),
      boards: both("boards", (r) => { const e = foe(r, 90), b = r.breakables.find((q: any) => q.hp > 0 && q.kind === "crate") ?? r.breakables[0]; e.x = b.x + 60; e.y = b.y; r.px = b.x; r.py = b.y + 40; r.col.stamp(b, 0); r.smash(b.x, b.y - 4, 6); run(r, 0.6); return hurt(e); }),
      change: both("change", (r) => { const e = foe(r, 90); r.caps += 3; run(r, 0.7); return hurt(e); }), B: Object.keys(B).length };
  });
  console.log(JSON.stringify(out)); const [a, b] = [0, 1]; for (const k of ["stroke", "lead", "still", "boards", "change"] as const) { expect(out[k][b], k).toBeGreaterThan(out[k][a]); } // the cat has claws in its dash
  expect(out.lamp).toEqual([4, 5]); expect(out.late[b]).toBeGreaterThan(out.late[a] * 1.05); expect(out.door).toEqual([1, 2]); expect(out.B).toBe(8);
});

test("a house rule never pays with something that means nothing under it", async () => {
  const page = await room(SETUP); const { LAW_IDS, lawBits } = await load<any>("data/oddnights"); (globalThis as any).bits = LAW_IDS.map((l: string) => [l, lawBits([l])]);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, bad: string[] = []; for (const [law, bits] of (globalThis as any).bits) for (let s = 1; s < 14; s++) { const r = G.make(s * 977, 4, bits); r.step(1 / 60, 0, 0, false); const pays = r.deeds.list.flatMap((o: any) => o.deed.pays); if (new Set(pays).size !== pays.length) bad.push(law + " twice"); if (law === "dash" && (pays.includes("lamp") || pays.includes("door"))) bad.push(law); if (law === "dark" && pays.includes("lamp")) bad.push(law); } return bad; });
  expect(out).toEqual([]);
});

test("a night with work in it replays to the last cap", async () => {
  test.setTimeout(180_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, r = new G.Run("cat", {}, 31337, 1, [], [], "city", [], null, 4), o = r.deeds.list[0], go: any = G.walker(r); let boons = 0; const wall = r.hurtPlayer; void wall;
    // The walker sets phase, experience and health by hand: a recorded night may not, so this one only steers.
    const f = G.field(r, o.x, o.y); for (let i = 0; i < 60 * 150 && r.phase !== "dead"; i++) { if (r.phase === "levelup") { r.choose(0); continue; } if (r.phase === "arcana") { r.chooseArcana(0); continue; } const cx = Math.floor(r.px / 16), cy = Math.floor(r.py / 16); let best = 1e9, gx = 0, gy = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = f[(cy + dy) * 256 + cx + dx]; if (v >= 0 && v < best) { best = v; gx = (cx + dx) * 16 + 8 - r.px; gy = (cy + dy) * 16 + 8 - r.py; } } const l = Math.hypot(gx, gy) || 1; r.step(1 / 60, gx / l, gy / l, i % 200 === 0); } boons = r.deeds.boons.length;
    const b = G.Run.replay("cat", {}, 31337, 1, JSON.parse(JSON.stringify(r.log)), { openShrine() {}, pickShrine() {} }), key = (q: any) => [q.score, q.kills, q.caps, Math.round(q.px * 100), Math.round(q.py * 100), Math.round(q.hp * 100), q.wave, q.deeds.boons.join(), q.deeds.list.map((w: any) => [w.x, w.y, w.deed.t, w.deed.n, w.done].join()).join()].join("|"); return { same: key(r) === key(b), key: key(r), boons, id: o.deed.id }; });
  console.log(JSON.stringify(out)); expect(out.same).toBe(true);
});

test("the weight never stays on a roof: off a flight it comes down where the dragon last stood", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, n = { 5: { over: 0, roof: 0 }, 4: { over: 0, roof: 0 } } as Record<number, { over: number; roof: number }>;
    for (const rules of [5, 4]) for (let s = 1; s <= 24; s++) { const r = G.calm(new G.Run("dragon", {}, s * 31337, 1, [], [], "city", [], null, rules)); r.hurtPlayer = () => {}; const o = r.objectives.find((q: any) => q.deed?.id === "weight"); if (!o) continue;
      r.level = 5; r.skills = []; r.px = o.x; r.py = o.y; const go = (x: number, y: number, d: boolean) => { r.step(1 / 60, x, y, d); r.phase = "play"; r.xp = 0; r.enemies = []; }; for (let i = 0; i < 5; i++) go(0, 0, false); if (!o.deed.held) continue;
      let to: number[] | null = null; const free = (x: number, y: number) => !r.col.circleBlocked(x, y, 6);
      for (let a = 0; a < 16 && !to; a++) { const x = Math.cos(a / 8 * Math.PI), y = Math.sin(a / 8 * Math.PI); for (let d = 40; d < 220 && !to; d += 8) { let deep = true; for (let j = -24; j <= 24; j += 8) for (let i = -24; i <= 24; i += 8) if (free(r.px + x * d + i, r.py + y * d + j)) deep = false; if (deep) to = [x, y, d]; } }
      if (!to) continue; const x0 = r.px, y0 = r.py; r.useAbility(); for (let i = 0; i < 300 && r.ability.on && Math.hypot(r.px - x0, r.py - y0) < to[2]; i++) go(to[0], to[1], false); if (!r.ability.on) continue;
      n[rules].over++; go(to[0], to[1], true); let near = 1e9; for (let y = -60; y <= 60; y += 3) for (let x = -60; x <= 60; x += 3) if (free(o.x + x, o.y + y)) near = Math.min(near, Math.hypot(x, y)); if (!o.deed.held && near >= 18) n[rules].roof++; }
    return n; });
  console.log(JSON.stringify(out)); expect(out[5].over).toBeGreaterThan(4); expect(out[5].roof).toBe(0); expect(out[4].roof).toBeGreaterThan(0);
});
