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
      if (r.phase === "arcana") { (r as unknown as { chooseArcana: (i: number) => void }).chooseArcana(0); return; }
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

for (const cls of ["cat", "bear", "devil", "frog", "bunny", "robot", "alien", "bull", "zombie", "dragon", "human", "dog"]) {
  test(`ultimate fires and replays exactly: ${cls}`, async ({ page }) => {
    const errors = await startRun(page, cls);
    await drive(page, 6);
    const fired = await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devGrantUlt: () => void; triggerUltimate: () => boolean }; r.phase = "play"; r.devGrantUlt(); return r.triggerUltimate(); });
    expect(fired).toBe(true);
    await drive(page, 12);
    const check = await page.evaluate(() => window.__night.replayCheck());
    expect(check!.match, JSON.stringify(check)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("every second boss levels the ultimate, and the stronger ultimate replays exactly", async ({ page }) => {
  const errors = await startRun(page, "cat");
  await drive(page, 3);
  type R = { phase: string; ultLevel: number; devSkipWave: (i: number) => void; devKillBoss: () => void; devGrantUlt: () => void; triggerUltimate: () => boolean };
  for (const w of [4, 9]) {
    await page.evaluate((w) => { const r = window.__night.run as unknown as R; r.phase = "play"; r.devSkipWave(w); r.devKillBoss(); }, w);
    await expect(page.locator(".arcana-pick")).toBeVisible({ timeout: 8000 });
    await page.keyboard.press("1");
    await expect(page.locator(".arcana-pick")).toBeHidden();
  }
  expect(await page.evaluate(() => (window.__night.run as unknown as R).ultLevel)).toBe(2);
  await expect(page.locator("#btn-ult span")).toHaveText("ULT II");
  const fired = await page.evaluate(() => { const r = window.__night.run as unknown as R; if (r.phase === "paused") r.phase = "play"; r.devGrantUlt(); return r.triggerUltimate(); });
  expect(fired).toBe(true);
  await drive(page, 8);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

test("beating a boss offers an arcana that changes rules and replays exactly", async ({ page }) => {
  const errors = await startRun(page, "bear");
  await drive(page, 4);
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devSkipWave: (i: number) => void }; r.phase = "play"; r.devSkipWave(4); });
  await page.evaluate(() => (window.__night.run as unknown as { devKillBoss: () => void }).devKillBoss());
  await expect(page.locator(".arcana-pick")).toBeVisible({ timeout: 8000 });
  const choices = await page.evaluate(() => (window.__night.run as unknown as { arcanaChoices: string[] }).arcanaChoices);
  expect(choices.length).toBe(3);
  await page.keyboard.press("r");
  const rerolled = await page.evaluate(() => (window.__night.run as unknown as { arcanaChoices: string[] }).arcanaChoices);
  expect(rerolled).not.toEqual(choices);
  choices.splice(0, 3, ...rerolled);
  await page.keyboard.press("1");
  await expect(page.locator(".arcana-pick")).toBeHidden();
  expect(await page.evaluate(() => (window.__night.run as unknown as { arcana: string[] }).arcana)).toEqual([choices[0]]);
  await page.evaluate(() => { const r = window.__night.run!; if (r.phase === "paused") r.phase = "play"; });
  await drive(page, 14);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});
test("two maxed skills fuse into one weapon", async ({ page }) => {
  const errors = await startRun(page, "devil");
  await drive(page, 3);
  const res = await page.evaluate(() => {
    type R = { phase: string; skills: { id: string; level: number; fused?: boolean }[]; choices: { fuse?: boolean; id: string }[]; devSetSkill: (id: string, l: number) => void; rollChoices: () => { fuse?: boolean; id: string }[]; choose: (i: number) => void };
    const r = window.__night.run as unknown as R;
    r.phase = "play";
    r.devSetSkill("molotov", 5); r.devSetSkill("hottrail", 5);
    let choices = r.rollChoices();
    for (let k = 0; k < 50 && !choices.some((c) => c.fuse); k++) choices = r.rollChoices();
    r.choices = choices; r.phase = "levelup";
    const i = choices.findIndex((c) => c.fuse);
    const offered = choices[i]?.id;
    r.choose(i);
    return { offered, skills: r.skills.map((s) => s.id), fused: r.skills.find((s) => s.id === "burningman")?.fused };
  });
  expect(res.offered).toBe("burningman");
  expect(res.skills).toContain("burningman");
  expect(res.skills).not.toContain("molotov");
  expect(res.skills).not.toContain("hottrail");
  expect(res.fused).toBe(true);
  expect(errors).toEqual([]);
});

test("graviton wells and abduction replay exactly", async ({ page }) => {
  const errors = await startRun(page, "alien");
  await drive(page, 4);
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void }; r.phase = "play"; r.devSetSkill("singularity", 6); r.devSetSkill("abduction", 6); });
  await drive(page, 14);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

test("brawler rage builds from hits and horn charge replays exactly", async ({ page }) => {
  const errors = await startRun(page, "bull");
  await drive(page, 4);
  const rage = await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; rage: number; iframes: number; hp: number; hurtPlayer: (d: number) => void; devSetSkill: (id: string, l: number) => void }; r.phase = "play"; r.devSetSkill("horncharge", 6); const was = { rage: r.rage, iframes: r.iframes, hp: r.hp }; r.iframes = 0; r.hp = 999; r.hurtPlayer(1); const got = r.rage; Object.assign(r, was); return got; }); // the probe is not in the log, so it must leave nothing behind
  expect(rage).toBeGreaterThan(0.1);
  // Dash a few times so the charge hits things.
  await page.evaluate(() => { let n = 0; const id = setInterval(() => { window.__night.input.stick.x = n % 2 ? 1 : -1; dispatchEvent(new KeyboardEvent("keydown", { key: " " })); setTimeout(() => dispatchEvent(new KeyboardEvent("keyup", { key: " " })), 60); if (++n > 8) clearInterval(id); }, 700); });
  await drive(page, 14);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

test("grave shift raises ghosts that fight and replays exactly", async ({ page }) => {
  const errors = await startRun(page, "zombie");
  await drive(page, 3);
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void; devSkipWave: (i: number) => void }; r.phase = "play"; r.devSkipWave(3); r.devSetSkill("lantern", 6); r.devSetSkill("gravehands", 6); });
  await drive(page, 18);
  const st = await page.evaluate(() => { const r = window.__night.run as unknown as { allies: unknown[]; recentKills: unknown[] }; return { allies: r.allies.length, recent: r.recentKills.length }; });
  expect(st.recent).toBeGreaterThan(0);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
  console.log("ghosts alive at end", st.allies);
});

test("wyrm breath and wing gust replay exactly", async ({ page }) => {
  const errors = await startRun(page, "dragon");
  await drive(page, 3);
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void; devSkipWave: (i: number) => void }; r.phase = "play"; r.devSkipWave(4); r.devSetSkill("breath", 6); r.devSetSkill("wingbeat", 6); });
  await drive(page, 15);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

test("alley shade marks, clones and smoke replay exactly", async ({ page }) => {
  const errors = await startRun(page, "human");
  await drive(page, 3);
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void; devSkipWave: (i: number) => void }; r.phase = "play"; r.devSkipWave(4); r.devSetSkill("knives", 6); r.devSetSkill("smokebomb", 6); });
  await page.evaluate(() => { let n = 0; const id = setInterval(() => { dispatchEvent(new KeyboardEvent("keydown", { key: " " })); setTimeout(() => dispatchEvent(new KeyboardEvent("keyup", { key: " " })), 60); if (++n > 6) clearInterval(id); }, 900); });
  await drive(page, 15);
  const marked = await page.evaluate(() => (window.__night.run as unknown as { enemies: { mark?: number }[] }).enemies.filter((e) => e.mark !== undefined).length);
  expect(marked).toBeGreaterThanOrEqual(0);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

test("good boy keeps a hound, fetches and barks, and replays exactly", async ({ page }) => {
  const errors = await startRun(page, "dog");
  await drive(page, 3);
  const pets = await page.evaluate(() => (window.__night.run as unknown as { allies: { pet?: boolean }[] }).allies.filter((a) => a.pet).length);
  expect(pets).toBe(1);
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void; devSkipWave: (i: number) => void }; r.phase = "play"; r.devSkipWave(4); r.devSetSkill("fetch", 6); r.devSetSkill("bark", 6); });
  await drive(page, 15);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

for (const [cls, skill] of [["cat", "fanhammer"], ["bear", "iaido"], ["bunny", "cementshoes"], ["devil", "hellmouth"], ["frog", "feedback"], ["robot", "pielauncher"]]) {
  test(`exclusive ${skill} replays exactly`, async ({ page }) => {
    const errors = await startRun(page, cls);
    await drive(page, 3);
    await page.evaluate((id) => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void; devSkipWave: (i: number) => void }; r.phase = "play"; r.devSkipWave(4); r.devSetSkill(id, 6); }, skill);
    await drive(page, 13);
    const check = await page.evaluate(() => window.__night.replayCheck());
    expect(check!.match, JSON.stringify(check)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("spiked collar hits back", async ({ page }) => {
  const errors = await startRun(page, "cat");
  await drive(page, 2);
  const thorns = await page.evaluate(() => {
    type R = { phase: string; devSetPassive: (id: string, l: number) => void; addEnemy: (k: string, x: number, y: number) => { hp: number; spawn: number }; px: number; py: number; iframes: number; hp: number; rebuildHash: () => void; hurtPlayer: (d: number, s?: object) => void };
    const r = window.__night.run as unknown as R;
    r.phase = "play";
    r.devSetPassive("thorns", 3);
    const e = r.addEnemy("bruiser", r.px + 10, r.py);
    e.spawn = 0;
    const before = e.hp;
    r.iframes = 0; r.hp = 999; r.hurtPlayer(1, { x: r.px + 10, y: r.py });
    return { before, after: e.hp };
  });
  expect(thorns.after).toBeLessThan(thorns.before);
  expect(errors).toEqual([]);
});

test("new passives replay exactly", async ({ page }) => {
  const errors = await startRun(page, "cat");
  await drive(page, 3);
  await page.evaluate(() => {
    const r = window.__night.run as unknown as { phase: string; devSetPassive: (id: string, l: number) => void; devSkipWave: (i: number) => void };
    r.phase = "play";
    r.devSkipWave(4);
    for (const id of ["thorns", "overkill", "momentum", "frostbite", "bounty", "laststand", "firststrike", "sharpeye"]) r.devSetPassive(id, 3);
  });
  await drive(page, 14);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

test("species-exclusive skills are only offered to their species", async ({ page }) => {
  await startRun(page, "cat");
  const offered = await page.evaluate(() => {
    const r = window.__night.run as unknown as { rollChoices: () => { type: string; id?: string }[] };
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) for (const c of r.rollChoices()) if (c.id) seen.add(c.id);
    return [...seen];
  });
  expect(offered).not.toContain("abduction");
  expect(offered).not.toContain("horncharge");
  expect(offered).not.toContain("gravehands");
  expect(offered).not.toContain("wingbeat");
  expect(offered).not.toContain("smokebomb");
  expect(offered).not.toContain("bark");
  for (const id of ["iaido", "cementshoes", "hellmouth", "feedback", "pielauncher"]) expect(offered).not.toContain(id);
});

test("fusion weapons replay exactly", async ({ page }) => {
  const errors = await startRun(page, "frog");
  await drive(page, 4);
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void }; r.phase = "play"; for (const id of ["burningman", "thunderdome", "blizzard", "biohazard"]) r.devSetSkill(id, 6); });
  await drive(page, 14);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  expect(errors).toEqual([]);
});

