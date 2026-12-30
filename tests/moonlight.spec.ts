import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// The moon, the bell and the lamps (gfx/moonlight): numbers only, no page.
const SETUP = `(async () => { const M = await globalThis.load("gfx/moonlight"); globalThis.G = { M, place: (o = {}) => ({ sky: "clear", hour: 0, amb: [0.4, 0.4, 0.5], district: 0, x: 500, y: 500, calm: false, ...o }) }; })()`;
test.afterAll(shut);

test("the shadows of the city wander from the left to the right over thirteen strokes and always fall towards us", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, side: number[] = [], up: number[] = [];
    const m = new M.Moonlight(); for (let h = 0; h < 13; h++) { for (let i = 0; i < 300; i++) m.step(1 / 60, place({ hour: h })); side.push(-m.moon.x); up.push(m.moon.y); }
    return { side, up }; });
  for (let i = 1; i < 13; i++) expect(out.side[i]).toBeGreaterThan(out.side[i - 1]);
  expect(out.side[0]).toBeLessThan(-0.6); expect(out.side[12]).toBeGreaterThan(0.6); expect(Math.max(...out.up)).toBeLessThan(-0.4);
});

test("a stroke: the front runs outward once, the shadows swing and come to rest, and the lamps burn as before in the end", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, m = new M.Moonlight(), lamp = { x: 520, y: 470, h: 38, r: 70, color: "#ffffff", a: 1 };
    for (let i = 0; i < 60; i++) m.step(1 / 60, place()); const quiet = m.air.toll; const r: number[] = [], a: number[] = [], bright: number[] = [];
    for (let i = 0; i < 260; i++) { const s = m.step(1 / 60, place({ hour: 1 })); if (s.air.toll) r.push(s.air.toll.r); a.push(Math.atan2(-m.moon.y, -m.moon.x)); const l = [lamp]; m.lamps(l); bright.push(l[0].a); }
    const l = [lamp]; m.lamps(l); return { quiet, rising: r.every((v, i) => !i || v > r[i - 1]), n: r.length, far: r[r.length - 1], span: Math.max(...a) - Math.min(...a), rest: Math.abs(a[259] - a[230]), top: Math.max(...bright), low: Math.min(...bright), same: l[0] === lamp }; });
  expect(out.quiet).toBeNull(); expect(out.rising).toBe(true); expect(out.n).toBeGreaterThan(90); expect(out.far).toBeGreaterThan(1300);
  expect(out.span).toBeGreaterThan(0.4); expect(out.rest).toBeLessThan(0.01); expect(out.top).toBeGreaterThan(1.1); expect(out.low).toBeLessThan(0.95); expect(out.same).toBe(true);
});

test("under the ground there is no moon, in calm light no lightning is hard, and a keeper puts the lamps out only once", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, m = new M.Moonlight(), shut = m.step(1 / 60, place({ shut: true })).moon, peak = (calm: boolean) => { const q = new M.Moonlight(); q.step(1 / 60, place({ sky: "rain", calm })); const base = q.moon.color[2]; q.flash(1); let top = 0, jumps = 0, last = 0; for (let i = 0; i < 90; i++) { q.step(1 / 60, place({ sky: "rain", calm })); const v = q.moon.color[2]; if (i && v - last > 0.3) jumps++; last = v; top = Math.max(top, v); } return { base, top, jumps, end: q.moon.color[2] }; };
    const k = new M.Moonlight(), lamp = { x: 100, y: 100, h: 38, a: 1 }, run = (id: number | null) => { k.keeper(id); let low = 9; for (let i = 0; i < 260; i++) { k.step(1 / 60, place()); const l = [{ ...lamp }]; k.lamps(l); low = Math.min(low, l[0].a); } return low; };
    return { shut, hard: peak(false), calm: peak(true), first: run(7), again: run(7), none: run(null), next: run(8) }; });
  expect(out.shut).toBeNull(); expect(out.hard.top).toBeGreaterThan(1); expect(out.hard.jumps).toBeLessThanOrEqual(2); expect(out.hard.end).toBeCloseTo(out.hard.base, 3);
  expect(out.calm.top).toBeLessThan(0.45); expect(out.calm.jumps).toBe(0); expect(out.first).toBeLessThan(0.2); expect(out.again).toBe(1); expect(out.none).toBe(1); expect(out.next).toBeLessThan(0.2);
});

