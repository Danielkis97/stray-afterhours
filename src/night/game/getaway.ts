// The way home, for the eye and the ear. The van rolls up with its lights on, opens its door to whoever stands in the circle and
// drives off, with somebody in it or without. Under the city and in the Tower a lift does the same on its rope.
// This reads the run and decides nothing: when it comes, how long it waits and who gets out is written in game/run.
import type { Sound } from "../core/audio";
import { drawPal } from "../gfx/palart";
import type { Renderer } from "../gfx/renderer";
import { beam, cage, grate, LINTEL, STEPS, van } from "../gfx/rideart";
import { SP_FOOT, type SpeciesAtlas } from "../gfx/species";
import { isSolidTile, MAP_W, TILE } from "../world/map";
import type { Pals } from "./pals";
import { EXFIL_RADIUS, EXFIL_WINDOW, type Exfil, type Run } from "./run";

type Ctx = CanvasRenderingContext2D; type Num = (v: number) => number;
type List = (y: number, draw: () => void) => void; type Shine = (img: HTMLCanvasElement, x: number, y: number, a?: number) => void;
type Light = { x: number; y: number; r: number; color: string; a?: number; own?: boolean };
/** Which way the van takes: how far beside its place, and where a house cuts the road off. */
type Lane = { off: number; wall: number | null };
type Stop = { at: Exfil; x: number; y: number; lift: boolean; /** the lift of the Tower goes down: it comes out of the floor and sinks back into it */ down: boolean; /** the run's clock when it was first seen; -9: it stands there already */ born: number; from: Lane; to: Lane; door: number; stood: boolean };
type Gone = Stop & { left: number };

const COME = 1.6, REACH = 620, BEND = 90, PULL = 560, HOIST = 330, DROP = 300, SINK = 190, DEEP = 96, FRONT = 23, REAR = 25;
/** After the last second in the circle: a jump, the door, and off it goes. */
const LEAP = 0.36, SHUT = 0.6, GO = 0.78;
/** How long the picture of it lasts before the last page opens. */
export const HOME_SECONDS = 2.25;
const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/** The freest way along the road from (x, y), to the left or to the right. */
function lane(run: Run, x: number, y: number, dir: 1 | -1): Lane {
  const wallAt = (px: number, py: number) => isSolidTile(run.map.tiles[Math.floor(py / TILE) * MAP_W + Math.floor(px / TILE)]);
  let best: Lane = { off: 0, wall: null }, top = -1e9;
  for (const off of [0, 12, -12, 24, -24, 36, -36]) {
    let wall: number | null = null, bumps = 0, d = 24;
    for (; d <= REACH && wall === null; d += 8) {
      const px = x + dir * d, py = y + off * ease(d / BEND);
      if (wallAt(px, py) || wallAt(px, py - 8)) wall = (Math.floor(px / TILE) + (dir < 0 ? 1 : 0)) * TILE; else if (run.col.blocked(px, py) || run.col.blocked(px, py - 8)) bumps++;
    }
    const score = Math.min(d, 360) - bumps * 26 - Math.abs(off) * 0.6 - ((run.px - x) * dir > 0 && Math.abs(run.py - y - off) < 16 ? 60 : 0);
    if (score > top) { top = score; best = { off, wall }; }
  }
  return best;
}

export class Getaway {
  private stop: Stop | null = null; private gone: Gone | null = null;
  /** Seconds since somebody got out, -1 before. */
  home = -1;
  private leapt = false; private smoke = 0; private tap = 0;
  constructor(private run: Run, private r: Renderer) {}
  /** The picture's own time after the end of the night: the crowd still runs, the run's clock stands. */
  get after() { return Math.max(0, this.home); }
  /** Another floor: whatever stood on the last one is not here. */
  clear() { this.stop = this.gone = null; }

  private say(name: string, x: number) { const s = this.run.sound as Sound | null; if (!s) return; s.at = x; s.play(`c:${name}`); s.at = null; }
  private puff(x: number, y: number, vx: number, vy: number, size: number, color = "#8d8a9c", life = 0.55) { const p = this.run.particles; if (p.length < 820) p.push({ x, y, vx, vy, life, max: life, color, size, kind: "fx", text: "puff", el: color }); }

