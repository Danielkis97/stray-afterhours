import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// What the twelve can do on a key of their own (game/abilities), what levels bring when there is no last one any more
// (game/smallhours), the breath that turns its head, who remembers whom, and the short words on the cards. No browser
// except where the page itself is asked.
const SETUP = `(async () => {
  const load = globalThis.load ?? ((q) => import("/src/night/" + q + ".ts"));
  const [{ Run, RULES }, { ABILITIES, GROW, LEARN }, { CLASS_IDS, CLASSES, ENEMIES }, small, content] = await Promise.all(["game/run", "data/abilities", "data/content", "data/smallhours", "data/content"].map((p) => load(p)));
  const hooks = { openShrine() {}, pickShrine() {} };
  // A quiet street: nobody comes by himself, nobody levels, and the skills keep still, so only the ability speaks.
  const quiet = (cls, o = {}) => {
    const r = new Run(cls, {}, o.seed ?? 7, 1, [], [], o.stage ?? "city"); r.log.rules = o.rules ?? RULES; r.said = []; r.onEvent = (k, t, d) => r.said.push([k, t, d]); r.calls = []; r.sound = { play: (c) => r.calls.push(c), loop() {} };
    r.spawnTick = () => {}; r.street.step = () => {}; r.rivals.step = () => {}; r.missions.step = () => {}; r.swarmEvent = () => {}; r.eventT = 1e9; r.goldT = 1e9; r.level = o.level ?? 3; r.xp = -1e9; for (const s of r.skills) s.cd = 1e9; r.enemies.length = 0; r.shots.length = 0;
    // An open place to stand on.
    if (!r.indoors) { let best = null; for (let y = 300; y < 1500 && !best; y += 32) for (let x = 300; x < 2500 && !best; x += 32) { let ok = true; for (let dy = -120; dy <= 120 && ok; dy += 8) for (let dx = -200; dx <= 200 && ok; dx += 8) if (r.col.blocked(x + dx, y + dy)) ok = false; if (ok) best = { x, y }; } if (best) { r.px = best.x; r.py = best.y; } }
    r.flow.update(r.px, r.py); return r;
  };
  const foe = (r, dx, dy, kind = "rat", hp = 5000) => { const e = r.addEnemy(kind, r.px + dx, r.py + dy); e.spawn = 0; e.hp = e.max = hp; return e; };
  const bolt = (r, dx, dy, vx, vy, kind = "bullet") => { const s = { kind, x: r.px + dx, y: r.py + dy, vx, vy, r: 4, damage: 6, el: null, life: 3, pierce: 0, hit: new Set(), hostile: true, t: 0 }; r.shots.push(s); return s; };
  const go = (r, secs, mx = 0, my = 0) => { for (let i = 0; i < Math.round(secs * 60); i++) { r.waveT = Math.min(r.waveT, 5); r.step(1 / 60, mx, my, false); if (r.phase !== "play" && r.phase !== "dead") r.phase = "play"; } };
  const key = (r) => JSON.stringify([r.px, r.py, r.hp, r.iframes, r.ult, r.castT, r.dashT, r.rng.s ?? r.rng.state ?? r.rng, r.enemies.map((e) => [e.x, e.y, e.hp, e.stun, e.slow, e.freeze, e.vx, e.spawn]), r.shots.map((s) => [s.x, s.y, s.vx, s.hostile, s.life]), r.zones.length, r.particles.length, r.log.events.length, r.ability.t, r.ability.cd, r.ability.things.length]);
  globalThis.G = { Run, RULES, ABILITIES, GROW, LEARN, CLASS_IDS, CLASSES, ENEMIES, small, content, quiet, foe, bolt, go, key, hooks };
})()`;
const SHOT_OF = {} as Record<string, never>; void SHOT_OF;
test.afterAll(shut);

