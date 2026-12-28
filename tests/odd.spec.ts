import { test, expect, type Page } from "@playwright/test";
import type { LawId } from "../src/night/data/oddnights";
import { load, shut } from "./bare";
type Run = import("../src/night/game/run").Run;

// The odd nights and Tonight's Order (data/oddnights, game/law, ui/orders, game/oddtown). The nights themselves are played
// here without a browser: a small bot walks, and what it did is replayed.
let Run: typeof import("../src/night/game/run").Run, O: typeof import("../src/night/data/oddnights"), ordersFor: typeof import("../src/night/data/orders").ordersFor, bookOrders: typeof import("../src/night/ui/orders").bookOrders;
const LAW_IDS = ["dark", "dash", "lives", "staff", "fast", "hand", "gold", "rivals"] as const;
test.beforeAll(async () => { Run = (await load<typeof import("../src/night/game/run")>("game/run")).Run; O = await load("data/oddnights"); ordersFor = (await load<typeof import("../src/night/data/orders")>("data/orders")).ordersFor; bookOrders = (await load<typeof import("../src/night/ui/orders")>("ui/orders")).bookOrders; });
test.afterAll(shut);
const HOOKS = { openShrine() {}, pickShrine() {} };
const night = (id: LawId | null, cls = "bear") => { const o = id ? O.oddNight(id) : { seed: 77, arcana: [] as never[], law: undefined }, r = new Run(cls as never, {}, o.seed, 1, [], o.arcana); if (o.law) r.decree(O.lawBits([o.law])); return r; };
function walk(r: Run, until: number, each?: (r: Run) => void) {
  for (let n = 0; r.phase !== "dead" && r.time < until && n < 60 * 400; n++) {
    if (r.phase === "levelup") { r.choose(0); continue; } if (r.phase === "arcana") { r.chooseArcana(0); continue; }
    let fx = 0, fy = 0; for (const e of r.enemies) { const dx = r.px - e.x, dy = r.py - e.y, d = dx * dx + dy * dy; if (d < 16900 && !e.def.structure) { fx += dx / Math.max(64, d); fy += dy / Math.max(64, d); } }
    const a = r.time * 0.7, l = Math.hypot(fx, fy); each?.(r); r.step(1 / 60, l ? fx / l : Math.cos(a), l ? fy / l : Math.sin(a), n % 150 === 0);
  }
  return r;
}
const state = (r: Run) => [r.tick, r.wave, Math.round(r.score), r.kills, Math.round(r.px * 1000), Math.round(r.py * 1000), Math.round(r.hp * 1000), r.enemies.length, r.law?.n, r.rng.next()].join();

for (const id of [...LAW_IDS, null]) test(`${id ?? "an ordinary night"}: what was played replays to the same end`, () => {
  test.setTimeout(60_000); const r = walk(night(id), 95), o = id ? O.oddNight(id) : { seed: 77, arcana: [] };
  expect(r.tick).toBeGreaterThan(900); expect(r.log.events.filter((e) => e[1] === 27).length).toBe(id ? 1 : 0); expect(!!r.law).toBe(!!id);
  const again = Run.replay("bear" as never, {}, o.seed, 1, r.log, HOOKS as never, [], o.arcana as never); expect(state(again)).toBe(state(r));
});

