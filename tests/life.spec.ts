import { test, expect, type Page } from "@playwright/test";

// Weather, animals and quiet sound of the open world (src/night/game/life.ts, gfx/skies.ts, core/soundscape.ts).
// Behaviour is driven by calling the system's own step() by hand, so nothing here depends on how fast the machine draws.
// One page serves all tests: each goes where it needs to be, and loading the town is by far the dearest part.
type Bird = { mode: string; x: number; y: number };
type Resident = { x: number; y: number; awake: boolean; birds?: Bird[]; all?: { mode: string }[]; dots?: unknown[]; k: unknown; constructor: { name: string } };
type Life = {
  still: number; cost: number; residents: Resident[]; air: { beds: Map<string, unknown> };
  sky: { place: string; w: Float32Array; aurora: number; dance: number; rain: number; star: unknown; shore(x: number, y: number): number };
  step(dt: number): void; noise(x: number, y: number, reach: number): void;
};
type Town = { x: number; y: number; life: Life; skate: { sound: { enabled: boolean; line: unknown } | null } };
type Win = { __town: Town; __go(tx: number, ty: number, seconds: number): void; __sounds: number };

const REGIONS: [string, number, number][] = [
  ["town", 128, 134], ["frost", 36, 56], ["springs", 118, 43], ["graves", 214, 52], ["woods", 33, 122], ["heights", 226, 121], ["meadow", 27, 224], ["beach", 112, 214], ["marsh", 210, 198],
];

let page: Page; const errors: string[] = [];
test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000); page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140/, () => {}); // no live reload: a file saved meanwhile must not restart the page
  await page.addInitScript(() => {
    localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0.0001, musicVol: 0 }));
    const w = window as unknown as Win, start = AudioBufferSourceNode.prototype.start; w.__sounds = 0;
    AudioBufferSourceNode.prototype.start = function (...a: [number?, number?, number?]) { w.__sounds++; return start.apply(this, a); };
  });
  await page.goto("/night.html?undercity=", { timeout: 200_000 });
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 }); // first visit: the town opens once the Stray is saved
  await page.click("#cr-save");
  await page.waitForFunction(() => !!(window as unknown as { __night?: { hub: unknown } }).__night?.hub, null, { timeout: 90_000 });
  await expect(page.locator("#hubhud")).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => {
    const w = window as unknown as Win; w.__town = (window as unknown as { __night: { hub: Town } }).__night.hub;
    // Stand somewhere and let `seconds` pass for the animals and the weather.
    w.__go = (tx, ty, seconds) => { const h = w.__town; h.x = tx * 16; h.y = ty * 16; for (let i = 0; i < seconds * 30; i++) h.life.step(1 / 30); };
  });
});
test.afterAll(() => page?.close());
test.afterEach(() => { expect(errors.splice(0)).toEqual([]); });

test("every region has its own air and its own residents, and nothing breaks on the way", async () => {
  for (const [air, x, y] of REGIONS) {
    const got = await page.evaluate(([x, y]) => { const w = window as unknown as Win, l = w.__town.life; w.__go(x, y, 9); let sum = 0; for (const v of l.sky.w) sum += v; return { place: l.sky.place, sum, awake: l.residents.filter((r) => r.awake && r.constructor.name !== "Smoke").length }; }, [x, y] as [number, number]);
    expect(got.place).toBe(air); expect(got.sum).toBeGreaterThan(0.95); expect(got.sum).toBeLessThan(1.05); expect(got.awake, air).toBeGreaterThan(0);
    await page.waitForTimeout(350); // and let it be drawn as well
  }
 
});

test("pigeons mind a slow walker little, a skater a lot, and a loud noise most of all", async () => {
  const got = await page.evaluate(() => {
    const w = window as unknown as Win, l = w.__town.life, flock = () => l.residents.filter((r) => r.birds && r.birds.length === 9)[0], up = () => flock().birds!.filter((b) => b.mode === "fly").length;
    const calm = () => { w.__go(140, 160, 8); w.__go(128, 146, 1); l.sky.rain = 0.3; for (const b of flock().birds!) Object.assign(b, { mode: "ground", z: 0, y: flock().y, sy: flock().y }); };
    const pass = (v: number) => { const f = flock(), h = w.__town; calm(); h.x = f.x - 150; h.y = f.y + 30; l.step(1 / 30); let most = 0; for (let t = 0; t < 300 / v; t += 1 / 30) { h.x += v / 30; l.step(1 / 30); most = Math.max(most, up()); } return most; };
    const slow = pass(40), fast = pass(230); calm(); const f = flock(); l.noise(f.x, f.y, 200); return { slow, fast, noise: up() };
  });
  expect(got.fast).toBeGreaterThan(got.slow); expect(got.noise).toBe(9);
});

