import { test, expect, type Page } from "@playwright/test";

// The stories of Lowbell, the small things round the town, the people by the road up in the city, and the book of it all
// (src/night/data/quests.ts, data/missions.ts, game/quests.ts, game/questbook.ts, game/missions.ts, ui/journal.ts).
// Time is driven by hand, in town and up top, so nothing here depends on how fast the machine draws.
const N = "(window.__night)", KEY = "stray-night-profile-v3";
let page: Page; const errors: string[] = [];
test.describe.configure({ mode: "serial" });
test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000); page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all&tower&depths", { timeout: 300_000 }); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 240_000 }); await page.click("#cr-save"); await page.waitForFunction(`!!(${N} && ${N}.worldMap)`, undefined, { timeout: 120_000 });
});
test.afterAll(async () => { await page?.close(); });
test.beforeEach(() => { test.setTimeout(300_000); });

/** In the page: the town with a fresh book, a hand that goes where it wants and presses the key, and answers given in advance. */
const kit = `
  const P = "/src/night/", hub = ${N}.hub, Q = hub.quests, D = await import(P + "data/quests.ts"), B = await import(P + "game/questbook.ts"), M = await import(P + "data/missions.ts"), { FOLK } = await import(P + "data/folk.ts");
  const link = Q.link, notes = [], talks = [], cards = [], answers = {}; let p = link.profile();
  const fresh = () => { p = link.profile(); p.quests = undefined; const w = p.world; w.seen = FOLK.map((f) => "met:" + f.id); notes.length = talks.length = 0; Q.refresh(); };
  const real = { tell: link.tell, talk: link.talk, save: link.save }; link.tell = (n) => notes.push(n); link.save = () => {};
  link.talk = (s) => { talks.push(s); const id = D.QUESTS.find((q) => q.title === s.title)?.id; s.end(s.offer ? "yes" : s.choice ? answers[id] ?? s.choice[0].id : ""); };
  const steps = (s, mx = 0, my = 0) => { for (let i = 0; i < Math.round(s * 60); i++) hub.step(1 / 60, mx, my); };
  const at = (x, y) => { hub.skate.stow(true); hub.travel = null; hub.x = x; hub.y = y; };
  const walk = (x, y) => { const c = hub.folk.comp; for (let r = 0; r < 60; r += 4) for (let a = 0; a < 6.28; a += r ? 4 / r : 7) { const u = x + Math.cos(a) * r, v = y + Math.sin(a) * r, i = Math.floor(v / 16) * 256 + Math.floor(u / 16); if (ok(u, v)) return at(u, v), r; } return 99; };
  const { MAP_W } = await import(P + "world/map.ts"), ok = (u, v) => !Q.col.circleBlocked(u, v, 6) && hub.folk.comp[Math.floor(v / 16) * MAP_W + Math.floor(u / 16)] === 1;
  const usable = (id) => { steps(1 / 60); return Q.list.find((u) => u.id === id); };
  const press = (id) => { let u = usable(id); if (!u) return "nothing: " + id; const r = walk(u.x, u.y); if (r > (u.reach ?? 40)) return "cannot stand near " + id + " (" + r + ")"; u = usable(id); if (!u) return "gone: " + id; u.act(); steps(0.1); return ""; };
  const person = (id) => hub.folk.people.find((q) => q.d.id === id);
  const talk = (id) => { const q = person(id), n = talks.length; at(q.x + 18, q.y + 6); if (!Q.talk(q)) return "nothing to say: " + id; steps(0.1); return talks.length > n ? "" : "no talk: " + id; };
  const report = (o) => { const t = B.questRun(p, { stage: "city", goldRats: 0, wave: 1, missions: { found: 0, won: {} }, tower: null, ...o }); Q.refresh(); return t.length; };
  /** One step of a story the way a player does it. */
  const play = (id) => {
    const s = B.stepOf(p, id);
    if (s.kind === "talk") return talk(s.talk.who);
    if (s.kind === "ask") { for (const a of s.asks) { const e = talk(a.who); if (e) return e; } return ""; }
    if (s.kind === "find") { for (const f of s.finds) { if (B.stepOf(p, id) !== s) break; if (f.still) { const u = usable("q:" + id + ":" + f.id); if (!u) return "nothing to hear: " + f.id; const r = walk(u.x, u.y); if (r > 40) return "too far: " + f.id; steps(f.still + 1.2); if (B.stepOf(p, id) === s && !B.has(p, id, f.id)) return "not heard: " + f.id + " " + JSON.stringify([u.x, u.y, hub.x, hub.y, r, Q.still, Q.wait.get(id + ":" + f.id), hub.skate.on, B.openFinds(p, id).map((x) => x.id)]); } else { const e = press("q:" + id + ":" + f.id); if (e) return e; } } return ""; }
    if (s.kind === "work") { for (let i = 0; i < s.use.length; i++) { const e = press("q:" + id + ":" + s.id); if (e) return e; steps(1.8); } return ""; }
    if (s.kind === "night") { const m = B.nightMask(p); return m === 1 << s.item.bit && !report({}) && report({ missions: { found: m, won: {} } }) === 1 ? "" : "night"; }
    if (s.kind === "rat") return !report({}) && report({ goldRats: 1 }) === 1 ? "" : "rat"; if (s.kind === "below") return !report({ stage: "depths", wave: s.room - 1 }) && report({ stage: "depths", wave: s.room }) === 1 ? "" : "below"; if (s.kind === "clock") return !report({ stage: "tower", tower: { best: s.floor - 1 } }) && report({ stage: "tower", tower: { best: s.floor } }) === 1 ? "" : "clock";
    if (s.kind === "follow") { steps(0.1); for (let i = 0; i < 60 * 150 && B.stepOf(p, id) === s; i++) { const d = Q.dog; if (Math.hypot(d.x - hub.x, d.y - hub.y) > 40) at(d.x + 26, d.y + 4); hub.step(1 / 60, 0, 0); hub.folk.answer?.(0); } return B.stepOf(p, id) === s ? "the dog did not arrive: stop " + Q.dog.at : ""; }
    if (s.kind === "lead") { steps(0.1); const m = Q.moth, to = [s.to[0] * 16, s.to[1] * 16]; at(m.x, m.y); steps(0.2); let x = m.x, y = m.y; for (let i = 0; i < 60 * 120 && B.stepOf(p, id) === s; i++) { const l = Math.hypot(to[0] - x, to[1] - y); if (l > 4 && Math.hypot(m.x - x, m.y - y) < 120) { x += (to[0] - x) / l * 1.9; y += (to[1] - y) / l * 1.9; } hub.x = x; hub.y = y; hub.step(1 / 60, 0, 0); } walk(hub.x, hub.y); return B.stepOf(p, id) === s ? "the moth did not arrive" : ""; }
    return "unknown step " + s.kind;
  };
  const story = (id) => { const Quest = D.QUEST[id]; const e = talk(Quest.who); if (e) return id + " offer: " + e; if (B.stateOf(p, id) !== "on") return id + " did not begin"; for (let i = 0; i < 20 && B.stateOf(p, id) === "on"; i++) { const s = B.stepOf(p, id), e = play(id); if (e) return id + "/" + s.id + ": " + e; if (B.stepOf(p, id) === s) return id + "/" + s.id + ": stands still"; } return B.stateOf(p, id) === "done" ? "" : id + " has no end"; };
`;
const town = <T>(body: string) => page.evaluate(`(async () => { ${kit} try { ${body} } finally { Object.assign(link, real); } })()`) as Promise<T>;