test("each rule does what its sign says", () => {
  test.setTimeout(90_000);
  const lives = night("lives"); expect([lives.hp, lives.stats.maxHp]).toEqual([3, 3]); lives.phase = "play"; lives.hurtPlayer(400); expect(lives.hp).toBe(2); lives.hurtPlayer(400); expect(lives.hp).toBe(2); // a moment of peace after every hit
  lives.startWave(1); expect(lives.hp).toBe(3); lives.hp = 1; lives.startWave(2); expect(lives.hp).toBe(2);
  const hand = night("hand"); expect([hand.skills.length, hand.passives.size, new Set(hand.skills.map((s) => s.id)).size]).toEqual([6, 4, 6]); let ups = 0; hand.onEvent = (k) => { if (k === "levelup") ups++; }; walk(hand, 70); expect(ups).toBe(0); expect(hand.level).toBe(1); const before = hand.skills.reduce((n, s) => n + s.level, 0); hand.startWave(2); expect(hand.skills.reduce((n, s) => n + s.level, 0)).toBeGreaterThan(before);
  const fast = night("fast"), slow = night(null); for (const r of [fast, slow]) for (let i = 0; i < 300; i++) r.step(1 / 60, 0, 0, false); expect(fast.time / slow.time).toBeCloseTo(1.33, 1);
  const dash = night("dash"), plain = night(null); expect(dash.stats.dashCd / plain.stats.dashCd).toBeCloseTo(0.34, 1); dash.phase = "play"; dash.enemies = []; const e = dash.addEnemy("rat" as never, dash.px + 26, dash.py); e.spawn = 0; for (let i = 0; i < 40; i++) dash.step(1 / 60, 0, 0, false); expect(e.hp).toBe(e.max); // nobody shoots
  dash.enemies = []; const near = dash.addEnemy("rat" as never, dash.px + 24, dash.py); near.spawn = 0; dash.dashCd = 0; for (let i = 0; i < 14; i++) dash.step(1 / 60, 1, 0, i === 0); expect(near.dead || near.hp < near.max).toBe(true);
  const gold = night("gold"); let rats = 0; const seen = new Set<number>(); walk(gold, 60, (r) => { r.hp = r.stats.maxHp; for (const q of r.enemies) if (q.kind === "goldrat" && !seen.has(q.id)) { seen.add(q.id); rats++; } }); expect(rats).toBeGreaterThanOrEqual(4);
});

test("the Staff Meeting: a keeper every wave, never two at once, and a rest after each", () => {
  test.setTimeout(90_000); const r = night("staff"), came: string[] = []; let most = 0, fell = -1, rest = 99, was: unknown = null, stood = 0; r.hurtPlayer = () => {};
  walk(r, 330, () => { const b = r.enemies.filter((e) => e.def.boss && !e.dead && e.kind !== "rival"); most = Math.max(most, b.length); if (r.boss !== was) { if (r.boss) { came.push(r.boss.kind); if (fell >= 0) rest = Math.min(rest, r.time - fell); stood = r.time; } else fell = r.time; was = r.boss; } if (r.boss && r.time - stood > 70 && r.bossIntro <= 0) r.dealDamage(r.boss, r.boss.max, null, {} as never); });
  expect(most).toBe(1); expect(new Set(came.slice(0, 3)).size).toBe(3); expect(came).toEqual(came.map((_, i) => r.plan.turn(i).kind)); /* the shuffled row of the night (rules 4) */ expect(rest).toBeGreaterThan(9); expect(r.law!.n).toBeGreaterThanOrEqual(3); expect(r.dawn).toBeFalsy();
});

test("nobody is offered what his rule takes away again", async () => {
  const { rollBlessings, BLESSINGS } = await load<typeof import("../src/night/game/objectives")>("game/objectives"), S = await load<typeof import("../src/night/game/street")>("game/street");
  const gifts = (id: LawId | null) => { const r = night(id), seen = new Set<string>(); for (let i = 0; i < 200; i++) for (const b of rollBlessings(r)) seen.add(b.id); return seen; };
  expect(gifts(null).size).toBe(BLESSINGS.length); for (const [id, off] of Object.entries(O.IDLE_GIFTS) as [LawId, string[]][]) { const seen = gifts(id); expect(seen.size).toBe(BLESSINGS.length - off.length); for (const b of off) expect(seen.has(b)).toBe(false); }
  for (const off of Object.values(O.IDLE_DEALS)) for (const i of off!) expect(S.DEALS[i]).toBeTruthy(); // the numbers are places in that list
  // Rattlejack cannot heal over time: four talents that all do something.
  const jack = night("hand", "robot"); expect(jack.passives.size).toBe(4); expect(jack.passives.has("regen") || jack.passives.has("spareparts")).toBe(false);
  // It is dark already, and nothing heals: neither the blackout nor the food truck comes.
  const dark = night("dark"), lives = night("lives"); dark.wave = lives.wave = 4; for (let i = 0; i < 20; i++) { expect(dark.street.start(dark, "blackout")).toBe(false); expect(lives.street.start(lives, "truck")).toBe(false); }
});

