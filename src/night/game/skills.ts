import { SKILLS, ELEMENT_COLOR, type Element, type SkillId } from "../data/content";
import type { Run } from "./run";
import type { Enemy, OwnedSkill, Shot } from "./types";

const hitMemo = new WeakMap<OwnedSkill, Map<number, number>>();
const memo = (s: OwnedSkill) => hitMemo.get(s) ?? hitMemo.set(s, new Map()).get(s)!;
const dmgAt = (id: SkillId, level: number) => {
  const d = SKILLS[id].damage;
  return d * (1 + (level - 1) * 0.32) * (level >= 6 ? 1.35 : 1);
};

function shot(run: Run, kind: Shot["kind"], x: number, y: number, dx: number, dy: number, speed: number, damage: number, el: Shot["el"], extra: Partial<Shot> = {}): Shot {
  const s: Shot = { kind, x, y, vx: dx * speed, vy: dy * speed, r: 4, damage, el, life: 1.6, pierce: 0, hit: new Set(), hostile: false, t: 0, ...extra };
  run.shots.push(s);
  return s;
}
function lob(run: Run, kind: Shot["kind"], tx: number, ty: number, damage: number, flight: number, r = 5) {
  const x = run.px, y = run.py - 18;
  run.shots.push({ kind, x, y, vx: 0, vy: 0, r, damage, el: kind === "bottle" ? "fire" : "toxic", life: flight + 1, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: x, sy: y, tx, ty, flight });
}
const toward = (run: Run, e: Enemy) => {
  const dx = e.x - run.px, dy = e.y - e.r - (run.py - 14), d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d };
};

// Dragon breath: a cone that damages every tick with the current element (or all of them).
const BREATH: Element[] = ["fire", "frost", "volt", "toxic"];
function breathCone(run: Run, ang: number, range: number, arc: number, dmg: number, prism: boolean) {
  const el = BREATH[Math.floor(run.time / 2.5) % 4];
  const ox = run.px + Math.cos(ang) * 8, oy = run.py - 16 + Math.sin(ang) * 4;
  run.eachEnemyNear(ox, oy, range + 30, (e) => {
    const dx = e.x - ox, dy = e.y - e.r - oy, d = Math.hypot(dx, dy);
    if (d > range + e.r) return;
    let diff = Math.atan2(dy, dx) - ang;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > arc / 2 + 0.1) return;
    const hit: Element = prism ? (e.shield ? e.shield.el : "fire") : el;
    run.dealDamage(e, dmg, hit, {
      noCrit: false, quiet: false, knock: 12, kx: dx / (d || 1), ky: dy / (d || 1),
      burn: prism || hit === "fire" ? dmg * 0.3 : 0, slow: prism || hit === "frost" ? 0.35 : 0, slowT: 0.8,
      stun: prism || hit === "volt" ? 0.06 : 0, poison: prism || hit === "toxic" ? dmg * 0.3 : 0,
    });
  });
  // Crisp embers blown down the cone (the cone shape itself is drawn by the renderer).
  if (run.particles.length < 820) for (let k = 0; k < 5; k++) {
    const a = ang + (Math.random() - 0.5) * arc, sp = range * (2.4 + Math.random());
    const col = prism ? ELEMENT_COLOR[BREATH[Math.floor(Math.random() * 4)]] : ELEMENT_COLOR[el];
    run.particles.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.22, max: 0.22, color: k % 2 ? "#ffffff" : col, size: 1 + (k % 2), kind: "ember" });
  }
}

// Alley Shade: a shadow clone dashes through every marked enemy nearby.
function shadowStrike(run: Run, dmg: number, max: number) {
  const marked = run.enemies.filter((e) => !e.dead && e.mark !== undefined && run.time - e.mark < 4 && (e.x - run.px) ** 2 + (e.y - run.py) ** 2 < 260 * 260).sort((a, b) => ((a.x - run.px) ** 2 + (a.y - run.py) ** 2) - ((b.x - run.px) ** 2 + (b.y - run.py) ** 2) || a.id - b.id).slice(0, max);
  if (!marked.length) return;
  const pts = [{ x: run.px, y: run.py - 14 }];
  for (const e of marked) {
    pts.push({ x: e.x, y: e.y - e.r });
    run.dealDamage(e, dmg, null, { shieldPierce: 0.8, knock: 60, kx: 0, ky: -1 });
    run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.22, max: 0.22, color: "#8a2ad8", size: 26, kind: "slash", angle: Math.atan2(e.y - pts[pts.length - 2].y, e.x - pts[pts.length - 2].x), arc: 2.2 });
    run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#e8d8ff", size: e.r + 5, kind: "cut", angle: Math.random() * 6.28 });
  }
  run.beams.push({ pts, life: 0.22, max: 0.22, color: "#5a1a9a", width: 3 });
  for (let i = 1; i < pts.length; i++) run.particles.push({ x: pts[i].x, y: pts[i].y, vx: 0, vy: -20, life: 0.4, max: 0.4, color: "#8a2ad8", size: 1, kind: "glow" });
  run.sound?.play("throw");
}

// Brawler punch: a short cone with impact stars instead of a blade crescent.
function punch(run: Run, ang: number, range: number, arc: number, dmg: number, knock: number, big: boolean) {
  const x = run.px + Math.cos(ang) * 12, y = run.py - 12 + Math.sin(ang) * 8;
  run.particles.push({ x, y, vx: 0, vy: 0, life: big ? 0.22 : 0.12, max: big ? 0.22 : 0.12, color: run.rage > 0.5 ? "#ff3a3a" : "#ffd25c", size: big ? 30 : 18, kind: "flash" });
  if (big) run.particles.push({ x, y, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#ffffff", size: range, kind: "ring" });
  run.sound?.play(big ? "boom" : "hit");
  run.eachEnemyNear(run.px, run.py - 12, range + 30, (e) => {
    const dx = e.x - run.px, dy = e.y - e.r - (run.py - 12), d = Math.hypot(dx, dy);
    if (d > range + e.r) return;
    let diff = Math.atan2(dy, dx) - ang;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > arc / 2 + 0.2) return;
    run.dealDamage(e, dmg, null, { knock, kx: dx / (d || 1), ky: dy / (d || 1) - (big ? 0.4 : 0), stun: big ? 0.4 : 0, shieldPierce: 0.6 });
    run.burst(e.x, e.y - e.r, big ? "#ffd25c" : "#ffffff", big ? 6 : 3, big ? 140 : 80, "spark");
  });
  run.shake = Math.min(1, run.shake + (big ? 0.25 : 0.06));
  if (big) run.hitStop = Math.max(run.hitStop, 0.03);
}

// Melee arc: hits everything inside the wedge, with a crescent effect.
function slash(run: Run, x: number, y: number, ang: number, arc: number, range: number, dmg: number, evo: boolean) {
  run.particles.push({ x, y, vx: 0, vy: 0, life: 0.24, max: 0.24, color: evo ? "#b8e8ff" : "#fff6e0", size: range * 1.1, kind: "slash", angle: ang, arc });
  run.shake = Math.min(1, run.shake + 0.08);
  run.sound?.play("throw");
  run.smash(x + Math.cos(ang) * range * 0.6, y + 12 + Math.sin(ang) * range * 0.6, range * 0.4);
  run.eachEnemyNear(x, y, range + 30, (e) => {
    const dx = e.x - x, dy = e.y - e.r - y, d = Math.hypot(dx, dy);
    if (d > range + e.r) return;
    let diff = Math.atan2(dy, dx) - ang;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > arc / 2 + 0.15) return;
    run.dealDamage(e, dmg, null, { knock: 150, kx: dx / (d || 1), ky: dy / (d || 1), shieldPierce: 0.5 });
    run.burst(e.x, e.y - e.r, "#fff6e0", 3, 70, "spark");
    if (run.particles.length < 800) run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.2, max: 0.2, color: evo ? "#b8e8ff" : "#ffe8b0", size: e.r + 4, kind: "cut", angle: ang + Math.PI / 2 + (Math.random() - 0.5) * 0.8 });
  });
}

