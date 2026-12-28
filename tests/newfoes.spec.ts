import { expect, test } from "@playwright/test";
import { room, shut } from "./bare";

// The three that came with rules 4 (game/newfoes): the Toll Collector's barrier, the Runaway Cart, the Counted Sheep.
// Played without a browser.
const SETUP = `(async () => {
  const L = globalThis.load, [{ Run }, { waveDef, ENEMIES, LATER }, { BAR, CART, QUEUE }] = await Promise.all(["game/run", "data/content", "game/newfoes"].map((p) => L(p)));
  const S = 1 / 60, quiet = (r) => { r.spawnTick = () => {}; r.swarmEvent = () => {}; r.eventT = -1; r.goldT = 0; r.skills = []; r.enemies = []; r.street.step = () => {}; return r; };
  const make = (rules = 4, seed = 5) => { const r = new Run("cat", {}, seed, 1, [], [], "city", [], null, rules); r.log.rules = rules; r.said = []; r.onEvent = (k, t) => r.said.push(k + ":" + t); return r; };
  const key = (r) => JSON.stringify([r.tick, r.hp, r.px, r.py, r.score, r.kills, r.caps, r.enemies.map((e) => [e.kind, e.x, e.y, e.hp, e.state, e.lead]), r.newfoes.bars]);
  const add = (r, kind, x, y) => { const e = r.addEnemy(kind, x, y); e.spawn = 0; e.cd = 0; return e; };
  // an open place: so many pixels free all round
  const place = (r, R = 150) => { const ok = (x, y) => { for (let a = 0; a < 16; a++) for (const d of [R * 0.4, R * 0.7, R]) if (!r.col.clearLine(x, y - 4, x + Math.cos(a / 16 * 6.283) * d, y - 4 + Math.sin(a / 16 * 6.283) * d)) return false; return !r.col.circleBlocked(x, y, 8); };
    for (let k = 0; k < 6000; k++) { const a = k * 2.4, d = 14 * Math.sqrt(k), x = r.px + Math.cos(a) * d, y = r.py + Math.sin(a) * d; if (ok(x, y)) { r.px = x; r.py = y; return r; } } throw new Error("no open place"); };
  globalThis.G = { Run, waveDef, ENEMIES, LATER, BAR, CART, QUEUE, S, quiet, make, key, add, place };
})()`;
test.afterAll(shut);
const G = () => (globalThis as any).G;

test("nights of older rules never meet them, and new ones meet them where they belong", async () => {
  await room(SETUP); const { waveDef, LATER } = G(), mine = Object.keys(LATER); expect(mine.sort()).toEqual(["cart", "sheep", "tollman"]);
  for (const st of ["city", "depths", "tower"]) for (let w = 0; w < 60; w++) for (const rules of [undefined, 0, 3]) { const d = waveDef(w, st, undefined, rules); expect(d.pool.concat(d.fresh.map((k: string) => [k])).some(([k]: [string]) => mine.includes(k))).toBe(false); }
  const kinds = (st: string) => mine.filter((k) => waveDef(30, st, undefined, 4).pool.some(([q]: [string]) => q === k)).sort();
  expect([kinds("city"), kinds("depths"), kinds("tower")]).toEqual([["cart", "sheep", "tollman"], ["sheep", "tollman"], ["sheep", "tollman"]]);
  expect([2, 7, 9].map((w) => waveDef(w, "city", undefined, 4).fresh.filter((k: string) => mine.includes(k)))).toEqual([["sheep"], ["cart"], ["tollman"]]);
});

