import { test, expect, type Page } from "@playwright/test";

// What one can use out in the open world (game/spots): signs, hints, stamps, seats, lanterns, stones, telescope, toys.
// Everything waits for a state and never for a time: the machine may be busy.
type Spot = { id: string; kind: string; region: string; x: number; y: number; n?: number; name?: string; hint?: string };
type World = { stamps: string[]; toys: string[]; lit: string[]; seen: string[]; notes?: string[]; tags: Record<string, number> };
type Hub = {
  x: number; y: number; spots: Spot[]; stations: { id: string; x: number; y: number; hint?: string }[]; nearSpot: { id: string; kind?: string; name: string; use: string; hint: string } | null; near: { id: string } | null;
  spotter: { rest: { kind: string } | null; lens: { x: number; y: number } | null; host: { world(): World } };
};
const hubOf = "(window.__night.hub)";
const KEY = "stray-night-profile-v3";
const SLOW = { timeout: 45_000 };
test.setTimeout(240_000);

async function enter(page: Page, world?: Partial<World>) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140/, () => {}); // nobody else's save reloads this page
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 });
  // On a phone everything is tapped: a click would count as a mouse, and the signs would show keys.
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.tap("#cr-save"); else await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible(SLOW);
  if (world) await page.evaluate(([h, w]) => Object.assign((eval(h as string) as Hub).spotter.host.world(), w), [hubOf, world] as const);
  return errors;
}
const saved = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).world as World, KEY);
/** Stands the Stray in front of a spot (or a station) and waits until the game has noticed. */
async function stand(page: Page, find: { kind?: string; region?: string; id?: string; n?: number }, dy = 8) {
  const id = await page.evaluate(([h, f, d]) => {
    const hub = eval(h as string) as Hub, q = f as { kind?: string; region?: string; id?: string; n?: number };
    const s = hub.spots.find((p) => (!q.kind || p.kind === q.kind) && (!q.region || p.region === q.region) && (!q.id || p.id === q.id) && (q.n === undefined || p.n === q.n)) ?? hub.stations.find((p) => p.id === q.id);
    if (!s) return ""; hub.x = s.x; hub.y = s.y + (d as number); return s.id;
  }, [hubOf, find, dy] as const);
  expect(id, `there is a place for ${JSON.stringify(find)}`).not.toBe("");
  await page.waitForFunction(([h, want]) => { const hub = eval(h) as Hub; return hub.nearSpot?.id === want || hub.near?.id === want; }, [hubOf, id] as const, SLOW);
  return id;
}
const state = <T>(page: Page, js: string) => page.evaluate(([h, j]) => { const hub = eval(h); return Function("hub", `return (${j})`)(hub); }, [hubOf, js] as const) as Promise<T>;

test("every place and every station explains itself in one plain sentence", async ({ page }) => {
  const errors = await enter(page);
  const bad = await page.evaluate((h) => { const hub = eval(h) as Hub; return { silent: hub.spots.filter((s) => !s.hint || !s.name).map((s) => s.id), kinds: [...new Set(hub.spots.map((s) => s.kind))], mute: hub.stations.filter((s) => !s.hint && s.id !== "statue").map((s) => s.id), stamps: new Set(hub.spots.filter((s) => s.kind === "stamp").map((s) => s.region)).size, toys: new Set(hub.spots.filter((s) => s.kind === "toy").map((s) => s.n)).size }; }, hubOf);
  expect(bad.silent).toEqual([]); expect(bad.mute).toEqual([]);
  expect(bad.stamps).toBe(13); expect(bad.toys).toBe(16);
  for (const k of ["stamp", "toy", "sit", "read", "soak", "lantern", "bell", "shroom", "telescope", "campfire", "tag", "snowman", "bottle", "food", "beacon", "cauldron", "boards"]) expect(bad.kinds, k).toContain(k);
  expect(errors).toEqual([]);
});

