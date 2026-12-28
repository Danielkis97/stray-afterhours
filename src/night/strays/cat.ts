import { lv, sprite, type Pack } from "./api";
import type { Enemy } from "../game/types";
import { ahead } from "../game/aim";

// Alley Cat, part 2 (owner 29.10.: 16 own skills per Stray): half cat business, half Wild West.
// Yarn, catnip, a hiss, kneading, gift mice and spilled milk; dynamite and a lasso for the gunslinger.

// ---------------------------------------------------------------- sprites
// A ball of pink yarn rolling to the right: the wound strands turn with the frame, a loose end trails behind.
function yarn(frame: number) {
  const f = ((frame % 4) + 4) % 4;
  return sprite(`cat:yarn:${f}`, 14, 13, (p) => {
    p.ball(7, 7, 5.5, 5.5, "#e8508a", "#ff9ac0", "#a82a5a");
    const o = f * 1.5;
    p.line(3, 4 + (o % 3), 11, 3 + (o % 3), "#ffc0d8"); p.line(2, 8, 10, 11 - (f & 1), "#c83a70"); p.line(5, 2, 9 - (f & 1), 12, "#ffb0cc");
    p.line(0, 11, 3, 9, "#ff9ac0"); p.set(0, 12, "#e8508a");
    p.set(5, 4, "#ffffff");
  });
}
// A little paper bag of catnip, folded shut, leaves poking out of the top.
function catnipBag() {
  return sprite("cat:catnip", 12, 14, (p) => {
    p.poly([[1, 4], [10, 4], [11, 13], [0, 13]], "#d8c08a"); p.hline(1, 4, 10, "#f0dcaa"); p.vline(10, 5, 8, "#a8905a");
    p.ellipse(4, 2, 2, 1.5, "#5ac85a"); p.ellipse(7, 1, 1.5, 2, "#3aa84a"); p.set(8, 3, "#8af07a");
    p.rect(3, 7, 6, 4, "#3aa84a"); p.set(4, 8, "#8af07a"); p.set(7, 9, "#8af07a"); p.set(5, 10, "#1a6a2a");
  });
}
// A grey mouse scurrying right: pink ears and tail, beady eye, two leg frames. Big: the evolved Rat King with a crown.
function mouse(frame: number, king = false) {
  const f = frame & 1;
  const W = king ? 22 : 13, H = king ? 17 : 9;
  return sprite(`cat:mouse:${king ? 1 : 0}:${f}`, W, H, (p) => {
    const s = king ? 1.6 : 1, by = king ? 10 : 5;
    p.line(0, by + (f ? 1 : 0), Math.round(3 * s), by - 1, "#ff9aaa");
    p.ball(Math.round(6 * s), by, 4 * s, 3 * s, king ? "#6a6070" : "#9a96a6", king ? "#9a90a8" : "#c8c4d4", king ? "#3e3646" : "#6a6676");
    p.ball(Math.round(10 * s), by - 1, 2.4 * s, 2.2 * s, king ? "#6a6070" : "#9a96a6", king ? "#9a90a8" : "#c8c4d4", king ? "#3e3646" : "#6a6676");
    p.disc(Math.round(9 * s), by - Math.round(3 * s), 1.3 * s, "#ff9aaa");
    p.set(Math.round(11 * s), by - 2, king ? "#ff3a3a" : "#16121f"); p.set(Math.round(12 * s), by - 1, "#ff6a8a");
    const leg = king ? "#3e3646" : "#5a5666";
    if (f) { p.set(Math.round(4 * s), by + Math.round(3 * s), leg); p.set(Math.round(8 * s), by + Math.round(2 * s), leg); }
    else { p.set(Math.round(5 * s), by + Math.round(3 * s), leg); p.set(Math.round(7 * s), by + Math.round(3 * s), leg); }
    if (king) { p.poly([[9, 1], [11, 3], [13, 0], [15, 3], [17, 1], [17, 5], [9, 5]], "#ffd25c"); p.hline(9, 5, 9, "#c8902a"); p.set(13, 3, "#ff3a5a"); }
  });
}
// A stick of dynamite with a fuse; the spark at its tip flickers (2 frames).
function dynamite(frame: number) {
  const f = frame & 1;
  return sprite(`cat:dyn:${f}`, 9, 16, (p) => {
    p.rect(2, 5, 5, 11, "#d8302a"); p.vline(2, 5, 11, "#ff6a5a"); p.vline(6, 5, 11, "#8a1a1a");
    p.hline(2, 8, 5, "#f6e8c0"); p.hline(2, 12, 5, "#f6e8c0");
    p.line(4, 5, 5, 2, "#5a4a3a");
    if (f) { p.disc(5, 1, 1.4, "#ffd25c"); p.set(5, 1, "#ffffff"); p.set(7, 0, "#ff8a2a"); } else { p.set(6, 1, "#ffd25c"); p.set(4, 0, "#ff8a2a"); p.set(6, 2, "#ffffff"); }
  });
}
// A wooden crate stencilled TNT (evolved Dynamite).
function tntCrate() {
  return sprite("cat:tnt", 18, 15, (p) => {
    p.rect(0, 1, 18, 14, "#a86a3a"); p.hline(0, 1, 18, "#d8a060"); p.hline(0, 7, 18, "#7a4a22"); p.vline(0, 1, 14, "#d8a060"); p.vline(17, 1, 14, "#6a3a1a");
    for (const x of [3, 8, 13]) { p.rect(x, 3, 3, 1, "#2a1a10"); }
    p.rect(4, 3, 1, 3, "#2a1a10"); p.rect(9, 3, 1, 3, "#2a1a10"); p.rect(14, 3, 1, 3, "#2a1a10"); p.set(10, 4, "#2a1a10"); p.set(11, 5, "#2a1a10"); p.rect(12, 3, 1, 3, "#2a1a10");
    for (let i = 0; i < 3; i++) { p.rect(2 + i * 5, 9, 4, 5, "#d8302a"); p.vline(2 + i * 5, 9, 5, "#ff6a5a"); p.line(4 + i * 5, 9, 5 + i * 5, 7, "#5a4a3a"); }
  });
}
// A coil of rope with a loop at the end (lasso icon and the knot that flies out).
function lassoCoil() {
  return sprite("cat:lasso", 18, 16, (p) => {
    for (let i = 0; i < 3; i++) { const r = 4.5 - i * 1.2; for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; p.set(Math.round(7 + Math.cos(t) * r * 1.3), Math.round(9 + Math.sin(t) * r), i === 1 ? "#e8c08a" : "#b8864a"); } }
    p.line(11, 7, 14, 3, "#b8864a");
    for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; p.set(Math.round(15 + Math.cos(t) * 2.5), Math.round(3 + Math.sin(t) * 2), "#e8c08a"); }
  });
}
// A glass milk bottle with a blue foil cap.
function milkBottle() {
  return sprite("cat:milk", 10, 16, (p) => {
    p.rect(1, 6, 8, 10, "#f6f6fa"); p.rect(3, 2, 4, 4, "#f6f6fa"); p.vline(1, 6, 10, "#ffffff"); p.vline(8, 6, 10, "#c8ccd8");
    p.rect(3, 0, 4, 2, "#3a6ad0"); p.hline(3, 0, 4, "#8ab8ff");
    p.rect(2, 9, 6, 4, "#5ab0e8"); p.set(4, 10, "#ffffff"); p.set(5, 11, "#ffffff");
  });
}
// A golden-brown biscuit with a paw print pressed in: what a kneading cat makes.
function biscuit() {
  return sprite("cat:biscuit", 14, 11, (p) => {
    p.ball(7, 6, 6.5, 4.5, "#d8902a", "#ffc860", "#8a4a1a");
    p.disc(7, 7, 1.6, "#8a4a1a"); p.set(4, 4, "#8a4a1a"); p.set(6, 3, "#8a4a1a"); p.set(8, 3, "#8a4a1a"); p.set(10, 4, "#8a4a1a");
    p.set(3, 3, "#fff0b0");
  });
}
// The hiss: a cat face, ears flat, mouth wide open with fangs, fur standing up in icy spikes.
function hissFace() {
  return sprite("cat:hiss", 20, 18, (p) => {
    for (let i = 0; i < 7; i++) p.line(3 + i * 2.3, 5, 2 + i * 2.6, 0, i % 2 ? "#bfe8ff" : "#7ad8ff");
    p.ball(10, 10, 8, 6.5, "#3a3a4e", "#5a5a72", "#22222e");
    p.poly([[2, 6], [6, 6], [1, 9]], "#3a3a4e"); p.poly([[18, 6], [14, 6], [19, 9]], "#3a3a4e");
    p.rect(5, 7, 3, 2, "#ffe060"); p.rect(12, 7, 3, 2, "#ffe060"); p.set(6, 7, "#16121f"); p.set(13, 7, "#16121f");
    p.ellipse(10, 13, 3.5, 2.5, "#8a1a2a"); p.rect(8, 11, 1, 2, "#ffffff"); p.rect(11, 11, 1, 2, "#ffffff"); p.set(10, 14, "#ff6a8a");
    p.line(1, 12, 5, 12, "#e8e8f0"); p.line(15, 12, 19, 12, "#e8e8f0");
  });
}

