// Screenshots the workshop (all three tabs) and Kiln at the workbench: work/ws-*.png
const { chromium } = require("@playwright/test");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false })));
  await p.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
  await p.waitForTimeout(1500);
  if (await p.locator("#cr-save").isVisible()) await p.click("#cr-save");
  await p.evaluate(() => {
    const key = "stray-night-profile-v3", pr = JSON.parse(localStorage.getItem(key));
    const mk = (id, rarity, slot, name, stats, upgrade) => ({ id, defId: `${slot}.x`, defVersion: 1, origin: null, state: "stash", slot, name, rarity, level: 8, element: null, stats, found: 1, upgrade });
    pr.caps = 2400; pr.materials = { scrap: 86, wire: 14, neon: 5, core: 1 };
    pr.stash = [mk("a", "epic", "jacket", "Midnight Bomber", [{ stat: "maxhp", value: 34 }, { stat: "armor", value: 2 }, { stat: "regen", value: 0.4 }], 2), mk("b", "rare", "kicks", "Neon Slides", [{ stat: "speed", value: 0.08 }, { stat: "haste", value: 0.06 }]), mk("c", "uncommon", "hat", "Fresh Snapback", [{ stat: "xp", value: 0.08 }])];
    localStorage.setItem(key, JSON.stringify(pr));
  });
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => { const h = window.__night.hub; const s = h.stations.find((q) => q.id === "workshop"); h.x = s.x - 10; h.y = s.y + 22; });
  await p.waitForTimeout(800);
  await p.screenshot({ path: "work/ws-street.png" });
  await p.keyboard.press("e"); await p.waitForTimeout(400);
  await p.screenshot({ path: "work/ws-upgrade.png" });
  await p.click('[data-tab="craft"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: "work/ws-craft.png" });
  await p.click('[data-tab="salvage"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: "work/ws-salvage.png" });
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