test("twelve abilities: unknown at first, learned at level 3, and a refused press changes nothing at all", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G; return G.CLASS_IDS.map((c: string) => {
    const r = G.quiet(c, { level: 1 }); G.foe(r, 30, 0); G.foe(r, -60, 10); G.bolt(r, 80, -10, -60, 0); G.go(r, 0.1); const no = (r2: any) => { const was = G.key(r2), said = r2.useAbility(); return !said && G.key(r2) === was; };
    const young = no(r); r.level = G.LEARN; const early = r.said.some((s: any) => s[0] === "learned"); G.go(r, 0.05); const learned = r.said.filter((s: any) => s[0] === "learned").map((s: any) => s[1]);
    const events = r.log.events.length, used = r.useAbility(), wrote = r.log.events.slice(events).map((e: any) => e[1]), on = r.ability.on, heard = r.calls.some((q: string) => q.startsWith("c:") && q !== "c:learn" || q === "quack" || q === "bark" || q === "whoosh");
    r.ability.t = Math.min(r.ability.t, 0.01); if (c === "dragon") r.ability.age = 1; G.go(r, 1); const cooling = !r.ability.on && r.ability.cd > 0, wait = no(r); r.bossIntro = 1; r.ability.cd = 0; const intro = no(r); r.bossIntro = 0; r.phase = "levelup"; const card = no(r);
    return { c, young, early, learned: learned.length, name: learned[0] === G.ABILITIES[c].name, used, wrote, on, heard, cooling, wait, intro, card }; }); });
  for (const o of out) expect(o, o.c).toEqual({ c: o.c, young: true, early: false, learned: 1, name: true, used: true, wrote: [30], on: true, heard: true, cooling: true, wait: true, intro: true, card: true });
  expect(out).toHaveLength(12);
});

test("each one does what its card says", async () => {
  const page = await room(SETUP);
  const out: any = await page.evaluate(() => { const G = (globalThis as any).G, res: any = {}, d = (e: any, r: any) => Math.hypot(e.x - r.px, e.y - r.py);
    { const r = G.quiet("cat"); r.face = 1; const e = G.foe(r, 80, 0), far = G.foe(r, -90, 0), s = G.bolt(r, 95, -8, -200, 0); r.useAbility(); const x = e.x, sx = s.x, fx = far.x; G.go(r, 1.5); res.cat = [Math.abs(e.x - x) < 0.5, s.x === sx, Math.abs(far.x - fx) > 5, e.hp === e.max]; G.go(r, 1); res.cat.push(e.hp < e.max); }
    { const r = G.quiet("bear"); const e = G.foe(r, 40, 0), s = G.bolt(r, 60, -10, -220, 0); r.useAbility(); const x = r.px; G.go(r, 1.1, 1, 0); res.bear = [r.hp === r.stats.maxHp, e.hp < e.max, r.px === x, !s.hostile || s.life <= 0, r.ability.n >= 2]; }
    { const r = G.quiet("bunny"); r.face = 1; const e = G.foe(r, 90, 4), s = G.bolt(r, 120, -8, -200, 0), f = G.foe(r, 95, -10, "pigeon"); r.useAbility(); G.go(r, 1.6); res.bunny = [e.x > r.px + 36, s.life <= 0, G.ENEMIES.pigeon.flying ? f.x < r.px + 50 || r.hp < r.stats.maxHp : true]; }
    { const r = G.quiet("devil"); const x = r.px, first = r.useAbility(), soon = r.useAbility(); G.go(r, 0.9, 1, 0); const at = r.px, second = r.useAbility(); G.go(r, 0.7, 1, 0); const e = G.foe(r, x - r.px + 14, 0); const back = r.px; G.go(r, 0.9, -1, 0); res.devil = [first, soon, second, Math.abs(r.px - x) < 60 && back - r.px > 60, e.hp < e.max || e.burnT > 0, at > x]; }
    { const r = G.quiet("frog"); const e = G.foe(r, 40, 0), s = G.bolt(r, 60, -14, -200, 0), x = r.px; r.useAbility(); G.go(r, 1, 1, 0); const up = r.lift > 0.3, still = r.px === x; const hp = r.hp; const shot = s.life <= 0; const down = r.useAbility(); G.go(r, 0.4); res.frog = [up, still, hp === r.stats.maxHp, shot, down, r.lift === 0, e.hp < e.max]; }
    { const r = G.quiet("robot"); const x = r.px; r.useAbility(); G.go(r, 0.8, 1, 0); const e = G.foe(r, x - r.px - 90, 0); G.go(r, 0.8); const shot = e.hp < e.max, me = r.px, twin = r.ability.things[0].x, ok = r.useAbility(); res.robot = [shot, ok, r.px === twin, r.ability.things[0].x === me, r.useAbility()]; }
    { const r = G.quiet("dog"); const big = G.foe(r, 120, 0, "bruiser", 9000), rat = G.foe(r, 60, 20); r.useAbility(); const x = big.x, y = big.y, m = rat.x; G.go(r, 1.5); const alone = G.quiet("dog"); alone.pets = 0; res.dog = [Math.hypot(big.x - x, big.y - y) < 3, Math.abs(rat.x - m) > 5, r.ability.held[0] === big, G.quiet("dog").useAbility()]; }
    { const r = G.quiet("human"); const x = r.px, e = G.foe(r, -70, 0); r.useAbility(); G.go(r, 1.2, 1, 0); res.human = [Math.abs(e.x - x) < 25, r.px - e.x > 60, r.hp === r.stats.maxHp]; r.ability.t = 0.001; G.go(r, 0.05); res.human.push(r.critT > 0.8); }
    { const r = G.quiet("dragon"); r.useAbility(); const e = G.foe(r, 20, 0); G.go(r, 0.8); const up = r.lift > 0.4, safe = r.hp === r.stats.maxHp; G.go(r, 3); res.dragon = [up, safe, r.lift === 0, e.hp < e.max]; }
    { const r = G.quiet("zombie"); const x = r.px, e = G.foe(r, -60, 0); r.useAbility(); G.go(r, 1, 1, 0); const away = r.px - x, s = G.bolt(r, 20, -10, -200, 0); G.go(r, 0.3, 1, 0); void s; const safe = r.hp === r.stats.maxHp, body = Math.abs(e.x - x) < 25; const ok = r.useAbility(); res.zombie = [away > r.stats.speed * 1.2, safe, body, ok, Math.abs(r.px - x) < 2]; }
    { const r = G.quiet("bull"); r.face = 1; const none = r.useAbility(), e = G.foe(r, 24, 0), t = G.foe(r, 130, 2); r.enemies.length = 0; const empty = r.useAbility(); r.enemies.push(e, t); const got = r.useAbility(); G.go(r, 0.4); const held = Math.hypot(e.x - r.px, e.y - r.py) < 2, thrown = r.useAbility(); G.go(r, 0.8); res.bull = [none, empty, got, held, thrown, e.hp < e.max, t.hp < t.max, d(e, r) > 90]; }
    { const r = G.quiet("alien"); const s = G.bolt(r, 70, -10, -200, 0); r.useAbility(); const n = r.ability.things.length; G.go(r, 0.6); const caught = r.ability.things.length - n, safe = r.hp === r.stats.maxHp, e = G.foe(r, 130, 0); const ok = r.useAbility(); G.go(r, 0.7); res.alien = [n, caught, s.life <= 0, safe, ok, e.hp < e.max]; }
    return res; });
  expect(out.cat).toEqual([true, true, true, true, true]); expect(out.bear).toEqual([true, true, true, true, true]); expect(out.bunny).toEqual([true, true, true]);
  expect(out.devil).toEqual([true, false, true, true, true, true]); expect(out.frog).toEqual([true, true, true, true, true, true, true]); expect(out.robot).toEqual([true, true, true, true, false]);
  expect(out.dog).toEqual([true, true, true, false]); expect(out.human).toEqual([true, true, true, true]); expect(out.dragon).toEqual([true, true, true, true]);
  expect(out.zombie).toEqual([true, true, true, true, true]); expect(out.bull).toEqual([false, false, true, true, true, true, true, true]); expect(out.alien).toEqual([2, 1, true, true, true, true]);
});

