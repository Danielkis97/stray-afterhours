import { expect, test, type Page } from "@playwright/test";
import { build, type ViteDevServer } from "vite";
import { createHash } from "node:crypto";
import { load, serve, shut } from "./bare";

// The version that is sold (core/edition): four Wakers are awake, eight are earned, each in one of two ways (game/wake).
// With the switch off, which is how the game is tested and played today, nothing of it is there.
type P = import("../src/night/game/loot").Profile;
type Loot = typeof import("../src/night/game/loot"); type Wake = typeof import("../src/night/game/wake"); type Town = typeof import("../src/night/game/town"); type Feat = typeof import("../src/night/data/achievements");
type Fish = typeof import("../src/night/data/fish"); type Book = typeof import("../src/night/game/questbook"); type Quests = typeof import("../src/night/data/quests"); type Keep = typeof import("../src/night/game/keepers");
let sold: Promise<ViteDevServer> | null = null;
const store = async <T>(path: string) => (await (await (sold ??= serve("store"))).ssrLoadModule(`/src/night/${path}.ts`)) as T;
test.afterAll(async () => { await shut(); await (await sold)?.close(); });
const FOUR = ["cat", "bear", "dog", "devil"], EIGHT = ["bunny", "frog", "robot", "dragon", "bull", "human", "zombie", "alien"], OPEN = { depths: true, tower: true };
const night = { stage: "city", level: 1, evos: 0, kills: 0, heat: 1, wave: 1, goldRats: 0, extracted: false, legendaries: 0, fullGear: false };
const everybody = (L: Loot, p: P) => [...FOUR, ...EIGHT].filter((s) => L.isUnlocked(p, s as never)).sort();

