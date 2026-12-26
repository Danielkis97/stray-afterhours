import { expect, test, type Page } from "@playwright/test";
// The van and the lifts (src/night/game/getaway): they are a show. When somebody is home, and what the night was worth, is
// decided as quickly as ever and stands in the save before the show is over.
const N = "(window.__night)";
test.setTimeout(150_000);
async function open(page: Page) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140|:3150|:3181/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html", { timeout: 90_000, waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 90_000 }); return errors;
}

test("somebody gets out: three seconds in the circle, the save at once, the last page after the van is gone", async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(`${N}.startRun()`); await page.waitForFunction(`${N}.run && ${N}.run.phase === "play" && ${N}.run.time > 0.2`, undefined, { timeout: 20_000 });
  const r = await page.evaluate(async () => {
    const run = (window as unknown as { __night: { run: Record<string, any> } }).__night.run, said: string[] = [], next = () => new Promise((f) => requestAnimationFrame(f)), saved = () => JSON.parse(localStorage.getItem("stray-night-profile-v3")!), play = run.sound.play.bind(run.sound);
    run.sound.play = (c: string) => { said.push(c); play(c); }; run.hurtPlayer = () => {}; run.xp = -1e9; run.score = 50000; run.caps = 60; const was = saved().caps as number; run.devSkipWave(5); for (const s of ["drones", "neonbeam"]) run.devSetSkill(s, 5);
    const left = run.exfil.left as number, busy = () => { if (run.phase === "levelup") run.choose(0); if (run.phase === "arcana") run.chooseArcana(0); };
    while (45 - run.exfil.left < 2) { busy(); run.px = run.exfil.x + 80; run.py = run.exfil.y; await next(); } run.exfil.channel = 0; const from = run.time as number;
    while (run.phase !== "extracted") { busy(); run.px = run.exfil.x + 8; run.py = run.exfil.y + 6; await next(); } const took = run.time - from, clock = run.time as number, at = performance.now(), end = () => !!document.querySelector(".end-screen");
    run.beams.push({ pts: [{ x: run.px, y: run.py }, { x: run.px + 90, y: run.py }], life: 0.3, max: 0.3, color: "#fff", width: 9 }); run.rings.push({ x: run.px, y: run.py, r: 9, max: 90, speed: 200, damage: 0, el: null, color: "#fff", hit: new Set(), knock: 0, width: 4 });
    await next(); await next(); const caps = saved().caps - was, how = saved().history[0], early = end(); while (performance.now() - at < 900) await next(); const clockSays = document.getElementById("wave-left")!.textContent, tip = !document.getElementById("coach")!.classList.contains("hidden"), air = run.beams.length + run.rings.length; while (!end() && performance.now() - at < 6000) await next();
    return { left, took, caps, how: how.how, time: how.time, clock, early, clockSays, tip, air, wait: performance.now() - at, stood: run.time === clock, said: said.filter((c) => /van|honk/.test(c)) };
  });
  expect(r.left).toBe(45); expect(r.took).toBeGreaterThan(2.9); expect(r.took).toBeLessThan(3.2);
  expect(r.caps, "caps and pay are in the save two pictures later").toBeGreaterThanOrEqual(160); expect(r.how).toBe("extracted"); expect(r.time).toBe(Math.round(r.clock)); expect(r.stood, "the clock of the night stands still during the show").toBe(true);
  expect(r.clockSays, "the van does not wait any more").toBe("ON THE WAY HOME"); expect(r.tip, "nor does anybody explain how to get in").toBe(false); expect(r.air, "no beam hangs over the empty street").toBe(0);
  expect(r.early).toBe(false); expect(r.wait).toBeGreaterThan(1900); expect(r.wait).toBeLessThan(4000);
  expect(r.said).toEqual(["c:vancome", "honk", "c:vandoor", "c:vanshut", "c:vango"]); await expect(page.locator("#overlay")).toContainText("EXTRACTED"); expect(errors).toEqual([]);
});

