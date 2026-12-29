import { expect, test } from "@playwright/test";
import { room, shut } from "./bare";

// A night is put on a wave between two keepers, so that only the street counts. Rules 5 (owner, 28 December: "fewer, but stronger"): from wave 10 on the street holds fewer of the plain ones, each stands
// for more of them, and what they leave behind stays the same. Graviton hits a tenth less hard.
const SETUP = `(async () => {
  const [{ Run }, crowd, { ENEMIES }] = await Promise.all(["game/run", "game/crowd", "data/content"].map((p) => load(p)));
  const make = (rules, wave, cls = "cat") => { const r = new Run(cls, {}, 77, 1, [], [], "city", [], null, rules); r.phase = "play"; r.onEvent = () => {}; r.startWave(wave); r.hurtPlayer = () => {}; return r; };
  globalThis.C = { Run, crowd, ENEMIES, make };
})()`;
test.afterAll(shut);

test("up to wave 9 nothing changes, from wave 14 on two thirds come and pay for all", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { crowd } = (globalThis as any).C; return [0, 8, 9, 11, 13, 40].map((w) => { const c = crowd.crowdOf(w), s = crowd.stoutOf(w); return [w, +c.toFixed(3), +(c * s.pay).toFixed(3), +s.hp.toFixed(3)]; }); });
  expect(out).toEqual([[0, 1, 1, 1], [8, 1, 1, 1], [9, 0.933, 1, 1.1], [11, 0.8, 1, 1.3], [13, 0.667, 1, 1.5], [40, 0.667, 1, 1.5]]);
});

test("a late street is thinner, has as many elites, and an old night is as full as ever", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const { make } = (globalThis as any).C; const look = (rules: number, wave: number) => { const r = make(rules, wave); let plain = 0, elite = 0, pay = 0, hp = 0, n = 0; const add = r.addEnemy.bind(r); r.addEnemy = (k: string, x: number, y: number, o: any = {}) => { const e = add(k, x, y, o); if (e.elite) elite++; else if (o && "stout" in o) { plain++; pay += e.pay ?? 1; hp += e.pay ? 1 : 0; } n++; return e; };
      for (let i = 0; i < 60 * 50; i++) { r.phase = "play"; r.xp = -1e9; r.waveT = 30; r.time = Math.min(r.time, 1e6); r.step(1 / 60, 0, 0, false); if (i % 20 === 0) r.enemies = r.enemies.filter((e: any) => e.def.structure); } return { plain, elite, pay: Math.round(pay), hp }; };
    return { early4: look(4, 6), early5: look(5, 6), late4: look(4, 21), late5: look(5, 21) }; });
  console.log(JSON.stringify(out)); expect(out.early5).toEqual(out.early4); expect(out.late4.hp).toBe(0); expect(out.late5.plain).toBeLessThan(out.late4.plain * 0.8); expect(out.late5.plain).toBeGreaterThan(out.late4.plain * 0.5);
  expect(out.late5.pay).toBeGreaterThan(out.late4.pay * 0.8); expect(out.late5.elite).toBeGreaterThan(out.late4.elite * 0.6); expect(out.late5.elite).toBeLessThan(out.late4.elite * 1.5);
});

test("one of the few leaves as much experience as those he stands for", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { make } = (globalThis as any).C; const sum = (rules: number, n: number) => { const r = make(rules, 21); r.pickups.length = 0; const was = r.pickups.filter((p: any) => p.kind === "xp").length; let got = 0; const drop = r.drop.bind(r); r.drop = (k: string, x: number, y: number, v: number) => { if (k === "xp") got += v; return drop(k, x, y, v); }; const s0 = r.score; for (let i = 0; i < n; i++) { const e = r.addEnemy("rat", r.px + 60, r.py, { stout: true }); e.spawn = 0; e.shield = null; r.dealDamage(e, 1e9, null, 0, 0); r.enemies = r.enemies.filter((q: any) => !q.dead); } return { got, was, score: r.score - s0 }; };
    return { old: sum(4, 300), now: sum(5, 200) }; });
  console.log(JSON.stringify(out)); expect(out.old.got).toBeGreaterThan(0); expect(Math.abs(out.now.got / out.old.got - 1)).toBeLessThan(0.06); expect(Math.abs(out.now.score / out.old.score - 1)).toBeLessThan(0.06);
});

