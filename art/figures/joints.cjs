// Writes the joints of the two-legged enemies, frame by frame, for art/figures/thugs.py. Needs the dev server.
//   node art/figures/joints.cjs
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] }), p = await b.newPage();
  await p.goto("http://localhost:3140/night.html?all"); await p.waitForTimeout(1500);
  const out = await p.evaluate(async () => {
    const t = await import("/src/night/gfx/thugs.ts"), h = await import("/src/night/gfx/hero.ts"), hs = await import("/src/night/gfx/heroes.ts"), { Rig } = await import("/src/night/gfx/rig.ts"), o = {};
    const J = ["P", "C", "N", "H", "u", "f", "SA", "EA", "HA", "SB", "EB", "HB", "LA", "KA", "FA", "LB", "KB", "FB"], r = (v) => Math.round(v * 1000) / 1000;
    for (const k in t.THUGS) {
      const d = t.THUGS[k], fr = [...Array.from({ length: 8 }, (_, i) => ["run", i]), ...Array.from({ length: d.attack.n }, (_, i) => ["attack", i])];
      o[k] = { build: d.build, frames: fr.map(([a, i]) => {
        const q = { ...h.HBASE, ...hs.heroPose(d, a, i) }, c = h.solve(q, d.build, new Rig(64, 62), {}), e = {};
        for (const j of J) e[j] = c[j].map(r);
        for (const j in q) q[j] = r(q[j]);
        return { ...e, p: q, atk: a === "attack" ? i : -1 };
      }) };
    }
    return o;
  });
  fs.writeFileSync(path.join(__dirname, "thugs.json"), JSON.stringify(out)); console.log(Object.keys(out).map((k) => k + ":" + out[k].frames.length).join(" ")); await b.close();
})();
