// Screenshots one class in a wave-8 fight and during its ultimate.
// Usage: node tools/class-shot.cjs <classId> '<[["skill",level],...]>'  -> work/<classId>-run.png, work/<classId>-ult.png
const { chromium } = require("@playwright/test");
const [cls, skillsJson = "[]", ultDelay = "1800"] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false })));
  await p.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
  await p.waitForTimeout(1500);
  if (await p.locator("#cr-save").isVisible()) await p.click("#cr-save");
  await p.click("#hub-portal");
  await p.click(`[data-sp="${cls}"]`);
  await p.click("#start");
  await p.waitForTimeout(800);
  await p.evaluate((skills) => {
    const r = window.__night.run;
    r.devSkipWave(7);
    for (const [id, l] of skills) r.devSetSkill(id, l);
    window.__keep = setInterval(() => { r.hp = Math.max(r.hp, r.stats.maxHp * 0.5); if (r.phase === "levelup") dispatchEvent(new KeyboardEvent("keydown", { key: "1" })); }, 50);
  }, JSON.parse(skillsJson));
  await p.waitForTimeout(8000);
  await p.screenshot({ path: `work/${cls}-run.png` });
  await p.evaluate(() => { const r = window.__night.run; r.devGrantUlt(); r.triggerUltimate(); });
  await p.waitForTimeout(Number(ultDelay));
  await p.screenshot({ path: `work/${cls}-ult.png` });
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
