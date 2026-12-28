import { test, expect, type Page } from "@playwright/test";

// Everything a player can press: keys, a gamepad, a finger. Each test starts its own game and waits for states, not for times.
type Foe = { x: number; y: number; hp: number; max: number };
type AnyRun = {
  phase: string; time: number; level: number; wave: number; ult: number; ultT: number; rerolls: number; px: number; py: number; hp: number; iframes: number; keys: number; bossIntro: number; dashCd: number;
  stats: { maxHp: number }; choices: unknown[]; arcanaChoices: string[]; arcana: string[]; boss: Foe | null; objectives: { kind: string; x: number; y: number; used?: boolean }[];
  openLevelUp(): void; openArcana(): void; spawnBoss(kind: string, tier: number): void; devSkipWave(n: number): void; onEvent(kind: string, text: string, data?: unknown): void;
};
type Night = { run: AnyRun | null; hub: { x: number; y: number } | null; startRun(): void; input: { pad: { active: boolean } } };
const N = "(window.__night)";
const run = <T>(page: Page, f: string) => page.evaluate(`((r) => (${f}))(${N}.run)`) as Promise<T>;
const until = (page: Page, f: string) => page.waitForFunction(`((r, n) => (${f}))(${N}.run, ${N})`, undefined, { timeout: 30_000 });
const overlay = (page: Page) => page.locator("#overlay");
const LEVEL = "(r.pendingLevels = 1, r.openLevelUp())";
test.setTimeout(120_000);

async function town(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140/, () => {}); // nobody else's save reloads this page
  await page.addInitScript(() => { if (!localStorage.getItem("stray-night-sound")) localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); }); // a test that needs the engine has already switched it on (at volume 0)
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 });
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.tap("#cr-save"); else await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  return errors;
}
/** Straight into a night, unhurt for the length of the test. */
async function night(page: Page) {
  const errors = await town(page);
  await page.evaluate(`${N}.startRun(); setInterval(() => { const r = ${N}.run; if (r && r.phase === "play") { r.hp = r.stats.maxHp; r.iframes = 1; } }, 50)`);
  await until(page, "r && r.phase === 'play' && r.time > 0.3");
  return errors;
}
/** A gamepad the test holds: press(i) goes down for a few pictures and up again. */
async function pad(page: Page) {
  await page.addInitScript(() => {
    const p = { id: "Test pad", index: 0, connected: true, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    (window as unknown as { __pad: unknown }).__pad = p;
    Object.defineProperty(navigator, "getGamepads", { value: () => [(window as unknown as { __pad: unknown }).__pad], configurable: true });
  });
  const frames = (n: number) => page.evaluate((n) => new Promise<void>((ok) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : ok()); go(); }), n);
  return {
    frames,
    async press(i: number) {
      for (const on of [true, false]) { await page.evaluate(([i, on]) => { (window as unknown as { __pad: { buttons: object[] } }).__pad.buttons[i as number] = { pressed: on, touched: on, value: on ? 1 : 0 }; }, [i, on]); await frames(3); }
    },
    async axis(i: number, v: number) { await page.evaluate(([i, v]) => { (window as unknown as { __pad: { axes: number[] } }).__pad.axes[i] = v; }, [i, v]); await frames(2); },
  };
}
const A = 0, B = 1, Y = 3, MENU = 9;

test("the ultimate button works from the first second", async ({ page }) => {
  const errors = await night(page);
  await run(page, "void (r.ult = 1)");
  await page.click("#btn-ult");
  await until(page, "r.ult < 1");
  expect(errors).toEqual([]);
});

test("the skills of the night stand on the screen, wide and on a phone, tied where two can become one", async ({ page }) => {
  await night(page);
  await run(page, "void (r.devSetSkill('molotov', 5), r.devSetSkill('hottrail', 5))");
  await expect(page.locator("#skills .thread.ready")).toHaveCount(1);
  for (const [width, height] of [[1280, 720], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const slots = page.locator("#skills .slot"); expect(await slots.count()).toBeGreaterThanOrEqual(3);
    for (const s of await slots.all()) await expect(s).toBeInViewport({ ratio: 1 });
  }
});

test("the hint for the ultimate names the key the player bound", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stray-night-keys", JSON.stringify({ x: "q" })));
  await night(page);
  await run(page, "void (r.ult = 1, r.onEvent('ultready', ''))");
  await expect(page.locator("#toasts")).toContainText("PRESS X");
  await page.keyboard.press("x");
  await until(page, "r.ult < 1");
});

