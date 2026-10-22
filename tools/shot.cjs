// Usage: node work/shot.cjs <url> <out.png> [width] [height] [waitMs] [evalJs] [clipY] [clipH]
const { chromium } = require("@playwright/test");
(async () => {
  const [url, out, w = "1440", h = "900", wait = "800", js, clipY, clipH] = process.argv.slice(2);
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  page.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); });
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(url);
  await page.waitForTimeout(+wait);
  if (js && js !== "-") { console.log("eval:", JSON.stringify(await page.evaluate(js))); await page.waitForTimeout(+wait); }
  const clip = clipY ? { x: 0, y: +clipY, width: +w, height: +clipH } : undefined;
  await page.screenshot({ path: out, clip, fullPage: !!clip });
  await browser.close();
  console.log("saved", out);
})();
