// Synthesised sound effects plus a quiet generative bassline. No audio files.
import { STRAY_SOUNDS } from "../strays";
import { kept } from "./store";
import { Shelf, type Baked } from "./bake";
import { BODIES, takes } from "./body";
import { next, STEPS, told, VOICES } from "./cues";
import { Pen } from "./pen";
import { Echo } from "./room";
export type Cue = "bark" | "meow" | "croak" | "tick" | "click" | "shot" | "hit" | "kill" | "dash" | "gem" | "level" | "boom" | "zap" | "hurt" | "chest" | "shield" | "break" | "boss" | "coin" | "end" | "throw" | "key"
  | "gun" | "fire" | "ice" | "beam" | "bubble" | "slam" | "blade" | "pop" | "crack" | "laser" | "honk" | "roar" | "whoosh" | "bass" | "howl" | "heart" | "coo" | "slap"
  // The 36 Stray-only skills (owner 28.10.: a sound of their own each).
  | "pew" | "hack" | "clink" | "splat" | "glug" | "snore" | "thunk" | "quack" | "puff" | "scribble" | "spray" | "boing" | "buzz" | "scratch" | "tock" | "squirt" | "moo" | "warble" | "hum" | "rattle" | "squeak" | "slip" | "thud" | "jingle" | "achoo" | "hatch" | "dun" | "rumble" | "smash" | "ole" | "inhale" | "train" | "kettle" | "whistle" | "gong"
  // What a hit says about itself: its element, a critical one, a heavy body.
  | "hitfire" | "hitfrost" | "hitvolt" | "hittoxic" | "crit" | "heavy"
  // The skateboard (game/skate); its wheels are the loop in roll().
  | "sk_out" | "sk_in" | "sk_push" | "sk_pop" | "sk_flip" | "sk_land" | "sk_grind" | "sk_skid" | "sk_bump" | "sk_bail" | "sk_line" | "sk_best"
  // The things one can use in the open world (game/spots). lamp, note and echo carry a number: which one.
  | "hint" | "stamp" | "page" | "found" | "sit" | "splash" | "petals" | "toll" | "answer" | "owl" | "lens" | "star" | "feat" | "crackle" | "snow" | "thump" | "cork" | "sip" | "beacon" | "horn" | "brew" | "ghost" | `lamp:${number}` | `note:${number}` | `echo:${number}`
  // Sounds from the Stray packs (src/night/strays), named s:<sound>.
  | `s:${string}`
  // The big moments, the keepers and the voices of the street (core/cues), named c:<what>:<who>.
  | `c:${string}`;
const GAP: Partial<Record<Cue, number>> = { tick: 0.04, click: 0.05, coo: 0.25, slap: 0.08, shot: 0.05, hit: 0.035, hitfire: 0.045, hitfrost: 0.045, hitvolt: 0.045, hittoxic: 0.045, crit: 0.12, heavy: 0.1, kill: 0.04, gem: 0.055, zap: 0.06, boom: 0.06, throw: 0.08, shield: 0.08, coin: 0.05,
  gun: 0.04, fire: 0.08, ice: 0.08, beam: 0.1, bubble: 0.1, slam: 0.1, blade: 0.05, pop: 0.06, crack: 0.05, laser: 0.1, honk: 0.3, roar: 0.5, whoosh: 0.1, bass: 0.1, howl: 0.5,
  pew: 0.12, hack: 0.12, clink: 0.12, splat: 0.12, glug: 0.12, snore: 0.12, thunk: 0.12, quack: 0.12, puff: 0.12, scribble: 0.12, spray: 0.12, boing: 0.12, buzz: 0.12, scratch: 0.12, tock: 0.12, squirt: 0.12, moo: 0.12, warble: 0.12, hum: 0.12, rattle: 0.12, squeak: 0.12, slip: 0.12, thud: 0.12, jingle: 0.12, achoo: 0.12, hatch: 0.12, dun: 0.12, rumble: 0.12, smash: 0.12, ole: 0.12, gong: 0.3 };

// Small cues that fire by the dozen in a big fight; past the budget they are dropped so the mix stays clean.
const STAIRS = [-5, -3, 0, 2, 4, 7, 9, 12]; // semitones
const CHATTER = new Set<Cue>(["hit", "hitfire", "hitfrost", "hitvolt", "hittoxic", "crit", "heavy", "kill", "gem", "shot", "shield", "crack", "pop", "blade", "gun", "zap", "coin"]);
// Big moments duck the music for a beat so they read.
const DUCK = new Set<Cue>(["hurt", "boss", "level", "roar", "end", "chest", "break"]);

const LOUD = 0.7; // the whole mix, before the compressor
/** ?thin in the address: the frequent cues without their body and no room around them, to hear the difference. */
const THIN = typeof location !== "undefined" && /[?&]thin\b/.test(location.search);
const PREFS = "stray-night-sound";
type Prefs = { enabled: boolean; music: boolean; sfxVol: number; musicVol: number };
function loadPrefs(): Prefs {
  const d = { enabled: true, music: true, sfxVol: 0.8, musicVol: 0.7 };
  try {
    const p = { ...d, ...JSON.parse(localStorage.getItem(kept.name(PREFS)) ?? "{}") } as Prefs, vol = (v: unknown, or: number) => (typeof v === "number" && v >= 0 && v <= 1 ? v : or);
    return { ...p, sfxVol: vol(p.sfxVol, d.sfxVol), musicVol: vol(p.musicVol, d.musicVol) };
  } catch { return d; }
}

