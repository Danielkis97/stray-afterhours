import { lv, sprite, type Pack } from "./api";
import type { Enemy } from "../game/types";
import type { Pix } from "../gfx/pixel";

// sprite() with a 1 px transparent margin, so the ink outline also wraps pixels painted on the edge.
const spr = (key: string, w: number, h: number, paint: (p: Pix) => void) => sprite(key, w + 2, h + 2, (p) => { p.ox = 1; p.oy = 1; paint(p); });

// The Don, part 2 (owner 29.10.: 16 own skills per Stray): a mafia boss who happens to be a rabbit and runs his
// family of rubber ducks. Bodyguard ducks, a cigar, a box of cannoli, the red phone, bubbly on ice, an ice statue
// of himself, a briefcase of hush money and an impatient foot.

const INK = "#16121f";
const DUCK = ["#ffd84a", "#fff4a8", "#d8a020"] as const;
const ICE = ["#9ad8f6", "#e8faff", "#5aa8d8"] as const;

// ---------------------------------------------------------------- sprites
// A rubber duck bodyguard: shades, a little black fedora with a red band, waddles (2 frames).
function muscleDuck(frame: number) {
  const b = frame & 1;
  return spr(`bunny:muscle:${b}`, 17, 16, (p) => {
    p.poly([[0, 8 + b], [2, 5 + b], [4, 9 + b]], DUCK[0]);
    p.ball(7, 10 + b, 6.5, 4, ...DUCK);
    p.ellipse(6, 10 + b, 3, 1.6, "#f0c030");
    p.ball(10, 5 + b, 3.5, 3, ...DUCK);
    p.poly([[13, 5 + b], [16, 6 + b], [13, 8 + b]], "#ff8a2a");
    p.rect(8, 4 + b, 2, 2, INK); p.rect(11, 4 + b, 2, 2, INK); p.set(10, 4 + b, INK);
    p.set(8, 4 + b, "#8ab8ff"); p.set(11, 4 + b, "#8ab8ff");
    p.rect(8, 0 + b, 5, 2, "#2a2a36"); p.hline(8, 1 + b, 5, "#c83a3a"); p.hline(7, 2 + b, 7, "#2a2a36");
    p.set(4 + b, 15, "#ff8a2a"); p.set(9 - b, 15, "#ff8a2a");
  });
}
// A fat cigar with a gold-and-red band; the tip glows (2 frames).
function cigar(frame: number) {
  const f = frame & 1;
  return spr(`bunny:cigar:${f}`, 14, 5, (p) => {
    p.rect(1, 1, 10, 3, "#8a5a2a"); p.hline(1, 1, 10, "#b8844a"); p.hline(1, 3, 10, "#5a3416"); p.set(0, 2, "#5a3416");
    p.rect(7, 1, 2, 3, "#d8302a"); p.set(7, 2, "#ffd25c"); p.set(8, 2, "#ffd25c");
    p.vline(11, 1, 3, "#9a9aa6"); p.set(11, 1, "#c8c8d4");
    p.vline(12, 1, 3, f ? "#ff6a2a" : "#d8302a"); p.set(12, 2, f ? "#ffd25c" : "#ff8a2a"); if (f) p.set(13, 2, "#ffd25c");
  });
}
// A white pastry box tied with red string.
function pastryBox() {
  return spr("bunny:box", 14, 12, (p) => {
    p.rect(0, 3, 14, 9, "#f6f0e6"); p.rect(0, 2, 14, 2, "#ffffff"); p.vline(13, 3, 9, "#c8c0b8"); p.hline(0, 11, 14, "#c8c0b8");
    p.rect(2, 5, 3, 2, "#ff9ac0"); p.rect(9, 8, 2, 1, "#ff9ac0");
    p.vline(6, 2, 10, "#d8302a"); p.hline(0, 7, 14, "#d8302a");
    p.set(5, 1, "#d8302a"); p.set(7, 1, "#d8302a"); p.set(4, 0, "#d8302a"); p.set(8, 0, "#d8302a"); p.set(6, 1, "#ff6a5a");
  });
}
// One cannoli: crisp shell, cream ends with chocolate chips and pistachio.
function cannoli() {
  return spr("bunny:cannoli", 12, 6, (p) => {
    p.rect(2, 1, 8, 4, "#d8902a"); p.hline(2, 1, 8, "#ffc860"); p.hline(2, 4, 8, "#8a4a1a"); p.set(5, 2, "#ffc860");
    p.rect(0, 1, 2, 4, "#fff6df"); p.rect(10, 1, 2, 4, "#fff6df");
    p.set(0, 2, "#5a3416"); p.set(11, 3, "#5a3416"); p.set(1, 4, "#3aa84a"); p.set(10, 1, "#3aa84a");
  });
}
// Icon: the box with a cannoli sitting on it.
function cannoliIcon() {
  return spr("bunny:cannoli-icon", 16, 17, (p) => {
    p.ox = 2; p.oy = 6;
    p.rect(0, 3, 14, 9, "#f6f0e6"); p.rect(0, 2, 14, 2, "#ffffff"); p.vline(13, 3, 9, "#c8c0b8"); p.vline(6, 2, 10, "#d8302a"); p.hline(0, 7, 14, "#d8302a");
    p.ox = 1; p.oy = 1;
    p.rect(3, 1, 8, 4, "#d8902a"); p.hline(3, 1, 8, "#ffc860"); p.hline(3, 4, 8, "#8a4a1a");
    p.rect(1, 1, 2, 4, "#fff6df"); p.rect(11, 1, 2, 4, "#fff6df"); p.set(1, 2, "#5a3416"); p.set(12, 3, "#3aa84a");
  });
}
// The red phone: rotary dial, the handset jumps on its cradle when it rings (2 frames).
function phone(frame: number) {
  const j = frame & 1 ? -2 : 0;
  return spr(`bunny:phone:${frame & 1}`, 18, 16, (p) => {
    p.poly([[2, 8], [15, 8], [17, 15], [0, 15]], "#a81a2a"); p.hline(3, 9, 12, "#e04a5a"); p.hline(1, 15, 16, "#6a0a16");
    p.disc(8.5, 12, 2.6, "#f6f0e6"); p.disc(8.5, 12, 0.8, "#a81a2a"); p.set(7, 10, "#6a0a16"); p.set(10, 10, "#6a0a16"); p.set(11, 12, "#6a0a16");
    p.rect(3, 5 + j, 12, 2, "#a81a2a"); p.rect(1, 4 + j, 3, 3, "#a81a2a"); p.rect(14, 4 + j, 3, 3, "#a81a2a"); p.hline(3, 5 + j, 11, "#e04a5a");
    p.vline(4, 7 + j, 2 - j, "#6a0a16"); p.vline(13, 7 + j, 2 - j, "#6a0a16");
    if (j) { p.set(0, 1, "#ffd25c"); p.set(17, 1, "#ffd25c"); p.set(1, 0, "#ffd25c"); p.set(16, 0, "#ffd25c"); }
  });
}
// A bottle of bubbly lying on its side (it's rotated to aim): gold foil at the neck, cream label.
function bubbly() {
  return spr("bunny:bubbly", 19, 8, (p) => {
    p.rect(0, 1, 11, 6, "#2a6a3a"); p.poly([[10, 1], [13, 3], [13, 5], [10, 7]], "#2a6a3a"); p.rect(13, 3, 3, 2, "#2a6a3a");
    p.rect(15, 2, 4, 4, "#ffd25c"); p.hline(15, 2, 4, "#fff0a0");
    p.hline(0, 2, 11, "#5ab06a"); p.hline(0, 6, 11, "#164a26");
    p.rect(3, 2, 5, 4, "#f6e8c0"); p.vline(5, 3, 2, "#d8302a");
  });
}
// The cork, wire cage still on it.
function cork() {
  return spr("bunny:cork", 7, 6, (p) => {
    p.rect(2, 0, 5, 6, "#d8a060"); p.vline(2, 0, 6, "#f0c890"); p.vline(6, 0, 6, "#a8743a");
    p.rect(0, 1, 2, 4, "#c8905a"); p.set(4, 2, "#c8c8d4"); p.set(4, 4, "#c8c8d4"); p.vline(5, 1, 4, "#c8c8d4");
  });
}
// An ice cube with a highlight.
function iceCube() {
  return spr("bunny:cube", 6, 6, (p) => {
    p.rect(0, 0, 6, 6, ICE[0]); p.hline(0, 0, 6, ICE[1]); p.vline(0, 0, 6, ICE[1]); p.hline(1, 5, 5, ICE[2]); p.vline(5, 1, 5, ICE[2]); p.set(2, 2, "#ffffff");
  });
}
// The Don in ice: long ears through the fedora, arms crossed, cigar, on a plinth. The glint walks (2 frames).
function iceStatue(frame: number) {
  const f = frame & 1;
  return spr(`bunny:statue:${f}`, 16, 25, (p) => {
    p.rect(1, 20, 14, 5, "#bfe8ff"); p.hline(1, 20, 14, "#e8faff"); p.hline(1, 24, 14, "#5aa8d8"); p.rect(4, 22, 8, 1, "#7ac0e8");
    p.rect(5, 0, 2, 7, ICE[0]); p.rect(9, 0, 2, 7, ICE[0]); p.vline(5, 1, 5, ICE[1]); p.vline(9, 1, 5, ICE[1]); p.vline(6, 2, 4, "#ffc0d8"); p.vline(10, 2, 4, "#ffc0d8");
    p.ball(8, 15, 5, 5, ...ICE);
    p.ball(8, 9, 4, 3.5, ...ICE);
    p.rect(5, 4, 6, 2, "#7ab8e0"); p.hline(5, 5, 6, "#5aa8d8"); p.hline(3, 6, 10, "#7ab8e0");
    p.set(6, 9, "#2a6aa0"); p.set(10, 9, "#2a6aa0"); p.hline(10, 11, 4, "#a86a3a"); p.set(14, 11, "#ff8a2a");
    p.hline(4, 14, 8, "#5aa8d8"); p.hline(4, 15, 8, "#7ac0e8");
    p.set(f ? 4 : 11, f ? 12 : 17, "#ffffff"); p.set(f ? 12 : 3, f ? 16 : 18, "#ffffff");
  });
}
// A brown leather briefcase, gold latches, a banknote peeking out.
function briefcase() {
  return spr("bunny:case", 16, 13, (p) => {
    p.rect(6, 0, 4, 1, "#3a2a1a"); p.set(6, 1, "#3a2a1a"); p.set(9, 1, "#3a2a1a");
    p.rect(0, 2, 16, 11, "#6a3a1a"); p.hline(0, 2, 16, "#9a5a2a"); p.hline(0, 6, 16, "#4a2410"); p.hline(0, 12, 16, "#4a2410"); p.vline(0, 3, 9, "#8a4a22");
    p.rect(3, 5, 2, 2, "#ffd25c"); p.rect(11, 5, 2, 2, "#ffd25c"); p.set(3, 5, "#fff0a0");
    p.rect(13, 7, 3, 2, "#5ac85a"); p.set(14, 7, "#2a8a3a");
  });
}
// A banknote fluttering down: flat, then folded (2 frames).
function banknote(frame: number) {
  const f = frame & 1;
  return spr(`bunny:bill:${f}`, 9, 5, (p) => {
    if (f) { p.rect(0, 1, 9, 3, "#5ac85a"); p.hline(0, 1, 9, "#8af07a"); p.set(4, 2, "#2a8a3a"); return; }
    p.rect(0, 0, 9, 5, "#5ac85a"); p.vline(0, 0, 5, "#8af07a"); p.hline(0, 0, 9, "#8af07a"); p.disc(4.5, 2.5, 1.2, "#2a8a3a"); p.set(4, 2, "#8af07a");
  });
}
// An ice spike punching up out of the street (3 frames: low, mid, full).
function iceSpike(frame: number) {
  const f = Math.min(2, frame), h = [6, 11, 15][f];
  return spr(`bunny:spike:${f}`, 9, 16, (p) => {
    p.poly([[0, 16], [4.5, 15 - h], [9, 16]], ICE[0]);
    p.line(4, 16 - h, 2, 15, ICE[1]); p.line(5, 16 - h, 7, 15, ICE[2]);
    p.set(4, 16 - h, "#ffffff");
    p.hline(0, 15, 9, "#7ac0e8");
  });
}
// Icon: a big rabbit foot coming down on cracking ice.
function footIcon() {
  return spr("bunny:foot", 18, 18, (p) => {
    p.ball(9, 7, 6, 6.5, "#f0e6f0", "#ffffff", "#b8a8c0");
    p.ellipse(9, 9, 3, 2.4, "#ff9ac0"); p.disc(5, 4, 1.2, "#ff9ac0"); p.disc(9, 2.6, 1.2, "#ff9ac0"); p.disc(13, 4, 1.2, "#ff9ac0");
    p.hline(1, 15, 16, "#9ad8f6"); p.line(3, 15, 1, 17, "#e8faff"); p.line(9, 15, 8, 17, "#e8faff"); p.line(14, 15, 16, 17, "#e8faff");
    p.set(0, 13, "#ffffff"); p.set(17, 13, "#ffffff");
  });
}

