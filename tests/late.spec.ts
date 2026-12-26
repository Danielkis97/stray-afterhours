import { test, expect, type Page } from "@playwright/test";

// The Tollkeepers from wave 20 on (game/late) and what each step of heat adds (rules 2).
const SETUP = `(async () => {
  const [{ Run, RULES, HEAT_RULES }, late, { ENEMIES }] = await Promise.all(["game/run", "game/late", "data/content"].map((p) => import("/src/night/" + p + ".ts")));
  const hooks = { openShrine() {}, pickShrine() {} };
  // A night with nobody but the keeper; blows are counted instead of felt.
  const make = (wave, o = {}) => { const r = new Run("cat", {}, o.seed ?? 5, o.heat ?? 1); r.log.rules = o.rules ?? RULES; r.said = []; r.hits = []; r.onEvent = (k, t) => r.said.push(k + ":" + t); r.hurtPlayer = (n) => { r.hits.push(n); }; r.xp = -1e9; r.phase = "play"; r.devSkipWave(wave - 1); r.bossIntro = 0; if (r.boss) { r.boss.boss.inv = 0; r.boss.hp = r.boss.max = 1e12; } return r; };
  const go = (r, s, each, dx = 0, dy = 0) => { for (let i = 0; i < s * 60; i++) { r.phase = "play"; r.bossIntro = 0; r.xp = -1e9; r.waveT = Math.max(r.waveT ?? 0, 1); r.step(1 / 60, dx, dy, false); if (each?.(i) === false) return i / 60; } return s; };
  const tick = (r, dt) => { for (const t of r.timers) { t.t -= dt; if (t.t <= 0) t.fn(); } r.timers = r.timers.filter((t) => t.t > 0); };
  window.L = { tick, Run, RULES, HEAT_RULES, late, ENEMIES, hooks, make, go };
})()`;
const KEEPERS = [["gatorking", 20], ["pigeonqueen", 25], ["silverback", 30], ["madamenine", 35], ["scrapjaw", 40], ["mothmother", 45], ["landlord", 50], ["ratking", 55], ["dogcatcher", 60], ["fatcat", 65]] as const;
const lab = async (page: Page) => { const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.goto("/night.html?mute=1"); await page.waitForFunction("!!(window.__night && window.__night.startRun)", undefined, { timeout: 60_000 }); await page.evaluate(SETUP); return errors; };

test("nothing new before wave 20, in an old night, in the Depths or the Tower", async ({ page }) => {
  const errors = await lab(page);
  const out = await page.evaluate(() => { const L = (window as any).L, kit = (w: number, o = {}) => !!L.make(w, o).boss?.boss.late;
    const other = (stage: string) => { const r = L.make(20); r.stage = stage; return !!L.late.lateKit(r, "gatorking", 0); };
    return { early: [5, 10, 15].map((w) => kit(w)), late: [20, 25, 50].map((w) => kit(w)), old: [20, 50, 55].map((w) => kit(w, { rules: 1 })), under: other("depths"), tower: other("tower"), first: L.make(20).boss.boss.late.lent, second: typeof L.make(55).boss.boss.late.lent }; });
  expect(out).toEqual({ early: [false, false, false], late: [true, true, true], old: [false, false, false], under: false, tower: false, first: undefined, second: "string" }); expect(errors).toEqual([]);
});

for (const [kind, wave] of KEEPERS) test(`${kind}: the new trick comes first, is marked in time, can be survived and comes again`, async ({ page }) => {
  test.setTimeout(120_000); const errors = await lab(page);
  const out = await page.evaluate(({ kind, wave }) => { const L = (window as any).L, r = L.make(wave), e = r.boss, l = e.boss.late, name = L.late.LATE_TRICKS[kind].name;
    const seen: string[] = [], marks = new Set<any>(); let short = 9, most = 0, free = true, first = -1;
    const state = () => (kind === "ratking" ? (e.state === 5 || e.state === 6 ? e.state - 5 : -1) : e.state === 1 && e.boss.v >= l.base ? e.boss.v - l.base : -1); let was = -1;
    L.go(r, 60, (i: number) => { const s = state(); if (s >= 0 && was < 0) { seen.push(l.tricks[s].name); if (first < 0) first = i / 60; } was = s;
      for (const t of r.telegraphs) if (t.own === e.id && !marks.has(t)) { marks.add(t); if (t.look !== "free") short = Math.min(short, t.max - t.t); } most = Math.max(most, r.telegraphs.length);
      if (!Number.isFinite(e.x + e.y + r.px)) free = false; });
    return { kind: e.kind, name: name, first, own: seen.filter((n) => n === name).length, lent: seen.length - seen.filter((n) => n === name).length, short: Math.round(short * 100) / 100, most, free, hits: r.hits.length, worst: Math.max(0, ...r.hits), max: r.maxHp, said: r.said.filter((s: string) => /laststand/.test(s)).length }; }, { kind, wave });
  expect(out.kind).toBe(kind); expect(out.first).toBeGreaterThanOrEqual(0); expect(out.first).toBeLessThan(9); // the first thing it does
  expect(out.own).toBeGreaterThanOrEqual(2); expect(out.lent > 0).toBe(wave > 50); expect(out.free).toBe(true); expect(out.said).toBe(0);
  expect(out.short).toBeGreaterThanOrEqual(0.55); expect(out.most).toBeLessThan(80); expect(errors).toEqual([]);
});

