// Screenshots each class ultimate mid-effect at wave 10.
const { chromium } = require("@playwright/test");
const DELAY = { cat: 500, bear: 900, devil: 1300, frog: 1700, bunny: 1150, robot: 1600 };
(async () => {
  const base = process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html";
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  for (const cls of Object.keys(DELAY)) {
    await p.goto(base + "?all");
    await p.waitForTimeout(1500);
    if (await p.locator("#cr-save").isVisible()) await p.click("#cr-save");
    await p.click("#hub-portal");
    await p.click(`[data-sp="${cls}"]`);
    await p.click("#start");
    await p.waitForTimeout(800);
    await p.evaluate(() => { const r = window.__night.run; r.startWave(9); window.__keep = setInterval(() => { r.hp = r.stats.maxHp; if (r.phase === "levelup") dispatchEvent(new KeyboardEvent("keydown", { key: "1" })); }, 50); });
    await p.waitForTimeout(7000);
    await p.evaluate(() => { const r = window.__night.run; r.devGrantUlt(); r.triggerUltimate(); });
    await p.waitForTimeout(DELAY[cls]);
    await p.screenshot({ path: `work/ult-${cls}.png` });
  }
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
