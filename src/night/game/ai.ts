import { ELEMENT_COLOR, type EnemyKind } from "../data/content";
import type { Run } from "./run";
import type { Enemy, Shot } from "./types";

const enemyShot = (run: Run, kind: "bullet" | "net" | "spit" | "coin" | "feather" | "dart" | "sniper", x: number, y: number, dx: number, dy: number, speed: number, damage: number, r = 4) => {
  run.shots.push({ kind, x, y, vx: dx * speed, vy: dy * speed, r, damage, el: null, life: 3, pierce: 0, hit: new Set(), hostile: true, t: 0 });
};
const enemyLob = (run: Run, kind: "bottle" | "shell", x: number, y: number, tx: number, ty: number, damage: number, r: number, flight: number) => {
  run.shots.push({ kind, x, y, vx: 0, vy: 0, r, damage, el: null, life: flight + 1, pierce: 0, hit: new Set(), hostile: true, t: 0, sx: x, sy: y, tx, ty, flight });
  run.telegraphs.push({ x: tx, y: ty, r, t: 0, max: flight, color: kind === "shell" ? "#ff6a3a" : "#8cf05a" });
};

function moveToward(run: Run, e: Enemy, tx: number, ty: number, speed: number, dt: number) {
  let dx = tx - e.x, dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d; dy /= d;
  if (!e.def.flying && d > 40) {
    const f = run.flow.dir(e.x, e.y);
    if (f && !run.col.clearLine(e.x, e.y - 4, tx, ty - 4)) { dx = f.x; dy = f.y; }
  }
  const sx = dx * speed * dt, sy = dy * speed * dt;
  if (e.def.flying) { e.x += sx; e.y += sy; }
  else run.col.move(e, sx, sy, e.r * 0.6);
  if (Math.abs(dx) > 0.2) e.face = dx > 0 ? 1 : -1;
}

