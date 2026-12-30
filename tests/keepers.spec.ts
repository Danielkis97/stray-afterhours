import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Rules 4: the ring is never too small, the keepers come in another order every night, in five kinds of weather, now and
// then two at once, and the street is empty while they are there. Everything without a browser but the last one.
const SETUP = `(async () => {
  const [{ Run, RULES }, ring, airs, { PAIRS }, { BOSS_CYCLE, ENEMIES }, plan, { Rng }, mech] = await Promise.all(["game/run", "game/ringspot", "game/airs", "data/pairs", "data/content", "game/keeperplan", "core/rng", "game/mechanics"].map((p) => load(p)));
  const hooks = { openShrine() {}, pickShrine() {} };
  const make = (o = {}) => { const r = new Run(o.who ?? "bull", {}, o.seed ?? 7, 1, [], [], "city", [], null, o.rules ?? RULES); r.log.rules = o.rules ?? RULES; r.said = []; r.onEvent = (k, t) => r.said.push(k + ":" + t); return r; };
  // Brings a keeper: place in the row, and what is wanted of him.
  const meet = (n, t = {}, o = {}) => { const r = make(o); r.phase = "play"; r.devTurn(n, t); r.devSkipWave(n * 5 + 4); return r; };
  // Plays on with somebody who walks in circles and does not die; "hit" is what a keeper loses a second.
  const go = (r, s, o = {}) => { for (let i = 0; i < s * 60; i++) { if (o.till?.(r)) return i / 60; if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); if (r.phase === "dead") return -1; if (!o.mortal) r.hp = r.stats.maxHp; o.each?.(r, i / 60);
    if (o.hit && r.boss && r.bossIntro <= 0 && i % 6 === 0) r.dealDamage(o.both && r.second && i % 12 ? r.second : r.boss, (o.hit / 10) / r.stats.damage, null, { noCrit: true }); const w = i / 60 * (o.w ?? 0.8); r.step(1 / 60, o.still ? 0 : Math.round(Math.cos(w) * 127) / 127, o.still ? 0 : Math.round(Math.sin(w) * 127) / 127, !o.still && i % 150 === 0); } return s; };
  const key = (q) => [q.score, q.kills, Math.round(q.px * 100), Math.round(q.py * 100), Math.round(q.hp * 100), q.wave, q.bossKills, q.enemies.length, q.enemies.reduce((n, e) => n + Math.round(e.x + e.y + e.hp), 0)].join();
  const again = (r, o = {}) => key(Run.replay(o.who ?? "bull", {}, o.seed ?? 7, 1, JSON.parse(JSON.stringify(r.log)), hooks));
  // The same without any help, so that the log knows everything: whoever stands in the ring falls to the console after a while, once or twice.
  const fair = (n, t, o) => { const r = meet(n, t, o); r.devSetSkill(r.skills[0].id, 5); r.devSetPassive("vitality", 5); for (const s of [18, 14]) { go(r, s, { mortal: true }); if (r.phase !== "play") go(r, 1, { mortal: true }); r.devBossPhase(); go(r, 8, { mortal: true }); r.devKillBoss(); } go(r, 6, { mortal: true }); return { same: key(r) === again(r, o), n: r.bossKills, open: !r.arena }; };
  globalThis.K = { fair, Run, RULES, ring, airs, PAIRS, BOSS_CYCLE, ENEMIES, plan, Rng, mech, hooks, make, meet, go, key, again };
})()`;
test.afterAll(shut);

