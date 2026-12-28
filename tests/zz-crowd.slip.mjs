// Scratch measurement (not committed): the same nights with an undying player, before and after.
import { createServer } from "vite";
const [, , cls, seed, rules, stout, waves] = process.argv, srv = await createServer({ configFile: false, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const load = (p) => srv.ssrLoadModule(`/src/night/${p}.ts`), { Run } = await load("game/run"), { CROWD } = await load("game/crowd"); CROWD.stout = +stout;
const r = new Run(cls, {}, +seed, 1, [], [], "city", [], null, +rules); r.onEvent = () => {}; r.phase = "play";
const out = []; let hurt = 0, alive = 0, near = 0, n = 0, wave = -1, kills = 0, most = 0, t0 = performance.now(), last = r.hp, dead = 0; const orig = r.hurtPlayer.bind(r);
const take = (c) => (c.type === "skill" ? (c.evo ? 5 : c.level > 1 ? 4 : 3) : c.type === "passive" ? 2 : 1);
const flush = () => { if (n > 600) out.push({ w: wave + 1, hurt: +(hurt / (n / 3600)).toFixed(0), dead, alive: Math.round(alive / n), most, near: +(near / n).toFixed(1), kills: r.kills - kills, lvl: r.level, ms: +((performance.now() - t0) / n).toFixed(2) }); hurt = alive = near = n = most = dead = 0; kills = r.kills; t0 = performance.now(); };
const [from, to] = waves.split("-").map(Number); let i = 0;
while (r.wave < to && i++ < 60 * 60 * (to + 12)) {
  if (r.phase === "levelup") { let b = 0, s = -1; r.choices.forEach((c, k) => { const v = take(c); if (v > s) { s = v; b = k; } }); r.choose(b); continue; }
  if (r.phase === "arcana") { r.chooseArcana(0); continue; } if (r.phase !== "play") { r.phase = "play"; continue; }
  if (r.wave !== wave) { flush(); wave = r.wave; }
  let fx = 0, fy = 0, close = 0; for (const e of r.enemies) { if (e.def.structure) continue; const dx = r.px - e.x, dy = r.py - e.y, d2 = dx * dx + dy * dy; if (d2 > 25600) continue; const w = 1 / Math.max(64, d2); fx += dx * w; fy += dy * w; if (d2 < 1600) close++; }
  for (const t of r.telegraphs) { const dx = r.px - t.x, dy = r.py - t.y; if (dx * dx + dy * dy < (t.r + 20) ** 2) { fx += dx * 0.05; fy += dy * 0.05; } }
  let gx = 0, gy = 0, gd = 1e9; for (const p of r.pickups) { const dx = p.x - r.px, dy = p.y - r.py, d = dx * dx + dy * dy; if (d < gd) { gd = d; gx = dx; gy = dy; } }
  if (gd < 67600 && close < 2) { const g = Math.sqrt(gd) || 1, pull = Math.hypot(fx, fy) * 0.9 + 0.004; fx += (gx / g) * pull; fy += (gy / g) * pull; }
  fx += (r.map.spawn.x - r.px) * 2e-6; fy += (r.map.spawn.y - r.py) * 2e-6; const l = Math.hypot(fx, fy) || 1; if (i % 60 === 0 && close > 3) r.useAbility?.(); if (r.ult >= 1 && close > 5) r.useUlt?.();
  const was = r.hp; r.step(1 / 60, Math.round((fx / l) * 127) / 127, Math.round((fy / l) * 127) / 127, close >= 3 && r.dashCd <= 0);
  if (r.hp < was) hurt += (was - r.hp) / r.stats.maxHp; if (r.hp < r.stats.maxHp * 0.35) { r.hp = r.stats.maxHp; dead++; } if (r.phase === "dead") { r.phase = "play"; r.hp = r.stats.maxHp; dead++; }
  if (!r.boss) { alive += r.enemies.length; near += close; most = Math.max(most, r.enemies.length); n++; }
}
flush(); console.log(JSON.stringify({ cls, seed, rules, stout, out })); await srv.close(); process.exit(0);