test("the switch is off everywhere but in a build for the store, and no address switches anything in a build", async () => {
  test.setTimeout(120_000);
  const made = async (mode: string, env?: string) => {
    const was = process.env.VITE_STORE; if (env) process.env.VITE_STORE = env; else delete process.env.VITE_STORE;
    try { const out = await build({ configFile: false, mode, logLevel: "error", build: { write: false, minify: false, lib: { entry: "src/night/core/edition.ts", formats: ["es"] } } }) as unknown as { output: { code: string }[] }[]; return out[0].output[0].code; }
    finally { if (was === undefined) delete process.env.VITE_STORE; else process.env.VITE_STORE = was; }
  };
  const read = async (code: string, search: string) => { const g = globalThis as { location?: unknown }; g.location = { search }; try { const m = await import(`data:text/javascript;base64,${Buffer.from(`${code}\n// ${search}`).toString("base64")}`); return [m.STORE, m.ALL_AWAKE]; } finally { delete g.location; } };
  for (const mode of ["production", "playtest", "bench"]) for (const q of ["", "?store", "?all"]) expect(await read(await made(mode), q), `${mode} ${q}`).toEqual([false, true]);
  for (const q of ["", "?store", "?all"]) { expect(await read(await made("store"), q), `store ${q}`).toEqual([true, false]); expect(await read(await made("production", "1"), q), `VITE_STORE ${q}`).toEqual([true, false]); }
});

test("a new save has four, and the twentieth night of a day begins", async () => {
  const L = await store<Loot>("game/loot"), W = await store<Wake>("game/wake"), p = L.emptyProfile();
  expect(L.ALL_AWAKE).toBe(false); expect(W.STARTERS).toEqual(FOUR); expect(everybody(L, p)).toEqual([...FOUR].sort()); expect([...W.SLEEPERS].sort()).toEqual([...EIGHT].sort()); expect(L.checkUnlocks(p)).toEqual([]);
  for (let i = 0; i < 20; i++) { expect(L.runsLeft(p), `night ${i + 1}`).toBeGreaterThan(0); expect(L.spendRun(p)).toBe(true); }
  p.days = { [new Date().toISOString().slice(0, 10)]: 19 }; expect(L.spendRun(p)).toBe(true);
});

test("each of the eight can be woken in both ways, not a step too early, and says something about it", async () => {
  const L = await store<Loot>("game/loot"), W = await store<Wake>("game/wake"), A = await store<Feat>("data/achievements"), F = await store<Fish>("data/fish"), B = await store<Book>("game/questbook"), Q = await store<Quests>("data/quests"), { FINDS } = await store<{ FINDS: { id: string }[] }>("data/finds"), { emptyWorld } = await store<{ emptyWorld(): NonNullable<P["world"]> }>("world/places");
  const run = (p: P, s: string, wave: number, row = 0) => L.recordRun(p, s as never, wave, 0, ["ratking", "fatcat", "scrapjaw", "landlord"].slice(0, row)), N = W.NEED, feat = (p: P, more: object) => A.recordFeats(p, { ...night, ...more });
  const tell = (p: P, short: boolean) => { const q = Q.QUESTS[0]; B.begin(p, q.id); for (let i = 0; i < 40; i++) { const at = p.quests!.at[q.id]!; if (at >= q.steps.length - (short ? 1 : 0)) return; const way = q.steps.find((s) => s.only)?.only; if (way && !B.pickOf(p, q.id)) B.choose(p, q.id, way); const was = at; B.advance(p, q.id); if (short && p.quests!.at[q.id]! >= q.steps.length) { p.quests!.at[q.id] = was; return; } } };
  // What has to happen, once a little short of it and once done, through the same books a night and the town write.
  const DO: Record<string, [(p: P, short: boolean) => void, (p: P, short: boolean) => void]> = {
    bunny: [(p, s) => run(p, "cat", N.don - +s), (p, s) => { p.world = emptyWorld(); F.FISH.slice(0, N.water - +s).forEach((q) => { F.keep(p.world!, q.id, 10); F.keep(p.world!, q.id, 11); }); }],
    frog: [(p, s) => run(p, "bear", 12, N.bass - +s), (p, s) => { for (let i = 0; i < N.work - +s; i++) feat(p, { work: 1 }); }],
    robot: [(p, s) => run(p, "dog", N.jack - +s), (p, s) => feat(p, { stage: "tower", floor: N.landing - +s })],
    dragon: [(p, s) => run(p, "devil", 12, N.wyrm - +s), (p, s) => { A.feats(p).kept = FINDS.slice(0, N.hoard - +s).map((q) => q.id); }],
    bull: [(p, s) => run(p, "frog", 12, N.knuckle - +s), (p, s) => feat(p, { stage: "depths", wave: N.room - +s })],
    human: [(p, s) => run(p, "bunny", N.shade - +s), (p, s) => { feat(p, { outwit: N.games - 1 }); if (!s) feat(p, { outwit: 1 }); }],
    zombie: [(p, s) => run(p, "robot", 17, N.shift - +s), tell],
    alien: [(p, s) => [...FOUR, "bunny"].slice(0, N.grav - +s).forEach((c) => run(p, c, N.gravWave)), (p, s) => feat(p, { stage: "tower", floor: N.faces - +s })],
  };
  for (const s of EIGHT) for (const i of [0, 1]) {
    const p = L.emptyProfile(); DO[s][i](p, true); L.checkUnlocks(p); expect(L.isUnlocked(p, s as never), `${s}, way ${i}, a little short`).toBe(false); const q = W.stepsOf(p, s as never, OPEN)[i]; expect(q.share, `${s} ${i} bar`).toBeGreaterThanOrEqual(q.need > 1 ? 0.01 : 0); expect(q.share).toBeLessThan(1);
    const d = L.emptyProfile(); DO[s][i](d, false); expect(L.checkUnlocks(d), `${s}, way ${i}`).toContain(s); expect(L.isUnlocked(d, s as never)).toBe(true); expect(L.checkUnlocks(d), "told once").toEqual([]); expect(W.stirring(d, s as never)).toBe(1);
  }
});

test("it is a tree: the city way goes by somebody awake, the other way asks for nobody, and no number is out of reach", async () => {
  const W = await store<Wake>("game/wake"), up = new Set<string>(FOUR), T = Object.entries(W.UNLOCKS) as [string, NonNullable<(typeof W.UNLOCKS)["cat"]>][];
  for (let k = 0; k < 8; k++) for (const [s, u] of T) if (!u.ways[0].as || up.has(u.ways[0].as)) up.add(s); expect(up.size).toBe(12);
  expect(T.filter(([, u]) => FOUR.includes(u.ways[0].as ?? "")).length).toBeGreaterThanOrEqual(4); // four begin with somebody one has
  for (const [s, u] of T) { expect(u.ways[0].where, s).toBe("city"); expect(u.ways[1].where, s).not.toBe("city"); expect(u.ways[1].as, s).toBeUndefined(); expect(u.woke.length).toBeGreaterThan(20); for (const w of u.ways) { expect(Number(w.goal.match(/wave (\d+)/)?.[1] ?? 0), w.goal).toBeLessThanOrEqual(15); expect(w.goal, "no keeper has a wave of his own").not.toMatch(/keeper.*wave \d|wave \d.*keeper/i); expect(w.goal.length, w.goal).toBeLessThanOrEqual(72); } }
  expect(new Set(T.map(([, u]) => u.ways[1].where)).size).toBeGreaterThanOrEqual(5);
});

test("whoever is close is told, what moved tonight first, and nobody is sent through a shut gate", async () => {
  const L = await store<Loot>("game/loot"), W = await store<Wake>("game/wake"), A = await store<Feat>("data/achievements"), p = L.emptyProfile();
  L.recordRun(p, "cat", 7, 0, []); expect(W.nearest(p, OPEN)).toMatchObject({ who: "bunny", have: 7, need: 8 });
  const was = W.markWays(p); A.recordFeats(p, { ...night, work: 2 }); expect(W.nearest(p, OPEN, was)).toMatchObject({ who: "frog", have: 2, need: 4, more: 2 }); expect(W.nearest(p, OPEN)).toMatchObject({ who: "bunny", more: 0 });
  const t = L.emptyProfile(); A.recordFeats(t, { ...night, stage: "tower", floor: 3 }); expect(W.nearest(t, OPEN)).toMatchObject({ who: "robot" }); expect(W.nearest(t, { depths: false, tower: false })?.way.where).not.toBe("tower");
  expect(W.stepsOf(t, "bull", OPEN)[0].shut).toBe("asleep"); for (const s of EIGHT) t.unlocked.push(s as never); expect(W.nearest(t, OPEN)).toBeNull();
});

test("a story is counted along the way that was taken: every step moves the bar, and only the end wakes somebody", async () => {
  const L = await store<Loot>("game/loot"), W = await store<Wake>("game/wake"), B = await store<Book>("game/questbook"), Q = await store<Quests>("data/quests"); let told = 0;
  for (const q of Q.QUESTS) for (const way of [...new Set(q.steps.map((s) => s.only)), undefined].filter((w, i, l) => l.indexOf(w) === i && (w || !q.steps.some((s) => s.only)))) {
    const p = L.emptyProfile(); B.begin(p, q.id); let last = -1;
    for (let i = 0; i < 40; i++) { const step = B.stepOf(p, q.id), s = W.stepsOf(p, "zombie", OPEN)[1]; if (!step) { expect([s.have, L.checkUnlocks(p).includes("zombie")], `${q.id} ${way}`).toEqual([s.need, true]); told++; break; } expect(s.have, `${q.id} ${way} step ${i}`).toBeLessThan(s.need); if (i > 0) expect(s.share).toBeGreaterThanOrEqual(last); last = s.share; if (way && !B.pickOf(p, q.id) && i > 0) B.choose(p, q.id, way); B.advance(p, q.id); }
  }
  expect(told).toBeGreaterThanOrEqual(Q.QUESTS.length);
});

test("an old save keeps everybody it has opened or played a night with", async () => {
  const L = await store<Loot>("game/loot"), rec = (s: string, more = {}) => ({ [s]: { bestWave: 3, best: 10, bosses: [], runs: 1, kills: 50, ...more } }), save = (more: object) => L.migrateProfile({ version: 3, stash: [], caps: 0, unlocked: ["cat", "bear"], ...more });
  expect(everybody(L, save({}))).toEqual([...FOUR].sort());
  expect(everybody(L, save({ unlocked: ["cat", "bear", "zombie"] }))).toEqual([...FOUR, "zombie"].sort()); // earned by the old rules
  expect(everybody(L, save({ perClass: rec("alien") }))).toEqual([...FOUR, "alien"].sort()); // played while all were open
  expect(everybody(L, save({ perClass: rec("human", { runs: undefined, bestWave: 0, kills: 12 }) }))).toEqual([...FOUR, "human"].sort()); // a night in the Depths that was broken off
  expect(everybody(L, save({ history: [{ at: 1, cls: "dragon", wave: 4, score: 1, kills: 1, time: 9, how: "died" }] }))).toEqual([...FOUR, "dragon"].sort());
  const all = save({ perClass: Object.assign({}, ...[...FOUR, ...EIGHT].map((s) => rec(s))) }); expect(everybody(L, all).length).toBe(12); expect(L.checkUnlocks(all)).toEqual([]);
  // A record from before keepers were counted: one came on every fifth wave. And nobody is announced who was never asleep.
  const old = save({ perClass: { bear: { bestWave: 11, best: 1, bosses: ["ratking"] }, frog: { bestWave: 6, best: 1, bosses: [] } } }); expect(L.checkUnlocks(old)).toEqual([]); expect(old.unlocked).toContain("frog");
});

test("contracts ask for nobody who is asleep and keep to whom they asked, orders and odd nights ask for nobody at all", async () => {
  const L = await store<Loot>("game/loot"), T = await store<Town>("game/town"), O = await store<typeof import("../src/night/data/oddnights")>("data/oddnights"), { CLASSES } = await store<{ CLASSES: Record<string, { title: string }> }>("data/content"), day = (i: number) => new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10);
  const some = L.emptyProfile(); some.unlocked.push("alien"); let asked = 0; const who = new Set<string>();
  for (const p of [L.emptyProfile(), some]) for (let i = 0; i < 400; i++) {
    const before = T.contractState(p, day(i)), c = before.find((q) => q.kind === "species"); if (!c) continue; asked++; who.add(c.sp!); expect(L.isUnlocked(p, c.sp!), `${day(i)} ${c.text}`).toBe(true); expect(c.text).toContain(CLASSES[c.sp!].title);
    const later = structuredClone(p); later.unlocked = [...EIGHT, ...FOUR] as never; expect(T.contractState(later, day(i))).toEqual(before); // somebody wakes in the middle of the day
    const n = before.indexOf(c); expect(T.recordContracts(p, { wave: 5, kills: 0, extracted: false, classId: c.sp!, bosses: 0 }, day(i))).toContain(n); expect(T.claimContract(p, n, day(i))).toBe(120);
  }
  expect(asked).toBeGreaterThan(300); expect([...who].sort()).toEqual([...FOUR, "alien"].sort());
  const names = new RegExp(Object.values(CLASSES).map((c) => c.title).join("|")); for (const id of O.LAW_IDS) for (const t of [O.LAWS[id].goal, O.LAWS[id].rule, O.LAWS[id].start]) expect(t).not.toMatch(names); expect(Object.keys(O.oddNight("dark")).sort()).toEqual(["arcana", "law", "odd", "seed", "week"]);
});

test("the trophies for many Wakers are for nights as them, in both versions, and the Hall counts right", async () => {
  for (const from of [load, store] as typeof store[]) {
    const L = await from<Loot>("game/loot"), A = await from<Feat>("data/achievements"), p = L.emptyProfile(), got = () => A.checkAchievements(p).map((a) => a.id).filter((id) => id.startsWith("strays")), text = ["strays-4", "strays-8", "strays-12"].map((id) => A.ACHIEVEMENTS.find((a) => a.id === id)!.text);
    expect(text).toEqual(["Finish a night as 4 different Wakers.", "Finish a night as 8 different Wakers.", "Finish a night as every one of the 12 Wakers."]);
    p.unlocked = [...FOUR, ...EIGHT] as never; expect(got(), "being awake is no feat").toEqual([]); for (const s of FOUR) L.recordRun(p, s as never, 1, 1, []); expect(got()).toEqual(["strays-4"]); for (const s of EIGHT) L.recordRun(p, s as never, 1, 1, []); expect(got()).toEqual(["strays-8", "strays-12"]);
  }
  const L = await store<Loot>("game/loot"), { heard } = await store<Keep>("game/keepers"), p = L.emptyProfile(); p.history = [{ at: 1, cls: "cat", wave: 3, score: 1, kills: 1, time: 1, how: "died" }];
  expect(heard(p, "curator", { depths: false, tower: false, need: 10 })).toContain("4 of twelve awake"); L.recordRun(p, "cat", 7, 1, []); expect(heard(p, "curator", { depths: false, tower: false, need: 10 })).toBe("4 of twelve awake. The Don twitched while I was dusting. I pretended not to see it.");
});

test("with the switch off everybody is there, nobody wakes, and the contracts are the ones they were", async () => {
  const L = await load<Loot>("game/loot"), T = await load<Town>("game/town"), { NAMED_NPCS } = await load<typeof import("../src/night/data/npcs")>("data/npcs"), { firstWord } = await load<{ firstWord: { text: string } }>("ui/goal"), p = L.emptyProfile();
  expect(L.ALL_AWAKE).toBe(true); expect(everybody(L, p).length).toBe(12); L.recordRun(p, "cat", 30, 9, ["ratking", "fatcat"]); L.recordRun(p, "bear", 30, 9, ["ratking", "fatcat"]); expect(L.checkUnlocks(p)).toEqual([]); expect(p.unlocked).toContain("bunny"); // written down quietly, as before
  const h = createHash("sha256"); for (let i = 0; i < 400; i++) h.update(T.contracts(p, new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10)).map((q) => `${q.kind}${q.n}${q.sp ?? ""}${q.reward}${q.text}`).join("|") + "\n");
  expect(h.digest("hex").slice(0, 16)).toBe("ea7233f252c48e06"); // four hundred days, read from the code before this file
  expect(`${NAMED_NPCS.curator.lines.join(" ")} ${firstWord.text}`).not.toMatch(/asleep|eyes/); expect(L.runsLeft(p)).toBe(99);
});

// ---------------------------------------------------------------- in the game
const N = "(window.__night)", KEY = "stray-night-profile-v3";
async function open(page: Page, query: string, save: object) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140|:3141|:3150/, () => {});
  await page.addInitScript(([k, s]) => { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify({ version: 3, stash: [], caps: 0, first: { opening: true, molt: true }, ...save })] as const);
  await page.goto(`/night.html?undercity=${query}`, { timeout: 90_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => { if ((window as any).__night?.hub) return true; const b = document.querySelector<HTMLElement>("#cr-save"); if (b?.offsetParent) b.click(); return false; }, undefined, { timeout: 90_000 }); return errors;
}
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "{}"), KEY);
const stand = (page: Page, sp: string) => page.evaluate((sp) => { const h = (window as any).__night.hub, s = h.stations.find((q: any) => q.id === "statue" && q.species === sp); h.x = s.x; h.y = s.y + 14; }, sp);

