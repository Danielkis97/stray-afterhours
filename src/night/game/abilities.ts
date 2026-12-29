import { SKILLS, type ClassId } from "../data/content";
import { ABILITIES, GROW, LEARN, type Grow } from "../data/abilities";
import { MAP_H, MAP_W, TILE } from "../world/map";
import type { Run } from "./run";
import type { Enemy, Shot } from "./types";

// One ability per Waker, on a key of its own (rules 4). Words and numbers: data/abilities; how it looks: gfx/abilityart.
// A press goes into the log of the run like the ultimate does; one that is refused changes nothing at all, not even the
// place of an enemy in the hash. Nothing here reads a clock, a picture or Math.random.
type P = { x: number; y: number };
export type Frame = P & { w: number; h: number; t: number; max: number };
/** Rattlejack's double, a moon of Graviton, a door of Backdraft: whatever an ability puts somewhere. */
export type Thing = P & { a: number; t: number; face: number; n: number };
type Thrown = { e: Enemy; ux: number; uy: number; t: number; max: number; roll: number; hit: Set<number> };
type Rule = {
  /** may it start now? Looks only, never touches */ can?: (r: Run, a: Ability) => boolean;
  use: (r: Run, a: Ability) => void;
  /** a second press while it runs; false: refused */ again?: (r: Run, a: Ability) => boolean;
  step?: (r: Run, a: Ability, dt: number) => void;
  end?: (r: Run, a: Ability) => void;
  /** moves the player instead of his feet */ walk?: (r: Run, a: Ability, at: P, vx: number, vy: number, dt: number) => boolean;
  /** a shot of theirs; true: the street has nothing more to do with it in this step */ shot?: (r: Run, a: Ability, s: Shot, dt: number) => boolean;
  /** true: this blow does not land */ saves?: (r: Run, a: Ability, src: unknown) => boolean;
};
const HELD = 0.12, TAU = Math.PI * 2;
const isFoe = (src: unknown): src is Enemy => !!src && typeof src === "object" && "def" in src;
const isShot = (src: unknown): src is Shot => !!src && typeof src === "object" && "hostile" in src;
const small = (e: Enemy) => !e.dead && !e.def.boss && !e.def.structure && e.spawn <= 0;
/** What one of these is worth: the same yardstick as the dashes. */
const base = (r: Run) => 10 + r.level * 1.6;
const strike = (r: Run, e: Enemy, k: number, el: Parameters<Run["dealDamage"]>[2] = null, opts: Parameters<Run["dealDamage"]>[3] = {}) => r.dealDamage(e, base(r) * k, el, opts);
const heading = (r: Run): P => (r.moving ? { x: r.aimX, y: r.aimY } : { x: r.face, y: 0 });
const me = (r: Run): P => ({ x: r.px, y: r.py });
/** A step of the player while an ability runs. From rules 5 on like his own feet, round posts and trunks: beside a lamp he used to stand as if nailed down. */
const stride = (r: Run, at: P, dx: number, dy: number) => r.walk(at, dx, dy, 5);
const from = (e: P, x: number, y: number) => { const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1; return { kx: dx / d, ky: dy / d, d }; };
/** Everybody in a circle, without asking the hash: right between two steps as well. */
const around = (r: Run, x: number, y: number, R: number, fn: (e: Enemy) => void) => { for (const e of [...r.enemies]) if (!e.dead && e.spawn <= 0 && Math.hypot(e.x - x, e.y - y) < R + e.r) fn(e); };
/** A shot of theirs changes sides and goes for whoever is nearest, or back where it came from. */
function turn(r: Run, s: Shot, k = 1.4) {
  const e = r.nearest(s.x, s.y, 260, undefined, false), sp = Math.min(420, Math.max(250, Math.hypot(s.vx, s.vy) * 1.6)), d = Math.hypot(s.vx, s.vy) || 1, dx = e ? e.x - s.x : -s.vx / d, dy = e ? e.y - e.r - s.y : -s.vy / d, l = Math.hypot(dx, dy) || 1;
  if (s.kind === "missile" || s.kind === "wheel" || s.kind === "net") s.kind = "bullet";
  Object.assign(s, { hostile: false, vx: (dx / l) * sp, vy: (dy / l) * sp, damage: base(r) * k, el: null, r: Math.max(5, s.r), life: 1.4, pierce: 1, hit: new Set<number>(), wmode: undefined, tick: undefined, target: undefined, flight: undefined, flare: ABILITIES[r.classId].color, src: "ability" });
}
const flash = (r: Run, x: number, y: number, size: number, color: string, life = 0.3) => r.particles.push({ x, y, vx: 0, vy: 0, life, max: life, color, size, kind: "flash" });
const circle = (r: Run, x: number, y: number, size: number, color: string, life = 0.4) => r.particles.push({ x, y, vx: 0, vy: 0, life, max: life, color, size, kind: "ring" });
const inFrame = (f: Frame, x: number, y: number) => Math.abs(x - f.x) < f.w / 2 && Math.abs(y - f.y) < f.h / 2;
/** What a seed of the Rattler does tonight; the double shoots the same ones. */
const seedOf = (r: Run) => { const lv = r.skill("seedgun")?.level ?? 1; return { dmg: SKILLS.seedgun.damage * (1 + (lv - 1) * 0.32) * (lv >= 6 ? 1.35 : 1), lv, wait: SKILLS.seedgun.cooldown * 2 * r.stats.haste }; };
const seed = (r: Run, x: number, y: number, a: number, dmg: number, lv: number) => r.shots.push({ kind: "seed", x, y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 3, damage: dmg, el: null, life: 0.8, pierce: lv >= 4 ? 1 : 0, hit: new Set(), hostile: false, t: 0, lv });
export const DUCKS = 7, LINE = 52, CIRCLE = 54;

