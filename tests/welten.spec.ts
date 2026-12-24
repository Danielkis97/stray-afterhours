import { test, expect, type Page } from "@playwright/test";

// Three worlds, one game: the strokes of the bell, the keepsakes that cross between the worlds, works and Tollwork.
const N = "(window.__night)", KEY = "stray-night-profile-v3";
test.setTimeout(180_000);
async function open(page: Page, query = "") {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto(`/night.html${query}`, { timeout: 90_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 90_000 });
  return errors;
}
/** Everything a rules test needs, in the page: runs of all three worlds with things packed and gear worn. */
const kit = `
  const P = "/src/night/", { Run } = await import(P + "game/run.ts"), B = await import(P + "data/bell.ts"), K = await import(P + "data/works.ts"), WS = await import(P + "game/workshop.ts"), L = await import(P + "game/loot.ts"), { Rng } = await import(P + "core/rng.ts"), I = await import(P + "data/items.ts");
  const bits = (...ids) => ids.reduce((n, id) => n | (id === "wound" ? B.WOUND : 1 << B.KEEP[id].bit), 0);
  const piece = (slot, works, seed = 4) => WS.tollItem(new Rng(seed), 3, slot, works);
  const make = (stage = "city", pack = 0, gear = {}, seed = 5, cls = "cat") => { const r = new Run(cls, gear, seed, 1, [], [], stage); r.pack(pack); r.said = []; r.onEvent = (k, t) => r.said.push(k + ":" + t); return r; };
  const cards = (r) => { while (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); };
  const steps = (r, s, mx = 0, my = 0, dash = 0, god = true) => { for (let i = 0; i < s * 60; i++) { cards(r); if (god) r.hp = r.stats.maxHp; r.step(1 / 60, mx, my, !!dash && i % dash === 0); } };
  const wander = (r, s) => { for (let i = 0; i < s * 60; i++) { cards(r); const a = Math.floor(i / 50) * 2.4; r.step(1 / 60, Math.cos(a), Math.sin(a), i % 90 === 0); } };
  const key = (r) => [r.stage, r.tick, r.time.toFixed(4), r.score, r.kills, r.px, r.py, r.hp, r.xp, r.level, r.caps, r.pickups.length, r.enemies.length, r.rng.next(), JSON.stringify(r.mats), r.found.length].join();
  const again = (r, gear = {}, seed = 5, cls = "cat") => { r.phase = "paused"; return Run.replay(cls, gear, seed, 1, r.log, { openShrine() {}, pickShrine() {} }, [], [], r.stage); };
  const parse = (text) => { localStorage.setItem("stray-night-profile-v3", text); return L.loadProfile(); }, empty = () => parse(JSON.stringify({ version: 3, stash: [], caps: 0 }));
`;
const rules = <T>(page: Page, body: string) => page.evaluate(`(async () => { ${kit} ${body} })()`) as Promise<T>;

