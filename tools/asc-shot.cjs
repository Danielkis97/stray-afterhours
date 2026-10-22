// Screenshots each ascended signature skill and the four fusions at wave 9.
const { chromium } = require("@playwright/test");
const SIG = { cat: "snapshot", bear: "katana", devil: "hellfire", frog: "bassdrop", bunny: "duckarmy", robot: "seedgun" };
(async () => {
  const base = process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html";
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false })));
  const shots = [...Object.entries(SIG).map(([cls, sig]) => [cls, [[sig, 7]], `asc-${cls}`]), ["frog", [["burningman", 6], ["thunderdome", 6], ["blizzard", 6], ["biohazard", 6]], "fusions"]];
  for (const [cls, skills, name] of shots) {
    await p.goto(base + "?all");
    await p.waitForTimeout(1500);
    if (await p.locator("#cr-save").isVisible()) await p.click("#cr-save");
    await p.click("#hub-portal");
    await p.click(`[data-sp="${cls}"]`);
    await p.click("#start");
    await p.waitForTimeout(800);
    await p.evaluate((skills) => {
      const r = window.__night.run;
      r.devSkipWave(8);
      for (const [id, l] of skills) r.devSetSkill(id, l);
      window.__keep = setInterval(() => { r.hp = r.stats.maxHp; if (r.phase === "levelup") dispatchEvent(new KeyboardEvent("keydown", { key: "1" })); }, 50);
    }, skills);
    await p.waitForTimeout(8000);
    await p.screenshot({ path: `work/${name}.png` });
  }
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
