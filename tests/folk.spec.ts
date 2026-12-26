import { test, expect, type Page } from "@playwright/test";

// The people of the open world (src/night/game/folk.ts, data/folk.ts) and the drawn map (src/night/gfx/worldmap.ts).
// Time is driven by hand through the town's step(), so nothing here depends on how fast the machine draws.
type Person = { d: { id: string; name: string; region: string; round: { at: string }[]; lines: unknown[] }; x: number; y: number; i: number; mode: string; page: number; say: { text: string; life: number } | null; busy: number };
type Town = {
  x: number; y: number; travel: { x: number; y: number } | null; near: unknown; nearNpc: { name: string } | null; stations: { id: string; x: number; y: number }[];
  folk: { people: Person[]; near: Person | null; known: number; has(f: string): boolean; talk(p?: Person): void; step(dt: number): void; goal(p: Person, s: unknown): { x: number; y: number; ax: number; ay: number; seat: number } | null; comp: Uint8Array; link: { profile(): { world?: { seen: string[] } } } };
  step(dt: number, mx: number, my: number): void; talk(): void;
};
type Night = { hub: Town; worldMap: { open: boolean; ready: boolean; known(r: string): boolean; screen(x: number, y: number): { x: number; y: number }; warm(ms: number): void } };


// One page for all of them: the town is loaded once and the tests follow each other in it.
let page: Page; const errors: string[] = [];
test.describe.configure({ mode: "serial" });
test.beforeAll(async ({ browser }) => {
  test.setTimeout(600_000); // a busy machine may need minutes for the first load
  page = await browser.newPage(); page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.routeWebSocket(/:3140/, () => {}); // no live reload while the tests run
  await page.goto("/night.html?all", { timeout: 300_000 });
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 240_000 });
  await page.click("#cr-save");
  await page.waitForFunction(() => !!(window as unknown as { __night?: Night }).__night?.worldMap, null, { timeout: 120_000 });
  await page.evaluate(() => { const n = (window as unknown as { __night: Night }).__night; for (let i = 0; i < 3; i++) n.hub.step(0.05, 0, 0); });
});
test.afterAll(async () => { await page?.close(); });
test.beforeEach(() => { test.setTimeout(300_000); });

