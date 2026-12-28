import { test, expect, type Page } from "@playwright/test";

// The Depths as a room-by-room dive: finds, gadgets, side rooms, odd rooms. Needs the dev server (window.__night).
/* eslint-disable @typescript-eslint/no-explicit-any */
const errors: string[] = [];
async function open(page: Page, profile?: object) {
  errors.length = 0; page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((p) => {
    localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 }));
    if (p && !localStorage.getItem("stray-night-profile-v3")) localStorage.setItem("stray-night-profile-v3", JSON.stringify(p));
  }, profile ?? null);
  await page.goto("/night.html?depths&all"); await page.waitForFunction("!!(window.__night && window.__night.startRun)");
  if (await page.locator("#cr-save").isVisible()) await page.click("#cr-save");
}
/** Loads the rules into the page and gives the tests a few hands: a dive of their own, time, and a bot that walks. */
const rules = (page: Page) => page.evaluate(async () => {
  const at = "/src/night/", w = window as any;
  const [{ Run }, F, D, N, Dep, M, C] = await Promise.all(["game/run.ts", "game/finds.ts", "data/finds.ts", "game/nooks.ts", "world/depths.ts", "world/map.ts", "data/content.ts"].map((f) => import(/* @vite-ignore */ at + f)));
  const K = (w.K = { Run, F, D, N, Dep, M, C } as any);
  K.dive = (seed: number, cls = "cat") => new Run(cls, {}, seed, 1, [], [], "depths");
  K.wait = (r: any, sec: number, x = 0, y = 0, god = true) => { for (let i = 0; i < sec * 60; i++) { if (god) { r.iframes = 9; r.hp = Math.max(r.hp, 1); } r.step(1 / 60, x, y, false); if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); } };
  /** A dive standing in the first room of that kind, or in a room with that side room. */
  K.into = (kind: string, floor = 0, seed = 7) => { const r = K.dive(seed); for (let s = 1; s < 500; s++) { const m = Dep.generateDepths(s * 13, floor), q = m.dive.rooms.find((x: any) => x.kind === kind && x.row > 0); if (!q) continue; r.dive.floor = floor; r.setMap(m); r.dive.setup(); r.px = (q.x + q.w / 2) * 16; r.py = (q.y + q.h - 4) * 16; r.dive.enter(r.dive.rooms[q.id]); return r; } throw new Error("no " + kind); };
  K.clear = (r: any) => { for (let i = 0; i < 40 && r.dive.state === "fight"; i++) { r.dive.pulses = []; for (const e of r.enemies.slice()) { if (e.kind === "possum") e.state = 9; r.kill(e); } K.wait(r, 0.2); } };
  K.nook = (kind: string, floor = 0, seed = 7) => { const r = K.dive(seed); for (let s = 1; s < 500; s++) { const m = Dep.generateDepths(s * 17, floor), n = m.dive.nooks.find((x: any) => x.kind === kind); if (!n) continue; const q = m.dive.rooms[n.doors[0].room]; if (q.kind === "boss" || q.kind === "vault") continue; r.dive.floor = floor; r.setMap(m); r.dive.setup(); r.px = (q.x + q.w / 2) * 16; r.py = (q.y + q.h / 2) * 16; r.dive.enter(r.dive.rooms[q.id]); K.clear(r); return { r, n: r.dive.nooks.sides.find((x: any) => x.id === n.id) }; } throw new Error("no " + kind); };
  K.enter = (r: any, n: any) => { r.px = (n.x + n.w / 2) * 16; r.py = (n.y + n.h - 1.5) * 16; K.wait(r, 0.4); };
  K.on = (r: any, s: any, sec = 1.1, dy = 4) => { r.px = s.x + 60; K.wait(r, 0.1); r.px = s.x; r.py = s.y + dy; K.wait(r, sec); };
});

