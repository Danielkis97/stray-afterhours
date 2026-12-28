import { lv, sprite, type Pack } from "./api";
import type { Enemy, OwnedSkill } from "../game/types";
import { ahead } from "../game/aim";

// Smoker, part 2 (owner 29.10.: 16 own skills per Stray): a small-time devil with bad habits and a side hustle.
// Matches, a lava lamp, rotten eggs and second-hand smoke; a halo he stole, a soul tax, a neon sign for the
// bar he runs, and the day hell finally froze over.

// Matches stuck in each enemy (Burn Notice): enemy id -> [count, time of the last one].
const stuck = new WeakMap<OwnedSkill, Map<number, [number, number]>>();
const matchesIn = (s: OwnedSkill) => stuck.get(s) ?? stuck.set(s, new Map()).get(s)!;

// ---------------------------------------------------------------- sprites
// A lit match flying head first (to the right); the flame flickers (2 frames).
function match(frame: number) {
  const f = frame & 1;
  return sprite(`devil:match:${f}`, 15, 7, (p) => {
    p.hline(1, 3, 8, "#f0d8a0"); p.hline(2, 4, 7, "#c8a870");
    p.ball(10, 3.5, 1.8, 1.6, "#d8302a", "#ff7a5a", "#8a1a1a");
    if (f) { p.rect(12, 2, 2, 3, "#ffd25c"); p.set(13, 3, "#ffffff"); p.set(14, 3, "#ff8a2a"); p.set(12, 1, "#ff8a2a"); }
    else { p.rect(12, 3, 2, 2, "#ffd25c"); p.set(12, 3, "#ffffff"); p.set(14, 2, "#ff8a2a"); p.set(13, 5, "#ff8a2a"); }
  });
}
// Icon: a red matchbook with a little horned face on the cover, match heads peeking out, the striker strip.
function matchbook() {
  return sprite("devil:matchbook", 16, 18, (p) => {
    for (let i = 0; i < 5; i++) { p.vline(3 + i * 2, 2, 5, "#f0d8a0"); p.rect(3 + i * 2, 1, 2, 2, i % 2 ? "#c8302a" : "#e8402a"); }
    p.rect(1, 6, 14, 11, "#c8302a"); p.hline(1, 6, 14, "#ff6a4a"); p.vline(14, 6, 11, "#8a1a1a");
    p.rect(1, 14, 14, 3, "#5a3a2a"); for (let x = 2; x < 14; x += 2) p.set(x, 15, "#8a6a4a");
    p.disc(8, 10, 2.5, "#16121f"); p.set(5, 7, "#16121f"); p.set(11, 7, "#16121f"); p.set(5, 8, "#16121f"); p.set(11, 8, "#16121f");
    p.set(7, 10, "#ffd25c"); p.set(9, 10, "#ffd25c");
  });
}
// A groovy lava lamp: chrome base and cap, purple goo with orange wax blobs that drift up and down (4 frames).
function lamp(frame: number) {
  const f = frame & 3;
  return sprite(`devil:lamp:${f}`, 12, 24, (p) => {
    p.poly([[2, 23], [10, 23], [8, 16], [4, 16]], "#a8aebc"); p.vline(3, 18, 5, "#e8ecf4"); p.hline(2, 22, 9, "#6a7080");
    p.poly([[4, 16], [8, 16], [9, 9], [8, 4], [4, 4], [3, 9]], "#5a1a9a");
    p.vline(4, 6, 9, "#8a3ad8");
    const blobs = [[6, 14 - f * 2, 1.6], [5, 6 + f, 1.3], [7, 10 + ((f * 3) % 5) - 2, 1.1]];
    for (const [x, y, r] of blobs) { p.disc(x, Math.max(5, Math.min(15, y)), r, "#ff8a2a"); p.set(x - 1, Math.max(5, Math.min(15, y)) - 1, "#ffd25c"); }
    p.poly([[4, 4], [8, 4], [7, 1], [5, 1]], "#a8aebc"); p.set(5, 2, "#e8ecf4");
  });
}
// A blob of hot wax, wobbling as it drifts (2 frames).
function blob(frame: number) {
  const f = frame & 1;
  return sprite(`devil:blob:${f}`, 10, 10, (p) => {
    if (f) p.ball(5, 5.5, 3.8, 3.2, "#ff6a2a", "#ffd25c", "#c82a1a");
    else p.ball(5, 5, 3.2, 3.8, "#ff6a2a", "#ffd25c", "#c82a1a");
    p.set(4, 3, "#ffffff");
  });
}
// The stolen halo: a gold ring seen at an angle, a glint running round it (3 frames).
function halo(frame: number) {
  const f = frame % 3;
  return sprite(`devil:halo:${f}`, 18, 10, (p) => {
    for (let a = 0; a < 64; a++) {
      const t = (a / 64) * Math.PI * 2, x = 9 + Math.cos(t) * 7, y = 5 + Math.sin(t) * 3;
      p.set(x, y, Math.sin(t) > 0.2 ? "#c8902a" : "#ffd25c");
    }
    for (let a = 0; a < 48; a++) { const t = (a / 48) * Math.PI * 2; p.set(9 + Math.cos(t) * 6, 5 + Math.sin(t) * 2, "#ffe88a"); }
    const g = (f / 3) * Math.PI * 2 - 1;
    p.set(9 + Math.cos(g) * 7, 5 + Math.sin(g) * 3, "#ffffff"); p.set(9 + Math.cos(g + 0.2) * 7, 5 + Math.sin(g + 0.2) * 3, "#ffffff");
  });
}
// Icon: the halo with a little price tag still hanging off it.
function haloIcon() {
  return sprite("devil:haloicon", 22, 18, (p) => {
    for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2, x = 10 + Math.cos(t) * 8.5, y = 7 + Math.sin(t) * 4; p.set(x, y, Math.sin(t) > 0.2 ? "#c8902a" : "#ffd25c"); p.set(x, y + 1, Math.sin(t) > 0.2 ? "#a8701a" : "#ffe88a"); }
    p.set(4, 4, "#ffffff"); p.set(5, 4, "#ffffff");
    p.line(16, 10, 18, 13, "#e8e8f0");
    p.poly([[16, 13], [21, 13], [21, 17], [16, 17]], "#f6e8c0"); p.set(17, 14, "#c8302a"); p.hline(17, 15, 3, "#8a7a5a");
  });
}
// A gold soul coin with a horned stamp; spins edge-on on odd frames.
function coin(frame: number) {
  const f = frame & 1;
  return sprite(`devil:coin:${f}`, 11, 11, (p) => {
    if (f) { p.rect(4, 1, 3, 9, "#c8902a"); p.vline(5, 1, 9, "#ffd25c"); return; }
    p.ball(5.5, 5.5, 4.5, 4.5, "#ffc83a", "#fff0a0", "#c8902a");
    p.disc(5.5, 6, 1.6, "#c8302a"); p.set(4, 3, "#c8302a"); p.set(7, 3, "#c8302a"); p.set(3, 2, "#c8302a"); p.set(8, 2, "#c8302a");
  });
}
// Icon: a tax bill with a torn bottom edge and a red horned seal, a coin on top.
function billIcon() {
  return sprite("devil:billicon", 18, 20, (p) => {
    p.rect(2, 1, 12, 16, "#f6e8c0"); p.vline(13, 1, 16, "#d8c090");
    for (let x = 2; x < 14; x += 2) p.set(x, 17, "#f6e8c0");
    for (let y = 3; y <= 9; y += 2) p.hline(4, y, y === 3 ? 8 : 6, "#8a7a5a");
    p.disc(10, 12, 2.6, "#c8302a"); p.set(8, 9, "#c8302a"); p.set(12, 9, "#c8302a"); p.set(10, 12, "#ff8a6a");
    p.ball(13, 16, 3.5, 3.5, "#ffc83a", "#fff0a0", "#c8902a"); p.set(13, 16, "#c8302a");
  });
}
// A red pitchfork frozen into a block of ice: the day hell froze over.
function iceFork() {
  return sprite("devil:icefork", 16, 22, (p) => {
    p.vline(8, 9, 12, "#8a1a1a"); p.vline(7, 9, 12, "#c8302a");
    p.rect(2, 8, 12, 13, "#9ae8ff"); p.hline(2, 8, 12, "#e8faff"); p.vline(13, 9, 12, "#5ab8e8");
    p.vline(7, 9, 11, "#c86a8a"); p.vline(8, 9, 11, "#a85a7a");
    p.hline(4, 6, 9, "#c8302a"); p.vline(4, 2, 4, "#c8302a"); p.vline(8, 1, 5, "#c8302a"); p.vline(12, 2, 4, "#c8302a");
    p.set(4, 1, "#ff6a4a"); p.set(8, 0, "#ff6a4a"); p.set(12, 1, "#ff6a4a");
    p.line(4, 12, 6, 16, "#e8faff"); p.set(11, 18, "#ffffff"); p.set(3, 10, "#ffffff");
  });
}
// A snowball (grows as it flies, by scale).
function snowball() {
  return sprite("devil:snowball", 9, 9, (p) => { p.ball(4.5, 4.5, 3.5, 3.5, "#f6faff", "#ffffff", "#9ac8e8"); p.set(3, 3, "#ffffff"); });
}
// A buzzing neon sign: pink tube frame with horns, "OPEN" in cyan; the E drops out now and then (2 frames).
function neon(frame: number) {
  const off = frame % 7 === 3;
  return sprite(`devil:neon:${off ? 1 : 0}`, 24, 20, (p) => {
    p.vline(6, 13, 6, "#3a3a46"); p.vline(17, 13, 6, "#3a3a46");
    p.rect(1, 3, 22, 11, "#1a1428");
    const tube = "#ff5ad8";
    p.hline(1, 3, 22, tube); p.hline(1, 13, 22, tube); p.vline(1, 3, 11, tube); p.vline(22, 3, 11, tube);
    p.poly([[2, 3], [4, 3], [2, 0]], "#ff3a4a"); p.poly([[20, 3], [22, 3], [22, 0]], "#ff3a4a");
    const L = "#5af0ff", D = "#2a3a5a";
    // O
    p.hline(3, 6, 3, L); p.hline(3, 10, 3, L); p.vline(3, 6, 5, L); p.vline(5, 6, 5, L);
    // P
    p.vline(7, 6, 5, L); p.hline(7, 6, 3, L); p.hline(7, 8, 3, L); p.set(9, 7, L);
    // E
    const e = off ? D : L;
    p.vline(11, 6, 5, e); p.hline(11, 6, 3, e); p.hline(11, 8, 2, e); p.hline(11, 10, 3, e);
    // N
    p.vline(16, 6, 5, L); p.vline(19, 6, 5, L); p.set(17, 7, L); p.set(17, 8, L); p.set(18, 9, L);
    p.set(3, 4, "#ffffff"); p.set(10, 13, "#ffc8f0");
  });
}
// Icon: a smouldering cigarette, ash on the tip, a curl of smoke.
function cigIcon() {
  return sprite("devil:cig", 20, 16, (p) => {
    p.line(2, 14, 13, 6, "#f6f6fa", 3); p.line(2, 14, 5, 12, "#e8902a", 3); p.set(3, 13, "#ffc070");
    p.line(13, 6, 15, 5, "#8a8a96", 3); p.set(16, 4, "#ff5a2a"); p.set(15, 5, "#ffd25c"); p.set(16, 5, "#ff8a2a");
    p.set(17, 2, "#c8c8d4"); p.set(16, 1, "#c8c8d4"); p.set(17, 0, "#a8a8b8"); p.set(18, 3, "#a8a8b8");
  });
}
// A flicked cigarette butt with a glowing end.
function butt() {
  return sprite("devil:butt", 10, 5, (p) => { p.hline(1, 2, 3, "#e8902a"); p.hline(4, 2, 3, "#f6f6fa"); p.set(7, 2, "#ff5a2a"); p.set(8, 2, "#ffd25c"); p.hline(1, 3, 6, "#a8a8b8"); });
}
// A rotten egg: off-white with a crack and a greenish tinge.
function egg() {
  return sprite("devil:egg", 11, 13, (p) => {
    p.ball(5.5, 7, 4, 5, "#e8e0c0", "#fffbe8", "#a8b070");
    p.line(3, 6, 5, 8, "#5a5a3a"); p.line(5, 8, 7, 6, "#5a5a3a"); p.set(7, 9, "#8cf05a"); p.set(4, 10, "#8cf05a");
    p.set(4, 4, "#ffffff");
  });
}
// A tiny imp hatched from a devilled egg: red, horned, bat wings flapping, a little fork (2 frames).
function imp(frame: number) {
  const f = frame & 1;
  return sprite(`devil:imp:${f}`, 15, 14, (p) => {
    if (f) { p.poly([[4, 6], [0, 2], [1, 7]], "#5a1a2a"); p.poly([[10, 6], [14, 2], [13, 7]], "#5a1a2a"); }
    else { p.poly([[4, 7], [0, 9], [2, 5]], "#5a1a2a"); p.poly([[10, 7], [14, 9], [12, 5]], "#5a1a2a"); }
    p.ball(7, 8, 3.5, 3.6, "#d8302a", "#ff6a4a", "#8a1a1a");
    p.set(5, 4, "#f6e8c0"); p.set(9, 4, "#f6e8c0"); p.set(5, 3, "#f6e8c0"); p.set(9, 3, "#f6e8c0");
    p.set(6, 7, "#ffe25c"); p.set(8, 7, "#ffe25c"); p.hline(6, 9, 3, "#5a1a1a");
    p.vline(12, 6, 7, "#c8c8d4"); p.set(11, 5, "#c8c8d4"); p.set(13, 5, "#c8c8d4"); p.set(12, 5, "#c8c8d4");
  });
}

