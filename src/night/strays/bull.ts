import { lv, sprite, type Pack } from "./api";
import type { Enemy, Shot } from "../game/types";

// Brawler, part 2 (owner 29.10.: 16 own skills per Stray): a gym bro who happens to be a bull.
// Kettlebells, a hot snort, a branding iron turned on the ranchers, an electric pasture fence, the stock market,
// a dartboard bullseye, an ice bath for recovery and a bag of week-old gym socks.

// Distance from (x, y) to the segment a-b.
const segDist = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
// Fires once when a timed junk runs out (and makes sure it never fires twice).
const ending = (b: Shot, dt: number) => { if (b.life > dt) return false; b.life = 0; return true; };

// ---------------------------------------------------------------- sprites
// A cast-iron kettlebell: round body, a thick handle on top, a red weight band and a glint.
function kettlebell() {
  return sprite("bull:kettlebell", 12, 14, (p) => {
    p.rect(3, 0, 6, 2, "#5a5a6a"); p.rect(2, 1, 2, 4, "#5a5a6a"); p.rect(8, 1, 2, 4, "#4a4a58"); p.hline(4, 0, 4, "#8a8a9a");
    p.ball(6, 9, 5.5, 4.8, "#3a3a46", "#6a6a7a", "#1e1e28");
    p.rect(3, 9, 6, 2, "#d8302a"); p.hline(3, 9, 6, "#ff6a5a");
    p.set(3, 6, "#c8c8d8"); p.set(4, 5, "#ffffff");
  });
}
// One iron chain link (the kettlebell grip).
function link() {
  return sprite("bull:link", 3, 3, (p) => { p.rect(0, 0, 3, 3, "#8a8a9a"); p.set(1, 1, "#3a3a46"); p.set(0, 0, "#c8c8d8"); });
}
// A puff of nostril steam that swells over three frames; the evolved one is scalding orange.
function steam(frame: number, hot = false) {
  const f = Math.min(2, Math.max(0, frame));
  return sprite(`bull:steam:${hot ? 1 : 0}:${f}`, 12, 10, (p) => {
    const r = 2.5 + f, base = hot ? "#ffe0b0" : "#e8ecf4", lit = hot ? "#ffffff" : "#ffffff", sh = hot ? "#ff8a3a" : "#a8b0c4";
    p.ball(6, 6, r, r * 0.8, base, lit, sh);
    if (f >= 1) p.ball(3, 6, r * 0.6, r * 0.5, base, lit, sh);
    if (f >= 2) p.ball(9, 5, r * 0.55, r * 0.5, base, lit, sh);
  });
}
// The bull's snout from the front: pink muzzle, two flared nostrils, a gold nose ring, steam either side (icon).
function snout() {
  return sprite("bull:snout", 20, 17, (p) => {
    p.ball(10, 8, 8, 6.5, "#d88a7a", "#f6b8a8", "#a85a4a");
    p.ellipse(6, 8, 2, 2.6, "#3a1a1a"); p.ellipse(14, 8, 2, 2.6, "#3a1a1a"); p.set(6, 7, "#6a2a2a"); p.set(14, 7, "#6a2a2a");
    for (let a = 0; a < 20; a++) { const t = (a / 20) * Math.PI * 2; p.set(Math.round(10 + Math.cos(t) * 3), Math.round(13 + Math.sin(t) * 2.4), a < 10 ? "#ffd25c" : "#c8902a"); }
    p.set(8, 12, "#fff0a0");
    p.ball(1, 3, 1.6, 1.4, "#e8ecf4", "#ffffff", "#a8b0c4"); p.ball(18, 3, 1.6, 1.4, "#e8ecf4", "#ffffff", "#a8b0c4");
  });
}
// A branding iron held head-down: wooden grip, iron rod, a glowing B at the bottom.
function iron(frame = 0) {
  const hot = frame & 1;
  return sprite(`bull:iron:${hot}`, 9, 20, (p) => {
    p.rect(3, 0, 3, 6, "#8a5a2a"); p.vline(3, 0, 6, "#b8864a"); p.hline(3, 2, 3, "#5a3a1a");
    p.vline(4, 6, 6, "#7a7a8a"); p.vline(5, 6, 6, "#4a4a58");
    const g = hot ? "#fff0a0" : "#ffb04a", o = hot ? "#ffb04a" : "#ff6a2a";
    p.rect(1, 12, 7, 8, o);
    p.vline(2, 13, 6, g); p.hline(2, 13, 4, g); p.hline(2, 16, 4, g); p.hline(2, 18, 4, g); p.set(6, 14, g); p.set(6, 15, g); p.set(6, 17, g);
  });
}
// The brand left on an enemy: a hot orange B with a smoking edge.
function brandMark(frame: number) {
  const f = frame & 1;
  return sprite(`bull:brand:${f}`, 7, 9, (p) => {
    const g = f ? "#fff0a0" : "#ffd25c", o = "#ff6a2a";
    p.vline(1, 1, 7, g); p.hline(1, 1, 4, g); p.hline(1, 4, 4, g); p.hline(1, 7, 4, g); p.set(5, 2, g); p.set(5, 3, g); p.set(5, 5, g); p.set(5, 6, g);
    p.set(0, 1, o); p.set(0, 7, o); p.set(6, 4, o);
    if (f) p.set(4, 0, "#c8c8d8");
  });
}
// A ghostly burning bull at full gallop (evolved Branding Iron), two leg frames.
function ghostBull(frame: number) {
  const f = frame & 1;
  return sprite(`bull:ghostbull:${f}`, 24, 17, (p) => {
    p.ball(10, 9, 8, 4.5, "#ff7a2a", "#ffd25c", "#c83a1a");
    p.ball(19, 7, 3.5, 3, "#ff7a2a", "#ffd25c", "#c83a1a");
    p.line(18, 4, 16, 1, "#fff0a0"); p.line(21, 4, 23, 1, "#fff0a0");
    p.set(21, 7, "#ffffff"); p.set(22, 9, "#6a1a0a");
    const legs = f ? [[4, 13, 2, 16], [8, 13, 9, 16], [13, 13, 12, 16], [16, 12, 18, 16]] : [[4, 13, 5, 16], [8, 13, 7, 16], [13, 13, 14, 16], [16, 12, 15, 16]];
    for (const [x0, y0, x1, y1] of legs) p.line(x0, y0, x1, y1, "#c83a1a");
    // A flame mane and tail.
    p.line(2, 7, 0, f ? 3 : 4, "#ffd25c"); p.set(1, 5, "#fff0a0");
    for (let i = 0; i < 4; i++) p.set(8 + i * 2, 4 - (i + f) % 2, i % 2 ? "#ffd25c" : "#fff0a0");
  });
}
// A wooden fence post with two white insulators and a yellow warning tag.
function post() {
  return sprite("bull:post", 7, 16, (p) => {
    p.rect(2, 2, 3, 14, "#8a5a2a"); p.vline(2, 2, 14, "#b8864a"); p.poly([[2, 2], [5, 2], [3.5, 0]], "#8a5a2a");
    p.rect(0, 4, 2, 2, "#f6f6fa"); p.rect(5, 4, 2, 2, "#f6f6fa"); p.rect(0, 9, 2, 2, "#f6f6fa"); p.rect(5, 9, 2, 2, "#f6f6fa");
    p.rect(2, 12, 3, 3, "#ffd25c"); p.set(3, 13, "#16121f");
  });
}
// A strand of fence wire with a little spark running along it (2 frames).
function wire(frame: number) {
  const f = frame & 1;
  return sprite(`bull:wire:${f}`, 10, 1, (p) => { p.hline(0, 0, 10, "#a8acc0"); p.set(f ? 7 : 2, 0, "#ffe86a"); p.set(f ? 8 : 3, 0, "#fff8c0"); });
}
// A stock-chart candle: green when the line goes up, red for the crash.
function candle(frame: number, red = false) {
  return sprite(`bull:candle:${red ? 1 : 0}`, 5, 12, (p) => {
    void frame;
    const base = red ? "#e8303a" : "#3ad85a", lit = red ? "#ff8a8a" : "#a8ffb0";
    p.vline(2, 0, 12, red ? "#8a1a1a" : "#1a8a3a");
    p.rect(0, 3, 5, 6, base); p.vline(0, 3, 6, lit);
  });
}
// The Bull Market icon: axes, a green zigzag climbing to an arrow, and a little pair of horns on top.
function chartIcon() {
  return sprite("bull:chart", 20, 18, (p) => {
    p.vline(1, 2, 15, "#e8e8f0"); p.hline(1, 16, 18, "#e8e8f0");
    const pts = [[2, 14], [6, 10], [9, 12], [13, 6], [16, 7], [18, 2]];
    for (let i = 0; i + 1 < pts.length; i++) p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], "#3ad85a", 2);
    p.poly([[19, 0], [19, 5], [14, 1]], "#a8ffb0");
    p.rect(4, 13, 2, 3, "#3ad85a"); p.rect(11, 9, 2, 7, "#3ad85a"); p.rect(15, 8, 2, 8, "#3ad85a");
  });
}
// A pub dart: silver barrel, red flights, steel tip, pointing right.
function dart() {
  return sprite("bull:dart", 13, 5, (p) => {
    p.poly([[0, 0], [4, 2], [0, 4]], "#e8303a"); p.set(1, 2, "#ff8a8a");
    p.rect(4, 1, 5, 3, "#a8acc0"); p.hline(4, 1, 5, "#e8ecf4"); p.set(6, 2, "#5a5a6a"); p.set(8, 2, "#5a5a6a");
    p.hline(9, 2, 4, "#e8ecf4");
  });
}
// A dartboard: black and cream wedges, red and green rings, a red bull in the middle.
function board() {
  return sprite("bull:board", 15, 15, (p) => {
    for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
      const dx = x - 7, dy = y - 7, d = Math.hypot(dx, dy);
      if (d > 7.2) continue;
      const wedge = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 10) % 2;
      const ring = d > 6 || (d > 3.4 && d < 4.4);
      p.set(x, y, d < 1.4 ? "#e8303a" : d < 2.4 ? "#3ab05a" : ring ? (wedge ? "#e8303a" : "#3ab05a") : wedge ? "#16121f" : "#f0e0b8");
    }
  });
}
// A dented zinc ice tub full of blue water and ice cubes, water slopping over the rim.
function tub(frame = 0) {
  const f = frame & 1;
  return sprite(`bull:tub:${f}`, 22, 15, (p) => {
    p.poly([[1, 4], [21, 4], [19, 14], [3, 14]], "#a8acc0"); p.hline(1, 4, 21, "#e8ecf4"); p.hline(3, 9, 17, "#7a7e90"); p.vline(19, 5, 9, "#7a7e90");
    p.ellipse(11, 4, 9.5, 2.5, "#3a8ad8"); p.ellipse(11, 4, 7, 1.5, "#7ad8ff");
    p.rect(5, 2 + f, 3, 3, "#e8faff"); p.rect(12, 2, 3, 3, "#e8faff"); p.rect(16, 3 - f, 2, 2, "#e8faff"); p.set(6, 2 + f, "#ffffff");
    p.set(0, 3 - f, "#7ad8ff"); p.set(21, 2 + f, "#7ad8ff"); p.set(2, 1 + f, "#bfe8ff");
  });
}
// A small ice cube, glinting.
function cube() {
  return sprite("bull:cube", 6, 6, (p) => {
    p.rect(0, 0, 6, 6, "#9ae8ff"); p.hline(0, 0, 6, "#e8faff"); p.vline(0, 0, 6, "#e8faff"); p.rect(4, 4, 2, 2, "#5ab0e8"); p.set(1, 1, "#ffffff");
  });
}
// A balled-up pair of gym socks: white with red and blue stripes, a stain, green stink lines on top.
function socks(frame = 0) {
  const f = frame & 1;
  return sprite(`bull:socks:${f}`, 12, 14, (p) => {
    p.ball(6, 9, 5, 4.5, "#f0ece0", "#ffffff", "#b8b0a0");
    p.hline(2, 7, 9, "#e8303a"); p.hline(2, 9, 9, "#3a6ad0"); p.set(7, 11, "#c8b878"); p.set(8, 11, "#a89858");
    p.line(3 + f, 3, 4 - f, 0, "#8cf05a"); p.line(7 - f, 3, 6 + f, 0, "#6ad83a"); p.line(10 + f, 3, 9, 1, "#8cf05a");
  });
}
// A single stray gym sock (Laundry Day).
function sock() {
  return sprite("bull:sock", 9, 11, (p) => {
    p.rect(1, 0, 4, 7, "#f0ece0"); p.rect(1, 6, 7, 4, "#f0ece0"); p.vline(1, 0, 10, "#ffffff");
    p.hline(1, 1, 4, "#e8303a"); p.hline(1, 3, 4, "#3a6ad0"); p.rect(6, 7, 2, 2, "#c8b878");
  });
}