test("the ring always has the floor of an open circle of 220, wherever somebody stands", async () => {
  test.setTimeout(240_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K, was: number[] = [], now: number[] = [], far: number[] = []; let shut = 0, placed = 0;
    for (let q = 1; q <= 60; q++) { const r = K.make({ seed: q * 7919 }), g = new K.Rng(q), way = new Set<number>(), st = [Math.floor(r.py / 8) * 512 + Math.floor(r.px / 8)]; way.add(st[0]);
      for (let n = 0; n < st.length; n++) for (const d of [1, -1, 512, -512]) { const e = st[n] + d; if (!way.has(e) && !r.col.circleBlocked(((e % 512) + 0.5) * 8, (Math.floor(e / 512) + 0.5) * 8, 6)) { way.add(e); st.push(e); } }
      for (let k = 0; k < 20; k++) { const c = st[Math.floor(g.next() * st.length)]; r.px = ((c % 512) + 0.5) * 8; r.py = (Math.floor(c / 512) + 0.5) * 8; const o = r.arenaSpot(), n = K.ring.ringSpot(r.col, r.px, r.py);
        was.push(K.ring.walkFloor(r.col, o.x, o.y, o.r)); now.push(n.floor); far.push(Math.hypot(n.px - r.px, n.py - r.py)); if (r.col.circleBlocked(n.px, n.py, 6) || Math.hypot(n.px - n.x, n.py - n.y) > n.r - 40) placed++; if (n.r < 240) shut++; } }
    const st = (l: number[]) => { const v = l.slice().sort((a, b) => a - b); return [v[0], v[Math.floor(v.length * 0.05)], v[v.length >> 1]].map(Math.round); };
    return { n: now.length, was: st(was), now: st(now), far: st(far), shut, placed, least: K.ring.RING_FLOOR }; });
  console.log(`floor in px², smallest / 5 % / median of ${out.n}: before ${out.was.join(" / ")}, now ${out.now.join(" / ")}`);
  expect(out.n).toBe(1200); expect(out.now[0]).toBeGreaterThanOrEqual(out.least); expect(out.now[1]).toBeGreaterThan(out.was[1] * 4); expect(out.now[2]).toBeGreaterThan(out.was[2]); expect(out.shut).toBe(0); expect(out.placed).toBe(0); expect(out.far[2]).toBeLessThan(60);
});

test("nothing in the ring traps anybody, and the kettle leaves room to walk", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K; let shut = 0, poles = 0, small = 1e9, tight = 1e9;
    for (let q = 1; q <= 40; q++) { const r = K.make({ seed: q * 31 }), g = new K.Rng(q); do { r.px = g.range(300, 3800); r.py = g.range(300, 3800); } while (r.col.circleBlocked(r.px, r.py, 6)); r.devTurn(5, { kind: "silverback" }); r.devSkipWave(29);
      const a = r.arena, seen = a.floor, col = r.col, could = new Set<number>(); K.ring.walkFloor(r.walls, a.x, a.y, a.r, a.x, a.y, could); // what could be walked if only walls stood here
      for (const c of could) if (!seen.has(c) && !col.circleBlocked(((c % 512) + 0.5) * 8, (Math.floor(c / 512) + 0.5) * 8, 6)) shut++;
      for (const p of r.map.props) if ((p.kind === "lamp" || p.kind === "tree") && Math.hypot(p.x - a.x, p.y - a.y) < a.r - 20 && col.blocked(p.x, p.y - 2) && !r.walls.blocked(p.x, p.y - 2) && !r.map.props.some((o: any) => o !== p && Math.abs(o.x - p.x) < (o.w ?? 10) / 2 + 9 && p.y - o.y < 9 && o.y - p.y < (o.h ?? 10) + 9)) poles++;
      small = Math.min(small, seen.size * 64); const by = K.ring.kettleBy(col, a); tight = Math.min(tight, K.ring.walkFloor(col, a.x, a.y, a.r - by)); }
    return { shut, poles, small, tight, least: K.ring.RING_FLOOR, kettle: K.ring.KETTLE_FLOOR }; });
  expect(out.poles).toBe(0); expect(out.shut).toBe(0); expect(out.small).toBeGreaterThanOrEqual(out.least); expect(out.tight).toBeGreaterThan(out.kettle * 0.9);
});