const RULES: Record<ClassId, Rule> = {
  cat: (() => {
    const shoot = (r: Run, a: Ability) => {
      const k = a.has("wide") ? 1.5 : 1, w = 170 * k, h = 112 * k, self = a.has("selfie"), d = heading(r), x = r.px + (self ? 0 : d.x * w * 0.56), y = r.py - 8 + (self ? 0 : d.y * h * 0.62);
      a.frames.push({ x, y, w, h, t: a.span, max: a.span }); a.t = a.span; flash(r, x, y, 60, "#ffffff"); r.sound?.play("c:shutter"); for (const e of r.enemies) still(e, a.frames[a.frames.length - 1]);
    };
    const still = (e: Enemy, f: Frame) => { if (e.dead || e.spawn > 0 || !inFrame(f, e.x, e.y - e.r)) return; if (e.def.boss) { e.slow = Math.max(e.slow, 0.5); e.slowT = Math.max(e.slowT, 0.2); } else if (!e.def.structure) e.stun = Math.max(e.stun, HELD); };
    const develop = (r: Run, a: Ability, f: Frame) => {
      flash(r, f.x, f.y, 90, "#ffffff", 0.25); r.sound?.play("c:shutter");
      for (const e of [...r.enemies]) if (!e.dead && e.spawn <= 0 && inFrame(f, e.x, e.y - e.r)) strike(r, e, 1.3, "volt", { knock: 60, ...from(e, f.x, f.y) });
      if (a.has("cutout")) for (const s of r.shots) if (s.hostile && s.life > 0 && inFrame(f, s.x, s.y)) turn(r, s, 1.1);
    };
    return {
      use: shoot,
      again: (r, a) => { if (!a.has("double") || a.frames.length > 1 || a.n) return false; a.n = 1; shoot(r, a); return true; },
      step: (r, a, dt) => {
        for (const f of a.frames) {
          f.t -= dt; if (a.has("selfie") && f === a.frames[0]) { f.x = r.px; f.y = r.py - 8; }
          for (const e of r.enemies) still(e, f);
          if (f.t <= 0) develop(r, a, f);
        }
        a.frames = a.frames.filter((f) => f.t > 0);
      },
      shot: (_r, a, s) => a.frames.some((f) => inFrame(f, s.x, s.y)),
    };
  })(),
  bear: (() => {
    const took = (r: Run, a: Ability, x: number, y: number) => {
      a.n++; r.hitStop = Math.max(r.hitStop, 0.03); r.shake = Math.min(1, r.shake + 0.15); r.sound?.play("c:parry"); r.particles.push({ x, y, vx: 0, vy: 0, life: 0.22, max: 0.22, color: "#fff2c8", size: 16, kind: "star", angle: a.n * 0.7 });
      if (a.has("longbreath")) { const d = from({ x, y }, r.px, r.py - 12); r.shots.push({ kind: "wave", x: r.px, y: r.py - 12, vx: d.kx * 300, vy: d.ky * 300, r: 13, damage: base(r) * 0.9, el: null, life: 0.55, pierce: 99, hit: new Set(), hostile: false, t: 0 }); }
    };
    return {
      use: (r) => { r.dashT = 0; circle(r, r.px, r.py - 4, 34, "#fff2c8"); r.sound?.play("c:stance"); },
      step: (r, a) => { r.castT = Math.max(r.castT, 0.1); if (r.dashT > 0) a.t = 0; },
      end: (r, a) => { if (a.has("waste")) a.cd = Math.max(1, a.cd - Math.min(6, a.n)); if (a.n) circle(r, r.px, r.py - 4, 46, "#fff2c8"); },
      walk: (r, a, at, vx, vy, dt) => { if (r.dashT > 0) return false; if (a.has("slowfeet")) stride(r, at, vx * 0.5 * dt, vy * 0.5 * dt); return true; },
      shot: (r, a, s) => { if (s.flight !== undefined || Math.hypot(s.x - r.px, s.y - (r.py - 10)) > 26 + s.r) return false; took(r, a, s.x, s.y); turn(r, s); return true; },
      saves: (r, a, src) => {
        if (isShot(src)) return true;
        if (!isFoe(src) || src.dead) { a.gap <= 0 && took(r, a, r.px, r.py - 18); a.gap = 0.25; return true; }
        if (a.hit.has(src.id)) return true; a.hit.add(src.id); took(r, a, src.x, src.y - src.r);
        if (a.has("answer") && !a.answered && !src.def.boss) { a.answered = true; const d = from(me(r), src.x, src.y), p = { x: r.px, y: r.py }; stride(r, p, src.x + d.kx * 12 - r.px, src.y + d.ky * 12 - r.py); r.px = p.x; r.py = p.y; r.face = src.x >= r.px ? 1 : -1; r.particles.push({ x: src.x, y: src.y - src.r, vx: 0, vy: 0, life: 0.24, max: 0.24, color: "#fff6e0", size: 40, kind: "slash", angle: Math.atan2(-d.ky, -d.kx), arc: 2.4 }); strike(r, src, 1.6, null, { shieldPierce: 0.6, stun: 0.8 }); }
        else strike(r, src, 1.1, null, { knock: 300, stun: 0.8, shieldPierce: 0.6, ...from(src, r.px, r.py) });
        return true;
      },
    };
  })(),
  bunny: {
    use: (r, a) => {
      const d = heading(r); a.ux = d.x; a.uy = d.y; const ring = a.has("circle"); a.x = r.px + (ring ? 0 : d.x * 36); a.y = r.py + (ring ? 0 : d.y * 30); r.sound?.play("quack"); flash(r, a.x, a.y - 8, 34, "#bff0ff");
      if (ring) around(r, a.x, a.y, CIRCLE, (e) => { if (!small(e) || e.def.flying) return; const q = from(e, a.x, a.y); r.col.move(e, q.kx * (CIRCLE + 8 - q.d), q.ky * (CIRCLE + 8 - q.d), e.r * 0.6); e.vx += q.kx * 180; e.vy += q.ky * 180; });
    },
    step: (r, a, dt) => {
      if (a.has("march") && !a.has("circle")) { a.x += a.ux * 46 * dt; a.y += a.uy * 46 * dt; }
      const ring = a.has("circle"), tx = -a.uy, ty = a.ux;
      for (const e of r.enemies) {
        if (!small(e) || e.def.flying) continue;
        const dx = e.x - a.x, dy = e.y - a.y; let touch = false;
        if (ring) { const d = Math.hypot(dx, dy) || 1, need = CIRCLE + e.r * 0.6; if (d < need && d > CIRCLE * 0.55) { touch = true; r.col.move(e, (dx / d) * Math.min(6, need - d), (dy / d) * Math.min(6, need - d), e.r * 0.6); } }
        else {
          const along = dx * tx + dy * ty, off = dx * a.ux + dy * a.uy, need = 8 + e.r * 0.6; if (Math.abs(along) > LINE + e.r * 0.5 || Math.abs(off) > need) continue;
          // Whoever leans on the line is held on his side of it and shuffles along towards the nearer end.
          touch = true; const side = a.sides.get(e.id) ?? (off < 0 ? -1 : 1); a.sides.set(e.id, side); const back = Math.min(6, Math.abs(side * need - off)) * Math.sign(side * need - off), slide = (along < 0 ? -1 : 1) * e.def.speed * 0.6 * dt;
          r.col.move(e, a.ux * back + tx * slide, a.uy * back + ty * slide, e.r * 0.6);
        }
        if (touch && a.has("toll") && !a.hit.has(e.id)) { a.hit.add(e.id); e.freeze = Math.max(e.freeze, 1.5); r.sound?.play("quack"); }
      }
    },
    shot: (r, a, s) => {
      const dx = s.x - a.x, dy = s.y + 8 - a.y; if (s.flight !== undefined) return false;
      if (a.has("circle") ? Math.abs(Math.hypot(dx, dy) - CIRCLE) > 8 : Math.abs(dx * -a.uy + dy * a.ux) > LINE || Math.abs(dx * a.ux + dy * a.uy) > 9) return false;
      s.life = 0; r.burst(s.x, s.y, "#ffd84a", 4, 70, "spark"); return true;
    },
    end: (r, a) => {
      if (!a.has("lastquack")) return;
      a.ducks().forEach((p, i) => r.later(0.05 + i * 0.07, () => { r.sound?.play("quack"); r.particles.push({ x: p.x, y: p.y - 6, vx: 0, vy: 0, life: 0.4, max: 0.4, color: "#9ae8ff", size: 26, kind: "boom", el: "frost" }); r.eachEnemyNear(p.x, p.y, 60, (e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 26 + e.r) strike(r, e, 0.8, "frost", { freeze: 0.9, noCrit: true, knock: 80, ...from(e, p.x, p.y) }); }); }));
    },
  },
  devil: {
    use: (r, a) => { a.put(r.px, r.py); a.t = 12; a.gap = 0.25; flash(r, r.px, r.py - 14, 30, "#ff8a3a"); r.sound?.play("c:door"); },
    again: (r, a) => {
      if (a.things.length > 1 || a.gap > 0 || Math.hypot(a.things[0].x - r.px, a.things[0].y - r.py) < 40) return false;
      a.put(r.px, r.py); a.t = a.span; a.gap = 0.8; flash(r, r.px, r.py - 14, 30, "#ff8a3a"); r.sound?.play("c:door"); return true;
    },
    step: (r, a, dt) => {
      if (a.things.length < 2) return; const [p, q] = a.things;
      for (const [i, o] of [[p, q], [q, p]] as const) {
        if (a.gap <= 0 && Math.hypot(r.px - i.x, r.py - i.y) < 11) {
          a.gap = 0.8; r.burst(r.px, r.py - 14, "#ffb04a", 12, 90, "ember"); a.jump(r, o.x, o.y); r.iframes = Math.max(r.iframes, 0.4); r.sound?.play("c:door"); flash(r, o.x, o.y - 14, 34, "#ffd28a");
          around(r, o.x, o.y, 34, (e) => strike(r, e, 0.7, "fire", { burn: base(r) * 0.25, knock: 160, ...from(e, o.x, o.y) }));
          if (a.has("slam")) { r.explode(i.x, i.y - 4, 46, base(r) * 1.4, "fire", false); r.shake = Math.min(1, r.shake + 0.25); }
          return;
        }
      }
      for (const [i, o] of [[p, q], [q, p]] as const) around(r, i.x, i.y, 18, (e) => {
        if (a.has("revolving") && small(e) && !((a.sides.get(e.id) ?? -9) > r.time - 2.5)) { a.sides.set(e.id, r.time); const n = (e.id * 2.4) % TAU; e.x = o.x + Math.cos(n) * 10; e.y = o.y + Math.sin(n) * 8; e.vx = Math.cos(n) * 260; e.vy = Math.sin(n) * 200; e.stun = Math.max(e.stun, 0.8); strike(r, e, 0.8, "fire", { burn: base(r) * 0.3 }); }
        else if ((a.sides.get(-e.id) ?? -9) < r.time - 0.6) { a.sides.set(-e.id, r.time); strike(r, e, 0.3, "fire", { burn: base(r) * 0.2, noCrit: true, quiet: true }); }
      });
      void dt;
    },
    shot: (r, a, s) => {
      if (!a.has("traffic") || a.things.length < 2 || s.flight !== undefined) return false;
      const i = a.things.findIndex((d) => Math.hypot(s.x - d.x, s.y - (d.y - 14)) < 16); if (i < 0) return false;
      const o = a.things[1 - i]; s.x = o.x; s.y = o.y - 14; turn(r, s, 1.1); return true;
    },
  },
  frog: (() => {
    const down = (r: Run, a: Ability) => {
      const d = heading(r), far = a.has("stagedive") ? 96 : r.moving ? 34 : 0, R = a.has("stagedive") ? 96 : 60, at = { x: r.px, y: r.py }; r.lift = 0;
      stride(r, at, d.x * far, d.y * far); a.jump(r, at.x, at.y);
      r.ring(r.px, r.py - 4, R, 360, base(r) * 1.1, null, "#a8ff6a", { knock: 260, width: 9, stun: a.has("stagedive") ? 1 : 0.2 }); r.shake = Math.min(1, r.shake + 0.35); r.sound?.play("bass");
      if (a.has("encore")) a.left = { x: a.x, y: a.y, t: 5, n: 0 };
    };
    return {
      use: (r, a) => { a.x = r.px; a.y = r.py; r.dashT = 0; a.n = 0.3; r.sound?.play("c:stack"); circle(r, r.px, r.py - 4, 40, "#a8ff6a"); },
      again: (_r, a) => { if (a.age < 0.35) return false; a.t = 0; return true; },
      step: (r, a, dt) => {
        if (r.dashT > 0) { r.dashT = 0; a.t = 0; return; }
        r.lift = Math.min(0.44, a.age * 3); if (a.has("wheels")) { a.x = r.px; a.y = r.py; }
        if ((a.n -= dt) <= 0) { a.n = a.has("louder") ? 0.42 : 0.85; a.beat(r, a.x, a.y); }
        if (a.has("wheels") && r.moving) around(r, a.x, a.y, 14, (e) => { if (a.hit.has(e.id)) return; a.hit.add(e.id); strike(r, e, 0.9, null, { knock: 260, stun: 0.5, ...from(e, a.x, a.y) }); });
      },
      end: down,
      walk: (r, a, at, vx, vy, dt) => { if (a.has("wheels")) stride(r, at, vx * 0.66 * dt, vy * 0.66 * dt); return true; },
      shot: (r, a, s) => { if (s.flight !== undefined || Math.hypot(s.x - a.x, s.y - (a.y - 14)) > 15 + s.r) return false; s.life = 0; r.burst(s.x, s.y, "#a8ff6a", 4, 60, "spark"); return true; },
      saves: (_r, _a, src) => (isFoe(src) ? !src.def.boss && !src.def.flying : isShot(src)),
    };
  })(),
  robot: {
    use: (r, a) => {
      r.sound?.play("c:windup"); a.gap = 0.3;
      if (a.has("trio")) { const d = heading(r); for (const k of [-1, 1]) { const p = { x: r.px, y: r.py }; stride(r, p, -d.y * 60 * k, d.x * 46 * k); a.put(p.x, p.y, r.face); } } else a.put(r.px, r.py, r.face);
      for (const d of a.things) flash(r, d.x, d.y - 14, 26, "#ffd25c");
    },
    again: (r, a) => {
      if (a.gap > 0 || !a.things.length) return false;
      const h = heading(r), d = a.things.length < 2 ? a.things[0] : [...a.things].sort((p, q) => (q.x - r.px) * h.x + (q.y - r.py) * h.y - ((p.x - r.px) * h.x + (p.y - r.py) * h.y))[0], x = r.px, y = r.py;
      if (Math.hypot(d.x - x, d.y - y) < 16) return false;
      a.gap = 0.8; a.jump(r, d.x, d.y); d.x = x; d.y = y; r.iframes = Math.max(r.iframes, 0.35); r.sound?.play("c:spring");
      for (const p of [{ x, y }, { x: r.px, y: r.py }]) { circle(r, p.x, p.y - 6, 52, "#ffd25c", 0.3); r.burst(p.x, p.y - 12, "#ffd25c", 10, 120, "spark"); around(r, p.x, p.y, 48, (e) => { if (!e.def.structure) strike(r, e, 0.6, null, { knock: 320, stun: 0.3, noCrit: true, ...from(e, p.x, p.y) }); }); }
      if (a.has("crank")) { const s = seedOf(r); for (const p of [{ x, y }, { x: r.px, y: r.py }]) for (let i = 0; i < 14; i++) seed(r, p.x, p.y - 13, (i / 14) * TAU, s.dmg, s.lv); r.sound?.play("shot"); }
      return true;
    },
    step: (r, a, dt) => {
      const s = seedOf(r);
      for (const d of a.things) {
        d.t -= dt; const e = r.nearest(d.x, d.y - 10, 210, undefined, false);
        if (e) { d.face = e.x >= d.x ? 1 : -1; d.a = Math.atan2(e.y - e.r - (d.y - 13), e.x - d.x); if (d.t <= 0) { d.t = s.wait; d.n = r.time; for (let i = 0; i < (s.lv >= 3 ? 2 : 1); i++) seed(r, d.x + Math.cos(d.a) * 12, d.y - 13 + Math.sin(d.a) * 8, d.a + (r.rng.next() - 0.5) * 0.14 + (i ? 0.12 : 0), s.dmg, s.lv); r.sound?.play("shot"); } }
      }
      if (a.has("wire") && (a.n -= dt) <= 0) {
        a.n = 0.25; for (const d of a.things) { const dx = r.px - d.x, dy = r.py - d.y, l = Math.hypot(dx, dy); if (l < 20 || l > 420) continue; for (const e of [...r.enemies]) { if (e.dead || e.spawn > 0 || e.def.structure) continue; const k = ((e.x - d.x) * dx + (e.y - d.y) * dy) / (l * l); if (k > 0 && k < 1 && Math.hypot(e.x - d.x - dx * k, e.y - d.y - dy * k) < 9 + e.r * 0.6) { strike(r, e, 0.42, "fire", { noCrit: true, slow: 0.35, slowT: 0.4 }); r.burst(e.x, e.y - 4, "#ffb04a", 3, 80, "spark"); } } }
      }
    },
    end: (r, a) => { for (const d of a.things) { r.burst(d.x, d.y - 12, "#c8ccd8", 12, 110, "shard"); circle(r, d.x, d.y - 8, 44, "#ffd25c", 0.3); } r.sound?.play("c:spring"); },
  },
  dog: {
    can: (r, a) => a.biggest(r, 1).length > 0,
    use: (r, a) => {
      a.held = a.biggest(r, a.has("litter") ? 3 : 1); r.sound?.play("bark");
      for (let i = 1; i < a.held.length; i++) r.allies.push({ id: r.nextId++, kind: "hound", x: r.px - 14 * i, y: r.py + 6, r: 8, life: a.span, max: a.span, cd: 0.5, dmg: 0, boom: false, target: a.held[i], retarget: 9, face: r.face, t: 0, pet: true });
      if (a.has("rest")) for (const p of r.pickups) if (p.kind !== "relic" && p.kind !== "heal" && Math.hypot(p.x - r.px, p.y - r.py) < 260) p.pulled = true;
    },
    step: (r, a, dt) => {
      a.held = a.held.filter((e) => !e.dead); if (!a.held.length) { a.t = 0; return; }
      const dogs = r.allies.filter((p) => p.pet);
      a.held.forEach((e, i) => {
        if (e.def.boss) { e.slow = Math.max(e.slow, 0.45); e.slowT = Math.max(e.slowT, 0.2); } else { e.stun = Math.max(e.stun, HELD); e.tell = false; e.vx = e.vy = 0; }
        if (a.has("throat")) e.mark = r.time;
        if (a.has("drag") && !e.def.boss && a.age > 0.3) { const d = from(me(r), e.x, e.y); if (d.d > 30) r.col.move(e, d.kx * 150 * dt, d.ky * 150 * dt, e.r * 0.6); }
        const h = dogs[i]; if (h) { const s = e.x >= r.px ? -1 : 1, x = e.x + s * (e.r + 5), y = e.y + 1, k = Math.min(1, dt * 12); h.x += (x - h.x) * k; h.y += (y - h.y) * k; h.face = -s; h.target = e; }
      });
    },
  },
  human: {
    use: (r, a) => { a.x = r.px; a.y = r.py; r.burst(r.px, r.py - 14, "#3a2a5a", 18, 80, "smoke"); r.sound?.play("c:vanish"); a.n = r.fallen; },
    again: (r, a) => {
      if (!a.has("curtain") || a.age < 0.3) return false;
      const list = r.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.structure && Math.hypot(e.x - r.px, e.y - r.py) < 150), old = (e: Enemy) => (e.mark !== undefined && r.time - e.mark < 4 ? 0 : 1000);
      list.sort((p, q) => old(p) + Math.hypot(p.x - r.px, p.y - r.py) - old(q) - Math.hypot(q.x - r.px, q.y - r.py) || p.id - q.id); const pts = [{ x: r.px, y: r.py - 14 }]; a.t = 0; r.critT = Math.max(r.critT, 1);
      for (const e of list.slice(0, 5)) { pts.push({ x: e.x, y: e.y - e.r }); r.particles.push({ x: e.x, y: e.y - e.r, vx: 0, vy: 0, life: 0.24, max: 0.24, color: "#b06aff", size: 28, kind: "slash", angle: e.id, arc: 2.2 }); strike(r, e, 1.5, null, { shieldPierce: 0.8, stun: 0.5 }); }
      if (pts.length > 1) r.beams.push({ pts, life: 0.22, max: 0.22, color: "#5a1a9a", width: 3 }); return true;
    },
    step: (r, a, dt) => {
      if (a.has("staygone") && r.fallen > a.n && a.more < 3) { const k = Math.min(3 - a.more, (r.fallen - a.n) * 0.5); a.more += k; a.t += k; } a.n = r.fallen;
      if (a.has("brush")) around(r, r.px, r.py, 14, (e) => { if (!e.def.structure) { e.mark = r.time; e.slow = Math.max(e.slow, 0.5); e.slowT = Math.max(e.slowT, 1.5); } });
      void dt;
    },
    end: (r, a) => {
      r.critT = Math.max(r.critT, 1); r.burst(r.px, r.py - 14, "#6a4a9a", 12, 70, "smoke"); r.sound?.play("c:vanish");
      if (a.has("scarecrow")) { r.burst(a.x, a.y - 12, "#3a2a5a", 22, 130, "smoke"); circle(r, a.x, a.y - 4, 64, "#b06aff"); around(r, a.x, a.y, 64, (e) => { if (!e.def.structure) strike(r, e, 0.8, null, { stun: 1.4, noCrit: true }); }); }
    },
    saves: (_r, _a, src) => isFoe(src) && !src.def.boss,
  },
  dragon: (() => {
    const land = (r: Run, a: Ability, hard: boolean) => {
      r.lift = 0; a.t = 0; r.shake = Math.min(1, r.shake + (hard ? 0.7 : 0.3)); r.sound?.play(hard ? "boom" : "thud"); r.iframes = Math.max(r.iframes, 0.35);
      if (hard) { r.explode(r.px, r.py - 4, 84, base(r) * 2.2, "fire", false); r.zones.push({ kind: "fire", x: r.px, y: r.py, r: 40, dps: base(r) * 0.4, el: "fire", t: 0, life: 2.6 * r.stats.duration, tick: 0, hostile: false }); }
      else r.ring(r.px, r.py - 4, 66, 340, base(r) * 0.9, "fire", "#ff9a4a", { knock: 240, width: 8 });
    };
    return {
      can: (r) => r.ultT <= 0,
      use: (r, a) => { a.x = r.px; a.y = r.py; r.sound?.play("whoosh"); circle(r, r.px, r.py - 2, 60, "#ffcf8a"); around(r, r.px, r.py, 44, (e) => { if (small(e)) { const d = from(e, r.px, r.py); e.vx += d.kx * 180; e.vy += d.ky * 180; } }); },
      again: (r, a) => { if (!a.has("dive") || a.age < 0.3 || !a.free(r, r.px, r.py)) return false; land(r, a, true); return true; },
      step: (r, a, dt) => {
        r.lift = Math.min(0.56, a.age * 2.2); if (a.free(r, r.px, r.py)) { a.x = r.px; a.y = r.py; }
        if (a.has("thermals") && a.more < 3) { let n = 0; for (const e of r.enemies) if (!e.dead && e.burnT > 0 && Math.hypot(e.x - r.px, e.y - r.py) < 100) n++; const k = Math.min(3 - a.more, dt * Math.min(0.8, n * 0.2)); a.more += k; a.t += k; }
        if (a.has("shadow") && (a.n -= dt) <= 0) { a.n = 0.16; if (!r.col.blocked(r.px, r.py)) r.zones.push({ kind: "fire", x: r.px, y: r.py + 2, r: 15, dps: base(r) * 0.32, el: "fire", t: 0, life: 2.4 * r.stats.duration, tick: 0, hostile: false }); }
        // Over a roof there is no landing: on to the next free spot, and if none comes, back to the last one.
        if (a.t <= dt) { if (a.free(r, r.px, r.py) || (a.over > 1.2 && Math.hypot(a.x - r.px, a.y - r.py) < 2)) { land(r, a, false); return; } a.t = dt * 2; a.over += dt; }
      },
      walk: (r, a, at, vx, vy, dt) => {
        if (a.over > 1.2) { const d = from(a, at.x, at.y), k = Math.min(d.d, 330 * dt); at.x += d.kx * k; at.y += d.ky * k; return true; }
        const k = r.dashT > 0 ? 1 : 1.35, x = at.x + vx * k * dt, y = at.y + vy * k * dt, ok = (X: number, Y: number) => X > 40 && Y > 40 && X < MAP_W * TILE - 40 && Y < MAP_H * TILE - 40 && (!r.indoors || r.flow.open(X, Y));
        if (ok(x, at.y)) at.x = x; if (ok(at.x, y)) at.y = y; return true;
      },
      shot: (r, a, s) => { if (!a.has("bigwings") || s.flight !== undefined || Math.hypot(s.x - r.px, s.y - (r.py - 16)) > 44) return false; turn(r, s, 1); r.sound?.play("whoosh"); return true; },
      saves: (_r, _a, src) => (isFoe(src) ? !src.def.flying : !isShot(src)),
    };
  })(),
  zombie: {
    use: (r, a) => { a.x = r.px; a.y = r.py; a.ux = r.face; r.burst(r.px, r.py - 16, "#c8ff9a", 14, 70, "spark"); r.sound?.play("c:clockout"); },
    again: (r, a) => { if (a.age < 0.4) return false; r.burst(r.px, r.py - 14, "#c8ff9a", 10, 70, "spark"); const x = r.px, y = r.py; a.jump(r, a.x, a.y); a.x = x; a.y = y; a.back = true; a.t = 0; return true; },
    step: (r, a, dt) => {
      if (a.has("coldhands")) around(r, r.px, r.py, 13, (e) => { if (e.def.structure || a.hit.has(e.id)) return; a.hit.add(e.id); strike(r, e, 0.8, "frost", { slow: 0.55, slowT: 2.5 }); });
      if (r.particles.length < 800 && r.tick % 5 === 0) r.particles.push({ x: r.px - r.face * 4, y: r.py - 10, vx: 0, vy: -8, life: 0.5, max: 0.5, color: "#8cf05a", size: 1, kind: "glow" });
      void dt;
    },
    walk: (r, _a, at, vx, vy, dt) => { stride(r, at, vx * 1.35 * dt, vy * 1.35 * dt); return true; },
    end: (r, a) => {
      const x = a.back ? r.px : a.x, y = a.back ? r.py : a.y; r.sound?.play("c:clockout"); r.iframes = Math.max(r.iframes, 0.4);
      if (a.has("deadweight")) { r.explode(x, y - 6, 68, base(r) * 1.8, "toxic", false); r.shake = Math.min(1, r.shake + 0.4); }
      if (a.has("company")) for (let i = 0; i < 3; i++) r.raiseGhost(r.recentKills[r.recentKills.length - 1 - i] ?? "rat", x + (i - 1) * 14, y + 4, 8);
    },
    saves: () => true,
  },
  bull: {
    can: (r, a) => a.grips(r, 1).length > 0,
    use: (r, a) => { a.held = a.grips(r, a.has("both") ? 2 : 1); r.sound?.play("c:heave"); r.shake = Math.min(1, r.shake + 0.15); a.gap = 0.2; },
    again: (r, a) => {
      if (a.gap > 0 || a.n || !a.held.length) return false;
      const d = heading(r), base = Math.atan2(d.y, d.x), list = a.held; a.held = []; a.n = 1; r.sound?.play("whoosh"); r.castT = 0.2;
      list.forEach((e, i) => { const g = base + (list.length > 1 ? (i ? 0.16 : -0.16) : 0); e.x = r.px; e.y = r.py; a.fly.push({ e, ux: Math.cos(g), uy: Math.sin(g), t: 0, max: 0.42, roll: a.has("bowling") ? 0.5 : 0, hit: new Set([e.id]) }); });
      if (a.has("follow")) a.t = 0.42; else a.t = 0; return true;
    },
    step: (r, a, dt) => {
      if (a.n) { r.lift = Math.sin(Math.min(1, 1 - a.t / 0.42) * Math.PI) * 0.3; if (a.t <= dt) { r.lift = 0; r.ring(r.px, r.py - 4, 62, 340, base(r) * 1.1, null, "#ff5a4a", { knock: 240, width: 9, stun: 0.4 }); r.shake = Math.min(1, r.shake + 0.5); r.sound?.play("thud"); } return; }
      a.held = a.held.filter((e) => !e.dead); if (!a.held.length) { a.t = 0; return; }
      a.held.forEach((e, i) => { e.spawn = HELD; e.x = r.px + (a.held.length > 1 ? (i ? 9 : -9) : 0); e.y = r.py + 0.5; e.tell = false; e.state = 0; e.vx = e.vy = 0; });
      if (a.t <= dt) RULES.bull.again!(r, a); // too heavy to hold on any longer: off he goes
    },
    walk: (r, a, at, vx, vy, dt) => { if (a.n) { const d = a.fly[0]; if (d) stride(r, at, (d.e.x - at.x) * Math.min(1, dt * 14), (d.e.y - at.y) * Math.min(1, dt * 14)); return true; } stride(r, at, vx * 0.88 * dt, vy * 0.88 * dt); return true; },
    shot: (r, a, s) => { if (!a.has("shield") || a.n || s.flight !== undefined || Math.hypot(s.x - r.px, s.y - (r.py - 14)) > 22 + s.r) return false; s.life = 0; r.burst(s.x, s.y, "#ff9a7a", 5, 80, "spark"); r.sound?.play("hit"); return true; },
    saves: (r, a, src) => { void r; return a.n > 0 && !isShot(src); },
    end: (r) => { r.lift = 0; },
  },
  alien: {
    use: (r, a) => { const n = a.has("fullsky") ? 5 : 2; for (let i = 0; i < n; i++) a.things.push({ x: r.px, y: r.py, a: (i / n) * TAU, t: 0, face: 1, n: 0 }); a.gap = 0.25; r.sound?.play("c:orbit"); circle(r, r.px, r.py - 10, a.ring, "#b48aff"); },
    again: (_r, a) => { if (a.gap > 0) return false; a.t = 0; return true; },
    step: (r, a, dt) => {
      const all = [...a.things, ...a.held.map((e) => e)];
      a.turn += dt * 3.4;
      a.things.forEach((m, i) => { const q = a.turn + (i / Math.max(1, all.length)) * TAU; m.a = q; m.x = r.px + Math.cos(q) * a.ring; m.y = r.py - 10 + Math.sin(q) * a.ring * 0.62; m.t -= dt; if (m.t <= 0) { let struck = false; around(r, m.x, m.y + 6, 7, (e) => { if (struck || e.def.structure) return; struck = true; m.t = 0.35; strike(r, e, 0.34, "volt", { noCrit: true, knock: 110, ...from(e, r.px, r.py) }); }); } });
      if (a.has("heavy")) { a.held = a.held.filter((e) => !e.dead); if (a.held.length < 3) around(r, r.px, r.py, a.ring - 4, (e) => { if (a.held.length < 3 && small(e) && !e.elite && e.r <= 9 && !e.friend) { a.held.push(e); r.sound?.play("pop"); } }); a.held.forEach((e, i) => { const q = a.turn + ((a.things.length + i) / all.length) * TAU; e.spawn = HELD; e.x = r.px + Math.cos(q) * a.ring; e.y = r.py + Math.sin(q) * a.ring * 0.62; e.vx = e.vy = 0; e.tell = false; e.state = 0; }); }
    },
    shot: (r, a, s) => { if (s.flight !== undefined || a.things.length >= 10 || Math.hypot(s.x - r.px, s.y - (r.py - 10)) > a.ring + 6) return false; s.life = 0; a.things.push({ x: s.x, y: s.y, a: 0, t: 0, face: 1, n: 1 }); r.burst(s.x, s.y, "#b48aff", 4, 60, "spark"); r.sound?.play("pop"); return true; },
    end: (r, a) => {
      r.sound?.play("c:orbit"); const skip = new Set<number>(a.held.map((e) => e.id)), tide = a.has("tide");
      const aim = (x: number, y: number, q: number) => { const e = r.nearest(x, y, 240, skip, false); if (e) skip.add(e.id); const g = e ? Math.atan2(e.y - e.r - y, e.x - x) : q; return { x: Math.cos(g), y: Math.sin(g) }; };
      for (const m of a.things) { const d = aim(m.x, m.y, m.a); r.shots.push({ kind: "bullet", x: m.x, y: m.y, vx: d.x * 330, vy: d.y * 330, r: 6, damage: base(r) * 0.8, el: "volt", life: 0.9, pierce: 0, hit: new Set(), hostile: false, t: 0, flare: "#b48aff", scale: 1.4, onHit: (e, s) => { r.dealDamage(e, s.damage, "volt", { knock: 180, kx: d.x, ky: d.y, stun: 0.25 }); if (tide) r.spawnWell(e.x, e.y, 40, base(r) * 0.16, 1.1, 120); } }); }
      for (const e of a.held) { const d = aim(e.x, e.y, Math.atan2(e.y - r.py, e.x - r.px)); a.fly.push({ e, ux: d.x, uy: d.y, t: 0, max: 0.4, roll: 0, hit: new Set([e.id]) }); }
      a.held = [];
    },
  },
};

