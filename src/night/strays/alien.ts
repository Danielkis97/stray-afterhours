import { lv, sprite, type Pack } from "./api";
import type { Enemy } from "../game/types";
import type { Pix } from "../gfx/pixel";

// sprite() with a 1 px transparent margin, so the ink outline also wraps pixels painted on the edge.
const spr = (key: string, w: number, h: number, paint: (p: Pix) => void) => sprite(key, w + 2, h + 2, (p) => { p.ox = 1; p.oy = 1; paint(p); });

// Graviton, part 2 (owner 29.10.: 16 own skills per Stray): a gravity alien who is mostly here for the snacks.
// A probe drone, a theremin, Monday gravity, terrible parking, a ring of space junk, a lava lamp, a pocket moon
// and the little green cousins.

const INK = "#16121f";

// ---------------------------------------------------------------- sprites
// A probe drone: chrome ball, cyan lens, antenna with a blinking red tip, a needle underneath (2 frames).
function probe(frame: number) {
  const f = frame & 1;
  return spr(`alien:probe:${f}`, 12, 14, (p) => {
    p.vline(5, 2, 3, "#c8ccd8"); p.disc(5, 1, 1, f ? "#ff3a3a" : "#ff9a9a");
    p.ball(5, 8, 4.5, 4, "#c8ccd8", "#ffffff", "#7a7e92");
    p.rect(6, 7, 3, 2, "#5af0ff"); p.set(6, 7, "#e8ffff");
    p.vline(5, 12, 2, "#7a7e92"); p.set(5, 13, "#e8ffff");
    p.set(1, 9, f ? "#5af0ff" : "#2a8aa8"); p.set(10, 9, f ? "#2a8aa8" : "#5af0ff");
  });
}
// A wooden theremin with its two antennas, notes wobbling off it.
function theremin() {
  return spr("alien:theremin", 17, 17, (p) => {
    p.vline(12, 1, 9, "#c8ccd8"); p.set(12, 0, "#ffffff");
    for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; p.set(Math.round(2 + Math.cos(t) * 1.6), Math.round(6 + Math.sin(t) * 2.2), "#c8ccd8"); }
    p.hline(3, 7, 2, "#c8ccd8");
    p.rect(1, 9, 14, 7, "#a86a3a"); p.hline(1, 9, 14, "#d8a060"); p.hline(1, 15, 14, "#6a3a1a"); p.vline(14, 10, 5, "#7a4a22");
    p.set(4, 12, "#ffd25c"); p.set(8, 12, "#ffd25c"); p.rect(10, 11, 3, 2, "#3a2a1a"); p.set(11, 11, "#5af0ff");
  });
}
// A sixteen-ton weight, "16T" stencilled on the front.
function weight() {
  return spr("alien:weight", 23, 19, (p) => {
    p.rect(8, 1, 7, 2, "#3a3a4e"); p.vline(8, 1, 5, "#3a3a4e"); p.vline(14, 1, 5, "#3a3a4e"); p.hline(8, 1, 7, "#6a6a82");
    p.poly([[3, 5], [20, 5], [23, 19], [0, 19]], "#3a3a4e"); p.hline(3, 5, 17, "#6a6a82"); p.line(3, 6, 1, 18, "#5a5a72"); p.hline(0, 18, 23, "#22222e");
    const W = "#f6f6fa";
    p.vline(7, 9, 6, W); p.set(6, 10, W);
    p.vline(9, 9, 6, W); p.hline(9, 9, 3, W); p.hline(9, 12, 3, W); p.hline(9, 14, 3, W); p.vline(11, 12, 3, W);
    p.hline(13, 9, 4, W); p.vline(14, 9, 6, W); p.vline(15, 9, 6, W);
  });
}
// The saucer, badly parked: glass dome with a little green driver, running lights cycling (3 frames), and a yellow
// parking ticket under the wiper.
function saucer(frame: number) {
  const f = ((frame % 3) + 3) % 3;
  return spr(`alien:saucer:${f}`, 31, 16, (p) => {
    p.ball(15, 6, 6, 4.5, "#9af0ff", "#e8ffff", "#4ab0c8");
    p.ellipse(15, 7, 2, 2, "#5ac85a"); p.set(14, 6, INK); p.set(16, 6, INK);
    p.ellipse(15, 11, 14.5, 3.6, "#a8acbc"); p.hline(3, 9, 25, "#d8dce8"); p.hline(5, 13, 21, "#6a6e82"); p.hline(9, 14, 13, "#4a4e62");
    [4, 9, 15, 21, 26].forEach((x, i) => p.rect(x, 11, 2, 1, ["#ff3a3a", "#ffd25c", "#5af0ff"][(i + f) % 3]));
    p.rect(19, 2, 4, 5, "#ffd25c"); p.hline(19, 3, 4, "#c89020"); p.hline(19, 5, 3, "#c89020"); p.set(21, 1, "#3a3a4e");
  });
}
// Icon: a smaller saucer with the ticket.
function saucerIcon() {
  return spr("alien:saucer-icon", 20, 12, (p) => {
    p.ball(10, 4, 4.5, 3.5, "#9af0ff", "#e8ffff", "#4ab0c8"); p.ellipse(10, 5, 1.5, 1.5, "#5ac85a"); p.set(9, 4, INK); p.set(11, 4, INK);
    p.ellipse(10, 8, 9.5, 2.8, "#a8acbc"); p.hline(2, 7, 17, "#d8dce8"); p.hline(3, 10, 14, "#6a6e82");
    [3, 7, 12, 16].forEach((x, i) => p.set(x, 8, ["#ff3a3a", "#ffd25c", "#5af0ff", "#ff3a3a"][i]));
    p.rect(13, 0, 3, 4, "#ffd25c"); p.hline(13, 1, 3, "#c89020");
  });
}
// Space junk: a dented soda can, a lost striped sock, an old satellite, and a loose bolt.
function sodaCan() {
  return spr("alien:can", 7, 11, (p) => {
    p.rect(1, 1, 5, 9, "#d8302a"); p.vline(2, 1, 9, "#ff6a5a"); p.vline(5, 1, 9, "#8a1a1a");
    p.hline(1, 0, 5, "#c8c8d4"); p.hline(1, 10, 5, "#c8c8d4");
    p.set(2, 5, "#ffffff"); p.set(3, 4, "#ffffff"); p.set(4, 5, "#ffffff"); p.set(5, 4, "#ffffff"); p.set(4, 7, "#8a1a1a");
  });
}
function sock() {
  return spr("alien:sock", 10, 11, (p) => {
    p.rect(1, 0, 5, 7, "#f6f6fa"); p.hline(1, 1, 5, "#d8302a"); p.hline(1, 3, 5, "#5ad8ff");
    p.poly([[1, 7], [6, 7], [9, 9], [9, 11], [1, 11]], "#f6f6fa"); p.vline(1, 0, 11, "#c8c8d4");
    p.rect(8, 9, 2, 2, "#d8302a"); p.set(4, 9, "#8a6a5a");
  });
}
function satellite() {
  return spr("alien:sat", 15, 10, (p) => {
    p.rect(0, 3, 4, 4, "#3a6ad0"); p.rect(11, 3, 4, 4, "#3a6ad0"); p.vline(2, 3, 4, "#8ab8ff"); p.vline(13, 3, 4, "#8ab8ff"); p.hline(0, 5, 4, "#8ab8ff"); p.hline(11, 5, 4, "#8ab8ff");
    p.set(4, 5, "#c8c8d4"); p.set(10, 5, "#c8c8d4");
    p.rect(5, 2, 5, 6, "#ffd25c"); p.vline(5, 2, 6, "#fff0a0"); p.vline(9, 2, 6, "#c89020");
    p.vline(7, 0, 2, "#c8c8d4"); p.set(6, 0, "#c8c8d4"); p.set(8, 0, "#c8c8d4");
  });
}
function bolt() {
  return spr("alien:bolt", 5, 5, (p) => { p.rect(0, 1, 5, 3, "#a8acbc"); p.rect(1, 0, 3, 5, "#a8acbc"); p.set(1, 1, "#e8e8f0"); p.set(2, 2, "#3a3a4e"); });
}
// A lava lamp: chrome cap and base, orange glass, pink blobs drifting up (3 frames).
function lavaLamp(frame: number) {
  const f = ((frame % 3) + 3) % 3;
  return spr(`alien:lamp:${f}`, 10, 21, (p) => {
    p.poly([[3, 0], [7, 0], [8, 3], [2, 3]], "#c8ccd8"); p.hline(3, 0, 4, "#ffffff");
    p.poly([[2, 3], [8, 3], [9, 15], [1, 15]], "#ff8a2a"); p.vline(3, 4, 10, "#ffb04a"); p.vline(7, 4, 10, "#d8601a");
    const blobs = [[[4, 6], [6, 11]], [[5, 5], [4, 10]], [[4, 8], [6, 12]]][f];
    p.disc(blobs[0][0], blobs[0][1], 1.3, "#ff3a6a"); p.disc(blobs[1][0], blobs[1][1], 1.7, "#ff3a6a"); p.set(blobs[1][0] - 1, blobs[1][1] - 1, "#ff9ab0");
    p.poly([[1, 15], [9, 15], [10, 21], [0, 21]], "#c8ccd8"); p.hline(1, 15, 8, "#ffffff"); p.hline(0, 20, 10, "#7a7e92");
  });
}
// The same lamp, knocked over (evolved Lava Lamp), lava leaking out of the cap.
function lampTipped() {
  return spr("alien:lamp-tipped", 22, 11, (p) => {
    p.poly([[0, 1], [6, 2], [6, 9], [0, 10]], "#c8ccd8"); p.vline(0, 1, 10, "#ffffff");
    p.poly([[6, 2], [17, 3], [17, 8], [6, 9]], "#ff8a2a"); p.hline(7, 3, 10, "#ffb04a"); p.hline(7, 8, 10, "#d8601a");
    p.disc(10, 5, 1.6, "#ff3a6a"); p.disc(14, 6, 1.2, "#ff3a6a");
    p.poly([[17, 3], [20, 4], [20, 7], [17, 8]], "#c8ccd8");
    p.rect(20, 7, 2, 4, "#ff6a2a"); p.set(21, 10, "#ffd25c");
  });
}
// A blob of lava, wobbling (2 frames).
function lavaBlob(frame: number) {
  const f = frame & 1;
  return spr(`alien:blob:${f}`, 8, 8, (p) => {
    p.ball(4, 4, f ? 3.3 : 2.7, f ? 2.7 : 3.3, "#ff6a2a", "#ffd25c", "#c83a1a"); p.set(3, 3, "#fff6a0");
  });
}
// A tiny ice moon with craters that roll round as it turns (3 frames).
function moon(frame: number) {
  const f = ((frame % 3) + 3) % 3;
  return spr(`alien:moon:${f}`, 15, 15, (p) => {
    p.ball(7, 7, 6.5, 6.5, "#bfe8ff", "#ffffff", "#5aa8d8");
    for (const [x, y, r] of [[3, 6, 1.4], [8, 9, 1.8], [6, 3, 1], [10, 5, 1.2], [1, 9, 1]] as const) {
      const cx = ((x + f * 2) % 13) + 1;
      if (Math.hypot(cx - 7, y - 7) > 5) continue;
      p.disc(cx, y, r, "#7ac0e8"); p.set(cx, Math.round(y - r), "#5aa8d8");
    }
    p.set(4, 3, "#ffffff"); p.set(5, 2, "#ffffff");
  });
}
// A dark little moon with a gold rim of eclipse light.
function moonlet() {
  return spr("alien:moonlet", 9, 9, (p) => {
    p.disc(4, 4, 4, "#ffd25c"); p.ball(4.5, 4.5, 3.5, 3.5, "#3a3a5e", "#5a5a8a", "#1a1a2e"); p.set(3, 3, "#7a7aaa");
  });
}
// A little green man: big black eyes, two antennae, silver suit, a pink goo pistol, two walk frames.
function greenMan(frame: number) {
  const f = frame & 1;
  return spr(`alien:greenman:${f}`, 13, 16, (p) => {
    p.line(3, 1, 2, 0, "#5ac85a"); p.line(7, 1, 8, 0, "#5ac85a"); p.set(2, 0, "#9af07a"); p.set(8, 0, "#9af07a");
    p.ball(5, 5, 4.5, 3.8, "#5ac85a", "#9af07a", "#2a8a3a");
    p.ellipse(3.5, 5.5, 1.3, 1, INK); p.ellipse(6.5, 5.5, 1.3, 1, INK); p.set(3, 5, "#ffffff"); p.set(6, 5, "#ffffff");
    p.rect(3, 9, 5, 4, "#c8ccd8"); p.vline(3, 9, 4, "#ffffff"); p.vline(7, 9, 4, "#8a8ea2");
    if (f) { p.vline(3, 13, 3, "#2a8a3a"); p.vline(7, 13, 2, "#2a8a3a"); } else { p.vline(4, 13, 3, "#2a8a3a"); p.vline(6, 13, 3, "#2a8a3a"); }
    p.rect(8, 10, 4, 2, "#ff3a6a"); p.set(11, 10, "#ffb0c0"); p.set(8, 12, "#c81a4a"); p.set(12, 10, "#8cf05a");
  });
}
// A blob of green goo, flying (rotated to its heading).
function goo() {
  return spr("alien:goo", 7, 5, (p) => { p.ellipse(4, 2, 2.6, 2, "#8cf05a"); p.set(1, 2, "#5ac85a"); p.set(0, 2, "#3a8a2a"); p.set(4, 1, "#e8ff9a"); });
}

