import { test, expect, type Page } from "@playwright/test";

// The Tower: thirteen seconds to a stroke, then time runs back and whoever you just were fights beside you.
const N = "(window.__night)", KEY = "stray-night-profile-v3";
test.setTimeout(150_000);
async function open(page: Page, query = "?all&tower") {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto(`/night.html${query}`, { timeout: 90_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 90_000 });
  return errors;
}
/** Everything a rules test needs, in the page: a run in the Tower, steps with an inaudible hand on the stick, and rooms on demand. */
const kit = `
  const P = "/src/night/", { Run } = await import(P + "game/run.ts"), TW = await import(P + "game/tower.ts"), { dialAt } = await import(P + "world/tower.ts");
  const make = (cls = "cat", seed = 5) => { const r = new Run(cls, {}, seed, 1, [], [], "tower"); r.said = []; r.onEvent = (k, t, d) => r.said.push([k, t]); return r; };
  const cards = (r) => { while (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); };
  const steps = (r, s, mx = 0, my = 0, god = true) => { for (let i = 0; i < s * 60; i++) { cards(r); if (god) r.hp = r.stats.maxHp; r.step(1 / 60, mx, my, false); } };
  const walk = (r, x, y, god = true, most = 9) => { for (let i = 0; i < most * 60; i++) { cards(r); const dx = x - r.px, dy = y - r.py, l = Math.hypot(dx, dy); if (l < 5) return true; if (god) r.hp = r.stats.maxHp; r.step(1 / 60, dx / l, dy / l, false); } return false; };
  const room = (r, goal, floor = 1, works = "none") => { r.tower.floor = floor; r.enemies.length = 0; r.tower.open({ goal, reward: "caps", works }); r.bossIntro = 0; return r.tower; };
  const past = (w, points, n) => { const rec = [], s = dialAt(w.dial, 6, 0.8); for (let i = 0; i <= 780; i++) { const t = i / 60, p = points.find((q) => t < q[2]) ?? points[points.length - 1]; rec.push(t, p[0], p[1], 1); } w.selves.push(w.self(rec, n)); w.stroke = n + 1; };
`;
const rules = <T>(page: Page, body: string) => page.evaluate(`(async () => { ${kit} ${body} })()`) as Promise<T>;

