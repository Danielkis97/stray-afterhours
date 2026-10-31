import { lv, sprite, type Pack } from "./api";
import type { Enemy } from "../game/types";

// Ronin, part 2 (owner 29.10.: 16 own skills per Stray): half wandering swordsman, half bear in the city.
// A bear hug, a toothpick and a shaved-ice katana for the ronin; a stolen grill, the bins, ice fishing, static
// fur and a crashing stock chart for the bear who moved downtown.

const SYRUP = ["#ff5a7a", "#5ad8ff", "#8cf05a", "#ffffff", "#e8faff"];
const GARBAGE = ["#8cf05a", "#e8e0c0", "#c8a040", "#6a8a9a", "#a86a3a"];

// ---------------------------------------------------------------- sprites
// Two furry arms closing in a hug: open (0), closing (1), shut with the paws overlapping (2).
function arms(frame: number) {
  const f = frame < 1 ? 0 : frame < 3 ? 1 : 2;
  return sprite(`bear:arms:${f}`, 32, 16, (p) => {
    const reach = [12, 7, 2][f];
    for (const side of [-1, 1]) {
      const sx = 16 + side * 13, ex = 16 + side * reach;
      p.line(sx, 4, ex, 10, "#7a4a2a", 4);
      p.line(sx, 3, ex, 9, "#a8703e", 2);
      p.ball(ex, 10, 3.2, 2.8, "#6a3e22", "#8a5a3a", "#4a2a16");
      p.set(ex - side, 11, "#f0c8a0"); p.set(ex, 12, "#f0c8a0"); p.set(ex + side, 11, "#f0c8a0");
    }
  });
}
// A chunky pixel heart that pops up over whoever gets hugged.
function heart() {
  return sprite("bear:heart", 11, 10, (p) => {
    p.disc(3.5, 3.5, 2.6, "#ff4a7a"); p.disc(7.5, 3.5, 2.6, "#ff4a7a");
    p.poly([[1, 4], [10, 4], [5.5, 9]], "#ff4a7a");
    p.set(3, 2, "#ffffff"); p.set(2, 3, "#ffc0d0"); p.hline(6, 7, 2, "#c82a5a");
  });
}
// A chewed toothpick flying point first (to the right).
function pick() {
  return sprite("bear:pick", 15, 5, (p) => {
    p.hline(2, 2, 10, "#e8c890"); p.hline(3, 3, 8, "#b08a50"); p.set(12, 2, "#f6e0b0"); p.set(13, 2, "#d8b880");
    p.set(1, 1, "#c8a060"); p.set(1, 3, "#c8a060"); p.set(2, 1, "#e8c890");
  });
}
// A splinter: a short sharp shard of the toothpick.
function splinter() {
  return sprite("bear:splinter", 8, 4, (p) => { p.hline(1, 1, 5, "#e8c890"); p.hline(2, 2, 3, "#b08a50"); p.set(6, 1, "#f6e0b0"); });
}
// Icon: three toothpicks fanned out, chewed ends frayed.
function pickIcon() {
  return sprite("bear:pickicon", 20, 18, (p) => {
    for (const [x0, y0, x1, y1] of [[2, 15, 16, 3], [4, 16, 18, 8], [1, 10, 14, 1]]) {
      p.line(x0, y0, x1, y1, "#b08a50", 2); p.line(x0, y0 - 1, x1, y1 - 1, "#f0d8a0");
      p.set(x0 - 1, y0 + 1, "#c8a060"); p.set(x0, y0 + 1, "#8a6a3a");
    }
  });
}
// A red-and-white fishing bobber that bobs on the water (2 frames).
function bobber(frame: number) {
  const f = frame & 1;
  return sprite(`bear:bobber:${f}`, 9, 13, (p) => {
    const y = 6 + f;
    p.vline(4, y - 5, 3, "#3a3a46");
    p.ball(4, y + 1, 3, 3, "#f6f6fa", "#ffffff", "#b8bccc");
    p.poly([[1, y], [8, y], [7, y - 3], [2, y - 3]], "#e83a3a"); p.set(2, y - 2, "#ff8a8a");
    p.hline(1, y, 7, "#e83a3a");
  });
}
// A big pike frozen stiff, leaping (faces right): icy scales, frosted fins, an angry underbite.
function pike(frame: number) {
  const f = frame & 1;
  return sprite(`bear:pike:${f}`, 30, 14, (p) => {
    p.poly([[1, 2 + f], [7, 7], [1, 12 - f]], "#4a8ab8");
    p.ellipse(16, 7, 11, 4.5, "#6aa8d0"); p.ellipse(16, 6, 10, 2.5, "#a8e0ff"); p.hline(7, 9, 18, "#3a7aa8");
    for (let x = 9; x < 24; x += 3) p.set(x, 7, "#e8faff");
    p.poly([[12, 2], [17, 0], [19, 3]], "#4a8ab8"); p.poly([[14, 11], [18, 13], [19, 10]], "#4a8ab8");
    p.set(24, 5, "#16121f"); p.set(24, 4, "#ffffff"); p.line(27, 8, 25, 8, "#16121f"); p.set(27, 7, "#e8faff"); p.set(26, 9, "#e8faff");
  });
}
// Icon: a hole cut in the ice, a fishing line and the bobber floating in it.
function holeIcon() {
  return sprite("bear:holeicon", 22, 18, (p) => {
    p.ellipse(11, 12, 10, 5, "#bfe8ff"); p.ellipse(11, 11, 9, 3.5, "#e8faff");
    p.ellipse(11, 12, 6, 3, "#1a3a5a"); p.ellipse(11, 13, 5, 2, "#2a5a8a");
    p.line(20, 0, 12, 9, "#d8d8e8");
    p.ball(12, 11, 2.2, 2, "#f6f6fa", "#ffffff", "#b8bccc"); p.hline(10, 10, 5, "#e83a3a"); p.hline(11, 9, 3, "#e83a3a");
    p.set(4, 10, "#ffffff"); p.set(17, 14, "#ffffff");
  });
}
// A block of clear ice: bright top face, cyan front, dark right side, a crack.
function iceBlock() {
  return sprite("bear:iceblock", 16, 16, (p) => {
    p.poly([[1, 4], [10, 4], [14, 1], [5, 1]], "#e8faff");
    p.rect(1, 4, 10, 10, "#7ad8ff"); p.poly([[11, 4], [14, 1], [14, 11], [11, 14]], "#3a9ad8");
    p.vline(1, 4, 10, "#bff0ff"); p.line(4, 6, 7, 10, "#e8faff"); p.set(8, 11, "#e8faff"); p.set(3, 12, "#5ab8e8");
    p.set(6, 2, "#ffffff");
  });
}
// Icon: a paper cone heaped with shaved ice, red and blue syrup running down.
function coneIcon() {
  return sprite("bear:coneicon", 16, 20, (p) => {
    p.poly([[2, 9], [14, 9], [8, 19]], "#f6f0e0"); p.line(4, 10, 8, 18, "#d8d0c0"); p.line(11, 10, 9, 15, "#d8d0c0");
    p.ball(8, 7, 6.5, 5, "#e8faff", "#ffffff", "#9ad8f0");
    p.ellipse(5, 6, 3, 2.5, "#ff4a6a"); p.ellipse(11, 7, 3, 2, "#3ab8ff"); p.set(4, 9, "#ff4a6a"); p.set(4, 10, "#ff4a6a"); p.set(12, 9, "#3ab8ff");
    p.set(6, 3, "#ffffff"); p.set(9, 4, "#ffffff");
  });
}
// A stolen kettle grill on three legs: sausages on the grate, coals flickering (4 frames; legs waddle on odd frames).
function grill(frame: number) {
  const f = frame & 3;
  return sprite(`bear:grill:${f}`, 20, 20, (p) => {
    const lg = f & 1;
    p.line(5, 13, 3 - lg, 19, "#3a3a46"); p.line(15, 13, 17 + lg, 19, "#3a3a46"); p.line(10, 14, 10, 19 - lg, "#3a3a46");
    const pts: number[][] = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; pts.push([10 + Math.cos(a) * 8, 8 + Math.sin(a) * 6]); }
    p.poly(pts, "#2a2a36"); p.line(4, 11, 8, 13, "#4a4a5a"); p.set(14, 12, "#16121f");
    // Flames licking up between the bars.
    for (let i = 0; i < 4; i++) { const x = 4 + i * 4 + ((f + i) & 1); p.vline(x, 5 - ((f + i) % 3), 3, i % 2 ? "#ff8a2a" : "#ffd25c"); p.set(x, 7, "#ff5a2a"); }
    p.hline(2, 8, 17, "#c8ccd8");
    p.rect(4, 6, 5, 2, "#a8442a"); p.hline(4, 6, 5, "#d8704a"); p.rect(11, 6, 5, 2, "#a8442a"); p.hline(11, 6, 5, "#d8704a"); p.set(6, 7, "#5a1a10"); p.set(13, 7, "#5a1a10");
    p.hline(2, 8, 17, "#e8ecf4");
  });
}
// A sizzling sausage with grill marks.
function sausage() {
  return sprite("bear:sausage", 12, 7, (p) => {
    p.ball(6, 3, 4.6, 2.3, "#b8502a", "#e8805a", "#7a2a14");
    p.set(4, 2, "#5a1a10"); p.set(5, 3, "#5a1a10"); p.set(7, 2, "#5a1a10"); p.set(8, 3, "#5a1a10"); p.set(3, 2, "#ffc0a0");
  });
}
// The grill lid, blown off in the flare-up.
function lid() {
  return sprite("bear:lid", 18, 9, (p) => {
    const pts: number[][] = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; pts.push([9 + Math.cos(a) * 8, 7 + Math.sin(a) * 5]); }
    p.poly(pts, "#2a2a36"); p.hline(1, 7, 17, "#4a4a5a"); p.rect(8, 0, 2, 2, "#c8ccd8"); p.set(5, 4, "#5a5a6a");
  });
}
// A striped sock crackling with static (2 frames of sparks).
function sock(frame: number) {
  const f = frame & 1;
  return sprite(`bear:sock:${f}`, 14, 15, (p) => {
    p.rect(3, 1, 5, 9, "#f6f6fa"); p.poly([[3, 9], [8, 9], [11, 12], [10, 14], [4, 14], [3, 12]], "#f6f6fa");
    p.hline(3, 1, 5, "#e83a3a"); p.hline(3, 3, 5, "#e83a3a"); p.hline(3, 6, 5, "#3a6ad0");
    p.rect(8, 12, 3, 2, "#e83a3a"); p.vline(7, 2, 8, "#c8ccd8");
    const sp = "#ffe25c";
    if (f) { p.set(10, 2, sp); p.set(11, 3, sp); p.set(12, 2, sp); p.set(1, 12, sp); p.set(0, 13, sp); }
    else { p.set(10, 5, sp); p.set(11, 4, sp); p.set(12, 5, sp); p.set(1, 7, sp); p.set(0, 6, sp); }
  });
}
// A metal trash can lying on its side (rolls with spin): ribbed body, the lid end, a fishbone poking out.
function binSide() {
  return sprite("bear:bin", 18, 13, (p) => {
    p.rect(1, 2, 13, 9, "#8a90a0"); p.hline(1, 2, 13, "#c8ccd8"); p.hline(1, 10, 13, "#5a6070");
    for (let x = 3; x < 14; x += 3) p.vline(x, 3, 7, "#6a7080");
    p.ellipse(15, 6.5, 2.2, 5.5, "#a8aebc"); p.vline(16, 3, 7, "#d8dce8");
    p.line(0, 4, 0, 8, "#5a6070");
    p.line(15, 1, 17, 0, "#efe6d0"); p.set(16, 0, "#efe6d0");
  });
}
// Icon: an upright bin with the lid knocked askew, a fishbone and a banana peel hanging out, stink lines.
function binIcon() {
  return sprite("bear:binicon", 18, 20, (p) => {
    p.rect(3, 7, 12, 12, "#8a90a0"); p.vline(3, 7, 12, "#c8ccd8"); p.vline(14, 7, 12, "#5a6070");
    for (let x = 6; x < 14; x += 3) p.vline(x, 8, 10, "#6a7080");
    p.poly([[1, 6], [14, 2], [15, 4], [2, 8]], "#a8aebc"); p.line(1, 6, 14, 2, "#d8dce8"); p.rect(7, 3, 3, 1, "#5a6070");
    p.line(10, 6, 14, 6, "#efe6d0"); p.set(11, 5, "#efe6d0"); p.set(12, 7, "#efe6d0"); p.set(15, 6, "#efe6d0");
    p.line(4, 7, 3, 10, "#ffd25c"); p.set(5, 7, "#ffd25c");
    p.set(15, 9, "#8cf05a"); p.set(16, 8, "#8cf05a"); p.set(16, 10, "#8cf05a"); p.set(1, 11, "#8cf05a"); p.set(0, 12, "#8cf05a");
  });
}
// The crash arrow: a fat red down-arrow.
function crashArrow() {
  return sprite("bear:arrow", 13, 15, (p) => {
    p.rect(4, 1, 5, 7, "#e83a4a"); p.vline(4, 1, 7, "#ff8a8a");
    p.poly([[1, 7], [12, 7], [6.5, 14]], "#e83a4a"); p.set(3, 8, "#ff8a8a");
  });
}
// Icon: a trading screen with bear ears, a red line crashing to the bottom.
function chartIcon() {
  return sprite("bear:charticon", 22, 20, (p) => {
    p.disc(4, 3, 2.5, "#7a4a2a"); p.disc(18, 3, 2.5, "#7a4a2a"); p.set(4, 3, "#c89a6a"); p.set(18, 3, "#c89a6a");
    p.rect(1, 4, 20, 14, "#3a3a4e"); p.rect(2, 5, 18, 12, "#101826");
    for (let x = 4; x < 20; x += 4) p.vline(x, 5, 12, "#1a2a3a");
    p.line(3, 6, 7, 10, "#ff3a4a"); p.line(7, 10, 10, 8, "#ff3a4a"); p.line(10, 8, 15, 14, "#ff3a4a"); p.line(15, 14, 17, 13, "#ff3a4a");
    p.poly([[15, 12], [19, 16], [19, 12]], "#ff3a4a");
    p.rect(9, 18, 4, 1, "#3a3a4e");
  });
}
// Icon: a big hug, two arms around a pink heart.
function hugIcon() {
  return sprite("bear:hugicon", 22, 18, (p) => {
    p.disc(8, 6, 3, "#ff4a7a"); p.disc(13, 6, 3, "#ff4a7a"); p.poly([[5, 7], [16, 7], [10.5, 13]], "#ff4a7a"); p.set(7, 5, "#ffffff");
    p.line(1, 2, 4, 14, "#7a4a2a", 3); p.line(20, 2, 17, 14, "#7a4a2a", 3);
    p.line(4, 14, 11, 16, "#7a4a2a", 3); p.line(17, 14, 11, 16, "#8a5a3a", 3);
    p.set(10, 16, "#f0c8a0"); p.set(12, 16, "#f0c8a0");
  });
}

