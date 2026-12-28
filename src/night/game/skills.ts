import { SKILLS, ELEMENT_COLOR, type Element, type SkillId } from "../data/content";
import type { Run } from "./run";
import type { Enemy, OwnedSkill, Particle, Shot } from "./types";
import type { Cue } from "../core/audio";
import { STRAY_ACT, STRAY_CUE } from "../strays";
import type { Kit } from "../strays/api";
import { muzzle, turnHead } from "./aim";
import { lateAims, markAim, noteAim } from "./gaze";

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
    if (run.particles.length < 880) run.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: big ? 0.28 : 0.16, max: big ? 0.28 : 0.16, color: run.rage > 0.5 ? "#ff5a3a" : "#ffd25c", size: (big ? 20 : 11) + run.rage * 8, kind: "star", angle: Math.random() * 6.28 });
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

// ---------------------------------------------------------------- Tollan-style hit effects (owner 26.10.: "bigger, punchier",
// and each one has to fit its skill): ice splinters and mists, poison bubbles, lightning forks, blunt hits throw dust
// and rubble, blades leave crossing cuts, balloons rain confetti, bones crack into splinters, sound rolls out in rings.
// Visual and audio only (Math.random is fine here; the simulation never reads particles).
export type Fx = "fire" | "ice" | "volt" | "toxic" | "blunt" | "blade" | "shadow" | "confetti" | "bone" | "sound" | "laser" | "cosmic";
const FX_COLOR: Record<Fx, string> = { fire: "#ff6a2a", ice: "#9ae8ff", volt: "#c39bff", toxic: "#8cf05a", blunt: "#ffd8a0", blade: "#e8f4ff", shadow: "#8a2ad8", confetti: "#ffd25c", bone: "#efe6d0", sound: "#c8ff8a", laser: "#ff3a4a", cosmic: "#5af0ff" };
const FX_SOUND: Partial<Record<Fx, Cue>> = { fire: "fire", ice: "ice", volt: "zap", toxic: "bubble", blunt: "slam", blade: "blade", shadow: "blade", confetti: "pop", bone: "crack", laser: "laser", cosmic: "beam" };
const CONFETTI = ["#ff5a7a", "#ffd25c", "#5ad8ff", "#8cf05a", "#c39bff"];
export function impact(run: Run, x: number, y: number, r: number, fx: Fx, heavy = false, color = FX_COLOR[fx]) {
  const P = (q: Partial<Particle> & { kind: Particle["kind"] }) => { if (run.particles.length < 900) run.particles.push({ x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, color, size: 1, ...q } as Particle); };
  const radial = (n: number, sp: number, q: Partial<Particle> & { kind: Particle["kind"] }, lift = 0) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, v = sp * (0.6 + Math.random() * 0.8); P({ vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - lift, ...q }); }
  };
  const k = heavy ? 1.6 : 1;
  // Hand-painted flipbook (gfx/fxbook) at this spot: book, ramp, radius, lifetime, optional slash direction.
  const F = (book: string, pal: string, rr: number, life: number, q: Partial<Particle> = {}) => P({ kind: "fx", text: book, el: pal, size: rr, life, max: life, ...q });
  // Drawn well past the hit radius (owner 27.10.: "a notch more unfair than Tollan"); heavy hits bigger still.
  const R = r * (heavy ? 1.6 : 1.3);
  const decal = (kind: string, rr: number) => P({ kind: "fx", text: "scorch", el: kind, size: rr, life: 2.6, max: 2.6, y: y + 3 });
  switch (fx) {
    case "fire":
      F("blast", "fire", R * 1.1, 0.55);
      decal("fire", R * 0.9);
      if (heavy) { F("ring", "#ffd25c", R * 2, 0.45); for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2, d = R * (0.6 + Math.random() * 0.5); F("blast", "fire", R * 0.35, 0.45, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7 }); } }
      F("ring", "fire", R * 1.5, 0.35);
      radial(8 * k, 120 + r * 2, { kind: "ember", size: 2, life: 0.45, max: 0.45, color: "#ffd25c" });
      for (let i = 0; i < 6 * k; i++) P({ x: x + (Math.random() - 0.5) * r, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 60, kind: "ember", size: 2, life: 0.8, max: 0.8, color: Math.random() < 0.5 ? "#ffd25c" : color });
      break;
    case "ice":
      F("shatter", "frost", R, 0.6);
      decal("frost", R * 0.7);
      F("ring", "frost", R * 1.3, 0.35);
      for (let i = 0; i < 2; i++) F("puff", "#d8f6ff", 4 + Math.random() * 3, 0.8, { x: x + (Math.random() - 0.5) * r * 1.6, y: y + r * 0.3, vy: -8 });
      radial(8 * k, 120 + r * 2, { kind: "shard", size: 2, life: 0.6, max: 0.6, color: "#e8faff", grav: 380 }, 80);
      break;
    case "volt":
    case "cosmic": {
      F("zap", fx === "cosmic" ? "cosmic" : "volt", R, 0.32);
      F("spark", fx === "cosmic" ? "cosmic" : "volt", R * 0.7, 0.24);
      F("ring", fx === "cosmic" ? "cosmic" : "volt", R * 1.4, 0.32);
      if (fx === "cosmic") F("magic", "cosmic", R * 0.9, 0.6);
      radial(6 * k, 160 + r * 3, { kind: "spark", size: 1, life: 0.3, max: 0.3, color: "#ffffff" });
      break;
    }
    case "toxic":
      F("splash", "toxic", R, 0.8);
      decal("toxic", R * 0.8);
      for (let i = 0; i < 2; i++) F("puff", "#5aa83a", 4 + Math.random() * 3, 1, { x: x + (Math.random() - 0.5) * r * 1.4, y: y - r * 0.3, vy: -12 });
      for (let i = 0; i < 6 * k; i++) P({ x: x + (Math.random() - 0.5) * r * 1.4, y: y + (Math.random() - 0.5) * r * 0.6, vx: (Math.random() - 0.5) * 12, vy: -15 - Math.random() * 30, kind: "glow", color: i % 3 ? color : "#e8ff9a", size: 1, life: 0.9, max: 0.9 });
      break;
    case "blunt":
      F("spark", "none", R * 0.7, 0.22);
      F("dust", "dust", R, 0.7, { y: y + 4 });
      decal("dust", R * 0.7);
      F("ring", "dust", R * 1.5, 0.4);
      radial(6 * k, 90 + r * 2, { kind: "shard", color: "#6a5a4a", size: 2, life: 0.8, max: 0.8, grav: 420 }, 120);
      break;
    case "blade":
    case "shadow": {
      const ang = Math.random() * Math.PI * 2;
      F("slash", fx === "shadow" ? "shadow" : "blade", R + 6, 0.24, { angle: ang });
      F("slash", fx === "shadow" ? "shadow" : "blade", R + 2, 0.2, { angle: ang + Math.PI * 0.6 });
      F("spark", fx === "shadow" ? "shadow" : "blade", R * 0.6, 0.2);
      if (fx === "shadow") { F("magic", "shadow", R, 0.55); for (let i = 0; i < 2; i++) F("puff", "#8a3ad8", 4 + Math.random() * 3, 0.8, { x: x + (Math.random() - 0.5) * r * 1.2, y: y + r * 0.2, vy: -18 }); }
      break;
    }
    case "confetti":
      F("flash", "#ffd25c", R * 0.8, 0.14);
      F("ring", "#ffffff", R * 1.3, 0.3);
      for (let i = 0; i < 22 * k; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160; P({ vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, kind: "shard", color: CONFETTI[i % 5], size: 2, life: 1.1, max: 1.1, grav: 240 }); }
      break;
    case "bone":
      F("spark", "bone", R * 0.7, 0.22);
      F("dust", "bone", R * 0.8, 0.6, { y: y + 3 });
      radial(8 * k, 110 + r * 2, { kind: "shard", color: "#efe6d0", size: 2, life: 0.8, max: 0.8, grav: 420 }, 110);
      break;
    case "sound":
      for (let i = 0; i < (heavy ? 3 : 2); i++) F("ring", color, r * (1 + i * 0.6), 0.32 + i * 0.12);
      F("flash", color, r * 0.7, 0.14);
      break;
    case "laser":
      F("flash", "laser", R * 0.9, 0.16);
      F("spark", "laser", R * 0.8, 0.24);
      radial(8 * k, 220, { kind: "spark", size: 1, life: 0.25, max: 0.25, color: "#ffb0b0" });
      break;
  }
  const cue = FX_SOUND[fx];
  if (cue) run.sound?.play(cue);
  run.shake = Math.min(1, run.shake + (heavy ? 0.3 : 0.1));
  if (heavy) run.hitStop = Math.max(run.hitStop, 0.04);
}
// Area hit with knockback away from the centre.
function blast(run: Run, x: number, y: number, r: number, dmg: number, el: Element | null, opts: Parameters<Run["dealDamage"]>[3] = {}, knock = 110) {
  run.smash(x, y, r * 0.6);
  run.eachEnemyNear(x, y, r + 30, (e) => {
    const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
    if (d > r + e.r) return;
    run.dealDamage(e, dmg, el, { knock, kx: dx / (d || 1), ky: dy / (d || 1), burn: el === "fire" ? dmg * 0.2 : 0, poison: el === "toxic" ? dmg * 0.2 : 0, slow: el === "frost" ? 0.4 : 0, slowT: 1, ...opts });
  });
}
// Everything on a line from (x0, y0) along (ux, uy).
function lineHit(run: Run, x0: number, y0: number, ux: number, uy: number, len: number, w: number, dmg: number, el: Element | null, opts: Parameters<Run["dealDamage"]>[3] = {}) {
  run.eachEnemyNear(x0 + ux * len / 2, y0 + uy * len / 2, len / 2 + w + 20, (e) => {
    const ex = e.x - x0, ey = e.y - e.r - y0, along = ex * ux + ey * uy, side = Math.abs(ex * uy - ey * ux);
    if (along > -8 && along < len && side < w + e.r) run.dealDamage(e, dmg, el, { knock: 60, kx: ux, ky: uy, ...opts });
  });
}
// Cone in front of the player.
function cone(run: Run, ang: number, range: number, arc: number, dmg: number, el: Element | null, opts: Parameters<Run["dealDamage"]>[3] = {}) {
  run.eachEnemyNear(run.px, run.py - 12, range + 30, (e) => {
    const dx = e.x - run.px, dy = e.y - e.r - (run.py - 12), d = Math.hypot(dx, dy);
    if (d > range + e.r) return;
    let diff = Math.atan2(dy, dx) - ang;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > arc / 2 + 0.15) return;
    run.dealDamage(e, dmg, el, { kx: dx / (d || 1), ky: dy / (d || 1), ...opts });
  });
}
// The crowd centre: the enemy with the most neighbours among a few near the player.
function crowd(run: Run, x: number, y: number, range: number): Enemy | null {
  let best: Enemy | null = null, score = -1;
  for (let i = 0; i < 6; i++) {
    const e = run.randomNear(x, y, range);
    if (!e) break;
    let n = 0;
    run.eachEnemyNear(e.x, e.y, 50, (o) => { if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 50) n++; });
    if (n > score) { score = n; best = e; }
  }
  return best;
}
// A short dash in a direction (Stage Dive, Zoomies): moves the player like a dash, untouchable on the way.
function lunge(run: Run, ux: number, uy: number, t: number) {
  run.dashX = ux; run.dashY = uy; run.dashT = t; run.iframes = Math.max(run.iframes, t + 0.1);
  run.face = ux >= 0 ? 1 : -1;
}

// ---------------------------------------------------------------- character junk (owner 28.10.): thrown, dropped and
// placed things drawn from gfx/fun by name; what they do lives in the hooks.
function junk(run: Run, art: string, x: number, y: number, vx: number, vy: number, damage: number, el: Shot["el"], extra: Partial<Shot> = {}): Shot {
  const s: Shot = { kind: "junk", art, x, y, vx, vy, r: 5, damage, el, life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, ...extra };
  run.shots.push(s);
  return s;
}
// Lobbed from the player in an arc; land() runs where it comes down.
function toss(run: Run, art: string, tx: number, ty: number, damage: number, el: Shot["el"], flight: number, land: (s: Shot) => void, extra: Partial<Shot> = {}) {
  const x = run.px, y = run.py - 18;
  return junk(run, art, x, y, 0, 0, damage, el, { sx: x, sy: y, tx, ty, flight, life: flight + 1, land, ...extra });
}
// Falls straight down onto (tx, ty) from above the screen.
function dropOn(run: Run, art: string, tx: number, ty: number, damage: number, el: Shot["el"], flight: number, land: (s: Shot) => void, extra: Partial<Shot> = {}) {
  return junk(run, art, tx, ty - 170, 0, 0, damage, el, { sx: tx, sy: ty - 170, tx, ty, flight, life: flight + 1, land, drop: true, ghost: true, ...extra });
}
// Drags enemies toward a point like a small gravity well (bosses barely move).
function drag(run: Run, x: number, y: number, r: number, speed: number, dt: number) {
  run.eachEnemyNear(x, y, r + 20, (e) => {
    if (e.def.structure) return;
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy);
    if (d > r + e.r || d < 3) return;
    const k = (e.def.boss ? 0.15 : 1) * speed * dt;
    run.col.move(e, (dx / d) * k, (dy / d) * k, e.r * 0.6);
  });
}
// A little word over the action ("HKK!", "CRASH!"); cosmetic, so plain Math.random decides how often.
// The pixel font has no asterisk (it draws a cross), so "*beep*" style quips lose their stars.
function quip(run: Run, x: number, y: number, text: string, color: string, p = 0.35) {
  if (Math.random() < p && run.particles.length < 800) run.particles.push({ x, y, vx: 0, vy: -24, life: 0.8, max: 0.8, color, size: 1, kind: "text", text: text.split("*").join(""), big: true });
}