test("every floor of a dive has a find room, a shop and a drowned closet; side rooms lie in the rock and can be walked to", async ({ page }) => {
  await open(page); await rules(page);
  const res = await page.evaluate(() => {
    const K = (window as any).K, T = K.M.T, kinds: Record<string, number> = {}, odd: Record<string, number> = {}; let bad = "", floors = 0;
    for (let floor = 0; floor < 5; floor++) for (let s = 1; s <= 40; s++) {
      const m = K.Dep.generateDepths(s * 977, floor), D = m.dive; floors++;
      for (const k of ["find", "shop", "hollow"]) if (!D.nooks.some((n: any) => n.kind === k)) bad ||= `${s}/${floor} has no ${k}`;
      for (const q of D.rooms) odd[q.kind] = (odd[q.kind] ?? 0) + 1;
      for (const n of D.nooks) {
        kinds[n.kind] = (kinds[n.kind] ?? 0) + 1;
        for (const q of D.rooms) if (n.x < q.x + q.w + 1 && n.x + n.w > q.x - 1 && n.y < q.y + q.h && n.y + n.h > q.y) bad ||= `${s}/${floor} ${n.kind} lies in a room`;
        if (n.kind === "hollow") { if (m.tiles[K.M.idx(n.x + 3, n.y + 3)] !== T.Rock) bad ||= `${s}/${floor} closet is open`; continue; }
        // From the middle of the room to the middle of the side room on foot.
        const q = D.rooms[n.doors[0].room], seen = new Set<number>(), go = [[Math.floor(n.x + n.w / 2), Math.floor(n.y + n.h / 2)]]; let there = false;
        while (go.length) { const [x, y] = go.pop()!, k = K.M.idx(x, y); if (seen.has(k) || m.tiles[k] === T.Rock) continue; seen.add(k); if (x > q.x + 2 && x < q.x + q.w - 2 && y > q.y + 2 && y < q.y + q.h - 2) { there = true; break; } go.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
        if (!there) bad ||= `${s}/${floor} ${n.kind} cannot be reached`;
      }
    }
    return { bad, floors, kinds, odd };
  });
  expect(res.bad).toBe(""); expect(res.floors).toBe(200);
  for (const k of ["lockers", "toll", "pump"]) expect(res.kinds[k], k).toBeGreaterThan(20);
  for (const k of ["clock", "tide", "bells", "steps", "lodger"]) expect(res.odd[k], k).toBeGreaterThan(20);
});

test("all 36 finds and 15 pairs work with all twelve Wakers, and a gadget is wound up by clearing rooms", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page); await rules(page);
  const res = await page.evaluate(() => {
    const K = (window as any).K, out: any[] = [];
    for (const cls of Object.keys(K.C.CLASSES)) {
      const r = K.dive(91, cls); K.wait(r, 0.1); const f = r.dive.finds; for (const q of K.D.FINDS) f.take(q.id);
      const pairs = f.pairs.length, rooms: number[] = [];
      for (const kind of ["fight", "elite"]) {
        const q = r.dive.rooms.find((x: any) => x.kind === kind) ?? r.dive.rooms.find((x: any) => x.row === 1); r.px = (q.x + q.w / 2) * 16; r.py = (q.y + q.h / 2) * 16; r.dive.enter(q);
        for (let i = 0; i < 60 * 9; i++) { r.hp = r.stats.maxHp; r.step(1 / 60, Math.cos(i / 40), Math.sin(i / 40), i % 80 === 0); if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); }
        K.clear(r); rooms.push(r.dive.state === "clear" ? 1 : 0);
      }
      out.push({ cls, pairs, rooms: rooms.join(""), dmg: Math.round(r.dmgBy.finds ?? 0), ok: [r.px, r.py, r.hp, r.score, r.stats.damage, r.stats.haste].every(Number.isFinite), motes: f.motes.length < 95, puddles: f.puddles.length < 50 });
    }
    // Every gadget: used once, empty, and ready again after its number of rooms.
    const hands: any[] = [];
    for (const g of K.D.GADGETS) {
      const r = K.into("fight"), f = r.dive.finds; f.hold(g.id); K.wait(r, 2.5); r.aimX = 1; r.aimY = 0; r.hp = 20; f.hurt(30);
      const foes = r.enemies.length, hp = r.enemies.reduce((a: number, e: any) => a + Math.max(0, e.hp), 0), x = r.px, y = r.py, used = r.useGadget(), fell = r.enemies.filter((e: any) => !e.dead).length < foes, empty = f.charge, again = r.useGadget();
      const moved = Math.hypot(r.px - x, r.py - y) > 60, healed = r.hp > 20; K.wait(r, 3);
      const did = moved || healed || fell || !!f.crab || !!f.net || r.enemies.length < foes || r.enemies.reduce((a: number, e: any) => a + Math.max(0, e.hp), 0) < hp || (r.dmgBy.gadget ?? 0) > 0; let n = 0; while (!f.ready && n < 9) { f.cleared(false); n++; }
      hands.push({ id: g.id, used, empty, again, did, rooms: n === g.rooms });
    }
    return { out, hands };
  });
  expect(res.out).toHaveLength(12);
  for (const q of res.out) { expect(q, q.cls).toMatchObject({ pairs: 15, rooms: "11", ok: true, motes: true, puddles: true }); expect(q.dmg, q.cls).toBeGreaterThan(50); }
  for (const q of res.hands) expect(q, q.id).toEqual({ id: q.id, used: true, empty: 0, again: false, did: true, rooms: true });
});