export function updateEnemy(run: Run, e: Enemy, dt: number) {
  e.life += dt;
  e.flash -= dt;
  e.anim += dt * (e.def.flying ? 10 : 7);
  if (e.spawn > 0) { e.spawn -= dt; return; }
  // Status effects.
  e.tick -= dt;
  if (e.tick <= 0) {
    e.tick = 0.5;
    if (e.burnT > 0) { run.dealDamage(e, e.burn, "fire", { noCrit: true, quiet: true }); if (run.stats.burnHeal) run.burnHeal(0.15); }
    if (e.poisonT > 0) run.dealDamage(e, e.poison, "toxic", { noCrit: true, quiet: true });
    if (e.dead) return;
  }
  e.burnT -= dt; e.poisonT -= dt; e.slowT -= dt; e.freeze -= dt; e.stun -= dt; e.buff -= dt; e.cd -= dt;
  if (e.burnT > 0 && Math.random() < 0.15) run.particles.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y - e.r * 1.5, vx: 0, vy: -25, life: 0.4, max: 0.4, color: "#ff8a3a", size: 1, kind: "ember" });
  if (e.poisonT > 0 && Math.random() < 0.08) run.particles.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y - e.r * 1.5, vx: 0, vy: -18, life: 0.5, max: 0.5, color: "#8cf05a", size: 1, kind: "spark" });
  // Knockback.
  if (e.vx || e.vy) {
    if (e.def.flying) { e.x += e.vx * dt; e.y += e.vy * dt; }
    else run.col.move(e, e.vx * dt, e.vy * dt, e.r * 0.6);
    e.vx *= Math.pow(0.0015, dt); e.vy *= Math.pow(0.0015, dt);
    if (Math.abs(e.vx) + Math.abs(e.vy) < 2) e.vx = e.vy = 0;
  }
  if (e.freeze > 0 || e.stun > 0) { e.tell = false; return; }
  const slow = e.slowT > 0 ? 1 - e.slow : 1;
  const hype = e.buff > 0 ? 1.25 : 1;
  const speed = e.def.speed * slow * hype * (1 + run.radioBuff.speed) * (1 + Math.min(0.5, run.wave * 0.02));
  const px = run.px, py = run.py;
  const dist = Math.hypot(px - e.x, py - e.y);
  // Far stragglers teleport closer so the pressure stays on.
  if (!e.def.boss && !e.def.structure && dist > 520 && e.kind !== "goldrat" && e.kind !== "bandit") {
    const p = run.spawnPoint();
    e.x = p.x; e.y = p.y;
    return;
  }
  const contact = () => {
    if (dist < e.r + 7 && e.def.damage > 0) run.hurtPlayer(e.def.damage * (e.elite ? 1.6 : 1) * (e.buff > 0 ? 1.2 : 1), e);
  };
  const kind: EnemyKind = e.kind;
  switch (kind) {
    case "rat":
    case "pigeon":
      moveToward(run, e, px + (kind === "pigeon" ? Math.sin(e.life * 3 + e.id) * 30 : 0), py - (kind === "pigeon" ? 4 : 0), speed, dt);
      contact();
      break;
    case "bruiser": {
      const rage = e.hp < e.max * 0.5;
      if (rage && e.state === 0) { e.state = 1; run.particles.push({ x: e.x, y: e.y - 40, vx: 0, vy: -20, life: 0.9, max: 0.9, color: "#ff5a4a", size: 1, kind: "text", text: "ENRAGED", big: true }); }
      moveToward(run, e, px, py, speed * (rage ? 1.7 : 1), dt);
      e.tell = rage && Math.floor(e.life * 6) % 2 === 0;
      contact();
      break;
    }
    case "hound": {
      if (e.state === 0) {
        moveToward(run, e, px, py, speed, dt);
        if (dist < 110 && e.cd <= 0 && run.col.clearLine(e.x, e.y - 4, px, py - 4)) {
          e.state = 1; e.t = 0.5; e.tell = true;
          e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist;
          run.telegraphs.push({ x: e.x, y: e.y, r: 6, t: 0, max: 0.5, color: "#ff5a4a", line: { dx: e.dx, dy: e.dy, len: 130, w: 10 } });
        }
        contact();
      } else if (e.state === 1) {
        e.t -= dt;
        if (e.t <= 0) { e.state = 2; e.t = 0.42; e.tell = false; }
      } else if (e.state === 2) {
        e.t -= dt;
        run.col.move(e, e.dx * speed * 3.6 * dt, e.dy * speed * 3.6 * dt, e.r * 0.6);
        e.face = e.dx > 0 ? 1 : -1;
        contact();
        if (e.t <= 0) { e.state = 3; e.t = 0.7; }
      } else {
        // Panting after a charge: stands still, an easy target.
        e.t -= dt;
        if (e.t <= 0) { e.state = 0; e.cd = 3; }
      }
      break;
    }
    case "slinger": {
      const want = 130;
      if (dist > want + 20) moveToward(run, e, px, py, speed, dt);
      else if (dist < want - 30) moveToward(run, e, e.x * 2 - px, e.y * 2 - py, speed * 0.8, dt);
      e.face = px > e.x ? 1 : -1;
      e.tell = e.cd < 0.35;
      if (e.cd <= 0 && dist < 220) {
        e.cd = 2.6 + run.rng.next();
        enemyLob(run, "bottle", e.x, e.y - 20, px + run.rng.range(-10, 10), py + run.rng.range(-8, 8), e.def.damage, 22, 0.95);
      }
      break;
    }
    case "hypeman": {
      // Stays behind the crowd and buffs everyone around it.
      const want = 150;
      if (dist > want) moveToward(run, e, px, py, speed, dt);
      else if (dist < want - 40) moveToward(run, e, e.x * 2 - px, e.y * 2 - py, speed * 0.7, dt);
      if (e.cd <= 0) {
        e.cd = 0.6;
        run.eachEnemyNear(e.x, e.y, 90, (o) => { if (o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 90) o.buff = 1; });
      }
      contact();
      break;
    }
    case "catcher": {
      if (e.state === 0) {
        if (dist > 120) moveToward(run, e, px, py, speed, dt); else moveToward(run, e, px, py, speed * 0.4, dt);
        if (dist < 170 && e.cd <= 0 && run.col.clearLine(e.x, e.y - 10, px, py - 10)) { e.state = 1; e.t = 0.7; e.tell = true; }
        contact();
      } else {
        e.t -= dt;
        e.face = px > e.x ? 1 : -1;
        if (e.t <= 0) {
          const d = Math.hypot(px - e.x, py - 10 - (e.y - 20)) || 1;
          enemyShot(run, "net", e.x, e.y - 20, (px - e.x) / d, (py - 10 - (e.y - 20)) / d, 170, 0, 7);
          e.state = 0; e.cd = 4; e.tell = false;
        }
      }
      break;
    }
    case "drone": {
      const want = 120;
      const ang = Math.atan2(e.y - py, e.x - px) + dt * 0.6;
      moveToward(run, e, px + Math.cos(ang) * want, py + Math.sin(ang) * want, speed, dt);
      e.tell = e.cd < 0.3;
      if (e.cd <= 0 && dist < 220) {
        e.cd = 2.2;
        const d = Math.hypot(px - e.x, py - 10 - (e.y - 16)) || 1;
        for (let i = -1; i <= 1; i++) {
          const a = Math.atan2((py - 10 - (e.y - 16)) / d, (px - e.x) / d) + i * 0.18;
          enemyShot(run, "bullet", e.x, e.y - 16, Math.cos(a), Math.sin(a), 120, e.def.damage);
        }
      }
      break;
    }
    case "skunk": {
      if (e.state === 0) {
        moveToward(run, e, px, py, speed, dt);
        if (dist < 30) { e.state = 1; e.t = 0.6; run.telegraphs.push({ x: e.x, y: e.y, r: 38, t: 0, max: 0.6, color: "#8cf05a" }); }
      } else {
        e.t -= dt;
        e.tell = Math.floor(e.t * 12) % 2 === 0;
        if (e.t <= 0) {
          run.explode(e.x, e.y, 38, e.def.damage, "toxic", true);
          run.zones.push({ kind: "acid", x: e.x, y: e.y, r: 26, dps: 6, el: "toxic", t: 0, life: 2.5, tick: 0, hostile: true });
          e.dead = true;
        }
      }
      break;
    }
    case "goldrat": {
      // Runs away and vanishes after a while.
      moveToward(run, e, e.x * 2 - px + Math.sin(e.life * 2) * 60, e.y * 2 - py + Math.cos(e.life * 2) * 60, dist < 160 ? speed : speed * 0.4, dt);
      if (Math.random() < 0.2) run.particles.push({ x: e.x, y: e.y - 6, vx: 0, vy: -10, life: 0.6, max: 0.6, color: "#ffd25c", size: 1, kind: "glow" });
      if (e.life > 28) { e.dead = true; run.onEvent("toast", "THE GOLDEN RAT GOT AWAY"); }
      break;
    }
    case "roach":
    case "moth": {
      // Jittery swarmers: wobble around the direct line.
      const wob = Math.sin(e.life * (kind === "moth" ? 9 : 14) + e.id) * 24;
      moveToward(run, e, px + wob, py - (kind === "moth" ? 16 : 0) + wob * 0.5, speed, dt);
      contact();
      break;
    }
    case "chihuahua": {
      if (e.state === 0) {
        const zig = Math.sin(e.life * 8 + e.id) * 40;
        moveToward(run, e, px + zig, py - zig * 0.4, speed, dt);
        if (dist < 50 && e.cd <= 0) { e.state = 1; e.t = 0.25; e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist; e.tell = true; }
      } else {
        e.t -= dt;
        run.col.move(e, e.dx * speed * 2.2 * dt, e.dy * speed * 2.2 * dt, e.r * 0.6);
        if (e.t <= 0) { e.state = 0; e.cd = 2; e.tell = false; }
      }
      if (Math.random() < 0.002) run.particles.push({ x: e.x, y: e.y - 16, vx: 0, vy: -20, life: 0.6, max: 0.6, color: "#f0e0c0", size: 1, kind: "text", text: "YAP" });
      contact();
      break;
    }
    case "seagull": {
      if (e.state === 0) {
        const a = e.life * 1.6 + e.id;
        moveToward(run, e, px + Math.cos(a) * 110, py + Math.sin(a) * 70, speed, dt);
        if (e.cd <= 0 && dist < 170) {
          e.state = 1; e.t = 0.6; e.tell = true;
          e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist;
          run.telegraphs.push({ x: e.x, y: e.y, r: 4, t: 0, max: 0.6, color: "#f0e0c0", line: { dx: e.dx, dy: e.dy, len: 220, w: 12 } });
        }
      } else if (e.state === 1) {
        e.t -= dt;
        if (e.t <= 0) { e.state = 2; e.t = 0.6; e.tell = false; }
      } else {
        e.t -= dt;
        e.x += e.dx * speed * 4 * dt; e.y += e.dy * speed * 4 * dt;
        e.face = e.dx > 0 ? 1 : -1;
        contact();
        if (e.t <= 0) { e.state = 0; e.cd = 2.5; }
      }
      break;
    }
    case "plaguerat": {
      moveToward(run, e, px, py, speed, dt);
      if (e.cd <= 0) { e.cd = 1.3; run.zones.push({ kind: "acid", x: e.x, y: e.y, r: 12, dps: 5, el: "toxic", t: 0, life: 3, tick: 0.3, hostile: true }); }
      contact();
      break;
    }
    case "bandit": {
      // Grabs XP gems near it, then runs away with them.
      if (e.state === 0) {
        let best = null as null | { x: number; y: number }, bd = 260 * 260;
        for (const p of run.pickups) {
          if (p.kind !== "xp" || p.pulled) continue;
          const d = (p.x - e.x) ** 2 + (p.y - e.y) ** 2;
          if (d < bd) { bd = d; best = p; }
        }
        if (best) moveToward(run, e, best.x, best.y, speed, dt);
        else moveToward(run, e, px, py, speed * 0.6, dt);
        for (const p of run.pickups) if (p.kind === "xp" && !p.pulled && Math.abs(p.x - e.x) < 12 && Math.abs(p.y - e.y) < 12) { e.loot += p.v; p.age = -999; }
        if (e.loot >= 20 + run.wave * 4) { e.state = 1; run.onEvent("toast", "A BANDIT IS RUNNING OFF WITH YOUR XP"); }
      } else {
        moveToward(run, e, e.x * 2 - px, e.y * 2 - py, speed * 1.1, dt);
        if (e.life > 40) e.dead = true;
      }
      if (e.loot > 0 && Math.random() < 0.1) run.particles.push({ x: e.x, y: e.y - 18, vx: 0, vy: -8, life: 0.5, max: 0.5, color: "#5ad0ff", size: 1, kind: "glow" });
      break;
    }
    case "crow": {
      const want = 140;
      const a = Math.atan2(e.y - py, e.x - px) + dt * 0.4;
      moveToward(run, e, px + Math.cos(a) * want, py + Math.sin(a) * want * 0.8, speed, dt);
      e.tell = e.cd < 0.3;
      if (e.cd <= 0 && dist < 240) {
        e.cd = 2.4;
        const base = Math.atan2(py - 10 - (e.y - 16), px - e.x);
        for (let i = -2; i <= 2; i++) enemyShot(run, "feather", e.x, e.y - 16, Math.cos(base + i * 0.16), Math.sin(base + i * 0.16), 130, e.def.damage, 3);
      }
      break;
    }
    case "possum": {
      if (e.state === 9) {
        e.t -= dt;
        if (e.t <= 0) { e.state = 10; e.buff = 3; run.particles.push({ x: e.x, y: e.y - 24, vx: 0, vy: -20, life: 0.8, max: 0.8, color: "#ff8a8a", size: 1, kind: "text", text: "SURPRISE", big: true }); }
        break;
      }
      moveToward(run, e, px, py, speed * (e.state === 10 ? 1.4 : 1), dt);
      contact();
      break;
    }
    case "bulldog": {
      if (e.state === 0) {
        moveToward(run, e, px, py, speed, dt);
        contact();
        if (dist < 70 && e.cd <= 0) { e.state = 1; e.t = 0.8; e.tell = true; run.telegraphs.push({ x: e.x, y: e.y, r: 50, t: 0, max: 0.8, color: "#ff7a3a" }); }
      } else {
        e.t -= dt;
        if (e.t <= 0) { run.explode(e.x, e.y, 50, e.def.damage, null, true); e.state = 0; e.cd = 3.5; e.tell = false; }
      }
      break;
    }
    case "shaman": {
      const want = 150;
      if (dist > want + 30) moveToward(run, e, px, py, speed, dt);
      else if (dist < want - 40) moveToward(run, e, e.x * 2 - px, e.y * 2 - py, speed, dt);
      e.tell = e.cd < 0.5;
      if (e.cd <= 0) {
        e.cd = 5;
        for (let i = 0; i < 3 + Math.floor(run.wave / 8); i++) { const a = run.rng.next() * Math.PI * 2; run.addEnemy(run.wave > 12 ? "plaguerat" : "rat", e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 14); }
        run.burst(e.x, e.y - 14, "#8cf05a", 12, 60, "spark");
      }
      if (dist < 60 && e.state === 0) {
        // Blink away.
        e.state = 1;
        run.burst(e.x, e.y - 12, "#b48cff", 10, 60, "spark");
        const p = run.spawnPoint(-170);
        e.x = p.x; e.y = p.y;
        run.burst(e.x, e.y - 12, "#b48cff", 10, 60, "spark");
      }
      if (dist > 100) e.state = 0;
      break;
    }
    case "sniper": {
      if (e.state === 0) {
        if (dist > 240) moveToward(run, e, px, py, speed, dt);
        else if (dist < 160) moveToward(run, e, e.x * 2 - px, e.y * 2 - py, speed, dt);
        if (e.cd <= 0 && dist < 300 && run.col.clearLine(e.x, e.y - 12, px, py - 12)) {
          e.state = 1; e.t = 1.1; e.tell = true;
          e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist;
        }
      } else {
        e.t -= dt;
        // Laser sight tracks slowly, then locks.
        if (e.t > 0.35) { const tx = (px - e.x) / dist, ty = (py - e.y) / dist; e.dx += (tx - e.dx) * dt * 3; e.dy += (ty - e.dy) * dt * 3; }
        run.beams.push({ pts: [{ x: e.x, y: e.y - 14 }, { x: e.x + e.dx * 320, y: e.y - 14 + e.dy * 320 }], life: dt * 1.5, max: dt * 1.5, color: e.t < 0.35 ? "#ffffff" : "#ff3a3a", width: 1 });
        if (e.t <= 0) {
          const l = Math.hypot(e.dx, e.dy) || 1;
          enemyShot(run, "sniper", e.x, e.y - 14, e.dx / l, e.dy / l, 420, e.def.damage, 4);
          run.sound?.play("shot");
          e.state = 0; e.cd = 3.2; e.tell = false;
        }
      }
      break;
    }
    case "officer": {
      if (e.state === 0) {
        moveToward(run, e, px, py, speed * (dist > 90 ? 1 : 0.5), dt);
        contact();
        if (dist < 150 && e.cd <= 0 && run.col.clearLine(e.x, e.y - 12, px, py - 12)) { e.state = 2; e.t = 0.5; e.tell = true; }
      } else {
        e.t -= dt;
        e.face = px > e.x ? 1 : -1;
        if (e.t <= 0) {
          const d = Math.hypot(px - e.x, py - 10 - (e.y - 18)) || 1;
          enemyShot(run, "dart", e.x, e.y - 18, (px - e.x) / d, (py - 10 - (e.y - 18)) / d, 190, e.def.damage, 4);
          e.state = 0; e.cd = 3; e.tell = false;
        }
      }
      break;
    }
    case "gator": {
      // 0 hunting on the surface, 1 submerged and fast, 2 surfacing bite.
      if (e.state === 0) {
        moveToward(run, e, px, py, speed, dt);
        contact();
        if (e.cd <= 0 && dist > 80) { e.state = 1; e.t = 2.5; }
      } else if (e.state === 1) {
        e.t -= dt;
        moveToward(run, e, px, py, speed * 2.2, dt);
        if (Math.random() < 0.3) run.particles.push({ x: e.x + (Math.random() - 0.5) * 16, y: e.y, vx: 0, vy: -10, life: 0.4, max: 0.4, color: "#6a8a5a", size: 2, kind: "shard" });
        if (dist < 26 || e.t <= 0) { e.state = 2; e.t = 0.7; e.tell = true; run.telegraphs.push({ x: e.x, y: e.y, r: 34, t: 0, max: 0.7, color: "#ff5a4a" }); }
      } else {
        e.t -= dt;
        if (e.t <= 0) { run.explode(e.x, e.y, 34, e.def.damage, null, true); e.state = 0; e.cd = 5; e.tell = false; }
      }
      break;
    }
    case "spotlight": {
      // Hovers near the player; the beam locks on and calls in a strike if you stay lit.
      const a = e.life * 0.8 + e.id;
      moveToward(run, e, px + Math.cos(a) * 90, py - 60 + Math.sin(a) * 30, speed, dt);
      const lit = Math.hypot(px - (e.x + e.dx), py - (e.y + e.dy)) < 26;
      e.dx += (px - e.x - e.dx) * dt * 1.6; e.dy += (py - e.y - e.dy) * dt * 1.6;
      e.t = lit ? e.t + dt : Math.max(0, e.t - dt * 2);
      e.tell = e.t > 0.6;
      if (e.t > 1.3 && e.cd <= 0) {
        e.cd = 4; e.t = 0;
        for (let i = 0; i < 4; i++) {
          const x = px + run.rng.range(-30, 30), y = py + run.rng.range(-22, 22);
          run.telegraphs.push({ x, y, r: 28, t: 0, max: 0.9 + i * 0.15, color: "#ffffff", onDone: () => run.explode(x, y, 28, e.def.damage, null, true) });
        }
      }
      break;
    }
    case "k9": {
      if (dist > 130) moveToward(run, e, px, py, speed, dt);
      else moveToward(run, e, px, py, speed * 0.3, dt);
      contact();
      e.tell = e.cd < 0.4;
      if (e.cd <= 0 && dist < 260) {
        e.cd = 3.6;
        for (let i = -1; i <= 1; i += 2) {
          const s = { kind: "missile" as const, x: e.x, y: e.y - 20, vx: i * 60, vy: -80, r: 4, damage: e.def.damage, el: null, life: 4, pierce: 0, hit: new Set<number>(), hostile: true, t: 0 };
          run.shots.push(s);
        }
      }
      break;
    }
    case "wisp": {
      const a = e.life * 2 + e.id;
      moveToward(run, e, px + Math.cos(a) * 30, py - 10 + Math.sin(a) * 20, speed * (e.tier ? 1.3 : 1), dt);
      contact();
      if (Math.random() < 0.08) run.particles.push({ x: e.x, y: e.y - 18, vx: 0, vy: -10, life: 0.4, max: 0.4, color: "#c39bff", size: 1, kind: "glow" });
      break;
    }
    case "ghostcat": {
      // Phases through walls; blinks closer when far.
      const sx = (px - e.x) / (dist || 1), sy = (py - e.y) / (dist || 1);
      e.x += sx * speed * dt; e.y += sy * speed * dt;
      e.face = sx > 0 ? 1 : -1;
      if (e.cd <= 0 && dist > 90 && dist < 200) { e.cd = 3; e.x += sx * 60; e.y += sy * 60; run.burst(e.x, e.y - 12, "#b8c8ff", 8, 40, "spark"); }
      contact();
      break;
    }
    case "mimic": {
      // Sits still disguised as a bin until you come close.
      if (e.state === 0) {
        e.tell = false;
        if (dist < 70) { e.state = 1; e.t = 0.35; e.tell = true; run.particles.push({ x: e.x, y: e.y - 26, vx: 0, vy: -20, life: 0.8, max: 0.8, color: "#ff5a4a", size: 1, kind: "text", text: "!!", big: true }); }
        break;
      }
      if (e.state === 1) { e.t -= dt; if (e.t <= 0) e.state = 2; break; }
      moveToward(run, e, px, py, speed, dt);
      contact();
      break;
    }
    case "gatorking": bossGatorKing(run, e, dt, dist, speed); break;
    case "ratking": bossRatKing(run, e, dt, dist, speed); break;
    case "dogcatcher": bossDogcatcher(run, e, dt, dist, speed); break;
    case "fatcat": bossFatcat(run, e, dt, dist, speed); break;
    case "lookout": {
      e.tell = e.cd < 0.4 && dist < 210;
      if (e.cd <= 0 && dist < 210) {
        e.cd = 1.8;
        enemyLob(run, "bottle", e.x, e.y - 40, px, py, e.def.damage, 20, 0.9);
      }
      break;
    }
    case "mortar": {
      e.tell = e.cd < 0.5 && dist < 300;
      if (e.cd <= 0 && dist < 300) {
        e.cd = 3.4;
        enemyLob(run, "shell", e.x, e.y - 20, px + run.rng.range(-16, 16), py + run.rng.range(-12, 12), e.def.damage, 36, 1.3);
      }
      break;
    }
    default:
      break;
  }
}