test("every word can be drawn or read, every step has its line, and no place of a story lies where nobody can stand", async () => {
  const bad = await town<string[]>(`
    fresh(); const out = [], say = (l) => l.map((s) => typeof s === "string" ? s : s[1]), ids = new Set();
    for (const q of D.QUESTS) {
      if (q.steps.length < 3) out.push(q.id + " is short"); if (!FOLK.some((f) => f.id === q.who)) out.push(q.id + " belongs to nobody");
      for (const s of q.steps) { if (ids.has(q.id + s.id)) out.push("twice " + s.id); ids.add(q.id + s.id); if (!s.line || !s.done || s.line.length > 110) out.push(q.id + "/" + s.id + " line"); for (const t of s.kind === "talk" ? [s.talk] : s.kind === "ask" ? s.asks : []) { if (!FOLK.some((f) => f.id === t.who)) out.push("who is " + t.who); for (const x of [...say(t.say), ...(t.choice ?? []).flatMap((c) => say(c.say))]) if (x.length > 235) out.push(q.id + "/" + s.id + " says too much at once (" + x.length + ")"); } }
      if (typeof q.end !== "string") { const c = q.steps.flatMap((s) => s.kind === "talk" ? s.talk.choice ?? [] : []).map((c) => c.id).sort().join(); if (c !== Object.keys(q.end).sort().join()) out.push(q.id + " ends: " + c); }
    }
    if (new Set(D.NIGHT_ITEMS.map((n) => n.bit)).size !== D.NIGHT_ITEMS.length) out.push("bits"); if (D.QUESTS.filter((q) => typeof q.end !== "string").length < 3) out.push("too few choices");
    const can = new Set(["q:one", "q:wall", ...D.QUESTS.flatMap((q) => ["q:" + q.id, ...(typeof q.end === "string" ? [] : Object.keys(q.end).map((k) => "q:" + q.id + "-" + k))]), ...D.ERRANDS.map((e) => "e:" + e.id)]);
    for (const [who, a] of Object.entries(D.AFTER)) for (const w of [a.instead, ...(a.lines ?? []).map((l) => typeof l === "string" ? "" : l[0]), ...(a.round ?? []).map((r) => r.when)]) for (const k of (w ?? "").split("+")) { const f = k.replace("!", ""); if (/^[qe]:/.test(f) && !can.has(f)) out.push(who + " waits for " + f + ", which never happens"); }
    for (const e of D.ERRANDS) { if (e.id === "umbrella") continue; const r = walk(e.x * 16, e.y * 16); if (r > 28) out.push("errand " + e.id + " cannot be reached: " + r); }
    for (const [x, y, n] of [[...D.DOOR_TOWN, "town"], ...Object.entries(D.DOOR_FAR).map(([k, v]) => [...v, k])]) if (walk(x * 16, (y + 1.4) * 16) > 28) out.push("door " + n);
    return out;`);
  expect(bad).toEqual([]);
});

