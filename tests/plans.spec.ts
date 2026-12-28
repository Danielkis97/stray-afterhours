import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Another city every night (world/plan, world/plans): five hundred of them are laid out in this process and looked over by
// somebody who only knows what can be walked on. Nobody is locked in, every part has room for a keeper's ring, everything
// one is sent to stands where one can get to, no two are alike, and a night from before rules 4 still gets the old city.
const SETUP = `(async () => {
  const [{ Run }, { planCity }, { PLAN_IDS, PLAN_NAMES }, M] = await Promise.all(["game/run", "world/plan", "world/plans", "world/map"].map((p) => globalThis.load(p)));
  const make = (seed, rules = 4) => new Run("cat", {}, seed, 1, [], [], "city", [], null, rules);
  const sum = (a) => { let h = 0; for (let i = 0; i < a.length; i++) h = (h * 31 + a[i]) | 0; return h; };
  globalThis.G = { Run, planCity, PLAN_IDS, PLAN_NAMES, M, make, sum };
})()`;
test.afterAll(shut);

test("five hundred cities: everything hangs together, nothing is out of reach, no two are alike", async () => {
  test.setTimeout(400_000); const page = await room(SETUP);
  const out = await page.evaluate(() => {
    const G = (globalThis as any).G, bad: string[] = [], ids: Record<string, number> = {}, tiles = new Set<number>(), starts = new Set<string>(), names = new Set<string>(), districts: Record<string, number> = {}; let where = "", far = 0, narrow = 0, rings = 0; const N = 500;
    const walk = (t: number) => t !== G.M.T.Void && t !== G.M.T.Water && t !== G.M.T.Building;
    for (let k = 0; k < N; k++) {
      const seed = 11 + k * 7919, r = G.make(seed), m = r.map, P = m.plan, T = m.tiles, say = (w: string) => bad.push(`${seed} ${P.id} ${w}`); ids[P.id] = (ids[P.id] ?? 0) + 1; names.add(P.name); if (!P.name || !P.line || /[\u2013\u2014]/.test(P.line)) say("no name");
      // Ground: one piece, and nowhere only wide enough for a rat.
      const seen = new Uint8Array(65536), q = [Math.floor(r.py / 16) * 256 + Math.floor(r.px / 16)]; seen[q[0]] = 1; for (let h = 0; h < q.length; h++) for (const j of [q[h] - 1, q[h] + 1, q[h] - 256, q[h] + 256]) if (!seen[j] && walk(T[j])) { seen[j] = 1; q.push(j); }
      let all = 0; for (let i = 0; i < 65536; i++) if (walk(T[i])) all++; if (q.length !== all) say(`cut off ${all - q.length} of ${all}`); if (all < 24000) say(`only ${all} tiles to walk on`);
      const two = (i: number) => walk(T[i]) && walk(T[i + 1]) && walk(T[i + 256]) && walk(T[i + 257]), wide = new Uint8Array(65536), q2 = [q.find(two)!]; wide[q2[0]] = 1; for (let h = 0; h < q2.length; h++) for (const j of [q2[h] - 1, q2[h] + 1, q2[h] - 256, q2[h] + 256]) if (!wide[j] && two(j)) { wide[j] = 1; q2.push(j); }
      const c2 = new Uint8Array(65536); for (const i of q2) c2[i] = c2[i + 1] = c2[i + 256] = c2[i + 257] = 1; let nn = 0; for (const i of q) if (!c2[i]) nn++; narrow = Math.max(narrow, nn); if (nn > 90) say(`${nn} tiles behind a gap`);
      // The same for a body among cars, lamps and trees.
      const W = 512, b = new Uint8Array(W * W), open = (i: number) => !r.col.circleBlocked((i % W) * 8 + 8, Math.floor(i / W) * 8 + 8, 6), Q = [Math.floor(r.py / 8) * W + Math.floor(r.px / 8)]; b[Q[0]] = 1; for (let h = 0; h < Q.length; h++) for (const j of [Q[h] - 1, Q[h] + 1, Q[h] - W, Q[h] + W]) if (!b[j] && open(j)) { b[j] = 1; Q.push(j); }
      const own = new Uint8Array(W * W); for (let i = W * 20; i < W * (W - 20); i++) { if (b[i] || own[i] || !open(i)) continue; const g = [i]; own[i] = 1; for (let h = 0; h < g.length; h++) for (const j of [g[h] - 1, g[h] + 1, g[h] - W, g[h] + W]) if (!own[j] && open(j)) { own[j] = 1; g.push(j); } if (g.length > 120) say(`${g.length} cells locked in behind a thing`); }
      const near = (x: number, y: number, d: number) => { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (b[(Math.floor(y / 8) + j) * W + Math.floor(x / 8) + i]) return true; return false; };
      // Landmarks can be touched, objectives can be reached.
      if (r.marks.list.length !== 5) say(`${r.marks.list.length} landmarks`); const px = r.px, py = r.py; starts.add(`${Math.round(px / 64)},${Math.round(py / 64)}`);
      for (const mk of r.marks.list) { let ways = 0; for (let y = -48; y <= 48; y += 8) for (let x = -56; x <= 56; x += 8) { r.px = mk.x + x; r.py = mk.y + y; if (r.marks.touching(r, mk) && near(r.px, r.py, 0)) ways++; } if (ways < 6) say(`${mk.kind}: ${ways} ways to it`); } r.px = px; r.py = py;
      const n: Record<string, number> = {}; for (const o of r.objectives) { n[o.kind] = (n[o.kind] ?? 0) + 1; if (!near(o.x, o.y, 5)) say(`${o.kind} out of reach`); for (const s of o.deed?.spots ?? []) if (!near(s.x, s.y, 3)) say(`${o.deed.id} out of reach`); }
      if ((n.shrine ?? 0) < 4 || (n.hideout ?? 0) < 2 || (n.radio ?? 0) < 1 || (n.deed ?? 0) < 3) say(`objectives ${JSON.stringify(n)}`); if (P.flood.back + P.flood.fore < 240) say(`a flood of ${P.flood.back + P.flood.fore}`);
      // Room for a ring of fire: at every place the plan promises, and never far from anybody.
      const fits = (x: number, y: number, R: number) => { if (r.col.circleBlocked(x, y, 10)) return false; let rim = 0, ins = 0; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; if (r.col.circleBlocked(x + Math.cos(a) * (R - 10), y + Math.sin(a) * (R - 10), 4)) rim++; } if (rim > 5) return false; for (const f of [0.3, 0.6]) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; if (r.col.circleBlocked(x + Math.cos(a) * R * f, y + Math.sin(a) * R * f, 4)) ins++; } return ins <= 6; };
      const good: number[][] = []; for (const o of P.opens) { let ok = false; for (let j = -2; j <= 2 && !ok; j++) for (let i = -2; i <= 2 && !ok; i++) if (fits(o.x + i * 40, o.y + j * 40, 240)) ok = true; if (ok) good.push([o.x, o.y]); else say("a ring does not fit"); }
      rings += good.length; if (good.length < 5) say(`${good.length} rings`); for (const i of q) if (i % 7 === 0) { let d = 1e9; for (const [x, y] of good) d = Math.min(d, Math.hypot((i & 255) * 16 - x, (i >> 8) * 16 - y)); if (d > far) { far = d; where = `${seed} ${P.id} ${i & 255} ${i >> 8}`; } }
      for (const d of new Set<number>(m.district)) districts[d] = (districts[d] ?? 0) + 1; const h = G.sum(T); if (tiles.has(h)) say("the same as another"); tiles.add(h);
    }
    return { bad, ids, starts: starts.size, names: names.size, all: Object.values(G.PLAN_NAMES).flat().length, districts, far: Math.round(far), where, narrow, rings: rings / N };
  });
  console.log(JSON.stringify(out)); expect(out.bad).toEqual([]); expect(Object.keys(out.ids).length).toBe(8); for (const n of Object.values(out.ids)) expect(n).toBeGreaterThan(30);
  expect(out.starts).toBeGreaterThan(300); expect(out.names).toBe(out.all); expect(Math.min(...Object.values(out.districts))).toBeLessThan(500); expect(out.far).toBeLessThan(2600); expect(out.rings).toBeGreaterThan(8);
});