export class Ability {
  /** Seconds left while it runs, and seconds until the next one. */
  t = 0; cd = 0; age = 0;
  /** What it grew into, in the order it was chosen. */
  grown: string[] = [];
  // What the one that runs needs; each of them reads its own few.
  x = 0; y = 0; ux = 1; uy = 0; n = 0; more = 0; over = 0; gap = 0; turn = 0; back = false; answered = false;
  frames: Frame[] = []; things: Thing[] = []; held: Enemy[] = []; hit = new Set<number>(); sides = new Map<number, number>();
  /** Outlives it: whoever is in the air, and the speakers that play on. */
  fly: Thrown[] = []; left: (P & { t: number; n: number }) | null = null;
  private told = false; private at: P = { x: 0, y: 0 }; private room: unknown = null;
  constructor(private r: Run) {}
  get def() { return ABILITIES[this.r.classId]; }
  private get rule() { return RULES[this.r.classId]; }
  has(id: string) { return this.grown.includes(id); }
  get on() { return this.t > 0; }
  /** How far the night is, as a level. Where nobody levels (the dealt hand), the waves count instead. */
  private get far() { return this.r.law?.has("hand") ? this.r.wave * 3 + 1 : this.r.level; }
  get known() { return this.r.rules >= 4 && this.far >= LEARN; }
  get ready() { return this.known && !this.on && this.cd <= 0; }
  /** Does a press while it runs do anything? For the button. */
  get second() { const id = this.r.classId; return !!this.def.again || (id === "cat" && this.has("double") && !this.n) || (id === "human" && this.has("curtain")) || (id === "dragon" && this.has("dive")); }
  get wait() { return this.def.cd * this.r.stats.haste * (1 - this.r.hourK("early")); }
  get span() { const h = (id: string) => this.has(id); return h("patient") ? 12 : (this.def.last + (h("wide") ? 1.2 : 0) + (h("overtime") ? 2 : 0)) * (h("longbreath") || h("always") ? 2 : 1); }
  get ring() { return this.has("fullsky") ? 46 : 34; }
  /** The two ways it could grow now, or none. */
  due(): [Grow, Grow] | null { const n = this.grown.length; return this.r.rules >= 4 && n < 2 && this.far >= GROW[n] ? this.def.grows[n] : null; }
  put(x: number, y: number, face = 1) { this.things.push({ x, y, a: face > 0 ? 0 : Math.PI, t: 0.2, face, n: -9 }); }
  /** A step no feet make: the watch for being carried off must not mistake it for one. */
  jump(r: Run, x: number, y: number) { r.px = x; r.py = y; this.at = { x, y }; r.dashT = 0; }
  /** Where the seven ducks stand. */
  ducks(): P[] { return Array.from({ length: this.has("circle") ? 12 : DUCKS }, (_, i) => { if (this.has("circle")) { const a = (i / 12) * TAU; return { x: this.x + Math.cos(a) * CIRCLE, y: this.y + Math.sin(a) * CIRCLE }; } const k = (i - (DUCKS - 1) / 2) * ((LINE * 2) / DUCKS); return { x: this.x - this.uy * k, y: this.y + this.ux * k }; }); }
  /** One thump of the speakers. */
  beat(r: Run, x: number, y: number) { const p = this.has("louder"); r.ring(x, y - 4, 58, 260, base(r) * 0.3, p ? "toxic" : null, "#a8ff6a", { knock: 170, width: 6, poison: p }); r.sound?.play("bass"); }
  /** The biggest ones in sight, for the hound. */
  biggest(r: Run, n: number) { const list = r.enemies.filter((e) => !e.dead && e.spawn <= 0 && !e.def.structure && e.kind !== "goldrat" && !(e.boss && ((e.boss.inv ?? 0) > 0 || (e.boss.z ?? 0) > 0)) && Math.hypot(e.x - r.px, e.y - r.py) < 230), v = (e: Enemy) => (e.def.boss ? 0 : e.elite ? 1e9 : 0) + e.max - Math.hypot(e.x - r.px, e.y - r.py) * 0.01; return list.sort((p, q) => (p.def.boss ? 1 : 0) - (q.def.boss ? 1 : 0) || v(q) - v(p) || p.id - q.id).slice(0, n); }
  /** Whoever is close enough to be picked up. */
  grips(r: Run, n: number) { return r.enemies.filter((e) => small(e) && e.kind !== "goldrat" && Math.hypot(e.x - r.px, e.y - r.py) < 40 + e.r).sort((p, q) => Math.hypot(p.x - r.px, p.y - r.py) - Math.hypot(q.x - r.px, q.y - r.py) || p.id - q.id).slice(0, n); }
  /** Can one stand here, and is it a place one can walk away from? */
  free(r: Run, x: number, y: number) { return !r.col.circleBlocked(x, y, 6) && r.flow.at(x, y) < 65535; }
  /** Who is up in somebody's hands or in the air, and how high (the picture only). */
  high(e: Enemy): number { const bull = this.r.classId === "bull"; if (this.held.includes(e)) return bull ? (e.def.flying ? 45 : 56) : 14; const f = this.fly.find((q) => q.e === e); if (!f || f.t >= f.max) return 0; const k = f.t / f.max; return bull ? Math.cos(k * Math.PI / 2) * 56 + Math.sin(k * Math.PI) * 8 : Math.sin(k * Math.PI * 0.86 + 0.44) * 30; } // the bull's hands are over his horns