  /** What comes out of the back when the driver means it: a cloud, not a row of them. */
  private roar(x: number, y: number) { const v = Math.random; this.puff(x - REAR - 2 - v() * 6, y - 3 - v() * 4, -34 - v() * 34, -8 - v() * 16, v() < 0.4 ? 8 : 5, v() < 0.5 ? "#a8a4b4" : "#8d8a9c", 0.45 + v() * 0.3); }

  /** Once a picture. True as soon as the player is on board and is no longer drawn in the street. */
  step(dt: number): boolean {
    const { run, r } = this, ex = run.exfil, time = run.time;
    if (ex && this.stop?.at !== ex) {
      const lift = run.indoors, x = ex.x, y = ex.y - EXFIL_RADIUS * 0.55, fresh = lift || EXFIL_WINDOW - ex.left < COME * 0.8, none = { off: 0, wall: null };
      this.stop = { at: ex, x, y, lift, down: !!run.tower, born: fresh ? time : -9, from: lift ? none : lane(run, x, y, -1), to: lift ? none : lane(run, x, y, 1), door: 0, stood: !fresh };
      if (fresh) this.say(lift ? "liftcome" : "vancome", x);
    } else if (!ex && this.stop) {
      const s = this.stop; this.stop = null;
      if (r.onScreen(s.x, s.y, 140) && run.phase === "play") { this.gone = { ...s, left: time }; if (s.door > 0.1) this.say(s.lift ? "liftshut" : "vanshut", s.x); this.say(s.lift ? "liftgo" : "vango", s.x); }
    }
    if (this.gone && time - this.gone.left > 2.2) this.gone = null;
    if (this.gone && !this.gone.lift && time - this.gone.left < 0.7 && (this.smoke -= dt) <= 0) { const p = this.at(this.gone); this.smoke = 0.05 + Math.random() * 0.04; this.roar(p.x, p.y); }
    const s = this.stop; if (run.phase === "extracted") this.home = this.home < 0 ? 0 : this.home + dt;
    if (!s) return false;
    const home = this.home, here = this.arrived(s) >= 1;
    if (here && !s.stood) { s.stood = true; if (s.lift) for (let i = 0; i < 8; i++) { const k = i % 2 ? 1 : -1; this.puff(s.x + k * (12 + i * 3), s.y, k * (30 + i * 6), -6, 4, "#a8a0a0"); } else run.sound?.play("honk"); }
    // The door knows who stands in the circle.
    const wants = here && (home < 0 ? Math.hypot(run.px - s.x, (run.py - s.at.y) * 1.3) < EXFIL_RADIUS : home < SHUT), was = s.door;
    s.door = Math.max(0, Math.min(1, s.door + (wants ? 1 : -1) * dt * 5.5));
    if (wants && was === 0 && s.door > 0) this.say(s.lift ? "liftgate" : "vandoor", s.x);
    if (home >= SHUT && this.tap === 0) { this.tap = 1; this.say(s.lift ? "liftshut" : "vanshut", s.x); }
    if (home >= GO && this.tap === 1) { this.tap = 2; this.say(s.lift ? "liftgo" : "vango", s.x); }
    // Smoke: little while it waits, more when the driver means it.
    if (!s.lift && (this.smoke -= dt) <= 0 && run.phase !== "paused") {
      const p = this.at(s), hard = home >= GO && home < GO + 0.6; this.smoke = hard ? 0.05 + Math.random() * 0.04 : 0.42;
      if (r.onScreen(p.x, p.y, 40) && here) hard ? this.roar(p.x, p.y) : this.puff(p.x - REAR - 2, p.y - 4, -13, -9, 3, "#77748a", 0.7);
    }
    if (home >= 0.05) this.leapt = true;
    return this.leapt;
  }
  /** How much of the way in is behind it. Not read from the time it has left: a keepsake can add to that (game/crossings). */
  private arrived(s: Stop) { return s.born < 0 ? 1 : Math.min(1, (this.run.time - s.born) / COME); }
  /** Where it is right now: on its way in, standing, or on its way out. `z` is the height of the lift. */
  private at(s: Stop, out = s === this.stop ? this.home - GO : this.run.time - (s as Gone).left - 0.12) {
    const go = Math.max(0, out), a = this.arrived(s);
    if (s.down) return { x: s.x, y: s.y, z: go > 0 ? -0.5 * SINK * go * go : -DEEP * (1 - a) ** 2.2, dip: 0, v: go > 0 ? 1 : 1 - a };
    if (s.lift) return { x: s.x, y: s.y, z: go > 0 ? 0.5 * HOIST * go * go : DROP * (1 - a) ** 2.2, dip: 0, v: go > 0 ? 1 : 1 - a };
    if (go > 0) { const x = s.x + 0.5 * PULL * go * go; return { x, y: s.y + s.to.off * ease((x - s.x) / BEND), z: 0, dip: go < 0.16 ? 1 : 0, v: 1 }; }
    // The front of it comes out from behind the house, or from beyond the picture.
    const x0 = s.from.wall !== null ? s.from.wall - FRONT - 1 : Math.max(s.x - REACH, this.r.ox - 70), x = s.x - (s.x - x0) * (1 - a) ** 2.3;
    return { x, y: s.y + s.from.off * ease((s.x - x) / BEND), z: 0, dip: (a > 0.8 && a < 1) || (this.home > LEAP && this.home < LEAP + 0.14) ? 1 : 0, v: 1 - a };
  }