test("a barrier comes down across the way: over it for nothing, through it for three caps, and without caps it hurts", async () => {
  await room(SETUP); const { make, quiet, add, place, S, BAR } = G();
  const walk = (caps: number, dash: boolean) => { const r = place(quiet(make())); r.caps = caps; r.wave = 9; add(r, "tollman", r.px + 120, r.py); const x0 = r.px;
    let i = 0; for (; i < 400 && !(r.newfoes.bars[0]?.down >= 1); i++) r.step(S, 0, 0, false); const b = r.newfoes.bars[0]; expect(b).toBeTruthy(); expect(r.px).toBe(x0);
    expect(Math.abs(b.x - r.px)).toBeGreaterThan(30); expect(Math.abs(b.dy)).toBeGreaterThan(0.98); // it stands across, not along
    const e = r.enemies.find((q: any) => q.kind === "tollman"); e.stun = 99; e.x += 60; const hp = r.hp; if (dash) r.dashCd = 0;
    let through = false; for (i = 0; i < 90 && !through; i++) { r.step(S, 1, 0, dash && b.x - r.px < 14); through = r.px > b.x + 3; } expect(through).toBe(true); return { caps: r.caps, hurt: hp - r.hp > 0, slowed: r.root > 0, paid: b.paid > 0 }; };
  expect(walk(20, false)).toEqual({ caps: 20 - BAR.caps, hurt: false, slowed: false, paid: true });
  expect(walk(1, false)).toEqual({ caps: 1, hurt: true, slowed: true, paid: true });
  expect(walk(20, true)).toEqual({ caps: 20, hurt: false, slowed: false, paid: false });
});

test("its barriers fall with the Toll Collector, and never more than four stand at once", async () => {
  await room(SETUP); const { make, quiet, add, place, S, BAR } = G(), r = place(quiet(make())); r.hurtPlayer = () => {};
  for (let k = 0; k < 9; k++) add(r, "tollman", r.px + Math.cos(k) * 120, r.py + Math.sin(k) * 120); let most = 0; for (let i = 0; i < 900; i++) { r.step(S, 0, 0, false); most = Math.max(most, r.newfoes.bars.length); }
  expect(most).toBe(BAR.most); for (const e of [...r.enemies]) r.kill(e); for (let i = 0; i < 40; i++) r.step(S, 0, 0, false); expect(r.newfoes.bars.length).toBe(0);
});

test("a cart that is hit hard while it warns goes back through its friends; left alone it rolls down its lane and rests", async () => {
  await room(SETUP); const { make, quiet, add, place, S, CART } = G();
  const go = (hit: boolean) => { const r = place(quiet(make())); r.wave = 8; r.hurtPlayer = () => {}; const c = add(r, "cart", r.px + 100, r.py), rats = [0, 1, 2].map((k) => add(r, "bulldog", r.px + 140 + k * 26, r.py)); for (const q of rats) q.stun = 99; const hp = rats.map((q) => q.hp);
    r.step(S, 0, 0, false); expect(c.state).toBe(1); expect(r.telegraphs.some((t: any) => t.own === c.id && t.line)).toBe(true); if (hit) r.dealDamage(c, c.max * (CART.share + 0.06), null, { noCrit: true }); const turned = c.state === 4; let rested = false, least = c.x;
    for (let i = 0; i < 200; i++) { r.step(S, 0, 0, false); least = Math.min(least, c.x); if (c.state === 3) rested = true; } return { turned, rested, left: least < r.px, bowled: rats.filter((q, k) => q.hp < hp[k]).length }; };
  expect(go(false)).toEqual({ turned: false, rested: true, left: true, bowled: 0 }); const b = go(true); expect(b.turned).toBe(true); expect(b.left).toBe(false); expect(b.bowled).toBe(3);
});