  /** The key. True: something happened, and the run writes it down. */
  press(): boolean {
    const r = this.r; if (!this.known || r.phase !== "play" || r.bossIntro > 0 || r.tower?.state === "rewind") return false;
    if (this.on) { if (!this.rule.again) return false; return this.own(() => { const ok = this.rule.again!(r, this); if (ok && this.t <= 0) this.stop(); return ok; }); }
    if (this.cd > 0 || (this.rule.can && !this.rule.can(r, this))) return false;
    r.rebuildHash(); this.clear(); this.t = this.span; this.at = { x: r.px, y: r.py }; this.room = this.where();
    this.own(() => this.rule.use(r, this)); r.castT = Math.max(r.castT, 0.2); return true;
  }
  private own<T>(fn: () => T): T { const r = this.r, was = r.src; r.srcMark(); r.src = "ability"; const v = fn(); r.srcTag("ability"); r.src = was; return v; }
  private where() { return this.r.dive ? this.r.dive.cur : this.r.tower ? this.r.tower.floor : 0; }
  private clear() { this.t = this.age = this.n = this.more = this.over = this.gap = this.turn = 0; this.back = this.answered = false; this.frames = []; this.things = []; this.held = []; this.hit.clear(); this.sides.clear(); }
  private stop() { this.t = 0; this.cd = this.wait; this.rule.end?.(this.r, this); this.clear(); }
  /** Carried off, another floor, a stroke turned back: it is over, and nothing of it is left. */
  cancel() { if (this.on) { if (this.r.lift) this.r.lift = 0; for (const e of this.held) e.spawn = 0; this.clear(); this.cd = Math.min(this.wait, 4); } this.fly = []; this.left = null; }

