import { test, expect, type Page } from "@playwright/test";

// How enemies and heroes move in the picture (game/foeview, gfx/fallen, gfx/hero). Looks only: the last test holds the rules to that.
const N = "(window.__night)";
test.setTimeout(120_000);
async function open(page: Page) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 90_000 });
  return errors;
}

test("a street enemy crouches while it aims, strikes when the blow leaves, and its legs follow the ground", async ({ page }) => {
  const errors = await open(page);
  const out = await page.evaluate(async () => {
    const P = "/src/night/", { FoeView, WINDS } = await import(P + "game/foeview.ts"), { ENEMIES } = await import(P + "data/content.ts"), { foeSprite } = await import(P + "gfx/enemies.ts");
    const foe = (kind: string, more = {}) => ({ id: 1, kind, x: 0, y: 0, vx: 0, vy: 0, r: 8, t: 0, cd: 3, state: 0, tell: false, freeze: 0, stun: 0, anim: 0, def: ENEMIES[kind], ...more });
    const wrong: string[] = [];
    for (const kind of Object.keys(WINDS)) {
      const w = WINDS[kind], n = foeSprite(kind, false, 0).atk?.length ?? 0, v = new FoeView(), e = foe(kind) as Record<string, any>, seen: number[] = []; let now = 0;
      const look = (dt: number) => { now += dt; v.look(e, now, 999, 0); return v.pose(e, now, n); };
      if (n < 4) { wrong.push(kind + " has no strip"); continue; }
      if (look(0.02) !== -1) wrong.push(kind + " poses while walking");
      e.tell = true; e.state = w.state ?? 0;
      for (const q of [1, 0.5, 0.02]) { e[w.on] = w.from * q; seen.push(look(0.1)); }
      const hit = n >= 6 ? 3 : n - 2;
      if (seen.some((f, i) => f < 0 || f >= hit || (i && f < seen[i - 1]))) wrong.push(kind + " aims " + seen);
      e.tell = false; e.state = w.go ?? 0; e[w.on] = w.on === "cd" ? 3 : 0;
      if (look(0.02) !== hit) wrong.push(kind + " does not strike");
      if (w.go) { for (let i = 0; i < 5; i++) if (look(0.1) !== hit) wrong.push(kind + " lets go in the charge"); }
      else { look(0.4); if (v.pose(e, now, n) !== -1) wrong.push(kind + " never comes to rest"); }
    }
    // Legs: twice the way is twice the steps; standing is standing; being knocked back is no walking.
    const steps = (per: number, more = {}) => { const v = new FoeView(), e = foe("slinger", more); let now = 0; v.look(e, now, 999, 0); const a = v.step(e); for (let i = 0; i < 60; i++) { e.x += per; now += 1 / 60; v.look(e, now, 999, 0); } return [v.step(e) - a, v.rests(e)] as [number, boolean]; };
    const slow = steps(0.4), quick = steps(0.8), still = steps(0), shoved = steps(2, { vx: 120 });
    const v = new FoeView(), rat = foe("rat"); v.look(rat, 0, 999, 0); v.look(rat, 0.05, 999, 0); const calm = v.pose(rat, 0.05, 4); v.look(rat, 0.1, 9, 0); const bite = v.pose(rat, 0.1, 4);
    const ice = foe("officer", { state: 2, t: 0.3, tell: true, freeze: 1 }), w2 = new FoeView(); w2.look(ice, 0, 9, 0); w2.look(ice, 0.05, 9, 0);
    return { wrong, slow, quick, still, shoved, calm, bite, frozen: w2.pose(ice, 0.05, 6) };
  });
  expect(out.wrong).toEqual([]);
  expect(out.quick[0] / out.slow[0]).toBeCloseTo(2, 1); expect(out.slow[1]).toBe(false);
  expect(out.still).toEqual([0, true]); expect(out.shoved[0]).toBe(0);
  expect(out.calm).toBe(-1); expect(out.bite).toBe(0); expect(out.frozen).toBe(-1);
  expect(errors).toEqual([]);
});

test("four ways to fall look like four different ends, and every one of them is gone when it is over", async ({ page }) => {
  await open(page);
  const out = await page.evaluate(async () => {
    const P = "/src/night/", { drawFallen, wash } = await import(P + "gfx/fallen.ts"), { foeSprite } = await import(P + "gfx/enemies.ts"), s = foeSprite("slinger", false, 0), im = s.frames[0];
    const shot = (how: string, k: number) => { const cv = document.createElement("canvas"); cv.width = 160; cv.height = 120; const c = cv.getContext("2d", { willReadFrequently: true })!; drawFallen(c, 80, 90, { img: im, pale: wash(im, "#fff6ea", 0.95), dark: wash(im, "#17100f", 0.84), tint: wash(im, "#4aa03a", 0.62), ax: s.ax, ay: s.ay, w: s.w, h: s.h, top: s.top ?? s.ay, wide: s.wide ?? s.w }, k, 1, how, 1, 0, 0.5); const d = c.getImageData(0, 0, 160, 120).data; let ink = 0, h = 0; for (let i = 0; i < d.length; i += 4) { ink += d[i + 3]; h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 3]) | 0; } return { ink, h, alpha: c.globalAlpha }; };
    return ["hit", "frost", "fire", "toxic"].map((how) => ({ how, mid: shot(how, 0.5), end: shot(how, 0.995) }));
  });
  expect(new Set(out.map((o) => o.mid.h)).size).toBe(4);
  for (const o of out) { expect(o.mid.ink, o.how).toBeGreaterThan(20000); expect(o.end.ink, o.how).toBeLessThan(o.mid.ink * 0.12); expect(o.mid.alpha).toBe(1); }
});

test("drawing a run leaves its rules alone: watched or not, the same night ends the same", async ({ page }) => {
  const errors = await open(page);
  const out = await page.evaluate(async () => {
    const P = "/src/night/", { Run } = await import(P + "game/run.ts"), { FoeView } = await import(P + "game/foeview.ts");
    const play = (watch: boolean) => {
      const r = new Run("cat", {}, 77, 1), v = new FoeView(); let poses = 0;
      for (let i = 0; i < 60 * 45; i++) {
        while (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0);
        r.hp = r.stats.maxHp; r.step(1 / 60, Math.sin(i / 90), Math.cos(i / 70), i % 200 === 0);
        if (watch) for (const e of r.enemies) { v.look(e, r.time, r.px, r.py); if (v.pose(e, r.time, 4) >= 0) poses++; }
      }
      return { sum: [r.px, r.py, r.kills, r.score, r.enemies.length, r.enemies.reduce((a: number, e: any) => a + e.x + e.y + e.hp, 0)], poses, falls: r.kills };
    };
    return [play(false), play(true)];
  });
  expect(out[1].sum).toEqual(out[0].sum); expect(out[1].poses).toBeGreaterThan(50); expect(out[1].falls).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});