test("no house stands across a way", async ({ page }) => {
  await page.goto("/night.html");
  const bad = await page.evaluate(async () => {
    const at = (f: string) => import(/* @vite-ignore */ f), { generateHub } = await at("/src/night/world/hub.ts"), { Collision } = await at("/src/night/world/collision.ts"), { T, MAP_W } = await at("/src/night/world/map.ts");
    const m = generateHub().map, g = new Collision(m), way = new Set([T.Bridge, T.Path]), R = 13, out: string[] = [];
    const isWay = (x: number, y: number) => way.has(m.tiles[(y >> 1) * MAP_W + (x >> 1)]);
    for (const q of m.props) {
      const w = q.w ?? q.r * 2, h = q.h ?? q.r; if (!w || !h || w < 10) continue;
      const box = [q.x - w / 2, q.y - h, q.x + w / 2, q.y], c0 = Math.floor(q.x / 8), r0 = Math.floor((q.y - h / 2) / 8); let on = 0;
      for (let y = box[1]; y <= box[3]; y += 6) for (let x = box[0]; x <= box[2]; x += 6) if (isWay(Math.floor(x / 8), Math.floor(y / 8))) on++;
      if (on < 2) continue;
      // How many pieces is the way in, with it and without it?
      const pieces = (without: boolean) => {
        const seen = new Set<number>(), open = (cx: number, cy: number) => { const x = cx * 8 + 4, y = cy * 8 + 4; return without && x >= box[0] - 6 && x <= box[2] + 6 && y >= box[1] - 6 && y <= box[3] + 6 || !g.circleBlocked(x, y, 5); }; let n = 0;
        for (let y = r0 - R; y <= r0 + R; y++) for (let x = c0 - R; x <= c0 + R; x++) {
          if (seen.has(y * 4096 + x) || !isWay(x, y) || !open(x, y)) continue; let size = 0; const todo = [[x, y]]; seen.add(y * 4096 + x);
          while (todo.length) { const [a, b] = todo.pop()!; if (isWay(a, b)) size++; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + u, Y = b + v, j = Y * 4096 + X; if (Math.abs(X - c0) > R || Math.abs(Y - r0) > R || seen.has(j) || !open(X, Y)) continue; seen.add(j); todo.push([X, Y]); } }
          if (size > 12) n++;
        }
        return n;
      };
      if (pieces(false) > pieces(true)) out.push(`${q.kind} at ${(q.x / 16).toFixed(1)}, ${(q.y / 16).toFixed(1)}`);
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test("the first time is a big card, afterwards the sentence stays small", async ({ page }) => {
  const errors = await enter(page), pr = page.locator("#hub-prompt");
  await stand(page, { id: "portal" }, 12);
  await expect(pr).toContainText("up into the city", SLOW);
  await expect(pr).toHaveClass(/first/, SLOW);
  await expect.poll(async () => (await saved(page)).seen, SLOW).toContain("hint:portal");
  await stand(page, { kind: "stamp", region: "plaza" });
  await expect(pr).toContainText("Stamp post", SLOW);
  await stand(page, { id: "portal" }, 12);
  await expect(pr).toContainText("up into the city", SLOW);
  await expect(pr).not.toHaveClass(/first/);
  await expect(pr.locator("small")).not.toBeEmpty();
  expect(errors).toEqual([]);
});

test("a stamp goes into the passport and stays there", async ({ page }) => {
  const errors = await enter(page);
  await stand(page, { kind: "stamp", region: "plaza" });
  await page.keyboard.press("e");
  await expect(page.locator(".passport")).toBeVisible(SLOW);
  await expect(page.locator(".passport")).toContainText("1 / 13 STAMPS");
  await expect(page.locator(".pp-stamp")).toHaveClass(/on/);
  await expect(page.locator(".pp-tabs button")).toHaveCount(13);
  await page.click('.pp-tabs [data-page="beach"]');
  await expect(page.locator(".pp-page h2")).toHaveText("Glimmer Beach");
  await expect(page.locator(".pp-stamp")).not.toHaveClass(/on/);
  await page.click("#close");
  await expect(page.locator(".passport")).toBeHidden();
  expect((await saved(page)).stamps).toEqual(["plaza"]);
  await page.reload({ timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.locator("#hub-passport")).toBeVisible({ timeout: 90_000 });
  await page.click("#hub-passport");
  await expect(page.locator(".passport")).toContainText("1 / 13 STAMPS", SLOW);
  expect(errors).toEqual([]);
});

test("sit down, and get up by walking on", async ({ page }) => {
  const errors = await enter(page);
  await stand(page, { kind: "sit", region: "plaza" });
  const from = await state<number[]>(page, "[hub.x, hub.y]");
  await page.keyboard.press("e");
  await expect.poll(() => state(page, "hub.spotter.rest?.kind ?? null"), SLOW).toBe("sit");
  await expect(page.locator("#hub-prompt")).toContainText("Get up", SLOW);
  await page.keyboard.down("s");
  await expect.poll(() => state(page, "hub.spotter.rest"), SLOW).toBeNull();
  await page.keyboard.up("s");
  const to = await state<number[]>(page, "[hub.x, hub.y]");
  expect(Math.hypot(to[0] - from[0], to[1] - from[1])).toBeLessThan(400); // back on the ground where one came from, not somewhere else
  expect(errors).toEqual([]);
});

test("nine lanterns change the valley, and it stays changed", async ({ page }) => {
  const errors = await enter(page, { lit: ["0", "1", "2", "3", "4", "5", "6", "7"] });
  await stand(page, { kind: "lantern", n: 8 });
  await page.keyboard.press("e");
  await expect.poll(async () => (await saved(page)).lit, SLOW).toContain("8");
  await expect.poll(async () => (await saved(page)).lit, SLOW).toContain("valley");
  await page.reload({ timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 90_000 });
  expect(await state<string[]>(page, "hub.spotter.host.world().lit")).toHaveLength(10);
  expect(errors).toEqual([]);
});

test("an old stone can be read, and is remembered", async ({ page }) => {
  const errors = await enter(page);
  await stand(page, { kind: "read", region: "graves" });
  await page.keyboard.press("e");
  const card = page.locator("#hub-read");
  await expect(card).toBeVisible(SLOW);
  await expect(card).toHaveClass(/stone/);
  expect(((await card.innerText()) ?? "").trim().length).toBeGreaterThan(20);
  await expect.poll(async () => ((await saved(page)).notes ?? []).filter((n) => n.startsWith("grave:")).length, SLOW).toBe(1);
  await stand(page, { id: "portal" }, 12); // walking away closes it
  await expect(card).toBeHidden(SLOW);
  expect(errors).toEqual([]);
});

test("the telescope: look up, look around, step back", async ({ page }) => {
  const errors = await enter(page);
  await stand(page, { kind: "telescope" });
  await page.keyboard.press("e");
  await expect.poll(() => state(page, "!!hub.spotter.lens"), SLOW).toBe(true);
  await expect(page.locator("#hub-prompt")).toContainText("Step back", SLOW);
  const at = await state<number[]>(page, "[hub.spotter.lens.x, hub.x]");
  await page.keyboard.down("d");
  await expect.poll(async () => (await state<number>(page, "hub.spotter.lens.x")) > at[0] + 5, SLOW).toBe(true);
  await page.keyboard.up("d");
  expect(await state<number>(page, "hub.x")).toBeCloseTo(at[1], 0); // the eye wanders, the Stray stands still
  await page.keyboard.press("e");
  await expect.poll(() => state(page, "hub.spotter.lens"), SLOW).toBeNull();
  expect(errors).toEqual([]);
});

test("a lost toy is found once and then lies in the Shelter garden", async ({ page }) => {
  const errors = await enter(page);
  await stand(page, { kind: "toy", n: 0 });
  await page.keyboard.press("e");
  await expect(page.locator("#hub-read")).toBeVisible(SLOW);
  await expect.poll(async () => (await saved(page)).toys, SLOW).toEqual(["0"]);
  await expect.poll(() => state(page, "hub.nearSpot?.kind === 'toy'"), SLOW).toBe(false);
  await page.keyboard.press("e");
  expect((await saved(page)).toys).toEqual(["0"]);
  expect(errors).toEqual([]);
});

test("a save from before the open world keeps everything it had", async ({ page }) => {
  const errors = await enter(page);
  const before = await page.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); delete p.world; p.caps = 4321; localStorage.setItem(k, JSON.stringify(p)); return { name: p.characters[0].name, n: p.characters.length }; }, KEY);
  await page.reload({ timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 90_000 });
  await stand(page, { kind: "stamp", region: "plaza" });
  await page.keyboard.press("e");
  await expect(page.locator(".passport")).toContainText("1 / 13 STAMPS", SLOW);
  const after = await page.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); return { name: p.characters[0].name, n: p.characters.length, caps: p.caps, stamps: p.world.stamps }; }, KEY);
  expect(after).toEqual({ ...before, caps: 4321, stamps: ["plaza"] });
  expect(errors).toEqual([]);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("a tap on the line at the bottom does what the key does", async ({ page }) => {
    const errors = await enter(page), pr = page.locator("#hub-prompt");
    await stand(page, { kind: "stamp", region: "plaza" });
    await expect(pr).toContainText("TAP", SLOW);
    const box = (await pr.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390); expect(box.y + box.height).toBeLessThanOrEqual(844);
    await pr.tap();
    await expect(page.locator(".passport")).toBeVisible(SLOW);
    const book = (await page.locator(".passport").boundingBox())!;
    expect(book.x).toBeGreaterThanOrEqual(0); expect(book.x + book.width).toBeLessThanOrEqual(390);
    expect(errors).toEqual([]);
  });
});
