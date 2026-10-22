// Screenshots skill effects at given levels. Usage: node tools/vfx-shot.cjs
const { chromium } = require("@playwright/test");
const SCENES = [
  ["bear", [["katana", 6]], "vfx-katana", 7000],
  ["frog", [["burningman", 6]], "vfx-burningman", 7000],
  ["devil", [["molotov", 6], ["hottrail", 6]], "vfx-fire", 7000],
];
(async () => {
  const base = process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html";
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false })));
  for (const [cls, skills, name, wait] of SCENES) {
    await p.goto(base + "?all");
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
      let t = 0;
      window.__keep = setInterval(() => {
        r.hp = r.stats.maxHp;
        if (r.phase === "levelup") dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
        // Walk a slow circle so trails show.
        t += 0.05; window.__night.input.stick.x = Math.cos(t) * 0.6; window.__night.input.stick.y = Math.sin(t) * 0.6;
      }, 50);
    }, skills);
    await p.waitForTimeout(wait);
    await p.screenshot({ path: `work/${name}.png` });
  }
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
