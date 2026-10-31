import { lv, sprite, type Pack } from "./api";
import type { Enemy, Shot } from "../game/types";

// Grave Shift, part 2 (owner 29.10.: 16 own skills per Stray): an undead night-shift worker.
// A lunch-break bite, the ghost coworkers' picket line, the breakroom vending machine, a wet floor, the first-aid
// defibrillator, stale coffee, three-week-old leftovers from the fridge and a morgue drawer.

// Fires once when a timed junk runs out (and makes sure it never fires twice).
const ending = (b: Shot, dt: number) => { if (b.life > dt) return false; b.life = 0; return true; };
const SKIN = "#a8d07a", SKIN_LIT = "#d0f0a8", SKIN_SH = "#6a8a4a";

// ---------------------------------------------------------------- sprites
// A zombie's jaw biting down: grey-green gums, crooked yellow teeth, three frames from open to shut.
function jaw(frame: number) {
  const f = Math.min(2, Math.max(0, frame));
  return sprite(`zombie:jaw:${f}`, 14, 13, (p) => {
    const gap = 6 - f * 3;
    p.rect(1, 0, 12, 3, SKIN_SH); p.hline(1, 0, 12, SKIN);
    for (let i = 0; i < 5; i++) { p.rect(2 + i * 2, 3, 1 + (i % 2), 2 + (i === 2 ? 1 : 0), "#f0ecc8"); }
    const y = 4 + gap;
    for (let i = 0; i < 5; i++) { p.rect(2 + i * 2, y, 1 + ((i + 1) % 2), 2, "#e0d8a8"); }
    p.rect(1, y + 2, 12, 3, SKIN_SH); p.hline(1, y + 4, 12, "#4a6a3a");
    if (f === 2) { p.set(0, 5, "#8cf05a"); p.set(13, 6, "#8cf05a"); }
  });
}
// A ghostly coworker on strike: pale green, see-through look, a tie, and a protest sign on a stick (three signs).
function picketer(frame: number, sign: number) {
  const f = (frame >> 2) & 1;
  return sprite(`zombie:picket:${sign}:${f}`, 14, 24, (p) => {
    const y = 1 + f;
    // The sign.
    p.rect(1, y, 12, 7, "#f6f2e0"); p.hline(1, y, 12, "#ffffff"); p.hline(1, y + 6, 12, "#c8c0a0");
    const ink = "#d8302a";
    if (sign === 0) { p.line(4, y + 1, 9, y + 5, ink); p.line(9, y + 1, 4, y + 5, ink); }
    else if (sign === 1) { p.vline(3, y + 1, 5, ink); p.line(3, y + 1, 5, y + 5, ink); p.vline(5, y + 1, 5, ink); p.rect(8, y + 1, 3, 5, ink); p.rect(9, y + 2, 1, 3, "#f6f2e0"); }
    else { p.rect(5, y + 1, 2, 3, ink); p.set(5, y + 5, ink); p.rect(8, y + 1, 2, 3, ink); p.set(8, y + 5, ink); }
    p.vline(7, y + 7, 4, "#8a5a2a");
    // The ghost: head, body fading into a wispy tail.
    p.ball(7, 13 + y, 3.5, 3.2, "#b8f0b0", "#e8ffe0", "#7ac87a");
    p.set(6, 13 + y, "#16121f"); p.set(9, 13 + y, "#16121f"); p.hline(6, 15 + y, 3, "#3a6a3a");
    p.poly([[3, 16 + y], [11, 16 + y], [12, 23], [9, 21], [7, 23], [5, 21], [2, 23]], "#8ad88a");
    p.vline(3, 17 + y, 3, "#e8ffe0");
    p.rect(7, 17 + y, 1, 3, "#3a6ad0"); p.set(7, 20 + y, "#2a4aa0");
    p.set(2, 11 + y, "#8ad88a"); p.set(12, 11 + y, "#8ad88a"); p.line(2, 11 + y, 4, 16 + y, "#8ad88a"); p.line(12, 11 + y, 10, 16 + y, "#8ad88a");
  });
}
// The breakroom vending machine: red cabinet, a glass front full of snacks, a coin slot and the drop tray.
function vending() {
  return sprite("zombie:vending", 16, 24, (p) => {
    p.rect(1, 1, 14, 22, "#c83a3a"); p.vline(1, 1, 22, "#ff6a5a"); p.hline(1, 1, 14, "#ff8a7a"); p.vline(14, 1, 22, "#8a1a1a");
    p.rect(3, 3, 8, 13, "#1a2a4a"); p.vline(3, 3, 13, "#3a5a8a");
    const snack = ["#ffd25c", "#5ad8ff", "#8cf05a", "#ff8ad8"];
    for (let r = 0; r < 3; r++) { p.hline(3, 7 + r * 4, 8, "#8a8e9e"); for (let c = 0; c < 3; c++) p.rect(4 + c * 2 + (c ? c - 1 : 0), 4 + r * 4, 2, 3, snack[(r + c) % 4]); }
    p.set(5, 4, "#ffffff");
    p.rect(12, 4, 2, 3, "#16121f"); p.set(12, 5, "#ffd25c");
    for (let i = 0; i < 3; i++) p.rect(12, 9 + i * 3, 2, 2, i === 1 ? "#8cf05a" : "#e8e8f0");
    p.rect(3, 18, 10, 3, "#16121f"); p.hline(3, 18, 10, "#3a3a46");
  });
}
// A soda can: red with a white wave, silver top.
function can() {
  return sprite("zombie:can", 6, 9, (p) => {
    p.rect(0, 1, 6, 8, "#d8302a"); p.hline(0, 0, 6, "#c8ccd8"); p.hline(1, 1, 4, "#e8ecf4");
    p.line(0, 5, 5, 3, "#ffffff"); p.vline(0, 1, 8, "#ff6a5a"); p.hline(0, 8, 6, "#a8acc0");
  });
}
// A yellow CAUTION wet-floor sign with a little slipping figure on it.
function sign() {
  return sprite("zombie:sign", 12, 16, (p) => {
    p.poly([[3, 0], [9, 0], [12, 16], [0, 16]], "#ffd23a"); p.vline(3, 1, 13, "#fff08a"); p.hline(1, 15, 10, "#c8960a");
    p.set(5, 3, "#16121f"); p.line(5, 4, 7, 7, "#16121f"); p.line(7, 7, 9, 6, "#16121f"); p.line(7, 7, 6, 10, "#16121f"); p.line(6, 5, 4, 7, "#16121f"); p.line(6, 5, 8, 4, "#16121f");
    p.hline(3, 12, 6, "#16121f");
  });
}
// A yellow mop bucket on wheels, grey water, the mop handle sticking out.
function bucket(frame: number) {
  const f = (frame >> 1) & 1;
  return sprite(`zombie:bucket:${f}`, 14, 14, (p) => {
    p.line(9, 0, 7, 6, "#a8864a", 2);
    p.poly([[1, 5], [13, 5], [12, 12], [2, 12]], "#ffd23a"); p.hline(1, 5, 12, "#fff08a"); p.vline(12, 6, 6, "#c8960a");
    p.ellipse(7, 5, 5.5, 1.5, "#7a8a9a"); p.set(5, 5, "#bfe8ff");
    p.rect(2, 12, 2, 2, "#16121f"); p.rect(10, 12, 2, 2, "#16121f"); p.set(f ? 3 : 2, 12, "#8a8e9e"); p.set(f ? 10 : 11, 13, "#8a8e9e");
  });
}
// Two defibrillator paddles and their curly cable, sparking.
function paddles(frame = 0) {
  const f = frame & 1;
  return sprite(`zombie:paddles:${f}`, 20, 12, (p) => {
    for (const x of [1, 12]) { p.rect(x, 4, 7, 5, "#e8ecf4"); p.hline(x, 4, 7, "#ffffff"); p.hline(x, 8, 7, "#a8acc0"); p.rect(x + 2, 1, 3, 3, "#3a3a46"); p.set(x + 3, 1, "#d8302a"); }
    for (let x = 4; x < 16; x++) p.set(x, 10 + ((x + f) % 2), "#5a5a6a");
    p.set(9 + f, 2, "#e8d8ff"); p.set(10 - f, 4, "#c39bff"); p.set(9, 6, "#ffffff");
  });
}
// The breakroom coffee pot: glass carafe, black lid and handle, old brown coffee inside, a wisp of steam.
function pot(frame = 0) {
  const f = frame & 1;
  return sprite(`zombie:pot:${f}`, 12, 15, (p) => {
    p.ball(5, 10, 4.5, 4.2, "#c8e8f0", "#ffffff", "#8aa8b8");
    p.ellipse(5, 11.5, 3.8, 2.6, "#6a3a1a"); p.hline(3, 10, 5, "#8a5a2a");
    p.rect(2, 3, 6, 2, "#16121f"); p.rect(3, 2, 4, 1, "#3a3a46"); p.vline(4, 5, 2, "#c8e8f0"); p.vline(6, 5, 2, "#c8e8f0");
    p.rect(9, 6, 2, 6, "#16121f"); p.hline(8, 6, 2, "#16121f"); p.hline(8, 11, 2, "#16121f");
    p.set(3 + f, 0, "#e8ecf4"); p.set(4 - f, 1, "#c8ccd8");
    p.set(2, 8, "#ffffff");
  });
}
// A puddle of scalding coffee on the street (big and small).
function puddle(big: boolean) {
  const w = big ? 22 : 14, h = big ? 9 : 6;
  return sprite(`zombie:puddle:${big ? 1 : 0}`, w, h * 2, (p) => {
    p.oy = h; // painted in the lower half, so the junk shadow lines up with the far edge of the puddle
    p.ellipse(w / 2, h / 2, w / 2 - 0.5, h / 2 - 0.5, "#4a2410"); p.ellipse(w / 2 - 1, h / 2 - 0.5, w / 2 - 3, h / 2 - 2, "#6a3a1a");
    p.hline(Math.round(w * 0.3), 2, Math.round(w * 0.2), "#a8683a"); p.set(Math.round(w * 0.65), h - 3, "#a8683a");
    if (big) { p.ellipse(3, h - 2, 2, 1, "#4a2410"); p.ellipse(w - 3, 1.5, 1.5, 1, "#4a2410"); }
  }, false);
}
// An open plastic tub of three-week-old leftovers: blue lid flapping, fuzzy green mould heaped up (2 frames).
function tupper(frame: number) {
  const f = frame & 1;
  return sprite(`zombie:tupper:${f}`, 14, 12, (p) => {
    p.rect(1, 5, 12, 7, "#bfe0f0"); p.vline(1, 5, 7, "#e8f8ff"); p.hline(1, 11, 12, "#8ab0c8");
    p.ball(7, 5, 5, 3, "#6ac83a", "#a8f06a", "#3a8a2a"); p.set(4, 3, "#e8ff9a"); p.set(9, 4, "#e8ff9a"); p.set(6, 2, "#3a8a2a");
    p.line(13, 4, 13 - f, 0, "#3a8ad8", 2); p.set(12, 1, "#8ac8ff");
  });
}
// A splotch of fuzzy mould left on the street (a floor decal, no outline).
function mould() {
  return sprite("zombie:mould", 12, 14, (p) => {
    p.oy = 7;
    p.ellipse(6, 3.5, 5.5, 3, "#3a7a2a"); p.ellipse(5, 3, 3.5, 2, "#5aa83a");
    p.set(2, 2, "#a8f06a"); p.set(8, 4, "#a8f06a"); p.set(6, 1, "#e8ff9a"); p.set(10, 2, "#5aa83a"); p.set(1, 5, "#3a7a2a");
  }, false);
}
// A morgue drawer: a frosty steel tray sliding out of its cabinet (frames 0-3), and the drawer slammed shut.
function drawer(frame: number, shut = false) {
  const f = shut ? 4 : Math.min(3, Math.max(0, frame));
  return sprite(`zombie:drawer:${f}`, 42, 14, (p) => {
    // The cabinet face at the left end.
    p.rect(0, 0, 8, 14, "#7a7e90"); p.vline(0, 0, 14, "#a8acc0"); p.hline(0, 0, 8, "#c8ccd8"); p.rect(2, 5, 4, 2, "#3a3a46"); p.rect(2, 10, 4, 2, "#ffd23a");
    if (shut) {
      p.rect(8, 2, 34, 11, "#a8acc0"); p.hline(8, 2, 34, "#e8ecf4"); p.hline(8, 12, 34, "#6a6e80"); p.vline(41, 2, 11, "#6a6e80");
      p.rect(22, 6, 8, 2, "#3a3a46"); p.hline(22, 6, 8, "#5a5a6a");
      for (let x = 10; x < 40; x += 5) p.set(x, 3, "#ffffff");
      p.line(36, 12, 38, 13, "#ffd23a"); p.rect(37, 13, 3, 1, "#ffd23a");
      return;
    }
    const len = 8 + f * 11;
    p.rect(8, 3, len, 10, "#c8ccd8"); p.hline(8, 3, len, "#ffffff"); p.hline(8, 12, len, "#7a7e90");
    p.rect(10, 5, len - 4, 6, "#9ae8ff"); for (let x = 12; x < 8 + len - 2; x += 4) p.set(x, 6 + (x % 3), "#e8faff");
    p.vline(8 + len - 1, 3, 10, "#7a7e90");
  });
}

