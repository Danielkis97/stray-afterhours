// Frame-time benchmark. node work/bench.cjs
// Scenarios run in-page with auto level-up picks; CPU throttling approximates low-end laptops.
const { chromium } = require("@playwright/test");
const SCEN = [
  { name: "wave 10, starter build", wave: 9, skills: null },
  { name: "wave 25, 6 maxed/evolved skills", wave: 24, skills: "katana:6,livewire:6,molotov:5,neonbeam:5,coldshoulder:5,fireworks:5" },
  { name: "wave 35, 6 maxed/evolved skills", wave: 34, skills: "katana:6,livewire:6,molotov:6,neonbeam:5,coldshoulder:5,fireworks:5" },
];
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const out = [];
  for (const throttle of [1, 4]) for (const sc of SCEN) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const cdp = await page.context().newCDPSession(page);
    await page.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
    await page.waitForTimeout(1200);
    await page.click('[data-sp="bear"]');
    await page.click("#start");
    await page.waitForTimeout(300);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    await page.evaluate(({ wave, skills }) => {
      const r = window.__night.run;
      if (skills) { r.skills = skills.split(",").map((x) => { const [id, lv] = x.split(":"); return { id, level: Math.min(5, +lv), cd: 0.2, evo: +lv >= 6, t: 0, data: [] }; }); r.recompute(); }
      r.startWave(wave);
      const step = r.step.bind(r), stepT = [];
      r.step = (...a) => { const t = performance.now(); step(...a); stepT.push(performance.now() - t); r.hp = r.stats.maxHp; };
      setInterval(() => { if (r.phase === "levelup") { document.getElementById("overlay").classList.add("hidden"); r.choose(0); } }, 50);
      window.__bench = { stepT, frames: [] };
    }, sc);
    await page.keyboard.down("d");
    await page.waitForTimeout(8000); // let the wave fill up
    await page.evaluate(() => { window.__bench.stepT.length = 0; window.__bench.frames.length = 0; let last = performance.now(); const f = () => { const n = performance.now(); window.__bench.frames.push(n - last); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    let dir = 0;
    for (let i = 0; i < 12; i++) { await page.keyboard.up(["d", "s", "a", "w"][dir]); dir = (dir + 1) % 4; await page.keyboard.down(["d", "s", "a", "w"][dir]); await page.waitForTimeout(1000); }
    const res = await page.evaluate(() => {
      const r = window.__night.run, f = window.__bench.frames.slice(5), s = window.__bench.stepT;
      const q = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
      const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
      return { enemies: r.enemies.length, particles: r.particles.length, frameAvg: +avg(f).toFixed(1), frameP95: +q(f, 0.95).toFixed(1), frameP99: +q(f, 0.99).toFixed(1), frameMax: +Math.max(...f).toFixed(1), over33: +((f.filter((x) => x > 33.4).length / f.length) * 100).toFixed(1), stepAvg: +avg(s).toFixed(2), stepP99: +q(s, 0.99).toFixed(2) };
    });
    out.push({ scenario: sc.name, cpu: `${throttle}x slower`, ...res });
    console.log(JSON.stringify(out[out.length - 1]));
    await page.close();
  }
  await browser.close();
})();
