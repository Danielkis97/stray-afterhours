// How the open world sounds: quiet beds that follow the region one stands in (wind, insects, surf, running water) and
// the voices of the animals in game/life. All of it is synthesised, there is no music in it, and it hangs on the same
// volume as every other sound. Nothing is heard while the sound is off, the tab is hidden or a run is on: every bed is
// told to fade away again a moment after each tick, so it dies by itself as soon as nobody ticks any more.
import { Sound } from "./audio";

export type Cry = "chirp" | "coo" | "flap" | "flock" | "caw" | "hoot" | "quack" | "peep" | "croak" | "thump" | "gull" | "meow" | "hiss" | "yip" | "plop" | "splash" | "moan" | "shimmer" | "sigh" | "star" | "rustle" | "snow" | "squeak" | "train";
type Line = NonNullable<Sound["line"]>;
type Bed = { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode };
/** What the beds listen to, all 0 to 1. */
export type Hearing = { wind: number; leaves: number; crickets: number; sea: number; surf: number; brook: number; cold: number; wet: number };

const LOOP = 4;
/** One loop of a bed, painted sample by sample; the ends meet. */
function loop(c: AudioContext, f: (d: Float32Array, rate: number) => void) {
  const n = Math.floor(c.sampleRate * LOOP), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); f(d, c.sampleRate);
  const m = Math.floor(n * 0.06); for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[n - m + i] * (1 - k); } // the end runs into the beginning
  for (let i = 0; i < m; i++) d[n - 1 - i] *= Math.min(1, i / 64);
  return b;
}
const noise = (d: Float32Array) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = a * 0.985 + w * 0.12; b = b * 0.8 + w * 0.2; d[i] = (a + b * 0.4) * 0.7; } };
const BEDS: Record<string, { type: BiquadFilterType; f: number; q: number; vol: number; make: (d: Float32Array, rate: number) => void }> = {
  wind: { type: "lowpass", f: 420, q: 0.7, vol: 0.075, make: noise },
  leaves: { type: "bandpass", f: 2600, q: 0.5, vol: 0.03, make: noise },
  cold: { type: "bandpass", f: 760, q: 5, vol: 0.035, make: noise }, // the wind whistles in the broken pipe
  sea: { type: "lowpass", f: 700, q: 0.4, vol: 0.1, make: noise },
  crickets: { type: "highpass", f: 2500, q: 0.4, vol: 0.02, make: (d, rate) => {
    for (const [at, hz, amp, rep] of [[0, 4300, 0.5, 0.62], [0.21, 4720, 0.32, 0.8], [0.4, 3900, 0.24, 1.0]]) for (let t = at; t < LOOP - 0.3; t += rep) for (let k = 0; k < 3; k++) {
      const s = Math.floor((t + k * 0.042) * rate), n = Math.floor(0.03 * rate); for (let i = 0; i < n && s + i < d.length; i++) d[s + i] += Math.sin((i / rate) * hz * 6.283) * Math.sin((i / n) * Math.PI) ** 2 * amp;
    }
  } },
  brook: { type: "bandpass", f: 1100, q: 0.4, vol: 0.05, make: (d, rate) => { // hundreds of small bubbles
    for (let k = 0; k < 260; k++) { const s = Math.floor(Math.random() * (d.length - rate * 0.06)), hz = 420 + Math.random() * 1500, n = Math.floor((0.015 + Math.random() * 0.035) * rate), a = 0.1 + Math.random() * 0.25; let p = 0; for (let i = 0; i < n; i++) { p += ((hz * (1 + (i / n) * 0.5)) / rate) * 6.283; d[s + i] += Math.sin(p) * Math.sin((i / n) * Math.PI) * a; } }
    let a = 0; for (let i = 0; i < d.length; i++) { a = a * 0.7 + (Math.random() * 2 - 1) * 0.3; d[i] += a * 0.12; }
  } },
};