function slam(run: Run, x: number, y: number, r: number, dmg: number, delay: number, color = "#ff5a4a") {
  run.telegraphs.push({ x, y, r, t: 0, max: delay, color, onDone: () => run.explode(x, y, r, dmg, null, true) });
}

// ---------------------------------------------------------------- Big Cheese, the Rat King (wave 5)
// Two phases, three attacks each, and every attack has variants picked at random, so no two fights play alike.
// He adapts: from range he rolls more wheels, up close he flops and bursts more, and he never repeats one attack
// three times running. Windups vary in length and some attacks are held a beat longer, so timing matters.
// Owner 26.10.: skill based: every attack can be read and dodged (no punishing a dash on its own, no instant windups).
// Hits are a share of the player's max health (never a one-shot from full). Phase 2 (owner 26.10.: "harder"):
// hits 45 % harder, shorter breaks between attacks, faster on foot, and he takes 25 % less damage.
//   Cheese Wheel: straight, double, boomerang, curving or bouncing off the fire ring; phase 2 fans or spirals them.
//   Sewer Burst: bursts that chase you, a ring closing in, or a cross; phase 2 adds a cascade with one gap.
//   Belly Flop: one leap, a feint hop, or a flop that throws wheels on landing; phase 2 chains three.
// At 50 %: a roar, 1.8 s invulnerable, a shockwave and four rats.
function bossRatKing(run: Run, e: Enemy, dt: number, dist: number, speed: number) {
  const b = e.boss!, p2 = b.phase > 0;
  const hit = (k: number) => run.stats.maxHp * k * (p2 ? 1.45 : 1);
  e.t -= dt;
  if (b.inv) b.inv = Math.max(0, b.inv - dt);
  if (b.phase === 0 && e.hp < e.max * 0.5) {
    b.phase = 1; b.inv = 1.8; b.z = 0; b.held = false;
    e.state = 9; e.t = 1.8; e.tell = true;
    run.onEvent("toast", "PHASE 2: BIG CHEESE IS FURIOUS");
    run.shake = 1; run.sound?.play("boss");
    run.ring(e.x, e.y, 260, 220, hit(0.15), null, "#ff5a4a", { hostile: true, width: 8 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; run.addEnemy("rat", e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60); }
    return;
  }
  if (e.state === 9) { if (e.t <= 0) { e.state = 0; e.cd = 0.8; e.tell = false; } return; }
  if (e.state === 0) {
    moveToward(run, e, run.px, run.py, speed * (p2 ? 1.5 : 1), dt);
    if (dist < e.r + 8) run.hurtPlayer(hit(0.12), e);
    if (e.cd <= 0) {
      // Weighted by distance; a third repeat in a row is ruled out.
      const w = dist > 170 ? [3, 1.5, 1] : dist < 100 ? [0.7, 2, 3] : [1.2, 1.5, 1.4];
      const last = b.last ?? [];
      if (last.length >= 2 && last[0] === last[1]) w[last[0] - 1] = 0;
      e.state = 1 + run.rng.weighted(w.map((x, i) => [i, x] as const));
      b.last = [e.state, ...last].slice(0, 2);
      b.held = false;
      e.tell = true;
      e.t = (p2 ? 0.75 : 0.95) * run.rng.range(0.85, 1.3);
      e.dx = (run.px - e.x) / (dist || 1); e.dy = (run.py - e.y) / (dist || 1);
      b.v = run.rng.int(p2 ? 4 : 3);
      if (e.state === 1) {
        // Only straight lanes are marked in full; curves and boomerangs show where they start, not where they go.
        const full = b.v === 0 || b.v === 1 || (!p2 && b.v === 2 && run.rng.chance(0.5));
        for (const off of p2 ? [-0.35, 0, 0.35] : b.v === 1 ? [-0.12, 0.12] : [0]) {
          const a = Math.atan2(e.dy, e.dx) + off;
          run.telegraphs.push({ x: e.x, y: e.y, r: 10, t: 0, max: e.t, color: "#ffd25c", line: { dx: Math.cos(a), dy: Math.sin(a), len: full ? 460 : 110, w: 30 } });
        }
      }
      if (e.state === 3) { b.pattern = p2 ? (b.v === 3 ? 2 : 3) : 1; e.t = b.v === 1 && !p2 ? 1.1 : 0.35; }
    }
    return;
  }
  // Delayed release now and then: hold the swing a moment longer, so mashing dash early whiffs; reading it works.
  const feint = p2 ? 0.25 : 0.15;
  if (e.t <= 0 && !b.held && e.state !== 3 && run.rng.chance(feint)) { b.held = true; e.t = run.rng.range(0.25, 0.5); return; }

  if (e.state === 1) {
    if (e.t > 0) return;
    const base = Math.atan2(e.dy, e.dx);
    const wheel = (a: number, mode: Shot["wmode"], turn = 0, sp = 270) => run.shots.push({ kind: "wheel", x: e.x, y: e.y - 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 13, damage: hit(0.2), el: null, life: mode === "boomerang" ? 2.6 : 1.9, pierce: 0, hit: new Set(), hostile: true, t: 0, wmode: mode, turn });
    const modes: Shot["wmode"][] = ["straight", "curve", "boomerang", "bounce"];
    if (!p2) {
      if (b.v === 0) wheel(base, run.rng.chance(0.5) ? "straight" : "bounce");
      else if (b.v === 1) { wheel(base - 0.12, "straight"); wheel(base + 0.12, "straight"); }
      else wheel(base, run.rng.pick(["boomerang", "curve"] as Shot["wmode"][]), run.rng.chance(0.5) ? 1.6 : -1.6);
    } else if (b.v === 3) {
      // Spiral: six wheels curving out the same way.
      const dir = run.rng.chance(0.5) ? 1 : -1;
      for (let i = 0; i < 6; i++) wheel(base + (i / 6) * Math.PI * 2, "curve", dir * 1.3, 220);
    } else for (const off of [-0.35, 0, 0.35]) wheel(base + off, run.rng.pick(modes), run.rng.chance(0.5) ? 1.4 : -1.4);
    run.sound?.play("throw");
    e.state = 0; e.cd = (p2 ? 1.1 : 2.2) * run.rng.range(0.8, 1.25); e.tell = false;
    return;
  }
  if (e.state === 2) {
    if (e.t > 0) return;
    const dmg = hit(0.18), green = "#8ad83a";
    const v = p2 ? b.v : b.v;
    if (v === 0) {
      const n = p2 ? 10 : 6, gap = p2 ? 0.2 : 0.32;
      for (let i = 0; i < n; i++) run.later(i * gap, () => slam(run, run.px, run.py, 30, dmg, p2 ? 0.6 : 0.75, green));
    } else if (v === 1) {
      // A ring closes in on where you stand: outer, inner, centre.
      const cx = run.px, cy = run.py;
      [[110, 10], [65, 7], [0, 1]].forEach(([rad, n], k) => run.later(k * 0.45, () => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; slam(run, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.8, 28, dmg, 0.7, green); } }));
    } else if (v === 2) {
      // A cross through you, the arms reaching out one step at a time.
      const cx = run.px, cy = run.py, rot = run.rng.chance(0.5) ? 0 : Math.PI / 4;
      for (let k = 0; k < 5; k++) run.later(k * 0.15, () => { for (let i = 0; i < 4; i++) { const a = rot + (i * Math.PI) / 2; slam(run, cx + Math.cos(a) * k * 40, cy + Math.sin(a) * k * 40, 24, dmg, 0.7, green); } });
    } else {
      const a = run.arena ?? { x: e.x, y: e.y }, ang = run.rng.range(0, Math.PI), ux = Math.cos(ang), uy = Math.sin(ang), gap = run.rng.int(7);
      for (let row = 0; row < 6; row++) run.later(row * 0.4, () => {
        for (let k = 0; k < 9; k++) {
          if (k === gap || k === gap + 1) continue;
          const along = (row - 2.5) * 70, across = (k - 4) * 48;
          slam(run, a.x + ux * along - uy * across, a.y + uy * along + ux * across, 26, dmg, 0.8, green);
        }
      });
    }
    e.state = 0; e.cd = (p2 ? 2 : 3.2) * run.rng.range(0.8, 1.2); e.tell = false;
    return;
  }
  // 3: Belly Flop. Phase 1 variant 1 crouches long (the feint), variant 2 throws two wheels on landing.
  if (e.state === 3) {
    if (e.t > 0) return;
    // Owner 26.10.: the jump has to be dodgeable. He follows the player only for the first half of the air time,
    // then the landing spot locks and is marked on the ground; dashing out of the mark avoids the hit.
    if (b.air === undefined) { b.air = (p2 ? 0.95 : 1.1) * run.rng.range(0.9, 1.1); b.tx = undefined; }
    const air = -e.t, lockAt = b.air * 0.4;
    b.z = Math.min(140, (b.z ?? 0) + dt * 600);
    if (air < lockAt) {
      e.x += (run.px - e.x) * Math.min(1, dt * (p2 ? 2.6 : 2));
      e.y += (run.py - e.y) * Math.min(1, dt * (p2 ? 2.6 : 2));
      return;
    }
    if (b.tx === undefined) {
      b.tx = run.px; b.ty = run.py;
      run.telegraphs.push({ x: b.tx, y: b.ty!, r: 46, t: 0, max: b.air - air, color: "#ff5a4a", onDone: () => {} });
    }
    const left = Math.max(dt, b.air - air);
    e.x += (b.tx - e.x) * Math.min(1, dt / left);
    e.y += (b.ty! - e.y) * Math.min(1, dt / left);
    if (air < b.air) return;
    b.z = 0; b.air = undefined;
    e.x = b.tx; e.y = b.ty!;
    run.explode(e.x, e.y, 46, hit(0.22), null, true);
    // Owner 26.10.: a good dash has to get out: smaller and slower than a dash, so dashing away outruns it.
    run.ring(e.x, e.y, 150, 175, hit(0.12), null, "#ffd25c", { hostile: true, width: 5 });
    if (p2 && b.pattern === 1) run.later(0.35, () => run.ring(e.x, e.y, 150, 165, hit(0.15), null, "#ff5a4a", { hostile: true, width: 5 }));
    if (!p2 && b.v === 2) for (const a of [0, Math.PI]) { const r0 = Math.atan2(run.py - e.y, run.px - e.x) + Math.PI / 2 + a; run.shots.push({ kind: "wheel", x: e.x, y: e.y - 8, vx: Math.cos(r0) * 240, vy: Math.sin(r0) * 240, r: 13, damage: hit(0.2), el: null, life: 1.6, pierce: 0, hit: new Set(), hostile: true, t: 0, wmode: "curve", turn: a ? 1.2 : -1.2 }); }
    run.shake = 1;
    b.pattern--;
    if (b.pattern > 0) { e.t = run.rng.range(0.4, 0.65); return; }
    e.state = 0; e.cd = (p2 ? 1.4 : 2.6) * run.rng.range(0.8, 1.25); e.tell = false;
  }
}