export class Sound {
  /** The one that is playing; the beds of the open world (core/soundscape) hang on it. */
  static now: Sound | null = null;
  constructor() { Sound.now = this; }
  /** Where quiet sounds of the world go, or null while nothing may be heard. */
  get line() { return this.enabled && this.ctx?.state === "running" && this.sfx && this.noise ? { ctx: this.ctx, out: this.sfx, noise: this.noise } : null; }
  /** 1 in the rain of the town, 0 out in the open world. */
  wet = 1;
  enabled = loadPrefs().enabled;
  private musicOn = loadPrefs().music;
  private vol = { sfx: loadPrefs().sfxVol, music: loadPrefs().musicVol };
  get music() { return this.musicOn; }
  set music(v: boolean) { this.musicOn = v; this.save(); }
  get sfxVol() { return this.vol.sfx; }
  set sfxVol(v: number) { this.vol.sfx = v; if (this.sfx) this.sfx.gain.value = v; this.save(); }
  get musicVol() { return this.vol.music; }
  set musicVol(v: number) { this.vol.music = v; if (this.mus) this.mus.gain.value = v; this.save(); }
  private save() { try { localStorage.setItem(kept.name(PREFS), JSON.stringify({ enabled: this.enabled, music: this.musicOn, sfxVol: this.vol.sfx, musicVol: this.vol.music })); } catch { /* preferences are optional */ } }
  /** Another save was chosen: how loud it is there, or for a fresh one as loud as it is now. */
  recall(fresh: boolean) { if (fresh) { this.save(); return; } const p = loadPrefs(); this.enabled = p.enabled; this.musicOn = p.music; this.vol = { sfx: p.sfxVol, music: p.musicVol }; if (this.sfx) this.sfx.gain.value = p.sfxVol; if (this.mus) this.mus.gain.value = p.musicVol; }
  private sfx: GainNode | null = null;
  private mus: GainNode | null = null;
  private budgetT = 0;
  private budgetN = 0;
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  // The two voices the Stray packs build their sounds from.
  private synth = { tone: (from: number, to: number, dur: number, vol: number, type: OscillatorType = "triangle", delay = 0) => this.tone(from, to, dur, vol, type, delay), hiss: (dur: number, vol: number, freq: number, delay = 0) => this.hiss(dur, vol, freq, delay) };
  private master: GainNode | null = null;
  private last = new Map<Cue, number>();
  private beat = 0;
  private nextBeat = 0;
  intensity = 0;
  private resting = false;
  private restT: ReturnType<typeof setTimeout> | undefined;
  /** Nobody is looking (a hidden tab): a short fade, then the whole engine sleeps. Back again it fades in. */
  rest(on: boolean) {
    this.resting = on; clearTimeout(this.restT);
    const c = this.ctx, g = this.master?.gain; if (!c || !g) return;
    if (!on) void c.resume().catch(() => {});
    const t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? 0 : LOUD, t + (on ? 0.2 : 0.35));
    if (on) this.restT = setTimeout(() => { if (this.resting) void c.suspend().catch(() => {}); }, 260);
  }
  /** Where on the screen a cue comes from, -1 left to 1 right; 0 for everything without a place of its own. */
  where: ((cue: Cue) => number) | null = null;
  /** Where in the world the next cue comes from, set by whoever knows it better than `where`. */
  at: number | null = null;
  /** The side the last cue was played on, for tests. */
  side = 0;
  private sides = new Map<number, StereoPannerNode>();
  private sink: AudioNode | null = null;
  // Seven fixed places from left to right instead of a node per sound; at most 60 % to one side.
  private place(at: number): AudioNode {
    const i = Math.round(Math.max(-1, Math.min(1, at || 0)) * 3); this.side = i * 0.2;
    if (!i) return this.sfx!;
    let p = this.sides.get(i); if (p) return p;
    // A panner turns a mono voice down by 3 dB; made up for, so a sound from the side is as loud as one from the middle.
    p = this.ctx!.createStereoPanner(); p.pan.value = this.side; const up = this.ctx!.createGain(); up.gain.value = Math.SQRT2; p.connect(up); up.connect(this.sfx!); this.sides.set(i, p);
    return p;
  }
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = LOUD;
        // A gentle bus compressor: forty enemies dying at once used to clip.
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        this.sfx = this.ctx.createGain(); this.sfx.gain.value = this.vol.sfx; this.sfx.connect(this.master);
        this.mus = this.ctx.createGain(); this.mus.gain.value = this.vol.music; this.mus.connect(this.master);
        this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.shelf = new Shelf(this.noise); void this.shelf.bake(THIN ? [...VOICES, ...STEPS] : [...BODIES, ...VOICES, ...STEPS]);
        if (!THIN) this.echo = new Echo(this.ctx, this.sfx, this.master);
      }
      if (!this.resting) void this.ctx.resume().catch(() => {});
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
    g.connect(this.sink ?? this.sfx!);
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
    g.connect(this.sink ?? this.sfx!);
    n.start(t, Math.random() * 0.5);
    n.stop(t + dur);
  }
  play(cue: Cue) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    const own = cue.startsWith("c:") ? told(cue.slice(2)) : null, key = own ? `c:${own.group}` as Cue : cue;
    const now = this.ctx.currentTime, gap = own ? own.gap : GAP[cue] ?? 0;
    if (now - (this.last.get(key) ?? -1) < gap || (own?.with && now - (this.last.get(`c:${own.with}`) ?? -1) < 0.12)) return;
    if (now - this.budgetT > 0.1) { this.budgetT = now; this.budgetN = 0; }
    if ((own ? own.small : CHATTER.has(cue)) && this.budgetN >= 7) return;
    this.budgetN++;
    this.last.set(key, now); if (own?.with) this.last.set(`c:${own.with}`, now);
    const duck = own ? own.duck : DUCK.has(cue) ? 0.35 : 0;
    if (duck && this.mus) {
      const g = this.mus.gain;
      g.cancelScheduledValues(now); g.setTargetAtTime(this.vol.music * 0.45, now, 0.02); g.setTargetAtTime(this.vol.music, now + duck, 0.25);
    }
    this.sink = this.place(this.where?.(cue) ?? 0);
    this.make(cue, cue === "gem" ? this.climb(now) : 0.92 + Math.random() * 0.16);
  }
  private rung = 0; private rungT = -9;
  /** Stones taken quickly one after the other climb a scale of five notes, up and down again; after a pause it starts at the bottom. */
  private climb(now: number) { this.rung = now - this.rungT > 0.8 ? 0 : this.rung + 1; this.rungT = now; const n = STAIRS.length - 1, i = this.rung % (n * 2); return 2 ** (STAIRS[i <= n ? i : n * 2 - i] / 12); }
  /** The recipe of a cue, played right now; `r` shifts its pitch a little. */
  private make(cue: Cue, r: number) {
    const n = takes(cue), full = n ? this.shelf?.get(`${cue}#${cue === "gem" ? 0 : next(cue, n)}`) : null; if (full) { this.spin(full, this.sink ?? this.sfx!, r); return; }
    switch (cue) {
      case "shot": this.tone(820 * r, 260, 0.05, 0.018, "square"); this.hiss(0.035, 0.02, 2400); break;
      case "throw": this.hiss(0.12, 0.04, 900); this.tone(300, 520, 0.08, 0.012); break;
      case "hit": this.tone(160 * r, 50, 0.07, 0.035); this.hiss(0.05, 0.05, 1600); break;
      case "hitfire": this.tone(140 * r, 48, 0.07, 0.032); this.hiss(0.03, 0.045, 900); this.hiss(0.04, 0.03, 2400, 0.035); break; // a crackle
      case "hitfrost": this.tone(165 * r, 60, 0.06, 0.028); this.tone(2100 * r, 1500, 0.05, 0.014, "sine", 0.01); this.hiss(0.03, 0.03, 5200); break; // a tick of ice
      case "hitvolt": this.tone(150 * r, 55, 0.06, 0.03); this.tone(980 * r, 190, 0.035, 0.014, "square"); break; // a snap
      case "hittoxic": this.tone(130 * r, 210, 0.07, 0.03, "sine"); this.hiss(0.06, 0.04, 620); break; // something wet
      case "crit": this.tone(1240 * r, 860, 0.07, 0.032, "square"); this.tone(1860 * r, 1700, 0.12, 0.022, "sine", 0.012); this.hiss(0.025, 0.07, 4600); break; // metal, short and bright, over the thud
      case "heavy": this.tone(92 * r, 38, 0.13, 0.06, "sine"); this.hiss(0.05, 0.035, 420); break; // more body behind it
      case "kill": this.tone(420 * r, 90, 0.09, 0.03, "square"); this.hiss(0.08, 0.05, 1200); break;
      case "dash": this.hiss(0.16, 0.08, 2000); this.tone(260, 780, 0.12, 0.02); break;
      case "tick": this.tone(1500, 1250, 0.025, 0.008, "square"); break;
      case "click": this.tone(620, 940, 0.05, 0.022, "square"); this.hiss(0.02, 0.02, 4200); break;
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
      // Skill sounds (owner 26.10.: every skill should sound like what it is).
      case "gun": this.tone(180 * r, 60, 0.06, 0.05, "square"); this.hiss(0.05, 0.06, 3000); break;
      case "fire": this.hiss(0.35, 0.12, 700); this.tone(90 * r, 40, 0.3, 0.06, "sine"); break;
      case "ice": [2400, 3200, 2000].forEach((f, i) => this.tone(f * r, f * 0.7, 0.12, 0.012, "triangle", i * 0.03)); this.hiss(0.15, 0.05, 5000); break;
      case "beam": this.tone(300, 1800, 0.25, 0.03, "sawtooth"); this.tone(1800, 200, 0.3, 0.03, "sine", 0.2); this.hiss(0.3, 0.06, 2500, 0.2); break;
      case "bubble": [400, 600, 500].forEach((f, i) => this.tone(f * r, f * 1.6, 0.06, 0.02, "sine", i * 0.05)); break;
      case "slam": this.tone(70 * r, 25, 0.45, 0.14, "sine"); this.hiss(0.35, 0.16, 400); this.tone(140, 40, 0.12, 0.06, "square"); break;
      case "blade": this.hiss(0.12, 0.06, 6000); this.tone(2600 * r, 3400, 0.1, 0.012, "sine"); break;
      case "pop": this.tone(900 * r, 200, 0.05, 0.05, "square"); this.hiss(0.08, 0.08, 2500); break;
      case "crack": this.tone(500 * r, 120, 0.05, 0.04, "square"); this.hiss(0.06, 0.06, 1800); break;
      case "laser": this.tone(2200 * r, 300, 0.22, 0.03, "sawtooth"); this.tone(1100 * r, 150, 0.22, 0.02, "square"); break;
      case "honk": this.tone(300, 290, 0.18, 0.07, "sawtooth"); this.tone(240, 235, 0.22, 0.06, "sawtooth", 0.16); break;
      case "roar": this.tone(140 * r, 60, 0.6, 0.12, "sawtooth"); this.hiss(0.6, 0.12, 500); this.tone(95, 50, 0.6, 0.08, "square"); break;
      case "whoosh": this.hiss(0.25, 0.1, 1400); this.tone(200, 600, 0.2, 0.01, "sine"); break;
      // A big bronze disc: a soft blow, then partials that beat against each other and die away one after the other.
      case "gong": this.hiss(0.12, 0.08, 900); [[98, 2.6, 0.1], [147, 2.1, 0.06], [203, 1.7, 0.045], [207, 1.7, 0.04], [311, 1.1, 0.03], [466, 0.7, 0.018]].forEach(([f, d, v]) => this.tone(f, f * 0.985, d, v, "sine")); break;
      case "bass": this.tone(60, 40, 0.4, 0.16, "sine"); this.tone(120 * r, 60, 0.2, 0.05, "square"); break;
      // A pigeon's "rru-coo": two soft wobbling sine notes.
      case "coo": this.tone(420 * r, 360, 0.12, 0.05, "sine"); this.tone(380 * r, 300, 0.22, 0.05, "sine", 0.13); break;
      // A slipper slap: a sharp bright noise crack over a short thud.
      case "slap": this.hiss(0.05, 0.18, 4200); this.tone(260 * r, 90, 0.06, 0.07, "square"); break;
      case "heart": this.tone(70, 45, 0.12, 0.09, "sine"); this.tone(62, 40, 0.12, 0.06, "sine", 0.2); break;
      case "howl": this.tone(400, 900, 0.35, 0.04, "sine"); this.tone(900, 500, 0.45, 0.04, "sine", 0.33); break;
      // Stray-only skills: short synthesised foley, pitched a little at random like the rest.
      case "pew": this.tone(2400 * r, 3600, 0.05, 0.012, "sine"); this.tone(3600 * r, 2800, 0.04, 0.008, "sine", 0.05); break;
      case "hack": [0, 0.09, 0.2].forEach((d, i) => { this.hiss(0.07, 0.06 - i * 0.012, 600 + i * 200, d); this.tone(180 * r, 120, 0.06, 0.03, "sawtooth", d); }); break;
      case "clink": [2600, 3300, 2900].forEach((f, i) => this.tone(f * r, f * 0.98, 0.09, 0.012, "triangle", i * 0.045)); this.hiss(0.08, 0.04, 6000, 0.03); break;
      case "splat": this.hiss(0.09, 0.14, 1400); this.tone(220 * r, 70, 0.1, 0.06, "sine"); break;
      case "glug": [300, 240, 330, 260].forEach((f, i) => this.tone(f * r, f * 1.5, 0.06, 0.03, "sine", i * 0.07)); break;
      case "snore": this.tone(90 * r, 110, 0.5, 0.05, "sawtooth"); this.hiss(0.45, 0.03, 500); this.tone(140, 90, 0.4, 0.02, "sine", 0.5); break;
      case "thunk": this.tone(150 * r, 60, 0.1, 0.07, "sine"); this.hiss(0.04, 0.05, 2000); break;
      case "quack": this.tone(520 * r, 380, 0.09, 0.05, "sawtooth"); this.tone(480 * r, 340, 0.1, 0.04, "sawtooth", 0.11); break;
      case "puff": this.hiss(0.18, 0.06, 800); this.tone(160 * r, 110, 0.15, 0.02, "sine"); break;
      case "scribble": [0, 0.06, 0.12, 0.18].forEach((d) => this.hiss(0.04, 0.05, 3500 + Math.random() * 1500, d)); break;
      case "spray": this.hiss(0.4, 0.07, 7000); this.hiss(0.4, 0.03, 3000); break;
      case "boing": this.tone(180 * r, 620, 0.12, 0.04, "sine"); this.tone(620 * r, 260, 0.18, 0.03, "sine", 0.12); break;
      case "buzz": this.tone(190 * r, 210, 0.35, 0.025, "sawtooth"); this.tone(380 * r, 400, 0.35, 0.012, "square"); break;
      case "scratch": this.tone(900 * r, 300, 0.09, 0.03, "sawtooth"); this.tone(300, 1100, 0.09, 0.03, "sawtooth", 0.1); this.hiss(0.2, 0.05, 2500); break;
      case "tock": this.tone(900 * r, 800, 0.04, 0.04, "square"); this.tone(700 * r, 620, 0.04, 0.03, "square", 0.08); break;
      case "squirt": this.hiss(0.16, 0.09, 4500); this.tone(1200 * r, 700, 0.12, 0.015, "sine"); break;
      case "bark": [0, 0.15].forEach((d) => { this.tone(330 * r, 150, 0.08, 0.06, "sawtooth", d); this.hiss(0.05, 0.05, 1100, d); }); break;
      case "meow": this.tone(620 * r, 980, 0.14, 0.03, "sawtooth"); this.tone(980 * r, 520, 0.26, 0.03, "sawtooth", 0.13); break;
      case "croak": [0, 0.07, 0.14].forEach((d, i) => this.tone((150 + i * 18) * r, 120, 0.06, 0.05, "square", d)); break;
      case "moo": this.tone(160 * r, 140, 0.55, 0.07, "sawtooth"); this.tone(320 * r, 260, 0.5, 0.02, "sine", 0.05); break;
      case "warble": for (let i = 0; i < 6; i++) this.tone((i % 2 ? 700 : 1100) * r, (i % 2 ? 1100 : 700) * r, 0.07, 0.02, "sine", i * 0.07); break;
      case "hum": this.tone(110 * r, 112, 0.6, 0.05, "sawtooth"); this.tone(220 * r, 224, 0.6, 0.02, "sine"); break;
      case "rattle": for (let i = 0; i < 5; i++) this.hiss(0.03, 0.06, 2500, i * 0.045); break;
      case "squeak": this.tone(1300 * r, 2100, 0.07, 0.04, "square"); this.tone(2100 * r, 1200, 0.12, 0.035, "square", 0.07); break;
      case "slip": this.tone(1500 * r, 300, 0.35, 0.03, "sine"); break;
      // A breath drawn through a drain: air rising in steps, a gurgle under it, then nothing.
      case "inhale": for (let i = 0; i < 9; i++) this.hiss(0.2, 0.03 + i * 0.012, 500 + i * i * 45, i * 0.15); this.tone(60, 210, 1.4, 0.06, "sawtooth"); [0.3, 0.7, 1.05].forEach((d) => this.tone(240 * r, 420, 0.08, 0.03, "sine", d)); break;
      case "thud": this.tone(90 * r, 40, 0.18, 0.1, "sine"); this.hiss(0.08, 0.06, 900); break;
      case "jingle": [1500, 1900, 1700, 2300].forEach((f, i) => this.tone(f * r, f, 0.08, 0.015, "square", i * 0.04)); break;
      case "achoo": this.tone(500 * r, 900, 0.18, 0.02, "sine"); this.hiss(0.22, 0.14, 2600, 0.2); this.tone(300, 120, 0.15, 0.04, "sawtooth", 0.2); break;
      case "hatch": this.tone(600 * r, 150, 0.05, 0.04, "square"); this.tone(1800 * r, 2600, 0.08, 0.02, "sine", 0.08); this.tone(2000 * r, 2900, 0.08, 0.02, "sine", 0.18); break;
      case "dun": [196, 196, 233, 175].forEach((f, i) => this.tone(f, f, 0.16, 0.05, "square", i * 0.17)); break;
      case "train": [311, 370, 466].forEach((f) => { this.tone(f, f * 0.985, 0.7, 0.05, "sawtooth"); this.tone(f, f * 0.94, 0.95, 0.04, "square", 0.18); }); for (let i = 0; i < 12; i++) { this.tone(74, 46, 0.09, 0.09, "square", i * 0.15); this.hiss(0.1, 0.05, i & 1 ? 900 : 600, i * 0.15 + 0.05); } this.hiss(2, 0.05, 260); break;
      case "kettle": this.tone(620 * r, 1480 * r, 0.95, 0.028, "triangle"); this.tone(628 * r, 1520 * r, 0.95, 0.018, "sine", 0.03); this.hiss(0.9, 0.03, 6000); break; // the lid begins to sing
      case "whistle": for (const at of [0, 0.2]) { this.tone(2050 * r, 2110 * r, at ? 0.42 : 0.14, 0.03, "square", at); this.tone(2160 * r, 2070 * r, at ? 0.42 : 0.14, 0.022, "sine", at); } break;
      case "rumble": this.tone(70 * r, 55, 0.5, 0.08, "sawtooth"); this.hiss(0.5, 0.06, 300); break;
      case "smash": this.hiss(0.3, 0.14, 5000); [2200, 3100, 1700, 2700].forEach((f, i) => this.tone(f * r, f * 0.6, 0.1, 0.015, "triangle", i * 0.03)); break;
      case "ole": [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.22, 0.04, "sawtooth", i * 0.12)); break;
      // The skateboard: wood on stone, urethane, steel on steel.
      case "sk_out": this.hiss(0.1, 0.05, 1500); this.tone(240 * r, 420, 0.09, 0.03); this.tone(520 * r, 180, 0.05, 0.05, "square", 0.25); break;
      case "sk_in": this.tone(620 * r, 200, 0.04, 0.05, "square"); this.hiss(0.12, 0.05, 1700, 0.06); this.tone(260 * r, 170, 0.07, 0.05, "triangle", 0.24); break;
      case "sk_push": this.hiss(0.13, 0.045, 1000); this.tone(130 * r, 70, 0.07, 0.03, "sine"); break;
      case "sk_pop": this.tone(1150 * r, 210, 0.035, 0.07, "square"); this.hiss(0.03, 0.11, 3400); this.tone(330 * r, 120, 0.06, 0.05); break;
      case "sk_flip": this.hiss(0.16, 0.05, 2300); this.tone(480 * r, 760, 0.12, 0.012, "sine"); break;
      case "sk_land": this.tone(260 * r, 80, 0.07, 0.09); this.hiss(0.05, 0.1, 2100); [0, 0.045].forEach((d) => this.tone(700 * r, 330, 0.025, 0.03, "square", d)); break;
      case "sk_grind": this.tone(1500 * r, 1150, 0.14, 0.018, "sawtooth"); this.hiss(0.12, 0.09, 4600); this.tone(420 * r, 180, 0.05, 0.05, "square"); break;
      case "sk_skid": this.hiss(0.34, 0.12, 2600); this.tone(1250 * r, 820, 0.24, 0.018, "sawtooth"); break;
      case "sk_bump": this.tone(170 * r, 70, 0.08, 0.08); this.hiss(0.05, 0.06, 1300); break;
      case "sk_bail": this.tone(200 * r, 60, 0.13, 0.11); this.hiss(0.1, 0.1, 1200); [0.16, 0.27, 0.35].forEach((d, i) => { this.tone((620 - i * 90) * r, 240, 0.035, 0.045 - i * 0.01, "square", d); this.hiss(0.03, 0.05 - i * 0.012, 2400, d); }); break;
      case "sk_line": [660, 880, 1100].forEach((f, i) => this.tone(f, f, 0.1, 0.022, "triangle", i * 0.055)); break;
      case "sk_best": [660, 880, 1100, 1320, 1760].forEach((f, i) => this.tone(f, f, 0.18, 0.026, "triangle", i * 0.065)); break;
      // The open world: soft, short, and each of them something one could find again with closed eyes.
      case "hint": this.tone(660, 660, 0.16, 0.022, "sine"); this.tone(990, 990, 0.3, 0.02, "sine", 0.09); break;
      case "stamp": this.tone(150 * r, 48, 0.16, 0.16, "sine"); this.hiss(0.05, 0.13, 1500); this.tone(420 * r, 150, 0.04, 0.06, "square"); this.hiss(0.22, 0.025, 4200, 0.07); break;
      case "page": this.hiss(0.09, 0.045, 5200); this.hiss(0.13, 0.05, 3300, 0.07); break;
      case "found": [523, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, 0.2, 0.03, "triangle", i * 0.07)); this.tone(1200 * r, 1900, 0.09, 0.02, "sine", 0.34); break;
      case "sit": this.tone(170 * r, 110, 0.07, 0.05); this.hiss(0.14, 0.03, 900, 0.03); break;
      case "splash": this.hiss(0.34, 0.1, 1800); this.hiss(0.6, 0.04, 700, 0.08); [430, 620, 520].forEach((f, i) => this.tone(f * r, f * 1.7, 0.08, 0.02, "sine", 0.16 + i * 0.11)); break;
      case "petals": for (let i = 0; i < 5; i++) this.hiss(1.5, 0.035, 900 + i * 420, i * 0.5); [523, 587, 784, 880, 1175, 1568].forEach((f, i) => this.tone(f, f, 1.4, 0.02, "sine", i * 0.17)); break;
      case "toll": [[1, 5.5, 0.07], [2, 4.2, 0.06], [2.4, 3.4, 0.045], [3, 2.6, 0.03], [4.5, 1.6, 0.02], [5.35, 1, 0.016]].forEach(([k, d, v]) => this.tone(146.8 * k, 146.3 * k, d, v, "sine")); this.hiss(0.04, 0.07, 2600); break;
      case "answer": [[1, 4, 0.016], [2, 3, 0.012], [2.4, 2.2, 0.009]].forEach(([k, d, v]) => this.tone(196 * k, 195.5 * k, d, v, "sine")); this.tone(330, 494, 0.7, 0.011, "sine", 1.5); this.tone(494, 392, 1.1, 0.011, "sine", 2.15); break;
      case "owl": this.tone(392, 370, 0.34, 0.045, "sine"); [0.5, 0.68].forEach((d) => this.tone(330, 318, 0.13, 0.04, "sine", d)); this.tone(392, 349, 0.7, 0.045, "sine", 0.86); break;
      case "lens": this.tone(900 * r, 1250, 0.05, 0.02, "square"); this.tone(1250 * r, 1600, 0.05, 0.018, "square", 0.08); this.hiss(0.12, 0.03, 3000, 0.02); break;
      case "star": this.tone(1568, 1568, 0.5, 0.016, "sine"); this.tone(2349, 2349, 0.7, 0.012, "sine", 0.08); break;
      case "feat": [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.5, 0.02, "sine", i * 0.11)); break;
      case "crackle": for (let i = 0; i < 6; i++) this.hiss(0.03, 0.05 + Math.random() * 0.05, 2200 + Math.random() * 2600, i * 0.09 + Math.random() * 0.07); this.hiss(0.6, 0.02, 500); break;
      case "snow": for (let i = 0; i < 5; i++) this.hiss(0.09, 0.05, 2600 + i * 180, i * 0.13); break;
      case "thump": this.tone(120 * r, 55, 0.13, 0.1, "sine"); this.hiss(0.12, 0.06, 1600); break;
      case "cork": this.tone(300 * r, 1150, 0.07, 0.07, "sine"); this.hiss(0.05, 0.05, 2600, 0.05); [900, 700].forEach((f, i) => this.tone(f * r, f * 1.4, 0.06, 0.015, "sine", 0.16 + i * 0.1)); break;
      case "sip": this.hiss(0.18, 0.04, 2600); this.tone(520 * r, 780, 0.12, 0.012, "sine", 0.03); this.tone(330, 247, 0.4, 0.018, "sine", 0.34); break;
      case "beacon": this.tone(90, 180, 0.7, 0.07, "sawtooth"); this.tone(1200, 1100, 0.03, 0.06, "square"); this.tone(360, 366, 1.6, 0.02, "sine", 0.4); this.hiss(0.6, 0.03, 700, 0.1); break;
      case "horn": this.tone(147, 145, 1.5, 0.028, "sawtooth"); this.tone(220, 218, 1.5, 0.016, "triangle"); this.tone(147, 145, 0.7, 0.024, "sawtooth", 1.8); break;
      case "brew": for (let i = 0; i < 7; i++) this.tone((180 + Math.random() * 260) * r, 520 + Math.random() * 300, 0.09, 0.03, "sine", i * 0.11); this.tone(660, 1320, 0.5, 0.018, "triangle", 0.7); break;
      case "ghost": this.tone(587, 580, 0.9, 0.016, "sine"); this.tone(740, 733, 1.1, 0.014, "sine", 0.16); this.tone(880, 872, 1.3, 0.012, "sine", 0.34); break;
      default:
        if (cue.startsWith("c:")) this.tell(cue.slice(2));
        else if (cue.startsWith("s:")) STRAY_SOUNDS[cue.slice(2)]?.(this.synth, r);
        else if (cue.startsWith("lamp:")) { const f = [262, 294, 330, 392, 440, 523, 587, 659, 784][Number(cue.slice(5))] ?? 523; this.hiss(0.16, 0.05, 1400); this.tone(f, f, 1.6, 0.035, "sine", 0.05); this.tone(f * 2, f * 2, 0.9, 0.014, "sine", 0.07); }
        else if (cue.startsWith("note:") || cue.startsWith("echo:")) { const far = cue[0] === "e", f = [262, 294, 330, 392, 440, 523, 587][Number(cue.slice(5))] ?? 440, v = far ? 0.3 : 1; this.tone(f * 0.98, f, 0.5, 0.05 * v, "sine", far ? 0.06 : 0); this.tone(f * 2, f * 2.01, 0.22, 0.018 * v, "triangle", far ? 0.06 : 0); if (far) this.tone(f, f * 0.995, 0.8, 0.009, "sine", 0.32); else this.tone(150, 320, 0.09, 0.05, "sine"); }
        break;
      case "end": [294, 247, 196, 147].forEach((f, i) => this.tone(f, f * 0.85, 0.4, 0.05, "triangle", i * 0.1)); break;
    }
  }
  private shelf: Shelf | null = null;
  private echo: Echo | null = null;
  /** How loud the next small cue is, 1 as written: whoever plays it sets it and puts it back (game/ears). */
  soft = 1;
  private crowd = 0; private crowdT = 0;
  /** A cue of core/cues: from the shelf where there is one, painted live otherwise. */
  private tell(name: string) {
    const t = told(name), c = this.ctx!, now = c.currentTime; if (!t || !this.noise) return;
    // Where many fall at once each is a little softer: a street that is cleared is one large sound, not thirty.
    let vol = t.vol; if (t.small) { this.crowd = this.crowd * Math.exp((this.crowdT - now) / 0.4) + 1; this.crowdT = now; vol /= 1 + 0.28 * (this.crowd - 1); }
    const out = c.createGain(); out.gain.value = vol * this.soft; out.connect(this.sink ?? this.sfx!);
    const pen = new Pen({ ctx: c, out, noise: this.noise }, now), take = t.shelf?.(), b = take && this.shelf?.get(take.name);
    if (b) this.spin(b, out, take.rate); else t.make(pen);
    t.under?.(pen);
  }
  private spin(b: Baked, to: AudioNode, rate = 1) { const c = this.ctx!, s = c.createBufferSource(), g = c.createGain(); s.buffer = b.buf; s.playbackRate.value = rate; g.gain.value = b.gain; s.connect(g); g.connect(to); s.start(c.currentTime); }
  // ---------------------------------------------------------------- music
  // Drum & bass, all synthesised (owner 26.10.: "hype, drum and bass"). Night: 172 BPM two-step in A minor, a
  // breakbeat with ghost snares, a detuned Reese bass through the drive, a soft sine pad and a plucked arpeggio
  // that come in as the fight heats up (intensity 0..1). Boss: 176 BPM neuro, a wobbling distorted Reese, extra
  // kicks and crashes. Set `bossMode` while a boss lives; the switch waits for the next bar.
  bossMode = false;
  private track: "night" | "boss" = "night";
  private bus: GainNode | null = null;
  private drive: WaveShaperNode | null = null;
  private musicBus() {
    if (!this.bus) {
      const c = this.ctx!;
      this.bus = c.createGain();
      this.bus.gain.value = 1.05; // loud enough to carry the fight (mixed to about -1 dB peaks)
      this.bus.connect(this.mus!);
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
  // Recorded tracks (owner 26.10.: "use this as the song"). The night track loops through the music bus; while a
  // boss lives the synthesised boss track takes over. Files sit in public/music, loaded from the build's base path
  // (a page-relative URL broke when the playtest was opened without a trailing slash).
  private files = new Map<string, AudioBuffer | "loading">();
  private filePlaying: { name: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private fileTrack(name: string) {
    const hit = this.files.get(name);
    if (hit || !this.ctx) return hit === "loading" ? null : hit ?? null;
    this.files.set(name, "loading");
    fetch(`${import.meta.env.BASE_URL}music/${name}.mp3`).then((r) => r.arrayBuffer()).then((b) => this.ctx!.decodeAudioData(b))
      .then((buf) => this.files.set(name, buf)).catch(() => this.files.delete(name));
    return null;
  }
  private playFile(name: string | null) {
    const c = this.ctx!;
    if (this.filePlaying && this.filePlaying.name !== name) {
      const { src, gain } = this.filePlaying;
      gain.gain.setTargetAtTime(0, c.currentTime, 0.3); src.stop(c.currentTime + 1.5);
      this.filePlaying = null;
    }
    if (!name || this.filePlaying) return;
    const buf = this.fileTrack(name);
    if (!buf) return;
    const src = c.createBufferSource(), gain = c.createGain();
    src.buffer = buf; src.loop = true;
    gain.gain.setValueAtTime(0, c.currentTime); gain.gain.linearRampToValueAtTime(0.75, c.currentTime + 1.2);
    src.connect(gain); gain.connect(this.room()); src.start();
    this.filePlaying = { name, src, gain };
  }
  // ---------------------------------------------------------------- the place and the mood
  // The owner's song stays the song; it only sounds further away when the fight stops for a card, a menu or an open
  // door, and clears up again with the next step. `mood` 0..1 = how open it is.
  mood = 1;
  private air: BiquadFilterNode | null = null;
  private room() {
    if (!this.air) { this.air = this.ctx!.createBiquadFilter(); this.air.type = "lowpass"; this.air.frequency.value = 20000; this.air.Q.value = 0.4; this.air.connect(this.mus!); }
    return this.air;
  }
  // Ambience under everything: a far city hum, rain on the street, or dripping tunnels. Quiet, and on the effects slider.
  private layers = new Map<string, GainNode>();
  private long: AudioBuffer | null = null;
  private nextDrip = 0;
  private voices = new Map<string, BiquadFilterNode>(); // the filter of each layer, for those that move it
  private layer(name: string, type: BiquadFilterType, freq: number, q: number) {
    let g = this.layers.get(name);
    if (!g) {
      const c = this.ctx!;
      if (!this.long) {
        this.long = c.createBuffer(1, c.sampleRate * 5, c.sampleRate);
        const d = this.long.getChannelData(0), n = d.length, fade = c.sampleRate / 2;
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * Math.sqrt(k) + d[n - fade + i] * Math.sqrt(1 - k); } // no seam in the loop
      }
      const s = c.createBufferSource(), f = c.createBiquadFilter(); g = c.createGain();
      s.buffer = this.long; s.loop = true; s.loopEnd = 4.5; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.sfx!); s.start(0, Math.random() * 4);
      this.layers.set(name, g); this.voices.set(name, f);
    }
    return g;
  }
  private nextTick = 0; private tocks = 0;
  ambience(place: "city" | "depths" | "tower" | "town" | null, sky: string) {
    if (!this.ctx || this.ctx.state !== "running") return;
    if (place) this.echo?.go(place === "city" ? "street" : place);
    const t = this.ctx.currentTime, on = this.enabled;
    const want: [string, BiquadFilterType, number, number, number][] = [
      ["hum", "lowpass", 150, 0.6, place === "city" ? 0.05 : place === "town" ? 0.035 * this.wet : 0],
      ["rain", "bandpass", 3200, 0.35, place && place !== "depths" && sky === "rain" ? 0.022 * (place === "town" ? this.wet : 1) : 0],
      ["tunnel", "lowpass", 95, 1.4, place === "depths" ? 0.11 : 0],
      ["water", "bandpass", 620, 0.8, place === "depths" ? 0.012 : 0],
      ["works", "lowpass", 72, 2.2, place === "tower" ? 0.12 : 0],
      ["draught", "bandpass", 410, 1.6, place === "tower" ? 0.009 : 0],
    ];
    for (const [n, type, f, q, v] of want) if ((v && on) || this.layers.has(n)) this.layer(n, type, f, q).gain.setTargetAtTime(on ? v : 0, t, 0.8);
    if (on && place === "tower" && t > this.nextTick) { // the great escapement: a dry tick and a hollow tock, once a second, with the stone answering
      this.nextTick = t + (t - this.nextTick > 1 ? 0 : this.nextTick - t) + 0.5; this.tocks++; const low = this.tocks & 1;
      this.hiss(0.018, low ? 0.014 : 0.02, low ? 1500 : 2600); this.tone(low ? 310 : 470, low ? 250 : 400, 0.05, 0.02, "triangle"); this.tone(low ? 155 : 235, low ? 140 : 215, 0.16, 0.008, "sine", 0.05);
    }
    if (on && place === "depths" && t > this.nextDrip) {
      this.nextDrip = t + 0.8 + Math.random() * 3.2;
      const f = 700 + Math.random() * 900;
      for (let i = 0; i < 4; i++) this.tone(f, f * 1.7, 0.07, 0.016 * 0.42 ** i, "sine", i * 0.19); // a drop and its echoes
    }
  }
  // The wheels under the skateboard: a rumble whose pitch follows the speed (0..1), clicks of the paving, or steel under
  // steel on a rail. ground: 0 smooth, 1 planks, 2 gravel, 3 soft, 4 ice, 5 rail. It has to be called every frame: each
  // call only buys the next moment, so a window, a hidden tab or the mute button silences it by itself.
  private wheels: { low: BiquadFilterNode; high: BiquadFilterNode; lg: GainNode; hg: GainNode } | null = null;
  private nextSeam = 0;
  roll(v: number, ground: number) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const on = this.enabled && v > 0.03; if (!on && !this.wheels) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.wheels) {
      const voice = (name: string, type: BiquadFilterType, f: number, q: number) => { const g = this.layer(name, type, f, q); return { g, f: this.voices.get(name)! }; };
      const a = voice("wheels", "bandpass", 200, 1.1), b = voice("wheels2", "bandpass", 1600, 1.6); this.wheels = { low: a.f, high: b.f, lg: a.g, hg: b.g };
    }
    const w = this.wheels, k = Math.min(1.1, v), rail = ground === 5, soft = ground === 3, ice = ground === 4;
    w.low.frequency.setTargetAtTime(rail ? 700 + k * 500 : (soft ? 110 : 150) + k * (soft ? 160 : 330), t, 0.05); w.high.frequency.setTargetAtTime(rail ? 3600 + k * 1600 : ice ? 5200 : ground === 2 ? 2600 : 900 + k * 1700, t, 0.05);
    const lo = on ? (rail ? 0.1 : ice ? 0.02 : 0.05 + k * 0.2) * (soft ? 0.8 : 1) : 0, hi = on ? (rail ? 0.12 : ice ? 0.05 * k : ground === 2 ? 0.1 * k : soft ? 0.03 * k : 0.012 + k * k * 0.045) : 0;
    for (const [g, x] of [[w.lg, lo], [w.hg, hi]] as [GainNode, number][]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(x, t, 0.04); if (x) g.gain.setTargetAtTime(0, t + 0.14, 0.05); }
    // The seams between the slabs, closer together the faster it goes.
    if (on && ground < 2 && t > this.nextSeam) { this.nextSeam = t + (ground === 1 ? 0.07 : 0.16) / Math.max(0.2, k) * (0.85 + Math.random() * 0.3); this.tone(190 + k * 70, 80, 0.03, 0.02 + k * 0.026, "square"); }
  }
  // A pirate radio somewhere near: a bad speaker that crackles, and a voice in it that never says a clear word. Called every
  // frame like the wheels, so it falls silent by itself. near: 0..1, voice: which of the three stations.
  private nextWord = 0; private word = 0;
  radio(near: number, side: number, voice: number) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const on = this.enabled && near > 0.03; if (!on && !this.layers.has("air")) return;
    const t = this.ctx.currentTime, g = this.layer("air", "bandpass", 2100, 2.4).gain; g.cancelScheduledValues(t); g.setTargetAtTime(on ? 0.016 * near : 0, t, 0.08); if (on) g.setTargetAtTime(0, t + 0.2, 0.08);
    if (!on || t < this.nextWord) return;
    const k = this.word++ % 11, f = [92, 138, 205][voice] * (0.88 + Math.random() * 0.26), pace = [0.19, 0.15, 0.1][voice], v = 0.03 * near; this.nextWord = t + (k === 10 ? 0.7 : k === 5 ? pace * 2 : pace); this.sink = this.place(side);
    if (k === 10) { this.hiss(0.16, v * 0.9, 3200); return; }
    this.tone(f, f * (k % 3 ? 0.86 : 1.2), pace * 0.8, v, "sawtooth"); this.tone(f * (k % 2 ? 7 : 5), f * (k % 2 ? 5 : 8), pace * 0.6, v * 0.35, "square"); if (k % 4 === 1) this.hiss(0.04, v * 0.8, 4200);
  }
  stopMusic() { if (this.ctx && this.filePlaying) this.playFile(null); }
  tickMusic() {
    if (!this.enabled || !this.music || !this.ctx || this.ctx.state !== "running") { this.stopMusic(); return; }
    const c = this.ctx;
    // Owner 26.10.: only the owner's song, night and boss alike; nothing plays until it has loaded.
    // (The synthesised tracks below stay in the code but are no longer used.)
    this.playFile("night");
    this.room().frequency.setTargetAtTime(500 * 40 ** Math.max(0, Math.min(1, this.mood)), c.currentTime, 0.12);
    return;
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
    const step = 60 / 172 / 4, hot = this.intensity;
    // Am - F - C - G, Reese roots an octave below.
    const root = [55, 43.65, 65.41, 49][bar];
    // Two-step break: kick 1 and the "and" of 3, snare 2 and 4, ghost snares, rolling hats.
    if (s === 0 || s === 10) this.kick(d, 0.42);
    if (s === 4 || s === 12) { this.drum(d, 0.18, 0.2, 1900); this.drum(d, 0.07, 0.1, 6500); }
    if (s === 7 || s === 15 || (s === 9 && bar % 2)) this.drum(d, 0.05, 0.05, 2200);
    if (s % 2 === 1 || hot > 0.4) this.drum(d, 0.025, 0.03 + hot * 0.02, 9500);
    if (s === 14) this.drum(d, 0.12, 0.04, 8000);
    // Reese: a long note on the one, rhythmic stabs on 6 and 11, filter opening with the heat.
    if (s === 0) this.note(root, step * 5.5, 0.16, d, "sawtooth", 500 + hot * 900, { detune: 14, drive: true });
    if (s === 6 || s === 11) this.note(root * (s === 11 ? 1.5 : 1), step * 2.5, 0.13, d, "sawtooth", 700 + hot * 900, { detune: 14, drive: true });
    // Soft sine pad underneath (no brass: owner 26.10.), a plucked arpeggio once the fight heats up.
    if (s === 0) for (const k of [4, 4.757, 5.993]) this.note(root * k, step * 15, 0.012, d, "sine", 900);
    if (hot > 0.3 && s % 2 === 0) { const arp = [8, 9.51, 11.99, 9.51][(s / 2) % 4]; this.note(root * arp, step * 0.9, 0.03, d, "triangle", 4000); }
    if (hot > 0.6 && (s === 3 || s === 11)) this.note(root * 16, step * 0.6, 0.02, d, "triangle", 5000, { glide: 1.5 });
    return step;
  }
  // One track per boss (owner 26.10.: "every boss has its own epic fight track"). Same drum & bass engine,
  // its own tempo, key, groove and lead voice. `bossTheme` picks one; unknown bosses use the last.
  bossTheme = "gatorking";
  private bossStep(s: number, bar: number, d: number) {
    const T = BOSS_TRACKS[this.bossTheme] ?? BOSS_TRACKS.gatorking;
    const step = 60 / T.bpm / 4, root = T.roots[bar];
    if (T.kicks.includes(s) || (s === 13 && bar % 2)) this.kick(d, 0.46);
    if (s === 4 || s === 12) { this.drum(d, 0.22, 0.24, 1700); this.drum(d, 0.09, 0.12, 7000); }
    if (s === 7 || s === 15) this.drum(d, 0.05, 0.07, 2400);
    this.drum(d, 0.02, 0.035, 10500);
    if (s === 0 && bar === 0) this.drum(d, 0.9, 0.08, 6000); // crash
    // Reese bass; the filter pattern gives each boss its growl.
    if (s % 2 === 0) this.note(root * (s === 8 ? 1.5 : 1), step * 2.2, 0.17, d, "sawtooth", T.wobble[s / 2], { detune: 18, drive: true });
    // Leads are short and percussive, never brassy (owner 26.10.: "the trumpet is awful").
    if (T.stabs.includes(s)) this.note(root * 8, step * 0.7, 0.03, d, "triangle", 4500, { glide: 2 }); // pluck hit
    const lead = T.lead;
    if (lead === "laser" && bar % 2 === 1 && s % 4 === 2) this.note(root * 32, step * 1.6, 0.03, d, "sine", 6000, { glide: 0.25 });
    if (lead === "police" && s % 8 === 0) this.note(root * (bar % 2 ? 24 : 20), step * 6, 0.022, d, "triangle", 3000, { glide: bar % 2 ? 0.84 : 1.19 });
    if (lead === "squeak" && (s === 2 || s === 5 || s === 9 || s === 14)) this.note(root * [32, 38, 36, 43][(s + bar) % 4], step * 0.6, 0.025, d, "triangle", 6000, { glide: 1.25 });
    if (lead === "pluck" && s % 2 === 1 && bar % 2 === 0) this.note(root * [16, 19.03, 23.97, 19.03][((s - 1) / 2) % 4], step * 0.8, 0.03, d, "triangle", 5000);
    return step;
  }
}