test("all nine stories can be played from the first word to the last, both ways, and leave something behind", async () => {
  const out = await town<{ bad: string[]; ends: Record<string, string[]>; caps: number; walls: number; feats: number; decks: string[]; seen: string[] }>(`
    const bad = [], ends = {}, { checkAchievements } = await import(P + "data/achievements.ts"), { claimDecks } = await import(P + "data/boards.ts"); let caps = 0, walls = 0, feats = 0, decks = [], seen = [];
    for (const way of [0, 1]) {
      fresh(); const before = p.caps, a0 = checkAchievements(p).length; for (const q of D.QUESTS) { const c = q.steps.flatMap((s) => s.kind === "talk" ? s.talk.choice ?? [] : []); if (c.length) answers[q.id] = c[Math.min(way, c.length - 1)].id; }
      for (const q of D.QUESTS) { const free = Q.walls.size, e = story(q.id); if (e) bad.push((answers[q.id] ?? "") + " " + e); else { (ends[q.id] ??= []).push(B.pickOf(p, q.id) ?? "-"); if (!notes.some((n) => n.kind === "done" && n.title === q.title && n.text)) bad.push(q.id + " ends in silence"); } }
      caps = p.caps - before; walls = Q.walls.size; feats = checkAchievements(p).length; claimDecks(p); decks = p.world.boards ?? []; seen = p.world.seen.filter((s) => s.startsWith("q:")); steps(20); Q.refresh();
    }
    return { bad, ends, caps, walls, feats, decks, seen };`);
  expect(out.bad).toEqual([]); expect(Object.keys(out.ends).length).toBe(9); expect(Object.values(out.ends).filter((e) => e[0] !== e[1]).length).toBeGreaterThanOrEqual(5);
  expect(out.caps).toBe(700); expect(out.seen).toContain("q:wall"); expect(out.decks).toContain("forty");
  expect(errors).toEqual([]);
});

