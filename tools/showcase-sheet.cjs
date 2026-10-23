// Builds work/showcase-run.png and work/showcase-ult.png from work/<class>-run.png / -ult.png (see class-shot.cjs).
const { chromium } = require("@playwright/test");
const fs = require("fs");
const ROWS = [
  ["cat", "Alley Cat", "Snapshot · Fan the Hammer"], ["bear", "Ronin", "Katana · Iaido"], ["bunny", "The Don", "Duck Army · Cement Shoes"], ["devil", "Smoker", "Hellfire · Hellmouth"],
  ["frog", "Mic Drop", "Bass Drop · Feedback Loop"], ["robot", "Clown Bot", "Seed Gun · Pie Launcher"], ["human", "Alley Shade", "Shadow Knives · Smoke Bomb"], ["dog", "Good Boy", "Fetch! · Big Bark"],
  ["bull", "Brawler", "Wrecking Fists · Horn Charge"], ["zombie", "Grave Shift", "Soul Lantern · Grave Hands"], ["dragon", "Wyrm", "Dragon Breath · Wing Gust"], ["alien", "Graviton", "Singularity · Abduction"],
];
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage();
  for (const kind of ["run", "ult"]) {
    const tiles = ROWS.map(([id, name, kit]) => ({ name, kit, src: "data:image/png;base64," + fs.readFileSync(`work/${id}-${kind}.png`).toString("base64") }));
    const url = await p.evaluate(async ({ tiles, kind }) => {
      const W = 520, H = 330, cols = 4, pad = 8;
      const c = document.createElement("canvas");
      c.width = cols * (W + pad) + pad; c.height = Math.ceil(tiles.length / cols) * (H + pad) + pad + 46;
      const x = c.getContext("2d");
      x.fillStyle = "#0b0c16"; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = "#ffd25c"; x.font = "bold 26px sans-serif";
      x.fillText(kind === "run" ? "NIGHT SHIFT · ALL 12 SPECIES IN COMBAT" : "NIGHT SHIFT · ALL 12 ULTIMATES", pad + 4, 32);
      for (let i = 0; i < tiles.length; i++) {
        const img = new Image(); img.src = tiles[i].src; await img.decode();
        const tx = pad + (i % cols) * (W + pad), ty = 46 + pad + Math.floor(i / cols) * (H + pad);
        // Crop the middle of the 1440x900 frame around the player.
        x.drawImage(img, 720 - 390, 450 - 250, 780, 495, tx, ty, W, H);
        x.fillStyle = "#0b0c16cc"; x.fillRect(tx, ty + H - 46, W, 46);
        x.fillStyle = "#ffffff"; x.font = "bold 18px sans-serif"; x.fillText(tiles[i].name.toUpperCase(), tx + 10, ty + H - 24);
        x.fillStyle = "#c8c0d8"; x.font = "13px sans-serif"; x.fillText(tiles[i].kit, tx + 10, ty + H - 8);
        x.strokeStyle = "#3a3e5c"; x.lineWidth = 2; x.strokeRect(tx, ty, W, H);
      }
      return c.toDataURL("image/png");
    }, { tiles, kind });
    fs.writeFileSync(`work/showcase-${kind}.png`, Buffer.from(url.split(",")[1], "base64"));
  }
  await b.close();
})();