test("thirteen seconds, then time runs back and your former self walks the same way: together you hold the first room, and it replays exactly", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const r = make(), w = r.tower, start = [r.px, r.py], [a, b] = w.plates, god = false;
    const first = walk(r, a.x, a.y, god); const was = []; let back = 0;
    for (let i = 0; i < 60 * 15 && w.stroke === 1; i++) { cards(r); r.step(1 / 60, 0, 0, false); if (w.state === "rewind") back++; }
    const home = Math.hypot(r.px - start[0], r.py - start[1]), selves = w.selves.length, foes = r.enemies.length;
    const second = walk(r, b.x, b.y, god); for (let i = 0; i < 60 * 9 && w.state === "stroke" && w.stroke === 2; i++) { cards(r); r.step(1 / 60, 0, 0, false); }
    const self = w.selves[0], there = Math.hypot(self.x - a.x, self.y - a.y) < 20, state = w.state, stairs = w.stairs.length;
    r.phase = "paused"; const again = Run.replay("cat", {}, 5, 1, r.log, { openShrine() {}, pickShrine() {} }, [], [], "tower"), key = (q) => [q.score, q.kills, q.px, q.py, q.hp, q.tower.state, q.tower.stroke, q.tower.struck, q.caps].join();
    return { first, back: back / 60, home, selves, foes, second, there, state, stairs, same: key(again) === key(r), key: key(r), other: key(again) };`);
  expect(out, JSON.stringify(out)).toMatchObject({ first: true, selves: 1, second: true, there: true, state: "clear", stairs: 2, same: true });
  expect(out.back as number).toBeGreaterThan(0.8); expect(out.back as number).toBeLessThan(1.1); expect(out.home as number).toBeLessThan(2);
  expect(errors).toEqual([]);
});

test("the bell struck early leaves you standing where you are, is a move of the replay, and thirteen strokes for nothing cost half your health", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const r = make("dog", 9), w = r.tower; const tooSoon = r.strikeBell(); steps(r, 1.2, 1, 0, false); const x = r.px, y = r.py, struck = r.strikeBell(), logged = r.log.events.filter((e) => e[1] === 14).length;
    steps(r, 1.1, 0, 0, false); const s = w.selves[0]; steps(r, 4, 0, 0, false); const stays = Math.hypot(s.x - x, s.y - y); r.phase = "paused";
    const again = Run.replay("dog", {}, 9, 1, r.log, { openShrine() {}, pickShrine() {} }, [], [], "tower"), same = [again.score, again.kills, again.px, again.hp, again.tower.stroke].join() === [r.score, r.kills, r.px, r.hp, w.stroke].join();
    const q = make("cat", 3), v = room(q, "winding", 2); v.stroke = 13; v.roster.length = q.enemies.length = 0; q.hp = q.stats.maxHp; steps(q, 14.2, 0, 0, false);
    return { tooSoon, struck, logged, early: w.early, stays, same, half: q.hp / q.stats.maxHp, stroke: v.stroke, selves: v.selves.length };`);
  expect(out, JSON.stringify(out)).toMatchObject({ tooSoon: false, logged: 1, early: 1, same: true, stroke: 1, selves: 0 });
  expect(out.stays as number).toBeLessThan(2); expect(out.half as number).toBeGreaterThan(0.45); expect(out.half as number).toBeLessThan(0.6);
  expect(errors).toEqual([]);
});

test("every kind of room can be solved with the help of former selves, on every quarter of the climb", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<string[]>(page, `
    const bad = [];
    for (const floor of [1, 5, 9, 14]) for (const goal of ["weights", "winding", "relay", "twins", "swarm"]) for (const works of floor < 4 ? ["none"] : ["none", "hand", "pendulum", "gears"]) {
      const r = make("cat", floor * 31 + goal.length), w = room(r, goal, floor, works), spots = goal === "weights" ? w.plates : goal === "winding" ? w.wheels : goal === "relay" ? w.bells : [];
      for (const s of spots) if (r.col.circleBlocked(s.x, s.y, 6)) bad.push(goal + floor + " blocked spot");
      if (goal === "weights" || goal === "winding") { spots.slice(1).forEach((p, i) => past(w, [[p.x, p.y, 13]], i + 1)); if (goal === "winding") past(w, [[spots[0].x, spots[0].y, 13]], spots.length); }
      if (goal === "relay") past(w, spots.map((p, i) => [p.x, p.y, i < spots.length - 1 ? 1 + i : 13]), 1);
      if (spots.length) { w.roster.length = r.enemies.length = 0; if (!walk(r, spots[0].x, spots[0].y)) bad.push(goal + floor + works + " no way there"); }
      for (let i = 0; i < 60 * 12 && w.state === "stroke"; i++) { cards(r); r.hp = r.stats.maxHp; r.step(1 / 60, 0, 0, false); if (!spots.length && i % 6 === 0) for (const e of r.enemies.slice()) if (!e.dead && e.spawn <= 0) r.kill(e); }
      if (w.state !== "clear") bad.push([goal, floor, works, w.state, w.stroke, w.left].join(" ")); else if (!w.stairs.length || w.stairs.some((s) => r.col.circleBlocked(s.x, s.y, 6))) bad.push(goal + floor + " stairs");
    }
    return bad;`);
  expect(out).toEqual([]);
  expect(errors).toEqual([]);
});