test("a bag without repeats, the Landlord last on wave 50, nobody before wave 5, and another order every night", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K, bad: string[] = [], first: Record<string, number> = {}, airs: Record<string, number> = {}, waves = new Set<string>(); let pairs = 0;
    for (let q = 1; q <= 600; q++) { const p = new K.plan.KeeperPlan(q * 13), t = Array.from({ length: 20 }, (_, n) => p.turn(n)); first[t[0].kind] = (first[t[0].kind] ?? 0) + 1;
      const met: string[] = []; for (const x of t.slice(0, 9)) { if (x.pair) pairs++; met.push(...(x.pair ? x.pair.who : [x.kind])); }
      const two = t.slice(0, 9).some((x) => x.pair), bag = two ? met.slice(0, 9) : met; if (new Set(bag).size !== 9 || bag.includes("landlord")) bad.push(`${q} bag ${bag}`); if (two && !met.slice(0, 3).includes(met[9])) bad.push(`${q} comes back ${met[9]}`);
      for (const n of [9, 19]) if (t[n].kind !== "landlord" || t[n].wave !== n * 5 + 4) bad.push(`${q} landlord ${t[n].kind} ${t[n].wave}`);
      t.forEach((x, n) => { waves.add(`${x.wave - (n * 5 + 4)}`); airs[x.air] = (airs[x.air] ?? 0) + 1; if (x.n !== n || Math.abs(x.wave - (n * 5 + 4)) > 1 || (n && x.wave - t[n - 1].wave < 4)) bad.push(`${q} place ${n} wave ${x.wave}`); if (n && x.air === t[n - 1].air) bad.push(`${q} twice ${x.air}`); if (x.pair && (n % 10 < 5 || n % 10 > 7)) bad.push(`${q} pair at ${n}`); if (p.at(x.wave) !== x || p.next(x.wave) !== x || (n && p.next(t[n - 1].wave + 1) !== x)) bad.push(`${q} lookup ${n}`); }); if (t[0].wave < 4) bad.push(`${q} early`); }
    return { bad: bad.slice(0, 5), first, airs, waves: [...waves].sort(), pairs: pairs / 600 }; });
  expect(out.bad).toEqual([]); expect(Object.keys(out.first).length).toBe(9); expect(Math.min(...Object.values(out.first))).toBeGreaterThan(35); expect(Object.keys(out.airs).length).toBe(5); expect(out.waves).toEqual(["-1", "0", "1"]); expect(out.pairs).toBeGreaterThan(0.5); expect(out.pairs).toBeLessThan(0.7);
});

test("strength belongs to the place in the row, and an old night keeps the old row", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K, hp = (rules: number, w: number, kind?: string) => { const r = K.make({ rules }); if (kind) r.devTurn((w + 1) / 5 - 1, { kind }); r.devSkipWave(w); return [r.boss.kind, Math.round(r.boss.max)]; };
    const old = [4, 9, 29, 49, 54].map((w) => hp(3, w)), now = [4, 9, 29, 49, 54].map((w) => hp(4, w, "scrapjaw")), late = (() => { const r = K.make(); r.plan.fix(3, { wave: 18, kind: "fatcat" }); r.startWave(18); return [!!r.boss?.boss.late, Math.round(r.boss.max)]; })(), four = hp(3, 19);
    // the row of an old night: a keeper on every fifth wave, in the order they always had, and nobody in between
    const row = (() => { const r = K.make({ rules: 3 }), l: string[] = []; for (let w = 0; w < 50; w++) { r.boss = null; r.arena = null; r.startWave(w); if (r.boss) l.push(`${w}:${r.boss.kind}`); } return l; })();
    return { old, now, late, four, row, cycle: K.BOSS_CYCLE.map((k: string, i: number) => `${i * 5 + 4}:${k}`) }; });
  out.now.forEach(([k, hp]: any, i: number) => { expect(k).toBe("scrapjaw"); expect(Math.abs(hp - (out.old[i][1] as number))).toBeLessThanOrEqual(2); });
  expect(out.late[0]).toBe(true); expect(Math.abs((out.late[1] as number) - (out.four[1] as number))).toBeLessThanOrEqual(2); expect(out.row).toEqual(out.cycle);
});

