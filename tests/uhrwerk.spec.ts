import { test, expect, type Page } from "@playwright/test";

// The Tower's own people: seven kinds of clockwork, the Regulator, three rooms for more than one of you, the hour that is
// painted wrong, and Perpetua, who winds it up every night.
const N = "(window.__night)", KEY = "stray-night-profile-v3";
test.setTimeout(240_000);
async function open(page: Page, query = "?all&tower") {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto(`/night.html${query}`, { timeout: 120_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 120_000 });
  return errors;
}
const kit = `
  const P = "/src/night/", { Run } = await import(P + "game/run.ts"), TW = await import(P + "game/tower.ts"), CW = await import(P + "game/clockwork.ts"), { dialAt } = await import(P + "world/tower.ts"), C = await import(P + "data/content.ts");
  const make = (cls = "cat", seed = 5) => { const r = new Run(cls, {}, seed, 1, [], [], "tower"); r.said = []; r.onEvent = (k, t, d) => r.said.push([k, t, d]); return r; };
  const cards = (r) => { while (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); };
  const tick = (r, mx = 0, my = 0, dash = false) => { cards(r); r.step(1 / 60, mx, my, dash); };
  const steps = (r, s, mx = 0, my = 0, god = true) => { for (let i = 0; i < s * 60; i++) { cards(r); if (god) r.hp = r.stats.maxHp; r.step(1 / 60, mx, my, false); } };
  const walk = (r, x, y, god = true, most = 9) => { for (let i = 0; i < most * 60; i++) { cards(r); const dx = x - r.px, dy = y - r.py, l = Math.hypot(dx, dy); if (l < 5) return true; if (god) r.hp = r.stats.maxHp; r.step(1 / 60, dx / l, dy / l, false); } return false; };
  const room = (r, goal, floor = 1, works = "none") => { r.tower.floor = floor; r.enemies.length = 0; r.tower.open({ goal, reward: "caps", works }); r.bossIntro = 0; return r.tower; };
  const empty = (r) => { r.tower.roster.length = r.enemies.length = 0; r.tower.hours.hush(); };
  /** An empty room with one of them in it, and nobody who shoots. */
  const alone = (kind, dx = 0, dy = -70, goal = "weights") => { const r = make(), w = room(r, goal, 9); empty(r); r.skills.length = 0; w.odd = 0; r.px = w.dial.cx; r.py = w.dial.cy + 40; const e = r.addEnemy(kind, r.px + dx, r.py + dy); e.spawn = 0; e.hp = e.max = 1e6; return { r, w, e }; };
  const past = (w, points, n) => { const rec = []; for (let i = 0; i <= 780; i++) { const t = i / 60, p = points.find((q) => t < q[2]) ?? points[points.length - 1]; rec.push(t, p[0], p[1], 1); } w.selves.push(w.self(rec, n)); w.stroke = n + 1; };
`;
const rules = <T>(page: Page, body: string) => page.evaluate(`(async () => { ${kit} ${body} })()`) as Promise<T>;

test("nobody of the Tower turns up in the streets or in The Depths, and Perpetua keeps the twelfth floor of every climb", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, unknown>>(page, `
    const stray = [], own = new Set(C.TOWER_ONLY); for (const stage of ["city", "depths", "tower", "harbor", "junkyard", undefined]) for (let i = 0; i < 80; i++) { const d = C.waveDef(i, stage); for (const [k] of d.pool) if (own.has(k)) stray.push(k); for (const k of d.fresh ?? []) if (own.has(k)) stray.push(k); if (own.has(d.boss)) stray.push(d.boss); }
    const keepers = []; for (let c = 0; c < 9; c++) keepers.push([0, 1, 2].map((q) => TW.towerKeeper(c, q)));
    return { stray, from: C.TOWER_ONLY.filter((k) => C.ENEMIES[k].from), cycle: C.BOSS_CYCLE.includes("winder") || C.DEPTHS_ONLY.includes("winder"), twelfth: keepers.every((k) => k[2] === "winder"), others: new Set(keepers.flatMap((k) => k.slice(0, 2))).size, twice: keepers.some((k) => new Set(k).size < 3) };`);
  expect(out, JSON.stringify(out)).toEqual({ stray: [], from: [], cycle: false, twelfth: true, others: 9, twice: false });
  expect(errors).toEqual([]);
});

