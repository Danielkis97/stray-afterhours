// The one light that comes from far away, and what the bell does with it. The city lies like a sundial under the moon: with
// every stroke all its shadows move on by one hour, a front of warm light runs through the streets, the mist gives way and
// the lamps bow. In a night of rain a lightning now and then draws every house once, hard and long, from another side.
// Drawing only: nothing here is asked by the simulation.
import { hash2 } from "../core/rng";
import type { Air, Moon } from "./gpu";
import type { Sky } from "./weather";

/** Hours on the dial: from the first stroke to the thirteenth the shadows wander from the lower left to the lower right. */
const HOURS = 13, FROM = 2.55, TO = 0.6, SWING = 3.2, STROKE = 1.9, SPEED = 640, HUSH = 3.2;
const COLD: [number, number, number] = [0.72, 0.9, 1.22], BOLT: [number, number, number] = [0.86, 0.98, 1.3];
/** What each sky lets through: the moon, how much the light from everywhere sinks for it, and how wet and hazy it is. */
const SKY: Record<Sky, { moon: number; low: number; film: number; puddle: number; edge: number; fog: number }> = {
  clear: { moon: 0.62, low: 0.86, film: 0, puddle: 0.6, edge: 0.72, fog: 0.12 },
  mist: { moon: 0.4, low: 0.92, film: 0.22, puddle: 0.8, edge: 0.7, fog: 0.85 },
  rain: { moon: 0.3, low: 0.94, film: 0.8, puddle: 1, edge: 0.66, fog: 0.3 },
};
/** What the night does while a keeper stands in it, one thing each. fog and film are at least this much, flood lets the puddles grow, mist colours what
 *  lies in the air, moon and low turn the light down or up, eats: the lamps round them lose their light, ticks: every shadow moves like the hand of a clock. */
type Stage = { fog?: number; mist?: [number, number, number]; film?: number; flood?: number; moon?: number; low?: number; eats?: number; ticks?: boolean; /** what the light from everywhere is multiplied with, about as bright as before */ tint?: [number, number, number] };
const STAGE: Record<string, Stage> = {
  ratking: { tint: [1.02, 1.1, 0.68], fog: 0.62, mist: [0.42, 0.62, 0.24] }, // what comes up out of the drains with him
  dogcatcher: { tint: [0.94, 1, 1.16], moon: 1.35, low: 0.86 }, // hard light and long shadows, nowhere to hide
  fatcat: { tint: [1.24, 1, 0.64], fog: 0.4, mist: [0.78, 0.56, 0.24] }, // cigar smoke and gold
  gatorking: { tint: [0.74, 1.12, 1.06], film: 0.45, flood: 0.26, fog: 0.3, mist: [0.3, 0.56, 0.52] }, // the street is under water
  pigeonqueen: { tint: [1.14, 0.94, 1.14], moon: 1.5, fog: 0.16, mist: [0.72, 0.56, 0.68] }, // up there it is bright
  silverback: { tint: [0.98, 1, 1.02], fog: 0.52, mist: [0.5, 0.52, 0.56], low: 0.9 }, // smoke of the riot squad
  madamenine: { tint: [0.7, 0.94, 1.42], fog: 0.66, mist: [0.34, 0.5, 0.86], moon: 0.7 }, // grave mist
  scrapjaw: { tint: [1.32, 0.92, 0.62], fog: 0.44, mist: [0.7, 0.38, 0.2], low: 0.9 }, // rust and sparks
  mothmother: { tint: [0.8, 0.96, 1.26], eats: 0.75, moon: 1.4 }, // she drinks the lamps
  landlord: { tint: [1.42, 0.74, 0.74], moon: 0.35, low: 0.78 }, // his house, his electricity
  broodmother: { tint: [1.1, 0.8, 1.28], fog: 0.6, mist: [0.44, 0.26, 0.58] },
  winder: { tint: [1.26, 1.02, 0.64], ticks: true, moon: 1.3, low: 0.9 },
};
const NONE: Stage = {};
/** Mist that belongs to a place: more of it in the park and at the water. */
const PLACE = [0, 0, 0.22, 0.26, 0.08];
/** How much of the last rain still stands in the streets on a dry night: Neon Row never dries, the market has just been hosed down, the park drinks everything. */
const DAMP = [0.24, 0.52, 0, 0.36, 0.14], CELLAR = [0.24, 0.05, 0.17, 0.32, 0.12], VAPOUR = [0.32, 0.22, 0.44, 0.4, 0.24]; // the last two: the five floors below
export type Place = { sky: Sky; /** which hour the bell has struck */ hour: number; /** the light from everywhere, 0 to 1 each */ amb: [number, number, number]; district?: number; x: number; y: number; calm: boolean; /** under the ground or under a roof: no moon */ shut?: boolean; /** in the sewers, which floor (1 to 5): the stone never dries, whatever the sky does */ deep?: number; wet?: number; /** how hard it rains just now, where rain comes and goes (0 to 1) */ pours?: number; /** how much mist the land itself holds (gfx/tone, BANKS) instead of what sky and district say */ mist?: number; lift?: number; /** where the bell hangs, if one can see it */ bell?: { x: number; y: number } };