  /** Once a step, after everybody has moved. */
  step(dt: number) {
    const r = this.r; if (r.rules < 4) return;
    if (this.on && r.classId === "dragon" && r.ultT > 0) { if (!this.free(r, r.px, r.py)) { r.px = this.x; r.py = this.y; } this.cancel(); } // the dive has wings of its own
    if (!this.told && this.known) { this.told = true; r.sound?.play("c:learn"); r.onEvent("learned", this.def.name, r.classId); }
    if (r.law?.has("hand") && this.due() && r.phase === "play") r.openLevelUp();
    if (this.cd > 0 && !this.on) this.cd = Math.max(0, this.cd - dt);
    if (this.fly.length) this.own(() => this.flight(dt));
    if (this.left) { const s = this.left; s.t -= dt; if ((s.n -= dt) <= 0) { s.n = 0.85; this.own(() => this.beat(r, s.x, s.y)); } if (s.t <= 0) { r.burst(s.x, s.y - 14, "#5a5a66", 12, 80, "shard"); this.left = null; } }
    if (!this.on) return;
    if (this.where() !== this.room || Math.hypot(r.px - this.at.x, r.py - this.at.y) > 60) { this.cancel(); return; }
    this.age += dt; this.gap -= dt; this.t -= dt;
    this.own(() => { this.rule.step?.(r, this, dt); if (this.t <= 0) this.stop(); });
    this.at = { x: r.px, y: r.py };
  }
  /** Whoever was thrown: a flat arc over the crowd, then the street. */
  private flight(dt: number) {
    const r = this.r;
    for (const f of this.fly) {
      const e = f.e; if (e.dead) { f.t = 99; continue; } f.t += dt; const air = f.t < f.max; e.spawn = air ? HELD : 0;
      const wall = r.col.move(e, f.ux * (air ? 370 : 230) * dt, f.uy * (air ? 370 : 230) * dt, e.r * 0.6);
      around(r, e.x, e.y, 13, (o) => { if (o === e || f.hit.has(o.id) || o.def.structure) return; f.hit.add(o.id); strike(r, o, air ? 1.1 : 1.3, null, { knock: 260, stun: air ? 0.4 : 0.9, ...from(o, e.x, e.y) }); });
      if (air && !wall) continue;
      if (!f.hit.has(-1)) { f.hit.add(-1); e.spawn = 0; r.shake = Math.min(1, r.shake + 0.3); r.sound?.play("slam"); circle(r, e.x, e.y - 4, 40, "#ffd8a0", 0.3); around(r, e.x, e.y, 32, (o) => { if (o !== e && !o.def.structure && !f.hit.has(o.id)) { f.hit.add(o.id); strike(r, o, 1, null, { knock: 220, stun: 0.4, ...from(o, e.x, e.y) }); } }); strike(r, e, 2, null, { stun: 1, shieldPierce: 0.6 }); f.t = Math.max(f.t, f.max); }
      if (wall || f.t > f.max + f.roll) f.t = 99;
    }
    this.fly = this.fly.filter((f) => f.t < 99);
  }
  /** Moves the player instead of his feet? */
  walk(at: P, vx: number, vy: number, dt: number) { return this.on && !!this.rule.walk?.(this.r, this, at, vx, vy, dt); }
  /** Where the way of the crowd leads to: while he flies, the last place on the ground. */
  get foot(): P { return this.on && this.r.classId === "dragon" ? this : me(this.r); }
  shot(s: Shot, dt: number) { return this.on && !!this.rule.shot?.(this.r, this, s, dt); }
  /** Something else than the player that this one goes for. Keepers are not fooled. */
  lure(e: Enemy): P | null {
    if (e.def.boss || e.def.structure) return null; const id = this.r.classId; let p: P | null = this.left;
    if (this.on) { if (id === "human" || id === "zombie") p = this; else if (id === "robot" && this.has("ham")) for (const d of this.things) if (!p || Math.hypot(e.x - d.x, e.y - d.y) < Math.hypot(e.x - p.x, e.y - p.y)) p = d; }
    return p && Math.hypot(e.x - p.x, e.y - p.y) < 340 ? p : null;
  }
  /** Does this blow go past him? */
  saves(src: unknown) { if (isFoe(src) && this.lure(src)) return true; return this.on && !!this.rule.saves?.(this.r, this, src); }
}