test("the mouse runs down and takes double, the sentry moves on the second, the dancer only while you stand, the shadow follows the hand", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, any>>(page, `
    const mouse = (() => { const { r, e } = alone("windup", 120, 0); let down = 0, far = 0, far2 = 0; for (let i = 0; i < 60 * 12; i++) { const x = e.x, y = e.y; r.hp = r.stats.maxHp; tick(r); const d = Math.hypot(e.x - x, e.y - y); if (e.state === 2) { down++; far2 += d; } else far += d; } e.state = 1; const a = r.dealDamage(e, 100, null, { noCrit: true }), was = e.hp; e.state = 2; e.t = 9; r.dealDamage(e, 100, null, { noCrit: true }); const two = was - e.hp; const h = e.hp; e.state = 1; r.dealDamage(e, 100, null, { noCrit: true }); return { down: down / 60, still: far2, far, double: two / (h - e.hp) }; })();
    const tin = (() => { const { r, e } = alone("ticker", 150, -60); const on = []; let hits = 0; for (let i = 0; i < 60 * 9; i++) { const x = e.x, y = e.y; r.hp = r.stats.maxHp; r.iframes = 0; const hp = r.hp; tick(r); if (r.hp < hp) hits++; if (Math.hypot(e.x - x, e.y - y) > 0.2) on.push(((r.tower.t % 1) + 1) % 1); } return { late: on.filter((q) => q > 0.3).length, moved: on.length > 40, hits }; })();
    const dance = (() => { const { r, e } = alone("dancer", 120, 0); let x = e.x, y = e.y; steps(r, 1.2, 0, 1); steps(r, 0.5, 0, -1); const frozen = Math.hypot(e.x - x, e.y - y); x = e.x; y = e.y; steps(r, 1.2); return { frozen, moved: Math.hypot(e.x - x, e.y - y) }; })();
    const shade = (() => { const { r, w, e } = alone("gnomon", 0, 0); e.def = { ...e.def, speed: 0 }; const at = (t, k) => { w.t = t; const a = CW.shadowOf(r), ux = Math.cos(a), uy = Math.sin(a) * 0.8, l = Math.hypot(ux, uy); e.x = w.dial.cx; e.y = w.dial.cy - 30; e.t2 = 1; r.px = e.x + (ux / l) * 60 * k; r.py = e.y + (uy / l) * 60 * k; r.iframes = 0; r.hurtT = 0; r.hp = r.stats.maxHp; tick(r); return r.stats.maxHp - r.hp; }; return { inIt: at(3, 1), other: at(3.02, -1), later: at(9, 1) }; })();
    return { mouse, tin, dance, shade };`);
  expect(out.mouse.down, JSON.stringify(out)).toBeGreaterThan(1.5); expect(out.mouse.still).toBeLessThan(2); expect(out.mouse.far).toBeGreaterThan(200); expect(out.mouse.double).toBeGreaterThan(1.7); expect(out.mouse.double).toBeLessThan(2.4);
  expect(out.tin.moved).toBe(true); expect(out.tin.late).toBe(0); expect(out.tin.hits).toBeGreaterThan(0);
  expect(out.dance.frozen).toBeLessThan(6); expect(out.dance.moved).toBeGreaterThan(25);
  expect(out.shade.inIt).toBeGreaterThan(0); expect(out.shade.later).toBeGreaterThan(0); expect(out.shade.other).toBe(0);
  expect(errors).toEqual([]);
});