type BossTrack = { bpm: number; roots: number[]; kicks: number[]; wobble: number[]; stabs: number[]; chord: number[]; stabWave: OscillatorType; lead: "laser" | "police" | "squeak" | "pluck" };
const BOSS_TRACKS: Record<string, BossTrack> = {
  // Big Cheese: bouncy C minor, squeaky rat lead, wobble that chatters.
  ratking: { bpm: 174, roots: [32.7, 25.96, 38.89, 49], kicks: [0, 10, 6], wobble: [400, 2400, 400, 2400, 600, 2800, 400, 3000], stabs: [3, 11], chord: [], stabWave: "triangle", lead: "squeak" },
  // The Dogcatcher: E minor, police two-tone over a rolling bass.
  dogcatcher: { bpm: 172, roots: [41.2, 32.7, 49, 46.25], kicks: [0, 10, 3], wobble: [600, 900, 1400, 2000, 600, 900, 1600, 2600], stabs: [0, 8], chord: [], stabWave: "triangle", lead: "police" },
  // Chairman Fatcat: F minor, a sly plucked line over a swaggering push.
  fatcat: { bpm: 170, roots: [43.65, 34.65, 51.91, 49], kicks: [0, 10, 14], wobble: [300, 500, 1800, 500, 300, 2200, 500, 2600], stabs: [6], chord: [], stabWave: "triangle", lead: "pluck" },
  // Gnasher: D phrygian neuro, the heaviest wobble and falling laser zaps.
  gatorking: { bpm: 176, roots: [36.71, 29.14, 49, 55], kicks: [0, 10, 3], wobble: [300, 1800, 700, 2600, 400, 2200, 900, 3000], stabs: [0, 6], chord: [], stabWave: "triangle", lead: "laser" },
  // Mother Murk: C sharp locrian, slow for the genre, a wet filter that opens like something breathing.
  broodmother: { bpm: 164, roots: [34.65, 36.71, 34.65, 49], kicks: [0, 10, 11], wobble: [200, 350, 700, 1400, 2600, 1400, 700, 350], stabs: [3, 6], chord: [], stabWave: "triangle", lead: "laser" },
  // Perpetua: B minor at the pace of a very old clock, plucked like a comb, the filter going round once a bar.
  winder: { bpm: 156, roots: [30.87, 36.71, 27.5, 46.25], kicks: [0, 4, 8, 12], wobble: [300, 500, 800, 1300, 2000, 1300, 800, 500], stabs: [4, 12], chord: [], stabWave: "triangle", lead: "pluck" },
};
