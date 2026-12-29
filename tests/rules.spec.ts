import { test, expect, type Page } from "@playwright/test";
import { room, shut } from "./bare";

// The rules number of a night: what is new counts for new nights only, an open or recorded one goes on as it began,
// and a night that cannot be opened any more sends its bag home, once.
const SETUP = `(async () => {
  const [{ Run, RULES }, { rollItem, itemPower, wornPower }, { Rng }, street] = await Promise.all(["game/run", "game/loot", "core/rng", "game/street"].map((p) => ((globalThis.load ?? ((q) => import("/src/night/" + q + ".ts")))(p))));
  const make = (rules, seed = 5, gear = {}) => { const r = new Run("cat", gear, seed, 1, [], [], "city", [], null, rules ?? 0); r.log.rules = rules; r.said = []; r.onEvent = (k, t) => r.said.push(k + ":" + t); r.hurtPlayer = () => {}; return r; };
  globalThis.G = { Run, RULES, rollItem, itemPower, wornPower, Rng, street, make };
})()`;
test.afterAll(shut);

test("an upgraded piece stays on; a night from before keeps the old comparison", async () => {
  const page = await room(SETUP);
  const out: any = await page.evaluate(() => { const G = (globalThis as any).G;
    const base = { slot: "weapon", stats: [], upgrade: 0 }, worn = { ...base, id: "a", name: "A", rarity: "legendary", level: 10, upgrade: 5 }, find = { ...base, id: "b", name: "B", rarity: "legendary", level: 20 };
    return { plain: G.itemPower(find) > G.itemPower(worn), work: G.wornPower(find) > G.wornPower(worn), now: G.make(G.RULES).better(find, worn), then: G.make(undefined).better(find, worn), empty: G.make(G.RULES).better(find), same: G.wornPower(find) === G.itemPower(find) }; });
  expect(out).toEqual({ plain: true, work: false, now: false, then: true, empty: true, same: true });
});

test("a duel stays a duel: the crowd and the Golden Rat wait until four seconds after the fall", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G;
    const play = (rules: number | undefined) => { const r = G.make(rules); r.startWave(4); r.phase = "play"; r.bossIntro = 0; let crowd = 0, first = -1; r.swarmEvent = () => { crowd++; if (first < 0) first = r.waveT; }; r.spawnTick = () => {}; r.street.step = () => {}; r.rivals.step = () => {};
      const boss = r.boss ?? (r.addEnemy("landlord", r.px + 120, r.py), r.enemies.find((e: any) => e.def.boss)); boss.hp = boss.max = 1e9; r.bossIntro = 0; r.xp = -1e9; r.waveT = 1; r.eventT = 3; r.goldT = 5; const rats = () => r.enemies.filter((e: any) => e.kind === "goldrat").length;
      for (let i = 0; i < 60 * 12; i++) { r.bossIntro = 0; r.step(1 / 60, 0, 0, false); r.phase = "play"; } const during = [crowd, rats()]; boss.dead = true; boss.hp = 0; r.boss = r.enemies.find((e: any) => e.def.boss && !e.dead) ?? null; const fell = r.waveT;
      for (let i = 0; i < 60 * 6; i++) { r.bossIntro = 0; r.step(1 / 60, 0, 0, false); r.phase = "play"; } return { during, after: [crowd, r.said.filter((s: string) => /GOLDEN RAT IS NEAR/.test(s)).length], wait: Math.round((first - fell) * 10) / 10 }; };
    return { now: play(G.RULES), then: play(undefined) }; });
  expect(out.now.during).toEqual([0, 0]); expect(out.now.after).toEqual([1, 1]); expect(out.now.wait).toBeGreaterThanOrEqual(3.9); expect(out.now.wait).toBeLessThan(4.3);
  expect(out.then.during).toEqual([1, 1]);
});