test("the rabbits vanish into their burrow when somebody runs at them, and come out again", async () => {
  const got = await page.evaluate(() => {
    const w = window as unknown as Win, l = w.__town.life, r = l.residents.find((q) => q.constructor.name === "Rabbits")!, tx = r.x / 16, ty = r.y / 16, out = () => r.all!.filter((q) => q.mode !== "in").length;
    w.__go(tx + 14, ty - 8, 2); const before = out(); const h = w.__town;
    for (let i = 0; i < 40; i++) { h.x += (r.x - h.x) * 0.12; h.y += (r.y - h.y) * 0.12; l.step(1 / 30); } for (let i = 0; i < 40; i++) l.step(1 / 30);
    const scared = out(); w.__go(tx + 14, ty - 8, 25); return { before, scared, later: out() };
  });
  expect(got.before).toBe(5); expect(got.scared).toBe(0); expect(got.later).toBeGreaterThan(2);
});

test("the rare moments wait for somebody who stands still, and stay where they belong", async () => {
  const got = await page.evaluate(() => {
    const w = window as unknown as Win, l = w.__town.life, deep = l.residents.find((q) => q.dots)!;
    // The other tests share this town: nothing of theirs may still be dancing, falling or resting.
    l.sky.dance = l.sky.aurora = l.still = 0; l.sky.star = null; for (const r of l.residents as unknown as { rest?: number }[]) if (typeof r.rest === "number") r.rest = 0;
    w.__go(36, 56, 5); const early = l.sky.aurora; w.__go(36, 56, 14); const lights = l.sky.aurora; w.__go(214, 52, 8); const away = l.sky.aurora;
    w.__go(123.8, 229, 6); const none = deep.k as number; w.__go(123.8, 229, 9); const swims = deep.k as number; w.__go(123.8, 229, 30); const again = deep.k as number;
    w.__go(27, 232, 1); l.still = 0; l.sky.star = null; w.__go(27, 232, 5); const wish = !!l.sky.star; w.__go(27, 232, 6); return { wish, star: !!l.sky.star, early, lights, away, none, swims, again };
  });
  expect(got.early).toBe(0); expect(got.lights).toBeGreaterThan(0.6); expect(got.away).toBeLessThan(0.02);
  expect(got.none).toBe(-1); expect(got.swims).toBeGreaterThan(0); expect(got.again).toBe(-1); expect(got.wish).toBe(false); expect(got.star).toBe(true);
});

test("with the sound off nothing is played; with it on, each place brings its own bed", async () => {
  const off = await page.evaluate(() => { const w = window as unknown as Win; w.__sounds = 0; w.__go(112, 218, 6); w.__go(33, 122, 6); return { sounds: w.__sounds, beds: w.__town.life.air.beds.size }; });
  expect(off).toEqual({ sounds: 0, beds: 0 });
  await page.evaluate(() => { (window as unknown as Win).__town.skate.sound!.enabled = true; }); await page.mouse.click(640, 500); // a click wakes the sound, in the town as well as in a run
  const on = await page.evaluate(async () => {
    const w = window as unknown as Win, s = w.__town.skate.sound!; for (let i = 0; i < 200 && !s.line; i++) await new Promise((ok) => setTimeout(ok, 50)); w.__go(112, 218, 6); // the browser wakes its sound a moment after the click
    const beds = [...w.__town.life.air.beds.keys()]; s.enabled = false;
    w.__sounds = 0; w.__go(210, 198, 6); return { beds, after: w.__sounds };
  });
  expect(on.beds).toContain("sea"); expect(on.beds).toContain("wind"); expect(on.after).toBe(0);
});

test("all of it together stays cheap", async () => {
  const out: Record<string, number> = {};
  for (const [air, x, y] of [REGIONS[0], REGIONS[6], REGIONS[8]]) {
    await page.evaluate(([x, y]) => (window as unknown as Win).__go(x, y, 1), [x, y] as [number, number]); await page.waitForTimeout(2500);
    out[air] = await page.evaluate(() => new Promise<number>((ok) => {
      const l = (window as unknown as { __town: { life: Record<string, (...a: unknown[]) => unknown> } }).__town.life, names = ["step", "floor", "things", "lights", "glow"]; let sum = 0; const all: number[] = [];
      for (const k of names) { const f = l[k]; l[k] = function (this: unknown, ...a: unknown[]) { const t = performance.now(), r = f.apply(l, a); sum += performance.now() - t; return r; }; }
      const tick = () => { all.push(sum); sum = 0; if (all.length < 300) requestAnimationFrame(tick); else { for (const k of names) delete l[k]; ok(all.sort((a, b) => a - b)[150]); } }; requestAnimationFrame(tick); // the middle one: a frame in which another program had the processor says nothing
    }));
  }
  console.log("life, ms in the middle one of 300 frames:", JSON.stringify(out)); for (const k in out) expect(out[k], k).toBeLessThan(5); // the aim is 1.5 on a free machine; the tests often share theirs
 
});