test("a card key without a card leaves the cards on the table", async ({ page }) => {
  await night(page);
  await run(page, `void ${LEVEL}`);
  await expect(page.locator("[data-choice]")).toHaveCount(3);
  await page.keyboard.press("4");
  await expect(page.locator("[data-choice]")).toHaveCount(3);
  expect(await run(page, "r.phase")).toBe("levelup");
  await page.keyboard.press("1");
  await until(page, "r.phase === 'play'");
  await expect(overlay(page)).toBeHidden();
});

test("a missing Triad card is no card either, and lost cards come back", async ({ page }) => {
  await night(page);
  await run(page, "void (r.openArcana(), r.arcanaChoices.splice(1))");
  await page.keyboard.press("3");
  await expect(page.locator(".arcana-pick")).toBeVisible();
  expect(await run(page, "r.phase")).toBe("arcana");
  await page.keyboard.press("1");
  await until(page, "r.phase === 'play' && r.arcana.length === 1");
  // Cards that were lost on the way (nobody drew them): the night asks again instead of standing still.
  await run(page, "void (r.keep = r.onEvent, r.onEvent = () => {}, r.pendingLevels = 1, r.openLevelUp(), r.onEvent = r.keep)");
  await expect(page.locator("[data-choice]")).toHaveCount(3);
});

test("the town shows its messages, over the menus too", async ({ page }) => {
  await town(page);
  await page.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); p.caps = 99_999; localStorage.setItem(k, JSON.stringify(p)); }, "stray-night-profile-v3");
  await page.evaluate(`${N}.openShop()`);
  await page.locator("[data-buy]:not([disabled])").first().click();
  await expect(page.locator("#toasts .toast").first()).toBeVisible();
  // Nothing lies over it: the topmost element there is the message or lets the click through to what is under it.
  expect(await page.evaluate(() => Number(getComputedStyle(document.getElementById("toasts")!).zIndex) > Number(getComputedStyle(document.getElementById("overlay")!).zIndex))).toBe(true);
});

test("mashing dash does not take a card, the keys and a calm press do", async ({ page }) => {
  const p = await pad(page); await night(page);
  await page.evaluate(`{ const r = ${N}.run; r.pendingLevels = 1; r.openLevelUp(); }`);
  await p.press(A); // the cards are still in the air
  expect(await run(page, "r.phase")).toBe("levelup");
  await expect(overlay(page)).not.toHaveClass(/guard/);
  await p.press(A); if (await run(page, "r.phase") === "levelup") await p.press(A); // the first may only have moved the light onto a card
  await until(page, "r.phase === 'play'");
  // A finger or a mouse in the same moment falls through as well.
  const hit = await page.evaluate(`(() => { const r = ${N}.run; r.pendingLevels = 1; r.openLevelUp(); const c = document.querySelector("[data-choice]").getBoundingClientRect(); return !!document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2)?.closest("[data-choice]"); })()`);
  expect(hit).toBe(false);
  await page.click("[data-choice]"); await until(page, "r.phase === 'play'");
});

test("a pad walks, pauses, goes through menus and fires the ultimate", async ({ page }) => {
  const errors: string[] = [], p = await pad(page); errors.push(...(await night(page)));
  const x = await run<number>(page, "r.px");
  await p.axis(0, 1); await until(page, `Math.abs(r.px - ${x}) > 12`); await p.axis(0, 0);
  await run(page, "void (r.ult = 1)"); await p.press(Y); await until(page, "r.ult < 1");
  await p.press(MENU); await until(page, "r.phase === 'paused'");
  await expect(page.locator("#resume")).toBeFocused();
  await p.press(B); await until(page, "r.phase === 'play'");
  await p.press(MENU); await until(page, "r.phase === 'paused'"); await p.press(A); await until(page, "r.phase === 'play'");
  // The hints follow the device: Y on the pad, the key once a key was pressed.
  await run(page, "void r.onEvent('ultready', '')"); await expect(page.locator("#toasts")).toContainText("PRESS Y");
  await page.keyboard.press("x"); expect(await page.evaluate(`${N}.input.pad.active`)).toBe(false);
  // Unplugged in the middle of the fight: the game waits.
  await page.evaluate(() => { (window as unknown as { __pad: { connected: boolean } }).__pad.connected = false; dispatchEvent(new Event("gamepaddisconnected")); });
  await until(page, "r.phase === 'paused'");
  expect(errors).toEqual([]);
});

