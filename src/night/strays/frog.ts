import { lv, sprite, type Pack } from "./api";
import type { Enemy } from "../game/types";
import { ahead } from "../game/aim";

// Mic Drop, part 2 (owner 29.10.: 16 own skills per Stray): half pond frog, half rapper-monk with an aura.
// Frogspawn, a poison skin you shouldn't lick, a throat sac and a rain dance for the frog; backup singers,
// a mixtape that's literally fire, a bug zapper and auto-tune for the artist.

const DART = ["#ffd25c", "#5af05a", "#ff5ab0", "#3ad8ff"];

// ---------------------------------------------------------------- sprites
// A wobbly clump of frogspawn: jelly balls with a black dot each (2 frames).
function spawn(frame: number) {
  const f = frame & 1;
  return sprite(`frog:spawn:${f}`, 16, 12, (p) => {
    const eggs = [[4, 7], [8, 5 + f], [12, 7], [6, 9 - f], [10, 9], [8, 8]];
    for (const [x, y] of eggs) p.ball(x, y, 2.4, 2.2, "#c8e8b0", "#f0fff0", "#88b878");
    for (const [x, y] of eggs) p.set(x, y, "#16121f");
    p.set(3, 6, "#ffffff"); p.set(7, 4 + f, "#ffffff");
  });
}
// A tadpole swimming to the right: round head, tail wiggling (2 frames).
function tadpole(frame: number) {
  const f = frame & 1;
  return sprite(`frog:tadpole:${f}`, 13, 8, (p) => {
    p.line(1, 4 + (f ? -1 : 1), 3, 4, "#4a6a3a"); p.line(3, 4, 6, 4 + (f ? 1 : -1), "#4a6a3a"); p.set(2, 4 + (f ? -1 : 1), "#6a8a4a");
    p.ball(9, 4, 2.8, 2.4, "#3a5a2a", "#6a9a4a", "#1a2a14");
    p.set(10, 3, "#ffffff"); p.set(11, 3, "#16121f");
  });
}
// A froglet mid-hop: legs tucked (0) or kicked out (1).
function froglet(frame: number) {
  const f = frame & 1;
  return sprite(`frog:froglet:${f}`, 13, 11, (p) => {
    if (f) { p.line(1, 9, 4, 7, "#3a9a3a"); p.line(11, 9, 8, 7, "#3a9a3a"); }
    else { p.rect(2, 7, 2, 2, "#3a9a3a"); p.rect(9, 7, 2, 2, "#3a9a3a"); }
    p.ball(6.5, 6, 3.8, 2.8, "#5ac84a", "#9af07a", "#2a8a2a");
    p.disc(4.5, 3, 1.4, "#5ac84a"); p.disc(8.5, 3, 1.4, "#5ac84a");
    p.set(4, 3, "#16121f"); p.set(8, 3, "#16121f"); p.hline(5, 7, 3, "#1a5a1a");
  });
}
// A yellow warning diamond: a pink tongue with a red slash through it. DON'T LICK.
function sign() {
  return sprite("frog:sign", 15, 15, (p) => {
    p.poly([[7.5, 0.5], [14.5, 7.5], [7.5, 14.5], [0.5, 7.5]], "#16121f");
    p.poly([[7.5, 2], [13, 7.5], [7.5, 13], [2, 7.5]], "#ffd25c");
    p.rect(6, 5, 3, 5, "#ff7aa8"); p.set(7, 9, "#c84a7a"); p.set(6, 5, "#ffb0cc");
    p.line(4, 10, 11, 4, "#e83a3a");
  });
}
// A drop of bright skin poison.
function drop() {
  return sprite("frog:drop", 8, 10, (p) => {
    p.poly([[4, 0], [6, 5], [2, 5]], "#5af05a"); p.ball(4, 6, 2.6, 2.6, "#5af05a", "#e8ff9a", "#2a9a2a"); p.set(3, 5, "#ffffff"); p.set(5, 7, "#ffd25c");
  });
}
// The throat sac blown up like a balloon: pale yellow-green, shiny, faint stretch lines.
function sac() {
  return sprite("frog:sac", 14, 12, (p) => {
    p.ball(7, 6, 5.5, 4.8, "#e8f0a0", "#ffffff", "#b8c870");
    p.line(4, 7, 6, 9, "#c8d888"); p.line(9, 9, 11, 7, "#c8d888"); p.set(5, 3, "#ffffff"); p.set(4, 4, "#ffffff");
  });
}
// Icon: a frog head with its throat sac blown up huge, sound lines coming off it.
function sacIcon() {
  return sprite("frog:sacicon", 22, 20, (p) => {
    p.ball(10, 14, 7, 5, "#e8f0a0", "#ffffff", "#b8c870"); p.set(7, 12, "#ffffff");
    p.ball(10, 7, 7, 4, "#5ac84a", "#9af07a", "#2a8a2a");
    p.disc(6, 3, 2.3, "#5ac84a"); p.disc(14, 3, 2.3, "#5ac84a"); p.set(6, 3, "#16121f"); p.set(14, 3, "#16121f"); p.set(5, 2, "#ffffff"); p.set(13, 2, "#ffffff");
    p.hline(6, 9, 9, "#1a5a1a");
    p.vline(19, 8, 4, "#c8ff8a"); p.vline(21, 7, 6, "#c8ff8a"); p.vline(1, 9, 3, "#c8ff8a");
  });
}
// A little backup singer: a frog in a red bow tie going "ooh" (mouth open on even frames).
function singer(frame: number) {
  const f = frame & 1;
  return sprite(`frog:singer:${f}`, 13, 14, (p) => {
    p.rect(4, 11, 2, 2, "#2a8a2a"); p.rect(7, 11, 2, 2, "#2a8a2a");
    p.ball(6.5, 8, 4, 3.6, "#5ac84a", "#9af07a", "#2a8a2a");
    p.disc(4, 3.5, 1.8, "#5ac84a"); p.disc(9, 3.5, 1.8, "#5ac84a"); p.set(4, 3, "#16121f"); p.set(9, 3, "#16121f");
    if (f) p.hline(5, 7, 3, "#1a5a1a"); else { p.ellipse(6.5, 7, 1.4, 1.3, "#1a3a1a"); p.set(6, 7, "#ff7aa8"); }
    p.set(5, 10, "#e83a3a"); p.set(8, 10, "#e83a3a"); p.set(6, 10, "#a81a1a"); p.set(7, 10, "#a81a1a");
  });
}
// A music note thrown by the singers.
function note() {
  return sprite("frog:note", 9, 12, (p) => {
    p.vline(5, 1, 8, "#c8ff8a"); p.line(5, 1, 7, 3, "#c8ff8a"); p.set(7, 4, "#c8ff8a");
    p.ball(3.5, 9, 2.4, 1.8, "#c8ff8a", "#ffffff", "#7ab84a");
  });
}
// Icon: two backup singers side by side.
function singersIcon() {
  return sprite("frog:singersicon", 24, 16, (p) => {
    for (const [ox, f] of [[0, 0], [11, 1]]) {
      p.ball(ox + 6, 10, 4, 3.6, "#5ac84a", "#9af07a", "#2a8a2a");
      p.disc(ox + 3.5, 5.5, 1.8, "#5ac84a"); p.disc(ox + 8.5, 5.5, 1.8, "#5ac84a"); p.set(ox + 3, 5, "#16121f"); p.set(ox + 8, 5, "#16121f");
      if (f) p.hline(ox + 5, 9, 3, "#1a5a1a"); else p.ellipse(ox + 6, 9, 1.4, 1.3, "#1a3a1a");
      p.hline(ox + 4, 12, 4, "#e83a3a");
    }
    p.vline(22, 1, 4, "#c8ff8a"); p.set(21, 5, "#c8ff8a"); p.set(23, 1, "#c8ff8a");
  });
}
// A cassette mixtape: dark shell, flame label, the reels turning (2 frames).
function tape(frame: number) {
  const f = frame & 1;
  return sprite(`frog:tape:${f}`, 17, 11, (p) => {
    p.rect(1, 1, 15, 9, "#2a2a3a"); p.hline(1, 1, 15, "#4a4a5a");
    p.rect(3, 2, 11, 3, "#ff8a2a"); p.set(5, 3, "#ffd25c"); p.set(6, 2, "#ffd25c"); p.set(9, 3, "#e83a1a"); p.set(11, 2, "#ffd25c"); p.set(12, 3, "#e83a1a");
    p.rect(4, 5, 9, 3, "#16121f");
    for (const x of [5, 11]) { p.disc(x, 6, 1.4, "#f6f6fa"); p.set(x + (f ? 1 : 0), f ? 6 : 5, "#5a5a6a"); p.set(x - (f ? 1 : 0), f ? 6 : 7, "#5a5a6a"); }
    p.hline(6, 8, 5, "#5a5a6a");
  });
}
// A little rain cloud with a smile (or, evolved, a dark storm cloud with a scowl); it puffs (2 frames).
function cloud(frame: number, storm: boolean) {
  const f = frame & 1;
  return sprite(`frog:cloud:${storm ? 1 : 0}:${f}`, 26, 15, (p) => {
    const [b, l, s] = storm ? ["#5a5a7a", "#8a8aa8", "#3a3a52"] : ["#c8d8ec", "#ffffff", "#8aa0c0"];
    p.ball(8, 8 + f * 0.5, 6, 4.5, b, l, s); p.ball(15, 6, 6.5, 5, b, l, s); p.ball(20, 9 - f * 0.5, 4.5, 3.5, b, l, s);
    p.hline(4, 12, 19, s);
    if (storm) { p.line(10, 6, 12, 7, "#16121f"); p.line(18, 6, 16, 7, "#16121f"); p.set(11, 8, "#16121f"); p.set(17, 8, "#16121f"); p.hline(12, 10, 4, "#16121f"); p.set(f ? 6 : 21, 13, "#ffe25c"); }
    else { p.set(11, 8, "#16121f"); p.set(17, 8, "#16121f"); p.set(12, 10, "#16121f"); p.hline(13, 11, 3, "#16121f"); p.set(16, 10, "#16121f"); p.set(10, 9, "#ffb0c8"); p.set(18, 9, "#ffb0c8"); }
  });
}
// A hailstone.
function hail() {
  return sprite("frog:hail", 8, 8, (p) => { p.ball(4, 4, 2.8, 2.8, "#e8faff", "#ffffff", "#7ab8e8"); p.set(3, 3, "#ffffff"); });
}
// Icon: the rain cloud with drops falling out of it.
function rainIcon() {
  return sprite("frog:rainicon", 24, 20, (p) => {
    p.ball(8, 7, 6, 4.5, "#c8d8ec", "#ffffff", "#8aa0c0"); p.ball(15, 5, 6.5, 5, "#c8d8ec", "#ffffff", "#8aa0c0"); p.ball(19, 8, 4, 3.5, "#c8d8ec", "#ffffff", "#8aa0c0");
    p.hline(4, 11, 18, "#8aa0c0"); p.set(11, 7, "#16121f"); p.set(16, 7, "#16121f"); p.hline(12, 9, 4, "#16121f");
    for (const [x, y] of [[6, 14], [11, 16], [16, 14], [20, 17], [8, 18]]) { p.vline(x, y, 2, "#5ab8ff"); p.set(x, y + 2, "#bfe8ff"); }
  });
}
// A backyard bug zapper: hook, black cage, glowing blue tube inside (2 frames of buzz).
function zapper(frame: number) {
  const f = frame & 1;
  return sprite(`frog:zapper:${f}`, 14, 22, (p) => {
    p.vline(7, 0, 3, "#8a8a96"); p.set(6, 0, "#8a8a96"); p.set(8, 1, "#8a8a96");
    p.rect(3, 3, 8, 2, "#3a3a46"); p.rect(3, 18, 8, 2, "#3a3a46");
    p.rect(4, 5, 6, 13, f ? "#5ad8ff" : "#3a9ae8"); p.vline(6, 5, 13, "#e8faff"); p.vline(7, 5, 13, f ? "#bff4ff" : "#7ad8ff");
    for (let x = 3; x <= 10; x += 2) p.vline(x, 5, 13, "#16121f");
    if (f) { p.set(1, 9, "#e8faff"); p.set(12, 13, "#e8faff"); p.set(0, 8, "#5ad8ff"); }
  });
}
// An auto-tuned note: a pair of beamed notes in electric cyan, a spark that flickers (2 frames).
function vnote(frame: number) {
  const f = frame & 1;
  return sprite(`frog:vnote:${f}`, 13, 12, (p) => {
    p.vline(4, 2, 7, "#5af0ff"); p.vline(10, 1, 7, "#5af0ff"); p.line(4, 2, 10, 1, "#5af0ff"); p.line(4, 3, 10, 2, "#c39bff");
    p.ball(2.5, 9, 2.2, 1.7, "#5af0ff", "#ffffff", "#2a8ab8"); p.ball(8.5, 8, 2.2, 1.7, "#5af0ff", "#ffffff", "#2a8ab8");
    p.set(f ? 12 : 0, f ? 4 : 5, "#ffffff"); p.set(f ? 11 : 1, f ? 5 : 4, "#c39bff");
  });
}