test("the hound holds one of you, the Turnback gets up unless a heel stops it, the dealer takes seconds and gives them back, the Regulator falls for good", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, any>>(page, `
    const hound = (() => { const { r, w, e } = alone("yesterhound", 0, 0); const [a, b] = w.plates; past(w, [[a.x, a.y, 13]], 1); e.x = a.x + 30; e.y = a.y; const on = []; let held = 0; for (let i = 0; i < 60 * 6; i++) { r.hp = r.stats.maxHp; tick(r); if (w.selves[0].held > 0) held++; on.push(a.on); } return { held: held / 60, lost: on.filter((n) => n === 0).length > 60, back: on[on.length - 1], people: w.people().length }; })();
    const fall = (heel) => { const { r, w, e } = alone("turnback", 150, -90); e.hp = e.max = 40; steps(r, 3.5); const was = [e.x, e.y]; r.kill(e); const lies = e.state, open = CW.clockworkOpen(e); if (heel) { r.px = e.x; r.py = e.y; steps(r, 0.6); } else { r.px = w.dial.cx - 200; r.py = w.dial.cy; steps(r, 2.8); } return { lies, open, dead: e.dead || !r.enemies.includes(e), up: !e.dead && e.state !== 9, away: Math.hypot(e.x - was[0], e.y - was[1]) }; };
    const self = (() => { const { r, w, e } = alone("turnback", 150, -90); e.hp = e.max = 40; steps(r, 1); past(w, [[e.x, e.y, 13]], 1); r.px = w.dial.cx - 200; r.kill(e); steps(r, 0.8); return e.dead || !r.enemies.includes(e); })();
    const dealer = (() => { const { r, w, e } = alone("secondhand", 20, 0); e.hp = e.max = 30; const full = w.length; let least = full; for (let i = 0; i < 60 * 3; i++) { r.hp = r.stats.maxHp; tick(r); least = Math.min(least, w.length); } const stolen = w.stolen, loot = e.loot; r.kill(e); steps(r, 1.5); return { full, least, stolen, loot, back: w.length }; })();
    const big = (() => { const r = make(), w = room(r, "weights", 9); empty(r); r.skills.length = 0; const p = dialAt(w.dial, 12, 0.5); w.roster.push({ kind: "regulator", x: p.x, y: p.y, at: 0, elite: true, shield: null, hp: 1, paid: false, out: false }); w.muster(); steps(r, 3); const e = r.enemies.find((q) => q.kind === "regulator"), called = w.hours.list.length; r.kill(e); const hushed = w.hours.list.filter((q) => q.hit <= 0).length; w.t = w.length; steps(r, 2); return { called, hushed, stroke: w.stroke, again: r.enemies.some((q) => q.kind === "regulator" && !q.dead), elite: e.elite }; })();
    const hour = (() => { const r = make(), w = room(r, "weights", 9); empty(r); r.skills.length = 0; const hit = (h, at, dash) => { const p = dialAt(w.dial, at, 0.5); r.px = p.x; r.py = p.y; r.hp = r.stats.maxHp; r.iframes = 0; w.hours.call(h, 0.2, 0.1); for (let i = 0; i < 20; i++) { r.dashT = dash ? 0.1 : 0; r.iframes = 0; tick(r); } w.hours.hush(); return Math.round((1 - r.hp / r.stats.maxHp) * 100); }; return [hit(3, 3), hit(3, 6), hit(3, 3, true), hit(12, 12)]; })();
    return { hound, up: fall(false), stop: fall(true), self, dealer, big, hour };`);
  expect(out.hound.held, JSON.stringify(out)).toBeGreaterThan(2); expect(out.hound).toMatchObject({ lost: true });
  expect(out.up).toMatchObject({ lies: 9, open: 0, up: true, dead: false }); expect(out.up.away).toBeGreaterThan(10);
  expect(out.stop).toMatchObject({ dead: true }); expect(out.self).toBe(true);
  expect(out.dealer.stolen).toBeGreaterThan(0); expect(out.dealer.least).toBeLessThan(out.dealer.full - 0.8); expect(out.dealer.back).toBeGreaterThan(out.dealer.full - 0.05);
  expect(out.big.called).toBeGreaterThanOrEqual(3); expect(out.big).toMatchObject({ hushed: 0, stroke: 2, again: false, elite: true });
  expect(out.hour.map((n: number) => n > 5 && n < 20)).toEqual([true, false, false, true]); expect(out.hour.slice(1, 3)).toEqual([0, 0]);
  expect(errors).toEqual([]);
});