test("what a find says is what it does: umbrella, ferryman, barnacles, wishes, teeth, tins", async ({ page }) => {
  await open(page); await rules(page);
  const res = await page.evaluate(() => {
    const K = (window as any).K, hit = (r: any, d = 20) => { r.iframes = 0; r.src = "rat"; r.hurtPlayer(d, { x: r.px + 9, y: r.py }); r.src = ""; };
    const a = K.into("fight"), fa = a.dive.finds; fa.take("umbrella"); a.hp = 90; hit(a); const dry = a.hp; hit(a); const wet = a.hp < 90, closed = fa.umbrellaCd > 0;
    const b = K.into("fight"), fb = b.dive.finds; fb.take("ferry"); fb.take("boot"); fb.take("eel"); b.hp = 5; hit(b, 900); const alive = b.hp > 20 && b.phase !== "dead", left = fb.owned.length; b.hp = 5; hit(b, 900); const second = b.hp <= 0 || b.phase === "dead";
    const g = K.into("fight"), fg = g.dive.finds, was = [g.stats.armor, g.stats.haste]; fg.take("cog"); fg.take("barnacles"); fg.wind = 20; fg.shells = 5; g.recompute(); const wound = g.stats.haste < was[1] && g.stats.armor > was[0]; fg.lose("cog"); fg.lose("barnacles"); const unwound = wound && g.stats.haste === was[1] && g.stats.armor === was[0];
    const c = K.into("fight"), fc = c.dive.finds, armor = c.stats.armor; fc.take("barnacles"); const shell = c.stats.armor - armor; K.clear(c); const grown = fc.shells; hit(c, 9); const popped = fc.shells;
    const d = K.into("fight"), fd = d.dive.finds; fd.take("wishes"); const caps = d.caps; d.caps += 6; K.wait(d, 0.1); const stock = fd.stock, keeps = d.caps === caps + 6;
    const e = K.into("fight"), fe = e.dive.finds; fe.take("tooth"); K.wait(e, 3); const foe = e.enemies.find((q: any) => !q.def.structure && !q.elite && !q.dead && q.kind !== "possum"); foe.hp = foe.max * 0.12; foe.shield = null; e.src = "camera"; e.dealDamage(foe, foe.max * 0.03 / e.stats.damage, null, { noCrit: true }); e.src = ""; const bitten = foe.dead;
    const t = K.into("altar"), ft = t.dive.finds, band = ft.tins.indexOf("peaches"); t.hp = 10; ft.eat(band); const fed = t.hp > 30, known = ft.known.has(band), all = [...ft.tins].sort().join() === K.D.TINS.map((q: any) => q.id).sort().join();
    return { dry, wet, closed, alive, left, second, unwound, shell, grown, popped, stock, keeps, bitten, fed, known, all };
  });
  expect(res).toEqual({ dry: 90, wet: true, closed: true, alive: true, left: 2, second: true, unwound: true, shell: 1, grown: 2, popped: 1, stock: 6, keeps: true, bitten: true, fed: true, known: true, all: true });
});