test("it grows twice, in a moment that costs no level, and every way changes how it goes", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const cards: any = await page.evaluate(() => { const G = (globalThis as any).G; return G.CLASS_IDS.map((c: string) => {
    const r = G.quiet(c), at: any[] = []; r.level = G.GROW[0] - 1; G.go(r, 0.1); r.level = G.GROW[0]; r.pendingLevels = 1; r.openLevelUp(); at.push(r.choices.map((q: any) => q.type), r.pendingLevels, r.reroll(), r.phase); r.choose(1); at.push([...r.ability.grown], r.said.some((s: any) => s[0] === "grown")); at.push(r.phase, r.choices.some((q: any) => q.type === "grow"), r.pendingLevels); r.choose(0); r.phase = "play"; r.choices = [];
    r.level = G.GROW[1]; r.pendingLevels = 1; r.openLevelUp(); at.push(r.choices.map((q: any) => q.type)); r.choose(0); at.push(r.ability.grown.length, r.ability.due()); return at; }); });
  for (const a of cards) expect(a).toEqual([["grow", "grow"], 1, false, "levelup", expect.any(Array), true, "levelup", false, 0, ["grow", "grow"], 2, null]);
  // The same scene once plain and once with each way, one after the other: a way that changes nothing would show here.
  const same = await page.evaluate(() => { const G = (globalThis as any).G, res: string[] = [];
    const scene = (c: string, grown: string[], once = false): string => { const r = G.quiet(c, { level: 25 }); r.face = 1; r.ability.grown = grown; let sum = ""; r.stats.maxHp = r.hp = 500; const kinds = ["rat", "rat", "roller", "rat", "bruiser", "rat", "pigeon", "rat"].map((k) => (G.ENEMIES[k] ? k : "rat"));
      kinds.forEach((k, i) => { const a = (i / kinds.length) * 6.283; G.foe(r, Math.cos(a) * (32 + i * 13), Math.sin(a) * (26 + i * 9), k, i % 2 ? 60 : 4000); }); const burn = G.foe(r, 40, 30); burn.burnT = 9; burn.burn = 1; r.recentKills.push("rat", "rat", "rat"); r.drop("xp", r.px + 120, r.py, 3);
      for (let i = 0; i < 15 * 60; i++) { if (i % 45 === 10) { G.bolt(r, 90, -10, -150, 0); G.bolt(r, -70, -34, 130, 40); } if (i === 40) { const e = r.enemies.find((q: any) => q.max < 100 && !q.dead && q.spawn <= 0); if (e) r.kill(e); } if (i === 6 || once) { if (i === 6) r.useAbility(); } else if (i === 60 || i === 100 || i === 150 || i === 240) r.useAbility(); r.waveT = 5; r.step(1 / 60, Math.round(Math.cos(i / 40) * 100) / 127, Math.round(Math.sin(i / 40) * 90) / 127, false); if (r.phase !== "play") r.phase = "play"; if (i % 20 === 0) sum += [r.px, r.py, r.hp, r.ability.t > 0, r.ability.cd, r.enemies.map((e: any) => [e.x, e.hp, e.freeze > 0, e.mark]), r.pickups.map((p: any) => p.x), r.shots.length].join(); }
      return once ? sum : sum + scene(c, grown, true); };
    for (const c of G.CLASS_IDS) { const plain = scene(c, []); for (const pair of G.ABILITIES[c].grows) for (const g of pair) if (scene(c, [g.id]) === plain) res.push(`${c}:${g.id}`); for (const a of G.ABILITIES[c].grows[0]) for (const b of G.ABILITIES[c].grows[1]) scene(c, [a.id, b.id]); }
    return res; });
  expect(same).toEqual([]);
});