export class Soundscape {
  private beds = new Map<string, Bed>(); private ctx: AudioContext | null = null; private last = new Map<Cry, number>(); private t = 0;
  /** Called every step; it does its work four times a second. */
  tick(dt: number, h: Hearing) {
    if (Sound.now) Sound.now.wet = h.wet;
    if ((this.t -= dt) > 0) return; this.t = 0.25;
    const l = this.line(); if (!l) return;
    let made = false;
    for (const name in BEDS) {
      const raw = name === "sea" ? h.sea * (0.35 + h.surf * 0.65) : h[name as keyof Hearing], v = Math.min(1, raw) * BEDS[name].vol, bed = this.beds.get(name);
      if (!bed) { if (v < 0.002 || made) continue; made = true; } // one new bed per tick
      const b = bed ?? this.bed(l, name), t = l.ctx.currentTime, g = b.gain.gain;
      g.cancelScheduledValues(t); g.setTargetAtTime(v, t, name === "sea" ? 0.35 : 0.8); g.setTargetAtTime(0, t + 1.2, 0.25);
      if (name === "wind") b.filter.frequency.setTargetAtTime(300 + h.wind * 420, t, 0.6);
    }
  }
  private line(): Line | null {
    const l = document.hidden ? null : Sound.now?.line ?? null; if (l && this.ctx !== l.ctx) { this.ctx = l.ctx; this.beds.clear(); } return l;
  }
  private bed(l: Line, name: string): Bed {
    const q = BEDS[name], src = l.ctx.createBufferSource(), filter = l.ctx.createBiquadFilter(), gain = l.ctx.createGain();
    src.buffer = loop(l.ctx, q.make); src.loop = true; filter.type = q.type; filter.frequency.value = q.f; filter.Q.value = q.q; gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(l.out); src.start(); const b = { src, gain, filter }; this.beds.set(name, b); return b;
  }

  /** A single voice at a place `dx`, `dy` pixels from the listener. */
  cry(name: Cry, dx = 0, dy = 0, vol = 1) {
    const l = this.line(); if (!l) return; const t = l.ctx.currentTime, d = Math.hypot(dx, dy), v = vol / (1 + (d / 150) ** 2);
    if (v < 0.04 || t - (this.last.get(name) ?? -9) < (GAP[name] ?? 0.07)) return; this.last.set(name, t);
    const out = l.ctx.createGain(), pan = l.ctx.createStereoPanner(); pan.pan.value = Math.max(-0.8, Math.min(0.8, dx / 260)); out.gain.value = v; out.connect(pan); pan.connect(l.out);
    const end = VOICE[name](new Pen(l, out, t)); setTimeout(() => pan.disconnect(), (end + 0.4) * 1000);
  }
}
const GAP: Partial<Record<Cry, number>> = { flap: 0.05, rustle: 0.12, croak: 0.05, snow: 0.05, plop: 0.05, moan: 5, shimmer: 5, train: 20 };

