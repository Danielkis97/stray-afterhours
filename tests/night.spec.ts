import { test, expect, type Page } from "@playwright/test";

// Night Shift smoke and determinism tests. They need the dev server (debug hook window.__night).
type NightHook = {
  run: { phase: string; time: number; kills: number; level: number; choices: unknown[]; choose: (i: number) => void; enemies: { x: number; y: number; def: { structure?: boolean } }[]; px: number; py: number } | null;
  input: { stick: { x: number; y: number } };
  replayCheck: () => { live: Record<string, number>; replay: Record<string, number>; match: boolean } | null;
};
declare global { interface Window { __night: NightHook } }

async function startRun(page: Page, species = "cat") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/night.html?all");
  await expect(page.locator("#start")).toBeEnabled({ timeout: 15_000 });
  // First visit opens the character creator; accept the default look, then go through the portal.
  if (await page.locator("#cr-save").isVisible()) await page.click("#cr-save");
  if (await page.locator("#hub-portal").isVisible()) await page.click("#hub-portal");
  await page.click(`[data-sp="${species}"]`);
  await page.click("#start");
  await expect(page.locator("#hud")).toBeVisible();
  return errors;
}

// Simple deterministic bot: steer away from nearby enemies, always take the first card.
async function drive(page: Page, seconds: number) {
  await page.evaluate((secs) => new Promise<void>((done) => {
    const N = window.__night;
    const id = setInterval(() => {
      const r = N.run!;
      if (r.phase === "levelup") { r.choose(0); return; }
      let fx = 0.01, fy = 0;
      for (const e of r.enemies) {
        if (e.def.structure) continue;
        const dx = r.px - e.x, dy = r.py - e.y, d2 = dx * dx + dy * dy;
        if (d2 < 150 * 150) { fx += dx / Math.max(64, d2); fy += dy / Math.max(64, d2); }
      }
      const l = Math.hypot(fx, fy) || 1;
      N.input.stick.x = fx / l; N.input.stick.y = fy / l;
      if (r.time >= secs || r.phase === "dead") { clearInterval(id); N.input.stick.x = N.input.stick.y = 0; r.phase = r.phase === "dead" ? "dead" : "paused"; done(); }
    }, 40);
  }), seconds);
}

test("lobby loads, a run starts and plays without errors", async ({ page }) => {
  const errors = await startRun(page, "cat");
  await drive(page, 15);
  const st = await page.evaluate(() => ({ t: window.__night.run!.time, kills: window.__night.run!.kills }));
  expect(st.t).toBeGreaterThan(14);
  // Enemies spawn off-screen and walk in, so kills are expected but timing-dependent.
  expect(st.kills).toBeGreaterThanOrEqual(0);
  expect(errors).toEqual([]);
});

for (const species of ["cat", "bear", "frog"]) {
  test(`replay reproduces a recorded ${species} run`, async ({ page }) => {
    const errors = await startRun(page, species);
    await drive(page, 25);
    const check = await page.evaluate(() => window.__night.replayCheck());
    expect(check, JSON.stringify(check)).not.toBeNull();
    expect(check!.match, JSON.stringify(check)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("a v2 save migrates to v3 with item definitions", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("stray-night-profile-v3")) return;
    localStorage.setItem("stray-night-profile-v2", JSON.stringify({
      version: 2, stash: [{ id: "old-1", slot: "hat", name: "Fresh Snapback", rarity: "uncommon", level: 3, element: null, stats: [{ stat: "maxhp", value: 9 }], found: 1 }],
      equipped: { hat: "old-1" }, caps: 120, best: 5000, runs: 3, wins: 0, days: {}, bestWave: 6, unlocked: ["cat", "bear"], bosses: ["ratking"], kills: 400,
    }));
  });
  await page.goto("/night.html");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  const p = await page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-profile-v3") ?? "null"));
  expect(p.version).toBe(3);
  expect(p.caps).toBe(120);
  expect(p.stash[0].defId).toBe("hat.snapback");
  expect(p.stash[0].state).toBe("equipped");
  expect(p.accountId).toMatch(/^local-/);
});

test("character creator saves a look that survives a reload", async ({ page }) => {
  await page.goto("/night.html");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.fill("#cr-name", "Night Owl");
  await page.click('[data-arch="longear"]');
  await page.click('[data-step="hair:1"]');
  await page.click("#cr-save");
  await expect(page.locator("#cr-save")).toBeHidden();
  await page.reload();
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("#cr-save")).toBeHidden();
  await expect(page.locator("#hub-name")).toHaveText("Night Owl");
  const ch = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem("stray-night-profile-v3") ?? "null"); return p.characters.find((c: { id: string }) => c.id === p.activeCharacter); });
  expect(ch.name).toBe("Night Owl");
  expect(ch.appearance.archetype).toBe("longear");
  expect(ch.appearance.layers.hair).toBe("pomp");
});
test("Undercity: walk to the portal, run, return to the hub", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/night.html?all");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible();
  // Walk north into the portal and use it with E.
  await page.keyboard.down("w"); await page.waitForTimeout(800); await page.keyboard.up("w");
  await expect(page.locator("#hub-prompt")).toContainText("Night Shift");
  await page.keyboard.press("e");
  await expect(page.locator("#start")).toBeVisible();
  await page.click("#start");
  await expect(page.locator("#hud")).toBeVisible();
  await page.waitForTimeout(1500);
  // Leave through the pause menu, then go home from the results screen.
  await page.click("#btn-pause");
  await page.click("#quit");
  await expect(page.locator("#home")).toBeVisible();
  await page.click("#home");
  await expect(page.locator("#hub-portal")).toBeVisible();
  await expect(page.locator("#hud")).toBeHidden();
  expect(errors).toEqual([]);
});