test("the scales, the flame and the night watch can be solved with the help of former selves on every quarter, and no room minds running counterclockwise", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<{ bad: string[]; solo: string[] }>(page, `
    const bad = [], solo = [];
    for (const floor of [2, 5, 9, 14, 22]) for (const goal of ["scales", "flame", "watch", "weights", "winding", "swarm"]) for (const works of goal === "flame" ? ["none", "gears", "pendulum"] : ["none", "counter"]) {
      const name = [goal, floor, works].join(" "), r = make("cat", floor * 13 + goal.length), w = room(r, goal, floor, works), d = w.dial, turned = works === "counter";
      const spots = goal === "scales" ? w.scales.pans : goal === "flame" ? [w.flame.home, ...w.flame.lamps] : goal === "watch" ? w.watch.locks : goal === "weights" ? w.plates : goal === "winding" ? w.wheels : [];
      for (const s of spots) if (r.col.circleBlocked(s.x, s.y, 6)) bad.push(name + " blocked"); for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y) < 50) bad.push(name + " crowded");
      if (goal !== "swarm") { empty(r); r.skills.length = 0; }
      let n = 1; const stay = (p) => past(w, [[p.x, p.y, 13]], n++); let to = null;
      if (goal === "weights" || goal === "winding") { spots.slice(1).forEach(stay); if (goal === "winding") stay(spots[0]); to = spots[0]; }
      if (goal === "scales") { const [a, b] = w.scales.pans, need = Math.max(w.scales.need, a.iron, b.iron), team = [...Array(need - a.iron).fill(a), ...Array(need - b.iron).fill(b)]; team.slice(1).forEach(stay); to = team[0]; }
      if (goal === "watch") { const q = spots.reduce((s, l) => [s[0] + (l.x - d.cx) / d.rx, s[1] + (l.y - d.cy) / d.ry], [0, 0]), k = Math.hypot(...q) || 1; stay({ x: d.cx - (q[0] / k) * 40, y: d.cy - (q[1] / k) * 34 }); spots.slice(1).forEach(stay); to = spots[0]; }
      if (goal === "flame") { // a chain of hands: everybody stands where the one before lets go
        const way = []; for (let i = 1; i < spots.length; i++) for (let k = 0; k < 40; k++) way.push([spots[i - 1].x + ((spots[i].x - spots[i - 1].x) * k) / 40, spots[i - 1].y + ((spots[i].y - spots[i - 1].y) * k) / 40]); way.push([spots[spots.length - 1].x, spots[spots.length - 1].y]);
        const leg = 40, runs = []; for (let i = 0; i < way.length - 1; i += leg) runs.push(way.slice(i, i + leg + 1)); const T = 2.4;
        runs.forEach((part, i) => { if (i === runs.length - 1) return; const pts = []; pts.push([part[0][0], part[0][1], 0.2 + i * T]); part.forEach((p, k) => pts.push([p[0], p[1], 0.2 + i * T + ((k + 1) / part.length) * T])); pts.push([part[part.length - 1][0], part[part.length - 1][1], 13]); past(w, pts, n++); });
        const mine = runs[runs.length - 1]; r.px = mine[0][0]; r.py = mine[0][1]; for (let i = 0; i < 60 * 12 && w.state === "stroke" && w.flame.by !== 0; i++) { r.hp = r.stats.maxHp; tick(r); } for (let i = 0; i < 60 * 3 && w.state === "stroke"; i++) { const q = mine[mine.length - 1], dx = q[0] - r.px, dy = q[1] - r.py, l = Math.hypot(dx, dy) || 1, v = Math.min(l, 2.6); r.px += (dx / l) * v; r.py += (dy / l) * v; tick(r); }
      }
      if (to) { r.px = to.x; r.py = to.y; }
      for (let i = 0; i < 60 * 12.4 && w.state === "stroke" && w.stroke === n; i++) { r.hp = r.stats.maxHp; tick(r); if (goal === "swarm" && i % 6 === 0) for (const e of r.enemies.slice()) if (!e.dead && e.spawn <= 0) { r.kill(e); if (e.state === 9) { e.state = 10; r.kill(e); } } }
      if (w.state !== "clear") bad.push(name + " " + w.state + " " + w.stroke + " " + w.left + (w.flame ? " lit " + w.flame.lamps.map((l) => l.lit) : "") + (w.watch ? " p " + w.watch.locks.map((l) => l.p.toFixed(2)) : ""));
    }
    // And nobody does it alone: one of you on one pan, one lock under the look, one hand for three seconds.
    for (const goal of ["scales", "watch"]) { const r = make("cat", 3), w = room(r, goal, 5), q = goal === "scales" ? w.scales.pans[0] : w.watch.locks[0]; empty(r); r.skills.length = 0; r.px = q.x; r.py = q.y; steps(r, 12); solo.push(w.state); }
    return { bad, solo };`);
  expect(out.bad).toEqual([]); expect(out.solo).toEqual(["stroke", "stroke"]);
  expect(errors).toEqual([]);
});

test("a swarm with clockwork in it is over within one stroke, and the first floor knows nothing of any of them", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, any>>(page, `
    const own = new Set(C.TOWER_ONLY), seen = {}, wrong = []; let first = 0, most = 0;
    for (let s = 1; s <= 12; s++) { const r = make("cat", s * 7); first += r.tower.roster.filter((q) => own.has(q.kind)).length;
      for (const floor of [1, 2, 5, 9, 12]) for (const goal of ["swarm", "weights", "twins"]) { const w = room(r, goal, floor === 12 ? 13 : floor); for (const q of w.roster) if (own.has(q.kind)) { seen[q.kind] = (seen[q.kind] ?? 0) + 1; const k = CW.KIN.find((o) => o.kind === q.kind); if (k ? w.floor < k.floor || (goal === "swarm" && !k.swarm) : w.floor < CW.REGULATOR_FROM || goal !== "weights") wrong.push([q.kind, w.floor, goal].join(" ")); } if (goal === "swarm") most = Math.max(most, Math.max(...w.roster.map((q) => q.at))); } }
    return { first, wrong, kinds: Object.keys(seen).sort(), most };`);
  expect(out, JSON.stringify(out)).toMatchObject({ first: 0, wrong: [], kinds: ["dancer", "gnomon", "regulator", "secondhand", "ticker", "turnback", "windup", "yesterhound"] });
  expect(out.most).toBeLessThan(6);
  expect(errors).toEqual([]);
});