test("the small things: thirteen of them, each with its own knack", async () => {
  const out = await town<{ bad: string[]; done: number }>(`
    fresh(); const bad = [], done = (id) => B.errand(p, id) === 2 ? "" : "not done", say = (id, e) => { if (e) bad.push(id + ": " + e); };
    for (const e of D.ERRANDS.filter((e) => e.to)) { if (e.id === "umbrella") { hub.life.sky.rain = 0; if (usable("e:umbrella")) bad.push("umbrella in the dry"); hub.life.sky.rain = 1; } const u = usable("e:" + e.id); if (!u) { bad.push(e.id + " is not there"); continue; } walk(u.x, u.y); u.act(); if (B.errand(p, e.id) !== 1) { bad.push(e.id + " not taken"); continue; } say(e.id, talk(e.to)); say(e.id, done(e.id)); }
    for (let i = 0; i < 3; i++) say("sign", press("e:sign")); say("sign", done("sign")); p.caps = 50; for (let i = 0; i < 3; i++) say("well", press("e:well")); say("well", done("well"));
    say("snail", press("e:snail")); for (let i = 0; i < 16; i++) { steps(1); hub.x += 5; } say("snail", done("snail"));
    say("ember", press("e:ember2")); const cold = Q.race && Q.race.id; if (cold !== "ember") bad.push("no ember"); say("ember", press("e:ember")); say("ember", done("ember"));
    say("cup", press("e:cup")); steps(31); if (Q.race || B.errand(p, "cup")) bad.push("a cold cup counts"); say("cup", press("e:cup")); const n = person("nana"); at(n.x + 16, n.y); steps(0.2); say("cup", done("cup"));
    say("cairn", press("e:cairn")); for (let i = 0; i < 60 * 90 && B.errand(p, "cairn") !== 2; i++) { hub.step(1 / 60, 0, 0); const w = Q.tower; if (!w) { press("e:cairn"); continue; } if (w.fall <= 0 && Math.abs(Q.swing(w) - w.offs[w.offs.length - 1]) < 2) Q.pile(); } say("cairn", done("cairn"));
    const k = D.ERRAND.kite; at(k.x * 16, k.y * 16 + 4); steps(0.2); if (B.errand(p, "kite")) bad.push("kite on foot"); const s = hub.skate; walk(k.x * 16, k.y * 16); s.on = true; Object.defineProperty(s, "air", { value: true, configurable: true, writable: true }); s.z = 12; Q.errands(p, 1 / 60); s.air = false; s.z = 0; s.stow(true); say("kite", done("kite"));
    return { bad, done: B.errandsDone(p) };`);
  expect(out.bad).toEqual([]); expect(out.done).toBe(13);
});

test("a story waits for its second visit, for an open gate and for a yes; a choice one walks away from stays open", async () => {
  const out = await town<Record<string, unknown>>(`
    fresh(); p.world.seen = []; const cold = Q.offer("fennel"); p.world.seen = ["met:fennel", "met:barrow", "met:mumbles"]; const warm = Q.offer("fennel")?.id, open = link.open; link.open = () => false; const shut = [Q.offer("barrow"), Q.offer("mumbles")]; link.open = () => true; const now = [Q.offer("barrow")?.id, Q.offer("mumbles")?.id]; link.open = open;
    const t = link.talk; link.talk = (s) => s.end(s.offer ? "no" : null); Q.talk(person("fennel")); const no = B.stateOf(p, "monday"), again = Q.talk(person("fennel")); link.talk = t; Q.refused.clear(); talk("fennel"); const yes = B.stateOf(p, "monday");
    p.quests.at.monday = D.QUEST.monday.steps.findIndex((s) => s.id === "digby"); link.talk = (s) => s.end(null); Q.talk(person("digby")); const away = [B.stepOf(p, "monday").id, B.pickOf(p, "monday") ?? null]; link.talk = t;
    return { cold, warm, shut, now, no, again, yes, away, pin: p.quests.pin };`);
  expect(out).toEqual({ cold: null, warm: "monday", shut: [null, null], now: ["door", "verse"], no: "new", again: false, yes: "on", away: ["digby", null], pin: "monday" });
});

/** Up in the city: runs without a picture, a helper who can stand where he likes, and one job at a time. */
const city = `
  const P = "/src/night/", { Run } = await import(P + "game/run.ts"), M = await import(P + "data/missions.ts"), key = (r) => [r.tick, r.score, r.kills, r.px, r.py, r.hp, r.caps, r.wave, r.enemies.length, JSON.stringify(r.missions.won), r.missions.lost, r.missions.found, r.missions.cur?.kind, r.missions.cur?.state, r.missions.nextT].join();
  const make = (seed = 5, mask = 0, on = true) => { const r = new Run("cat", {}, seed, 1); r.said = []; r.onEvent = (k, t, d) => r.said.push([k, t, typeof d === "string" ? d : ""]); if (on) r.missions.begin(r, mask); return r; };
  const cards = (r) => { while (r.phase === "levelup") r.choose(0); if (r.phase === "arcana") r.chooseArcana(0); };
  const replay = (r, seed) => Run.replay("cat", {}, seed, 1, r.log, { openShrine() {}, pickShrine() {} });
`;
const up = <T>(body: string) => page.evaluate(`(async () => { ${city} ${body} })()`) as Promise<T>;