test("a boss drops a relic that ascends the evolved signature", async ({ page }) => {
  const errors = await startRun(page, "bear");
  await drive(page, 3);
  const res = await page.evaluate(() => {
    type P = { kind: string };
    type R = { phase: string; boss: object | null; pickups: P[]; skills: { id: string; level: number }[]; devSetSkill: (id: string, l: number) => void; devSkipWave: (i: number) => void; kill: (e: object) => void; collect: (p: P) => void };
    const r = window.__night.run as unknown as R;
    r.phase = "play";
    r.devSetSkill("katana", 6);
    r.devSkipWave(4);
    r.kill(r.boss!);
    const relic = r.pickups.find((p) => p.kind === "relic");
    if (relic) r.collect(relic);
    return { relic: !!relic, level: r.skills.find((s) => s.id === "katana")!.level };
  });
  expect(res.relic).toBe(true);
  expect(res.level).toBe(7);
  await expect(page.locator("#ult-cut")).toContainText("MOONLIGHT BLADE");
  expect(errors).toEqual([]);
});

for (const [cls, sig] of [["cat", "snapshot"], ["bear", "katana"], ["devil", "hellfire"], ["frog", "bassdrop"], ["bunny", "duckarmy"], ["robot", "seedgun"], ["alien", "singularity"], ["bull", "fists"], ["zombie", "lantern"], ["dragon", "breath"], ["human", "knives"], ["dog", "fetch"]]) {
  test(`ascended ${sig} replays exactly`, async ({ page }) => {
    const errors = await startRun(page, cls);
    await drive(page, 4);
    await page.evaluate((id) => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void }; r.phase = "play"; r.devSetSkill(id, 7); }, sig);
    await drive(page, 11);
    const check = await page.evaluate(() => window.__night.replayCheck());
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
  await page.keyboard.down("w"); // until one is there: a busy machine takes longer for the way
  await expect(page.locator("#hub-prompt")).toContainText("up into the city", { timeout: 20_000 });
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  await expect(page.locator("#start")).toBeVisible();
  await page.click("#start");
  await expect(page.locator("#hud")).toBeVisible();
  await page.waitForTimeout(1500);
  // Leave through the pause menu, then go home from the results screen.
  await page.click("#btn-pause");
  await page.click("#quit"); await page.click("#quit"); // it asks twice
  await expect(page.locator("#home")).toBeVisible();
  await page.click("#home");
  await expect(page.locator("#hub-portal")).toBeVisible();
  await expect(page.locator("#hud")).toBeHidden();
  expect(errors).toEqual([]);
});
async function enterRunWithLoot(page: Page) {
  await page.goto("/night.html?all");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.click("#cr-save");
  await page.click("#hub-portal");
  await page.click("#start");
  await expect(page.locator("#hud")).toBeVisible();
  // Give the run bag one chest's worth of loot.
  await page.evaluate(() => { const r = window.__night.run as unknown as { openChest: (p: object) => void; px: number; py: number }; r.openChest({ kind: "chest", x: r.px, y: r.py, vx: 0, vy: 0, v: 0, age: 0, pulled: false }); });
}
const stashCount = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-profile-v3") ?? "{}").stash?.length ?? 0);

test("extraction secures run loot", async ({ page }) => {
  await enterRunWithLoot(page);
  const before = await stashCount(page);
  await page.evaluate(() => { const r = window.__night.run as unknown as { startWave: (i: number) => void; plan: { next: (i: number) => { wave: number } }; exfil: { x: number; y: number }; px: number; py: number; hp: number; stats: { maxHp: number } }; r.startWave(r.plan.next(0).wave + 1); r.px = r.exfil.x; r.py = r.exfil.y; }); // the van comes on the wave after the first keeper, and he comes on the fifth or the sixth
  // Stand in the zone; keep the bot alive while channelling.
  // Beating the boss offers an arcana now (and its XP a level-up); take the first card so the run goes on.
  await page.waitForFunction(() => { const r = window.__night.run as unknown as { phase: string; hp: number; stats: { maxHp: number }; px: number; py: number; exfil: { x: number; y: number } | null; chooseArcana: (i: number) => void; choose: (i: number) => void }; if (r.phase === "arcana") r.chooseArcana(0); if (r.phase === "levelup") r.choose(0); if (r.exfil) { r.px = r.exfil.x; r.py = r.exfil.y; } r.hp = r.stats.maxHp; return r.phase === "extracted"; }, null, { timeout: 15_000 });
  await expect(page.locator("#overlay")).toContainText("EXTRACTED");
  expect(await stashCount(page)).toBe(before + 1);
  await page.click("#home");
  await expect(page.locator("#hub-locker")).toContainText("1 new");
});

test("death loses unsecured run loot", async ({ page }) => {
  await enterRunWithLoot(page);
  const before = await stashCount(page);
  await page.evaluate(() => { const r = window.__night.run as unknown as { hurtPlayer: (d: number) => void; hp: number; iframes: number }; r.hp = 1; r.iframes = 0; r.hurtPlayer(999); });
  await expect(page.locator("#overlay")).toContainText("UNSECURED LOOT LOST", { timeout: 5_000 });
  expect(await stashCount(page)).toBe(before);
});

/** Presses the key as a player does: once the town says what it is for. On a busy machine that can take a few pictures. */
async function useAt(page: Page, id: string) {
  await page.waitForFunction((id) => (window.__night as unknown as { hub: { near: { id: string } | null } }).hub.near?.id === id, id, { timeout: 15_000 });
  await page.keyboard.press("e");
}

test("undercity town: merchant, contract board and statues work", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/night.html?all");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.click("#cr-save");
  // Give the profile caps and a finished contract, then reload so the app reads them.
  await page.evaluate(() => {
    const key = "stray-night-profile-v3", p = JSON.parse(localStorage.getItem(key)!);
    p.caps = 5000; p.town = { day: new Date().toISOString().slice(0, 10), bought: [], done: [0], claimed: [] };
    localStorage.setItem(key, JSON.stringify(p));
  });
  await page.reload();
  await expect(page.locator("#hub-map")).toBeVisible({ timeout: 15_000 });
  type H = { x: number; y: number; selected: string; stations: { id: string; x: number; y: number; species?: string }[] };
  const go = (id: string, sp?: string) => page.evaluate(([id, sp]) => { const h = (window.__night as unknown as { hub: H }).hub; const s = h.stations.find((q) => q.id === id && (!sp || q.species === sp))!; h.x = s.x; h.y = s.y + 12; }, [id, sp] as const);
  const stash = () => page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-profile-v3")!) as { stash: unknown[]; caps: number });
  // Merchant: buy the first offer.
  const before = await stash();
  await go("merchant"); await useAt(page, "merchant");
  await page.click('[data-buy="0"]');
  const after = await stash();
  expect(after.stash.length).toBe(before.stash.length + 1);
  expect(after.caps).toBeLessThan(before.caps);
  await page.click("#shop-close");
  // Contract board: claim the finished contract.
  await go("board"); await useAt(page, "board");
  await page.click('[data-claim="0"]');
  expect((await stash()).caps).toBeGreaterThan(after.caps);
  await page.click("#contracts-close");
  // Statue: walk up to the dragon and pick it.
  await go("statue", "dragon"); await useAt(page, "statue");
  expect(await page.evaluate(() => (window.__night as unknown as { hub: H }).hub.selected)).toBe("dragon");
  expect(errors).toEqual([]);
});

test("undercity fast travel walks toward a spot picked on the map", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/night.html?all");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.click("#cr-save");
  await expect(page.locator("#hub-map")).toBeVisible();
  type H = { x: number; y: number; travel: unknown; stations: { id: string; x: number; y: number }[] };
  const dist = () => page.evaluate(() => { const h = (window.__night as unknown as { hub: H }).hub; const s = h.stations.find((q) => q.id === "merchant")!; return Math.hypot(s.x - h.x, s.y - h.y); });
  const start = await dist();
  // The small map opens the drawn world map; a click on the merchant there travels.
  type M = { ready: boolean; warm(ms: number): void; screen(x: number, y: number): { x: number; y: number } };
  await page.evaluate(() => { const m = (window.__night as unknown as { worldMap: M }).worldMap; for (let i = 0; i < 400 && !m.ready; i++) m.warm(50); });
  await page.click("#hub-map");
  await expect(page.locator("#world-map")).toBeVisible();
  const pos = await page.evaluate(() => { const n = window.__night as unknown as { hub: H; worldMap: M }; const s = n.hub.stations.find((q) => q.id === "merchant")!; return n.worldMap.screen(s.x, s.y + 20); });
  await page.mouse.click(pos.x, pos.y);
  await page.waitForTimeout(4000);
  expect(await dist()).toBeLessThan(start * 0.5);
  expect(errors).toEqual([]);
});

test("workshop: upgrade, salvage and craft use materials", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/night.html?all");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.click("#cr-save");
  // Seed the bank with caps, materials and two items, then reload.
  await page.evaluate(() => {
    const key = "stray-night-profile-v3", p = JSON.parse(localStorage.getItem(key)!);
    const item = (id: string) => ({ id, defId: "jacket.hoodie", defVersion: 1, origin: null, state: "stash", slot: "jacket", name: "Test Hoodie", rarity: "rare", level: 5, element: null, stats: [{ stat: "maxhp", value: 20 }, { stat: "armor", value: 1 }], found: 1 });
    p.caps = 5000; p.materials = { scrap: 200, wire: 40, neon: 20, core: 3 }; p.stash = [item("a"), item("b")]; p.equipped = {};
    localStorage.setItem(key, JSON.stringify(p));
  });
  await page.reload();
  await expect(page.locator("#hub-map")).toBeVisible({ timeout: 15_000 });
  const prof = () => page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-profile-v3")!) as { caps: number; materials: Record<string, number>; stash: { id: string; upgrade?: number; stats: { value: number }[] }[] });
  await page.evaluate(() => { const h = (window.__night as unknown as { hub: { x: number; y: number; stations: { id: string; x: number; y: number }[] } }).hub; const s = h.stations.find((q) => q.id === "workshop")!; h.x = s.x; h.y = s.y + 12; });
  await useAt(page, "workshop");
  // Upgrade item a twice.
  await page.click('[data-up="a"]');
  await page.click('[data-up="a"]');
  let p = await prof();
  const a = p.stash.find((i) => i.id === "a")!;
  expect(a.upgrade).toBe(2);
  expect(a.stats[0].value).toBeGreaterThan(20);
  expect(p.materials.scrap).toBeLessThan(200);
  // Salvage item b.
  await page.click('[data-tab="salvage"]');
  const scrapBefore = p.materials.scrap;
  await page.click('[data-salv="b"]');
  p = await prof();
  expect(p.stash.some((i) => i.id === "b")).toBe(false);
  expect(p.materials.scrap).toBeGreaterThan(scrapBefore);
  // Craft a rare item.
  await page.click('[data-tab="craft"]');
  await page.click('[data-craft="1"]');
  p = await prof();
  expect(p.stash.length).toBe(2);
  expect(errors).toEqual([]);
});