// ---------------------------------------------------------------- the pack
export const bull = {
  cls: "bull",
  skills: {
    kettlebell: { name: "Kettlebell Swing", element: null, cooldown: 3.2, damage: 26, icon: 370, sound: "bull-clank", shieldPierce: 0.5,
      describe: (n: number) => `When enemies get close, swing a kettlebell all the way round you${n >= 4 ? " twice" : ""}: ${lv(n, 26, 8.3)} damage and a big throw to everything it clips. Cuts through half of any shield.`,
      evo: { name: "Leg Day", text: "At the end of the swing you let go: the kettlebell flies into the crowd and craters the street, stunning everyone around it." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 70 * st.area)) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = (34 + s.level * 2) * st.area, turns = s.level >= 4 ? 2 : 1, dir = run.face, m = k.memo(s);
        let ang = dir > 0 ? Math.PI * 0.9 : Math.PI * 0.1;
        run.castT = 0.3;
        k.quip(run, run.px, run.py - 36, "HUP!", "#e8e8f0", 0.6);
        // The bull's grip: a short chain of links from the fist to the handle.
        const links = [0, 1, 2].map(() => k.junk(run, "bull-link", run.px, run.py, 0, 0, 0, null, { inert: true, ghost: true, life: 0.42 * turns, spin: 0 }));
        k.junk(run, "bull-kettlebell", run.px, run.py, 0, 0, c.dmg, null, { inert: true, ghost: true, life: 0.42 * turns, tick: (b, dt) => {
          ang += dir * dt * (Math.PI * 2 / 0.42);
          b.x = run.px + Math.cos(ang) * R; b.y = run.py - 8 + Math.sin(ang) * R * 0.7;
          // Handle toward the bull: the sprite turns with the swing.
          const th = ang - Math.PI / 2; b.vx = Math.cos(th) * 0.01; b.vy = Math.sin(th) * 0.01;
          links.forEach((l, i) => { const f = (i + 1) / 4; l.x = run.px + (b.x - run.px) * f; l.y = run.py - 14 + (b.y - run.py + 14) * f; });
          if (Math.random() < 0.5 && run.particles.length < 820) run.particles.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#c8c8d8", size: 1, kind: "spark" });
          run.eachEnemyNear(b.x, b.y, 40, (e) => {
            const dx = e.x - run.px, dy = e.y - run.py, d = Math.hypot(dx, dy) || 1;
            if (Math.hypot(e.x - b.x, e.y - e.r - b.y) > 10 + e.r) return;
            if (run.time - (m.get(e.id) ?? -9) < 0.3) return;
            m.set(e.id, run.time);
            run.dealDamage(e, b.damage, null, { knock: 230, kx: dx / d, ky: dy / d, shieldPierce: 0.5 });
            k.impact(run, e.x, e.y - e.r, 9, "blunt");
          });
          if (!c.evo || !ending(b, dt)) return;
          // Leg Day: let go and crater the crowd.
          const t0 = k.crowd(run, run.px, run.py, 200);
          const tx = t0 ? t0.x : run.px + dir * 80, ty = t0 ? t0.y : run.py;
          const RR = (44 + s.level * 2) * st.area;
          run.telegraphs.push({ x: tx, y: ty, r: RR, t: 0, max: 0.5, color: "#e8e8f0" });
          k.toss(run, "bull-kettlebell", tx, ty, c.dmg * 1.6, null, 0.5, (q) => {
            k.blast(run, tx, ty, RR, q.damage, null, { stun: 0.8, shieldPierce: 0.5 }, 200);
            k.impact(run, tx, ty - 2, RR * 0.7, "blunt", true);
            for (let i = 0; i < 10 && run.particles.length < 860; i++) { const a = Math.random() * Math.PI * 2; run.particles.push({ x: tx + Math.cos(a) * RR * 0.4, y: ty + Math.sin(a) * RR * 0.25, vx: Math.cos(a) * 50, vy: -110 - Math.random() * 80, life: 0.7, max: 0.7, color: "#8a7a68", size: 3, kind: "shard", grav: 400 }); }
            k.quip(run, tx, ty - 32, "LEG DAY!", "#ffd25c", 0.8);
          }, { spin: 9 });
        } });
      } },
    hotsnort: { name: "Hot Snort", element: "fire", cooldown: 2.4, damage: 7, icon: 371, sound: "bull-snort",
      describe: (n: number) => `Snort two jets of scalding steam at the nearest enemy, ${3 + Math.floor(n / 2)} puffs from each nostril, ${lv(n, 7, 2.2)} damage a puff and a burn.`,
      evo: { name: "Steam Locomotive", text: "You snort like a train: jets go out all the way round, leave scalding steam clouds where they stop, and every snort builds rage." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 130 * st.area);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const puffs = 3 + Math.floor(s.level / 2), range = (100 + s.level * 6) * st.area, sp = 250, t = k.toward(run, t0);
        const dirs = c.evo ? Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + Math.atan2(t.y, t.x)) : [Math.atan2(t.y, t.x)];
        run.face = t.x >= 0 ? 1 : -1;
        k.quip(run, run.px, run.py - 36, c.evo ? "CHOO CHOO!" : "PFFFHH!", c.evo ? "#ffb060" : "#e8ecf4", 0.5);
        if (c.evo) run.rage = Math.min(1, run.rage + 0.04);
        for (let i = 0; i < puffs; i++) run.later(i * 0.06, () => {
          for (const a of dirs) {
            const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
            // Two nostrils: one jet either side of the snout (one jet per direction when it goes all the way round).
            for (const side of c.evo ? [0] : [-1, 1]) {
              const x = run.px + run.face * 8 + nx * side * 4, y = run.py - 16 + ny * side * 3;
              k.junk(run, c.evo ? "bull-steam-hot" : "bull-steam", x, y, ux * sp, uy * sp, c.dmg, "fire", { r: 6, pierce: 999, life: range / sp, spin: 0, ghost: true,
                tick: (b, dt) => {
                  if (Math.random() < 0.3 && run.particles.length < 820) run.particles.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 16, vy: -14, life: 0.3, max: 0.3, color: c.evo ? "#ffd25c" : "#ffffff", size: 1, kind: "spark" });
                  if (!c.evo || i !== puffs - 1 || !ending(b, dt)) return;
                  run.zones.push({ kind: "smoke", x: b.x, y: b.y + 10, r: 18 * st.area, dps: c.dmg * 0.5, el: "fire", t: 0, life: 2.2 * st.duration, tick: 0, hostile: false, lv: s.level });
                },
                onHit: (e, b) => {
                  run.dealDamage(e, b.damage, "fire", { burn: b.damage * 0.4, knock: 40, kx: ux, ky: uy });
                  if (Math.random() < 0.3) k.impact(run, e.x, e.y - e.r, 6, "fire");
                } });
            }
          }
        });
      } },
    brandingiron: { name: "Branding Iron", element: "fire", cooldown: 4.5, damage: 30, icon: 372, sound: "bull-sizzle",
      describe: (n: number) => `Turn the tables on the ranchers: brand the ${n >= 2 ? `${1 + Math.floor(n / 2)} toughest enemies` : "toughest enemy"} nearby for ${lv(n, 30, 9.6)} damage and a heavy burn. Branded enemies take 25% more damage for 4s.`,
      evo: { name: "Open Range", text: "Branded enemies belong to you now: when one drops, a burning ghost bull bursts out of it and stampedes through the crowd." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const n = 1 + Math.floor(s.level / 2) + st.multi, pick = new Set<number>(), targets: Enemy[] = [];
        for (let i = 0; i < n; i++) {
          let best = null as Enemy | null;
          run.eachEnemyNear(run.px, run.py, 150, (e) => { if (!e.dead && e.spawn <= 0 && !e.def.structure && !pick.has(e.id) && Math.hypot(e.x - run.px, e.y - run.py) < 150 && (!best || e.hp > best.hp)) best = e; });
          if (!best) break;
          pick.add(best.id); targets.push(best);
        }
        if (!targets.length) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        targets.forEach((e, i) => run.later(i * 0.15, () => {
          if (e.dead) return;
          let hit = false;
          // The iron comes down on the enemy, sizzles, and lifts away.
          k.junk(run, "bull-iron", e.x, e.y - e.r - 26, 0, 0, c.dmg, "fire", { inert: true, ghost: true, life: 0.4, spin: 0, tick: (b) => {
            const drop = Math.min(1, b.t / 0.12);
            b.x = e.x; b.y = e.y - e.r - 26 + drop * 12;
            if (hit || drop < 1) return;
            hit = true;
            run.dealDamage(e, b.damage, "fire", { burn: b.damage * 0.5, stun: 0.25 });
            k.impact(run, e.x, e.y - e.r, 10, "fire");
            for (let j = 0; j < 4 && run.particles.length < 820; j++) run.particles.push({ x: e.x + (Math.random() - 0.5) * 8, y: e.y - e.r * 2, vx: (Math.random() - 0.5) * 10, vy: -30, life: 0.7, max: 0.7, color: "#c8c8d8", size: 2, kind: "smoke" });
            k.quip(run, e.x, e.y - e.r * 2 - 18, "HSSSS", "#ffb04a", 0.5);
            let gone = false;
            k.junk(run, "bull-brand", e.x, e.y, 0, 0, 0, null, { inert: true, ghost: true, life: 4 * st.duration, spin: 0, tick: (m) => {
              if (e.dead) {
                m.life = 0;
                if (!c.evo || gone) return;
                gone = true;
                // Open Range: a ghost bull stampedes out of the fallen.
                const o = run.nearest(e.x, e.y, 200, undefined, false), dx = o ? o.x - e.x : run.face, dy = o ? o.y - e.y : 0, d = Math.hypot(dx, dy) || 1;
                k.junk(run, "bull-ghostbull", e.x, e.y - 8, (dx / d) * 230, (dy / d) * 230, c.dmg * 0.8, "fire", { r: 10, pierce: 999, life: 1.1, spin: 0, ghost: true,
                  tick: (g) => { if (Math.random() < 0.6 && run.particles.length < 820) run.particles.push({ x: g.x - Math.sign(g.vx) * 10, y: g.y + 4, vx: 0, vy: -20, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? "#ffd25c" : "#ff7a2a", size: 2, kind: "ember" }); },
                  onHit: (o2, g) => { run.dealDamage(o2, g.damage, "fire", { knock: 220, kx: dx / d, ky: dy / d - 0.3, burn: g.damage * 0.3 }); k.impact(run, o2.x, o2.y - o2.r, 8, "fire"); } });
                k.quip(run, e.x, e.y - 30, "STAMPEDE!", "#ffd25c", 0.7);
                return;
              }
              m.x = e.x; m.y = e.y - e.r - 2;
              e.mark = run.time;
            } });
          } });
        }));
      } },
    pasturefence: { name: "Electric Fence", element: "volt", cooldown: 8, damage: 9, icon: 373, sound: "bull-buzz",
      describe: (n: number) => `Hammer four fence posts round the crowd. For ${(4 + n * 0.4).toFixed(1)}s the wires between them zap anything that touches them for ${lv(n, 9, 2.9)} damage and a jolt. Keep off the pasture.`,
      evo: { name: "Cattle Prod", text: "The pen closes in: the posts walk inward, herding everything inside into the middle, and it ends in one big discharge." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const cx = t0.x, cy = t0.y, h0 = (40 + s.level * 3) * st.area, life = (4 + s.level * 0.4) * st.duration, m = k.memo(s);
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const posts = corners.map(([sx, sy]) => k.junk(run, "bull-post", cx + sx * h0, cy + sy * h0 * 0.7, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0 }));
        // The wire: short pixel strands strung between the posts (sides run across or down, so they turn 0 or 90 degrees).
        const W = 9, wires = corners.flatMap((_, i) => Array.from({ length: W }, () => k.junk(run, "bull-wire", cx, cy, i % 2 ? 0 : 0.01, i % 2 ? 0.01 : 0, 0, null, { inert: true, ghost: true, life })));
        k.impact(run, cx, cy, 12, "volt");
        k.quip(run, cx, cy - h0 * 0.7 - 20, "KEEP OFF!", "#ffe86a", 0.6);
        k.junk(run, "", cx, cy, 0, 0, c.dmg, "volt", { inert: true, ghost: true, life, tick: (b, dt) => {
          const k01 = Math.min(1, b.t / life), h = c.evo ? h0 * (1 - 0.7 * k01) : h0;
          posts.forEach((p, i) => { p.x = cx + corners[i][0] * h; p.y = cy + corners[i][1] * h * 0.7; });
          if (c.evo) k.drag(run, cx, cy, h, 45, dt);
          for (let i = 0; i < 4; i++) {
            const a = posts[i], z = posts[(i + 1) % 4];
            for (let j = 0; j < W; j++) { const w = wires[i * W + j], f = (j + 0.5) / W; w.x = a.x + (z.x - a.x) * f; w.y = a.y - 3 + (z.y - a.y) * f; }
            // Now and then the wire crackles.
            if (Math.random() < dt * 3) run.beams.push({ pts: [{ x: a.x, y: a.y - 3 }, { x: z.x, y: z.y - 3 }], life: 0.07, max: 0.07, color: "#ffe86a", width: 1, jag: 2 });
          }
          run.eachEnemyNear(cx, cy, h + 30, (e) => {
            let hit = -1;
            for (let i = 0; i < 4 && hit < 0; i++) { const a = posts[i], z = posts[(i + 1) % 4]; if (segDist(e.x, e.y, a.x, a.y, z.x, z.y) < 5 + e.r) hit = i; }
            if (hit < 0 || run.time - (m.get(e.id) ?? -9) < 0.5) return;
            m.set(e.id, run.time);
            const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy) || 1;
            // The fence throws you back the way you came; in the evolved pen it throws you inside.
            run.dealDamage(e, b.damage, "volt", { stun: 0.3, knock: 90, kx: (c.evo ? -dx : dx) / d, ky: (c.evo ? -dy : dy) / d });
            run.beams.push({ pts: [{ x: e.x, y: e.y - e.r - 10 }, { x: e.x, y: e.y - e.r }], life: 0.12, max: 0.12, color: "#ffe86a", width: 1, jag: 3 });
            run.burst(e.x, e.y - e.r, "#ffe86a", 4, 90, "spark");
            if (Math.random() < 0.2) k.impact(run, e.x, e.y - e.r, 7, "volt");
          });
          if (!c.evo || !ending(b, dt)) return;
          k.blast(run, cx, cy, h0 * 0.9, b.damage * 4, "volt", { stun: 0.8 }, 160);
          k.impact(run, cx, cy - 4, h0 * 0.6, "volt", true);
          for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; run.beams.push({ pts: [{ x: cx, y: cy - 6 }, { x: cx + Math.cos(a) * h0, y: cy + Math.sin(a) * h0 * 0.7 }], life: 0.2, max: 0.2, color: "#ffe86a", width: 2, jag: 5 }); }
          k.quip(run, cx, cy - 30, "ZZZAP!", "#ffe86a", 1);
        } });
      } },
    bullmarket: { name: "Bull Market", element: null, cooldown: 5, damage: 16, icon: 374, sound: "bull-ticker",
      describe: (n: number) => `Draw a stock chart through the crowd: ${5 + n} points, each one a hit for ${lv(n, 16, 5.1)} damage, and every point is worth 15% more than the last. Number go up.`,
      evo: { name: "Market Crash", text: "When the chart peaks, the whole market comes crashing down on the top point in one huge red blast." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const N = 5 + s.level, t = k.toward(run, t0), ux = t.x, uy = t.y, step = 24 * st.area;
        const pts = [{ x: run.px, y: run.py - 8 }];
        for (let i = 1; i <= N; i++) {
          const j = run.rng.range(-14, 14) * (i % 2 ? 1 : -1);
          pts.push({ x: pts[i - 1].x + ux * step - uy * j, y: pts[i - 1].y + uy * step + ux * j - 5 });
        }
        k.quip(run, run.px, run.py - 36, "BUY! BUY!", "#3ad85a", 0.6);
        for (let i = 1; i <= N; i++) run.later(i * 0.07, () => {
          const p = pts[i], dmg = c.dmg * (1 + 0.15 * (i - 1));
          run.beams.push({ pts: [pts[i - 1], p], life: 0.9, max: 0.9, color: "#3ad85a", width: 1 });
          k.blast(run, p.x, p.y + 6, 18 * st.area, dmg, null, {}, 70);
          k.impact(run, p.x, p.y, 8, "sound", false, "#3ad85a");
          k.junk(run, "bull-candle", p.x, p.y - 2, 0, 0, 0, null, { inert: true, ghost: true, life: 0.8, spin: 0 });
          if (i === N) k.quip(run, p.x, p.y - 22, `+${15 * (N - 1)}%`, "#a8ffb0", 0.9);
          if (i !== N || !c.evo) return;
          // Market Crash: everything goes red and comes straight down on the peak.
          const R = (54 + s.level * 2) * st.area;
          run.telegraphs.push({ x: p.x, y: p.y + 6, r: R, t: 0, max: 0.45, color: "#e8303a" });
          run.later(0.45, () => {
            run.beams.push({ pts: [{ x: p.x, y: p.y - 140 }, { x: p.x - 6, y: p.y - 90 }, { x: p.x + 4, y: p.y - 50 }, { x: p.x, y: p.y + 6 }], life: 0.4, max: 0.4, color: "#e8303a", width: 2 });
            k.blast(run, p.x, p.y + 6, R, c.dmg * 3.5, null, { stun: 0.6 }, 220);
            k.impact(run, p.x, p.y + 4, R * 0.6, "blunt", true);
            for (let j = 0; j < 5; j++) k.junk(run, "bull-candle-red", p.x + (j - 2) * 9, p.y - 4 + Math.abs(j - 2) * 3, 0, 0, 0, null, { inert: true, ghost: true, life: 0.9, spin: 0 });
            k.quip(run, p.x, p.y - 34, "SELL! SELL!", "#ff6a6a", 1);
          });
        });
      } },
    bullseye: { name: "Bullseye", element: null, cooldown: 3.5, damage: 20, icon: 375, sound: "bull-dart",
      describe: (n: number) => `Throw ${3 + Math.floor(n / 3)} darts at the toughest enemy nearby, ${lv(n, 20, 6.4)} damage each; darted enemies take 25% more damage. The last one's a bullseye: triple damage and a stun.`,
      evo: { name: "One Hundred and Eighty", text: "Darts for the three toughest enemies at once, every dart a treble, and the bullseyes pin their targets to the spot." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const pick = new Set<number>(), targets: Enemy[] = [];
        for (let i = 0; i < (c.evo ? 3 : 1); i++) {
          let best = null as Enemy | null;
          run.eachEnemyNear(run.px, run.py, 200, (e) => { if (!e.dead && e.spawn <= 0 && !e.def.structure && !pick.has(e.id) && Math.hypot(e.x - run.px, e.y - run.py) < 200 && (!best || e.hp > best.hp)) best = e; });
          if (!best) break;
          pick.add(best.id); targets.push(best);
        }
        if (!targets.length) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const N = 3 + Math.floor(s.level / 3) + st.multi;
        if (c.evo) k.quip(run, run.px, run.py - 38, "ONE-EIGHTYYY!", "#ffd25c", 0.7);
        targets.forEach((e, ti) => {
          k.junk(run, "bull-board", e.x, e.y, 0, 0, 0, null, { inert: true, ghost: true, life: 0.3 + N * 0.12, spin: 0, tick: (b) => { if (e.dead) { b.life = 0; return; } b.x = e.x; b.y = e.y - e.r * 2 - 12; } });
          for (let i = 0; i < N; i++) run.later(ti * 0.05 + i * 0.12, () => {
            if (e.dead) return;
            const last = i === N - 1, dx = e.x - run.px, dy = e.y - e.r - (run.py - 14), d = Math.hypot(dx, dy) || 1;
            k.junk(run, "bull-dart", run.px, run.py - 14, (dx / d) * 400, (dy / d) * 400, c.dmg * (c.evo ? 1.5 : 1) * (last ? 3 : 1), null, { r: 4, life: 0.8,
              onHit: (o, q) => {
                const l = Math.hypot(q.vx, q.vy) || 1, ux = q.vx / l, uy = q.vy / l;
                run.dealDamage(o, q.damage, null, { knock: last ? 80 : 20, kx: ux, ky: uy, stun: last ? (c.evo ? 1.2 : 0.5) : 0 });
                o.mark = run.time;
                // The dart stays stuck in for a moment.
                const ox = (Math.random() - 0.5) * o.r, oy = -o.r - Math.random() * o.r;
                k.junk(run, "bull-dart", o.x + ox, o.y + oy, ux * 0.01, uy * 0.01, 0, null, { inert: true, ghost: true, life: 1.2, tick: (st2) => { if (o.dead) { st2.life = 0; return; } st2.x = o.x + ox - ux * 4; st2.y = o.y + oy - uy * 4; } });
                if (last) { k.impact(run, o.x, o.y - o.r, 12, "confetti", c.evo); k.quip(run, o.x, o.y - o.r * 2 - 14, c.evo ? "TREBLE!" : "BULLSEYE!", "#ff5a5a", 1); }
                else k.impact(run, o.x, o.y - o.r, 5, "blade");
              } });
          });
        });
      } },
    iceplunge: { name: "Ice Bath", element: "frost", cooldown: 9, damage: 18, icon: 376, sound: "bull-splash",
      describe: (n: number) => `When it gets rough, jump in an ice bath: a splash of freezing water hits everything around you for ${lv(n, 18, 5.8)} damage and freezes it for ${(0.5 + n * 0.1).toFixed(1)}s, ice cubes fly out, and you get ${6 + n} health back. Recovery is part of the program.`,
      evo: { name: "Polar Plunge", text: "The tub stays where you dropped it for four seconds, splashing a freezing ring every second; stand in it and you keep healing." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 80 * st.area)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const x = run.px, y = run.py + 2, R = (70 + s.level * 5) * st.area;
        const splash = (dmg: number, cubes: number) => {
          run.ring(x, y - 6, R, 300, dmg, "frost", "#9ae8ff", { knock: 150, width: 6, slow: 0.6 });
          run.eachEnemyNear(x, y, R * 0.7 + 20, (e) => { if (Math.hypot(e.x - x, e.y - y) < R * 0.7 + e.r) run.dealDamage(e, 1, "frost", { freeze: 0.5 + s.level * 0.1, quiet: true }); });
          k.impact(run, x, y - 6, 18, "ice", true);
          for (let i = 0; i < cubes; i++) {
            const a = (i / cubes) * Math.PI * 2 + run.rng.next() * 0.3;
            k.junk(run, "bull-cube", x, y - 8, Math.cos(a) * 200, Math.sin(a) * 200, dmg * 0.4, "frost", { r: 4, life: 0.6, spin: 10, onHit: (e, q) => run.dealDamage(e, q.damage, "frost", { slow: 0.5, slowT: 1.2, knock: 40, kx: Math.cos(a), ky: Math.sin(a) }) });
          }
        };
        run.castT = 0.4;
        run.iframes = Math.max(run.iframes, 0.3);
        run.heal(6 + s.level);
        k.quip(run, x, y - 40, c.evo ? "POLAR PLUNGE!" : "BRRRR!", "#bfe8ff", 0.8);
        splash(c.dmg, 6 + s.level);
        let beat = 1;
        k.junk(run, "bull-tub", x, y, 0, 0, 0, null, { inert: true, ghost: true, life: c.evo ? 4 * st.duration : 0.6, spin: 0, tick: (b, dt) => {
          if (!c.evo) return;
          beat -= dt;
          if (Math.hypot(run.px - x, run.py - y) < 26) run.heal(dt * 2);
          if (beat > 0) return;
          beat = 1;
          splash(c.dmg * 0.6, 4);
        } });
      } },
    gymsocks: { name: "Gym Socks", element: "toxic", cooldown: 5.5, damage: 6, icon: 377, sound: "bull-pew",
      describe: (n: number) => `Lob a balled-up pair of week-old gym socks. The stink poisons enemies for ${lv(n, 6, 1.9)} per tick for ${(3.5 + n * 0.3).toFixed(1)}s, and now and then everyone in it gags and stops dead.`,
      evo: { name: "Laundry Day", text: "A whole laundry bag bursts: socks scatter everywhere, each one its own stink cloud, and the smell sends enemies running." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const life = (3.5 + s.level * 0.3) * st.duration;
        // A stink spot: a cloud, the socks lying in it, gag pulses, and (evolved) enemies fleeing from it.
        const stink = (x: number, y: number, R: number, art: string) => {
          run.zones.push({ kind: "cloud", x, y, r: R, dps: c.dmg, el: "toxic", t: 0, life, tick: 0, hostile: false, lv: s.level });
          let gag = 1.2;
          k.junk(run, art, x, y, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0, tick: (_, dt) => {
            gag -= dt;
            if (Math.random() < dt * 4 && run.particles.length < 820) run.particles.push({ x: x + (Math.random() - 0.5) * R, y: y - 4, vx: 0, vy: -18, life: 0.7, max: 0.7, color: Math.random() < 0.5 ? "#8cf05a" : "#c8ff9a", size: 1, kind: "glow" });
            const pulse = gag <= 0;
            if (pulse) gag = 1.2;
            run.eachEnemyNear(x, y, R + 12, (e) => {
              const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
              if (d > R + e.r) return;
              if (c.evo && !e.def.boss && !e.def.structure) run.col.move(e, (dx / d) * 40 * dt, (dy / d) * 40 * dt, e.r * 0.6);
              if (!pulse) return;
              e.stun = Math.max(e.stun, 0.45);
              if (Math.random() < 0.25) k.quip(run, e.x, e.y - e.r * 2 - 6, "*gag*", "#c8ff9a", 1);
            });
          } });
        };
        k.toss(run, "bull-socks", t0.x, t0.y, c.dmg, "toxic", 0.5, (b) => {
          const x = b.tx!, y = b.ty!, R = (30 + s.level * 3) * st.area;
          stink(x, y, R, "bull-socks");
          k.impact(run, x, y - 4, 12, "toxic");
          k.quip(run, x, y - 26, c.evo ? "LAUNDRY DAY!" : "PEE-YEW!", "#8cf05a", 0.7);
          if (!c.evo) return;
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 + run.rng.range(0, 0.6), d = R + run.rng.range(10, 40), tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.7;
            k.junk(run, "bull-sock", x, y - 6, 0, 0, 0, "toxic", { sx: x, sy: y - 6, tx, ty, flight: 0.4, life: 1.4, spin: 12, land: () => stink(tx, ty, 18 * st.area, "bull-sock") });
          }
        }, { spin: 8 });
      } },
  },
  art: {
    "bull-kettlebell": () => kettlebell(), "bull-link": () => link(),"bull-steam": (f) => steam(f), "bull-steam-hot": (f) => steam(f, true), "bull-iron": (f) => iron(f), "bull-brand": brandMark,
    "bull-ghostbull": ghostBull, "bull-post": () => post(), "bull-wire": wire,"bull-candle": (f) => candle(f), "bull-candle-red": (f) => candle(f, true), "bull-dart": () => dart(),
    "bull-board": () => board(), "bull-tub": (f) => tub(f), "bull-cube": () => cube(), "bull-socks": (f) => socks(f), "bull-sock": () => sock(),
  },
  icons: {
    370: () => [kettlebell(), 6, 5],
    371: () => [snout(), 2, 4],
    372: () => [iron(1), 8, 2],
    373: () => [post(), 9, 4],
    374: () => [chartIcon(), 2, 3],
    375: () => [board(), 5, 5],
    376: () => [tub(0), 1, 5],
    377: () => [socks(0), 6, 5],
  },
  sounds: {
    "bull-clank": (a, r) => { a.tone(240 * r, 190, 0.09, 0.05, "square"); a.tone(1500 * r, 1400, 0.06, 0.02, "triangle", 0.01); a.hiss(0.08, 0.04, 3000); },
    "bull-snort": (a, r) => { a.hiss(0.16, 0.08, 1300); a.hiss(0.12, 0.07, 900, 0.2); a.tone(95 * r, 60, 0.16, 0.03, "sawtooth"); },
    "bull-sizzle": (a, r) => { a.hiss(0.5, 0.06, 7000); a.tone(320 * r, 210, 0.1, 0.03, "square"); },
    "bull-buzz": (a, r) => { for (let i = 0; i < 6; i++) a.tone(120 * r, 118, 0.04, 0.03, "sawtooth", i * 0.05); a.hiss(0.05, 0.06, 5200, 0.12); },
    "bull-ticker": (a, r) => { for (let i = 0; i < 5; i++) a.tone((620 + i * 160) * r, 680 + i * 160, 0.04, 0.02, "square", i * 0.06); },
    "bull-dart": (a, r) => { a.hiss(0.05, 0.04, 4500); a.tone(900 * r, 220, 0.04, 0.04, "triangle", 0.04); a.tone(160 * r, 120, 0.06, 0.04, "square", 0.07); },
    "bull-splash": (a, r) => { a.hiss(0.32, 0.07, 1600); [0.05, 0.12, 0.2].forEach((d, i) => a.tone((700 + i * 150) * r, 400, 0.05, 0.02, "sine", d)); },
    "bull-pew": (a, r) => { a.tone(190 * r, 90, 0.3, 0.03, "sawtooth"); a.hiss(0.25, 0.03, 600, 0.05); },
  },
} satisfies Pack;