test("one street lamp in eleven is dying: it drops out now and then and always comes back, the others burn on, and calm light has none of it", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, look = (calm: boolean) => { const m = new M.Moonlight(), low = new Float32Array(660).fill(9), sum = new Float32Array(660), N = 1500; for (let i = 0; i < N; i++) { m.step(1 / 30, place({ calm })); for (let j = 0; j < 660; j++) { const k = m.burns(100 + j * 37, 200 + (j % 23) * 53); low[j] = Math.min(low[j], k); sum[j] += k / N; } } return { bad: [...low].filter((v) => v < 0.5).length, half: [...low].filter((v) => v >= 0.5 && v < 1).length, dim: Math.min(...[...sum]) }; };
    const m = new M.Moonlight(); let sign = 9; for (let i = 0; i < 900; i++) { m.step(1 / 30, place()); for (let j = 0; j < 60; j++) sign = Math.min(sign, m.burns(100 + j * 37, 200, false)); } return { wild: look(false), calm: look(true), sign }; });
  expect(out.wild.bad).toBeGreaterThan(660 / 11 * 0.6); expect(out.wild.bad).toBeLessThan(660 / 11 * 1.5); expect(out.wild.half).toBe(0); expect(out.wild.dim).toBeGreaterThan(0.75);
  expect(out.calm.bad).toBe(0); expect(out.sign).toBe(1);
});

test("while a keeper gathers strength the lamps nearby lean towards them and dim, far ones do not care, and the blow makes them flare", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, m = new M.Moonlight(), at = (k: number, rel: number) => { m.pull(500, 500, k, rel); const l = [{ x: 443, y: 452, h: 38, a: 1 }, { x: 1400, y: 452, h: 38, a: 1 }, { x: 500, y: 490, a: 1 }]; m.lamps(l); return l.map((q: any) => [q.x, q.a]); };
    m.step(1 / 60, place({ calm: true })); return { wind: at(1, 0), blow: at(0, 1), rest: at(0, 0) }; });
  expect(out.wind[0][0]).toBeGreaterThan(443); expect(out.wind[0][1]).toBeLessThan(0.75); expect(out.wind[0][1]).toBeGreaterThan(0.5); expect(out.wind[1]).toEqual([1400, 1]); expect(out.wind[2]).toEqual([500, 1]);
  expect(out.blow[0][1]).toBeGreaterThan(1.05); expect(out.rest[0]).toEqual([443, 1]);
});

test("every keeper has a night of their own, it comes slowly, it goes with them, and nothing but mist and light changes", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, snap = (m: any) => JSON.stringify([m.air.fog, m.air.film, m.air.edge, m.air.puddle, ...m.air.mist, m.moon.low, ...m.moon.color].map((v: number) => Math.round(v * 50)));
    const bare = new M.Moonlight(); for (let i = 0; i < 600; i++) bare.step(1 / 60, place()); const plain = snap(bare), seen: Record<string, string> = {}, after: string[] = [], jump: number[] = [], fog: number[] = [], sway: Record<string, number> = {};
    for (const k of ["ratking", "dogcatcher", "fatcat", "gatorking", "pigeonqueen", "silverback", "madamenine", "scrapjaw", "mothmother", "landlord", "broodmother", "winder"]) {
      const m = new M.Moonlight(); m.step(1 / 60, place()); let last = m.air.fog, most = 0, lo = 9, hi = -9; m.keeper(1, k);
      for (let i = 0; i < 600; i++) { m.step(1 / 60, place()); m.pull(0, 0, 0, 0); most = Math.max(most, Math.abs(m.air.fog - last)); last = m.air.fog; if (i > 400) { const a = Math.atan2(-m.moon.y, -m.moon.x); lo = Math.min(lo, a); hi = Math.max(hi, a); } }
      const l = [{ x: 40, y: -38, h: 38, a: 1 }]; m.lamps(l); seen[k] = snap(m) + Math.round(l[0].a * 5); jump.push(most); fog.push(m.air.fog); sway[k] = hi - lo; m.keeper(null); for (let i = 0; i < 900; i++) m.step(1 / 60, place()); after.push(snap(m)); }
    return { plain, kinds: new Set(Object.values(seen)).size, same: Object.values(seen).includes(plain + "5"), after: after.every((v) => v === plain), jump: Math.max(...jump), fog: Math.max(...fog), sway }; });
  expect(out.kinds).toBeGreaterThanOrEqual(11); expect(out.after).toBe(true); expect(out.jump).toBeLessThan(0.03); expect(out.fog).toBeLessThan(0.7); expect(out.sway.winder).toBeGreaterThan(0.2); expect(out.sway.fatcat).toBe(0);
});