test("a run with nothing packed is the run it always was, and whatever is packed or worn comes back in the replay", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const plain = make(); wander(plain, 14); const bare = new Run("cat", {}, 5, 1, [], [], "city"); bare.onEvent = () => {}; wander(bare, 14);
    const res = { none: plain.cross === null && bare.cross === null && plain.log.events.every((e) => e[1] !== 20), same: key(plain) === key(bare) };
    const worn = { hat: piece("hat", "clock"), jacket: piece("jacket", "tide"), kicks: piece("kicks", "neon") };
    for (const [name, stage, pack, gear] of [["city", "city", bits("cellkey", "tooth", "watch", "seconds", "wound"), {}], ["depths", "depths", bits("token", "ball", "clapper", "wound"), {}], ["tower", "tower", bits("crowkey", "hook", "tide", "wound"), {}], ["works", "city", 0, worn], ["both", "depths", bits("clapper"), worn]]) {
      const r = make(stage, pack, gear); wander(r, 22); const q = again(r, gear); res[name] = key(q) === key(r) ? "same" : key(r) + " / " + key(q); res[name + "Log"] = r.log.events.filter((e) => e[1] === 20).length;
    }
    return res;`);
  expect(out, JSON.stringify(out)).toMatchObject({ none: true, same: true, city: "same", cityLog: 1, depths: "same", tower: "same", works: "same", worksLog: 0, both: "same" });
  expect(errors).toEqual([]);
});

test("ten keepsakes, each opens its thing in the other world", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const res = {}, at = (r, x, y) => { r.px = x; r.py = y; r.camT = 0; }, stand = (r, q, s = 2) => { at(r, q.x, q.y + 3); steps(r, s); };
    { const r = make("city", bits("cellkey", "tooth", "watch", "seconds")); steps(r, 0.1); const k = r.cross, by = (n) => k.things.filter((q) => q.kind === n);
      res.stand = [by("strongbox").length, by("clock").length, by("stone").length]; res.free = k.things.every((q) => !r.col.circleBlocked(q.x, q.y, 6));
      const n = r.pickups.length; stand(r, by("strongbox")[0], 1.4); res.box = r.said.includes("crossing:cellkey") && r.pickups.length > n - 1;
      const c = by("clock")[0]; c.need = 4; at(r, c.x, c.y); steps(r, 3.5); const free = r.enemies.filter((e) => !e.dead && !e.def.boss).every((e) => e.stun < 3); for (let i = 0; i < 90 && c.t < 0; i++) steps(r, 1 / 60); const foes = r.enemies.filter((e) => !e.dead && !e.def.boss && Math.hypot(e.x - r.px, e.y - r.py) < 440), held = foes.filter((e) => e.stun > 12); res.clock = r.said.includes("crossing:watch") && free && foes.length > 0 && held.length === foes.length; res.foes = [r.said.includes("crossing:watch"), free, foes.length, held.length, Math.max(...foes.map((e) => e.stun))];
      const s = by("stone"), had = r.blessings.length; stand(r, s[0], 1.5); res.stone = r.blessings.length === had + 1 && s[1].gone && s[2].gone;
      r.exfil = { x: r.px + 300, y: r.py, left: 40, channel: 0 }; const was = r.exfil.left; steps(r, 0.1); res.van = r.exfil.left > was + 12; }
    { const r = make("depths", bits("token")); res.token = [r.dive.floor, r.exfil === null]; steps(r, 3); res.tokenLevel = r.level; res.tokenSaid = r.said.includes("crossing:token"); res.tokenFree = !r.col.circleBlocked(r.px, r.py, 5); }
    { const r = make("tower", bits("crowkey", "hook", "tide")); res.crow = [r.tower.floor, r.tower.state, r.tower.pedestals.length, r.tower.stairs.length]; steps(r, 3); res.crowLevel = r.level; const f = r.cross.things.find((q) => q.kind === "font"), c = r.cross.things.find((q) => q.kind === "crate"); res.landing = [!!f, !!c];
      const god = r.hp; r.hp = 5; at(r, f.x, f.y + 3); steps(r, 1.2, 0, 0, 0, false); res.font = r.hp >= r.stats.maxHp - 1; stand(r, c, 1.2); res.crate = r.said.includes("crossing:hook"); }
    { const r = make("depths", bits("clapper", "ball")); let ok = false; for (let i = 0; i < 1; i++) { const d = r.dive, s = d.secrets.find((q) => !q.open); if (!s) break; ok = true; res.hadSecret = true; } res.secrets = ok; }
    { const r = make("city", bits("wound")); const e = r.spawnBoss ? null : null; res.wound = r.cross.wound; }
    return res;`);
  expect(out, JSON.stringify(out)).toMatchObject({ stand: [1, 1, 3], free: true, box: true, clock: true, stone: true, van: true, token: [1, true], tokenLevel: 6, tokenSaid: true, tokenFree: true, crow: [3, "landing", 3, 2], crowLevel: 7, landing: [true, true], font: true, crate: true, wound: true });
  expect(errors).toEqual([]);
});