/** Two simple tools: a gliding tone and a breath of noise. */
class Pen {
  constructor(private l: Line, private out: GainNode, private t0: number) {}
  tone(at: number, dur: number, hz: number[], vol: number, type: OscillatorType = "sine", wob = 0, rate = 6) {
    const c = this.l.ctx, t = this.t0 + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz[0], t);
    for (let i = 1; i < hz.length; i++) o.frequency.linearRampToValueAtTime(hz[i], t + (dur * i) / (hz.length - 1));
    if (wob) { const w = c.createOscillator(), k = c.createGain(); w.frequency.value = rate; k.gain.value = wob; w.connect(k); k.connect(o.frequency); w.start(t); w.stop(t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03 + dur * 0.12, dur * 0.4)); g.gain.setValueAtTime(vol, t + dur * 0.55); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  }
  air(at: number, dur: number, f0: number, f1: number, vol: number, q = 1) {
    const c = this.l.ctx, t = this.t0 + at, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.l.noise; n.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); g.connect(this.out); n.start(t, Math.random() * 0.8); n.stop(t + dur + 0.02);
  }
}
const R = (a: number, b: number) => a + Math.random() * (b - a);
/** Every voice; each returns how long it lasts. */
const VOICE: Record<Cry, (p: Pen) => number> = {
  chirp: (p) => { const f = R(3100, 4200), n = 1 + Math.floor(R(0, 3)); for (let i = 0; i < n; i++) p.tone(i * 0.11, 0.07, [f * 0.8, f * 1.15, f * 0.9], 0.035); return 0.4; },
  coo: (p) => { const f = R(290, 340); p.tone(0, 0.18, [f, f * 1.12], 0.05); p.tone(0.22, 0.42, [f * 1.2, f * 1.1, f * 0.9], 0.06, "sine", 9, 22); return 0.7; },
  flap: (p) => { for (let i = 0; i < 4; i++) p.air(i * 0.07, 0.06, 900 - i * 90, 500, 0.07 - i * 0.012, 0.8); return 0.4; },
  flock: (p) => { for (let i = 0; i < 26; i++) p.air(i * 0.055 + R(0, 0.04), 0.1, R(700, 1300), R(400, 700), 0.085 * Math.sin(((i + 2) / 29) * Math.PI), 0.7); p.air(0, 1.8, 500, 1500, 0.06, 0.4); return 2; },
  caw: (p) => { const f = R(520, 620), n = Math.random() < 0.5 ? 1 : 2; for (let i = 0; i < n; i++) { p.tone(i * 0.3, 0.22, [f, f * 1.08, f * 0.78], 0.035, "sawtooth", 40, 55); p.air(i * 0.3, 0.2, 1500, 1100, 0.05, 2); } return 0.7; },
  hoot: (p) => { const f = R(330, 350); p.tone(0, 0.34, [f, f * 1.03, f * 0.98], 0.07); p.tone(0.62, 0.12, [f, f], 0.045); p.tone(0.82, 0.8, [f * 0.98, f * 1.04, f * 0.94], 0.075, "sine", 6, 5); return 1.8; },
  quack: (p) => { const n = 1 + Math.floor(R(0, 3)); for (let i = 0; i < n; i++) p.tone(i * 0.19, 0.12, [430, 380, 300], 0.045 - i * 0.008, "sawtooth", 30, 48); return 0.7; },
  peep: (p) => { const f = R(2500, 3000); p.tone(0, 0.09, [f, f * 1.2], 0.03); p.tone(0.14, 0.08, [f, f * 1.15], 0.024); return 0.3; },
  croak: (p) => { const f = R(150, 260), n = f > 215 ? 2 : 1; for (let i = 0; i < n; i++) p.tone(i * 0.2, n > 1 ? 0.13 : 0.3, [f * 0.9, f * 1.15, f], 0.07, "square", f * 0.3, 34); return 0.6; },
  thump: (p) => { p.tone(0, 0.11, [120, 52], 0.32); p.tone(0.17, 0.12, [115, 48], 0.26); return 0.4; },
  gull: (p) => { const f = R(980, 1160), n = 2 + Math.floor(R(0, 3)); for (let i = 0; i < n; i++) p.tone(i * 0.24, 0.2, [f, f * 1.35, f * 0.9], 0.03, "triangle", 26, 30); return 1.2; },
  meow: (p) => { const f = R(520, 640); p.tone(0, 0.42, [f, f * 1.45, f * 1.3, f * 0.85], 0.035, "triangle", 8, 7); return 0.5; },
  hiss: (p) => { p.air(0, 0.5, 5200, 3600, 0.06, 0.8); return 0.6; },
  yip: (p) => { p.tone(0, 0.09, [780, 1150, 700], 0.05, "triangle"); p.tone(0.16, 0.12, [820, 1220, 640], 0.05, "triangle"); return 0.4; },
  plop: (p) => { p.tone(0, 0.09, [R(300, 420), R(800, 1100)], 0.07); return 0.2; },
  splash: (p) => { p.air(0, 0.3, 1800, 700, 0.09, 0.6); p.tone(0.05, 0.1, [360, 900], 0.05); return 0.4; },
  moan: (p) => { p.tone(0, 3.4, [92, 118, 104, 71], 0.2, "sine", 3, 3.4); p.tone(0.3, 3, [184, 238, 206, 142], 0.06, "sine", 5, 3.4); p.tone(4.2, 2.6, [128, 96, 78], 0.14, "sine", 2, 3); return 7; },
  shimmer: (p) => { [523, 659, 784, 988, 1175].forEach((f, i) => { p.tone(i * 0.55, 3.2, [f, f * 1.003], 0.016, "sine", 3, 4); p.tone(i * 0.55 + 0.1, 2.4, [f * 2, f * 2.004], 0.006, "sine", 5, 5); }); return 6; },
  sigh: (p) => { p.tone(0, 1.1, [420, 520, 380], 0.02, "sine", 7, 5); p.air(0, 1.1, 900, 500, 0.02, 3); return 1.3; },
  star: (p) => { p.tone(0, 0.9, [2400, 1300], 0.016); for (let i = 0; i < 6; i++) p.tone(0.9 + i * 0.07, 0.5, [1568 + i * 262, 1568 + i * 262], 0.012); return 2; },
  rustle: (p) => { p.air(0, 0.16, R(2600, 3600), 2000, 0.03, 0.7); return 0.2; },
  snow: (p) => { p.air(0, 0.07, 1500, 900, 0.05, 1.2); p.air(0.05, 0.05, 2300, 1500, 0.03, 1.2); return 0.2; },
  squeak: (p) => { const f = R(1900, 2300); for (let i = 0; i < 3; i++) p.tone(i * 0.08, 0.05, [f, f * 1.2], 0.02); return 0.3; },
  train: (p) => { for (const f of [311, 370, 466]) p.tone(0, 2.6, [f, f, f * 0.985], 0.008, "triangle"); for (let i = 0; i < 14; i++) { p.air(2.4 + i * 0.36, 0.09, 260, 180, 0.03 * (1 - i / 16), 1.4); p.air(2.53 + i * 0.36, 0.09, 240, 170, 0.025 * (1 - i / 16), 1.4); } return 8; },
};