test("every blow of a trick lands inside its mark and nowhere else", async ({ page }) => {
  test.setTimeout(120_000); const errors = await lab(page);
  // For every trick: put the player on many spots of the ring and compare what hit with the mark that lay there.
  const out = await page.evaluate(() => { const L = (window as any).L, bad: string[] = []; let hits = 0, checked = 0;
    const inside = (t: any, x: number, y: number, m: number) => { const rx = x - t.x, ry = y - t.y; if (!t.line) return Math.hypot(rx, ry / 0.7) < t.r + m; const { dx, dy, len, w } = t.line;
      if (t.look === "wheel") { const d = Math.hypot(rx, ry), q = Math.PI / 2, a = Math.abs((((Math.atan2(ry, rx) - Math.atan2(dy, dx)) % q) + q * 1.5) % q - q / 2); return d > 22 - m && d < len + m && a < Math.PI / 8 + m / Math.max(d, 22); }
      const along = rx * dx + ry * dy, off = Math.abs(rx * dy - ry * dx), half = t.look === "tooth" ? (w / 2) * (1 - Math.max(0, Math.min(1, along / len)) ** 1.6) : w / 2; return along > -m && along < len + m && off < half + m; };
    for (const kind of Object.keys(L.late.LATE_TRICKS)) { const r = L.make(20), e = r.boss, a = r.arena; e.x = a.x; e.y = a.y - 60; r.px = a.x + 30; r.py = a.y + 40;
      const c = { run: r, e, ang: Math.atan2(r.py - e.y, r.px - e.x), dist: 100, col: "#ffffff", p2: false, hit: (k: number) => k }; r.telegraphs = []; r.shots = []; L.late.LATE_TRICKS[kind].go(c);
      let q = 0; for (let i = 0; i < 60 * 6; i++) { r.time += 1 / 60; const due = r.telegraphs.filter((t: any) => t.t + 1 / 60 >= t.max); q += 0.9; const d = 20 + ((i * 37) % 230); r.px = a.x + Math.cos(q) * d; r.py = a.y + Math.sin(q) * d;
        const before = due.slice(), at = [r.px, r.py]; for (const t of before) for (let j = 0; j < 9; j++) { // nine spots around and in the mark; what else the blow sets off counts once
          const L0 = t.line, along = L0 ? L0.len * (j % 3) * 0.45 + 2 : 0, off = L0 ? (Math.floor(j / 3) - 1) * (L0.w || 60) * 0.55 : 0; r.px = L0 ? t.x + L0.dx * along - L0.dy * off : t.x + ((j % 3) - 1) * t.r * 0.8; r.py = L0 ? t.y + L0.dy * along + L0.dx * off : t.y + (Math.floor(j / 3) - 1) * t.r * 0.6;
          const keep = [r.timers.length, r.shots.length]; r.hits.length = 0; t.onDone?.(); if (j) { r.timers.length = keep[0]; r.shots.length = keep[1]; r.particles.length = 0; r.beams.length = 0; }
          const hit = r.hits.length > 0; checked++; if (hit) hits++; if (t.look === "free" ? hit : hit ? !inside(t, r.px, r.py, 4.5) : inside(t, r.px, r.py, 3.5)) bad.push(`${kind} ${t.look ?? (t.line ? "bar" : "ring")} ${hit}`); }
        [r.px, r.py] = at; for (const t of r.telegraphs) t.t += 1 / 60; r.telegraphs = r.telegraphs.filter((t: any) => !before.includes(t)); L.tick(r, 1 / 60); } }
    return { bad: bad.slice(0, 8), hits, checked }; }).catch((e) => ({ bad: [String(e).slice(0, 200)], hits: 0, checked: 0 }));
  expect(out.bad).toEqual([]); expect(out.checked).toBeGreaterThan(1000); expect(out.hits).toBeGreaterThan(300); expect(errors).toEqual([]);
});