test("an old save has its strokes at once, keeps everything it had, and the gifts follow from them", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const old = parse(JSON.stringify({ version: 3, caps: 900, bosses: ["ratking", "gatorking", "silverback", "landlord"], bestWave: 22, stash: [], equipped: {}, materials: { scrap: 9, wire: 2, neon: 4, core: 0, pearl: 5 } }));
    const res = { home: B.homeStrokes(old), pockets: B.pockets(old), print: B.hasGift(old, "print"), undo: B.hasGift(old, "undo"), swap: B.hasGift(old, "swap"), loose: B.loose(old).length, caps: old.caps, pack: B.packBits(old, "city"), ending: B.dueEnding(old) };
    const f = { depths: 7, tower: 13, climbs: 1, cells: 1, pacts: 1, early: 2, dances: 1, marks: ["sluice", "oak", "crane"] }; old.feats = { ...(old.feats ?? {}), ...f };
    res.high = B.homeStrokes(old); res.keeps = B.ownKeeps(old).length; res.first = B.dueEnding(old).id; B.sawEnding(old, "12"); res.second = B.dueEnding(old).id;
    res.auto = B.packed(old, "depths"); B.togglePack(old, "token"); res.chosen = B.packed(old, "depths"); B.togglePack(old, "ball"); res.full = B.packed(old, "depths").length; res.bits = B.packBits(old, "tower") !== 0; B.bellOf(old).wind = true; res.wound = !!(B.packBits(old, "tower") & B.WOUND);
    old.bosses = ["ratking","dogcatcher","fatcat","gatorking","pigeonqueen","silverback","scrapjaw","mothmother","madamenine","broodmother","landlord"]; B.sawEnding(old, "13"); res.all = [B.homeStrokes(old).length, B.dueEnding(old).id, B.pockets(old)]; B.gild(old, ["ratking"], 12, 0); res.gold = B.goldStrokes(old);
    const back = parse(JSON.stringify(old)); res.kept = JSON.stringify(back.bell) === JSON.stringify(old.bell);
    const none = empty(); res.missing = ["city", "depths", "tower"].map((s) => B.missing(none, s).length); return res;`);
  expect(out, JSON.stringify(out)).toMatchObject({ home: [1, 4, 6, 11], pockets: 2, print: true, undo: true, swap: true, loose: 4, caps: 900, pack: 0, ending: null, high: [1, 4, 6, 11, 12, 13], keeps: 10, first: "12", second: "13", full: 2, bits: true, wound: true, all: [13, "all", 3], gold: [1, 12], kept: true, missing: [2, 2, 2] });
  expect(out.auto).not.toContain("token"); expect(out.chosen).toContain("token");
  expect(errors).toEqual([]);
});

test("works are paid for with what each world gives, come out again, and Tollwork never enters the old dice", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const p = empty(), res = {}; p.caps = 5000; Object.assign(WS.mats(p), { scrap: 100, wire: 30, neon: 20, core: 5, pearl: 20, cog: 20 });
    const it = L.rollItem(new Rng(3), 5, "rare", "hat"); p.stash.push(it); const cog = WS.mats(p).cog;
    res.fit = WS.fitWorks(p, it.id, "clock"); res.twice = WS.fitWorks(p, it.id, "clock"); res.paid = cog - WS.mats(p).cog; res.out = WS.takeWorks(p, it.id); res.back = WS.mats(p).cog === cog; res.clean = !("works" in it);
    const t = WS.craftToll(p, "gadget", "tide"); res.toll = [t.name, t.defId, t.works, t.rarity, !!I.ITEM_DEFS[t.defId]]; res.yield = WS.salvageYield(t).pearl > 0;
    res.swap = [WS.swapMats(p, "pearl", "cog"), WS.swapMats(p, "scrap", "cog")]; const poor = empty(); res.poor = WS.craftToll(poor, "hat", "clock");
    const names = new Set(); const g = new Rng(77); for (let i = 0; i < 3000; i++) names.add(L.rollItem(g, 5, "rare").defId); res.pool = [...names].some((d) => K.isTollwork(d)); const g2 = new Rng(5); res.el = 0; for (let i = 0; i < 6; i++) { const q = L.rollItem(g2, 8, "legendary", "jacket"); if (!q.element) continue; p.stash.push(q); const e = q.element; WS.reforgeItem(p, q.id, 11 + i, true); if (q.element !== e) res.el++; }
    const worn = { hat: piece("hat", "clock"), jacket: piece("jacket", "tide"), kicks: piece("kicks", "neon") }, r = make("city", 0, worn); res.fused = r.cross.fused; wander(r, 50); res.src = ["clockwork", "tidework", "neonwork"].map((s) => (r.damageBy?.[s] ?? r.dmgBy?.[s] ?? 0) > 0); res.keys = Object.keys(r).filter((k) => /dmg|damage/i.test(k)); res.phase = r.phase; return res;`);
  expect(out, JSON.stringify(out)).toMatchObject({ fit: true, twice: false, paid: 3, back: true, clean: true, toll: ["Tram Bell", "gadget.tram-bell", "tide", "epic", true], yield: true, swap: [true, false], poor: null, pool: false, el: 0, fused: true });
  expect(errors).toEqual([]);
});