// ---------------------------------------------------------------- the pack
export const alien = {
  cls: "alien",
  skills: {
    ufoprobe: { name: "Probe", element: "volt", cooldown: 2.8, damage: 15, icon: 360, sound: "alien-probe",
      describe: (n: number) => `Send a probe drone to examine ${2 + Math.floor(n / 2)} enemies in turn: three quick pokes each for ${lv(n, 15, 4.5)} volt damage, and they stay marked to take 25% more damage.`,
      evo: { name: "Full Examination", text: "Examined enemies float helplessly for a second, and the drone links each one to the last with a crackling beam." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 180)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        let left = 2 + Math.floor(s.level / 2) + st.multi, tgt: Enemy | null = null, pokes = 3, poke = 0, prev: Enemy | null = null;
        const done = new Set<number>();
        k.junk(run, "alien-probe", run.px, run.py - 20, 0.01, 0, c.dmg, "volt", { inert: true, ghost: true, spin: 0, life: 6, tick: (b, dt) => {
          if (!tgt || tgt.dead) {
            if (left <= 0 || !(tgt = run.nearest(b.x, b.y, 170, done, false))) {
              // Fly home and switch off.
              const dx = run.px - b.x, dy = run.py - 20 - b.y, d = Math.hypot(dx, dy) || 1;
              if (d < 8) { b.life = 0; return; }
              b.x += (dx / d) * Math.min(d, 260 * dt); b.y += (dy / d) * Math.min(d, 260 * dt); b.vx = dx >= 0 ? 0.01 : -0.01;
              return;
            }
            pokes = 3; poke = 0;
          }
          const e = tgt, hx = e.x - 8 * Math.sign(b.vx || 1), hy = e.y - e.r * 2 - 6, dx = hx - b.x, dy = hy - b.y, d = Math.hypot(dx, dy) || 1;
          if (d > 4) { b.x += (dx / d) * Math.min(d, 240 * dt); b.y += (dy / d) * Math.min(d, 240 * dt); if (Math.abs(e.x - b.x) > 3) b.vx = e.x >= b.x ? 0.01 : -0.01; if (d > 12) return; }
          poke -= dt;
          if (poke > 0) return;
          poke = 0.12;
          run.dealDamage(e, b.damage, "volt", { quiet: pokes > 1 });
          e.mark = run.time;
          run.beams.push({ pts: [{ x: b.x, y: b.y + 6 }, { x: e.x, y: e.y - e.r }], life: 0.06, max: 0.06, color: "#5af0ff", width: 1 });
          run.burst(e.x, e.y - e.r, "#5af0ff", 2, 50, "spark");
          if (--pokes > 0) return;
          k.impact(run, e.x, e.y - e.r, 7, "volt");
          k.quip(run, e.x, e.y - e.r * 2 - 14, ["*poke*", "hmm.", "fascinating"][Math.floor(Math.random() * 3)], "#5af0ff", 0.5);
          if (c.evo) {
            if (!e.def.boss) e.stun = Math.max(e.stun, 1);
            if (prev && !prev.dead) {
              const lx = e.x - prev.x, ly = e.y - prev.y, L = Math.hypot(lx, ly) || 1;
              run.beams.push({ pts: [{ x: prev.x, y: prev.y - prev.r }, { x: e.x, y: e.y - e.r }], life: 0.3, max: 0.3, color: "#5af0ff", width: 2, jag: 4 });
              k.lineHit(run, prev.x, prev.y - prev.r, lx / L, ly / L, L, 8, b.damage, "volt", { stun: 0.3, knock: 0 });
            }
            prev = e;
          }
          done.add(e.id); left--; tgt = null;
        } });
      } },
    theremin: { name: "Theremin", element: "volt", cooldown: 3.5, damage: 18, icon: 361, sound: "alien-theremin",
      describe: (n: number) => `Play the theremin: a spooky wobbling wave rolls out toward the nearest enemy, through everything in its way, for ${lv(n, 18, 5.5)} damage and a slow.`,
      evo: { name: "Space Opera", text: "Three waves in harmony, fanned out, and the high notes stun whatever they pass through." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 220);
        if (!t0) { s.cd = 0.25; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        k.junk(run, "alien-theremin", run.px + run.face * 14, run.py - 6, run.face * 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life: 0.7 });
        const waves = c.evo ? [-0.4, 0, 0.4] : Array.from({ length: 1 + st.multi }, (_, i) => (i - st.multi / 2) * 0.25);
        waves.forEach((off, i) => {
          const a = base + off, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, amp = 9 * st.area, pitch = 28 + i * 6;
          const trail: { x: number; y: number }[] = [];
          k.junk(run, "", run.px + ux * 10, run.py - 14 + uy * 10, ux * 170, uy * 170, c.dmg, "volt", { r: 9 * st.area, pierce: 999, life: 1.1, ghost: true, tick: (b) => {
            // The wave front wiggles sideways; the trail behind it is drawn as a pixel beam.
            const w = Math.sin(b.t * pitch) * amp;
            trail.push({ x: b.x + nx * w, y: b.y + ny * w });
            if (trail.length > 18) trail.shift();
            if (trail.length > 1) {
              run.beams.push({ pts: trail.slice(), life: 0.05, max: 0.05, color: c.evo && i !== 1 ? "#e8d8ff" : "#c39bff", width: 3 });
              run.beams.push({ pts: trail.slice(-8), life: 0.05, max: 0.05, color: "#ffffff", width: 1 });
              if (Math.random() < 0.3) run.particles.push({ x: b.x + nx * w, y: b.y + ny * w, vx: 0, vy: -10, life: 0.3, max: 0.3, color: "#ffffff", size: 1, kind: "spark" });
            }
          }, onHit: (e, b) => {
            run.dealDamage(e, b.damage, "volt", { slow: 0.45, slowT: 1.2, stun: c.evo && i !== 1 ? 0.4 : 0, knock: 20, kx: ux, ky: uy });
            run.burst(e.x, e.y - e.r, "#c39bff", 4, 60, "spark");
          } });
        });
        k.quip(run, run.px, run.py - 38, "ooOOoo~", "#c39bff", 0.5);
      } },
    mondays: { name: "Case of the Mondays", element: "volt", cooldown: 8, damage: 8, icon: 362, sound: "alien-mondays",
      describe: (n: number) => `A sixteen-ton weight drops on the crowd for ${lv(n, 8, 2.5) * 4} damage, and gravity stays Monday-heavy around it for ${(3 + n * 0.3).toFixed(1)}s: enemies crawl and take ${lv(n, 8, 2.5)} damage per tick.`,
      evo: { name: "Mondays All Week", text: "The heavy gravity follows you around instead, and a fresh weight drops on someone in it every second." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const x = t0.x, y = t0.y, R = 56 * st.area, life = (3 + s.level * 0.3) * st.duration;
        const drop = (tx: number, ty: number, dmg: number, big: boolean) => {
          run.telegraphs.push({ x: tx, y: ty, r: big ? 30 : 18, t: 0, max: 0.55, color: "#8a6aff" });
          k.dropOn(run, "alien-weight", tx, ty, dmg, "volt", 0.55, (d) => {
            k.blast(run, tx, ty, (big ? 30 : 18) * st.area, d.damage, "volt", { stun: 0.3 }, 60);
            k.impact(run, tx, ty - 4, big ? 16 : 9, "blunt", big);
            run.shake = Math.min(1, run.shake + (big ? 0.3 : 0.1));
            if (big) k.quip(run, tx, ty - 30, "ugh. monday.", "#c39bff", 1);
          }, { spin: 0, scale: big ? 1 : 0.7 });
        };
        drop(x, y, c.dmg * 4, true);
        run.later(0.55, () => {
          let tick = 0, fresh = 1;
          if (!c.evo) k.junk(run, "alien-weight", x, y - 8, 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life });
          k.junk(run, "", x, y, 0, 0, c.dmg, "volt", { inert: true, ghost: true, life, tick: (q, dt) => {
            const cx = c.evo ? run.px : x, cy = c.evo ? run.py : y;
            tick -= dt; fresh -= dt;
            // Heavy air: dark streaks pressing down, a slow pulsing rim.
            if (Math.random() < dt * 30) run.particles.push({ x: cx + (Math.random() - 0.5) * R * 2, y: cy - 30 + (Math.random() - 0.5) * R, vx: 0, vy: 140, life: 0.18, max: 0.18, color: Math.random() < 0.5 ? "#8a6aff" : "#c39bff", size: 1, kind: "spark" });
            if (tick > 0) return;
            tick = 0.33;
            if (Math.floor(q.t * 3) % 2 === 0) run.particles.push({ x: cx, y: cy, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#8a6aff", size: R, kind: "ring" });
            run.eachEnemyNear(cx, cy, R + 20, (e) => {
              if (Math.hypot(e.x - cx, e.y - cy) > R + e.r) return;
              run.dealDamage(e, q.damage, "volt", { slow: 0.75, slowT: 0.4, quiet: true });
            });
            if (c.evo && fresh <= 0) {
              fresh = 1;
              const e = run.randomNear(cx, cy, R);
              if (e) drop(e.x, e.y, q.damage * 2, false);
            }
          } });
        });
      } },
    ufoparking: { name: "Bad Parking", element: null, cooldown: 7, damage: 50, icon: 363, sound: "alien-park", shieldPierce: 0.5,
      describe: (n: number) => `Park the saucer on the crowd. Badly. ${lv(n, 50, 16)} damage where it lands, it squashes anyone under it while it sits there, then takes off with a blast that throws them clear.`,
      evo: { name: "Double Parked", text: "Two saucers, and on take-off they suck everyone underneath up with them and drop them back down hard." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 230);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = 40 * st.area, spots = [{ x: t0.x, y: t0.y }];
        if (c.evo) { const e = run.randomNear(c.px, c.py, 230); spots.push(e && Math.hypot(e.x - t0.x, e.y - t0.y) > 40 ? { x: e.x, y: e.y } : { x: t0.x + 60, y: t0.y + 10 }); }
        spots.forEach(({ x, y }, i) => {
          run.telegraphs.push({ x, y, r: R * 0.8, t: 0, max: 0.55 + i * 0.2, color: "#5af0ff" });
          k.dropOn(run, "alien-saucer", x, y, c.dmg, null, 0.55 + i * 0.2, (d) => {
            k.blast(run, x, y, R, d.damage, null, { stun: 0.4, shieldPierce: 0.5 }, 160);
            k.impact(run, x, y - 4, R * 0.5, "blunt", true);
            k.quip(run, x, y - 34, i ? "double parked" : "*parks*", "#ffd25c", 1);
            const m = new Map<number, number>();
            k.junk(run, "alien-saucer", x, y - 6, 0.01, 0, d.damage, null, { inert: true, ghost: true, spin: 0, life: 1.6, tick: (q, dt) => {
              run.eachEnemyNear(x, y, 40, (e) => {
                if (Math.hypot(e.x - x, e.y - y) > 20 * st.area + e.r) return;
                if (run.time - (m.get(e.id) ?? -9) < 0.4) return;
                m.set(e.id, run.time);
                const dx = e.x - x, dy = e.y - y, dd = Math.hypot(dx, dy) || 1;
                run.dealDamage(e, q.damage * 0.25, null, { knock: 60, kx: dx / dd, ky: dy / dd, shieldPierce: 0.5, quiet: true });
              });
              if (q.t > 0.5 && q.t - dt <= 0.5) k.quip(run, x + 12, y - 28, "TICKET!", "#ffd25c", 0.7);
              if (q.life > dt) return;
              // Take off: the saucer zooms up and away.
              k.junk(run, "alien-saucer", x, y - 6, 0.01, -280, 0, null, { inert: true, ghost: true, spin: 0, life: 0.6 });
              k.impact(run, x, y - 2, 12, "cosmic");
              if (!c.evo) { k.blast(run, x, y, R * 1.1, q.damage * 0.6, null, { shieldPierce: 0.5 }, 260); return; }
              const caught: Enemy[] = [];
              run.eachEnemyNear(x, y, R * 1.2 + 20, (e) => { if (!e.def.structure && Math.hypot(e.x - x, e.y - y) < R * 1.2 + e.r) caught.push(e); });
              for (const e of caught) {
                if (!e.def.boss) run.col.move(e, (x - e.x) * 0.6, (y - e.y) * 0.6, e.r * 0.6);
                e.stun = Math.max(e.stun, 0.6);
                run.beams.push({ pts: [{ x: e.x, y: e.y - e.r }, { x, y: y - 60 }], life: 0.4, max: 0.4, color: "#5af0ff", width: 2 });
              }
              run.later(0.5, () => {
                k.blast(run, x, y, R, q.damage * 1.2, null, { stun: 0.5, shieldPierce: 0.5 }, 120);
                k.impact(run, x, y - 4, R * 0.5, "blunt", true);
                k.quip(run, x, y - 30, "*THUD*", "#ffffff", 0.8);
              });
            } });
          }, { spin: 0 });
        });
      } },
    spacejunk: { name: "Space Junk", element: null, cooldown: 6, damage: 12, icon: 364, sound: "alien-junk",
      describe: (n: number) => `Your personal orbit fills up with space junk: ${3 + Math.floor(n / 2)} bits (a soda can, a sock, an old satellite) circle you for ${(4 + n * 0.4).toFixed(1)}s and smack whatever they hit for ${lv(n, 12, 4)} damage.`,
      evo: { name: "Kessler Syndrome", text: "Every smack knocks loose a bolt that flies outward into the next enemy, and the orbit swings in and out." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 160)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 3 + Math.floor(s.level / 2) + st.multi, life = (4 + s.level * 0.4) * st.duration, R = 44 * st.area;
        const arts = ["alien-can", "alien-sock", "alien-sat"];
        for (let i = 0; i < n; i++) {
          let ang = (i / n) * Math.PI * 2;
          const hit = new Map<number, number>();
          k.junk(run, arts[i % 3], run.px, run.py, 0, 0, c.dmg, null, { inert: true, ghost: true, life, spin: 3 + (i % 3), tick: (b, dt) => {
            ang += dt * 2.6;
            const rad = c.evo ? R * (0.75 + 0.4 * Math.sin(b.t * 2 + i)) : R;
            b.x = run.px + Math.cos(ang) * rad; b.y = run.py - 8 + Math.sin(ang) * rad * 0.7;
            run.eachEnemyNear(b.x, b.y, 30, (e) => {
              if (Math.hypot(e.x - b.x, e.y - e.r - b.y) > 7 + e.r) return;
              if (run.time - (hit.get(e.id) ?? -9) < 0.5) return;
              hit.set(e.id, run.time);
              const dx = e.x - run.px, dy = e.y - run.py, d = Math.hypot(dx, dy) || 1;
              run.dealDamage(e, b.damage, null, { knock: 120, kx: dx / d, ky: dy / d });
              run.burst(b.x, b.y, "#c8ccd8", 4, 70, "shard");
              if (!c.evo) return;
              k.junk(run, "alien-bolt", b.x, b.y, (dx / d) * 260, (dy / d) * 260, b.damage * 0.5, null, { r: 3, life: 0.6, spin: 16, onHit: (o, q) => {
                run.dealDamage(o, q.damage, null, { knock: 60, kx: dx / d, ky: dy / d });
                run.burst(o.x, o.y - o.r, "#e8e8f0", 3, 50, "spark");
              } });
            });
          } });
        }
        k.quip(run, run.px, run.py - 36, "*clang clatter*", "#c8ccd8", 0.4);
      } },
    lavalamp: { name: "Lava Lamp", element: "fire", cooldown: 5, damage: 12, icon: 365, sound: "alien-lava",
      describe: (n: number) => `Set down a lava lamp. For ${(4 + n * 0.3).toFixed(1)}s, blobs of lava float out of it and drop onto enemies for ${lv(n, 12, 4)} fire damage and a burn.`,
      evo: { name: "Far Out", text: "The lamp tips over: a pool of lava spreads under it and burns everything, and the blobs come twice as fast." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 170)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const x = run.px + run.face * 16, y = run.py + 2, life = (4 + s.level * 0.3) * st.duration;
        if (c.evo) run.zones.push({ kind: "lava", x, y, r: 34 * st.area, dps: c.dmg * 0.5, el: "fire", t: 0, life, tick: 0, hostile: false, lv: s.level });
        let blob = 0.3;
        k.junk(run, c.evo ? "alien-lamptipped" : "alien-lamp", x, y - (c.evo ? 4 : 9), run.face * 0.01, 0, c.dmg, "fire", { inert: true, ghost: true, spin: 0, life, tick: (q, dt) => {
          blob -= dt;
          if (blob > 0) return;
          blob = c.evo ? 0.3 : 0.6;
          const e = run.randomNear(x, y, 150);
          if (!e) { blob = 0.2; return; }
          const tx = e.x, ty = e.y;
          k.junk(run, "alien-blob", x, y - 20, 0, 0, q.damage, "fire", { sx: x, sy: y - 20, tx, ty, flight: 0.55, life: 1.55, spin: 0, land: (b) => {
            k.blast(run, tx, ty, 16 * st.area, b.damage, "fire", {}, 40);
            run.burst(tx, ty - 3, "#ffb04a", 6, 70, "ember");
            if (Math.random() < 0.3) k.impact(run, tx, ty - 3, 7, "fire");
          } });
        } });
        k.quip(run, x, y - 30, c.evo ? "far out, man" : "groovy", "#ff8a2a", 0.6);
      } },
    pocketmoon: { name: "Pocket Moon", element: "frost", cooldown: 7, damage: 16, icon: 366, sound: "alien-moon",
      describe: (n: number) => `Toss a tiny ice moon over the crowd. For ${(3 + n * 0.3).toFixed(1)}s its tides drag enemies round and round it, chilling them for ${Math.round(lv(n, 16, 5) / 2)} damage twice a second, and it ends in a frost burst for ${lv(n, 16, 5)}.`,
      evo: { name: "Lunar Eclipse", text: "A dark second moon circles the first, and when the tide goes out everything caught freezes solid." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        k.toss(run, "alien-moon", t0.x, t0.y - 16, c.dmg, "frost", 0.5, (b) => {
          const x = b.tx!, y = t0.y, R = 60 * st.area, life = (3 + s.level * 0.3) * st.duration, m = new Map<number, number>();
          k.junk(run, "alien-moon", x, y - 18, 0.01, 0, b.damage, "frost", { inert: true, ghost: true, spin: 0, scale: 1.5, life, tick: (q, dt) => {
            // Tides: everything near swings round the moon, a little inward.
            run.eachEnemyNear(x, y, R + 20, (e) => {
              const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
              if (d > R + e.r || d < 2 || e.def.structure) return;
              const k2 = (e.def.boss ? 0.15 : 1) * dt;
              run.col.move(e, (-dy / d * 80 - dx / d * 18) * k2, (dx / d * 80 - dy / d * 18) * k2 * 0.7, e.r * 0.6);
              if (run.time - (m.get(e.id) ?? -9) < 0.5) return;
              m.set(e.id, run.time);
              run.dealDamage(e, q.damage * 0.5, "frost", { slow: 0.5, slowT: 0.8, quiet: true });
            });
            if (Math.random() < dt * 12) { const a = Math.random() * Math.PI * 2; run.particles.push({ x: x + Math.cos(a) * R * 0.8, y: y + Math.sin(a) * R * 0.5, vx: -Math.sin(a) * 50, vy: Math.cos(a) * 30, life: 0.5, max: 0.5, color: "#e8faff", size: 1, kind: "spark" }); }
            if (q.life > dt) return;
            k.blast(run, x, y, R * 0.8, q.damage, "frost", { freeze: c.evo ? 1.2 : 0 }, 120);
            k.impact(run, x, y - 10, R * 0.4, "ice", true);
            k.quip(run, x, y - 40, c.evo ? "eclipse!" : "low tide", "#bfe8ff", 0.8);
          } });
          if (!c.evo) return;
          const h = new Map<number, number>();
          k.junk(run, "alien-moonlet", x, y, 0.01, 0, b.damage * 0.5, "frost", { inert: true, ghost: true, spin: 0, life, tick: (q) => {
            const a = q.t * 4;
            q.x = x + Math.cos(a) * 26; q.y = y - 18 + Math.sin(a) * 13;
            run.eachEnemyNear(q.x, q.y + 16, 30, (e) => {
              if (Math.hypot(e.x - q.x, e.y - e.r - q.y - 8) > 8 + e.r) return;
              if (run.time - (h.get(e.id) ?? -9) < 0.4) return;
              h.set(e.id, run.time);
              run.dealDamage(e, q.damage, "frost", { slow: 0.6, slowT: 1 });
            });
          } });
        }, { spin: 4 });
      } },
    greenmen: { name: "Little Green Men", element: "toxic", cooldown: 8, damage: 9, icon: 367, sound: "alien-greet",
      describe: (n: number) => `Your little green cousins beam down, ${2 + Math.floor(n / 2)} of them. For ${(6 + n * 0.5).toFixed(1)}s they wander after enemies and shoot them with goo pistols for ${lv(n, 9, 3)} toxic damage.`,
      evo: { name: "Take Me To Your Leader", text: "They fall in behind you in formation and fire together at whatever's closest, every volley splashing a goo puddle." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 220)) { s.cd = 0.5; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 2 + Math.floor(s.level / 2) + st.multi, life = (6 + s.level * 0.5) * st.duration;
        k.quip(run, run.px, run.py - 38, "greetings!", "#8cf05a", 0.7);
        for (let i = 0; i < n; i++) {
          const sx = run.px + (i - (n - 1) / 2) * 12, sy = run.py + 8 + (i % 2) * 6;
          run.beams.push({ pts: [{ x: sx, y: sy - 80 }, { x: sx, y: sy }], life: 0.3, max: 0.3, color: "#8cf05a", width: 3 });
          run.burst(sx, sy - 6, "#e8ff9a", 6, 50, "spark");
          let gun = 0.4 + i * 0.12, tgt: Enemy | null = null, look = 0;
          k.junk(run, "alien-greenman", sx, sy - 6, 0.01, 0, c.dmg, "toxic", { inert: true, ghost: true, spin: 0, life, tick: (b, dt) => {
            gun -= dt; look -= dt;
            let gx = b.x, gy = b.y;
            if (c.evo) {
              // Formation behind the boss.
              const row = Math.floor(i / 3), col = (i % 3) - 1;
              gx = run.px - run.face * (16 + row * 12); gy = run.py - 6 + col * 10;
              if (gun <= 0) gun = 0.8 - (run.time % 0.8);
            } else {
              if (!tgt || tgt.dead || look <= 0) { tgt = run.nearest(b.x, b.y, 170, undefined, false); look = 0.5; }
              if (tgt) { const d = Math.hypot(tgt.x - b.x, tgt.y - b.y); if (d > 70) { gx = tgt.x; gy = tgt.y; } }
            }
            const dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy);
            if (d > 2) { const sp = (c.evo ? 180 : 70) * dt; b.x += (dx / d) * Math.min(d, sp); b.y += (dy / d) * Math.min(d, sp); }
            if (gun > 0) return;
            const e = c.evo ? run.nearest(run.px, run.py, 170, undefined, false) : tgt && Math.hypot(tgt.x - b.x, tgt.y - b.y) < 110 ? tgt : null;
            if (!e) { gun = 0.15; return; }
            gun = c.evo ? 0.8 : 0.7;
            const ax = e.x - b.x, ay = e.y - e.r - (b.y - 4), al = Math.hypot(ax, ay) || 1;
            b.vx = ax >= 0 ? 0.01 : -0.01;
            k.junk(run, "alien-goo", b.x + Math.sign(ax) * 6, b.y - 2, (ax / al) * 230, (ay / al) * 230, b.damage, "toxic", { r: 3, life: 0.7, onHit: (o, g) => {
              run.dealDamage(o, g.damage, "toxic", { poison: g.damage * 0.3, knock: 20, kx: ax / al, ky: ay / al });
              run.burst(o.x, o.y - o.r, "#8cf05a", 4, 50, "spark");
              if (c.evo) run.zones.push({ kind: "acid", x: o.x, y: o.y, r: 14 * st.area, dps: g.damage * 0.3, el: "toxic", t: 0, life: 1.5 * st.duration, tick: 0, hostile: false, lv: s.level });
            } });
            if (Math.random() < 0.06) k.quip(run, b.x, b.y - 20, ["ack ack", "zorp!", "earthling!"][Math.floor(Math.random() * 3)], "#8cf05a", 1);
          } });
        }
      } },
  },
  art: {
    "alien-probe": probe, "alien-theremin": () => theremin(), "alien-weight": () => weight(), "alien-saucer": saucer, "alien-can": () => sodaCan(),
    "alien-sock": () => sock(), "alien-sat": () => satellite(), "alien-bolt": () => bolt(), "alien-lamp": lavaLamp, "alien-lamptipped": () => lampTipped(),
    "alien-blob": lavaBlob, "alien-moon": moon, "alien-moonlet": () => moonlet(), "alien-greenman": greenMan, "alien-goo": () => goo(),
  },
  icons: {
    360: () => [probe(0), 5, 4],
    361: () => [theremin(), 2, 2],
    362: () => [weight(), -1, 1],
    363: () => [saucerIcon(), 1, 5],
    364: () => [satellite(), 3, 6],
    365: () => [lavaLamp(0), 6, 0],
    366: () => [moon(0), 3, 3],
    367: () => [greenMan(0), 4, 3],
  },
  sounds: {
    "alien-probe": (a, r) => { [0, 0.07, 0.14].forEach((d, i) => a.tone((1800 + i * 250) * r, 1800 + i * 250, 0.035, 0.03, "square", d)); a.tone(2600 * r, 3200, 0.06, 0.02, "sine", 0.22); },
    "alien-theremin": (a, r) => { for (let i = 0; i < 7; i++) a.tone((650 + Math.sin(i * 1.3) * 160) * r, (650 + Math.sin((i + 1) * 1.3) * 160) * r, 0.08, 0.035, "sine", i * 0.075); },
    "alien-mondays": (a, r) => { a.tone(170 * r, 70, 0.55, 0.05, "sawtooth"); a.tone(60 * r, 30, 0.2, 0.1, "sine", 0.5); },
    "alien-park": (a, r) => { a.tone(900 * r, 300, 0.4, 0.04, "sine"); a.tone(940 * r, 320, 0.4, 0.02, "triangle", 0.02); a.tone(80 * r, 40, 0.15, 0.09, "sine", 0.42); },
    "alien-junk": (a, r) => { [0, 0.05, 0.11, 0.18].forEach((d, i) => { a.hiss(0.03, 0.05, 2500 + i * 900, d); a.tone((600 + i * 230) * r, 500, 0.03, 0.02, "square", d); }); },
    "alien-lava": (a, r) => { [0, 0.12, 0.24].forEach((d, i) => a.tone((180 + i * 40) * r, 420 + i * 60, 0.08, 0.05, "sine", d)); },
    "alien-moon": (a, r) => { a.tone(1500 * r, 1500, 0.3, 0.025, "triangle"); a.tone(2000 * r, 2000, 0.3, 0.02, "triangle", 0.1); a.tone(2400 * r, 2200, 0.4, 0.015, "sine", 0.2); },
    "alien-greet": (a, r) => { a.tone(520 * r, 300, 0.07, 0.05, "square"); a.tone(520 * r, 300, 0.07, 0.05, "square", 0.12); },
  },
} satisfies Pack;
