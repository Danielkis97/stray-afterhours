import { lv, sprite, type Pack } from "./api";
import type { Enemy } from "../game/types";
import type { Pix } from "../gfx/pixel";

// sprite() with a 1 px transparent margin, so the ink outline also wraps pixels painted on the edge.
const spr = (key: string, w: number, h: number, paint: (p: Pix) => void) => sprite(key, w + 2, h + 2, (p) => { p.ox = 1; p.oy = 1; paint(p); });

// Clown Bot, part 2 (owner 29.10.: 16 own skills per Stray): a killer clown robot with a prank shop in its chest.
// Wind-up teeth, a jack-in-the-box, a boxing glove on a spring, whoopee cushions, a joy buzzer, ice cream,
// trick candles that won't stay out, and of course the robot doing the robot.

const INK = "#16121f";

// ---------------------------------------------------------------- sprites
// Wind-up chattering teeth on little orange feet; the jaw snaps open and shut (2 frames).
function teeth(frame: number) {
  const o = frame & 1 ? 2 : 0;
  return spr(`robot:teeth:${frame & 1}`, 14, 14, (p) => {
    p.ball(7, 9 + o, 6, 2, "#ff7a9a", "#ffb0c0", "#c84a6a");
    for (let x = 2; x <= 10; x += 2) { p.rect(x, 7 + o, 2, 2, "#ffffff"); p.set(x + 1, 7 + o, "#d8d8e0"); }
    p.ball(7, 3, 6, 2.5, "#ff7a9a", "#ffb0c0", "#c84a6a");
    for (let x = 2; x <= 10; x += 2) { p.rect(x, 5, 2, 2, "#ffffff"); p.set(x + 1, 6, "#d8d8e0"); }
    p.rect(0, 2, 1, 4, "#ffd25c"); p.set(0, 1, "#ffd25c"); p.set(0, 6, "#ffd25c");
    p.rect(3, 13, 3, 1, "#ff8a2a"); p.rect(8, 13, 3, 1, "#ff8a2a");
  });
}
// A jack-in-the-box: red box, yellow diamond, blue lid, the crank turns (2 frames).
function jackBox(frame: number) {
  const f = frame & 1;
  return spr(`robot:jackbox:${f}`, 17, 15, (p) => {
    p.rect(1, 3, 12, 12, "#d8302a"); p.rect(1, 3, 12, 2, "#ff6a5a"); p.vline(12, 3, 12, "#8a1a1a"); p.hline(1, 14, 12, "#8a1a1a");
    p.poly([[7, 6], [10, 9], [7, 12], [4, 9]], "#ffd25c"); p.set(7, 9, "#fff0a0");
    p.rect(0, 1, 14, 2, "#5ad8ff"); p.hline(0, 1, 14, "#bff0ff");
    p.hline(13, 9, 2, "#c8c8d4"); p.vline(15, f ? 6 : 9, 4, "#c8c8d4"); p.rect(15, f ? 5 : 12, 2, 2, "#ffd25c");
  });
}
// What comes out: a clown head on a spring, red nose, orange tufts, a little cone hat.
function jackHead() {
  return spr("robot:jackhead", 15, 28, (p) => {
    for (let i = 0; i < 7; i++) { const y = 27 - i * 2; p.line(4, y, 10, y - 1, i % 2 ? "#c8c8d4" : "#e8e8f0"); }
    p.ball(2, 9, 2.2, 2.8, "#ff8a2a", "#ffb04a", "#c85a1a"); p.ball(12, 9, 2.2, 2.8, "#ff8a2a", "#ffb04a", "#c85a1a");
    p.ball(7, 10, 5.5, 5, "#f6f0e6", "#ffffff", "#c8c0b8");
    p.poly([[4, 6], [7, 0], [10, 6]], "#5ad8ff"); p.set(7, 0, "#ffd25c"); p.set(6, 4, "#ffd25c");
    p.set(5, 9, INK); p.set(9, 9, INK); p.disc(7, 11, 1.4, "#ff3a3a"); p.set(6, 10, "#ffb0b0");
    p.line(4, 13, 7, 14, "#d8302a"); p.line(7, 14, 10, 13, "#d8302a");
  });
}
// A red boxing glove pointing right, white cuff.
function glove() {
  return spr("robot:glove", 14, 11, (p) => {
    p.rect(0, 2, 4, 7, "#f6f0e6"); p.vline(0, 2, 7, "#c8c0b8"); p.set(2, 4, "#d8302a"); p.set(2, 6, "#d8302a");
    p.ball(8, 5, 5.5, 5, "#d8302a", "#ff6a5a", "#8a1a1a");
    p.ellipse(7, 8, 2.5, 1.4, "#b8202a"); p.line(9, 1, 9, 6, "#8a1a1a"); p.set(10, 2, "#ffb0a0");
  });
}
// A pink whoopee cushion with its nozzle.
function cushion() {
  return spr("robot:cushion", 16, 10, (p) => {
    p.ball(9, 5, 6.5, 4, "#ff7aa8", "#ffb0cc", "#c84a7a");
    p.rect(0, 3, 4, 4, "#e85a90"); p.hline(0, 3, 4, "#ffb0cc"); p.rect(0, 4, 1, 2, "#6a1a3a"); p.vline(3, 3, 4, "#c84a7a");
    p.line(4, 5, 15, 5, "#d85a8a"); p.set(15, 4, "#d85a8a");
    p.hline(7, 2, 4, "#ffffff"); p.set(6, 3, "#ffd0e0");
  });
}
// A white clown glove going in for a high five, a joy buzzer in the palm; sparks on frame 1.
function hand(frame: number) {
  const f = frame & 1;
  return spr(`robot:hand:${f}`, 15, 15, (p) => {
    p.rect(3, 1, 2, 6, "#ffffff"); p.rect(5, 0, 2, 7, "#ffffff"); p.rect(7, 0, 2, 7, "#ffffff"); p.rect(9, 1, 2, 6, "#ffffff");
    p.vline(5, 1, 5, "#d8d8e0"); p.vline(7, 1, 5, "#d8d8e0"); p.vline(9, 2, 4, "#d8d8e0");
    p.rect(11, 7, 3, 2, "#ffffff");
    p.ball(7, 9, 5, 4, "#ffffff", "#ffffff", "#c8c8d4");
    p.disc(7, 9, 2, "#a8acbc"); p.set(7, 9, "#ffd25c"); p.set(6, 8, "#e8e8f0");
    p.hline(4, 13, 7, "#d8302a"); p.hline(4, 14, 7, "#ffd25c");
    if (f) { p.set(1, 9, "#ffd25c"); p.set(0, 7, "#fff6a0"); p.set(13, 11, "#ffd25c"); p.set(14, 13, "#fff6a0"); p.set(12, 2, "#ffd25c"); }
  });
}
// A scoop of ice cream with sprinkles; three flavours.
const FLAVOUR = [["#ff9ac0", "#ffd0e0", "#d86a90"], ["#9af0c8", "#d8fff0", "#5ab890"], ["#8a5a3a", "#b8865a", "#5a3416"]] as const;
function scoop(i: number) {
  return spr(`robot:scoop:${i}`, 11, 11, (p) => {
    const [b, l, s] = FLAVOUR[i];
    p.ball(5, 5, 4.5, 4.5, b, l, s);
    p.set(2, 9, b); p.set(7, 10, b); p.set(8, 9, b);
    p.set(3, 3, "#5ad8ff"); p.set(6, 4, "#ffd25c"); p.set(5, 2, "#8cf05a"); p.set(7, 6, "#ff5a5a");
  });
}
// Icon: a cone with a pink scoop.
function coneIcon() {
  return spr("robot:cone", 12, 19, (p) => {
    p.poly([[1, 8], [11, 8], [6, 19]], "#d8a060"); p.line(3, 9, 7, 16, "#a8743a"); p.line(9, 9, 5, 16, "#a8743a"); p.hline(1, 8, 10, "#f0c890");
    p.ball(6, 5, 5, 4.5, ...FLAVOUR[0]); p.set(3, 9, FLAVOUR[0][0]); p.set(9, 9, FLAVOUR[0][0]);
    p.set(4, 3, "#5ad8ff"); p.set(7, 4, "#ffd25c"); p.set(6, 2, "#8cf05a");
  });
}
// A striped birthday candle; the flame flickers (3 frames).
function candle(frame: number) {
  const f = ((frame % 3) + 3) % 3;
  return spr(`robot:candle:${f}`, 7, 16, (p) => {
    p.rect(2, 6, 4, 10, "#f6f6fa"); p.vline(2, 6, 10, "#ffffff"); p.vline(5, 6, 10, "#c8c8d4");
    for (const y of [7, 10, 13]) p.line(2, y + 2, 5, y, "#ff5a7a");
    p.set(4, 5, "#2a2a2a");
    const dx = [0, -1, 1][f];
    p.ellipse(4 + dx * 0.5, 2.5, 1.6, 2.4, "#ff8a2a"); p.ellipse(4 + dx * 0.5, 3, 1, 1.5, "#ffd25c"); p.set(4, 3, "#fff6a0");
  });
}
// A small fireball flying right (rotated to its heading).
function flame(frame: number) {
  const f = frame & 1;
  return spr(`robot:flame:${f}`, 9, 7, (p) => {
    p.poly([[0, 3], [5, 0], [5, 6]], "#ff6a2a"); p.ellipse(5.5, 3, 3, 2.6, "#ff8a2a"); p.ellipse(6, 3, 1.8, 1.6, "#ffd25c"); p.set(6 + f, 3, "#fff6a0");
    if (f) p.set(1, 1, "#ffd25c"); else p.set(1, 5, "#ffd25c");
  });
}
// A two-tier birthday cake, pink icing, sprinkles, on a plate.
function cake() {
  return spr("robot:cake", 26, 17, (p) => {
    p.hline(0, 16, 26, "#c8c8d4"); p.hline(1, 15, 24, "#e8e8f0");
    p.rect(1, 8, 24, 7, "#f6d8b0"); p.vline(24, 8, 7, "#c8a070"); p.rect(1, 7, 24, 2, "#ff9ac0");
    for (const x of [3, 8, 14, 20]) p.vline(x, 9, 2 + (x % 3), "#ff9ac0");
    p.rect(5, 2, 16, 6, "#f6d8b0"); p.vline(20, 2, 6, "#c8a070"); p.rect(5, 1, 16, 2, "#ff9ac0"); p.hline(5, 1, 16, "#ffd0e0");
    for (const [x, y, col] of [[7, 5, "#5ad8ff"], [11, 4, "#ffd25c"], [16, 5, "#8cf05a"], [4, 12, "#ffd25c"], [12, 11, "#5ad8ff"], [19, 12, "#ff5a5a"]] as const) p.set(x, y, col);
  });
}
// A boombox, speakers pumping (2 frames).
function boombox(frame: number) {
  const f = frame & 1;
  return spr(`robot:boombox:${f}`, 19, 13, (p) => {
    p.hline(4, 0, 11, "#c8c8d4"); p.vline(4, 0, 3, "#c8c8d4"); p.vline(14, 0, 3, "#c8c8d4");
    p.rect(0, 3, 19, 10, "#3a3a4e"); p.hline(0, 3, 19, "#5a5a72"); p.hline(0, 12, 19, "#22222e");
    for (const x of [4, 14]) { p.ball(x, 8, f ? 3.4 : 3, f ? 3.4 : 3, "#5a5a72", "#8a8aa6", "#22222e"); p.disc(x, 8, f ? 1.5 : 1, "#ffd25c"); }
    p.rect(7, 5, 5, 3, "#8ab8ff"); p.set(8, 6, "#16121f"); p.set(10, 6, "#16121f"); p.rect(8, 10, 3, 1, "#ff5a5a");
  });
}