test("Escape and B lead back from every menu", async ({ page }) => {
  const p = await pad(page); await town(page);
  for (const back of ["key", "pad"]) for (const open of ["openShop", "openStash", "openContracts", "openWorkshop", "openHelp", "openBoards", "openCharacter"]) {
    await page.evaluate(`${N}.${open}(false)`); await expect(overlay(page), open).toBeVisible();
    if (back === "key") await page.keyboard.press("Escape"); else await p.press(B);
    await expect(overlay(page), `${open} by ${back}`).toBeHidden();
  }
  for (const id of ["#hub-settings", "#hub-trophies", "#hub-orders", "#hub-codex", "#hub-passport"]) {
    await page.click(id); await expect(overlay(page), id).toBeVisible(); await page.keyboard.press("Escape"); await expect(overlay(page), id).toBeHidden();
  }
  await page.click("#hub-portal"); await expect(page.locator("#lobby")).toBeVisible();
  await page.keyboard.press("Escape"); await expect(page.locator("#lobby")).toBeHidden(); await expect(page.locator("#hubhud")).toBeVisible();
});

test("on a small window every page of the town shows the button that closes it", async ({ page }) => {
  await town(page); await page.setViewportSize({ width: 1280, height: 720 });
  for (const id of ["#hub-codex", "#hub-passport", "#hub-orders"]) { await page.click(id); await expect(page.locator("#close"), id).toBeInViewport({ ratio: 1 }); await page.keyboard.press("Escape"); await expect(overlay(page), id).toBeHidden(); }
  for (const [open, button] of [["openHelp", "#close"], ["openBoards", "#close"], ["openCharacter", "#cr-save"]]) {
    await page.evaluate(`${N}.${open}(false)`); await expect(page.locator(button), open).toBeInViewport({ ratio: 1 });
    if (open === "openHelp") { await expect(page.locator(".howto article")).toHaveCount(12); for (const a of await page.locator(".howto article").all()) await expect(a).toBeInViewport({ ratio: 1 }); }
    await page.keyboard.press("Escape"); await expect(overlay(page), open).toBeHidden();
  }
});

test("the settings show on a small stage what they do, and none of them is missing", async ({ page }) => {
  const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.setViewportSize({ width: 1280, height: 720 }); await town(page); await page.click("#hub-settings");
  const all = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-set]")].map((b) => b.dataset.set).sort());
  expect(all).toEqual(["export", "far-off", "far-on", "flash-calm", "flash-full", "fps-0", "fps-120", "fps-30", "fps-40", "fps-60", "fps-90", "fullscreen", "fx-auto", "fx-full", "fx-less", "import", "keys-reset", "light-full", "light-simple", "marks-off", "marks-on", "num-all", "num-crits", "num-off", "opening", "pad-reset", "pads-auto", "pads-nintendo", "pads-playstation", "pads-xbox", "rumble-off", "rumble-on", "tips-off", "tips-on", "tips-reset", "title", "ui-0.9", "ui-1", "ui-1.15", "ui-1.3"]);
  for (const id of ["#set-sfx", "#set-music", "#set-shake", "#set-done"]) await expect(page.locator(id)).toBeVisible();
  const acts = await page.evaluate(async () => ((await import(/* @vite-ignore */ "/src/night/core/keys.ts" as string)).KEY_ACTIONS as { id: string }[]).map((k) => k.id)); // one row for every key there is, the ability among them
  expect(acts).toContain("ability"); expect(await page.locator("[data-bind]").evaluateAll((l) => l.map((b) => (b as HTMLElement).dataset.bind))).toEqual(acts);
  // The door is in reach however far one has read, and the stage moves on after every press.
  await page.evaluate(() => document.querySelector("#overlay")!.scrollTo(0, 9999)); await expect(page.locator("#set-done")).toBeInViewport();
  const look = () => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("#set-stage canvas")!, d = c.getContext("2d")!.getImageData(c.width - 24, 0, 24, 30).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]; return sum / 720; }); // the wall far from the lamp: dark in the full light, a plain dusk in the simple one
  await expect.poll(look).toBeGreaterThan(30); const full = await look();
  await page.click('[data-set="light-simple"]'); await expect(page.locator('[data-set="light-simple"]')).toHaveAttribute("aria-pressed", "true");
  await expect.poll(look).toBeGreaterThan(full * 1.15); expect(await page.locator("#set-stage canvas").count()).toBe(1);
  await page.click('[data-set="light-full"]'); await page.click("#set-done"); await expect(page.locator("#overlay")).toBeHidden(); expect(errs).toEqual([]);
});

