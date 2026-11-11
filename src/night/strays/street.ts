import { lv, sprite, type Pack } from "./api";
import type { Enemy } from "../game/types";

// CASH street skills (owner 29.10.: a fifth element, open to every Stray): a money gun, a gold chain, a piggy bank,
// and their fusion, a bank heist. Gold on ink, coins that spin, cash that flutters. "gcoin" is gfx/fun's spinning coin.

const GOLD = "#ffd23a";

// ---------------------------------------------------------------- sprites
// A green banknote with a gold seal, fluttering (2 frames: flat and curled).
function bill(frame: number) {
  const f = frame & 1;
  return sprite(`street-bill:${f}`, 12, 8, (p) => {
    if (f) { p.poly([[0, 2], [11, 0], [11, 6], [0, 7]], "#5ab85a"); p.line(1, 3, 10, 1, "#8ae88a"); }
    else { p.rect(0, 1, 12, 6, "#5ab85a"); p.hline(0, 1, 12, "#8ae88a"); }
    p.disc(6, 4, 1.6, GOLD); p.set(6, 4, "#2a6a2a"); p.set(2, 3 - f, "#2a6a2a"); p.set(9, 5 - f, "#2a6a2a");
  });
}
// A heavy gold chain medallion with a dollar sign.
function medallion() {
  return sprite("street-medal", 12, 13, (p) => {
    p.line(3, 0, 6, 3, "#c8901a"); p.line(9, 0, 6, 3, "#c8901a");
    p.ball(6, 8, 4.5, 4.5, GOLD, "#fff3b0", "#b8801a");
    p.vline(6, 5, 7, "#7a4a10"); p.hline(5, 6, 3, "#7a4a10"); p.hline(5, 8, 3, "#7a4a10"); p.hline(5, 10, 3, "#7a4a10"); p.set(4, 7, "#7a4a10"); p.set(8, 9, "#7a4a10");
  });
}
// A pink piggy bank with a coin slot, snout and curly tail.
function piggy() {
  return sprite("street-piggy", 16, 13, (p) => {
    p.ball(8, 7, 6.5, 5, "#ff9ab8", "#ffd0e0", "#d85a88");
    p.rect(13, 5, 3, 4, "#ff8aa8"); p.set(14, 6, "#a83a5a"); p.set(14, 8, "#a83a5a");
    p.poly([[9, 1], [12, 0], [11, 3]], "#ff8aa8"); p.set(11, 5, "#16121f");
    p.hline(6, 2, 4, "#5a2a3a");
    p.rect(4, 11, 2, 2, "#d85a88"); p.rect(10, 11, 2, 2, "#d85a88");
    p.line(1, 6, 0, 4, "#d85a88"); p.set(1, 3, "#d85a88");
  });
}
// A one-armed slot machine showing three gold sevens (evolved Piggy Bank).
function slots(frame: number) {
  const f = frame & 1;
  return sprite(`street-slots:${f}`, 20, 24, (p) => {
    p.rect(1, 4, 16, 19, "#c8302a"); p.hline(1, 4, 16, "#ff6a5a"); p.vline(16, 4, 19, "#8a1a1a");
    p.rect(3, 1, 12, 4, GOLD); p.hline(3, 1, 12, "#fff3b0");
    p.rect(3, 8, 12, 7, "#f6f0e0");
    for (let i = 0; i < 3; i++) { p.hline(4 + i * 4, 9, 3, "#d8302a"); p.line(6 + i * 4, 9, 5 + i * 4, 13, "#d8302a"); }
    p.rect(4, 17, 10, 3, "#2a1a10"); p.hline(5, 18, 8, f ? GOLD : "#8a6a20");
    p.vline(18, f ? 8 : 5, 8, "#8a90a4"); p.disc(18, f ? 8 : 4, 1.5, "#e84a3a");
  });
}
// An armoured cash van driving right, two wheel frames, a gold stripe and a dollar on the side.
function van(frame: number) {
  const f = frame & 1;
  return sprite(`street-van:${f}`, 30, 18, (p) => {
    p.rect(1, 2, 21, 12, "#5a6a7a"); p.hline(1, 2, 21, "#8a9aaa");
    p.rect(22, 5, 7, 9, "#5a6a7a"); p.rect(23, 6, 4, 4, "#9ae8ff"); p.hline(22, 5, 7, "#8a9aaa");
    p.hline(1, 9, 28, GOLD); p.disc(11, 6, 2.2, GOLD); p.vline(11, 4, 5, "#7a4a10");
    for (const x of [6, 23]) { p.disc(x, 14, 2.6, "#1a1a22"); p.set(x + (f ? 1 : -1), 14, "#8a90a4"); }
    p.rect(28, 11, 1, 2, "#ffe060"); p.rect(1, 4, 1, 3, "#e84a3a");
  });
}
// A cloth money bag tied at the top, a dollar sign on it.
function moneyBag() {
  return sprite("street-bag", 12, 13, (p) => {
    p.ball(6, 8, 5, 4.5, "#c8a060", "#f0d090", "#8a6a30");
    p.rect(4, 2, 4, 3, "#c8a060"); p.hline(3, 4, 6, "#7a4a20");
    p.vline(6, 6, 6, "#2a6a2a"); p.hline(5, 7, 3, "#2a6a2a"); p.hline(5, 9, 3, "#2a6a2a"); p.hline(5, 11, 3, "#2a6a2a"); p.set(4, 8, "#2a6a2a"); p.set(8, 10, "#2a6a2a");
  });
}

