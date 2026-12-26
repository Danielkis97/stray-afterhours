// What a cue looks like: node tools/hear.cjs <sheet.png> <base url> cue,cue,… [how many of each] [thin] prints how loud, long and bright each is and
// paints them on one sheet (time to the right, pitch upwards). Needs the dev server and playwright-core.
const { chromium } = require("playwright-core"), fs = require("fs"), [, , out, base, list, seeds = "1", thin = ""] = process.argv;
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] }), p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("LOG", m.text()); });
  await p.route("**/hear-bare", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>hear</title>" })); await p.goto(`${base}/hear-bare`);
  const got = await p.evaluate(async ([list, seeds, thin]) => {
    const H = await import("/tests/hear.ts"), rows = [], cv = []; let names = list.split(",");
    if (list.startsWith("@")) { const C = await import("/src/night/core/cues.ts"); names = C.names(list.slice(1)); }
    for (const n of names) for (let s = 1; s <= +seeds; s++) { const d = await H.render(n, 6, s, !!thin), h = H.gauge(d); rows.push([+seeds > 1 ? `${n} #${s}` : n, h]); cv.push(H.picture(+seeds > 1 ? `${n} #${s}` : n, d, h)); }
    const W = 304, T = 200, cols = Math.min(6, cv.length), c = document.createElement("canvas"); c.width = cols * W; c.height = Math.ceil(cv.length / cols) * T; const g = c.getContext("2d"); g.fillStyle = "#223"; g.fillRect(0, 0, c.width, c.height); cv.forEach((q, i) => g.drawImage(q, (i % cols) * W, Math.floor(i / cols) * T)); return { rows, png: c.toDataURL("image/png") };
  }, [list, seeds, thin]);
  for (const [n, h] of got.rows) console.log(n.padEnd(26), "peak", h.peak.toFixed(3), "loud", h.loud.toFixed(1).padStart(6), "short", h.short.toFixed(1).padStart(6), "len", h.length.toFixed(2), "centre", String(Math.round(h.centre)).padStart(5), "first", h.first.toFixed(4), "last", h.last.toFixed(4));
  if (out !== "-") fs.writeFileSync(out, Buffer.from(got.png.split(",")[1], "base64")); await b.close();
})().catch((e) => { console.log("FAIL", e.message.slice(0, 500)); process.exit(1); });
