// Usage: node work/shot.cjs <url> <out.png> [width] [height] [waitMs] [evalJs]
const { chromium } = require("@playwright/test");
(async () => {
  const [url, out, w = "1440", h = "900", wait = "800", js] = process.argv.slice(2);
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  page.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); });
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(url);
  await page.waitForTimeout(+wait);
  if (js) { console.log("eval:", JSON.stringify(await page.evaluate(js))); await page.waitForTimeout(+wait); }
  await page.screenshot({ path: out });
  await browser.close();
  console.log("saved", out);
})();
