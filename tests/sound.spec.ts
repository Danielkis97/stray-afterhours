import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import type * as Ears from "./hear";
// The sounds of the night (src/night/core/cues, pen, bake). Nobody can listen in a test, so every cue is painted into memory and
// measured: loudness against what was there before, clipping, clicks, length, and whether one can tell them apart.

test.describe.configure({ timeout: 240_000 });
type H = Ears.Heard;

async function bare(page: Page) {
  page.on("console", (m) => { if (m.type() === "error") console.log(`[page] ${m.text().slice(0, 300)}`); });
  await page.route("**/sound-bare", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>sound</title>" })); await page.goto("/sound-bare");
}
const hear = (page: Page, cues: string[], seeds = [1], thin = false) => page.evaluate(async ([cues, seeds, thin]) => {
  const { render, gauge } = await import(/* @vite-ignore */ "/tests/hear.ts" as string) as typeof Ears, out: Record<string, H[]> = {};
  for (const c of cues) { out[c] = []; for (const s of seeds) out[c].push(gauge(await render(c, 6, s, thin))); } return out;
}, [cues, seeds, thin] as const);
const named = (page: Page, of: string) => page.evaluate(async (of) => (await import(/* @vite-ignore */ "/src/night/core/cues.ts" as string)).names(of) as string[], of);
const nearest = (page: Page, all: Record<string, H[]>) => page.evaluate(async (all) => {
  const { apart } = await import(/* @vite-ignore */ "/tests/hear.ts" as string) as typeof Ears, k = Object.keys(all), out: [number, string, string][] = [];
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) out.push([Math.min(...all[k[i]].flatMap((a) => all[k[j]].map((b) => apart(a, b)))), k[i], k[j]]); return out.sort((a, b) => a[0] - b[0]).slice(0, 3);
}, all);
const most = (r: Record<string, H[]>, f: (h: H) => number) => Math.max(...Object.values(r).flat().map(f));
/** What was in the game before: the loudest moments, and the small change of a fight. */
const OLD_BIG = ["boss", "roar", "slam", "gong", "toll", "train", "stamp", "boom"], OLD_SMALL = ["kill", "crit", "heavy", "pop", "smash", "break", "howl", "honk"];

test("no cue clips, clicks or shouts: every one of them against what was there before", async ({ page }) => {
  await bare(page);
  const big = await hear(page, OLD_BIG, [1], true), small = await hear(page, OLD_SMALL, [1], true), loud = most(big, (h) => h.loud), short = most(big, (h) => h.short), little = most(small, (h) => h.loud);
  const LONG: Record<string, [number, number]> = { ult: [1, 2.4], boss: [1.9, 3], turn: [1.4, 2.6], stand: [1, 1.9], fell: [1.9, 3], moment: [0.3, 2.6] };
  for (const of of Object.keys(LONG)) for (const [cue, all] of Object.entries(await hear(page, await named(page, of), [1, 2]))) for (const h of all) {
    expect.soft(h.peak, `${cue} peak`).toBeLessThan(0.4); expect.soft(h.loud, `${cue} loudness`).toBeLessThan(loud + 1.5); expect.soft(h.short, `${cue} loudest moment`).toBeLessThan(short + 1.5); expect.soft(h.loud, `${cue} can be heard`).toBeGreaterThan(-38.5);
    expect.soft(h.first, `${cue} starts softly`).toBeLessThan(0.05); expect.soft(h.last, `${cue} ends softly`).toBeLessThan(0.004);
    expect.soft(h.length, `${cue} length`).toBeGreaterThan(LONG[of][0]); expect.soft(h.length, `${cue} length`).toBeLessThan(LONG[of][1]);
  }
  // The way home: doors are short and soft, an engine may take its time.
  for (const [cue, all] of Object.entries(await hear(page, await named(page, "ride"), [1, 2]))) for (const h of all) {
    const door = /door|gate|shut/.test(cue); expect.soft(h.peak, `${cue} peak`).toBeLessThan(0.35); expect.soft(h.loud, `${cue} loudness`).toBeLessThan(loud); expect.soft(h.short, `${cue} can be heard`).toBeGreaterThan(-38);
    expect.soft(h.first, `${cue} starts softly`).toBeLessThan(0.05); expect.soft(h.last, `${cue} ends softly`).toBeLessThan(0.006); expect.soft(h.length, `${cue} length`).toBeLessThan(door ? 0.6 : 2.6); expect.soft(h.length, `${cue} length`).toBeGreaterThan(door ? 0.2 : 1.4);
  }
  for (const of of ["wind", "fall"]) for (const [cue, all] of Object.entries(await hear(page, (await named(page, of)).flatMap((c) => [c, `${c}:e`]), [1, 2]))) for (const h of all) {
    const e = cue.endsWith(":e"); expect.soft(h.peak, `${cue} peak`).toBeLessThan(e ? 0.2 : 0.12); expect.soft(h.loud, `${cue} loudness`).toBeLessThan(little + (e ? 6 : 1)); expect.soft(h.loud, `${cue} can be heard`).toBeGreaterThan(-51);
    expect.soft(h.first, `${cue} starts softly`).toBeLessThan(0.03); expect.soft(h.last, `${cue} ends softly`).toBeLessThan(0.008); expect.soft(h.length, `${cue} length`).toBeLessThan(1.1);
  }
});

