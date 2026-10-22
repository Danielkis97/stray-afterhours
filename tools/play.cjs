// Bot playtest: node work/play.cjs <seconds> <outPrefix> [species] [shots] [width] [height]
// Starts a run, wanders with WASD, picks level-up cards and saves screenshots.
const { chromium } = require("@playwright/test");
(async () => {
  const [secs = "30", out = "work/play", species = "cat", shots = "3", w = "1440", h = "900"] = process.argv.slice(2);
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
  await page.waitForTimeout(1500);
  await page.click(`[data-sp="${species}"]`);
  await page.click("#start");
  await page.waitForTimeout(300);
  if (process.env.WAVE) await page.evaluate((w) => { const r = window.__night.run; r.level = 12; for (let i = 0; i < 11; i++) r.pendingLevels++; r.startWave(w); }, +process.env.WAVE);
  if (process.env.SKILLS) await page.evaluate((spec) => { const r = window.__night.run; r.skills = spec.split(",").map((x) => { const [id, lv] = x.split(":"); return { id, level: Math.min(5, +lv), cd: 0.2, evo: +lv >= 6, t: 0, data: [] }; }); r.evos = r.skills.filter((s) => s.evo).length; r.recompute(); }, process.env.SKILLS);
  const total = +secs * 1000, every = total / +shots;
  const t0 = Date.now();
  let next = every, n = 0, dir = 0, fps = [];
  const keys = [["d"], ["d", "s"], ["s"], ["a", "s"], ["a"], ["a", "w"], ["w"], ["d", "w"]];
  while (Date.now() - t0 < total) {
    const st = await page.evaluate(() => { const r = window.__night.run; return r ? { phase: r.phase, lvl: r.level, hp: r.hp, wave: r.wave, enemies: r.enemies.length, score: r.score, overlay: !document.getElementById("overlay").classList.contains("hidden") } : null; });
    if (!st) break;
    if (process.env.GOD) await page.evaluate(() => { const r = window.__night.run; r.hp = r.stats.maxHp; });
    if (st.phase === "levelup") { await page.keyboard.press("1"); continue; }
    if (st.phase === "dead" || st.phase === "victory") { console.log("ended", JSON.stringify(st)); break; }
    for (const k of keys[dir]) await page.keyboard.up(k);
    dir = (dir + (Math.random() < 0.5 ? 1 : 7)) % 8;
    for (const k of keys[dir]) await page.keyboard.down(k);
    if (Math.random() < 0.15) await page.keyboard.press(" ");
    const f0 = await page.evaluate(() => new Promise((res) => { let c = 0; const s = performance.now(); const tick = () => { c++; if (performance.now() - s < 500) requestAnimationFrame(tick); else res(c * 2); }; requestAnimationFrame(tick); }));
    fps.push(f0);
    if (Date.now() - t0 > next) {
      next += every;
      await page.screenshot({ path: `${out}-${++n}.png` });
      console.log("shot", n, JSON.stringify(st), "fps", f0);
    }
  }
  const final = await page.evaluate(() => { const r = window.__night.run; return r && { phase: r.phase, lvl: r.level, hp: Math.round(r.hp), wave: r.wave + 1, enemies: r.enemies.length, score: Math.round(r.score), kills: r.kills, skills: r.skills.map((s) => s.id + s.level) }; });
  await page.screenshot({ path: `${out}-final.png` });
  console.log("final", JSON.stringify(final));
  console.log("avg fps", Math.round(fps.reduce((a, b) => a + b, 0) / Math.max(1, fps.length)));
  console.log("errors", JSON.stringify(errors.slice(0, 10)));
  await browser.close();
})();