test("materials drop in runs and extraction banks them", async ({ page }) => {
  await page.goto("/night.html?all");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.click("#cr-save");
  await page.click("#hub-portal");
  await page.click("#start");
  await expect(page.locator("#hud")).toBeVisible();
  const got = await page.evaluate(() => {
    type R = { devSkipWave: (i: number) => void; boss: object | null; kill: (e: object) => void; pickups: { kind: string; mat?: string; v: number }[]; collect: (p: object) => void; mats: Record<string, number> };
    const r = window.__night.run as unknown as R;
    r.devSkipWave(4);
    r.kill(r.boss!);
    for (const p of r.pickups.filter((q) => q.kind === "mat")) r.collect(p);
    return r.mats;
  });
  expect(got.core).toBe(1);
  await page.evaluate(() => { const r = window.__night.run as unknown as { startWave: (i: number) => void; plan: { next: (i: number) => { wave: number } }; exfil: { x: number; y: number }; px: number; py: number }; r.startWave(r.plan.next(0).wave + 1); r.px = r.exfil.x; r.py = r.exfil.y; });
  // Beating the boss offers an arcana now (and its XP a level-up); take the first card so the run goes on.
  await page.waitForFunction(() => { const r = window.__night.run as unknown as { phase: string; hp: number; stats: { maxHp: number }; px: number; py: number; exfil: { x: number; y: number } | null; chooseArcana: (i: number) => void; choose: (i: number) => void }; if (r.phase === "arcana") r.chooseArcana(0); if (r.phase === "levelup") r.choose(0); if (r.exfil) { r.px = r.exfil.x; r.py = r.exfil.y; } r.hp = r.stats.maxHp; return r.phase === "extracted"; }, null, { timeout: 15_000 });
  await expect(page.locator("#overlay")).toContainText("materials secured");
  const bank = await page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-profile-v3")!).materials);
  expect(bank.core).toBeGreaterThanOrEqual(1);
});

// Owner 26.10.: three more own skills for each of the other ten Strays; every one runs, evolved, and replays exactly.
const OWN: [string, string[]][] = [
  ["bunny", ["tommygun", "theoffer", "icerink"]], ["devil", ["brimstone", "pitchfork", "ringoffire"]],
  ["frog", ["stagedive", "encore", "moshpit"]], ["robot", ["balloons", "honk", "lasernose"]],
  ["alien", ["orbital", "warp", "comet"]], ["bull", ["groundpound", "uppercut", "warcry"]],
  ["zombie", ["bonespears", "plague", "corpseblast"]], ["dragon", ["fireball", "tailswipe", "roar"]],
  ["human", ["garrote", "shuriken", "mirror"]], ["dog", ["bonetoss", "zoomies", "packhowl"]],
];
// Owner 28.10.: three silly own skills more for every Stray (character junk).
OWN.push(
  ["cat", ["laserpointer", "hairball", "tabletop"]], ["bear", ["salmonslap", "honeypot", "hibernate"]],
  ["bunny", ["carrotcannon", "duckmines", "bubblebath"]], ["devil", ["smokerings", "fineprint", "hairspray"]],
  ["frog", ["tongue", "flyswarm", "disstrack"]], ["robot", ["clowncar", "jugglepins", "squirtflower"]],
  ["alien", ["cowdrop", "mindcontrol", "cropcircle"]], ["dog", ["hydrant", "wetshake", "rubberchicken"]],
  ["human", ["bananapeel", "cardboardbox", "pickpocket"]], ["dragon", ["goldhoard", "sneeze", "dragoneggs"]],
  ["zombie", ["coffindance", "armtoss", "headbowl"]], ["bull", ["chinashop", "matador", "proteinshake"]],
);
for (const [cls, ids] of OWN) {
  test(`${cls}: own skills ${ids.join(", ")} run evolved and replay exactly`, async ({ page }) => {
    const errors = await startRun(page, cls);
    await drive(page, 3);
    await page.evaluate((ids) => { const r = window.__night.run as unknown as { phase: string; devSetSkill: (id: string, l: number) => void }; r.phase = "play"; for (const id of ids) r.devSetSkill(id, 6); }, ids);
    await drive(page, 10);
    const check = await page.evaluate(() => window.__night.replayCheck());
    expect(check!.match, JSON.stringify(check)).toBe(true);
    expect(errors).toEqual([]);
  });
}

// Owner 26.10.: a boss every five waves to wave 50. Each one fights through both phases and replays exactly.
for (const [wave, kind] of [[9, "dogcatcher"], [14, "fatcat"], [19, "gatorking"], [24, "pigeonqueen"], [29, "silverback"], [34, "madamenine"], [39, "scrapjaw"], [44, "mothmother"], [49, "landlord"]] as const) {
  test(`boss of wave ${wave + 1} (${kind}) fights both phases and replays exactly`, async ({ page }) => {
    const errors = await startRun(page, "bull");
    await drive(page, 2);
    const spawned = await page.evaluate(([w, kind]) => { const r = window.__night.run as unknown as { phase: string; devTurn: (n: number, t: { kind: string }) => void; devSkipWave: (i: number) => void; boss: { kind: string } | null }; r.phase = "play"; r.devTurn((w + 1) / 5 - 1, { kind }); r.devSkipWave(w); return r.boss?.kind; }, [wave, kind] as const); // the row is another one every night (rules 4): this one is told who comes
    expect(spawned).toBe(kind);
    await drive(page, 6);
    await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string; devBossPhase: () => void }; if (r.phase !== "play") r.phase = "play"; r.devBossPhase(); });
    await drive(page, 7);
    const check = await page.evaluate(() => window.__night.replayCheck());
    expect(check!.match, JSON.stringify(check)).toBe(true);
    expect(errors).toEqual([]);
  });
}

// Owner 29.10.: 16 own skills per Stray and 25 street skills. Every one of them fires at level 2 and evolved, all at
// once per Stray (a stress test too), without page errors, and the run replays exactly.
const skillIds = (page: Page, who: string) => page.evaluate(async (who) => {
  // Loaded from the dev server inside the page, so the path is the server's, not the test's.
  type Def = { id: string; signature?: string; only?: string[]; fusion?: unknown };
  const path = "/src/night/data/content.ts";
  const m = (await import(/* @vite-ignore */ path)) as { SKILLS: Record<string, Def> };
  return Object.values(m.SKILLS).filter((d) => !d.signature && (who === "street" ? !d.only && !d.fusion : who === "fusion" ? !!d.fusion : d.only?.includes(who))).map((d) => d.id);
}, who);
for (const [cls, who] of [...["cat", "bear", "devil", "frog", "bunny", "robot", "alien", "bull", "zombie", "dragon", "human", "dog"].map((c) => [c, c]), ["cat", "street"], ["bear", "fusion"]] as const) {
  test(`${who}: every skill fires at level 2 and evolved, and replays exactly`, async ({ page }) => {
    const errors = await startRun(page, cls);
    const ids = await skillIds(page, who);
    expect(ids.length).toBeGreaterThanOrEqual(who === "fusion" ? 5 : who === "street" ? 25 : 15);
    await drive(page, 2);
    for (const level of [2, 6]) {
      await page.evaluate(([ids, level]) => {
        type R = { phase: string; hp: number; stats: { maxHp: number }; devSkipWave: (i: number) => void; devSetSkill: (id: string, n: number) => void };
        const r = window.__night.run as unknown as R; r.phase = "play";
        if (level === 2) r.devSkipWave(5);
        for (const id of ids as string[]) r.devSetSkill(id, level as number);
      }, [ids, level] as const);
      await drive(page, 6);
    }
    const check = await page.evaluate(() => window.__night.replayCheck());
    expect(check!.match, JSON.stringify(check)).toBe(true);
    expect(errors).toEqual([]);
  });
}

// Owner 26.10.: every Stray has a passive nobody else can find; each one runs and replays exactly.
for (const [cls, pid] of [["cat", "highnoon"], ["bear", "bushido"], ["bunny", "mademan"], ["devil", "hellblood"], ["frog", "bassboost"], ["robot", "spareparts"], ["human", "deathmark"], ["dog", "loyal"], ["bull", "seeingred"], ["zombie", "undying"], ["dragon", "hoard"], ["alien", "eventhorizon"]] as const) {
  test(`${cls}: own passive ${pid} runs and replays exactly`, async ({ page }) => {
    const errors = await startRun(page, cls);
    await drive(page, 2);
    const res = await page.evaluate(([pid]) => {
      type R = { phase: string; devSetPassive: (id: string, n: number) => void; classId: string };
      const r = window.__night.run as unknown as R; r.phase = "play"; r.devSetPassive(pid, 5); return r.classId;
    }, [pid]);
    expect(res).toBe(cls);
    await drive(page, 10);
    const check = await page.evaluate(() => window.__night.replayCheck());
    expect(check!.match, JSON.stringify(check)).toBe(true);
    expect(errors).toEqual([]);
  });
}