// ---------------------------------------------------------------- the pack
export const bear = {
  cls: "bear",
  skills: {
    bearhug: { name: "Bear Hug", element: null, cooldown: 5, damage: 30, icon: 310, sound: "bear-hug", shieldPierce: 0.5,
      describe: (n: number) => `Wrap up to ${2 + Math.floor(n / 2)} enemies close by in a big warm hug: they get pulled in, held still and squeezed for ${lv(n, 30, 9.6)} damage, then shoved away.`,
      evo: { name: "Group Hug", text: "Everyone around you gets dragged into one big hug and squeezed twice; the last squeeze pops the whole pile outward." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 46 * st.area, undefined, false)) { s.cd = 0.2; return; }
        const R = (c.evo ? 100 : 62) * st.area, max = c.evo ? 40 : 2 + Math.floor(s.level / 2) + st.multi;
        const got: Enemy[] = [];
        run.eachEnemyNear(run.px, run.py, R + 20, (e) => { if (!e.dead && !e.def.structure && Math.hypot(e.x - run.px, e.y - run.py) < R + e.r) got.push(e); });
        if (!got.length) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        got.sort((a, b) => Math.hypot(a.x - run.px, a.y - run.py) - Math.hypot(b.x - run.px, b.y - run.py) || a.id - b.id);
        const hug = got.slice(0, max), hold = c.evo ? 0.7 : 0.45;
        run.castT = 0.3;
        k.quip(run, run.px, run.py - 42, c.evo ? "GROUP HUG!" : "C'MERE!", "#ffb0c8", 1);
        const squeeze = (last: boolean) => {
          hug.forEach((e, i) => {
            if (e.dead) return;
            const dx = e.x - run.px, dy = e.y - run.py, d = Math.hypot(dx, dy) || 1;
            run.dealDamage(e, last ? c.dmg : c.dmg * 0.6, null, last ? { knock: 220, kx: dx / d, ky: dy / d, stun: 0.5, shieldPierce: 0.5 } : { stun: 0.4, shieldPierce: 0.5 });
            if (i >= 4) return;
            k.impact(run, e.x, e.y - e.r, 6, "blunt", false, "#ffb0c8");
            k.junk(run, "bear-heart", e.x, e.y - e.r * 2 - 4, 0, -34, 0, null, { inert: true, ghost: true, life: 0.6, spin: 0 });
          });
          run.shake = Math.min(1, run.shake + 0.15);
        };
        let mid = false;
        k.junk(run, "bear-arms", run.px, run.py - 12, 0, 0, 0, null, { inert: true, ghost: true, life: hold, spin: 0, tick: (a, dt) => {
          a.x = run.px; a.y = run.py - 12;
          for (const e of hug) {
            if (e.dead) continue;
            e.stun = Math.max(e.stun, 0.12);
            const dx = run.px - e.x, dy = run.py - e.y, d = Math.hypot(dx, dy) || 1, gap = d - (e.r + 9);
            if (gap > 0) run.col.move(e, (dx / d) * gap * Math.min(1, dt * 12) * (e.def.boss ? 0.15 : 1), (dy / d) * gap * Math.min(1, dt * 12) * (e.def.boss ? 0.15 : 1), e.r * 0.6);
          }
          if (c.evo && !mid && a.t > hold / 2) { mid = true; squeeze(false); }
          if (a.life > dt) return;
          a.life = 0;
          squeeze(true);
          if (c.evo) { run.ring(run.px, run.py - 6, R, 300, c.dmg * 0.5, null, "#ffb0c8", { knock: 260, width: 6, smash: true }); k.impact(run, run.px, run.py - 10, 24, "blunt", true, "#ffb0c8"); }
        } });
      } },
    toothpick: { name: "Toothpick", element: null, cooldown: 1.8, damage: 14, icon: 311, sound: "bear-ptoo", shieldPierce: 0.3,
      describe: (n: number) => `Spit ${1 + Math.floor(n / 3)} toothpick${n >= 3 ? "s" : ""} you've been chewing on. They fly fast and pierce ${1 + Math.floor(n / 2)} enem${n >= 2 ? "ies" : "y"} for ${lv(n, 14, 4.5)} damage. Very cool, very rude.`,
      evo: { name: "Splinters", text: "Toothpicks stay stuck in whatever they hit, and a second later each one bursts into a spray of splinters." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 230);
        if (!t0) { s.cd = 0.15; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 1 + Math.floor(s.level / 3) + st.multi, t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        for (let i = 0; i < n; i++) run.later(i * 0.08, () => {
          const a = base + (i - (n - 1) / 2) * 0.12, ux = Math.cos(a), uy = Math.sin(a);
          k.junk(run, "bear-pick", run.px + run.face * 6, run.py - 16, ux * 430, uy * 430, c.dmg, null, { r: 4, pierce: 1 + Math.floor(s.level / 2), life: 0.7, onHit: (e, p) => {
            run.dealDamage(e, p.damage, null, { knock: 50, kx: ux, ky: uy, shieldPierce: 0.3 });
            k.impact(run, e.x, e.y - e.r, 5, "blade");
            if (!c.evo) return;
            // Stuck in: a second later it bursts into splinters wherever the enemy is now.
            run.later(1, () => {
              const x = e.x, y = e.y - e.r;
              k.impact(run, x, y, 7, "bone", false, "#e8c890");
              for (let j = 0; j < 5; j++) {
                const b = (j / 5) * Math.PI * 2 + run.rng.range(0, 0.6), bx = Math.cos(b), by = Math.sin(b);
                k.junk(run, "bear-splinter", x, y, bx * 260, by * 260, p.damage * 0.4, null, { r: 3, life: 0.35, ghost: true, onHit: (o, q) => {
                  run.dealDamage(o, q.damage, null, { knock: 30, kx: bx, ky: by, shieldPierce: 0.3 });
                } });
              }
            });
          } });
          if (run.particles.length < 840) run.particles.push({ x: run.px + run.face * 8, y: run.py - 16, vx: ux * 40, vy: uy * 40 + 10, life: 0.25, max: 0.25, color: "#e8faff", size: 1, kind: "spark" });
        });
        k.quip(run, run.px, run.py - 36, "*ptoo*", "#e8c890", 0.25);
      } },
    icefishing: { name: "Ice Fishing", element: "frost", cooldown: 6, damage: 36, icon: 312, sound: "bear-crack",
      describe: (n: number) => `Cast a bobber into the crowd and cut a ring in the ice around it. A moment later the ice gives way: ${lv(n, 36, 11.5)} damage to everything on it, pulled toward the hole and frozen.`,
      evo: { name: "Big Catch", text: "A huge frozen pike leaps out of the hole and belly-flops onto the next crowd, freezing that one too." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const x = t0.x, y = t0.y, R = (34 + s.level * 3) * st.area;
        k.toss(run, "bear-bobber", x, y, c.dmg, "frost", 0.45, () => {
          run.telegraphs.push({ x, y, r: R, t: 0, max: 0.8, color: "#bfe8ff" });
          k.quip(run, x, y - 24, "*plop*", "#bfe8ff", 0.5);
          k.junk(run, "bear-bobber", x, y - 3, 0, 0, 0, null, { inert: true, ghost: true, life: 0.8, spin: 0, tick: (b, dt) => {
            // The katana cuts the ring: a glint runs round the circle.
            const a = b.t * 9;
            if (run.particles.length < 840) for (let j = 0; j < 2; j++) run.particles.push({ x: x + Math.cos(a + j * Math.PI) * R, y: y + Math.sin(a + j * Math.PI) * R * 0.7, vx: 0, vy: -12, life: 0.3, max: 0.3, color: j ? "#bfe8ff" : "#ffffff", size: 2, kind: "spark" });
            if (b.life > dt) return;
            b.life = 0;
            run.eachEnemyNear(x, y, R + 20, (e) => {
              const d = Math.hypot(e.x - x, e.y - y);
              if (d > R + e.r) return;
              if (!e.def.boss && !e.def.structure) run.col.move(e, (x - e.x) * 0.45, (y - e.y) * 0.45, e.r * 0.6);
              run.dealDamage(e, c.dmg, "frost", { freeze: 0.8 + s.level * 0.05 });
            });
            k.impact(run, x, y - 2, R * 0.7, "ice", true);
            k.quip(run, x, y - 30, "CRACK!", "#e8faff", 0.8);
            if (!c.evo) return;
            // Big Catch: the pike leaps out and flops onto the next crowd.
            const nx = k.crowd(run, x, y, 220), tx = nx ? nx.x : x + run.rng.range(-70, 70), ty = nx ? nx.y : y + run.rng.range(-40, 40);
            k.junk(run, "bear-pike", x, y - 4, tx >= x ? 1 : -1, 0, c.dmg * 1.5, "frost", { sx: x, sy: y - 4, tx, ty, flight: 0.6, life: 1.6, spin: 0, scale: 1.2, land: (f) => {
              k.blast(run, tx, ty, R * 0.9, f.damage, "frost", { freeze: 1 }, 160);
              k.impact(run, tx, ty - 4, R * 0.6, "ice", true);
              k.quip(run, tx, ty - 32, "BIG CATCH!", "#bfe8ff", 0.8);
              k.junk(run, "bear-pike", tx, ty - 2, tx >= x ? 1 : -1, 0, 0, null, { inert: true, ghost: true, life: 0.7, spin: 0, scale: 1.2 });
            } });
          } });
        }, { spin: 0 });
      } },
    shavedice: { name: "Shaved Ice", element: "frost", cooldown: 3.2, damage: 12, icon: 313, sound: "bear-shave",
      describe: (n: number) => `Shave a block of ice with your katana: three quick sprays of frost flakes in front of you, ${lv(n, 12, 3.8)} damage each, slowing hard. Syrup not included.`,
      evo: { name: "Ice Block Kick", text: "After shaving, you kick the whole block forward: it slides through the crowd freezing everything and shatters at the end." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 100 * st.area);
        if (!t0) { s.cd = 0.15; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), ang = Math.atan2(t.y, t.x), ux = Math.cos(ang), uy = Math.sin(ang), range = (64 + s.level * 5) * st.area;
        run.face = ux >= 0 ? 1 : -1;
        k.junk(run, "bear-iceblock", run.px + ux * 14, run.py - 8 + uy * 8, ux, 0, 0, null, { inert: true, ghost: true, life: 0.35, spin: 0, tick: (b) => { b.x = run.px + ux * 14; b.y = run.py - 8 + uy * 8; } });
        for (let i = 0; i < 3; i++) run.later(i * 0.1, () => {
          const a = ang + (i - 1) * 0.15;
          k.cone(run, a, range, 1.1, c.dmg, "frost", { slow: 0.55, slowT: 1.6, knock: 40 });
          run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.18, max: 0.18, color: "#e8faff", size: range * 0.8, kind: "slash", angle: a, arc: 1.1 });
          // Flakes, a few of them already syrup-coloured.
          for (let j = 0; j < 12 && run.particles.length < 860; j++) {
            const b = a + (Math.random() - 0.5) * 1.1, v = range * (1.8 + Math.random() * 1.6);
            run.particles.push({ x: run.px + ux * 14, y: run.py - 12 + uy * 8, vx: Math.cos(b) * v, vy: Math.sin(b) * v - 30, life: 0.4, max: 0.4, color: SYRUP[j % 7 < 3 ? j % 3 : 3 + (j & 1)], size: 2, kind: "shard", grav: 160 });
          }
          k.impact(run, run.px + ux * range * 0.6, run.py - 12 + uy * range * 0.6, 8, "ice");
        });
        if (!c.evo) return;
        run.later(0.35, () => {
          k.quip(run, run.px, run.py - 38, "KICK!", "#bfe8ff", 0.6);
          k.junk(run, "bear-iceblock", run.px + ux * 12, run.py - 12, ux * 220, uy * 220, c.dmg * 2, "frost", { pierce: 999, ghost: true, r: 10, life: 0.9 * st.duration, spin: 0, scale: 1.4, onHit: (e, b) => {
            run.dealDamage(e, b.damage, "frost", { freeze: 1, knock: 120, kx: ux, ky: uy });
            k.impact(run, e.x, e.y - e.r, 7, "ice");
            k.quip(run, e.x, e.y - e.r * 2 - 6, "BRAIN FREEZE", "#bfe8ff", 0.1);
          }, tick: (b, dt) => {
            if (Math.random() < 0.5 && run.particles.length < 840) run.particles.push({ x: b.x - ux * 8, y: b.y + 8, vx: -ux * 30, vy: -10, life: 0.3, max: 0.3, color: "#e8faff", size: 1, kind: "spark" });
            if (b.life > dt) return;
            b.life = 0;
            for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; k.shot(run, "shard", b.x, b.y, Math.cos(a), Math.sin(a), 240, c.dmg * 0.6, "frost", { pierce: 1, life: 0.5 }); }
            k.impact(run, b.x, b.y, 16, "ice", true);
          } });
        });
      } },
    grillraid: { name: "Grill Raid", element: "fire", cooldown: 8, damage: 10, icon: 314, sound: "bear-sizzle",
      describe: (n: number) => `Steal someone's grill and set it down for ${(4 + n * 0.4).toFixed(1)}s. It scorches everything next to it and flings sizzling sausages into the crowd for ${lv(n, 10, 3.2)} damage each. Finders keepers.`,
      evo: { name: "Flare-Up", text: "The grill waddles after you on its three little legs, and when the coals run out the lid blows off in a huge flare-up." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 150)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const life = (4 + s.level * 0.4) * st.duration, R = (24 + s.level * 2) * st.area;
        const gx = run.px + run.face * 18, gy = run.py + 2;
        const zone = { kind: "fire" as const, x: gx, y: gy, r: R, dps: c.dmg * 0.5, el: "fire" as const, t: 0, life, tick: 0, hostile: false, lv: s.level, src: "grillraid" };
        run.zones.push(zone);
        k.quip(run, run.px, run.py - 38, "MINE NOW", "#ffb060", 0.7);
        let fling = 0.5;
        k.junk(run, "bear-grill", gx, gy - 8, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0, tick: (g, dt) => {
          if (c.evo) {
            const dx = run.px - run.face * 22 - g.x, dy = run.py - 8 - g.y, d = Math.hypot(dx, dy);
            if (d > 6) { const m = Math.min(d, 80 * dt); g.x += (dx / d) * m; g.y += (dy / d) * m; g.vx = dx > 0 ? 0.01 : -0.01; }
            zone.x = g.x; zone.y = g.y + 8;
          }
          if (Math.random() < 0.25 && run.particles.length < 820) run.particles.push({ x: g.x + (Math.random() - 0.5) * 10, y: g.y - 8, vx: 4, vy: -26, life: 0.7, max: 0.7, color: "#a8a8b8", size: 2, kind: "puff" });
          fling -= dt;
          if (fling <= 0) {
            fling = Math.max(0.45, 1 - s.level * 0.06);
            const e = run.randomNear(g.x, g.y, 190);
            if (e) k.junk(run, "bear-sausage", g.x, g.y - 8, 0, 0, c.dmg * 1.6, "fire", { sx: g.x, sy: g.y - 8, tx: e.x, ty: e.y, flight: 0.45, life: 1.5, spin: 12, land: (b) => {
              k.blast(run, b.tx!, b.ty!, 18 * st.area, b.damage, "fire", {}, 80);
              k.impact(run, b.tx!, b.ty! - 3, 9, "fire");
            } });
          }
          if (!c.evo || g.life > dt) return;
          g.life = 0;
          // Flare-up: the lid blows off and the coals go everywhere.
          const x = g.x, y = g.y + 8;
          k.blast(run, x, y, 64 * st.area, c.dmg * 4, "fire", { stun: 0.3 }, 220);
          k.impact(run, x, y - 4, 40 * st.area, "fire", true);
          run.zones.push({ kind: "fire", x, y, r: 40 * st.area, dps: c.dmg * 0.6, el: "fire", t: 0, life: 3 * st.duration, tick: 0, hostile: false, evo: true, lv: s.level, src: "grillraid" });
          k.junk(run, "bear-lid", x, y - 12, 0, 0, 0, null, { sx: x, sy: y - 12, tx: x + (Math.random() - 0.5) * 120, ty: y + (Math.random() - 0.5) * 50, flight: 0.7, life: 1.2, spin: 14, land: () => {} });
          k.quip(run, x, y - 40, "FLARE-UP!", "#ffd25c", 1);
        } });
      } },
    staticcling: { name: "Static Cling", element: "volt", cooldown: 1.2, damage: 22, icon: 315, sound: "bear-zap",
      describe: (n: number) => `Walking rubs static into your fur (socks keep sticking to it). After ${(2.4 - n * 0.15).toFixed(2)}s on the move you're fully charged, and the charge jumps through ${2 + Math.floor(n / 2)} enemies for ${lv(n, 22, 7)} damage.`,
      evo: { name: "Carpet Burn", text: "While charged, anything that touches you gets shocked away, and the discharge forks into two chains." },
      act: (k, c) => {
        const { run, s, st } = c;
        const full = 2.4 - s.level * 0.15;
        if (run.moving) s.data[0] = Math.min(full, (s.data[0] ?? 0) + c.dt);
        const q = (s.data[0] ?? 0) / full;
        // The fur crackles more the fuller it gets.
        if (Math.random() < q * c.dt * 14 && run.particles.length < 820) run.particles.push({ x: run.px + (Math.random() - 0.5) * 18, y: run.py - 6 - Math.random() * 18, vx: (Math.random() - 0.5) * 30, vy: -20, life: 0.15, max: 0.15, color: Math.random() < 0.5 ? "#ffffff" : "#c39bff", size: 1, kind: "spark" });
        if (q < 1) return;
        if (c.evo) {
          const m = k.memo(s);
          run.eachEnemyNear(run.px, run.py, 40 * st.area, (e) => {
            const dx = e.x - run.px, dy = e.y - run.py, d = Math.hypot(dx, dy) || 1;
            if (d > 22 * st.area + e.r || run.time - (m.get(e.id) ?? -9) < 0.5) return;
            m.set(e.id, run.time);
            run.dealDamage(e, c.dmg * 0.4, "volt", { stun: 0.2, knock: 140, kx: dx / d, ky: dy / d });
            run.beams.push({ pts: [{ x: run.px, y: run.py - 12 }, { x: e.x, y: e.y - e.r }], life: 0.1, max: 0.1, color: "#c39bff", width: 1, jag: 3 });
          });
        }
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 150, undefined, false);
        if (!t0) return;
        s.cd = c.def.cooldown * st.haste;
        s.data[0] = 0;
        const hops = 2 + Math.floor(s.level / 2) + st.multi, used = new Set<number>();
        for (let f = 0; f < (c.evo ? 2 : 1); f++) {
          let e: Enemy | null = f === 0 ? t0 : run.nearest(c.px, c.py, 150, used, false);
          const pts = [{ x: run.px, y: run.py - 14 }];
          for (let h = 0; h < hops && e; h++) {
            used.add(e.id);
            pts.push({ x: e.x, y: e.y - e.r });
            run.dealDamage(e, c.dmg, "volt", { stun: 0.25 });
            k.impact(run, e.x, e.y - e.r, 7, "volt");
            e = run.nearest(e.x, e.y, 100, used, false);
          }
          if (pts.length > 1) run.beams.push({ pts, life: 0.22, max: 0.22, color: "#c39bff", width: 2, jag: 4 });
        }
        // A sock that was stuck to the fur flies off.
        k.junk(run, "bear-sock", run.px, run.py - 18, (Math.random() - 0.5) * 90, -90, 0, null, { inert: true, ghost: true, life: 0.7, spin: 9, tick: (b, dt) => { b.vy += 320 * dt; } });
        k.quip(run, run.px, run.py - 38, "BZZT!", "#c39bff", 0.5);
      } },
    binday: { name: "Bin Day", element: "toxic", cooldown: 4.5, damage: 20, icon: 316, sound: "bear-clang",
      describe: (n: number) => `Kick a trash can into the crowd. It rolls through everything for ${lv(n, 20, 6.4)} damage and leaves a stinking trail of garbage that poisons for ${(2 + n * 0.2).toFixed(1)}s.`,
      evo: { name: "Garbage Day", text: "The can bounces from enemy to enemy five times, then bursts open into a big puddle of bin juice." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), sp = 190;
        let drop = 0, burst = false;
        const pop = (x: number, y: number) => {
          if (burst) return;
          burst = true;
          run.zones.push({ kind: "acid", x, y: y + 8, r: 34 * st.area, dps: c.dmg * 0.4, el: "toxic", t: 0, life: 3 * st.duration, tick: 0, hostile: false, lv: s.level, src: "binday" });
          k.impact(run, x, y + 6, 20, "toxic", true);
          for (let j = 0; j < 14 && run.particles.length < 860; j++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 90; run.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.8, max: 0.8, color: GARBAGE[j % 5], size: 2, kind: "shard", grav: 300 }); }
          k.quip(run, x, y - 26, "EWWW", "#8cf05a", 0.8);
        };
        k.junk(run, "bear-bin", run.px + t.x * 10, run.py - 10, t.x * sp, t.y * sp, c.dmg, "toxic", { r: 8, pierce: c.evo ? 0 : 999, ricochet: c.evo ? 5 : 0, life: 1.3 * st.duration, spin: 10 * (t.x >= 0 ? 1 : -1), tick: (b, dt) => {
          drop -= dt;
          if (drop <= 0) {
            drop = 0.16;
            let mine = 0;
            for (const z of run.zones) if (z.src === "binday" && z.kind === "cloud") mine++;
            if (mine < 18) run.zones.push({ kind: "cloud", x: b.x, y: b.y + 8, r: 12 * st.area, dps: c.dmg * 0.25, el: "toxic", t: 0, life: (2 + s.level * 0.2) * st.duration, tick: 0, hostile: false, src: "binday" });
          }
          if (Math.random() < 0.4 && run.particles.length < 840) run.particles.push({ x: b.x, y: b.y + 4, vx: (Math.random() - 0.5) * 40, vy: -40, life: 0.5, max: 0.5, color: GARBAGE[Math.floor(Math.random() * 5)], size: 2, kind: "shard", grav: 300 });
          if (c.evo && b.life <= dt) pop(b.x, b.y);
        }, onHit: (e, b) => {
          const l = Math.hypot(b.vx, b.vy) || 1;
          run.dealDamage(e, b.damage, "toxic", { knock: 140, kx: b.vx / l, ky: b.vy / l, poison: b.damage * 0.3 });
          k.impact(run, e.x, e.y - e.r, 7, "blunt", false, "#c8ccd8");
          k.quip(run, e.x, e.y - e.r * 2 - 6, "CLANG", "#c8ccd8", 0.15);
          if (c.evo && !b.ricochet) pop(b.x, b.y);
        } });
        k.quip(run, run.px, run.py - 36, "BIN DAY!", "#8cf05a", 0.4);
      } },
    bearmarket: { name: "Bear Market", element: "volt", cooldown: 5.5, damage: 26, icon: 317, sound: "bear-crash",
      describe: (n: number) => `The market crashes right through the crowd: a red chart line zig-zags down in ${4 + Math.floor(n / 2)} steps, zapping everything it passes for ${lv(n, 26, 8.3)} damage. Sell, sell, sell!`,
      evo: { name: "Dead Cat Bounce", text: "Right after the crash the line bounces back up through the crowd in green, hitting everything again and stunning it." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 230);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const steps = 4 + Math.floor(s.level / 2), W = (110 + s.level * 6) * st.area, dir = t0.x >= run.px ? 1 : -1, cx = t0.x, cy = t0.y - 8;
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i <= steps; i++) {
          const wig = i === 0 || i === steps ? 0 : i % 2 ? -14 : 10;
          pts.push({ x: cx - (dir * W) / 2 + (dir * W * i) / steps, y: cy - 46 + (76 * i) / steps + wig });
        }
        const draw = (line: { x: number; y: number }[], color: string, dmg: number, stun: number, t0s: number) => {
          for (let i = 0; i + 1 < line.length; i++) run.later(t0s + i * 0.05, () => {
            const a = line[i], b = line[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            k.lineHit(run, a.x, a.y, (b.x - a.x) / len, (b.y - a.y) / len, len, 10, dmg, "volt", { stun, knock: 40 });
            run.beams.push({ pts: [a, b], life: 0.6 - i * 0.03, max: 0.6, color, width: 1.8 });
            k.impact(run, b.x, b.y, 7, "volt", false, color);
          });
        };
        draw(pts, "#ff3a4a", c.dmg, 0.15, 0);
        run.later(steps * 0.05, () => {
          const e = pts[steps];
          k.blast(run, e.x, e.y + 8, 30 * st.area, c.dmg, "volt", { stun: 0.3 }, 140);
          k.impact(run, e.x, e.y + 4, 18, "volt", true, "#ff5a6a");
          k.junk(run, "bear-arrow", e.x, e.y - 2, 0, 0, 0, null, { inert: true, ghost: true, life: 0.6, spin: 0 });
          k.quip(run, e.x, e.y - 26, run.rng.chance(0.5) ? "-99%" : "SELL! SELL!", "#ff5a6a", 0.8);
        });
        if (!c.evo) return;
        // Dead Cat Bounce: back up again, wiggling the other way.
        const up = pts.slice().reverse().map((q, i) => ({ x: q.x, y: q.y + (i === 0 || i === steps ? 0 : i % 2 ? 12 : -12) }));
        draw(up, "#5af07a", c.dmg * 1.5, 0.6, steps * 0.05 + 0.25);
        run.later(steps * 0.1 + 0.3, () => k.quip(run, up[steps].x, up[steps].y - 20, "BUY THE DIP!", "#5af07a", 0.8));
      } },
  },
  art: {
    "bear-arms": arms, "bear-heart": () => heart(), "bear-pick": () => pick(), "bear-splinter": () => splinter(),
    "bear-bobber": bobber, "bear-pike": pike, "bear-iceblock": () => iceBlock(), "bear-grill": grill, "bear-sausage": () => sausage(),
    "bear-lid": () => lid(), "bear-sock": sock, "bear-bin": () => binSide(), "bear-arrow": () => crashArrow(),
  },
  icons: {
    310: () => [hugIcon(), 1, 3],
    311: () => [pickIcon(), 2, 3],
    312: () => [holeIcon(), 1, 3],
    313: () => [coneIcon(), 4, 2],
    314: () => [grill(0), 2, 2],
    315: () => [sock(0), 5, 4],
    316: () => [binIcon(), 3, 2],
    317: () => [chartIcon(), 1, 2],
  },
  sounds: {
    "bear-hug": (a, r) => { a.tone(220 * r, 160, 0.12, 0.04, "sawtooth"); a.hiss(0.08, 0.03, 1200, 0.05); a.tone(160 * r, 320, 0.2, 0.03, "triangle", 0.14); },
    "bear-ptoo": (a, r) => { a.hiss(0.04, 0.08, 3000); a.tone(700 * r, 300, 0.06, 0.03, "square"); a.tone(1800 * r, 2400, 0.05, 0.01, "sine", 0.05); },
    "bear-crack": (a, r) => { [0, 0.05, 0.09].forEach((d) => a.hiss(0.03, 0.08, 7000, d)); a.tone(1600 * r, 400, 0.18, 0.02, "triangle", 0.1); a.tone(300 * r, 120, 0.12, 0.04, "sine", 0.25); },
    "bear-shave": (a, r) => { [0, 0.1, 0.2].forEach((d) => { a.hiss(0.08, 0.06, 6000, d); a.tone(2400 * r, 1800, 0.06, 0.008, "sawtooth", d); }); },
    "bear-sizzle": (a, r) => { a.hiss(0.6, 0.05, 5000); a.hiss(0.3, 0.03, 1500, 0.1); a.tone(90 * r, 70, 0.2, 0.03, "sine"); },
    "bear-zap": (a, r) => { for (let i = 0; i < 5; i++) a.tone((1200 + i * 300) * r, 200, 0.03, 0.02, "square", i * 0.03); a.hiss(0.12, 0.05, 8000); },
    "bear-clang": (a, r) => { a.tone(620 * r, 600, 0.25, 0.04, "triangle"); a.tone(910 * r, 880, 0.2, 0.03, "square"); a.tone(130 * r, 80, 0.12, 0.06, "sine"); a.hiss(0.05, 0.06, 3000); },
    "bear-crash": (a, r) => { [880, 660, 520, 330].forEach((f, i) => a.tone(f * r, f * 0.9, 0.08, 0.03, "square", i * 0.08)); a.tone(200, 60, 0.3, 0.05, "sawtooth", 0.32); },
  },
} satisfies Pack;
