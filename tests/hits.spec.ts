import { expect, test } from "@playwright/test";
import { load, shut } from "./bare";
import type * as HitsArt from "../src/night/gfx/hits";
import type * as Form from "../src/night/gfx/form";
import type * as Content from "../src/night/data/content";

// What a blow does to a body (gfx/hits): where it came from and what he is made of. No page: only numbers.
let H: typeof HitsArt, F: typeof Form, D: typeof Content;
test.beforeAll(async () => { H = await load("gfx/hits"); F = await load("gfx/form"); D = await load("data/content"); });
test.afterAll(shut);

const foe = (o = {}) => ({ x: 100, y: 100, r: 8, vx: 0, vy: 0, burnT: 0, poisonT: 0, ...o });
const shot = (o = {}) => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, color: null as string | null, ...o });
const side = (e: ReturnType<typeof foe>, was: { vx: number; vy: number } | null, causes: ReturnType<typeof shot>[], px = 100, py = 200) => H.sideOf(e, was, causes, causes.length, px, py, 1 / 60, { x: 0, y: 0, color: null, slow: false });
const near = (s: { x: number; y: number }, x: number, y: number) => { expect(s.x).toBeCloseTo(x, 1); expect(s.y).toBeCloseTo(y, 1); expect(Math.hypot(s.x, s.y)).toBeCloseTo(1, 5); };

test("everybody is made of something, and every keeper has a place where his blow gathers", () => {
  const stuffs = new Set(["metal", "glass", "stone", "wet", "fur", "cloth", "plume", "haze"]);
  for (const [kind, def] of Object.entries(D.ENEMIES)) {
    const s = H.STUFF[kind as Content.EnemyKind]; expect(s, kind).toBeTruthy(); for (const q of s) expect(stuffs.has(q), `${kind}: ${q}`).toBe(true);
    if (def.boss && kind !== "rival") expect(H.HEART[kind as Content.EnemyKind], kind).toBeTruthy();
  }
  expect(Object.keys(H.STUFF).filter((k) => !(k in D.ENEMIES))).toEqual([]);
});

test("the light comes from where the blow came from", () => {
  near(side(foe({ vx: 90 }), { vx: 0, vy: 0 }, []), -1, 0); // pushed to the right: struck from the left
  near(side(foe({ vx: 90, vy: 0 }), { vx: 100, vy: 0 }, [], 100, 200), 0, 1); // an old push that only runs out is no blow: whoever fights stands below
  near(side(foe(), null, [shot({ x: 108, y: 92, vx: -300, color: "#ff7a3a" })]), 1, 0); // a shot that flies to the left came from the right
  expect(side(foe(), null, [shot({ x: 108, y: 92, vx: -300, color: "#ff7a3a" })]).color).toBe("#ff7a3a");
  near(side(foe(), null, [shot({ x: 400, y: 92, vx: -300 })]), 0, 1); // one far away has nothing to do with it
  near(side(foe(), null, [shot({ x: 70, y: 100, r: 60 })]), -1, 0); // a blast to the left
  near(side(foe(), null, [shot({ x: 70, y: 100, r: 60 }), shot({ x: 104, y: 100, vx: -300 })]), 1, 0); // a shot that touches him counts more than a blast
  near(side(foe(), null, [], 40, 100), -1, 0);
  near(side(foe(), null, [], 100, 100), 0, 1); // he stands on the very spot
});

test("fire that only eats at him strikes nobody back", () => {
  const s = side(foe({ burnT: 1 }), { vx: 0, vy: 0 }, []); expect(s.slow).toBe(true); expect(s.color).toBe(D.ELEMENT_COLOR.fire); near(s, 0, 1);
  expect(side(foe({ poisonT: 1 }), null, []).color).toBe(D.ELEMENT_COLOR.toxic);
  expect(side(foe({ burnT: 1, vx: 90 }), { vx: 0, vy: 0 }, []).slow).toBe(false);
  expect(side({ ...foe({ burnT: 1 }), boss: {} } as ReturnType<typeof foe>, null, []).slow).toBe(false); // a keeper always burns with something: he is struck
});

test("it strikes the edge on the side of the blow, and feels whether that is shiny", () => {
  const w = 40, px = new Uint32Array(w * 3), skin = (shiny: boolean, x: number) => { const v = shiny ? 34 : 2, m = x % 3; return (0xff000000 | ((120 & ~3) | (v & 3)) | (((100 & ~3) | ((v >> 2) & 3)) << 8) | (((90 & ~15) | m | ((v >> 4) << 2)) << 16)) >>> 0; };
  for (let y = 0; y < 3; y++) for (let x = 10; x < 30; x++) px[y * w + x] = skin(x >= 20, x);
  expect(F.read(px[25])).toEqual([34, 25 % 3]);
  const out = () => ({ x: 0, shiny: false, r: 0, g: 0, b: 0 }), l = H.touch(px, w, 3, -1, out())!, r = H.touch(px, w, 3, 1, out())!;
  expect(l.x).toBeLessThan(13); expect(l.shiny).toBe(false); expect(r.x).toBeGreaterThan(26); expect(r.shiny).toBe(true);
  expect(H.touch(px, w, 3, 0, out())!.x).toBeCloseTo(20, -1); expect(H.touch(new Uint32Array(w * 3), w, 3, 1, out())).toBeNull();
  expect(l.r).toBeGreaterThan(100); expect(l.b).toBeLessThan(110);
});