for (const air of ["fire", "fog", "dark", "flood", "cordon"]) test(`${air}: from the first second to the last, nobody gets out, and it replays`, async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate((air) => { const K = (globalThis as any).K, n = K.airs.AIRS.indexOf(air), o = { seed: 40 + n * 9 }, r = K.meet(n, { air, kind: ["ratking", "dogcatcher", "madamenine", "scrapjaw", "gatorking"][n] }, o), full = r.boss.max; let bad = 0, crowd = 0, touched = 0, small = 1e9; const kind = r.arena.air.kind, start = r.enemies.filter((e: any) => !e.dead && !e.def.boss && !e.def.structure).length;
    const secs = K.go(r, 200, { hit: full / 75, till: (r: any) => !r.boss, each: (r: any, t: number) => { const a = r.arena; if (!a || r.bossIntro > 0) return; const rr = r.arenaRadius(), d = Math.hypot(r.px - a.x, r.py - a.y); small = Math.min(small, K.ring.walkFloor(r.col, a.x, a.y, Math.round(t * 60) % 30 ? 1e-9 : rr) || 1e9); if (d > rr - 9 || (r.col.circleBlocked(r.px, r.py, 5) && [0, 1, 2, 3, 4, 5, 6, 7].some((i) => { const X = r.px + Math.cos(i * 0.785) * 5, Y = r.py + Math.sin(i * 0.785) * 5; return r.col.blocked(X, Y) && !r.col.under(X, Y); })) || Math.hypot(r.boss.x - a.x, r.boss.y - a.y) > rr) bad++; /* over a planter he may hop (rules 6) */ crowd = Math.max(crowd, r.enemies.filter((e: any) => !e.dead && !e.def.boss && !e.def.structure).length); if (d > rr - 11) touched++; } });
    // and now on purpose: straight out, again and again
    const s = K.meet(n, { air }, { seed: 90 + n }); K.go(s, 7.2, { still: true }); const a = s.arena, hp0 = s.hp, caps0 = (s.caps = 50); let out = 0, lost = 0; for (let i = 0; i < 60 * 9; i++) { const was = s.hp; s.hp = s.stats.maxHp; if (s.phase !== "play") s.phase = "play"; s.step(1 / 60, Math.round(((s.px - a.x) / (Math.hypot(s.px - a.x, s.py - a.y) || 1)) * 127) / 127, Math.round(((s.py - a.y) / (Math.hypot(s.px - a.x, s.py - a.y) || 1)) * 127) / 127, i % 40 === 0); lost = Math.max(lost, s.stats.maxHp - s.hp); if (Math.hypot(s.px - a.x, s.py - a.y) > s.arenaRadius() - 9) out++; void was; }
    return { kind, start, secs, bad, crowd, small, same: K.fair(n, { air }, o), strokes: r.bossKills, open: !r.arena && !r.turnNow, out, lost: lost > 0, caps: s.caps < caps0, gone: !!a.air.gone, said: s.said.filter((q: string) => /^toast/.test(q)).join(), hp0 }; }, air);
  expect(out.kind).toBe(air); expect(out.start).toBe(0); expect(out.secs).toBeGreaterThan(30); expect(out.secs).toBeLessThan(200); expect(out.bad).toBe(0); expect(out.out).toBe(0); expect(out.same.same).toBe(true); expect(out.same.open).toBe(true); expect(out.strokes).toBe(1); expect(out.open).toBe(true);
  expect(out.small).toBeGreaterThan(150_000); expect(out.crowd).toBeLessThanOrEqual(24); if (air === "fog") expect(out.gone).toBe(true); if (air === "cordon") expect(out.caps).toBe(true);
});

