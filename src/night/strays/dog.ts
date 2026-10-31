import { lv, sprite, type Pack } from "./api";
import { Pix } from "../gfx/pixel";
import type { Run } from "../game/run";
import type { Enemy, Shot } from "../game/types";

// Good Boy, part 2 (owner 29.10.: 16 own skills per Stray): a very good dog and his pack. Puppies, the mailman, a
// squirrel on the power line, the dreaded robot vacuum, stolen sausages, digging, rolling in something awful and the
// eyes nobody can say no to.

// The toughest enemy in reach (most health, never a structure); ties go to the older one so it stays deterministic.
function toughest(run: Run, x: number, y: number, range: number): Enemy | null {
  let best = null as Enemy | null;
  run.eachEnemyNear(x, y, range, (e) => {
    if (e.spawn > 0 || e.def.structure || Math.hypot(e.x - x, e.y - y) > range) return;
    if (!best || e.hp > best.hp || (e.hp === best.hp && e.id < best.id)) best = e;
  });
  return best;
}

// ---------------------------------------------------------------- sprites
// A tan puppy trotting right: floppy ear, red collar, tail up, two leg frames (the tongue comes out on the second).
function paintPup(p: Pix, f: number) {
  p.line(1, 4, 0, 1 + f, "#d8a060");
  p.ball(5, 6, 4, 2.6, "#d8a060", "#f0c890", "#a8703a");
  if (f) { p.vline(2, 8, 2, "#a8703a"); p.vline(7, 8, 2, "#a8703a"); } else { p.vline(3, 8, 2, "#a8703a"); p.vline(6, 8, 2, "#a8703a"); }
  p.ball(10, 4, 3, 2.8, "#d8a060", "#f0c890", "#a8703a");
  p.ellipse(12.4, 5, 1.4, 1.1, "#f0dcb0"); p.set(13, 4, "#16121f");
  p.set(11, 3, "#16121f");
  p.vline(8, 2, 3, "#8a5a2a"); p.set(9, 1, "#8a5a2a");
  p.vline(7, 4, 3, "#e84a3a");
  if (f) p.set(12, 7, "#ff7a8a");
}
function pup(frame: number) {
  const f = frame & 1;
  return sprite(`dog:pup:${f}`, 14, 10, (p) => paintPup(p, f));
}
// Three puppies in a heap (Dogpile icon).
function pupPile() {
  return sprite("dog:pile", 22, 18, (p) => {
    const one = (f: number) => { const q = new Pix(14, 10); paintPup(q, f); return q; };
    p.draw(one(0), 0, 8, false); p.draw(one(1), 8, 8, true); p.draw(one(1), 4, 1, false);
  });
}
// A rolling furball of puppies: ears, eyes, paws and tails sticking out all over (the renderer spins it).
function furball(frame: number) {
  const f = frame & 1;
  return sprite(`dog:furball:${f}`, 24, 22, (p) => {
    p.line(3, 6, 0, 3 + f, "#d8a060"); p.line(20, 17, 23, 19 - f, "#d8a060");
    p.ball(12, 11, 9.5, 9, "#d8a060", "#f0c890", "#a8703a");
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; p.set(12 + Math.cos(a) * 10, 11 + Math.sin(a) * 9.4, i % 2 ? "#f0c890" : "#a8703a"); }
    const face = (x: number, y: number, ear: number) => {
      p.set(x - 1, y, "#16121f"); p.set(x + 1, y, "#16121f"); p.ellipse(x, y + 2, 1.2, 0.8, "#f0dcb0"); p.set(x, y + 2, "#16121f");
      p.vline(x + ear * 3, y - 1, 3, "#8a5a2a");
    };
    face(8, 6, -1); face(16, 8, 1); face(11, 14, -1);
    p.set(11, 17, f ? "#ff7a8a" : "#e84a3a");
    for (const [x, y] of [[2, 12], [19, 4], [8, 19], [17, 15]]) { p.rect(x, y, 2, 2, "#f0dcb0"); p.set(x, y, "#ffffff"); }
    p.hline(6, 9, 4, "#e84a3a"); p.hline(14, 11, 3, "#e84a3a");
  });
}
// The mailman, running for his life to the right: blue cap and shirt, sweat, mouth open, bag of letters bouncing.
function mailman(frame: number) {
  const f = frame & 1, sk = "#f0c090";
  return sprite(`dog:mailman:${f}`, 16, 22, (p) => {
    if (f) { p.line(8, 16, 12, 19, sk); p.line(6, 16, 3, 19, sk); p.rect(12, 19, 3, 1, "#16121f"); p.rect(1, 19, 3, 1, "#16121f"); p.set(11, 19, "#ffffff"); p.set(4, 19, "#ffffff"); }
    else { p.line(8, 16, 9, 20, sk); p.line(6, 16, 6, 20, sk); p.rect(9, 21, 3, 1, "#16121f"); p.rect(5, 21, 3, 1, "#16121f"); p.set(9, 20, "#ffffff"); p.set(6, 20, "#ffffff"); }
    p.rect(4, 13, 7, 3, "#2a3a6a");
    p.rect(4, 7, 7, 6, "#8ab8e8"); p.hline(4, 7, 7, "#bfe0ff"); p.set(9, 9, "#ffd25c");
    p.line(10, 8, 13, 5 + f * 2, "#8ab8e8"); p.set(14, 4 + f * 2, sk);
    p.line(4, 8, 2, 11 - f * 2, "#8ab8e8"); p.set(1, 12 - f * 2, sk);
    p.line(5, 7, 10, 12, "#6a4a2a");
    p.rect(1, 10, 5, 4, "#a86a3a"); p.hline(1, 10, 5, "#c88a5a"); p.rect(2, 9, 3, 1, "#f6f6fa"); p.set(3, 8 + f, "#f6f6fa");
    p.rect(5, 3, 6, 4, sk); p.set(9, 4, "#16121f"); p.set(10, 6, "#8a2a2a"); p.set(6, 4, "#d8a070");
    p.rect(5, 1, 6, 2, "#2a4a8a"); p.hline(5, 1, 5, "#4a6aaa"); p.hline(10, 3, 3, "#1a2a5a");
    p.set(4, 3 + f, "#7ad8ff");
  });
}
// A red squirrel at full sprint to the right, huge bushy tail, a spark of the power line still on it (2 frames).
function squirrel(frame: number) {
  const f = frame & 1;
  return sprite(`dog:squirrel:${f}`, 16, 13, (p) => {
    p.ellipse(4, 5, 3.5, 4.5, "#c8844a"); p.ellipse(3, 3, 2, 2.5, "#e8a86a"); p.set(2, 0, "#f0c890"); p.set(5, 9, "#a8683a");
    p.ball(9, 8, 3.5, 3, "#a8683a", "#c8884a", "#7a4a2a"); p.ellipse(10, 9, 1.5, 1.5, "#f0dcb0");
    p.ball(12.5, 5, 2.5, 2.3, "#a8683a", "#c8884a", "#7a4a2a");
    p.set(12, 2, "#a8683a"); p.set(11, 2, "#7a4a2a"); p.set(13, 4, "#16121f"); p.set(15, 5, "#3a2a2a"); p.set(14, 7, "#ffffff");
    if (f) { p.line(7, 10, 5, 12, "#7a4a2a"); p.line(11, 10, 13, 12, "#7a4a2a"); } else { p.line(8, 11, 8, 12, "#7a4a2a"); p.line(10, 11, 10, 12, "#7a4a2a"); }
    p.set(f ? 1 : 0, f ? 2 : 4, "#c39bff"); p.set(f ? 0 : 1, f ? 1 : 6, "#ffffff");
  });
}
// A robot vacuum: dark disc, light rim, a blinking status light, side brush whirring at the front (2 frames).
function vacuum(frame: number) {
  const f = frame & 1;
  return sprite(`dog:vacuum:${f}`, 20, 11, (p) => {
    p.ellipse(10, 6, 9.5, 4.5, "#3a3e4c"); p.ellipse(10, 5, 8.5, 3.5, "#8a90a4"); p.ellipse(10, 5, 6, 2.2, "#6a7086"); p.hline(5, 2, 9, "#c8ccd8");
    p.hline(3, 8, 14, "#16121f"); p.set(10, 9, "#5a6070");
    p.disc(10, 5, 1.2, f ? "#5ad8ff" : "#2a8ab0"); p.set(10, 5, f ? "#ffffff" : "#5ad8ff");
    p.hline(14, 4, 2, "#8a90a4");
    if (f) { p.line(16, 9, 19, 10, "#c8ccd8"); p.line(18, 8, 17, 10, "#c8ccd8"); } else { p.line(16, 10, 19, 9, "#c8ccd8"); p.line(17, 8, 18, 10, "#c8ccd8"); }
  });
}
// One grilled sausage with grill marks and tied ends.
function sausage() {
  return sprite("dog:sausage", 11, 6, (p) => {
    p.ellipse(5.5, 3, 5, 2, "#b8502a"); p.hline(2, 2, 7, "#e88a5a");
    for (const x of [3, 6]) { p.set(x, 2, "#5a2a1a"); p.set(x + 1, 3, "#5a2a1a"); }
    p.set(0, 3, "#8a3a1a"); p.set(10, 3, "#8a3a1a"); p.set(8, 4, "#8a3a1a");
  });
}
// A string of three sausages (Sausage Links icon).
function links() {
  return sprite("dog:links", 22, 16, (p) => {
    const one = new Pix(11, 6);
    one.ellipse(5.5, 3, 5, 2, "#b8502a"); one.hline(2, 2, 7, "#e88a5a"); one.set(3, 2, "#5a2a1a"); one.set(4, 3, "#5a2a1a"); one.set(6, 2, "#5a2a1a"); one.set(7, 3, "#5a2a1a");
    p.line(0, 2, 4, 6, "#e8c08a"); p.line(10, 8, 12, 10, "#e8c08a");
    p.draw(one, 1, 4, false); p.draw(one, 9, 9, false); p.draw(one, 2, 10, true);
    p.set(16, 4, "#ffd25c"); p.set(18, 2, "#ff8a2a"); p.set(20, 5, "#ffd25c");
  });
}
// A frozen clod of dirt.
function clod() {
  return sprite("dog:clod", 6, 6, (p) => { p.ball(3, 3, 2.5, 2.2, "#6a4a3a", "#9a7a5a", "#3a2a1a"); p.set(2, 1, "#bfe8ff"); p.set(3, 1, "#ffffff"); });
}
// An old bone, frozen solid.
function iceBone() {
  return sprite("dog:icebone", 15, 8, (p) => {
    p.rect(3, 3, 9, 2, "#d8f0ff"); for (const x of [2, 12.5]) { p.disc(x, 2.5, 1.6, "#d8f0ff"); p.disc(x, 5, 1.6, "#d8f0ff"); }
    p.hline(3, 3, 9, "#ffffff"); p.hline(3, 4, 9, "#9ac8e8"); p.set(6, 3, "#7ad8ff"); p.set(1, 2, "#ffffff");
  });
}
// A freshly dug mound with snow on top, a frozen bone sticking out and clods flying (Dig! icon).
function digMound() {
  return sprite("dog:dig", 20, 16, (p) => {
    p.line(12, 3, 15, 8, "#d8f0ff", 2); p.disc(12, 3, 1.4, "#d8f0ff"); p.set(11, 2, "#ffffff");
    p.ellipse(10, 12, 9, 3.5, "#6a4a3a"); p.ellipse(10, 11, 7, 2.5, "#8a6a4a"); p.ellipse(9, 9.5, 4, 1.4, "#e8faff");
    p.disc(3, 4, 1.2, "#6a4a3a"); p.disc(6, 1, 1, "#8a6a4a"); p.set(1, 7, "#bfe8ff"); p.set(18, 4, "#8a6a4a");
  });
}
// A fly, wings blurring (2 frames).
function fly(frame: number) {
  const f = frame & 1;
  return sprite(`dog:fly:${f}`, 5, 4, (p) => { p.ellipse(2, 2.5, 1.5, 1, "#2a2a34"); if (f) { p.set(1, 0, "#c8e8ff"); p.set(3, 0, "#c8e8ff"); } else { p.set(0, 1, "#c8e8ff"); p.set(4, 1, "#c8e8ff"); } });
}
// A very old fish, X for an eye, green stink rising (Roll in It icon).
function stinkFish() {
  return sprite("dog:fish", 20, 13, (p) => {
    p.ellipse(10, 9, 7, 3, "#8a9a7a"); p.hline(5, 8, 10, "#aabb9a"); p.hline(5, 11, 10, "#6a7a5a");
    p.poly([[3, 9], [0, 6], [0, 12]], "#7a8a6a");
    for (const x of [8, 10]) p.vline(x, 8, 3, "#5a6a4a");
    p.set(13, 7, "#16121f"); p.set(15, 9, "#16121f"); p.set(15, 7, "#16121f"); p.set(13, 9, "#16121f"); p.set(14, 8, "#16121f");
    p.set(17, 10, "#3a2a2a");
    for (const x of [6, 12]) { p.set(x, 4, "#8cf05a"); p.set(x + 1, 3, "#8cf05a"); p.set(x, 2, "#8cf05a"); p.set(x + 1, 1, "#8cf05a"); }
    p.set(9, 3, "#2a2a34"); p.set(10, 2, "#2a2a34");
  });
}
// A little pink heart.
function heart() {
  return sprite("dog:heart", 8, 7, (p) => { p.disc(2, 2, 1.7, "#ff5a8a"); p.disc(5.5, 2, 1.7, "#ff5a8a"); p.poly([[0, 2.5], [7.5, 2.5], [3.75, 7]], "#ff5a8a"); p.set(1, 1, "#ffc0d0"); });
}
// The face nobody can say no to: huge shiny eyes, eyebrows up, a tear (Puppy Eyes icon).
function puppyFace() {
  return sprite("dog:eyes", 20, 18, (p) => {
    p.ellipse(3, 9, 2.5, 5, "#8a5a2a"); p.ellipse(17, 9, 2.5, 5, "#8a5a2a");
    p.ball(10, 9, 7, 7, "#d8a060", "#f0c890", "#a8703a");
    p.ellipse(10, 13, 3.5, 2.5, "#f0dcb0"); p.ellipse(10, 11.5, 1.5, 1, "#16121f"); p.set(10, 14, "#8a4a2a");
    for (const x of [7, 13]) { p.ellipse(x, 8, 2, 2.5, "#16121f"); p.rect(x - 1, 7, 2, 1, "#ffffff"); p.set(x + 1, 9, "#ffffff"); p.set(x, 10, "#3a6ad0"); }
    p.line(5, 4, 8, 5, "#8a5a2a"); p.line(15, 4, 12, 5, "#8a5a2a");
    p.set(5, 11, "#7ad8ff"); p.set(5, 12, "#7ad8ff");
  });
}

