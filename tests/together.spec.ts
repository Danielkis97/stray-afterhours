// The parts of rules 4 in one night: another city, the keepers out of the bag with a game of their own, the abilities, the
// night's work and the new enemies. Each has its own tests; here they meet, and the night is replayed from its record.
import { expect, test } from "@playwright/test";
import { room, shut } from "./bare";

test.afterAll(shut);
const SETUP = `(async () => {
  const [{ Run }, { CLASS_IDS, PASSIVES }] = await Promise.all(["game/run", "data/content"].map((p) => load(p)));
  const hooks = { openShrine: (r) => { r.phase = "shrine"; }, pickShrine: (r) => { r.phase = "play"; } };
  const key = (q) => JSON.stringify([q.tick, q.score, q.kills, q.wave, q.level, q.phase, q.caps, Math.round(q.px * 100), Math.round(q.py * 100), Math.round(q.hp * 100), q.enemies.length, q.enemies.reduce((n, e) => n + Math.round(e.x * 7 + e.y * 3 + e.hp), 0), q.shots.length, q.pickups.length]);
  // Plays like somebody in a hurry: after the stones, then to the keeper and round him, dashing now and then, the ability whenever it is ready.
  const play = (cls, seed, waves) => {
    const r = new Run(cls, {}, seed, 1); r.onEvent = () => {}; let own = 0, abil = 0, bad = ""; r.phase = "play";
    r.devSetSkill(r.skills[0].id, 5); for (const p of ["heart", "might", "regen", "armor", "speed", "magnet"]) if (PASSIVES[p]) r.devSetPassive(p, 5); // strong enough to see a keeper
    for (const [w, secs] of waves) { r.devSkipWave(w);
      for (let i = 0; i < secs * 60; i++) {
        if (r.phase === "levelup") { r.choose(i % 3); continue; } if (r.phase === "arcana") { r.chooseArcana(0); continue; } if (r.phase !== "play") break;
        const b = r.boss, g = b ? null : r.pickups.reduce((m, p) => (Math.hypot(p.x - r.px, p.y - r.py) < (m ? Math.hypot(m.x - r.px, m.y - r.py) : 260) ? p : m), null), tx = g ? g.x : b ? b.x + Math.cos(i / 70) * 70 : r.px + Math.cos(i / 160) * 60, ty = g ? g.y : b ? b.y + Math.sin(i / 70) * 70 : r.py + Math.sin(i / 160) * 60, d = Math.hypot(tx - r.px, ty - r.py) || 1;
        if (i % 45 === 0 && r.useAbility()) abil++;
        r.step(1 / 60, Math.round(((tx - r.px) / d) * 127) / 127, Math.round(((ty - r.py) / d) * 127) / 127, i % 170 === 0);
        if (r.boss?.boss.own?.on) own++;
        if (![r.px, r.py, r.hp].every(Number.isFinite) || r.enemies.some((e) => ![e.x, e.y, e.hp].every(Number.isFinite))) { bad = r.wave + ":" + i; break; }
      } if (bad) break; }
    const again = Run.replay(cls, {}, seed, 1, JSON.parse(JSON.stringify(r.log)), hooks);
    return { cls, rules: r.log.rules, end: r.phase, wave: r.wave, own, abil, bad, same: key(again) === key(r), at: [key(r), key(again)] }; };
  globalThis.T = { play, CLASS_IDS };
})()`;

for (const part of [0, 1, 2]) test(`a night with all of it at once replays to the last enemy, part ${part + 1} of the fighters`, async () => {
  test.setTimeout(170_000); const page = await room(SETUP);
  const out: any[] = await page.evaluate((part) => { const T = (globalThis as any).T; return T.CLASS_IDS.filter((_: string, i: number) => i % 3 === part).map((c: string, i: number) => T.play(c, 300 + part * 50 + i * 17, [[3, 26], [9 + (i % 3) * 5, 24]])); }, part);
  console.log(out.map((o) => `${o.cls} ${o.end} wave ${o.wave} own ${o.own} ability ${o.abil}`).join("\n"));
  for (const o of out) { expect(o.rules).toBe(4); expect(o.bad, o.cls).toBe(""); expect(o.same, `${o.cls}: ${o.at.join("  ")}`).toBe(true); }
  expect(out.filter((o) => o.abil > 0).length).toBeGreaterThan(1); expect(out.filter((o) => o.own > 0).length).toBeGreaterThan(1);
});