export function updateSkills(run: Run, dt: number) {
  const st = run.stats;
  const px = run.px, py = run.py - 14;
  for (const s of run.skills) {
    s.cd -= dt;
    s.t += dt;
    const def = SKILLS[s.id];
    const dmg = dmgAt(s.id, s.level);
    const evo = s.evo;
    if (s.level >= 7 && ascended(run, s, dmg, dt)) continue;
    switch (s.id) {
      case "snapshot": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 230);
        if (!target) { s.cd = 0.1; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.2;
        run.face = target.x >= run.px ? 1 : -1;
        run.sound?.play("shot");
        if (evo) {
          const t = toward(run, target);
          const base = Math.atan2(t.y, t.x);
          for (let i = -2; i <= 2; i++) { const a = base + i * 0.2; shot(run, "bolt", px + run.face * 8, py, Math.cos(a), Math.sin(a), 330, dmg, "volt", { pierce: 99, r: 6, evo: true, bounce: 6 }); }
          break;
        }
        const count = 1 + Math.floor((s.level - 1) / 2) + st.multi;
        const skip = new Set<number>();
        for (let i = 0; i < count; i++) {
          const e = run.nearest(px, py, 240, skip) ?? target;
          skip.add(e.id);
          const t = toward(run, e);
          shot(run, "bolt", px + run.face * 8, py, t.x, t.y, 300 + s.level * 15, dmg, "volt", { pierce: s.level >= 4 ? 1 : 0, r: 4 + Math.floor(s.level / 2), bounce: s.level });
        }
        run.particles.push({ x: px + run.face * 9, y: py, vx: 0, vy: 0, life: 0.08, max: 0.08, color: "#fffbe0", size: 7, kind: "flash" });
        break;
      }
      case "katana": {
        if (s.cd > 0) break;
        const range = (44 + s.level * 5) * st.area * (evo ? 1.25 : 1);
        const target = run.nearest(px, py, range + 26);
        if (!target) { s.cd = 0.08; break; }
        s.cd = def.cooldown * st.haste;
        s.data[0] = (s.data[0] ?? 0) + 1;
        const spin = s.level >= 5 && s.data[0] % 3 === 0;
        const t = toward(run, target);
        const base = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        run.castT = 0.25;
        const swings = evo ? 3 : s.level >= 3 ? 2 : 1;
        for (let k = 0; k < swings; k++) {
          run.later(k * 0.11, () => {
            const ang = base + (k % 2 ? 0.35 : -0.2);
            slash(run, run.px, run.py - 12, ang, spin ? Math.PI * 2 : 1.7 + s.level * 0.12, range, dmg * (k ? 0.7 : 1), evo);
            if (evo) {
              const w = shot(run, "wave", run.px, run.py - 14, Math.cos(ang), Math.sin(ang), 260, dmg * 0.8, null, { pierce: 999, r: 12, life: 0.9 });
              w.evo = true;
            }
          });
        }
        break;
      }
      case "hellfire": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 240);
        if (!first) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.25;
        run.sound?.play("throw");
        const count = 1 + Math.floor(s.level / 2) + st.multi;
        for (let i = 0; i < count; i++) {
          const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.7;
          const target = i === 0 ? first : run.randomNear(px, py, 240) ?? first;
          shot(run, "orb", px + Math.cos(a) * 10, py - 12, Math.cos(a), Math.sin(a), 90, dmg, "fire", { target, life: 3, r: 5 + (s.level >= 4 ? 1 : 0), evo, bounce: s.level });
        }
        run.particles.push({ x: px, y: py - 14, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#ff6a2a", size: 16, kind: "flash" });
        break;
      }
      case "bassdrop": {
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        s.data[0] = (s.data[0] ?? 0) + 1;
        const drop = evo && s.data[0] % 3 === 0;
        const max = (70 + s.level * 10) * st.area * (drop ? 1.9 : 1);
        const pulse = (delay: number, scale: number) => run.later(delay, () => {
          run.ring(run.px, run.py - 4, max * scale, drop ? 260 : 210, dmg * (drop ? 2.2 : 1) * scale, "toxic", drop ? "#c8ff6a" : "#8cf05a", { knock: drop ? 260 : 150, width: drop ? 10 : 5 + s.level, stun: drop ? 1.2 : 0, poison: s.level >= 5, smash: true, big: drop });
          run.sound?.play(drop ? "boom" : "zap");
          if (drop) { run.shake = Math.min(1, run.shake + 0.6); run.hitStop = 0.06; }
        });
        pulse(0, 1);
        if (s.level >= 3) pulse(0.22, 0.75);
        run.castT = 0.3;
        break;
      }
      case "duckarmy": {
        if (evo) {
          s.data[0] = (s.data[0] ?? 0) - dt;
          if (s.data[0] <= 0) {
            s.data[0] = 6 * st.haste;
            const tgt = run.nearest(px, py, 260);
            const t = tgt ? toward(run, tgt) : { x: run.face, y: 0 };
            shot(run, "bigduck", run.px - t.x * 40, run.py - 10 - t.y * 40, t.x, t.y, 150, dmg * 1.6, "frost", { pierce: 999, r: 18, life: 3.2, evo: true });
            run.sound?.play("boss");
          }
        }
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const count = 1 + Math.floor((s.level + 1) / 2) + st.multi + (run.classId === "bunny" ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + s.t;
          shot(run, "duck", run.px + Math.cos(a) * 12, run.py - 4 + Math.sin(a) * 8, Math.cos(a), Math.sin(a), 70, dmg, "frost", { life: 4, r: 6, target: run.randomNear(px, py, 200), evo });
        }
        break;
      }
      case "seedgun": {
        if (evo) {
          // Turrets: [x, y, life, cooldown] quadruples.
          s.data[0] = (s.data[0] ?? 3) - dt;
          if (s.data[0] <= 0 && s.data.length < 1 + 4 * 3) { s.data[0] = 7 * st.haste; s.data.push(run.px + run.face * 14, run.py, 12, 0); }
          for (let i = 1; i < s.data.length; i += 4) {
            s.data[i + 2] -= dt;
            s.data[i + 3] -= dt;
            if (s.data[i + 3] <= 0) {
              const e = run.nearest(s.data[i], s.data[i + 1] - 10, 200);
              if (e) {
                s.data[i + 3] = 0.16;
                const dx = e.x - s.data[i], dy = e.y - e.r - (s.data[i + 1] - 12), d = Math.hypot(dx, dy) || 1;
                shot(run, "seed", s.data[i], s.data[i + 1] - 12, dx / d + (run.rng.next() - 0.5) * 0.1, dy / d, 360, dmg, null, { r: 3, life: 0.8 });
              }
            }
          }
          for (let i = s.data.length - 4; i >= 1; i -= 4) if (s.data[i + 2] <= 0) s.data.splice(i, 4);
        }
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 210);
        if (!target) { s.cd = 0.1; break; }
        s.cd = def.cooldown * st.haste * (s.level >= 2 ? 0.85 : 1);
        run.face = target.x >= run.px ? 1 : -1;
        run.castT = 0.15;
        const t = toward(run, target);
        const spread = s.level >= 3 ? 1 + Math.floor((s.level - 1) / 2) + st.multi : 1 + st.multi;
        for (let i = 0; i < spread; i++) {
          const a = Math.atan2(t.y, t.x) + (i - (spread - 1) / 2) * 0.12 + (run.rng.next() - 0.5) * 0.08;
          shot(run, "seed", px + run.face * 10, py + 2, Math.cos(a), Math.sin(a), 360, dmg, null, { r: 3, life: 0.8, pierce: s.level >= 4 ? 1 : 0 });
        }
        run.sound?.play("shot");
        break;
      }
      // ---- exclusive finds for the original six
      // ---- Alley Cat
      case "coinflip": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 240);
        if (!first) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.3;
        const base = Math.atan2(toward(run, first).y, toward(run, first).x);
        for (const off of evo ? [-0.35, 0, 0.35] : [0]) {
          const a = base + off;
          shot(run, "coin", px, py - 6, Math.cos(a), Math.sin(a), 300, dmg, "volt", { r: 5, ricochet: 2 + s.level + st.multi, evo, life: 2 });
        }
        run.sound?.play("coin");
        break;
      }
      case "bounty": {
        if (s.cd > 0) break;
        const near = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.structure && (e.x - px) ** 2 + (e.y - py) ** 2 < 260 * 260).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, evo ? 3 : 1);
        if (!near.length) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.3;
        for (const e of near) {
          e.mark = run.time;
          run.telegraphs.push({ x: e.x, y: e.y, r: e.r + 10, t: 0, max: 1, color: "#ffd25c" });
          run.later(1, () => {
            if (e.dead) return;
            run.dealDamage(e, dmg, "volt", { shieldPierce: 0.5 });
            run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#fff6c0", size: 30, kind: "flash" });
            if (e.dead) run.drop("caps", e.x, e.y, 1 + s.level);
          });
        }
        break;
      }
      case "quickdraw": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 300);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.45;
        run.hitStop = Math.max(run.hitStop, 0.12);
        const t = toward(run, target), base = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        for (const off of evo ? [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5] : [0]) shot(run, "bolt", px + run.face * 8, py, Math.cos(base + off), Math.sin(base + off), 620, dmg, "volt", { pierce: 99, r: 7, evo: true, life: 0.9 });
        run.sound?.play("zap");
        break;
      }
      // ---- Ronin
      case "sakura": {
        // data[0]: time left spinning, data[1]: tick timer.
        if (s.data[0] > 0) {
          s.data[0] -= dt; s.data[1] -= dt;
          const rad = (evo ? 82 : 56) * st.area;
          if (s.data[1] <= 0) {
            s.data[1] = 0.15;
            run.eachEnemyNear(run.px, run.py, rad, (e) => { if (Math.hypot(e.x - run.px, e.y - run.py) < rad + e.r) run.dealDamage(e, dmg, null, { knock: 30, kx: Math.sign(e.x - run.px) || 1, ky: 0 }); });
            run.castT = Math.max(run.castT, 0.16);
          }
          if (run.particles.length < 800) for (let k = 0; k < 3; k++) { const a = run.time * 9 + k * 2.1, r = rad * (0.4 + Math.random() * 0.6); run.particles.push({ x: run.px + Math.cos(a) * r, y: run.py - 8 + Math.sin(a) * r * 0.7, vx: -Math.sin(a) * 60, vy: Math.cos(a) * 40, life: 0.4, max: 0.4, color: k % 2 ? "#ffd0e0" : "#ff8ab0", size: 2, kind: "spark" }); }
          break;
        }
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 90)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        s.data[0] = (1 + s.level * 0.1) * (evo ? 2 : 1); s.data[1] = 0;
        break;
      }
      case "windstep": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 150);
        if (!target) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), x0 = run.px, y0 = run.py;
        run.dashX = t.x; run.dashY = t.y; run.dashT = 0.18; run.iframes = Math.max(run.iframes, 0.25);
        const cut = () => {
          const len = 170, ux = t.x, uy = t.y;
          run.eachEnemyNear(x0 + ux * len / 2, y0 + uy * len / 2, len / 2 + 24, (e) => {
            const along = (e.x - x0) * ux + (e.y - y0) * uy, side = Math.abs((e.x - x0) * uy - (e.y - y0) * ux);
            if (along > -10 && along < len && side < 22 + e.r) run.dealDamage(e, dmg, null, { shieldPierce: 0.5, knock: 60, kx: ux, ky: uy });
          });
          run.particles.push({ x: x0 + ux * 85, y: y0 - 12 + uy * 85, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#e8f4ff", size: 80, kind: "slash", angle: Math.atan2(uy, ux), arc: 0.25 });
        };
        cut();
        if (evo) run.later(0.5, cut);
        run.sound?.play("dash");
        break;
      }
      case "crescent": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 260);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.3;
        const t = toward(run, target);
        for (const k of evo ? [1, -1] : [1]) shot(run, "wave", px, py, t.x * k, t.y * k, 300, dmg, "frost", { pierce: 99, r: 12 * st.area, life: 1.1, evo });
        run.sound?.play("throw");
        break;
      }
      case "fanhammer": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 240)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = 6 + s.level + st.multi;
        for (let i = 0; i < n; i++) run.later(i * 0.05, () => {
          const e = run.randomNear(run.px, run.py, 240);
          if (!e) return;
          const t = toward(run, e);
          run.face = t.x >= 0 ? 1 : -1;
          shot(run, "bolt", run.px + run.face * 8, run.py - 14, t.x + (run.rng.next() - 0.5) * 0.08, t.y, 420, dmg, "volt", { pierce: 1, r: 5, bounce: s.level, evo, ricochet: evo ? 3 : 0 });
          run.sound?.play("shot");
        });
        run.castT = 0.4;
        break;
      }
      case "iaido": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 260);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.35;
        const t = toward(run, target), ang = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        // Stillness first: a thin warning line, then the cut.
        run.telegraphs.push({ x: run.px, y: run.py - 12, r: 4, t: 0, max: 0.3, color: "#e8eef6", line: { dx: Math.cos(ang), dy: Math.sin(ang), len: 420, w: 4 } });
        run.later(0.3, () => {
          for (const a of evo ? [ang - 0.5, ang + 0.5] : [ang]) {
            const x0 = run.px - Math.cos(a) * 60, y0 = run.py - 12 - Math.sin(a) * 60, len = 480, ux = Math.cos(a), uy = Math.sin(a);
            run.eachEnemyNear(x0 + ux * len / 2, y0 + uy * len / 2, len / 2 + 20, (e) => {
              const along = (e.x - x0) * ux + (e.y - e.r - y0) * uy;
              if (along < 0 || along > len) return;
              if (Math.abs((e.x - x0) * -uy + (e.y - e.r - y0) * ux) > 12 + e.r) return;
              run.dealDamage(e, dmg, null, { shieldPierce: 1, knock: 140, kx: -uy, ky: ux });
              run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#e8eef6", size: e.r + 6, kind: "cut", angle: a });
            });
            run.beams.push({ pts: [{ x: x0, y: y0 }, { x: x0 + ux * len, y: y0 + uy * len }], life: 0.3, max: 0.3, color: "#9ae8ff", width: 4 });
          }
          run.shake = Math.min(1, run.shake + 0.5);
          run.hitStop = Math.max(run.hitStop, 0.06);
          run.sound?.play("throw");
        });
        break;
      }
      case "hellmouth": {
        if (s.cd > 0) break;
        const first = run.randomNear(px, py, 220);
        if (!first) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const pits = evo ? 3 : 1;
        for (let i = 0; i < pits; i++) {
          const e = i === 0 ? first : run.randomNear(px, py, 220) ?? first;
          const x = e.x, y = e.y, r = (30 + s.level * 4) * st.area;
          run.zones.push({ kind: "lava", x, y, r, dps: dmg * 0.5, el: "fire", t: 0, life: 3 * st.duration, tick: 0, hostile: false, evo: true, lv: s.level });
          for (let k = 0; k < 4; k++) run.later(0.25 + k * 0.45, () => run.explode(x + run.rng.range(-r, r) * 0.5, y + run.rng.range(-r, r) * 0.35, r * 0.75, dmg * 1.5, "fire", false));
        }
        run.castT = 0.3;
        break;
      }
      case "feedback": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 200)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const spots = evo ? [[run.px, run.py], [run.px + run.rng.range(-90, 90), run.py + run.rng.range(-60, 60)]] : [[run.px, run.py]];
        // Speakers: [x, y, born] triples, drawn by the renderer while they play.
        s.data.length = 0;
        for (const [x, y] of spots) {
          s.data.push(x, y, run.time);
          for (let k = 0; k < (evo ? 6 : 4); k++) run.later(k * 0.5, () => {
            run.ring(x, y - 4, (90 + s.level * 12) * st.area, 260, dmg, "toxic", "#8cf05a", { knock: 160, width: 6, poison: true, smash: true });
            run.sound?.play("zap");
          });
        }
        break;
      }
      case "pielauncher": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 220)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = 1 + Math.floor(s.level / 2) + (evo ? 2 : 0) + st.multi;
        for (let i = 0; i < n; i++) {
          const e = run.randomNear(px, py, 220);
          const tx = e ? e.x : px + run.rng.range(-90, 90), ty = e ? e.y : run.py + run.rng.range(-60, 60);
          run.shots.push({ kind: "pie", x: px, y: py, vx: 0, vy: 0, r: 5, damage: dmg, el: null, life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: px, sy: py, tx, ty, flight: 0.5 + i * 0.06, evo });
        }
        run.sound?.play("throw");
        break;
      }
      // ---- dog
      case "fetch": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 230);
        if (!target) { s.cd = 0.1; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.2;
        const balls = (evo ? 2 : 1) + st.multi;
        for (let i = 0; i < balls; i++) {
          const e = i === 0 ? target : run.randomNear(px, py, 230) ?? target, t = toward(run, e);
          shot(run, "ball", px, py, t.x, t.y, 340, dmg, null, { r: 5, life: 1.2, bounce: 2 + Math.min(6, s.level) + (evo ? 1 : 0), evo });
        }
        run.sound?.play("throw");
        break;
      }
      case "bark": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 120);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), ang = Math.atan2(t.y, t.x), range = (95 + s.level * 8) * st.area, arc = evo ? Math.PI * 2 : 1.7;
        run.face = t.x >= 0 ? 1 : -1;
        run.castT = 0.3;
        run.eachEnemyNear(run.px, run.py - 12, range + 20, (e) => {
          const dx = e.x - run.px, dy = e.y - (run.py - 12), d = Math.hypot(dx, dy);
          if (d > range + e.r) return;
          let diff = Math.atan2(dy, dx) - ang;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) > arc / 2 + 0.1) return;
          run.dealDamage(e, dmg, null, { knock: 380, kx: dx / (d || 1), ky: dy / (d || 1), stun: 0.6 + s.level * 0.1 });
        });
        for (let k = 0; k < 3; k++) run.later(k * 0.07, () => run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#ffe08a", size: range * (0.5 + k * 0.25), kind: "slash", angle: ang, arc: Math.min(arc, 5.6) }));
        run.particles.push({ x: run.px + Math.cos(ang) * 20, y: run.py - 30, vx: 0, vy: -30, life: 0.7, max: 0.7, color: "#ffe08a", size: 1, kind: "text", text: evo ? "AWOOOO!" : "WOOF!", big: true });
        if (evo) for (let i = 0; i < 2; i++) run.allies.push({ id: run.nextId++, kind: "chihuahua", x: run.px + (i ? 14 : -14), y: run.py + 4, r: 5, life: 6, max: 6, cd: 0.3, dmg: dmg * 0.8, boom: false, target: null, retarget: 0, face: 1, t: 0, pet: true });
        run.shake = Math.min(1, run.shake + 0.3);
        run.sound?.play("boom");
        break;
      }
      // ---- human
      case "knives": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 240);
        if (!target) { s.cd = 0.1; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), base = Math.atan2(t.y, t.x), n = 2 + Math.floor(s.level / 2) + st.multi + (evo ? 2 : 0);
        run.face = t.x >= 0 ? 1 : -1;
        run.castT = 0.2;
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.12; shot(run, "knife", px, py, Math.cos(a), Math.sin(a), 420, dmg, null, { pierce: 2 + Math.floor(s.level / 2), r: 4, life: 0.9, bounce: s.level }); }
        run.sound?.play("throw");
        s.data[0] = (s.data[0] ?? 0) + 1;
        if (evo || s.data[0] % 3 === 0) run.later(0.18, () => shadowStrike(run, dmg * 3, 4 + s.level));
        break;
      }
      case "smokebomb": {
        if (run.dashT <= 0) { s.data[0] = 0; break; }
        if (s.data[0]) break;
        s.data[0] = 1;
        run.zones.push({ kind: "smoke", x: run.px, y: run.py, r: (34 + s.level * 5) * st.area, dps: dmg, el: null, t: 0, life: (2 + s.level * 0.3) * st.duration, tick: 0, hostile: false });
        run.critT = 1 + s.level * 0.25;
        if (evo) run.iframes = Math.max(run.iframes, 1);
        break;
      }
      // ---- dragon
      case "breath": {
        const range = (64 + s.level * 8) * st.area * (evo ? 1.15 : 1);
        const target = run.nearest(px, py, range + 16);
        if (!target || s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), ang = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        run.castT = 0.15;
        const arc = (evo ? 1.1 : 0.75) + s.level * 0.04;
        breathCone(run, ang, range, arc, dmg, evo);
        s.data[0] = ang; s.data[1] = run.time; s.data[2] = range; s.data[3] = arc;
        break;
      }
      case "wingbeat": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 110)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const R = (100 + s.level * 12) * st.area;
        run.ring(run.px, run.py - 4, R, 440, dmg, null, "#d8f0ff", { knock: 360, width: 7, big: evo });
        for (const sh of run.shots) if (sh.hostile && Math.hypot(sh.x - run.px, sh.y - run.py) < R) { sh.life = 0; run.burst(sh.x, sh.y, "#d8f0ff", 3, 60, "spark"); }
        if (evo) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + s.t; const w = shot(run, "wave", run.px, run.py - 14, Math.cos(a), Math.sin(a), 200, dmg * 1.2, null, { pierce: 999, r: 12, life: 1.1 }); w.evo = true; }
        run.sound?.play("throw");
        break;
      }
      // ---- zombie
      case "lantern": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 230);
        if (!first) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.25;
        const count = 1 + Math.floor(s.level / 2) + st.multi;
        for (let i = 0; i < count; i++) {
          const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.6;
          shot(run, "soul", px, py, Math.cos(a), Math.sin(a), 80, dmg, "toxic", { target: i === 0 ? first : run.randomNear(px, py, 230) ?? first, life: 3, r: 5, evo });
        }
        run.sound?.play("zap");
        break;
      }
      case "gravehands": {
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const n = 1 + Math.floor(s.level / 2) + (evo ? 2 : 0);
        for (let i = 0; i < n; i++) {
          const e = run.randomNear(px, py, 220);
          if (!e) continue;
          run.zones.push({ kind: "hands", x: e.x, y: e.y, r: (26 + s.level * 3) * st.area * (evo ? 1.4 : 1), dps: dmg, el: "toxic", t: 0, life: 1.6 * st.duration, tick: 0, hostile: false, evo });
          run.burst(e.x, e.y, "#6a5a4a", 8, 60, "shard");
        }
        break;
      }
      // ---- bull
      case "fists": {
        if (s.cd > 0) break;
        const reach = (26 + s.level * 2) * st.area;
        const target = run.nearest(px, py, reach + 26);
        if (!target) { s.cd = 0.06; break; }
        s.cd = def.cooldown * st.haste;
        const hit = (s.data[0] = (s.data[0] ?? 0) + 1) % 3;
        const t = toward(run, target), ang = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        run.castT = 0.2;
        punch(run, ang, hit === 0 ? reach * 1.4 : reach, hit === 0 ? 1.9 : 1.1 + (s.level >= 4 ? 0.3 : 0), dmg * (hit === 0 ? 2 : 1), hit === 0 ? 300 : 110, hit === 0);
        if (hit === 0 && (evo || run.ultT > 0 && run.classId === "bull")) {
          run.ring(run.px, run.py - 4, 110 * st.area, 360, dmg * 1.4, null, "#ff6a4a", { knock: 260, width: 8, stun: 0.4, big: true });
          run.shake = Math.min(1, run.shake + 0.4);
        }
        break;
      }
      case "horncharge": {
        if (run.dashT <= 0) { if (s.data[0]) { s.data[0] = 0; if (evo) { run.ring(run.px, run.py - 4, 120 * st.area, 380, dmg, null, "#e8d8b0", { knock: 280, width: 9, stun: 0.5, big: true }); run.rage = Math.min(1, run.rage + 0.2); } } break; }
        s.data[0] = 1;
        const hits = memo(s);
        run.eachEnemyNear(run.px, run.py - 6, 26, (e) => {
          if (Math.hypot(e.x - run.px, e.y - run.py) > 18 + e.r) return;
          if (run.time - (hits.get(e.id) ?? -9) < 0.5) return;
          hits.set(e.id, run.time);
          run.dealDamage(e, dmg, null, { knock: 320, kx: run.dashX, ky: run.dashY - 0.3, stun: 0.6, shieldPierce: 0.5 });
          run.burst(e.x, e.y - e.r, "#f0ece0", 6, 110, "spark");
          run.shake = Math.min(1, run.shake + 0.15);
        });
        if (Math.random() < 0.8) run.particles.push({ x: run.px - run.dashX * 10, y: run.py, vx: -run.dashX * 30, vy: -10, life: 0.4, max: 0.4, color: "#a89070", size: 3, kind: "smoke" });
        if (hits.size > 400) hits.clear();
        break;
      }
      // ---- alien
      case "singularity": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 240);
        if (!first) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.3;
        run.sound?.play("throw");
        // At most 4 wells at once (6 evolved): stacked multi-shot used to bury the screen in black holes.
        const live = run.shots.filter((q) => q.kind === "grav" && !q.hostile).length;
        const count = Math.min(1 + Math.floor((s.level - 1) / 2) + st.multi, Math.max(0, (evo ? 6 : 4) - live));
        for (let i = 0; i < count; i++) {
          const e = i === 0 ? first : run.randomNear(px, py, 240) ?? first;
          run.shots.push({ kind: "grav", x: px, y: py, vx: 0, vy: 0, r: (38 + s.level * 4) * st.area * (evo ? 1.2 : 1), damage: dmg, el: "volt", life: 1.5, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: px, sy: py, tx: e.x, ty: e.y, flight: 0.4 + i * 0.06, evo });
        }
        break;
      }
      case "abduction": {
        if (s.cd > 0) break;
        // Lift the biggest regular enemies nearby.
        const n = (s.level >= 3 ? 2 : 1) + (evo ? 1 : 0);
        const picks = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.boss && !e.def.structure && (e.x - px) ** 2 + (e.y - py) ** 2 < 230 * 230).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, n);
        if (!picks.length) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        s.data.length = 0;
        for (const e of picks) {
          e.stun = Math.max(e.stun, 1.1);
          s.data.push(e.id);
          for (let k = 0; k < 4; k++) run.later(k * 0.25, () => { if (!e.dead) run.dealDamage(e, dmg * 0.4, "volt", { noCrit: k < 3 }); });
          run.later(1.05, () => {
            const x = e.x, y = e.y, r = (34 + s.level * 4) * st.area * (evo ? 1.3 : 1);
            run.explodeFx(x, y, r, "volt");
            run.eachEnemyNear(x, y, r + 16, (o) => {
              const d = Math.hypot(o.x - x, o.y - y);
              if (d > r + o.r) return;
              run.dealDamage(o, dmg * 2, "volt", { knock: evo ? -120 : 120, kx: (o.x - x) / (d || 1), ky: (o.y - y) / (d || 1), stun: 0.5 });
            });
            run.shake = Math.min(1, run.shake + 0.4);
          });
        }
        s.t = 0;
        run.sound?.play("zap");
        break;
      }
      // ---- fusions
      case "burningman": {
        const r = 46 * st.area;
        for (let k = 0; k < 3; k++) if (run.particles.length < 850) run.particles.push({ x: run.px + (Math.random() - 0.5) * r * 1.8, y: run.py - Math.random() * 30, vx: (Math.random() - 0.5) * 20, vy: -50 - Math.random() * 60, life: 0.7, max: 0.7, color: ["#ff4fd8", "#ffd0f4", "#b02ae0", "#ffffff"][Math.floor(Math.random() * 4)], size: 1 + Math.floor(Math.random() * 3), kind: "ember" });
        s.data[1] = (s.data[1] ?? 0) - dt;
        if (s.data[1] <= 0 && (run.moving || run.dashT > 0)) {
          s.data[1] = 0.15;
          run.zones.push({ kind: "lava", x: run.px, y: run.py - 2, r: 14 * st.area, dps: dmg * 0.6, el: "fire", t: 0, life: 2.4 * st.duration, tick: 0, hostile: false, evo: true });
        }
        if (s.cd > 0) break;
        s.cd = 0.3;
        run.eachEnemyNear(run.px, run.py, r + 10, (e) => {
          const d = Math.hypot(e.x - run.px, e.y - run.py);
          if (d > r + e.r * 0.5) return;
          run.dealDamage(e, dmg * 0.5, "fire", { burn: dmg * 0.2, knock: 30, kx: (e.x - run.px) / (d || 1), ky: (e.y - run.py) / (d || 1) });
        });
        s.data[2] = (s.data[2] ?? 0) + 1;
        if (s.data[2] % 10 === 0) {
          run.ring(run.px, run.py - 4, 150 * st.area, 260, dmg * 1.5, "fire", "#ff8a3a", { knock: 200, width: 9, big: true });
          run.sound?.play("boom");
        }
        break;
      }
      case "thunderdome": {
        const n = 6 + st.multi, R = 80 * st.area;
        const hits = memo(s);
        const pts: { x: number; y: number }[] = [];
        s.data.length = 0;
        for (let i = 0; i < n; i++) {
          const a = s.t * 1.1 + (i / n) * Math.PI * 2;
          const x = run.px + Math.cos(a) * R, y = run.py - 12 + Math.sin(a) * R * 0.75;
          s.data.push(x, y);
          pts.push({ x, y });
        }
        if (s.cd > 0) break;
        s.cd = 0.1;
        run.beams.push({ pts: [...pts, pts[0]], life: 0.12, max: 0.12, color: "#e8d8ff", width: 2, jag: 5 });
        for (let i = 0; i < n; i++) {
          const a = pts[i], b = pts[(i + 1) % n];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
          run.eachEnemyNear((a.x + b.x) / 2, (a.y + b.y) / 2, len / 2 + 20, (e) => {
            const rx = e.x - a.x, ry = e.y - e.r - a.y, along = Math.max(0, Math.min(len, rx * ux + ry * uy));
            if (Math.hypot(rx - ux * along, ry - uy * along) > 8 + e.r) return;
            if (run.time - (hits.get(e.id) ?? -9) < 0.35) return;
            hits.set(e.id, run.time);
            const d = Math.hypot(e.x - run.px, e.y - run.py) || 1;
            run.dealDamage(e, dmg, "volt", { stun: 0.25, knock: 90, kx: (e.x - run.px) / d, ky: (e.y - run.py) / d });
          });
        }
        // Every 1.2 s each node also zaps the nearest enemy outside.
        const zap = (hits.get(-1) ?? 0) + 0.1;
        hits.set(-1, zap >= 1.2 ? 0 : zap);
        if (zap >= 1.2) {
          for (const p of pts) {
            const e = run.nearest(p.x, p.y, 120, undefined, false);
            if (!e) continue;
            run.beams.push({ pts: [p, { x: e.x, y: e.y - e.r }], life: 0.18, max: 0.18, color: ELEMENT_COLOR.volt, width: 2, jag: 6 });
            run.dealDamage(e, dmg * 0.8, "volt", { stun: 0.2 });
          }
          run.sound?.play("zap");
        }
        if (hits.size > 600) hits.clear();
        break;
      }
      case "blizzard": {
        const n = 4 + st.multi, R = 62 * st.area;
        const hits = memo(s);
        const fire = s.cd <= 0;
        if (fire) s.cd = def.cooldown * st.haste;
        s.data.length = 0;
        for (let i = 0; i < n; i++) {
          const a = s.t * 2.4 + (i / n) * Math.PI * 2;
          const ox = run.px + Math.cos(a) * R, oy = run.py - 10 + Math.sin(a) * R * 0.75;
          s.data.push(ox, oy);
          run.eachEnemyNear(ox, oy + 8, 30, (e) => {
            if (Math.hypot(e.x - ox, e.y - e.r - oy) > e.r + 11) return;
            if (run.time - (hits.get(e.id) ?? -9) < 0.5) return;
            hits.set(e.id, run.time);
            run.dealDamage(e, dmg * 1.4, "frost", { knock: 70, kx: Math.cos(a), ky: Math.sin(a), slow: 0.45, slowT: 1.5, freeze: 0.7 });
          });
          if (fire) shot(run, "shard", ox, oy, Math.cos(a), Math.sin(a), 220, dmg * 0.6, "frost", { pierce: 2, evo: true });
        }
        if (hits.size > 600) hits.clear();
        break;
      }
      case "biohazard": {
        if (s.cd > 0) break;
        s.cd = def.cooldown;
        const k = (s.data[0] = (s.data[0] ?? 0) + 1);
        for (let arm = 0; arm < 3; arm++) {
          const a = k * 0.35 + (arm * Math.PI * 2) / 3, d = (30 + ((k * 7) % 110)) * st.area;
          run.zones.push({ kind: "cloud", x: run.px + Math.cos(a) * d, y: run.py - 4 + Math.sin(a) * d * 0.75, r: 16 * st.area, dps: dmg * 0.5, el: "toxic", t: 0, life: 1.6 * st.duration, tick: 0.05, hostile: false });
        }
        if (k % 8 === 0) {
          const e = run.randomNear(px, py, 200);
          const tx = e ? e.x : px + run.rng.range(-150, 150), ty = e ? e.y : py + run.rng.range(-110, 110);
          run.shots.push({ kind: "bomb", x: tx, y: ty - 160, vx: 0, vy: 0, r: 6, damage: dmg * 2, el: "toxic", life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: tx, sy: ty - 160, tx, ty, flight: 0.5 });
        }
        break;
      }
      case "molotov": {
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const count = 1 + Math.floor(s.level / 3) + st.multi;
        run.sound?.play("throw");
        for (let i = 0; i < count; i++) {
          const e = run.randomNear(px, py, 190);
          const tx = e ? e.x : px + run.rng.range(-90, 90), ty = e ? e.y : py + run.rng.range(-60, 60);
          lob(run, "bottle", tx, ty, dmg, 0.55 + i * 0.08);
        }
        break;
      }
      case "fireworks": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 260);
        if (!first) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const count = 1 + Math.floor(s.level / 2) + st.multi;
        run.sound?.play("throw");
        for (let i = 0; i < count; i++) {
          const target = run.randomNear(px, py, 260) ?? first;
          const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.5;
          shot(run, "rocket", px, py - 4, Math.cos(a), Math.sin(a), 80, dmg, "fire", { target, life: 3, r: 4, evo, bounce: s.level });
        }
        break;
      }
      case "hottrail": {
        if (!run.moving && run.dashT <= 0) break;
        if (s.cd > 0) break;
        s.cd = 0.12;
        run.zones.push({ kind: "fire", x: run.px, y: run.py - 2, r: (8 + s.level * 1.2) * st.area * (evo ? 1.3 : 1), dps: dmg, el: "fire", t: 0, life: (1.4 + s.level * 0.25) * st.duration, tick: 0, hostile: false, lv: s.level });
        break;
      }
      case "shards": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 220);
        if (!target && !evo) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        run.sound?.play("shot");
        if (evo) {
          const n = 16 + st.multi * 2;
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + s.t; shot(run, "shard", px, py, Math.cos(a), Math.sin(a), 230, dmg, "frost", { pierce: 2, evo: true, bounce: 6 }); }
          break;
        }
        const t = toward(run, target!);
        const base = Math.atan2(t.y, t.x), n = 2 + s.level + st.multi;
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.14; shot(run, "shard", px, py, Math.cos(a), Math.sin(a), 240, dmg, "frost", { pierce: 1, bounce: s.level }); }
        break;
      }
      case "coldshoulder": {
        const r = (40 + s.level * 3) * st.area * (evo ? 1.25 : 1);
        s.data[0] = r;
        if (s.cd > 0) break;
        s.cd = 0.5;
        const slow = 0.2 + s.level * 0.05;
        const freeze = evo && (s.data[1] = (s.data[1] ?? 0) + 1) % 8 === 0;
        run.eachEnemyNear(run.px, run.py, r + 10, (e) => {
          if (Math.hypot(e.x - run.px, e.y - run.py) > r + e.r * 0.5) return;
          run.dealDamage(e, dmg * 0.5, "frost", { slow, slowT: 0.8, freeze: freeze ? 1.4 : 0, noCrit: true, quiet: !e.def.boss });
        });
        if (freeze) { run.particles.push({ x: run.px, y: run.py - 8, vx: 0, vy: 0, life: 0.4, max: 0.4, color: ELEMENT_COLOR.frost, size: r, kind: "ring" }); run.sound?.play("break"); }
        break;
      }
      case "snowglobe": {
        const n = (1 + Math.ceil(s.level / 2) + st.multi + (run.classId === "bunny" ? 1 : 0)) * (evo ? 2 : 1);
        const radius = (evo ? 50 : 36) * st.area;
        const hits = memo(s);
        s.data.length = 0;
        for (let i = 0; i < n; i++) {
          const a = s.t * (evo ? 3.6 : 3) + (i / n) * Math.PI * 2;
          const ox = run.px + Math.cos(a) * radius, oy = run.py - 10 + Math.sin(a) * radius * 0.75;
          s.data.push(ox, oy);
          run.eachEnemyNear(ox, oy + 8, 24, (e) => {
            if (Math.hypot(e.x - ox, e.y - e.r - oy) > e.r + 6) return;
            const last = hits.get(e.id) ?? -9;
            if (run.time - last < 0.45) return;
            hits.set(e.id, run.time);
            run.dealDamage(e, dmg, "frost", { knock: 50, kx: Math.cos(a + Math.PI / 2), ky: Math.sin(a + Math.PI / 2), slow: 0.3, slowT: 1 });
            if (evo && run.rng.chance(0.25)) run.zones.push({ kind: "frost", x: e.x, y: e.y, r: 14, dps: dmg * 0.3, el: "frost", t: 0, life: 1.5, tick: 0, hostile: false });
          });
        }
        if (hits.size > 600) hits.clear();
        break;
      }
      case "livewire": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 200);
        if (!first) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        run.sound?.play("zap");
        const jumps = 2 + s.level + st.multi;
        const chain = (from: { x: number; y: number }, start: Enemy, left: number, seen: Set<number>) => {
          let cur: Enemy | null = start, pts = [{ x: from.x, y: from.y }];
          while (cur && left-- > 0) {
            seen.add(cur.id);
            pts.push({ x: cur.x, y: cur.y - cur.r });
            run.dealDamage(cur, dmg, "volt", { knock: 20, kx: 0, ky: 0, burn: 0 });
            run.particles.push({ x: cur.x, y: cur.y - cur.r, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#c39bff", size: 8 + s.level * 2 + (evo ? 8 : 0), kind: "boom", el: "volt" });
            const nxt = run.nearest(cur.x, cur.y, 95 * st.area, seen, false);
            if (evo && nxt && run.rng.chance(0.35) && left > 1) chain({ x: cur.x, y: cur.y - cur.r }, nxt, Math.floor(left / 2), new Set(seen));
            cur = nxt;
          }
          run.beams.push({ pts, life: 0.24, max: 0.24, color: evo ? "#e8d8ff" : ELEMENT_COLOR.volt, width: 1 + s.level * 0.5 + (evo ? 2 : 0), jag: 4 + s.level + (evo ? 4 : 0) });
          pts = [];
        };
        chain({ x: px, y: py }, first, jumps, new Set());
        break;
      }
      case "neonbeam": {
        const dur = (0.8 + s.level * 0.15) * st.duration;
        if (s.data[0] > 0) {
          // Sweeping.
          s.data[0] -= dt;
          s.data[1] += s.data[2] * dt;
          s.data[3] -= dt;
          const beams = evo ? 3 : 1;
          const len = 150 * st.area;
          for (let b = 0; b < beams; b++) {
            const a = s.data[1] + (b * Math.PI * 2) / beams;
            const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
            run.beams.push({ pts: [{ x: px, y: py }, { x: ex, y: ey }], life: dt * 1.5, max: dt * 1.5, color: "#ff4fd8", width: 3 + s.level * 1.2 + (evo ? 3 : 0), rainbow: evo });
            if (Math.random() < 0.5) run.particles.push({ x: ex, y: ey, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, life: 0.3, max: 0.3, color: evo ? `hsl(${Math.random() * 360} 100% 70%)` : "#ff9ae8", size: 2, kind: "spark" });
            if (s.data[3] <= 0) {
              run.eachEnemyNear((px + ex) / 2, (py + ey) / 2, len / 2 + 20, (e) => {
                const ux = Math.cos(a), uy = Math.sin(a), rx = e.x - px, ry = e.y - e.r - py;
                const along = rx * ux + ry * uy;
                if (along < 0 || along > len) return;
                if (Math.abs(rx * uy - ry * ux) > e.r + 5) return;
                run.dealDamage(e, dmg, "volt", { noCrit: false, quiet: false });
              });
              run.smash(ex, ey, 8);
            }
          }
          if (s.data[3] <= 0) s.data[3] = 0.1;
          break;
        }
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 170);
        if (!target && !evo) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste + dur;
        const t = target ? toward(run, target) : { x: 1, y: 0 };
        s.data[0] = dur;
        s.data[2] = evo ? 2.6 : 1.9 / dur;
        s.data[1] = Math.atan2(t.y, t.x) - (evo ? 0 : 0.95);
        s.data[3] = 0;
        run.sound?.play("zap");
        break;
      }
      case "drones": {
        const n = (1 + Math.ceil(s.level / 2) + st.multi) * (evo ? 2 : 1);
        s.data.length = 0;
        const fire = s.cd <= 0;
        if (fire) s.cd = def.cooldown * st.haste;
        const pos: { x: number; y: number }[] = [];
        for (let i = 0; i < n; i++) {
          const a = s.t * 1.4 + (i / n) * Math.PI * 2;
          const dx = run.px + Math.cos(a) * 30, dy = run.py - 30 + Math.sin(a) * 12;
          s.data.push(dx, dy);
          pos.push({ x: dx, y: dy });
          if (!fire) continue;
          const e = run.nearest(dx, dy, 90 * st.area);
          if (!e) continue;
          run.beams.push({ pts: [{ x: dx, y: dy }, { x: e.x, y: e.y - e.r }], life: 0.14, max: 0.14, color: ELEMENT_COLOR.volt, width: 1 + s.level * 0.3, jag: 3 + s.level });
          run.dealDamage(e, dmg, "volt", { knock: 10, kx: 0, ky: 0 });
        }
        if (fire && pos.length) run.sound?.play("zap");
        if (evo && fire)
          for (let i = 0; i < pos.length; i++) {
            const a = pos[i], b = pos[(i + 1) % pos.length];
            run.beams.push({ pts: [a, b], life: 0.15, max: 0.15, color: "#e8d8ff", width: 2, jag: 5 });
            run.eachEnemyNear((a.x + b.x) / 2, (a.y + b.y) / 2, 40, (e) => {
              const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
              const rx = e.x - a.x, ry = e.y - e.r - a.y, along = rx * ux + ry * uy;
              if (along < 0 || along > len || Math.abs(rx * uy - ry * ux) > e.r + 3) return;
              run.dealDamage(e, dmg * 0.5, "volt", { quiet: true });
            });
          }
        break;
      }
      case "spraycan": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 120);
        s.cd = def.cooldown * st.haste;
        const dirs = evo ? 6 : 1;
        const t = target ? toward(run, target) : { x: run.aimX || run.face, y: run.aimY };
        const base = Math.atan2(t.y, t.x);
        for (let i = 0; i < dirs; i++) {
          const a = base + (i * Math.PI * 2) / dirs;
          const d = 26 * st.area;
          run.zones.push({ kind: "cloud", x: run.px + Math.cos(a) * d, y: run.py - 4 + Math.sin(a) * d * 0.8, r: 18 * st.area, dps: dmg, el: "toxic", t: 0, life: 1.2 * st.duration, tick: 0.05, hostile: false });
        }
        break;
      }
      case "sewerbomb": {
        if (evo) {
          if (s.cd > 0) break;
          s.cd = 0.55 * st.haste;
          const e = run.randomNear(px, py, 180);
          const tx = e ? e.x : px + run.rng.range(-150, 150), ty = e ? e.y : py + run.rng.range(-110, 110);
          run.shots.push({ kind: "bomb", x: tx, y: ty - 160, vx: 0, vy: 0, r: 5, damage: dmg, el: "toxic", life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: tx, sy: ty - 160, tx, ty, flight: 0.5 });
          break;
        }
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const count = 1 + Math.floor(s.level / 3) + st.multi;
        run.sound?.play("throw");
        for (let i = 0; i < count; i++) {
          const e = run.randomNear(px, py, 200);
          const tx = e ? e.x : px + run.rng.range(-100, 100), ty = e ? e.y : py + run.rng.range(-70, 70);
          lob(run, "bomb", tx, ty, dmg, 0.6 + i * 0.1, 6);
        }
        break;
      }
      case "frisbee": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 220);
        if (!first) { s.cd = 0.15; break; }
        s.cd = (evo ? 5.5 : def.cooldown) * st.haste;
        const count = 1 + Math.floor(s.level / 2) + st.multi;
        run.sound?.play("throw");
        const t = toward(run, first);
        const base = Math.atan2(t.y, t.x);
        for (let i = 0; i < count; i++) {
          const a = base + (i - (count - 1) / 2) * 0.45;
          shot(run, "frisbee", px, py, Math.cos(a), Math.sin(a), 250, dmg, "toxic", { pierce: 999, life: evo ? 5 : 2.2, r: 7 + s.level, evo, bounce: s.level + (evo ? 2 : 0) });
        }
        break;
      }
    }
  }
}