test("cards and boons that count the fallen are worth as much as on a full street, and no n-th one is missed", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { make } = (globalThis as any).C;
    const sum = (rules: number, n: number) => { const r = make(rules, 21); let fed = 0, snacks = 0, bells = 0; r.arcana.push("vampire"); r.hours.set("snack", 1); r.hours.set("thirteen", 1); r.recompute(); r.heal = (v: number) => { if (v === 3) fed++; else snacks++; }; const ring = r.ring.bind(r); r.ring = (...a: any[]) => { if (a[6] === "#fff0b0") bells++; return ring(...a); };
      for (let i = 0; i < n; i++) { const e = r.addEnemy("rat", r.px + 260, r.py, { stout: true }); e.spawn = 0; e.shield = null; r.kill(e); r.rings.length = 0; r.enemies = []; } return { fed, snacks, bells, heads: r.kills, fallen: r.fallen }; };
    const busy = (rules: number) => { const r = make(rules, 3); let snacks = 0; r.hours.set("snack", 1); r.heal = () => { snacks++; }; for (let i = 0; i < 52; i++) { const e = r.addEnemy("rat", r.px + 260, r.py); e.spawn = 0; r.hourBusy = i === 49; r.kill(e); r.hourBusy = false; r.enemies = []; } return snacks; };
    return { old: sum(4, 300), now: sum(5, 200), busy4: busy(4), busy5: busy(5) }; });
  console.log(JSON.stringify(out)); expect(out.old).toEqual({ fed: 50, snacks: 6, bells: 23, heads: 300, fallen: 300 }); expect(out.now).toEqual({ fed: 50, snacks: 6, bells: 23, heads: 200, fallen: 300 }); expect([out.busy4, out.busy5]).toEqual([0, 1]);
});

test("Graviton hits a tenth less hard, everybody else as before", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { make } = (globalThis as any).C; const hit = (cls: string, rules: number) => { const r = make(rules, 3, cls); r.rng.chance = () => false; r.stats.crit = 0; const e = r.addEnemy("rat", r.px + 60, r.py); e.spawn = 0; e.hp = e.max = 1e6; e.shield = null; r.dealDamage(e, 100, null, 0, 0); return 1e6 - e.hp; }; return { alien: hit("alien", 5) / hit("alien", 4), cat: hit("cat", 5) / hit("cat", 4) }; });
  expect(out.alien).toBeCloseTo(0.9, 2); expect(out.cat).toBeCloseTo(1, 5);
});

// What the reviewer of 28 December found in the joined version. Nights begun under rules 4 stay as they were.
const FIGHT = `(async () => { const { Run } = await load("game/run"), M = await load("game/mechanics"), { lawBits } = await load("data/oddnights");
  const settle = (r) => { if (r.phase === "levelup") r.choose(0); else if (r.phase === "arcana") r.chooseArcana(0); };
  const fight = (rules, seed, kind, air, law) => { const r = new Run("cat", {}, seed, 1, [], [], "city", [], null, rules); if (law) r.decree(lawBits(law)); r.onEvent = () => {}; r.phase = "play"; r.devTurn(0, { kind, air }); r.devSkipWave(4); for (let i = 0; (!r.boss || r.bossIntro > 0) && i < 2000; i++) { r.step(1 / 60, 0, 0, false); settle(r); } return r; };
  const toward = (r, x, y) => { const d = Math.hypot(x - r.px, y - r.py) || 1; return d < 6 ? [0, 0] : [Math.round(((x - r.px) / d) * 127) / 127, Math.round(((y - r.py) / d) * 127) / 127]; };
  globalThis.F = { Run, M, settle, fight, toward }; })()`;

test("an ability at a lamp or a trunk moves off again, whoever uses it", async () => {
  test.setTimeout(120_000); const page = await room(FIGHT);
  const out = await page.evaluate(() => { const { Run } = (globalThis as any).F; return [["zombie", ""], ["bull", ""], ["bear", "slowfeet"], ["frog", "wheels"]].map(([cls, extra]) => { let tried = 0, stuck = 0;
    const r = new Run(cls, {}, 3, 1, [], [], "city", [], null, 5); r.onEvent = () => {}; r.phase = "play"; r.level = 5; r.stats.maxHp = r.hp = 1e6;
    for (const L of r.map.props.filter((p: any) => p.kind === "lamp" || p.kind === "tree").slice(0, 30)) { if (r.col.circleBlocked(L.x - 30, L.y - 2, 6)) continue;
      r.px = L.x - 30; r.py = L.y + 1; r.enemies.length = 0; r.spawnAcc = -1e9; r.ability.cancel(); r.ability.cd = 0; r.phase = "play"; r.exfil = null; const go = (n: number, x: number, y: number) => { for (let i = 0; i < n; i++) { r.step(1 / 60, x, y, false); r.phase = "play"; } };
      go(25, 1, 0); r.enemies.length = 0; if (!r.col.circleBlocked(r.px, r.py, 6)) continue; if (cls === "bull") r.addEnemy("rat", r.px + 10, r.py).spawn = 0; if (extra) r.ability.grown = [extra]; if (!r.useAbility()) continue; tried++;
      const x = r.px, y = r.py; let far = 0; for (const [mx, my] of [[-1, 0], [0, 1], [0, -1], [1, 0]]) { go(12, mx, my); far = Math.max(far, Math.hypot(r.px - x, r.py - y)); } if (far < 1) stuck++; }
    return { cls, tried: tried >= 5, stuck }; }); });
  expect(out).toEqual(["zombie", "bull", "bear", "frog"].map((cls) => ({ cls, tried: true, stuck: 0 })));
});