test("the side rooms: one of two finds, a shop that takes caps, two keys for five lockers, a turnstile, a pump that bursts, a closet behind footprints", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page); await rules(page);
  const res = await page.evaluate(() => {
    const K = (window as any).K, out: any = {};
    { const { r, n } = K.nook("find"); K.enter(r, n); const s = r.dive.nooks.shelves, two = s.filter((q: any) => q.ware === "find").length, free = s.filter((q: any) => q.ware === "gadget").length; K.on(r, s[0]); out.find = [two, free, r.dive.finds.owned.length, s[0].gone, s[1].gone]; K.on(r, s[2]); out.hand = !!r.dive.finds.gadget; }
    { const { r, n } = K.nook("shop"); r.caps = 0; K.enter(r, n); const s = r.dive.nooks.shelves, q = s.find((x: any) => x.ware === "find"); K.on(r, q); const poor = r.dive.finds.owned.length; r.caps = 100; K.on(r, q); out.shop = [s.length, poor, r.dive.finds.owned.length, 100 - r.caps === q.cost]; }
    { const { r, n } = K.nook("lockers"); K.enter(r, n); const N = r.dive.nooks, l = N.lockers.find((q: any) => q.hint === "glow"), k = N.lockers.find((q: any) => q.hint === "knock"); K.on(r, l, 1.1, 14); const got = N.shelves.some((s: any) => s.ware === "find"); K.on(r, k, 1.1, 14); const bite = !!N.brawl && !n.open; for (let i = 0; i < 20 && N.brawl; i++) { for (const e of r.enemies.slice()) { if (e.kind === "possum") e.state = 9; r.kill(e); } K.wait(r, 0.3); } out.lockers = [N.lockers.length, got, bite, N.keys, !N.brawl && n.open]; }
    { const { r, n } = K.nook("toll"); r.caps = 50; K.enter(r, n); const N = r.dive.nooks, p = N.pays.find((q: any) => q.by === "caps"); K.on(r, p); out.toll = [r.caps === 50 - p.cost, n.done, N.shelves.some((s: any) => s.ware === "chest")]; }
    { const { r, n } = K.nook("pump"); r.caps = 400; K.enter(r, n); const N = r.dive.nooks; let i = 0; while (N.pump && !N.pump.burst && i++ < 60) { if (N.brawl) { for (const e of r.enemies.slice()) r.kill(e); K.wait(r, 0.3); } else { r.caps = Math.max(r.caps, 60); K.on(r, N.pump, 1, 16); } } out.pump = [N.pump.burst, N.pump.pulls === K.N.PUMP_MAX, N.shelves.some((s: any) => s.ware === "find")]; }
    { const { r, n } = K.nook("hollow"); const d = n.doors.find((q: any) => q.room === r.dive.cur.id), shut = r.col.blocked((d.gx + 0.5) * 16, (d.gy + 1.5) * 16), found = r.dive.found; r.px = (d.gx + 0.5 - d.side * 3) * 16; r.py = (d.gy + 1.7) * 16; r.dashCd = 0; for (let i = 0; i < 40 && !n.way; i++) r.step(1 / 60, d.side, 0, i < 3); const way = !!n.way, open = !r.col.blocked((d.gx + 0.5) * 16, (d.gy + 1.5) * 16); K.enter(r, n); const s = r.dive.nooks.shelves.find((q: any) => q.ware === "find"); K.on(r, s); out.hollow = [shut, way, open, r.dive.found - found, r.dive.finds.owned.length]; }
    return out;
  });
  expect(res).toEqual({ find: [2, 1, 1, true, true], hand: true, shop: [5, 0, 1, true], lockers: [5, true, true, 0, true], toll: [true, true, true], pump: [true, true, true], hollow: [true, true, true, 1, 1] });
});