test("whoever stands on the hour that is painted wrong when the bell goes sits down between twelve and one, and goes on from there", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, any>>(page, `
    let r, w, n = 0; do { r = make("cat", 100 + n); w = room(r, "weights", 2); } while (!w.odd && ++n < 80);
    const odd = w.odd, p = dialAt(w.dial, odd, 0.84), blocked = r.col.circleBlocked(p.x, p.y, 6), busy = w.plates.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 40); empty(r); r.skills.length = 0; steps(r, 2);
    r.px = p.x; r.py = p.y; r.hp = r.stats.maxHp * 0.3; const hp = r.hp; r.strikeBell(); steps(r, 1.2, 0, 0, false); const goal = w.goal, state = w.state, up = r.hp / r.stats.maxHp, seats = w.selves.length, three = w.pedestals.length, found = w.found, floor = w.floor;
    const spots = [...w.pedestals, ...w.offers, ...w.stairs], bad = spots.filter((s) => r.col.circleBlocked(s.x, s.y, 6)).length; const m = w.pedestals[2]; walk(r, m.x, m.y); steps(r, 2.2); const owned = w.owned.size; const s = w.stairs[0]; walk(r, s.x + 30, s.y + 20); walk(r, s.x, s.y); steps(r, 2.5);
    const q = make("cat", 100 + n), v = room(q, "weights", 2); empty(q); q.skills.length = 0; steps(q, 2); q.strikeBell(); steps(q, 1.2, 0, 0); // same room, but somewhere else
    return { odd, blocked, busy, goal, state, up, seats, three, found, floor, bad, owned, next: w.floor, after: w.goal, other: v.goal, tries: n };`);
  expect(out, JSON.stringify(out)).toMatchObject({ blocked: false, busy: false, goal: "minute", state: "landing", seats: 5, three: 3, found: 1, floor: 2, bad: 0, owned: 1, next: 3, after: "boss", other: "weights" });
  expect(out.up).toBeGreaterThan(0.85); expect(out.tries).toBeLessThan(60);
  expect(errors).toEqual([]);
});

test("nothing gets stuck or lost: a full hand of arcana, what lies on the floor before the odd hour, rings after a room is won", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, any>>(page, `
    // All twelve cards in hand: no table without cards, a chest instead, in the Tower and in the canal.
    const { ARCANA_IDS } = await import(P + "data/arcana.ts"), full = [];
    for (const stage of ["tower", "depths"]) { const r = new Run("cat", {}, 5, 1, [], [], stage); r.onEvent = () => {}; if (stage === "tower") { room(r, "weights", 9); empty(r); } r.skills.length = 0; r.arcana = [...ARCANA_IDS]; r.pickups.length = 0; r.enemies.length = 0; const caps0 = r.found.length;
      if (stage === "tower") r.tower.pay("arcana"); else r.dive.pay("arcana", r.px, r.py - 20, 1); let chest = 0; const was = []; for (let i = 0; i < 90; i++) { r.hp = r.stats.maxHp; r.enemies.length = 0; if (r.phase !== "play") was.push(r.phase); if (r.phase === "levelup") r.choose(0); r.step(1 / 60, 0, 0, false); if (r.pickups.some((q) => q.kind === "chest")) chest = 1; }
      full.push([was.includes("arcana"), chest || r.found.length > caps0]); r.openArcana(); full.push(r.phase !== "arcana"); }
    // Loot on the floor when somebody steps through the odd hour.
    let r, w, n = 0; do { r = make("cat", 100 + n); w = room(r, "weights", 2); } while (!w.odd && ++n < 80);
    const p = dialAt(w.dial, w.odd, 0.84); empty(r); r.skills.length = 0; steps(r, 2); const caps = r.caps; for (let i = 0; i < 3; i++) r.drop("caps", w.dial.cx - 60 + i * 60, w.dial.cy - 90, 10); r.px = p.x; r.py = p.y; r.strikeBell(); steps(r, 1.2);
    // A ring that is still running when the room is won.
    const q = make(), v = room(q, "weights", 9); empty(q); q.skills.length = 0; q.ring(q.px + 30, q.py, 60, 120, 9, "none", "#fff", { hostile: true }); q.ring(q.px, q.py, 60, 120, 9, "none", "#fff", {}); const before = q.rings.length; v.solve();
    return { full, minute: w.goal, got: r.caps - caps >= 30, left: r.pickups.length, before, rings: q.rings.filter((x) => x.hostile).length, own: q.rings.length };`);
  expect(out, JSON.stringify(out)).toMatchObject({ minute: "minute", got: true, left: 0, before: 2, rings: 0, own: 1 });
  expect(out.full.map((f: unknown) => (Array.isArray(f) ? [f[0], !!f[1]] : f))).toEqual([[false, true], true, [false, true], true]);
  expect(errors).toEqual([]);
});

