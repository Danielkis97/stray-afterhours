import { test, expect, type Page } from "@playwright/test";
import { load, room, shut } from "./bare";

// The city can be won (rules 2): the Landlord falls, the sun comes up, and one goes home or stays awake.
const start = async (page: Page, size?: { width: number; height: number }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); if (size) await page.setViewportSize(size);
  await page.addInitScript(() => { if (!sessionStorage.getItem("once")) { localStorage.clear(); sessionStorage.setItem("once", "1"); localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); } });
  await page.goto("/night.html?all&undercity=", { waitUntil: "domcontentloaded" }); await page.click("#cr-save", { timeout: 60_000 }); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 }); return errors;
};
/** A whole night in a few seconds: wave 50, and its keeper falls. The card he leaves is taken as a player takes it. */
const toDawn = async (page: Page) => {
  await page.evaluate(() => (window as any).__night.startRun()); await page.waitForFunction("window.__night.run?.phase === 'play'", undefined, { timeout: 30_000 });
  await page.evaluate(() => { const r = (window as any).__night.run; r.xp = -1e9; r.devSkipWave(49); r.devKillBoss(); });
  for (let i = 0; i < 80 && !(await page.locator(".dawn").count()); i++) { if (await page.evaluate("window.__night.run.phase === 'arcana'")) { await page.waitForTimeout(500); await page.keyboard.press("1"); } await page.waitForTimeout(150); }
  await expect(page.locator("#dawn-home")).toBeVisible();
};

// The rules need no page.
test.afterAll(shut);
test("the Landlord's fall opens the morning, only in the city and only under the new rules, and both answers replay", async () => {
  test.setTimeout(120_000); const page = await room("");
  const out = await page.evaluate(async () => {
    const { Run, RULES } = await (globalThis as any).load("game/run"), hooks = { openShrine() {}, pickShrine() {} };
    const key = (q: any) => [Math.round(q.score), q.kills, Math.round(q.px * 100), Math.round(q.hp * 100), q.wave, q.phase, q.dawn, q.enemies.length].join();
    const play = (o: any, answer?: boolean) => { const r = new Run("bull", {}, 77, o.heat ?? 1, [], [], o.stage ?? "city", [], null, o.rules ?? RULES); r.log.rules = o.rules ?? RULES; r.said = []; r.onEvent = (k: string) => r.said.push(k); r.phase = "play"; r.devSkipWave(o.wave ?? 49); r.devKillBoss();
      let open = -1, hurt = 0; for (let i = 0; i < 60 * (o.s ?? 30) && !["dead", "victory"].includes(r.phase); i++) { if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0);
        if (r.dawn === "soon") { const h = r.hp; r.hurtPlayer(9999, undefined, true); hurt += h - r.hp; }
        if (r.dawn === "open" && open < 0) { open = r.time; if (answer !== undefined) r.chooseDawn(answer); }
        if (r.phase === "victory") break; r.step(1 / 60, Math.round(Math.cos(i / 90) * 127) / 127, Math.round(Math.sin(i / 90) * 127) / 127, i % 200 === 0); }
      return { r, open, hurt }; };
    const again = (r: any, heat = 1) => key(Run.replay("bull", {}, 77, heat, JSON.parse(JSON.stringify(r.log)), hooks));
    const home = play({}, true), stay = play({}, false), hot = play({ heat: 3 }, true), wait = play({ s: 8 }), old = play({ rules: 1, s: 8 }), rat = play({ wave: 4, s: 8 }), second = play({ wave: 99, s: 8 });
    return { opens: home.open > 0 && home.open < 7, hurt: home.hurt, home: [home.r.phase, home.r.dawn, home.r.said.includes("victory")], stay: [stay.r.dawn, stay.r.time > stay.open + 5 || stay.r.phase === "dead", stay.r.said.includes("cityyours")],
      same: [again(home.r) === key(home.r), again(stay.r) === key(stay.r), again(hot.r, 3) === key(hot.r)], wait: wait.r.dawn, old: [old.r.dawn, old.r.said.includes("cityyours")], rat: rat.r.dawn, second: [second.r.dawn, home.r.score > wait.r.score] };
  });
  expect(out).toEqual({ opens: true, hurt: 0, home: ["victory", "home", true], stay: ["stay", true, true], same: [true, true, true], wait: "open", old: ["", true], rat: "", second: ["", true] });
});

test("the Depths have a bottom: below the eleventh keeper, once, and never before", async () => {
  test.setTimeout(120_000); const page = await room("");
  const out = await page.evaluate(async () => {
    const { Run, RULES } = await (globalThis as any).load("game/run");
    const at = (floor: number, rules = RULES) => { const r = new Run("bull", {}, 77, 1, [], [], "depths"); r.log.rules = rules; r.onEvent = () => {}; r.phase = "play"; r.dive.floor = floor; r.devSkipWave(floor * 5 + 4); const kind = r.boss?.kind; r.devKillBoss();
      for (let i = 0; i < 60 * 9 && r.dawn !== "open"; i++) { if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); r.hp = r.stats.maxHp; r.step(1 / 60, 0, 0, false); } const dawn = r.dawn; r.chooseDawn(true); return [kind, dawn, r.phase]; };
    return { last: at(10), before: at(9), old: at(10, 1), again: at(21) };
  });
  expect(out.last).toEqual(["ratking", "open", "victory"]); expect(out.before.slice(0, 2)).toEqual(["landlord", ""]); expect(out.old[1]).toBe(""); expect(out.again[1]).toBe("");
});

