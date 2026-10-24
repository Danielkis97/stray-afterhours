// Screenshots each Undercity quarter plus the merchant and contract board: work/town-*.png
const { chromium } = require("@playwright/test");
const SPOTS = [["plaza", 60, 42], ["hall", 60, 19], ["market", 17, 41], ["workshop", 90, 41], ["gate1", 61, 79], ["gate2", 97, 79]];
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false })));
  await p.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
  await p.waitForTimeout(1500);
  if (await p.locator("#cr-save").isVisible()) await p.click("#cr-save");
  await p.waitForTimeout(500);
  for (const [name, tx, ty] of SPOTS) {
    await p.evaluate(([tx, ty]) => { const h = window.__night.hub; h.x = (68 + tx) * 16 + 8; h.y = (84 + ty) * 16 + 16; }, [tx, ty]);
    await p.waitForTimeout(700);
    await p.screenshot({ path: `work/town-${name}.png` });
  }
  await p.evaluate(() => { const h = window.__night.hub; const s = h.stations.find((q) => q.id === "merchant"); h.x = s.x; h.y = s.y + 14; });
  await p.waitForTimeout(300); await p.keyboard.press("e"); await p.waitForTimeout(500);
  await p.screenshot({ path: "work/town-shop.png" });
  await p.keyboard.press("Escape"); await p.click("#shop-close").catch(() => {});
  await p.evaluate(() => { const h = window.__night.hub; const s = h.stations.find((q) => q.id === "board"); h.x = s.x; h.y = s.y + 14; });
  await p.waitForTimeout(300); await p.keyboard.press("e"); await p.waitForTimeout(500);
  await p.screenshot({ path: "work/town-board.png" });
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