test("up in the city: a night without these people is the same as ever, one with them replays to the last tick, and one put away goes on the same", async () => {
  const out = await up<Record<string, unknown>>(`
    const off = make(31, 0, false), was = off.log.events.length; const play = (r, s) => { let e = 0; for (let i = 0; i < s * 60; i++) { cards(r); if (r.phase !== "play") break; const a = Math.floor(r.tick / 90) * 1.7; const c = r.missions.can(r); if (c && r.tick % 40 === 0) { r.missions.press(r); e++; } const m = r.missions.cur, want = m && m.state === "offer"; let dx = want ? m.x - r.px : Math.cos(a), dy = want ? m.y + 6 - r.py : Math.sin(a), l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; r.eachEnemyNear(r.px, r.py, 90, (q) => { const d = Math.hypot(q.x - r.px, q.y - r.py) || 1, k = (want ? 0.5 : 1.4) * (1 - d / 90); dx -= (q.x - r.px) / d * k; dy -= (q.y - r.py) / d * k; }); l = Math.max(1, Math.hypot(dx, dy)); r.step(1 / 60, dx / l, dy / l, r.tick % 170 === 0); } return e; };
    play(off, 40); const plain = replay(off, 31); let on, items = 0, pressed = 0, seed = 31; for (; seed < 45; seed++) { on = make(seed, 7); items = on.missions.items.length; pressed = play(on, 122); if (pressed && on.phase === "play") break; } const mid = replay(on, seed), same = key(mid) === key(on);
    play(on, 12); const cut = { inputs: on.log.inputs, events: on.log.events }, later = replay({ log: cut }, seed), goes = key(later) === key(on);
    return { begins: off.log.events.some((e) => e[1] === 25), quiet: off.missions.cur === null && off.missions.nextT === 0, plain: key(plain) === key(off), items, pressed: pressed > 0, logged: on.log.events.some((e) => e[1] === 26) && JSON.stringify(mid.log.events) === JSON.stringify(on.log.events.slice(0, mid.log.events.length)), same, goes, begun: on.log.events[0], met: on.said.some((s) => s[0] === "job"), k: key(on), o: key(mid) };`);
  expect(out, JSON.stringify(out)).toMatchObject({ begins: false, quiet: true, plain: true, items: 2, pressed: true, logged: true, same: true, goes: true, begun: [0, 25, 7], met: true });
  expect(errors).toEqual([]);
});

