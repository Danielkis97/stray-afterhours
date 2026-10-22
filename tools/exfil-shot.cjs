// Starts a run, summons the extraction van, screenshots the zone while channelling and the result screen.
const { chromium } = require("@playwright/test");
(async () => {
  const base = process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html";
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "?all");
  await p.waitForTimeout(1500);
  await p.click("#cr-save");
  await p.click("#hub-portal");
  await p.click("#start");
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const r = window.__night.run;
    r.openChest({ kind: "chest", x: r.px, y: r.py, vx: 0, vy: 0, v: 0, age: 0, pulled: false });
    r.startWave(5);
    r.px = r.exfil.x + 40; r.py = r.exfil.y + 20;
  });
  await p.waitForTimeout(600);
  await p.screenshot({ path: "work/exfil-1-van.png" });
  await p.evaluate(() => { const r = window.__night.run; r.px = r.exfil.x; r.py = r.exfil.y; });
  await p.waitForFunction(() => { const r = window.__night.run; r.hp = r.stats.maxHp; if (r.exfil) { r.px = r.exfil.x; r.py = r.exfil.y; } return r.exfil && r.exfil.channel > 1.6; }, null, { timeout: 10000 });
  await p.screenshot({ path: "work/exfil-2-channel.png" });
  await p.waitForFunction(() => { const r = window.__night.run; r.hp = r.stats.maxHp; if (r.exfil) { r.px = r.exfil.x; r.py = r.exfil.y; } return r.phase === "extracted"; }, null, { timeout: 10000 });
  await p.waitForTimeout(500);
  await p.screenshot({ path: "work/exfil-3-result.png" });
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