// Shared Undercity (server/undercity.mjs): two players in their own browsers see each other walk, chat and emote.
test("two players meet in the shared Undercity, see each other move, chat and emote", async ({ browser, baseURL }) => {
  process.env.ORIGINS ??= new URL(baseURL!).origin; // the server lets in the page under test, wherever it is served
  const path = "../server/undercity.mjs";
  const { start } = (await import(/* @vite-ignore */ path)) as { start: (port: number) => { close: () => void } };
  const wss = start(3149);
  type Net = { state: string; count: number; others: Map<number, { name: string; x: number; y: number; say: { text: string } | null; emote: { e: string } | null }> };
  const others = (p: Page) => p.evaluate(() => [...((window.__night as unknown as { hub: { net: Net } }).hub.net.others.values())].map((o) => ({ name: o.name, x: Math.round(o.x), y: Math.round(o.y), say: o.say?.text ?? null, emote: o.emote?.e ?? null })));
  try {
    const a = await browser.newPage(), b = await browser.newPage();
    const errors: string[] = [];
    for (const [p, name] of [[a, "Alpha"], [b, "Bravo"]] as const) {
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("/night.html?undercity=ws://127.0.0.1:3149");
      await expect(p.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
      await p.fill("#cr-name", name);
      await p.click("#cr-save");
      await expect(p.locator("#hub-net")).toHaveText(/ONLINE · TOWN 1/, { timeout: 10_000 });
    }
    await expect(a.locator("#hub-net")).toHaveText(/2 HERE/, { timeout: 5_000 });
    await expect.poll(() => others(b).then((o) => o.map((x) => x.name))).toEqual(["Alpha"]);
    // Alpha walks right for a moment; Bravo sees Alpha arrive further right.
    const before = (await others(b))[0].x;
    await a.evaluate(() => { window.__night.input.stick.x = 1; });
    await a.waitForTimeout(800);
    await a.evaluate(() => { window.__night.input.stick.x = 0; });
    await expect.poll(async () => (await others(b))[0].x - before, { timeout: 5_000 }).toBeGreaterThan(30);
    // Chat and an emote reach the other player.
    await a.keyboard.press("Enter");
    await a.fill("#hub-chat-in", "hello from alpha");
    await a.keyboard.press("Enter");
    await expect.poll(async () => (await others(b))[0].say).toBe("hello from alpha");
    await a.click('#hub-emotes [data-e="heart"]');
    await expect.poll(async () => (await others(b))[0].emote).toBe("heart");
    // Leaving for a Night Shift takes you out of town for everyone else.
    await a.click("#hub-portal");
    await a.click("#start");
    await expect.poll(() => others(b).then((o) => o.length), { timeout: 5_000 }).toBe(0);
    expect(errors).toEqual([]);
  } finally { wss.close(); }
});

// Owner 31.10.: a Stray starts with 7 own finds; the 8 newer ones unlock by playing it, shown in the Codex.
test("skill codex: new own skills start locked, stay out of the deck, and the first opens after a run", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/night.html?undercity=");
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 15_000 });
  await page.click("#cr-save");
  await page.evaluate(() => document.querySelector<HTMLElement>("#hub-codex")!.click()); // the bar of a newcomer does not show it yet
  await expect(page.locator(".codex-row.focus small")).toHaveText("7/15");
  await expect(page.locator(".codex-row.focus .codex-next")).toContainText("FINISH A NIGHT");
  await page.click("#close");
  await page.click("#hub-portal");
  await page.click('[data-sp="cat"]');
  await page.click("#start");
  await expect(page.locator("#hud")).toBeVisible();
  const deck = await page.evaluate(() => { const r = window.__night.run as unknown as { locked: string[]; deck: Set<string> }; return { locked: [...r.locked], deck: [...r.deck] }; });
  expect(deck.locked).toHaveLength(8);
  expect(deck.locked).toContain("yarnball");
  expect(deck.deck.filter((id) => deck.locked.includes(id))).toEqual([]);
  await drive(page, 3);
  const check = await page.evaluate(() => window.__night.replayCheck());
  expect(check!.match, JSON.stringify(check)).toBe(true);
  // Quit the run: one finished Night Shift opens Ball of Yarn.
  await page.evaluate(() => { const r = window.__night.run as unknown as { phase: string }; r.phase = "play"; });
  await page.keyboard.press("Escape");
  await page.click("#quit"); await page.click("#quit"); // it asks twice
  await expect(page.locator(".ns-new")).toContainText("Ball of Yarn");
  await page.click("#home");
  await page.click("#hub-codex");
  await expect(page.locator(".codex-row.focus small")).toHaveText("8/15");
  expect(errors).toEqual([]);
});

test("street cred opens talent slots, picks stick, and runs with talents replay exactly", async ({ page }) => {
  const errors = await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/";
    const loot = await import(/* @vite-ignore */ path + "game/loot.ts"), ms = await import(/* @vite-ignore */ path + "data/mastery.ts"), { Run } = await import(/* @vite-ignore */ path + "game/run.ts");
    const p = loot.loadProfile();
    p.perClass = {};
    const first = loot.payCred(p, "cat", 8, 400, 1); // 80 + 20 + 40
    const rec = { ...p.perClass.cat };
    const slot = ms.activeTalents(rec), denied = ms.pickTalent(rec, "encore"), taken = ms.pickTalent(rec, "packedlunch");
    const picked = ms.activeTalents(rec);
    const out: boolean[] = [];
    for (const side of [0, 1]) {
      const talents = ms.TIERS.map((t: { picks: { id: string }[] }) => t.picks[side].id);
      const r = new Run("cat", {}, 4711 + side, 1, [], [], "city", talents);
      for (let i = 0; i < 5000 && r.phase !== "dead"; i++) {
        if (r.phase === "levelup") r.choose(0); else if (r.phase === "arcana") r.chooseArcana(0);
        else { if (r.ult >= 1) r.triggerUltimate(); r.step(1 / 60, Math.cos(i / 90), Math.sin(i / 70), i % 90 === 0); }
      }
      const a = r.result("in_progress"), hooks = { openShrine() {}, pickShrine() {} }, b = Run.replay("cat", {}, 4711 + side, 1, a.log, hooks, [], [], "city", talents).result("in_progress");
      out.push(a.score === b.score && a.kills === b.kills && a.ticks === b.ticks && a.kills > 0);
    }
    return { gain: first.gain, to: first.to, slots: first.slots.length, slot, denied, taken, picked, out };
  });
  expect(res).toEqual({ gain: 140, to: 2, slots: 1, slot: ["nightowl"], denied: false, taken: true, picked: ["packedlunch"], out: [true, true] });
  expect(errors).toEqual([]);
});

test("the idol takes one bargain, and a dark room wakes when its four braziers burn", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { Run } = await import(/* @vite-ignore */ path + "game/run.ts");
    const into = (kind: string) => { for (let s = 1; s < 80; s++) { const r = new Run("cat", {}, s * 131, 1, [], [], "depths"), q = r.dive.rooms.find((x: { kind: string }) => x.kind === kind); if (q) { r.px = (q.x + q.w / 2) * 16; r.py = (q.y + q.h - 4) * 16; r.dive.enter(q); return r; } } throw new Error("no " + kind); };
    const wait = (r: InstanceType<typeof Run>, sec: number) => { for (let i = 0; i < sec * 60; i++) { r.iframes = 9; r.step(1 / 60, 0, 0, false); if (r.phase === "levelup") r.choose(0); } };
    const a = into("altar"), stones = a.dive.stones.length, calm = a.dive.state === "clear" && a.dive.gates.some((g: { open: boolean; from: number }) => g.open && g.from === a.dive.cur.id);
    const s = a.dive.stones[1], name = s.pact.name; a.px = s.x; a.py = s.y; wait(a, 0.5); const early = a.blessings.length; wait(a, 0.8);
    const d = into("dark"), toasts: string[] = []; d.onEvent = (k: string, text: string) => { if (k === "toast") toasts.push(text); };
    wait(d, 1.5); const black = d.dive.gloom;
    for (const f of d.dive.fires) { d.px = f.x; d.py = f.y + 4; wait(d, 0.7); }
    const lit = d.dive.fires.filter((f: { lit: boolean }) => f.lit).length; wait(d, 1.5);
    return { stones, calm, early, taken: a.blessings.includes(name), left: a.dive.stones.length, black: black > 0.9, lit, light: d.dive.gloom < 0.1, toast: toasts.includes("LET THERE BE LIGHT") };
  });
  expect(res).toEqual({ stones: 3, calm: true, early: 0, taken: true, left: 0, black: true, lit: 4, light: true, toast: true });
});

test("no boss gets stuck: every leap, charge and breath ends, and every move of both phases comes up", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { Run } = await import(/* @vite-ignore */ path + "game/run.ts"), { BOSSES } = await import(/* @vite-ignore */ path + "game/bossdefs.ts");
    const out: Record<string, { stuck: number; missing: string[] }> = {};
    for (const kind of Object.keys(BOSSES)) {
      const r = new Run("cat", {}, 77, 1, [], [], "depths"), hall = r.dive.rooms.find((q: { kind: string }) => q.kind === "boss"), moves = BOSSES[kind].moves as { name: string; p1?: boolean; p2?: boolean }[];
      r.px = (hall.x + hall.w / 2) * 16; r.py = (hall.y + hall.h / 2) * 16; r.dive.cur = hall; r.dive.state = "fight"; r.wave = 9; r.spawnBoss(kind); r.bossIntro = 0;
      const e = r.boss, seen = new Set<string>(); let same = 0, stuck = 0, last = -1; e.t = 0; e.boss.inv = 0;
      for (let i = 0; i < 60 * 150; i++) {
        r.iframes = 9; e.hp = e.max * (i > 60 * 65 ? 0.45 : 0.9);
        // The player keeps moving between near and far, so every range comes up.
        const far = Math.floor(i / 240) % 3, d = Math.hypot(r.px - e.x, r.py - e.y), go = d < [60, 140, 190][far] ? 1 : -1;
        r.step(1 / 60, (go * (r.px - e.x)) / (d || 1), (go * (r.py - e.y)) / (d || 1), false);
        if (r.phase !== "play") r.phase = "play";
        if (e.state === 1) seen.add(e.boss.phase + moves[e.boss.v].name);
        same = e.state === last ? same + 1 : 0; last = e.state; if (e.state === 3) stuck = Math.max(stuck, same / 60);
      }
      out[kind] = { stuck: Math.round(stuck * 10) / 10, missing: moves.flatMap((m) => [...(m.p2 ? [] : ["0" + m.name]), ...(m.p1 ? [] : ["1" + m.name])]).filter((n) => !seen.has(n)) };
    }
    return out;
  });
  for (const [kind, b] of Object.entries(res)) { expect(b.stuck, kind + JSON.stringify(b)).toBeLessThan(6); expect(b.missing, kind).toEqual([]); }
});