test("the weekly orders let one pick the Waker, the codex deals the card of a skill, the pause shows who is out there", async ({ page }) => {
  const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.setViewportSize({ width: 1280, height: 720 }); await town(page); await page.click("#hub-orders");
  await expect(page.locator(".ord-cards .ecard")).toHaveCount(2); await expect(page.locator("[data-who]")).toHaveCount(12); await expect(page.locator(".ord-week .now")).toHaveCount(1);
  await page.click('[data-who="dog"]'); await expect(page.locator('[data-who="dog"]')).toHaveAttribute("aria-pressed", "true"); await expect(page.locator("#orders-go")).toBeInViewport({ ratio: 1 });
  await page.click("#close"); await page.click("#hub-codex"); await expect(page.locator(".codex-row.focus")).toHaveAttribute("data-cls", "dog");
  const name = page.locator(".codex-card .ec-name"), first = await name.textContent(); expect(first).toBeTruthy();
  const chip = page.locator(".codex-row.focus .chip").nth(3), tip = (await chip.getAttribute("data-tip"))!.split("|")[0]; await chip.click(); await expect(name).toHaveText(tip); await expect(page.locator("#codex-tip b")).toHaveText(tip); expect(tip).not.toBe(first);
  await page.click("#close"); await page.evaluate(() => (window as unknown as { __night: { startRun(): void } }).__night.startRun());
  await until(page, "r && r.phase === 'play'"); await page.keyboard.press("Escape"); await expect(page.locator("#resume")).toBeInViewport({ ratio: 1 }); await expect(page.locator("#quit")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".pz-stand b")).toHaveText(await page.evaluate(async () => (await import("/src/night/data/content.ts" as any)).CLASSES.dog.title));
  const drawn = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>(".pz-stand canvas")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 90) n++; return n; }); expect(drawn).toBeGreaterThan(250);
  // The end of the night: whoever was out there stands beside the numbers, in whole pixels, clear of the column; in a narrow window the page has the room to itself.
  await page.click("#quit"); await page.waitForTimeout(150); await page.click("#quit"); const him = page.locator(".end-hero"); await expect(page.locator(".end-screen")).toBeVisible(); await expect(him).toBeVisible();
  const spot = await him.evaluate((c: HTMLCanvasElement) => { const r = c.getBoundingClientRect(), t = document.querySelector(".end-screen .report")!.getBoundingClientRect(), d = c.getContext("2d")!.getImageData(0, 0, c.width, 80).data; let n = 0, right = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 200) { n++; right = Math.max(right, ((k - 3) / 4) % c.width); } return { whole: Number.isInteger(r.width / c.width), clear: r.left + (right + 1) * (r.width / c.width) <= t.left, n }; });
  expect(spot.whole).toBe(true); expect(spot.clear).toBe(true); expect(spot.n).toBeGreaterThan(250);
  await page.setViewportSize({ width: 390, height: 844 }); await expect(him).toBeHidden(); expect(errs).toEqual([]);
});

test("every goal on the trophy wall has a picture of its own", async ({ page }) => {
  await town(page); await page.click("#hub-trophies");
  await page.waitForFunction("[...document.querySelectorAll('[data-tro]')].every((i) => i.src && i.complete)");
  const out = await page.evaluate(async () => {
    const { bare } = await import("/src/night/ui/trophyart.ts" as any), { ACHIEVEMENTS } = await import("/src/night/data/achievements.ts" as any);
    const empty = [...document.querySelectorAll<HTMLImageElement>("[data-tro]")].filter((i) => { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext("2d")!; x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 90) n++; return n < 40; }).map((i) => i.dataset.tro);
    return { bare: bare(ACHIEVEMENTS), empty, all: document.querySelectorAll("[data-tro]").length === ACHIEVEMENTS.length };
  });
  expect(out).toEqual({ bare: [], empty: [], all: true });
});