/** "#rrggbb" as three numbers from 0 to 1. */
export const rgb01 = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];
const at = (hour: number) => FROM + (TO - FROM) * ((((hour % HOURS) + HOURS) % HOURS) / (HOURS - 1));

export class Moonlight {
  private hour = -1; private a = at(0); private a0 = at(0); private a1 = at(0); private swing = SWING; private t = 0;
  private stroke = 9; private ox = 0; private oy = 0; private fog = -1; private damp = -1;
  private wait = 6 + Math.random() * 10; private bolt = 9; private ba = 0;
  /** For looking at it: a lightning now, from this side. */
  flash(side: number) { this.wait = 20; this.bolt = 0; this.ba = side; }
  readonly moon: Moon = { x: 0, y: -1, len: 0.7, color: [0, 0, 0], low: 1 };
  readonly air: Air = { t: 0, rain: 0, film: 0, puddle: 0, edge: 1, fog: 0, mist: [0, 0, 0], toll: null };
  private readonly ring = { x: 0, y: 0, r: 0, k: 0 };
  /** 0 to 1: how much a stroke of the bell is shaking the lamps right now. */
  get shake() { return this.stroke < STROKE ? (1 - this.stroke / STROKE) ** 1.5 : 0; }
  /** The front of light passes over a place at this moment: 0 to 1, for whatever wants to answer. */
  front(x: number, y: number) { const q = this.air.toll; return q ? q.k * Math.max(0, 1 - Math.abs(Math.hypot(x - q.x, (y - q.y) * 1.25) - q.r) / 70) : 0; }