test("every word fits the pixel font, and every condition is one the game knows", async () => {
  const bad = await page.evaluate(async () => {
    const m = await import(/* @vite-ignore */ "/src/night/data/folk.ts" as string), out: string[] = [], ok = /^[A-Z0-9&!+\-. $?:,'"/()%·#=;_*<>{}]*$/;
    const text = (who: string, s: string, max: number) => { if (!ok.test(s.toUpperCase())) out.push(`${who}: letters: ${s}`); if (s.length > max) out.push(`${who}: ${s.length} long: ${s}`); for (const [, k] of s.matchAll(/\{(\w+)\}/g)) if (!["boss", "pal", "known", "lit", "unseen", "hint", "tries"].includes(k)) out.push(`${who}: {${k}}`); };
    const flags = new Set<string>(["landed", "stage1", "followed", "watched", "wheels", "ourbench", "urchin1"]); for (const d of m.FOLK) for (const l of [...d.lines, ...(d.pass ?? [])]) if (Array.isArray(l) && l[2]) flags.add(l[2]);
    for (const q of m.SCENES) if (q.sets) flags.add(q.sets);
    const cond = (who: string, c?: string) => { for (const k0 of (c ?? "").split("+").filter(Boolean)) { const k = k0.replace("!", ""); if (!/^(first|again|late|dawn|tale[1-6]|stamp|stamps\d+|seen\d+|known\d+|know\d+|lit\d+|boss|boss:\w+|pal|pal:\w+|pals\d+|wave\d+|ride|unseen|allseen|ninth|taken|wait9|know:\w+|met:\w+|[qe]:[\w-]+)$/.test(k) && !flags.has(k)) out.push(`${who}: when ${k}`); } };
    const ids = new Set<string>(), all = new Set<string>();
    for (const d of m.FOLK) {
      if (ids.has(d.id)) out.push(`twice: ${d.id}`); ids.add(d.id); text(d.id, `${d.name} ${d.role}`, 44); text(d.id, d.hop, 40); if (d.lines.length < 5) out.push(`${d.id}: only ${d.lines.length} lines`);
      for (const l of [...d.lines, ...(d.pass ?? [])]) { const s = Array.isArray(l) ? l[1] : l; text(d.id, s, 150); if (all.has(s)) out.push(`said twice: ${s}`); all.add(s); if (Array.isArray(l)) cond(d.id, l[0]); }
      for (const s of d.round) cond(d.id, s.when);
    }
    for (const t of Object.values(m.TALE) as { pages: string[]; note: string }[]) { t.pages.forEach((p) => text("tale", p, 150)); text("tale", t.note, 150); } m.NINTH.forEach((p: string) => text("ninth", p, 150));
    return out;
  });
  expect(bad).toEqual([]);
});

test("everybody finds their places, on ground one can walk to", async () => {
  const r = await page.evaluate(() => {
    const h = (window as unknown as { __night: Night }).__night.hub, f = h.folk, gate = h.stations.find((s) => s.id === "portal")!, lost: string[] = [], per: Record<string, number> = {};
    for (const p of f.people) { per[p.d.region] = (per[p.d.region] ?? 0) + 1; for (const s of p.d.round) if (!s.at.startsWith("by:")) {
      const first = s.at.split("|")[0], g = f.goal(p, { ...s, at: first }), m = /\+(-?\d+),(-?\d+)$/.exec(first); if (!g) { lost.push(`${p.d.id}: ${first} is not on the map`); continue; }
      if (!g.seat && Math.hypot(g.x - g.ax - Number(m?.[1] ?? 0), g.y - g.ay - Number(m?.[2] ?? 0)) > 24) lost.push(`${p.d.id}: ${first} is blocked`);
      if (Math.abs(g.x - gate.x) <= 34 && g.y >= gate.y && g.y <= gate.y + 56) lost.push(`${p.d.id}: ${first} is in the way of the gate`);
    } }
    return { lost, per, n: f.people.length };
  });
  expect(r.lost).toEqual([]);
  expect(r.n).toBeGreaterThanOrEqual(40);
  for (const q of ["frost", "springs", "graves", "woods", "heights", "meadow", "beach", "marsh"]) expect(r.per[q], q).toBeGreaterThanOrEqual(2);
  // Three minutes of town life: people walk, nobody ends up in a wall or a river.
  const after = await page.evaluate(() => {
    const h = (window as unknown as { __night: Night }).__night.hub, from = h.folk.people.map((p) => [p.x, p.y]); let t = 0;
    for (let i = 0; i < 3600; i++) { const a = performance.now(); h.folk.step(0.05); t += performance.now() - a; }
    return { moved: h.folk.people.filter((p, i) => Math.hypot(p.x - from[i][0], p.y - from[i][1]) > 24).length, bad: h.folk.people.filter((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y)).length, ms: t / 3600 };
  });
  console.log(`folk.step ${after.ms.toFixed(3)} ms`);
  expect(after.bad).toBe(0);
  expect(after.moved).toBeGreaterThan(12);
  expect(errors).toEqual([]);
});

test("talking: a first word, then the story of the region, and it is remembered", async () => {
  // Gasket at the pipe, nobody else about, and the real key: all in one go, because the town lives on between two calls.
  const first = await page.evaluate(() => {
    const h = (window as unknown as { __night: Night }).__night.hub, f = h.folk, p = f.people.find((q) => q.d.id === "gasket")!, g = f.goal(p, p.d.round[0])!; p.i = 0; p.mode = "act"; p.x = g.x; p.y = g.y;
    for (const q of f.people) if (q !== p && Math.hypot(q.x - g.x, q.y - g.y) < 90) q.x += 200;
    h.travel = null; h.x = p.x + 12; h.y = p.y + 6; h.step(0.016, 0, 0); const name = h.nearNpc?.name; window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" })); return { name, say: p.say?.text, met: f.has("met:gasket"), known: f.known };
  });
  expect(first.name).toBe("Gasket");
  expect(first.say).toBeTruthy(); expect(first.met).toBe(true); expect(first.known).toBe(0);
  const told = await page.evaluate(() => { const h = (window as unknown as { __night: Night }).__night.hub, p = h.folk.people.find((q) => q.d.id === "gasket")!, said: string[] = []; for (let i = 0; i < 12 && !h.folk.has("tale:frost"); i++) { h.folk.talk(p); if (p.say) said.push(p.say.text); } return { said, known: h.folk.known, saved: JSON.stringify({ ...localStorage }).includes("tale:frost") }; });
  expect(told.known).toBe(1); expect(new Set(told.said).size).toBeGreaterThan(2);
  await expect(page.locator("#hub-read")).toBeVisible();
  expect(told.saved).toBe(true); // at once, not a moment later
  expect(errors).toEqual([]);
});

test("the world map: clouds until one has been there, a click rides there, M and Escape", async () => {
  await page.evaluate(() => { const m = (window as unknown as { __night: Night }).__night.worldMap; for (let i = 0; i < 400 && !m.ready; i++) m.warm(50); });
  await page.keyboard.press("m");
  await expect(page.locator("#world-map")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __night: Night }).__night.worldMap.known("woods"))).toBe(false);
  await page.keyboard.press("Escape");
  await expect(page.locator("#world-map")).toHaveCount(0);
  // Walk into the woods: the region is noted.
  await page.evaluate(() => { const h = (window as unknown as { __night: Night }).__night.hub; h.x = 60 * 16; h.y = 118 * 16; h.travel = null; for (let i = 0; i < 40; i++) h.step(0.05, 0, 0); });
  expect(await page.evaluate(() => (window as unknown as { __night: Night }).__night.worldMap.known("woods"))).toBe(true);
  await page.click("#hub-map");
  await expect(page.locator("#world-map")).toBeVisible();
  const at = await page.evaluate(() => { const n = (window as unknown as { __night: Night }).__night, s = n.hub.stations.find((q) => q.id === "merchant")!; return n.worldMap.screen(s.x, s.y + 20); });
  await page.mouse.click(at.x, at.y);
  await expect(page.locator("#world-map")).toHaveCount(0);
  expect(await page.evaluate(() => { const h = (window as unknown as { __night: Night }).__night.hub, s = h.stations.find((q) => q.id === "merchant")!; return h.travel ? Math.hypot(h.travel.x - s.x, h.travel.y - s.y) : Math.hypot(h.x - s.x, h.y - s.y); })).toBeLessThan(90); // on a busy machine the ride is over before one looks
  // And one gets there: forty seconds of town at most.
  expect(await page.evaluate(() => { const h = (window as unknown as { __night: Night }).__night.hub, s = h.stations.find((q) => q.id === "merchant")!; for (let i = 0; i < 2400 && h.travel; i++) h.step(1 / 60, 0, 0); return Math.hypot(s.x - h.x, s.y - h.y); })).toBeLessThan(90);
  expect(errors).toEqual([]);
});

