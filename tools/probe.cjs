// node work/probe.cjs <seconds> "<js expression evaluated after the wait>"
const { chromium } = require("@playwright/test");
(async () => {
  const [secs = "5", js = "1", shot] = process.argv.slice(2);
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html") + "?all");
  await page.waitForTimeout(1200);
  await page.click("#start");
  await page.waitForTimeout(+secs * 1000);
  console.log(JSON.stringify(await page.evaluate(js), null, 0));
  if (shot) await page.screenshot({ path: shot });
  await browser.close();
})();
