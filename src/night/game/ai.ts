import { ELEMENT_COLOR, type EnemyKind } from "../data/content";
import type { Run } from "./run";
import type { Enemy, Shot } from "./types";
import { breath, callOut, lastStand, lateFirst, runBoss, type Ctx } from "./bosses";
import { BOSSES } from "./bossdefs";
import { updateNest } from "./dive";
import { updateClockwork } from "./clockwork";
import { keeperMove, mayStrike, turnLine, turnsNow, walkTo } from "./pair";
import { MECHANICS } from "./mechanics";
// The dwellers of the lower floors: how far a kettle boils over, a towel flies, a ghost car runs, and for how long.
export const KETTLE_R = 46, TOWEL = 180, CAR_RUN = 380, CAR_TIME = 0.42;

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
  let straight = false;
  if (!e.def.flying && d > 40) {
    const f = run.flow.dir(e.x, e.y);
    if (f && !run.col.clearLine(e.x, e.y - 4, tx, ty - 4)) { dx = f.x; dy = f.y; } else straight = !!f;
  }
  const sx = dx * speed * dt, sy = dy * speed * dt;
  if (e.def.flying) { e.x += sx; e.y += sy; }
  else if ((e.def.boss ? keeperMove(run, e, sx, sy) : run.col.move(e, sx, sy, e.r * 0.6)) && straight) {
    // Sees the player but its body hangs on a corner: go round it the way the flow field says.
    const f = run.flow.dir(e.x, e.y);
    if (f) run.col.move(e, f.x * speed * dt, f.y * speed * dt, e.r * 0.6);
  }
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
    if (e.burnT > 0) { run.src = "burn"; run.dealDamage(e, e.burn, "fire", { noCrit: true, quiet: true }); if (run.stats.burnHeal) run.burnHeal(0.15); }
    if (e.poisonT > 0) { run.src = "poison"; run.dealDamage(e, e.poison, "toxic", { noCrit: true, quiet: true }); }
    run.src = e.kind;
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
  if (e.freeze > 0 || e.stun > 0) return; // the wind-up waits, and so do its look and its mark (run.updateTelegraphs)
  const slow = e.slowT > 0 ? 1 - e.slow : 1;
  const hype = e.buff > 0 ? 1.25 : 1;
  const speed = e.def.speed * slow * hype * (1 + run.radioBuff.speed) * (1 + Math.min(0.5, run.wave * 0.02));
  const bait = run.ability.lure(e), px = bait ? bait.x : run.px, py = bait ? bait.y : run.py; // somebody or something else to go for (game/abilities)
  const dist = Math.hypot(px - e.x, py - e.y);
  // Far stragglers teleport closer so the pressure stays on.
  if (!run.indoors && !e.def.boss && !e.def.structure && dist > 520 && e.kind !== "goldrat" && e.kind !== "bandit") {
    const p = run.spawnPoint();
    e.x = p.x; e.y = p.y;
    return;
  }
  const contact = () => {
    if (dist < e.r + 7 && e.def.damage > 0) run.hurtPlayer(e.def.damage * (e.elite ? 1.6 : 1) * (e.buff > 0 ? 1.2 : 1), e);
  };
  if (run.newfoes.update(e, dt, speed, dist, (a, tx, ty, v, d) => moveToward(run, a, tx, ty, v, d), contact)) return;
  const kind: EnemyKind = e.kind;
  if (run.turnNow && e.def.structure && e.objective) return; // while a keeper stands, the mortars and lookouts hold their fire
  if (e.def.boss && run.rules >= 4) { const m = MECHANICS[kind]; m?.step?.(run, e, dt); if (e.dead || m?.busy?.(run, e)) return; }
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
          run.telegraphs.push({ x: e.x, y: e.y, r: 6, t: 0, max: 0.5, color: "#ff5a4a", line: { dx: e.dx, dy: e.dy, len: 130, w: 10 }, own: e.id });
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
        if (dist < 30) { e.state = 1; e.t = 0.6; run.telegraphs.push({ x: e.x, y: e.y, r: 38, t: 0, max: 0.6, color: "#8cf05a", own: e.id }); }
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
    case "skater": {
      // Rolls in, marks a lane through the player, then shreds straight down it.
      if (e.state === 0) {
        moveToward(run, e, px, py, speed, dt);
        contact();
        if (e.cd <= 0 && dist < 190 && dist > 50) {
          e.state = 1; e.t = 0.7; e.tell = true;
          e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist;
          run.telegraphs.push({ x: e.x, y: e.y, r: 4, t: 0, max: 0.7, color: "#ff7ab8", line: { dx: e.dx, dy: e.dy, len: 260, w: 18 }, own: e.id });
        }
      } else if (e.state === 1) {
        e.t -= dt;
        if (e.t <= 0) { e.state = 2; e.t = 0.45; e.tell = false; }
      } else {
        e.t -= dt;
        run.col.move(e, e.dx * speed * 7 * dt, e.dy * speed * 7 * dt, e.r * 0.6);
        e.face = e.dx > 0 ? 1 : -1;
        if (Math.random() < 0.5) run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#ff7ab8", size: 1, kind: "glow" });
        contact();
        if (e.t <= 0) { e.state = 0; e.cd = 3.2; }
      }
      break;
    }
    case "sludge": {
      // Heaves itself along in lurches and leaves a slick of slime where it has been.
      moveToward(run, e, px, py, speed * (0.45 + 1.1 * Math.max(0, Math.sin(e.life * 4 + e.id))), dt);
      contact();
      if (e.cd <= 0) { e.cd = e.tier ? 3.4 : 2.2; run.zones.push({ kind: "acid", x: e.x, y: e.y, r: e.tier ? 9 : 14, dps: e.def.damage * 0.5, el: null, t: 0, life: 2.6, tick: 0, hostile: true }); }
      break;
    }
    case "lamprey": {
      // Circles, marks a long line, shoots down it, then lies on the stone and gasps: twice the damage while it does.
      if (e.state === 0) {
        moveToward(run, e, px, py, dist < 90 ? -speed * 0.4 : speed, dt);
        if (e.cd <= 0 && dist < 230 && dist > 40 && run.col.clearLine(e.x, e.y - 4, px, py - 4)) {
          e.state = 1; e.t = 0.75; e.tell = true; e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist; e.face = e.dx > 0 ? 1 : -1;
          run.telegraphs.push({ x: e.x, y: e.y, r: 4, t: 0, max: 0.75, color: "#6af0d0", line: { dx: e.dx, dy: e.dy, len: 250, w: 16 }, own: e.id });
        }
      } else if (e.state === 1) { e.t -= dt; if (e.t <= 0) { e.state = 2; e.t = 0.42; run.burst(e.x, e.y, "#8af0e0", 10, 90, "spark"); } }
      else if (e.state === 2) {
        e.t -= dt;
        const stuck = run.col.move(e, e.dx * 600 * dt, e.dy * 600 * dt, e.r * 0.6);
        if (Math.random() < 0.7) run.particles.push({ x: e.x, y: e.y - 4, vx: 0, vy: -20, life: 0.3, max: 0.3, color: "#8af0e0", size: 1, kind: "shard" });
        contact();
        if (stuck || e.t <= 0) { e.state = 3; e.t = 1.3; e.tell = false; }
      } else { e.t -= dt; if (e.t <= 0) { e.state = 0; e.cd = 2.4; } }
      break;
    }
    case "kettle": {
      // Waddles up, plants its feet and whistles; then it boils over. Whoever breaks it before that sets it off (run.kill).
      if (e.state === 0) {
        moveToward(run, e, px, py, speed, dt); contact();
        if (e.cd <= 0 && dist < 74) { e.state = 1; e.t = 1.05; e.tell = true; run.telegraphs.push({ x: e.x, y: e.y, r: KETTLE_R, t: 0, max: 1.05, color: "#ff9a4a", own: e.id }); if (run.inView(e.x, e.y)) run.sound?.play("kettle"); }
      } else if (e.state === 1) {
        e.t -= dt;
        if (e.t <= 0) { e.state = 3; e.t = 1.5; e.tell = false; run.explode(e.x, e.y - 4, KETTLE_R, e.def.damage * (e.elite ? 1.6 : 1) * Math.max(1, run.waveScale() * 0.35), null, true, false); run.shake = Math.max(run.shake, 0.3); if (run.inView(e.x, e.y)) run.sound?.play("spray"); }
      } else { e.t -= dt; if (e.t <= 0) { e.state = 0; e.cd = 2.6; } } // cooling down: open for double damage
      break;
    }
    case "guest": {
      // Throws a wet towel down a marked line and hauls in whoever it catches. A dash tears loose.
      if (e.state === 0) {
        moveToward(run, e, px, py, speed, dt); contact();
        if (e.cd <= 0 && dist > 46 && dist < TOWEL - 15 && run.col.clearLine(e.x, e.y - 4, px, py - 4)) {
          e.state = 1; e.t = 0.85; e.tell = true; e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist; e.face = e.dx > 0 ? 1 : -1;
          run.telegraphs.push({ x: e.x, y: e.y, r: 4, t: 0, max: 0.85, color: "#7affd8", line: { dx: e.dx, dy: e.dy, len: TOWEL, w: 16 }, own: e.id });
        }
      } else if (e.state === 1) {
        if ((e.t -= dt) <= 0) {
          const rx = px - e.x, ry = py - e.y, along = rx * e.dx + ry * e.dy, off = Math.abs(rx * e.dy - ry * e.dx);
          const got = along > 0 && along < TOWEL && off < 14 && run.dashT <= 0 && run.iframes <= 0;
          if (run.inView(e.x, e.y)) run.sound?.play("whoosh");
          if (got) { run.hurtPlayer(e.def.damage * (e.elite ? 1.6 : 1), e); e.state = 2; e.t = 0.55; } else { e.state = 3; e.t = 0.9; e.tell = false; }
        }
      } else if (e.state === 2) {
        e.t -= dt;
        if (run.dashT > 0 || dist < e.r + 16 || e.t <= 0) { e.state = 3; e.t = 0.7; e.tell = false; break; }
        const p = { x: px, y: py }; run.col.move(p, ((e.x - px) / dist) * 215 * dt, ((e.y - py) / dist) * 215 * dt, 6); run.px = p.x; run.py = p.y;
        if (Math.random() < 0.6) run.particles.push({ x: px, y: py - 6, vx: (Math.random() - 0.5) * 40, vy: -30, life: 0.3, max: 0.3, color: "#8affdc", size: 1, kind: "shard" });
      } else { e.t -= dt; if (e.t <= 0) { e.state = 0; e.cd = 3.4; } }
      break;
    }
    case "conductor": {
      // Stays away, blows the whistle, and a car that is long gone runs over the marked line: Strays and crowd alike.
      if (e.state === 0) {
        moveToward(run, e, px, py, dist < 120 ? -speed : dist > 175 ? speed : speed * 0.25, dt);
        if (e.cd <= 0 && dist < 250) {
          e.state = 1; e.t = 1.05; e.tell = true; const flat = run.rng.chance(0.5), way = run.rng.chance(0.5) ? 1 : -1;
          e.dx = flat ? way : 0; e.dy = flat ? 0 : way; e.ax = px - e.dx * CAR_RUN * 0.5; e.ay = py - e.dy * CAR_RUN * 0.5; e.face = px > e.x ? 1 : -1;
          run.telegraphs.push({ x: e.ax, y: e.ay, r: 4, t: 0, max: 1.05, color: "#8ac8ff", line: { dx: e.dx, dy: e.dy, len: CAR_RUN, w: 30 }, own: e.id }); if (run.inView(e.x, e.y)) run.sound?.play("whistle");
        }
      } else if (e.state === 1) { if ((e.t -= dt) <= 0) { e.state = 2; e.t = CAR_TIME; e.tell = false; run.shake = Math.max(run.shake, 0.3); if (run.inView(px, py)) run.sound?.play("whoosh"); } }
      else if (e.state === 2) {
        const was = 1 - e.t / CAR_TIME; e.t -= dt; const u = 1 - Math.max(0, e.t) / CAR_TIME, at = CAR_RUN * u, from = CAR_RUN * was, S = run.waveScale();
        const cut = (x: number, y: number, r: number) => { const a = (x - e.ax!) * e.dx + (y - e.ay!) * e.dy, o = Math.abs((x - e.ax!) * e.dy - (y - e.ay!) * e.dx); return a > from - 26 && a < at + 8 && o < 15 + r; };
        if (run.dashT <= 0 && cut(px, py, 3)) run.hurtPlayer(e.def.damage * (e.elite ? 1.6 : 1), e);
        const old = run.src; run.src = "car";
        run.eachEnemyNear(e.ax! + e.dx * at, e.ay! + e.dy * at, 60, (o) => { if (o !== e && !o.def.structure && !o.def.boss && cut(o.x, o.y, o.r * 0.5)) run.dealDamage(o, 9 * S, null, { noCrit: true, quiet: true }); });
        run.src = old;
        if (e.t <= 0) { e.state = 3; e.t = 0.5; }
      } else { e.t -= dt; if (e.t <= 0) { e.state = 0; e.cd = 4; } }
      break;
    }
    case "nest": updateNest(run, e); break;
    case "rival": run.rivals.think(run, e, dt, dist, speed); break;
    case "bomber": {
      // Circles over the player and drops a bomb on the spot it marks.
      const a = e.life * 1.3 + e.id;
      moveToward(run, e, px + Math.cos(a) * 70, py + Math.sin(a) * 45, speed, dt);
      e.tell = e.cd < 0.4 && dist < 210;
      if (e.cd <= 0 && dist < 210) {
        e.cd = 2.8;
        const tx = px, ty = py, dmg = e.def.damage * (e.elite ? 2 : 1) * Math.max(1, run.waveScale() * 0.35);
        run.telegraphs.push({ x: tx, y: ty, r: 26, t: 0, max: 0.9, color: "#ff8a3a", onDone: () => run.explode(tx, ty, 26, dmg, null, true) });
      }
      break;
    }
    case "tagger": {
      // Keeps about 120 px away and tags the player with a fan of paint darts that slow on a hit.
      const ang = Math.atan2(e.y - py, e.x - px);
      moveToward(run, e, px + Math.cos(ang) * 120, py + Math.sin(ang) * 85, speed, dt);
      e.tell = e.cd < 0.4 && dist < 220;
      if (e.cd <= 0 && dist < 220) {
        e.cd = 3;
        const base = Math.atan2(py - 10 - (e.y - 16), px - e.x);
        for (const off of [-0.18, 0, 0.18]) enemyShot(run, "dart", e.x, e.y - 16, Math.cos(base + off), Math.sin(base + off), 150, e.def.damage, 4);
      }
      break;
    }
    case "seagull": {
      if (e.state === 0) {
        const a = e.life * 1.6 + e.id;
        moveToward(run, e, px + Math.cos(a) * 110, py + Math.sin(a) * 70, speed, dt);
        if (e.cd <= 0 && dist < 170) {
          e.state = 1; e.t = 0.6; e.tell = true;
          e.dx = (px - e.x) / dist; e.dy = (py - e.y) / dist;
          run.telegraphs.push({ x: e.x, y: e.y, r: 4, t: 0, max: 0.6, color: "#f0e0c0", line: { dx: e.dx, dy: e.dy, len: 220, w: 12 }, own: e.id });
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
        if (dist < 70 && e.cd <= 0) { e.state = 1; e.t = 0.8; e.tell = true; run.telegraphs.push({ x: e.x, y: e.y, r: 50, t: 0, max: 0.8, color: "#ff7a3a", own: e.id }); }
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
        if (dist < 26 || e.t <= 0) { e.state = 2; e.t = 0.7; e.tell = true; run.telegraphs.push({ x: e.x, y: e.y, r: 34, t: 0, max: 0.7, color: "#ff5a4a", own: e.id }); }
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
    case "ratking": bossRatKing(run, e, dt, dist, speed); break;
    case "lookout": {
      e.tell = e.cd < 0.4 && dist < 210;
      if (e.cd <= 0 && dist < 210) {
        e.cd = 1.8;
        enemyLob(run, "bottle", e.x, e.y - 40, px, py, e.def.damage, 20, 0.9);
      }
      break;
    }
    case "mortar": {
      if (run.deeds?.held(run)) { e.tell = false; break; } // rules 4: quiet while a keeper is about
      e.tell = e.cd < 0.5 && dist < 300;
      if (e.cd <= 0 && dist < 300) {
        e.cd = 3.4;
        enemyLob(run, "shell", e.x, e.y - 20, px + run.rng.range(-16, 16), py + run.rng.range(-12, 12), e.def.damage, 36, 1.3);
      }
      break;
    }
    default:
      if (updateClockwork(run, e, dt, dist, speed, contact, moveToward)) break;
      if (e.def.boss && BOSSES[e.kind]) runBoss(run, e, dt, dist, speed, BOSSES[e.kind]!);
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
// Where Plague Breath's clouds land: rows of 1, 2, 3 and 3 along his aim (e.dx, e.dy), widening with distance.
function plagueBreath(e: Enemy) {
  const base = Math.atan2(e.dy, e.dx), pts: [number, number][] = [];
  [[60, 1], [120, 2], [180, 3], [240, 3]].forEach(([d, n]) => {
    for (let i = 0; i < n; i++) { const a = base + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 0.62); pts.push([e.x + Math.cos(a) * d, e.y + Math.sin(a) * d]); }
  });
  return pts;
}

const RAT_GOLD = "#ffd25c";
function bossRatKing(run: Run, e: Enemy, dt: number, dist: number, speed: number) {
  const b = e.boss!, p2 = b.phase > 0;
  // In a later place of the row his blows are measured like everybody else's (rules 4); in the first one they stay as they were.
  const even = run.rules >= 4 && (e.boss!.place ?? 0) > 0 ? (1 + run.wave * 0.012) / (1 + run.wave * 0.035) : 1;
  const hit = (k: number) => run.stats.maxHp * k * (p2 ? 1.45 : 1) * even;
  e.t -= dt;
  if (b.inv) b.inv = Math.max(0, b.inv - dt);
  if (b.phase === 0 && turnsNow(run, e)) {
    b.phase = 1; b.inv = 1.8; b.z = 0; b.held = false;
    e.state = 9; e.t = 1.8; e.tell = true;
    if (run.duo) run.onEvent("phase2", turnLine(run, e, ""), e.kind); else run.onEvent("toast", "PHASE 2: BIG CHEESE IS FURIOUS");
    run.shake = 1; run.sound?.play("c:turn:ratking"); if (run.turnNow) MECHANICS.ratking?.turn?.(run, e);
    run.ring(e.x, e.y, 260, 220, hit(0.15), null, "#ff5a4a", { hostile: true, width: 8 });
    if (!run.duo) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; run.addEnemy("rat", e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60); }
    return;
  }
  if (e.state === 9) { if (e.t <= 0) { e.state = 0; e.cd = 0.8; e.tell = false; } return; }
  // His second round (wave 55, game/late): new tricks run as states 5 and 6. They take their share of the health like every other keeper's.
  const L = b.late, late = (ang: number): Ctx => ({ run, e, p2, hit: (k) => (even < 1 ? hit(k) : (hit(k) * (1 + run.wave * 0.012)) / (1 + run.wave * 0.035)), ang, dist, col: RAT_GOLD });
  if (L && e.state === 0 && lastStand(run, e, RAT_GOLD)) return;
  if (e.state === 0) {
    const to = walkTo(run, e); moveToward(run, e, to.x, to.y, speed * (p2 ? 1.5 : 1), dt);
    if (dist < e.r + 8) run.hurtPlayer(hit(0.12), e);
    if (e.cd <= 0 && mayStrike(run, e)) {
      // Weighted by distance; a third repeat in a row is ruled out.
      const w = dist > 170 ? [3, 1.5, 1] : dist < 100 ? [0.7, 2, 3] : [1.2, 1.5, 1.4];
      if (p2 || L?.mixed) w.push(dist < 220 ? 1.4 : 0.6); // 4: Plague Breath, phase two only (owner 17.11.: new moves, not the old ones harder)
      if (L) { if (w.length < 4) w.push(0); for (const t of L.tricks) w.push(t.free?.(late(0)) ?? true ? 1.5 : 0); }
      const last = b.last ?? [], first = L && lateFirst(b, late(0));
      if (last.length >= 2 && last[0] === last[1]) w[last[0] - 1] = 0;
      e.state = 1 + (first !== undefined ? 4 + first : run.rng.weighted(w.map((x, i) => [i, x] as const)));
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
          run.telegraphs.push({ x: e.x, y: e.y, r: 10, t: 0, max: e.t, color: "#ffd25c", line: { dx: Math.cos(a), dy: Math.sin(a), len: full ? 460 : 110, w: 30 }, own: e.id });
        }
      }
      if (e.state === 4) { e.t = 1.05; for (const [x, y] of plagueBreath(e)) run.telegraphs.push({ x, y, r: 30, t: 0, max: e.t, color: "#8ad83a", own: e.id }); }
      // Playtest 26.10.: three leaps in a row could not be dodged; phase two chains two, with a real pause between.
      if (e.state > 4) { const t = L!.tricks[e.state - 5]; e.t = t.windup * (p2 ? 0.8 : 1) * run.rng.range(0.85, 1.3); callOut(run, e, t.name, RAT_GOLD); }
      if (e.state === 3) { b.pattern = p2 ? 2 : 1; e.t = b.v === 1 && !p2 ? 1.1 : 0.35; }
    }
    return;
  }
  if (e.state > 4) {
    if (e.t > 0) return;
    run.sound?.play("throw");
    e.cd = L!.tricks[e.state - 5].go(late(Math.atan2(e.dy, e.dx))) + (p2 ? 1.1 : 1.8) * run.rng.range(0.8, 1.25) * breath(run, e); e.state = 0; e.tell = false;
    return;
  }
  // Delayed release now and then: hold the swing a moment longer, so mashing dash early whiffs; reading it works.
  const feint = p2 ? 0.25 : 0.15;
  if (e.t <= 0 && !b.held && e.state < 3 && run.rng.chance(feint)) { b.held = true; e.t = run.rng.range(0.25, 0.5); return; }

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
    e.state = 0; e.cd = (p2 ? 1.1 : 2.2) * run.rng.range(0.8, 1.25) * breath(run, e); e.tell = false;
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
    e.state = 0; e.cd = (p2 ? 2 : 3.2) * run.rng.range(0.8, 1.2) * breath(run, e); e.tell = false;
    return;
  }
  // 4: Plague Breath (phase two). A cone of plague clouds rolls out from him and lingers, taking the ground near him
  // away for a few seconds: get out to the side, not back. Marked for the whole windup.
  if (e.state === 4) {
    if (e.t > 0) return;
    plagueBreath(e).forEach(([x, y], k) => run.later(Math.floor(k / 3) * 0.12, () => run.zones.push({ kind: "acid", x, y, r: 30, dps: hit(0.05), el: "toxic", t: 0, life: 4, tick: 0, hostile: true })));
    run.sound?.play("throw"); run.shake = Math.max(run.shake, 0.5);
    e.state = 0; e.cd = 2.1 * run.rng.range(0.85, 1.2) * breath(run, e); e.tell = false;
    return;
  }
  // 3: Belly Flop. Phase 1 variant 1 crouches long (the feint), variant 2 throws two wheels on landing.
  if (e.state === 3) {
    if (e.t > 0) return;
    // Owner 26.10.: the jump has to be dodgeable. He follows the player only for the first half of the air time,
    // then the landing spot locks and is marked on the ground; dashing out of the mark avoids the hit.
    if (b.air === undefined) { b.air = (p2 ? 0.95 : 1.1) * run.rng.range(0.9, 1.1); b.tx = undefined; }
    const air = -e.t, lockAt = b.air * 0.35;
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
    // Only the last landing of a chain sends the shockwave.
    if (b.pattern === 1) run.ring(e.x, e.y, 150, 175, hit(0.12), null, p2 ? "#ff5a4a" : "#ffd25c", { hostile: true, width: 5 });
    if (!p2 && b.v === 2) for (const a of [0, Math.PI]) { const r0 = Math.atan2(run.py - e.y, run.px - e.x) + Math.PI / 2 + a; run.shots.push({ kind: "wheel", x: e.x, y: e.y - 8, vx: Math.cos(r0) * 240, vy: Math.sin(r0) * 240, r: 13, damage: hit(0.2), el: null, life: 1.6, pierce: 0, hit: new Set(), hostile: true, t: 0, wmode: "curve", turn: a ? 1.2 : -1.2 }); }
    run.shake = 1;
    b.pattern--;
    if (b.pattern > 0) { e.t = run.rng.range(0.75, 1); return; }
    e.state = 0; e.cd = (p2 ? 1.4 : 2.6) * run.rng.range(0.8, 1.25) * breath(run, e); e.tell = false;
  }
}

export { ELEMENT_COLOR };