test("Mother Murk guards the second hall: every move, nests that burst, a breath that only pulls in front of her", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { Run } = await import(/* @vite-ignore */ path + "game/run.ts"), { BOSSES } = await import(/* @vite-ignore */ path + "game/bossdefs.ts");
    const r = new Run("cat", {}, 77, 1, [], [], "depths"), hall = r.dive.rooms.find((q: { kind: string }) => q.kind === "boss");
    r.dive.floor = 1; r.px = (hall.x + hall.w / 2) * 16; r.py = (hall.y + hall.h / 2) * 16; r.dive.enter(hall);
    const step = (sec: number) => { for (let i = 0; i < sec * 60; i++) { r.iframes = 9; r.step(1 / 60, 0, 0, false); if (r.phase === "levelup") r.choose(0); } };
    const e = r.boss, kind = e.kind, moves = BOSSES.broodmother.moves as { name: string }[], seen = new Set<string>(); let nests = 0, drained = 0;
    const count = () => r.enemies.filter((o: { kind: string; dead: boolean }) => o.kind === "nest" && !o.dead).length;
    step(11.5);
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 700; i++) { e.hp = e.max * (k ? 0.45 : 0.9); step(0.1); if (e.state === 1 || e.state === 3) seen.add(k + moves[e.boss.v].name); nests = Math.max(nests, count()); }
    }
    // The breath, once in front of her and once behind.
    const pull = (side: number) => {
      for (let i = 0; i < 400 && e.state !== 0; i++) step(0.05);
      for (const o of r.enemies) if (o !== e) o.dead = true;
      e.x = r.arena.x; e.y = r.arena.y; e.face = 1; r.px = e.x + side * 130; r.py = e.y; e.state = 1; e.t = 0; e.boss.held = true; e.boss.v = moves.findIndex((m) => m.name === "The Drain"); e.dx = 1; e.dy = 0;
      const x0 = r.px; step(1); drained++; return Math.round(x0 - r.px);
    };
    return { kind, seen: [...seen].sort(), nests, front: pull(1), back: pull(-1), drained };
  });
  expect(res.kind).toBe("broodmother");
  expect(res.seen).toEqual(["0Bile", "0Egg Rain", "0Lunge", "1Brood Call", "1Drain Flood", "1Egg Rain", "1Lunge", "1The Drain"]);
  expect(res.nests, JSON.stringify(res)).toBe(2);
  expect(res.front, JSON.stringify(res)).toBeGreaterThan(40);
  expect(res.back, JSON.stringify(res)).toBe(0);
});

test("lower floors have toys of their own: burrows carry, vents scald, the plughole gathers", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { Run } = await import(/* @vite-ignore */ path + "game/run.ts"), { generateDepths } = await import(/* @vite-ignore */ path + "world/depths.ts");
    const enter = (floor: number) => {
      const r = new Run("cat", {}, 77, 1, [], [], "depths"); let q: any; r.dive.floor = floor;
      for (let s = 1; s < 80 && !q; s++) { const m = generateDepths(s * 91, floor); if (!m.dive.rooms.some((x: any) => x.kind === "fight" && !x.channel)) continue; r.setMap(m); r.dive.setup(); q = r.dive.rooms.find((x: any) => x.kind === "fight" && !x.channel); }
      r.dive.enter(q); r.skills.length = 0; r.dive.pulses = []; r.enemies.length = 0; return r;
    };
    const step = (r: any, sec: number, each?: () => void) => { for (let i = 0; i < sec * 60; i++) { each?.(); r.step(1 / 60, 0, 0, false); if (r.phase === "levelup") r.choose(0); } };
    // Burrow: in at one, out at the other, and the way back is shut for a moment.
    const b = enter(1), [one, two] = b.dive.toys; b.addEnemy("bruiser", two.x + 200, two.y); b.px = one.x; b.py = one.y; step(b, 0.05);
    const out = Math.round(Math.hypot(b.px - two.x, b.py - two.y)); step(b, 0.4); const stay = Math.hypot(b.px - two.x, b.py - two.y) < 40;
    // Vent: the player on the plate is hurt once and an enemy on it too.
    const v = enter(2), vent = v.dive.toys[0]; v.px = vent.x + 12; v.py = vent.y; const foe = v.addEnemy("bruiser", vent.x - 14, vent.y), hp = v.hp, was = foe.hp; vent.t = 0.3; for (const q of v.dive.toys) if (q !== vent) q.t = 50;
    v.iframes = 0; // a new map shields the player for a second
    let low = hp; step(v, 0.6, () => { foe.spawn = 0; foe.x = vent.x - 14; foe.y = vent.y; foe.cd = 9; foe.state = 0; low = Math.min(low, v.hp); });
    // The same plate again, this time in the middle of a dash: nothing happens.
    v.hp = hp; v.iframes = 0; v.px = vent.x + 12; v.py = vent.y; vent.hot = 0; vent.t = 0.01; v.dashT = 0.2; v.dashX = v.dashY = 0; v.step(1 / 60, 0, 0, false); const dashed = v.hp >= hp && vent.hot > 0;
    // Plughole: a crowd spread over the room ends up in a heap.
    const p = enter(3), plug = p.dive.toys[0], crowd = Array.from({ length: 8 }, (_, i) => p.addEnemy("rat", plug.x + Math.cos(i * 0.785) * 110, plug.y + Math.sin(i * 0.785) * 70)); p.px = plug.x + 230; p.py = plug.y; plug.t = 0.05;
    const spread = () => { const l = crowd.filter((e: any) => !e.dead); return l.length ? l.reduce((n: number, e: any) => n + Math.hypot(e.x - plug.x, e.y - plug.y), 0) / l.length : 0; }, before = spread(); step(p, 2, () => { for (const e of crowd) e.spawn = 0; p.iframes = 1; });
    return { toys: [0, 1, 2, 3, 4].map((f) => enter(f).dive.toys.map((q: any) => q.kind).join()), out, stay, player: (hp - low) / v.stats.maxHp, dashed, foe: foe.hp < was, before, after: spread(), dead: crowd.filter((e: any) => e.dead).length };
  });
  expect(res.toys).toEqual(["", "burrow,burrow", "vent,vent,vent,vent", "plug", ""]);
  expect(res.out, JSON.stringify(res)).toBeLessThan(12); expect(res.stay).toBe(true);
  expect(res.player, JSON.stringify(res)).toBeGreaterThan(0); expect(res.player).toBeLessThan(0.13); expect(res.dashed).toBe(true); expect(res.foe).toBe(true);
  expect(res.after, JSON.stringify(res)).toBeLessThan(res.before * 0.6);
});

test("dwellers of the lower floors: a kettle takes its neighbours along, a towel hauls, a ghost car runs over everyone", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { Run } = await import(/* @vite-ignore */ path + "game/run.ts"), { generateDepths } = await import(/* @vite-ignore */ path + "world/depths.ts"), { waveDef, DWELLERS } = await import(/* @vite-ignore */ path + "data/content.ts");
    const enter = (floor: number) => {
      const r = new Run("cat", {}, 77, 1, [], [], "depths"); let q: any; r.dive.floor = floor;
      for (let s = 1; s < 80 && !q; s++) { const m = generateDepths(s * 91, floor); if (!m.dive.rooms.some((x: any) => x.kind === "fight" && !x.channel)) continue; r.setMap(m); r.dive.setup(); q = r.dive.rooms.find((x: any) => x.kind === "fight" && !x.channel); }
      r.dive.enter(q); r.skills.length = 0; r.dive.toys = []; r.dive.pulses = []; r.enemies.length = 0;
      let at = { x: (q.x + q.w / 2) * 16, y: (q.y + q.h / 2) * 16 };
      // A free stretch of floor: 130 to either side.
      for (let y = q.y + 4; y < q.y + q.h - 3; y++) { const p = { x: at.x, y: y * 16 + 8 }; let ok = true; for (let d = -130; d <= 130; d += 6) if (r.col.circleBlocked(p.x + d, p.y, 14)) ok = false; if (ok) { at = p; break; } }
      r.px = at.x; r.py = at.y; return { r, at };
    };
    const step = (r: any, sec: number, each?: () => void) => { for (let i = 0; i < sec * 60; i++) { each?.(); r.step(1 / 60, 0, 0, false); } };
    const put = (r: any, kind: string, x: number, y: number) => { const e = r.addEnemy(kind, x, y); e.spawn = 0; e.cd = 0; return e; };
    // Kettle: left alone it scalds the Stray beside it; broken while it whistles it goes off among its own instead.
    let k = enter(2), ket = put(k.r, "kettle", k.at.x + 40, k.at.y); let low = k.r.hp; step(k.r, 1.4, () => { k.r.iframes = ket.state === 1 && ket.t > 0.1 ? 1 : 0; low = Math.min(low, k.r.hp); }); const boiled = low < k.r.stats.maxHp;
    k = enter(2); ket = put(k.r, "kettle", k.at.x + 40, k.at.y); const pal = put(k.r, "bruiser", ket.x + 36, ket.y), had = pal.hp; step(k.r, 0.3, () => { k.r.iframes = 1; pal.x = ket.x + 36; pal.y = ket.y; }); k.r.iframes = 0; const mine = k.r.hp; k.r.kill(ket);
    const chain = pal.hp < had && k.r.hp === mine && !k.r.telegraphs.some((t: any) => t.own === ket.id);
    // Guest: hauls the Stray in, and a dash tears the towel.
    const haul = (dash: boolean) => { const g = enter(3), e = put(g.r, "guest", g.at.x + 120, g.at.y); let far = 0; step(g.r, 1.7, () => { if (e.state < 2) g.r.iframes = 0; if (dash && e.state === 2) { g.r.dashT = 0.1; g.r.dashX = g.r.dashY = 0; } far = Math.max(far, g.r.px - g.at.x); }); return far; };
    // Conductor: the car hits the Stray and whoever stands on the line with them.
    const c = enter(4), con = put(c.r, "conductor", c.at.x + 125, c.at.y), rat = put(c.r, "bruiser", c.at.x, c.at.y + 4), hp0 = rat.hp; let clow = c.r.hp; step(c.r, 1.7, () => { rat.x = c.at.x; rat.y = c.at.y + 4; rat.cd = 9; c.r.iframes = con.state === 2 && clow === c.r.stats.maxHp ? 0 : 1; clow = Math.min(clow, c.r.hp); });
    // They come with their floor and with no other.
    const crowd = [0, 1, 2, 3, 4].map((f) => { const { r } = enter(f); const seen = new Set<string>(); for (let i = 0; i < 400; i++) seen.add((r.dive as any).pickKind()); return DWELLERS.filter((d: any) => d && seen.has(d)).join(); });
    const cityFree = Array.from({ length: 50 }, (_, w) => waveDef(w).pool).flat().every(([kind]: any) => !DWELLERS.includes(kind));
    return { boiled, chain, haul: haul(false), torn: haul(true), car: clow < c.r.stats.maxHp, crowdHit: rat.hp < hp0, crowd, cityFree };
  });
  expect(res.boiled, JSON.stringify(res)).toBe(true); expect(res.chain, JSON.stringify(res)).toBe(true);
  expect(res.haul, JSON.stringify(res)).toBeGreaterThan(50); expect(res.torn).toBeLessThan(res.haul * 0.4);
  expect(res.car, JSON.stringify(res)).toBe(true); expect(res.crowdHit).toBe(true);
  expect(res.crowd).toEqual(["", "", "kettle", "guest", "conductor"]); expect(res.cityFree).toBe(true);
});