  /** On the ground: the light on the road, the shadow of a lift that hangs in the air. */
  ground(c: Ctx, X: Num, Y: Num) {
    for (const s of [this.gone, this.stop]) if (s) {
      const p = this.at(s);
      if (s.down) { // the hatch, and it shuts over the roof
        const w = Math.round(28 * Math.max(0, Math.min(1, (118 + p.z) / 26))); if (p.z > -1 || w < 1) continue;
        const x = X(p.x), y = Y(p.y); c.fillStyle = "#1a120c"; c.fillRect(x - w - 1, y - 11, w * 2 + 2, 14); c.fillStyle = "#050308"; c.fillRect(x - w, y - 10, w * 2, 12); c.fillStyle = "#6a4a20"; c.fillRect(x - w, y - 11, w * 2, 1); c.fillStyle = "#e0a848"; c.fillRect(x - w - 1, y + 2, w * 2 + 2, 1); continue;
      }
      if (s.lift) { if (p.z > 2) { const w = Math.max(6, Math.round(26 - p.z * 0.09)); c.fillStyle = "#07060f66"; for (let y = -5; y <= 5; y++) { const q = Math.round(w * Math.sqrt(1 - (y * y) / 30)); c.fillRect(X(p.x) - q, Y(p.y) + y - 1, q * 2, 1); } } continue; }
      const b = beam(); this.clip(c, X, s, () => c.drawImage(b, X(p.x) + FRONT, Y(p.y) - 7 - (b.height >> 1)));
    }
  }
  private clip(c: Ctx, X: Num, s: Stop, draw: () => void) {
    const out = s === this.stop ? this.home >= GO : true, w = out ? s.to.wall : this.arrived(s) < 1 ? s.from.wall : null; if (w === null) { draw(); return; }
    c.save(); c.beginPath(); if (out) c.rect(X(w) - 4000, -200, 4000, 4000); else c.rect(X(w), -200, 4000, 4000); c.clip(); draw(); c.restore();
  }