test("nothing of it reaches the run", () => {
  const h = new H.Hits(), run = { px: 100, py: 200, enemies: [], particles: [{ kind: "ring", x: 70, y: 100, size: 60, life: 0.5, max: 0.5, color: "#ffffff" }], shots: [{ x: 90, y: 90, vx: 300, vy: 0, el: "fire", hostile: false }] }, was = JSON.stringify(run);
  for (let i = 0; i < 3; i++) { h.begin(run as never, 0, 0, 1 / 60, false, false); h.stands(run as never, []); h.end(run as never); }
  expect(JSON.stringify(run)).toBe(was); expect(h.n).toBe(0);
});

test("in the game: lit from the side of the blow, and 200 enemies cost next to nothing", async ({ page }) => {
  const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all"); await page.waitForFunction(() => { const n = (window as any).__night; if (n?.hub) return true; const b = document.querySelector<HTMLElement>("#cr-save"); if (b?.offsetParent) b.click(); return false; }, null, { timeout: 60000 });
  await page.evaluate(() => (window as any).__night.startRun()); await page.waitForFunction(() => { const n = (window as any).__night; return n?.run?.phase === "play" && n.view; }, null, { timeout: 40000 }); await page.waitForTimeout(1000);
  const got = await page.evaluate(async () => {
    const n = (window as any).__night, r = n.run, v = n.view, wait = (ms: number) => new Promise((f) => setTimeout(f, ms)), S = await import("/src/night/core/settings.ts" as string); S.pickLight("full"); S.settings.calmFlash = false;
    const X = r.px, Y = r.py + 40; let mine = new Set<any>(); r.eventT = 1e9; r.hurtPlayer = () => {}; Object.defineProperty(v, "showPlayer", { get: () => false, set: () => {} }); Object.defineProperty(r, "sky", { value: "clear" });
    const keep = setInterval(() => { r.hp = r.stats.maxHp; r.shots.length = 0; r.pickups.length = 0; for (const e of r.enemies) if (!mine.has(e)) e.dead = true; for (const e of mine) { e.x = e.at[0]; e.y = e.at[1]; e.stun = 1; } if (r.phase === "levelup") { r.choose(0); document.getElementById("overlay")?.classList.add("hidden"); } }, 8);
    const put = (k: string, x: number, y: number) => { const e = r.addEnemy(k, x, y); e.at = [x, y]; e.hp = e.maxHp = 1e7; mine.add(e); return e; };
    const look = () => new Promise<[number, number]>((ok) => requestAnimationFrame(() => { const R = v.r, cv = document.querySelector<HTMLCanvasElement>("#world")!, z = cv.width / R.w, c = document.createElement("canvas"); c.width = 44; c.height = 30; const g = c.getContext("2d")!; g.imageSmoothingEnabled = false; g.drawImage(cv, (X - R.ox - 22) * z, (Y - R.oy - 34) * z, 44 * z, 30 * z, 0, 0, 44, 30); const d = g.getImageData(0, 0, 44, 30).data, s = [0, 0]; for (let i = 0; i < d.length; i += 4) s[(i / 4) % 44 < 22 ? 0 : 1] += d[i] + d[i + 1] + d[i + 2]; ok([s[0] / 660, s[1] / 660]); }));
    const full = R(v), out: Record<string, number[]> = {}; function R(q: any) { return q.r.full as boolean; }
    for (const [name, kx] of [["left", 1], ["right", -1]] as const) { mine = new Set(); const e = put("bruiser", X, Y); await wait(700); const a = await look(); e.flash = -1; r.dealDamage(e, 1, null, { kx, ky: 0, knock: 60, noCrit: true }); let best = [0, 0]; for (let i = 0; i < 4; i++) { const b = await look(), q = [b[0] - a[0], b[1] - a[1]]; if (Math.abs(q[0]) + Math.abs(q[1]) > Math.abs(best[0]) + Math.abs(best[1])) best = q; } out[name] = best; }
    // Two hundred of them, struck all the time.
    mine = new Set(); const kinds = ["rat", "bruiser", "hound", "officer", "crow", "gator", "k9", "sludge"]; for (let i = 0; i < 200; i++) put(kinds[i % 8], X + ((i % 25) - 12) * 18, Y + (((i / 25) | 0) - 4) * 22); await wait(900);
    let sum = 0; const all: number[] = [], h = v.hits, P = Object.getPrototypeOf(h); for (const k of ["begin", "foe", "wind", "last", "draw", "end", "stands"]) h[k] = function (...a: unknown[]) { const t = performance.now(), q = P[k].apply(this, a); sum += performance.now() - t; return q; };
    let most = 0; for (let f = 0; f < 150; f++) { let i = 0; for (const e of mine) if (e.flash < -0.12 && (i++ + f) % 3) r.dealDamage(e, 1, null, { kx: 1, ky: 0, knock: 40, noCrit: true }); sum = 0; await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); all.push(sum / 2); most = Math.max(most, h.n); }
    clearInterval(keep); all.sort((a, b) => a - b); return { full, left: out.left, right: out.right, median: all[75], p95: all[142], most };
  });
  console.log(JSON.stringify(got)); expect(errs).toEqual([]);
  if (got.full) { expect(got.left[0]).toBeGreaterThan(got.left[1] + 3); expect(got.right[1]).toBeGreaterThan(got.right[0] + 3); }
  expect(got.most).toBeGreaterThan(20); expect(got.median).toBeLessThan(0.4);
});
