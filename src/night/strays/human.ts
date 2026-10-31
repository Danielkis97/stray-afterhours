import { lv, sprite, type Ctx, type Kit, type Pack } from "./api";
import type { Run } from "../game/run";
import type { Enemy } from "../game/types";

// Alley Shade, part 2 (owner 29.10.: 16 own skills per Stray): the hoodie assassin works with whatever the street
// hands him. Tied shoelaces, a runaway shopping cart, somebody else's coffee, firecrackers, a slushie gulped far too
// fast, a burner phone, static socks and gas station sushi.

// The toughest enemy in reach (most health, never a structure); ties go to the older one so it stays deterministic.
function toughest(run: Run, x: number, y: number, range: number, skip?: Enemy): Enemy | null {
  let best = null as Enemy | null;
  run.eachEnemyNear(x, y, range, (e) => {
    if (e === skip || e.spawn > 0 || e.def.structure || Math.hypot(e.x - x, e.y - y) > range) return;
    if (!best || e.hp > best.hp || (e.hp === best.hp && e.id < best.id)) best = e;
  });
  return best;
}

// ---------------------------------------------------------------- sprites
// A white high-top sneaker, purple side stripe, laces undone and flopping out (Tied Laces icon).
function sneaker() {
  return sprite("human:sneaker", 18, 13, (p) => {
    p.poly([[1, 1], [8, 1], [9, 5], [15, 7], [17, 9], [17, 11], [0, 11]], "#e8ecf4");
    p.hline(1, 10, 16, "#c8ccd8"); p.hline(1, 1, 7, "#5a4a7a"); p.vline(1, 2, 8, "#ffffff"); p.set(16, 9, "#ffffff");
    p.line(2, 8, 11, 6, "#8a2ad8"); p.line(3, 9, 12, 7, "#8a2ad8");
    for (let i = 0; i < 3; i++) { p.set(9 + i * 2, 3 + i, "#2a2a34"); p.set(10 + i * 2, 4 + i, "#2a2a34"); }
    p.rect(0, 11, 18, 2, "#f6f6fa"); p.hline(0, 12, 18, "#8a8a9a");
    p.line(10, 3, 14, 1, "#ffffff"); p.line(14, 1, 16, 4, "#ffffff"); p.line(10, 3, 12, 0, "#f6f6fa");
  });
}
// The bow that ties two enemies' laces together.
function bow() {
  return sprite("human:bow", 9, 6, (p) => {
    p.ellipse(2, 2.5, 2, 2, "#f6f6fa"); p.ellipse(6.5, 2.5, 2, 2, "#f6f6fa"); p.set(2, 2, "#9aa0b0"); p.set(6, 2, "#9aa0b0");
    p.rect(4, 2, 1, 2, "#c8ccd8"); p.line(4, 4, 2, 5, "#f6f6fa"); p.line(5, 4, 7, 5, "#f6f6fa");
  });
}
// A shopping cart rattling right: wire basket, red handle grip at the back, groceries poking out, wheels turning.
function cart(frame: number) {
  const f = frame & 1;
  return sprite(`human:cart:${f}`, 22, 17, (p) => {
    p.line(13, 1, 16, 5, "#d8a050", 2); p.set(13, 1, "#f0c878");
    p.rect(7, 2, 2, 4, "#3a9a4a"); p.set(7, 1, "#3a9a4a"); p.set(7, 2, "#8af07a");
    p.rect(17, 3, 3, 3, "#e8402a"); p.hline(17, 3, 3, "#ff8a6a");
    p.poly([[2, 5], [21, 5], [19, 12], [5, 12]], "#9aa2b4");
    for (let x = 5; x < 20; x += 3) p.vline(x, 6, 6, "#5a6276");
    p.hline(3, 8, 17, "#5a6276");
    p.hline(2, 5, 19, "#e8ecf4");
    p.line(0, 2, 2, 5, "#c8ccd8"); p.rect(0, 1, 2, 2, "#e8402a");
    p.hline(5, 13, 14, "#6a7286"); p.vline(6, 13, 2, "#6a7286"); p.vline(18, 13, 2, "#6a7286");
    for (const x of [6, 18]) { p.disc(x, 15, 1.5, "#2a2a34"); p.set(x + (f ? 1 : -1), f ? 14 : 15, "#9a9aaa"); }
  });
}
// A tin can of beans with a red label (what spills out of the cart).
function can() {
  return sprite("human:can", 6, 7, (p) => {
    p.rect(0, 1, 6, 6, "#c8ccd8"); p.hline(1, 0, 4, "#e8ecf4"); p.rect(0, 3, 6, 2, "#e8402a");
    p.vline(1, 1, 6, "#ffffff"); p.set(1, 3, "#ff8a6a"); p.vline(5, 1, 6, "#8a90a0"); p.set(3, 4, "#ffd25c");
  });
}
// A paper coffee cup with a lid, a brown sleeve and someone else's misspelt name on it; steam curls up (2 frames).
function coffee(frame: number) {
  const f = frame & 1;
  return sprite(`human:coffee:${f}`, 10, 15, (p) => {
    p.set(3 + f, 0, "#e8e8f0"); p.set(4 - f, 1, "#e8e8f0"); p.set(6 - f, 0, "#e8e8f0"); p.set(6 + f, 2, "#e8e8f0");
    p.rect(3, 3, 4, 1, "#3a2a2a"); p.rect(1, 4, 8, 2, "#3a2a2a"); p.hline(1, 4, 8, "#6a5a5a");
    p.poly([[1.5, 6], [8.5, 6], [7.5, 15], [2.5, 15]], "#f6f0e0");
    p.rect(2, 8, 6, 3, "#a86a3a"); p.hline(2, 8, 6, "#c88a5a");
    p.vline(2, 6, 2, "#ffffff"); p.vline(7, 11, 3, "#c8c0b0");
    p.set(3, 12, "#3a6ad0"); p.set(4, 13, "#3a6ad0"); p.set(5, 12, "#3a6ad0"); p.set(6, 13, "#3a6ad0");
  });
}
// A string of firecrackers on a fuse; they hop in turn and the fuse spark flickers (2 frames).
function crackers(frame: number) {
  const f = frame & 1;
  return sprite(`human:crackers:${f}`, 19, 10, (p) => {
    p.line(0, 3, 16, 3, "#6a5a3a");
    for (let i = 0; i < 6; i++) {
      const x = 1 + i * 3, up = (i + f) & 1;
      p.rect(x, 4 - up, 2, 5, "#e8302a"); p.vline(x, 4 - up, 5, "#ff7a5a"); p.hline(x, 4 - up, 2, "#ffd25c");
    }
    p.line(16, 3, 17, 1, "#6a5a3a");
    if (f) { p.set(18, 0, "#ffd25c"); p.set(17, 0, "#ffffff"); } else { p.set(18, 1, "#ffffff"); p.set(18, 0, "#ff8a2a"); }
  });
}
// A bottle rocket on its stick, pointing right, blue fins and a flickering tail (2 frames).
function rocket(frame: number) {
  const f = frame & 1;
  return sprite(`human:rocket:${f}`, 15, 8, (p) => {
    p.hline(0, 4, 5, "#c8a070");
    p.rect(4, 3, 7, 3, "#e8302a"); p.hline(4, 3, 7, "#ff7a5a"); p.vline(7, 3, 3, "#ffd25c");
    p.poly([[11, 2.5], [14.5, 4.5], [11, 6.5]], "#ffd25c");
    p.poly([[4, 3], [2, 0], [6, 3]], "#3a6ad0"); p.poly([[4, 6], [2, 8], [6, 6]], "#3a6ad0");
    p.set(0, f ? 3 : 5, f ? "#ffd25c" : "#ff8a2a"); p.set(1, 4, "#ffffff");
  });
}
// A giant slushie: clear cup, red on top of blue, slush bulging under the dome lid, a striped straw.
function slushie() {
  return sprite("human:slushie", 11, 17, (p) => {
    p.line(7, 0, 6, 5, "#ff5a7a"); p.set(7, 1, "#ffffff"); p.set(6, 3, "#ffffff");
    p.ellipse(5, 6, 4.5, 2.5, "#dff2ff"); p.ellipse(5, 6, 3, 1.5, "#ff6a8a"); p.set(3, 5, "#ffffff");
    p.poly([[0.5, 7], [10.5, 7], [9, 17], [2, 17]], "#3a9ae8");
    p.poly([[0.5, 7], [10.5, 7], [10, 11], [1, 11]], "#e83a5a");
    p.line(2, 10, 8, 11, "#ff8aa0"); p.line(3, 12, 8, 13, "#7ac8ff");
    p.vline(2, 8, 8, "#bfe8ff"); p.vline(8, 12, 4, "#2a6ab0"); p.set(5, 15, "#e8faff"); p.set(4, 14, "#e8faff");
  });
}
// A cheap burner phone. Ringing frame: it jumps a pixel, the screen flashes and ring marks show either side.
function phone(frame: number) {
  const f = frame & 1, o = f;
  return sprite(`human:phone:${f}`, 15, 14, (p) => {
    p.rect(4 + o, 1, 6, 12, "#2a2a34"); p.vline(4 + o, 1, 12, "#4a4a5a"); p.vline(9 + o, 0, 1, "#2a2a34");
    p.rect(5 + o, 2, 4, 6, f ? "#e8fbff" : "#5ad8ff"); p.set(5 + o, 2, "#ffffff");
    p.set(5 + o, 9, "#8a8a9a"); p.set(7 + o, 9, "#8a8a9a"); p.set(5 + o, 11, "#8a8a9a"); p.set(7 + o, 11, "#8a8a9a"); p.set(8 + o, 10, "#8a8a9a"); p.set(6 + o, 10, "#8a8a9a");
    const c = f ? "#ffd25c" : "#c8a040";
    p.line(2, 4, 1, 6, c); p.line(1, 7, 2, 9, c);
    p.line(12 + o, 4, 13 + o, 6, c); p.line(13 + o, 7, 12 + o, 9, c);
  });
}
// A striped tube sock crackling with static.
function sock() {
  return sprite("human:sock", 15, 16, (p) => {
    p.rect(3, 0, 5, 10, "#f6f6fa"); p.hline(3, 0, 5, "#d8d8e4");
    p.hline(3, 2, 5, "#e8402a"); p.hline(3, 4, 5, "#3a6ad0"); p.vline(7, 1, 9, "#d8d8e4");
    p.rect(3, 9, 8, 4, "#f6f6fa"); p.ellipse(11, 11, 2, 2, "#f6f6fa"); p.hline(4, 12, 8, "#d8d8e4");
    p.rect(3, 10, 2, 3, "#c8c8d4"); p.set(12, 11, "#c8c8d4");
    p.line(10, 1, 12, 3, "#c39bff"); p.line(12, 3, 11, 5, "#c39bff"); p.set(13, 6, "#ffffff");
    p.line(0, 5, 1, 7, "#c39bff"); p.set(0, 8, "#ffffff"); p.set(13, 13, "#ffd25c"); p.set(14, 14, "#ffffff");
  });
}
// A plastic tray of gas station sushi (n pieces left), one of them suspiciously green, a yellow half-price sticker.
function sushi(n: number) {
  return sprite(`human:sushi:${n}`, 17, 9, (p) => {
    p.rect(0, 4, 17, 5, "#2a2a34"); p.hline(0, 4, 17, "#4a4a5a");
    p.line(6, 4, 7, 2, "#3ac84a"); p.line(11, 4, 12, 2, "#3ac84a");
    for (let i = 0; i < n; i++) {
      const x = 3 + i * 5;
      p.ellipse(x, 4.5, 2, 1.5, "#f6f6fa");
      p.rect(x - 2, 2, 5, 2, i === 1 ? "#9ab85a" : "#ff8a6a"); p.set(x - 1, 2, i === 1 ? "#c8e08a" : "#ffc0a0"); p.set(x + 1, 3, i === 1 ? "#6a8a3a" : "#e86a4a");
    }
    p.rect(12, 6, 4, 2, "#ffd25c"); p.set(13, 6, "#e8402a"); p.set(14, 7, "#e8402a");
  });
}