  objects(list: List, c: Ctx, X: Num, Y: Num, t: number, shine: Shine, hero: () => SpeciesAtlas) {
    for (const s of [this.gone, this.stop]) if (s) {
      const p = this.at(s), step = Math.round(s.door * STEPS), x = X(p.x), y = Y(p.y - p.z);
      if (s.lift) this.hoist(list, c, x, y, p, s, step, t, shine);
      else {
        const v = van(Math.floor(t * 4), s === this.gone ? 0 : step), dx = x - v.ax, dy = y - v.ay, turn = Math.floor(p.x / 3) & 3, moves = p.v > 0.02 && (s !== this.stop || this.home >= GO || this.arrived(s) < 1);
        list(p.y, () => this.clip(c, X, s, () => {
          // The body leans on its springs, the wheels stay on the road.
          if (p.dip) { c.drawImage(v.img, 0, 38, v.img.width, v.img.height - 38, dx, dy + 38, v.img.width, v.img.height - 38); c.drawImage(v.img, 0, 0, v.img.width, 38, dx, dy + 1, v.img.width, 38); } else c.drawImage(v.img, dx, dy);
          if (moves) { c.fillStyle = "#a4a2b4"; for (const w of [10, 36]) c.fillRect(dx + w + [0, 2, 2, 0][turn], dy + 37 + [0, 0, 2, 2][turn], 2, 2); }
        }));
        const clear = (s.from.wall === null || p.x - REAR > s.from.wall) && (s.to.wall === null || p.x + FRONT < s.to.wall); if (v.glow && clear) shine(v.glow, dx, dy + p.dip);
      }
    }
    if (this.home >= 0 && this.leapt && this.stop) this.boards(list, c, X, Y, t, hero);
  }
  private hoist(list: List, c: Ctx, x: number, y: number, p: { y: number; z: number }, s: Stop, step: number, t: number, shine: Shine) {
    const k = cage(p.z > 1 ? Math.floor(t * 8) : Math.floor(t * 2)), dx = x - k.ax, dy = y - k.ay;
    list(p.y - 0.5, () => this.floor(c, x, y + p.z, s, () => {
      // The rope runs up into the dark.
      const n = 15 + Math.round(Math.max(0, -p.z) / 10), thin = Math.max(0, Math.min(1, (170 + p.z) / 50)); for (let i = 0; i < n; i++) { c.globalAlpha = Math.max(0, 1 - i / n) * thin; for (let j = 0; j < 10; j++) { c.fillStyle = "#0c0e1a"; c.fillRect(x - 1, dy - i * 10 - j - 1, 3, 1); c.fillStyle = (j + i * 10 + Math.round(p.z)) % 4 < 2 ? "#8a92a8" : "#545c72"; c.fillRect(x, dy - i * 10 - j - 1, 1, 1); } } c.globalAlpha = 1;
      c.drawImage(k.img, dx, dy);
    }));
    list(p.y + 0.6, () => this.floor(c, x, y + p.z, s, () => { c.drawImage(k.img, 0, 0, k.img.width, LINTEL, dx, dy, k.img.width, LINTEL); c.drawImage(grate(step), dx, dy); }));
    if (k.glow && p.z > -40) shine(k.glow, dx, dy);
  }
  /** Nothing of a lift that sinks is seen below the floor. */
  private floor(c: Ctx, x: number, ground: number, s: Stop, draw: () => void) { if (!s.down) { draw(); return; } c.save(); c.beginPath(); c.rect(x - 90, -4000, 180, 4002 + ground); c.clip(); draw(); c.restore(); }
  /** Whoever is going home jumps in, and the friends after them. */
  private boards(list: List, c: Ctx, X: Num, Y: Num, t: number, hero: () => SpeciesAtlas) {
    const { run, stop, home } = this, s = stop!, p = this.at(s), to = { x: p.x + (s.lift ? 0 : -1.5), y: p.y - (s.lift ? 3 : 5) }, small = s.lift ? 1 : 0.34;
    const fly = (x0: number, y0: number, k: number) => ({ x: x0 + (to.x - x0) * ease(k), y: y0 + (to.y - y0) * ease(k) - Math.sin(Math.min(1, k) * Math.PI) * 24 - p.z, s: k < 0.45 ? 1 : 1 - (1 - small) * ease((k - 0.45) / 0.55) });
    const k = (home - 0.05) / LEAP;
    if (k < 1 || s.lift) list(p.y + 0.3, () => {
      const f = hero().frames, q = fly(run.px, run.py, Math.min(1, k)), img = k < 1 ? f.dash[Math.min(f.dash.length - 1, Math.floor(k * f.dash.length))] : f.victory[Math.min(f.victory.length - 1, Math.floor((home - LEAP) * 9))];
      c.save(); c.imageSmoothingEnabled = false;
      // In the lift a large hat ends where the roof begins.
      if (s.lift && k > 0.6) { const top = Y(p.y - p.z) - 46; c.beginPath(); c.rect(X(p.x) - 40, top, 80, Math.min(48, Y(p.y) + 2 - top)); c.clip(); }
      c.translate(X(q.x), Y(q.y)); c.scale((k < 1 ? to.x < run.px : run.face < 0) ? -q.s : q.s, q.s); c.drawImage(img, -(img.width >> 1), -SP_FOOT); c.restore();
    });
    run.pals.crew.forEach((a, i) => {
      const j = (home - 0.12 - i * 0.07) / 0.32, n = s.lift ? 0.8 : 0.4; if (j >= 1 && !s.lift) return;
      const q = fly(a.x, a.y, Math.max(0, Math.min(1, j))), side = s.lift ? ((i % 2 ? 1 : -1) * (9 + i * 2)) * Math.max(0, Math.min(1, j)) : 0, z = s.lift ? 1 - (1 - n) * Math.max(0, Math.min(1, j)) : Math.max(n, q.s);
      list(j <= 0 ? a.y : p.y + 0.4, () => this.floor(c, X(p.x), Y(p.y), j > 0.6 ? s : { ...s, down: false }, () => { c.save(); c.imageSmoothingEnabled = false; c.translate(X(q.x + side), Y(q.y)); c.scale(z, z); drawPal(c, 0, 0, a.id, j > 0 && j < 1 ? 2 : 0, to.x < a.x ? -1 : 1); c.restore(); }));
    });
  }
  /** The friends as the rest of the picture sees them: nobody, once they are on their way. */
  crew(p: Pals): Pals { return this.leapt && this.stop ? Object.create(p, { crew: { value: [] } }) as Pals : p; }

