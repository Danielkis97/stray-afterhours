// Writes the poses of every boss frame, both phases, for the boss models. Needs the dev server.
//   node art/figures/poses.cjs
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] }), p = await b.newPage();
  await p.goto("http://127.0.0.1:3140/night.html?all"); await p.waitForTimeout(1500);
  const out = await p.evaluate(async () => {
    const { FIGURES } = await import("/src/night/gfx/bossrig.ts"), o = {};
    for (const k in FIGURES) {
      const f = FIGURES[k]; o[k] = [0, 1].map((v) => {
        const fr = {};
        for (const a in f.anims) for (let i = 0; i < f.anims[a].n; i++) {
          const q = { ...f.base, ...f.anims[a].at(i), ...(v && a !== "shift" ? f.rage : {}) };
          for (const j in q) if (typeof q[j] === "number") q[j] = Math.round(q[j] * 1000) / 1000;
          fr[a + i] = q;
        }
        return fr;
      });
    }
    return o;
  });
  fs.writeFileSync(path.join(__dirname, "poses.json"), JSON.stringify(out));
  for (const k in out) { const u = (v, skip) => new Set(Object.values(out[k][v]).map((q) => JSON.stringify(Object.entries(q).filter(([n]) => !skip.includes(n))))).size, s = ["seed", "fl", "toss", "kind", "rush", "hit", "sr", "sb", "zap", "glint"]; console.log(k, Object.keys(out[k][0]).length, "distinct", u(0, s), u(1, s)); }
  await b.close();
})();