test("one can tell them apart: twelve ultimates, twelve keepers, nine families", async ({ page }) => {
  await bare(page);
  for (const [of, least] of [["ult", 0.06], ["say", 0.05], ["mark", 0.05]] as const) { const [d, a, b] = (await nearest(page, await hear(page, await named(page, of))))[0]; console.log(of, d.toFixed(3), a, b); expect.soft(d, `${a} and ${b}`).toBeGreaterThan(least); }
  for (const what of ["wind", "fall"]) {
    const one = ["plaguerat", "roach", "pigeon", "hound", "sniper", "spotlight", "ghostcat", "sludge", "ticker"].map((k) => `c:${what}:${k}`), near = await nearest(page, await hear(page, one, [1, 2]));
    console.log(what, near.map(([d, a, b]) => `${d.toFixed(3)} ${a} ${b}`).join("  ")); expect.soft(near[0][0], `${near[0][1]} and ${near[0][2]}`).toBeGreaterThan(0.05);
  }
  const pair = await hear(page, ["c:fall:hound", "c:fall:hound:e", "c:fall:chihuahua", "c:fall:bulldog", "c:wind:officer", "c:wind:officer:e"], [1, 2, 3, 4]), mid = (c: string) => pair[c].reduce((s, h) => s + h.centre, 0) / pair[c].length;
  expect(mid("c:fall:hound:e")).toBeLessThan(mid("c:fall:hound") * 0.6); expect(mid("c:wind:officer:e")).toBeLessThan(mid("c:wind:officer") * 0.8); expect(mid("c:fall:bulldog")).toBeLessThan(mid("c:fall:hound")); expect(mid("c:fall:hound")).toBeLessThan(mid("c:fall:chihuahua"));
});

test("a full street stays a street: thirty that fall in one second are hardly louder than with the old knock", async ({ page }) => {
  await bare(page);
  const r = await page.evaluate(async () => {
    const { night, gauge } = await import(/* @vite-ignore */ "/tests/hear.ts" as string) as typeof Ears, foes = ["rat", "pigeon", "hound", "skater", "drone", "sludge", "ghostcat", "roach", "bruiser", "crow"];
    const street = (own: boolean) => { let f = 0; return (play: (c: string) => void) => { f++; play("hit"); if (f % 2) play(own ? `c:fall:${foes[f % 10]}` : "kill"); if (f % 5 === 0) { play("gem"); if (own) play(`c:wind:${foes[(f / 5) % 10]}`); } if (f % 9 === 0) play("crit"); }; };
    const one = async (own: boolean) => { const n = await night(2.5, street(own), 1, !own); return { made: n.made, ...gauge(n.sound) }; }; return { old: await one(false), now: await one(true) };
  });
  console.log(`before ${r.old.loud.toFixed(1)} dB peak ${r.old.peak.toFixed(2)} with ${r.old.made} cues, now ${r.now.loud.toFixed(1)} dB peak ${r.now.peak.toFixed(2)} with ${r.now.made}`);
  expect(r.now.peak * 0.56, "before the compressor there is still room").toBeLessThan(0.7); expect(r.now.loud).toBeLessThan(r.old.loud + 3); expect(r.now.made).toBeLessThan(2.5 * 70);
});