test("the clouds lift in hexagons: one per step into the unknown, and a save from before them keeps what it had stamped", async () => {
  const r = await page.evaluate(async () => {
    const { WorldMap, hexAt } = await import(/* @vite-ignore */ "/src/night/gfx/worldmap.ts" as string), hub = (window as unknown as { __night: { hub: Town & { spots: { kind: string; region: string; x: number; y: number }[] } } }).__night.hub;
    const marks: string[] = [], link = (seen: string[], stamps: string[]) => ({ seen: () => seen, stamps: () => stamps, mark: (f: string) => { marks.push(f); seen.push(f); }, ride: () => true, close() {}, sound() {} });
    const woods = hub.spots.find((s) => s.kind === "stamp" && s.region === "woods")!, beach = hub.spots.find((s) => s.kind === "stamp" && s.region === "beach")!, was = { x: hub.x, y: hub.y };
    // A new save sees the town and nothing else; an old one the post where its stamp came from, and nothing beside it.
    const fresh = new WorldMap(hub, link([], [])), old = new WorldMap(hub, link(["region:woods"], ["woods"]));
    const first = { town: fresh.clear(was.x, was.y), woods: fresh.clear(woods.x, woods.y), old: old.clear(woods.x, woods.y), beach: old.clear(beach.x, beach.y), known: old.known("woods") };
    // One step into the unknown opens the one underfoot, once.
    hub.x = beach.x; hub.y = beach.y; fresh.walk(); fresh.walk(); const one = marks.slice(), open = fresh.clear(beach.x, beach.y);
    const again = new WorldMap(hub, link(one.slice(), [])); const kept = again.clear(beach.x, beach.y); again.walk(); const none = marks.length;
    hub.x = was.x; hub.y = was.y; fresh.walk(); // the town is no secret and is not written down
    return { first, one, id: `hex:${hexAt(beach.x / 16, beach.y / 16)}`, open, kept, none, town: marks.length };
  });
  expect(r.first).toEqual({ town: true, woods: false, old: true, beach: false, known: true });
  expect(r.one).toEqual([r.id]); expect(r.open).toBe(true); expect(r.kept).toBe(true); expect(r.none).toBe(1); expect(r.town).toBe(1);
  expect(errors).toEqual([]);
});

test("with all eight stories known, Tansy waits at the lighthouse and tells the ninth there only", async () => {
  const r = await page.evaluate(() => {
    const h = (window as unknown as { __night: Night }).__night.hub, f = h.folk, w = f.link.profile().world!, p = f.people.find((q) => q.d.id === "tansy")!; for (const q of ["frost", "springs", "graves", "woods", "heights", "meadow", "beach", "marsh"]) if (!w.seen.includes(`tale:${q}`)) w.seen.push(`tale:${q}`);
    // Met on the way, far from the sea: she sends one to the lamp.
    p.i = 1; p.mode = "act"; p.x = h.x + 20; p.y = h.y; f.talk(p); const away = { said: p.say?.text, page: p.page, i: p.i };
    // Out of sight she is simply there.
    h.x = 40 * 16; h.y = 40 * 16; for (let i = 0; i < 200; i++) f.step(0.05); const at = { row: Math.round(p.y / 16), i: p.i, mode: p.mode };
    h.x = p.x + 14; h.y = p.y + 8; f.step(0.05); let pages = 0; for (let i = 0; i < 12 && !f.has("tale:ninth"); i++) { f.talk(p); pages++; }
    return { away, at, pages, ninth: f.has("tale:ninth") };
  });
  expect(r.away.page).toBeLessThan(0); expect(r.away.said).toContain("lamp"); expect(r.away.i).toBe(0);
  expect(r.at.row).toBeGreaterThan(190); expect(r.at.mode).toBe("act"); // the lighthouse stands in the south
  expect(r.ninth).toBe(true); expect(r.pages).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});