test("sheep walk in single file; a gap closes, and when the first falls all of them stand still", async () => {
  await room(SETUP); const { make, quiet, add, place, S, QUEUE } = G(), r = place(quiet(make())); r.hurtPlayer = () => {};
  const all = [0, 1, 2, 3, 4, 5].map((k) => add(r, "sheep", r.px + 110 + (k % 3) * 9, r.py + (k - 2) * 8)); for (let i = 0; i < 50; i++) r.step(S, 0, 0, false);
  const chain = () => { const live = all.filter((e) => !e.dead), front = live.filter((e) => e.lead === -1); const out = [front[0]]; for (let q = front[0]; q; ) { q = live.find((e) => e.lead === q.id)!; if (q) out.push(q); if (out.length > 9) break; } return { fronts: front.length, out }; };
  let c = chain(); expect(c.fronts).toBe(1); expect(c.out.length).toBe(6); const gap = (o: any[]) => Math.max(...o.slice(1).map((e, i) => Math.hypot(e.x - o[i].x, e.y - o[i].y))); expect(gap(c.out)).toBeLessThan(QUEUE.gap * 2.2);
  const [first, , third] = c.out; r.kill(third); r.step(S, 0, 0, false); c = chain(); expect(c.out.length).toBe(5); expect(c.out.every((e) => e.stun <= 0)).toBe(true); // a gap only closes
  r.kill(first); r.step(S, 0, 0, false); r.step(S, 0, 0, false); c = chain(); expect(c.fronts).toBe(1); expect(c.out.length).toBe(4); const at = c.out.map((e) => e.x); expect(c.out.every((e) => e.stun > 1)).toBe(true); for (let i = 0; i < 30; i++) r.step(S, 0, 0, false); expect(c.out.map((e) => e.x)).toEqual(at);
  for (let i = 0; i < 90; i++) r.step(S, 0, 0, false); expect(c.out.some((e, i) => e.x !== at[i])).toBe(true);
});

test("no line ever bites its own tail, however they mix", async () => {
  await room(SETUP); const { make, quiet, add, place, S } = G(), r = place(quiet(make(4, 11))); r.hurtPlayer = () => {}; let loops = 0;
  for (let i = 0; i < 1500; i++) { const live = r.enemies.filter((e: any) => !e.dead && e.kind === "sheep"); if (i % 12 === 0 && live.length < 60) add(r, "sheep", r.px + Math.cos(i) * 150, r.py + Math.sin(i * 1.7) * 150); if (i % 31 === 0 && live.length > 20) r.kill(live[(i * 7) % live.length]);
    r.step(S, Math.cos(i / 90), Math.sin(i / 70), false); const by = new Map(live.map((e: any) => [e.id, e])); if (i % 10 === 0) for (const e of live) { let q: any = e, n = 0; while (q && n++ < 100) q = q.lead >= 0 ? by.get(q.lead) : null; if (n > 99) loops++; } }
  expect(loops).toBe(0);
});

test("a night with all three replays exactly, in the city, the Depths and the Tower", async () => {
  test.setTimeout(150_000); await room(SETUP); const { Run, S, key } = G(), hooks = { openShrine() {}, pickShrine() {} };
  const met = new Set<string>();
  for (const [seed, stage, wave] of [[21, "city", 9], [22, "city", 9], [23, "city", 7], [24, "city", 10], [4, "depths", 0], [8, "tower", 0]] as const) {
    const r = new Run("bull", {}, seed, 1, [], [], stage); r.onEvent = () => {}; r.phase = "play"; r.devSetSkill(r.skills[0].id, 5); r.devSetPassive("vitality", 5); if (wave) r.devSkipWave(wave);
    for (let i = 0; i < 60 * 45 && r.phase !== "dead"; i++) { if (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); r.step(S, Math.round(Math.cos(i / 50) * 127) / 127, Math.round(Math.sin(i / 37) * 127) / 127, i % 97 === 0); for (const e of r.enemies) met.add(e.kind); }
    expect(r.tick).toBeGreaterThan(300); expect(key(Run.replay("bull", {}, seed, 1, JSON.parse(JSON.stringify(r.log)), hooks, [], [], stage))).toBe(key(r));
  }
  expect(["cart", "sheep", "tollman"].filter((k) => !met.has(k))).toEqual([]);
});