test("the odd rooms: the long hand, high water, three bells, the five stones, a lodger; and the undertow after a clean fight", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page); await rules(page);
  const res = await page.evaluate(() => {
    const K = (window as any).K, out: any = {}, hush = (r: any) => { r.dive.pulses = [99]; r.dive.pulseT = 99; r.enemies = []; };
    { const r = K.into("clock"), c = r.dive.nooks.clock; hush(r); const hit = (behind: boolean) => { c.hour = 2; c.t = 0.05; const a = (behind ? 8.5 : 2.5) / 12 * Math.PI * 2; r.px = c.x + Math.sin(a) * c.rx * 0.6; r.py = c.y - Math.cos(a) * c.ry * 0.6; r.hp = 90; r.iframes = 0; K.wait(r, 0.6, 0, 0, false); return r.hp < 90; }; out.clock = [hit(false), hit(true)]; }
    { const r = K.into("tide"), t = r.dive.nooks.tide, isle = r.dive.cur.spots[0]; hush(r); const stand = (x: number, y: number) => { t.t = 0.05; t.wet = 0; r.px = x; r.py = y; r.hp = 90; r.iframes = 0; K.wait(r, 1.6, 0, 0, false); return r.hp < 90; }; out.tide = [stand(isle.x, isle.y), stand(isle.x + 78, isle.y + 4)]; }
    { const r = K.into("bells"), N = r.dive.nooks; hush(r); const said: string[] = []; r.onEvent = (_: string, t: string) => said.push(t); for (const b of N.bells) { r.px = b.x; r.py = b.y; r.dashT = 0.1; r.step(1 / 60, 0, 0, false); } out.bells = [N.bells.length, said.some((s) => s.startsWith("ALL THREE"))]; }
    { const r = K.into("steps"), N = r.dive.nooks, sp = r.dive.cur.spots; hush(r); const go = (i: number) => { r.px = sp[i].x; r.py = sp[i].y + 60; K.wait(r, 0.1); r.px = sp[i].x; r.py = sp[i].y; K.wait(r, 0.1); }; go(N.steps.order[1]); const wrong = N.steps.at; K.wait(r, 1); r.enemies = []; for (const i of N.steps.order.slice()) go(i); out.steps = [wrong, N.steps.done, N.shelves.length]; }
    { const r = K.into("lodger", 1), g = r.dive.nooks.guest, was = !!g?.name && g.e.elite; K.wait(r, 7); K.clear(r); out.lodger = [was, r.dive.state, r.dive.nooks.shelves.some((s: any) => s.ware === "find")]; }
    const boss = (hits: number) => { const r = K.into("boss"); r.bossIntro = 0; K.wait(r, 1); r.dive.finds.scratches = hits; r.kill(r.boss); K.wait(r, 2.5); return r; };
    { const r = boss(0), s = r.dive.nooks.shelves.filter((q: any) => q.blood), max = r.stats.maxHp; const cost = s[0].blood; K.on(r, s[0]); out.deal = [s.length, r.dive.finds.owned.length, max - r.stats.maxHp >= cost - 1 || r.dive.finds.owned[0] === "crown", s[1].blood > cost]; out.dirty = boss(3).dive.nooks.shelves.length; }
    return out;
  });
  expect(res).toEqual({ clock: [true, false], tide: [false, true], bells: [3, true], steps: [0, true, 1], lodger: [true, "clear", true], deal: [3, 1, true, true], dirty: 0 });
});

