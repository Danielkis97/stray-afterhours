// Screenshots each of a Stray's pack skills alone at a level, then lays them out on one sheet.
// Usage: node tools/cat-shot.cjs [cls] [level] [skill,skill,...]
const { chromium } = require("@playwright/test");
const path = require("path");
const [cls = "cat", level = "6", list = "yarnball,catnip,hiss,biscuits,giftmice,milk,dynamite,lasso"] = process.argv.slice(2);
(async () => {
  const base = process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html";
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false })));
  const shots = [];
  for (const id of list.split(",")) {
    await p.goto(base + "?all");
    await p.waitForTimeout(1200);
    if (await p.locator("#cr-save").isVisible()) await p.click("#cr-save");
    await p.click("#hub-portal");
    await p.click(`[data-sp="${cls}"]`);
    await p.click("#start");
    await p.waitForTimeout(600);
    await p.evaluate(([id, l]) => {
      const r = window.__night.run;
      r.devSkipWave(6);
      r.devSetSkill(id, l);
      let t = 0;
      window.__keep = setInterval(() => {
        r.hp = r.stats.maxHp;
        r.skills = r.skills.filter((s) => s.id === id);
        if (r.phase === "levelup") dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
        t += 0.05; window.__night.input.stick.x = Math.cos(t) * 0.35; window.__night.input.stick.y = Math.sin(t) * 0.35;
      }, 50);
    }, [id, Number(level)]);
    await p.waitForTimeout(5200);
    const f = path.resolve(`work/${cls}-${id}-${level}.png`);
    await p.screenshot({ path: f, clip: { x: 240, y: 150, width: 480, height: 300 } });
    shots.push([id, f]);
  }
  // Contact sheet.
  const html = `<body style="margin:0;background:#0d0e18;display:grid;grid-template-columns:repeat(4,480px);gap:4px;font:bold 16px monospace;color:#ffd25c">${shots.map(([id, f]) => `<div style="position:relative"><img src="data:image/png;base64,${require("fs").readFileSync(f).toString("base64")}" style="width:480px;display:block"/><span style="position:absolute;left:8px;top:6px;background:#000a;padding:2px 6px">${id} L${level}</span></div>`).join("")}</body>`;
  const sheet = await b.newPage({ viewport: { width: 1932, height: 304 * Math.ceil(shots.length / 4) } });
  await sheet.setContent(html);
  await sheet.waitForTimeout(500);
  await sheet.screenshot({ path: `work/${cls}-sheet-${level}.png`, fullPage: true });
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