// A shower of gold coins thrown out from a point (cosmetic).
function coins(run: Parameters<Pack["skills"][string]["act"]>[1]["run"], x: number, y: number, n: number) {
  for (let i = 0; i < n && run.particles.length < 820; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 70;
    run.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 50, life: 0.7, max: 0.7, color: GOLD, size: 2, kind: "coin", grav: 220 });
  }
}

export const street = {
  skills: {
    moneygun: { name: "Money Gun", element: "cash", cooldown: 0.9, damage: 7, icon: 290, sound: "street-brrr",
      describe: (n: number) => `Spray ${3 + Math.floor(n / 2)} bills at the nearest crowd. Each one slaps for ${lv(n, 7, 2.2)} damage and flutters on through a second enemy.`,
      evo: { name: "Make It Rain", text: "Cash keeps falling from the sky all around you, every bill a hit." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (c.evo) {
          if (s.cd > 0) return;
          s.cd = 0.12 * st.haste;
          const e = run.randomNear(c.px, c.py, 160 * st.area);
          const tx = e ? e.x + run.rng.range(-10, 10) : run.px + run.rng.range(-120, 120), ty = e ? e.y + run.rng.range(-8, 8) : run.py + run.rng.range(-80, 80);
          k.dropOn(run, "street-bill", tx, ty, c.dmg, "cash", 0.55, (b) => {
            k.blast(run, b.tx!, b.ty!, 12 * st.area, b.damage, "cash", {}, 30);
            if (Math.random() < 0.3) coins(run, b.tx!, b.ty! - 2, 2);
          }, { spin: 0 });
          return;
        }
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 190);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        run.castT = 0.15;
        const n = 3 + Math.floor(s.level / 2) + st.multi, t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.16 + run.rng.range(-0.05, 0.05), sp = 230 + run.rng.range(0, 50);
          k.junk(run, "street-bill", c.px + run.face * 6, c.py, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg, "cash", { r: 5, pierce: 1, life: 0.9, spin: 6,
            tick: (b, dt) => { b.vx *= 1 - dt * 1.4; b.vy *= 1 - dt * 1.4; },
            onHit: (e, b) => { run.dealDamage(e, b.damage, "cash", { knock: 40, kx: Math.sign(b.vx), ky: 0 }); k.impact(run, e.x, e.y - e.r, 5, "blunt", false, GOLD); } });
        }
        k.quip(run, run.px, run.py - 34, "BRRRT", GOLD, 0.15);
      } },
    goldchain: { name: "Gold Chain", element: "cash", cooldown: 2.4, damage: 16, icon: 291, sound: "street-chain", shieldPierce: 0.3,
      describe: (n: number) => `Swing a heavy gold chain all the way round you: ${lv(n, 16, 5)} damage and a hard knock to everything it sweeps.`,
      evo: { name: "Iced Out", text: "Two laps, a longer chain, and the diamonds flying off it stun what they hit." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const R = (46 + s.level * 4) * st.area * (c.evo ? 1.3 : 1);
        if (!run.nearest(c.px, c.py, R + 10)) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const laps = c.evo ? 2 : 1, dur = 0.32 * laps, start = Math.atan2(run.aimY, run.aimX);
        let lastLap = 0;
        // A new swing hits everything again; within it each lap hits each enemy once (review 09.11.: the memo carried
        // over from the last swing, and the final tick counted as a lap of its own and hit the start of the arc twice).
        const m = k.memo(s);
        m.clear();
        k.junk(run, "", run.px, run.py, 0, 0, c.dmg, "cash", { inert: true, ghost: true, life: dur, tick: (h) => {
          const k01 = Math.min(1, h.t / dur), ang = start + k01 * Math.PI * 2 * laps, lap = Math.min(laps - 1, Math.floor(k01 * laps));
          const ox = run.px, oy = run.py - 10, tx = ox + Math.cos(ang) * R, ty = oy + Math.sin(ang) * R * 0.75;
          // The chain: a gold line of links, the medallion at the end.
          run.beams.push({ pts: [{ x: ox, y: oy }, { x: tx, y: ty }], life: 0.04, max: 0.04, color: GOLD, width: 2 });
          h.x = tx; h.y = ty;
          if (Math.random() < 0.5) run.particles.push({ x: tx, y: ty, vx: 0, vy: 0, life: 0.18, max: 0.18, color: "#fff3b0", size: 1, kind: "spark" });
          if (lap !== lastLap) { lastLap = lap; m.clear(); }
          run.eachEnemyNear(ox, oy, R + 20, (e) => {
            if (m.has(e.id)) return;
            const dx = e.x - ox, dy = e.y - e.r - oy, d = Math.hypot(dx, dy);
            if (d > R + e.r) return;
            let diff = Math.atan2(dy, dx) - ang;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) > 0.45) return;
            m.set(e.id, run.time);
            run.dealDamage(e, h.damage, "cash", { knock: 180, kx: dx / (d || 1), ky: dy / (d || 1), shieldPierce: 0.3 });
            k.impact(run, e.x, e.y - e.r, 7, "blunt", false, GOLD);
            if (c.evo) for (let i = 0; i < 2; i++) {
              const a = ang + Math.PI / 2 + (run.rng.next() - 0.5);
              k.shot(run, "shard", e.x, e.y - e.r, Math.cos(a), Math.sin(a), 200, h.damage * 0.4, "cash", { pierce: 1, life: 0.5, r: 3 });
            }
          });
          if (c.evo && run.rng.next() < 0.08) run.eachEnemyNear(tx, ty, 20, (e) => { e.stun = Math.max(e.stun, 0.3); });
        } });
        k.junk(run, "street-medal", run.px, run.py, 1, 0, 0, null, { inert: true, ghost: true, life: dur, spin: 0, tick: (md) => {
          const k01 = Math.min(1, md.t / dur), ang = start + k01 * Math.PI * 2 * laps;
          md.x = run.px + Math.cos(ang) * R; md.y = run.py - 10 + Math.sin(ang) * R * 0.75;
        } });
        k.quip(run, run.px, run.py - 36, c.evo ? "ICED OUT" : "BLING", GOLD, 0.3);
        run.shake = Math.min(1, run.shake + 0.1);
      } },
    piggybank: { name: "Piggy Bank", element: "cash", cooldown: 3.5, damage: 24, icon: 292, sound: "street-oink",
      describe: (n: number) => `Smash a piggy bank on the crowd: ${lv(n, 24, 7)} damage, then ${4 + n} coins ricochet off everything nearby.`,
      evo: { name: "Jackpot", text: "A slot machine crashes down and pays out three fountains of coins." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const fountain = (x: number, y: number, n: number, dmg: number) => {
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + run.rng.range(0, 0.5), sp = 170 + run.rng.range(0, 60);
            k.junk(run, "gcoin", x, y - 4, Math.cos(a) * sp, Math.sin(a) * sp, dmg, "cash", { r: 4, ricochet: 2, life: 0.9, spin: 0,
              onHit: (e, b) => { run.dealDamage(e, b.damage, "cash", { knock: 50, kx: Math.sign(b.vx), ky: Math.sign(b.vy) * 0.5 }); k.impact(run, e.x, e.y - e.r, 5, "blunt", false, GOLD); } });
          }
          coins(run, x, y - 4, 8);
        };
        if (c.evo) {
          const x = t0.x, y = t0.y;
          run.telegraphs.push({ x, y, r: 34 * st.area, t: 0, max: 0.6, color: GOLD });
          k.dropOn(run, "street-slots", x, y, c.dmg * 1.6, "cash", 0.6, (b) => {
            k.blast(run, x, y, 34 * st.area, b.damage, "cash", { stun: 0.4 }, 150);
            k.impact(run, x, y - 6, 22, "blunt", true, GOLD);
            k.quip(run, x, y - 34, "JACKPOT!", GOLD, 1);
            let pay = 0, n = 0;
            k.junk(run, "street-slots", x, y - 8, 1, 0, 0, null, { inert: true, ghost: true, life: 1.6, spin: 0, tick: (_, dt) => {
              pay -= dt;
              if (pay > 0 || n >= 3) return;
              pay = 0.5; n++;
              fountain(x, y, 6 + s.level, c.dmg * 0.45);
              run.sound?.play("coin");
            } });
          }, { spin: 0 });
          return;
        }
        k.toss(run, "street-piggy", t0.x, t0.y, c.dmg, "cash", 0.55, (b) => {
          const x = b.tx!, y = b.ty!;
          k.blast(run, x, y, 26 * st.area, b.damage, "cash", {}, 120);
          k.impact(run, x, y - 4, 14, "blunt", false, "#ff9ab8");
          run.burst(x, y - 4, "#ff9ab8", 10, 110, "shard");
          k.quip(run, x, y - 28, "OINK!", "#ff9ab8", 0.6);
          fountain(x, y, 4 + s.level + st.multi, b.damage * 0.4);
        }, { spin: 8 });
      } },
    bankheist: { name: "Bank Heist", element: "cash", cooldown: 2.2, damage: 22, icon: 293, sound: "street-siren", fuse: ["moneygun", "piggybank"],
      describe: () => "An armoured cash van tears through the crowd, flinging money bags that burst into coins and bills.",
      evo: { name: "Bank Heist", text: "A cash van rams through the crowd every few seconds, money bags flying out of the back." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        // The van comes in from off screen on the left or right and drives straight through the crowd.
        const dir = run.rng.chance(0.5) ? 1 : -1, y = t0.y, x0 = t0.x - dir * 260, sp = 420 * dir;
        const m = new Set<number>();
        let bag = 0;
        k.junk(run, "street-van", x0, y, sp, 0, c.dmg, "cash", { inert: true, ghost: true, life: 1.3, spin: 0, scale: 1.2, tick: (v, dt) => {
          run.eachEnemyNear(v.x, v.y, 30, (e: Enemy) => {
            if (m.has(e.id) || Math.abs(e.x - v.x) > 18 + e.r || Math.abs(e.y - v.y) > 12 + e.r) return;
            m.add(e.id);
            run.dealDamage(e, v.damage, "cash", { knock: 260, kx: dir, ky: e.y < v.y ? -0.6 : 0.6, stun: 0.4, shieldPierce: 0.5 });
            k.impact(run, e.x, e.y - e.r, 8, "blunt", false, GOLD);
          });
          if (Math.random() < dt * 30 && run.particles.length < 800) run.particles.push({ x: v.x - dir * 14, y: v.y + 4, vx: -dir * 40, vy: -10, life: 0.4, max: 0.4, color: "#8a8a9a", size: 2, kind: "puff" });
          bag -= dt;
          if (bag > 0) return;
          bag = 0.22;
          const tx = v.x + run.rng.range(-30, 30), ty = v.y + run.rng.range(-40, 40);
          k.junk(run, "street-bag", v.x, v.y - 8, 0, 0, v.damage * 0.8, "cash", { sx: v.x, sy: v.y - 8, tx, ty, flight: 0.4, life: 1.4, spin: 7,
            land: (b) => { k.blast(run, b.tx!, b.ty!, 22 * st.area, b.damage, "cash", {}, 90); k.impact(run, b.tx!, b.ty! - 4, 12, "blunt", false, GOLD); coins(run, b.tx!, b.ty! - 4, 6); } });
        } });
        k.quip(run, t0.x, t0.y - 40, "HEIST!", GOLD, 0.7);
      } },
  },
  art: { "street-bill": bill, "street-medal": () => medallion(), "street-piggy": () => piggy(), "street-slots": slots, "street-van": van, "street-bag": () => moneyBag() },
  icons: {
    290: () => [bill(0), 6, 8],
    291: () => [medallion(), 6, 5],
    292: () => [piggy(), 4, 6],
    293: () => [van(0), -3, 3],
  },
  sounds: {
    "street-brrr": (a, r) => { for (let i = 0; i < 6; i++) a.hiss(0.02, 0.05, 4500, i * 0.025); a.tone(1800 * r, 1600, 0.12, 0.01, "square"); },
    "street-chain": (a, r) => { [0, 0.05, 0.1].forEach((d, i) => a.tone((1400 + i * 300) * r, 1200, 0.05, 0.02, "triangle", d)); a.hiss(0.2, 0.04, 2600); },
    "street-oink": (a, r) => { a.tone(380 * r, 300, 0.09, 0.05, "sawtooth"); a.tone(420 * r, 320, 0.1, 0.04, "sawtooth", 0.12); },
    "street-siren": (a, r) => { for (let i = 0; i < 4; i++) a.tone((i % 2 ? 700 : 950) * r, (i % 2 ? 950 : 700) * r, 0.14, 0.02, "square", i * 0.14); },
  },
} satisfies Pack;