function bossDogcatcher(run: Run, e: Enemy, dt: number, dist: number, speed: number) {
  const b = e.boss!;
  e.t -= dt;
  if (e.state === 0) {
    if (dist > 100) moveToward(run, e, run.px, run.py, speed, dt); else moveToward(run, e, run.px, run.py, speed * 0.3, dt);
    if (dist < e.r + 8) run.hurtPlayer(e.def.damage, e);
    if (e.cd <= 0) {
      b.pattern = (b.pattern + 1) % 3;
      e.state = 1 + b.pattern; e.t = 0.7; e.tell = true;
    }
  } else if (e.state === 1) {
    // Net volley.
    if (e.t <= 0) {
      const base = Math.atan2(run.py - 10 - (e.y - 30), run.px - e.x);
      for (let i = -2; i <= 2; i++) enemyShot(run, "net", e.x, e.y - 30, Math.cos(base + i * 0.22), Math.sin(base + i * 0.22), 150, 0, 7);
      e.state = 0; e.cd = 2.4; e.tell = false;
    }
  } else if (e.state === 2) {
    // Cage: a ring of slams around the player.
    if (e.t <= 0) {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; slam(run, run.px + Math.cos(a) * 60, run.py + Math.sin(a) * 45, 22, e.def.damage, 1.1, "#ffd25c"); }
      slam(run, run.px, run.py, 26, e.def.damage, 1.6, "#ff5a4a");
      e.state = 0; e.cd = 3; e.tell = false;
    }
  } else {
    if (e.t <= 0) {
      for (let i = 0; i < 4; i++) run.addEnemy(i % 2 ? "drone" : "hound", e.x + run.rng.range(-40, 40), e.y + run.rng.range(-30, 30));
      e.state = 0; e.cd = 3.2; e.tell = false;
    }
  }
}