// ---------------------------------------------------------------- the pack
export const cat = {
  cls: "cat",
  skills: {
    yarnball: { name: "Ball of Yarn", element: null, cooldown: 3, damage: 14, icon: 300, sound: "roll",
      describe: (n: number) => `Bat a ball of yarn into the crowd. It rolls through everything for ${lv(n, 14, 4.5)} damage and tangles whoever it touches, dragging them along.`,
      evo: { name: "Cat's Cradle", text: "When the ball stops it unravels into a web that holds every enemy around it and keeps cutting." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 1 + (s.level >= 3 ? 1 : 0) + st.multi, t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.4, sp = 150 + s.level * 8;
          k.junk(run, "yarn", c.px, run.py - 4, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg, null, { r: 7, pierce: 999, life: (1.4 + s.level * 0.15) * st.duration, spin: 0, lv: s.level, evo: c.evo,
            tick: (b, dt) => {
              b.vx *= 1 - dt * 0.6; b.vy *= 1 - dt * 0.6;
              k.drag(run, b.x, b.y, 26 * st.area, 70, dt);
              // Loose fluff comes off as it rolls.
              if (Math.random() < dt * 14 && run.particles.length < 800) run.particles.push({ x: b.x, y: b.y + 3, vx: (Math.random() - 0.5) * 20, vy: -8, life: 0.5, max: 0.5, color: Math.random() < 0.5 ? "#ff9ac0" : "#e8508a", size: 1, kind: "spark" });
              if (!c.evo || b.life > 0) return;
              // Cat's Cradle: the ball comes apart into a web.
              const wx = b.x, wy = b.y, R = 46 * st.area;
              k.impact(run, wx, wy - 4, 14, "blade", false, "#ff9ac0");
              k.junk(run, "", wx, wy, 0, 0, c.dmg * 0.5, null, { inert: true, ghost: true, life: 2.4 * st.duration, tick: (w, dt2) => {
                k.drag(run, wx, wy, R, 90, dt2);
                const m = k.memo(s);
                run.eachEnemyNear(wx, wy, R + 10, (e) => {
                  if (Math.hypot(e.x - wx, e.y - wy) > R + e.r) return;
                  if (Math.random() < 0.25) run.beams.push({ pts: [{ x: wx, y: wy - 4 }, { x: e.x, y: e.y - e.r }], life: 0.05, max: 0.05, color: "#ff9ac0", width: 1 });
                  if (run.time - (m.get(e.id) ?? -9) < 0.4) return;
                  m.set(e.id, run.time);
                  run.dealDamage(e, w.damage, null, { slow: 0.7, slowT: 0.6, quiet: false });
                });
              } });
            },
            onHit: (e, b) => {
              run.dealDamage(e, b.damage, null, { slow: 0.55, slowT: 1.4, knock: 30, kx: Math.sign(b.vx), ky: Math.sign(b.vy) * 0.5 });
              k.impact(run, e.x, e.y - e.r, 6, "blunt", false, "#ff9ac0");
            } });
        }
        k.quip(run, run.px, run.py - 34, "BAT!", "#ff9ac0", 0.3);
      } },
    catnip: { name: "Catnip", element: "toxic", cooldown: 5, damage: 5, icon: 301, sound: "sniff",
      describe: (n: number) => `Toss a bag of catnip. Enemies in the cloud get dizzy for ${(3 + n * 0.3).toFixed(1)}s: slowed, poisoned for ${lv(n, 5, 1.6)} per tick and taking 25% more damage from everything.`,
      evo: { name: "Catnip Rave", text: "A huge cloud, and everyone in it dances: they keep stumbling to a stop and bumping into each other." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        k.toss(run, "catnip", t0.x, t0.y, c.dmg, "toxic", 0.55, (b) => {
          const x = b.tx!, y = b.ty!, R = (34 + s.level * 3) * st.area * (c.evo ? 1.6 : 1), life = (3 + s.level * 0.3) * st.duration;
          run.zones.push({ kind: "cloud", x, y, r: R, dps: b.damage, el: "toxic", t: 0, life, tick: 0, hostile: false, lv: s.level });
          k.impact(run, x, y - 4, 12, "toxic");
          run.burst(x, y - 6, "#8af07a", 12, 80, "shard");
          k.quip(run, x, y - 26, "mrrrow!", "#8af07a", 0.7);
          let beat = 0;
          k.junk(run, "", x, y, 0, 0, 0, null, { inert: true, ghost: true, life, tick: (_, dt) => {
            beat -= dt;
            const pulse = c.evo && beat <= 0;
            if (pulse) beat = 0.9;
            run.eachEnemyNear(x, y, R + 10, (e) => {
              if (Math.hypot(e.x - x, e.y - y) > R + e.r) return;
              e.mark = run.time;
              e.slow = Math.max(e.slow, 0.35); e.slowT = Math.max(e.slowT, 0.3);
              // Dizzy: a little sideways stagger.
              if (!e.def.boss && !e.def.structure) run.col.move(e, Math.sin(run.time * 7 + e.id) * 22 * dt, Math.cos(run.time * 5 + e.id) * 14 * dt, e.r * 0.6);
              if (pulse) {
                run.dealDamage(e, c.dmg * 1.5, "toxic", { stun: 0.35, quiet: true });
                if (Math.random() < 0.3) k.quip(run, e.x, e.y - e.r * 2 - 4, "WHEE", "#ff9ac0", 1);
              }
            });
            if (pulse) run.burst(x + (Math.random() - 0.5) * R, y - 8, ["#ff5a7a", "#ffd25c", "#5ad8ff", "#c39bff"][Math.floor(Math.random() * 4)], 4, 60, "spark");
          } });
        }, { spin: 7 });
      } },
    hiss: { name: "Hiss", element: "frost", cooldown: 3.5, damage: 18, icon: 302, sound: "hiss",
      describe: (n: number) => `When enemies get close, arch your back and hiss: a cold blast in front of you for ${lv(n, 18, 6)} damage that throws them back and chills them.`,
      evo: { name: "Puffed Up", text: "The hiss goes all the way round, freezes what it hits and fires the frozen fur outward." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const near = run.nearest(c.px, c.py, 60 * st.area);
        if (!near) { s.cd = 0.15; return; }
        s.cd = c.def.cooldown * st.haste;
        const range = (64 + s.level * 5) * st.area;
        k.quip(run, run.px, run.py - 38, "HSSSS!", "#bfe8ff", 1);
        run.shake = Math.min(1, run.shake + 0.15);
        if (c.evo) {
          run.ring(run.px, run.py - 8, range, 320, c.dmg, "frost", "#bfe8ff", { knock: 240, width: 7, slow: 0.6, stun: 0.25, smash: true, big: true });
          run.eachEnemyNear(run.px, run.py, range + 20, (e) => { if (Math.hypot(e.x - run.px, e.y - run.py) < range + e.r) run.dealDamage(e, 1, "frost", { freeze: 0.9, quiet: true }); });
          for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.shot(run, "shard", run.px, run.py - 10, Math.cos(a), Math.sin(a), 260, c.dmg * 0.5, "frost", { pierce: 2, life: 0.8 }); }
          k.impact(run, run.px, run.py - 10, range * 0.5, "ice", true);
          return;
        }
        const t = k.toward(run, near), ang = Math.atan2(t.y, t.x);
        k.cone(run, ang, range, 1.9, c.dmg, "frost", { knock: 230, slow: 0.5, slowT: 1.5, freeze: s.level >= 4 ? 0.4 : 0 });
        run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.26, max: 0.26, color: "#bfe8ff", size: range, kind: "slash", angle: ang, arc: 1.9 });
        for (let i = 1; i <= 3; i++) k.impact(run, run.px + Math.cos(ang) * range * i / 3.4, run.py - 12 + Math.sin(ang) * range * i / 3.4, 8 + i * 3, "ice", i === 3);
      } },
    biscuits: { name: "Making Biscuits", element: "fire", cooldown: 1.4, damage: 9, icon: 303, sound: "purr",
      describe: (n: number) => `Knead the street: warm pulses roll out around you for ${lv(n, 9, 3)} damage and a burn. Standing still, you knead twice as fast.`,
      evo: { name: "Fresh Bakery", text: "Every third pulse bakes a hot biscuit that lands in the crowd and leaves the ground burning." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 90 * st.area)) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste * (run.moving ? 1 : 0.5);
        const R = (40 + s.level * 5) * st.area;
        run.ring(run.px, run.py - 4, R, 200, c.dmg, "fire", "#ffb060", { knock: 50, width: 5 });
        // Two little paws pressing down.
        for (const side of [-1, 1]) run.particles.push({ x: run.px + side * 5, y: run.py + 2, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#ffc860", size: 2, kind: "puff" });
        if (Math.random() < 0.12) k.quip(run, run.px, run.py - 34, run.moving ? "knead" : "purrrr", "#ffc860", 1);
        s.data[0] = (s.data[0] ?? 0) + 1;
        if (c.evo && s.data[0] % 3 === 0) {
          const e = run.randomNear(c.px, c.py, 170);
          if (e) k.toss(run, "biscuit", e.x, e.y, c.dmg * 1.5, "fire", 0.5, (b) => {
            k.blast(run, b.tx!, b.ty!, 22 * st.area, b.damage, "fire", {}, 60);
            run.zones.push({ kind: "fire", x: b.tx!, y: b.ty!, r: 18 * st.area, dps: b.damage * 0.4, el: "fire", t: 0, life: 2.2 * st.duration, tick: 0, hostile: false, lv: s.level });
            k.impact(run, b.tx!, b.ty! - 4, 12, "fire");
          }, { spin: 6 });
        }
      } },
    giftmice: { name: "Doorstep Gift", element: null, cooldown: 7, damage: 10, icon: 304, sound: "mice",
      describe: (n: number) => `Leave ${2 + Math.floor(n / 2)} mice on the doorstep. They're not dead, they're furious: they chase enemies and nibble for ${lv(n, 10, 3)} damage for ${6 + n}s.`,
      evo: { name: "Rat King", text: "The Rat King himself joins the gift: huge, crowned, and when his time is up he goes out with a bang." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 240)) { s.cd = 0.5; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 2 + Math.floor(s.level / 2) + st.multi, life = (6 + s.level) * st.duration;
        for (let i = 0; i < n; i++) {
          const x = run.px + run.rng.range(-18, 18), y = run.py + run.rng.range(-8, 12);
          run.allies.push({ id: run.nextId++, kind: "rat", x, y, r: 4, life, max: life, cd: 0.3, dmg: c.dmg, boom: false, target: null, retarget: 0, face: 1, t: 0, art: "mouse", src: "giftmice" });
        }
        if (c.evo) run.allies.push({ id: run.nextId++, kind: "rat", x: run.px, y: run.py + 10, r: 8, life, max: life, cd: 0.3, dmg: c.dmg * 3, boom: true, target: null, retarget: 0, face: 1, t: 0, art: "ratking", src: "giftmice" });
        run.burst(run.px, run.py, "#c8c4d4", 8, 60, "puff");
        k.quip(run, run.px, run.py - 34, c.evo ? "ALL HAIL!" : "a gift!", "#e8e8f0", 0.8);
      } },
    milk: { name: "Spilled Milk", element: "frost", cooldown: 6, damage: 6, icon: 305, sound: "pour",
      describe: (n: number) => `Knock over a bottle of cold milk. The puddle slows enemies and chills them for ${lv(n, 6, 2)} per tick for ${(3.5 + n * 0.3).toFixed(1)}s. Standing in it, you lap it up and heal.`,
      evo: { name: "No Use Crying", text: "A flood of milk around you that freezes enemies solid every two seconds and heals you three times as fast." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 150)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const at = ahead(run, run.rules >= 4 ? 24 : 14, 150), x = run.px + at.x, y = run.py + 2 + at.y, R = (30 + s.level * 3) * st.area * (c.evo ? 1.8 : 1), life = (3.5 + s.level * 0.3) * st.duration;
        k.toss(run, "milk", x, y, c.dmg, "frost", 0.3, () => {
          run.zones.push({ kind: "cream", x, y, r: R, dps: c.dmg, el: "frost", t: 0, life, tick: 0, hostile: false });
          run.burst(x, y - 3, "#f6f6fa", 14, 90, "shard");
          k.impact(run, x, y - 2, 10, "ice");
          let lap = 0, freeze = 2;
          k.junk(run, "", x, y, 0, 0, 0, null, { inert: true, ghost: true, life, tick: (_, dt) => {
            lap -= dt; freeze -= dt;
            if (lap <= 0 && Math.hypot(run.px - x, run.py - y) < R) {
              lap = 1;
              run.heal((1 + s.level * 0.3) * (c.evo ? 3 : 1));
              if (Math.random() < 0.3) k.quip(run, run.px, run.py - 34, "lap lap", "#f6f6fa", 1);
            }
            if (c.evo && freeze <= 0) {
              freeze = 2;
              run.eachEnemyNear(x, y, R + 10, (e) => { if (Math.hypot(e.x - x, e.y - y) < R + e.r) run.dealDamage(e, c.dmg * 2, "frost", { freeze: 1 }); });
              k.impact(run, x, y - 2, R * 0.5, "ice", true);
            }
          } });
        }, { spin: 9 });
      } },
    dynamite: { name: "Dynamite", element: "fire", cooldown: 4.5, damage: 40, icon: 306, sound: "fuse",
      describe: (n: number) => `Toss ${1 + Math.floor(n / 3)} lit stick${n >= 3 ? "s" : ""} of dynamite. The fuse burns for a second, then ${lv(n, 40, 12)} damage in a big blast.`,
      evo: { name: "Train Robbery", text: "A whole crate of TNT: one huge blast that throws more sticks everywhere, each going off on its own." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 220);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = (40 + s.level * 3) * st.area;
        // Lands, sits there with its fuse fizzing, then goes off.
        const stick = (tx: number, ty: number, art: string, dmg: number, r: number, fuse: number, after?: () => void) =>
          k.toss(run, art, tx, ty, dmg, "fire", 0.5, (b) => {
            run.telegraphs.push({ x: tx, y: ty, r, t: 0, max: fuse, color: "#ff8a2a" });
            k.junk(run, art, tx, ty - 4, 1, 0, dmg, "fire", { inert: true, ghost: true, life: fuse, spin: 0, tick: (d) => {
              if (Math.random() < 0.5) run.particles.push({ x: d.x + 2, y: d.y - 9, vx: (Math.random() - 0.5) * 30, vy: -30, life: 0.25, max: 0.25, color: "#ffd25c", size: 1, kind: "spark" });
              if (d.life > 0) return;
              k.blast(run, tx, ty, r, b.damage, "fire", { stun: 0.2 }, 200);
              k.impact(run, tx, ty - 4, r * 0.7, "fire", true);
              run.shake = Math.min(1, run.shake + 0.3);
              k.quip(run, tx, ty - 30, "KA-BOOM!", "#ffd25c", 0.6);
              after?.();
            } });
          }, { spin: 10 });
        if (c.evo) {
          stick(t0.x, t0.y, "tnt", c.dmg * 2.2, R * 1.5, 1.1, () => {
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2 + run.rng.next() * 0.4, d = R * 1.4 + run.rng.next() * 30;
              k.junk(run, "dynamite", t0.x, t0.y, 0, 0, c.dmg * 0.7, "fire", { sx: t0.x, sy: t0.y - 10, tx: t0.x + Math.cos(a) * d, ty: t0.y + Math.sin(a) * d * 0.7, flight: 0.45, life: 1.5, spin: 12,
                land: (b) => { const fx = b.tx!, fy = b.ty!; run.telegraphs.push({ x: fx, y: fy, r: R * 0.7, t: 0, max: 0.4 + i * 0.08, color: "#ff8a2a" });
                  k.junk(run, "dynamite", fx, fy - 4, 1, 0, b.damage, "fire", { inert: true, ghost: true, life: 0.4 + i * 0.08, spin: 0, tick: (d2) => { if (d2.life > 0) return; k.blast(run, fx, fy, R * 0.7, d2.damage, "fire", {}, 140); k.impact(run, fx, fy - 4, R * 0.5, "fire"); } }); } });
            }
          });
          return;
        }
        const n = 1 + Math.floor(s.level / 3) + st.multi;
        for (let i = 0; i < n; i++) {
          const e = i === 0 ? t0 : run.randomNear(c.px, c.py, 220) ?? t0;
          stick(e.x + (i ? run.rng.range(-10, 10) : 0), e.y, "dynamite", c.dmg, R, 0.9 + i * 0.12);
        }
      } },
    lasso: { name: "Lasso", element: null, cooldown: 5, damage: 20, icon: 307, sound: "yeehaw", shieldPierce: 0.5,
      describe: (n: number) => `Rope the toughest enemy nearby, swing it round your head for ${(1 + n * 0.1).toFixed(1)}s smashing everything it hits for ${lv(n, 20, 6)} damage, then fling it. Bosses just get yanked.`,
      evo: { name: "Rodeo", text: "Three lassos at once, and whatever you fling explodes where it lands." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        // The toughest thing in reach.
        const pick = new Set<number>(), targets: Enemy[] = [];
        for (let i = 0; i < (c.evo ? 3 : 1); i++) {
          let best = null as Enemy | null;
          run.eachEnemyNear(run.px, run.py, 130, (e) => { if (!e.dead && !e.def.structure && !pick.has(e.id) && Math.hypot(e.x - run.px, e.y - run.py) < 130 && (!best || e.hp > best.hp)) best = e; });
          if (!best) break;
          pick.add(best.id); targets.push(best);
        }
        if (!targets.length) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        k.quip(run, run.px, run.py - 36, "YEEHAW!", "#e8c08a", 0.8);
        targets.forEach((e, i) => {
          if (e.def.boss) {
            // Too big to swing: a hard yank toward the cat.
            const dx = run.px - e.x, dy = run.py - e.y, d = Math.hypot(dx, dy) || 1;
            run.dealDamage(e, c.dmg * 2, null, { knock: 160, kx: dx / d, ky: dy / d, stun: 0.4, shieldPierce: 0.5 });
            run.beams.push({ pts: [{ x: run.px, y: run.py - 14 }, { x: e.x, y: e.y - e.r }], life: 0.2, max: 0.2, color: "#e8c08a", width: 1 });
            return;
          }
          const swing = (1 + s.level * 0.1) * st.duration, rad = (34 + s.level * 2) * st.area, hitR = 12 + e.r;
          let ang = Math.atan2(e.y - run.py, e.x - run.px) + i * 2.1;
          k.junk(run, "", e.x, e.y, 0, 0, c.dmg, null, { inert: true, ghost: true, life: swing, tick: (h, dt) => {
            if (e.dead) { h.life = 0; return; }
            ang += dt * 9;
            const tx = run.px + Math.cos(ang) * rad, ty = run.py - 4 + Math.sin(ang) * rad * 0.75;
            run.col.move(e, (tx - e.x) * Math.min(1, dt * 20), (ty - e.y) * Math.min(1, dt * 20), e.r * 0.6);
            e.stun = Math.max(e.stun, 0.15);
            run.beams.push({ pts: [{ x: run.px, y: run.py - 20 }, { x: e.x, y: e.y - e.r }], life: 0.03, max: 0.03, color: "#e8c08a", width: 1 });
            const m = k.memo(c.s);
            run.eachEnemyNear(e.x, e.y, hitR + 10, (o) => {
              if (o === e || Math.hypot(o.x - e.x, o.y - e.y) > hitR + o.r) return;
              if (run.time - (m.get(o.id) ?? -9) < 0.35) return;
              m.set(o.id, run.time);
              const dx = o.x - run.px, dy = o.y - run.py, d = Math.hypot(dx, dy) || 1;
              run.dealDamage(o, h.damage, null, { knock: 200, kx: dx / d, ky: dy / d, shieldPierce: 0.5 });
              k.impact(run, o.x, o.y - o.r, 8, "blunt");
            });
            if (h.life > 0) return;
            // Let go: fling it outward and hurt it.
            const ux = Math.cos(ang + Math.PI / 2), uy = Math.sin(ang + Math.PI / 2);
            run.dealDamage(e, h.damage * 1.5, null, { knock: 420, kx: ux, ky: uy, stun: 0.6, shieldPierce: 0.5 });
            if (c.evo) k.junk(run, "", e.x, e.y, 0, 0, h.damage * 1.5, null, { inert: true, ghost: true, life: 0.35, tick: (z) => {
              if (z.life > 0) return;
              k.blast(run, e.x, e.y, 36 * st.area, z.damage, null, { shieldPierce: 0.5 }, 160);
              k.impact(run, e.x, e.y - 4, 20, "blunt", true);
            } });
          } });
        });
      } },
  },
  art: { yarn, catnip: () => catnipBag(), mouse: (f) => mouse(f), ratking: (f) => mouse(f, true), dynamite, tnt: () => tntCrate(), milk: () => milkBottle(), biscuit: () => biscuit(), lasso: () => lassoCoil() },
  icons: {
    300: () => [yarn(0), 5, 6],
    301: () => [catnipBag(), 6, 5],
    302: () => [hissFace(), 2, 3],
    303: () => [biscuit(), 5, 7],
    304: () => [mouse(0), 5, 8],
    305: () => [milkBottle(), 7, 4],
    306: () => [dynamite(0), 8, 4],
    307: () => [lassoCoil(), 3, 4],
  },
  sounds: {
    roll: (a, r) => { a.tone(140 * r, 110, 0.12, 0.05, "sine"); a.hiss(0.15, 0.03, 900); },
    sniff: (a) => { [0, 0.08, 0.16].forEach((d) => a.hiss(0.06, 0.05, 3200, d)); },
    hiss: (a) => { a.hiss(0.4, 0.09, 5200); a.hiss(0.3, 0.04, 2400, 0.05); },
    purr: (a, r) => { for (let i = 0; i < 4; i++) a.tone(48 * r, 52, 0.05, 0.05, "sawtooth", i * 0.06); },
    mice: (a, r) => { [0, 0.07, 0.15].forEach((d, i) => a.tone((2600 + i * 300) * r, 3200, 0.04, 0.015, "square", d)); },
    pour: (a, r) => { [0, 0.05, 0.1, 0.15, 0.2].forEach((d, i) => a.tone((500 + i * 70) * r, 700 + i * 70, 0.05, 0.02, "sine", d)); a.hiss(0.25, 0.03, 1800); },
    fuse: (a) => { a.hiss(0.35, 0.05, 6500); for (let i = 0; i < 4; i++) a.hiss(0.02, 0.06, 3000, i * 0.08); },
    yeehaw: (a, r) => { a.tone(400 * r, 900, 0.15, 0.04, "sawtooth"); a.tone(900 * r, 600, 0.2, 0.04, "sawtooth", 0.15); a.hiss(0.05, 0.08, 4000, 0.32); },
  },
} satisfies Pack;