test("the lamps of a power cut daze a keeper, the tape holds one who runs into it, the fog sends one across", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K;
    const lamp = (() => { const r = K.meet(1, { air: "dark", kind: "fatcat" }, { seed: 12 }); K.go(r, 7.2, { still: true }); const l = r.arena.air.lamps[0], e = r.boss; let n = 0; K.go(r, 40, { still: true, till: () => l.rest > 0, each: () => { r.px = l.x + 8; r.py = l.y + 4; e.x = l.x + 60; e.y = l.y; n++; } }); return { lamps: r.arena.air.lamps.length, held: n / 60, state: e.state, t: e.t, stars: (e.boss.stars ?? 0) > r.time, twice: K.airs.daze(r, e, 2) }; })();
    const tape = (() => { const r = K.meet(1, { air: "cordon", kind: "gatorking" }, { seed: 12 }); K.go(r, 7.2, { still: true }); const e = r.boss, a = r.arena; e.boss.inv = 0; e.x = a.x + a.r - 40; e.y = a.y; r.px = a.x - 100; r.py = a.y; e.state = 3; e.t = 0; Object.assign(e.boss, { mk: 2, ma: 0, mt: 1, mspd: 420, mdmg: 0.1, mhit: true }); K.go(r, 0.5, { still: true }); return [e.state, (e.boss.stars ?? 0) > r.time]; })();
    const fog = (() => { const r = K.meet(1, { air: "fog" }, { seed: 12 }); K.go(r, 7.2, { still: true }); const a = r.arena, p = K.ring.nearFloor(r.col, a.x + a.r, a.y, a, 14); r.px = p.x; r.py = p.y; for (let i = 0; i < 60 && !a.air.gone; i++) { r.hp = r.stats.maxHp; r.step(1 / 60, 1, 0, false); } const q = a.air.gone; return q ? [q.x > a.x, q.tx < a.x, Math.hypot(q.x - q.tx, q.y - q.ty) > a.r] : null; })();
    return { lamp, tape, fog }; });
  expect(out.lamp.lamps).toBeGreaterThanOrEqual(3); expect(out.lamp.held).toBeGreaterThan(1); expect(out.lamp.held).toBeLessThan(1.4); expect(out.lamp.stars).toBe(true); expect(out.lamp.state).toBe(2); expect(out.lamp.twice).toBe(false);
  expect(out.tape).toEqual([2, true]); expect(out.fog).toEqual([true, true, true]);
});

test("two at the door: one after the other, together as strong as one, and the last takes over", async () => {
  test.setTimeout(240_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K; return K.PAIRS.flatMap((p: any, i: number) => [false, true].map((swap) => { const o = { seed: 300 + i }, r = K.meet(6, { pair: p.id, air: "fire" }, o), one = K.meet(6, { kind: "scrapjaw", air: "fire" }, o).boss.max, full = r.boss.max + r.second.max, first = swap ? r.second : r.boss, last = swap ? r.boss : r.second; let both = 0, turns = 0, was = 0, crew = 0, p2 = 0; const strikes: Record<string, number> = {};
    const secs = K.go(r, 260, { till: (r: any) => !r.boss, each: (r: any, t: number) => { if (r.bossIntro > 0) return; const d = r.duo; if (r.second) { if (!first.dead && last.boss.phase) p2++; const act = [r.boss, r.second].filter((e: any) => e.state !== 0 && e.state !== 2 && e.state !== 9); if (act.length > 1) both++; if (d.turn !== was) { was = d.turn; turns++; } for (const e of act) strikes[e.kind] = (strikes[e.kind] ?? 0) + 1; crew = Math.max(crew, r.enemies.length - 2); } const w = Math.round(t * 60); if (w % 6 === 0) r.dealDamage(first.dead ? last : first, full / 750 / r.stats.damage, null, { noCrit: true }); } });
    return { id: p.id, swap, share: full / one, secs, both, turns, p2, strikes: Object.keys(strikes).length, strokes: [...r.bossKinds].sort().join() === [...p.who].sort().join(), n: r.bossKills, twos: r.twos, wears: last.boss.wears === first.kind, tricks: last.boss.late.tricks.length, stand: last.boss.phase, line: r.said.some((s: string) => p.alone.some((l: string) => s === "phase2:" + l)), cards: r.said.filter((s: string) => /^arcana/.test(s)).length, ult: r.ultLevel, same: K.fair(6, { pair: p.id }, o), over: !r.arena && !r.duo && !r.second }; })); });
  for (const o of out) { const at = JSON.stringify(o); expect(Math.abs(o.share - 1), at).toBeLessThan(0.02); expect(o.both, at).toBe(0); expect(o.p2, at).toBe(0); expect(o.turns, at).toBeGreaterThan(4); expect(o.strikes, at).toBe(2); expect(o.strokes, at).toBe(true); expect([o.n, o.twos], at).toEqual([2, 1]); expect(o.wears, at).toBe(true); expect(o.tricks, at).toBe(2); expect(o.stand, at).toBe(1); expect(o.line, at).toBe(true); expect(o.same, at).toEqual({ same: true, n: 2, open: true }); expect(o.over, at).toBe(true); expect(o.secs, at).toBeLessThan(200); }
});

