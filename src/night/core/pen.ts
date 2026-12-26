// The instruments behind the richer cues (core/cues): a gliding note, a breath of noise, a throat with vowels, struck
// metal, a drum, a bell. Everything is painted onto a line of the audio engine and starts and ends at nothing, so no
// cue clicks. The same strokes work live and in memory (OfflineAudioContext), which is how the tests listen.
export type Line = { ctx: BaseAudioContext; out: AudioNode; noise: AudioBuffer };
/** When, how long, how loud. `a`: seconds to swell up, `hold`: share of the time it stays up before it dies away. */
type Env = { at?: number; dur: number; vol: number; a?: number; hold?: number; /** shivers: how deep (0..1), how fast */ trem?: [number, ...number[]] };
export type Vowel = keyof typeof VOWELS;
const VOWELS = { a: [760, 1250, 2700], o: [480, 850, 2500], u: [330, 720, 2300], e: [480, 1850, 2600], i: [300, 2250, 3000], m: [240, 950, 2200] } as const;
let curve: Float32Array<ArrayBuffer> | null = null;
/** What a mouth passes on of the raw voice, and the level the ears of the mix are used to. */
const LIPS = [1, 0.75, 0.32], MOUTH = 2.6;

export class Pen {
  constructor(private l: Line, private t0: number) {}
  r(a: number, b: number) { return a + Math.random() * (b - a); }
  /** The same strokes, later. */
  later(s: number) { return new Pen(this.l, this.t0 + s); }
  /** The same strokes, softer or louder. */
  quiet(k: number) { const g = this.l.ctx.createGain(); g.gain.value = k; g.connect(this.l.out); return new Pen({ ...this.l, out: g }, this.t0); }
  private env(o: Env): [GainNode, number, number] {
    const c = this.l.ctx, t = this.t0 + (o.at ?? 0), end = t + o.dur, g = c.createGain(), up = Math.min(o.a ?? 0.004, o.dur * 0.9), q = g.gain;
    q.setValueAtTime(0, t); q.linearRampToValueAtTime(o.vol, t + up); if (o.hold) q.setValueAtTime(o.vol, t + up + (o.dur - up) * Math.min(0.92, o.hold));
    q.exponentialRampToValueAtTime(o.vol * 0.004, Math.max(t + up + 0.001, end - Math.min(0.006, o.dur * 0.2))); q.linearRampToValueAtTime(0, end);
    let out: AudioNode = this.l.out;
    if (o.trem) { const [deep, ...rate] = o.trem, w = c.createOscillator(), k = c.createGain(), m = c.createGain(); m.gain.value = 1 - deep / 2; k.gain.value = deep / 2; this.glide(w.frequency, rate, t, o.dur); w.connect(k); k.connect(m.gain); m.connect(out); w.start(t); w.stop(end); out = m; }
    g.connect(out); return [g, t, end];
  }
  private glide(p: AudioParam, hz: readonly number[], t: number, dur: number) { p.setValueAtTime(hz[0], t); for (let i = 1; i < hz.length; i++) p.exponentialRampToValueAtTime(Math.max(12, hz[i]), t + (dur * i) / (hz.length - 1)); }
  private wobble(p: AudioParam, [deep, rate]: [number, number], t: number, end: number) { const c = this.l.ctx, w = c.createOscillator(), k = c.createGain(); w.frequency.value = rate; k.gain.value = deep; w.connect(k); k.connect(p); w.start(t); w.stop(end); }
  /** Warm dirt, for engines and large throats. */
  private dirt(push: number) { const c = this.l.ctx, pre = c.createGain(), s = c.createWaveShaper(); if (!curve) { curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.4) / Math.tanh(2.4); } pre.gain.value = push; s.curve = curve; pre.connect(s); return { in: pre, out: s }; }

  /** A note that glides through `hz`. `cut`: a lid that opens or closes over it, `dirt`: how hard it is driven. */
  tone(o: Env & { hz: number[]; type?: OscillatorType; cut?: number[]; q?: number; vib?: [number, number]; dirt?: number }) {
    const c = this.l.ctx, [g, t, end] = this.env(o), s = c.createOscillator(); s.type = o.type ?? "sine"; this.glide(s.frequency, o.hz, t, o.dur); if (o.vib) this.wobble(s.frequency, o.vib, t, end);
    let n: AudioNode = s; if (o.dirt) { const d = this.dirt(o.dirt); n.connect(d.in); n = d.out; }
    if (o.cut) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.Q.value = o.q ?? 0.7; this.glide(f.frequency, o.cut, t, o.dur); n.connect(f); n = f; }
    n.connect(g); s.start(t); s.stop(end + 0.01);
  }
  /** Noise through a window that wanders along `f`. */
  air(o: Env & { f: number[]; q?: number; type?: BiquadFilterType }) {
    const c = this.l.ctx, [g, t, end] = this.env({ a: 0.002, ...o }), n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = this.l.noise; n.loop = true; f.type = o.type ?? "bandpass"; f.Q.value = o.q ?? 0.8; this.glide(f.frequency, o.f, t, o.dur);
    n.connect(f); f.connect(g); n.start(t, Math.random() * 0.8); n.stop(end + 0.01);
  }
  /** A voice: a rough string behind three resonances that move from vowel to vowel. `size` under 1 is a larger animal,
   *  `rough` and `rate` are the growl in it, `breath` the air that goes along. */
  throat(o: Env & { hz: number[]; say: Vowel[]; size?: number; rough?: number; rate?: number; breath?: number; dirt?: number; vib?: [number, number]; wave?: OscillatorType }) {
    const c = this.l.ctx, [g, t, end] = this.env({ a: 0.02, hold: 0.45, ...o }), s = c.createOscillator(), into = c.createGain(); s.type = o.wave ?? "sawtooth"; this.glide(s.frequency, o.hz, t, o.dur); if (o.vib) this.wobble(s.frequency, o.vib, t, end);
    if (o.rough) { into.gain.value = 1 - o.rough / 2; const w = c.createOscillator(), k = c.createGain(); w.type = "triangle"; w.frequency.setValueAtTime((o.rate ?? 30) * 1.12, t); w.frequency.linearRampToValueAtTime((o.rate ?? 30) * 0.82, end); k.gain.value = o.rough / 2; w.connect(k); k.connect(into.gain); w.start(t); w.stop(end); }
    if (o.dirt) { const d = this.dirt(o.dirt); s.connect(d.in); d.out.connect(into); } else s.connect(into);
    if (o.breath) { const n = c.createBufferSource(), k = c.createGain(); n.buffer = this.l.noise; n.loop = true; k.gain.value = o.breath; n.connect(k); k.connect(into); n.start(t, Math.random() * 0.8); n.stop(end + 0.01); }
    const size = o.size ?? 1; for (let i = 0; i < 3; i++) { const f = c.createBiquadFilter(), k = c.createGain(); f.type = "bandpass"; f.Q.value = 5 + i * 2; this.glide(f.frequency, o.say.map((v) => VOWELS[v][i] * size), t, o.dur); k.gain.value = LIPS[i] * MOUTH; into.connect(f); f.connect(k); k.connect(g); }
    s.start(t); s.stop(end + 0.01);
  }
  /** Something struck that is no string: partials that do not fit together, the high ones gone first. */
  metal(o: Env & { hz: number; parts?: number[]; drop?: number; type?: OscillatorType }) { (o.parts ?? [1, 2.76, 5.4, 8.93]).forEach((k, i) => { const f = o.hz * k; if (f < 15000) this.tone({ at: o.at, dur: o.dur / (1 + i * 0.4), vol: o.vol / (1 + i * 0.7), a: o.a ?? 0.002, hz: [f, f * (o.drop ?? 0.995)], type: o.type, trem: o.trem }); }); }
  /** A skin or a floor: pitch falls into it, a short slap on top. */
  drum(at: number, vol: number, from: number, to: number, dur: number, slap = 0.5) { this.tone({ at, dur, vol, a: 0.003, hz: [from, to, to * 0.92] }); if (slap) this.air({ at, dur: Math.min(0.09, dur * 0.4), vol: vol * slap, f: [from * 12, from * 4], q: 0.6 }); }
  /** The bell of the town and its smaller sisters: hum, prime, minor third, fifth and what is above. */
  bell(at: number, hz: number, vol: number, dur: number, bright = 1) { ([[0.5, 1, 0.5], [1, 0.8, 1], [1.2, 0.62, 0.62], [1.5, 0.48, 0.38], [2, 0.42, 0.5], [2.67, 0.24, 0.22], [4.1, 0.12, 0.14]] as const).forEach(([k, d, v], i) => this.tone({ at, dur: dur * d, vol: vol * v * (i > 3 ? bright : 1), a: 0.002, hz: [hz * k, hz * k * 0.997] })); this.air({ at, dur: 0.05, vol: vol * 0.5 * bright, f: [hz * 9, hz * 4], q: 0.7 }); }
  /** Many small grains between `f0` and `f1`: gravel, sparks, dice. */
  grains(at: number, dur: number, n: number, vol: number, f0: number, f1: number, len = 0.03, q = 1.4) { for (let i = 0; i < n; i++) { const f = this.r(f0, f1); this.air({ at: at + (dur * (i + Math.random() * 0.8)) / n, dur: len * this.r(0.7, 1.4), vol: vol * this.r(0.45, 1), f: [f, f * 0.7], q }); } }
  /** Bubbles on their way up. */
  bubbles(at: number, dur: number, n: number, vol: number, f0: number, f1: number) { for (let i = 0; i < n; i++) { const f = this.r(f0, f1); this.tone({ at: at + (dur * (i + Math.random() * 0.7)) / n, dur: this.r(0.045, 0.09), vol: vol * this.r(0.5, 1), a: 0.008, hz: [f, f * this.r(1.5, 2.1)] }); } }
}
