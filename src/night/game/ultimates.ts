import type { ClassId } from "../data/content";
import type { Run } from "./run";
import type { El, Enemy, Shot } from "./types";

// One screen-clearing move per class. Charged by kills and boss damage (see Run.chargeUlt),
// fired with Q. All gameplay randomness goes through run.rng so replays stay exact.
export type UltDef = { name: string; color: string; duration: number; blurb: string };
export const ULTIMATES: Record<ClassId, UltDef> = {
  cat: { name: "Flash Mob", color: "#9ae8ff", duration: 2.4, blurb: "A blinding camera flash stuns the street, then lightning arcs to everything in sight." },
  bear: { name: "Ronin Storm", color: "#fff2c8", duration: 2.6, blurb: "Untouchable. Blink from foe to foe and cut through everything in between." },
  devil: { name: "Hellgate", color: "#ff6a2a", duration: 3.2, blurb: "The sky opens and meteors rain on every enemy around you." },
  frog: { name: "Mic Drop", color: "#a8ff6a", duration: 2.2, blurb: "Four colossal bass quakes stun and poison the whole block." },
  bunny: { name: "Duck Nuke", color: "#7ad8ff", duration: 2.0, blurb: "A giant duck falls on the biggest crowd and freezes the street." },
  robot: { name: "Juggernaut", color: "#ffd25c", duration: 5, blurb: "Overdrive: a three-arm seed spiral and a rocket salvo for five seconds." },
  dog: { name: "Who Let The Dogs Out", color: "#ffd25c", duration: 2.4, blurb: "A pack of hounds tears across the street in both directions." },
  human: { name: "Lights Out", color: "#8a2ad8", duration: 2.6, blurb: "The street goes dark. Shadow clones execute every marked or wounded enemy in sight." },
  dragon: { name: "Inferno Dive", color: "#ff8a3a", duration: 1.6, blurb: "Take to the sky, then crash down in a firestorm that leaves the street burning." },
  zombie: { name: "Night of the Dead", color: "#8cf05a", duration: 3, blurb: "Two dozen of tonight's dead claw out of the street and fight for you." },
  bull: { name: "Frenzy", color: "#ff3a3a", duration: 6, blurb: "Six seconds unstoppable: full rage, faster feet, and every punch is a shockwave." },
  alien: { name: "Event Horizon", color: "#8a4aff", duration: 3.2, blurb: "A black hole opens on you and drags the whole street into it, then implodes. Bosses resist its pull and take 25% damage." },
};

// Ultimate levels (run.ultLevel, raised every second boss): +25% damage and +10% duration per level; at ULT_MAX it
// evolves and fires a shorter encore right after the first cast.
export const ULT_MAX = 5;

// Bosses take a fraction so an ultimate is a burst, not a boss skip.
const BOSS_SHARE = 0.25;
function hit(run: Run, e: Enemy, mult: number, el: El, opts: Parameters<Run["dealDamage"]>[3] = {}) {
  return run.dealDamage(e, run.ultBase * mult * (e.def.boss ? BOSS_SHARE : 1), el, opts);
}
function foesInView(run: Run) {
  return run.enemies.filter((e) => !e.dead && e.spawn <= 0 && run.inView(e.x, e.y));
}
function pick(run: Run, list: Enemy[]) { return list.length ? list[run.rng.int(list.length)] : null; }
function blast(run: Run, x: number, y: number, r: number, mult: number, el: El, extra: Parameters<Run["dealDamage"]>[3] = {}) {
  run.explodeFx(x, y, r, el);
  run.smash(x, y, r);
  run.eachEnemyNear(x, y, r + 16, (e) => {
    const d = Math.hypot(e.x - x, e.y - y);
    if (d > r + e.r) return;
    hit(run, e, mult, el, { knock: 140, kx: (e.x - x) / (d || 1), ky: (e.y - y) / (d || 1), ...extra });
  });
}
function shoot(run: Run, kind: Shot["kind"], x: number, y: number, a: number, speed: number, damage: number, el: El, extra: Partial<Shot> = {}) {
  run.shots.push({ kind, x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 4, damage, el, life: 1.2, pierce: 0, hit: new Set(), hostile: false, t: 0, ...extra });
}

