// Synthesised sound effects plus a quiet generative bassline. No audio files.
export type Cue = "shot" | "hit" | "kill" | "dash" | "gem" | "level" | "boom" | "zap" | "hurt" | "chest" | "shield" | "break" | "boss" | "coin" | "end" | "throw" | "key";
const GAP: Partial<Record<Cue, number>> = { shot: 0.05, hit: 0.035, kill: 0.04, gem: 0.03, zap: 0.06, boom: 0.06, throw: 0.08, shield: 0.08, coin: 0.05 };

const PREFS = "stray-night-sound";
function loadPrefs(): { enabled: boolean; music: boolean } {
  try { return { enabled: true, music: true, ...JSON.parse(localStorage.getItem(PREFS) ?? "{}") }; } catch { return { enabled: true, music: true }; }
}

export class Sound {
  enabled = loadPrefs().enabled;
  private musicOn = loadPrefs().music;
  get music() { return this.musicOn; }
  set music(v: boolean) { this.musicOn = v; this.save(); }
  private save() { try { localStorage.setItem(PREFS, JSON.stringify({ enabled: this.enabled, music: this.musicOn })); } catch { /* preferences are optional */ } }
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private master: GainNode | null = null;
  private last = new Map<Cue, number>();
  private beat = 0;
  private nextBeat = 0;
  intensity = 0;
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.7;
        this.master.connect(this.ctx.destination);
        this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      void this.ctx.resume().catch(() => {});
    } catch {
      // Silent play still works.
    }
  }
  toggle() {
    this.enabled = !this.enabled;
    this.save();
    if (this.enabled) this.unlock();
    return this.enabled;
  }
  private tone(from: number, to: number, dur: number, vol: number, type: OscillatorType = "triangle", delay = 0) {
    const c = this.ctx!, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  private hiss(dur: number, vol: number, freq: number, delay = 0) {
    if (!this.noise) return;
    const c = this.ctx!, t = c.currentTime + delay;
    const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise;
    f.type = "bandpass";
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(120, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f);
    f.connect(g);
    g.connect(this.master!);
    n.start(t, Math.random() * 0.5);
    n.stop(t + dur);
  }
  play(cue: Cue) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime, gap = GAP[cue] ?? 0;
    if (now - (this.last.get(cue) ?? -1) < gap) return;
    this.last.set(cue, now);
    const r = 0.92 + Math.random() * 0.16;
    switch (cue) {
      case "shot": this.tone(820 * r, 260, 0.05, 0.018, "square"); this.hiss(0.035, 0.02, 2400); break;
      case "throw": this.hiss(0.12, 0.04, 900); this.tone(300, 520, 0.08, 0.012); break;
      case "hit": this.tone(160 * r, 50, 0.07, 0.035); this.hiss(0.05, 0.05, 1600); break;
      case "kill": this.tone(420 * r, 90, 0.09, 0.03, "square"); this.hiss(0.08, 0.05, 1200); break;
      case "dash": this.hiss(0.16, 0.08, 2000); this.tone(260, 780, 0.12, 0.02); break;
      case "gem": this.tone(1100 * r, 1700, 0.06, 0.014, "sine"); break;
      case "coin": this.tone(1300, 1300, 0.05, 0.02, "square"); this.tone(1750, 1750, 0.09, 0.02, "square", 0.05); break;
      case "key": [660, 990, 1320].forEach((f, i) => this.tone(f, f, 0.12, 0.025, "triangle", i * 0.05)); break;
      case "level": [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, f, 0.22, 0.03, "triangle", i * 0.06)); break;
      case "boom": this.tone(110 * r, 30, 0.35, 0.09, "sine"); this.hiss(0.3, 0.14, 900); break;
      case "zap": this.tone(1600 * r, 400, 0.08, 0.016, "sawtooth"); this.hiss(0.06, 0.03, 4000); break;
      case "hurt": this.tone(220, 80, 0.18, 0.07, "square"); this.hiss(0.12, 0.08, 700); break;
      case "chest": [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.3, 0.03, "triangle", i * 0.08)); break;
      case "shield": this.tone(900 * r, 1200, 0.05, 0.015, "sine"); break;
      case "break": this.hiss(0.25, 0.12, 3000); this.tone(1400, 200, 0.25, 0.04, "square"); break;
      case "boss": [110, 104, 98, 82].forEach((f, i) => this.tone(f, f * 0.9, 0.5, 0.08, "sawtooth", i * 0.18)); break;
      case "end": [294, 247, 196, 147].forEach((f, i) => this.tone(f, f * 0.85, 0.4, 0.05, "triangle", i * 0.1)); break;
    }
  }
  // ---------------------------------------------------------------- music
  // Two synthesised tracks on a 16th-note grid. Night: 100 BPM in A minor, kick, snare, hats, a pumping bass,
  // a filtered chord pad and a pentatonic arpeggio that joins as the fight heats up (intensity 0..1).
  // Boss: 142 BPM in D phrygian, double kicks, a distorted bass, stabs and a siren lead. Set `bossMode` while a
  // boss lives; the switch waits for the next bar so the beat never stumbles.
  bossMode = false;
  private track: "night" | "boss" = "night";
  private bus: GainNode | null = null;
  private drive: WaveShaperNode | null = null;
  private musicBus() {
    if (!this.bus) {
      const c = this.ctx!;
      this.bus = c.createGain();
      this.bus.gain.value = 0.55;
      this.bus.connect(this.master!);
      this.drive = c.createWaveShaper();
      const k = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = (i / 128) - 1; k[i] = Math.tanh(x * 3.5); }
      this.drive.curve = k;
      this.drive.connect(this.bus);
    }
    return this.bus;
  }
  // One synth note: oscillator(s) through a low-pass with a short envelope.
  private note(freq: number, dur: number, vol: number, delay: number, type: OscillatorType, cutoff: number, opts: { detune?: number; drive?: boolean; glide?: number } = {}) {
    const c = this.ctx!, t = c.currentTime + delay, out = opts.drive ? this.drive! : this.musicBus();
    const f = c.createBiquadFilter(), g = c.createGain();
    f.type = "lowpass"; f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.35), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g); g.connect(out);
    for (const d of opts.detune ? [-opts.detune, opts.detune] : [0]) {
      const o = c.createOscillator();
      o.type = type; o.detune.value = d;
      o.frequency.setValueAtTime(freq * (opts.glide ?? 1), t);
      if (opts.glide) o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
      o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  private kick(delay: number, vol: number) {
    const c = this.ctx!, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); g.connect(this.musicBus()); o.start(t); o.stop(t + 0.3);
  }
  private drum(delay: number, dur: number, vol: number, freq: number) {
    if (!this.noise) return;
    const c = this.ctx!, t = c.currentTime + delay;
    const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; f.type = freq > 5000 ? "highpass" : "bandpass"; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.musicBus()); n.start(t, Math.random() * 0.5); n.stop(t + dur);
  }
  tickMusic() {
    if (!this.enabled || !this.music || !this.ctx || this.ctx.state !== "running") return;
    const c = this.ctx;
    if (this.nextBeat < c.currentTime) this.nextBeat = c.currentTime + 0.05;
    while (this.nextBeat < c.currentTime + 0.25) {
      const delay = this.nextBeat - c.currentTime, s = this.beat % 16, bar = Math.floor(this.beat / 16) % 4;
      if (s === 0) this.track = this.bossMode ? "boss" : "night";
      const step = this.track === "boss" ? this.bossStep(s, bar, delay) : this.nightStep(s, bar, delay);
      this.beat++;
      this.nextBeat += step;
    }
  }
  private nightStep(s: number, bar: number, d: number) {
    const step = 60 / 100 / 4, hot = this.intensity;
    // Am - F - C - G, roots in the low octave.
    const roots = [110, 87.31, 130.81, 98][bar], third = [1.189, 1.26, 1.26, 1.26][bar];
    if (s === 0 || s === 8 || (s === 10 && bar % 2)) this.kick(d, 0.32);
    if (s === 4 || s === 12) { this.drum(d, 0.16, 0.12, 1800); this.drum(d, 0.06, 0.06, 6000); }
    if (s % 2 === 0) this.drum(d, 0.03, 0.025 + hot * 0.02, 9000);
    if (s % 4 === 2) this.note(roots / 2, step * 1.8, 0.11, d, "sawtooth", 420);
    if (s === 0) for (const k of [1, third, 1.498]) this.note(roots * 2 * k, step * 15, 0.028, d, "sawtooth", 900, { detune: 9 });
    if (hot > 0.25) {
      const scale = [1, 1.189, 1.335, 1.498, 1.782, 2];
      const pat = [0, 2, 4, 5, 3, 2, 4, 1];
      if (s % 2 === 0) this.note(roots * 4 * scale[pat[(s / 2 + bar) % pat.length]], step * 1.6, 0.03 + hot * 0.02, d, "square", 2600);
    }
    return step;
  }
  private bossStep(s: number, bar: number, d: number) {
    const step = 60 / 142 / 4;
    // Dm - Bb - Gm - A (phrygian pull back to D).
    const roots = [73.42, 58.27, 98, 110][bar];
    if (s % 4 === 0 || s === 7 || s === 15) this.kick(d, 0.36);
    if (s === 4 || s === 12) { this.drum(d, 0.2, 0.16, 1500); this.drum(d, 0.08, 0.08, 7000); }
    this.drum(d, 0.025, 0.03, 10000);
    if (s % 2 === 0 || s === 15) this.note(roots, step * 0.9, 0.12, d, "sawtooth", 900, { drive: true });
    if (s === 0 || s === 6 || s === 10) for (const k of [2, 2.378, 2.997]) this.note(roots * k, step * 1.4, 0.035, d, "square", 2200);
    // Siren lead: a falling half-step figure every other bar.
    if (bar % 2 === 1 && s % 4 === 0) this.note(roots * 8 * (s < 8 ? 1.059 : 1), step * 3.6, 0.04, d, "sawtooth", 3200, { glide: 1.06, detune: 6 });
    return step;
  }
}