function bossFatcat(run: Run, e: Enemy, dt: number, dist: number, speed: number) {
  const b = e.boss!;
  e.t -= dt;
  const phase2 = e.hp < e.max * 0.5;
  if (phase2 && b.phase === 0) { b.phase = 1; run.onEvent("toast", "CHAIRMAN FATCAT GOES ALL IN"); }
  if (e.state === 0) {
    moveToward(run, e, run.px, run.py, speed * (phase2 ? 1.3 : 1), dt);
    if (dist < e.r + 8) run.hurtPlayer(e.def.damage, e);
    if (e.cd <= 0) { b.pattern = (b.pattern + 1) % 4; e.state = 1 + b.pattern; e.t = 0.6; e.tell = true; e.dx = 0; }
  } else if (e.state === 1) {
    // Coin spiral.
    if (e.t <= 0) {
      e.dx += dt;
      if (Math.floor(e.dx * 14) !== Math.floor((e.dx - dt) * 14)) {
        const arms = phase2 ? 5 : 3;
        for (let i = 0; i < arms; i++) { const a = e.dx * 3 + (i / arms) * Math.PI * 2; enemyShot(run, "coin", e.x, e.y - 40, Math.cos(a), Math.sin(a), 95, e.def.damage * 0.5, 5); }
      }
      if (e.dx > 2.2) { e.state = 0; e.cd = 2; e.tell = false; }
    }
  } else if (e.state === 2) {
    // Money rain slams.
    if (e.t <= 0) {
      for (let i = 0; i < (phase2 ? 12 : 8); i++) slam(run, run.px + run.rng.range(-110, 110), run.py + run.rng.range(-80, 80), 26, e.def.damage, 0.8 + run.rng.range(0, 0.7), "#ffd25c");
      e.state = 0; e.cd = 2.4; e.tell = false;
    }
  } else if (e.state === 3) {
    // Goons.
    if (e.t <= 0) {
      for (let i = 0; i < 4; i++) run.addEnemy(run.rng.pick(["bruiser", "catcher", "hound", "slinger"]), e.x + run.rng.range(-50, 50), e.y + run.rng.range(-40, 40), { shield: run.rng.pick(run.affinity) });
      e.state = 0; e.cd = 3; e.tell = false;
    }
  } else {
    // Golden laser sweep: line telegraph then a beam.
    if (e.dx === 0) {
      e.dx = 0.0001;
      e.dy = Math.atan2(run.py - e.y, run.px - e.x);
      run.telegraphs.push({ x: e.x, y: e.y - 30, r: 8, t: 0, max: 0.9, color: "#ffd25c", line: { dx: Math.cos(e.dy), dy: Math.sin(e.dy), len: 320, w: 20 } });
    }
    if (e.t <= -0.3) {
      const ux = Math.cos(e.dy), uy = Math.sin(e.dy);
      run.beams.push({ pts: [{ x: e.x, y: e.y - 30 }, { x: e.x + ux * 320, y: e.y - 30 + uy * 320 }], life: 0.35, max: 0.35, color: "#ffd25c", width: 10 });
      const rx = run.px - e.x, ry = run.py - 10 - (e.y - 30), along = rx * ux + ry * uy;
      if (along > 0 && along < 320 && Math.abs(rx * uy - ry * ux) < 14) run.hurtPlayer(e.def.damage * 1.4, e);
      run.shake = 0.7;
      e.state = 0; e.cd = 2.2; e.tell = false;
    }
  }
}

