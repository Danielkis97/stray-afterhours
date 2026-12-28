import { expect, test } from "@playwright/test";
import { room, shut } from "./bare";

// Rules 5 (owner, 28 December: "fewer, but stronger"): from wave 10 on the street holds fewer of the plain ones, each stands
// for more of them, and what they leave behind stays the same. Graviton hits a tenth less hard.
const SETUP = `(async () => {
  const [{ Run }, crowd, { ENEMIES }] = await Promise.all(["game/run", "game/crowd", "data/content"].map((p) => load(p)));
  const make = (rules, wave, cls = "cat") => { const r = new Run(cls, {}, 77, 1, [], [], "city", [], null, rules); r.phase = "play"; r.onEvent = () => {}; r.wave = wave; r.hurtPlayer = () => {}; return r; };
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
    return { early4: look(4, 6), early5: look(5, 6), late4: look(4, 20), late5: look(5, 20) }; });
  console.log(JSON.stringify(out)); expect(out.early5).toEqual(out.early4); expect(out.late4.hp).toBe(0); expect(out.late5.plain).toBeLessThan(out.late4.plain * 0.8); expect(out.late5.plain).toBeGreaterThan(out.late4.plain * 0.5);
  expect(out.late5.pay).toBeGreaterThan(out.late4.pay * 0.8); expect(out.late5.elite).toBeGreaterThan(out.late4.elite * 0.6); expect(out.late5.elite).toBeLessThan(out.late4.elite * 1.5);
});

test("one of the few leaves as much experience as those he stands for", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { make } = (globalThis as any).C; const sum = (rules: number, n: number) => { const r = make(rules, 20); r.pickups.length = 0; const was = r.pickups.filter((p: any) => p.kind === "xp").length; let got = 0; const drop = r.drop.bind(r); r.drop = (k: string, x: number, y: number, v: number) => { if (k === "xp") got += v; return drop(k, x, y, v); }; const s0 = r.score; for (let i = 0; i < n; i++) { const e = r.addEnemy("rat", r.px + 60, r.py, { stout: true }); r.dealDamage(e, 1e9, null, 0, 0); r.enemies = r.enemies.filter((q: any) => !q.dead); } return { got, was, score: r.score - s0 }; };
    return { old: sum(4, 300), now: sum(5, 200) }; });
  console.log(JSON.stringify(out)); expect(out.old.got).toBeGreaterThan(0); expect(Math.abs(out.now.got / out.old.got - 1)).toBeLessThan(0.06); expect(Math.abs(out.now.score / out.old.score - 1)).toBeLessThan(0.06);
});

test("Graviton hits a tenth less hard, everybody else as before", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { make } = (globalThis as any).C; const hit = (cls: string, rules: number) => { const r = make(rules, 3, cls); r.rng.chance = () => false; r.stats.crit = 0; const e = r.addEnemy("rat", r.px + 60, r.py); e.hp = e.maxHp = 1e6; e.shield = null; r.dealDamage(e, 100, null, 0, 0); return 1e6 - e.hp; }; return { alien: hit("alien", 5) / hit("alien", 4), cat: hit("cat", 5) / hit("cat", 4) }; });
  expect(out.alien).toBeCloseTo(0.9, 2); expect(out.cat).toBeCloseTo(1, 5);
});