test("in the game: a statue asleep shows both ways, nobody goes out as it, and the night that wakes it says so", async ({ page }) => {
  test.setTimeout(170_000);
  const today = new Date().toISOString().slice(0, 10), errors = await open(page, "&store", { runs: 19, days: { [today]: 19 }, perClass: { cat: { bestWave: 6, best: 1, bosses: [], runs: 19 } } });
  await stand(page, "bunny"); const at = page.locator("#hub-prompt"); await expect(at).toContainText("The Don · still asleep", { timeout: 15_000 }); await expect(at.locator(".wk-way")).toHaveCount(2); await expect(at).toContainText("As Hotshot, reach wave 8"); await expect(at).toContainText("6 / 8"); await expect(at).toContainText("Rope's End"); await expect(at).toContainText("0 / 4");
  await page.keyboard.press("e"); await expect(page.locator("#toasts")).toContainText("THE DON IS STILL ASLEEP");
  await stand(page, "bull"); await expect(at).toContainText("Brother Bass is still asleep as well."); await expect(at).toContainText("That gate is still shut.");
  await page.evaluate(() => { const h = (window as any).__night.hub, s = h.stations.find((q: any) => q.id === "portal"); h.x = s.x; h.y = s.y + 14; }); await page.waitForTimeout(300); await page.click("#hub-portal"); await expect(page.locator("#lobby")).toBeVisible(); await expect(page.locator("#picks .locked")).toHaveCount(8);
  await page.click('[data-sp="bunny"]'); await expect(page.locator("#start")).toBeDisabled(); await expect(page.locator("#start")).toHaveText("Still asleep"); await expect(page.locator(".wk-panel .wk-way")).toHaveCount(2); await expect(page.locator(".wk-panel")).toBeVisible();
  // Every sleeper, on every page: nothing to scroll. His skills can be read as well.
  const over = () => page.evaluate(() => { const q = (s: string) => document.querySelector<HTMLElement>(s)!, out: string[] = []; for (const sp of [...document.querySelectorAll<HTMLElement>("#picks .locked")].map((b) => b.dataset.sp)) { q(`[data-sp="${sp}"]`).click(); for (const t of ["wake", "who", "skills"]) { q(`[data-prep="${t}"]`).click(); const e = q(".prep-page"); if (e.scrollHeight > e.clientHeight + 1) out.push(`${sp} ${t} ${e.scrollHeight}/${e.clientHeight}`); } } return out; });
  for (const [w, h] of [[1280, 720], [1422, 800], [1920, 1080]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400); expect(await over(), `${w}x${h}`).toEqual([]); }
  await page.click('[data-sp="bunny"]'); await page.click('[data-prep="wake"]'); await expect(page.locator(".wk-panel")).toBeVisible();
  await expect(page.locator("#daily")).not.toContainText("left today");
  await page.click('[data-sp="cat"]'); await expect(page.locator(".wk-panel")).toHaveCount(0); await expect(page.locator("#start")).toBeEnabled(); await page.click("#start"); // the twentieth night of the day
  await page.waitForFunction(() => (window as any).__night.run?.phase === "play", undefined, { timeout: 30_000 });
  await page.evaluate(() => { const r = (window as any).__night.run; r.wave = 7; for (const o of r.deeds.list.slice(0, 2)) o.done = true; for (let i = 0; i < 9 && r.phase === "play"; i++) { r.iframes = 0; r.dashT = 0; r.src = "flames"; r.hurtPlayer(99999, undefined, true); } });
  await expect(page.locator("#home")).toBeVisible({ timeout: 15_000 }); await expect(page.locator(".wk-new")).toHaveCount(1); await expect(page.locator(".wk-new")).toContainText("The Don"); await expect(page.locator(".wk-next")).toContainText("Brother Bass"); await expect(page.locator(".wk-next")).toContainText("2 / 4"); await expect(page.locator(".wk-next")).toContainText("+2 tonight"); await expect(page.locator("#again")).toBeEnabled();
  const s = await stored(page); expect(s.unlocked).toContain("bunny"); expect(s.feats.work).toBe(2); expect(s.runs).toBe(20);
  await page.click("#home"); await page.waitForFunction(`!!${N}.hub`); await stand(page, "bunny"); await expect(at).toContainText("Play as The Don", { timeout: 15_000 }); expect(errors).toEqual([]);
});