test("twins get up again when the second takes too long", async ({ page }) => {
  await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const r = make("cat", 12), w = room(r, "twins", 2); r.skills.length = 0; steps(r, 1); const two = r.enemies.filter((e) => e.twin); r.kill(two[0]); steps(r, 2); const waiting = w.breath; steps(r, 2);
    return { pairs: two.length, waiting, state: w.state, up: r.enemies.filter((e) => e.twin && !e.dead).length, said: r.said.some((s) => /TOO SLOW/.test(s[1])) };`);
  expect(out, JSON.stringify(out)).toMatchObject({ pairs: 2, state: "stroke", up: 2, said: true });
});

test("the three keepers open a landing: lift, counter and one movement of three; the thirteenth is yourself, and behind it the climb goes on", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<{ list: unknown[]; bad: string[]; top: Record<string, unknown> }>(page, `
    const list = [], bad = [];
    for (const floor of [3, 7, 11]) {
      const r = make("cat", 40 + floor), w = r.tower; w.floor = floor; w.open({ goal: "boss", reward: "none", works: "none" }); steps(r, 6); const kind = r.boss?.kind; for (let i = 0; i < 40 && !w.selves.length && r.boss; i++) steps(r, 1); const company = w.selves.length;
      r.kill(r.boss); steps(r, 3); const spots = [...w.stairs, ...w.pedestals, ...w.offers, r.exfil];
      for (let i = 0; i < spots.length; i++) { if (r.col.circleBlocked(spots[i].x, spots[i].y, 6)) bad.push(floor + " blocked " + i); for (let j = 0; j < i; j++) if (Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y) < 40) bad.push(floor + " too close " + i + " " + j); }
      list.push([kind, company > 0, w.state, w.pedestals.length, w.offers.length, w.stairs.length, !!r.exfil]);
      const p = w.pedestals[0]; walk(r, p.x, p.y); steps(r, 2.2); list.push([w.owned.size, w.pedestals.length]);
      const s = w.stairs[0]; walk(r, s.x, s.y); steps(r, 3); list.push([w.floor, w.state]);
    }
    const r = make("zombie", 77), w = r.tower; w.floor = 12; w.open({ goal: "mirror", reward: "none", works: "none" }); steps(r, 5); const foe = r.rivals.foe?.id; for (let i = 0; i < 40 && !w.shades.length && r.rivals.foe; i++) steps(r, 1); const prints = w.shades.length; r.kill(r.rivals.foe.e); steps(r, 5);
    const top = { foe, prints, climbs: w.climbs, state: w.state }; const s = w.stairs[0]; walk(r, s.x, s.y); steps(r, 3);
    return { list, bad, top: { ...top, floor: w.floor, climb: w.climb, quarter: w.quarter } };`);
  expect(out.bad).toEqual([]);
  for (const [i, floor] of [3, 7, 11].entries()) { expect((out.list[i * 3] as unknown[]).slice(1), JSON.stringify(out.list)).toEqual([true, "landing", 3, 3, floor === 11 ? 1 : 2, true]); expect(out.list[i * 3 + 1]).toEqual([1, 0]); expect((out.list[i * 3 + 2] as unknown[])[0]).toBe(floor + 1); }
  expect(new Set([0, 3, 6].map((i) => (out.list[i] as unknown[])[0])).size).toBe(3);
  expect(out.top, JSON.stringify(out.top)).toMatchObject({ prints: 1, climbs: 1, state: "landing", floor: 13, climb: 1, quarter: 0 }); expect(out.top.foe).toBeTruthy();
  expect(errors).toEqual([]);
});

test("the display is the Tower's own: floor, watch, bell key; the climb survives a reload and ends in the records as a floor, not as a wave", async ({ page }) => {
  const errors = await open(page);
  if (await page.locator("#cr-save").isVisible()) await page.click("#cr-save");
  await page.evaluate(`${N}.climb(); window.__safe = setInterval(() => { const r = ${N}.run; if (r && r.phase === "play") { r.hp = r.stats.maxHp; r.iframes = 1; } if (r && r.phase === "levelup") r.choose(0); }, 40)`);
  await expect(page.locator("#wave")).toHaveText("FLOOR 1"); await expect(page.locator("#district")).toContainText(/works/i); await expect(page.locator("#objectives")).toContainText(/WEIGHTS/); await expect(page.locator("#btn-bell")).toBeVisible();
  await page.waitForFunction(`${N}.run.tower.t > 1.2`); await page.keyboard.press("e");
  await page.waitForFunction(`${N}.run.tower.stroke === 2 && ${N}.run.tower.state === "stroke"`, undefined, { timeout: 30_000 });
  await page.waitForFunction(`${N}.run.tower.t > 1`); await page.keyboard.press("Escape");
  const was = await page.evaluate(`((r) => ({ seed: r.seed, tick: r.tick, stroke: r.tower.stroke, selves: r.tower.selves.length }))(${N}.run)`);
  await page.click("#save-quit"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  await page.reload(); await expect(page.locator("#overlay h2")).toContainText("The Tower, floor 1", { timeout: 60_000 }); await page.click("#resume-run"); await expect(page.locator("#resume")).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(`((r) => ({ seed: r.seed, tick: r.tick, stroke: r.tower.stroke, selves: r.tower.selves.length }))(${N}.run)`)).toEqual(was);
  const best = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "{}").best ?? null, KEY);
  await page.click("#quit"); await page.click("#quit"); await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator(".report").first()).toContainText("FLOOR");
  const save = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "{}"), KEY) as { history: { tower?: number }[]; best?: unknown };
  expect(save.history[0].tower).toBe(1); expect(save.best ?? null).toEqual(best);
  await page.click("#again"); await page.waitForFunction(`!!${N}.run?.tower && ${N}.run.time < 9`, undefined, { timeout: 30_000 }); // where the night was, not where a fresh page would start
  expect(errors).toEqual([]);
});

test("the right gate stays chained until a Tollkeeper has fallen; then it leads up the Tower", async ({ page }) => {
  const errors = await open(page, "?all");
  if (await page.locator("#cr-save").isVisible({ timeout: 20_000 }).catch(() => false)) await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  const gate = () => page.evaluate(`((s) => [!!s.soon, s.label])(${N}.hub.stations.find((s) => s.id === "arena"))`);
  expect(await gate()).toEqual([true, "Chained Gate"]);
  await page.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); p.bosses = ["scrapjaw"]; Storage.prototype.setItem.call(localStorage, k, JSON.stringify(p)); Storage.prototype.setItem = () => {}; }, KEY);
  await page.reload(); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 });
  expect(await gate()).toEqual([false, "The Tower"]);
  await page.evaluate(`((h) => { const s = h.stations.find((q) => q.id === "arena"); h.x = s.x; h.y = s.y + 14; })(${N}.hub)`);
  await expect(page.locator("#hub-prompt")).toContainText("clock tower", { timeout: 20_000 }); await page.keyboard.press("e");
  await expect(page.locator("#lobby")).toContainText(/TOWER/); await expect(page.locator("#start")).toHaveText(/Climb/);
  // "Up top" is the city, even right after somebody stood at another gate.
  await page.click("#back-hub"); await page.click("#hub-portal"); await expect(page.locator("#lobby")).toContainText(/THE CITY ABOVE/); await expect(page.locator("#start")).not.toHaveText(/Climb/); await page.click("#back-hub");
  await page.evaluate(`((h) => { const s = h.stations.find((q) => q.id === "arena"); h.x = s.x; h.y = s.y + 14; })(${N}.hub)`); await expect(page.locator("#hub-prompt")).toContainText("clock tower", { timeout: 20_000 }); await page.keyboard.press("e"); await expect(page.locator("#start")).toHaveText(/Climb/); await page.click("#start");
  await page.waitForFunction(`!!${N}.run?.tower`); await expect(page.locator("#wave")).toHaveText("FLOOR 1");
  expect(errors).toEqual([]);
});