/** A dive played with the stick and the gadget key only: goes into side rooms, takes and buys things, breaks closets open. */
const play = (page: Page, seed: number, cls: string, secs: number, want = 99) => page.evaluate(([seed, cls, secs, want]) => {
  const K = (window as any).K, r = K.dive(seed, cls), d = r.dive, W = K.M.MAP_W, seen: string[] = []; r.onEvent = (k: string) => { if (["find", "gadget", "tin", "used", "nook", "pair"].includes(k)) seen.push(k); };
  const way = (tx: number, ty: number) => { const s = [Math.floor(r.px / 16), Math.floor(r.py / 16)], g = Math.floor(ty / 16) * W + Math.floor(tx / 16), prev = new Map([[s[1] * W + s[0], -1]]), q = [s]; for (let i = 0; i < q.length && i < 9000; i++) { const [x, y] = q[i]; if (y * W + x === g) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + b) * W + x + a; if (prev.has(k) || (k !== g && r.col.circleBlocked((x + a + 0.5) * 16, (y + b + 0.5) * 16, 7))) continue; prev.set(k, y * W + x); q.push([x + a, y + b]); } } if (!prev.has(g)) return null; const p: number[][] = []; for (let k = g; k !== -1; k = prev.get(k)!) p.push([(k % W + 0.5) * 16, (Math.floor(k / W) + 0.5) * 16]); return p.reverse(); };
  const skip = new Set<any>(); let key = "", path: number[][] | null = null, since = 0;
  for (let t = 0; t < secs * 60; t++) {
    if (r.phase === "levelup") { r.choose(t % 3); continue; } if (r.phase === "arcana") { r.chooseArcana(0); continue; } if (r.phase !== "play" || (d.finds.owned.length >= want && d.state !== "fight" && !d.nooks.brawl)) break;
    let mx = 0, my = 0, dash = false; const N = d.nooks, f = d.finds;
    if (d.state === "fight" || N.brawl) {
      if (f.ready && t % 90 === 0) r.useGadget();
      const R = N.brawl ? N.brawl.side : d.cur, cx = (R.x + R.w / 2) * 16, cy = (R.y + R.h / 2) * 16, ox = r.px - cx, oy = (r.py - cy) * 1.4, o = Math.hypot(ox, oy) || 1, want = Math.min(R.w, R.h) * 5; mx = -oy / o - (ox / o) * ((o - want) / want); my = ox / o - (oy / o) * ((o - want) / want);
      const e = r.nearest(r.px, r.py, 900, new Set([-1])); if (e) { const x = r.px - e.x, y = r.py - e.y, l = Math.hypot(x, y) || 1; if (l > 170) { mx = -x / l; my = -y / l; } else if (l < 60) { mx += x / l; my += y / l; dash = l < 26 && r.dashCd <= 0; } }
      if (d.cur.kind === "vault" && !r.enemies.length) { const c = r.pickups.find((p: any) => p.kind === "chest"); if (c) { mx = c.x - r.px; my = c.y - r.py; } }
    } else {
      const here = N.sides.filter((s: any) => s.doors.some((q: any) => q.room === d.cur.id) && !skip.has(s)), shelf = N.shelves.find((s: any) => !s.gone && !skip.has(s) && r.caps >= s.cost && !(s.ware === "stitch" && r.hp >= r.stats.maxHp) && !s.blood), hollow = here.find((s: any) => s.kind === "hollow" && !s.way), side = here.find((s: any) => s.open && !s.seen);
      let goal: any = null, what: any = null;
      if (shelf) { goal = [shelf.x, shelf.y]; what = shelf; } else if (hollow) { const q = hollow.doors.find((x: any) => x.room === d.cur.id); goal = [(q.gx + 0.5 - q.side * 2) * 16, (q.gy + 1.6) * 16]; what = hollow; if (Math.hypot(goal[0] - r.px, goal[1] - r.py) < 12) { mx = q.side; dash = r.dashCd <= 0; goal = null; } } else if (side) { goal = [(side.x + side.w / 2) * 16, (side.y + side.h - 2) * 16]; what = side; }
      else { const n = d.shaft ? null : d.rooms[d.cur.next[(seed + d.path.length) % Math.max(1, d.cur.next.length)]]; goal = d.shaft ? [d.shaft.x, d.shaft.y] : n ? [(n.x + n.w / 2) * 16, (n.y + n.h / 2) * 16] : null; }
      if (goal) { if (key !== goal.join()) { key = goal.join(); path = way(goal[0], goal[1]); since = t; } if ((!path || t - since > 700) && what) { skip.add(what); key = ""; }
        if (path) { while (path.length > 1 && Math.hypot(path[0][0] - r.px, path[0][1] - r.py) < 9) path.shift(); const q = path.length > 1 ? path[0] : goal, l = Math.hypot(q[0] - r.px, q[1] - r.py); if (l > 5) { mx = (q[0] - r.px) / l; my = (q[1] - r.py) / l; } if (path.length > 1 && l > 60 && t % 30 === 0) key = ""; } }
    }
    const l = Math.max(1, Math.hypot(mx, my)); r.step(1 / 60, Math.round((mx / l) * 127) / 127, Math.round((my / l) * 127) / 127, dash);
  }
  const say = (K.say = (q: any) => [q.tick, q.score, q.kills, q.px, q.py, q.hp, q.caps, q.level, q.phase, q.dive.floor, q.dive.cur.id, q.dive.found, q.dive.finds.owned.join(), q.dive.finds.pairs.map((p: any) => p.id).join(), q.dive.finds.gadget, q.dive.finds.charge, q.dive.finds.eaten.join(), Math.round(q.dmgBy.finds ?? 0), Math.round(q.dmgBy.gadget ?? 0)].join("|").replace("|paused|", "|play|"));
  const b = K.Run.replay(cls, {}, seed, 1, r.log, { openShrine() {}, pickShrine() {} }, [], [], "depths");
  return { live: say(r), again: say(b), seen, finds: d.finds.owned.length, uses: r.log.events.filter((e: number[]) => e[1] === 15).length, closets: d.found, rooms: d.path.length, phase: r.phase, log: { inputs: btoa(String.fromCharCode(...new Uint8Array(Int8Array.from(r.log.inputs).buffer).slice(0, 60000))), short: r.log.inputs.length <= 60000, events: r.log.events } };
}, [seed, cls, secs, want] as [number, string, number, number]);