test("in the game: a fish wakes somebody in the Hall, and without the switch there is no word of any of this", async ({ page, context }) => {
  test.setTimeout(170_000);
  const world = { stamps: [], toys: [], seen: [], lit: [], tags: {}, fish: { penny: [1, 9], tabby: [1, 20], neon: [1, 60] } }, errors = await open(page, "&store", { runs: 3, world });
  expect(await page.evaluate(`${N}.hub.unlocked.size`)).toBe(4);
  await page.evaluate(() => { const h = (window as any).__night.hub; h.spotter.host.world().fish.sole = [1, 14]; h.spotter.host.changed(); });
  await expect(page.locator("#quest-note")).toContainText("SOMEBODY WOKE UP IN THE HALL", { timeout: 15_000 }); await expect(page.locator("#quest-note")).toContainText("The Don"); expect(await page.evaluate(`${N}.hub.unlocked.size`)).toBe(5); expect((await stored(page)).unlocked).toContain("bunny");
  const other = await (await context.browser()!.newContext()).newPage(), more = await open(other, "", { runs: 3, world }); expect(await other.evaluate(`${N}.hub.unlocked.size`)).toBe(12);
  await stand(other, "bunny"); await expect(other.locator("#hub-prompt")).toContainText("Play as The Don", { timeout: 15_000 }); await other.evaluate(() => { const h = (window as any).__night.hub, s = h.stations.find((q: any) => q.id === "portal"); h.x = s.x; h.y = s.y + 14; }); await other.waitForTimeout(300); await other.click("#hub-portal"); await expect(other.locator("#picks .locked")).toHaveCount(0);
  await other.click('[data-sp="alien"]'); await other.click("#start"); await other.waitForFunction(() => (window as any).__night.run?.phase === "play", undefined, { timeout: 30_000 });
  await other.evaluate(() => { const r = (window as any).__night.run; r.wave = 12; for (let i = 0; i < 9 && r.phase === "play"; i++) { r.iframes = 0; r.dashT = 0; r.src = "flames"; r.hurtPlayer(99999, undefined, true); } });
  await expect(other.locator("#home")).toBeVisible({ timeout: 15_000 }); await expect(other.locator(".wk")).toHaveCount(0); expect(await other.locator("#overlay").innerText()).not.toMatch(/asleep|woke/i); expect([...errors, ...more]).toEqual([]);
});