test("up in the city: all eight kinds of jobs are offered by a person, can be won and lost, pay, and make way for a Tollkeeper", async () => {
  const out = await up<{ bad: string[]; won: string[]; lost: string[]; off: string[] }>(`
    const bad = [], won = [], lost = [], off = [];
    const offer = (kind, seed) => { const r = make(seed); r.missions.only(kind); let i = 0; for (; i < 60 * 20 && !r.missions.cur; i++) { cards(r); r.hp = r.stats.maxHp; r.enemies.length = 0; r.wave = 1; r.waveT = 6; r.missions.nextT = 0; if (kind === "shutter" && i % 90 === 0) { for (let n = 0; n < 60; n++) { const x = 400 + ((n * 7919 + i * 31 + seed * 97) % 1500), y = 400 + ((n * 104729 + i * 17) % 1500); if (!r.col.circleBlocked(x, y, 12)) { r.px = x; r.py = y; break; } } } r.step(1 / 60, 0, 0, false); } return r; };
    const go = (r, x, y) => { r.px = x; r.py = y; }, run = (r, s, f) => { for (let i = 0; i < s * 60 && r.missions.cur?.state === "on"; i++) { cards(r); r.hp = r.stats.maxHp; r.waveT = 6; r.enemies.length = 0; f?.(r.missions.cur, i); r.step(1 / 60, 0, 0, false); } };
    M.MISSION_KINDS.forEach((kind, n) => {
      const r = offer(kind, 40 + n), m = r.missions.cur; if (!m) { bad.push(kind + " is never offered"); return; } if (r.missions.can(r)) bad.push(kind + " offered into the hand"); go(r, m.x + 14, m.y + 8); const c = r.missions.can(r); if (!c || c.act !== 0 || !r.missions.press(r)) { bad.push(kind + " cannot be taken"); return; } if (m.full < 25 && m.kind !== "parcel" || m.full > 90) bad.push(kind + " takes " + m.full); const caps = r.caps, score = r.score; m.ticking = false;
      if (kind === "parcel") run(r, 60, (m) => go(r, m.tx, m.ty + 10)); if (kind === "walk") run(r, 70, (m) => { go(r, m.tx, m.ty + 14); m.walk.x = m.tx + 4; m.walk.y = m.ty + 18; }); if (kind === "thief") run(r, 32, (m) => go(r, m.walk.x, m.walk.y)); if (kind === "shutter" || kind === "bet") run(r, 40);
      if (kind === "liar") { if (r.missions.can(r)) bad.push("judged before they spoke"); go(r, m.x, m.y + 90); run(r, 4); go(r, m.x + (m.guilty === 1 ? -46 : 46), m.y + 10); r.missions.press(r); }
      if (kind === "wire") run(r, 45, (m, i) => { const p = m.plates[m.order[m.count]]; if (m.show >= 4 && p && i % 12 === 0) go(r, p.x, p.y); else if (i % 12 === 6 || m.show < 4) go(r, m.x, m.y + 90); });
      if (kind === "net") for (let i = 0; i < 60 * 40 && m.state === "on"; i++) { r.hp = r.stats.maxHp; r.waveT = 6; go(r, m.tx + 90, m.ty); if (m.fall <= 0) { r.enemies.length = 0; for (let k = 0; k < m.hp; k++) { const e = r.addEnemy("rat", m.tx + (k % 4) * 6 - 9, m.ty + Math.floor(k / 4) * 6 - 6); e.spawn = 0; } } r.step(1 / 60, 0, 0, false); if (m.count >= m.hp) r.missions.press(r); }
      if (m.state === "won") { won.push(kind); if (!r.said.some((s) => s[0] === "job" && s[2] === "won")) bad.push(kind + " won in silence"); if (r.score <= score || r.pickups && !r.pickups.length) bad.push(kind + " pays nothing"); } else bad.push(kind + " cannot be won: " + m.state + " " + m.left);
      const q = offer(kind, 60 + n), w = q.missions.cur; if (!w) { bad.push(kind + " not offered twice"); return; } go(q, w.x + 14, w.y + 8); q.missions.press(q); w.ticking = false; if (kind === "shutter") w.hp = 0.01; if (kind === "bet") q.missions.hp = 1e9; if (kind === "liar") { w.t = 5; go(q, w.x + (w.guilty === 1 ? 46 : -46), w.y + 10); q.missions.press(q); } else { go(q, w.x + 40, w.y + 60); w.left = Math.min(w.left, 0.02); if (kind === "shutter") { w.left = 20; const e = q.addEnemy("rat", w.x - 34, w.y); e.spawn = 0; } for (let i = 0; i < 90 && w.state === "on"; i++) { q.hp = q.stats.maxHp; q.step(1 / 60, 0, 0, false); if (kind === "bet") q.missions.hp = 1e9; } } if (w.state === "lost") lost.push(kind); else bad.push(kind + " cannot be lost: " + w.state);
      const z = offer(kind, 80 + n), v = z.missions.cur; if (v) { go(z, v.x + 14, v.y + 8); z.missions.press(z); z.spawnBoss("ratking"); for (let i = 0; i < 60 * 12 && v.state === "on"; i++) { z.hp = z.stats.maxHp; z.step(1 / 60, 0, 0, false); } if (v.state === "off" && z.boss && z.bossIntro <= 0) off.push(kind); }
    });
    return { bad, won, lost, off };`);
  expect(out.bad).toEqual([]); expect(out.won.length).toBe(8); expect(out.lost.length).toBe(8); expect(out.off.length).toBe(8);
});