// ---------------------------------------------------------------- the pack
export const robot = {
  cls: "robot",
  skills: {
    windupteeth: { name: "Wind-Up Teeth", element: null, cooldown: 7, damage: 10, icon: 350, sound: "robot-chatter",
      describe: (n: number) => `Wind up ${2 + Math.floor(n / 2)} sets of chattering teeth and let them go. For ${6 + n}s they hop after enemies and bite for ${lv(n, 10, 3)} damage.`,
      evo: { name: "Dentures Deluxe", text: "The teeth clamp on and don't let go: a bitten enemy is held in place and chewed until it drops, then they jump the next one." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 220)) { s.cd = 0.5; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 2 + Math.floor(s.level / 2) + st.multi, life = (6 + s.level) * st.duration;
        k.quip(run, run.px, run.py - 36, "*crrrk crrrk*", "#ffb0c0", 0.7);
        for (let i = 0; i < n; i++) {
          let tgt: Enemy | null = null, look = 0, bite = 0;
          const a = (i / n) * Math.PI * 2;
          k.junk(run, "robot-teeth", run.px + Math.cos(a) * 12, run.py + Math.sin(a) * 8, Math.cos(a) * 0.01 || 0.01, 0, c.dmg, null, { inert: true, ghost: true, life, spin: 0, r: 6, tick: (b, dt) => {
            look -= dt; bite -= dt;
            if (!tgt || tgt.dead || look <= 0) { if (!(c.evo && tgt && !tgt.dead)) tgt = run.nearest(b.x, b.y, 170, undefined, false); look = 0.4; }
            if (!tgt) return;
            const dx = tgt.x - b.x, dy = tgt.y - b.y, d = Math.hypot(dx, dy) || 1;
            b.vx = dx >= 0 ? 0.01 : -0.01;
            if (d > tgt.r + 6) {
              // Little hops: fast, stop, fast.
              const sp = (Math.sin(b.t * 16) > -0.3 ? 120 : 20) * dt;
              b.x += (dx / d) * Math.min(d, sp); b.y += (dy / d) * Math.min(d, sp);
              return;
            }
            if (c.evo) { b.x = tgt.x - b.vx * 300; b.y = tgt.y - 2; if (!tgt.def.boss) tgt.stun = Math.max(tgt.stun, 0.15); }
            if (bite > 0) return;
            bite = c.evo ? 0.3 : 0.45;
            run.dealDamage(tgt, b.damage, null, { knock: c.evo ? 0 : 40, kx: dx / d, ky: dy / d });
            run.burst(tgt.x, tgt.y - tgt.r, "#ffffff", 3, 50, "shard");
            k.quip(run, tgt.x, tgt.y - tgt.r * 2 - 6, "CHOMP", "#ffb0c0", 0.12);
          } });
        }
      } },
    jackinbox: { name: "Jack-in-the-Box", element: null, cooldown: 4, damage: 30, icon: 351, sound: "robot-pop",
      describe: (n: number) => `Drop a jack-in-the-box by the crowd. It cranks out a little tune, then POP: the clown on the spring punches everything around it for ${lv(n, 30, 9)} damage and a big knockback.`,
      evo: { name: "Surprise Party", text: "The box stays for 5s and pops at anyone who comes close, again and again, in a shower of confetti." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        k.toss(run, "robot-jackbox", t0.x, t0.y, c.dmg, null, 0.45, (b) => {
          const x = b.tx!, y = b.ty!, R = 34 * st.area;
          let wind = 0.8, pops = 0;
          k.junk(run, "robot-jackbox", x, y - 4, 0.01, 0, b.damage, null, { inert: true, ghost: true, spin: 0, life: c.evo ? 5 * st.duration : 0.85, tick: (q, dt) => {
            wind -= dt;
            if (wind > 0) { if (Math.random() < dt * 5) k.quip(run, x + (Math.random() - 0.5) * 10, y - 22, ["ding", "dong", "dee"][Math.floor(Math.random() * 3)], "#5ad8ff", 1); return; }
            if (c.evo && !run.nearest(x, y, R, undefined, false)) return;
            wind = c.evo ? 0.7 : 99;
            pops++;
            k.blast(run, x, y, R, q.damage, null, { stun: 0.3 }, 220);
            k.impact(run, x, y - 14, 10, "blunt");
            if (c.evo) k.impact(run, x, y - 20, 10, "confetti");
            k.junk(run, "robot-jackhead", x, y - 18, 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life: 0.35 });
            k.quip(run, x, y - 40, pops === 1 ? "SURPRISE!" : "BOO!", "#ffd25c", 0.8);
          } });
        }, { spin: 5 });
      } },
    springglove: { name: "Spring Glove", element: null, cooldown: 3, damage: 28, icon: 352, sound: "robot-boing", shieldPierce: 0.4,
      describe: (n: number) => `A boxing glove on a spring shoots out at the toughest enemy in reach: ${lv(n, 28, 8)} damage to everything on the way and a knockout punch at the end.`,
      evo: { name: "One-Two", text: "The glove grabs what it hits and reels it in, and a second glove punches it back out through the crowd." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        let best: Enemy | null = null;
        const reach = 150 * st.area;
        run.eachEnemyNear(run.px, run.py, reach, (e) => { if (!e.dead && !e.def.structure && Math.hypot(e.x - run.px, e.y - run.py) < reach && (!best || e.hp > best.hp)) best = e; });
        const tgt = best as Enemy | null;
        if (!tgt) { s.cd = 0.25; return; }
        s.cd = c.def.cooldown * st.haste;
        const ox = run.px, oy = run.py - 14, dx = tgt.x - ox, dy = tgt.y - tgt.r - oy, dist = Math.hypot(dx, dy) || 1, ux = dx / dist, uy = dy / dist;
        const out = 0.16, grab = c.evo && !tgt.def.boss;
        // The spring: a zigzag from the shoulder to the glove, redrawn every frame.
        const spring = (gx: number, gy: number) => {
          const pts = [{ x: run.px, y: run.py - 14 }], segs = 8, L = Math.hypot(gx - run.px, gy - run.py + 14), nx = -(gy - run.py + 14) / (L || 1), ny = (gx - run.px) / (L || 1);
          for (let i = 1; i < segs; i++) { const t = i / segs, w = (i % 2 ? 3 : -3); pts.push({ x: run.px + (gx - run.px) * t + nx * w, y: run.py - 14 + (gy - run.py + 14) * t + ny * w }); }
          pts.push({ x: gx, y: gy });
          run.beams.push({ pts, life: 0.03, max: 0.03, color: "#c8c8d4", width: 1 });
        };
        let landed = false;
        k.junk(run, "robot-glove", ox, oy, ux * 0.01, uy * 0.01, c.dmg, null, { inert: true, ghost: true, life: out * 2 + 0.02, tick: (b, dt) => {
          const t = b.t + dt, ext = t < out ? t / out : Math.max(0, 2 - t / out);
          b.x = run.px + ux * dist * ext - b.vx * dt; b.y = run.py - 14 + uy * dist * ext - b.vy * dt;
          spring(b.x, b.y);
          if (t >= out && !landed) {
            landed = true;
            k.lineHit(run, ox, oy, ux, uy, dist - 6, 8, b.damage * 0.6, null, { knock: 80, shieldPierce: 0.4 });
            run.dealDamage(tgt, b.damage, null, { knock: grab ? 0 : 260, kx: ux, ky: uy, stun: 0.4, shieldPierce: 0.4 });
            k.impact(run, tgt.x, tgt.y - tgt.r, 10, "blunt", true);
            k.quip(run, tgt.x, tgt.y - tgt.r * 2 - 8, grab ? "GOTCHA" : "POW!", "#ff6a5a", 0.6);
          }
          // Reel it in with the glove.
          if (grab && landed && !tgt.dead) run.col.move(tgt, (b.x - tgt.x) * Math.min(1, dt * 18), (b.y + tgt.r - tgt.y) * Math.min(1, dt * 18), tgt.r * 0.6);
          if (b.life > dt || !grab) return;
          // The second glove: punches it back out through everything in front.
          const len = 130 * st.area;
          k.lineHit(run, run.px, run.py - 14, ux, uy, len, 12, b.damage, null, { knock: 200, stun: 0.3, shieldPierce: 0.4 });
          if (!tgt.dead) run.dealDamage(tgt, b.damage, null, { knock: 420, kx: ux, ky: uy, stun: 0.6, shieldPierce: 0.4 });
          k.junk(run, "robot-glove", run.px, run.py - 14, ux * 520, uy * 520, 0, null, { inert: true, ghost: true, life: len / 520 });
          k.impact(run, run.px + ux * 20, run.py - 14 + uy * 20, 12, "blunt", true);
          k.quip(run, run.px, run.py - 38, "ONE-TWO!", "#ff6a5a", 0.8);
        } });
      } },
    whoopee: { name: "Whoopee Cushion", element: "toxic", cooldown: 4, damage: 18, icon: 353, sound: "robot-pfft",
      describe: (n: number) => `Slip ${1 + Math.floor(n / 3)} whoopee cushion${n >= 3 ? "s" : ""} under the crowd. Whoever steps on one sets it off: PFFFT, ${lv(n, 18, 5)} toxic damage and a gas cloud that hangs around for ${(2 + n * 0.2).toFixed(1)}s.`,
      evo: { name: "Silent But Deadly", text: "Every cushion that goes off bounces onto the next enemy and goes off again, up to four times." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 200)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = 26 * st.area, cloud = (2 + s.level * 0.2) * st.duration;
        const go = (x: number, y: number, dmg: number, hops: number, skip: Set<number>): void => {
          k.blast(run, x, y, R, dmg, "toxic", {}, 60);
          run.zones.push({ kind: "cloud", x, y, r: R, dps: dmg * 0.3, el: "toxic", t: 0, life: cloud, tick: 0, hostile: false, lv: s.level });
          k.impact(run, x, y - 4, 10, "toxic");
          k.quip(run, x, y - 26, hops === 4 ? "PFFFT" : "pfft", "#8cf05a", 0.9);
          if (!c.evo || hops <= 1) return;
          const e = run.nearest(x, y, 120, skip, false);
          if (!e) return;
          skip.add(e.id);
          k.junk(run, "robot-cushion", x, y - 4, 0, 0, dmg, "toxic", { sx: x, sy: y - 4, tx: e.x, ty: e.y, flight: 0.35, life: 1.35, spin: 10, land: () => go(e.x, e.y, dmg, hops - 1, skip) });
        };
        const n = 1 + Math.floor(s.level / 3) + st.multi;
        for (let i = 0; i < n; i++) {
          const e = run.randomNear(c.px, c.py, 200);
          if (!e) break;
          const tx = e.x + run.rng.range(-12, 12), ty = e.y + run.rng.range(-8, 8);
          k.toss(run, "robot-cushion", tx, ty, c.dmg, "toxic", 0.4, () => {
            k.junk(run, "robot-cushion", tx, ty, 0.01, 0, c.dmg, "toxic", { inert: true, ghost: true, spin: 0, life: 10, tick: (q) => {
              if (q.t < 0.3) return;
              const v = run.nearest(tx, ty, 40, undefined, false);
              if (!v || Math.hypot(v.x - tx, v.y - ty) > 12 + v.r) return;
              q.life = 0;
              go(tx, ty, q.damage, 4, new Set([v.id]));
            } });
          }, { spin: 6 });
        }
      } },
    joybuzzer: { name: "Joy Buzzer", element: "volt", cooldown: 2.5, damage: 16, icon: 354, sound: "robot-bzzt",
      describe: (n: number) => `When an enemy gets close, offer it a friendly handshake. The joy buzzer does ${lv(n, 16, 5)} volt damage, stuns, and jumps to ${1 + Math.floor(n / 2)} more enemies.`,
      evo: { name: "Power Grip", text: "The buzzer sticks on: while it's charged, everything that comes near you gets a shock every half second." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const near = run.nearest(c.px, c.py, 55 * st.area, undefined, false);
        if (!near) { s.cd = 0.15; return; }
        s.cd = c.def.cooldown * st.haste;
        const skip = new Set<number>([near.id]);
        k.junk(run, "robot-hand", near.x, near.y - near.r - 4, near.x >= run.px ? -0.01 : 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life: 0.3 });
        run.dealDamage(near, c.dmg, "volt", { stun: 0.5, knock: 60, kx: Math.sign(near.x - run.px) || 1, ky: 0 });
        k.impact(run, near.x, near.y - near.r, 10, "volt", true);
        k.quip(run, near.x, near.y - near.r * 2 - 8, "BZZZT", "#ffd25c", 0.7);
        let fx = near.x, fy = near.y - near.r;
        for (let i = 0; i < 1 + Math.floor(s.level / 2) + st.multi; i++) {
          const e = run.nearest(fx, fy, 100, skip, false);
          if (!e) break;
          skip.add(e.id);
          run.beams.push({ pts: [{ x: fx, y: fy }, { x: e.x, y: e.y - e.r }], life: 0.18, max: 0.18, color: "#ffd25c", width: 1, jag: 5 });
          run.dealDamage(e, c.dmg * 0.8, "volt", { stun: 0.3 });
          run.burst(e.x, e.y - e.r, "#fff6a0", 4, 70, "spark");
          fx = e.x; fy = e.y - e.r;
        }
        if (!c.evo) return;
        let zap = 0.25;
        k.junk(run, "", run.px, run.py, 0, 0, c.dmg * 0.5, "volt", { inert: true, ghost: true, life: 2.4 * st.duration, tick: (q, dt) => {
          zap -= dt;
          if (Math.random() < dt * 20) run.particles.push({ x: run.px + (Math.random() - 0.5) * 22, y: run.py - 14 + (Math.random() - 0.5) * 20, vx: 0, vy: 0, life: 0.12, max: 0.12, color: "#ffd25c", size: 1, kind: "spark" });
          if (zap > 0) return;
          zap = 0.5;
          const R = 60 * st.area;
          run.eachEnemyNear(run.px, run.py, R + 20, (e) => {
            if (Math.hypot(e.x - run.px, e.y - run.py) > R + e.r) return;
            run.dealDamage(e, q.damage, "volt", { stun: 0.15, quiet: true });
            run.beams.push({ pts: [{ x: run.px, y: run.py - 14 }, { x: e.x, y: e.y - e.r }], life: 0.1, max: 0.1, color: "#ffd25c", width: 1, jag: 4 });
          });
        } });
      } },
    icecreamscoop: { name: "Scoop Shooter", element: "frost", cooldown: 2.2, damage: 14, icon: 355, sound: "robot-scoop",
      describe: (n: number) => `Fire ${1 + Math.floor(n / 3)} scoop${n >= 3 ? "s" : ""} of ice cream that bounce from head to head ${2 + Math.floor(n / 2)} times: ${lv(n, 14, 4)} damage, a chill and a moment of brain freeze.`,
      evo: { name: "Banana Split", text: "The first head a scoop hits splits it into three flavours, and every scoop leaves a frosty puddle where it melts." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 220);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const bounces = 2 + Math.floor(s.level / 2);
        const fire = (x: number, y: number, a: number, flavour: number, split: boolean) => {
          k.junk(run, `robot-scoop${flavour}`, x, y, Math.cos(a) * 260, Math.sin(a) * 260, c.dmg, "frost", { r: 5, life: 1.2, ricochet: bounces, pierce: 0, spin: 9, tick: (b, dt) => {
            if (!c.evo || b.life > dt) return;
            run.zones.push({ kind: "frost", x: b.x, y: b.y + 6, r: 16 * st.area, dps: b.damage * 0.3, el: "frost", t: 0, life: 2 * st.duration, tick: 0, hostile: false, lv: s.level });
          }, onHit: (e, b) => {
            run.dealDamage(e, b.damage, "frost", { slow: 0.5, slowT: 1.5, stun: 0.25, knock: 50, kx: Math.sign(b.vx), ky: Math.sign(b.vy) * 0.5 });
            k.impact(run, e.x, e.y - e.r, 6, "ice");
            k.quip(run, e.x, e.y - e.r * 2 - 6, "BRAIN FREEZE", "#bfe8ff", 0.12);
            if (!split) return;
            split = false;
            const h = Math.atan2(b.vy, b.vx);
            for (const d of [-0.7, 0.7]) fire(e.x, e.y - e.r, h + d, d < 0 ? 1 : 2, false);
          } });
        };
        const n = 1 + Math.floor(s.level / 3) + st.multi, t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        for (let i = 0; i < n; i++) fire(run.px + run.face * 8, run.py - 16, base + (i - (n - 1) / 2) * 0.3, 0, c.evo);
        k.quip(run, run.px, run.py - 36, "*splat*", "#ff9ac0", 0.2);
      } },
    trickcandles: { name: "Trick Candles", element: "fire", cooldown: 6, damage: 10, icon: 356, sound: "robot-candle",
      describe: (n: number) => `Plant 3 trick candles around the crowd. For ${(3.5 + n * 0.3).toFixed(1)}s they spit little fireballs at enemies for ${lv(n, 10, 3)} damage and a burn. Blow them out? They relight.`,
      evo: { name: "Birthday Bash", text: "The candles stand on a giant birthday cake, and when they burn down the whole cake goes off in one big fiery blast." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const life = (3.5 + s.level * 0.3) * st.duration, cx = t0.x, cy = t0.y;
        const spots = c.evo ? [[-7, -12], [0, -14], [7, -12]] : [0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2 + 0.5; return [Math.cos(a) * 30, Math.sin(a) * 22]; });
        if (c.evo) k.toss(run, "robot-cake", cx, cy, c.dmg, "fire", 0.45, () => {
          k.junk(run, "robot-cake", cx, cy - 4, 0.01, 0, c.dmg * 4, "fire", { inert: true, ghost: true, spin: 0, life: life + 0.1, tick: (q, dt) => {
            if (q.life > dt) return;
            const R = 60 * st.area;
            k.blast(run, cx, cy, R, q.damage, "fire", { stun: 0.3 }, 220);
            k.impact(run, cx, cy - 6, R * 0.6, "fire", true);
            k.impact(run, cx, cy - 10, 18, "confetti");
            k.quip(run, cx, cy - 40, "HAPPY BIRTHDAY!", "#ff9ac0", 1);
          } });
        }, { spin: 0, scale: 0.8 });
        spots.forEach(([ox, oy], i) => {
          const x = cx + ox, y = cy + oy;
          k.toss(run, "robot-candle", x, y, c.dmg, "fire", 0.4 + i * 0.06 + (c.evo ? 0.1 : 0), () => {
            let shoot = 0.3 + i * 0.15, relight = 1.4 + i * 0.4;
            k.junk(run, "robot-candle", x, y - 6, 0.01, 0, c.dmg, "fire", { inert: true, ghost: true, spin: 0, life, tick: (q, dt) => {
              shoot -= dt; relight -= dt;
              if (relight <= 0) { relight = 1.6; run.burst(x, y - 14, "#c8c8d4", 3, 30, "puff"); k.quip(run, x, y - 24, "*relit*", "#ffd25c", 0.25); }
              if (shoot > 0) return;
              const e = run.nearest(x, y - 8, 120, undefined, false);
              if (!e) { shoot = 0.2; return; }
              shoot = 0.55;
              const dx = e.x - x, dy = e.y - e.r - (y - 14), d = Math.hypot(dx, dy) || 1;
              k.junk(run, "robot-flame", x, y - 14, (dx / d) * 200, (dy / d) * 200, q.damage, "fire", { r: 4, life: 0.75, onHit: (en, f) => {
                run.dealDamage(en, f.damage, "fire", { burn: f.damage * 0.3, knock: 30, kx: dx / d, ky: dy / d });
                run.burst(en.x, en.y - en.r, "#ffb04a", 4, 60, "ember");
              } });
            } });
          }, { spin: 8 });
        });
      } },
    dotherobot: { name: "Doing the Robot", element: "volt", cooldown: 5, damage: 12, icon: 357, sound: "robot-beep",
      describe: (n: number) => `Put on a tune and do the robot: ${3 + Math.floor(n / 2)} stiff poses, each one zapping the nearest enemy for ${lv(n, 12, 4)} volt damage with a little blast around it.`,
      evo: { name: "Dance Battle", text: "Every pose locks every enemy around you into the same pose: they freeze up and take the zap too." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 180)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const poses = 3 + Math.floor(s.level / 2), beat = 0.3;
        k.junk(run, "robot-boombox", run.px - run.face * 16, run.py + 2, 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life: poses * beat + 0.3 });
        for (let i = 0; i < poses; i++) run.later(0.15 + i * beat, () => {
          k.quip(run, run.px + (i % 2 ? 8 : -8), run.py - 38, ["*beep*", "*boop*", "*whirr*", "*clunk*"][i % 4], "#c39bff", 1);
          for (let j = 0; j < 4; j++) run.particles.push({ x: run.px, y: run.py - 16, vx: Math.cos(j * 1.57 + i) * 70, vy: Math.sin(j * 1.57 + i) * 50, life: 0.2, max: 0.2, color: "#e8d8ff", size: 1, kind: "spark" });
          const e = run.nearest(run.px, run.py - 14, 180, undefined, false);
          if (e) {
            run.beams.push({ pts: [{ x: run.px, y: run.py - 20 }, { x: e.x, y: e.y - e.r }], life: 0.16, max: 0.16, color: "#c39bff", width: 2, jag: 5 });
            k.blast(run, e.x, e.y, 18 * st.area, c.dmg, "volt", { stun: 0.1 }, 40);
            k.impact(run, e.x, e.y - e.r, 8, "volt");
          }
          if (!c.evo) return;
          const R = 90 * st.area;
          run.particles.push({ x: run.px, y: run.py - 10, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#c39bff", size: R, kind: "ring" });
          run.eachEnemyNear(run.px, run.py, R + 20, (o) => {
            if (o === e || Math.hypot(o.x - run.px, o.y - run.py) > R + o.r) return;
            run.dealDamage(o, c.dmg * 0.6, "volt", { stun: 0.45, quiet: true });
            if (Math.random() < 0.15) k.quip(run, o.x, o.y - o.r * 2 - 4, "*beep*", "#e8d8ff", 1);
          });
        });
      } },
  },
  art: {
    "robot-teeth": teeth, "robot-jackbox": jackBox, "robot-jackhead": () => jackHead(), "robot-glove": () => glove(), "robot-cushion": () => cushion(),
    "robot-hand": hand, "robot-scoop0": () => scoop(0), "robot-scoop1": () => scoop(1), "robot-scoop2": () => scoop(2), "robot-candle": candle,
    "robot-flame": flame, "robot-cake": () => cake(), "robot-boombox": boombox,
  },
  icons: {
    350: () => [teeth(1), 4, 4],
    351: () => [jackBox(0), 2, 3],
    352: () => [glove(), 4, 5],
    353: () => [cushion(), 3, 6],
    354: () => [hand(1), 3, 3],
    355: () => [coneIcon(), 5, 1],
    356: () => [candle(0), 7, 3],
    357: () => [boombox(1), 1, 4],
  },
  sounds: {
    "robot-chatter": (a, r) => { for (let i = 0; i < 8; i++) a.tone((1400 + (i % 2) * 300) * r, 900, 0.015, 0.03, "square", i * 0.04); },
    "robot-pop": (a, r) => { [0, 0.1, 0.2].forEach((d, i) => a.tone([1046, 1318, 1568][i] * r, [1046, 1318, 1568][i], 0.08, 0.025, "triangle", d)); a.tone(180 * r, 700, 0.15, 0.05, "sine", 0.32); },
    "robot-boing": (a, r) => { a.tone(160 * r, 620, 0.1, 0.05, "sine"); a.tone(620 * r, 240, 0.12, 0.04, "sine", 0.1); a.tone(240 * r, 420, 0.1, 0.03, "sine", 0.22); },
    "robot-pfft": (a, r) => { a.tone(110 * r, 70, 0.45, 0.05, "sawtooth"); a.tone(95 * r, 130, 0.2, 0.03, "square", 0.1); a.hiss(0.4, 0.035, 500); },
    "robot-bzzt": (a, r) => { a.tone(120 * r, 110, 0.28, 0.05, "square"); a.tone(240 * r, 230, 0.28, 0.025, "sawtooth"); a.hiss(0.05, 0.05, 6000); },
    "robot-scoop": (a, r) => { a.tone(520 * r, 140, 0.1, 0.06, "sine"); a.hiss(0.08, 0.03, 2500, 0.05); },
    "robot-candle": (a, r) => { a.hiss(0.2, 0.04, 1200); a.tone(900 * r, 1400, 0.1, 0.02, "triangle", 0.15); },
    "robot-beep": (a, r) => { a.tone(880 * r, 880, 0.08, 0.035, "square"); a.tone(660 * r, 660, 0.08, 0.035, "square", 0.12); a.tone(990 * r, 990, 0.08, 0.035, "square", 0.24); },
  },
} satisfies Pack;