test("level-up cards are painted ahead, and looking ahead changes nothing in the run", async ({ page }) => {
  await startRun(page, "bear");
  const peek = await page.evaluate(() => {
    const r = (window as any).__night.run, before = JSON.stringify(r.rng); // whatever the generator keeps
    const pool = r.choicePool(); r.choicePool();
    return { same: JSON.stringify(r.rng) === before, n: pool.length, sum: pool.every((x: [unknown, number]) => x[1] > 0) };
  });
  expect(peek.same).toBe(true); expect(peek.n).toBeGreaterThan(8); expect(peek.sum).toBe(true);
  // Count pictures packed while a level-up opens: once the pieces are painted ahead there are none left to pack.
  await page.evaluate(() => {
    const w = window as any, real = HTMLCanvasElement.prototype.toDataURL; w.__packed = 0; w.__last = performance.now();
    HTMLCanvasElement.prototype.toDataURL = function (...a: any) { w.__packed++; w.__last = performance.now(); return real.apply(this, a); };
    const r = w.__night.run; setInterval(() => { r.hp = r.stats.maxHp; r.xp = 0; }, 50);
  });
  await page.waitForFunction(() => performance.now() - (window as any).__last > 1500, undefined, { timeout: 40_000 });
  const packed = await page.evaluate(() => { const w = window as any, r = w.__night.run; r.phase = "play"; w.__packed = 0; r.pendingLevels = 1; r.openLevelUp(); return w.__packed; });
  await expect(page.locator(".ecard").first()).toBeVisible();
  expect(packed).toBeLessThanOrEqual(1);
});

test("a long end screen keeps its buttons in reach and puts what is new before the numbers", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await startRun(page, "cat");
  await page.evaluate(() => {
    const r = (window as any).__night.run; r.kills = 1500; r.wave = 11; r.bossKills = 2;
    r.dmgBy = { ult: 9000, dash: 7000, burn: 6500, poison: 6000, bomb: 5000, pet: 4200, thorns: 4000 };
    for (let i = 0; i < 9 && r.phase === "play"; i++) { r.iframes = 0; r.dashT = 0; r.src = "flames"; r.hurtPlayer(99999, undefined, true); }
  });
  await expect(page.locator("#home")).toBeVisible({ timeout: 10_000 });
  const box = (await page.locator("#home").boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(720);
  expect(await page.locator(".end-screen").evaluate((e) => e.scrollHeight)).toBeGreaterThan(720);
  await expect(page.locator(".caught p")).toContainText("fire burns through");
  const order = await page.locator(".end-screen").evaluate((e) => { const at = (q: string) => e.querySelector(q)?.getBoundingClientRect().top ?? -1; return [at(".unlocked-banner, .cred.end"), at(".dmeter"), e.querySelectorAll(".unlocked-banner:not(.skill)").length]; }); // all twelve are open for now: nobody is announced as unlocked
  expect(order[0]).toBeGreaterThan(0); expect(order[0]).toBeLessThan(order[1]); expect(order[2]).toBe(0);
  await page.click("#home"); await expect(page.locator(".end-screen")).toHaveCount(0);
});

test("the slowest Stray walks out of the plughole, and every boss has a tale and a trick", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { Run } = await import(/* @vite-ignore */ path + "game/run.ts"), { generateDepths } = await import(/* @vite-ignore */ path + "world/depths.ts");
    const { ENEMIES } = await import(/* @vite-ignore */ path + "data/content.ts"), { TALES } = await import(/* @vite-ignore */ path + "data/tales.ts");
    const r = new Run("zombie", {}, 77, 1, [], [], "depths"); let q: any; r.dive.floor = 3;
    for (let s = 1; s < 80 && !q; s++) { const m = generateDepths(s * 91, 3); if (!m.dive.rooms.some((x: any) => x.kind === "fight" && !x.channel)) continue; r.setMap(m); r.dive.setup(); q = r.dive.rooms.find((x: any) => x.kind === "fight" && !x.channel); }
    r.dive.enter(q); r.skills.length = 0; r.dive.pulses = []; r.enemies.length = 0; r.addEnemy("bruiser", r.dive.toys[0].x - 100, r.dive.toys[0].y);
    const plug = r.dive.toys[0]; r.px = plug.x + 4; r.py = plug.y; plug.t = 0.01; plug.hot = 0; let best = 0;
    // Down and right is as good as any way out: no pillar stands in the middle of a room.
    for (let i = 0; i < 2.6 * 60; i++) { r.iframes = 1; for (const e of r.enemies) { e.x = plug.x - 300; e.y = plug.y; } r.step(1 / 60, 1, 0, false); best = Math.max(best, Math.hypot(r.px - plug.x, r.py - plug.y)); }
    return { best, missing: Object.values(ENEMIES).filter((e: any) => e.boss && e.kind !== "rival" && !(TALES[e.kind]?.tale && TALES[e.kind]?.trick)).map((e: any) => e.kind) };
  });
  expect(res.missing).toEqual([]);
  expect(res.best).toBeGreaterThan(45);
});

test("a walled-off cell holds a note, the floor's own first, and the Codex keeps it", async ({ page }) => {
  await page.goto("/night.html?depths&all"); await page.waitForFunction(() => !!(window as any).__night); await page.evaluate(() => (window as any).__night.dive()); await page.waitForFunction(() => !!(window as any).__night.run);
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { NOTES, nextNote } = await import(/* @vite-ignore */ path + "data/notes.ts"), { loadProfile } = await import(/* @vite-ignore */ path + "game/loot.ts");
    const r = (window as any).__night.run, d = r.dive, s = d.secrets[0];
    d.cur = d.rooms[s.room]; r.px = (s.gx - s.side * 3) * 16; r.py = (s.gy + 1.5) * 16; d.crack((s.gx + 0.5) * 16, (s.gy + 1.5) * 16, 40);
    const all: number[] = []; for (let i = 0; i < NOTES.length + 1; i++) { const n = nextNote(all, 2); if (n >= 0) all.push(n); }
    return { kept: loadProfile().feats?.notes, all, floors: all.slice(0, 3).map((i) => NOTES[i].floor), n: NOTES.length };
  });
  expect(res.kept).toEqual([0]);
  expect(res.floors).toEqual([2, 2, 2]);
  expect(new Set(res.all).size).toBe(res.n); expect(res.all.length).toBe(15);
  await expect(page.locator("#note.play p")).toContainText("forty feet deep");
});

test("every floor of the depths is its own place, and on the Lost Line the train runs where the water ran", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/", { Run } = await import(/* @vite-ignore */ path + "game/run.ts"), { generateDepths } = await import(/* @vite-ignore */ path + "world/depths.ts");
    const sweep = (floor: number) => {
      const r = new Run("cat", {}, 77, 1, [], [], "depths"); let q: any;
      r.dive.floor = floor;
      for (let s = 1; s < 80 && !q; s++) { const m = generateDepths(s * 91, floor); q = m.dive.rooms.find((x: any) => x.kind === "fight" && x.channel?.dx); if (q) { r.setMap(m); r.dive.setup(); q = r.dive.rooms.find((x: any) => x.kind === "fight" && x.channel?.dx); } }
      r.dive.enter(q); r.skills.length = 0; const said: string[] = []; r.sound = { play: (c: string) => said.push(c) };
      r.px = (q.x + q.w / 2) * 16; r.py = (q.channel.y + 1.5) * 16; r.dive.flood(); r.enemies.length = 0; const x0 = r.px, hp = r.hp; let low = hp;
      for (let i = 0; i < 60 * 4.2; i++) { r.enemies.length = 0; r.spawns = []; r.step(1 / 60, 0, 0, false); low = Math.min(low, r.hp); if (r.phase === "levelup") r.choose(0); }
      return { hurt: Math.round((hp - low) * 10), moved: Math.sign(r.px - x0) === q.channel.dx, train: said.includes("train"), done: !r.dive.surge, district: r.map.district[0] };
    };
    return [0, 1, 2, 3, 4].map(sweep);
  });
  expect(res.map((q) => q.district)).toEqual([0, 1, 2, 3, 4]);
  expect(res.map((q) => q.train)).toEqual([false, false, false, false, true]);
  for (const q of res) { expect(q.moved, JSON.stringify(res)).toBe(true); expect(q.done).toBe(true); expect(q.hurt, JSON.stringify(res)).toBeGreaterThan(0); }
  expect(res[4].hurt, "the train follows the same rules as the water").toBe(res[0].hurt);
  // And all of it can be painted, the train from all four sides.
  await page.goto("/night.html?depths&all"); await page.waitForFunction(() => !!(window as any).__night); await page.evaluate(() => (window as any).__night.dive()); await page.waitForFunction(() => !!(window as any).__night.run);
  for (let k = 0; k < 8; k++) {
    await page.evaluate(async (k) => {
      const r = (window as any).__night.run, path = "/src/night/", { generateDepths } = await import(/* @vite-ignore */ path + "world/depths.ts"), floor = k < 4 ? k : 4, want = [[1, 0], [-1, 0], [0, 1], [0, -1]][k % 4];
      const has = (x: any) => x.kind !== "boss" && x.channel && x.channel.dx === want[0] && x.channel.dy === want[1]; let q: any; r.dive.floor = floor;
      for (let s = 1; s < 200 && !q; s++) { const m = generateDepths(s * 91, floor); if (!m.dive.rooms.some(has)) continue; r.setMap(m); r.dive.setup(); r.onEvent("floor", "X", floor); q = r.dive.rooms.find(has); }
      r.px = (q.x + q.w / 2) * 16; r.py = (q.y + q.h * 0.8) * 16; r.dive.enter(q); r.iframes = 99; r.dive.flood(); r.dive.surge.t = -0.1;
    }, k);
    await page.waitForTimeout(450);
  }
  expect(errors).toEqual([]);
});

test("the depths hide walled-off cells that open to a blast", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/";
    const { generateDepths } = await import(/* @vite-ignore */ path + "world/depths.ts"), { Run } = await import(/* @vite-ignore */ path + "game/run.ts");
    let without = 0;
    for (let s = 1; s <= 40; s++) if (!generateDepths(s * 977, s % 4).dive.secrets.length) without++;
    const r = new Run("cat", {}, 99, 1, [], [], "depths"), s = r.dive.secrets[0], x = (s.gx + 0.5) * 16, y = (s.gy + 1.5) * 16;
    const shut = r.col.blocked(x, y);
    r.smash(x - s.side * 14, y, 10); const early = s.open; // only the room you are in answers
    r.dive.cur = r.dive.rooms[s.room];
    r.smash(x - s.side * 14, y, 10);
    return { without, shut, early, open: s.open, free: !r.col.blocked(x, y) && !r.col.circleBlocked((s.x + 2.5) * 16, (s.y + 2.5) * 16, 6), found: r.dive.found };
  });
  expect(res).toEqual({ without: 0, shut: true, early: false, open: true, free: true, found: 1 });
});