// ---------------------------------------------------------------- the screens, in the order a player meets them
const save = <T>(page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY) as Promise<T>;
type Bell = { hung?: number[]; ends?: string[]; pack?: Record<string, string[]>; gold?: number[] };
/** A profile that has been played for a while, without a word about the bell in it: just as an old save comes along. */
async function town(page: Page, profile: object) {
  const errors = await open(page); await page.click("#cr-save", { timeout: 60_000 });
  await page.evaluate(([k, o]) => localStorage.setItem(k as string, JSON.stringify({ ...JSON.parse(localStorage.getItem(k as string)!), ...(o as object) })), [KEY, profile] as const);
  // Toasts are gone after a moment, so they are written down.
  await page.addInitScript(() => { const said: string[] = []; (window as unknown as { __said: string[] }).__said = said; new MutationObserver((l) => { for (const m of l) for (const n of Array.from(m.addedNodes)) if (n instanceof HTMLElement && n.classList.contains("toast")) said.push(n.textContent ?? ""); }).observe(document, { childList: true, subtree: true }); });
  await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!(${N} && ${N}.hub)`, undefined, { timeout: 90_000 });
  return errors;
}
const FEATS = { got: {}, depths: 7, cells: 1, dances: 1, tower: 5, marks: ["sluice", "oak"], pacts: 0 }, OLD = { caps: 2400, runs: 12, bestWave: 24, bosses: ["ratking", "gatorking", "landlord"], materials: { scrap: 80, wire: 20, neon: 9, core: 3, pearl: 8, cog: 9 }, feats: FEATS };
const walk = (page: Page, to: string, dy: number) => page.evaluate(`(() => { const h = ${N}.hub, s = ${to}; h.x = s.x; h.y = s.y + ${dy}; })()`);

test("in town the bell takes the strokes of an old save, and its panel, its workshop and the way out show it", async ({ page }) => {
  const errors = await town(page, OLD);
  await walk(page, "h.bell", 34); await page.waitForTimeout(700); await page.keyboard.press("e");
  await expect(page.locator(".stn-bell")).toBeVisible(); await expect(page.locator("[data-stroke]")).toHaveCount(13);
  await expect.poll(async () => (await save<{ bell?: Bell }>(page)).bell?.hung?.slice().sort((a, b) => a - b), { timeout: 20_000 }).toEqual([1, 4, 11]);
  await page.click('[data-tab="keeps"]'); await expect(page.locator("[data-keep]")).toHaveCount(10);
  await page.keyboard.press("Escape"); await expect(page.locator(".stn-bell")).toHaveCount(0);
  // Kiln sells works for cogs, and the piece they went into carries them.
  await page.evaluate(`${N}.openWorkshop("craft")`); await expect(page.locator(".toll.shut")).toContainText("stroke 3"); await page.click('[data-slot-pick="charm"]'); await page.click('[data-toll-works="clock"]'); await page.click("[data-toll]");
  await expect.poll(async () => (await save<{ stash: { works?: string }[] }>(page)).stash.filter((i) => i.works === "clock").length).toBe(1);
  const after = await save<typeof OLD>(page); expect(after.materials.cog).toBeLessThan(9); expect(after.materials.pearl).toBeLessThan(8);
  await page.keyboard.press("Escape");
  // On the way out: one thing or two that are still missing, and the pockets.
  await walk(page, 'h.stations.find((q) => q.id === "portal")', 30); await page.waitForTimeout(700); await page.keyboard.press("e");
  await expect(page.locator("#prep-bell")).toContainText("STILL HERE"); expect(await page.locator("#prep-bell span").count()).toBeLessThanOrEqual(2);
  await page.click('[data-prep-keep="cellkey"]'); const on = (await save<{ bell: Bell }>(page)).bell.pack?.city ?? []; await page.click('[data-prep-keep="cellkey"]'); const off = (await save<{ bell: Bell }>(page)).bell.pack?.city ?? [];
  expect(on.includes("cellkey")).not.toBe(off.includes("cellkey"));
  expect(errors).toEqual([]);
});

test("a night with full pockets survives save & quit, checks out in the replay and says at the end what it brought", async ({ page }) => {
  const errors = await town(page, { ...OLD, bosses: ["ratking", "gatorking"], bell: { hung: [1, 4], pack: { city: ["cellkey", "watch"] } } });
  await page.evaluate(`${N}.startRun()`);
  // Paused in the same breath the night has begun: between two calls a busy machine gives the first rat all the time it needs.
  await page.waitForFunction(`${N}.run?.phase === "play" && ${N}.run.time > 1 && (document.getElementById("btn-pause").click(), true)`, undefined, { timeout: 60_000 });
  const state = `(() => { const r = ${N}.run; return { seed: r.seed, tick: r.tick, kills: r.kills, bits: r.log.events.find((e) => e[1] === 20)?.[2] ?? 0, packed: [...r.cross.packed].sort(), things: r.cross.things.map((q) => [q.kind, q.x, q.y, q.t >= 0]) }; })()`;
  // The night that was put away comes back tick for tick, with what is in the pockets.
  const was = await page.evaluate(state) as { bits: number; packed: string[]; things: unknown[] };
  expect(was.packed).toEqual(["cellkey", "watch"]); expect(was.things).toHaveLength(2); expect(was.bits).toBeGreaterThan(0);
  await page.click("#save-quit"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  await page.reload(); await page.click("#resume-run", { timeout: 60_000 }); await expect(page.locator("#resume")).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(state)).toEqual(was);
  expect((await page.evaluate(`${N}.replayCheck()`) as { match: boolean }).match).toBe(true);
  // The strongbox opens by standing in front of it. Set up before the clock runs again: a busy machine may take seconds to answer.
  await page.evaluate(`(() => { const r = ${N}.run, q = r.cross.things.find((q) => q.kind === "strongbox"); window.__hold = setInterval(() => { r.px = q.x; r.py = q.y + 6; r.hp = r.stats.maxHp; r.iframes = 1; }, 16); })()`);
  await page.click("#resume"); await expect(page.locator("#keep-card.play")).toBeVisible({ timeout: 20_000 }); await expect(page.locator("#keep-card")).toContainText("CELL KEY");
  // The landlord falls tonight: his stroke is what the night brought closer.
  await page.evaluate(`(() => { clearInterval(window.__hold); const r = ${N}.run; r.bossKinds.add("landlord"); r.phase = "extracted"; r.onEvent("extracted", ""); })()`);
  await expect(page.locator(".end-screen")).toBeVisible({ timeout: 20_000 }); await expect(page.locator(".end-bell")).toContainText("3 / 13 STROKES HOME"); await expect(page.locator(".end-bell")).toContainText("eleventh stroke", { ignoreCase: true });
  expect(errors).toEqual([]);
});

test("the last two strokes have their moment once, and the Codex explains the bell", async ({ page }) => {
  const errors = await town(page, { ...OLD, bosses: ["ratking"], feats: { ...FEATS, tower: 13, climbs: 1 }, bell: { hung: [1] } });
  await expect.poll(() => page.evaluate("window.__said.join()"), { timeout: 30_000 }).toContain("SOMETHING LIES AT THE FOOT OF THE BELL");
  await walk(page, "h.bell", 34); await page.waitForTimeout(700); await page.keyboard.press("e"); // the strokes go in first, then their moment comes
  await expect(page.locator(".bell-end.e-12")).toBeVisible({ timeout: 30_000 }); await page.click("#be-go");
  await expect(page.locator(".bell-end.e-13")).toBeVisible(); await page.click("#be-go");
  await expect(page.locator(".bell-end")).toHaveCount(0); expect((await save<{ bell: Bell }>(page)).bell.ends).toEqual(["12", "13"]);
  await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!(${N} && ${N}.hub)`, undefined, { timeout: 90_000 }); await page.waitForTimeout(1500);
  await expect(page.locator(".bell-end")).toHaveCount(0);
  await page.click("#hub-codex"); await page.click("#to-bell"); await expect(page.locator(".stn-bell")).toBeVisible();
  await expect(page.locator('[data-tab="how"]')).toHaveAttribute("aria-selected", "true");
  expect(errors).toEqual([]);
});