// ---------------------------------------------------------------- the pack
export const devil = {
  cls: "devil",
  skills: {
    matchbook: { name: "Matchbook", element: "fire", cooldown: 2.8, damage: 14, icon: 320, sound: "devil-strike",
      describe: (n: number) => `Strike a whole matchbook at once and flick ${3 + Math.floor(n / 2)} lit matches in a fan for ${lv(n, 14, 4.5)} damage each. Every one sets its target alight.`,
      evo: { name: "Burn Notice", text: "Matches stay stuck in what they hit; three in one enemy and it goes up in a burst of flame." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 200);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 3 + Math.floor(s.level / 2) + st.multi, t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        const book = matchesIn(s);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.16, ux = Math.cos(a), uy = Math.sin(a), sp = 250 + (i % 2) * 40;
          k.junk(run, "devil-match", c.px + ux * 8, c.py + uy * 4, ux * sp, uy * sp, c.dmg, "fire", { r: 4, life: 0.65, onHit: (e, m) => {
            run.dealDamage(e, m.damage, "fire", { burn: m.damage * 0.35, knock: 30, kx: ux, ky: uy });
            k.impact(run, e.x, e.y - e.r, 5, "fire");
            if (!c.evo) return;
            const rec = book.get(e.id), cnt = rec && run.time - rec[1] < 4 ? rec[0] + 1 : 1;
            if (cnt < 3) { book.set(e.id, [cnt, run.time]); k.quip(run, e.x, e.y - e.r * 2 - 6, `${cnt}/3`, "#ffb060", 0.5); return; }
            book.delete(e.id);
            run.later(0.15, () => {
              k.blast(run, e.x, e.y, 34 * st.area, c.dmg * 2.4, "fire", {}, 140);
              k.impact(run, e.x, e.y - e.r, 18, "fire", true);
              k.quip(run, e.x, e.y - e.r * 2 - 10, "WHOOMPH", "#ffd25c", 0.7);
            });
          } });
        }
        if (book.size > 60) book.clear();
        run.particles.push({ x: c.px + t.x * 8, y: c.py + t.y * 4, vx: 0, vy: 0, life: 0.12, max: 0.12, color: "#ffd25c", size: 10, kind: "flash" });
        k.quip(run, run.px, run.py - 36, "*fwip*", "#ffb060", 0.2);
      } },
    lavalounge: { name: "Lava Lounge", element: "fire", cooldown: 7, damage: 16, icon: 321, sound: "devil-blorp",
      describe: (n: number) => `Set down a groovy lava lamp. For ${(4 + n * 0.4).toFixed(1)}s hot wax blobs bubble out of it and drift after enemies, ${lv(n, 16, 5.1)} damage and a burn each.`,
      evo: { name: "Meltdown", text: "When the lamp is done it tips over and spills a river of real lava toward the crowd." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 200)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const life = (4 + s.level * 0.4) * st.duration, lx = run.px - run.face * 18, ly = run.py + 4;
        let puff = 0.3;
        k.quip(run, lx, ly - 34, "groovy", "#ff8ae8", 0.6);
        k.junk(run, "devil-lamp", lx, ly - 10, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0, tick: (L, dt) => {
          puff -= dt;
          if (puff <= 0) {
            puff = Math.max(0.35, 0.7 - s.level * 0.05);
            let tgt = run.randomNear(lx, ly, 220);
            k.junk(run, "devil-blob", lx, ly - 22, run.rng.range(-20, 20), -50, c.dmg, "fire", { r: 5, life: 3, ghost: true, spin: 0, tick: (q, dt2) => {
              if (q.t < 0.35) { q.vy *= 1 - dt2 * 2; return; }
              if (!tgt || tgt.dead) tgt = run.nearest(q.x, q.y, 220, undefined, false);
              if (!tgt) return;
              const dx = tgt.x - q.x, dy = tgt.y - tgt.r - q.y, d = Math.hypot(dx, dy) || 1;
              q.vx += ((dx / d) * 95 - q.vx) * Math.min(1, dt2 * 3); q.vy += ((dy / d) * 95 - q.vy) * Math.min(1, dt2 * 3);
            }, onHit: (e, q) => {
              run.dealDamage(e, q.damage, "fire", { burn: q.damage * 0.4, slow: 0.3, slowT: 0.8 });
              k.impact(run, e.x, e.y - e.r, 7, "fire");
            } });
          }
          if (!c.evo || L.life > dt) return;
          L.life = 0;
          // Meltdown: the lamp tips over and the goo runs toward the crowd.
          const t1 = k.crowd(run, lx, ly, 200), ang = t1 ? Math.atan2(t1.y - ly, t1.x - lx) : run.face > 0 ? 0 : Math.PI;
          for (let j = 0; j < 6; j++) run.later(j * 0.08, () => {
            const zx = lx + Math.cos(ang) * (12 + j * 16) * st.area, zy = ly + Math.sin(ang) * (12 + j * 16) * st.area * 0.8;
            run.zones.push({ kind: "lava", x: zx, y: zy, r: 15 * st.area, dps: c.dmg * 0.6, el: "fire", t: 0, life: 3 * st.duration, tick: 0, hostile: false, lv: s.level, src: "lavalounge" });
            k.impact(run, zx, zy, 8, "fire");
          });
          k.quip(run, lx, ly - 34, "FAR OUT!", "#ff8a2a", 0.9);
        } });
      } },
    stolenhalo: { name: "Stolen Halo", element: null, cooldown: 3.5, damage: 18, icon: 322, sound: "devil-ting", shieldPierce: 0.4,
      describe: (n: number) => `Throw the halo you lifted off an angel. It cuts out through the crowd and comes back to you, ${lv(n, 18, 5.8)} damage each way and a holy daze.`,
      evo: { name: "Fallen Angel", text: "The halos stop coming back: two of them circle you instead and cut through everything around you." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 210);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const hit = (e: Enemy, dmg: number, kx: number, ky: number) => {
          run.dealDamage(e, dmg, null, { stun: 0.25, knock: 90, kx, ky, shieldPierce: 0.4 });
          k.impact(run, e.x, e.y - e.r, 6, "blade", false, "#ffe88a");
        };
        if (c.evo) {
          const life = 4 * st.duration, rad = (38 + s.level * 2) * st.area;
          for (let h = 0; h < 2; h++) k.junk(run, "devil-halo", run.px, run.py - 12, 0, 0, c.dmg, null, { r: 8, pierce: 9999, ghost: true, spin: 0, life, tick: (q, dt) => {
            const a = q.t * 5 + h * Math.PI;
            q.x = run.px + Math.cos(a) * rad; q.y = run.py - 12 + Math.sin(a) * rad * 0.7; q.vx = 0; q.vy = 0;
            if (Math.floor(q.t * 2) !== Math.floor((q.t - dt) * 2)) q.hit.clear();
          }, onHit: (e, q) => { const dx = e.x - run.px, dy = e.y - run.py, d = Math.hypot(dx, dy) || 1; hit(e, q.damage * 0.7, dx / d, dy / d); } });
          k.quip(run, run.px, run.py - 38, "FALLEN, NOT SORRY", "#ffe88a", 0.4);
          return;
        }
        const t = k.toward(run, t0), out = 0.42 + s.level * 0.02;
        let back = false;
        k.junk(run, "devil-halo", c.px, c.py, t.x * 280, t.y * 280, c.dmg, null, { r: 8, pierce: 9999, ghost: true, spin: 0, life: 2.4, tick: (q, dt) => {
          if (!back && q.t > out) { back = true; q.hit.clear(); }
          if (!back) { q.vx *= 1 - dt * 1.4; q.vy *= 1 - dt * 1.4; return; }
          const dx = run.px - q.x, dy = run.py - 14 - q.y, d = Math.hypot(dx, dy) || 1;
          q.vx = (dx / d) * 300; q.vy = (dy / d) * 300;
          if (d < 10) q.life = 0;
        }, onHit: (e, q) => { const l = Math.hypot(q.vx, q.vy) || 1; hit(e, q.damage, q.vx / l, q.vy / l); } });
        k.quip(run, run.px, run.py - 36, "finders keepers", "#ffe88a", 0.25);
      } },
    soultax: { name: "Soul Tax", element: null, cooldown: 6, damage: 12, icon: 323, sound: "devil-cash", shieldPierce: 0.5,
      describe: (n: number) => `Collect taxes from the ${4 + n} enemies closest to you: each pays ${lv(n, 12, 3.8)} damage plus ${6 + n}% of the health it has left. Bosses pay a quarter of the rate.`,
      evo: { name: "Late Fees", text: "Whoever survives the tax gets a late fee two seconds later: the same bill again, doubled." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 160, undefined, false)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const got: Enemy[] = [];
        run.eachEnemyNear(run.px, run.py, 190, (e) => { if (!e.dead && !e.def.structure && Math.hypot(e.x - run.px, e.y - run.py) < 170 + e.r) got.push(e); });
        got.sort((a, b) => Math.hypot(a.x - run.px, a.y - run.py) - Math.hypot(b.x - run.px, b.y - run.py) || a.id - b.id);
        const bill = (e: Enemy, mult: number) => {
          const rate = (0.06 + s.level * 0.01) * (e.def.boss ? 0.25 : 1);
          run.dealDamage(e, (c.dmg + Math.min(e.hp * rate, c.dmg * 6)) * mult, null, { shieldPierce: 0.5, stun: 0.15 });
          k.impact(run, e.x, e.y - e.r, 6, "shadow");
          // The coin flies up out of them and over to the devil's pocket.
          k.junk(run, "devil-coin", e.x, e.y - e.r * 2, (Math.random() - 0.5) * 40, -70, 0, null, { inert: true, ghost: true, spin: 0, life: 1.4, tick: (q, dt) => {
            if (q.t < 0.25) { q.vy += 260 * dt; return; }
            const dx = run.px - q.x, dy = run.py - 16 - q.y, d = Math.hypot(dx, dy) || 1;
            q.vx = (dx / d) * 280; q.vy = (dy / d) * 280;
            if (d < 8) q.life = 0;
          } });
        };
        let fee = 0;
        got.slice(0, 4 + s.level + st.multi).forEach((e) => {
          bill(e, 1);
          if (c.evo) run.later(2, () => {
            if (e.dead) return;
            bill(e, 2);
            if (fee++ === 0) k.quip(run, e.x, e.y - e.r * 2 - 6, "LATE FEE", "#ff5a5a", 0.8);
          });
        });
        k.quip(run, run.px, run.py - 38, "PAY UP", "#ffd25c", 0.8);
      } },
    hellfreezes: { name: "Hell Freezes Over", element: "frost", cooldown: 7, damage: 10, icon: 324, sound: "devil-freeze",
      describe: (n: number) => `It finally happened: the ground around you freezes over for ${(3 + n * 0.3).toFixed(1)}s. A cold snap hits for double, then enemies on the ice slow down and take ${lv(n, 10, 3.2)} frost damage per tick.`,
      evo: { name: "Snowball's Chance", text: "The frozen ground keeps hurling snowballs at enemies around it, growing as they fly and freezing what they hit." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 110)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const x = run.px, y = run.py, R = (52 + s.level * 4) * st.area, life = (3 + s.level * 0.3) * st.duration;
        run.zones.push({ kind: "frost", x, y, r: R, dps: c.dmg, el: "frost", t: 0, life, tick: 0, hostile: false, lv: s.level, src: "hellfreezes" });
        run.ring(x, y - 4, R, 260, c.dmg * 2, "frost", "#bfe8ff", { knock: 60, width: 5, slow: 0.5 });
        k.impact(run, x, y - 4, R * 0.5, "ice", true);
        k.quip(run, x, y - 40, "IT FROZE OVER?!", "#bfe8ff", 0.9);
        let throwT = 0.3;
        k.junk(run, "devil-icefork", x, y - 8, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0, tick: (_, dt) => {
          if (!c.evo) return;
          throwT -= dt;
          if (throwT > 0) return;
          throwT = 0.45;
          const e = run.randomNear(x, y, 220);
          if (!e) return;
          const dx = e.x - x, dy = e.y - e.r - (y - 16), d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
          k.junk(run, "devil-snowball", x, y - 16, ux * 220, uy * 220, c.dmg * 1.6, "frost", { r: 5, life: 1.2, ghost: true, scale: 1, tick: (b, dt2) => {
            b.scale = Math.min(2.2, (b.scale ?? 1) + dt2 * 1.6); b.r = 3 + (b.scale ?? 1) * 2;
          }, onHit: (o, b) => {
            run.dealDamage(o, b.damage, "frost", { freeze: 0.7, knock: 80, kx: ux, ky: uy });
            k.impact(run, o.x, o.y - o.r, 8, "ice");
          } });
        } });
      } },
    neonsign: { name: "Neon Sign", element: "volt", cooldown: 8, damage: 9, icon: 325, sound: "devil-buzz",
      describe: (n: number) => `Put up a buzzing neon OPEN sign for ${(5 + n * 0.4).toFixed(1)}s. Every flicker it zaps the ${1 + Math.floor(n / 2)} nearest enem${n >= 2 ? "ies" : "y"} for ${lv(n, 9, 2.9)} damage. Open all night.`,
      evo: { name: "Short Circuit", text: "When it burns out the sign blows: lightning jumps from enemy to enemy across the whole crowd and stuns them." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 200)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const x = run.px + run.face * 24, y = run.py + 2, R = (64 + s.level * 4) * st.area, life = (5 + s.level * 0.4) * st.duration;
        k.dropOn(run, "devil-neon", x, y - 10, 0, "volt", 0.35, () => {
          k.impact(run, x, y - 6, 12, "volt", false, "#ff5ad8");
          let zap = 0.2;
          k.junk(run, "devil-neon", x, y - 10, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0, tick: (q, dt) => {
            zap -= dt;
            if (zap <= 0) {
              zap = 0.45;
              const skip = new Set<number>();
              for (let z = 0; z < 1 + Math.floor(s.level / 2) + st.multi; z++) {
                const e = run.nearest(x, y - 12, R, skip, false);
                if (!e) break;
                skip.add(e.id);
                run.dealDamage(e, c.dmg, "volt", { stun: 0.08, slow: 0.3, slowT: 0.5 });
                run.beams.push({ pts: [{ x, y: y - 16 }, { x: e.x, y: e.y - e.r }], life: 0.12, max: 0.12, color: z % 2 ? "#5af0ff" : "#ff5ad8", width: 1, jag: 3 });
                k.impact(run, e.x, e.y - e.r, 5, "volt", false, "#ff8ae8");
              }
            }
            if (!c.evo || q.life > dt) return;
            q.life = 0;
            // Short Circuit: one long chain across the crowd.
            const used = new Set<number>(), pts = [{ x, y: y - 16 }];
            let e = run.nearest(x, y, 260, used, false);
            for (let h = 0; h < 10 && e; h++) {
              used.add(e.id);
              pts.push({ x: e.x, y: e.y - e.r });
              run.dealDamage(e, c.dmg * 3, "volt", { stun: 0.6 });
              k.impact(run, e.x, e.y - e.r, 8, "volt");
              e = run.nearest(e.x, e.y, 120, used, false);
            }
            if (pts.length > 1) run.beams.push({ pts, life: 0.3, max: 0.3, color: "#ff5ad8", width: 2, jag: 5 });
            k.impact(run, x, y - 8, 20, "volt", true, "#ff5ad8");
            k.quip(run, x, y - 34, "CLOSED", "#ff5ad8", 1);
          } });
        }, { spin: 0 });
      } },
    secondhand: { name: "Second-Hand Smoke", element: "toxic", cooldown: 4, damage: 6, icon: 326, sound: "devil-exhale",
      describe: (n: number) => `Walk around and leave a trail of stale smoke: whoever follows you through it chokes for ${lv(n, 6, 1.9)} poison damage per tick. Every few seconds you take a deep drag and blow out a big cloud.`,
      evo: { name: "Up In Smoke", text: "After the big drag you flick the butt into your trail, and the smoke goes up cloud after cloud in a chain of flame bursts." },
      act: (k, c) => {
        const { run, s, st } = c;
        // The trail: a puff behind you every few steps.
        if (run.moving) {
          s.data[0] = (s.data[0] ?? 0) - c.dt;
          if (s.data[0] <= 0) {
            s.data[0] = 0.22;
            let mine = 0;
            for (const z of run.zones) if (z.src === "secondhand") mine++;
            if (mine < 16 + s.level) run.zones.push({ kind: "cloud", x: run.px, y: run.py + 2, r: (11 + s.level) * st.area, dps: c.dmg, el: "toxic", t: 0, life: (2.5 + s.level * 0.2) * st.duration, tick: 0, hostile: false, src: "secondhand" });
            if (run.particles.length < 820) run.particles.push({ x: run.px - run.face * 6, y: run.py - 10, vx: -run.face * 12, vy: -14, life: 0.8, max: 0.8, color: "#a8a8b8", size: 2, kind: "puff" });
          }
        }
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 160)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = (30 + s.level * 2) * st.area;
        const at = ahead(run, run.rules >= 4 ? 28 : 16, 160);
        run.zones.push({ kind: "cloud", x: run.px + at.x, y: run.py + at.y, r: R, dps: c.dmg, el: "toxic", t: 0, life: 3 * st.duration, tick: 0, hostile: false, src: "secondhand" });
        for (let j = 0; j < 8 && run.particles.length < 840; j++) run.particles.push({ x: run.px + run.face * 8, y: run.py - 16, vx: run.face * (40 + Math.random() * 60), vy: (Math.random() - 0.5) * 30, life: 0.9, max: 0.9, color: j % 2 ? "#c8c8d4" : "#8a8a96", size: 3, kind: "puff" });
        k.quip(run, run.px, run.py - 38, "ahhhh", "#c8c8d4", 0.5);
        if (!c.evo) return;
        // Up In Smoke: flick the butt, then the trail lights up from the nearest cloud outward.
        const trail = run.zones.filter((z) => z.src === "secondhand" && z.t < z.life).sort((a, b) => Math.hypot(a.x - run.px, a.y - run.py) - Math.hypot(b.x - run.px, b.y - run.py));
        if (!trail.length) return;
        k.toss(run, "devil-butt", trail[0].x, trail[0].y, 0, null, 0.3, () => {
          trail.forEach((z, i) => run.later(i * 0.06, () => {
            if (z.t >= z.life) return;
            k.blast(run, z.x, z.y, z.r * 1.4, c.dmg * 2, "fire", {}, 90);
            k.impact(run, z.x, z.y - 4, z.r * 0.6, "fire");
            z.t = z.life;
          }));
          k.quip(run, trail[0].x, trail[0].y - 30, "WHOOSH", "#ff8a2a", 0.8);
        }, { spin: 12 });
      } },
    rotteneggs: { name: "Rotten Eggs", element: "toxic", cooldown: 4, damage: 16, icon: 327, sound: "devil-splat",
      describe: (n: number) => `Lob ${1 + Math.floor(n / 3)} rotten egg${n >= 3 ? "s" : ""} into the crowd: ${lv(n, 16, 5.1)} damage on the splat and a cloud of sulphur stink that poisons and makes enemies gag.`,
      evo: { name: "Devilled Eggs", text: "Every egg hatches a little imp with a fork that chases enemies, pokes them, and pops in flames when it's done." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 1 + Math.floor(s.level / 3) + st.multi;
        for (let i = 0; i < n; i++) {
          const e = i === 0 ? t0 : run.randomNear(c.px, c.py, 210) ?? t0, tx = e.x + (i ? run.rng.range(-12, 12) : 0), ty = e.y;
          k.toss(run, "devil-egg", tx, ty, c.dmg, "toxic", 0.5 + i * 0.06, (b) => {
            k.blast(run, tx, ty, 24 * st.area, b.damage, "toxic", { stun: 0.5 }, 60);
            run.zones.push({ kind: "cloud", x: tx, y: ty, r: (22 + s.level * 2) * st.area, dps: c.dmg * 0.3, el: "toxic", t: 0, life: 3 * st.duration, tick: 0, hostile: false, src: "rotteneggs" });
            k.impact(run, tx, ty - 3, 12, "toxic");
            run.burst(tx, ty - 4, "#ffd25c", 6, 70, "shard");
            k.quip(run, tx, ty - 28, "PEE-YEW!", "#c8f05a", 0.4);
            if (!c.evo) return;
            const life = 6 * st.duration;
            run.allies.push({ id: run.nextId++, kind: "rat", x: tx, y: ty, r: 5, life, max: life, cd: 0.3, dmg: c.dmg * 0.8, boom: true, target: null, retarget: 0, face: 1, t: 0, art: "devil-imp", src: "rotteneggs", el: "fire" });
          }, { spin: 9 });
        }
      } },
  },
  art: {
    "devil-match": match, "devil-lamp": lamp, "devil-blob": blob, "devil-halo": halo, "devil-coin": coin,
    "devil-icefork": () => iceFork(), "devil-snowball": () => snowball(), "devil-neon": neon, "devil-butt": () => butt(),
    "devil-egg": () => egg(), "devil-imp": imp,
  },
  icons: {
    320: () => [matchbook(), 4, 3],
    321: () => [lamp(0), 6, 0],
    322: () => [haloIcon(), 1, 3],
    323: () => [billIcon(), 3, 2],
    324: () => [iceFork(), 4, 1],
    325: () => [neon(0), 0, 2],
    326: () => [cigIcon(), 2, 4],
    327: () => [egg(), 6, 5],
  },
  sounds: {
    "devil-strike": (a, r) => { a.hiss(0.07, 0.09, 4500); a.tone(200 * r, 700, 0.1, 0.03, "sawtooth", 0.06); a.hiss(0.25, 0.04, 1200, 0.08); },
    "devil-blorp": (a, r) => { [0, 0.12, 0.22].forEach((d, i) => a.tone((140 + i * 40) * r, 260 + i * 60, 0.1, 0.04, "sine", d)); },
    "devil-ting": (a, r) => { a.tone(1568 * r, 1568, 0.4, 0.02, "sine"); a.tone(1661 * r, 1661, 0.4, 0.015, "sine"); a.tone(784 * r, 780, 0.3, 0.015, "triangle", 0.05); },
    "devil-cash": (a, r) => { a.tone(2200 * r, 2200, 0.05, 0.03, "square"); a.tone(2800 * r, 2800, 0.25, 0.02, "triangle", 0.06); a.hiss(0.08, 0.05, 5000); },
    "devil-freeze": (a, r) => { a.tone(2400 * r, 600, 0.5, 0.02, "triangle"); a.hiss(0.5, 0.04, 3500); a.tone(3200 * r, 3000, 0.15, 0.01, "sine", 0.3); },
    "devil-buzz": (a, r) => { a.tone(100 * r, 100, 0.5, 0.04, "sawtooth"); a.tone(200 * r, 200, 0.5, 0.015, "square"); [0.1, 0.25].forEach((d) => a.hiss(0.02, 0.06, 6000, d)); },
    "devil-exhale": (a, r) => { a.hiss(0.6, 0.05, 700); a.tone(110 * r, 80, 0.5, 0.02, "sine"); },
    "devil-splat": (a, r) => { a.tone(900 * r, 500, 0.03, 0.03, "square"); a.hiss(0.12, 0.1, 1100, 0.03); a.tone(160 * r, 60, 0.12, 0.05, "sine", 0.03); },
  },
} satisfies Pack;
