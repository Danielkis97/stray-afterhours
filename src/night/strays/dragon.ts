import { lv, sprite, type Pack } from "./api";
import type { Enemy, Shot } from "../game/types";
import { headOn, turnHead } from "../game/aim";

// Wyrm, part 2 (owner 29.10.: 16 own skills per Stray): an old dragon living on the street with its hoard.
// Toasted marshmallows, a kebab skewer, a breath mint against morning breath, a gold card that pays contactless,
// a hoard rug full of static, a heap of bait gold and a grin full of gold teeth.

// Fires once when a timed junk runs out (and makes sure it never fires twice).
const ending = (b: Shot, dt: number) => { if (b.life > dt) return false; b.life = 0; return true; };
const GOLD = "#ffd25c", GOLD_LIT = "#fff0a0", GOLD_SH = "#c8902a";

// ---------------------------------------------------------------- sprites
// A toasted marshmallow, browned on top and still on fire (2 flame frames).
function mallow(frame: number) {
  const f = frame & 1;
  return sprite(`dragon:mallow:${f}`, 10, 14, (p) => {
    p.rect(1, 6, 8, 7, "#f6f2ea"); p.vline(1, 6, 7, "#ffffff"); p.vline(8, 6, 7, "#d8d0c0");
    p.rect(1, 5, 8, 2, "#c8864a"); p.hline(2, 5, 3, "#e8a86a"); p.set(6, 6, "#8a5a2a");
    p.poly([[2, 5], [8, 5], [6 + f, 0], [5, 2], [3 - f, 1]], "#ff8a2a");
    p.poly([[3, 5], [7, 5], [5, 2 + f]], GOLD); p.set(5, 4, "#ffffff");
  });
}
// A shish kebab on a long steel skewer, pointing right: meat, onion, pepper, tomato, meat (2 sizzle frames).
function skewer(frame: number) {
  const f = frame & 1;
  return sprite(`dragon:skewer:${f}`, 40, 9, (p) => {
    p.hline(0, 4, 40, "#c8ccd8"); p.hline(0, 5, 40, "#7a7e90"); p.set(39, 4, "#ffffff");
    for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; p.set(Math.round(2 + Math.cos(t) * 2), Math.round(4.5 + Math.sin(t) * 2), "#a8acc0"); }
    const chunk = (x: number, w: number, base: string, lit: string, sh: string) => { p.rect(x, 1, w, 7, base); p.hline(x, 1, w, lit); p.hline(x, 7, w, sh); };
    chunk(7, 5, "#8a4a2a", "#c87a4a", "#5a2a1a");
    chunk(13, 3, "#e8d8f0", "#ffffff", "#a88ac0");
    chunk(17, 4, "#3ab04a", "#8af07a", "#1a6a2a");
    chunk(22, 4, "#e8303a", "#ff8a8a", "#8a1a1a");
    chunk(27, 5, "#8a4a2a", "#c87a4a", "#5a2a1a");
    p.set(9, 3, "#ffd8a0"); p.set(29, 3, "#ffd8a0");
    if (f) { p.set(11, 0, "#ffd25c"); p.set(24, 0, "#ff8a2a"); } else { p.set(15, 0, "#ff8a2a"); p.set(30, 0, "#ffd25c"); }
  });
}
// The Kebab Skewer icon: the skewer on a slant with three chunks.
function kebabIcon() {
  return sprite("dragon:kebabicon", 20, 20, (p) => {
    p.line(1, 18, 18, 1, "#c8ccd8", 2); p.set(18, 1, "#ffffff");
    p.ball(6, 13, 3.2, 3.2, "#8a4a2a", "#c87a4a", "#5a2a1a");
    p.ball(10, 9, 2.6, 2.6, "#3ab04a", "#8af07a", "#1a6a2a");
    p.ball(14, 5, 3, 3, "#e8303a", "#ff8a8a", "#8a1a1a");
    p.set(3, 9, "#ff8a2a"); p.set(8, 4, GOLD);
  });
}
// A white breath mint with a teal swirl (2 frames: the swirl turns).
function mint(frame: number) {
  const f = frame & 1;
  return sprite(`dragon:mint:${f}`, 9, 9, (p) => {
    p.ball(4, 4, 4, 4, "#f6fffc", "#ffffff", "#c8e8e0");
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + f * 0.8; p.line(4, 4, Math.round(4 + Math.cos(a) * 3.5), Math.round(4 + Math.sin(a) * 3.5), "#3ac8a8"); }
    p.set(4, 4, "#ffffff"); p.set(2, 1, "#ffffff");
  });
}
// An open tin of extra-strong mints (icon).
function mintTin() {
  return sprite("dragon:minttin", 20, 15, (p) => {
    p.poly([[2, 0], [18, 0], [17, 5], [3, 5]], "#3ac8a8"); p.hline(3, 1, 14, "#8af0d8"); p.hline(6, 3, 8, "#f6fffc");
    p.rect(1, 6, 18, 8, "#a8acc0"); p.hline(1, 6, 18, "#e8ecf4"); p.hline(1, 13, 18, "#6a6e80");
    for (const [x, y] of [[4, 9], [8, 8], [12, 9], [16, 8], [6, 11], [14, 11], [10, 11]]) { p.disc(x, y, 1.6, "#f6fffc"); p.set(x, y, "#3ac8a8"); }
  });
}
// A lumpy green stink cloud with wavy lines coming off it (2 wobble frames).
function stink(frame: number) {
  const f = (frame >> 1) & 1;
  return sprite(`dragon:stink:${f}`, 18, 14, (p) => {
    p.ball(5, 9, 4.5, 3.5, "#6ac83a", "#a8f06a", "#3a8a2a");
    p.ball(12, 8 + f, 5, 4, "#6ac83a", "#a8f06a", "#3a8a2a");
    p.ball(9, 6 - f, 4, 3.5, "#7ad84a", "#c8ff8a", "#3a8a2a");
    p.set(7, 5 - f, "#e8ffb0");
    for (const [x, d] of [[5, 0], [10, 1], [15, 0]]) { const o = (f + d) % 2; p.set(x + o, 2, "#a8f06a"); p.set(x + 1 - o, 1, "#a8f06a"); p.set(x + o, 0, "#a8f06a"); }
  });
}
// A gold credit card: chip, contactless waves, embossed number.
function card() {
  return sprite("dragon:card", 15, 10, (p) => {
    p.rect(0, 0, 15, 10, GOLD); p.hline(0, 0, 15, GOLD_LIT); p.vline(0, 0, 10, GOLD_LIT); p.hline(0, 9, 15, GOLD_SH); p.vline(14, 0, 10, GOLD_SH);
    p.rect(2, 3, 3, 3, "#c8ccd8"); p.set(3, 4, "#8a8e9e");
    for (let i = 0; i < 3; i++) p.vline(8 + i * 2, 3 - i, 3 + i * 2, "#c8902a");
    p.hline(2, 7, 2, "#8a5a1a"); p.hline(5, 7, 2, "#8a5a1a"); p.hline(8, 7, 2, "#8a5a1a"); p.hline(11, 7, 2, "#8a5a1a");
  }, false);
}
// A red Persian rug from the hoard, gold border and fringe; little sparks crackle on it (2 frames).
function rug(frame: number) {
  const f = frame & 1;
  return sprite(`dragon:rug:${f}`, 24, 12, (p) => {
    p.rect(2, 1, 20, 10, "#a82a3a"); p.rect(3, 2, 18, 8, GOLD_SH); p.rect(4, 3, 16, 6, "#c83a4a");
    p.poly([[12, 3], [17, 6], [12, 9], [7, 6]], "#3a4ad0"); p.set(12, 6, GOLD);
    for (let y = 1; y < 11; y += 2) { p.set(0, y, "#f0e0b8"); p.set(1, y, "#f0e0b8"); p.set(22, y, "#f0e0b8"); p.set(23, y, "#f0e0b8"); }
    p.set(f ? 6 : 17, f ? 2 : 8, "#ffffff"); p.set(f ? 18 : 5, f ? 4 : 7, "#ffe86a");
  });
}
// A crackle of static left on the street (Thunder Rug), 2 frames.
function staticSpark(frame: number) {
  const f = frame & 1;
  return sprite(`dragon:static:${f}`, 7, 6, (p) => {
    if (f) { p.line(0, 3, 2, 1, "#ffe86a"); p.line(2, 1, 4, 4, "#ffffff"); p.line(4, 4, 6, 2, "#ffe86a"); }
    else { p.line(0, 2, 2, 4, "#ffe86a"); p.line(2, 4, 4, 1, "#ffffff"); p.line(4, 1, 6, 4, "#ffe86a"); }
  });
}
// A heap of the hoard: a mound of gold coins with a jewelled goblet and a red gem poking out (2 frames: a coin glints).
function hoard(frame: number) {
  const f = (frame >> 2) & 1;
  return sprite(`dragon:hoard:${f}`, 24, 14, (p) => {
    p.poly([[1, 13], [5, 6], [10, 3], [15, 4], [20, 7], [23, 13]], GOLD);
    p.line(5, 6, 10, 3, GOLD_LIT); p.line(10, 3, 15, 4, GOLD_LIT); p.hline(1, 13, 23, GOLD_SH);
    for (const [x, y] of [[4, 10], [8, 8], [12, 11], [16, 9], [19, 11], [10, 6], [14, 6]]) { p.hline(x, y, 3, GOLD_SH); p.set(x + 1, y - 1, GOLD_LIT); }
    p.rect(16, 0, 4, 3, "#e8e8f0"); p.vline(17, 3, 2, "#c8ccd8"); p.hline(15, 5, 6, "#c8ccd8"); p.set(18, 1, "#3a8ad8");
    p.ellipse(7, 8, 1.6, 1.4, "#e8303a"); p.set(6, 7, "#ff9a9a");
    p.set(f ? 12 : 20, f ? 4 : 8, "#ffffff"); p.set(f ? 13 : 21, f ? 5 : 9, GOLD_LIT);
  });
}
// A cursed coin hanging over a thief's head (Cursed Gold): gold with a violet skull mark, flickering.
function cursed(frame: number) {
  const f = (frame >> 1) & 1;
  return sprite(`dragon:curse:${f}`, 9, 9, (p) => {
    p.ball(4, 4, 4, 4, f ? "#c39bff" : GOLD, "#ffffff", f ? "#6a3ab0" : GOLD_SH);
    p.rect(3, 2, 3, 3, "#3a1a5a"); p.set(3, 3, f ? "#c39bff" : GOLD); p.set(5, 3, f ? "#c39bff" : GOLD); p.hline(3, 5, 3, "#3a1a5a");
  });
}
// A gold coin for the cursed bursts.
function coin(frame: number) {
  const f = ((frame % 4) + 4) % 4, w = [6, 4, 2, 4][f];
  return sprite(`dragon:coin:${f}`, 7, 7, (p) => {
    if (f === 2) { p.vline(3, 0, 7, GOLD_SH); p.vline(2, 1, 5, GOLD); return; }
    p.ellipse(3, 3, w / 2, 3, GOLD); p.vline(Math.round(3 - w / 2 + 0.5), 1, 5, GOLD_LIT);
  });
}
// A twinkle off a gold tooth: a four-point star (2 frames).
function glint(frame: number) {
  const f = frame & 1;
  return sprite(`dragon:glint:${f}`, 11, 11, (p) => {
    const L = f ? 5 : 3;
    p.vline(5, 5 - L, L * 2 + 1, GOLD_LIT); p.hline(5 - L, 5, L * 2 + 1, GOLD_LIT);
    p.rect(4, 4, 3, 3, "#ffffff"); if (f) { p.set(3, 3, GOLD); p.set(7, 7, GOLD); p.set(7, 3, GOLD); p.set(3, 7, GOLD); }
  }, false);
}
// The Gold Grill icon: a wide dragon grin full of gold teeth, one diamond, and a twinkle.
function grill() {
  return sprite("dragon:grill", 22, 16, (p) => {
    p.ellipse(10, 9, 9.5, 5.5, "#3aa89a"); p.ellipse(10, 10, 8, 3.6, "#5a1a2a");
    for (let i = 0; i < 6; i++) { const x = 3 + i * 2.6; p.rect(Math.round(x), 7, 2, 3, i === 3 ? "#e8faff" : GOLD); p.set(Math.round(x), 7, i === 3 ? "#ffffff" : GOLD_LIT); }
    for (let i = 0; i < 5; i++) { const x = 4 + i * 2.6; p.rect(Math.round(x), 11, 2, 2, GOLD_SH); p.set(Math.round(x), 11, GOLD); }
    p.vline(18, 0, 7, "#ffffff"); p.hline(15, 3, 7, "#ffffff"); p.set(18, 3, GOLD_LIT);
  });
}
// ---------------------------------------------------------------- the pack
export const dragon = {
  cls: "dragon",
  skills: {
    marshmallow: { name: "Marshmallow Roast", element: "fire", cooldown: 3, damage: 14, icon: 390, sound: "dragon-toast",
      describe: (n: number) => `Toast ${2 + Math.floor(n / 2)} marshmallows on your own breath and flick them at the crowd. They stick to whoever they land on and burn them for ${lv(n, 14, 4.5)} damage a second for 3s.`,
      evo: { name: "S'mores", text: "The marshmallows melt into sticky goo that glues everyone nearby to them, then it all goes up in a toasty blast." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const first = run.nearest(c.px, c.py, 200);
        if (!first) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const N = 2 + Math.floor(s.level / 2) + st.multi;
        k.quip(run, run.px, run.py - 36, "*toast toast*", "#ffc860", 0.3);
        for (let i = 0; i < N; i++) {
          const e = i === 0 ? first : run.randomNear(c.px, c.py, 200) ?? first;
          k.toss(run, "dragon-mallow", e.x + run.rng.range(-6, 6), e.y, c.dmg, "fire", 0.45 + i * 0.05, (b) => {
            const tx = b.tx!, ty = b.ty!, stuck = run.nearest(tx, ty, 24, undefined, false);
            k.impact(run, tx, ty - 4, 6, "fire");
            if (!stuck) { run.zones.push({ kind: "fire", x: tx, y: ty, r: 12 * st.area, dps: c.dmg * 0.5, el: "fire", t: 0, life: 1.5 * st.duration, tick: 0, hostile: false, lv: s.level }); return; }
            const ox = run.rng.range(-3, 3);
            let tick = 0;
            k.junk(run, "dragon-mallow", stuck.x, stuck.y, 0, 0, c.dmg, "fire", { inert: true, ghost: true, life: c.evo ? 2 : 3, spin: 0, tick: (m, dt) => {
              if (stuck.dead && !c.evo) { m.life = 0; return; }
              if (!stuck.dead) { m.x = stuck.x + ox; m.y = stuck.y - stuck.r - 6; }
              tick -= dt;
              if (tick <= 0 && !stuck.dead) { tick = 0.5; run.dealDamage(stuck, m.damage * 0.5, "fire", { burn: m.damage * 0.2 }); }
              if (Math.random() < dt * 4 && run.particles.length < 820) run.particles.push({ x: m.x + (Math.random() - 0.5) * 6, y: m.y + 4, vx: 0, vy: 30, life: 0.4, max: 0.4, color: "#f6f2ea", size: 1, kind: "spark" });
              if (!c.evo) return;
              // S'mores: the goo pulls the neighbours in, then it all goes up.
              k.drag(run, m.x, m.y + 8, 40 * st.area, 60, dt);
              if (Math.random() < dt * 6) run.beams.push({ pts: [{ x: m.x, y: m.y + 4 }, { x: m.x + (Math.random() - 0.5) * 50, y: m.y + 8 + (Math.random() - 0.5) * 30 }], life: 0.1, max: 0.1, color: "#f6f2ea", width: 1 });
              if (!ending(m, dt)) return;
              k.blast(run, m.x, m.y + 8, 40 * st.area, m.damage * 2.5, "fire", { stun: 0.3 }, 150);
              k.impact(run, m.x, m.y + 4, 20, "fire", true);
              k.quip(run, m.x, m.y - 24, "S'MORE?", "#ffc860", 0.6);
            } });
          }, { spin: 7 });
        }
      } },
    kebabskewer: { name: "Kebab Skewer", element: "fire", cooldown: 5, damage: 24, icon: 391, sound: "dragon-sizzle", shieldPierce: 0.4,
      describe: (n: number) => `Thrust a giant kebab skewer through the line in front of you: ${lv(n, 24, 7.7)} damage, and up to ${2 + Math.floor(n / 2)} enemies are stuck on it, roasting, until it's done and they're thrown off.`,
      evo: { name: "Rotisserie", text: "A skewer twice the size plants itself in the crowd and turns like a spit for three seconds, sweeping and roasting everything it touches." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 130 * st.area, undefined, false);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), sp = 380, len = (90 + s.level * 5) * st.area, out = len / sp, cap = 2 + Math.floor(s.level / 2), sc = c.evo ? 2 : 1, m = k.memo(s);
        const held: Enemy[] = [];
        let ang = Math.atan2(t.y, t.x), roast = 0;
        run.face = t.x >= 0 ? 1 : -1;
        k.quip(run, run.px, run.py - 36, "WITH EVERYTHING?", "#ffb04a", 0.6);
        k.junk(run, "dragon-skewer", run.px + t.x * 10, run.py - 12, t.x * sp, t.y * sp, c.dmg, "fire", { r: 8 * sc, pierce: 999, life: out + (c.evo ? 3 * st.duration : 1), ghost: true, scale: sc,
          tick: (b, dt) => {
            const dx = Math.cos(ang), dy = Math.sin(ang), half = 20 * sc;
            if (b.t >= out) {
              // Planted: it stops (and on the rotisserie it turns), roasting whatever is on it.
              if (c.evo) ang += dt * 3.5;
              b.vx = Math.cos(ang) * 0.01; b.vy = Math.sin(ang) * 0.01;
              roast -= dt;
              if (roast <= 0) {
                roast = 0.3;
                for (const e of held) if (!e.dead) run.dealDamage(e, b.damage * 0.2, "fire", { burn: b.damage * 0.1, quiet: true });
                if (run.particles.length < 820) for (let i = 0; i < 3; i++) run.particles.push({ x: b.x + dx * (Math.random() - 0.5) * half * 2, y: b.y, vx: 0, vy: -30, life: 0.5, max: 0.5, color: Math.random() < 0.5 ? "#ffd25c" : "#ff8a2a", size: 1, kind: "ember" });
              }
              if (c.evo) run.eachEnemyNear(b.x, b.y + 10, half + 30, (e) => {
                const ex = e.x - b.x, ey = e.y - e.r - b.y, along = ex * dx + ey * dy, side = Math.abs(ex * dy - ey * dx);
                if (Math.abs(along) > half || side > 5 + e.r || held.includes(e) || run.time - (m.get(e.id) ?? -9) < 0.4) return;
                m.set(e.id, run.time);
                run.dealDamage(e, b.damage * 0.5, "fire", { burn: b.damage * 0.2, knock: 150, kx: -dy * Math.sign(along || 1), ky: dx * Math.sign(along || 1) });
                k.impact(run, e.x, e.y - e.r, 7, "fire");
              });
            }
            // Keep the skewered on the rod.
            held.forEach((e, i) => {
              if (e.dead) return;
              const off = (12 - i * 8) * sc, tx = b.x + dx * off, ty = b.y + dy * off + e.r;
              run.col.move(e, (tx - e.x) * Math.min(1, dt * 20), (ty - e.y) * Math.min(1, dt * 20), e.r * 0.6);
              e.stun = Math.max(e.stun, 0.1);
            });
            if (!ending(b, dt)) return;
            held.forEach((e, i) => { if (!e.dead) run.dealDamage(e, b.damage * 0.4, "fire", { knock: 220, kx: -dy * (i % 2 ? 1 : -1), ky: dx * (i % 2 ? 1 : -1) }); });
            if (held.length) k.quip(run, b.x, b.y - 26, "EXTRA SPICY!", "#ff8a2a", 0.7);
          },
          onHit: (e, b) => {
            if (held.length < cap && !e.def.boss && !e.def.structure) held.push(e);
            run.dealDamage(e, b.damage, "fire", { burn: b.damage * 0.3, stun: 0.3, shieldPierce: 0.4 });
            k.impact(run, e.x, e.y - e.r, 6, "blade", false, "#ffd8a0");
          } });
      } },
    breathmint: { name: "Breath Mint", element: "frost", cooldown: 4, damage: 20, icon: 392, sound: "dragon-crunch",
      describe: (n: number) => `Crunch an extra-strong mint and exhale: an icy cone for ${lv(n, 20, 6.4)} damage that chills, and freezes enemies close to you for ${(0.4 + n * 0.08).toFixed(1)}s. Minty fresh.`,
      evo: { name: "Mint Condition", text: "Every enemy the breath freezes spits out a spinning mint that bounces from enemy to enemy." },
      act: (k, c) => {
        const { run, s, st } = c, head = run.rules >= 4 ? turnHead(run, s, 110 * st.area, c.dt) : null;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 110 * st.area);
        if (!t0) { s.cd = head === null ? 0.2 : 0.05; return; }
        if (head !== null && !headOn(run, t0, head)) return; // one breath, so it waits the blink until the head has come round
        s.cd = c.def.cooldown * st.haste;
        const ang = head ?? (run.lookFace < 0 ? Math.PI : 0), range = (90 + s.level * 6) * st.area, fz = 0.4 + s.level * 0.08;
        run.face = head !== null ? (Math.cos(head) < 0 ? -1 : 1) : run.lookFace;
        run.castT = 0.25;
        k.junk(run, "dragon-mint", run.px + run.face * 10, run.py - 22, 0, 0, 0, null, { inert: true, ghost: true, life: 0.25, spin: 0 });
        k.quip(run, run.px, run.py - 38, "*crunch*", "#bff8e8", 0.6);
        k.cone(run, ang, range, 1.0, c.dmg, "frost", { slow: 0.5, slowT: 1.5, knock: 80 });
        const frozen: Enemy[] = [];
        run.eachEnemyNear(run.px, run.py - 12, range * 0.55 + 20, (e) => {
          const dx = e.x - run.px, dy = e.y - e.r - (run.py - 12), d = Math.hypot(dx, dy);
          let diff = Math.atan2(dy, dx) - ang;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (d > range * 0.55 + e.r || Math.abs(diff) > 0.6) return;
          run.dealDamage(e, 1, "frost", { freeze: fz, quiet: true });
          frozen.push(e);
        });
        run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.26, max: 0.26, color: "#bff8e8", size: range, kind: "slash", angle: ang, arc: 1.0 });
        for (let i = 1; i <= 3; i++) k.impact(run, run.px + Math.cos(ang) * range * i / 3.4, run.py - 12 + Math.sin(ang) * range * i / 3.4, 8 + i * 3, "ice", i === 3, "#bff8e8");
        if (run.particles.length < 800) for (let i = 0; i < 10; i++) { const a = ang + (Math.random() - 0.5) * 1.0, v = range * (2 + Math.random()); run.particles.push({ x: run.px, y: run.py - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.3, max: 0.3, color: i % 2 ? "#3ac8a8" : "#ffffff", size: 1, kind: "shard" }); }
        if (!c.evo) return;
        frozen.slice(0, 6).forEach((e, i) => run.later(0.15 + i * 0.05, () => {
          if (e.dead) return;
          const o = run.nearest(e.x, e.y, 140, new Set([e.id]), false), a = o ? Math.atan2(o.y - e.y, o.x - e.x) : ang;
          k.junk(run, "dragon-mint", e.x, e.y - e.r, Math.cos(a) * 260, Math.sin(a) * 260, c.dmg * 0.5, "frost", { r: 5, life: 1, spin: 12, ricochet: 3, hit: new Set([e.id]),
            onHit: (o2, q) => { run.dealDamage(o2, q.damage, "frost", { slow: 0.5, slowT: 1 }); k.impact(run, o2.x, o2.y - o2.r, 6, "ice", false, "#bff8e8"); } });
        }));
      } },
    morningbreath: { name: "Morning Breath", element: "toxic", cooldown: 6, damage: 8, icon: 393, sound: "dragon-yawn",
      describe: (n: number) => `A huge morning yawn: a slow green cloud rolls out toward the crowd for ${(3 + n * 0.3).toFixed(1)}s, poisoning everything it passes for ${lv(n, 8, 2.6)} per tick and slowing it down.`,
      evo: { name: "Haven't Brushed", text: "The cloud hangs round you instead, and any enemy that stays in it for two seconds passes out cold." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), R = (30 + s.level * 2) * st.area * (c.evo ? 1.3 : 1), life = (3 + s.level * 0.3) * st.duration, m = k.memo(s), hold = new Map<number, number>();
        k.quip(run, run.px, run.py - 38, "*YAAAWN*", "#a8ff6a", 0.7);
        const ctrl = k.junk(run, "", run.px + t.x * 14, run.py - 8, c.evo ? 0 : t.x * 42, c.evo ? 0 : t.y * 42, c.dmg, "toxic", { inert: true, ghost: true, life, tick: (b, dt) => {
          if (c.evo) { b.x = run.px; b.y = run.py - 8; }
          const gx = b.x, gy = b.y + 8;
          run.eachEnemyNear(gx, gy, R + 16, (e) => {
            if (Math.hypot(e.x - gx, (e.y - gy) * 1.2) > R + e.r) return;
            e.slow = Math.max(e.slow, 0.4); e.slowT = Math.max(e.slowT, 0.3);
            if (c.evo && !e.def.boss && !e.def.structure) {
              const h = (hold.get(e.id) ?? 0) + dt;
              hold.set(e.id, h >= 2 ? -1.5 : h);
              if (h >= 2) { e.stun = Math.max(e.stun, 2); k.quip(run, e.x, e.y - e.r * 2 - 6, "*faints*", "#a8ff6a", 0.5); }
            }
            if (run.time - (m.get(e.id) ?? -9) < 0.4) return;
            m.set(e.id, run.time);
            run.dealDamage(e, b.damage, "toxic", { poison: b.damage * 0.4, quiet: true });
          });
        } });
        // Lumpy cloud sprites rolling round the middle (round you, when it's clinging to you).
        const spread = c.evo ? 0.8 : 0.45;
        for (let i = 0; i < (c.evo ? 4 : 3); i++) {
          const a0 = i * 2.1;
          k.junk(run, "dragon-stink", ctrl.x, ctrl.y, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0, tick: (q) => { const a = a0 + q.t * 1.5; q.x = ctrl.x + Math.cos(a) * R * spread; q.y = ctrl.y + Math.sin(a) * R * spread * 0.55; } });
        }
      } },
    contactless: { name: "Contactless", element: "volt", cooldown: 3.5, damage: 18, icon: 394, sound: "dragon-beep",
      describe: (n: number) => `Tap your gold card: *beep*. The charge jumps from enemy to enemy, ${2 + n} of them, ${lv(n, 18, 5.8)} damage each and a jolt. Payment approved.`,
      evo: { name: "Subscription", text: "Everyone you charge keeps getting billed: zapped again every second for four seconds, and every bill signs up a new customer nearby." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const first = run.nearest(c.px, c.py, 170 * st.area, undefined, false);
        if (!first) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const N = 2 + s.level + st.multi, chain: Enemy[] = [first], skip = new Set([first.id]);
        while (chain.length < N) { const last = chain[chain.length - 1], o = run.nearest(last.x, last.y, 90, skip, false); if (!o) break; skip.add(o.id); chain.push(o); }
        run.face = first.x >= run.px ? 1 : -1;
        k.junk(run, "dragon-card", run.px + run.face * 10, run.py - 18, 0, 0, 0, null, { inert: true, ghost: true, life: 0.4, spin: 0, tick: (q) => { q.x = run.px + run.face * 10; q.y = run.py - 18; } });
        k.quip(run, run.px, run.py - 38, "*beep*", "#ffe86a", 0.8);
        const bill = (e: Enemy, dmg: number) => { run.dealDamage(e, dmg, "volt", { stun: 0.15 }); run.burst(e.x, e.y - e.r, "#ffe86a", 4, 80, "spark"); };
        const pts = [{ x: run.px + run.face * 10, y: run.py - 18 }];
        chain.forEach((e) => { pts.push({ x: e.x, y: e.y - e.r }); bill(e, c.dmg); });
        run.beams.push({ pts, life: 0.22, max: 0.22, color: "#ffe86a", width: 1, jag: 3 });
        k.impact(run, first.x, first.y - first.r, 8, "volt");
        const last = chain[chain.length - 1];
        k.quip(run, last.x, last.y - last.r * 2 - 10, "APPROVED", "#8cf05a", 0.4);
        if (!c.evo) return;
        // Subscription: the bills keep coming.
        const billed = [...chain], seen = new Set(chain.map((e) => e.id));
        let beat = 1;
        k.junk(run, "", first.x, first.y, 0, 0, c.dmg * 0.5, "volt", { inert: true, ghost: true, life: 4 * st.duration, tick: (b, dt) => {
          beat -= dt;
          if (beat > 0) return;
          beat = 1;
          for (const e of billed.filter((q) => !q.dead)) {
            bill(e, b.damage);
            run.beams.push({ pts: [{ x: e.x, y: e.y - e.r - 14 }, { x: e.x, y: e.y - e.r }], life: 0.12, max: 0.12, color: "#ffe86a", width: 1, jag: 2 });
            if (billed.length >= 16) continue;
            const o = run.nearest(e.x, e.y, 70, seen, false);
            if (!o) continue;
            seen.add(o.id); billed.push(o);
            run.beams.push({ pts: [{ x: e.x, y: e.y - e.r }, { x: o.x, y: o.y - o.r }], life: 0.15, max: 0.15, color: "#ffe86a", width: 1, jag: 3 });
          }
          k.quip(run, run.px, run.py - 40, "MONTHLY FEE!", "#ffe86a", 0.25);
        } });
      } },
    carpetshuffle: { name: "Carpet Shuffle", element: "volt", cooldown: 0, damage: 34, icon: 395, sound: "dragon-zap",
      describe: (n: number) => `Shuffle your feet on the hoard's rug as you walk: static builds up over ${(3 - n * 0.2).toFixed(1)}s of walking, and then the nearest enemy gets a ${lv(n, 34, 10.9)} damage ZAP that forks to ${1 + Math.floor(n / 2)} more.`,
      evo: { name: "Thunder Rug", text: "While you're charged you leave a crackling trail of static that shocks whatever walks through it, and the zap forks twice as far." },
      act: (k, c) => {
        const { run, s, st } = c;
        const full = (3 - s.level * 0.2) * st.haste;
        if (run.moving && (s.data[0] ?? 0) < 1) s.data[0] = Math.min(1, (s.data[0] ?? 0) + c.dt / full);
        const q = s.data[0] ?? 0;
        // Hair standing on end: sparks crackle round you as the charge builds.
        if (q > 0.3 && Math.random() < c.dt * 12 * q && run.particles.length < 820) run.particles.push({ x: run.px + (Math.random() - 0.5) * 14, y: run.py - 4 - Math.random() * 22, vx: (Math.random() - 0.5) * 30, vy: -20, life: 0.2, max: 0.2, color: Math.random() < 0.5 ? "#ffe86a" : "#ffffff", size: 1, kind: "spark" });
        if (c.evo && q >= 0.5 && run.moving && (s.data[1] = (s.data[1] ?? 0) + c.dt) > 0.12) {
          s.data[1] = 0;
          const x = run.px, y = run.py, m = k.memo(s);
          k.junk(run, "dragon-static", x, y - 2, 0, 0, c.dmg * 0.25, "volt", { inert: true, ghost: true, life: 1.5 * st.duration, spin: 0, tick: (z) => {
            run.eachEnemyNear(x, y, 24, (e) => {
              if (Math.hypot(e.x - x, e.y - y) > 8 + e.r || run.time - (m.get(e.id) ?? -9) < 0.5) return;
              m.set(e.id, run.time);
              run.dealDamage(e, z.damage, "volt", { stun: 0.2 });
              run.burst(e.x, e.y - e.r, "#ffe86a", 3, 60, "spark");
            });
          } });
        }
        if (s.cd > 0 || q < 1) return;
        const e0 = run.nearest(c.px, c.py, 140 * st.area, undefined, false);
        if (!e0) return;
        s.data[0] = 0; s.cd = 0.5;
        const forks = (1 + Math.floor(s.level / 2)) * (c.evo ? 2 : 1), hit = new Set([e0.id]), pts = [{ x: run.px, y: run.py - 20 }, { x: e0.x, y: e0.y - e0.r }];
        run.dealDamage(e0, c.dmg, "volt", { stun: 0.4, knock: 60, kx: Math.sign(e0.x - run.px), ky: 0 });
        k.impact(run, e0.x, e0.y - e0.r, 12, "volt", true);
        let at = e0;
        for (let i = 0; i < forks; i++) {
          const o = run.nearest(at.x, at.y, 100, hit, false);
          if (!o) break;
          hit.add(o.id);
          run.beams.push({ pts: [{ x: at.x, y: at.y - at.r }, { x: o.x, y: o.y - o.r }], life: 0.2, max: 0.2, color: "#ffe86a", width: 1, jag: 4 });
          run.dealDamage(o, c.dmg * 0.6, "volt", { stun: 0.3 });
          k.impact(run, o.x, o.y - o.r, 7, "volt");
          at = o;
        }
        run.beams.push({ pts, life: 0.22, max: 0.22, color: "#ffffff", width: 2, jag: 5 });
        k.junk(run, "dragon-rug", run.px, run.py + 2, 0, 0, 0, null, { inert: true, ghost: true, life: 0.5, spin: 0 });
        k.quip(run, run.px, run.py - 38, "*BZZT*", "#ffe86a", 0.7);
      } },
    hoardpile: { name: "Hoard Bait", element: "cash", cooldown: 7, damage: 6, icon: 396, sound: "dragon-clink",
      describe: (n: number) => `Drop a heap of your hoard near the crowd. Nobody can resist gold: for ${(3 + n * 0.3).toFixed(1)}s everything nearby is drawn to it, and every greedy paw on it gets bitten for ${lv(n, 6, 1.9)} per tick. Then you want it back: the pile bursts for ${lv(n, 24, 7.7)} damage.`,
      evo: { name: "Cursed Gold", text: "Every enemy that touched the gold carries a cursed coin away, and three seconds later it bursts into coins that hit everyone around it." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        // Between you and the crowd, so the greedy come your way.
        const x = t0.x + (run.px - t0.x) * 0.35, y = t0.y + (run.py - t0.y) * 0.35, R = (90 + s.level * 6) * st.area, life = (3 + s.level * 0.3) * st.duration;
        const m = k.memo(s), thieves = new Set<number>();
        const curse = (e: Enemy) => {
          thieves.add(e.id);
          k.junk(run, "dragon-curse", e.x, e.y, 0, 0, c.dmg * 2, "cash", { inert: true, ghost: true, life: 3, spin: 0, tick: (q, dt) => {
            if (e.dead) { q.life = 0; return; }
            q.x = e.x; q.y = e.y - e.r * 2 - 8;
            if (!ending(q, dt)) return;
            k.blast(run, e.x, e.y, 28 * st.area, q.damage, "cash", {}, 110);
            k.impact(run, e.x, e.y - e.r, 12, "confetti", false, GOLD);
            for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.junk(run, "dragon-coin", e.x, e.y - e.r, Math.cos(a) * 150, Math.sin(a) * 150, q.damage * 0.4, "cash", { r: 4, life: 0.4, spin: 0, hit: new Set([e.id]), onHit: (o, b) => run.dealDamage(o, b.damage, "cash", { knock: 50, kx: Math.cos(a), ky: Math.sin(a) }) }); }
          } });
        };
        k.toss(run, "dragon-hoard", x, y, c.dmg, "cash", 0.45, () => {
          k.impact(run, x, y - 4, 12, "blunt", false, GOLD);
          run.burst(x, y - 6, GOLD, 10, 100, "coin");
          k.quip(run, x, y - 30, "SHINY...", GOLD, 0.7);
          k.junk(run, "dragon-hoard", x, y - 4, 0, 0, c.dmg, "cash", { inert: true, ghost: true, life, spin: 0, tick: (b, dt) => {
            k.drag(run, x, y, R, 55, dt);
            if (Math.random() < dt * 5 && run.particles.length < 820) run.particles.push({ x: x + (Math.random() - 0.5) * 22, y: y - 6 - Math.random() * 6, vx: 0, vy: -14, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? "#ffffff" : GOLD_LIT, size: 1, kind: "spark" });
            run.eachEnemyNear(x, y, 40, (e) => {
              if (Math.hypot(e.x - x, e.y - y) > 14 + e.r || run.time - (m.get(e.id) ?? -9) < 0.33) return;
              m.set(e.id, run.time);
              run.dealDamage(e, b.damage, "cash", { quiet: true });
              if (c.evo && !thieves.has(e.id) && !e.def.boss && !e.def.structure) curse(e);
            });
            if (!ending(b, dt)) return;
            // The dragon wants it back.
            k.blast(run, x, y, 44 * st.area, b.damage * 4, "cash", { stun: 0.3 }, 200);
            k.impact(run, x, y - 4, 22, "confetti", true, GOLD);
            run.burst(x, y - 6, GOLD, 16, 160, "coin");
            k.quip(run, x, y - 34, "MINE!", "#ff8a2a", 1);
          } });
        }, { spin: 5 });
      } },
    goldgrill: { name: "Gold Grill", element: null, cooldown: 4, damage: 16, icon: 397, sound: "dragon-ding",
      describe: (n: number) => `Flash your gold teeth: the glint blinds everything in a wide cone in front of you for ${(0.5 + n * 0.08).toFixed(1)}s, ${lv(n, 16, 5.1)} damage, and the blinded take 25% more damage for 4s.`,
      evo: { name: "Million-Dollar Smile", text: "The grin becomes a spotlight: a beam of reflected gold sweeps all the way round you for two seconds, blinding and marking everything it crosses." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 100 * st.area);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), ang = Math.atan2(t.y, t.x), blind = 0.5 + s.level * 0.08;
        run.face = t.x >= 0 ? 1 : -1;
        const mx = () => run.px + run.face * 9, my = () => run.py - 20;
        k.junk(run, "dragon-glint", mx(), my(), 0, 0, 0, null, { inert: true, ghost: true, life: c.evo ? 2 : 0.3, spin: 0, tick: (q) => { q.x = mx(); q.y = my(); } });
        k.quip(run, run.px, run.py - 38, c.evo ? "*SMILE*" : "*TING*", GOLD_LIT, 0.6);
        if (!c.evo) {
          const range = (70 + s.level * 5) * st.area;
          k.cone(run, ang, range, 1.6, c.dmg, null, { stun: blind, knock: 30 });
          run.eachEnemyNear(run.px, run.py - 12, range + 20, (e) => {
            const dx = e.x - run.px, dy = e.y - e.r - (run.py - 12);
            let diff = Math.atan2(dy, dx) - ang;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.hypot(dx, dy) < range + e.r && Math.abs(diff) < 0.95) e.mark = run.time;
          });
          run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.22, max: 0.22, color: GOLD_LIT, size: range, kind: "slash", angle: ang, arc: 1.6 });
          for (let i = 0; i < 5; i++) { const a = ang + (Math.random() - 0.5) * 1.4, d = range * (0.3 + Math.random() * 0.6); k.junk(run, "dragon-glint", run.px + Math.cos(a) * d, run.py - 12 + Math.sin(a) * d, 0, 0, 0, null, { inert: true, ghost: true, life: 0.25, spin: 0 }); }
          return;
        }
        // Million-Dollar Smile: a gold spotlight sweeps round.
        const len = (110 + s.level * 6) * st.area, m = k.memo(s);
        let a = ang;
        k.junk(run, "", run.px, run.py, 0, 0, c.dmg * 0.6, null, { inert: true, ghost: true, life: 2, tick: (b, dt) => {
          a += dt * Math.PI * run.face;
          const ux = Math.cos(a), uy = Math.sin(a), x0 = mx(), y0 = my();
          run.beams.push({ pts: [{ x: x0, y: y0 }, { x: x0 + ux * len, y: y0 + uy * len }], life: 0.017, max: 0.017, color: GOLD, width: 2 });
          run.eachEnemyNear(x0 + ux * len / 2, y0 + uy * len / 2, len / 2 + 30, (e) => {
            const ex = e.x - x0, ey = e.y - e.r - y0, along = ex * ux + ey * uy, side = Math.abs(ex * uy - ey * ux);
            if (along < 0 || along > len || side > 6 + e.r || run.time - (m.get(e.id) ?? -9) < 0.35) return;
            m.set(e.id, run.time);
            e.mark = run.time;
            run.dealDamage(e, b.damage, null, { stun: 0.4 });
            run.burst(e.x, e.y - e.r, GOLD_LIT, 3, 70, "spark");
          });
        } });
      } },
  },
  art: {
    "dragon-mallow": mallow, "dragon-skewer": skewer, "dragon-mint": mint, "dragon-stink": stink, "dragon-card": () => card(), "dragon-rug": rug,
    "dragon-static": staticSpark, "dragon-hoard": hoard, "dragon-curse": cursed, "dragon-coin": coin, "dragon-glint": glint,
  },
  icons: {
    390: () => [mallow(0), 7, 5],
    391: () => [kebabIcon(), 2, 2],
    392: () => [mintTin(), 2, 5],
    393: () => [stink(0), 3, 5],
    394: () => [card(), 5, 7],
    395: () => [rug(0), 0, 6],
    396: () => [hoard(0), 0, 6],
    397: () => [grill(), 1, 4],
  },
  sounds: {
    "dragon-toast": (a, r) => { [0, 0.05, 0.12, 0.2].forEach((d) => a.hiss(0.03, 0.05, 4000 + d * 8000, d)); a.tone(500 * r, 820, 0.12, 0.02, "sine", 0.05); },
    "dragon-sizzle": (a, r) => { a.hiss(0.55, 0.05, 8000); a.tone(210 * r, 150, 0.12, 0.03, "square"); },
    "dragon-crunch": (a, r) => { a.hiss(0.05, 0.1, 3000); a.hiss(0.05, 0.08, 2600, 0.08); a.tone(1800 * r, 2600, 0.25, 0.02, "sine", 0.12); },
    "dragon-yawn": (a, r) => { a.tone(310 * r, 120, 0.65, 0.04, "sawtooth"); a.hiss(0.45, 0.03, 500, 0.1); },
    "dragon-beep": (a, r) => { a.tone(1800 * r, 1800, 0.07, 0.03, "square"); a.tone(2400 * r, 2400, 0.12, 0.03, "square", 0.1); },
    "dragon-zap": (a, r) => { a.hiss(0.12, 0.08, 7000); a.tone(90 * r, 40, 0.2, 0.05, "sawtooth"); },
    // A heap of coins sliding off each other.
    "dragon-clink": (a, r) => { [0, 0.06, 0.1, 0.17, 0.25].forEach((d, i) => a.tone((2400 + ((i * 370) % 900)) * r, 2300 + ((i * 370) % 900), 0.04, 0.018, "triangle", d)); a.hiss(0.2, 0.02, 6000, 0.05); },
    // The cartoon tooth twinkle.
    "dragon-ding": (a, r) => { a.tone(2600 * r, 3200, 0.08, 0.025, "sine"); a.tone(3900 * r, 3900, 0.18, 0.02, "sine", 0.07); },
  },
} satisfies Pack;