test("the van waits while a keeper of the Staff Meeting holds the ring", () => {
  const r = night("staff"); r.hurtPlayer = () => {}; walk(r, 60, () => { if (r.boss) r.boss.hp = r.boss.max; }); expect(r.boss).toBeTruthy(); r.phase = "play";
  const left = () => (r.exfil as unknown as { left: number }).left; r.exfil = { x: r.px + 400, y: r.py, left: 12, channel: 0 } as never;
  for (let i = 0; i < 60; i++) { r.boss!.hp = r.boss!.max; r.phase = "play"; r.step(1 / 60, 0, 0, false); } expect(left()).toBeCloseTo(12, 5);
  const plain = walk(night(null), 6); plain.phase = "play"; plain.exfil = { x: plain.px + 400, y: plain.py, left: 12, channel: 0 } as never; for (let i = 0; i < 60; i++) { plain.phase = "play"; plain.step(1 / 60, 0, 0, false); } expect(12 - (plain.exfil as unknown as { left: number }).left).toBeGreaterThan(0.8);
});

test("tonight takes all eight rules in turn, never one twice in a row, and never a card that means nothing", () => {
  const day = (n: number) => O.dayKey(new Date(Date.UTC(2026, 11, 1) + n * 864e5)), list = Array.from({ length: 1600 }, (_, n) => O.tonight(day(n)));
  for (let i = 1; i < list.length; i++) expect(list[i].law, day(i)).not.toBe(list[i - 1].law);
  const start = list.findIndex((_, n) => (Math.floor(Date.parse(day(n) + "T00:00:00Z") / 864e5) % 8) === 0); for (let k = start; k + 8 <= list.length; k += 8) expect(new Set(list.slice(k, k + 8).map((o) => o.law)).size).toBe(8);
  for (const o of list) { expect(o.arcana.length).toBe(1); expect(O.IDLE_CARDS[o.law!]?.includes(o.arcana[0]) ?? false).toBe(false); } expect(O.tonight("2026-12-26")).toEqual(O.tonight("2026-12-26")); expect(new Set(list.map((o) => o.seed)).size).toBe(list.length);
  expect(O.lawsOf(O.lawBits([...LAW_IDS]))).toEqual([...LAW_IDS]); expect([...O.LAW_IDS]).toEqual([...LAW_IDS]); expect(new Set(LAW_IDS.map((id) => O.LAWS[id].name)).size).toBe(8);
});

test("the books: a best of the week, of the day, a sign that burns once, and old saves", () => {
  const p = {} as never as Parameters<typeof bookOrders>[0], r = (score: number, wave: number, met = false) => ({ score, wave, reached: wave, met });
  expect(bookOrders(p, O.oddNight("lives"), r(900, 4))).toEqual({ best: true, first: false }); expect(bookOrders(p, O.oddNight("lives"), r(700, 10, true))).toEqual({ best: false, first: true }); expect(bookOrders(p, O.oddNight("lives"), r(800, 11, true)).first).toBe(false);
  expect(p.odd!.lives).toMatchObject({ score: 900, best: 11, tries: 3 }); expect(p.odd!.lives!.done).toBeGreaterThan(0); expect(p.orders).toBeUndefined();
  bookOrders(p, O.tonight("2026-12-26"), r(500, 3)); bookOrders(p, O.tonight("2026-12-26"), r(400, 5)); expect(p.tonight).toEqual({ day: "2026-12-26", score: 500, wave: 3, tries: 2, days: 1 }); bookOrders(p, O.tonight("2026-12-27"), r(100, 2)); expect(p.tonight).toEqual({ day: "2026-12-27", score: 100, wave: 2, tries: 1, days: 2 });
  bookOrders(p, ordersFor(), r(300, 2)); expect(p.orders).toMatchObject({ score: 300, wave: 2, tries: 1 });
});