test("a dive with finds, tins, side rooms, closets and the gadget key replays exactly", async ({ page }) => {
  test.setTimeout(300_000);
  await open(page); await rules(page);
  const sum = { finds: 0, uses: 0, closets: 0, nooks: 0 };
  for (const [seed, cls, secs] of [[5, "cat", 170], [42, "robot", 110], [11, "alien", 110]] as [number, string, number][]) {
    const r = await play(page, seed, cls, secs); expect(r.again, `${cls} ${seed}`).toBe(r.live);
    sum.finds += r.finds; sum.uses += r.uses; sum.closets += r.closets; sum.nooks += r.seen.filter((k) => k === "nook").length;
  }
  expect(sum.finds).toBeGreaterThan(2); expect(sum.uses).toBeGreaterThan(0); expect(sum.closets).toBeGreaterThan(0); expect(sum.nooks).toBeGreaterThan(4);
});

test("on the screen: the find is shown, stays in the strip, the key uses the gadget, pause explains it and the Codex keeps it", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, { version: 3, stash: [], caps: 0, feats: { got: {}, notes: [0] } }); // an old save without a register
  await page.evaluate(() => (window as any).__night.dive()); await page.waitForFunction("!!window.__night.run");
  // Every card that comes up is written down: on a busy machine one may be gone again before the test looks.
  await page.evaluate(() => { const w = window as any, f = w.__night.run.dive.finds, seen: string[] = (w.cards = []); setInterval(() => { const c = document.querySelector("#kept.play"), t = c?.querySelector("b")?.textContent; if (t && !seen.includes(t)) seen.push(t); if (t && c!.classList.contains("two") && !seen.includes("two " + t)) seen.push("two " + t); }, 50); f.take("boot"); f.hold("pump"); });
  const card = (t: string) => expect.poll(() => page.evaluate((q) => (window as any).cards.includes(q), t), { timeout: 40_000 }).toBe(true);
  await card("Single Wet Boot"); await card("Hand Pump"); await expect(page.locator("#dive-bag > i")).toHaveCount(1);
  await expect(page.locator("#btn-gadget")).toHaveClass(/ready/); await expect(page.locator("#btn-bell")).toBeHidden();
  await page.waitForTimeout(300); await page.keyboard.press("e");
  await expect(page.locator("#btn-gadget")).not.toHaveClass(/ready/);
  expect(await page.evaluate(() => (window as any).__night.run.log.events.some((e: number[]) => e[1] === 15))).toBe(true);
  await page.evaluate(() => (window as any).__night.run.dive.finds.take("eel"));
  await card("two Live Water"); await expect(page.locator("#dive-bag > i.two")).toHaveCount(2);
  await page.keyboard.press("Escape"); await expect(page.locator(".kept-panel .kp")).toHaveCount(4); await expect(page.locator(".kept-panel")).toContainText("They slow and sting whoever follows");
  await page.click("#save-quit"); await page.waitForFunction("!window.__night.run");
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-profile-v3")!).feats); expect(kept.kept).toEqual(["boot", "eel"]); expect(kept.pairs).toEqual(["livewater"]); expect(kept.notes).toEqual([0]);
  await page.evaluate(() => localStorage.removeItem("stray-night-suspend")); await page.reload(); await page.waitForFunction("!!(window.__night && window.__night.startRun)");
  await page.click("#hub-codex"); await page.click("#to-kept"); await expect(page.locator(".kept-page .eyebrow")).toContainText("2 / 36 HANDED IN · 1 / 15 PAIRS"); await expect(page.locator(".kept-page .kp.none")).toHaveCount(34 + 14);
  expect(errors).toEqual([]);
});