test("Perpetua: eight moves in two phases, each does something, her way back can be jammed, and her fall opens the landing", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<Record<string, any>>(page, `
    const { BOSSES } = await import(P + "game/bossdefs.ts"), def = BOSSES.winder, names = def.moves.map((m) => m.name), did = {};
    const hall = (seed = 21) => { const r = make("cat", seed), w = r.tower; w.floor = 11; w.open({ goal: "boss", reward: "none", works: "none" }); r.skills.length = 0; for (let i = 0; i < 60 * 9 && r.bossIntro > 0; i++) tick(r); return { r, w, b: r.boss }; };
    for (let i = 0; i < names.length; i++) { const { r, w, b } = hall(20 + i), p2 = !!def.moves[i].p2; if (p2) { b.boss.phase = 1; b.hp = b.max * 0.4; } b.cd = 99; past(w, [[w.dial.cx, w.dial.cy + 90, 13]], 1); steps(r, 5.5); r.px = w.dial.cx - 120; r.py = w.dial.cy + 60; b.x = w.dial.cx + 120; b.y = w.dial.cy; b.state = 1; b.tell = true; b.t = 0.9; b.boss.v = i; b.boss.held = true; const a = Math.atan2(r.py - b.y, r.px - b.x); b.dx = Math.cos(a); b.dy = Math.sin(a);
      const hit = (k) => r.stats.maxHp * k, x0 = b.x, before = r.enemies.length; def.moves[i].tele?.({ run: r, e: b, p2, hit, ang: a, dist: 200, col: def.color }, b.t); let hours = 0, crank = 0, turned = 0, hurt = 0, recall = 0, far = 0, mice = 0; for (let k = 0; k < 60 * 4.5; k++) { r.hp = r.stats.maxHp; r.iframes = 0; b.cd = 99; tick(r); hurt = Math.max(hurt, 1 - r.hp / r.stats.maxHp); hours = Math.max(hours, w.hours.list.length); crank ||= w.turning ? 1 : 0; turned ||= w.selves.some((s) => s.turned > 0) ? 1 : 0; recall ||= w.recall ? 1 : 0; far = Math.max(far, Math.hypot(b.x - x0, b.y - w.dial.cy)); mice = Math.max(mice, r.enemies.filter((e) => e.kind === "windup").length); }
      did[names[i]] = { hours, crank, turned, recall, far: Math.round(far), mice, hurt: +hurt.toFixed(2) }; }
    const jam = (() => { const { r, w, b } = hall(40); b.cd = 99; steps(r, 2); b.hp = b.max * 0.8; w.recall = { x: b.x - 150, y: b.y, hp: b.max, t: 0, max: 1, hold: 0, stopped: false, own: b.id }; b.state = 1; b.t = 1; b.boss.v = 4; b.boss.held = true; past(w, [[b.x - 150, b.y, 13]], 1); r.px = b.x + 120; const x = b.x, hp = b.hp; steps(r, 1.3); return { jammed: w.jammed, state: b.state, stunned: b.t > 2, stays: Math.abs(b.x - x) < 5, hurt: b.hp < hp }; })();
    const back = (() => { const { r, w, b } = hall(41); b.cd = 99; steps(r, 1); b.hp = b.max * 0.8; const side = b.x < w.dial.cx ? 1 : -1, x = b.x + side * 150, y = b.y; w.recall = { x, y, hp: b.max, t: 0, max: 1, hold: 0, stopped: false, own: b.id }; b.state = 1; b.t = 1; b.boss.v = 4; b.boss.held = true; r.px = b.x - side * 120; const hp = b.hp; steps(r, 1.2); return { there: Math.hypot(b.x - x, b.y - y) < 40, healed: b.hp > hp, most: b.hp <= hp + b.max * 0.065 }; })();
    // Whatever she remembers, the spot is inside the fire.
    const inside = (() => { let n = 0, out = 0; for (let s = 0; s < 12; s++) { const { r, w, b } = hall(60 + s), a = r.arena; b.cd = 99; for (let i = 0; i < 60 * 3; i++) { b.x = a.x + Math.cos(s) * (a.r + 60); b.y = a.y + Math.sin(s) * (a.r + 60); r.hp = r.stats.maxHp; tick(r); b.x = a.x + Math.cos(s) * (a.r + 60); b.y = a.y + Math.sin(s) * (a.r + 60); } r.px = a.x - Math.cos(s) * 90; r.py = a.y - Math.sin(s) * 90; def.moves[4].tele({ run: r, e: b, p2: false, hit: (k) => k, ang: 0, dist: 100, col: def.color }, 1); if (w.recall) { n++; if (Math.hypot(w.recall.x - a.x, w.recall.y - a.y) > a.r - 20) out++; } } return { some: n > 6, out }; })();
    const end = (() => { const { r, w, b } = hall(42); b.hp = b.max * 0.45; steps(r, 1); const phase = b.boss.phase; steps(r, 5); r.kill(r.boss); steps(r, 3); return { kind: b.kind, phase, state: w.state, pedestals: w.pedestals.length, lift: !!r.exfil, counted: r.bossKinds.has("winder"), hush: w.hours.list.length }; })();
    return { names, did, jam, back, inside, end };`);
  expect(out.names).toHaveLength(8); const d = out.did, s = JSON.stringify(out);
  expect(d["Quarter Past"].hours, s).toBeGreaterThanOrEqual(3); expect(d["Strike Twelve"].hours, s).toBeGreaterThanOrEqual(8); expect(d["Unwinding"].far, s).toBeGreaterThan(120); expect(d["Small Works"].mice, s).toBe(5); expect(d["Take It Back"].recall, s).toBe(1); expect(d["Turn the Hands"].crank, s).toBe(1); expect(d["Old Company"].turned, s).toBe(1); expect(d["One Hour Left"].hours, s).toBeGreaterThanOrEqual(10);
  for (const [k, v] of Object.entries(d) as [string, any][]) expect(v.hurt, k + s).toBeLessThan(0.75); // nothing of hers takes a full life at once
  expect(out.jam, s).toEqual({ jammed: 1, state: 2, stunned: true, stays: true, hurt: true }); expect(out.back, s).toEqual({ there: true, healed: true, most: true });
  expect(out.inside, s).toEqual({ some: true, out: 0 });
  expect(out.end, s).toEqual({ kind: "winder", phase: 1, state: "landing", pedestals: 3, lift: true, counted: true, hush: 0 });
  expect(errors).toEqual([]);
});