  /** Every hanging lamp answers the bell: it bows while the front is on its way, flares as it passes and swings to rest. A big blast nearby
   *  (`knock`, in pixels aside) sets it swinging as well and shakes its light, and every shadow it throws swings with it. */
  lamps(list: { x: number; y: number; h?: number; a?: number }[], knock?: (x: number, y: number) => number) {
    for (let i = 0; i < list.length; i++) { const l = list[i]; if (this.hush >= HUSH && (l.h ?? 0) < 12) continue; const k = this.burns(l.x, l.y, (l.h ?? 0) >= 12); if (k < 1) list[i] = { ...l, a: (l.a ?? 1) * k }; }
    const d = this.drain; if (d.k > 0.02 || d.out > 0.02) for (let i = 0; i < list.length; i++) {
      const l = list[i]; if ((l.h ?? 0) < 12) continue; const dx = d.x - l.x, near = Math.max(0, 1 - Math.hypot(dx, d.y - l.y - l.h!) / 300); if (!near) continue;
      list[i] = { ...l, x: l.x + Math.sign(dx) * d.k * near * 3, a: (l.a ?? 1) * (1 - 0.45 * d.k * near + (this.calm ? 0.15 : 0.6) * d.out * near) };
    }
    if (knock) for (let i = 0; i < list.length; i++) { const l = list[i]; if ((l.h ?? 0) < 12) continue; const w = knock(l.x, l.y + l.h!); if (w > -0.3 && w < 0.3) continue; list[i] = { ...l, x: l.x + (this.calm ? w * 0.4 : w), a: (l.a ?? 1) * (this.calm ? 1 : 1 - 0.05 * Math.abs(w)) }; }
    const s = this.shake; if (s <= 0) return;
    for (let i = 0; i < list.length; i++) { const l = list[i]; if ((l.h ?? 0) < 12) continue; const f = this.front(l.x, l.y + l.h!), w = Math.sin(this.t * 7 + l.x * 0.05) * s; list[i] = { ...l, x: l.x + w * 4, a: (l.a ?? 1) * (1 - 0.35 * s + 0.75 * f) }; }
  }
  /** A keeper gathers strength for a blow (k, 0 to 1): the lamps round them lean over and give up their light; when it leaves (out) they flare. */
  pull(x: number, y: number, k: number, out: number) { const d = this.drain; d.x = x; d.y = y; d.k = Math.max(k, (this.stage.eats ?? 0) * this.reign * (this.calm ? 0.8 : 0.8 + 0.2 * Math.sin(this.t * 2.3))); d.out = out; }
  private readonly drain = { x: 0, y: 0, k: 0, out: 0 };
  /** How strongly the lamp at this place burns, 0 to 1, its glass as well as its light. A keeper comes: one after the other goes out, then they stutter
   *  back. And one street lamp in eleven is on its last days: it holds for some seconds, buzzes, drops out and catches itself again. */
  burns(x: number, y: number, hangs = true) {
    const at = ((x * 0.37 + y * 0.61) % 1 + 1) % 1, h = this.hush; let k = 1;
    if (h < HUSH) {
      const on = Math.min(1, Math.max(0, h - at * 0.35) / 0.12), off = Math.min(1, Math.max(0, h - 1.5 - at * 0.9) / 0.35), stutter = off > 0 && off < 1 && !this.calm ? (Math.sin(h * 61 + at * 40) > 0.1 ? 1 : 0.25) : 1;
      k = Math.max(0.1, (1 - on * (1 - off)) * stutter);
    }
    if (hangs && !this.calm && hash2(Math.round(x), Math.round(y), 41) < 1 / 11) {
      const s = this.t * 0.9 + at * 50, n = Math.floor(s / 6), u = s - n * 6, d = 0.5 + hash2(n, Math.round(x), 43) * 1.4;
      if (u < d) k *= hash2(Math.floor(s * 15), Math.round(y), 47) < 0.45 ? 0.22 : u > d * 0.6 && u < d * 0.8 ? 0.1 : 0.85;
    }
    return k;
  }
  /** A keeper steps into the street: the lamps go down before them. Once for each. */
  keeper(id: number | null, kind = "") { if (id !== null && id !== this.who) { this.hush = 0; this.stage = STAGE[kind] ?? NONE; } this.who = id; }
  private stage: Stage = NONE; private reign = 0;
  /** The light from everywhere ("#rrggbb") as the keeper colours it. */
  cast(c: string) { const q = this.stage.tint, on = this.reign; if (!q || on < 0.01) return c; const v = rgb01(c); return "#" + v.map((x, i) => Math.min(255, Math.round(x * (1 + (q[i] - 1) * on) * 255)).toString(16).padStart(2, "0")).join(""); }
  private who: number | null = null; private hush = HUSH; private calm = false;
  /** The bell strikes: from some way off its light comes over the roofs. */
  toll(x: number, y: number, hour: number, bell?: { x: number; y: number }) {
    const a = (hour * 2.4) % (Math.PI * 2); if (bell) this.ring0(bell.x, bell.y); else this.ring0(x + Math.cos(a) * 620, y + Math.sin(a) * 420, 320);
    this.a0 = this.a; this.a1 = at(hour); this.swing = 0;
  }
  /** Only the front of light, from the place of the bell itself. */
  ring0(x: number, y: number, r = 0) { this.ox = x; this.oy = y; this.from = r; this.stroke = 0; }
  private from = 180;
  step(dt: number, p: Place): { moon: Moon | null; air: Air } {
    const S = SKY[p.sky], air = this.air, m = this.moon; this.t += dt; air.t = this.t; this.hush += dt; this.calm = p.calm;
    if (this.hour < 0) { this.hour = p.hour; this.a = this.a0 = this.a1 = at(p.hour); } else if (p.hour !== this.hour) { this.hour = p.hour; this.toll(p.x, p.y, p.hour, p.bell); }
    if (this.swing < SWING) { this.swing = Math.min(SWING, this.swing + dt); const k = this.swing; this.a = this.a0 + (this.a1 - this.a0) * Math.min(1, k / 0.5) + (p.calm ? 0.12 : 0.62) * Math.sin(k * 5.2) * Math.exp(-k * 1.35) * Math.min(1, k * 4) * (1 - (k / SWING) ** 4); } // every shadow of the city swings out like the bell
    this.stroke += dt;
    if (this.stroke < STROKE) { const q = this.ring, k = this.stroke / STROKE; q.x = this.ox; q.y = this.oy; q.r = this.from + this.stroke * SPEED; q.k = Math.min(1, k * 9) * (1 - k * k) * (p.calm ? 0.35 : 1); air.toll = q; } else air.toll = null;
    const wet = p.wet ?? 1, haze = p.mist ?? Math.min(1, S.fog + (PLACE[p.district ?? 0] ?? 0)); this.fog = this.fog < 0 ? haze : this.fog + (haze - this.fog) * (1 - Math.exp(-dt * 0.8));
    const lies = p.deep ? CELLAR[p.deep - 1] : p.shut || p.wet !== undefined ? 0 : DAMP[p.district ?? 0] ?? 0; this.damp = this.damp < 0 ? lies : this.damp + (lies - this.damp) * (1 - Math.exp(-dt * 0.8));
    air.rain = p.sky === "rain" && !p.shut && !p.deep && (p.pours ?? 1) > 0.25 ? 1 : 0; air.film = Math.max(S.film * wet, this.damp); air.puddle = p.shut ? 0.6 + this.damp * 0.8 : Math.max(S.puddle * Math.max(0.5, wet), Math.min(1, this.damp * 1.9)); air.edge = S.edge - (p.deep ? 0.08 : 0) - this.damp * 0.16 * (1 - S.film); air.fog = p.deep ? VAPOUR[p.deep - 1] : p.shut ? 0.3 : this.fog;
    const g = (p.amb[0] + p.amb[1] + p.amb[2]) / 3; for (let i = 0; i < 3; i++) air.mist[i] = Math.min(1, (p.amb[i] * 0.55 + g * 0.45) * 1.35);
    // A keeper brings their own air; it comes with them and goes with them.
    const st = this.stage, on = this.reign += ((this.who === null ? 0 : 1) - this.reign) * (1 - Math.exp(-dt * 1.3));
    if (on > 0.004) {
      air.fog = Math.max(air.fog, (st.fog ?? 0) * on); air.film = Math.max(air.film, (st.film ?? 0) * on); if (st.flood) { air.edge -= st.flood * on; air.puddle = Math.max(air.puddle, 0.9 * on); }
      if (st.mist) for (let i = 0; i < 3; i++) air.mist[i] += (st.mist[i] * (0.5 + g * 1.7) - air.mist[i]) * on * 0.75;
    }
    if (p.shut) return { moon: null, air };
    // The moon keeps to what the night of this district is like: as bright as its shadows are deep.
    const lift = p.lift ?? 1; m.x = -Math.cos(this.a); m.y = -Math.sin(this.a); m.len = 0.62 + 0.4 * Math.abs(Math.cos(this.a)); m.low = S.low * (1 + ((st.low ?? 1) - 1) * on); for (let i = 0; i < 3; i++) m.color[i] = S.moon * COLD[i] * (0.55 + g) * lift * (1 + ((st.moon ?? 1) - 1) * on) * (1 + ((st.tint?.[i] ?? 1) - 1) * on * 0.7);
    if (st.ticks && on > 0.05) { const u = this.t % 1, side = Math.floor(this.t) % 2 ? 1 : -1, k = this.calm ? side * 0.05 * Math.min(1, u * 2) - side * 0.05 * (1 - Math.min(1, u * 2)) : side * (0.13 - 0.26 * Math.exp(-u * 9) * Math.cos(u * 24)), b = this.a + k * on; m.x = -Math.cos(b); m.y = -Math.sin(b); }
    if (p.sky === "rain") this.storm(dt, p.calm);
    return { moon: m, air };
  }
  // Where the front runs along the street it shakes sparks loose; they rise and go out.
  private motes: { x: number; y: number; v: number; t: number; end: number }[] = [];
  /** Over the finished light: the sparks behind the front. */
  sparks(c: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number, dt: number, few: boolean) {
    const q = this.air.toll, m = this.motes;
    if (q && q.k > 0.1) for (let i = 0; i < (few ? 4 : 14) && m.length < 260; i++) {
      const a = Math.atan2(oy + Math.random() * h - q.y, ox + Math.random() * w - q.x), x = q.x + Math.cos(a) * (q.r - 8), y = q.y + Math.sin(a) * (q.r - 8) / 1.25; if (x < ox || y < oy || x > ox + w || y > oy + h) continue;
      m.push({ x, y, v: 14 + Math.random() * 26, t: 0, end: 0.5 + Math.random() * 0.8 });
    }
    if (!m.length) return;
    for (const p of m) { p.t += dt; p.y -= p.v * dt; const k = p.t / p.end; if (k >= 1) continue; const x = Math.round(p.x + Math.sin(p.t * 6 + p.v) * 2 - ox), y = Math.round(p.y - oy); c.fillStyle = k < 0.25 ? "#fff3c4" : k < 0.6 ? "#ffcf6a" : "#c8763a"; c.fillRect(x, y, 1, k < 0.6 ? 2 : 1); }
    this.motes = m.filter((p) => p.t < p.end);
  }
  private storm(dt: number, calm: boolean) {
    const m = this.moon; this.bolt += dt; if ((this.wait -= dt) <= 0) { this.wait = 13 + Math.random() * 22; this.bolt = 0; this.ba = Math.random() * Math.PI * 2; if (Math.abs(Math.sin(this.ba)) < 0.3) this.ba += 0.6; }
    const t = this.bolt; if (t > 1.1) return;
    // Two beats, the second one dies away; whoever asked for calm light gets one slow swell instead.
    const k = calm ? Math.sin(Math.min(1, t / 1.1) * Math.PI) * 0.22 : t < 0.07 ? 1 : t < 0.15 ? 0.16 : t < 0.2 ? 0.85 : 0.7 * Math.max(0, 1 - (t - 0.2) / 0.42) ** 2;
    if (k < 0.06) return;
    m.x = Math.cos(this.ba); m.y = Math.sin(this.ba); m.len = 1.5; for (let i = 0; i < 3; i++) m.color[i] = Math.max(m.color[i], BOLT[i] * k * 0.95);
  }
}