  lights(out: Light[]) {
    for (const s of [this.gone, this.stop]) if (s) {
      const p = this.at(s); if (!this.r.onScreen(p.x, p.y, 160)) continue;
      if (s.lift) { if (p.z > -40) out.push({ x: p.x + 17, y: p.y - p.z - 49, r: 34, color: "#5af0a0", a: 0.7 }); continue; }
      const w = s === this.stop && this.home < GO ? s.from.wall : null, cut = s === this.stop && this.home < GO ? null : s.to.wall, on = (x: number) => (w === null || x > w) && (cut === null || x < cut);
      for (const [d, r, a] of [[42, 40, 0.95], [82, 50, 0.7], [126, 56, 0.4]] as const) if (on(p.x + d)) out.push({ x: p.x + d, y: p.y - 6, r, color: "#ffe2a4", a });
      if (p.v > 0 && p.v < 0.45 && on(p.x - REAR)) out.push({ x: p.x - REAR - 4, y: p.y - 9, r: 30, color: "#ff3a3a", a: 0.9 });
      if (s.door > 0) out.push({ x: p.x - 1, y: p.y, r: 44, color: "#ffb860", a: s.door });
    }
  }
}

/** The crowd runs after it and gives up, and whatever was still in the air burns out. The night is over and on the books by
 *  then; nothing here counts any more. */
export function chase(run: Run, dt: number) {
  run.telegraphs.length = 0;
  for (const b of run.beams) b.life -= dt; run.beams = run.beams.filter((b) => b.life > 0);
  for (const g of run.rings) g.r += g.speed * dt; run.rings = run.rings.filter((g) => g.r < g.max);
  for (const s of run.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.t += dt; s.life -= dt; } run.shots = run.shots.filter((s) => s.life > 0);
  const x = run.exfil; if (!x) return;
  for (const e of run.enemies) {
    if (e.dead || e.def.boss || e.def.structure || e.freeze > 0 || e.stun > 0 || e.spawn > 0) continue;
    const dx = x.x + 24 - e.x, dy = x.y - 8 - e.y, d = Math.hypot(dx, dy); if (d < 34 + (e.id % 6) * 8) continue;
    const v = Math.min(90, e.def.speed) * dt; run.col.move(e, (dx / d) * v, (dy / d) * v, Math.min(7, e.r)); if (Math.abs(dx) > 4) e.face = dx > 0 ? 1 : -1;
  }
}
