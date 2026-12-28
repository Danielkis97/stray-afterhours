import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Walking in Lowbell and the land around it: nobody hangs on a lamp or a trunk, and no fence has become a gate by that.
const SETUP = `(async () => {
  const [{ generateHub }, { Collision }, { glide }] = await Promise.all(["world/hub", "world/collision", "world/glide"].map((p) => globalThis.load(p)));
  const h = generateHub(), col = new Collision(h.map); const whole = new Collision(h.map); col.rows();
  globalThis.G = { map: h.map, spawn: h.map.spawn, col, whole, glide };
})()`;
test.afterAll(shut);

test("somebody who runs at a lamp or a tree in the open world comes past it", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const { map, col, glide } = (globalThis as any).G, late: string[] = [], sum = { n: 0, was: 0, now: 0 };
    for (const p of map.props) { if (!col.post(p.x, p.y - 2) || sum.n >= 400) continue;
      let free = true; for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) if ((i || j) && col.blocked(p.x + i * 8, p.y - 2 + j * 8)) free = false; if (!free) continue; sum.n++;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), run = (step: (e: { x: number; y: number }, x: number, y: number) => void) => { const e = { x: p.x - ux * 34, y: p.y - 2 - uy * 30 }; let t = 0; while (t < 60 && (e.x - p.x) * ux + (e.y - p.y + 2) * uy < 14) { step(e, ux * 1.75, uy * 1.75); t++; } return t; };
        if (run((e, x, y) => col.move(e, x, y, 6)) >= 60) sum.was++; if (run((e, x, y) => glide(col, e, x, y, 6)) >= 60) { sum.now++; late.push(`${p.kind} ${Math.round(p.x)},${Math.round(p.y)} ${k}`); } } }
    return { ...sum, late: late.slice(0, 8) }; });
  console.log(JSON.stringify(out)); expect(out.n).toBeGreaterThan(40); expect(out.was).toBeGreaterThan(out.n); expect(out.late).toEqual([]);
});

test("what was fenced in before is still fenced in", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const { col, whole, glide, spawn } = (globalThis as any).G, S = 4, W = (256 * 16) / S, seen = new Uint8Array(W * W), open = new Uint8Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) open[y * W + x] = whole.circleBlocked(x * S + 2, y * S + 2, 6) ? 0 : 1;
    // Where one could get to before, spreading from the place where everybody arrives.
    const before = new Uint8Array(W * W), q = [Math.floor(spawn.y / S) * W + Math.floor(spawn.x / S)]; before[q[0]] = 1; while (q.length) { const i = q.pop()!; for (const d of [1, -1, W, -W]) { const j = i + d; if (j >= 0 && j < W * W && open[j] && !before[j]) { before[j] = 1; q.push(j); } } }
    // And where one gets to now, by walking from cell to cell the new way.
    const todo = [Math.floor(spawn.y / S) * W + Math.floor(spawn.x / S)]; seen[todo[0]] = 1; while (todo.length) { const i = todo.pop()!, x = (i % W) * S + 2, y = Math.floor(i / W) * S + 2; for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4], [4, 4], [-4, 4], [4, -4], [-4, -4]]) { const e = { x, y }; glide(col, e, dx, dy, 6); const j = Math.floor(e.y / S) * W + Math.floor(e.x / S); if (!seen[j]) { seen[j] = 1; todo.push(j); } } }
    // Rooms that were shut and have more than a few cells: none of them may have been entered.
    const room = new Uint8Array(W * W), broken: string[] = []; let shutIn = 0, was = 0, now = 0; for (let i = 0; i < W * W; i++) { was += before[i]; now += seen[i]; if (!open[i] || before[i] || room[i]) continue; const l = [i]; room[i] = 1; let n = 0, hit = 0; while (l.length) { const k = l.pop()!; n++; hit += seen[k]; for (const d of [1, -1, W, -W]) { const j = k + d; if (j >= 0 && j < W * W && open[j] && !before[j] && !room[j]) { room[j] = 1; l.push(j); } } } if (n < 12) continue; shutIn++; if (hit) broken.push(`${(i % W) * S},${Math.floor(i / W) * S} of ${n}`); }
    return { shutIn, was, now, broken: broken.slice(0, 12), of: broken.length }; });
  console.log(JSON.stringify(out)); expect(out.now).toBeGreaterThan(out.was * 0.98); expect(out.broken).toEqual([]);
});