test("the alley dealer wants somebody who stands there: running past takes nothing", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G;
    const meet = (rules: number | undefined, still: number) => { const r = G.make(rules); r.spawnTick = () => {}; r.xp = -1e9; for (let i = 0; i < 20; i++) r.step(1 / 60, 0, 0, false); r.street.nextT = 1e9; const h = { id: 1, kind: "dealer", x: r.px, y: r.py, t: 0, life: 30, r: 20, tick: 0, zaps: [], deal: 0 }; r.street.list = [h];
      const was = r.bless.damage; r.px = h.x - 40; let got = 0; const go = (dx: number, n: number) => { for (let i = 0; i < n; i++) { r.px += dx; r.street.step(r, 1 / 60); } };
      go(1.8, 45); const past = r.bless.damage - was; r.px = h.x + 5; go(0, Math.round(still * 60)); got = r.said.filter((s: string) => /DEAL TAKEN/.test(s)).length; return { past: Math.round(past * 100) / 100, got, sum: Math.round((r.bless.damage - was) * 100) / 100 }; };
    return { short: meet(G.RULES, 0.4), long: meet(G.RULES, 3), old: meet(undefined, 0) }; });
  expect(out.short).toEqual({ past: 0, got: 0, sum: 0 }); expect(out.long).toEqual({ past: 0, got: 1, sum: 0.2 }); expect(out.old.past).toBe(0.2);
});

test("a recorded night replays under the rules it began with, old and new", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, hooks = { openShrine() {}, pickShrine() {} };
    return [G.RULES, undefined].map((rules) => { const r = G.make(rules, 91); delete r.hurtPlayer; for (let i = 0; i < 60 * 100 && r.phase !== "dead"; i++) { if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.pickArcana?.(0); r.step(1 / 60, Math.round(Math.cos(i / 90) * 127) / 127, Math.round(Math.sin(i / 90) * 127) / 127, i % 200 === 0); }
      const log = JSON.parse(JSON.stringify(r.log)), b = G.Run.replay("cat", {}, 91, 1, log, hooks), key = (q: any) => [q.score, q.kills, Math.round(q.px * 100), Math.round(q.hp * 100), q.wave, q.rules].join(); return { same: key(r) === key(b), rules: b.rules, kills: r.kills }; }); });
  expect(out.map((o) => [o.same, o.rules])).toEqual([[true, 6], [true, 0]]); expect(out[0].kills).toBeGreaterThan(5);
});

// This one is about the page, so it gets one.
const lab = async (page: Page) => { const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.goto("/night.html?mute=1"); await page.waitForFunction("!!(window.__night && window.__night.startRun)", undefined, { timeout: 60_000 }); await page.evaluate(SETUP); return errors; };

test("a night the city has outgrown sends its bag home, once", async ({ page }) => {
  test.setTimeout(150_000); const errors = await lab(page); if (await page.locator("#cr-save").isVisible()) { await page.click("#cr-save"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 }); }
  const before = await page.evaluate(async () => { const G = (window as any).G, N = (window as any).__night; localStorage.removeItem("stray-night-suspend"); N.startRun(); await new Promise((r) => setTimeout(r, 400)); const r = N.run; r.bossIntro = 0;
    r.found.push(G.rollItem(new G.Rng(3), 9, "epic", undefined, { mode: "nightshift", seed: 1, wave: 1 })); r.caps = 123; r.mats.neon = 4; dispatchEvent(new Event("pagehide")); const st = JSON.parse(localStorage.getItem("stray-night-suspend")!); const p = JSON.parse(localStorage.getItem("stray-night-profile-v3") ?? "{}");
    return { st, bag: [st.bag.found.length, st.bag.caps, st.bag.mats.neon, st.rules], stash: p.stash?.length ?? 0, caps: p.caps ?? 0, id: r.found[0].id }; });
  expect(before.bag).toEqual([1, 123, 4, 6]);
  await page.keyboard.press("Escape"); await page.click("#save-quit"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  await page.evaluate((st) => localStorage.setItem("stray-night-suspend", JSON.stringify({ ...st, content: "ns-9.9.9" })), before.st);
  await page.reload(); await expect(page.locator("#overlay")).toContainText("Your bag made it home", { timeout: 60_000 }); await expect(page.locator("#resume-run")).toHaveCount(0); await expect(page.locator("#drop-run")).toHaveText("OK");
  const read = () => page.evaluate((id) => { const p = JSON.parse(localStorage.getItem("stray-night-profile-v3")!); return { n: p.stash.filter((i: any) => i.id === id && i.state === "stash").length, caps: p.caps, neon: p.materials?.neon ?? 0, open: localStorage.getItem("stray-night-suspend") }; }, before.id);
  expect(await read()).toEqual({ n: 1, caps: before.caps + 123, neon: 4, open: null });
  await page.click("#drop-run"); await page.reload(); await page.waitForFunction("!!(window.__night && window.__night.startRun)"); await page.waitForTimeout(600); await expect(page.locator("#overlay")).not.toContainText("made it home");
  expect(await read()).toEqual({ n: 1, caps: before.caps + 123, neon: 4, open: null }); expect(errors).toEqual([]);
});