// ---------------------------------------------------------------- shared behaviour
// Tie a chain of enemies together by their shoelaces. They're reeled toward each other, slowed, and the moment two of
// them bump (or the time runs out) the whole chain trips: damage, a stun, and everyone on it is marked.
function laces(k: Kit, c: Ctx, chain: Enemy[]) {
  const { run, s, st } = c;
  const L = (2 + s.level * 0.2) * st.duration;
  let done = false;
  for (const e of chain) run.burst(e.x, e.y, "#8a2ad8", 4, 40, "spark");
  const knot = k.junk(run, "human-bow", chain[0].x, chain[0].y, 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life: L + 1 });
  k.junk(run, "", chain[0].x, chain[0].y, 0, 0, c.dmg, null, { inert: true, ghost: true, life: L + 1, tick: (h, dt) => {
    if (done) return;
    const live = chain.filter((e) => !e.dead);
    let trip = h.t >= L || live.length < 2;
    let cx = 0, cy = 0;
    for (const e of live) { cx += e.x; cy += e.y; }
    cx /= live.length || 1; cy /= live.length || 1;
    live.forEach((e, i) => {
      e.slow = Math.max(e.slow, 0.5); e.slowT = Math.max(e.slowT, 0.2);
      const dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy);
      if (d > 2) { const sp = (e.def.boss ? 0.15 : 1) * 80 * dt; run.col.move(e, (dx / d) * sp, (dy / d) * sp, e.r * 0.6); }
      if (!i) return;
      const o = live[i - 1];
      if (Math.hypot(e.x - o.x, e.y - o.y) < e.r + o.r + 6) trip = true;
      // The lace between their feet: a few crisp pixels.
      if (run.particles.length < 860) for (const f of [0.2, 0.4, 0.6, 0.8]) run.particles.push({ x: o.x + (e.x - o.x) * f, y: o.y + (e.y - o.y) * f - 1, vx: 0, vy: 0, life: 0.03, max: 0.03, color: "#f6f6fa", size: 1, kind: "spark" });
    });
    if (live.length >= 2) { knot.x = (live[0].x + live[1].x) / 2; knot.y = (live[0].y + live[1].y) / 2 - 3; }
    if (!trip) return;
    done = true; h.life = 0; knot.life = 0;
    const full = h.t < L;
    live.forEach((e, i) => {
      e.mark = run.time;
      run.dealDamage(e, h.damage * (full ? 1 : 0.6), null, { stun: 0.8 + s.level * 0.1, shieldPierce: 0.5, knock: 60, kx: Math.sign(e.x - cx) || 1, ky: 0.3 });
      if (i < 4) k.impact(run, e.x, e.y - e.r * 0.5, 8, "blunt", i === 0 && live.length > 2);
      if (run.particles.length < 860) run.particles.push({ x: e.x, y: e.y - e.r * 2 - 4, vx: 0, vy: -10, life: 0.6, max: 0.6, color: "#ffd25c", size: 6, kind: "star", angle: 0 });
    });
    k.quip(run, cx, cy - 30, live.length > 2 ? "TIMBER!" : "TRIP!", "#f6f6fa", 1);
  } });
}

