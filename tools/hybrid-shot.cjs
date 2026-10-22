// Creates a custom character, picks a class and screenshots the lobby and the run sprite.
const { chromium } = require("@playwright/test");
(async () => {
  const cls = process.argv[2] ?? "bear";
  const base = process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html";
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(base + "?all");
  await p.waitForTimeout(1500);
  await p.fill("#cr-name", "Night Owl");
  await p.click('[data-arch="longear"]');
  await p.click('[data-color="fur:#e8a840"]');
  await p.click('[data-step="hair:1"]');
  await p.click('[data-step="headwear:1"]');
  await p.click("#cr-save");
  await p.waitForTimeout(500);
  await p.click(`[data-sp="${cls}"]`);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `work/lobby-hybrid-${cls}.png` });
  await p.click("#start");
  await p.waitForTimeout(5000);
  await p.screenshot({ path: `work/run-hybrid-${cls}.png`, clip: { x: 570, y: 300, width: 300, height: 260 } });
  await b.close();
})();