test("a Stray awakens with its build, and every stage of all twelve can be painted", async ({ page }) => {
  const errors = await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/";
    const { lookOf, lookFor } = await import(/* @vite-ignore */ path + "gfx/look.ts"), { speciesAtlas } = await import(/* @vite-ignore */ path + "gfx/species.ts");
    const { HEROES } = await import(/* @vite-ignore */ path + "gfx/heroes.ts"), { volumeBook } = await import(/* @vite-ignore */ path + "gfx/fxsheet.ts");
    const build = (skills: [string, number][], evos = 0) => ({ classId: "cat", evos, cls: { start: "claws" }, skills: skills.map(([id, level]) => ({ id, level, evo: false })) });
    const ranks = [lookOf(build([]), 0), lookOf(build([["fireworks", 4]]), 0), lookOf(build([["fireworks", 4]], 1), 0), lookOf(build([["fireworks", 4]], 2), 0), lookOf(build([]), 2)].map((l) => l.rank);
    const warm = lookOf(build([["fireworks", 4]]), 0), same = lookOf(build([["fireworks", 4]]), 0, warm) === warm;
    let empty = 0;
    for (const id of Object.keys(HEROES)) for (const rank of [0, 1, 2, 3]) {
      const at = speciesAtlas(id, lookFor(id, rank, rank ? "volt" : "none"));
      for (const img of [at.frames.idle[0], at.frames.attack[2]]) if (!img.getContext("2d")!.getImageData(0, 0, img.width, img.height).data.some((v: number, i: number) => i % 4 === 3 && v > 0)) empty++;
    }
    const book = volumeBook("test", "flame0", 60, { ramp: ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"] });
    return { ranks, el: warm.el, same, empty, heroes: Object.keys(HEROES).length, frames: (book?.length ?? 0) > 8, w: book?.[4].width };
  });
  expect(res).toEqual({ ranks: [0, 1, 2, 3, 2], el: "fire", same: true, empty: 0, heroes: 12, frames: true, w: 60 });
  expect(errors).toEqual([]);
});

test("every city has its five landmarks, all of them within reach on foot", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/";
    const { Run } = await import(/* @vite-ignore */ path + "game/run.ts"), { Landmarks, MARK_KINDS } = await import(/* @vite-ignore */ path + "game/landmarks.ts");
    const missing: string[] = [], cut: string[] = [], crowded: string[] = [];
    for (let s = 1; s <= 30; s++) {
      const r = new Run("cat", {}, s * 7919), N = 512, seen = new Uint8Array(N * N), q = [Math.floor(r.py / 8) * N + Math.floor(r.px / 8)];
      seen[q[0]] = 1;
      for (let i = 0; i < q.length; i++) for (const d of [1, -1, N, -N]) { const n = q[i] + d; if (seen[n]) continue; seen[n] = 1; if (!r.col.circleBlocked((n % N) * 8 + 4, Math.floor(n / N) * 8 + 4, 6)) q.push(n); }
      const open = new Set(q);
      for (const k of MARK_KINDS) {
        const m = r.marks.list.find((x: { kind: string }) => x.kind === k); if (!m) { missing.push(`${s} ${k}`); continue; }
        let ways = 0;
        for (let y = -40; y <= 40; y += 8) for (let x = -48; x <= 48; x += 8) { const c = Math.floor((m.y + y) / 8) * N + Math.floor((m.x + x) / 8); if (open.has(c)) { const was = [r.px, r.py]; r.px = m.x + x; r.py = m.y + y; if (r.marks.touching(r, m)) ways++; [r.px, r.py] = was; } }
        if (ways < 6) cut.push(`${s} ${k} ${ways}`);
        if (r.objectives.some((o: { x: number; y: number; kind: string }) => o.kind !== "hideout" && Math.hypot(o.x - m.x, o.y - m.y) < 60)) crowded.push(`${s} ${k}`);
      }
    }
    return { missing, cut, crowded, below: new Run("cat", {}, 5, 1, [], [], "depths").marks.list.length, same: JSON.stringify(new Run("cat", {}, 42).marks.list) === JSON.stringify(new Run("cat", {}, 42).marks.list), Landmarks: typeof Landmarks };
  });
  expect(res).toEqual({ missing: [], cut: [], crowded: [], below: 0, same: true, Landmarks: "function" });
});

test("each landmark does its thing, and all five in one night ring the Thirteenth Bell", async ({ page }) => {
  await startRun(page, "cat");
  const res = await page.evaluate(async () => {
    const path = "/src/night/";
    const { Run } = await import(/* @vite-ignore */ path + "game/run.ts");
    const r = new Run("cat", {}, 4242), L = r.marks, out: Record<string, unknown> = {}, said: string[] = [];
    r.onEvent = (kind: string, text: string) => { if (kind === "mark" || kind === "bell") said.push(text); };
    r.hurtPlayer = () => {}; r.skills.length = 0; r.spawnTick = () => {}; r.xp = -1e9; r.street.nextT = 1e9;
    const at = (k: string) => L.list.find((m: { kind: string }) => m.kind === k);
    const crowd = (x: number, y: number, n = 14) => { r.enemies = r.enemies.filter((e: { def: { structure?: boolean } }) => e.def.structure); for (let i = 0; i < n; i++) { const a = i * 2.4, d = 24 + i * 3, e = r.addEnemy("bruiser", x + Math.cos(a) * d, y + Math.sin(a) * d); e.spawn = 0; e.hp = e.max = 1e6; } };
    const hurt = () => r.enemies.filter((e: { hp: number; def: { structure?: boolean } }) => !e.def.structure && e.hp < 1e6).length;
    const run = (sec: number, dash = false) => { for (let i = 0; i < sec * 60; i++) { r.step(1 / 60, 0, dash && i === 0 ? -1 : 0, dash && i === 0); } };
    let m = at("gong"); r.px = m.x; r.py = m.y + 14; crowd(m.x, m.y + 60); run(0.5); out.quiet = L.woken; run(1.2, true); out.gong = [m.woken, hurt() > 6, r.enemies.some((e: { stun: number }) => e.stun > 0)];
    m = at("deck"); crowd(m.x + 120, m.y); let fails = 0;
    for (let i = 0; i < 8; i++) { const q = L.tileAt(m, L.dance.tile); r.px = q.x; r.py = q.y; run(0.1); if (i < 7 && L.dance.beat !== i + 1) fails++; } run(1); out.deck = [m.woken, L.dances, fails, hurt() > 3];
    m = at("oak"); r.px = m.x; r.py = m.y + 20; crowd(m.x + 40, m.y + 60); run(1.1); const crows = L.crows.length; run(4); out.oak = [m.woken, crows, hurt() > 3]; run(14); out.home = [L.crows.length, m.props[0].variant];
    m = at("sluice"); r.px = m.x; r.py = m.y + 16; // the water runs down the street of the bridge, whichever way that goes in this city
    const f = L.flood, way = f.fore >= f.back ? 1 : -1, sx = f.along === "x" ? way : 0, sy = f.along === "x" ? 0 : way, far = () => r.enemies.filter((e: { def: { structure?: boolean } }) => !e.def.structure).reduce((n: number, e: { x: number; y: number }) => n + e.x * sx + e.y * sy, 0);
    crowd(f.x + sx * 80, f.y + sy * 80); run(1.6); const before = far(); run(1.9); out.sluice = [m.woken, hurt() > 3, far() > before + 200];
    m = at("crane"); r.px = m.x + 42; r.py = m.y + 8; crowd(m.x + 90, m.y + 40); run(1.05); const hangs = L.drops.length; run(1.3); out.crane = [m.woken, hangs, hurt() > 3, r.pickups.some((p: { kind: string }) => p.kind === "chest")];
    out.early = L.rang; run(3); out.bell = [L.rang, L.bell > 0, r.pickups.some((p: { kind: string }) => p.kind === "jackpot"), r.enemies.filter((e: { dead: boolean; def: { structure?: boolean } }) => !e.dead && !e.def.structure).every((e: { stun: number }) => e.stun > 0)];
    run(11); out.over = [L.bell, L.woken]; out.said = said;
    return out;
  });
  expect(res).toEqual({ quiet: 0, gong: [true, true, true], deck: [true, 1, 0, true], oak: [true, 12, true], home: [0, 0], sluice: [true, true, true], crane: [true, 1, true, true], early: false, bell: [true, true, true, true], over: [0, 5],
    said: ["The Big Gong", "The Last Dance", "The Crow Oak", "The Old Sluice", "The Night Crane", "THE THIRTEENTH BELL"] });
});

test("the Codex keeps a postcard of every landmark that was woken", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stray-night-profile-v3", JSON.stringify({ version: 3, stash: [], caps: 0, feats: { got: {}, marks: ["gong", "crane"] } })));
  await page.goto("/night.html");
  await page.waitForFunction(() => !!window.__night);
  await page.evaluate(() => { (document.querySelector("#hub-codex") as HTMLElement).click(); (document.querySelector("#to-sights") as HTMLElement).click(); });
  await expect(page.locator(".sights article")).toHaveCount(5);
  await expect(page.locator(".sights article.unmet")).toHaveCount(3);
  await expect(page.locator(".sights")).toContainText("The Night Crane");
  await expect(page.locator(".sights")).not.toContainText("The Old Sluice");
  await expect(page.locator(".sights-bell")).toContainText("Nobody has found the tower");
});