// ---- in the game
const KEY = "stray-night-profile-v3", N = "(window.__night)";
async function town(page: Page, odd: Partial<Record<LawId, object>> = {}) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(([k, s]) => { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); if (!sessionStorage.getItem("once")) { sessionStorage.setItem("once", "1"); localStorage.setItem(k, s); } }, [KEY, JSON.stringify({ version: 3, stash: [], caps: 20, runs: 3, bestWave: 6, odd })] as const);
  await page.goto("/night.html", { timeout: 90_000, waitUntil: "domcontentloaded" }); await page.waitForFunction(`(() => { if (${N}?.hub) return true; const b = document.querySelector("#cr-save"); if (b?.offsetParent) b.click(); return false; })()`, undefined, { timeout: 90_000 }); return errors;
}
test("the board in town opens the odd nights; a night begins with its rule, is saved, goes on and lights its sign", async ({ page }) => {
  test.setTimeout(180_000); const errors = await town(page, { dark: { done: 5, score: 10, best: 10, tries: 1 } });
  await page.evaluate(`(() => { const h = ${N}.hub; h.x = h.odd.x; h.y = h.odd.y + 22; })()`); await expect(page.locator("#hub-prompt")).toContainText("1 of 8 signs burn"); await page.keyboard.press("e");
  await expect(page.locator(".ord-board button.lit")).toHaveCount(1); await page.click('[data-ord="week"]'); await expect(page.locator(".orders h2")).toContainText("Same for everyone"); await page.click('[data-ord="day"]'); await expect(page.locator(".orders .eyebrow")).toContainText("TONIGHT"); await page.click('[data-ord="odd"]');
  await page.click('[data-law="lives"]'); await expect(page.locator(".orders h2")).toHaveText("Three Lives"); await page.click("#orders-go"); await page.waitForFunction(`!!${N}.run`, undefined, { timeout: 30_000 });
  expect(await page.evaluate(`[${N}.run.law.main, ${N}.run.hp, ${N}.run.stats.maxHp]`)).toEqual(["lives", 3, 3]); await expect(page.locator("#law")).toContainText("THREE LIVES");
  await page.waitForTimeout(1500); await page.keyboard.press("Escape"); await page.click("#save-quit"); await page.reload({ waitUntil: "domcontentloaded" }); await page.click("#resume-run", { timeout: 60_000 }); await page.waitForFunction(`!!${N}.run`, undefined, { timeout: 60_000 });
  expect(await page.evaluate(`[${N}.run.law?.main, ${N}.run.stats.maxHp]`)).toEqual(["lives", 3]);
  await page.evaluate(`(() => { const r = ${N}.run; r.phase = "play"; r.devSkipWave(9); })()`); await expect(page.locator("#law")).toContainText("DONE", { timeout: 15_000 });
  await page.evaluate(`(() => { const r = ${N}.run; r.hp = 1; r.time += 5; r.enemies = []; for (let i = 0; i < 4; i++) { r.phase = "play"; r.hp = Math.min(r.hp, 1); r.hurtPlayer(50); } })()`);
  await expect.poll(() => page.evaluate(`JSON.parse(localStorage.getItem("${KEY}")).odd?.lives?.done > 0`), { timeout: 30_000 }).toBe(true); // the goal is booked the moment it is reached, its trophy when the night is over
  await expect.poll(() => page.evaluate(`JSON.parse(localStorage.getItem("${KEY}")).feats?.got?.["odd-lives"] > 0`), { timeout: 30_000 }).toBe(true); expect(errors).toEqual([]);
});
for (const [name, width, height] of [["phone on its side", 844, 390], ["phone upright", 390, 844], ["small screen", 1024, 600]] as const) test(`the three pages fit: ${name}`, async ({ page }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width, height }); await town(page); await page.evaluate(`${N}.hub.odd.link.open()`);
  for (const t of ["week", "day", "odd"]) { await page.click(`[data-ord="${t}"]`); await page.waitForTimeout(350);
    const bad = await page.evaluate(() => { const W = innerWidth, out: string[] = [], o = document.querySelector("#overlay")!; for (const e of document.querySelectorAll<HTMLElement>(".orders button, .orders h2, .orders .lede, .ord-goal, .ord-board b")) { const r = e.getBoundingClientRect(); if (!r.width) continue; if (r.left < -1 || r.right > W + 1) out.push(`${e.className || e.textContent?.slice(0, 20)} ${Math.round(r.left)}-${Math.round(r.right)}`); } const go = document.querySelector("#orders-go")!; go.scrollIntoView({ block: "nearest" }); const g = go.getBoundingClientRect(); if (g.bottom > innerHeight + 1 || g.top < -1) out.push("go is not reachable"); if (o.scrollWidth > W + 1) out.push("wider than the screen"); return out; }); expect(bad, t).toEqual([]); }
});