// Each Stray-only skill has its own sound when it goes off (owner 28.10.).
const SKILL_CUE: Partial<Record<string, Cue>> = { laserpointer: "pew", hairball: "hack", tabletop: "clink", salmonslap: "splat", honeypot: "glug", hibernate: "snore", carrotcannon: "thunk", duckmines: "quack", bubblebath: "bubble", smokerings: "puff", fineprint: "scribble", hairspray: "spray", tongue: "boing", flyswarm: "buzz", disstrack: "scratch", clowncar: "honk", jugglepins: "tock", squirtflower: "squirt", cowdrop: "moo", mindcontrol: "warble", cropcircle: "hum", hydrant: "spray", wetshake: "rattle", rubberchicken: "squeak", bananapeel: "slip", cardboardbox: "thud", pickpocket: "jingle", goldhoard: "jingle", sneeze: "achoo", dragoneggs: "hatch", coffindance: "dun", armtoss: "whoosh", headbowl: "rumble", chinashop: "smash", matador: "ole", proteinshake: "glug" };

// The helpers handed to the Stray packs in src/night/strays.
const KIT: Kit = { shot, junk, toss, dropOn, blast, impact, cone, lineHit, drag, crowd, toward, lunge, quip, memo };

export function updateSkills(run: Run, dt: number) {
  const st = run.stats;
  const px = run.px, py = run.py - 14;
  let cur = ""; lateAims(run);
  for (const s of run.skills) {
    run.srcTag(cur); noteAim(run, cur); markAim(run);
    run.srcMark();
    cur = run.src = s.id;
    s.cd -= dt;
    s.t += dt;
    const def = SKILLS[s.id];
    const dmg = dmgAt(s.id, s.level);
    const evo = s.evo;
    const cd0 = s.cd;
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
          const m = run.rules >= 4 ? muzzle(run, "snapshot", target) : null, base = m?.a ?? Math.atan2(t.y, t.x);
          for (let i = -2; i <= 2; i++) { const a = base + i * 0.2; shot(run, "bolt", m?.x ?? px + run.face * 8, m?.y ?? py, Math.cos(a), Math.sin(a), 330, dmg, "volt", { pierce: 99, r: 6, evo: true, bounce: 6 }); }
          break;
        }
        const count = 1 + Math.floor(s.level / 2) + st.multi;
        const skip = new Set<number>();
        let flash = { x: px + run.face * 9, y: py };
        for (let i = 0; i < count; i++) {
          const e = run.nearest(px, py, 240, skip) ?? target;
          skip.add(e.id);
          const t = toward(run, e), own = run.rules >= 4;
          if (own) { if (!i) flash = muzzle(run, "snapshot", e); const a = Math.atan2(e.y - e.r - flash.y, e.x - flash.x); t.x = Math.cos(a); t.y = Math.sin(a); } // one gun: all of them leave by its muzzle
          shot(run, "bolt", own ? flash.x : px + run.face * 8, own ? flash.y : py, t.x, t.y, 300 + s.level * 15, dmg, "volt", { pierce: s.level >= 4 ? 2 : s.level >= 2 ? 1 : 0, r: 4 + Math.floor(s.level / 2), bounce: s.level });
        }
        run.particles.push({ x: flash.x, y: flash.y, vx: 0, vy: 0, life: 0.08, max: 0.08, color: "#fffbe0", size: 7, kind: "flash" });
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
            run.sound?.play("c:duck");
          }
        }
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const count = 1 + Math.floor((s.level + 1) / 2) + st.multi + (run.classId === "bunny" ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + s.t;
          shot(run, "duck", run.px + Math.cos(a) * 12, run.py - 4 + Math.sin(a) * 8, Math.cos(a), Math.sin(a), 70, dmg, "frost", { life: 4, r: 6, target: run.randomNear(px, py, 200), evo, lv: s.level });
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
        const t = toward(run, target), m = run.rules >= 4 ? muzzle(run, "seedgun", target) : null;
        const spread = s.level >= 3 ? 1 + Math.floor((s.level - 1) / 2) + st.multi : 1 + st.multi;
        for (let i = 0; i < spread; i++) {
          const a = (m?.a ?? Math.atan2(t.y, t.x)) + (i - (spread - 1) / 2) * 0.12 + (run.rng.next() - 0.5) * 0.08;
          shot(run, "seed", m?.x ?? px + run.face * 10, m?.y ?? py + 2, Math.cos(a), Math.sin(a), 360, dmg, null, { r: 3, life: 0.8, pierce: s.level >= 4 ? 1 : 0, lv: s.level });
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
      // ---- The Don
      case "tommygun": {
        // data[0]: bullets left, data[1]: next bullet timer, data[2]: base angle, data[3]: sweep direction.
        if (s.data[0] > 0) {
          s.data[1] -= dt;
          while (s.data[0] > 0 && s.data[1] <= 0) {
            s.data[1] += 0.05;
            const k = 1 - s.data[0] / s.data[4], sweep = (k - 0.5) * 1.3 * s.data[3];
            for (const side of evo ? [1, -1] : [1]) {
              const a = s.data[2] + sweep * side + (run.rng.next() - 0.5) * 0.06;
              shot(run, "bullet", px + Math.cos(a) * 8, py, Math.cos(a), Math.sin(a), 440, dmg, null, { r: 4, life: 0.8, pierce: 1 });
              if (run.particles.length < 850) run.particles.push({ x: px + Math.cos(a) * 12, y: py + Math.sin(a) * 8, vx: 0, vy: 0, life: 0.06, max: 0.06, color: "#ffe08a", size: 10, kind: "flash" });
            }
            s.data[0]--;
            run.castT = 0.1;
          }
          run.sound?.play("gun");
          break;
        }
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 230);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target);
        run.face = t.x >= 0 ? 1 : -1;
        s.data[0] = s.data[4] = 8 + s.level * 2 + st.multi * 2; s.data[1] = 0; s.data[2] = Math.atan2(t.y, t.x); s.data[3] = run.rng.chance(0.5) ? 1 : -1;
        break;
      }
      case "theoffer": {
        if (s.cd > 0) break;
        const picks = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.structure && (e.x - px) ** 2 + (e.y - py) ** 2 < 240 * 240).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, evo ? 3 : 1);
        if (!picks.length) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.3;
        for (const e of picks) {
          if (!e.def.boss && !e.def.structure) e.freeze = Math.max(e.freeze, 1.3);
          run.telegraphs.push({ x: e.x, y: e.y, r: e.r + 30 * st.area, t: 0, max: 1, color: "#9ae8ff" });
          run.burst(e.x, e.y - e.r, "#e8faff", 8, 60, "shard");
          run.later(1, () => {
            const r = 46 * st.area;
            blast(run, e.x, e.y, r, dmg, "frost", { shieldPierce: 0.5, freeze: evo ? 1.2 : 0 });
            impact(run, e.x, e.y - e.r, r, "ice", true);
            for (let k = 0; k < 10 && run.particles.length < 880; k++) { const a = (k / 10) * Math.PI * 2; run.particles.push({ x: e.x, y: e.y - e.r, vx: Math.cos(a) * 160, vy: Math.sin(a) * 120 - 40, life: 0.6, max: 0.6, color: "#e8faff", size: 3, kind: "shard", grav: 300 }); }
            run.sound?.play("boom");
          });
        }
        break;
      }
      case "icerink": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 120)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        // Playtest 26.10.: it covered half the screen and froze everything for ages; now a patch around you.
        const r = (40 + s.level * 3) * st.area * (evo ? 1.3 : 1);
        run.zones.push({ kind: "frost", x: run.px, y: run.py, r, dps: dmg, el: "frost", t: 0, life: (2.5 + s.level * 0.2) * st.duration * (evo ? 1.5 : 1), tick: 0, hostile: false });
        impact(run, run.px, run.py, r * 0.5, "ice", evo);
        if (evo) blast(run, run.px, run.py, r, dmg * 1.5, "frost", { freeze: 0.8 });
        break;
      }
      // ---- Smoker
      case "brimstone": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 260)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const n = (3 + Math.floor(s.level / 2) + st.multi) * (evo ? 2 : 1);
        for (let i = 0; i < n; i++) {
          const e = run.randomNear(px, py, 260);
          const tx = e ? e.x + run.rng.range(-10, 10) : px + run.rng.range(-160, 160), ty = e ? e.y + run.rng.range(-8, 8) : run.py + run.rng.range(-100, 100);
          const r = 36 * st.area;
          run.telegraphs.push({ x: tx, y: ty, r, t: 0, max: 0.55 + i * 0.09, color: "#ff6a2a", drop: "meteor", onDone: () => {
            blast(run, tx, ty, r, dmg, "fire");
            impact(run, tx, ty, r, "fire", i % 2 === 0);
            run.sound?.play("boom");
            if (evo) run.zones.push({ kind: "lava", x: tx, y: ty, r: r * 0.7, dps: dmg * 0.3, el: "fire", t: 0, life: 2.5 * st.duration, tick: 0, hostile: false, evo: true });
          } });
        }
        break;
      }
      case "pitchfork": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 240);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.3;
        const t = toward(run, target), base = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        for (const off of evo ? [-0.3, -0.15, 0, 0.15, 0.3] : [-0.15, 0, 0.15]) shot(run, "knife", px, py, Math.cos(base + off), Math.sin(base + off), 380, dmg, "fire", { pierce: 99, r: 6, life: 0.8, boom: evo ? { r: 26 * st.area, el: "fire", fx: "fire" } : undefined, flare: "#ff6a2a" });
        impact(run, px + t.x * 14, py + t.y * 10, 8, "fire");
        run.sound?.play("throw");
        break;
      }
      case "ringoffire": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 110)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const wave = () => {
          run.ring(run.px, run.py, 130 * st.area, 300, dmg, "fire", "#ff6a2a", { width: 12, knock: 160, big: true });
          impact(run, run.px, run.py - 6, 26, "fire", true);
          run.sound?.play("boom");
        };
        wave();
        if (evo) { run.later(0.4, wave); run.zones.push({ kind: "fire", x: run.px, y: run.py, r: 70 * st.area, dps: dmg * 0.4, el: "fire", t: 0, life: 3 * st.duration, tick: 0, hostile: false }); }
        break;
      }
      // ---- Mic Drop
      case "stagedive": {
        if (s.cd > 0) break;
        const target = crowd(run, px, py, 170);
        if (!target) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target);
        lunge(run, t.x, t.y, 0.32);
        run.castT = 0.4;
        run.later(0.34, () => {
          const r = 62 * st.area;
          blast(run, run.px, run.py, r, dmg, "toxic", { stun: 0.4 }, 180);
          impact(run, run.px, run.py, r * 0.7, "blunt", true); impact(run, run.px, run.py, r, "toxic", true);
          run.sound?.play("boom");
          if (evo) for (let k = 1; k <= 3; k++) run.later(k * 0.25, () => run.ring(run.px, run.py, (70 + k * 30) * st.area, 260, dmg * 0.5, "toxic", "#8cf05a", { width: 8, poison: true }));
        });
        break;
      }
      case "encore": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 130)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const n = evo ? 5 : 3;
        for (let k = 0; k < n; k++) run.later(k * 0.28, () => {
          run.ring(run.px, run.py, (110 + (evo ? 40 : 0)) * st.area, 240, dmg, "toxic", k % 2 ? "#c8ff8a" : "#8cf05a", { width: 8, stun: 0.25, poison: evo, knock: 60 });
          impact(run, run.px, run.py - 12, 30, "sound", k === n - 1, k % 2 ? "#c8ff8a" : "#8cf05a");
          run.sound?.play("bass");
        });
        break;
      }
      case "moshpit": {
        if (s.cd > 0) break;
        const first = crowd(run, px, py, 220);
        if (!first) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const spots = evo ? [first, crowd(run, px, py, 220) ?? first] : [first];
        for (const e of spots) {
          const r = (52 + s.level * 4) * st.area * (evo ? 1.3 : 1);
          run.zones.push({ kind: "cloud", x: e.x, y: e.y, r, dps: dmg, el: "toxic", t: 0, life: (3 + s.level * 0.3) * st.duration, tick: 0, hostile: false });
          impact(run, e.x, e.y, r * 0.6, "toxic");
        }
        break;
      }
      // ---- Clown Bot
      case "balloons": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 240)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const n = 2 + Math.floor(s.level / 2) + st.multi + (evo ? 3 : 0);
        const confetti = ["#ff5a7a", "#ffd25c", "#5ad8ff", "#8cf05a", "#c39bff"];
        for (let i = 0; i < n; i++) {
          const e = run.randomNear(px, py, 240);
          const tx = e ? e.x : px + run.rng.range(-150, 150), ty = e ? e.y : run.py + run.rng.range(-90, 90), r = 40 * st.area;
          run.telegraphs.push({ x: tx, y: ty, r, t: 0, max: 0.8 + i * 0.12, color: confetti[i % 5], onDone: () => {
            blast(run, tx, ty, r, dmg, "fire");
            impact(run, tx, ty - 8, r, "confetti", true);
            run.sound?.play("boom");
          } });
        }
        break;
      }
      case "honk": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 100);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), ang = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        run.castT = 0.3;
        cone(run, ang, 100 * st.area, evo ? Math.PI * 2 : 1.4, dmg, null, { knock: 260, stun: 0.5 + s.level * 0.08, shieldPierce: 0.5 });
        impact(run, px + t.x * 14, py + t.y * 10, 50 * st.area, "sound", true, "#ffd25c");
        run.particles.push({ x: px + t.x * 20, y: py - 18, vx: t.x * 30, vy: -30, life: 0.7, max: 0.7, color: "#ffd25c", size: 1, kind: "text", text: "HONK!", big: true });
        run.sound?.play("honk");
        break;
      }
      case "lasernose": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 280);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), base = Math.atan2(t.y, t.x), len = 300;
        run.face = t.x >= 0 ? 1 : -1;
        run.castT = 0.4;
        for (const off of evo ? [-0.25, 0, 0.25] : [0]) {
          const ux = Math.cos(base + off), uy = Math.sin(base + off), x0 = px + ux * 8, y0 = py - 2;
          lineHit(run, x0, y0, ux, uy, len, 10, dmg, "volt", { shieldPierce: 0.4, stun: 0.1 });
          run.beams.push({ pts: [{ x: x0, y: y0 }, { x: x0 + ux * len, y: y0 + uy * len }], life: 0.3, max: 0.3, color: "laser", width: 7 });
          impact(run, x0, y0, 8, "laser");
          impact(run, x0 + ux * len * 0.6, y0 + uy * len * 0.6, 6, "laser");
        }
        break;
      }
      // ---- Graviton
      case "orbital": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 260)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const n = (2 + Math.floor(s.level / 2) + st.multi) * (evo ? 2 : 1);
        for (let i = 0; i < n; i++) {
          const e = run.randomNear(px, py, 260);
          if (!e) break;
          const r = 30 * st.area;
          run.telegraphs.push({ x: e.x, y: e.y, r, t: 0, max: 0.6 + i * 0.1, color: "#5af0ff", onDone: () => {
            const x = e.dead ? e.x : e.x, y = e.y;
            blast(run, x, y, r, dmg, "volt", { stun: evo ? 0.5 : 0.1 });
            run.beams.push({ pts: [{ x, y: y - 260 }, { x, y }], life: 0.3, max: 0.3, color: "cosmic", width: 12 });
            impact(run, x, y, r, "cosmic", true);
          } });
        }
        break;
      }
      case "warp": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 110)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        run.iframes = Math.max(run.iframes, 0.5);
        const pulse = () => {
          const r = 120 * st.area;
          // Pull in, then blast out.
          run.eachEnemyNear(run.px, run.py, r + 20, (e) => { const dx = run.px - e.x, dy = run.py - e.y, d = Math.hypot(dx, dy) || 1; if (d < r && !e.def.boss && !e.def.structure) { const k = (160 * st.knock) / Math.sqrt(e.def.mass); e.vx += (dx / d) * k; e.vy += (dy / d) * k; } });
          run.later(0.25, () => {
            run.ring(run.px, run.py, r, 320, dmg, "volt", "#c39bff", { width: 10, knock: 220, stun: evo ? 0.6 : 0, big: true });
            impact(run, run.px, run.py - 8, 30, "cosmic", true, "#c39bff");
            run.sound?.play("boom");
          });
          for (let k = 0; k < 12 && run.particles.length < 880; k++) { const a = (k / 12) * Math.PI * 2; run.particles.push({ x: run.px + Math.cos(a) * r, y: run.py + Math.sin(a) * r * 0.7, vx: -Math.cos(a) * r * 3.5, vy: -Math.sin(a) * r * 2.5, life: 0.25, max: 0.25, color: "#c39bff", size: 2, kind: "spark" }); }
        };
        pulse();
        if (evo) run.later(0.7, pulse);
        break;
      }
      case "comet": {
        if (s.cd > 0) break;
        const picks = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && (e.x - px) ** 2 + (e.y - py) ** 2 < 260 * 260).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, evo ? 3 : 1);
        if (!picks.length) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        picks.forEach((e, i) => {
          const tx = e.x, ty = e.y, r = 64 * st.area;
          run.telegraphs.push({ x: tx, y: ty, r, t: 0, max: 1 + i * 0.2, color: "#c39bff", drop: "meteor", onDone: () => {
            blast(run, tx, ty, r, dmg, "volt", { shieldPierce: 0.6, stun: 0.4 }, 200);
            impact(run, tx, ty, r * 0.8, "blunt", true); impact(run, tx, ty, r, "cosmic", true, "#c39bff");
            run.ring(tx, ty, r * 1.6, 300, dmg * 0.3, "volt", "#ffffff", { width: 6 });
            run.shake = 1;
            run.sound?.play("boom");
          } });
        });
        break;
      }
      // ---- Brawler
      case "groundpound": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 80)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.4;
        const pound = (k: number) => {
          const r = (70 + k * 30) * st.area;
          blast(run, run.px, run.py, r, dmg * (k ? 0.6 : 1), null, { stun: 0.6, shieldPierce: 0.6 }, 140);
          impact(run, run.px, run.py, r * 0.8, "blunt", true);
          for (let i = 0; i < 10 && run.particles.length < 880; i++) { const a = Math.random() * Math.PI * 2; run.particles.push({ x: run.px + Math.cos(a) * r * 0.5, y: run.py + Math.sin(a) * r * 0.3, vx: Math.cos(a) * 40, vy: -120 - Math.random() * 80, life: 0.7, max: 0.7, color: "#8a7a68", size: 3, kind: "shard", grav: 400 }); }
          run.sound?.play("boom");
        };
        pound(0);
        if (evo) { run.later(0.35, () => pound(1)); run.later(0.7, () => pound(2)); }
        break;
      }
      case "uppercut": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 70, undefined, false);
        if (!first) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.35;
        run.face = first.x >= run.px ? 1 : -1;
        const hit = new Set<number>();
        let e: Enemy | null = first;
        for (let k = 0; k < (evo ? 3 : 1) && e; k++) {
          hit.add(e.id);
          const tgt = e;
          run.later(k * 0.12, () => {
            run.dealDamage(tgt, dmg, null, { knock: 320, kx: Math.sign(tgt.x - run.px) * 0.4, ky: -1, stun: 0.8, shieldPierce: 0.6 });
            impact(run, tgt.x, tgt.y - tgt.r, 22, "blunt", true);
            run.particles.push({ x: tgt.x, y: tgt.y - tgt.r, vx: 0, vy: 0, life: 0.2, max: 0.2, color: "#ffffff", size: 30, kind: "slash", angle: -Math.PI / 2, arc: 0.6 });
          });
          e = run.nearest(e.x, e.y, 90, hit, false);
        }
        run.sound?.play("boom");
        break;
      }
      case "warcry": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 120)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        run.rage = evo ? 1 : Math.min(1, run.rage + 0.3 + s.level * 0.04);
        run.ring(run.px, run.py, 110 * st.area, 280, dmg, "fire", "#ff3a3a", { width: 10, knock: 240, big: true });
        impact(run, run.px, run.py - 14, 40, "sound", true, "#ff3a3a"); impact(run, run.px, run.py - 14, 22, "fire");
        run.particles.push({ x: run.px, y: run.py - 40, vx: 0, vy: -30, life: 0.8, max: 0.8, color: "#ff3a3a", size: 1, kind: "text", text: "RAAAH!", big: true });
        run.sound?.play("roar");
        break;
      }
      // ---- Grave Shift
      case "bonespears": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 220);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), base = Math.atan2(t.y, t.x), n = 5 + s.level;
        for (const off of evo ? [-0.35, 0, 0.35] : [0]) {
          const ux = Math.cos(base + off), uy = Math.sin(base + off), x0 = run.px, y0 = run.py;
          for (let i = 0; i < n; i++) run.later(i * 0.05, () => {
            const x = x0 + ux * (24 + i * 24), y = y0 + uy * (24 + i * 24);
            blast(run, x, y, 18 * st.area, dmg, "toxic", { ky: -1 }, 80);
            run.particles.push({ x, y: y - 10, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#efe6d0", size: 22, kind: "slash", angle: -Math.PI / 2, arc: 0.4 });
            impact(run, x, y, 12, "bone", i === n - 1);
          });
        }
        run.sound?.play("throw");
        break;
      }
      case "plague": {
        if (s.cd > 0) break;
        const first = crowd(run, px, py, 240);
        if (!first) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        for (const e of evo ? [first, crowd(run, px, py, 240) ?? first] : [first]) {
          const r = (56 + s.level * 4) * st.area * (evo ? 1.3 : 1);
          run.zones.push({ kind: "cloud", x: e.x, y: e.y, r, dps: dmg, el: "toxic", t: 0, life: (4 + s.level * 0.3) * st.duration, tick: 0, hostile: false });
          impact(run, e.x, e.y, r * 0.5, "toxic", false, "#6ad83a");
        }
        break;
      }
      case "corpseblast": {
        if (s.cd > 0) break;
        const cut = evo ? 0.5 : 0.3;
        const picks = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.boss && !e.def.structure && e.hp < e.max * cut && (e.x - px) ** 2 + (e.y - py) ** 2 < 220 * 220).sort((a, b) => a.id - b.id).slice(0, 2 + s.level);
        if (!picks.length) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        picks.forEach((e, i) => run.later(i * 0.08, () => {
          const x = e.x, y = e.y, r = (evo ? 56 : 40) * st.area;
          if (!e.dead) run.dealDamage(e, e.hp + 1, null, { shieldPierce: 1, quiet: true, noCrit: true });
          blast(run, x, y, r, dmg, "toxic");
          impact(run, x, y - 6, r, "toxic", true); impact(run, x, y - 6, r * 0.6, "bone");
          run.sound?.play("boom");
        }));
        break;
      }
      // ---- Wyrm
      case "fireball": {
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 260);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.35;
        const t = toward(run, target), base = Math.atan2(t.y, t.x);
        run.face = t.x >= 0 ? 1 : -1;
        for (const off of evo ? [-0.25, 0, 0.25] : [0]) shot(run, "bolt", px + run.face * 10, py - 4, Math.cos(base + off), Math.sin(base + off), 300, dmg, "fire", { r: 9, life: 1.2, boom: { r: (evo ? 52 : 40) * st.area, el: "fire", fx: "fire" }, flare: "#ff6a2a" });
        impact(run, px + run.face * 12, py - 4, 8, "fire");
        run.sound?.play("boom");
        break;
      }
      case "tailswipe": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 80)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.4;
        const spin = (k: number) => {
          const r = 80 * st.area;
          blast(run, run.px, run.py - 8, r, dmg, null, { shieldPierce: 0.5 }, 240);
          run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#ffd8a0", size: r, kind: "slash", angle: k * Math.PI, arc: Math.PI * 1.9 });
          impact(run, run.px, run.py - 8, 20, "blunt");
          run.sound?.play("whoosh");
        };
        spin(0);
        if (evo) run.later(0.25, () => spin(1));
        break;
      }
      case "roar": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 140)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        run.castT = 0.6;
        const stun = 0.6 + s.level * 0.1;
        for (const e of run.enemies) if (!e.dead && !e.def.boss && run.inView(e.x, e.y)) e.stun = Math.max(e.stun ?? 0, stun);
        blast(run, run.px, run.py, 90 * st.area, dmg, "fire", { burn: evo ? dmg : dmg * 0.2 }, 160);
        for (let k = 0; k < 3; k++) run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.35 + k * 0.12, max: 0.35 + k * 0.12, color: k ? "#ff6a2a" : "#ffffff", size: 90 + k * 50, kind: "ring" });
        impact(run, run.px, run.py - 14, 60, "sound", true, "#ff6a2a"); impact(run, run.px, run.py - 14, 34, "fire", true);
        run.shake = 1;
        run.sound?.play("roar");
        break;
      }
      // ---- Alley Shade
      case "garrote": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 160, undefined, false);
        if (!first) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const hit = new Set<number>();
        let e: Enemy | null = first;
        for (let k = 0; k < (evo ? 3 : 1) && e; k++) {
          hit.add(e.id);
          const tgt = e;
          run.later(k * 0.15, () => {
            if (tgt.dead) return;
            const exec = !tgt.def.boss && tgt.hp < tgt.max * 0.25;
            run.dealDamage(tgt, exec ? tgt.hp + 1 : dmg, null, { shieldPierce: 1 });
            run.particles.push({ x: tgt.x, y: tgt.y - tgt.r, vx: 0, vy: 0, life: 0.25, max: 0.25, color: "#e8d8ff", size: tgt.r + 14, kind: "cut", angle: Math.random() * 6.28 });
            impact(run, tgt.x, tgt.y - tgt.r, 18, "shadow", exec);
            if (exec) run.particles.push({ x: tgt.x, y: tgt.y - tgt.r * 2 - 8, vx: 0, vy: -20, life: 0.8, max: 0.8, color: "#ff5a7a", size: 1, kind: "text", text: "EXECUTED" });
          });
          e = run.nearest(e.x, e.y, 120, hit, false);
        }
        run.iframes = Math.max(run.iframes, 0.2);
        break;
      }
      case "shuriken": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 180)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = 8 + s.level + st.multi;
        const ringOf = (turn: number) => { for (let i = 0; i < n; i++) { const a = ((i + turn) / n) * Math.PI * 2; shot(run, "knife", px, py, Math.cos(a), Math.sin(a), 300, dmg, null, { pierce: 3, r: 5, life: 0.9 }); } run.sound?.play("throw"); };
        ringOf(0);
        impact(run, px, py, 14, "blade");
        if (evo) run.later(0.2, () => ringOf(0.5));
        break;
      }
      case "mirror": {
        if (s.cd > 0) break;
        const picks = run.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.structure && (e.x - px) ** 2 + (e.y - py) ** 2 < 220 * 220).sort((a, b) => a.id - b.id).slice(0, 3 + s.level);
        if (!picks.length) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        for (const e of picks) e.mark = run.time;
        shadowStrike(run, dmg, picks.length);
        for (const e of picks) impact(run, e.x, e.y - e.r, 14, "shadow");
        if (evo) run.later(0.35, () => { for (const e of picks) if (!e.dead) e.mark = run.time; shadowStrike(run, dmg, picks.length); });
        break;
      }
      // ---- Good Boy
      case "bonetoss": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 220)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = 1 + Math.floor(s.level / 2) + st.multi + (evo ? 3 : 0);
        for (let i = 0; i < n; i++) {
          const e = run.randomNear(px, py, 220);
          if (!e) break;
          const t = toward(run, e);
          shot(run, "frisbee", px, py, t.x, t.y, 260, dmg, null, { r: 7, life: 1.1, evo: true, boom: { r: 34 * st.area, el: null, fx: "bone" }, flare: "#efe6d0" });
        }
        run.sound?.play("throw");
        break;
      }
      case "zoomies": {
        if (s.cd > 0) break;
        const target = crowd(run, px, py, 150);
        if (!target) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, target), x0 = run.px, y0 = run.py;
        lunge(run, t.x, t.y, 0.3);
        const run1 = (ux: number, uy: number, ox: number, oy: number) => {
          lineHit(run, ox, oy - 8, ux, uy, 190, 20, dmg, null, { shieldPierce: 0.5, knock: 200, kx: -uy, ky: ux, stun: 0.3 });
          for (let k = 0; k < 8 && run.particles.length < 880; k++) run.particles.push({ x: ox + ux * k * 24, y: oy - 6 + uy * k * 24, vx: 0, vy: -10, life: 0.4, max: 0.4, color: k % 2 ? "#ffd25c" : "#ffffff", size: 2, kind: "glow" });
          impact(run, ox + ux * 190, oy + uy * 190 - 8, 18, "blunt");
        };
        run1(t.x, t.y, x0, y0);
        if (evo) run.later(0.4, () => { lunge(run, -t.x, -t.y, 0.3); run1(-t.x, -t.y, run.px, run.py); run.sound?.play("whoosh"); });
        run.sound?.play("whoosh");
        break;
      }
      case "packhowl": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 120)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const r = 110 * st.area * (evo ? 2 : 1);
        blast(run, run.px, run.py, r, dmg, "frost", { freeze: 0.6 + s.level * 0.1 }, 60);
        for (let k = 0; k < 3; k++) run.particles.push({ x: run.px, y: run.py - 14, vx: 0, vy: 0, life: 0.35 + k * 0.1, max: 0.35 + k * 0.1, color: k ? "#9ae8ff" : "#ffffff", size: r * (0.6 + k * 0.2), kind: "ring" });
        impact(run, run.px, run.py - 14, r * 0.5, "sound", true, "#9ae8ff"); impact(run, run.px, run.py - 14, 28, "ice", true);
        run.sound?.play("howl");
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
          shot(run, "ball", px, py, t.x, t.y, 340, dmg, null, { r: 5, life: 1.2, bounce: 2 + Math.min(6, s.level) + (evo ? 1 : 0), evo, lv: s.level });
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
        const target = run.nearest(px, py, range + 16), head = run.rules >= 4 ? turnHead(run, s, range, dt) : null;
        if (!target || s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const ang = head ?? (run.lookFace < 0 ? Math.PI : 0);
        run.face = head !== null ? (Math.cos(head) < 0 ? -1 : 1) : run.lookFace;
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
        run.sound?.play("slap"); run.sound?.play("zap");
        const jumps = 2 + s.level + st.multi;
        // Charger Whip: the first hop is the cable itself lashing out; the shock then arcs from enemy to enemy.
        let lash = true;
        const chain = (from: { x: number; y: number }, start: Enemy, left: number, seen: Set<number>) => {
          if (lash) { lash = false; run.beams.push({ pts: [{ x: from.x, y: from.y - 12 }, { x: start.x, y: start.y - start.r }], life: 0.4, max: 0.4, color: "#f0f0f6", width: 2, cable: true }); from = { x: start.x, y: start.y - start.r }; }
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
            // Disco Ball: the lasers come down from the ball hanging over you, every beam its own colour.
            const bx = px, by = py - 40, ex = px + Math.cos(a) * len, ey = py + 12 + Math.sin(a) * len;
            run.beams.push({ pts: [{ x: bx, y: by }, { x: ex, y: ey }], life: dt * 1.5, max: dt * 1.5, color: ["#ff4fd8", "#5ad8ff", "#ffe08a"][b % 3], width: 2 + s.level * 0.8 + (evo ? 2 : 0), rainbow: true });
            if (Math.random() < 0.5) run.particles.push({ x: ex, y: ey, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, life: 0.3, max: 0.3, color: evo ? `hsl(${Math.random() * 360} 100% 70%)` : "#ff9ae8", size: 2, kind: "spark" });
            if (s.data[3] <= 0) {
              run.eachEnemyNear((px + ex) / 2, (py + ey) / 2, len / 2 + 20, (e) => {
                const ux = Math.cos(a), uy = Math.sin(a), rx = e.x - px, ry = e.y - e.r - py;
                const along = rx * ux + ry * uy;
                if (along < 0 || along > len) return;
                if (Math.abs(rx * uy - ry * ux) > e.r + 5) return;
                run.dealDamage(e, dmg, "volt", { noCrit: false, quiet: false, stun: 0.22 });
                if (Math.random() < 0.08 && run.particles.length < 800) run.particles.push({ x: e.x, y: e.y - e.r * 2 - 4, vx: (Math.random() - 0.5) * 20, vy: -30, life: 0.8, max: 0.8, color: ["#ff5ab8", "#5ad8ff", "#ffe08a"][Math.floor(Math.random() * 3)], size: 1, kind: "text", text: "♪", big: false });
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
        // Saturday Night Fever: the whole street around you starts dancing.
        if (evo) run.eachEnemyNear(px, py, 160, (e) => { e.stun = Math.max(e.stun, e.def.boss ? 0.15 : 0.6); });
        break;
      }
      case "drones": {
        const n = (1 + Math.ceil(s.level / 2) + st.multi) * (evo ? 2 : 1);
        s.data.length = 0;
        const fire = s.cd <= 0;
        if (fire) s.cd = def.cooldown * st.haste;
        const pos: { x: number; y: number }[] = [];
        for (let i = 0; i < n; i++) {
          // E-Scooter Gang: they ride a ring on the street around you instead of hovering.
          const a = s.t * 1.7 + (i / n) * Math.PI * 2;
          const dx = run.px + Math.cos(a) * 38 * st.area, dy = run.py + Math.sin(a) * 18 * st.area;
          s.data.push(dx, dy);
          pos.push({ x: dx, y: dy });
          if (!fire) continue;
          // Ram whatever stands in the way.
          run.eachEnemyNear(dx, dy, 14, (o) => { if (Math.hypot(o.x - dx, o.y - dy) < o.r + 7) run.dealDamage(o, dmg * 0.6, null, { knock: 160, kx: Math.cos(a), ky: Math.sin(a) }); });
          const e = run.nearest(dx, dy, 90 * st.area);
          if (!e) continue;
          run.beams.push({ pts: [{ x: dx, y: dy - 12 }, { x: e.x, y: e.y - e.r }], life: 0.14, max: 0.14, color: ELEMENT_COLOR.volt, width: 1 + s.level * 0.3, jag: 3 + s.level });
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
        // Pigeon Air Force (owner 27.10.: street-junk skills): pigeons cross over the crowd and drop toxic splats.
        if (evo) {
          // Operation Breadcrumb: a flock circles overhead and bombs whatever is near.
          if (s.cd > 0) break;
          s.cd = 0.3 * st.haste;
          const e = run.randomNear(px, py, 170);
          if (!e) break;
          const a = s.t * 1.6 + run.rng.range(0, Math.PI * 2);
          run.shots.push({ kind: "poop", x: run.px + Math.cos(a) * 60, y: run.py - 70 + Math.sin(a) * 18, vx: 0, vy: 0, r: 3, damage: dmg, el: "toxic", life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: run.px + Math.cos(a) * 60, sy: run.py - 70 + Math.sin(a) * 18, tx: e.x + run.rng.range(-8, 8), ty: e.y + run.rng.range(-6, 6), flight: 0.4, lv: s.level });
          if (run.rng.chance(0.15)) run.sound?.play("coo");
          break;
        }
        if (s.cd > 0) break;
        const target = run.nearest(px, py, 230);
        if (!target) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        run.sound?.play("coo");
        const n = 1 + Math.floor(s.level / 2) + st.multi;
        for (let i = 0; i < n; i++) {
          const e = i === 0 ? target : run.randomNear(px, py, 210) ?? target;
          const dir = run.rng.chance(0.5) ? 1 : -1, sp = 190 + run.rng.range(0, 40);
          run.shots.push({ kind: "pigeon", x: e.x - dir * 240, y: e.y - 58 - i * 7, vx: dir * sp, vy: 0, r: 6, damage: dmg, el: "toxic", life: 2.6, pierce: 999, hit: new Set(), hostile: false, t: run.rng.range(0, 1), tx: e.x, ty: e.y, bounce: 2 + Math.floor(s.level / 2), turn: 0, lv: s.level });
        }
        break;
      }
      case "sewerbomb": {
        if (evo) {
          if (s.cd > 0) break;
          s.cd = 0.55 * st.haste;
          const e = run.randomNear(px, py, 180);
          const tx = e ? e.x : px + run.rng.range(-150, 150), ty = e ? e.y : py + run.rng.range(-110, 110);
          run.shots.push({ kind: "glitter", x: tx, y: ty - 160, vx: 0, vy: 0, r: 5, damage: dmg, el: "toxic", life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0, sx: tx, sy: ty - 160, tx, ty, flight: 0.5, evo: true });
          break;
        }
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const count = 1 + Math.floor(s.level / 3) + st.multi;
        run.sound?.play("throw");
        for (let i = 0; i < count; i++) {
          const e = run.randomNear(px, py, 200);
          const tx = e ? e.x : px + run.rng.range(-100, 100), ty = e ? e.y : py + run.rng.range(-70, 70);
          lob(run, "glitter", tx, ty, dmg, 0.6 + i * 0.1, 6);
        }
        break;
      }
      // ---- character junk, part 1: Alley Cat
      case "laserpointer": {
        if (s.cd > 0) break;
        const first = run.randomNear(px, py, 200);
        if (!first) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const dots = evo ? 3 : s.level >= 4 ? 2 : 1, life = (2 + s.level * 0.2) * st.duration, reach = (60 + s.level * 8) * st.area, hot = evo ? 1.4 : 1;
        run.sound?.play("laser");
        for (let i = 0; i < dots; i++) {
          const e0 = i === 0 ? first : run.randomNear(px, py, 200) ?? first;
          let hop = 0, zap = 0, tx = e0.x, ty = e0.y;
          junk(run, "dot", e0.x, e0.y, 0, 0, dmg, "volt", { inert: true, ghost: true, life, tick: (d, dt) => {
            hop -= dt; zap -= dt;
            if (hop <= 0) {
              hop = 0.45;
              const n = run.randomNear(d.x, d.y, 120);
              tx = n ? n.x + run.rng.range(-20, 20) : d.x + run.rng.range(-50, 50); ty = n ? n.y + run.rng.range(-14, 14) : d.y + run.rng.range(-35, 35);
            }
            d.x += (tx - d.x) * Math.min(1, dt * 7); d.y += (ty - d.y) * Math.min(1, dt * 7);
            drag(run, d.x, d.y, reach, 75, dt);
            if (zap <= 0) {
              zap = 0.25;
              run.eachEnemyNear(d.x, d.y, 30, (e) => { if (Math.hypot(e.x - d.x, e.y - d.y) < 16 + e.r) run.dealDamage(e, d.damage * hot, "volt", { stun: 0.05, knock: 0 }); });
            }
            run.beams.push({ pts: [{ x: run.px + run.face * 7, y: run.py - 17 }, { x: d.x, y: d.y }], life: 0.03, max: 0.03, color: "laser", width: 1, style: "laser" });
          } });
        }
        break;
      }
      case "hairball": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 220);
        if (!t0) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = (evo ? 3 : 1) + st.multi, t = toward(run, t0), base = Math.atan2(t.y, t.x);
        run.sound?.play("bubble");
        quip(run, run.px, run.py - 34, "HKK!", "#c8b8a0");
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.5;
          junk(run, "hairball", px, py, Math.cos(a) * 210, Math.sin(a) * 210, dmg, "toxic", { r: 6, life: 2.2, ricochet: 2 + s.level, spin: 9, lv: s.level, onHit: (e, h) => {
            const l = Math.hypot(h.vx, h.vy) || 1;
            run.dealDamage(e, h.damage, "toxic", { poison: h.damage * 0.3, slow: 0.4, slowT: 1.2, knock: 50, kx: h.vx / l, ky: h.vy / l });
            impact(run, e.x, e.y - e.r, 8, "toxic");
            if (evo && run.rng.chance(0.35)) run.zones.push({ kind: "acid", x: e.x, y: e.y, r: 14 * st.area, dps: h.damage * 0.15, el: "toxic", t: 0, life: 1.6, tick: 0, hostile: false });
          } });
        }
        break;
      }
      case "tabletop": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 230)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const n = 1 + Math.floor(s.level / 2) + st.multi;
        for (let i = 0; i < n + (evo ? 1 : 0); i++) {
          const e = run.randomNear(px, py, 230);
          if (!e) break;
          const tv = evo && i === n, tx = e.x, ty = e.y, R = (tv ? 46 : 22 + s.level) * st.area;
          run.telegraphs.push({ x: tx, y: ty, r: R * 0.7, t: 0, max: 0.55 + i * 0.08, color: "#ffd8a0" });
          dropOn(run, tv ? "tv" : ["mug", "vase", "plant"][run.rng.int(3)], tx, ty, dmg * (tv ? 2.5 : 1), null, 0.55 + i * 0.08, (d) => {
            blast(run, tx, ty, R, d.damage, null, { stun: tv ? 1.2 : 0.5, shieldPierce: 0.4 }, 90);
            impact(run, tx, ty - 4, R * 0.6, "blunt", tv);
            run.burst(tx, ty - 4, tv ? "#5ad8ff" : "#f6f0e0", tv ? 16 : 8, 120, "shard");
            run.sound?.play("break");
            quip(run, tx, ty - 26, tv ? "KRSSHH!" : "CRASH!", "#ffd8a0", tv ? 1 : 0.3);
          }, { scale: tv ? 1 : 1.2 });
        }
        break;
      }
      // ---- Ronin
      case "salmonslap": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 90);
        if (!t0) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, t0), ang = Math.atan2(t.y, t.x), range = (60 + s.level * 4) * st.area;
        cone(run, ang, range, 2.2, dmg, "frost", { knock: 260, slow: 0.4, slowT: 1.2, shieldPierce: 0.5 });
        run.particles.push({ x: run.px, y: run.py - 12, vx: 0, vy: 0, life: 0.22, max: 0.22, color: "#bfe8ff", size: range, kind: "slash", angle: ang, arc: 2.2 });
        // The fish itself swings through the arc.
        junk(run, "salmon", px, py, 1, 0, 0, null, { inert: true, ghost: true, life: 0.24, scale: 1.3, tick: (f) => {
          const a = ang - 1.1 + Math.min(1, f.t / 0.2) * 2.2;
          f.x = run.px + Math.cos(a) * 22; f.y = run.py - 14 + Math.sin(a) * 15; f.vx = Math.cos(a + Math.PI / 2); f.vy = Math.sin(a + Math.PI / 2);
        } });
        run.sound?.play("slap");
        run.shake = Math.min(1, run.shake + 0.12);
        quip(run, t0.x, t0.y - t0.r * 2 - 8, "FISH SLAP!", "#bfe8ff", 0.25);
        if (evo) for (let i = 0; i < 5; i++) {
          const a = ang + (i - 2) * 0.3;
          junk(run, "salmon", px, py, Math.cos(a) * 250, Math.sin(a) * 250, dmg * 0.6, "frost", { pierce: 99, life: 0.7, r: 7, onHit: (e, f) => run.dealDamage(e, f.damage, "frost", { knock: 150, kx: Math.cos(a), ky: Math.sin(a), slow: 0.4, slowT: 1 }) });
        }
        break;
      }
      case "honeypot": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 210);
        if (!c0) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        run.sound?.play("throw");
        for (let i = 0; i < (evo ? 2 : 1); i++) {
          const e = i === 0 ? c0 : run.randomNear(px, py, 210) ?? c0;
          toss(run, "honeypot", e.x, e.y, dmg, "toxic", 0.6 + i * 0.1, (h) => {
            const x = h.tx!, y = h.ty!, R = (30 + s.level * 3) * st.area * (evo ? 1.3 : 1);
            run.zones.push({ kind: "honey", x, y, r: R, dps: h.damage * (evo ? 1.4 : 1), el: "toxic", t: 0, life: (3 + s.level * 0.3) * st.duration, tick: 0, hostile: false, evo, lv: s.level });
            impact(run, x, y - 4, 12, "blunt");
            run.burst(x, y - 2, "#ffb43a", 10, 90, "shard");
            run.sound?.play("break");
          }, { spin: 8 });
        }
        break;
      }
      case "hibernate": {
        if (s.data[0] > 0) {
          // Asleep: untouchable, Zs floating up; waking up is a snore that blows everything away.
          s.data[0] -= dt;
          run.iframes = Math.max(run.iframes, 0.1);
          if (Math.random() < dt * 4 && run.particles.length < 820) run.particles.push({ x: run.px + 6, y: run.py - 30, vx: 10, vy: -22, life: 0.9, max: 0.9, color: "#bfe8ff", size: 1, kind: "text", text: Math.random() < 0.5 ? "Z" : "z", big: false });
          if (s.data[0] <= 0) {
            const R = (110 + s.level * 12) * st.area;
            run.ring(run.px, run.py - 6, R, 300, dmg, "frost", "#bfe8ff", { knock: 260, width: 8, slow: 0.5, stun: 0.3, smash: true, big: true });
            if (evo) run.eachEnemyNear(run.px, run.py, R, (e) => { if (Math.hypot(e.x - run.px, e.y - run.py) < R) run.dealDamage(e, 0, "frost", { freeze: 1.5, noCrit: true, quiet: true }); });
            run.sound?.play("boom");
            run.shake = Math.min(1, run.shake + 0.3);
            quip(run, run.px, run.py - 40, "SNOOORE!", "#bfe8ff", 1);
          }
          break;
        }
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 70)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        s.data[0] = 1 + s.level * 0.1;
        run.heal((6 + s.level * 2) * (evo ? 2 : 1));
        run.iframes = Math.max(run.iframes, s.data[0] + 0.1);
        quip(run, run.px, run.py - 40, "NAP TIME", "#bfe8ff", 1);
        break;
      }
      // ---- The Don
      case "carrotcannon": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 260)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = (evo ? 6 : 1) + st.multi;
        for (let i = 0; i < n; i++) run.later(i * 0.07, () => {
          const e = run.nearest(run.px, run.py - 14, 280);
          const t = e ? toward(run, e) : { x: run.face, y: 0 }, a = Math.atan2(t.y, t.x) + (evo ? run.rng.range(-0.12, 0.12) : 0);
          junk(run, "carrot", run.px, run.py - 14, Math.cos(a) * 380, Math.sin(a) * 380, dmg, null, { pierce: 2 + s.level, life: 1.1, r: 5, onHit: (q, c) => {
            run.dealDamage(q, c.damage, null, { knock: 70, kx: Math.cos(a), ky: Math.sin(a), shieldPierce: 0.3 });
            run.burst(q.x, q.y - q.r, "#ff8a2a", 3, 70, "spark");
          } });
          run.sound?.play("shot");
        });
        break;
      }
      case "duckmines": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 260)) { s.cd = 0.5; break; }
        s.cd = def.cooldown * st.haste;
        const cap = 6 + s.level * 2;
        let live = 0;
        for (const q of run.shots) if (q.art === "duckmine") live++;
        const mine = (x: number, y: number, gen: number) => {
          if (live >= cap) return;
          live++;
          junk(run, "duckmine", x, y, run.face, 0, dmg, "frost", { inert: true, ghost: true, life: 14, spin: 0, tick: (m) => {
            if (m.t < 0.4) return;
            const e = run.nearest(m.x, m.y, 40, undefined, false);
            if (!e || Math.hypot(e.x - m.x, e.y - m.y) > 16 + e.r) return;
            m.life = 0;
            const R = (30 + s.level * 2) * st.area;
            blast(run, m.x, m.y, R, m.damage, "frost", { freeze: 1.2 }, 120);
            impact(run, m.x, m.y - 4, R * 0.7, "ice");
            run.sound?.play("pop");
            quip(run, m.x, m.y - 22, "SQUEAK!", "#ffd25c", 0.4);
            if (evo && gen < 1) for (let k = 0; k < 2; k++) mine(m.x + run.rng.range(-40, 40), m.y + run.rng.range(-26, 26), gen + 1);
          } });
        };
        for (let i = 0; i < 1 + Math.floor(s.level / 2) + st.multi; i++) mine(run.px + run.rng.range(-50, 50), run.py + run.rng.range(-30, 30), 0);
        break;
      }
      case "bubblebath": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 220);
        if (!c0) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        for (let i = 0; i < (evo ? 2 : 1); i++) {
          const e = i === 0 ? c0 : run.randomNear(px, py, 220) ?? c0, x = e.x, y = e.y, R = (34 + s.level * 3) * st.area, life = (3 + s.level * 0.3) * st.duration;
          run.telegraphs.push({ x, y, r: R * 0.7, t: 0, max: 0.6, color: "#bfe8ff" });
          dropOn(run, "tub", x, y, dmg * 3, "frost", 0.6, (d) => {
            blast(run, x, y, R * 0.7, d.damage, "frost", {}, 140);
            impact(run, x, y - 4, R * 0.6, "ice", true);
            run.zones.push({ kind: "foam", x, y, r: R, dps: dmg, el: "frost", t: 0, life, tick: 0, hostile: false, evo, lv: s.level });
            junk(run, "tub", x, y - 4, 1, 0, 0, null, { inert: true, ghost: true, life, spin: 0, scale: 1.6, tick: evo ? (_, dt) => drag(run, x, y, R, 40, dt) : undefined });
            run.sound?.play("bubble");
            quip(run, x, y - 30, "SPLASH!", "#bfe8ff", 0.6);
          }, { spin: 0, scale: 1.6 });
        }
        break;
      }
      // ---- Smoker
      case "smokerings": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 220);
        if (!t0) { s.cd = 0.2; break; }
        s.cd = (evo ? 0.9 : def.cooldown) * st.haste;
        const n = 1 + Math.floor(s.level / 2) + st.multi, t = toward(run, t0), base = Math.atan2(t.y, t.x), grow = 26 + s.level * 2;
        for (let i = 0; i < n; i++) run.later(i * 0.14, () => {
          const a = base + (i - (n - 1) / 2) * 0.35;
          junk(run, "smokering", run.px + Math.cos(a) * 10, run.py - 16 + Math.sin(a) * 6, Math.cos(a) * 120, Math.sin(a) * 120, dmg, "fire", { r: 6, pierce: 999, ghost: true, life: 1.6, evo, tick: (q, dt) => {
            q.r = Math.min(grow * st.area, q.r + 22 * dt); q.vx *= 1 - dt * 0.5; q.vy *= 1 - dt * 0.5;
            if (evo && q.life <= 0) { run.explode(q.x, q.y + 4, q.r, q.damage, "fire", false); }
          }, onHit: (e, q) => {
            const l = Math.hypot(q.vx, q.vy) || 1;
            run.dealDamage(e, q.damage, "fire", { burn: q.damage * 0.2, slow: 0.35, slowT: 1, knock: 40, kx: q.vx / l, ky: q.vy / l });
            quip(run, e.x, e.y - e.r * 2 - 6, "*cough*", "#c8c8d4", 0.08);
          } });
        });
        run.sound?.play("throw");
        break;
      }
      case "fineprint": {
        // Contracts: [enemy id, signed at] pairs, drawn as scrolls over their heads until they burn.
        for (let i = 0; i + 1 < s.data.length;) if (run.time - s.data[i + 1] > 2.6) s.data.splice(i, 2); else i += 2;
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 240)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const sign = (e: Enemy, gen: number) => {
          s.data.push(e.id, run.time);
          run.sound?.play("blade");
          run.later(2.5, () => {
            const x = e.x, y = e.y - e.r, R = (30 + s.level * 2) * st.area;
            run.explode(x, y + 6, R, dmg, "fire", false);
            impact(run, x, y, R * 0.8, "fire", true);
            if (evo && gen < 2) { const n = run.nearest(x, y, 150, undefined, false); if (n && !n.dead) sign(n, gen + 1); }
          });
        };
        const picked = new Set<number>();
        for (let i = 0; i < 2 + Math.floor(s.level / 2) + st.multi; i++) {
          const e = run.randomNear(px, py, 240);
          if (!e || picked.has(e.id)) continue;
          picked.add(e.id);
          sign(e, 0);
        }
        quip(run, run.px, run.py - 36, "SIGN HERE", "#ff8a4a", 0.4);
        break;
      }
      case "hairspray": {
        if (s.data[0] > 0) {
          s.data[0] -= dt; s.data[1] -= dt;
          const t0 = run.nearest(px, py, 160);
          const ang = t0 ? Math.atan2(toward(run, t0).y, toward(run, t0).x) : run.face > 0 ? 0 : Math.PI;
          s.data[2] = ang;
          if (s.data[1] <= 0) {
            s.data[1] = 0.1;
            const range = (70 + s.level * 5) * st.area * (evo ? 1.3 : 1), arc = evo ? 1 : 0.7;
            cone(run, ang, range, arc, dmg, "fire", { burn: dmg * 0.4, knock: 20, noCrit: false, quiet: true });
            if (evo && run.rng.chance(0.35)) run.zones.push({ kind: "fire", x: run.px + Math.cos(ang) * range * 0.7, y: run.py + Math.sin(ang) * range * 0.5, r: 14 * st.area, dps: dmg, el: "fire", t: 0, life: 2 * st.duration, tick: 0, hostile: false, lv: s.level });
            for (let k = 0; k < 4 && run.particles.length < 840; k++) {
              const a = ang + (Math.random() - 0.5) * arc, v = range * (2 + Math.random() * 1.5);
              run.particles.push({ x: run.px + Math.cos(ang) * 10, y: run.py - 14 + Math.sin(ang) * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35, max: 0.35, color: "#ff7a1a", size: 6 + Math.random() * 6, kind: "fx", text: "blast", el: "fire" });
            }
          }
          break;
        }
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 120)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        s.data[0] = (0.8 + s.level * 0.1) * (evo ? 1.5 : 1) * st.duration; s.data[1] = 0;
        run.sound?.play("fire");
        quip(run, run.px, run.py - 36, "PSSSHHH", "#ff8a4a", 0.3);
        break;
      }
      // ---- character junk, part 2: Mic Drop
      case "tongue": {
        if (s.cd > 0) break;
        const first = run.nearest(px, py, 150, undefined, false);
        if (!first) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const hops = evo ? 3 : 1, done = new Set<number>(), pts = [{ x: run.px + run.face * 6, y: run.py - 14 }];
        let e: Enemy | null = first;
        for (let i = 0; i < hops && e; i++) {
          done.add(e.id);
          pts.push({ x: e.x, y: e.y - e.r });
          if (!e.def.boss && !e.def.structure && !e.objective && e.hp < e.max * (0.1 + s.level * 0.02)) {
            // Eaten whole.
            e.shield = null; e.hp = 1;
            run.dealDamage(e, 9999, "toxic", { noCrit: true, quiet: true });
            run.heal(2);
            quip(run, run.px, run.py - 36, "GULP!", "#ff7aa8", 0.8);
          } else {
            run.dealDamage(e, dmg, "toxic", { poison: dmg * 0.2, stun: 0.3, shieldPierce: 0.3 });
            const dx = run.px - e.x, dy = run.py - e.y, d = Math.hypot(dx, dy) || 1, pull = Math.max(0, d - 26) * (e.def.boss ? 0.1 : 0.8);
            if (!e.def.structure) run.col.move(e, (dx / d) * pull, (dy / d) * pull, e.r * 0.6);
          }
          impact(run, pts[pts.length - 1].x, pts[pts.length - 1].y, 8, "toxic");
          e = run.nearest(e.x, e.y, 120, done, false);
        }
        for (let i = 0; i + 1 < pts.length; i++) run.beams.push({ pts: [pts[i], pts[i + 1]], life: 0.18, max: 0.18, color: "#ff7aa8", width: 3, cable: true, style: "tongue" });
        run.sound?.play("slap");
        break;
      }
      case "flyswarm": {
        if (s.cd > 0) break;
        s.cd = def.cooldown * st.haste;
        const cap = (3 + s.level) * (evo ? 2 : 1);
        let live = 0;
        for (const q of run.shots) if (q.art === "fly") live++;
        if (live >= cap || !run.nearest(px, py, 220)) break;
        let target: Enemy | null = null, wait = run.rng.range(0.2, 0.6);
        const a0 = run.rng.range(0, Math.PI * 2);
        junk(run, "fly", run.px + Math.cos(a0) * 16, run.py - 18 + Math.sin(a0) * 8, 0, 0, dmg, "toxic", { ghost: true, pierce: 1, life: 5, r: 4, spin: 0, scale: 1.7, tick: (f, dt) => {
          wait -= dt;
          if (wait > 0 || !target || target.dead) {
            // Buzz around the frog until it's time to dive.
            const a = f.t * 7 + a0, gx = run.px + Math.cos(a) * 18, gy = run.py - 20 + Math.sin(a * 1.3) * 9;
            f.vx = (gx - f.x) * 8; f.vy = (gy - f.y) * 8;
            if (wait <= 0) { target = run.randomNear(f.x, f.y, 200); wait = target ? 0 : 0.3; f.hit.clear(); }
            return;
          }
          const dx = target.x - f.x, dy = target.y - target.r - f.y, d = Math.hypot(dx, dy) || 1;
          f.vx = (dx / d) * 230 + Math.sin(f.t * 40) * 40; f.vy = (dy / d) * 230 + Math.cos(f.t * 37) * 40;
        }, onHit: (e2, f) => {
          run.dealDamage(e2, f.damage, "toxic", { poison: f.damage * 0.4, knock: 10 });
          if (evo && run.rng.chance(0.3)) run.zones.push({ kind: "cloud", x: e2.x, y: e2.y, r: 12 * st.area, dps: f.damage * 0.2, el: "toxic", t: 0, life: 1, tick: 0, hostile: false });
          target = null; wait = 0.5; f.pierce = 1;
        } });
        break;
      }
      case "disstrack": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 230);
        if (!t0) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const BARS = ["MID", "L", "RATIO", "COPE", "NPC", "FLOP", "BOZO", "WACK", "SKILL ISSUE"];
        const n = 3 + Math.floor(s.level / 2) + st.multi, t = toward(run, t0), base = Math.atan2(t.y, t.x);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.22, word = BARS[run.rng.int(BARS.length)];
          junk(run, "word:" + word, px, py - 4, Math.cos(a) * 230, Math.sin(a) * 230, dmg, null, { pierce: 3 + Math.floor(s.level / 2), life: 1.2, r: 6 + word.length, ghost: true, onHit: (e2, w) => {
            run.dealDamage(e2, w.damage, null, { stun: 0.35, knock: 60, kx: Math.cos(a), ky: Math.sin(a) });
            if (evo) run.ring(e2.x, e2.y - 4, 40 * st.area, 220, w.damage * 0.5, null, "#c8ff8a", { knock: 120, width: 4 });
          } });
        }
        run.sound?.play("bass");
        break;
      }
      // ---- Clown Bot
      case "clowncar": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 220);
        if (!c0) { s.cd = 0.4; break; }
        s.cd = def.cooldown * st.haste;
        for (let i = 0; i < (evo ? 3 : 1); i++) run.later(i * 0.35, () => {
          const dir = (i % 2 === 0) === (c0.x > run.px) ? 1 : -1, y = c0.y + (i - 1) * (evo ? 22 : 0);
          junk(run, "clowncar", c0.x - dir * 240, y, dir * 330, 0, dmg, null, { pierce: 999, life: 1.6, r: 12, ghost: true, spin: 0, scale: 1.2, onHit: (e2, car) => {
            run.dealDamage(e2, car.damage, null, { knock: 240, kx: dir * 0.4, ky: -1, stun: 0.5, shieldPierce: 0.5 });
            impact(run, e2.x, e2.y - e2.r, 10, "blunt");
          }, tick: (car) => { if (Math.random() < 0.3 && run.particles.length < 840) run.particles.push({ x: car.x - dir * 14, y: car.y + 6, vx: -dir * 30, vy: -10, life: 0.4, max: 0.4, color: "#c8c8d4", size: 3, kind: "puff" }); } });
          run.sound?.play("honk");
          quip(run, c0.x, c0.y - 40, "HONK HONK", "#ff9aa8", 0.7);
        });
        break;
      }
      case "jugglepins": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 200);
        if (!t0) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = 2 + Math.floor(s.level / 2) + st.multi, t = toward(run, t0), base = Math.atan2(t.y, t.x);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.5;
          let back = false;
          junk(run, "pin", px, py, Math.cos(a) * 240, Math.sin(a) * 240, dmg, null, { pierce: 999, life: 2.4, r: 6, spin: 14, ghost: true, tick: (q) => {
            if (!back && q.t > 0.5) { back = true; q.hit.clear(); }
            if (back) { const dx = run.px - q.x, dy = run.py - 14 - q.y, d = Math.hypot(dx, dy) || 1; q.vx = (dx / d) * 280; q.vy = (dy / d) * 280; if (d < 10) q.life = 0; }
          }, onHit: (e2, q) => {
            const l = Math.hypot(q.vx, q.vy) || 1;
            run.dealDamage(e2, q.damage, null, { knock: 70, kx: q.vx / l, ky: q.vy / l, stun: 0.1 });
            if (evo) { blast(run, e2.x, e2.y, 20 * st.area, q.damage * 0.5, null, {}, 60); impact(run, e2.x, e2.y - e2.r, 10, "confetti"); }
          } });
        }
        run.sound?.play("throw");
        break;
      }
      case "squirtflower": {
        if (s.data[0] > 0) {
          s.data[0] -= dt; s.data[1] -= dt;
          const t0 = run.nearest(px, py, 160), ang = t0 ? Math.atan2(toward(run, t0).y, toward(run, t0).x) : run.face > 0 ? 0 : Math.PI;
          if (s.data[1] <= 0) {
            s.data[1] = 0.1;
            const len = (110 + s.level * 6) * st.area, ux = Math.cos(ang), uy = Math.sin(ang);
            lineHit(run, run.px, run.py - 12, ux, uy, len, 9, dmg, "frost", { knock: evo ? 320 : 170, kx: ux, ky: uy, slow: 0.4, slowT: 1 });
            for (let k = 0; k < 6 && run.particles.length < 840; k++) {
              const d = Math.random() * len, j = (Math.random() - 0.5) * 6;
              run.particles.push({ x: run.px + ux * d - uy * j, y: run.py - 12 + uy * d + ux * j, vx: ux * 160, vy: uy * 160 + 20, life: 0.25, max: 0.25, color: k % 3 ? "#7ad8ff" : "#ffffff", size: 2, kind: "glow" });
            }
            run.beams.push({ pts: [{ x: run.px + ux * 8, y: run.py - 12 + uy * 5 }, { x: run.px + ux * len, y: run.py - 12 + uy * len }], life: 0.11, max: 0.11, color: "#7ad8ff", width: evo ? 4 : 3, style: "water" });
          }
          break;
        }
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 130)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        s.data[0] = (evo ? 1 : 0.4 + s.level * 0.05) * st.duration; s.data[1] = 0;
        run.sound?.play("bubble");
        quip(run, run.px, run.py - 36, "SQUIRT!", "#9ae8ff", 0.3);
        break;
      }
      // ---- Graviton
      case "cowdrop": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 230)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const picks: Enemy[] = [];
        run.eachEnemyNear(px, py, 230, (e2) => { if (!e2.dead && !e2.def.structure) picks.push(e2); });
        picks.sort((a, b) => b.max - a.max || a.id - b.id);
        for (let i = 0; i < (evo ? 3 : 1) && i < picks.length; i++) {
          const e2 = picks[i], tx = e2.x, ty = e2.y, R = (48 + s.level * 3) * st.area;
          run.telegraphs.push({ x: tx, y: ty, r: R * 0.7, t: 0, max: 0.7 + i * 0.15, color: "#5af0ff" });
          dropOn(run, "cow", tx, ty, dmg, "volt", 0.7 + i * 0.15, (d) => {
            blast(run, tx, ty, R, d.damage, "volt", { stun: 0.8, shieldPierce: 0.5 }, 180);
            impact(run, tx, ty - 4, R * 0.6, "blunt", true);
            impact(run, tx, ty - 4, R * 0.5, "cosmic");
            run.sound?.play("boom");
            quip(run, tx, ty - 34, "MOOO!", "#ffffff", 1);
          }, { spin: 2, scale: 1.3 });
        }
        break;
      }
      case "mindcontrol": {
        if (s.cd > 0) break;
        const picks: Enemy[] = [];
        run.eachEnemyNear(px, py, 200, (e2) => { if (!e2.dead && !e2.def.boss && !e2.def.structure && !e2.def.flying && !e2.objective && !e2.elite && e2.spawn <= 0) picks.push(e2); });
        if (!picks.length) { s.cd = 0.4; break; }
        s.cd = def.cooldown * st.haste;
        picks.sort((a, b) => b.max - a.max || a.id - b.id);
        const n = 1 + Math.floor(s.level / 3) + (evo ? 2 : 0), life = (4 + s.level * 0.5) * st.duration;
        for (const e2 of picks.slice(0, n)) {
          const x = e2.x, y = e2.y, kind = e2.kind, r = e2.r;
          e2.shield = null; e2.hp = 1;
          run.dealDamage(e2, 9999, "volt", { noCrit: true, quiet: true });
          run.allies.push({ id: run.nextId++, kind, x, y, r, life, max: life, cd: 0.3, dmg, boom: evo, target: null, retarget: 0, face: 1, t: 0, charm: true, src: "mindcontrol" });
          impact(run, x, y - r, 12, "cosmic");
          quip(run, x, y - r * 2 - 10, "YES MASTER", "#c39bff", 0.6);
        }
        run.sound?.play("beam");
        break;
      }
      case "cropcircle": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 220);
        if (!c0) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const R = (36 + s.level * 3) * st.area, life = (3 + s.level * 0.3) * st.duration;
        const spots = evo ? [[0, 0], [R * 1.5, -R * 0.4], [-R * 1.3, R * 0.5]] : [[0, 0]];
        for (const [ox, oy] of spots) run.zones.push({ kind: "crop", x: c0.x + ox, y: c0.y + oy, r: ox ? R * 0.6 : R, dps: dmg, el: "volt", t: 0, life, tick: 0, hostile: false, evo, lv: s.level });
        impact(run, c0.x, c0.y - 4, R * 0.5, "cosmic");
        run.sound?.play("beam");
        break;
      }
      // ---- Good Boy
      case "hydrant": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 180);
        if (!c0) { s.cd = 0.4; break; }
        s.cd = def.cooldown * st.haste;
        const x = (c0.x + run.px) / 2, y = (c0.y + run.py) / 2, life = (3 + s.level * 0.2) * st.duration, len = (90 + s.level * 6) * st.area * (evo ? 1.3 : 1);
        let tickT = 0;
        junk(run, "hydrant", x, y - 6, 1, 0, dmg, "frost", { inert: true, ghost: true, life, spin: 0, scale: 1.2, tick: (h, dt) => {
          tickT -= dt;
          const ang = h.t * 2.4;
          for (const a of evo ? [ang, ang + Math.PI] : [ang]) {
            const ux = Math.cos(a), uy = Math.sin(a) * 0.7;
            if (tickT <= 0) lineHit(run, h.x, h.y - 4, ux, uy, len, 8, h.damage, "frost", { knock: 200, kx: ux, ky: uy, slow: 0.4, slowT: 1 });
            if (run.particles.length < 840) run.particles.push({ x: h.x + ux * 6, y: h.y - 6 + uy * 4, vx: ux * len * 2.5, vy: uy * len * 2.5 + 10, life: 0.4, max: 0.4, color: Math.random() < 0.3 ? "#ffffff" : "#7ad8ff", size: 2, kind: "glow" });
          }
          if (tickT <= 0) tickT = 0.12;
        } });
        impact(run, x, y, 16, "blunt");
        run.sound?.play("bubble");
        quip(run, x, y - 30, "FSSSHHH", "#9ae8ff", 0.4);
        break;
      }
      case "wetshake": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 110)) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = (10 + s.level * 2) * (evo ? 2 : 1);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + run.rng.range(-0.1, 0.1), sp = run.rng.range(180, 260);
          junk(run, "drop", px, py, Math.cos(a) * sp, Math.sin(a) * sp * 0.75, dmg, "frost", { life: 0.5, r: 4, onHit: (e2, d) => run.dealDamage(e2, d.damage, "frost", { slow: 0.4, slowT: 1.2, freeze: evo ? 0.6 : 0, knock: 40, kx: Math.cos(a), ky: Math.sin(a) }) });
        }
        run.sound?.play("bubble");
        quip(run, run.px, run.py - 36, "*shake shake*", "#9ae8ff", 0.4);
        break;
      }
      case "rubberchicken": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 200);
        if (!c0) { s.cd = 0.4; break; }
        s.cd = def.cooldown * st.haste;
        for (let i = 0; i < (evo ? 3 : 1); i++) {
          const e2 = i === 0 ? c0 : run.randomNear(px, py, 200) ?? c0, hold = (1.6 + s.level * 0.1) * st.duration, reach = (80 + s.level * 6) * st.area;
          toss(run, "chicken", e2.x, e2.y, dmg, null, 0.55, (h) => {
            const x = h.tx!, y = h.ty!;
            let sq = 0;
            junk(run, "chicken", x, y - 2, 1, 0, h.damage, null, { inert: true, ghost: true, life: hold, spin: 0, scale: 1.3, tick: (c, dt) => {
              drag(run, x, y, reach, 90, dt);
              sq -= dt;
              if (sq <= 0) { sq = 0.45; run.sound?.play("pop"); quip(run, x, y - 24, "SQUEAK", "#ffd25c", 0.6); }
              if (c.life <= 0) { blast(run, x, y, 34 * st.area, c.damage, null, { stun: 0.4 }, 160); impact(run, x, y - 4, 22, "confetti", true); }
            } });
          }, { spin: 10 });
        }
        break;
      }
      // ---- character junk, part 3: Alley Shade
      case "bananapeel": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 220)) { s.cd = 0.4; break; }
        s.cd = def.cooldown * st.haste;
        let live = 0;
        for (const q of run.shots) if (q.art === "peel") live++;
        const stun = 0.8 + s.level * 0.1;
        for (let i = 0; i < 2 + Math.floor(s.level / 2) + st.multi && live < 10 + s.level * 2; i++, live++) {
          const e = run.randomNear(px, py, 200), tx = (e ? e.x : run.px) + run.rng.range(-24, 24), ty = (e ? e.y : run.py) + run.rng.range(-16, 16);
          toss(run, "peel", tx, ty, dmg, null, 0.45 + i * 0.05, (h) => {
            junk(run, "peel", h.tx!, h.ty!, 1, 0, h.damage, null, { inert: true, ghost: true, life: 12, spin: 0, tick: (pl) => {
              const e2 = run.nearest(pl.x, pl.y, 30, undefined, false);
              if (!e2 || e2.def.flying || Math.hypot(e2.x - pl.x, e2.y - pl.y) > 10 + e2.r) return;
              pl.life = 0;
              run.dealDamage(e2, pl.damage, null, { stun: e2.def.boss ? 0.2 : stun, knock: 90, kx: run.rng.range(-1, 1), ky: -1 });
              impact(run, pl.x, pl.y - 4, 10, "blunt");
              run.sound?.play("slap");
              quip(run, pl.x, pl.y - 24, "WHOOPS!", "#ffe060", 0.5);
              if (evo) blast(run, pl.x, pl.y, 30 * st.area, pl.damage * 0.6, null, { stun: 0.5 }, 160);
            } });
          }, { spin: 12 });
        }
        break;
      }
      case "cardboardbox": {
        if (s.data[0] > 0) {
          s.data[0] -= dt;
          run.iframes = Math.max(run.iframes, 0.1);
          if (s.data[0] <= 0) {
            // Out of the box: "!" and a crit strike on everything close.
            const R = (70 + s.level * 4) * st.area;
            run.critT = Math.max(run.critT, 0.05);
            blast(run, run.px, run.py, R, dmg, null, { shieldPierce: 1 }, 160);
            impact(run, run.px, run.py - 10, R * 0.5, "shadow", true);
            quip(run, run.px, run.py - 44, "!", "#ff3a3a", 1);
            run.sound?.play("blade");
            if (evo) { const bx = run.px, by = run.py; junk(run, "box", bx, by, 1, 0, 0, null, { inert: true, ghost: true, life: 1.2, spin: 0, tick: (b) => { if (b.life <= 0) { run.explode(bx, by - 6, 46 * st.area, dmg * 1.5, "fire", false); impact(run, bx, by - 6, 30, "fire", true); } } }); }
          }
          break;
        }
        if (s.cd > 0) break;
        let close = 0;
        run.eachEnemyNear(run.px, run.py, 70, (e) => { if (Math.hypot(e.x - run.px, e.y - run.py) < 70) close++; });
        if (close < 3) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        s.data[0] = 1.4 + s.level * 0.1;
        run.iframes = Math.max(run.iframes, s.data[0] + 0.1);
        run.sound?.play("whoosh");
        break;
      }
      case "pickpocket": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 130)) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const n = (2 + Math.floor(s.level / 2)) * (evo ? 2 : 1), seen = new Set<number>(), pts = [{ x: run.px, y: run.py - 14 }];
        for (let i = 0; i < n; i++) {
          const e = run.nearest(pts[pts.length - 1].x, pts[pts.length - 1].y + 14, 130, seen, false);
          if (!e) break;
          seen.add(e.id);
          pts.push({ x: e.x, y: e.y - e.r });
          if (e.shield) { run.burst(e.x, e.y - e.r, ELEMENT_COLOR[e.shield.el], 12, 90, "shard"); e.shield = null; }
          run.dealDamage(e, dmg, null, { shieldPierce: 1, knock: 50, kx: 0, ky: -1 });
          impact(run, e.x, e.y - e.r, 8, "shadow");
          if (evo || run.rng.chance(0.25)) run.drop("caps", e.x, e.y, 1);
        }
        run.beams.push({ pts, life: 0.2, max: 0.2, color: "#8a2ad8", width: 2 });
        quip(run, run.px, run.py - 36, "YOINK", "#c39bff", 0.6);
        run.sound?.play("coin");
        break;
      }
      // ---- Wyrm
      case "goldhoard": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 220);
        if (!c0) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const n = 6 + s.level + st.multi * 2;
        for (let i = 0; i < n; i++) {
          const tx = c0.x + run.rng.range(-60, 60), ty = c0.y + run.rng.range(-40, 40);
          dropOn(run, "gcoin", tx, ty, dmg, null, 0.4 + i * 0.06, (d) => {
            blast(run, tx, ty, 16 * st.area, d.damage, null, { stun: 0.1 }, 60);
            run.burst(tx, ty - 2, "#ffd25c", 5, 80, "spark");
            run.sound?.play("coin");
          });
        }
        if (evo) {
          const tx = c0.x, ty = c0.y, R = 50 * st.area;
          run.telegraphs.push({ x: tx, y: ty, r: R * 0.7, t: 0, max: 0.4 + n * 0.06 + 0.3, color: "#ffd25c" });
          dropOn(run, "chest", tx, ty, dmg * 4, null, 0.4 + n * 0.06 + 0.3, () => { blast(run, tx, ty, R, dmg * 4, null, { stun: 0.8 }, 200); impact(run, tx, ty - 4, R * 0.6, "blunt", true); impact(run, tx, ty - 6, R * 0.5, "confetti"); quip(run, tx, ty - 34, "KA-CHING!", "#ffd25c", 1); }, { scale: 1.6 });
        }
        break;
      }
      case "sneeze": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 150);
        if (!t0) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        quip(run, run.px, run.py - 36, "AH...", "#ffe08a", 1);
        const sneezes = evo ? 3 : 1;
        for (let i = 0; i < sneezes; i++) run.later(0.55 + i * 0.4, () => {
          const e = run.nearest(run.px, run.py - 14, 170), t = e ? toward(run, e) : { x: run.face, y: 0 }, ang = Math.atan2(t.y, t.x);
          const el = BREATH[run.rng.int(4)], range = (110 + s.level * 8) * st.area;
          cone(run, ang, range, 1.2, dmg, el, { knock: 260, burn: el === "fire" ? dmg * 0.3 : 0, slow: el === "frost" ? 0.5 : 0, slowT: 1.2, stun: el === "volt" ? 0.5 : 0, poison: el === "toxic" ? dmg * 0.3 : 0 });
          const fx: Fx = el === "fire" ? "fire" : el === "frost" ? "ice" : el === "volt" ? "volt" : "toxic";
          for (let k = 1; k <= 4; k++) impact(run, run.px + Math.cos(ang) * range * k / 4.5, run.py - 12 + Math.sin(ang) * range * k / 4.5, 10 + k * 4, fx, k === 4);
          quip(run, run.px, run.py - 40, "ACHOO!", ELEMENT_COLOR[el], 1);
          run.shake = Math.min(1, run.shake + 0.35);
          run.sound?.play("roar");
        });
        break;
      }
      case "dragoneggs": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 240)) { s.cd = 0.5; break; }
        s.cd = def.cooldown * st.haste;
        const n = 1 + Math.floor(s.level / 3) + (evo ? 2 : 0), life = (6 + s.level) * st.duration;
        for (let i = 0; i < n; i++) {
          const x = run.px + run.rng.range(-30, 30), y = run.py + run.rng.range(-14, 20);
          junk(run, "egg", x, y, 1, 0, 0, null, { inert: true, ghost: true, life: 1.2, spin: 0, tick: (eg) => {
            if (eg.t > 0.7) eg.art = "eggcrack";
            if (eg.life > 0) return;
            run.allies.push({ id: run.nextId++, kind: "rat", x, y, r: 6, life, max: life, cd: 0.3, dmg, boom: evo, target: null, retarget: 0, face: 1, t: 0, art: "babydragon", el: "fire", src: "dragoneggs" });
            impact(run, x, y - 6, 10, "fire");
            quip(run, x, y - 24, "RAWR!", "#ff8a6a", 0.6);
          } });
        }
        break;
      }
      // ---- Grave Shift
      case "coffindance": {
        if (s.cd > 0) break;
        const c0 = crowd(run, px, py, 220);
        if (!c0) { s.cd = 0.4; break; }
        s.cd = def.cooldown * st.haste;
        run.sound?.play("bass");
        quip(run, c0.x, c0.y - 40, "DUN DUN DUN", "#8cf05a", 1);
        for (let i = 0; i < (evo ? 2 : 1); i++) {
          const dir = (i === 0) === (c0.x > run.px) ? 1 : -1, y = c0.y + i * 26 - (evo ? 13 : 0);
          junk(run, "coffin", c0.x - dir * 200, y, dir * 150, 0, dmg, "toxic", { pierce: 999, life: 2.8, r: 14, ghost: true, spin: 0, scale: 1.2, tick: (cf) => { cf.y = y + Math.sin(cf.t * 12) * 2; }, onHit: (e2, cf) => {
            run.dealDamage(e2, cf.damage, "toxic", { knock: 200, kx: dir, ky: run.rng.range(-0.6, 0.6), poison: cf.damage * 0.2, shieldPierce: 0.4 });
            if (evo) e2.soul = run.time;
          } });
        }
        break;
      }
      case "armtoss": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 210);
        if (!t0) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = (evo ? 2 : 1) + st.multi, t = toward(run, t0), base = Math.atan2(t.y, t.x);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.6;
          let back = false;
          const grabbed: Enemy[] = [];
          junk(run, "arm", px, py, Math.cos(a) * 260, Math.sin(a) * 260, dmg, null, { pierce: 999, life: 2.4, r: 7, spin: 15, ghost: true, tick: (q) => {
            if (!back && q.t > 0.55) { back = true; q.hit.clear(); }
            if (back) { const dx = run.px - q.x, dy = run.py - 14 - q.y, d = Math.hypot(dx, dy) || 1; q.vx = (dx / d) * 300; q.vy = (dy / d) * 300; if (d < 10) { q.life = 0; quip(run, run.px, run.py - 34, "*plop*", "#a8d07a", 0.3); } }
            for (const g of grabbed) if (!g.dead && !g.def.boss) run.col.move(g, (q.x - g.x) * 0.3, (q.y + 8 - g.y) * 0.3, g.r * 0.6);
          }, onHit: (e2, q) => {
            const l = Math.hypot(q.vx, q.vy) || 1;
            run.dealDamage(e2, q.damage, null, { knock: 60, kx: q.vx / l, ky: q.vy / l, stun: 0.25 });
            if (evo && grabbed.length < 3 && !e2.def.boss && !e2.def.structure) grabbed.push(e2);
          } });
        }
        run.sound?.play("throw");
        break;
      }
      case "headbowl": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 200);
        if (!t0) { s.cd = 0.3; break; }
        s.cd = def.cooldown * st.haste;
        const t = toward(run, t0), ux = t.x, uy = t.y;
        let hits = 0, rolls = evo ? 2 : 1;
        junk(run, "head", run.px, run.py - 8, ux * 210, uy * 210, dmg, "toxic", { pierce: 999, life: 1.6, r: 8, spin: 16 * Math.sign(ux || 1), tick: (h) => {
          if (h.life <= 0 && --rolls > 0) { h.life = 1.4; h.vx = -h.vx; h.vy = -h.vy; h.hit.clear(); }
          if (Math.random() < 0.3 && run.particles.length < 840) run.particles.push({ x: h.x, y: h.y + 6, vx: 0, vy: -6, life: 0.4, max: 0.4, color: "#8cf05a", size: 1, kind: "glow" });
        }, onHit: (e2, h) => {
          const l = Math.hypot(h.vx, h.vy) || 1;
          run.dealDamage(e2, h.damage, "toxic", { knock: 280, kx: h.vx / l + run.rng.range(-0.5, 0.5), ky: h.vy / l - 0.8, stun: 0.4, poison: h.damage * 0.2 });
          impact(run, e2.x, e2.y - e2.r, 10, "bone");
          if (++hits === 6) quip(run, e2.x, e2.y - 40, "STRIKE!", "#ffd25c", 1);
        } });
        quip(run, run.px, run.py - 36, "HEADS UP", "#a8d07a", 0.4);
        run.sound?.play("throw");
        break;
      }
      // ---- Brawler
      case "chinashop": {
        if (s.cd > 0) break;
        const t0 = run.nearest(px, py, 210);
        if (!t0) { s.cd = 0.2; break; }
        s.cd = def.cooldown * st.haste;
        const n = 3 + Math.floor(s.level / 2) + st.multi, t = toward(run, t0), base = Math.atan2(t.y, t.x);
        const shatter = (x: number, y: number, dmg2: number, a0: number) => {
          run.burst(x, y, "#f6f6fa", 8, 110, "shard");
          run.sound?.play("break");
          if (evo) for (let k = 0; k < 3; k++) { const a = a0 + (k - 1) * 0.7; junk(run, "drop", x, y, Math.cos(a) * 200, Math.sin(a) * 200, dmg2 * 0.4, null, { life: 0.35, r: 4, art: "shardbit", onHit: (e3, q) => run.dealDamage(e3, q.damage, null, { knock: 30, kx: Math.cos(a), ky: Math.sin(a) }) }); }
        };
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.28;
          junk(run, i % 2 ? "teacup" : "plate", px, py, Math.cos(a) * 260, Math.sin(a) * 260, dmg, null, { life: 1, r: 6, spin: 14, onHit: (e2, q) => {
            run.dealDamage(e2, q.damage, null, { knock: 80, kx: Math.cos(a), ky: Math.sin(a), stun: 0.15 });
            shatter(q.x, q.y, q.damage, a);
          } });
        }
        run.sound?.play("throw");
        break;
      }
      case "matador": {
        if (s.cd > 0) break;
        if (!run.nearest(px, py, 80)) { s.cd = 0.15; break; }
        s.cd = def.cooldown * st.haste;
        const R = (64 + s.level * 4) * st.area;
        for (let i = 0; i < (evo ? 2 : 1); i++) run.later(i * 0.3, () => {
          run.eachEnemyNear(run.px, run.py, R + 20, (e2) => {
            const dx = e2.x - run.px, dy = e2.y - run.py, d = Math.hypot(dx, dy) || 1;
            if (d > R + e2.r) return;
            // Thrown past you: sideways along the swirl.
            run.dealDamage(e2, dmg, "fire", { knock: 240, kx: -dy / d + dx / d * 0.3, ky: dx / d + dy / d * 0.3, burn: dmg * (evo ? 0.6 : 0.3) });
          });
          const spin = run.time;
          junk(run, "cape", run.px, run.py - 12, 1, 0, 0, null, { inert: true, ghost: true, life: 0.35, tick: (cp) => { const a = (run.time - spin) * 18; cp.x = run.px + Math.cos(a) * R * 0.5; cp.y = run.py - 12 + Math.sin(a) * R * 0.32; cp.vx = Math.cos(a + Math.PI / 2); cp.vy = Math.sin(a + Math.PI / 2); } });
          run.particles.push({ x: run.px, y: run.py - 10, vx: 0, vy: 0, life: 0.3, max: 0.3, color: evo ? "#ff7a1a" : "#ff3a4a", size: R, kind: "slash", angle: run.time * 6, arc: Math.PI * 2 });
          quip(run, run.px, run.py - 40, "OLE!", "#ff4a4a", 0.7);
          run.sound?.play("whoosh");
        });
        break;
      }
      case "proteinshake": {
        if (s.cd > 0) break;
        if (run.hp > run.stats.maxHp * 0.6 || !run.nearest(px, py, 90)) { s.cd = 0.4; break; }
        s.cd = def.cooldown * st.haste;
        run.heal(10 + s.level * 2);
        run.rage = evo ? 1 : Math.min(1, run.rage + 0.15 + s.level * 0.03);
        quip(run, run.px, run.py - 40, "*GULP GULP*", "#8ab8ff", 1);
        run.later(0.5, () => {
          run.ring(run.px, run.py - 8, (90 + s.level * 10) * st.area, 280, dmg, null, "#d8b08a", { knock: 220, width: 7, stun: evo ? 0.6 : 0, smash: true });
          quip(run, run.px, run.py - 44, "BUUURP", "#d8b08a", 1);
          run.sound?.play("bass");
        });
        junk(run, "shake", run.px + run.face * 10, run.py - 22, run.face, 0, 0, null, { inert: true, ghost: true, life: 0.5, spin: 0, tick: (q) => { q.x = run.px + run.face * 10; q.y = run.py - 24; } });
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
      default: STRAY_ACT[s.id]?.(KIT, { run, s, def, dmg, evo, dt, px, py, st });
    }
    // The cooldown was just reset, so the skill went off (a "no target, look again soon" retry stays below 0.25 s).
    if (s.cd > cd0 + 0.25 && s.cd >= 0.25) { const cue = SKILL_CUE[s.id] ?? (STRAY_CUE[s.id] as Cue | undefined); if (cue) run.sound?.play(cue); }
  }
  run.srcTag(cur); noteAim(run, cur);
  run.src = "";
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
      run.sound?.play("c:duck");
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
      const target = run.nearest(px, py, range + 16), head = run.rules >= 4 ? turnHead(run, s, range, dt) : null;
      if (!target || s.cd > 0) return true;
      s.cd = 0.12 * st.haste;
      const ang = head ?? (run.lookFace < 0 ? Math.PI : 0);
      run.face = head !== null ? (Math.cos(head) < 0 ? -1 : 1) : run.lookFace;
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
      const t = toward(run, target), m = run.rules >= 4 ? muzzle(run, "seedgun", target) : null, base = m?.a ?? Math.atan2(t.y, t.x);
      for (let i = -1; i <= 1; i++) shot(run, "seed", m?.x ?? px, m?.y ?? py, Math.cos(base + i * 0.16), Math.sin(base + i * 0.16), 380, dmg, null, { r: 3, life: 0.8, pierce: 2 });
      run.face = t.x >= 0 ? 1 : -1;
      run.castT = 0.1;
      return true;
    }
  }
  return false;
}
