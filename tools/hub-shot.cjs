// Creates a character, walks around the Undercity, opens prep and returns. Screenshots each step.
const { chromium } = require("@playwright/test");
(async () => {
  const base = process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html";
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "?all");
  await p.waitForTimeout(1500);
  await p.click('[data-preset="2"]');
  await p.fill("#cr-name", "Don Tonight");
  await p.click("#cr-save");
  await p.waitForTimeout(800);
  await p.screenshot({ path: "work/hub-1.png" });
  await p.keyboard.down("w"); await p.waitForTimeout(700); await p.keyboard.up("w");
  await p.screenshot({ path: "work/hub-2.png" });
  await p.keyboard.press("e");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "work/hub-3-prep.png" });
  console.log("errors", JSON.stringify(errors));
  await b.close();
})();
