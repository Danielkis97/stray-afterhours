import { SKILLS, ELEMENT_COLOR, type SkillId } from "../data/content";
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

// Melee arc: hits everything inside the wedge, with a crescent effect.
function slash(run: Run, x: number, y: number, ang: number, arc: number, range: number, dmg: number, evo: boolean) {
  run.particles.push({ x, y, vx: 0, vy: 0, life: 0.18, max: 0.18, color: evo ? "#b8e8ff" : "#fff6e0", size: range, kind: "slash", angle: ang, arc });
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
        const count = 1 + Math.floor((s.level + 1) / 2) + st.multi + (run.species === "bunny" ? 1 : 0);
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
        run.zones.push({ kind: "fire", x: run.px, y: run.py - 2, r: 9 * st.area * (evo ? 1.3 : 1), dps: dmg, el: "fire", t: 0, life: (1.4 + s.level * 0.25) * st.duration, tick: 0, hostile: false });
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
        const n = (1 + Math.ceil(s.level / 2) + st.multi + (run.species === "bunny" ? 1 : 0)) * (evo ? 2 : 1);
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
