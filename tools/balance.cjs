// Reproducible balance runs: node work/balance.cjs <maxSeconds> <species,...> [seed]
// An in-page kiting bot steers away from nearby enemies, dashes when cornered and
// picks level-up cards with a fixed preference order. Seeded per class for reproducibility.
const { chromium } = require("@playwright/test");
(async () => {
  const [secs = "300", list = "cat,bear,devil,frog,bunny,robot", seed = "1337"] = process.argv.slice(2);
  const browser = await chromium.launch({ channel: "chrome" });
  for (const sp of list.split(",")) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.addInitScript((s) => { let x = +s; Math.random = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; Date.now = ((n) => () => n)(1792600000000); }, seed);
    await page.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
    await page.waitForTimeout(1000);
    await page.click(`[data-sp="${sp}"]`);
    await page.click("#start");
    await page.evaluate(() => {
      const N = window.__night, r = N.run, inp = N.input;
      const log = { levels: [], deaths: null };
      window.__bal = log;
      setInterval(() => {
        if (r.phase === "levelup") {
          // Prefer upgrading owned skills, then new skills, then passives.
          let best = 0, score = -1;
          r.choices.forEach((c, i) => { const s = c.type === "skill" ? (c.evo ? 5 : c.level > 1 ? 4 : 3) : c.type === "passive" ? 2 : 1; if (s > score) { score = s; best = i; } });
          document.getElementById("overlay").classList.add("hidden");
          r.choose(best);
          return;
        }
        if (r.phase !== "play") return;
        let fx = 0, fy = 0, near = 0;
        for (const e of r.enemies) {
          if (e.def.structure) continue;
          const dx = r.px - e.x, dy = r.py - e.y, d2 = dx * dx + dy * dy;
          if (d2 > 160 * 160) continue;
          const w = 1 / Math.max(64, d2);
          fx += dx * w; fy += dy * w;
          if (d2 < 40 * 40) near++;
        }
        for (const t of r.telegraphs) { const dx = r.px - t.x, dy = r.py - t.y, d2 = dx * dx + dy * dy; if (d2 < (t.r + 20) ** 2) { fx += dx * 0.05; fy += dy * 0.05; } }
        // Go for gems and chests when it is safe enough.
        let gx = 0, gy = 0, gd = 1e9;
        for (const p of r.pickups) { const dx = p.x - r.px, dy = p.y - r.py, d = dx * dx + dy * dy; if (d < gd) { gd = d; gx = dx; gy = dy; } }
        if (gd < 260 * 260 && near === 0) { const g = Math.sqrt(gd) || 1; const pull = Math.hypot(fx, fy) * 0.9 + 0.004; fx += (gx / g) * pull; fy += (gy / g) * pull; }
        // Drift back toward the spawn plaza so the bot does not wander into dead ends.
        fx += (r.map.spawn.x - r.px) * 0.000002; fy += (r.map.spawn.y - r.py) * 0.000002;
        const l = Math.hypot(fx, fy) || 1;
        inp.stick.x = fx / l; inp.stick.y = fy / l;
        if (near >= 3 && r.dashCd <= 0) inp.pressed.add(" ");
      }, 50);
    });
    const t0 = Date.now();
    let st;
    for (;;) {
      await page.waitForTimeout(2000);
      st = await page.evaluate(() => { const r = window.__night.run; return { phase: r.phase, t: Math.round(r.time), wave: r.wave + 1, level: r.level, kills: r.kills, hp: Math.round(r.hp), score: Math.round(r.score), skills: r.skills.map((s) => s.id + (s.evo ? "E" : s.level)).join(" "), bosses: r.bossKills }; });
      if (st.phase === "dead" || st.t >= +secs) break;
      if (Date.now() - t0 > (+secs + 120) * 1000) break;
    }
    console.log(JSON.stringify({ class: sp, ...st }));
    await page.close();
  }
  await browser.close();
})();