test("the rules ask for the right voice: every fighter, every keeper, and only those one can see", async ({ page }) => {
  await bare(page);
  const r = await page.evaluate(async () => {
    const P = "/src/night/", { Run } = await import(/* @vite-ignore */ P + "game/run.ts"), { ENEMIES, CLASSES } = await import(/* @vite-ignore */ P + "data/content.ts"), { VOICE, KEEPERS } = await import(/* @vite-ignore */ P + "core/cues.ts"), { told } = await import(/* @vite-ignore */ P + "core/cues.ts");
    const fresh = (cls = "cat") => { const run = new Run(cls, {}, 5, 1), said: string[] = []; run.sound = { play: (c: string) => said.push(c) }; return { run, said }; }, own = (l: string[]) => l.filter((c) => c.startsWith("c:"));
    const ults: string[] = [], keepers: string[][] = [], unknown: string[] = [];
    for (const c of Object.keys(CLASSES)) { const { run, said } = fresh(c); run.ult = 1; run.triggerUltimate(); ults.push(own(said).join()); }
    for (const k of Object.keys(KEEPERS)) {
      const { run, said } = fresh(); run.spawnBoss(k); run.bossIntro = 0; const b = run.boss, play = (n: number) => { for (let i = 0; i < n && run.boss; i++) { run.hp = run.stats.maxHp; run.bossIntro = 0; if (run.phase !== "play") run.phase = "play"; run.step(1 / 60, 0, 0, false); } };
      play(20); b.hp = b.max * 0.45; play(60); if (run.boss) run.kill(run.boss); keepers.push(own(said).filter((c) => c.endsWith(k) && !c.startsWith("c:wind")));
    }
    for (const k of Object.keys(ENEMIES)) if (!ENEMIES[k].boss && !VOICE[k]) unknown.push(k); else if (!ENEMIES[k].boss && !told(`fall:${k}`)) unknown.push("no cue: " + k);
    const { run, said } = fresh(), a = run.addEnemy("rat", run.px + 40, run.py), b = run.addEnemy("rat", run.px + 4000, run.py); said.length = 0;
    run.kill(a); const seen = said.filter((c) => c !== "gem").slice(); said.length = 0; run.kill(b); return { ults, classes: Object.keys(CLASSES), keepers, names: Object.keys(KEEPERS), unknown, seen, unseen: said.slice() };
  });
  expect(r.ults).toEqual(r.classes.map((c) => `c:ult:${c}`));
  expect(r.keepers).toEqual(r.names.map((k) => [`c:boss:${k}`, `c:turn:${k}`, `c:fell:${k}`]));
  expect(r.seen).toContain("c:fall:rat"); expect(r.unseen).toContain("kill"); expect(r.unseen.some((c) => c.startsWith("c:"))).toBe(false);
  console.log("still with the old knock:", r.unknown.join(" ") || "nobody"); expect(r.unknown.filter((k) => k.startsWith("no cue"))).toEqual([]);
});

test("the big moments speak too, and no name in the game is without a sound", async ({ page }) => {
  await bare(page);
  // A name nobody has painted would only be silent, so every one that is written down in the game is looked up.
  const files = ["src/night/main.ts", ...readdirSync("src/night/game").filter((f) => f.endsWith(".ts")).map((f) => `src/night/game/${f}`)];
  const written = [...new Set(files.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/"(c:[a-z]+(?::[a-z]+)?)"/g)].map((m) => m[1])))];
  for (const c of ["c:wave", "c:region", "c:trophy", "c:quarter", "c:ready", "c:ascend", "c:rival", "c:awake", "c:due", "c:room", "c:pact", "c:duck"]) expect(written).toContain(c);
  const r = await page.evaluate(async (written) => {
    const P = "/src/night/", { Run } = await import(/* @vite-ignore */ P + "game/run.ts"), { KEEPERS, told } = await import(/* @vite-ignore */ P + "core/cues.ts");
    const fresh = () => { const run = new Run("cat", {}, 5, 1), said: string[] = []; run.sound = { play: (c: string) => said.push(c) }; return { run, said }; };
    const go = (run: any, n: number, till = () => false) => { for (let i = 0; i < n && !till(); i++) { run.hp = run.stats.maxHp; run.bossIntro = 0; if (run.phase !== "play") run.phase = "play"; run.step(1 / 60, 0, 0, false); } };
    const a = fresh(); a.run.chargeUlt(2); a.run.chargeUlt(2); a.run.ascend(); a.run.ascend();
    const b = fresh(); b.run.rivals.start(b.run, b.run.px + 80, b.run.py); const foe = b.run.rivals.foe.e; go(b.run, 150); foe.hp = foe.max * 0.4; go(b.run, 120, () => b.said.includes("c:awake"));
    const stand: Record<string, number> = {};
    for (const k of Object.keys(KEEPERS)) { const { run, said } = fresh(); run.wave = 40; run.spawnBoss(k); const e = run.boss; if (!e?.boss.late) continue; e.boss.phase = 1; e.hp = e.max * 0.2; go(run, 900, () => { if (run.boss) e.hp = e.max * 0.2; return said.includes(`c:stand:${k}`); }); stand[k] = said.filter((c) => c.startsWith("c:stand:")).length; }
    return { silent: written.filter((c) => !told(c.slice(2))), ready: a.said.filter((c) => c === "c:ready").length, ascend: a.said.filter((c) => c === "c:ascend").length, rival: b.said.filter((c) => c === "c:rival").length, awake: b.said.filter((c) => c === "c:awake").length, stand };
  }, written);
  console.log("last stands heard:", JSON.stringify(r.stand));
  expect(r.silent).toEqual([]); expect([r.ready, r.ascend, r.rival, r.awake]).toEqual([1, 1, 1, 1]);
  expect(Object.keys(r.stand).length).toBeGreaterThan(5); expect(Object.values(r.stand).every((n) => n === 1)).toBe(true);
});