test("a keeper who is due waits until the one before him has fallen, and the van comes after each", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K, r = K.make({ seed: 3 }), t0 = r.plan.turn(0), t1 = r.plan.turn(1); r.spawnTick = () => {}; r.street.step = () => {}; const kinds: string[] = [], vans: number[] = []; const say = r.onEvent; r.onEvent = (k: string, t: string) => { if (k === "boss") kinds.push(`${r.wave}:${r.boss.kind}`); if (k === "exfil") vans.push(r.wave); say(k, t); };
    K.go(r, 60 * (t1.wave + 1) + 40, { still: true, each: () => { if (r.boss) r.boss.hp = r.boss.max; } }); const during = kinds.slice(), waits = r.owed.length; r.boss.boss.inv = 0; r.boss.hp = 0; r.kill(r.boss); K.go(r, 90, { still: true }); return { during, waits, after: kinds, vans, plan: [`${t0.wave}:${t0.kind}`, t1.kind], first: t1.wave }; });
  expect(out.during).toEqual([out.plan[0]]); expect(out.waits).toBe(1); expect(out.after.length).toBe(2); expect(out.after[1].split(":")[1]).toBe(out.plan[1]); expect(Number(out.after[1].split(":")[0])).toBeGreaterThan(out.first); expect(out.vans.length).toBe(1);
});

test("a night of rules 3 replays exactly, with its keepers, its ring of fire and its crowd", async () => {
  test.setTimeout(150_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const K = (globalThis as any).K; return [[3, 4], [3, 29], [1, 9], [4, 29]].map(([rules, w]) => { const o = { seed: 60 + w, rules }, r = K.make(o); r.phase = "play"; r.devSkipWave(w); const kind = r.boss.kind, air = r.arena.air?.kind; K.go(r, 70, { mortal: true }); return { rules, w, kind, air: air ?? "", same: K.key(r) === K.again(r, o), kills: r.kills, row: K.BOSS_CYCLE[(w + 1) / 5 - 1] }; }); });
  for (const o of out) { expect(o.same, JSON.stringify(o)).toBe(true); if (o.rules < 4) { expect(o.kind).toBe(o.row); expect(o.air).toBe(""); } else expect(o.air).not.toBe(""); }
});

test("every keeper has three lines, a gag, a trace and a word on the radio, and every text about the order is true", async () => {
  await room(SETUP);
  const out = await (0, eval)(`(async () => {
    const { BOSS_CYCLE, ENEMIES, make } = K, [E, G, C, B, L, F, A, T, bosses] = await Promise.all(["data/entrances", "gfx/gags", "core/aircues", "data/bell", "game/loot", "game/keeperfight", "game/airs", "data/tales", "game/bossdefs"].map((p) => load(p))), bad = [], all = [...BOSS_CYCLE, "broodmother", "winder"];
    for (const k of all) { const e = E.ENTRANCES[k]; if (!e || e.say.length < 3 || new Set(e.say).size !== e.say.length) bad.push(k + " lines"); if (e.say.some((s) => s.length > 72)) bad.push(k + " too long"); if (!G.GAGS[k]) bad.push(k + " gag"); if (BOSS_CYCLE.includes(k) && (!G.OMENS[k] || e.radio.length < 2)) bad.push(k + " on the way"); }
    for (const a of A.AIRS) { const q = A.AIR_TEXT[a]; if (!C.AIR_CUES[a] || !q.card || !q.hint || !q.read) bad.push(a); if (a !== "fire" && !T.AIR_TALE[q.src]) bad.push(a + " tale"); }
    // Whoever is announced for the next wave is the one who comes, all night long.
    let told = 0; for (let seed = 1; seed <= 12; seed++) { const r = make({ seed }); for (let i = 0; i < 52; i++) { const n = F.nextTurn(r), t = n && n.wave === i + 1 ? n : null, now = r.plan.at(i + 1); if ((t?.kind ?? "") !== (now?.kind ?? "")) bad.push(seed + ":" + i); if (t) told++; r.wave = i + 1; } }
    // What opens a new Waker does not hang on who happens to come first tonight.
    const p = L.emptyProfile(), done = () => ["frog", "bull", "zombie", "dragon"].map((s) => L.UNLOCKS[s].done(p)); const no = done(); L.recordRun(p, "bear", 6, 0, ["mothmother"]); L.recordRun(p, "frog", 12, 0, ["silverback", "scrapjaw"]); L.recordRun(p, "robot", 12, 0, ["silverback", "scrapjaw"]); const some = done(); const old = L.emptyProfile(); old.perClass = { robot: { bestWave: 16, best: 0, bosses: ["fatcat"] } };
    return { bad, told, no, some, old: L.UNLOCKS.zombie.done(old), where: [1, 11].map((n) => B.whereOf(n)[0].text), goals: Object.values(L.UNLOCKS).map((u) => u.goal).filter((g) => /\\(wave/.test(g)) };
  })()`) as any;
  expect(out.bad).toEqual([]); expect(out.told).toBeGreaterThanOrEqual(110); expect(out.no).toEqual([false, false, false, false]); expect(out.some).toEqual([true, true, false, false]); expect(out.old).toBe(true); expect(out.where).toEqual(["up top, by wave 46", "up top, wave 50"]); expect(out.goals).toEqual([]);
});