test("up in the city: nobody asks for a hand in the first minute, near a Tollkeeper, or below; a parcel may tick, and a thing for the town comes home", async () => {
  const out = await up<Record<string, unknown>>(`
    const early = make(7); for (let i = 0; i < 60 * 30; i++) { cards(early); early.hp = early.stats.maxHp; early.step(1 / 60, 0, 0, false); } const first = early.said.filter((s) => s[0] === "job").length;
    const late = make(8); late.missions.only("bet"); for (let i = 0; i < 60 * 8; i++) { cards(late); late.hp = late.stats.maxHp; late.wave = 3; late.waveT = 20; late.missions.nextT = 0; late.step(1 / 60, 0, 0, false); } const near = late.said.filter((s) => s[0] === "job").length;
    const below = new Run("cat", {}, 5, 1, [], [], "depths"); below.missions.begin(below, 7);
    const t = make(9); t.missions.only("parcel"); for (let i = 0; i < 60 * 20 && !t.missions.cur; i++) { cards(t); t.hp = t.stats.maxHp; t.wave = 1; t.waveT = 6; t.missions.nextT = 0; t.step(1 / 60, 0, 0, false); } const m = t.missions.cur; t.px = m.x + 14; t.py = m.y + 8; m.ticking = true; t.missions.press(t); for (let i = 0; i < 60 * 40 && m.armed <= 0 && m.state === "on"; i++) { cards(t); t.hp = t.stats.maxHp; t.waveT = 6; t.step(1 / 60, 0, 0, false); } const armed = m.armed > 0, use = t.missions.can(t)?.act; t.missions.press(t); for (let i = 0; i < 60; i++) t.step(1 / 60, 0, 0, false);
    const h = make(11, 3), n = h.missions.items.length, it = h.missions.items[0]; h.px = it.x; h.py = it.y; h.step(1 / 60, 0, 0, false);
    return { first, near, below: below.missions.on, armed, use, bang: m.state, n, found: h.missions.found === 1 << it.bit, left: h.missions.items.length, told: h.said.some((s) => s[0] === "questitem") };`);
  expect(out, JSON.stringify(out)).toEqual({ first: 0, near: 0, below: false, armed: true, use: 3, bang: "won", n: 2, found: true, left: 1, told: true });
});

test("the page: a talk with its answers by keys, the journal with its four pages, a pinned story in the corner and a slip of paper", async () => {
  await page.evaluate(`(async () => { const h = ${N}.hub, p = h.quests.link.profile(); p.quests = undefined; p.world.seen = ["met:poppet", "met:fennel"]; h.quests.refresh(); h.quests.link.changed(); const q = h.folk.people.find((f) => f.d.id === "poppet"); h.x = q.x + 18; h.y = q.y + 6; h.quests.talk(q); })()`);
  await expect(page.locator(".tk")).toBeVisible(); await expect(page.locator(".tk-box b")).toHaveText("Poppet"); await page.keyboard.press("Escape"); await expect(page.locator(".tk-ways button")).toHaveCount(2); await page.waitForTimeout(500); await page.keyboard.press("1"); await expect(page.locator(".tk")).toBeHidden();
  await expect(page.locator("#hub-quest")).toContainText("Page Seven"); await expect(page.locator("#quest-note.in")).toContainText("Page Seven", { timeout: 15_000 });
  await page.keyboard.press("j"); await expect(page.locator(".journal")).toBeVisible(); await expect(page.locator(".jr-now")).toContainText("four letters"); await expect(page.locator(".jr-now li")).toHaveCount(4);
  for (const t of ["small", "street", "company"]) { await page.keyboard.press("ArrowRight"); await expect(page.locator(`.jr-book.t-${t}`)).toBeVisible(); } await page.keyboard.press("ArrowRight"); await expect(page.locator(".jr-book.t-stories")).toBeVisible();
  await page.click("[data-pin]"); await expect(page.locator("#hub-quest")).toBeHidden(); await page.click("[data-pin]"); await expect(page.locator("#hub-quest")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.locator(".journal")).toBeHidden();
  await page.click("#hub-quest"); await expect(page.locator(".journal")).toBeVisible();
  // Two stories that moved in one night are both told; the same story only with its newest step.
  expect(await page.evaluate(async () => { const { tellNote, slipsWaiting } = await import(/* @vite-ignore */ "/src/night/ui/journal.ts" as string), n = slipsWaiting(); for (const t of ["A", "B", "A"]) tellNote({ kind: "step", title: t, text: "x", color: "#ffffff", who: "poppet" }); return slipsWaiting() - n; })).toBe(2);
  await page.keyboard.press("j"); await expect(page.locator(".journal")).toBeHidden(); expect(errors).toEqual([]);
});