test("the frequent cues have a body and a tail now, and are as loud as they were", async ({ page }) => {
  await bare(page);
  const list = await page.evaluate(async () => (await import(/* @vite-ignore */ "/src/night/core/body.ts" as string)).BODIED as string[]), seeds = [1, 2, 3, 4], now = await hear(page, list, seeds), old = await hear(page, list, seeds, true), mean = (l: H[], f: (h: H) => number) => l.reduce((s, h) => s + f(h), 0) / l.length;
  expect(list.length).toBeGreaterThan(19);
  for (const c of list) {
    expect.soft(Math.abs(mean(now[c], (h) => h.short) - mean(old[c], (h) => h.short)), `${c}: as loud in its loudest moment`).toBeLessThan(1.6); expect.soft(mean(now[c], (h) => h.loud), `${c}: hardly louder as a whole`).toBeLessThan(mean(old[c], (h) => h.loud) + 2.6);
    expect.soft(mean(now[c], (h) => h.length), `${c} has a tail`).toBeGreaterThan(mean(old[c], (h) => h.length) * 1.05); const m = Math.abs(Math.log2(mean(now[c], (h) => h.centre) / mean(old[c], (h) => h.centre))); expect.soft(m, `${c} is still itself: ${m.toFixed(2)} octaves away`).toBeLessThan(1.3);
    for (const h of now[c]) { expect.soft(h.peak, `${c} peak`).toBeLessThan(0.4); expect.soft(h.last, `${c} ends softly`).toBeLessThan(0.008); }
  }
});

test("steps are the softest thing in the street, and every ground has its own", async ({ page }) => {
  await bare(page);
  const got = await hear(page, await named(page, "step"), [1, 2, 3]), hit = most(await hear(page, ["hit"]), (h) => h.short);
  for (const [c, all] of Object.entries(got)) for (const h of all) { expect.soft(h.short, `${c} is soft`).toBeLessThan(hit - 8); expect.soft(h.length, `${c} is short`).toBeLessThan(0.3); expect.soft(h.last, `${c} ends softly`).toBeLessThan(0.004); }
  const near = await nearest(page, got); console.log("steps", near.map(([d, a, b]) => `${d.toFixed(3)} ${a} ${b}`).join("  ")); expect(near[0][0]).toBeGreaterThan(0.05);
});

test("rooms: the sewer hangs on longest, the town hardly answers, and no room makes the fight louder", async ({ page }) => {
  await bare(page);
  const r = await page.evaluate(async () => {
    const { ears, inRoom, render, gauge } = await import(/* @vite-ignore */ "/tests/hear.ts" as string) as typeof Ears, dry = await render("boom", 1.4, 1), out: Record<string, { more: number; peak: number; last: number; late: number; energy: number; even: number }> = {}, a = gauge(dry);
    for (const id of ["street", "depths", "tower", "town"] as const) {
      const [l, rr] = ears(id), h = gauge(await inRoom(id, dry)), sum = (d: Float32Array, from = 0) => d.reduce((s, v, i) => (i >= from ? s + v * v : s), 0), at = Math.floor(0.3 * 44100);
      out[id] = { more: h.loud - a.loud, peak: h.peak, last: h.last, late: sum(l, at) / sum(l), energy: sum(l), even: sum(rr) / sum(l) };
    } return out;
  });
  console.log(Object.entries(r).map(([k, v]) => `${k} +${v.more.toFixed(2)} dB, late ${(v.late * 100).toFixed(1)} %`).join("  "));
  for (const v of Object.values(r)) { expect(v.more).toBeLessThan(1.2); expect(v.peak).toBeLessThan(0.6); expect(v.last).toBeLessThan(0.004); expect(v.energy).toBeCloseTo(1, 3); expect(v.even).toBeCloseTo(1, 3); }
  expect(r.depths.late).toBeGreaterThan(r.tower.late); expect(r.tower.late).toBeGreaterThan(r.street.late); expect(r.street.late).toBeGreaterThan(r.town.late);
});