test("a dive left in the middle comes back with everything that was found on foot", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page); await rules(page);
  await page.evaluate(() => (window as any).__night.dive()); await page.waitForFunction("!!window.__night.run");
  await page.keyboard.press("Escape"); await page.click("#save-quit"); await page.waitForFunction("!window.__night.run");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-suspend")!)); expect(saved.stage).toBe("depths"); expect(saved.content).toContain("+kept1");
  // The bot of the replay test plays a dive up to its second find; its log goes into the save the game has just written.
  const r = await play(page, 1, "robot", 240, 2); expect(r.again).toBe(r.live); expect(r.phase).toBe("play"); expect(r.finds).toBe(2); expect(r.log.short).toBe(true);
  await page.evaluate(([s, log]) => localStorage.setItem("stray-night-suspend", JSON.stringify({ ...s, classId: "robot", gear: {}, seed: 1, heat: 1, locked: [], talents: [], pal: null, inputs: log.inputs, events: log.events })), [saved, r.log] as any);
  await page.reload(); await page.waitForFunction("!!(window.__night && window.__night.startRun)"); await page.click("#resume-run");
  await page.waitForFunction("!!window.__night.run && window.__night.run.stage === 'depths'", undefined, { timeout: 60_000 }); await rules(page);
  await expect(page.locator(".kept-panel .kp")).not.toHaveCount(0); await expect(page.locator("#dive-bag > i")).toHaveCount(2);
  const back = await page.evaluate(() => { const q = (window as any).__night.run; return [q.tick, q.caps, q.px, q.py, q.dive.cur.id, q.dive.finds.owned.join(), q.dive.finds.charge].join("|"); });
  const live = r.live.split("|"); expect(back).toBe([live[0], live[6], live[3], live[4], live[10], live[12], live[15]].join("|"));
  await page.click("#save-quit"); await page.waitForFunction("!window.__night.run");
  // An older dive, from before the finds, is not replayed into nonsense: it says so.
  await page.evaluate((s) => localStorage.setItem("stray-night-suspend", JSON.stringify({ ...s, content: "ns-0.45.0" })), saved);
  await page.reload(); await page.waitForFunction("!!(window.__night && window.__night.startRun)"); await expect(page.locator("#drop-run")).toHaveText("OK"); await expect(page.locator("#resume-run")).toHaveCount(0); await page.click("#drop-run");
});

test("on a phone nothing of it covers the stick or the buttons", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); await open(page);
  await page.evaluate(() => (window as any).__night.dive()); await page.waitForFunction("!!window.__night.run");
  await page.evaluate(() => { const f = (window as any).__night.run.dive.finds; for (const id of ["boot", "globe", "umbrella", "crown", "cog", "chalk", "spool", "watch"]) f.take(id); f.hold("pump"); });
  await expect(page.locator("#kept.play")).toBeVisible(); await page.waitForTimeout(700);
  const box = (id: string) => page.locator(id).boundingBox().then((b) => b!), over = (a: any, b: any) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const card = await box("#kept"), g = await box("#btn-gadget"), dash = await box("#btn-dash"), ult = await box("#btn-ult"), stick = await box("#stick"), bag = await box("#dive-bag");
  for (const b of [g, dash, ult, stick, bag]) expect(over(card, b)).toBe(false);
  expect(over(g, dash)).toBe(false); expect(over(bag, g)).toBe(false); expect(g.width).toBeGreaterThan(44); expect(g.height).toBeGreaterThan(38); expect(g.x).toBeGreaterThan(stick.x + stick.width);
  await page.tap("#btn-gadget"); expect(await page.evaluate(() => (window as any).__night.run.dive.finds.charge)).toBe(0);
  expect(errors).toEqual([]); await page.close();
});
