import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Every keeper has a game of his own (game/mechanics): whoever answers it right stops him, whoever does not pays, it is
// over in time either way, and a night with it replays the same. Everything without a browser.
const SETUP = `(async () => {
  const [{ Run, RULES }, mech, { BOSS_CYCLE }] = await Promise.all(["game/run", "game/mechanics", "data/content"].map((p) => load(p)));
  const hooks = { openShrine() {}, pickShrine() {} }, W = globalThis;
  const meet = (kind, o = {}) => { const r = new Run("bull", {}, o.seed ?? 7, 1, [], [], "city", [], null, o.rules ?? RULES); r.log.rules = o.rules ?? RULES; r.said = []; r.onEvent = (k, t) => r.said.push(k + ":" + t); r.phase = "play"; r.devTurn(o.n ?? 2, { kind, air: "fire" }); r.devSkipWave((o.n ?? 2) * 5 + 4); return r; };
  const tick = (r, x = 0, y = 0, dash = false, mortal = false) => { if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); if (!mortal) r.hp = r.stats.maxHp; r.step(1 / 60, x, y, dash); };
  // Until his game begins. His ordinary moves are kept quiet, so that what is measured belongs to the game.
  const until = (r, s = 40) => { for (let i = 0; i < s * 60; i++) { if (r.boss?.boss.own?.on) return i / 60; if (r.boss) { r.boss.cd = 9; r.skills = []; } tick(r); } return -1; };
  // What the right answer looks like, as a place to stand; null is "stay where you are".
  const answer = {
    ratking: (r, e, o) => (o.t > 0.8 ? { x: o.x, y: o.y } : null),
    dogcatcher: (r, e, o) => { if (!o.tied) { e.x = o.x + 60; e.y = o.y; return null; } const a = r.arena, d = Math.hypot(a.x - e.x, a.y - e.y) || 1; return { x: e.x + ((a.x - e.x) / d) * 110, y: e.y + ((a.y - e.y) / d) * 110 }; }, // away from him, towards the middle
    fatcat: (r, e, o) => (o.t < 2 ? { x: e.x + 40, y: e.y } : { x: Math.max(e.x, o.x) + 75, y: o.y }),
    gatorking: (r, e, o) => ({ x: o["x" + o.lid], y: o["y" + o.lid] }),
    pigeonqueen: () => null,
    silverback: (r, e, o) => (e.x = r.arena.x, e.y = r.arena.y, { x: e.x - Math.cos(o.ang) * 60, y: e.y - Math.sin(o.ang) * 60 }),
    madamenine: (r, e, o) => ({ x: o["x" + o.star], y: o["y" + o.star] }),
    scrapjaw: (r, e, o) => { const L = o.half + 90; e.x = o.x + o.dx * (o.half - 30); e.y = o.y + o.dy * (o.half - 30); return { x: o.x - o.dx * 40 + o.dy * 60, y: o.y - o.dy * 40 + o.dx * 60 }; },
    mothmother: (r, e, o) => (o.t > 0.6 ? { x: o.x, y: o.y } : null),
    landlord: (r, e, o) => (o.t > 1.8 ? { x: o.x, y: o.y } : null),
  };
  const wrong = {
    ratking: () => null, dogcatcher: (r, e, o) => (o.tied ? { x: e.x + 40, y: e.y } : null), fatcat: (r, e, o) => { e.x = o.x + 90; e.y = o.y; return { x: o.x, y: o.y }; },
    gatorking: (r, e, o) => ({ x: o["x" + o.lid] + 34, y: o["y" + o.lid] }), pigeonqueen: (r, e, o) => ({ x: r.px + (o.t % 0.2 < 0.1 ? 3 : -3), y: r.py }), silverback: (r, e, o) => ({ x: e.x + Math.cos(o.ang) * 60, y: e.y + Math.sin(o.ang) * 60 }),
    madamenine: (r, e, o) => ({ x: o["x" + ((o.star + 1) % 3)], y: o["y" + ((o.star + 1) % 3)] }), scrapjaw: (r, e, o) => { e.x = o.x - o.dx * 60; e.y = o.y - o.dy * 60; return { x: o.x + o.dx * o.half, y: o.y + o.dy * o.half }; }, mothmother: () => null,
    landlord: (r, e, o) => { const a = r.arena; return { x: a.x + (o.room & 1 ? 70 : -70), y: a.y + (o.room & 2 ? 70 : -70) }; },
  };
  const play = (kind, how) => { const r = meet(kind), after = until(r); if (after < 0) return { kind, after }; const e = r.boss, hp = e.hp = e.max * 0.8; const was = r.hurtPlayer.bind(r); r.hurtPlayer = (d, src, pure) => { if (src === e && Math.hypot(e.x - r.px, e.y - r.py) < e.r + 8 && !mech.MECHANICS[kind].busy(r, e)) return; was(d, src, pure); }; // walking into him is not part of it
    let hurt = 0, secs = 0, dazed = false, front = 1, back = 1, more = 1, hid = 0, free = 0;
    for (; secs < 20 && e.boss.own?.on; secs += 1 / 60) { if (kind === "fatcat" && !e.boss.own.down) { e.x = r.arena.x; e.y = r.arena.y; } const o = e.boss.own, p = how[kind](r, e, o); e.cd = 9; if (p) { r.px = p.x; r.py = p.y; } r.iframes = 0;
      if (kind === "silverback" && secs > 1 && secs < 1.02) { const g = mech.MECHANICS[kind].guard; r.px = e.x + Math.cos(o.ang) * 60; r.py = e.y + Math.sin(o.ang) * 60; front = g(r, e); r.px = e.x - Math.cos(o.ang) * 60; r.py = e.y - Math.sin(o.ang) * 60; back = g(r, e); }
      if (o.hid) { hid++; const was = e.hp; r.dealDamage(e, 50, null, { noCrit: true }); if (e.hp < was) free++; }
      if (kind === "mothmother" && o.lit) more = mech.MECHANICS[kind].guard(r, e); r.hp = r.stats.maxHp; const h = r.hp; tick(r); hurt = Math.max(hurt, (h - r.hp) / r.stats.maxHp); if ((e.boss.stars ?? 0) > r.time) dazed = true; }
    return { kind, after, secs: Math.round(secs * 10) / 10, dazed, hurt, front, back, more, hid, free, healed: e.hp > hp, off: !e.boss.own?.on, inv: e.boss.inv ?? 0, won: mech.outwitted(r) }; };
  const key = (q) => [q.score, q.kills, Math.round(q.px * 100), Math.round(q.py * 100), Math.round(q.hp * 100), q.wave, q.bossKills, q.enemies.length, q.enemies.reduce((n, e) => n + Math.round(e.x + e.y + e.hp), 0)].join();
  const same = (kind) => { const r = meet(kind, { seed: 11, n: 0 }); r.devSetSkill(r.skills[0].id, 5); r.devSetPassive("vitality", 5); let games = 0, was = 0; for (let i = 0; i < 34 * 60; i++) { if (i === 20 * 60) r.devBossPhase(); const w = (i / 60) * 0.8; tick(r, Math.round(Math.cos(w) * 127) / 127, Math.round(Math.sin(w) * 127) / 127, i % 150 === 0, true); const on = r.boss?.boss.own?.on ? 1 : 0; if (on && !was) games++; was = on; } return { kind, games, same: key(r) === key(Run.replay("bull", {}, 11, 1, JSON.parse(JSON.stringify(r.log)), hooks)) }; };
  W.M = { Run, RULES, mech, BOSS_CYCLE, meet, until, tick, play, answer, wrong, same };
})()`;
test.afterAll(shut);