test("two nights of the same plan are still two cities", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, T = G.M.T, by: Record<string, { seed: number; b: Uint8Array }[]> = {};
    // What one sees of a city from far away: street, green, water, square or house, in blocks of four by four tiles.
    const sort = (t: number) => (t === T.Building || t === T.Void ? 0 : t === T.Water ? 1 : t === T.Grass || t === T.Path ? 2 : t === T.Gravel || t === T.Rail ? 3 : t === T.Plaza || t === T.Parking || t === T.Yard ? 4 : 5);
    for (let k = 0; k < 160; k++) { const seed = 77 + k * 4919, m = G.planCity(seed), b = new Uint8Array(56 * 56); for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) { const n = [0, 0, 0, 0, 0, 0]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) n[sort(m.tiles[(16 + y * 4 + j) * 256 + 16 + x * 4 + i])]++; b[y * 56 + x] = n.indexOf(Math.max(...n)); } (by[m.plan.id] ??= []).push({ seed, b }); }
    let most = 0, who = "", sum = 0, n = 0; for (const [id, l] of Object.entries(by)) for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { let e = 0; for (let q = 0; q < l[i].b.length; q++) if (l[i].b[q] === l[j].b[q]) e++; const s = e / l[i].b.length; sum += s; n++; if (s > most) { most = s; who = `${id} ${l[i].seed} ${l[j].seed}`; } } return { most: Math.round(most * 100), who, mean: Math.round((sum / n) * 100) }; });
  console.log(JSON.stringify(out)); expect(out.most).toBeLessThan(75); expect(out.mean).toBeLessThan(50);
});