test("a climb through all of it replays exactly", async ({ page }) => {
  const errors = await open(page);
  const out = await rules<{ list: unknown[]; bad: string[] }>(page, `
    // Both the live run and its replay start higher up, in the room we want; everything after that is played by hand.
    const proto = TW.Tower.prototype, step = proto.step, list = [], bad = [], begun = new WeakSet(); let begin = null;
    proto.step = function (dt) { if (!begun.has(this)) { begun.add(this); this.floor = begin.floor; this.run.enemies.length = 0; this.open({ goal: begin.goal, reward: "gear", works: begin.works }); } return step.call(this, dt); };
    const key = (q) => [q.tick, q.score, q.kills, q.px, q.py, q.hp, q.caps, q.enemies.length, q.enemies.reduce((a, e) => a + e.x * 3 + e.y + e.hp + e.state, 0), q.tower.floor, q.tower.goal, q.tower.state, q.tower.stroke, q.tower.stolen, q.tower.jammed, q.tower.hours.list.length, q.boss?.hp].join();
    try {
      for (const [floor, goal, works, cls, secs] of [[9, "flame", "gears", "cat", 45], [10, "scales", "counter", "dog", 45], [9, "watch", "none", "zombie", 45], [6, "weights", "counter", "dragon", 45], [11, "boss", "none", "cat", 70], [15, "swarm", "hand", "dog", 30]]) {
        begin = { floor, goal, works }; const r = new Run(cls, {}, floor * 91 + 7, 1, [], [], "tower"); r.onEvent = () => {}; const kin = new Set(); let was = 0;
        for (let i = 0; i < secs * 60 && r.phase !== "dead"; i++) { cards(r); const a = Math.sin(i / 47) * 2.4 + i / 190; if (i % 400 === 399) r.strikeBell(); r.step(1 / 60, Math.round(Math.cos(a) * 100) / 100, Math.round(Math.sin(a) * 100) / 100, i % 95 === 0); for (const e of r.enemies) if (C.TOWER_ONLY.includes(e.kind)) kin.add(e.kind); was = Math.max(was, r.tower.selves.length); }
        const live = key(r); if (r.phase === "play") r.phase = "paused"; const again = Run.replay(cls, {}, floor * 91 + 7, 1, r.log, { openShrine() {}, pickShrine() {} }, [], [], "tower"), other = key(again);
        list.push([goal, works, r.phase, r.tick, was, [...kin].join(" ")]); if (other !== live) bad.push(goal + " " + live + " / " + other);
      }
    } finally { proto.step = step; }
    return { list, bad };`);
  expect(out.bad, JSON.stringify(out.list)).toEqual([]); expect(out.list).toHaveLength(6); console.log(JSON.stringify(out.list));
  expect(errors).toEqual([]);
});