test("nobody gets stuck: a lost moth can always be fetched, a seat ends with the visit, the passport waits for a talk, the telescope for no one", async () => {
  const out = await town<Record<string, unknown>>(`
    fresh(); const S = hub.spotter, out = {}, spot = hub.spots.find((s) => s.kind === "stamp"), sit = (x, y, from) => { at(x, y); S.rest = { kind: "sit", back: false, s: spot, t: 5, from, seat: 0, flip: false, pal: 0 }; };
    // The moth: lost anywhere in the town, she goes to the lamp next to her, and one can always come near enough.
    const q = D.QUESTS.find((q) => q.steps.some((s) => s.kind === "lead")), i = q.steps.findIndex((s) => s.kind === "lead"); B.begin(p, q.id); p.quests.at[q.id] = i; Q.refresh(); steps(0.1);
    const m = Q.moth, far = []; let tries = 0;
    for (let k = 0; k < 60; k++) {
      const X = 200 + (k * 977) % 3700, Y = 300 + (k * 1531) % 3500; if (walk(X, Y) > 40) continue; const hx = hub.x, hy = hub.y; m.lost = false; m.cool = 9; m.rest = 0; m.x = hx; m.y = hy; at(hx > 2000 ? hx - 900 : hx + 900, hy); hub.step(1 / 60, 0, 0); if (!m.lost) { far.push("not lost " + k); continue; } tries++;
      const L = Math.min(...hub.map.lights.map((l) => Math.hypot(l.x - hx, l.y - hy))), d = Math.hypot(m.x - hx, m.y - hy); if (L < 400 && d > L + 90) far.push("wrong lamp " + k + ": " + Math.round(d) + " for " + Math.round(L));
      let best = [1e9, 0, 0]; for (let y = m.y - 160; y <= m.y + 160; y += 8) for (let x = m.x - 160; x <= m.x + 160; x += 8) if (ok(x, y)) { const e = Math.hypot(x - m.x, y - m.y); if (e < best[0]) best = [e, x, y]; }
      at(best[1], best[2]); hub.step(1 / 60, 0, 0); if (m.lost) far.push("out of reach " + k + ": " + Math.round(best[0]));
    }
    out.moth = far; out.tries = tries > 20; fresh();
    // Back from a run: whoever sat somewhere stands at the portal and walks from there.
    sit(1949, 671, { x: 1949, y: 690 }); hub.arriveAtPortal(); const px = hub.x, py = hub.y; steps(0.3, 0, 1); out.portal = !S.rest && !S.lens && Math.hypot(hub.x - px, hub.y - py) < 80;
    // The passport waits until a talk is over, then opens once.
    let books = 0; const open = S.host.passport; S.host.passport = () => { books++; }; try { S.slam = { s: spot, t: 0.9, first: false }; hub.quiet = true; steps(1); const during = books; hub.quiet = false; steps(0.5); out.passport = [during, books, !!S.slam]; } finally { S.host.passport = open; hub.quiet = false; }
    // Setting off while at the telescope closes the sky.
    S.intoSky(spot); steps(0.2); const held = !!S.lens; hub.skate.stow(true); hub.travel = { x: hub.x + 200, y: hub.y }; steps(0.1); out.sky = [held, !!S.lens]; hub.travel = null; hub.skate.stow(true);
    // A new thing in the world does not push somebody off the bench.
    walk(1909, 663); const free = { x: hub.x, y: hub.y }; sit(1909, 655, { ...free }); Q.refresh(); out.bench = [hub.x, hub.y]; S.rest = null; at(free.x, free.y); steps(0.1);
    return out;`);
  expect(out).toEqual({ moth: [], tries: true, portal: true, passport: [0, 1, false], sky: [true, false], bench: [1909, 655] });
});

test("an old save without any of this starts every story cleanly, and what is broken in a book is mended", async () => {
  const out = await page.evaluate(`(async () => { const P = "/src/night/", B = await import(P + "game/questbook.ts"), L = await import(P + "game/loot.ts"), D = await import(P + "data/quests.ts"); const old = JSON.parse(localStorage.getItem("${KEY}")); delete old.quests; const keep = localStorage.getItem("${KEY}"); localStorage.setItem("${KEY}", JSON.stringify(old)); const p = L.loadProfile(); localStorage.setItem("${KEY}", keep);
    B.mend(p); const none = [B.active(p).length, B.finished(p).length, B.nightMask(p), B.errandsDone(p), B.questRun(p, { stage: "city", goldRats: 1, wave: 9 }).length]; const began = D.QUESTS.every((q) => B.begin(p, q.id) && B.stepOf(p, q.id) === q.steps[0]);
    p.quests.at.page = -3; p.quests.at.ghost = 2; p.quests.pin = "ghost"; B.mend(p); return { none, began, page: B.stateOf(p, "page"), ghost: p.quests.at.ghost, pin: B.stateOf(p, p.quests.pin) }; })()`);
  expect(out).toEqual({ none: [0, 0, 0, 0, 0], began: true, page: "new", ghost: 2, pin: "on" });
});