test("every keeper has a game of his own, with a name and one line", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { mech, BOSS_CYCLE } = (globalThis as any).M; return BOSS_CYCLE.map((k: string) => ({ k, name: mech.MECHANICS[k]?.name ?? "", read: mech.MECHANICS[k]?.read ?? "" })); });
  expect(new Set(out.map((q: any) => q.name)).size).toBe(10); for (const q of out) { expect(q.name, q.k).not.toBe(""); expect(q.read.length, q.k).toBeLessThan(72); expect(q.read.length, q.k).toBeGreaterThan(12); }
});

test("the right answer stops him and costs nothing", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const M = (globalThis as any).M; return M.BOSS_CYCLE.map((k: string) => M.play(k, M.answer)); });
  for (const q of out) { expect(q.after, q.kind).toBeGreaterThan(6); expect(q.off, q.kind).toBe(true); expect(q.hurt, q.kind).toBe(0); expect(q.healed, q.kind).toBe(false); expect(q.dazed, q.kind).toBe(!["silverback", "mothmother"].includes(q.kind)); expect(q.won, `${q.kind} counts once`).toBe(1); }
  const by = Object.fromEntries(out.map((q: any) => [q.kind, q])); expect(by.silverback.front).toBeLessThan(0.3); expect(by.silverback.back).toBeGreaterThan(1.2); expect(by.mothmother.more).toBeGreaterThan(1.2);
  expect(by.gatorking.hid).toBeGreaterThan(60); expect(by.gatorking.free).toBe(0); expect(by.gatorking.inv).toBeLessThan(0.1); // nobody hits him under the street, and he comes out again
});

test("the wrong answer costs less than one of his big blows, and it is over in time", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const M = (globalThis as any).M; return M.BOSS_CYCLE.map((k: string) => M.play(k, M.wrong)); });
  for (const q of out) { expect(q.off, q.kind).toBe(true); expect(q.secs, q.kind).toBeLessThan(13); expect(q.dazed, q.kind).toBe(false); expect(q.hurt, q.kind).toBeLessThan(0.3); if (q.kind !== "silverback") expect(q.won, q.kind).toBe(0); if (!["silverback", "mothmother", "ratking"].includes(q.kind)) expect(q.hurt, q.kind).toBeGreaterThan(0.02); }
  expect(out.find((q: any) => q.kind === "ratking").healed).toBe(true);
});

test("a night with these games replays the same", async () => {
  test.setTimeout(180_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const M = (globalThis as any).M; return M.BOSS_CYCLE.map((k: string) => M.same(k)); });
  console.log(out.map((q: any) => `${q.kind} ${q.games}`).join(", ")); for (const q of out) expect(q.same, q.kind).toBe(true); expect(out.filter((q: any) => q.games > 0).length).toBeGreaterThanOrEqual(7);
});

test("older nights know nothing of it, and two at once wait until one has fallen", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const M = (globalThis as any).M, old = M.meet("ratking", { rules: 3, n: 0 }); let on = 0; for (let i = 0; i < 20 * 60; i++) { M.tick(old); if (old.boss?.boss.own?.on) on++; }
    const r = new M.Run("bull", {}, 9, 1); r.log.rules = M.RULES; r.phase = "play"; r.devTurn(3, { pair: "?" }); r.devSkipWave(19); let two = 0, pair = !!r.duo; if (pair) for (let i = 0; i < 25 * 60; i++) { M.tick(r); for (const e of [r.boss, r.second]) if (e?.boss.own?.on && !r.duo?.fell) two++; } return { on, two, pair }; });
  expect(out.on).toBe(0); expect(out.two).toBe(0);
});