test("a large interface: the title and the page before a night still fill the window, and the space bar wakes", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {}); await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); localStorage.setItem("stray-night-settings", JSON.stringify({ ui: 1.3 })); });
  await page.goto("/night.html?all&title&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#wake")).toBeFocused({ timeout: 90_000 });
  const art = (q: string) => page.evaluate((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return { x: r.left, y: r.top, right: r.right - innerWidth, below: r.bottom - innerHeight }; }, q);
  for (const v of Object.values(await art("#title-art"))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(8); } await expect(page.locator("#title-set")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Space"); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 45_000 }); await page.click("#cr-save"); await page.click("#hub-portal", { timeout: 45_000 }); await expect(page.locator("#start")).toBeInViewport({ ratio: 1 });
  for (const v of Object.values(await art("#prep-art"))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(8); }
  await expect(page.locator("#stage")).toBeInViewport({ ratio: 1 }); expect(await page.evaluate(() => { const l = document.querySelector("#lobby")!; return l.scrollWidth - l.clientWidth; })).toBeLessThanOrEqual(1); expect(errors).toEqual([]);
});

test("the title wakes into the town: settings come back to it, a new face is asked for, the bell strikes once", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  const open = () => page.goto("/night.html?all&title&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }), wake = page.locator("#wake"); await open();
  await expect(wake).toBeVisible({ timeout: 90_000 }); await expect(wake).toBeFocused(); await expect(page.locator("#cr-save")).toBeHidden(); // the picture comes before the creator
  const painted = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("#title-art")!, r = c.getBoundingClientRect(); return { fills: r.width >= innerWidth && r.height >= innerHeight, whole: Number.isInteger(r.width / c.width) }; }); expect(painted).toEqual({ fills: true, whole: true });
  await page.click("#title-set"); await expect(page.locator("#set-done")).toBeVisible(); await page.click("#set-done"); await expect(wake).toBeVisible();
  await page.click("#title-how"); await expect(wake).toBeHidden(); await page.keyboard.press("Escape"); await expect(wake).toBeVisible();
  await page.keyboard.press("j"); await page.keyboard.press("m"); await page.keyboard.press("Escape"); await expect(wake).toBeVisible(); // no page of the town opens behind it
  await wake.focus(); await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 10_000 }); await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 }); await expect(page.locator("#overlay")).toBeHidden();
  // The next evening knows the name, and leads straight into the town.
  await open(); await expect(page.locator(".title-menu small")).toContainText("0 of 13", { timeout: 90_000 }); await page.setViewportSize({ width: 390, height: 844 }); await expect(page.locator("#title-set")).toBeInViewport();
  await wake.click(); await expect(page.locator("#overlay")).toBeHidden({ timeout: 10_000 }); await expect(page.locator("#hub-portal")).toBeVisible(); expect(errors).toEqual([]);
});

test("Escape leaves a shrine without a blessing, and a slider in the pause menu", async ({ page }) => {
  await night(page);
  await run(page, "void (() => { const o = r.objectives.find((q) => q.kind === 'shrine' && !q.used); r.keys = 1; r.px = o.x; r.py = o.y + 12; })()");
  await page.keyboard.press("e"); await expect(page.locator("#leave-shrine")).toBeVisible();
  await page.keyboard.press("Escape"); await until(page, "r.phase === 'play' && r.keys === 1");
  await page.keyboard.press("Escape"); await until(page, "r.phase === 'paused'");
  await page.focus("#vol-sfx"); await page.keyboard.press("Escape"); await until(page, "r.phase === 'play'");
});

test("a pad reads a long list to its end, bought out or not", async ({ page }) => {
  const p = await pad(page); await town(page);
  await page.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k)!); s.caps = 0;
    s.stash = Array.from({ length: 40 }, (_, i) => ({ id: `i${i}`, defId: "x", defVersion: 1, origin: null, state: "stash", slot: "hat", name: `Hat ${i}`, rarity: "common", level: 1, element: null, stats: [{ stat: "armor", value: 1 }], found: i }));
    localStorage.setItem(k, JSON.stringify(s));
  }, "stray-night-profile-v3");
  await page.evaluate(`${N}.openWorkshop()`); await expect(overlay(page)).toBeVisible();
  const end = () => page.evaluate(() => { const o = document.getElementById("overlay")!, l = [o, ...o.querySelectorAll<HTMLElement>("*")].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)).sort((a, b) => b.scrollHeight - b.clientHeight - a.scrollHeight + a.clientHeight)[0]; return l ? l.scrollTop + l.clientHeight >= l.scrollHeight - 2 : false; });
  expect(await end()).toBe(false);
  await p.axis(3, 1); await expect.poll(end, { timeout: 20_000 }).toBe(true); await p.axis(3, 0);
});