test("the show only watches: a night with it and one without are the same night, and a missed van leaves alone", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(async () => {
    const P = "/src/night/", { Run } = await import(/* @vite-ignore */ P + "game/run.ts"), { Getaway, HOME_SECONDS } = await import(/* @vite-ignore */ P + "game/getaway.ts"), { speciesAtlas } = await import(/* @vite-ignore */ P + "gfx/species.ts");
    const c = document.createElement("canvas").getContext("2d")!, STEP = 1 / 60;
    const night = (watched: boolean, miss: boolean, stage = "city") => {
      const run = new Run("cat", {}, 11, 1, [], [], stage), said: string[] = [], ride = watched ? new Getaway(run, { onScreen: () => true, ox: 0, oy: 0 }) : null; run.sound = watched ? { play: (s: string) => said.push(s), at: null } : null; let on = false, lights = 0, drawn = 0;
      if (stage === "city") run.devSkipWave(5); else run.exfil = { x: run.px - 60, y: run.py, left: Infinity, channel: 0 };  const own = run.exfil;
      const look = () => { if (!ride) return; on = ride.step(STEP) || on; ride.ground(c, (v: number) => v, (v: number) => v); ride.objects((_: number, d: () => void) => { drawn++; d(); }, c, (v: number) => v, (v: number) => v, run.time, () => {}, () => speciesAtlas("cat")); const l: unknown[] = []; ride.lights(l); lights = Math.max(lights, l.length); };
      for (let i = 0; i < 60 * 14 && run.phase !== "extracted"; i++) { if (run.phase === "levelup") run.choose(0); if (run.phase === "arcana") run.chooseArcana(0); run.hp = run.stats.maxHp; if (miss && stage === "city" && i === 120) run.exfil.left = 0.3; const x = run.exfil; let mx = 0, my = 0; if (x && !miss && i > 110) { const d = Math.hypot(x.x - run.px, x.y - run.py); if (d > 6) { mx = (x.x - run.px) / d; my = (x.y - run.py) / d; } } if (!run.exfil && miss && stage !== "city") break; if (miss && stage !== "city" && i === 200) run.exfil = null; run.step(STEP, mx, my, false); look(); }
      const key = [run.phase, run.tick, run.time.toFixed(4), run.score, run.kills, run.px, run.py, run.hp, run.xp, run.caps, run.pickups.length, run.enemies.length, run.rng.next()].join(); for (let i = 0; i < 150; i++) look();
      return { key, phase: run.phase, said: said.filter((s) => /van|lift|honk/.test(s)), on, lights, drawn, still: ride?.home ?? 0, gone: !own || run.exfil === null };
    };
    return { HOME_SECONDS, a: night(true, false), b: night(false, false), miss: night(true, true), miss2: night(false, true), lift: night(true, false, "depths"), lift2: night(false, false, "depths"), up: night(true, true, "depths") };
  });
  expect(r.a.key).toBe(r.b.key); expect(r.miss.key).toBe(r.miss2.key); expect(r.lift.key).toBe(r.lift2.key);
  expect(r.a.phase).toBe("extracted"); expect(r.a.on).toBe(true); expect(r.a.lights).toBeGreaterThan(2); expect(r.a.said).toEqual(["c:vancome", "honk", "c:vandoor", "c:vanshut", "c:vango"]);
  expect(r.miss.phase).toBe("play"); expect(r.miss.gone).toBe(true); expect(r.miss.on, "nobody was taken along").toBe(false); expect(r.miss.said).toEqual(["c:vancome", "honk", "c:vango"]);
  expect(r.lift.phase).toBe("extracted"); expect(r.lift.said).toEqual(["c:liftcome", "c:liftgate", "c:liftshut", "c:liftgo"]); expect(r.up.said).toEqual(["c:liftcome", "c:liftgo"]);
});

test("a van that waits longer comes just as quickly: the thirteen seconds of the keepsake are at the end", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(async () => {
    const P = "/src/night/", { Run } = await import(/* @vite-ignore */ P + "game/run.ts"), { Getaway } = await import(/* @vite-ignore */ P + "game/getaway.ts"), out: number[][] = [];
    for (const more of [0, 13]) {
      const run = new Run("cat", {}, 11, 1), ride = new Getaway(run, { onScreen: () => true, ox: run.px - 320, oy: 0 }); run.xp = -1e9; run.hurtPlayer = () => {}; ride.step(1 / 60); run.devSkipWave(5); run.exfil.left += more; const far: number[] = [];
      for (let i = 0; i < 130; i++) { run.step(1 / 60, 0, 0, false); ride.step(1 / 60); if (i % 60 === 0 || i === 120) { const l: { x: number; r: number }[] = []; ride.lights(l); far.push(Math.round((l.find((q) => q.r === 40)?.x ?? -1e6) - 42 - run.exfil.x)); } } out.push(far);
    } return out;
  });
  expect(r[0][2], "after two seconds it stands at its place").toBe(0); expect(r[1]).toEqual(r[0]);
});