test("the last stand comes once, and every other pause is gone after it", async ({ page }) => {
  test.setTimeout(120_000); const errors = await lab(page);
  const out = await page.evaluate(() => { const L = (window as any).L; return ["gatorking:20", "ratking:55", "scrapjaw:40"].map((k) => { const [kind, w] = k.split(":"), r = L.make(Number(w)), e = r.boss; L.go(r, 6); const before = !!e.boss.late.stand;
      e.hp = e.max * 0.24; const cds: number[] = []; let was = e.state; L.go(r, 30, () => { if (was !== 0 && e.state === 0) cds.push(Math.round(e.cd * 100) / 100); was = e.state; });
      return { kind, same: e.kind === kind, before, after: e.boss.late.stand, said: r.said.filter((s: string) => s.startsWith("laststand")).length, short: cds.filter((c) => c <= 0.3).length, long: cds.filter((c) => c > 0.3).length }; }); });
  for (const o of out) { expect(o.same).toBe(true); expect(o.before).toBe(false); expect(o.after).toBe(true); expect(o.said).toBe(1); expect(o.short, JSON.stringify(o)).toBeGreaterThan(0); expect(o.long, JSON.stringify(o)).toBeGreaterThan(0); }
  expect(errors).toEqual([]);
});

test("heat: a friend from 1.5x, a second trait from 2x, short pauses at 3x, and none of it in an old night", async ({ page }) => {
  test.setTimeout(120_000); const errors = await lab(page);
  const out = await page.evaluate(() => { const L = (window as any).L;
    const crowd = (heat: number, rules?: number) => { const r = L.make(8, { heat, ...(rules ? { rules } : {}) }); r.enemies = []; r.boss = null; r.arena = null; r.spawnTick = () => {}; const e = r.addEnemy("bandit", r.px + 90, r.py, { elite: true }); L.go(r, 0.1);
      const all = r.enemies.filter((q: any) => q.kind === "bandit" && !q.dead), f = all.find((q: any) => q.friend); return [all.length, !!e.affix, !!e.affix2, e.affix2 !== e.affix, !!f && f.elite && f.max < e.max * 0.6 && f.max > e.max * 0.4]; };
    const loot = () => { const r = L.make(8, { heat: 3 }); r.enemies = []; r.boss = null; r.arena = null; r.spawnTick = () => {}; r.addEnemy("bandit", r.px + 90, r.py, { elite: true }); L.go(r, 0.1); const f = r.enemies.find((q: any) => q.friend), n = r.pickups.length; f.hp = 0; r.kill(f); L.go(r, 0.1); return { fell: f.dead, chest: r.pickups.slice(n).some((p: any) => p.kind === "chest" || p.kind === "key") }; };
    const pause = (heat: number, rules?: number) => { const r = L.make(5, { heat, ...(rules ? { rules } : {}) }), e = r.boss; let sum = 0, was = e.state; L.go(r, 40, () => { if (was !== 0 && e.state === 0) sum++; was = e.state; }); return sum; };
    return { cold: crowd(1), warm: crowd(1.5), hot: crowd(2), old: crowd(3, 1), loot: loot(), moves: [pause(2), pause(3)], oldMoves: [pause(3, 1) === pause(2, 1)], texts: L.HEAT_RULES.length }; });
  expect(out.cold).toEqual([1, true, false, true, false]); expect(out.warm).toEqual([2, true, false, true, true]); expect(out.hot).toEqual([2, true, true, true, true]); expect(out.old).toEqual([1, true, false, true, false]);
  expect(out.loot).toEqual({ fell: true, chest: false }); expect(out.moves[1]).toBeGreaterThan(out.moves[0]); expect(out.texts).toBe(3); expect(errors).toEqual([]);
});

test("at normal heat the first waves are the same as before, and a hot late night replays exactly", async ({ page }) => {
  test.setTimeout(150_000); const errors = await lab(page);
  const out = await page.evaluate(() => { const L = (window as any).L, key = (q: any) => [q.score, q.kills, Math.round(q.px * 100), Math.round(q.hp * 100), q.wave, q.enemies.length, q.enemies.reduce((n: number, e: any) => n + Math.round(e.x + e.y + e.hp), 0)].join();
    const play = (rules: number, heat: number, wave: number, s: number, seed = 91) => { const r = new L.Run("bull", {}, seed, heat); r.log.rules = rules; r.onEvent = () => {}; if (wave) { r.phase = "play"; r.devSkipWave(wave - 1); }
      for (let i = 0; i < 60 * s && r.phase !== "dead"; i++) { if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.pickArcana?.(0); r.step(1 / 60, Math.round(Math.cos(i / 90) * 127) / 127, Math.round(Math.sin(i / 90) * 127) / 127, i % 200 === 0); } return r; };
    const again = (r: any, heat: number, seed = 91) => key(L.Run.replay("bull", {}, seed, heat, JSON.parse(JSON.stringify(r.log)), L.hooks));
    const a = play(1, 1, 0, 100), b = play(2, 1, 0, 100), hot = [20, 55].map((w) => { const r = play(2, 3, w, 25); return [key(r) === again(r, 3), r.enemies.length > 0 || r.phase === "dead"]; });
    return { same: key(a) === key(b), kills: b.kills, hot }; });
  expect(out.same).toBe(true); expect(out.kills).toBeGreaterThan(5); expect(out.hot).toEqual([[true, true], [true, true]]); expect(errors).toEqual([]);
});