test("losing the window pauses, and the song of a hidden tab goes quiet", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: true, music: false, sfxVol: 0, musicVol: 0 })));
  await town(page);
  await page.addScriptTag({ type: "module", content: `import { Sound } from "/src/night/core/audio.ts"; window.__sound = Sound;` });
  const state = (s: string) => page.waitForFunction((s) => (window as unknown as { __sound: { now: { ctx: AudioContext | null } } }).__sound?.now.ctx?.state === s, s, { timeout: 20_000 });
  const hide = (on: boolean) => page.evaluate((on) => { Object.defineProperty(document, "hidden", { value: on, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, on);
  await page.mouse.click(700, 500); await state("running");
  await hide(true); await state("suspended");
  await hide(false); await state("running");
  await page.evaluate(`${N}.startRun()`); await until(page, "r && r.phase === 'play'");
  await page.evaluate(() => dispatchEvent(new Event("blur"))); await until(page, "r.phase === 'paused'");
});

test("the fight is heard where it is seen", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: true, music: false, sfxVol: 0, musicVol: 0 })));
  await night(page); await page.mouse.click(700, 500);
  const side = (what: string) => page.evaluate(`(async () => { const { Sound } = await import("/src/night/core/audio.ts"), s = Sound.now, r = ${N}.run; s.last.clear(); s.side = 9; ${what}; return s.side; })()`) as Promise<number>;
  await expect.poll(() => page.evaluate(async () => { const path = "/src/night/core/audio.ts", m = await import(/* @vite-ignore */ path); return m.Sound.now.ctx?.state; }), { timeout: 20_000 }).toBe("running");
  expect(await side("r.explodeFx(r.px - 150, r.py, 20, null)")).toBeLessThan(-0.3);
  expect(await side("r.explodeFx(r.px + 150, r.py, 20, null)")).toBeGreaterThan(0.3);
  expect(await side("r.explodeFx(r.px + 9000, r.py, 20, null)")).toBeLessThanOrEqual(0.61);
  expect(await side("r.explodeFx(r.px, r.py, 20, null)")).toBeCloseTo(0, 1);
  expect(await side("s.play('dash')")).toBe(0);
});

test("what is said during a boss's entrance is still there afterwards", async ({ page }) => {
  await night(page);
  await run(page, "void r.spawnBoss('ratking', 1)");
  await expect(page.locator("#boss-cut")).toBeVisible();
  await run(page, "void (r.onEvent('wave', 'WAVE FIVE, SAID LOUD'), r.onEvent('newfoe', '', 'bruiser'))");
  await expect(page.locator("#toasts")).toHaveClass(/hush/);
  await expect(page.locator("#boss-cut")).toBeHidden({ timeout: 20_000 });
  await expect(page.locator("#toasts")).toContainText("WAVE FIVE, SAID LOUD", { timeout: 4000 });
  await expect(page.locator("#toasts")).not.toHaveClass(/hush/);
  await expect(page.locator("#intel .intel-card").first()).toBeVisible();
  expect(await page.locator("#coach:not(.hidden)[data-tip=boss]").count()).toBe(0); // the tip waits for the first attack
});

test("a resize in the middle of a night changes nothing but the picture", async ({ page }) => {
  const errors = await night(page);
  for (const [w, h] of [[900, 500], [420, 800], [1440, 900]]) { await page.setViewportSize({ width: w, height: h }); const t = await run<number>(page, "r.tick"); await until(page, `r.tick > ${t} + 5`); }
  expect(errors).toEqual([]);
});

test.describe("by finger", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  test("stick, dash, ultimate and cards", async ({ page }) => {
    const errors = await night(page);
    await expect(page.locator("#coach")).not.toContainText("WASD");
    await run(page, "void (r.dashCd = 0)"); await page.tap("#btn-dash"); await until(page, "r.dashCd > 0");
    await run(page, "void (r.ult = 1, r.onEvent('ultready', ''))"); await expect(page.locator("#toasts")).toContainText("TAP ULT");
    await page.tap("#btn-ult"); await until(page, "r.ult < 1");
    await run(page, `void ${LEVEL}`); await expect(overlay(page)).not.toHaveClass(/guard/);
    await page.tap("[data-choice]"); await until(page, "r.phase === 'play'");
    expect(errors).toEqual([]);
  });
});