// ---------------------------------------------------------------- the pack
export const bunny = {
  cls: "bunny",
  skills: {
    themuscle: { name: "The Muscle", element: null, cooldown: 7, damage: 12, icon: 340, sound: "bunny-knuckles",
      describe: (n: number) => `${n >= 4 ? "Three" : "Two"} rubber ducks in shades circle you for ${(4 + n * 0.4).toFixed(1)}s and shove anyone who gets close: ${lv(n, 12, 4)} damage and a hard push back.`,
      evo: { name: "Family Business", text: "The ducks stop waiting: they storm the nearest enemy, rough it up and stun it, then come back to you." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 200)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 2 + (s.level >= 4 ? 1 : 0) + st.multi, life = (4 + s.level * 0.4) * st.duration, R = 30 * st.area;
        k.quip(run, run.px, run.py - 36, c.evo ? "get 'em, boys" : "boys.", "#ffd84a", 0.8);
        for (let i = 0; i < n; i++) {
          let ang = (i / n) * Math.PI * 2, tgt: Enemy | null = null, rush = 0, rest = 0.5 + i * 0.3;
          const hit = new Map<number, number>();
          k.junk(run, "bunny-muscle", run.px, run.py, 0.01, 0, c.dmg, null, { inert: true, ghost: true, life, spin: 0, r: 7, tick: (b, dt) => {
            ang += dt * 3.4;
            let gx = run.px + Math.cos(ang) * R, gy = run.py - 2 + Math.sin(ang) * R * 0.7;
            if (c.evo) {
              rest -= dt;
              if (tgt && (tgt.dead || rush > 0.8)) { tgt = null; rest = 0.5; }
              if (!tgt && rest <= 0) { tgt = run.nearest(b.x, b.y, 120, undefined, false); rush = 0; }
              if (tgt) {
                rush += dt;
                const dx = tgt.x - b.x, dy = tgt.y - b.y, d = Math.hypot(dx, dy) || 1, step = Math.min(d, 260 * dt);
                b.x += (dx / d) * step; b.y += (dy / d) * step; b.vx = dx >= 0 ? 0.01 : -0.01;
                if (d < tgt.r + 8) {
                  run.dealDamage(tgt, b.damage * 1.5, null, { knock: 220, kx: dx / d, ky: dy / d, stun: 0.6 });
                  k.impact(run, tgt.x, tgt.y - tgt.r, 9, "blunt");
                  k.quip(run, tgt.x, tgt.y - tgt.r * 2 - 6, "capisce?", "#ffd84a", 0.4);
                  tgt = null; rest = 1.1;
                }
                gx = b.x; gy = b.y;
              }
            }
            if (!tgt) { const dx = gx - b.x, dy = gy - b.y; b.x += dx * Math.min(1, dt * 12); b.y += dy * Math.min(1, dt * 12); if (Math.abs(dx) > 0.5) b.vx = dx >= 0 ? 0.01 : -0.01; }
            // Shove anyone who gets too close to the boss.
            run.eachEnemyNear(b.x, b.y, 30, (e) => {
              if (Math.hypot(e.x - b.x, e.y - b.y) > 9 + e.r) return;
              if (run.time - (hit.get(e.id) ?? -9) < 0.5) return;
              hit.set(e.id, run.time);
              const dx = e.x - run.px, dy = e.y - run.py, d = Math.hypot(dx, dy) || 1;
              run.dealDamage(e, b.damage, null, { knock: 160, kx: dx / d, ky: dy / d });
              run.burst(e.x, e.y - e.r, "#ffd84a", 3, 60, "spark");
            });
          } });
        }
      } },
    cigarflick: { name: "Cigar Flick", element: "fire", cooldown: 3, damage: 18, icon: 341, sound: "bunny-flick",
      describe: (n: number) => `Flick a lit cigar into the crowd. It bounces ${3 + Math.floor(n / 3)} times along the street, every bounce a burst of embers for ${lv(n, 18, 5.5)} damage and a burn.`,
      evo: { name: "Havana Nights", text: "The butt hunts down a new enemy on every bounce, six bounces, and leaves burning ash wherever it lands." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const hops = c.evo ? 6 : 3 + Math.floor(s.level / 3), R = 22 * st.area, seen = new Set<number>([t0.id]);
        let ux = t0.x - run.px, uy = t0.y - run.py;
        const d0 = Math.hypot(ux, uy) || 1; ux /= d0; uy /= d0;
        const hop = (sx: number, sy: number, tx: number, ty: number, left: number, flight: number): void => {
          k.junk(run, "bunny-cigar", sx, sy, 0, 0, c.dmg, "fire", { sx, sy, tx, ty, flight, life: flight + 1, spin: 14, land: (b) => {
            k.blast(run, tx, ty, R, b.damage, "fire", {}, 70);
            k.impact(run, tx, ty - 3, 9, "fire", left === 0);
            if (c.evo) run.zones.push({ kind: "fire", x: tx, y: ty, r: 14 * st.area, dps: b.damage * 0.3, el: "fire", t: 0, life: 2 * st.duration, tick: 0, hostile: false, lv: s.level });
            if (left <= 0) { k.quip(run, tx, ty - 22, "*fssst*", "#ffb060", 0.6); return; }
            let nx = tx + ux * 40, ny = ty + uy * 40;
            if (c.evo) { const e = run.nearest(tx, ty, 120, seen, false); if (e) { seen.add(e.id); nx = e.x; ny = e.y; } }
            hop(tx, ty - 4, nx, ny, left - 1, 0.3);
          } });
        };
        for (let i = 0; i <= st.multi; i++) hop(run.px, run.py - 18, t0.x + i * 16, t0.y - i * 10, hops - 1, 0.45);
        k.quip(run, run.px, run.py - 36, "*flick*", "#ffb060", 0.4);
      } },
    cannoli: { name: "Bad Cannoli", element: "toxic", cooldown: 6, damage: 8, icon: 342, sound: "bunny-cannoli",
      describe: (n: number) => `Leave a box of cannoli in the crowd. Nobody can resist: they gather round it, then it bursts for ${lv(n, 8, 2.5) * 3} damage into a toxic cream cloud, ${lv(n, 8, 2.5)} per tick for ${(3 + n * 0.3).toFixed(1)}s.`,
      evo: { name: "Family Recipe", text: "The box keeps calling them over for the whole cloud and bursts twice more while they're gathered." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        k.toss(run, "bunny-cannolibox", t0.x, t0.y, c.dmg, "toxic", 0.5, (b) => {
          const x = b.tx!, y = b.ty!, R = (30 + s.level * 3) * st.area, cloud = (3 + s.level * 0.3) * st.duration, lure = 1.5;
          const pops = c.evo ? [lure, lure + 1.6, lure + 3.2] : [lure];
          let next = 0;
          k.quip(run, x, y - 24, "free cannoli!", "#fff6df", 0.9);
          k.junk(run, "bunny-cannolibox", x, y - 3, 0.01, 0, c.dmg, "toxic", { inert: true, ghost: true, spin: 0, life: c.evo ? lure + cloud : lure + 0.05, tick: (q, dt) => {
            if (q.t < lure || c.evo) k.drag(run, x, y, 90 * st.area, 60, dt);
            if (next >= pops.length || q.t < pops[next]) return;
            next++;
            k.blast(run, x, y, R, q.damage * 3, "toxic", {}, 90);
            k.impact(run, x, y - 4, R * 0.6, "toxic", next === 1);
            if (next === 1) run.zones.push({ kind: "cloud", x, y, r: R, dps: q.damage, el: "toxic", t: 0, life: cloud, tick: 0, hostile: false, lv: s.level });
            run.burst(x, y - 6, "#fff6df", 12, 110, "shard");
            k.quip(run, x, y - 30, next === 1 ? "MANGIA!" : "seconds?", "#8cf05a", 1);
            // Cannoli fly out of the box.
            for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2; k.junk(run, "bunny-cannoli", x, y - 6, Math.cos(a) * 90, Math.sin(a) * 50 - 50, 0, null, { inert: true, ghost: true, life: 0.5, spin: 9 }); }
          } });
        }, { spin: 6 });
      } },
    redphone: { name: "The Red Phone", element: "volt", cooldown: 4, damage: 22, icon: 343, sound: "bunny-ring",
      describe: (n: number) => `Drop the red phone in the crowd. It rings once, then the line crackles through ${3 + Math.floor(n / 2)} enemies, ${lv(n, 22, 7)} volt damage each.`,
      evo: { name: "Conference Call", text: "The phone stays on the street for 5s and rings every 0.8s; every call stuns the whole line." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const jumps = 3 + Math.floor(s.level / 2) + st.multi;
        k.toss(run, "bunny-phone", t0.x, t0.y, c.dmg, "volt", 0.45, (b) => {
          const x = b.tx!, y = b.ty!;
          let ring = 0.45, calls = 0;
          k.junk(run, "bunny-phone", x, y - 4, 0.01, 0, b.damage, "volt", { inert: true, ghost: true, spin: 0, life: c.evo ? 5 * st.duration : 0.6, tick: (q, dt) => {
            ring -= dt;
            if (ring > 0) return;
            ring = c.evo ? 0.8 : 99;
            calls++;
            k.quip(run, x, y - 24, calls === 1 ? "it's for you." : "RING RING", "#c39bff", 0.8);
            const skip = new Set<number>();
            let fx = x, fy = y - 8;
            for (let i = 0; i < jumps; i++) {
              const e = run.nearest(fx, fy, 110, skip, false);
              if (!e) break;
              skip.add(e.id);
              run.beams.push({ pts: [{ x: fx, y: fy }, { x: e.x, y: e.y - e.r }], life: 0.2, max: 0.2, color: "#c39bff", width: 2, jag: 6 });
              run.dealDamage(e, q.damage, "volt", { stun: c.evo ? 0.4 : 0.15, knock: 30 });
              if (i === 0) k.impact(run, e.x, e.y - e.r, 8, "volt");
              else run.burst(e.x, e.y - e.r, "#e8d8ff", 4, 70, "spark");
              fx = e.x; fy = e.y - e.r;
            }
          } });
        }, { spin: 5 });
      } },
    champagne: { name: "Bubbly on Ice", element: "frost", cooldown: 3.5, damage: 20, icon: 344, sound: "bunny-pop",
      describe: (n: number) => `Pop a bottle at the nearest enemy: the cork flies through ${2 + Math.floor(n / 2)} enemies for ${lv(n, 20, 6)} damage and the ice bucket sprays cubes over everything in front of you.`,
      evo: { name: "Victory Toast", text: "Six bottles pop at once in a ring around you, and every cork freezes what it hits." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 200);
        if (!t0) { s.cd = 0.25; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        const dirs = c.evo ? [0, 1, 2, 3, 4, 5].map((i) => base + (i * Math.PI) / 3) : Array.from({ length: 1 + st.multi }, (_, i) => base + (i - st.multi / 2) * 0.3);
        for (const a of dirs) {
          const ux = Math.cos(a), uy = Math.sin(a), ox = run.px + ux * 10, oy = run.py - 14 + uy * 6;
          k.junk(run, "bunny-bubbly", ox, oy, ux * 0.01, uy * 0.01, 0, null, { inert: true, ghost: true, life: 0.35 });
          k.junk(run, "bunny-cork", ox + ux * 10, oy + uy * 10, ux * 340, uy * 340, c.dmg, "frost", { r: 4, pierce: 2 + Math.floor(s.level / 2), life: 0.8, spin: 20, onHit: (e, b) => {
            run.dealDamage(e, b.damage, "frost", { knock: 90, kx: ux, ky: uy, slow: 0.5, slowT: 1.2, freeze: c.evo ? 0.7 : 0 });
            k.impact(run, e.x, e.y - e.r, 6, "ice");
          } });
          for (let i = 0; i < 4; i++) {
            const aa = a + (i - 1.5) * 0.24;
            k.junk(run, "bunny-cube", ox, oy, Math.cos(aa) * (200 + i * 12), Math.sin(aa) * (200 + i * 12), c.dmg * 0.4, "frost", { r: 4, life: 0.32, spin: 12, onHit: (e, b) => {
              run.dealDamage(e, b.damage, "frost", { slow: 0.5, slowT: 1, knock: 40, kx: Math.cos(aa), ky: Math.sin(aa) });
              run.burst(e.x, e.y - e.r, "#e8faff", 3, 60, "shard");
            } });
          }
          for (let i = 0; i < 6; i++) run.particles.push({ x: ox + ux * 12, y: oy + uy * 12, vx: ux * (60 + Math.random() * 80) + (Math.random() - 0.5) * 40, vy: uy * 60 - 30 - Math.random() * 40, life: 0.5, max: 0.5, color: Math.random() < 0.5 ? "#fff6df" : "#ffe8a0", size: 1, kind: "spark", grav: 200 });
        }
        k.quip(run, run.px, run.py - 36, c.evo ? "SALUTE!" : "*POP*", "#ffd25c", 0.7);
      } },
    icestatue: { name: "Ice Statue", element: "frost", cooldown: 9, damage: 30, icon: 345, sound: "bunny-chisel",
      describe: (n: number) => `Put up an ice statue of yourself. Enemies can't stop admiring it: they're drawn in and chilled, and after ${(3 + n * 0.3).toFixed(1)}s it shatters for ${lv(n, 30, 10)} damage and freezes them.`,
      evo: { name: "Hall of Fame", text: "The statue bursts into ten ice shards that freeze what they hit, and a second statue rises from the rubble for one more round." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 200);
        if (!t0) { s.cd = 0.5; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), x = run.px + t.x * 40, y = run.py + t.y * 30;
        const statue = (gen: number) => {
          const life = (3 + s.level * 0.3) * st.duration * (gen ? 0.6 : 1), R = 44 * st.area, m = new Map<number, number>();
          k.impact(run, x, y - 8, 10, "ice");
          run.burst(x, y - 8, "#e8faff", 8, 70, "shard");
          k.junk(run, "bunny-statue", x, y - 8, run.face * 0.01, 0, c.dmg, "frost", { inert: true, ghost: true, spin: 0, life, tick: (b, dt) => {
            k.drag(run, x, y, 100 * st.area, 45, dt);
            run.eachEnemyNear(x, y, 40, (e) => {
              if (Math.hypot(e.x - x, e.y - y) > 14 + e.r) return;
              if (run.time - (m.get(e.id) ?? -9) < 0.5) return;
              m.set(e.id, run.time);
              run.dealDamage(e, b.damage * 0.2, "frost", { slow: 0.5, slowT: 0.8, quiet: true });
            });
            if (Math.random() < dt * 0.7) k.quip(run, x, y - 36, ["bellissimo", "*admires*", "what a guy"][Math.floor(Math.random() * 3)], "#bfe8ff", 1);
            if (b.life > dt) return;
            k.blast(run, x, y, R, b.damage, "frost", { freeze: 0.8 }, 140);
            k.impact(run, x, y - 8, R * 0.6, "ice", true);
            k.quip(run, x, y - 30, "*CRACK*", "#e8faff", 0.8);
            if (!c.evo) return;
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * Math.PI * 2;
              k.shot(run, "shard", x, y - 10, Math.cos(a), Math.sin(a), 240, b.damage * 0.5, "frost", { pierce: 1, life: 0.7, onHit: (e, q) => run.dealDamage(e, q.damage, "frost", { freeze: 0.6, knock: 60, kx: Math.cos(a), ky: Math.sin(a) }) });
            }
            if (!gen) run.later(0.35, () => statue(1));
          } });
        };
        statue(0);
      } },
    hushmoney: { name: "Hush Money", element: null, cooldown: 5, damage: 24, icon: 346, sound: "bunny-cash",
      describe: (n: number) => `Toss a briefcase of cash into the crowd. It bursts open for ${lv(n, 24, 7)} damage, and everyone nearby scrambles for the money: stunned for ${(0.8 + n * 0.1).toFixed(1)}s and marked to take 25% more damage.`,
      evo: { name: "Off the Books", text: "Cash keeps raining on the spot for 3s: anyone under it stays distracted, marked and slowed, and gets paper cuts." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        // Banknotes flutter down: a little sway, slow fall. Cosmetic only.
        const flutter = (q: { t: number; x: number; vx: number; vy: number }, dt: number) => { q.vy = Math.min(35, q.vy + 170 * dt); q.vx *= 1 - dt * 2.5; q.x += Math.sin(q.t * 9) * 26 * dt; };
        k.toss(run, "bunny-case", t0.x, t0.y, c.dmg, null, 0.5, (b) => {
          const x = b.tx!, y = b.ty!, R = 36 * st.area;
          k.blast(run, x, y, R, b.damage, null, { stun: 0.8 + s.level * 0.1 }, 40);
          run.eachEnemyNear(x, y, R + 20, (e) => { if (Math.hypot(e.x - x, e.y - y) < R + e.r) e.mark = run.time; });
          k.impact(run, x, y - 4, 14, "blunt");
          k.quip(run, x, y - 28, "KEEP THE CHANGE", "#8af07a", 0.9);
          for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2; k.junk(run, "bunny-bill", x, y - 6, Math.cos(a) * 80, Math.sin(a) * 40 - 80, 0, null, { inert: true, ghost: true, life: 1.1, spin: 0, tick: flutter }); }
          if (!c.evo) return;
          let drop = 0;
          const m = new Map<number, number>();
          k.junk(run, "", x, y, 0, 0, b.damage * 0.25, null, { inert: true, ghost: true, life: 3 * st.duration, tick: (q, dt) => {
            drop -= dt;
            if (drop <= 0) { drop = 0.12; k.junk(run, "bunny-bill", x + (Math.random() - 0.5) * R * 2, y - 50 + (Math.random() - 0.5) * R, (Math.random() - 0.5) * 20, 20, 0, null, { inert: true, ghost: true, life: 1.3, spin: 0, tick: flutter }); }
            run.eachEnemyNear(x, y, R + 20, (e) => {
              if (Math.hypot(e.x - x, e.y - y) > R + e.r) return;
              e.mark = run.time; e.slow = Math.max(e.slow, 0.5); e.slowT = Math.max(e.slowT, 0.3);
              if (run.time - (m.get(e.id) ?? -9) < 0.5) return;
              m.set(e.id, run.time);
              run.dealDamage(e, q.damage, null, { quiet: true });
            });
          } });
        }, { spin: 7 });
      } },
    thumper: { name: "Impatient Foot", element: "frost", cooldown: 2.5, damage: 16, icon: 347, sound: "bunny-thump",
      describe: (n: number) => `Thump-thump. The Don is not a patient rabbit: a line of ${5 + n} ice spikes cracks out toward the nearest enemy, ${lv(n, 16, 5)} damage and a chill to everything it runs over.`,
      evo: { name: "Bad Mood", text: "Four lines crack out in a cross, and the last spike of each one freezes solid whatever it catches." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 170);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        const dirs = c.evo ? [0, 1, 2, 3].map((i) => base + (i * Math.PI) / 2) : [base];
        const n = 5 + s.level, gap = 14 * st.area, x0 = run.px, y0 = run.py;
        for (const a of dirs) {
          const ux = Math.cos(a), uy = Math.sin(a), done = new Set<number>();
          for (let i = 1; i <= n; i++) run.later(i * 0.045, () => {
            const x = x0 + ux * gap * i, y = y0 + uy * gap * i * 0.8, last = i === n;
            k.junk(run, "bunny-spike", x, y - 6, 0.01, 0, 0, null, { inert: true, ghost: true, life: 0.5, spin: 0, scale: last && c.evo ? 1.5 : 1 });
            run.eachEnemyNear(x, y, 40, (e) => {
              if (done.has(e.id) || Math.hypot(e.x - x, e.y - y) > 12 * st.area + e.r) return;
              done.add(e.id);
              run.dealDamage(e, c.dmg, "frost", { knock: 50, kx: ux, ky: uy, slow: 0.5, slowT: 1.2, freeze: last && c.evo ? 0.9 : 0 });
            });
            if (last) k.impact(run, x, y - 4, c.evo ? 12 : 8, "ice", c.evo);
            else run.burst(x, y - 3, "#e8faff", 3, 50, "shard");
          });
        }
        k.quip(run, run.px, run.py - 34, "*thump thump*", "#bfe8ff", 0.5);
      } },
  },
  art: {
    "bunny-muscle": muscleDuck, "bunny-cigar": cigar, "bunny-cannolibox": () => pastryBox(), "bunny-cannoli": () => cannoli(), "bunny-phone": phone,
    "bunny-bubbly": () => bubbly(), "bunny-cork": () => cork(), "bunny-cube": () => iceCube(), "bunny-statue": iceStatue, "bunny-case": () => briefcase(),
    "bunny-bill": banknote, "bunny-spike": iceSpike,
  },
  icons: {
    340: () => [muscleDuck(0), 2, 3],
    341: () => [cigar(1), 4, 8],
    342: () => [cannoliIcon(), 3, 2],
    343: () => [phone(1), 2, 3],
    344: () => [bubbly(), 1, 7],
    345: () => [iceStatue(0), 3, -1],
    346: () => [briefcase(), 3, 4],
    347: () => [footIcon(), 2, 2],
  },
  sounds: {
    "bunny-knuckles": (a, r) => { [0, 0.05, 0.1].forEach((d) => a.hiss(0.025, 0.08, 1800 + d * 4000, d)); a.tone(320 * r, 200, 0.12, 0.04, "square", 0.16); },
    "bunny-flick": (a, r) => { a.tone(1300 * r, 500, 0.05, 0.04, "triangle"); a.hiss(0.35, 0.03, 7000, 0.05); },
    "bunny-cannoli": (a, r) => { a.hiss(0.1, 0.04, 2600); a.tone(200 * r, 250, 0.3, 0.04, "sine", 0.1); a.tone(250 * r, 210, 0.2, 0.03, "sine", 0.4); },
    "bunny-ring": (a, r) => { for (let i = 0; i < 6; i++) a.tone((i % 2 ? 1250 : 1550) * r, i % 2 ? 1250 : 1550, 0.04, 0.03, "square", i * 0.045); },
    "bunny-pop": (a, r) => { a.tone(950 * r, 180, 0.06, 0.08, "square"); a.hiss(0.45, 0.035, 8000, 0.05); },
    "bunny-chisel": (a, r) => { [0, 0.09, 0.18].forEach((d, i) => a.tone((2300 + i * 200) * r, 1900, 0.03, 0.04, "triangle", d)); a.hiss(0.2, 0.03, 5000, 0.2); },
    "bunny-cash": (a, r) => { a.hiss(0.08, 0.05, 3000); a.tone(2100 * r, 2100, 0.12, 0.04, "triangle", 0.08); a.tone(2650 * r, 2650, 0.25, 0.04, "triangle", 0.14); },
    "bunny-thump": (a, r) => { a.tone(95 * r, 40, 0.12, 0.1, "sine"); a.tone(95 * r, 40, 0.12, 0.1, "sine", 0.14); a.hiss(0.15, 0.03, 4500, 0.2); },
  },
} satisfies Pack;