// Ascended signature forms (level 7): a different, much larger identity, not just bigger numbers.
function ascended(run: Run, s: OwnedSkill, dmg: number, dt: number): boolean {
  const st = run.stats;
  const px = run.px, py = run.py - 14;
  switch (s.id) {
    case "snapshot": {
      if (s.cd > 0) return true;
      s.cd = 0.5 * st.haste;
      s.data[0] = (s.data[0] ?? 0) + 1;
      const n = 8 + st.multi * 2, spin = s.data[0] * 0.2;
      for (let i = 0; i < n; i++) { const a = spin + (i / n) * Math.PI * 2; shot(run, "bolt", px, py, Math.cos(a), Math.sin(a), 360, dmg, "volt", { pierce: 99, r: 7, evo: true, bounce: 4, life: 1.2 }); }
      run.sound?.play("shot");
      if (s.data[0] % 4 === 0) {
        run.ring(run.px, run.py - 4, 230 * st.area, 520, dmg * 1.4, "volt", "#ffffff", { knock: 160, width: 10, stun: 0.6, big: true });
        run.particles.push({ x: px, y: py, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#ffffff", size: 90, kind: "flash" });
        run.sound?.play("zap");
      }
      return true;
    }
    case "katana": {
      if (s.cd > 0) return true;
      const target = run.nearest(px, py, 220);
      if (!target) { s.cd = 0.1; return true; }
      s.cd = 0.9 * st.haste;
      s.data[0] = (s.data[0] ?? 0) + 1;
      const t = toward(run, target), base = Math.atan2(t.y, t.x), spin = s.data[0] % 2 === 0;
      run.face = t.x >= 0 ? 1 : -1;
      run.castT = 0.3;
      slash(run, run.px, run.py - 12, base, spin ? Math.PI * 2 : 3.4, (spin ? 120 : 150) * st.area, dmg * 1.3, true);
      run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.45, max: 0.45, color: "#fff2c8", size: 170 * st.area, kind: "slash", angle: base, arc: spin ? Math.PI * 2 : 3.4 });
      if (spin) for (let i = 0; i < 6; i++) { const a = base + (i / 6) * Math.PI * 2; const w = shot(run, "wave", run.px, run.py - 14, Math.cos(a), Math.sin(a), 280, dmg * 0.9, null, { pierce: 999, r: 14, life: 1 }); w.evo = true; }
      run.shake = Math.min(1, run.shake + 0.25);
      return true;
    }
    case "hellfire": {
      if (s.cd > 0) return true;
      s.cd = 0.3 * st.haste;
      const e = run.randomNear(px, py, 260);
      const tx = e ? e.x : px + run.rng.range(-180, 180), ty = e ? e.y : run.py + run.rng.range(-120, 120);
      const r = 38 * st.area;
      run.telegraphs.push({ x: tx, y: ty, r, t: 0, max: 0.5, color: "#ff6a2a", drop: "meteor", onDone: () => {
        run.explode(tx, ty, r, dmg * 1.2, "fire", false);
        if (run.rng.chance(0.3)) run.zones.push({ kind: "lava", x: tx, y: ty, r: r * 0.7, dps: dmg * 0.3, el: "fire", t: 0, life: 2.5 * st.duration, tick: 0, hostile: false, evo: true });
      } });
      return true;
    }
    case "bassdrop": {
      if (s.cd > 0) return true;
      s.cd = 1.4 * st.haste;
      s.data[0] = (s.data[0] ?? 0) + 1;
      const quake = (delay: number, max: number) => run.later(delay, () => {
        run.ring(run.px, run.py - 4, max * st.area, 340, dmg * 1.2, "toxic", "#c8ff6a", { knock: 280, width: 14, stun: 0.9, poison: true, smash: true, big: true });
        run.shake = 1;
        run.sound?.play("boom");
      });
      quake(0, 320);
      if (s.data[0] % 3 === 0) quake(0.3, 380);
      run.castT = 0.3;
      return true;
    }
    case "duckarmy": {
      if (s.cd > 0) return true;
      s.cd = 1.6 * st.haste;
      s.data[0] = (s.data[0] ?? 0) + 1;
      const turn = s.data[0] * 0.4;
      for (let i = 0; i < 4; i++) { const a = turn + (i * Math.PI) / 2; shot(run, "bigduck", run.px, run.py - 10, Math.cos(a), Math.sin(a), 170, dmg * 1.4, "frost", { pierce: 999, r: 18, life: 2.6, evo: true }); }
      run.sound?.play("boss");
      return true;
    }
    case "fetch": {
      // Alpha: three balls that explode on every bounce (the extra hounds come from Run.keepPets).
      if (s.cd > 0) return true;
      const target = run.nearest(px, py, 240);
      if (!target) { s.cd = 0.1; return true; }
      s.cd = 0.9 * st.haste;
      for (let i = 0; i < 3; i++) { const e = i === 0 ? target : run.randomNear(px, py, 240) ?? target, t = toward(run, e); shot(run, "ball", px, py, t.x, t.y, 360, dmg, null, { r: 6, life: 1.2, bounce: 9, evo: true }); }
      run.castT = 0.2;
      run.sound?.play("throw");
      return true;
    }
    case "knives": {
      // Eclipse: the volley goes both ways and the clone strikes every time.
      if (s.cd > 0) return true;
      const target = run.nearest(px, py, 260);
      if (!target) { s.cd = 0.1; return true; }
      s.cd = 0.55 * st.haste;
      const t = toward(run, target), base = Math.atan2(t.y, t.x);
      run.face = t.x >= 0 ? 1 : -1;
      run.castT = 0.2;
      for (const side of [0, Math.PI]) for (let i = 0; i < 7; i++) { const a = base + side + (i - 3) * 0.12; shot(run, "knife", px, py, Math.cos(a), Math.sin(a), 440, dmg, null, { pierce: 5, r: 4, life: 0.9, bounce: 7 }); }
      run.later(0.15, () => shadowStrike(run, dmg * 3.5, 12));
      run.sound?.play("throw");
      return true;
    }
    case "breath": {
      // Elder Wyrm: three prismatic cones.
      const range = 140 * st.area;
      const target = run.nearest(px, py, range + 16);
      if (!target || s.cd > 0) return true;
      s.cd = 0.12 * st.haste;
      const t = toward(run, target), ang = Math.atan2(t.y, t.x);
      run.face = t.x >= 0 ? 1 : -1;
      run.castT = 0.15;
      for (const off of [-0.75, 0, 0.75]) breathCone(run, ang + off, range, 1.0, dmg, true);
      s.data[0] = ang; s.data[1] = run.time; s.data[2] = range; s.data[3] = 1.0;
      return true;
    }
    case "lantern": {
      // Lich King: a ring of splitting souls.
      if (s.cd > 0) return true;
      s.cd = 0.7 * st.haste;
      s.data[0] = (s.data[0] ?? 0) + 1;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + s.data[0] * 0.3; shot(run, "soul", px, py, Math.cos(a), Math.sin(a), 110, dmg, "toxic", { life: 3, r: 6, evo: true, bounce: 7 }); }
      run.castT = 0.25;
      run.sound?.play("zap");
      return true;
    }
    case "fists": {
      // Avatar of Rage: the normal combo, plus every punch sends a shockwave wave down the street.
      if (s.cd > 0) return true;
      const target = run.nearest(px, py, 200);
      if (!target) { s.cd = 0.06; return true; }
      s.cd = 0.32 * st.haste;
      const hit = (s.data[0] = (s.data[0] ?? 0) + 1) % 3;
      const t = toward(run, target), ang = Math.atan2(t.y, t.x);
      run.face = t.x >= 0 ? 1 : -1;
      run.castT = 0.2;
      punch(run, ang, 40 * st.area, 1.6, dmg * (hit === 0 ? 2 : 1), hit === 0 ? 320 : 140, hit === 0);
      const w = shot(run, "wave", run.px, run.py - 14, Math.cos(ang), Math.sin(ang), 300, dmg * 0.9, null, { pierce: 999, r: 14, life: 0.8 });
      w.evo = true;
      if (hit === 0) run.ring(run.px, run.py - 4, 140 * st.area, 380, dmg * 1.4, null, "#ff3a3a", { knock: 280, width: 10, stun: 0.4, big: true });
      return true;
    }
    case "singularity": {
      if (s.cd > 0) return true;
      s.cd = 1.6 * st.haste;
      for (let i = 0; i < 3; i++) {
        const e = run.randomNear(px, py, 240);
        const a = (i / 3) * Math.PI * 2 + s.t;
        const tx = e ? e.x : run.px + Math.cos(a) * 110, ty = e ? e.y : run.py + Math.sin(a) * 80;
        // bounce 7 marks an ascended (supernova) well.
        run.shots.push({ kind: "grav", x: px, y: py, vx: 0, vy: 0, r: 90 * st.area, damage: dmg, el: "volt", life: 1.5, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: px, sy: py, tx, ty, flight: 0.35, bounce: 7 });
      }
      return true;
    }
    case "seedgun": {
      s.data[1] = (s.data[1] ?? 0.7) - dt;
      if (s.data[1] <= 0) {
        s.data[1] = 0.7 * st.haste;
        const e = run.randomNear(px, py, 220);
        const tx = e ? e.x : px + run.rng.range(-150, 150), ty = e ? e.y : run.py + run.rng.range(-100, 100);
        run.shots.push({ kind: "bomb", x: tx, y: ty - 170, vx: 0, vy: 0, r: 7, damage: dmg * 6, el: null, life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: tx, sy: ty - 170, tx, ty, flight: 0.45 });
      }
      if (s.cd > 0) return true;
      const target = run.nearest(px, py, 240);
      if (!target) { s.cd = 0.1; return true; }
      s.cd = 0.06 * st.haste;
      const t = toward(run, target), base = Math.atan2(t.y, t.x);
      for (let i = -1; i <= 1; i++) shot(run, "seed", px, py, Math.cos(base + i * 0.16), Math.sin(base + i * 0.16), 380, dmg, null, { r: 3, life: 0.8, pierce: 2 });
      run.face = t.x >= 0 ? 1 : -1;
      run.castT = 0.1;
      return true;
    }
  }
  return false;
}