test("a night with abilities replays exactly, for all twelve", async () => {
  test.setTimeout(300_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G; return G.CLASS_IDS.map((c: string, n: number) => {
    const seed = 300 + n, r = new G.Run(c, {}, seed, 0.15); let used = 0;
    for (let i = 0; i < 60 * 200 && r.phase !== "dead"; i++) {
      if (r.phase === "levelup") { r.choose(i % r.choices.length); continue; } if (r.phase === "arcana") { r.chooseArcana(0); continue; }
      const e = r.nearest(r.px, r.py, 90, undefined, false), a = e ? Math.atan2(r.py - e.y, r.px - e.x) : i / 90; if (i % 30 === 0 && r.useAbility()) used++;
      r.step(1 / 60, Math.round(Math.cos(a) * 127) / 127, Math.round(Math.sin(a) * 127) / 127, i % 300 === 0);
    }
    const log = JSON.parse(JSON.stringify(r.log)), b = G.Run.replay(c, {}, seed, 0.15, log, G.hooks), k = (q: any) => [q.score, q.kills, q.px, q.py, q.hp, q.wave, q.level, q.ability.cd, q.ability.t].join(); return [c, used > 1, k(r) === k(b)]; }); });
  expect(out).toEqual(out.map((o: any) => [o[0], true, true]));
});

test("they work below the city and up the Tower, and a night from before knows none", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, bad: string[] = [];
    for (const stage of ["depths", "tower"]) for (const c of G.CLASS_IDS) { const r = G.quiet(c, { stage, level: 25 }); r.ability.grown = [G.ABILITIES[c].grows[0][0].id, G.ABILITIES[c].grows[1][1].id]; G.go(r, 0.2); G.foe(r, 22, 0); G.foe(r, -40, 20); if (!r.useAbility()) { bad.push(`${stage} ${c}: refused`); continue; }
      let wall = 0; for (let i = 0; i < 60 * 14; i++) { r.step(1 / 60, Math.cos(i / 25), Math.sin(i / 31), false); if (r.phase !== "play") r.phase = "play"; r.hp = r.stats.maxHp; if (!r.flow.open(r.px, r.py)) wall++; if (i === 60) r.useAbility(); } if (wall) bad.push(`${stage} ${c}: ${wall} steps in a wall`); if (r.ability.on && c !== "devil") bad.push(`${stage} ${c}: never over`); if (r.lift) bad.push(`${stage} ${c}: hangs in the air`); }
    const old = G.quiet("bear", { rules: 3, level: 30 }); G.go(old, 0.2); return { bad, old: [old.useAbility(), old.said.length, old.ability.due()] }; });
  expect(out).toEqual({ bad: [], old: [false, 0, null] });
});