// ---------------------------------------------------------------- the pack
export const dog = {
  cls: "dog",
  skills: {
    dogpile: { name: "Dogpile", element: null, cooldown: 7, damage: 22, icon: 410, sound: "dog-yip", shieldPierce: 0.5,
      describe: (n: number) => `${3 + Math.floor(n / 2)} puppies jump on the toughest enemy nearby, one after the other: ${lv(n, 22, 7)} damage each and it can't get up. Then the pile bursts and the pups chase whoever's closest for ${(3 + n * 0.3).toFixed(1)}s.`,
      evo: { name: "Puppy Avalanche", text: "The pile doesn't stop: it rolls on as one big furball, flattening everything in its path and picking up speed." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = toughest(run, run.px, run.py, 190);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 3 + Math.floor(s.level / 2) + st.multi, pile: Shot[] = [];
        let lx = t0.x, ly = t0.y, stack = 0;
        // The pups scatter and chase whatever is closest.
        const scatter = (x: number, y: number) => {
          for (let i = 0; i < Math.min(n, 4); i++) {
            const life = (3 + s.level * 0.3) * st.duration;
            run.allies.push({ id: run.nextId++, kind: "chihuahua", x: x + run.rng.range(-12, 12), y: y + run.rng.range(-8, 8), r: 5, life, max: life, cd: 0.3, dmg: c.dmg * 0.4, boom: false, target: null, retarget: 0, face: i % 2 ? 1 : -1, t: 0, art: "dog-pup", el: null, src: "dogpile" });
          }
        };
        const burst = () => {
          for (const q of pile) q.life = 0;
          const x = t0.dead ? lx : t0.x, y = t0.dead ? ly : t0.y;
          k.blast(run, x, y, 40 * st.area, c.dmg * 1.2, null, { stun: 0.4, shieldPierce: 0.5 }, 200);
          k.impact(run, x, y - 6, 16, "blunt", true);
          k.quip(run, x, y - 36, c.evo ? "ROLL OUT!" : "*scatter*", "#ffe08a", 1);
          if (!c.evo) { scatter(x, y); return; }
          // Puppy Avalanche: one big furball heading for the next crowd.
          const tgt = k.crowd(run, x, y, 220);
          let dx = tgt && tgt !== t0 ? tgt.x - x : run.face, dy = tgt && tgt !== t0 ? tgt.y - y : 0;
          const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          const L = 2.2 * st.duration;
          let done = false;
          k.junk(run, "dog-furball", x, y - 8, dx * 110, dy * 110, c.dmg * 1.5, null, { r: 12, pierce: 999, ghost: true, spin: dx >= 0 ? 7 : -7, life: L + 1,
            tick: (b, dt) => {
              if (done) return;
              const sp = Math.hypot(b.vx, b.vy) || 1, ns = Math.min(300, sp + 140 * dt);
              b.vx *= ns / sp; b.vy *= ns / sp;
              if (run.col.blocked(b.x + b.vx * dt * 3, b.y + 8)) { b.vx = -b.vx; b.hit.clear(); }
              if (run.col.blocked(b.x, b.y + 8 + b.vy * dt * 3)) { b.vy = -b.vy; b.hit.clear(); }
              b.scale = Math.min(1.5, 1 + b.t * 0.25); b.r = 12 * b.scale;
              if (Math.random() < dt * 25 && run.particles.length < 820) run.particles.push({ x: b.x + (Math.random() - 0.5) * 16, y: b.y + 10 * b.scale, vx: -b.vx * 0.2, vy: -20, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? "#c8a070" : "#f0c890", size: 2, kind: "shard", grav: 200 });
              if (Math.random() < dt * 1.5) k.quip(run, b.x, b.y - 30, "YIP YIP", "#ffe08a", 1);
              if (b.t < L) return;
              done = true; b.life = 0;
              k.impact(run, b.x, b.y, 14, "blunt", true);
              scatter(b.x, b.y);
            },
            onHit: (e, b) => {
              const sp = Math.hypot(b.vx, b.vy) || 1;
              run.dealDamage(e, b.damage, null, { knock: 260, kx: b.vx / sp, ky: b.vy / sp - 0.4, stun: 0.5, shieldPierce: 0.5 });
              k.impact(run, e.x, e.y - e.r, 8, "blunt");
            } });
        };
        for (let i = 0; i < n; i++) run.later(i * 0.16, () => {
          if (!t0.dead) { lx = t0.x; ly = t0.y; }
          const tx = lx, ty = ly;
          k.dropOn(run, "dog-pup", tx, ty - 8, c.dmg, null, 0.32, () => {
            const idx = stack++;
            if (!t0.dead) { run.dealDamage(t0, c.dmg, null, { stun: 0.6, shieldPierce: 0.5, knock: 10, kx: 0, ky: 1 }); lx = t0.x; ly = t0.y; }
            k.impact(run, tx, ty - 8, 7, "blunt");
            k.quip(run, tx, ty - 30 - idx * 5, "YIP!", "#ffe08a", 0.6);
            const side = idx % 2 ? 3 : -3;
            pile.push(k.junk(run, "dog-pup", tx + side, ty - 10 - idx * 5, idx % 2 ? -0.01 : 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life: 6, tick: (q) => {
              if (t0.dead) return;
              q.x = t0.x + side; q.y = t0.y - t0.r * 1.4 - idx * 5;
            } }));
            if (i === n - 1) run.later(0.3, burst);
          }, { spin: 0 });
        });
        k.quip(run, run.px, run.py - 36, "GET HIM!", "#ffe08a", 0.6);
      } },
    mailmanchase: { name: "Mailman", element: null, cooldown: 8, damage: 14, icon: 411, sound: "dog-mail", shieldPierce: 0.3,
      describe: (n: number) => `The mailman shows up. Big mistake: he bolts straight through the crowd with ${2 + Math.floor(n / 2)} of your pups on his heels, and they bite everything they pass for ${lv(n, 14, 4.5)} damage.`,
      evo: { name: "Every Day at Nine", text: "He never learns: he runs laps around you for the whole shift, the pack right behind him, mail flying everywhere." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), pups = 2 + Math.floor(s.level / 2) + st.multi;
        const L = (c.evo ? 4 + s.level * 0.3 : 2.4) * st.duration, R = (64 + s.level * 3) * st.area;
        const trail: { x: number; y: number }[] = [];
        const x0 = run.px - t.x * 18, y0 = run.py - t.y * 12;
        let ang = Math.atan2(t.y, t.x);
        k.junk(run, "dog-mailman", x0, y0, t.x * 165, t.y * 165, 0, null, { inert: true, ghost: true, spin: 0, life: L, tick: (m, dt) => {
          if (c.evo) {
            ang += dt * 2.4;
            const tx = run.px + Math.cos(ang) * R, ty = run.py + Math.sin(ang) * R * 0.75;
            m.vx = Math.max(-260, Math.min(260, (tx - m.x) * 6)); m.vy = Math.max(-260, Math.min(260, (ty - m.y) * 6));
          }
          trail.unshift({ x: m.x, y: m.y });
          if (trail.length > 80) trail.length = 80;
          // Letters fly out of the bag.
          if (Math.random() < dt * 9 && run.particles.length < 820) run.particles.push({ x: m.x - Math.sign(m.vx) * 5, y: m.y - 2, vx: -m.vx * 0.3 + (Math.random() - 0.5) * 50, vy: -50 - Math.random() * 40, life: 0.7, max: 0.7, color: Math.random() < 0.8 ? "#f6f6fa" : "#ffd25c", size: 2, kind: "shard", grav: 220 });
          if (Math.random() < dt * 1.3) k.quip(run, m.x, m.y - 30, Math.random() < 0.5 ? "AAAH!" : "NOT AGAIN", "#8ab8e8", 1);
        } });
        for (let j = 0; j < pups; j++) {
          const lag = 5 + j * 4;
          k.junk(run, "dog-pup", x0 - t.x * 10 * (j + 1), y0 - t.y * 10 * (j + 1), t.x >= 0 ? 0.01 : -0.01, 0, c.dmg, null, { inert: true, ghost: true, spin: 0, life: L, tick: (pp) => {
            if (!trail.length) return;
            const at = trail[Math.min(trail.length - 1, lag)], prev = trail[Math.min(trail.length - 1, lag + 3)];
            pp.vx = at.x >= prev.x ? 0.01 : -0.01;
            pp.x = at.x; pp.y = at.y + (j % 2 ? 5 : -3) + 4;
            const m = k.memo(s);
            run.eachEnemyNear(pp.x, pp.y, 30, (e) => {
              if (Math.hypot(e.x - pp.x, e.y - pp.y) > 9 + e.r) return;
              if (run.time - (m.get(e.id) ?? -9) < 0.4) return;
              m.set(e.id, run.time);
              const dx = e.x - pp.x, dy = e.y - pp.y, d = Math.hypot(dx, dy) || 1;
              run.dealDamage(e, pp.damage, null, { knock: 90, kx: dx / d, ky: dy / d, shieldPierce: 0.3 });
              if (run.particles.length < 840) run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#ffffff", size: e.r + 4, kind: "cut", angle: Math.random() * 6.28 });
              run.burst(e.x, e.y - e.r, "#ffe08a", 3, 70, "spark");
            });
          } });
        }
        k.quip(run, run.px, run.py - 36, "MAILMAN!!", "#ffe08a", 0.8);
      } },
    powersquirrel: { name: "Squirrel!", element: "volt", cooldown: 4, damage: 16, icon: 412, sound: "dog-chitter", shieldPierce: 0.3,
      describe: (n: number) => `A squirrel! It bolts along the power line, hopping across ${3 + n} enemies: each one it lands on takes ${lv(n, 16, 5)} damage and a jolt, and anything under its path gets zapped too. You are not allowed to chase it.`,
      evo: { name: "Party Line", text: "The line it ran along stays live for a few seconds, zapping anything that crosses it, then every stop goes off with a bang." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const first = run.nearest(c.px, c.py, 180, undefined, false);
        if (!first) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const path = [{ x: c.px, y: c.py }], skip = new Set<number>();
        // Party Line: the path stays live, then every stop bangs.
        const fence = () => {
          const L = 2.5 * st.duration;
          let zap = 0, vis = 0, done = false;
          k.junk(run, "", path[0].x, path[0].y, 0, 0, c.dmg * 0.5, "volt", { inert: true, ghost: true, life: L + 1, tick: (f, dt) => {
            if (done) return;
            zap -= dt; vis -= dt;
            for (let i = 1; i + 1 < path.length; i++) {
              const a = path[i], b = path[i + 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
              if (vis <= 0) run.beams.push({ pts: [a, b], life: 0.1, max: 0.1, color: "#c39bff", width: 1, jag: 2 });
              if (zap <= 0) k.lineHit(run, a.x, a.y, dx / len, dy / len, len, 7, f.damage, "volt", { stun: 0.15, knock: 0 });
            }
            if (vis <= 0) vis = 0.1;
            if (zap <= 0) zap = 0.3;
            if (f.t < L) return;
            done = true; f.life = 0;
            for (let i = 1; i < path.length; i++) {
              k.blast(run, path[i].x, path[i].y + 8, 24 * st.area, c.dmg, "volt", { stun: 0.3 }, 100);
              if (i % 2 === 1) k.impact(run, path[i].x, path[i].y, 10, "volt", i === 1);
            }
          } });
        };
        let cur: Enemy | null = first, left = 3 + s.level + st.multi, hop = 0, done = false;
        let from = path[0], to = { x: first.x, y: first.y - first.r };
        k.junk(run, "dog-squirrel", from.x, from.y, 0.01, 0, c.dmg, "volt", { inert: true, ghost: true, spin: 0, life: 9, tick: (q, dt) => {
          if (done) return;
          hop = Math.min(1, hop + dt / 0.14);
          q.x = from.x + (to.x - from.x) * hop; q.y = from.y + (to.y - from.y) * hop - Math.sin(hop * Math.PI) * 10;
          q.vx = to.x >= from.x ? 0.01 : -0.01;
          if (Math.random() < dt * 30 && run.particles.length < 840) run.particles.push({ x: q.x - q.vx * 400, y: q.y, vx: 0, vy: 0, life: 0.15, max: 0.15, color: Math.random() < 0.5 ? "#ffffff" : "#c39bff", size: 1, kind: "spark" });
          if (hop < 1) return;
          // Landed on this one: jolt it, and fry anything under the line it ran along.
          const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
          run.beams.push({ pts: [from, to], life: 0.25, max: 0.25, color: "#c39bff", width: 2, jag: 3 });
          if (len > 20) k.lineHit(run, from.x + ux * 8, from.y + uy * 8, ux, uy, len - 16, 6, q.damage * 0.5, "volt", { stun: 0.1, knock: 10, quiet: true });
          if (cur && !cur.dead) {
            run.dealDamage(cur, q.damage, "volt", { stun: 0.25, knock: 30, kx: ux, ky: uy, shieldPierce: 0.3 });
            k.impact(run, cur.x, cur.y - cur.r, 8, "volt");
            skip.add(cur.id);
          }
          path.push(to);
          left--;
          cur = left > 0 ? run.nearest(to.x, to.y, 120, skip, false) : null;
          if (!cur) {
            done = true; q.life = 0;
            run.burst(to.x, to.y, "#a8683a", 6, 70, "shard");
            if (c.evo) fence();
            return;
          }
          from = to; to = { x: cur.x, y: cur.y - cur.r }; hop = 0;
        } });
        k.quip(run, run.px, run.py - 36, "SQUIRREL!", "#ffe08a", 0.9);
      } },
    robovac: { name: "Robot Vacuum", element: "volt", cooldown: 9, damage: 7, icon: 413, sound: "dog-vroom",
      describe: (n: number) => `Switch on the robot vacuum, every dog's sworn enemy. It bumbles around for ${(4 + n * 0.3).toFixed(1)}s, sucking enemies in and zapping whatever it catches for ${lv(n, 7, 2.2)} per tick, while you bark at it the whole time.`,
      evo: { name: "Full Bag", text: "It hunts down the biggest crowd, and when its bag is full it bursts: a big electric blast that hits harder for every enemy it zapped." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const L = (4 + s.level * 0.3) * st.duration, R = (48 + s.level * 2) * st.area, sp = c.evo ? 84 : 60;
        let dir = Math.atan2(t0.y - run.py, t0.x - run.px), zap = 0, turn = 1, bark = 0.4, caught = 0, done = false;
        k.junk(run, "dog-vacuum", run.px + Math.cos(dir) * 12, run.py + 4, 0, 0, c.dmg, "volt", { inert: true, ghost: true, spin: 0, life: L + 1, tick: (v, dt) => {
          if (done) return;
          turn -= dt;
          if (turn <= 0) {
            turn = c.evo ? 0.6 : 1.1;
            if (c.evo) { const t = k.crowd(run, v.x, v.y, 220); if (t) dir = Math.atan2(t.y - v.y, t.x - v.x); }
            else dir += run.rng.range(-0.9, 0.9);
          }
          let vx = Math.cos(dir) * sp, vy = Math.sin(dir) * sp * 0.75;
          if (run.col.blocked(v.x + vx * dt * 4, v.y + 6)) { dir = Math.PI - dir; vx = -vx; }
          if (run.col.blocked(v.x, v.y + 6 + vy * dt * 4)) { dir = -dir; vy = -vy; }
          v.vx = vx; v.vy = vy;
          k.drag(run, v.x, v.y, R, 55, dt);
          // Grit and fluff getting sucked in (cosmetic).
          if (Math.random() < dt * 25 && run.particles.length < 820) { const a = Math.random() * Math.PI * 2, d = R * (0.6 + Math.random() * 0.4); run.particles.push({ x: v.x + Math.cos(a) * d, y: v.y + Math.sin(a) * d * 0.7, vx: -Math.cos(a) * d * 2.2, vy: -Math.sin(a) * d * 1.5, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? "#c8ccd8" : "#8a8070", size: 1, kind: "spark" }); }
          zap -= dt;
          if (zap <= 0) {
            zap = 0.3;
            run.eachEnemyNear(v.x, v.y, 18 * st.area + 20, (e) => {
              if (Math.hypot(e.x - v.x, e.y - v.y) > 16 * st.area + e.r) return;
              caught++;
              run.dealDamage(e, v.damage, "volt", { slow: 0.5, slowT: 0.5, stun: 0.1 });
              run.beams.push({ pts: [{ x: v.x, y: v.y - 4 }, { x: e.x, y: e.y - e.r }], life: 0.12, max: 0.12, color: "#c39bff", width: 1, jag: 3 });
            });
          }
          bark -= dt;
          if (bark <= 0) { bark = 1.1; k.quip(run, run.px, run.py - 36, ["WOOF!", "WOOF WOOF!", "GRRRR"][Math.floor(Math.random() * 3)], "#ffe08a", 0.7); }
          if (v.t < L) return;
          done = true; v.life = 0;
          if (!c.evo) { k.impact(run, v.x, v.y - 4, 10, "volt"); k.quip(run, v.x, v.y - 24, "*beep boop*", "#5ad8ff", 0.8); return; }
          // Full Bag: everything it swallowed comes back out at once.
          const big = Math.min(30, caught);
          k.blast(run, v.x, v.y, (50 + big) * st.area, c.dmg * (3 + big * 0.25), "volt", { stun: 0.6 }, 220);
          run.ring(v.x, v.y - 4, (70 + big * 2) * st.area, 300, c.dmg * 2, "volt", "#c39bff", { knock: 160, width: 6 });
          k.impact(run, v.x, v.y - 4, 24, "volt", true);
          run.burst(v.x, v.y - 4, "#8a8070", 16, 140, "shard");
          k.quip(run, v.x, v.y - 30, "BAG FULL", "#5ad8ff", 1);
        } });
        k.quip(run, run.px, run.py - 36, "!!!", "#ffe08a", 0.8);
      } },
    sausagelinks: { name: "Sausage Links", element: "fire", cooldown: 4, damage: 12, icon: 414, sound: "dog-sizzle",
      describe: (n: number) => `Grab a string of ${4 + Math.floor(n / 2)} grilled sausages off the barbecue and swing it round your head for ${(1.4 + n * 0.1).toFixed(1)}s: ${lv(n, 12, 3.6)} damage and a burn to everything it slaps.`,
      evo: { name: "Grill Master", text: "At the end you let go: the sausages fly off in every direction, burning through enemies and leaving little grease fires where they land." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 90 * st.area, undefined, false)) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = 4 + Math.floor(s.level / 2), L = (1.4 + s.level * 0.1) * st.duration, R = (n: number) => (14 + n * 8) * st.area;
        let ang = run.face > 0 ? 0 : Math.PI, done = false;
        const chain: Shot[] = [];
        for (let j = 0; j < n; j++) chain.push(k.junk(run, "dog-sausage", run.px, run.py, 0, 0, c.dmg, "fire", { inert: true, ghost: true, life: L + 1, spin: 6 + j }));
        k.junk(run, "", run.px, run.py, 0, 0, c.dmg, "fire", { inert: true, ghost: true, life: L + 1, tick: (h, dt) => {
          if (done) return;
          ang += dt * 9;
          const pts = [{ x: run.px + run.face * 3, y: run.py - 20 }], m = k.memo(s);
          chain.forEach((l, j) => {
            const a = ang - j * 0.12;
            l.x = run.px + Math.cos(a) * R(j); l.y = run.py - 14 + Math.sin(a) * R(j) * 0.75;
            pts.push({ x: l.x, y: l.y });
            run.eachEnemyNear(l.x, l.y, 30, (e) => {
              if (Math.hypot(e.x - l.x, e.y - e.r - l.y) > 7 + e.r) return;
              if (run.time - (m.get(e.id) ?? -9) < 0.35) return;
              m.set(e.id, run.time);
              const dx = e.x - run.px, dy = e.y - run.py, d = Math.hypot(dx, dy) || 1;
              run.dealDamage(e, h.damage, "fire", { burn: h.damage * 0.3, knock: 120, kx: dx / d, ky: dy / d });
              k.impact(run, e.x, e.y - e.r, 6, "fire");
            });
          });
          // The twine between the links: a few crisp pixels, no glowing beam.
          if (run.particles.length < 860) for (let j = 1; j < pts.length; j++) for (const f of [0.33, 0.66]) run.particles.push({ x: pts[j - 1].x + (pts[j].x - pts[j - 1].x) * f, y: pts[j - 1].y + (pts[j].y - pts[j - 1].y) * f, vx: 0, vy: 0, life: 0.03, max: 0.03, color: "#e8c08a", size: 1, kind: "spark" });
          if (Math.random() < dt * 20 && run.particles.length < 820) { const l = chain[Math.floor(Math.random() * n)]; run.particles.push({ x: l.x, y: l.y, vx: (Math.random() - 0.5) * 20, vy: -40, life: 0.35, max: 0.35, color: Math.random() < 0.5 ? "#ffd25c" : "#ff8a2a", size: 1, kind: "ember" }); }
          if (h.t < L) return;
          done = true; h.life = 0;
          for (const l of chain) l.life = 0;
          if (!c.evo) return;
          // Grill Master: let go, and everything flies off along the swing.
          chain.forEach((l, j) => {
            const a = ang - j * 0.12 + Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a) * 0.8;
            let landed = false;
            k.junk(run, "dog-sausage", l.x, l.y, ux * (200 + j * 15), uy * (200 + j * 15), h.damage, "fire", { r: 5, pierce: 99, ghost: true, spin: 14, life: 1, tick: (f) => {
              if (landed || f.t < 0.6) return;
              landed = true; f.life = 0;
              run.zones.push({ kind: "fire", x: f.x, y: f.y + 12, r: 15 * st.area, dps: f.damage * 0.4, el: "fire", t: 0, life: 2.2 * st.duration, tick: 0, hostile: false, lv: s.level });
              run.burst(f.x, f.y + 10, "#ff8a2a", 5, 60, "ember");
            }, onHit: (e, f) => { run.dealDamage(e, f.damage, "fire", { burn: f.damage * 0.4, knock: 100, kx: ux, ky: uy }); k.impact(run, e.x, e.y - e.r, 6, "fire"); } });
          });
          k.quip(run, run.px, run.py - 36, "CATCH!", "#ffb060", 1);
        } });
        k.quip(run, run.px, run.py - 36, "*sizzle*", "#ffb060", 0.5);
      } },
    digdig: { name: "Dig!", element: "frost", cooldown: 2.5, damage: 8, icon: 415, sound: "dog-dig",
      describe: (n: number) => `Dig like your life depends on it. ${5 + n} frozen clods of dirt fly out behind you at the nearest enemy for ${lv(n, 8, 2.5)} damage each and a chill. Every third dig turns up an old frozen bone that bursts where it lands.`,
      evo: { name: "Tunnel Dog", text: "Dig down instead: you tunnel under the street to the biggest crowd and burst out of the ground in an icy eruption." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const clodHit = (e: Enemy, b: Shot) => {
          run.dealDamage(e, b.damage, "frost", { slow: 0.4, slowT: 1, knock: 50, kx: Math.sign(b.vx), ky: Math.sign(b.vy) * 0.5 });
          run.burst(e.x, e.y - e.r, "#8a6a4a", 4, 60, "shard");
        };
        if (c.evo) {
          const t0 = k.crowd(run, c.px, c.py, 190);
          if (!t0) { s.cd = 0.3; return; }
          s.cd = c.def.cooldown * st.haste;
          const t = k.toward(run, t0);
          k.impact(run, run.px, run.py, 10, "blunt");
          run.burst(run.px, run.py, "#6a4a3a", 10, 90, "shard");
          k.lunge(run, t.x, t.y, 0.3);
          k.quip(run, run.px, run.py - 30, "*dig dig dig*", "#c8a070", 0.8);
          // A ridge of dirt follows you underground.
          for (let i = 1; i <= 4; i++) run.later(i * 0.07, () => run.burst(run.px, run.py + 2, i % 2 ? "#6a4a3a" : "#e8faff", 4, 50, "shard"));
          run.later(0.32, () => {
            const x = run.px, y = run.py, R = (48 + s.level * 3) * st.area;
            k.blast(run, x, y, R, c.dmg * 3, "frost", { freeze: 0.7, stun: 0.3 }, 240);
            k.impact(run, x, y - 6, R * 0.5, "ice", true);
            for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.junk(run, "dog-clod", x, y - 6, Math.cos(a) * 220, Math.sin(a) * 165 - 30, c.dmg, "frost", { r: 4, life: 0.5, spin: 12, onHit: clodHit }); }
            k.quip(run, x, y - 36, "SURPRISE!", "#9ae8ff", 1);
          });
          return;
        }
        const t0 = run.nearest(c.px, c.py, 170, undefined, false);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), base = Math.atan2(t.y, t.x), n = 5 + s.level + st.multi;
        // Rear end toward them, front paws going.
        run.face = t.x >= 0 ? -1 : 1;
        for (let i = 0; i < n; i++) {
          const a = base + run.rng.range(-0.45, 0.45), sp = run.rng.range(220, 300);
          k.junk(run, "dog-clod", c.px + t.x * 4, c.py + 6, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg, "frost", { r: 4, life: 0.6, spin: 12, onHit: clodHit });
        }
        run.burst(run.px, run.py + 2, "#6a4a3a", 6, 70, "shard");
        s.data[0] = (s.data[0] ?? 0) + 1;
        if (s.data[0] % 3 === 0) {
          k.toss(run, "dog-icebone", t0.x, t0.y, c.dmg * 2.5, "frost", 0.45, (b) => {
            k.blast(run, b.tx!, b.ty!, 32 * st.area, b.damage, "frost", { freeze: 0.4 }, 140);
            k.impact(run, b.tx!, b.ty! - 4, 14, "ice");
            k.impact(run, b.tx!, b.ty! - 4, 8, "bone");
          }, { spin: 10 });
          k.quip(run, run.px, run.py - 36, "found one!", "#9ae8ff", 0.8);
        }
      } },
    rollinit: { name: "Roll in It", element: "toxic", cooldown: 9, damage: 6, icon: 416, sound: "dog-squelch",
      describe: (n: number) => `Find something dead and roll in it. For ${(4 + n * 0.3).toFixed(1)}s you reek: enemies close to you gag, slow down and take ${lv(n, 6, 1.8)} poison damage per tick. Flies included.`,
      evo: { name: "Eau de Dog", text: "The smell sticks to the street: you leave a trail of stink clouds behind you wherever you walk." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 110, undefined, false)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const L = (4 + s.level * 0.3) * st.duration, R = (38 + s.level * 3) * st.area;
        k.impact(run, run.px, run.py, 10, "toxic");
        k.quip(run, run.px, run.py - 34, "*roll roll*", "#8cf05a", 0.9);
        let tick = 0, trail = 0;
        k.junk(run, "", run.px, run.py, 0, 0, c.dmg, "toxic", { inert: true, ghost: true, life: L, tick: (h, dt) => {
          h.x = run.px; h.y = run.py;
          tick -= dt;
          if (tick <= 0) {
            tick = 0.35;
            run.eachEnemyNear(run.px, run.py, R + 20, (e) => {
              if (Math.hypot(e.x - run.px, e.y - run.py) > R + e.r) return;
              run.dealDamage(e, h.damage, "toxic", { poison: h.damage * 0.4, slow: 0.4, slowT: 0.6 });
              if (Math.random() < 0.05) k.quip(run, e.x, e.y - e.r * 2 - 6, "*gag*", "#8cf05a", 1);
            });
          }
          // Wavy stink lines rising off you (cosmetic).
          if (Math.random() < dt * 14 && run.particles.length < 820) { const a = Math.random() * Math.PI * 2; run.particles.push({ x: run.px + Math.cos(a) * R * 0.6, y: run.py + Math.sin(a) * R * 0.4, vx: Math.sin(run.time * 9) * 12, vy: -28, life: 0.7, max: 0.7, color: Math.random() < 0.6 ? "#8cf05a" : "#5aa83a", size: 1, kind: "glow" }); }
          if (!c.evo) return;
          trail -= dt;
          if (trail <= 0 && run.moving) {
            trail = 0.5;
            run.zones.push({ kind: "cloud", x: run.px, y: run.py, r: 20 * st.area, dps: h.damage * 0.7, el: "toxic", t: 0, life: 2.5 * st.duration, tick: 0, hostile: false, lv: s.level });
          }
        } });
        for (let j = 0; j < 3 + Math.floor(s.level / 2); j++) k.junk(run, "dog-fly", run.px, run.py, 0.01, 0, 0, null, { inert: true, ghost: true, spin: 0, life: L, tick: (f) => {
          const a = f.t * (5 + j) + j * 2.1;
          f.x = run.px + Math.cos(a) * (10 + j * 3); f.y = run.py - 20 + Math.sin(a * 1.7) * 6;
          f.vx = -Math.sin(a) >= 0 ? 0.01 : -0.01;
        } });
      } },
    puppyeyes: { name: "Puppy Eyes", element: null, cooldown: 6, damage: 10, icon: 417, sound: "dog-whine", shieldPierce: 0.3,
      describe: (n: number) => `Look up at the enemies in front of you with the biggest, saddest eyes. They can't bring themselves to hit you: stunned for ${(0.8 + n * 0.1).toFixed(1)}s, marked (+25% damage taken), ${lv(n, 10, 3)} damage from pure guilt, and every one of them heals you a little.`,
      evo: { name: "Belly Rub", text: "Roll over instead: everyone around you is pulled in for belly rubs, then you spring up and send them all flying." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const near = run.nearest(c.px, c.py, 100 * st.area, undefined, false);
        if (!near) { s.cd = 0.25; return; }
        s.cd = c.def.cooldown * st.haste;
        const heart = (x: number, y: number, vx = 0, vy = -24) => k.junk(run, "dog-heart", x, y, vx, vy, 0, null, { inert: true, ghost: true, spin: 0, life: 0.9 });
        if (!c.evo) {
          const t = k.toward(run, near), ang = Math.atan2(t.y, t.x), range = (85 + s.level * 5) * st.area, arc = 1.7;
          run.face = t.x >= 0 ? 1 : -1;
          run.castT = 0.3;
          let n = 0;
          run.eachEnemyNear(run.px, run.py - 12, range + 30, (e) => {
            const dx = e.x - run.px, dy = e.y - e.r - (run.py - 12), d = Math.hypot(dx, dy);
            if (d > range + e.r) return;
            let diff = Math.atan2(dy, dx) - ang;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) > arc / 2 + 0.15) return;
            e.mark = run.time;
            run.dealDamage(e, c.dmg, null, { stun: 0.8 + s.level * 0.1, shieldPierce: 0.3 });
            if (n < 8) heart(e.x, e.y - e.r * 2 - 4);
            n++;
          });
          if (n) run.heal(Math.min(5, n * 0.5));
          run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#ff9ac0", size: range, kind: "slash", angle: ang, arc });
          for (const sx of [-2, 2]) run.particles.push({ x: run.px + run.face * 4 + sx, y: run.py - 22, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#ffffff", size: 6, kind: "star", angle: 0 });
          k.quip(run, run.px, run.py - 38, n ? "*whimper*" : "...", "#ff9ac0", 0.8);
          return;
        }
        // Belly Rub: roll over, reel them in, then spring up.
        const R = (95 + s.level * 5) * st.area;
        let done = false;
        run.iframes = Math.max(run.iframes, 1);
        k.quip(run, run.px, run.py - 36, "belly rubs?", "#ff9ac0", 1);
        k.junk(run, "", run.px, run.py, 0, 0, c.dmg, null, { inert: true, ghost: true, life: 2, tick: (h, dt) => {
          if (done) return;
          k.drag(run, run.px, run.py, R, 170, dt);
          run.eachEnemyNear(run.px, run.py, R + 20, (e) => {
            if (Math.hypot(e.x - run.px, e.y - run.py) > R + e.r) return;
            e.mark = run.time;
            if (!e.def.boss && !e.def.structure) e.stun = Math.max(e.stun, 0.2);
          });
          if (Math.floor(h.t * 8) !== Math.floor((h.t - dt) * 8)) { const a = h.t * 13; heart(run.px + Math.cos(a) * 16, run.py - 18 + Math.sin(a) * 6); }
          if (h.t < 0.9) return;
          done = true; h.life = 0;
          let n = 0;
          run.eachEnemyNear(run.px, run.py, R * 0.6 + 20, (e) => { if (Math.hypot(e.x - run.px, e.y - run.py) < R * 0.6 + e.r) n++; });
          k.blast(run, run.px, run.py, R * 0.6, c.dmg * 2.5, null, { stun: 0.5, shieldPierce: 0.5 }, 320);
          if (n) run.heal(Math.min(6, n * 0.5));
          k.impact(run, run.px, run.py - 8, R * 0.25, "blunt", true);
          for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; heart(run.px, run.py - 14, Math.cos(a) * 90, Math.sin(a) * 60 - 20); }
          k.quip(run, run.px, run.py - 42, "WHO'S A GOOD BOY?!", "#ffe08a", 1);
        } });
      } },
  },
  art: {
    "dog-pup": pup, "dog-furball": furball, "dog-mailman": mailman, "dog-squirrel": squirrel, "dog-vacuum": vacuum,
    "dog-sausage": () => sausage(), "dog-clod": () => clod(), "dog-icebone": () => iceBone(), "dog-fly": fly, "dog-heart": () => heart(),
  },
  icons: {
    410: () => [pupPile(), 1, 3],
    411: () => [mailman(1), 4, 1],
    412: () => [squirrel(0), 4, 6],
    413: () => [vacuum(1), 2, 7],
    414: () => [links(), 1, 4],
    415: () => [digMound(), 2, 4],
    416: () => [stinkFish(), 2, 6],
    417: () => [puppyFace(), 2, 3],
  },
  sounds: {
    "dog-yip": (a, r) => { [0, 0.07, 0.14].forEach((d, i) => a.tone((900 + i * 150) * r, 1300 + i * 100, 0.05, 0.04, "square", d)); },
    "dog-mail": (a, r) => { a.tone(500 * r, 950, 0.18, 0.04, "sawtooth"); a.tone(230 * r, 170, 0.08, 0.06, "square", 0.2); a.tone(230 * r, 170, 0.08, 0.06, "square", 0.32); },
    "dog-chitter": (a, r) => { for (let i = 0; i < 5; i++) a.tone((2400 + i * 120) * r, 3000, 0.02, 0.03, "square", i * 0.035); a.hiss(0.08, 0.04, 7000, 0.18); },
    "dog-vroom": (a, r) => { a.tone(120 * r, 180, 0.35, 0.04, "sawtooth"); a.hiss(0.35, 0.03, 1800); a.tone(1400 * r, 1400, 0.05, 0.02, "sine", 0.3); },
    "dog-sizzle": (a, r) => { a.hiss(0.35, 0.05, 5500 * r); a.tone(80 * r, 60, 0.2, 0.04, "square"); },
    "dog-dig": (a, r) => { [0, 0.06, 0.12, 0.18].forEach((d) => a.hiss(0.04, 0.06, 700 * r, d)); a.tone(90 * r, 70, 0.1, 0.03, "square", 0.05); },
    "dog-squelch": (a, r) => { a.tone(200 * r, 90, 0.12, 0.05, "square"); a.hiss(0.15, 0.05, 500, 0.08); a.tone(140 * r, 60, 0.2, 0.03, "sawtooth", 0.15); },
    "dog-whine": (a, r) => { a.tone(900 * r, 1300, 0.18, 0.04, "sine"); a.tone(1300 * r, 800, 0.25, 0.04, "sine", 0.18); },
  },
} satisfies Pack;