export function startUltimate(run: Run) {
  const def = ULTIMATES[run.classId];
  const up = run.ultLevel - 1;
  run.ultT = def.duration * (1 + up * 0.1) * (run.ultEcho ? 0.6 : 1);
  run.ultAcc = 0;
  run.ultHit.clear();
  // Scales with the same curve as enemy health, so an ultimate always clears regular mobs.
  run.ultBase = 26 * run.waveScale() * run.heat * (1 + run.level * 0.02) * (1 + up * 0.25);
  run.ultFlash = 1;
  run.hitStop = Math.max(run.hitStop, 0.3);
  run.shake = 1;
  run.castT = 0.5;
  run.sound?.play(`c:ult:${run.classId}`);
  run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.6, max: 0.6, color: def.color, size: 90, kind: "flash" });
  run.particles.push({ x: run.px, y: run.py - 6, vx: 0, vy: 0, life: 0.7, max: 0.7, color: def.color, size: 200, kind: "ring" });
  run.onEvent("ult", run.ultEcho ? "ENCORE!" : run.ultLevel > 1 ? `${def.name.toUpperCase()} ${["", "II", "III", "IV", "MAX"][up]}` : def.name.toUpperCase(), run.classId);
  // A beat of slow motion as the cut-in slams in.
  run.hitStop = Math.max(run.hitStop, 0.12);
  run.shake = 1;
  const { px, py } = run;
  switch (run.classId) {
    case "cat": {
      // The flash itself: everything on screen is stunned and zapped once.
      for (const e of foesInView(run)) { hit(run, e, 0.6, "volt", { quiet: true }); e.stun = Math.max(e.stun, e.def.boss ? 0.4 : 1.6); }
      run.sound?.play("zap");
      break;
    }
    case "bear":
      run.iframes = def.duration + 0.3;
      break;
    case "frog": {
      const quake = (delay: number, max: number, mult: number) => run.later(delay, () => {
        run.ring(run.px, run.py - 4, max, 330, run.ultBase * mult, "toxic", "#a8ff6a", { knock: 320, width: 12, stun: 1.1, poison: true, smash: true, big: true });
        run.particles.push({ x: run.px, y: run.py - 10, vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#c8ff6a", size: 70, kind: "flash" });
        run.shake = 1;
        run.hitStop = Math.max(run.hitStop, 0.05);
        run.sound?.play("boom");
      });
      quake(0, 260, 0.9); quake(0.45, 300, 0.9); quake(0.9, 340, 0.9); quake(1.5, 420, 1.6);
      break;
    }
    case "human":
      run.iframes = def.duration + 0.3;
      break;
    case "dog":
      // Lanes of hounds charge from both screen edges.
      for (let i = 0; i < 16; i++) {
        const dir = i % 2 ? 1 : -1, lane = Math.floor(i / 2), y = py - 190 + lane * 48 + run.rng.range(-8, 8);
        run.later(lane * 0.07, () => run.shots.push({ kind: "dog", x: run.px - dir * 380, y, vx: dir * 380, vy: 0, r: 12, damage: run.ultBase * 0.8, el: null, life: 2.2, pierce: 999, hit: new Set(), hostile: false, t: 0 }));
      }
      break;
    case "dragon":
      run.iframes = def.duration + 0.4;
      run.lift = 0;
      break;
    case "zombie":
      // Raise the night's dead in a ring around you; they burst when they fade.
      for (let i = 0; i < 24; i++) {
        const kind = run.recentKills.length ? run.recentKills[run.rng.int(run.recentKills.length)] : "rat";
        const a = (i / 24) * Math.PI * 2, d = 50 + run.rng.range(0, 110);
        run.raiseGhost(kind, px + Math.cos(a) * d, py + Math.sin(a) * d * 0.75, 9, run.ultBase * 0.35, true);
      }
      break;
    case "bull":
      run.rage = 1;
      run.iframes = def.duration + 0.2;
      run.ring(px, py - 4, 220, 420, run.ultBase, null, "#ff3a3a", { knock: 320, width: 12, stun: 0.8, big: true });
      break;
    case "alien": {
      // A screen-sized well on the player; bosses only feel a tug.
      const z = run.spawnWell(px, py, 300, run.ultBase * 1.6, def.duration, 260, true);
      z.dps = run.ultBase * 1.6;
      run.iframes = Math.max(run.iframes, 0.6);
      break;
    }
    case "bunny": {
      // Aim at the densest crowd on screen.
      const foes = foesInView(run);
      let best = foes[0] ?? null, bestN = -1;
      for (let i = 0; i < Math.min(40, foes.length); i++) {
        const f = foes[(i * 7) % foes.length];
        let n = 0;
        run.eachEnemyNear(f.x, f.y, 80, () => n++);
        if (n > bestN) { bestN = n; best = f; }
      }
      const tx = best ? best.x : px + run.face * 120, ty = best ? best.y : py;
      run.telegraphs.push({ x: tx, y: ty, r: 130, t: 0, max: 1.1, color: "#7ad8ff", drop: "duck", onDone: () => {
        blast(run, tx, ty, 130, 3, "frost", { freeze: 2.5, slow: 0.6, slowT: 3 });
        for (const e of foesInView(run)) if (!e.def.boss && !e.def.structure) e.freeze = Math.max(e.freeze, 2.2);
        for (let i = 0; i < 10; i++) shoot(run, "bigduck", tx, ty - 10, (i / 10) * Math.PI * 2, 170, run.ultBase * 0.8, "frost", { pierce: 999, r: 14, life: 1.6, evo: true });
        run.ultFlash = 0.7;
        run.shake = 1;
        run.hitStop = Math.max(run.hitStop, 0.2);
        run.sound?.play("break");
      } });
      break;
    }
  }
}

export function updateUltimate(run: Run, dt: number) {
  run.ultAcc -= dt;
  const def = ULTIMATES[run.classId];
  // Class aura sparks while active.
  if (run.particles.length < 800) {
    const a = run.time * 9;
    run.particles.push({ x: run.px + Math.cos(a) * 16, y: run.py - 12 + Math.sin(a) * 8, vx: 0, vy: -20, life: 0.4, max: 0.4, color: def.color, size: 1, kind: "glow" });
  }
  if (run.classId === "dragon") {
    // Climb for 0.7 s, dive for 0.35 s, then the impact.
    const el = def.duration - run.ultT;
    run.lift = el < 0.7 ? el / 0.7 : Math.max(0, 1 - (el - 0.7) / 0.35);
    if (el >= 1.05 && run.ultAcc > -50) {
      run.ultAcc = -99;
      blast(run, run.px, run.py, 170, 3, "fire", { burn: run.ultBase * 0.4, stun: 0.6 });
      run.ring(run.px, run.py - 4, 260, 420, run.ultBase, "fire", "#ff8a3a", { knock: 300, width: 14, big: true });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; run.zones.push({ kind: "lava", x: run.px + Math.cos(a) * 90, y: run.py + Math.sin(a) * 65, r: 34, dps: run.ultBase * 0.3, el: "fire", t: 0, life: 4, tick: 0, hostile: false, evo: true, lv: 6 }); }
      run.ultFlash = 0.8; run.shake = 1; run.hitStop = Math.max(run.hitStop, 0.25);
      run.sound?.play("boom");
    }
    return;
  }
  if (run.ultAcc > 0) return;
  switch (run.classId) {
    case "cat": {
      run.ultAcc = 0.07;
      const first = pick(run, foesInView(run));
      if (!first) break;
      // Each strike chains to the two nearest neighbours.
      const pts = [{ x: run.px, y: run.py - 14 }];
      const seen = new Set<number>();
      let cur: Enemy | null = first;
      for (let k = 0; k < 3 && cur; k++) {
        seen.add(cur.id);
        pts.push({ x: cur.x, y: cur.y - cur.r });
        hit(run, cur, 0.8, "volt", { stun: 0.3 });
        run.burst(cur.x, cur.y - cur.r, "#9ae8ff", 4, 80, "spark");
        cur = run.nearest(cur.x, cur.y, 90, seen, false);
      }
      run.beams.push({ pts, life: 0.22, max: 0.22, color: "#9ae8ff", width: 2, jag: 7 });
      run.sound?.play("zap");
      break;
    }
    case "bear": {
      run.ultAcc = 0.14;
      let target = run.nearest(run.px, run.py, 220, run.ultHit, false);
      if (!target) { run.ultHit.clear(); target = run.nearest(run.px, run.py, 220, undefined, false); }
      if (!target) break;
      run.ultHit.add(target.id);
      const x0 = run.px, y0 = run.py;
      const dx = target.x - x0, dy = target.y - y0, d = Math.hypot(dx, dy) || 1;
      const pos = { x: x0, y: y0 };
      run.col.move(pos, dx + (dx / d) * 14, dy + (dy / d) * 14, 6);
      run.px = pos.x; run.py = pos.y;
      run.face = dx >= 0 ? 1 : -1;
      // Cut everything along the dash line.
      const sx = run.px - x0, sy = run.py - y0, len = Math.hypot(sx, sy) || 1;
      run.eachEnemyNear((x0 + run.px) / 2, (y0 + run.py) / 2, len / 2 + 30, (e) => {
        const t = Math.max(0, Math.min(1, ((e.x - x0) * sx + (e.y - y0) * sy) / (len * len)));
        const ex = x0 + sx * t - e.x, ey = y0 + sy * t - e.y;
        if (Math.hypot(ex, ey) > 20 + e.r) return;
        hit(run, e, 1.6, null, { shieldPierce: 1, knock: 120, kx: -sy / len, ky: sx / len });
        run.burst(e.x, e.y - e.r, "#fff2c8", 3, 90, "spark");
      });
      run.beams.push({ pts: [{ x: x0, y: y0 - 12 }, { x: run.px, y: run.py - 12 }], life: 0.25, max: 0.25, color: "#fff2c8", width: 3 });
      run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#b8e8ff", size: 54, kind: "slash", angle: Math.atan2(dy, dx), arc: 2.8 });
      for (let i = 0; i < 4; i++) run.particles.push({ x: x0 + sx * (i / 4), y: y0 - 12 + sy * (i / 4), vx: 0, vy: 0, life: 0.35, max: 0.35, color: "#fff2c8", size: 1, kind: "glow" });
      run.shake = Math.min(1, run.shake + 0.3);
      run.sound?.play("throw");
      if (run.ultT <= run.ultAcc) {
        // Finisher: a sheathing shockwave.
        run.ring(run.px, run.py - 4, 160, 420, run.ultBase * 1.2, null, "#fff2c8", { knock: 260, width: 9, stun: 0.8, big: true });
        run.hitStop = Math.max(run.hitStop, 0.12);
      }
      break;
    }
    case "devil": {
      run.ultAcc = 0.09;
      const f = pick(run, foesInView(run));
      const tx = f ? f.x : run.px + run.rng.range(-200, 200), ty = f ? f.y : run.py + run.rng.range(-130, 130);
      const r = 34 * run.stats.area;
      run.telegraphs.push({ x: tx, y: ty, r, t: 0, max: 0.45, color: "#ff6a2a", drop: "meteor", onDone: () => {
        blast(run, tx, ty, r, 1.1, "fire", { burn: run.ultBase * 0.15 });
        if (run.rng.chance(0.35)) run.zones.push({ kind: "fire", x: tx, y: ty, r: r * 0.7, dps: run.ultBase * 0.2, el: "fire", t: 0, life: 2.2, tick: 0, hostile: false, evo: true });
      } });
      break;
    }
    case "human": {
      run.ultAcc = 0.1;
      const foes = foesInView(run);
      // Prefer marked or wounded targets; they die outright unless they are bosses.
      const weak = foes.filter((e) => !e.def.structure && ((e.mark !== undefined && run.time - e.mark < 6) || e.hp < e.max * 0.5));
      const e = pick(run, weak.length ? weak : foes);
      if (!e) break;
      if (!e.def.boss && !e.def.structure && weak.includes(e)) { e.hp = 0; run.kill(e); }
      else hit(run, e, 2.5, null, { shieldPierce: 1 });
      run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#8a2ad8", size: 34, kind: "slash", angle: run.rng.range(0, 6.28), arc: 2.4 });
      run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#e8d8ff", size: e.r + 6, kind: "cut", angle: run.rng.range(0, 6.28) });
      run.sound?.play("throw");
      break;
    }
    case "robot": {
      run.ultAcc = 0.045;
      for (let arm = 0; arm < 3; arm++) shoot(run, "seed", run.px, run.py - 14, run.time * 7 + (arm * Math.PI * 2) / 3, 300, run.ultBase * 0.35, null, { r: 3, life: 0.9, pierce: 1 });
      run.sound?.play("shot");
      // Every 8th tick a rocket at a random target.
      if (Math.round(run.ultT / 0.045) % 8 === 0) {
        const f = pick(run, foesInView(run));
        if (f) shoot(run, "rocket", run.px, run.py - 20, Math.atan2(f.y - run.py, f.x - run.px), 90, run.ultBase * 0.9, "fire", { target: f, life: 3, r: 4, evo: true, bounce: 3 });
      }
      break;
    }
    default:
      run.ultAcc = 99;
  }
}
