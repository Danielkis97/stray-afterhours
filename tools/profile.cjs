// Measures average ms per sim step and per draw at a given wave with maxed skills.
const { chromium } = require("@playwright/test");
(async () => {
  const wave = +(process.argv[2] ?? 24);
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
  await page.waitForTimeout(1200);
  await page.click('[data-sp="bear"]');
  await page.click("#start");
  await page.waitForTimeout(300);
  await page.evaluate((w) => {
    const r = window.__night.run;
    r.skills = "katana:6,livewire:6,molotov:5,neonbeam:5,coldshoulder:5,fireworks:5".split(",").map((x) => { const [id, lv] = x.split(":"); return { id, level: Math.min(5, +lv), cd: 0.2, evo: +lv >= 6, t: 0, data: [] }; });
    r.recompute();
    r.startWave(w);
    const stepT = [], drawT = [];
    const step = r.step.bind(r);
    r.step = (...a) => { const t = performance.now(); step(...a); stepT.push(performance.now() - t); r.hp = r.stats.maxHp; };
    window.__prof = { stepT, drawT };
  }, wave);
  await page.keyboard.down("d");
  await page.waitForTimeout(20000);
  const res = await page.evaluate(() => {
    const r = window.__night.run, s = window.__prof.stepT.slice(-600);
    const avg = s.reduce((a, b) => a + b, 0) / s.length, p95 = [...s].sort((a, b) => a - b)[Math.floor(s.length * 0.95)];
    return { enemies: r.enemies.length, particles: r.particles.length, shots: r.shots.length, zones: r.zones.length, stepAvg: avg.toFixed(2), stepP95: p95.toFixed(2) };
  });
  const frame = await page.evaluate(() => new Promise((res) => { const ts = []; let last = performance.now(); const f = () => { const n = performance.now(); ts.push(n - last); last = n; if (ts.length < 120) requestAnimationFrame(f); else res((ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(2)); }; requestAnimationFrame(f); }));
  console.log(JSON.stringify({ ...res, frameMs: frame }));
  await browser.close();
})();