// ---------------------------------------------------------------- the pack
export const frog = {
  cls: "frog",
  skills: {
    frogspawn: { name: "Frogspawn", element: "toxic", cooldown: 4, damage: 12, icon: 330, sound: "frog-blip",
      describe: (n: number) => `Drop a wobbly clump of frogspawn. It hatches ${3 + Math.floor(n / 2)} tadpoles that wriggle after enemies for ${lv(n, 12, 3.8)} damage and a dose of poison.`,
      evo: { name: "Glow Up", text: "A tadpole that bites grows legs on the spot and hops on to slam two more enemies." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 220)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const sx = run.px - run.face * 10, sy = run.py + 4, n = 3 + Math.floor(s.level / 2) + st.multi;
        const hop = (x: number, y: number, left: number, done: Set<number>) => {
          const nx = run.nearest(x, y, 140, done, false);
          if (!nx) return;
          done.add(nx.id);
          k.junk(run, "frog-froglet", x, y - 6, nx.x >= x ? 1 : -1, 0, c.dmg * 1.2, "toxic", { sx: x, sy: y - 6, tx: nx.x, ty: nx.y, flight: 0.32, life: 1.3, spin: 0, land: (f) => {
            k.blast(run, f.tx!, f.ty!, 20 * st.area, f.damage, "toxic", { stun: 0.2 }, 90);
            k.impact(run, f.tx!, f.ty! - 3, 9, "toxic");
            if (left > 1) hop(f.tx!, f.ty!, left - 1, done);
          } });
        };
        k.junk(run, "frog-spawn", sx, sy - 4, 0, 0, 0, null, { inert: true, ghost: true, life: 0.5, spin: 0, tick: (g, dt) => {
          if (g.life > dt) return;
          g.life = 0;
          for (let i = 0; i < n; i++) {
            let tgt: Enemy | null = run.randomNear(sx, sy, 230);
            const a0 = (i / n) * Math.PI * 2;
            k.junk(run, "frog-tadpole", sx, sy - 6, Math.cos(a0) * 80, Math.sin(a0) * 80, c.dmg, "toxic", { r: 4, life: 2.6, ghost: true, tick: (q, dt2) => {
              if (!tgt || tgt.dead) tgt = run.randomNear(q.x, q.y, 200);
              if (!tgt) return;
              const dx = tgt.x - q.x, dy = tgt.y - tgt.r - q.y, d = Math.hypot(dx, dy) || 1, w = Math.sin(q.t * 18) * 60, k6 = Math.min(1, dt2 * 6);
              q.vx += ((dx / d) * 170 - (dy / d) * w - q.vx) * k6; q.vy += ((dy / d) * 170 + (dx / d) * w - q.vy) * k6;
            }, onHit: (e, q) => {
              run.dealDamage(e, q.damage, "toxic", { poison: q.damage * 0.4, knock: 30 });
              k.impact(run, e.x, e.y - e.r, 6, "toxic");
              if (c.evo) { hop(e.x, e.y, 2, new Set([e.id])); k.quip(run, e.x, e.y - e.r * 2 - 6, "GLOW UP", "#8cf05a", 0.15); }
            } });
          }
          k.impact(run, sx, sy - 2, 8, "toxic");
          k.quip(run, sx, sy - 24, "*blub blub*", "#c8e8b0", 0.5);
        } });
      } },
    dontlick: { name: "Don't Lick", element: "toxic", cooldown: 3, damage: 5, icon: 331, sound: "frog-beep",
      describe: (n: number) => `Your skin sweats bright poison. Enemies close to you take ${lv(n, 5, 1.6)} poison damage every half second and are marked to take 25% more damage. Every few seconds your colours flash and shove them back.`,
      evo: { name: "Neon Skin", text: "The aura doubles in size, and every flash flings toxic drops at the five nearest enemies outside it." },
      act: (k, c) => {
        const { run, s, st } = c;
        const R = (34 + s.level * 3) * st.area * (c.evo ? 2 : 1);
        s.data[0] = (s.data[0] ?? 0) - c.dt;
        if (s.data[0] <= 0) {
          s.data[0] = 0.5;
          run.eachEnemyNear(run.px, run.py, R + 20, (e) => {
            if (Math.hypot(e.x - run.px, e.y - run.py) > R + e.r) return;
            e.mark = run.time;
            run.dealDamage(e, c.dmg, "toxic", { poison: c.dmg * 0.3, quiet: true, noCrit: true });
          });
          // Poison-dart colours sweat off along the edge of the aura.
          const n = Math.round(R / 3), turn = run.time * 0.8;
          for (let i = 0; i < n && run.particles.length < 840; i++) {
            const a = turn + (i / n) * Math.PI * 2;
            run.particles.push({ x: run.px + Math.cos(a) * R, y: run.py - 4 + Math.sin(a) * R * 0.6, vx: -Math.sin(a) * 10, vy: Math.cos(a) * 6 - 8, life: 0.5, max: 0.5, color: DART[i % 4], size: 2, kind: "spark" });
          }
        }
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, R + 20)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        run.ring(run.px, run.py - 4, R, 240, c.dmg * 1.5, "toxic", "#ffd25c", { knock: 160, width: 4 });
        k.junk(run, "frog-sign", run.px, run.py - 44, 0, 0, 0, null, { inert: true, ghost: true, life: 0.7, spin: 0, tick: (q) => { q.x = run.px; q.y = run.py - 44 - Math.min(4, q.t * 20); } });
        k.quip(run, run.px, run.py - 56, "DON'T LICK", "#ffd25c", 0.3);
        if (!c.evo) return;
        const far: Enemy[] = [];
        run.eachEnemyNear(run.px, run.py, 260, (e) => { const d = Math.hypot(e.x - run.px, e.y - run.py); if (!e.dead && d > R && d < 240) far.push(e); });
        far.sort((a, b) => Math.hypot(a.x - run.px, a.y - run.py) - Math.hypot(b.x - run.px, b.y - run.py) || a.id - b.id);
        for (const e of far.slice(0, 5)) {
          const t = k.toward(run, e);
          k.junk(run, "frog-drop", c.px, c.py, t.x * 240, t.y * 240, c.dmg * 2, "toxic", { r: 4, life: 1.2, ghost: true, onHit: (o, q) => {
            run.dealDamage(o, q.damage, "toxic", { poison: q.damage * 0.5, knock: 40, kx: t.x, ky: t.y });
            o.mark = run.time;
            k.impact(run, o.x, o.y - o.r, 6, "toxic");
          } });
        }
      } },
    throatsac: { name: "Throat Sac", element: null, cooldown: 4, damage: 30, icon: 332, sound: "frog-croak", shieldPierce: 0.3,
      describe: (n: number) => `Puff your throat up like a balloon, then let out one enormous CROAK: a wall of sound in front of you for ${lv(n, 30, 9.6)} damage that knocks enemies flat and stuns them.`,
      evo: { name: "Echo Chamber", text: "The croak goes out all the way round, then echoes back in, dragging everyone toward you for a second hit." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 110 * st.area);
        if (!t0) { s.cd = 0.15; return; }
        s.cd = c.def.cooldown * st.haste;
        const range = (96 + s.level * 6) * st.area;
        k.junk(run, "frog-sac", run.px + run.face * 4, run.py - 11, run.face * 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, scale: 0.5, life: 0.45, tick: (b, dt) => {
          b.x = run.px + run.face * 4; b.y = run.py - 11; b.vx = run.face * 0.01; b.scale = 0.5 + b.t * 2.4;
          if (b.life > dt) return;
          b.life = 0;
          run.burst(b.x, b.y, "#e8f0a0", 6, 80, "shard");
          k.quip(run, run.px, run.py - 44, "RIBBIT!", "#c8ff8a", 1);
          run.shake = Math.min(1, run.shake + 0.25);
          if (c.evo) {
            run.ring(run.px, run.py - 6, range * 1.1, 300, c.dmg, null, "#c8ff8a", { knock: 260, width: 8, stun: 0.4, big: true });
            k.impact(run, run.px, run.py - 10, 26, "sound", true);
            run.later(0.45, () => {
              const R = range * 1.3;
              run.eachEnemyNear(run.px, run.py, R + 20, (e) => {
                const dx = run.px - e.x, dy = run.py - e.y, d = Math.hypot(dx, dy);
                if (d > R + e.r) return;
                if (!e.def.boss && !e.def.structure) run.col.move(e, dx * 0.45, dy * 0.45, e.r * 0.6);
                run.dealDamage(e, c.dmg * 0.7, null, { stun: 0.3, shieldPierce: 0.3 });
              });
              k.impact(run, run.px, run.py - 10, 22, "sound", true, "#e8ffb0");
              k.quip(run, run.px, run.py - 44, "...ribbit", "#c8ff8a", 0.8);
            });
            return;
          }
          const t = k.toward(run, t0), ang = Math.atan2(t.y, t.x);
          k.cone(run, ang, range, 1.5, c.dmg, null, { knock: 230, stun: 0.35, shieldPierce: 0.3 });
          run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.24, max: 0.24, color: "#c8ff8a", size: range, kind: "slash", angle: ang, arc: 1.5 });
          for (let i = 1; i <= 3; i++) k.impact(run, run.px + (Math.cos(ang) * range * i) / 3.5, run.py - 12 + (Math.sin(ang) * range * i) / 3.5, 8 + i * 4, "sound", i === 3);
        } });
      } },
    backupsingers: { name: "Backup Singers", element: null, cooldown: 9, damage: 12, icon: 333, sound: "frog-ooh",
      describe: (n: number) => `Two little frogs join you on stage for ${(6 + n * 0.5).toFixed(1)}s. They dance around you going "ooh" and throw notes at enemies for ${lv(n, 12, 3.8)} damage each.`,
      evo: { name: "Three-Part Harmony", text: "Three singers, and every third verse they hit the same note together: a ring of sound that stuns everything near you." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 220)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = c.evo ? 3 : 2, life = (6 + s.level * 0.5) * st.duration;
        let verse = 0;
        for (let h = 0; h < n; h++) {
          let shout = 0.4 + h * 0.25;
          k.junk(run, "frog-singer", run.px, run.py, 0, 0, 0, null, { inert: true, ghost: true, spin: 0, life, tick: (q, dt) => {
            const a = q.t * 2.2 + (h / n) * Math.PI * 2;
            q.x = run.px + Math.cos(a) * 30; q.y = run.py - 4 + Math.sin(a) * 13;
            shout -= dt;
            if (shout > 0) return;
            shout = 0.9;
            const e = run.nearest(q.x, q.y, 220, undefined, false);
            if (!e) return;
            const dx = e.x - q.x, dy = e.y - e.r - q.y, d = Math.hypot(dx, dy) || 1;
            q.vx = dx > 0 ? 0.01 : -0.01;
            k.junk(run, "frog-note", q.x, q.y - 6, (dx / d) * 200, (dy / d) * 200, c.dmg, null, { r: 5, life: 1.2, ghost: true, spin: 0, onHit: (o, w) => {
              run.dealDamage(o, w.damage, null, { knock: 60, kx: dx / d, ky: dy / d, stun: 0.1 });
              k.impact(run, o.x, o.y - o.r, 6, "sound");
            } });
            if (!c.evo || h !== 0) return;
            if (++verse % 3 !== 0) return;
            run.ring(run.px, run.py - 6, 84 * st.area, 240, c.dmg * 1.5, null, "#ffd25c", { stun: 0.5, knock: 140, width: 5 });
            k.impact(run, run.px, run.py - 10, 18, "sound", true, "#ffd25c");
            k.quip(run, run.px, run.py - 44, "AAAAH!", "#ffd25c", 0.8);
          } });
        }
        k.quip(run, run.px, run.py - 40, "OOH-OOH", "#c8ff8a", 0.6);
      } },
    mixtape: { name: "Fire Mixtape", element: "fire", cooldown: 3.5, damage: 20, icon: 334, sound: "frog-click",
      describe: (n: number) => `Hand out ${2 + Math.floor(n / 3)} copies of your mixtape. It's fire. Literally: each one bursts into flames where it lands for ${lv(n, 20, 6.4)} damage.`,
      evo: { name: "Straight Fire", text: "The tapes unspool as they land, and the burning tape strung between them scorches everything that crosses it." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 2 + Math.floor(s.level / 3) + st.multi, spots: { x: number; y: number }[] = [], keep = 2.4 * st.duration;
        const ribbon = () => {
          let burn = 0;
          const loop = spots.length >= 3 ? spots.concat([spots[0]]) : spots;
          k.junk(run, "", spots[0].x, spots[0].y, 0, 0, 0, null, { inert: true, ghost: true, life: keep, tick: (_, dt) => {
            burn -= dt;
            if (burn > 0) return;
            burn = 0.3;
            for (let i = 0; i + 1 < loop.length; i++) {
              const a = loop[i], b = loop[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
              k.lineHit(run, a.x, a.y - 8, (b.x - a.x) / len, (b.y - a.y) / len, len, 8, c.dmg * 0.4, "fire", { burn: c.dmg * 0.2, knock: 0, quiet: true });
              run.beams.push({ pts: [{ x: a.x, y: a.y - 4 }, { x: b.x, y: b.y - 4 }], life: 0.32, max: 0.32, color: "#ff8a2a", width: 1 });
              if (run.particles.length < 820) { const t = Math.random(); run.particles.push({ x: a.x + (b.x - a.x) * t, y: a.y - 4 + (b.y - a.y) * t, vx: 0, vy: -30, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? "#ffd25c" : "#ff5a2a", size: 2, kind: "ember" }); }
            }
          } });
        };
        for (let i = 0; i < n; i++) {
          const e = i === 0 ? t0 : run.randomNear(t0.x, t0.y, 100) ?? t0, tx = e.x + (i ? run.rng.range(-14, 14) : 0), ty = e.y + (i ? run.rng.range(-10, 10) : 0);
          k.toss(run, "frog-tape", tx, ty, c.dmg, "fire", 0.45 + i * 0.06, (b) => {
            k.blast(run, tx, ty, (24 + s.level) * st.area, b.damage, "fire", {}, 100);
            k.impact(run, tx, ty - 3, 13, "fire");
            k.quip(run, tx, ty - 28, run.rng.chance(0.5) ? "IT'S FIRE" : "STRAIGHT HEAT", "#ff8a2a", 0.15);
            if (!c.evo) return;
            k.junk(run, "frog-tape", tx, ty - 3, 1, 0, 0, null, { inert: true, ghost: true, life: keep, spin: 0 });
            spots.push({ x: tx, y: ty });
            if (spots.length === n) ribbon();
          }, { spin: 11 });
        }
      } },
    raindance: { name: "Rain Dance", element: "frost", cooldown: 6, damage: 8, icon: 335, sound: "frog-rain",
      describe: (n: number) => `Croak for rain. A little cloud drifts after the crowd for ${(3 + n * 0.3).toFixed(1)}s and pours ice-cold rain on everything under it: ${lv(n, 8, 2.6)} frost damage per tick, and soaked enemies slow down.`,
      evo: { name: "Hailstorm", text: "The cloud turns dark and pelts hailstones the size of golf balls; each one freezes what it lands on." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = (30 + s.level * 2) * st.area, life = (3 + s.level * 0.3) * st.duration;
        let cx = t0.x, cy = t0.y, tx = cx, ty = cy, re = 0.5, wet = 0, hailT = 0.3;
        k.quip(run, run.px, run.py - 40, "*croak croak*", "#bfe8ff", 0.6);
        k.junk(run, c.evo ? "frog-storm" : "frog-cloud", cx, cy - 46, 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life, tick: (q, dt) => {
          re -= dt;
          if (re <= 0) { re = 0.5; const e = k.crowd(run, cx, cy, 120); if (e) { tx = e.x; ty = e.y; } }
          const dx = tx - cx, dy = ty - cy, d = Math.hypot(dx, dy);
          if (d > 2) { const m = Math.min(d, 50 * dt); cx += (dx / d) * m; cy += (dy / d) * m; }
          q.x = cx; q.y = cy - 46 + Math.sin(q.t * 3) * 2;
          for (let j = 0; j < 3 && run.particles.length < 860; j++) run.particles.push({ x: cx + (Math.random() - 0.5) * R * 1.6, y: cy - 38, vx: -12, vy: 240, life: 0.15, max: 0.15, color: j ? "#7ad8ff" : "#e8faff", size: 1, kind: "spark" });
          wet -= dt;
          if (wet <= 0) {
            wet = 0.33;
            run.eachEnemyNear(cx, cy, R + 16, (e) => {
              if (Math.hypot(e.x - cx, (e.y - cy) * 1.4) > R + e.r) return;
              run.dealDamage(e, c.dmg, "frost", { slow: 0.45, slowT: 0.6, noCrit: true, quiet: true });
            });
            if (run.particles.length < 840) for (let j = 0; j < 3; j++) run.particles.push({ x: cx + (Math.random() - 0.5) * R * 1.4, y: cy + (Math.random() - 0.5) * R * 0.6, vx: 0, vy: -10, life: 0.25, max: 0.25, color: "#bfe8ff", size: 3, kind: "ring" });
          }
          if (!c.evo) return;
          hailT -= dt;
          if (hailT > 0) return;
          hailT = 0.3;
          const hx = cx + run.rng.range(-R, R), hy = cy + run.rng.range(-R * 0.6, R * 0.6);
          k.dropOn(run, "frog-hail", hx, hy, c.dmg * 1.5, "frost", 0.35, (b) => {
            k.blast(run, hx, hy, 14 * st.area, b.damage, "frost", { freeze: 0.5 }, 40);
            k.impact(run, hx, hy - 2, 7, "ice");
          }, { spin: 0 });
        } });
      } },
    bugzapper: { name: "Bug Zapper", element: "volt", cooldown: 9, damage: 10, icon: 336, sound: "frog-zzt",
      describe: (n: number) => `Hang up a backyard bug zapper for ${(5 + n * 0.4).toFixed(1)}s. Its blue glow draws enemies in from ${70 + n * 4} px away, and anything that gets close is zapped for ${lv(n, 10, 3.2)} damage. Frogs love these.`,
      evo: { name: "Porch Light", text: "The zapper hangs over your head and goes where you go: it stops pulling, zaps whatever comes close and arcs to three enemies every second." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 220)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const life = (5 + s.level * 0.4) * st.duration, R = (70 + s.level * 4) * st.area;
        const at = ahead(run, 34, 220); let zx = run.px + at.x, zy = run.py + at.y, zap = 0, arc = 0.6;
        k.quip(run, zx, zy - 40, "BZZZZ", "#5ad8ff", 0.5);
        k.junk(run, "frog-zapper", zx, zy - 20, 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life, tick: (q, dt) => {
          if (c.evo) { zx = run.px; zy = run.py; q.x = run.px; q.y = run.py - 46; }
          else { q.y = zy - 20 + Math.sin(q.t * 2) * 1.5; k.drag(run, zx, zy, R, 46, dt); }
          zap -= dt;
          if (zap <= 0) {
            zap = 0.3;
            run.eachEnemyNear(zx, zy, 44 * st.area, (e) => {
              if (Math.hypot(e.x - zx, e.y - zy) > 26 * st.area + e.r) return;
              run.dealDamage(e, c.dmg, "volt", { stun: 0.12, quiet: true });
              if (Math.random() < 0.6) run.beams.push({ pts: [{ x: q.x, y: q.y + 4 }, { x: e.x, y: e.y - e.r }], life: 0.08, max: 0.08, color: "#5ad8ff", width: 1, jag: 2 });
              if (Math.random() < 0.1) k.quip(run, e.x, e.y - e.r * 2 - 4, "ZZT", "#5ad8ff", 1);
            });
          }
          if (Math.random() < 0.2 && run.particles.length < 820) run.particles.push({ x: q.x + (Math.random() - 0.5) * 8, y: q.y + (Math.random() - 0.5) * 12, vx: 0, vy: 0, life: 0.1, max: 0.1, color: "#e8faff", size: 1, kind: "spark" });
          if (!c.evo) return;
          arc -= dt;
          if (arc > 0) return;
          arc = 1;
          const skip = new Set<number>();
          for (let j = 0; j < 3; j++) {
            const e = run.nearest(run.px, run.py, 150, skip, false);
            if (!e) break;
            skip.add(e.id);
            run.dealDamage(e, c.dmg * 1.8, "volt", { stun: 0.3 });
            run.beams.push({ pts: [{ x: q.x, y: q.y + 4 }, { x: e.x, y: e.y - e.r }], life: 0.16, max: 0.16, color: "#5ad8ff", width: 2, jag: 4 });
            k.impact(run, e.x, e.y - e.r, 7, "volt", false, "#5ad8ff");
          }
        } });
      } },
    autotune: { name: "Auto-Tune", element: "volt", cooldown: 2.2, damage: 13, icon: 337, sound: "frog-tune",
      describe: (n: number) => `Sing ${2 + Math.floor(n / 2)} perfectly corrected notes. They snap from pitch to pitch straight into enemies for ${lv(n, 13, 4.2)} damage each and a little shock.`,
      evo: { name: "Robot Choir", text: "Every note that lands splits into a three-note chord that jumps on to new enemies." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 230)) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const sing = (x: number, y: number, first: Enemy | null, dmg: number, lead: boolean, skip?: Set<number>) => {
          let tgt = first, step = 0;
          k.junk(run, "frog-vnote", x, y, 0, -120, dmg, "volt", { r: 5, life: 1.6, ghost: true, spin: 0, scale: lead ? 1 : 0.75, tick: (q, dt) => {
            if (Math.random() < 0.3 && run.particles.length < 840) run.particles.push({ x: q.x, y: q.y, vx: 0, vy: 0, life: 0.2, max: 0.2, color: Math.random() < 0.5 ? "#5af0ff" : "#c39bff", size: 1, kind: "spark" });
            step -= dt;
            if (step > 0) return;
            // Pitch-corrected: the path snaps to the nearest eighth of a turn.
            step = 0.07;
            if (!tgt || tgt.dead) tgt = run.nearest(q.x, q.y, 240, skip, false);
            if (!tgt) return;
            const a = Math.atan2(tgt.y - tgt.r - q.y, tgt.x - q.x), snap = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
            q.vx = Math.cos(snap) * 230; q.vy = Math.sin(snap) * 230;
          }, onHit: (e, q) => {
            run.dealDamage(e, q.damage, "volt", { stun: 0.15, knock: 30 });
            k.impact(run, e.x, e.y - e.r, 6, "volt", false, "#5af0ff");
            if (!c.evo || !lead) return;
            const sk = new Set([e.id]);
            for (let j = 0; j < 3; j++) {
              const nx = run.nearest(e.x, e.y, 160, sk, false);
              if (!nx) break;
              sk.add(nx.id);
              sing(e.x, e.y - e.r, nx, q.damage * 0.5, false, sk);
            }
          } });
        };
        const n = 2 + Math.floor(s.level / 2) + st.multi;
        for (let i = 0; i < n; i++) run.later(i * 0.09, () => sing(run.px, run.py - 20, null, c.dmg, true));
        k.quip(run, run.px, run.py - 40, "LA-LA-LA", "#5af0ff", 0.3);
      } },
  },
  art: {
    "frog-spawn": spawn, "frog-tadpole": tadpole, "frog-froglet": froglet, "frog-sign": () => sign(), "frog-drop": () => drop(),
    "frog-sac": () => sac(), "frog-singer": singer, "frog-note": () => note(), "frog-tape": tape,
    "frog-cloud": (f) => cloud(f, false), "frog-storm": (f) => cloud(f, true), "frog-hail": () => hail(), "frog-zapper": zapper, "frog-vnote": vnote,
  },
  icons: {
    330: () => [spawn(0), 4, 6],
    331: () => [sign(), 4, 4],
    332: () => [sacIcon(), 1, 2],
    333: () => [singersIcon(), 0, 4],
    334: () => [tape(0), 3, 6],
    335: () => [rainIcon(), 0, 2],
    336: () => [zapper(1), 5, 1],
    337: () => [vnote(0), 5, 6],
  },
  sounds: {
    "frog-blip": (a, r) => { [0, 0.06, 0.12, 0.18].forEach((d, i) => a.tone((500 + i * 150) * r, 900 + i * 150, 0.05, 0.025, "sine", d)); },
    "frog-beep": (a, r) => { [0, 0.12].forEach((d) => a.tone(1000 * r, 1000, 0.07, 0.02, "square", d)); a.hiss(0.1, 0.03, 4000, 0.22); },
    "frog-croak": (a, r) => { [0, 0.09, 0.18].forEach((d) => a.tone(110 * r, 80, 0.07, 0.07, "sawtooth", d)); a.tone(55 * r, 45, 0.3, 0.08, "sine", 0.25); },
    "frog-ooh": (a, r) => { a.tone(523 * r, 523, 0.35, 0.025, "sine"); a.tone(659 * r, 659, 0.35, 0.02, "sine"); a.tone(784 * r, 740, 0.4, 0.015, "triangle", 0.3); },
    "frog-click": (a, r) => { a.tone(1800 * r, 1700, 0.02, 0.04, "square"); a.tone(1200 * r, 1100, 0.02, 0.04, "square", 0.05); a.hiss(0.2, 0.04, 2500, 0.08); },
    "frog-rain": (a, r) => { a.tone(90 * r, 70, 0.12, 0.06, "sawtooth"); for (let i = 0; i < 6; i++) a.hiss(0.02, 0.04, 5000 + i * 300, 0.1 + i * 0.05); },
    "frog-zzt": (a, r) => { a.tone(60 * r, 60, 0.4, 0.04, "sawtooth"); a.hiss(0.08, 0.08, 9000, 0.15); a.tone(3000 * r, 500, 0.08, 0.02, "square", 0.15); },
    "frog-tune": (a, r) => { [440, 494, 554, 659, 587].forEach((f, i) => a.tone(f * r, f * r, 0.06, 0.025, "square", i * 0.06)); },
  },
} satisfies Pack;