function bossGatorKing(run: Run, e: Enemy, dt: number, dist: number, speed: number) {
  const b = e.boss!;
  e.t -= dt;
  const rage = e.hp < e.max * 0.5;
  if (rage && b.phase === 0) { b.phase = 1; run.onEvent("toast", "THE SEWER KING IS FLOODING THE STREETS"); }
  if (e.state === 0) {
    moveToward(run, e, run.px, run.py, speed, dt);
    if (dist < e.r + 8) run.hurtPlayer(e.def.damage, e);
    if (e.cd <= 0) { b.pattern = (b.pattern + 1) % 4; e.state = 1 + b.pattern; e.t = 0.6; e.tell = true; e.dx = 0; }
  } else if (e.state === 1) {
    // Submerge and erupt under the player three times.
    if (e.t <= 0) {
      e.dx += 1;
      e.x = run.px + run.rng.range(-20, 20); e.y = run.py + run.rng.range(-14, 14);
      slam(run, e.x, e.y, 46, e.def.damage, 0.9, "#6ad8a0");
      e.t = 1.1;
      if (e.dx >= (rage ? 4 : 3)) { e.state = 0; e.cd = 2.2; e.tell = false; }
    }
  } else if (e.state === 2) {
    // Tail sweeps in a fan.
    if (e.t <= 0) {
      const base = Math.atan2(run.py - e.y, run.px - e.x);
      for (let i = -2; i <= 2; i++) {
        const a = base + i * 0.45, len = 240;
        run.telegraphs.push({ x: e.x, y: e.y, r: 8, t: 0, max: 0.9, color: "#6ad8a0", line: { dx: Math.cos(a), dy: Math.sin(a), len, w: 24 }, onDone: () => {
          const ux = Math.cos(a), uy = Math.sin(a), rx = run.px - e.x, ry = run.py - e.y, along = rx * ux + ry * uy;
          if (along > 0 && along < len && Math.abs(rx * uy - ry * ux) < 14) run.hurtPlayer(e.def.damage, e);
          run.beams.push({ pts: [{ x: e.x, y: e.y }, { x: e.x + ux * len, y: e.y + uy * len }], life: 0.25, max: 0.25, color: "#6ad8a0", width: 8 });
        } });
      }
      e.state = 0; e.cd = 2.6; e.tell = false;
    }
  } else if (e.state === 3) {
    if (e.t <= 0) {
      for (let i = 0; i < (rage ? 2 : 1); i++) run.addEnemy("gator", e.x + run.rng.range(-50, 50), e.y + run.rng.range(-40, 40));
      for (let i = 0; i < 2; i++) run.addEnemy("plaguerat", e.x + run.rng.range(-40, 40), e.y + run.rng.range(-30, 30));
      e.state = 0; e.cd = 3; e.tell = false;
    }
  } else {
    // Sewer wave: expanding rings of spit.
    if (e.t <= 0) {
      e.dx += dt;
      if (Math.floor(e.dx * 3) !== Math.floor((e.dx - dt) * 3)) {
        const n = rage ? 22 : 16, off = e.dx;
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + off; enemyShot(run, "spit", e.x, e.y - 20, Math.cos(a), Math.sin(a), 90, e.def.damage * 0.5, 5); }
      }
      if (e.dx > 1.4) { e.state = 0; e.cd = 2.4; e.tell = false; }
    }
  }
}

export { ELEMENT_COLOR };