// ---------------------------------------------------------------- the pack
export const human = {
  cls: "human",
  skills: {
    tiedlaces: { name: "Tied Laces", element: null, cooldown: 5, damage: 26, icon: 400, sound: "human-zip", shieldPierce: 0.5,
      describe: (n: number) => `Sneak round and tie the shoelaces of ${1 + Math.floor(n / 2)} pair${n >= 2 ? "s" : ""} of enemies together. They stumble toward each other, and when they bump they go down in a heap: ${lv(n, 26, 8)} damage, a ${(0.8 + n * 0.1).toFixed(1)}s stun and a mark. Flyers have no laces.`,
      evo: { name: "Daisy Chain", text: "One long lace through a whole row of enemies: they're all dragged together, and when any two bump, the entire chain goes down at once." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const cand: Enemy[] = [], dist = (e: Enemy) => Math.hypot(e.x - run.px, e.y - run.py);
        run.eachEnemyNear(run.px, run.py, 160, (e) => { if (e.spawn <= 0 && !e.def.structure && !e.def.flying && dist(e) < 160) cand.push(e); });
        if (cand.length < 2) { s.cd = 0.3; return; }
        cand.sort((a, b) => dist(a) - dist(b) || a.id - b.id);
        const used = new Set<number>();
        const next = (e: Enemy) => {
          let best = null as Enemy | null, bd = 110;
          for (const o of cand) { if (used.has(o.id)) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; best = o; } }
          return best;
        };
        if (c.evo) {
          const chain = [cand[0]];
          used.add(cand[0].id);
          while (chain.length < 4 + s.level + st.multi) { const nx = next(chain[chain.length - 1]); if (!nx) break; used.add(nx.id); chain.push(nx); }
          if (chain.length < 2) { s.cd = 0.3; return; }
          laces(k, c, chain);
        } else {
          let pairs = 0;
          for (const a of cand) {
            if (pairs >= 1 + Math.floor(s.level / 2) + st.multi) break;
            if (used.has(a.id)) continue;
            used.add(a.id);
            const b = next(a);
            if (!b) { used.delete(a.id); continue; }
            used.add(b.id);
            laces(k, c, [a, b]);
            pairs++;
          }
          if (!pairs) { s.cd = 0.3; return; }
        }
        s.cd = c.def.cooldown * st.haste;
        k.quip(run, run.px, run.py - 36, "*tie tie*", "#c39bff", 0.7);
      } },
    runawaycart: { name: "Shopping Cart", element: null, cooldown: 5, damage: 28, icon: 401, sound: "human-rattle", shieldPierce: 0.5,
      describe: (n: number) => `Shove a runaway shopping cart into the crowd. It rattles through everything in its way for ${lv(n, 28, 8.5)} damage, bowls enemies aside and bounces off walls.`,
      evo: { name: "Cleanup on Aisle Five", text: "When it finally stops, the cart tips over and a week's worth of tin cans rolls out in every direction." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 1 + st.multi, t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.35, sp = 230 + s.level * 10, L = (1.3 + s.level * 0.1) * st.duration;
          let spilled = false;
          k.junk(run, "human-cart", run.px + Math.cos(a) * 10, run.py - 6, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg, null, { r: 10, pierce: 999, ghost: true, spin: 0, life: L + 1,
            tick: (b, dt) => {
              if (spilled) return;
              b.vx *= 1 - dt * 0.7; b.vy *= 1 - dt * 0.7;
              // Walls: CLANG, and back the other way.
              if (run.col.blocked(b.x + b.vx * dt * 3, b.y + 8)) { b.vx = -b.vx * 0.8; b.hit.clear(); k.quip(run, b.x, b.y - 20, "CLANG", "#c8ccd8", 0.6); }
              if (run.col.blocked(b.x, b.y + 8 + b.vy * dt * 3)) { b.vy = -b.vy * 0.8; b.hit.clear(); }
              if (Math.random() < dt * 20 && run.particles.length < 800) run.particles.push({ x: b.x + (Math.random() - 0.5) * 14, y: b.y + 8, vx: -b.vx * 0.2, vy: -10, life: 0.3, max: 0.3, color: "#9aa2b4", size: 1, kind: "spark" });
              if (b.t < L && Math.hypot(b.vx, b.vy) > 30) return;
              spilled = true; b.life = 0;
              k.impact(run, b.x, b.y, 12, "blunt", c.evo);
              if (!c.evo) return;
              // Cleanup on Aisle Five: over it goes.
              k.quip(run, b.x, b.y - 26, "CLEANUP!", "#ffd25c", 1);
              for (let j = 0; j < 8; j++) {
                const a2 = (j / 8) * Math.PI * 2 + run.rng.range(-0.2, 0.2), v = run.rng.range(140, 200);
                k.junk(run, "human-can", b.x, b.y, Math.cos(a2) * v, Math.sin(a2) * v * 0.75, c.dmg * 0.5, null, { r: 4, pierce: 2, life: 0.9, spin: 14,
                  tick: (cn, dt2) => { cn.vx *= 1 - dt2 * 1.5; cn.vy *= 1 - dt2 * 1.5; },
                  onHit: (e, cn) => { run.dealDamage(e, cn.damage, null, { knock: 80, kx: Math.sign(cn.vx), ky: Math.sign(cn.vy) * 0.5, stun: 0.3, shieldPierce: 0.5 }); k.impact(run, e.x, e.y - e.r, 6, "blunt"); } });
              }
            },
            onHit: (e, b) => {
              const sp2 = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp2, uy = b.vy / sp2, side = (e.x - b.x) * -uy + (e.y - b.y) * ux >= 0 ? 1 : -1;
              run.dealDamage(e, b.damage, null, { shieldPierce: 0.5, knock: 220, kx: -uy * side + ux * 0.5, ky: ux * side + uy * 0.5, stun: 0.35 });
              k.impact(run, e.x, e.y - e.r, 8, "blunt");
            } });
        }
        k.quip(run, run.px, run.py - 34, "*shove*", "#c8ccd8", 0.5);
      } },
    stolencoffee: { name: "Stolen Coffee", element: "fire", cooldown: 3, damage: 16, icon: 402, sound: "human-slosh",
      describe: (n: number) => `Throw ${1 + Math.floor(n / 3)} cup${n >= 3 ? "s" : ""} of someone else's coffee, extra hot. Each splashes everything where it lands for ${lv(n, 16, 5)} damage and a burn, and leaves a scalding puddle.`,
      evo: { name: "Bottomless Refill", text: "The cup never runs dry: it bounces from enemy to enemy, splashing every one of them." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 210, undefined, false);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const splash = (x: number, y: number, dmg: number) => {
          k.blast(run, x, y, 26 * st.area, dmg, "fire", {}, 70);
          run.zones.push({ kind: "fire", x, y, r: 16 * st.area, dps: dmg * 0.3, el: "fire", t: 0, life: 1.6 * st.duration, tick: 0, hostile: false, lv: s.level });
          k.impact(run, x, y - 4, 10, "fire");
          run.burst(x, y - 4, "#a86a3a", 8, 90, "shard");
          k.quip(run, x, y - 26, "HOT HOT HOT", "#ffb060", 0.15);
        };
        if (c.evo) {
          const t = k.toward(run, t0);
          k.junk(run, "human-coffee", c.px, c.py, t.x * 280, t.y * 280, c.dmg, "fire", { r: 6, life: 1, spin: 12, ricochet: 5 + st.multi, onHit: (e, b) => { splash(e.x, e.y, b.damage); b.life = Math.max(b.life, 0.6); } });
          k.quip(run, run.px, run.py - 34, "refill?", "#ffb060", 0.5);
          return;
        }
        const n = 1 + Math.floor(s.level / 3) + st.multi;
        for (let i = 0; i < n; i++) {
          const e = i === 0 ? t0 : run.randomNear(c.px, c.py, 210) ?? t0;
          k.toss(run, "human-coffee", e.x, e.y, c.dmg, "fire", 0.4 + i * 0.06, (b) => splash(b.tx!, b.ty!, b.damage), { spin: 11 });
        }
      } },
    crackerstring: { name: "Firecrackers", element: "fire", cooldown: 6, damage: 9, icon: 403, sound: "human-crackle",
      describe: (n: number) => `Light a string of firecrackers and drop it in the crowd. It hops and bangs for ${(1.6 + n * 0.2).toFixed(1)}s, every bang ${lv(n, 9, 3)} damage and a burn, and everyone nearby just has to come and look.`,
      evo: { name: "Grand Finale", text: "The last one is a rocket: it shoots off at the toughest enemy around and bursts into a shower of fire." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        k.toss(run, "human-crackers", t0.x, t0.y, c.dmg, "fire", 0.45, (b) => {
          const x = b.tx!, y = b.ty!, L = (1.6 + s.level * 0.2) * st.duration;
          let pop = 0, bangs = 0, done = false;
          k.junk(run, "human-crackers", x, y, 1, 0, b.damage, "fire", { inert: true, ghost: true, spin: 0, life: L + 0.5, tick: (d, dt) => {
            if (done) return;
            d.y = y - Math.abs(Math.sin(d.t * 22)) * 3;
            k.drag(run, x, y, 100 * st.area, 45, dt);
            pop -= dt;
            if (pop <= 0) {
              pop = 0.14;
              const bx = x + run.rng.range(-14, 14), by = y + run.rng.range(-9, 9);
              k.blast(run, bx, by, 17 * st.area, d.damage, "fire", { quiet: true }, 50);
              if (++bangs % 3 === 0) k.impact(run, bx, by - 3, 7, "fire");
              else if (run.particles.length < 820) {
                run.particles.push({ x: bx, y: by - 3, vx: 0, vy: 0, life: 0.08, max: 0.08, color: "#ffd25c", size: 9, kind: "flash" });
                for (let j = 0; j < 4; j++) run.particles.push({ x: bx, y: by - 3, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 60, life: 0.3, max: 0.3, color: j % 2 ? "#ffffff" : "#ff6a2a", size: 1, kind: "spark" });
              }
              if (Math.random() < 0.25) k.quip(run, bx, by - 18, Math.random() < 0.5 ? "BANG" : "POP", "#ffd25c", 1);
            }
            if (d.t < L) return;
            done = true; d.life = 0;
            run.burst(x, y - 2, "#e8302a", 10, 80, "shard");
            if (!c.evo) return;
            // Grand Finale: the rocket picks the biggest target and goes for it.
            const tgt = toughest(run, x, y, 240);
            const dx = tgt ? tgt.x - x : run.face, dy = tgt ? tgt.y - tgt.r - y : -0.5, dl = Math.hypot(dx, dy) || 1;
            k.quip(run, x, y - 24, "WHEEE", "#ffd25c", 1);
            k.junk(run, "human-rocket", x, y - 6, (dx / dl) * 120, (dy / dl) * 120 - 60, d.damage * 5, "fire", { r: 6, life: 1.6, boom: { r: 44 * st.area, el: "fire", fx: "fire" }, flare: "#ffd25c", tick: (rk, dt2) => {
              if (!tgt || tgt.dead) return;
              const ex = tgt.x - rk.x, ey = tgt.y - tgt.r - rk.y, el = Math.hypot(ex, ey) || 1, sp = Math.min(380, Math.hypot(rk.vx, rk.vy) + 400 * dt2);
              rk.vx += ((ex / el) * sp - rk.vx) * Math.min(1, dt2 * 6); rk.vy += ((ey / el) * sp - rk.vy) * Math.min(1, dt2 * 6);
            } });
          } });
          k.quip(run, x, y - 20, "*tsss*", "#ffd25c", 0.6);
        }, { spin: 8 });
      } },
    slushie: { name: "Slushie", element: "frost", cooldown: 4.5, damage: 18, icon: 404, sound: "human-slurp",
      describe: (n: number) => `When enemies get close, slurp a slushie way too fast. The brain freeze bursts out of your head as an icy ring for ${lv(n, 18, 5.5)} damage that chills everything, and the empty cup gets thrown at the nearest enemy.`,
      evo: { name: "Group Headache", text: "Everyone the ring hits gets the brain freeze too: they freeze solid and pass on a smaller ring of their own." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const near = run.nearest(c.px, c.py, 80 * st.area, undefined, false);
        if (!near) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = (70 + s.level * 6) * st.area;
        run.ring(run.px, run.py - 10, R, 260, c.dmg, "frost", "#9ae8ff", { knock: 130, width: 6, slow: 0.5, smash: true });
        k.impact(run, run.px, run.py - 28, 10, "ice");
        k.quip(run, run.px, run.py - 40, "BRAIN FREEZE!", "#9ae8ff", 0.8);
        run.shake = Math.min(1, run.shake + 0.12);
        // The empty cup.
        const t = k.toward(run, near);
        k.junk(run, "human-slushie", c.px, c.py, t.x * 260, t.y * 260, c.dmg * 0.6, "frost", { r: 6, life: 0.8, spin: 12, onHit: (e, b) => {
          run.dealDamage(e, b.damage, "frost", { slow: 0.5, slowT: 1.4, knock: 90, kx: t.x, ky: t.y });
          k.impact(run, e.x, e.y - e.r, 7, "ice");
          run.burst(e.x, e.y - e.r, "#e83a5a", 6, 70, "shard");
        } });
        if (!c.evo) return;
        // Group Headache: the ring's victims freeze and pass it on, one generation only.
        const caught: Enemy[] = [];
        run.eachEnemyNear(run.px, run.py, R + 20, (e) => { if (!e.def.boss && !e.def.structure && Math.hypot(e.x - run.px, e.y - run.py) < R + e.r) caught.push(e); });
        caught.sort((a, b) => Math.hypot(a.x - run.px, a.y - run.py) - Math.hypot(b.x - run.px, b.y - run.py) || a.id - b.id);
        caught.slice(0, 6).forEach((e, i) => run.later(0.25 + i * 0.06, () => {
          if (e.dead) return;
          run.dealDamage(e, 1, "frost", { freeze: 1, quiet: true });
          run.ring(e.x, e.y - 8, 42 * st.area, 220, c.dmg * 0.5, "frost", "#bfe8ff", { knock: 90, width: 4, slow: 0.4 });
          k.impact(run, e.x, e.y - e.r, 8, "ice");
          k.quip(run, e.x, e.y - e.r * 2 - 6, "OW", "#bfe8ff", 0.4);
        }));
      } },
    burnerphone: { name: "Burner Phone", element: "volt", cooldown: 5, damage: 24, icon: 405, sound: "human-ring", shieldPierce: 0.3,
      describe: (n: number) => `Toss a burner phone into the crowd. It rings for a second and everyone nearby crowds round to answer it, then the battery blows: ${lv(n, 24, 7.5)} damage and a stun.`,
      evo: { name: "Group Chat", text: "Three phones at once, and when they blow, lightning jumps between all of them and fries everything on the lines." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = (c.evo ? 3 : 1) + st.multi, spots: { x: number; y: number }[] = [];
        for (let i = 0; i < n; i++) {
          const e = i === 0 ? t0 : run.randomNear(c.px, c.py, 210) ?? t0;
          const tx = e.x + (i ? run.rng.range(-20, 20) : 0), ty = e.y + (i ? run.rng.range(-14, 14) : 0);
          k.toss(run, "human-phone", tx, ty, c.dmg, "volt", 0.45, (b) => {
            const x = b.tx!, y = b.ty!, me = spots.length;
            spots.push({ x, y });
            let done = false;
            k.junk(run, "human-phone", x, y - 4, 1, 0, b.damage, "volt", { inert: true, ghost: true, spin: 0, life: 1.6, tick: (ph, dt) => {
              if (done) return;
              ph.x = x + Math.sin(ph.t * 60) * 1;
              k.drag(run, x, y, 85 * st.area, 75, dt);
              if (me === 0 && Math.floor(ph.t / 0.55) !== Math.floor((ph.t - dt) / 0.55)) k.quip(run, x, y - 22, "RING RING", "#ffd25c", 1);
              if (ph.t < 1.1) return;
              done = true; ph.life = 0;
              const R = (34 + s.level * 2) * st.area;
              k.blast(run, x, y, R, ph.damage, "volt", { stun: 0.5 + s.level * 0.05, shieldPierce: 0.3 }, 140);
              k.impact(run, x, y - 4, R * 0.6, "volt", true);
              run.burst(x, y - 4, "#2a2a34", 6, 90, "shard");
              // Group Chat: lightning to every other phone that has landed (each pair once).
              for (let j = me + 1; j < spots.length; j++) {
                const o = spots[j], dx = o.x - x, dy = o.y - y, len = Math.hypot(dx, dy) || 1;
                run.beams.push({ pts: [{ x, y: y - 6 }, { x: o.x, y: o.y - 6 }], life: 0.3, max: 0.3, color: "#c39bff", width: 3, jag: 5 });
                k.lineHit(run, x, y - 6, dx / len, dy / len, len, 10, ph.damage * 0.8, "volt", { stun: 0.3, knock: 20 });
              }
            } });
          }, { spin: 10 });
        }
      } },
    staticsocks: { name: "Static Socks", element: "volt", cooldown: 1.6, damage: 12, icon: 406, sound: "human-zap",
      describe: (n: number) => `Shuffle along the pavement in your socks. Walking builds static, and once you're full it jumps from you through ${2 + Math.floor(n / 2)} enemies in a row for ${lv(n, 12, 4)} damage each. Standing still builds nothing.`,
      evo: { name: "Doorknob Moment", text: "Dashing dumps everything you've built up at once: a ring of lightning around you, bigger the fuller you were." },
      act: (k, c) => {
        const { run, s, st } = c;
        const q = s.data[0] ?? 0;
        if (run.moving) s.data[0] = Math.min(1, q + c.dt / (c.def.cooldown * st.haste));
        // Crackle at your feet as the charge builds (cosmetic).
        if (q > 0.3 && Math.random() < q * c.dt * 18 && run.particles.length < 820) run.particles.push({ x: run.px + (Math.random() - 0.5) * 10, y: run.py + 2, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, life: 0.2, max: 0.2, color: Math.random() < 0.5 ? "#ffffff" : "#c39bff", size: 1, kind: "spark" });
        if (c.evo) {
          if (run.dashT > 0 && !s.data[1] && q > 0.15) {
            s.data[1] = 1; s.data[0] = 0; s.cd = 0.3;
            const R = (50 + 90 * q) * st.area;
            run.ring(run.px, run.py - 8, R, 320, c.dmg * (1 + 2 * q), "volt", "#c39bff", { knock: 160, width: 6, stun: 0.4, smash: true });
            k.impact(run, run.px, run.py - 10, 10 + q * 14, "volt", q > 0.6);
            k.quip(run, run.px, run.py - 38, "ZAP!", "#c39bff", 1);
            return;
          }
          if (run.dashT <= 0) s.data[1] = 0;
        }
        if (q < 1 || s.cd > 0) return;
        const first = run.nearest(c.px, c.py, 150, undefined, false);
        if (!first) return; // keep the charge for later
        s.data[0] = 0; s.cd = 0.3;
        const pts = [{ x: run.px, y: run.py - 2 }], skip = new Set<number>();
        let e: Enemy | null = first;
        for (let i = 0; i < 2 + Math.floor(s.level / 2) + st.multi && e; i++) {
          skip.add(e.id);
          pts.push({ x: e.x, y: e.y - e.r });
          run.dealDamage(e, c.dmg, "volt", { stun: 0.15, knock: 30, kx: 0, ky: -1 });
          if (i === 0) k.impact(run, e.x, e.y - e.r, 8, "volt");
          else run.burst(e.x, e.y - e.r, "#c39bff", 5, 90, "spark");
          e = run.nearest(e.x, e.y, 100, skip, false);
        }
        run.beams.push({ pts, life: 0.18, max: 0.18, color: "#c39bff", width: 2, jag: 4 });
        k.quip(run, run.px, run.py - 34, "*bzzt*", "#c39bff", 0.5);
      } },
    gassushi: { name: "Gas Station Sushi", element: "toxic", cooldown: 5.5, damage: 8, icon: 407, sound: "human-blegh",
      describe: (n: number) => `Leave a tray of gas station sushi on the street. Nobody can resist: enemies nearby are drawn to it, and the first ${3 + Math.floor(n / 3)} to grab a piece are poisoned for ${lv(n, 8, 2.5)} a tick and doubled over for ${(1 + n * 0.1).toFixed(1)}s.`,
      evo: { name: "Bad Batch", text: "Whoever eats it becomes a walking stink bomb: a moment later they burst in a toxic cloud that poisons everyone around them." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 190);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        // Put it down just in front of the crowd, on the way to you.
        const tx = t0.x + (run.px - t0.x) * 0.25, ty = t0.y + (run.py - t0.y) * 0.25;
        k.toss(run, "human-sushi3", tx, ty, c.dmg, "toxic", 0.4, (b) => {
          const x = b.tx!, y = b.ty!, L = (3.5 + s.level * 0.2) * st.duration;
          let left = 3 + Math.floor(s.level / 3), bite = 0;
          k.junk(run, "human-sushi3", x, y, 1, 0, b.damage, "toxic", { inert: true, ghost: true, spin: 0, life: L, tick: (tr, dt) => {
            k.drag(run, x, y, 95 * st.area, 55, dt);
            bite -= dt;
            if (bite > 0) return;
            const e = run.nearest(x, y, 40, undefined, false);
            if (!e || e.def.flying || Math.hypot(e.x - x, e.y - y) > 10 + e.r) return;
            bite = 0.25;
            left--;
            tr.art = `human-sushi${Math.max(0, Math.min(3, left))}`;
            run.dealDamage(e, tr.damage, "toxic", { poison: tr.damage, stun: 1 + s.level * 0.1, knock: 30, kx: 0, ky: 1 });
            k.impact(run, e.x, e.y - e.r, 8, "toxic");
            k.quip(run, e.x, e.y - e.r * 2 - 6, run.rng.chance(0.5) ? "BLEGH" : "*gulp*", "#8cf05a", 0.5);
            run.zones.push({ kind: "cloud", x: e.x, y: e.y, r: 18 * st.area, dps: tr.damage * 0.5, el: "toxic", t: 0, life: 2 * st.duration, tick: 0, hostile: false, lv: s.level });
            if (c.evo) {
              const ate = e;
              run.later(1.2, () => {
                if (ate.dead) return;
                k.blast(run, ate.x, ate.y, 40 * st.area, c.dmg * 2.5, "toxic", { stun: 0.3 }, 140);
                k.impact(run, ate.x, ate.y - 6, 18, "toxic", true);
                run.zones.push({ kind: "cloud", x: ate.x, y: ate.y, r: 30 * st.area, dps: c.dmg * 0.8, el: "toxic", t: 0, life: 2.5 * st.duration, tick: 0, hostile: false, lv: s.level });
                k.quip(run, ate.x, ate.y - 30, "HUUURK", "#8cf05a", 1);
              });
            }
            if (left <= 0) { tr.life = Math.min(tr.life, 0.6); left = 0; bite = 99; }
          } });
          k.quip(run, x, y - 20, "50% OFF", "#ffd25c", 0.6);
        }, { spin: 6 });
      } },
  },
  art: {
    "human-bow": () => bow(), "human-cart": cart, "human-can": () => can(), "human-coffee": coffee, "human-crackers": crackers,
    "human-rocket": rocket, "human-slushie": () => slushie(), "human-phone": phone,
    "human-sushi3": () => sushi(3), "human-sushi2": () => sushi(2), "human-sushi1": () => sushi(1), "human-sushi0": () => sushi(0),
  },
  icons: {
    400: () => [sneaker(), 3, 6],
    401: () => [cart(0), 1, 4],
    402: () => [coffee(0), 7, 5],
    403: () => [crackers(1), 3, 7],
    404: () => [slushie(), 7, 4],
    405: () => [phone(1), 4, 5],
    406: () => [sock(), 5, 4],
    407: () => [sushi(3), 4, 8],
  },
  sounds: {
    "human-zip": (a, r) => { a.tone(400 * r, 1600, 0.08, 0.04, "sawtooth"); a.tone(1600 * r, 500, 0.07, 0.03, "sawtooth", 0.09); a.tone(110 * r, 70, 0.12, 0.06, "square", 0.2); a.hiss(0.06, 0.04, 1200, 0.2); },
    "human-rattle": (a, r) => { for (let i = 0; i < 6; i++) a.hiss(0.025, 0.04, (2500 + i * 300) * r, i * 0.04); a.tone(180 * r, 140, 0.22, 0.03, "square"); },
    "human-slosh": (a, r) => { a.hiss(0.2, 0.05, 1200 * r); a.tone(300 * r, 620, 0.08, 0.03, "sine", 0.02); a.tone(500 * r, 260, 0.1, 0.02, "sine", 0.1); },
    "human-crackle": (a, r) => { for (let i = 0; i < 7; i++) a.hiss(0.02, 0.07, 5000 * r, i * 0.05 + (i % 2) * 0.012); a.hiss(0.3, 0.02, 7000, 0.02); },
    "human-slurp": (a, r) => { a.tone(200 * r, 900, 0.25, 0.04, "sawtooth"); a.hiss(0.25, 0.03, 3000); a.tone(1800 * r, 1700, 0.12, 0.02, "sine", 0.27); },
    "human-ring": (a, r) => { [0, 0.09, 0.18, 0.27].forEach((d, i) => a.tone((i % 2 ? 1000 : 1300) * r, i % 2 ? 1000 : 1300, 0.07, 0.03, "square", d)); },
    "human-zap": (a, r) => { a.tone(1800 * r, 200, 0.12, 0.04, "sawtooth"); a.hiss(0.08, 0.05, 7000); a.hiss(0.03, 0.06, 9000, 0.1); },
    "human-blegh": (a, r) => { a.tone(160 * r, 90, 0.3, 0.06, "sawtooth"); a.hiss(0.2, 0.03, 600, 0.05); },
  },
} satisfies Pack;