test("the light from everywhere takes the colour of the keeper, stays about as bright, and Neon Row never dries while the park does", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, lum = (c: string) => { const v = M.rgb01(c); return v[0] * 0.3 + v[1] * 0.58 + v[2] * 0.12; }, far: Record<string, number> = {}, casts = new Set<string>(); let plain = "";
    for (const k of ["ratking", "dogcatcher", "fatcat", "gatorking", "pigeonqueen", "silverback", "madamenine", "scrapjaw", "mothmother", "landlord", "broodmother", "winder"]) { const m = new M.Moonlight(); m.step(1 / 60, place()); plain = m.cast("#5a4cb2"); m.keeper(1, k); for (let i = 0; i < 600; i++) m.step(1 / 60, place()); const c = m.cast("#5a4cb2"); casts.add(c); far[k] = lum(c) / lum("#5a4cb2"); }
    const wet = (district: number, sky = "clear", o = {}) => { const m = new M.Moonlight(); m.step(1 / 60, place({ district, sky, ...o })); return m.air.film; };
    return { plain, casts: casts.size, far: Object.values(far), wet: [wet(0), wet(1), wet(2), wet(1, "rain"), wet(2, "rain"), wet(1, "clear", { wet: 0 }), wet(1, "clear", { shut: true }), wet(0, "clear", { shut: true, deep: 1 })] }; });
  expect(out.plain).toBe("#5a4cb2"); expect(out.casts).toBe(12); for (const f of out.far) { expect(f).toBeGreaterThan(0.85); expect(f).toBeLessThan(1.12); }
  expect(out.wet[1]).toBeGreaterThan(out.wet[0]); expect(out.wet[0]).toBeGreaterThan(out.wet[2]); expect(out.wet[2]).toBe(0); expect(out.wet[3]).toBeCloseTo(0.8, 5); expect(out.wet[4]).toBeCloseTo(0.8, 5); expect(out.wet[5]).toBe(0); expect(out.wet[6]).toBe(0); expect(out.wet[7]).toBeGreaterThan(0.1);
});

test("drops fall only while it rains, however wet the street is", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, look = (o: object) => { const m = new M.Moonlight(); for (let i = 0; i < 300; i++) m.step(1 / 60, place(o)); return [m.air.film, m.air.rain] as [number, number]; };
    return { neon: look({ district: 1 }), mist: look({ district: 1, sky: "mist" }), rain: look({ district: 2, sky: "rain" }), below: look({ sky: "rain", shut: true, deep: 1 }), pause: look({ sky: "rain", wet: 1, pours: 0.1 }) }; });
  expect(out.neon[0]).toBeGreaterThan(0.5); expect([out.neon[1], out.mist[1], out.rain[1], out.below[1], out.pause[1]]).toEqual([0, 0, 1, 0, 0]); expect(out.pause[0]).toBeGreaterThan(0.5);
});