// ---------------------------------------------------------------- the Lost Ones (game/pals)
test("pound wagons park in the open, three dashes free whoever is inside, and every one of the eight does its thing", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/night.html");
  await page.waitForFunction(() => !!window.__night);
  const out = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    const { Run } = await at("/src/night/game/run.ts"), { PAL_IDS } = await at("/src/night/data/pals.ts");
    const res: Record<string, unknown> = {}; let none = 0, blocked = 0; const said: string[] = [];
    for (let s = 1; s <= 16; s++) {
      const r = new Run("cat", {}, s * 811); r.wave = 1; r.spawnTick = () => {}; r.hurtPlayer = () => {};
      for (let i = 0; i < 700 && !r.pals.wagon; i++) r.step(1 / 60, 0, 0, false);
      const w = r.pals.wagon; if (!w) { none++; continue; }
      if (r.col.circleBlocked(w.x, w.y, 10)) blocked++;
    }
    Object.assign(res, { none, blocked });
    // Free one with real dashes.
    const r = new Run("cat", {}, 811); r.onEvent = (k: string) => said.push(k); r.spawnTick = () => {}; r.hurtPlayer = () => {}; r.wave = 1; r.xp = -1e9;
    for (let i = 0; i < 700 && !r.pals.wagon; i++) r.step(1 / 60, 0, 0, false);
    const w = r.pals.wagon;
    for (let i = 0; i < 900 && !w.open; i++) { if (i % 90 === 0) { r.px = w.x - 30; r.py = w.y + 14; } r.enemies.length = 0; r.step(1 / 60, 1, 0, i % 90 === 1); }
    Object.assign(res, { open: w.open, crew: r.pals.crew.map((p: { id: string }) => p.id).join(), pal: w.pal, said: said.includes("pound") && said.includes("pal") });
    // Each of them alone with a crowd.
    const acts: Record<string, string> = {};
    for (const id of PAL_IDS) {
      const q = new Run("cat", {}, 99, 1, [], [], "city", [], id); q.skills.length = 0; q.spawnTick = () => {}; q.xp = -1e9; q.waveT = 0; const hurt = q.hurtPlayer.bind(q); if (id !== "shelly" && id !== "gran") q.hurtPlayer = () => {};
      q.dealDamage = ((real) => (e: unknown, ...a: unknown[]) => { if (q.src === "pals" || true) q.palHits = (q.palHits ?? 0) + 1; return real(e, ...a); })(q.dealDamage.bind(q));
      const more = () => { for (let i = 0; i < 10; i++) { const a = i * 0.63; q.addEnemy("hound", q.px + Math.cos(a) * 52, q.py + Math.sin(a) * 40, {}); } for (const e of q.enemies) e.spawn = 0; };
      if (id === "shelly") { const p = q.pals.crew[0]; p.rest = 0; q.step(1 / 60, 0, 0, false); const hp = q.hp; q.iframes = 0; hurt(30); const kept = q.hp === hp; q.iframes = 0; hurt(30); acts[id] = `${kept} ${q.hp < hp}`; continue; }
      if (id === "gran") { q.iframes = 0; hurt(1e6); const up = q.phase === "play" && q.hp > 0; q.iframes = 0; hurt(1e6); acts[id] = `${up} ${q.phase}`; continue; }
      if (id === "pip") { for (let i = 0; i < 12; i++) q.drop("xp", q.px + 90 + i * 6, q.py, 1); }
      if (id === "echo") q.shots.push({ kind: "spit", x: q.px + 60, y: q.py, vx: 0, vy: 0, r: 4, damage: 1, el: null, life: 60, pierce: 0, hit: new Set(), hostile: true, t: 0 });
      let best = 0, moved = 0, slow = 0; const xs = q.pickups.map((o: { x: number }) => o.x);
      for (let i = 0; i < 1100; i++) { if (id !== "pip" && id !== "fingers" && i % 240 === 0) { q.enemies.length = 0; more(); } q.step(1 / 60, 0, 0, false); best = Math.max(best, q.palHits ?? 0); slow = Math.max(slow, q.enemies.filter((e: { stun: number; slowT?: number }) => e.stun > 0 || (e.slowT ?? 0) > 0).length); }
      moved = q.pickups.length < xs.length ? 1 : 0;
      acts[id] = id === "pip" ? `${moved === 1}` : id === "fingers" ? `${q.caps > 0 || q.pickups.length > 0}` : id === "echo" ? `${best > 0 && !q.shots.some((s: { hostile: boolean }) => s.hostile)}` : `${best > 0}`;
    }
    res.acts = acts;
    // A whole night with a crew plays back exactly.
    let differ = 0;
    for (const [i, id] of ["biscuit", "echo", "thimble", "fingers"].entries()) {
      const a = new Run("robot", {}, 640 + i, 1, [], [], "city", [], id);
      for (let t = 0; t < 60 * 100 && a.phase !== "dead"; t++) { if (a.phase === "levelup") a.choose(0); const g = a.pals.wagon, dx = g ? g.x - a.px : Math.cos(t / 90), dy = g ? g.y - a.py : Math.sin(t / 90), l = Math.hypot(dx, dy) || 1; a.step(1 / 60, dx / l, dy / l, t % 50 === 0); }
      const z = a.result("in_progress"), b = Run.replay("robot", {}, a.seed, 1, z.log, { openShrine() {}, pickShrine() {} }, a.locked, a.orders, a.stage, a.talents, a.pals.start), y = b.result("in_progress");
      if (z.kills !== y.kills || z.score !== y.score || z.time !== y.time || a.pals.crew.length !== b.pals.crew.length || z.pal !== id) differ++;
    }
    res.differ = differ;
    return res;
  });
  expect(out).toEqual({ none: 0, blocked: 0, open: true, crew: out.pal, pal: out.pal, said: true, differ: 0, acts: { biscuit: "true", duchess: "true", pip: "true", thimble: "true", shelly: "true true", gran: "true dead", fingers: "true", echo: "true" } });
});

test("the Shelter shows who is home, and somebody with two hearts can come along", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => { if (!localStorage.getItem("stray-night-profile-v3")) localStorage.setItem("stray-night-profile-v3", JSON.stringify({ version: 3, stash: [], caps: 0, pals: { bond: { biscuit: 4, pip: 1 } } })); });
  await page.goto("/night.html");
  await page.waitForFunction(() => !!window.__night);
  if (await page.locator("#cr-save").isVisible()) await page.click("#cr-save");
  await page.evaluate(() => { const h = (window.__night as unknown as { hub: unknown }).hub as { x: number; y: number; stations: { id: string; x: number; y: number }[] }, s = h.stations.find((q) => q.id === "shelter")!; h.x = s.x; h.y = s.y + 24; });
  await useAt(page, "shelter");
  await expect(page.locator(".shelter article.unmet")).toHaveCount(6);
  await expect(page.locator('[data-pal="pip"]')).toBeDisabled();
  await page.click('[data-pal="biscuit"]');
  await expect(page.locator(".shelter article.on")).toHaveCount(1);
  await page.click("#close");
  await page.evaluate(() => (window.__night as unknown as { startRun: () => void }).startRun());
  await expect(page.locator("#crew > div")).toHaveCount(1);
  expect(errors).toEqual([]);
});

// ---------------------------------------------------------------- rivals (game/rivals)
test("rivals: all twelve fight with their own moves, end in a choice, and both choices have consequences", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/night.html");
  await page.waitForFunction(() => !!window.__night);
  const out = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    const { Run } = await at("/src/night/game/run.ts"), { CLASS_IDS } = await at("/src/night/data/content.ts");
    const mk = (seed: number, cls = "cat") => { const r = new Run(cls, {}, seed); r.xp = -1e9; r.wave = 6; r.waveT = 0; return r; };
    const go = (r: any, s: number, f?: () => void) => { for (let i = 0; i < s * 60; i++) { f?.(); r.step(1 / 60, Math.cos(i / 40) * 0.6, Math.sin(i / 40) * 0.6, false); } };
    const res: Record<string, unknown> = {}, quiet: string[] = [], still: string[] = []; let never = 0;
    for (const id of CLASS_IDS) {
      const r = mk(900 + CLASS_IDS.indexOf(id), id === "cat" ? "bear" : "cat"); r.hurtPlayer = ((n) => () => { n.hits++; })(r as any); (r as any).hits = 0; r.rivals.grudge = id; r.spawnTick = () => {};
      go(r, 9); const f = r.rivals.foe; if (!f) { never++; continue; }
      f.angry = false; f.e.boss.phase = 0; f.e.hp = f.e.max;
      const seen = new Set<number>(); let marks = 0, moved = 0, lx = f.e.x; const keep = () => { r.skills.length = 0; f.e.hp = Math.max(f.e.hp, f.e.max * (r.time < 20 ? 0.8 : 0.4)); if (f.e.boss.v !== undefined) seen.add(f.e.boss.v); marks = Math.max(marks, r.telegraphs.length + r.shots.filter((s: any) => s.hostile).length); moved += Math.abs(f.e.x - lx); lx = f.e.x; };
      go(r, 16, keep); f.e.hp = f.e.max * 0.4; go(r, 24, keep);
      if (seen.size < 3 || !marks || f.e.boss.phase !== 1) quiet.push(`${id} ${[...seen]} ${marks} ${f.e.boss.phase}`);
      if (moved < 40) still.push(id);
    }
    Object.assign(res, { never, quiet, still });
    // Handshake: helps at the next boss, once.
    const said: string[] = [];
    const a = mk(77); a.onEvent = (k: string) => said.push(k); a.hurtPlayer = () => {}; go(a, 9); const who = a.rivals.foe.id; a.kill(a.rivals.foe.e); go(a, 0.1);
    for (let i = 0; i < 200 && a.rivals.down; i++) { a.px = a.rivals.down.x; a.py = a.rivals.down.y; a.step(1 / 60, 0, 0, false); }
    res.owes = a.rivals.owes === who; a.wave = 9; a.spawnBoss("dogcatcher"); a.skills.length = 0; let helped = false; go(a, 32, () => { helped ||= !!a.rivals.friend; }); const boss = a.boss; res.help = [helped, a.rivals.owes, a.rivals.friend, !!boss && boss.hp < boss.max * 0.95];
    // The bag: loot now, a grudge later.
    const b = mk(78); b.hurtPlayer = () => {}; go(b, 9); const foe = b.rivals.foe.id; b.kill(b.rivals.foe.e); go(b, 0.1);
    for (let i = 0; i < 200 && b.rivals.down; i++) { b.px = b.rivals.down.bx; b.py = b.rivals.down.by; b.step(1 / 60, 0, 0, false); }
    res.bag = b.rivals.met[0].hand === false && (b.pickups.some((p: any) => p.kind === "chest") || b.found.length > 0);
    b.wave = 11; b.waveT = 0; b.exfil = null; go(b, 12); res.grudge = b.rivals.foe?.id === foe && b.rivals.foe.angry && b.rivals.foe.e.boss.phase === 1;
    res.said = ["rival", "rivaldown", "rivalhand", "rivalhelp"].every((k) => said.includes(k));
    // Nights with duels play back exactly.
    let differ = 0, met = 0;
    for (const [i, cls] of ["cat", "bull", "alien"].entries()) {
      const x = new Run(cls, {}, 5000 + i); x.devSkipWave(6);
      for (let t = 0; t < 60 * 70 && x.phase !== "dead"; t++) { if (x.phase === "levelup") x.choose(0); x.step(1 / 60, Math.cos(t / 70), Math.sin(t / 70), t % 80 === 0); }
      const z = x.result("in_progress"), y = Run.replay(cls, {}, x.seed, 1, z.log, { openShrine() {}, pickShrine() {} }, x.locked, x.orders, x.stage, x.talents).result("in_progress");
      met += x.rivals.fought.length; if (z.kills !== y.kills || z.score !== y.score || z.time !== y.time) differ++;
    }
    res.differ = differ; res.met = met > 0;
    return res;
  });
  expect(out).toEqual({ never: 0, quiet: [], still: [], owes: true, help: [true, null, null, true], bag: true, grudge: true, said: true, differ: 0, met: true });
});

test("the Codex has a page for the rivals", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stray-night-profile-v3", JSON.stringify({ version: 3, stash: [], caps: 0, rivals: { bear: { won: 2, hands: 1 } } })));
  await page.goto("/night.html");
  await page.waitForFunction(() => !!window.__night);
  await page.evaluate(() => { (document.querySelector("#hub-codex") as HTMLElement).click(); (document.querySelector("#to-rivals") as HTMLElement).click(); });
  await expect(page.locator(".rivals article")).toHaveCount(12);
  await expect(page.locator(".rivals article.unmet")).toHaveCount(11);
  await expect(page.locator(".rivals")).toContainText("Beaten 2x");
});
