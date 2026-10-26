import type { Run } from "./run";

// Every Stray dashes in its own way (owner 26.10.: "everyone has a dash, but each looks and works differently").
// start runs when the dash fires, tick every step while it lasts, end when it stops. Damage scales with level;
// dealDamage applies the player's damage stat on top. Gameplay randomness goes through run.rng so replays hold.
type Dash = { name: string; time?: number; speed?: number; start?: (r: Run) => void; tick?: (r: Run, dt: number) => void; end?: (r: Run) => void };

const dmg = (r: Run, k = 1) => (10 + r.level * 1.6) * k;
// Hit every enemy within `rad` of the player once per dash.
const sweep = (r: Run, rad: number, k: number, opts: Parameters<Run["dealDamage"]>[3] = {}) =>
  r.eachEnemyNear(r.px, r.py, rad, (e) => {
    if (r.dashHit.has(e.id) || Math.hypot(e.x - r.px, e.y - r.py) > rad + e.r) return;
    r.dashHit.add(e.id);
    r.dealDamage(e, dmg(r, k), null, opts);
  });

export const DASHES: Record<string, Dash> = {
  // Camera flash at the start blinds everyone close for a moment.
  cat: { name: "Flash Step", start: (r) => {
    r.particles.push({ x: r.px, y: r.py - 14, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#ffffff", size: 70, kind: "flash" });
    r.eachEnemyNear(r.px, r.py, 70, (e) => { if (!e.def.boss) e.stun = Math.max(e.stun, 0.7); r.dealDamage(e, dmg(r, 0.6), "volt", { noCrit: true }); });
  } },
  // Iaido: every enemy on the path is cut, the slash shows when the blade is sheathed.
  bear: { name: "Iaido Dash", tick: (r) => sweep(r, 18, 1.4, { knock: 120, kx: r.dashX, ky: r.dashY }), end: (r) => {
    r.particles.push({ x: r.px - r.dashX * 40, y: r.py - 12, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#e8f4ff", size: 46, kind: "slash", angle: Math.atan2(r.dashY, r.dashX), arc: 0.4 });
  } },
  // Three ducklings scatter backwards and pop on whatever they hit.
  bunny: { name: "Duck Scatter", start: (r) => {
    for (let i = -1; i <= 1; i++) {
      const a = Math.atan2(-r.dashY, -r.dashX) + i * 0.5;
      r.shots.push({ kind: "duck", x: r.px, y: r.py - 8, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 6, damage: dmg(r, 0.8), el: "frost", life: 0.9, pierce: 0, hit: new Set(), hostile: false, t: 0 });
    }
  } },
  // A trail of brimstone burns where the Smoker passed.
  devil: { name: "Brimstone Step", tick: (r) => {
    if ((r.dashT * 100 | 0) % 4 !== 0) return;
    r.zones.push({ kind: "fire", x: r.px, y: r.py + 2, r: 14, dps: dmg(r, 0.9), el: "fire", t: 0, life: 2.2, tick: 0, hostile: false });
  } },
  // A leap: no ground contact, then a bass-drop landing that throws everything back.
  frog: { name: "Bass Leap", time: 0.32, speed: 2.4, tick: (r) => { r.lift = Math.sin(Math.max(0, 1 - r.dashT / 0.32) * Math.PI) * 0.22; }, end: (r) => {
    r.lift = 0;
    r.ring(r.px, r.py - 4, 90, 360, dmg(r, 1.2), null, "#8cf05a", { knock: 260, width: 8, stun: 0.3 });
    r.shake = Math.min(1, r.shake + 0.4);
  } },
  // Rocket skates: a blast behind on take-off and a longer, faster run.
  robot: { name: "Rocket Skates", time: 0.26, speed: 3.8, start: (r) => r.explode(r.px - r.dashX * 14, r.py - r.dashY * 14 - 4, 30, dmg(r, 1.1), "fire", false) },
  // A shoulder tackle that bowls enemies over; the hound joins in.
  dog: { name: "Tackle", tick: (r) => sweep(r, 16, 1, { knock: 280, kx: r.dashX, ky: r.dashY, stun: 0.4 }) },
  // Gone in smoke: a long stretch of invulnerability, and enemies near the exit are marked.
  human: { name: "Shadow Step", start: (r) => { r.iframes = Math.max(r.iframes, 0.45); r.zones.push({ kind: "smoke", x: r.px, y: r.py, r: 26, dps: 0, el: null, t: 0, life: 1.2, tick: 0, hostile: false }); },
    end: (r) => r.eachEnemyNear(r.px, r.py, 80, (e) => { e.mark = r.time; }) },
  // Bull rush: stuns what it hits and stokes the rage.
  bull: { name: "Bull Rush", speed: 3.9, tick: (r) => sweep(r, 18, 1.3, { knock: 340, kx: r.dashX, ky: r.dashY, stun: 0.8 }), end: (r) => { r.rage = Math.min(1, r.rage + 0.1); } },
  // Grave walk: two lost souls rise where the dash began and seek the nearest enemies.
  zombie: { name: "Grave Walk", start: (r) => {
    for (let i = 0; i < 2; i++) {
      const a = r.rng.range(0, Math.PI * 2);
      r.shots.push({ kind: "soul", x: r.px, y: r.py - 10, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, r: 5, damage: dmg(r, 1), el: "toxic", life: 2, pierce: 0, hit: new Set(), hostile: false, t: 0.2, returning: true });
    }
  } },
  // One beat of the wings blows everything nearby away before the Wyrm moves.
  dragon: { name: "Wing Gust", start: (r) => r.ring(r.px, r.py - 4, 80, 420, dmg(r, 0.7), "fire", "#ffb04a", { knock: 320, width: 7 }) },
  // Blink: instant, and the spot left behind collapses into a small gravity well.
  alien: { name: "Blink", time: 0.06, speed: 12, start: (r) => {
    r.zones.push({ kind: "well", x: r.px, y: r.py, r: 34, dps: dmg(r, 0.8), el: "volt", t: 0, life: 1.1, tick: 0, hostile: false });
  } },
};

export function dashFor(classId: string): Dash { return DASHES[classId] ?? {}; }