test("under the last keeper of the Depths nobody falls on before the page has asked; an older night goes on as it began", async () => {
  const { Run, RULES } = await load<any>("game/run");
  const walk = (rules: number) => { const r: any = new Run("bull", {}, 77, 1, [], [], "depths"); r.log.rules = rules; r.onEvent = () => {}; r.phase = "play"; r.dive.floor = 10; r.devSkipWave(54); r.devKillBoss(); r.dive.cur = r.dive.rooms.find((q: any) => q.kind === "boss"); r.dive.clear(); // his room is won: the shaft opens
    for (let i = 0; i < 60 * 9 && r.dawn !== "open" && r.dive.floor === 10; i++) { if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); r.hp = r.stats.maxHp; if (r.dive.shaft) { r.px = r.dive.shaft.x; r.py = r.dive.shaft.y; } r.step(1 / 60, 0, 0, false); } // straight into the hole
    if (r.dawn === "open") { r.phase = "play"; for (let i = 0; i < 5; i++) r.step(1 / 60, 0, 0, false); } return [r.dive.floor, r.dawn]; };
  expect(walk(RULES)).toEqual([10, "open"]); expect(walk(2)).toEqual([11, "soon"]);
});

test("home with the sun: a closed window brings it back, everything is safe, the names roll and the night is on the books", async ({ page }) => {
  test.setTimeout(180_000); const errors = await start(page); await toDawn(page);
  for (const k of ["j", "m", "Escape", "b"]) await page.keyboard.press(k); await expect(page.locator(".dawn")).toBeVisible(); // nothing lies down over it
  await page.evaluate(() => { const r = (window as any).__night.run; r.caps += 40; dispatchEvent(new Event("pagehide")); Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.reload();
  await page.locator("#resume-run").click({ timeout: 60_000 }); await page.click("#resume", { timeout: 60_000 }); /* a night that comes back waits on the pause page */ await expect(page.locator("#dawn-home")).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(600); await page.click("#dawn-home"); await expect(page.locator(".dawn-roll")).toContainText("The Landlord");
  const saved = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("stray-night-profile-v3")!); return { wins: s.wins, how: s.history[0].how, dawns: s.perClass[s.history[0].cls].dawns, feat: !!s.feats.got["dawn-1"], open: localStorage.getItem("stray-night-suspend") }; });
  expect(saved).toMatchObject({ wins: 1, how: "won", dawns: 1, feat: true, open: null });
  await page.keyboard.press("Escape"); await expect(page.locator("#overlay")).toContainText("Good morning."); await expect(page.locator("#overlay")).toContainText("DAWN");
  expect(await page.evaluate(() => (window as any).__night.run.phase)).toBe("victory"); expect(errors).toEqual([]);
});

test("staying awake: the page goes, the night goes on, and it does not ask again", async ({ page }) => {
  test.setTimeout(120_000); const errors = await start(page); await toDawn(page); await page.waitForTimeout(600); await page.click("#dawn-stay");
  await page.waitForFunction("window.__night.run.phase !== 'paused' && !document.querySelector('.dawn')", undefined, { timeout: 15_000 });
  const t = await page.evaluate("window.__night.run.time") as number; await page.waitForTimeout(1500);
  const r = await page.evaluate(() => { const q = (window as any).__night.run; return { dawn: q.dawn, time: q.time, page: !!document.querySelector(".dawn"), wins: JSON.parse(localStorage.getItem("stray-night-profile-v3") ?? "{}").wins ?? 0 }; });
  expect(r.dawn).toBe("stay"); expect(r.time).toBeGreaterThan(t); expect(r.page).toBe(false); expect(r.wins).toBe(0); expect(errors).toEqual([]);
});

for (const [name, width, height] of [["phone on its side", 844, 390], ["phone upright", 390, 844], ["small screen", 1024, 600]] as const) test(`sunrise: every word and both buttons fit on a ${name}`, async ({ page }) => {
  test.setTimeout(120_000); const errors = await start(page, { width, height }); await toDawn(page); await page.waitForTimeout(5600);
  const bad = await page.evaluate(() => { const W = innerWidth, H = innerHeight, out: string[] = [], els = [...document.querySelectorAll<HTMLElement>(".dawn-words > *, .dawn-act > *")], boxes = els.map((e) => e.getBoundingClientRect());
    els.forEach((e, i) => { const b = boxes[i]; if (b.left < 0 || b.top < 0 || b.right > W + 0.5 || b.bottom > H + 0.5) out.push(`${e.tagName} ${e.id || e.className} outside ${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}`); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(`${e.tagName} cut`); });
    const list = els.filter((e) => e.parentElement!.classList.contains("dawn-words")); for (let i = 1; i < list.length; i++) if (list[i].getBoundingClientRect().top < list[i - 1].getBoundingClientRect().bottom - 1) out.push(`${list[i].className || list[i].tagName} over the one before`); return out; });
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