test("Three Lives: his cheese heals nobody; on every other night it does", async () => {
  const page = await room(FIGHT);
  const out = await page.evaluate(() => { const { fight, settle, toward } = (globalThis as any).F; const eat = (rules: number, law?: string[]) => { const r = fight(rules, 1, "ratking", "fire", law), max = r.stats.maxHp; r.hp = max * 0.5; const was = r.hp; let won = false;
      for (let k = 0; k < 60 * 40 && !won && r.boss; k++) { r.iframes = 1; r.boss.hp = r.boss.max * 0.8; const o = r.boss.boss.own, on = o?.on && !o.eat; const [mx, my] = on ? toward(r, o.x, o.y) : [0, 0]; const hp = r.hp; r.step(1 / 60, mx, my, false); settle(r); if (on && !r.boss?.boss.own.on && r.boss.state === 0) won = true; if (r.hp > hp + max * 0.04) won = true; } return { won, more: +((r.hp - was) / max).toFixed(3) }; };
    return { lives: eat(5, ["lives"]), old: eat(4, ["lives"]), plain: eat(5) }; });
  expect(out.lives.won).toBe(true); expect(out.lives.more).toBe(0); expect(out.old.more).toBeCloseTo(0.05, 2); expect(out.plain.more).toBeGreaterThanOrEqual(0.05);
});

test("high water never covers the card with the star, nor the lid", async () => {
  test.setTimeout(180_000); const page = await room(FIGHT);
  const out = await page.evaluate(() => { const { fight, settle, toward, M } = (globalThis as any).F; const res: any = {}; for (const [kind, reach] of [["madamenine", M.CUPS.reach], ["gatorking", M.LIDS.stand]]) { let games = 0, bad = 0;
      for (let seed = 1; seed <= 5; seed++) { const r = fight(5, seed, kind, "flood"), b = r.boss; let spot: any = null; for (let k = 0; k < 60 * 45 && r.boss; k++) { r.iframes = 1; b.hp = b.max * 0.9; const o = b.boss.own; if (!o?.on && b.state === 0 && k % 60 === 0) o.n = Math.min(o.n, r.time + 1); if (o?.on) { const j = kind === "madamenine" ? o.star : o.lid; spot = { x: o["x" + j], y: o["y" + j] }; }
        const a = r.arena, w = k / 200 + seed, [mx, my] = toward(r, a.x + Math.cos(w) * (a.r - 40), a.y + Math.sin(w) * (a.r - 40)), rr = a.r - a.air.rise; r.step(1 / 60, mx, my, false); settle(r); if (spot && !b.boss.own.on) { games++; if (Math.hypot(spot.x - a.x, spot.y - a.y) - (rr - 10) > reach) bad++; spot = null; } } }
      res[kind] = { enough: games > 10, bad }; } return res; });
  expect(out).toEqual({ madamenine: { enough: true, bad: 0 }, gatorking: { enough: true, bad: 0 } });
});

test("whoever stands still while the eye is open is never pushed by the tide", async () => {
  test.setTimeout(180_000); const page = await room(FIGHT);
  const out = await page.evaluate(() => { const { fight, settle, toward } = (globalThis as any).F; let games = 0, lost = 0; for (let seed = 1; seed <= 10; seed++) { const r = fight(5, seed, "pigeonqueen", "flood"), b = r.boss; for (let k = 0; k < 60 * 60 && r.boss; k++) { b.hp = b.max * 0.9; r.hp = r.stats.maxHp; const o = b.boss.own; if (!o?.on && k % 60 === 0) o.n = Math.min(o.n, r.time + 1); const a = r.arena, w = k / 200 + seed, on = !!o?.on, [mx, my] = on ? [0, 0] : toward(r, a.x + Math.cos(w) * (a.r - 46), a.y + Math.sin(w) * (a.r - 46)); r.step(1 / 60, mx, my, false); settle(r); if (on && !b.boss.own.on) { games++; if (!(b.boss.stars > r.time)) lost++; } } } return { games, lost }; });
  expect(out.games).toBeGreaterThan(60); expect(out.lost).toBe(0);
});

test("the van waits as long as a keeper holds the ring", async () => {
  const page = await room(FIGHT);
  const out = await page.evaluate(() => { const { fight } = (globalThis as any).F; return [4, 5].map((rules) => { const r = fight(rules, 1, "ratking", "fire"); r.exfil = { x: r.arena.x + 2000, y: r.arena.y, left: 20, channel: 0 }; for (let k = 0; k < 60 * 5; k++) { r.iframes = 1; r.phase = "play"; r.boss.hp = r.boss.max * 0.9; r.step(1 / 60, 0, 0, false); } return Math.round(r.exfil?.left ?? -1); }); });
  expect(out).toEqual([15, 20]);
});
