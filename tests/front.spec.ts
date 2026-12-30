import { expect, test } from "@playwright/test";
import { room, shut } from "./bare";

test.afterAll(shut);
test("a glow is cut only by whoever stands in front of it, mirrored figures in the right place, and the next picture starts empty", async () => {
  const page = await room(`(async () => { globalThis.Q = { F: await globalThis.load("gfx/front") }; })()`);
  const out = await page.evaluate(() => {
    const did: unknown[][] = [], c = { imageSmoothingEnabled: true, globalCompositeOperation: "", drawImage: (...a: unknown[]) => did.push(["draw", (a[0] as { id: string }).id, c.globalCompositeOperation]), save: () => did.push(["save"]), restore: () => did.push(["restore"]), translate: (x: number, y: number) => did.push(["move", x, y]), scale: (x: number) => did.push(["turn", x]) };
    const g = globalThis as any, old = g.document; g.document = { createElement: () => ({ id: "sheet", width: 0, height: 0, getContext: () => ((c.globalCompositeOperation = "source-over"), c) }) };
    const f = new g.Q.F.Front(), lamp = { id: "lamp", width: 20, height: 30 }, who = { id: "who", width: 40, height: 50 }, ask = (foot: number) => { did.length = 0; const r = f.seen(lamp, 100, 100, foot).id; return [r, JSON.stringify(did.filter((d) => d[0] !== "save" && d[0] !== "restore"))]; };
    f.begin(); f.stand(who, 90, 80, 140); const front = ask(120), behind = ask(150); f.begin(); f.stand(who, 90, 80, 140, true); const turned = ask(120); f.begin(); f.stand(who, 120, 80, 140); const beside = ask(120); f.begin(); const nobody = ask(120); g.document = old; return { front, behind, turned, beside, nobody };
  });
  expect(out.front).toEqual(["sheet", JSON.stringify([["draw", "lamp", "source-over"], ["move", -10, -20], ["draw", "who", "destination-out"]])]);
  expect(out.turned).toEqual(["sheet", JSON.stringify([["draw", "lamp", "source-over"], ["move", 30, -20], ["turn", -1], ["draw", "who", "destination-out"]])]);
  for (const q of [out.behind, out.beside, out.nobody]) expect(q).toEqual(["lamp", "[]"]);
});