test("laying a city out takes no longer than before and thirty milliseconds", async () => {
  test.setTimeout(120_000); const page = await room(SETUP); // the best of five for each city: what the work costs, not what else the computer is doing
  const out = await page.evaluate(() => { const G = (globalThis as any).G, time = (f: (s: number) => void) => { for (let i = 0; i < 40; i++) f(900 + i); const t: number[] = []; for (let i = 0; i < 24; i++) { let m = 1e9; for (let k = 0; k < 5; k++) { const a = performance.now(); f(i * 311 + 5); m = Math.min(m, performance.now() - a); } t.push(m); } return t.reduce((a, b) => a + b, 0) / t.length; }; return { old: time((s) => G.M.generateCity(s)), now: time((s) => G.planCity(s)), oldNight: time((s) => G.make(s, 3)), night: time((s) => G.make(s)) }; });
  console.log(JSON.stringify(out)); expect(out.now).toBeLessThan(out.old + 30); expect(out.night).toBeLessThan(out.oldNight + 45); // the curtain is down then
});

test("a night from before rules 4 gets the city it began in", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G; return [1, 4242, 90210].map((s) => { const m = G.M.generateCity(s), now = G.make(s); return { old: [0, 1, 2, 3].every((rules) => { const r = G.make(s, rules); return !r.map.plan && G.sum(r.map.tiles) === G.sum(m.tiles) && r.map.roadsV.length === 7 && r.marks.list.length === 5; }), sum: G.sum(m.tiles), now: !!now.map.plan && G.sum(now.map.tiles) !== G.sum(m.tiles) }; }); });
  console.log(JSON.stringify(out)); for (const o of out) expect(o).toMatchObject({ old: true, now: true });
});