test("in the real game: up to the floor of the mice, save, reload, and it stands exactly where it stood", async ({ page }) => {
  const errors = await open(page);
  if (await page.locator("#cr-save").isVisible()) await page.click("#cr-save");
  await page.evaluate(`${N}.climb()`); await page.waitForFunction(`!!${N}.run?.tower`);
  const up = await page.evaluate(`(async () => { ${kit}
    const r = ${N}.run, w = r.tower, on = r.onEvent, go = (x, y, s = 9) => { for (let i = 0; i < s * 60 && r.phase !== "dead"; i++) { cards(r); const dx = x - r.px, dy = y - r.py, l = Math.hypot(dx, dy); if (l < 5) return; r.step(1 / 60, dx / l, dy / l, false); } }, wait = (f, s = 20) => { for (let i = 0; i < s * 60 && !f() && r.phase !== "dead"; i++) tick(r); };
    r.onEvent = (k, ...a) => { if (k === "towerfloor" || k === "towerclear") on.call(r, k, ...a); }; // the cards are chosen here, not on the screen
    r.bossIntro = 0; go(w.plates[0].x, w.plates[0].y); wait(() => w.t > 1); r.strikeBell(); wait(() => w.stroke === 2 && w.state === "stroke"); go(w.plates[1].x, w.plates[1].y); wait(() => w.state === "clear"); wait(() => false, 2.5); const s = w.stairs[0]; go(s.x, s.y); wait(() => w.floor === 1); wait(() => false, 2); r.onEvent = on;
    return { floor: w.floor, phase: r.phase }; })()`);
  expect(up).toEqual({ floor: 1, phase: "play" });
  await page.keyboard.press("Escape"); await expect(page.locator("#save-quit")).toBeVisible();
  const key = `((r) => ({ tick: r.tick, hp: r.hp, floor: r.tower.floor, goal: r.tower.goal, foes: r.enemies.map((e) => [e.kind, e.x, e.y, e.state]), roster: r.tower.roster.map((q) => q.kind) }))(${N}.run)`;
  const was = await page.evaluate(key) as { roster: string[] }; expect(was.roster).toContain("windup");
  await page.click("#save-quit"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  await page.reload(); await page.click("#resume-run", { timeout: 60_000 }); await expect(page.locator("#resume")).toBeVisible({ timeout: 45_000 });
  expect(await page.evaluate(key)).toEqual(was);
  expect(errors).toEqual([]);
});

test("an old save opens the book: the clockwork has its own shelf, unmet until you meet it, and Perpetua is announced for the twelfth floor", async ({ page }) => {
  const errors = await open(page, "?all");
  if (await page.locator("#cr-save").isVisible({ timeout: 20_000 }).catch(() => false)) await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 });
  // The way a save looked before any of this: feats without the new counters.
  await page.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); p.bosses = ["ratking"]; p.feats = { ...(p.feats ?? {}), bestiary: { rat: 12, windup: 4 } }; for (const q of ["minutes", "jammed"]) delete p.feats[q]; Storage.prototype.setItem.call(localStorage, k, JSON.stringify(p)); Storage.prototype.setItem = () => {}; }, KEY);
  for (const [w, h] of [[1422, 800], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h }); await page.reload(); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 });
    await page.evaluate(`document.querySelector("#hub-codex").click()`); await page.evaluate(`document.querySelector("#to-bestiary").click()`);
    await expect(page.locator(".bestiary h3", { hasText: "Clockwork" })).toBeVisible(); const all = page.locator(".bestiary");
    await expect(all).toContainText("Wind-Up Mouse"); await expect(all).toContainText("Waits on the twelfth floor of The Tower"); await expect(all).toContainText("Lives in The Tower"); await expect(all).not.toContainText("Perpetua");
    expect(await page.evaluate(`(() => { const b = document.querySelector(".bestiary"); return b.scrollWidth - b.clientWidth; })()`)).toBeLessThan(3);
  }
  expect(errors).toEqual([]);
});