test("the five floors of the Depths each have a night of their own, none much darker than another, and it goes over softly", async () => {
  const page = await room(`(async () => { globalThis.Q = { T: await globalThis.load("gfx/tone"), M: await globalThis.load("gfx/moonlight") }; })()`);
  const out = await page.evaluate(() => { const { T, M } = (globalThis as any).Q, lum = (c: string) => { const v = M.rgb01(c); return v[0] * 0.3 + v[1] * 0.58 + v[2] * 0.12; }, ambs: string[] = [0, 1, 2, 3, 4].map((f) => new T.Tone("clear", T.BELOW).step(1 / 60, f));
    const t = new T.Tone("clear", T.BELOW), first = t.step(1 / 60, 0), next = t.step(1 / 60, 3); let far = 1e9; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { const a = M.rgb01(ambs[i]), b = M.rgb01(ambs[j]); far = Math.min(far, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
    return { ambs, lums: ambs.map((c) => Math.round(lum(c) * 100) / 100), far, soft: Math.abs(lum(first) - lum(next)) }; });
  console.log(JSON.stringify(out)); expect(new Set(out.ambs).size).toBe(5); expect(Math.max(...out.lums) - Math.min(...out.lums)).toBeLessThan(0.09); expect(out.far).toBeGreaterThan(0.12); expect(out.soft).toBeLessThan(0.02);
});

test("the eight lands and the town each lean to a colour of their own, and it mixes on the way from one to the next", async () => {
  const page = await room(`(async () => { globalThis.Q = { T: await globalThis.load("gfx/tone") }; })()`);
  const out = await page.evaluate(() => { const { T } = (globalThis as any).Q, only = (a: number, b = a) => { const w = new Array(9).fill(0); w[a] += 0.5; w[b] += 0.5; const g = T.landGrade(w); return [...g.dark, ...g.bright, g.rich]; };
    const all = T.LANDS.map((_: unknown, a: number) => only(a).map((v) => v.toFixed(3)).join()), half = only(1, 7), one = only(1), two = only(7); return { kinds: new Set(all).size, n: all.length, mid: half.every((v, i) => Math.abs(v - (one[i] + two[i]) / 2) < 1e-9), none: T.landGrade(new Array(9).fill(0)) === T.PLAIN, most: Math.max(...T.LANDS.flatMap((q: any) => [...q.dark, ...q.bright].map(Math.abs))) }; });
  expect(out.n).toBe(9); expect(out.kinds).toBe(9); expect(out.mid).toBe(true); expect(out.none).toBe(true); expect(out.most).toBeLessThan(0.06);
});

test("snow and sand hold no mist, on the way there it thins out, and a land's own mist counts instead of the sky's", async () => {
  const page = await room(`(async () => { globalThis.Q = { T: await globalThis.load("gfx/tone"), M: await globalThis.load("gfx/moonlight") }; })()`);
  const out = await page.evaluate(() => { const { T, M } = (globalThis as any).Q, only = (a: number, b = a) => { const w = new Array(9).fill(0); w[a] += 0.5; w[b] += 0.5; return T.landMist(w) as number; };
    const fog = (mist?: number) => { const m = new M.Moonlight(), p = { sky: "clear", hour: 3, amb: [0.4, 0.4, 0.5], x: 0, y: 0, calm: false, mist }; for (let i = 0; i < 600; i++) m.step(1 / 60, p); return m.air.fog as number; };
    return { n: T.BANKS.length === T.LANDS.length, snow: only(1), sand: only(7), woods: only(4), way: only(4, 7), none: T.landMist(new Array(9).fill(0)), dry: fog(0), sky: fog(), deep: fog(0.5) }; });
  expect(out.n).toBe(true); expect([out.snow, out.sand, out.none, out.dry]).toEqual([0, 0, 0, 0]); expect(out.woods).toBeGreaterThan(0.1); expect(out.way).toBeCloseTo(out.woods / 2, 6); expect(out.sky).toBeGreaterThan(0.1); expect(out.deep).toBeCloseTo(0.5, 2);
});

test("the four quarters of The Tower keep their brightness and each leans to a colour of its own", async () => {
  const page = await room(`(async () => { globalThis.Q = { T: await globalThis.load("gfx/tone") }; })()`);
  const out = await page.evaluate(() => { const { T } = (globalThis as any).Q; return T.CLIMBS.map((_: unknown, f: number) => { const t = new T.Tone("clear", T.CLIMBS), amb = t.step(1 / 60, f); return { amb, lean: [...t.grade.dark, ...t.grade.bright].map((v: number) => v.toFixed(3)).join() }; }); });
  expect(out.map((q: { amb: string }) => q.amb)).toEqual(["#7a6a70", "#5c7690", "#8a8694", "#6660a4"]); expect(new Set(out.map((q: { lean: string }) => q.lean)).size).toBe(4);
});

test("a big blast sets the lamps near it swinging until they hang still again, a small one and a far one do not", async () => {
  const page = await room(`(async () => { globalThis.Q = { B: await globalThis.load("gfx/breeze"), M: await globalThis.load("gfx/moonlight") }; })()`);
  const out = await page.evaluate(() => { const { B, M } = (globalThis as any).Q, run = (size: number, far: number) => { const b = new B.Breeze(), m = new M.Moonlight(), seen: number[] = []; b.push({}, 0, 0, size);
      for (let i = 0; i < 180; i++) { b.step(1 / 60, "clear", null, []); const l = [{ x: far, y: -26, h: 26, a: 1 }, { x: far, y: -4, h: 4, a: 1 }]; m.lamps(l, (x: number, y: number) => b.knock(x, y)); if (l[1].x !== far) return null; seen.push(l[0].x - far); } return { most: Math.max(...seen.map(Math.abs)), sides: seen.some((v) => v > 0.3) && seen.some((v) => v < -0.3), end: Math.abs(seen[179]) }; };
    return { big: run(110, 60), small: run(52, 60), away: run(110, 400) }; });
  expect(out.big!.most).toBeGreaterThan(1.5); expect(out.big!.most).toBeLessThanOrEqual(6); expect(out.big!.sides).toBe(true); expect(out.big!.end).toBeLessThan(0.35); expect(out.small!.most).toBe(0); expect(out.away!.most).toBe(0);
});