test("a wheel comes back to whoever of the two threw it", async () => {
  await room(SETUP);
  const out = await (0, eval)(`(() => {
    const { meet } = K, r = meet(6, { pair: "crowns" }); r.bossIntro = 0; const [a, b] = [r.boss, r.second], res = [];
    for (const thrower of [a, b]) { a.x = r.arena.x - 90; b.x = r.arena.x + 90; a.y = b.y = r.arena.y; const s = { x: r.arena.x, y: r.arena.y, vx: 0, vy: -40, t: 1, life: 5, wmode: "boomerang", src: thrower.kind }; for (let i = 0; i < 40; i++) r.wheelPath(s, 1 / 60); res.push(Math.sign(s.vx)); }
    return res;
  })()`) as any;
  expect(out).toEqual([-1, 1]);
});

test("in the game: a shape before he comes, two bars while two of them stand, one of them struck out at the end", async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all&undercity=");
  await page.waitForFunction(() => { const w = window as any; if (!w.__night?.hub) { const b = document.querySelector<HTMLElement>("#cr-save"); if (b?.offsetParent) b.click(); return false; } return true; }, null, { timeout: 45_000, polling: 200 });
  await page.evaluate(() => (window as any).__night.startRun()); await page.waitForFunction(() => (window as any).__night.run?.phase === "play");
  await page.evaluate(() => { const r = (window as any).__night.run; r.hurtPlayer = () => {}; r.enemies = []; r.xp = -1e9; r.plan.fix(6, { wave: 34, air: "flood" }); r.devTurn(6, { pair: "crowns", air: "flood" }); r.devSkipWave(33); });
  await expect(page.locator("#ahead canvas")).toHaveCount(1); await expect(page.locator("#ahead b")).toHaveText("Two of them"); await expect(page.locator("#ahead img")).toHaveCount(0);
  // One picture: two dark shapes in the light on its left, the street without any of them on its right.
  const ink = await page.locator("#ahead canvas").evaluate((c) => { const m = c as HTMLCanvasElement, d = m.getContext("2d")!.getImageData(0, 0, m.width, m.height).data, n = [0, 0]; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 40) n[(i / 4) % m.width < 76 ? 0 : 1]++; return { n, of: m.width * m.height }; });
  expect(ink.n[0]).toBeGreaterThan(ink.of * 0.1); expect(ink.n[1]).toBeLessThan(ink.of * 0.02);
  await page.evaluate(() => (window as any).__night.run.devSkipWave(34));
  await page.waitForFunction(() => !!(window as any).__night.run.second); await page.evaluate(() => { const r = (window as any).__night.run; r.bossIntro = 0; });
  await expect(page.locator("#boss .duo-bars > div")).toHaveCount(2); await expect(page.locator("#boss-name")).toHaveText("TWO CROWNS"); await expect(page.locator("#boss .duo-bars .fell")).toHaveCount(0);
  await expect(page.locator("#boss .duo-bars .bar").nth(1)).toBeVisible();
  await page.evaluate(() => (window as any).__night.run.devKillBoss());
  await expect(page.locator("#boss .duo-bars .fell")).toHaveCount(1); await expect(page.locator("#boss-title")).toHaveText("One left");
});