// The Cold Storage icon: a morgue cabinet door, frosted, a toe tag hanging off the handle.
function drawerIcon() {
  return sprite("zombie:drawericon", 20, 18, (p) => {
    p.rect(1, 1, 18, 14, "#8a8e9e"); p.hline(1, 1, 18, "#c8ccd8"); p.vline(1, 1, 14, "#c8ccd8"); p.hline(1, 14, 18, "#5a5e70"); p.vline(18, 1, 14, "#5a5e70");
    p.rect(3, 3, 14, 10, "#a8acc0"); p.hline(3, 3, 14, "#e8ecf4");
    p.rect(7, 7, 6, 2, "#3a3a46"); p.hline(7, 7, 6, "#5a5a6a");
    for (const x of [4, 9, 15]) p.set(x, 4, "#ffffff");
    p.rect(5, 11, 3, 2, "#3a3a46"); p.set(6, 11, "#ffd23a");
    p.line(12, 9, 13, 13, "#e8e8f0"); p.rect(12, 13, 4, 4, "#ffd23a"); p.set(13, 14, "#c8960a");
  });
}

// ---------------------------------------------------------------- the pack
export const zombie = {
  cls: "zombie",
  skills: {
    lunchbreak: { name: "Lunch Break", element: "toxic", cooldown: 3, damage: 22, icon: 380, sound: "zombie-chomp",
      describe: (n: number) => `Lunch break! Bite the nearest enemy for ${lv(n, 22, 7)} damage. The bite is catching: for ${(4 + n * 0.5).toFixed(1)}s it jumps to a neighbour every second (up to ${3 + n} in all), and anyone infected who drops rises as your ghost.`,
      evo: { name: "Outbreak", text: "The infection jumps two at a time, reaches more people, and the infected burst in a toxic splash when they drop." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const e0 = run.nearest(c.px, c.py, 60 * st.area + 10, undefined, false);
        if (!e0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        run.face = e0.x >= run.px ? 1 : -1;
        const chomp = (e: Enemy, dmg: number) => {
          run.dealDamage(e, dmg, "toxic", { poison: dmg * 0.3, stun: 0.25 });
          k.junk(run, "zombie-jaw", e.x, e.y, 0, 0, 0, null, { inert: true, ghost: true, life: 0.3, spin: 0, tick: (j) => { j.x = e.x; j.y = e.y - e.r - 2; } });
        };
        chomp(e0, c.dmg);
        k.impact(run, e0.x, e0.y - e0.r, 10, "toxic");
        k.quip(run, run.px, run.py - 36, Math.random() < 0.5 ? "*CHOMP*" : "BRAAAINS", SKIN, 0.7);
        const infected: Enemy[] = [e0], seen = new Set([e0.id]), popped = new Set<number>(), cap = 3 + s.level + (c.evo ? 3 : 0);
        let beat = 1;
        k.junk(run, "", e0.x, e0.y, 0, 0, c.dmg, "toxic", { inert: true, ghost: true, life: (4 + s.level * 0.5) * st.duration, tick: (b, dt) => {
          beat -= dt;
          for (const e of infected) {
            if (e.dead) {
              if (c.evo && !popped.has(e.id)) { popped.add(e.id); k.blast(run, e.x, e.y, 30 * st.area, b.damage * 0.6, "toxic", {}, 90); k.impact(run, e.x, e.y - 4, 14, "toxic"); }
              continue;
            }
            e.soul = run.time;
            if (Math.random() < dt * 3 && run.particles.length < 820) run.particles.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y - e.r * 2, vx: 0, vy: 20, life: 0.5, max: 0.5, color: "#8cf05a", size: 1, kind: "glow" });
          }
          if (beat > 0) return;
          beat = 1;
          for (const e of infected.filter((q) => !q.dead)) for (let j = 0; j < (c.evo ? 2 : 1) && infected.length < cap; j++) {
            const o = run.nearest(e.x, e.y, 60, seen, false);
            if (!o) break;
            seen.add(o.id); infected.push(o);
            run.beams.push({ pts: [{ x: e.x, y: e.y - e.r }, { x: o.x, y: o.y - o.r }], life: 0.25, max: 0.25, color: "#8cf05a", width: 1 });
            chomp(o, b.damage * 0.4);
          }
        } });
      } },
    picketline: { name: "Picket Line", element: null, cooldown: 8, damage: 14, icon: 381, sound: "zombie-chant",
      describe: (n: number) => `${3 + Math.floor(n / 2)} of your ghost coworkers form a picket line in front of you for ${(4 + n * 0.4).toFixed(1)}s. Nobody crosses it: enemies get shoved back for ${lv(n, 14, 4.5)} damage.`,
      evo: { name: "General Strike", text: "The picket line marches: it walks down the street, shoving the whole crowd ahead of it." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 160 * st.area, undefined, false);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), ux = t.x, uy = t.y, nx = -uy, ny = ux, m = k.memo(s);
        const P = 3 + Math.floor(s.level / 2) + st.multi, life = (4 + s.level * 0.4) * st.duration, sp = c.evo ? 32 : 0.01;
        const cx = run.px + ux * 44, cy = run.py + uy * 44;
        k.quip(run, cx, cy - 40, "ON STRIKE!", "#c8ff9a", 0.8);
        for (let i = 0; i < P; i++) {
          const off = (i - (P - 1) / 2) * 16, x = cx + nx * off, y = cy + ny * off * 0.8;
          run.burst(x, y - 8, "#c8ff9a", 5, 50, "spark");
          k.junk(run, `zombie-picket-${i % 3}`, x, y - 12, ux * sp, uy * sp, c.dmg, null, { inert: true, ghost: true, life, spin: 0, tick: (b, dt) => {
            const gy = b.y + 12;
            run.eachEnemyNear(b.x, gy, 34, (e) => {
              if (Math.hypot(e.x - b.x, e.y - gy) > 8 + e.r) return;
              if (!e.def.boss && !e.def.structure) run.col.move(e, ux * (70 + sp) * dt, uy * (70 + sp) * dt, e.r * 0.6);
              if (run.time - (m.get(e.id) ?? -9) < 0.6) return;
              m.set(e.id, run.time);
              run.dealDamage(e, b.damage, null, { knock: 160, kx: ux, ky: uy, stun: 0.2 });
              k.impact(run, e.x, e.y - e.r, 7, "blunt");
              k.quip(run, b.x, b.y - 22, ["UNFAIR!", "BOO!", "NO SCABS!"][i % 3], "#c8ff9a", 0.15);
            });
          } });
        }
      } },
    vendingmachine: { name: "Vending Machine", element: null, cooldown: 6, damage: 40, icon: 382, sound: "zombie-clunk", shieldPierce: 0.4,
      describe: (n: number) => `The breakroom vending machine topples onto the crowd for ${lv(n, 40, 12.8)} damage and a stun, then ${3 + Math.floor(n / 2)} cans of soda burst out of it. Exact change only.`,
      evo: { name: "Free Snacks", text: "The machine stays standing where it lands and keeps firing soda cans at everything nearby for four seconds." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const tx = t0.x, ty = t0.y, R = (32 + s.level * 2) * st.area;
        const can = (a: number) => k.junk(run, "zombie-can", tx, ty - 10, Math.cos(a) * 180, Math.sin(a) * 180, c.dmg * 0.4, null, { r: 4, life: 0.7, spin: 14,
          onHit: (e, q) => { run.dealDamage(e, q.damage, null, { knock: 70, kx: Math.cos(a), ky: Math.sin(a) }); run.burst(q.x, q.y, "#e8f4ff", 5, 90, "spark"); } });
        run.telegraphs.push({ x: tx, y: ty, r: R, t: 0, max: 0.55, color: "#ff6a5a" });
        k.dropOn(run, "zombie-vending", tx, ty, c.dmg, null, 0.55, (b) => {
          k.blast(run, tx, ty, R, b.damage, null, { stun: 0.6, shieldPierce: 0.4 }, 170);
          k.impact(run, tx, ty - 4, R * 0.7, "blunt", true);
          k.quip(run, tx, ty - 44, "CLUNK!", "#ff8a6a", 0.8);
          const N = 3 + Math.floor(s.level / 2) + st.multi;
          for (let i = 0; i < N; i++) can((i / N) * Math.PI * 2 + run.rng.range(0, 0.5));
          let fire = 0.35;
          k.junk(run, "zombie-vending", tx, ty, 0, 0, 0, null, { inert: true, ghost: true, life: c.evo ? 4 * st.duration : 0.7, spin: 0, tick: (v, dt) => {
            if (!c.evo) return;
            fire -= dt;
            v.x = tx + (fire < 0.08 ? 1 : 0);
            if (fire > 0) return;
            fire = 0.35;
            const e = run.randomNear(tx, ty, 170);
            if (!e) return;
            can(Math.atan2(e.y - (ty - 10), e.x - tx));
            if (Math.random() < 0.15) k.quip(run, tx, ty - 34, "*clunk*", "#ff8a6a", 1);
          } });
        });
      } },
    wetfloor: { name: "Wet Floor", element: "frost", cooldown: 6, damage: 7, icon: 383, sound: "zombie-mop",
      describe: (n: number) => `Mop a wet patch in front of you and put the sign up. It's freezing out: ${lv(n, 7, 2.2)} cold damage per tick for ${(3.5 + n * 0.3).toFixed(1)}s, and anyone who walks in slips and goes down for a moment.`,
      evo: { name: "Night Janitor", text: "The mop bucket rolls on ahead of you and leaves a long frozen streak; whoever slips on it freezes solid." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 150 * st.area, undefined, false);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), x = run.px + t.x * 40, y = run.py + t.y * 40 + 4, R = (32 + s.level * 3) * st.area, life = (3.5 + s.level * 0.3) * st.duration, m = k.memo(s);
        run.zones.push({ kind: "frost", x, y, r: R, dps: c.dmg, el: "frost", t: 0, life, tick: 0, hostile: false, lv: s.level });
        k.junk(run, "zombie-sign", x + R * 0.55, y - R * 0.35 - 6, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0 });
        run.particles.push({ x: run.px + t.x * 18, y: run.py - 4, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#bfe8ff", size: 26, kind: "slash", angle: Math.atan2(t.y, t.x), arc: 1.6 });
        k.quip(run, x, y - 30, "CAUTION!", "#ffd23a", 0.6);
        const spots = [{ x, y, r: R }];
        if (c.evo) {
          let lx = run.px, ly = run.py;
          k.junk(run, "zombie-bucket", run.px, run.py - 4, t.x * 90, t.y * 90, 0, null, { inert: true, ghost: true, life: 2.2, spin: 0, tick: (b) => {
            if (Math.hypot(b.x - lx, b.y - ly) < 16) return;
            lx = b.x; ly = b.y;
            run.zones.push({ kind: "frost", x: b.x, y: b.y + 6, r: 16 * st.area, dps: c.dmg, el: "frost", t: 0, life, tick: 0, hostile: false });
            spots.push({ x: b.x, y: b.y + 6, r: 16 * st.area });
          } });
        }
        k.junk(run, "", x, y, 0, 0, c.dmg, "frost", { inert: true, ghost: true, life: life + (c.evo ? 2.2 : 0), tick: (b) => {
          for (const sp of spots) run.eachEnemyNear(sp.x, sp.y, sp.r + 16, (e) => {
            if (Math.hypot(e.x - sp.x, (e.y - sp.y) * 1.4) > sp.r + e.r * 0.5 || run.time - (m.get(e.id) ?? -9) < 1.6) return;
            m.set(e.id, run.time);
            // Slip: feet go one way, the rest goes down.
            run.dealDamage(e, b.damage * 0.5, "frost", { stun: 0.6, freeze: c.evo && sp !== spots[0] ? 0.8 : 0, knock: 70, kx: run.rng.range(-1, 1), ky: run.rng.range(-1, 1) });
            run.burst(e.x, e.y - 2, "#bfe8ff", 4, 60, "spark");
            k.quip(run, e.x, e.y - e.r * 2 - 6, "WHOA!", "#bfe8ff", 0.25);
          });
        } });
      } },
    defibrillator: { name: "Defibrillator", element: "volt", cooldown: 5, damage: 24, icon: 384, sound: "zombie-clear",
      describe: (n: number) => `CLEAR! Slap the paddles on your own chest: a jolt rolls out around you for ${lv(n, 24, 7.7)} damage and a stun, whatever it kills may rise as your ghost, and every ghost you have gets 2 more seconds.`,
      evo: { name: "Code Blue", text: "Your ghosts carry the charge too: every one of them fires a bolt at the enemy nearest it." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 90 * st.area)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = (80 + s.level * 5) * st.area;
        run.castT = 0.3;
        k.junk(run, "zombie-paddles", run.px, run.py - 16, 0, 0, 0, null, { inert: true, ghost: true, life: 0.35, spin: 0, tick: (p) => { p.x = run.px; p.y = run.py - 16; } });
        k.quip(run, run.px, run.py - 40, "CLEAR!", "#c39bff", 1);
        run.later(0.18, () => {
          run.ring(run.px, run.py - 6, R, 340, c.dmg, "volt", "#c39bff", { stun: 0.4, width: 6, knock: 120 });
          run.eachEnemyNear(run.px, run.py, R + 20, (e) => { if (Math.hypot(e.x - run.px, e.y - run.py) < R + e.r) e.soul = run.time; });
          k.impact(run, run.px, run.py - 10, 18, "volt", true);
          for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5; run.beams.push({ pts: [{ x: run.px, y: run.py - 14 }, { x: run.px + Math.cos(a) * R * 0.45, y: run.py - 14 + Math.sin(a) * R * 0.3 }], life: 0.15, max: 0.15, color: "#c39bff", width: 1, jag: 4 }); }
          run.heal(2);
          for (const a of run.allies) {
            if (a.pet) continue;
            a.life += 2;
            run.burst(a.x, a.y - 10, "#c39bff", 4, 60, "spark");
            if (!c.evo) continue;
            const e = run.nearest(a.x, a.y, 150, undefined, false);
            if (!e) continue;
            run.dealDamage(e, c.dmg * 0.8, "volt", { stun: 0.3 });
            e.soul = run.time;
            run.beams.push({ pts: [{ x: a.x, y: a.y - 14 }, { x: e.x, y: e.y - e.r }], life: 0.2, max: 0.2, color: "#c39bff", width: 1, jag: 4 });
          }
        });
      } },
    stalecoffee: { name: "Stale Coffee", element: "fire", cooldown: 4.5, damage: 9, icon: 385, sound: "zombie-slurp",
      describe: (n: number) => `Fling the breakroom coffee pot. It shatters in a scalding splash for ${lv(n, 18, 5.8)} damage and leaves a puddle that burns for ${lv(n, 9, 2.9)} per tick for ${(3 + n * 0.3).toFixed(1)}s. It's been on the hot plate since Tuesday.`,
      evo: { name: "Bottomless Pot", text: "You keep the pot and pour as you shuffle: a trail of scalding puddles behind you, and whoever gets close is splashed." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const puddle = (x: number, y: number, r: number, life: number) => {
          run.zones.push({ kind: "acid", x, y, r, dps: c.dmg, el: "fire", t: 0, life, tick: 0, hostile: false, bare: true, lv: s.level });
          k.junk(run, r > 18 ? "zombie-puddle" : "zombie-puddle-small", x, y - 4, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0, tick: (q, dt) => {
            if (Math.random() < dt * 2.5 && run.particles.length < 820) run.particles.push({ x: x + (Math.random() - 0.5) * r, y: y - 2, vx: 0, vy: -16, life: 0.8, max: 0.8, color: "#e8e0d8", size: 1, kind: "spark" });
          } });
        };
        if (c.evo) {
          let lx = -999, ly = -999, splash = 0.3;
          k.quip(run, run.px, run.py - 38, "REFILL?", "#c8905a", 0.8);
          k.junk(run, "zombie-pot", run.px, run.py, 0, 0, c.dmg, "fire", { inert: true, ghost: true, life: 3 * st.duration, spin: 0, tick: (p, dt) => {
            p.x = run.px + run.face * 9; p.y = run.py - 16; p.vx = run.face * 0.01;
            if (Math.hypot(run.px - lx, run.py - ly) > 18) { lx = run.px; ly = run.py; puddle(lx, ly + 2, 15 * st.area, 2.5 * st.duration); }
            splash -= dt;
            if (splash > 0) return;
            splash = 0.6;
            const e = run.nearest(run.px, run.py, 50 * st.area, undefined, false);
            if (!e) return;
            k.blast(run, e.x, e.y, 20 * st.area, c.dmg * 1.5, "fire", { burn: c.dmg * 0.5 }, 70);
            k.impact(run, e.x, e.y - 4, 8, "fire");
            run.burst(e.x, e.y - 6, "#6a3a1a", 6, 80, "shard");
          } });
          return;
        }
        k.toss(run, "zombie-pot", t0.x, t0.y, c.dmg, "fire", 0.5, (b) => {
          const x = b.tx!, y = b.ty!, R = (26 + s.level * 2) * st.area;
          k.blast(run, x, y, R, c.dmg * 2, "fire", { burn: c.dmg * 0.6 }, 90);
          puddle(x, y, (24 + s.level * 2) * st.area, (3 + s.level * 0.3) * st.duration);
          k.impact(run, x, y - 4, 12, "fire");
          run.burst(x, y - 4, "#6a3a1a", 10, 100, "shard"); run.burst(x, y - 6, "#e8f4ff", 6, 120, "shard");
          k.quip(run, x, y - 28, "*SPLASH*", "#c8905a", 0.6);
        }, { spin: 9 });
      } },
    leftovers: { name: "Leftovers", element: "toxic", cooldown: 5, damage: 8, icon: 386, sound: "zombie-squelch",
      describe: (n: number) => `Slide an open tub of three-week-old leftovers down the street. It leaves a trail of mould that poisons for ${lv(n, 8, 2.6)} per tick for ${(3 + n * 0.3).toFixed(1)}s, and bursts in a toxic splash at the end.`,
      evo: { name: "Potluck", text: "Three tubs fan out, and the mould has grown hands: the trails grab and hold whoever steps in." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 200, undefined, false);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), base = Math.atan2(t.y, t.x), life = (3 + s.level * 0.3) * st.duration, travel = 1.1 + s.level * 0.06;
        k.quip(run, run.px, run.py - 36, "*squelch*", "#8cf05a", 0.5);
        for (const off of c.evo ? [-0.45, 0, 0.45] : [0]) {
          const ux = Math.cos(base + off), uy = Math.sin(base + off);
          let lx = run.px, ly = run.py;
          k.junk(run, "zombie-tupper", run.px, run.py - 4, ux * 150, uy * 150, c.dmg * 1.5, "toxic", { r: 7, pierce: 999, life: travel, spin: 0, ghost: true,
            tick: (b, dt) => {
              if (Math.hypot(b.x - lx, b.y - ly) >= 15) {
                lx = b.x; ly = b.y;
                if (c.evo) run.zones.push({ kind: "hands", x: b.x, y: b.y + 4, r: 14 * st.area, dps: c.dmg, el: "toxic", t: 0, life, tick: 0, hostile: false });
                else {
                  run.zones.push({ kind: "acid", x: b.x, y: b.y + 4, r: 14 * st.area, dps: c.dmg, el: "toxic", t: 0, life, tick: 0, hostile: false, bare: true });
                  k.junk(run, "zombie-mould", b.x, b.y + 1, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0 });
                }
              }
              if (!ending(b, dt)) return;
              k.blast(run, b.x, b.y + 4, 30 * st.area, b.damage * 1.4, "toxic", {}, 90);
              k.impact(run, b.x, b.y, 14, "toxic", true);
              k.quip(run, b.x, b.y - 24, "EWWW", "#8cf05a", 0.5);
            },
            onHit: (e, b) => run.dealDamage(e, b.damage, "toxic", { poison: b.damage * 0.3, knock: 40, kx: ux, ky: uy }) });
        }
      } },
    morguedrawer: { name: "Cold Storage", element: "frost", cooldown: 7, damage: 34, icon: 387, sound: "zombie-drawer",
      describe: (n: number) => `A morgue drawer slides out of the street under the crowd and slams shut: ${lv(n, 34, 10.9)} damage to everyone on it, frozen for ${(0.6 + n * 0.1).toFixed(1)}s.`,
      evo: { name: "Cold Case", text: "The toughest one stays in the drawer for three seconds and comes back out frozen solid, shattering into ice." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const cx = t0.x, y = t0.y, W = 42 * st.area, fz = 0.6 + s.level * 0.1;
        run.telegraphs.push({ x: cx - W / 2, y, r: 0, t: 0, max: 0.45, color: "#9ae8ff", line: { dx: 1, dy: 0, len: W, w: 16 } });
        let shut = false;
        k.junk(run, "zombie-drawer", cx, y - 2, 0, 0, c.dmg, "frost", { inert: true, ghost: true, life: 0.9, spin: 0, tick: (d) => {
          if (shut || d.t < 0.45) return;
          shut = true; d.art = "zombie-drawer-shut";
          const caught: Enemy[] = [];
          run.eachEnemyNear(cx, y, W / 2 + 20, (e) => { if (Math.abs(e.x - cx) < W / 2 + e.r * 0.5 && Math.abs(e.y - y) < 10 + e.r * 0.5) caught.push(e); });
          for (const e of caught) run.dealDamage(e, d.damage, "frost", { freeze: fz, knock: 30, kx: 0, ky: 1 });
          k.impact(run, cx, y - 2, 16, "ice", true);
          k.quip(run, cx, y - 30, "*SLAM*", "#bfe8ff", 0.7);
          const held = caught.filter((e) => !e.dead && !e.def.boss && !e.def.structure);
          if (!c.evo || !held.length) return;
          // Cold Case: the toughest one is filed away.
          const e = held.reduce((a, b) => (b.hp > a.hp ? b : a));
          d.life = 0;
          k.junk(run, "zombie-drawer-shut", e.x, e.y - 2, 0, 0, c.dmg * 2.5, "frost", { inert: true, ghost: true, life: 3, spin: 0, tick: (h, dt) => {
            if (!e.dead) { h.x = e.x; h.y = e.y - 2; e.freeze = Math.max(e.freeze, 0.2); }
            if (!ending(h, dt)) return;
            if (!e.dead) run.dealDamage(e, h.damage, "frost", { knock: 120, kx: 0, ky: 1 });
            for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.shot(run, "shard", h.x, h.y - 6, Math.cos(a), Math.sin(a), 240, c.dmg * 0.5, "frost", { pierce: 2, life: 0.7 }); }
            k.impact(run, h.x, h.y - 6, 18, "ice", true);
            k.quip(run, h.x, h.y - 30, "CASE CLOSED", "#bfe8ff", 1);
          } });
        } });
      } },
  },
  art: {
    "zombie-jaw": jaw, "zombie-picket-0": (f) => picketer(f, 0), "zombie-picket-1": (f) => picketer(f, 1), "zombie-picket-2": (f) => picketer(f, 2),
    "zombie-vending": () => vending(), "zombie-can": () => can(), "zombie-sign": () => sign(), "zombie-bucket": bucket, "zombie-paddles": paddles,
    "zombie-pot": (f) => pot(f), "zombie-puddle": () => puddle(true), "zombie-puddle-small": () => puddle(false), "zombie-tupper": tupper, "zombie-mould": () => mould(),
    "zombie-drawer": (f) => drawer(f), "zombie-drawer-shut": () => drawer(0, true),
  },
  icons: {
    380: () => [jaw(1), 5, 6],
    381: () => [picketer(0, 1), 5, 0],
    382: () => [vending(), 4, 0],
    383: () => [sign(), 6, 4],
    384: () => [paddles(0), 2, 6],
    385: () => [pot(0), 6, 5],
    386: () => [tupper(0), 5, 6],
    387: () => [drawerIcon(), 2, 3],
  },
  sounds: {
    "zombie-chomp": (a, r) => { a.tone(210 * r, 80, 0.08, 0.06, "square"); a.tone(180 * r, 70, 0.08, 0.05, "square", 0.11); },
    "zombie-chant": (a, r) => { a.tone(220 * r, 216, 0.2, 0.03, "sawtooth"); a.tone(196 * r, 190, 0.24, 0.03, "sawtooth", 0.24); },
    "zombie-clunk": (a, r) => { a.tone(90 * r, 45, 0.28, 0.07, "square"); a.hiss(0.2, 0.05, 800); a.tone(1200 * r, 1100, 0.04, 0.015, "triangle", 0.2); },
    "zombie-mop": (a, r) => { a.hiss(0.3, 0.04, 2500); a.tone(520 * r, 300, 0.12, 0.02, "sine", 0.05); },
    "zombie-clear": (a, r) => { a.tone(400 * r, 2400, 0.35, 0.02, "sine"); a.hiss(0.15, 0.09, 6000, 0.36); a.tone(70 * r, 50, 0.15, 0.06, "square", 0.36); },
    "zombie-slurp": (a, r) => { a.tone(300 * r, 760, 0.25, 0.03, "sine"); a.hiss(0.2, 0.03, 1500, 0.05); },
    "zombie-squelch": (a, r) => { a.tone(130 * r, 60, 0.15, 0.05, "sawtooth"); a.hiss(0.12, 0.04, 700, 0.05); },
    "zombie-drawer": (a, r) => { a.tone(300 * r, 240, 0.3, 0.02, "sawtooth"); a.tone(80 * r, 40, 0.2, 0.07, "square", 0.42); a.hiss(0.1, 0.05, 3000, 0.42); },
  },
} satisfies Pack;
