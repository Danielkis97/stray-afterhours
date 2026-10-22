// Renders every species (idle, run, cast, hurt) at 4x into one sheet: work/species-sheet.png
const { chromium } = require("@playwright/test");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage();
  await p.goto((process.env.NIGHT_URL ?? "http://127.0.0.1:3140/night.html").replace(/night\.html.*/, "night.html"));
  const url = await p.evaluate(async () => {
    const m = await import("/src/night/gfx/species.ts");
    const S = 4, cols = ["idle", "run", "cast", "hurt"].flatMap((a) => Array.from({ length: m.SP_FRAMES[a] }, (_, f) => [a, f]));
    const c = document.createElement("canvas");
    c.width = cols.length * m.SP_W * S; c.height = m.SPECIES_IDS.length * m.SP_H * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#2a2c3a"; x.fillRect(0, 0, c.width, c.height);
    m.SPECIES_IDS.forEach((sp, row) => { const a = m.speciesAtlas(sp); cols.forEach(([an, f], col) => x.drawImage(a.frames[an][f], col * m.SP_W * S, row * m.SP_H * S, m.SP_W * S, m.SP_H * S)); });
    return c.toDataURL();
  });
  fs.writeFileSync("work/species-sheet.png", Buffer.from(url.split(",")[1], "base64"));
  await b.close();
})();
