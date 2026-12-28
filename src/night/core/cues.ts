// The big moments and the voices of the night. core/audio plays them under names that begin with "c:"
//   c:ult:<fighter>   c:boss:<keeper>  c:turn:<keeper>  c:stand:<keeper>  c:fell:<keeper>
//   c:wind:<enemy>    c:fall:<enemy>   both with ":e" behind them for an elite
//   c:step:<ground>
//   c:vancome c:vandoor c:vanshut c:vango, and the same for a lift
//   c:wave c:ready c:ascend c:rival c:awake c:trophy c:region c:quarter c:room c:pact c:due c:duck
// Every recipe is painted with the instruments of core/pen. Which one is heard, and which of its variants, never touches
// the dice of a run: the only chance in here is the engine's own.
import type { ClassId, EnemyKind } from "../data/content";
import { tollOf } from "../data/lore";
import type { Order } from "./bake";
import { AIR_CUES, OWN_CUES } from "./aircues";
import { SPARE } from "./abilitycues";
import { Pen, type Vowel } from "./pen";

/** k: pitch, 1 as written; v: which variant. */
type Make = (p: Pen, k: number, v: number) => void;
/** How loud the whole thing is, and what it is made of. */
type Def = [vol: number, make: Make];

// ---------------------------------------------------------------- the twelve ultimates
// The cut of light opens in the first moment, so each begins with a blow and then says who it is.
const blow = (p: Pen, vol: number, from = 130, to = 40, dur = 0.5) => { p.drum(0, vol, from, to, dur, 0.4); p.air({ dur: dur * 0.8, vol: vol * 0.35, f: [1800, 260], q: 0.5 }); };
const shutter = (p: Pen, at: number, vol: number) => { p.air({ at, dur: 0.018, vol, f: [5200, 3800], q: 1.2 }); p.tone({ at, dur: 0.03, vol: vol * 0.5, hz: [1900, 900], type: "square" }); p.air({ at: at + 0.045, dur: 0.022, vol: vol * 0.8, f: [3600, 2600], q: 1.2 }); };
const bark = (p: Pen, at: number, hz: number, vol: number, size = 1) => { p.throat({ at, dur: 0.13, vol, a: 0.008, hold: 0.3, hz: [hz * 0.9, hz * 1.25, hz * 0.6], say: ["o", "a", "o"], size, rough: 0.5, rate: 58, breath: 0.5 }); p.air({ at, dur: 0.05, vol: vol * 0.5, f: [1500 * size, 700 * size], q: 0.9 }); };
const ULT: Record<ClassId, Def> = {
  // Flash Mob: the flash goes off, the whole street takes pictures, and the capacitor sings itself full again.
  cat: [0.95, (p) => { p.drum(0, 0.16, 190, 48, 0.28, 0.2); p.air({ dur: 0.55, vol: 0.13, f: [9000, 1500], q: 0.35 }); p.air({ dur: 0.07, vol: 0.2, f: [3200, 2400], q: 0.5 }); [0.12, 0.27, 0.36, 0.5, 0.57, 0.71, 0.86].forEach((d, i) => shutter(p, d + p.r(0, 0.03), 0.075 - i * 0.005)); p.tone({ at: 0.12, dur: 1.05, vol: 0.02, a: 0.5, hold: 0.7, hz: [1300, 3600, 7400] }); p.tone({ at: 0.12, dur: 1.05, vol: 0.012, a: 0.5, hold: 0.7, hz: [1960, 5400, 11000] }); p.metal({ at: 1.17, dur: 0.4, vol: 0.02, hz: 3700, parts: [1, 1.5] }); }],
  // Ronin Storm: steel leaves the sheath, one skin drum, three cuts, wind.
  bear: [0.85, (p) => { p.drum(0, 0.2, 105, 52, 0.7, 0.3); p.air({ dur: 0.34, vol: 0.1, a: 0.24, f: [2200, 9500], q: 1.6 }); p.metal({ at: 0.26, dur: 1.3, vol: 0.028, hz: 2140, parts: [1, 1.51, 2.12, 3.4] }); p.air({ dur: 1.5, vol: 0.06, a: 0.7, f: [260, 640, 300], q: 3 }); [0.56, 0.72, 0.84].forEach((at, i) => { p.air({ at, dur: 0.16, vol: 0.13, a: 0.03, f: [7600 - i * 900, 1300], q: 1.1 }); p.metal({ at: at + 0.03, dur: 0.24, vol: 0.016, hz: 3000 + i * 420, parts: [1, 1.6] }); }); p.drum(0.98, 0.17, 105, 50, 0.6, 0.4); }],
  // Hellgate: the gate swings open, and what is behind it sings.
  devil: [0.84, (p) => { p.drum(0, 0.24, 78, 28, 0.9, 0.3); p.tone({ dur: 0.7, vol: 0.05, a: 0.1, hz: [66, 49, 58], type: "sawtooth", cut: [240, 900, 300], q: 5, dirt: 2, trem: [0.6, 19, 11] }); [73.4, 77.8, 110, 155.6].forEach((hz, i) => p.throat({ at: 0.12 + i * 0.04, dur: 1.75, vol: 0.05, a: 0.4, hold: 0.4, hz: [hz, hz * 1.01], say: ["o", "a", "u"], vib: [hz * 0.012, 5 + i * 0.4], size: 0.9 })); p.air({ dur: 1.7, vol: 0.1, a: 0.35, type: "lowpass", f: [260, 1500, 300], q: 0.8, trem: [0.4, 9, 13] }); [0.45, 0.8, 1.1].forEach((at, i) => { p.tone({ at, dur: 0.42, vol: 0.022, a: 0.12, hz: [2300 - i * 300, 520], type: "triangle" }); p.air({ at, dur: 0.42, vol: 0.04, a: 0.25, f: [3000, 700], q: 1.2 }); }); }],
  // Mic Drop: a thump and a squeal, the record is pulled back, and the floor goes away under it.
  frog: [0.86, (p) => { p.drum(0, 0.2, 150, 44, 0.3, 0.6); p.tone({ at: 0.03, dur: 0.34, vol: 0.016, a: 0.06, hold: 0.5, hz: [2850, 3060, 2990], vib: [24, 11] }); p.tone({ at: 0.1, dur: 0.11, vol: 0.05, hz: [950, 260], type: "sawtooth", cut: [2600, 1200] }); p.tone({ at: 0.22, dur: 0.1, vol: 0.05, hz: [280, 1150], type: "sawtooth", cut: [1200, 3000] }); [[0.36, 0.24], [0.74, 0.2], [1.14, 0.2]].forEach(([at, v], i) => { p.tone({ at, dur: 0.4 + i * 0.1, vol: v, a: 0.004, hz: [128, 46, 34] }); p.tone({ at, dur: 0.36, vol: 0.05, hz: [110, 55], type: "sawtooth", cut: [320, 1500, 200], q: 6, trem: [0.7, 13, 7] }); }); }],
  // Duck Nuke: an order from a very large duck, then the long fall. It lands when the telegraph says so.
  bunny: [1.24, (p) => { p.drum(0, 0.12, 120, 50, 0.3, 0.3); quack(p, 0.02, 150, 0.13); quack(p, 0.25, 132, 0.15); p.tone({ at: 0.5, dur: 0.85, vol: 0.035, a: 0.05, hold: 0.8, hz: [2700, 1900, 460], vib: [30, 8] }); p.air({ at: 0.5, dur: 0.85, vol: 0.05, a: 0.7, f: [500, 2600], q: 1 }); [0, 0.05, 0.12].forEach((d, i) => p.metal({ at: 1.36 + d, dur: 0.5, vol: 0.014, hz: 2900 + i * 640, parts: [1, 1.7] })); }],
  // Juggernaut: a bolt goes home, the servo spins up through its gears, the barrels turn.
  robot: [1.14, (p) => { clank(p, 0, 260, 0.1); p.drum(0, 0.16, 130, 48, 0.3, 0.3); p.tone({ at: 0.05, dur: 0.95, vol: 0.055, a: 0.08, hold: 0.8, hz: [58, 130, 120, 290, 270, 560], type: "sawtooth", cut: [500, 1200, 3200], q: 3, dirt: 1.4, trem: [0.5, 16, 46] }); for (let i = 0, at = 0.1; i < 11; i++, at += 0.13 * 0.86 ** i) p.air({ at, dur: 0.02, vol: 0.09, f: [2600, 1900], q: 2.4 }); clank(p, 0.98, 430, 0.1); p.air({ at: 1, dur: 0.4, vol: 0.05, f: [6500, 3000], q: 0.5 }); p.tone({ at: 1, dur: 0.6, vol: 0.05, a: 0.02, hold: 0.5, hz: [560, 540], type: "triangle", trem: [0.9, 38] }); }],
  // Who Let The Dogs Out: two barks, a howl, an answer from further off, and then the paws.
  dog: [1, (p) => { p.drum(0, 0.12, 130, 55, 0.25, 0.3); bark(p, 0, 330, 0.16); bark(p, 0.17, 370, 0.16); p.throat({ at: 0.42, dur: 1.1, vol: 0.085, a: 0.12, hold: 0.6, hz: [290, 560, 610, 590, 430], say: ["u", "o", "u"], size: 1, vib: [7, 6] }); p.throat({ at: 0.68, dur: 1.05, vol: 0.045, a: 0.14, hold: 0.6, hz: [240, 450, 470, 330], say: ["u", "o", "u"], size: 0.85, vib: [6, 5.2] }); for (let i = 0; i < 14; i++) p.drum(0.7 + i * 0.065, 0.02 + i * 0.004, 150 + p.r(-20, 20), 75, 0.05, 0.6); }],
  // Lights Out: the breaker falls, the whole street winds down, somebody whispers, a blade.
  human: [1, (p) => { p.drum(0, 0.2, 170, 46, 0.24, 0.5); p.metal({ dur: 0.2, vol: 0.04, hz: 240, parts: [1, 2.3, 3.9] }); p.tone({ at: 0.03, dur: 0.95, vol: 0.07, hold: 0.35, hz: [240, 120, 34], type: "sawtooth", cut: [2200, 500, 90], q: 2 }); p.air({ at: 0.35, dur: 0.75, vol: 0.05, a: 0.55, f: [2400, 5600, 3000], q: 3.5, trem: [0.6, 8, 14] }); [0.72, 0.9].forEach((at, i) => p.drum(at, 0.15 - i * 0.04, 72, 42, 0.18, 0)); p.metal({ at: 1.1, dur: 0.9, vol: 0.026, hz: 3350, parts: [1, 1.52, 2.2] }); p.air({ at: 1.07, dur: 0.14, vol: 0.09, a: 0.04, f: [8800, 3200], q: 1.4 }); }],
  // Inferno Dive: two strokes of large wings, the roar on the way up, the whistle on the way down.
  dragon: [0.86, (p) => { [0, 0.33, 0.62].forEach((at, i) => { p.air({ at, dur: 0.34, vol: 0.24 - i * 0.03, a: 0.09, type: "lowpass", f: [170, 780, 130], q: 0.9 }); p.drum(at + 0.05, 0.12, 80, 42, 0.24, 0); }); p.throat({ at: 0.1, dur: 0.95, vol: 0.15, a: 0.06, hold: 0.55, hz: [150, 215, 190, 88], say: ["o", "a", "o"], size: 0.7, rough: 0.8, rate: 36, breath: 0.5, dirt: 1.5 }); p.air({ at: 0.9, dur: 0.42, vol: 0.13, a: 0.36, f: [700, 4200], q: 1.3 }); p.tone({ at: 0.92, dur: 0.4, vol: 0.025, a: 0.1, hold: 0.7, hz: [1900, 620], type: "triangle" }); }],
  // Night of the Dead: one stroke for them, the pavement gives, and they are not in a good mood.
  zombie: [1.24, (p) => { p.bell(0, 110, 0.055, 1.7, 0.5); p.drum(0, 0.14, 75, 36, 0.5, 0); p.grains(0.08, 0.8, 16, 0.14, 260, 1100, 0.05); p.air({ at: 0.05, dur: 1, vol: 0.08, a: 0.2, type: "lowpass", f: [160, 420, 120], q: 1 }); [[0.18, 96, 0.8], [0.42, 122, 0.95], [0.66, 72, 0.65], [0.9, 108, 0.85]].forEach(([at, hz, size], i) => p.throat({ at, dur: 0.85, vol: 0.075, a: 0.16, hold: 0.5, hz: [hz * 0.9, hz * 1.12, hz * 0.74], say: i & 1 ? ["m", "o", "u"] : ["u", "a", "m"], size, rough: 0.35, rate: 19 + i * 3, breath: 0.35, vib: [hz * 0.03, 4.4] })); }],
  // Frenzy: the bell of the ring, breath through the nose, a bellow, and feet.
  bull: [0.86, (p) => { [0, 0.16].forEach((at) => p.metal({ at, dur: 0.9, vol: 0.045, hz: 1180, parts: [1, 1.48, 2.52, 3.9] })); p.drum(0, 0.16, 120, 46, 0.35, 0.3); [0.3, 0.5].forEach((at) => p.air({ at, dur: 0.15, vol: 0.13, a: 0.03, f: [1300, 620], q: 0.8 })); p.throat({ at: 0.62, dur: 0.85, vol: 0.15, a: 0.05, hold: 0.55, hz: [108, 172, 160, 84], say: ["u", "a", "o"], size: 0.72, rough: 0.7, rate: 27, breath: 0.35, dirt: 1.8 }); for (let i = 0, at = 0.4; i < 8; i++, at += 0.24 * 0.84 ** i) p.drum(at, 0.1 + i * 0.008, 110, 50, 0.13, 0.7); }],
  // Event Horizon: everything the street has is drawn down into one note, and the note goes out.
  alien: [0.97, (p) => { p.drum(0, 0.14, 90, 30, 0.5, 0.1); [220, 330, 494, 740, 1108, 1660].forEach((hz, i) => p.tone({ at: 0.02 * i, dur: 1.38 - 0.02 * i, vol: 0.036 - i * 0.004, a: 0.25, hold: 0.8, hz: [hz, hz * 0.94, hz * 0.6, 52 + i], trem: [0.5, 5, 7, 24] })); p.air({ dur: 1.38, vol: 0.1, a: 1.2, f: [6500, 2600, 160], q: 1.6 }); p.drum(1.4, 0.26, 62, 22, 0.7, 0.2); p.tone({ at: 1.42, dur: 0.8, vol: 0.008, a: 0.01, hz: [3520, 3500], vib: [9, 5] }); }],
};
function quack(p: Pen, at: number, hz: number, vol: number) { p.throat({ at, dur: 0.22, vol, a: 0.012, hold: 0.4, hz: [hz * 1.1, hz * 1.35, hz * 0.86], say: ["e", "a", "o"], size: 0.72, rough: 0.55, rate: 62, dirt: 1.6 }); }
function clank(p: Pen, at: number, hz: number, vol: number) { p.metal({ at, dur: 0.34, vol: vol * 0.55, hz, parts: [1, 2.32, 3.87, 6.1], type: "triangle" }); p.air({ at, dur: 0.05, vol, f: [hz * 9, hz * 4], q: 0.7 }); }

// ---------------------------------------------------------------- the keepers
// Each has a mark (what is heard before the light falls on it) and a voice; arrival, phase two, last stand and fall are
// told with the same two, so one knows by ear who it is. `sing` bends a melody down when the singer falls.
type Say = { k: number; len: number; bend: number; rough: number };
type Keeper = { /** brings voice and mark of all twelve to one loudness */ loud: [voice: number, mark: number]; root: number; chord: number[]; mark(p: Pen, at: number, soft: number): void; voice(p: Pen, at: number, s: Say): void };
const sing = (hz: number[], s: Say) => {
  if (s.bend < 0.6) { const top = Math.max(...hz) * s.k; return [top * 0.9, top, top * 0.74, hz[hz.length - 1] * s.k * s.bend * 1.25]; } // whatever it was singing, it is a long way down now
  return hz.map((f, i) => f * s.k * s.bend ** (i / Math.max(1, hz.length - 1)));
};
const swell = (p: Pen, o: { at: number; dur: number; vol: number; hz: number[]; say: Vowel[]; size: number; rate: number; breath?: number; dirt?: number; hold?: number; vib?: [number, number]; rough: number }) => p.throat({ a: 0.05, ...o });
export const KEEPERS: Partial<Record<EnemyKind, Keeper>> = {
  // Big Cheese: dice in a cup, a wall full of rats, and a laugh that ends in a squeal.
  ratking: { loud: [1.17, 3.5], root: 65.4, chord: [1, 1.189, 1.498], mark: (p, at, v) => { p.grains(at, 0.36, 7, 0.1 * v, 1700, 3400, 0.022, 3); for (let i = 0; i < 9; i++) { const f = p.r(2100, 3300); p.tone({ at: at + 0.2 + i * 0.062, dur: 0.055, vol: (0.007 + i * 0.0025) * v, hz: [f, f * 1.25, f * 0.9], type: "triangle" }); } },
    voice: (p, at, s) => { [0, 0.13, 0.26].forEach((d, i) => swell(p, { at: at + d * s.len, dur: 0.12, vol: 0.13, hz: sing([300 + i * 36, 390 + i * 40, 260], s), say: ["e", "a"], size: 0.9, rough: 0.5 + s.rough, rate: 44 })); swell(p, { at: at + 0.41 * s.len, dur: 0.6 * s.len, vol: 0.12, hz: sing([410, 700, 640, 380], s), say: ["e", "i", "e"], size: 1, rough: 0.35 + s.rough, rate: 34 }); swell(p, { at, dur: 0.95 * s.len, vol: 0.12, hz: sing([92, 104, 66], s), say: ["o", "a", "u"], size: 0.66, rough: 0.7, rate: 24, breath: 0.4 }); } },
  // The Dogcatcher: a chain on a pole, a van door, and the siren he hears even when it is off.
  dogcatcher: { loud: [1.26, 1.27], root: 82.4, chord: [1, 1.189, 1.414], mark: (p, at, v) => { for (let i = 0; i < 8; i++) p.metal({ at: at + i * 0.075 + p.r(0, 0.02), dur: 0.12, vol: 0.02 * v, hz: p.r(1500, 2500), parts: [1, 1.7, 2.9] }); clank(p, at + 0.62, 170, 0.13 * v); },
    voice: (p, at, s) => { p.tone({ at, dur: 1.15 * s.len, vol: 0.05, a: 0.05, hold: 0.75, hz: sing([430, 890, 440, 880, 430], s), type: "sawtooth", cut: [1500, 2600, 1400], q: 1.5, trem: [0.2 + s.rough, 17] }); p.tone({ at, dur: 1.15 * s.len, vol: 0.04, a: 0.05, hold: 0.75, hz: sing([434, 896, 445, 887, 433], s), type: "triangle" }); swell(p, { at: at + 0.1, dur: 0.5 * s.len, vol: 0.13, hz: sing([112, 150, 92], s), say: ["o", "a", "o"], size: 0.86, rough: 0.5 + s.rough, rate: 28, breath: 0.4 }); p.tone({ at: at + 0.62 * s.len, dur: 0.34, vol: 0.016, a: 0.01, hold: 0.7, hz: sing([2240, 2260], s), vib: [130, 34] }); } },
  // Chairman Fatcat: money first. Then a purr the size of a car, and the word no.
  fatcat: { loud: [0.42, 1.55], root: 87.3, chord: [1, 1.189, 1.498], mark: (p, at, v) => { for (let i = 0; i < 11; i++) p.metal({ at: at + i * 0.055 + p.r(0, 0.03), dur: 0.16, vol: 0.014 * v, hz: p.r(2300, 4200), parts: [1, 1.42] }); p.metal({ at: at + 0.68, dur: 0.6, vol: 0.026 * v, hz: 2093, parts: [1, 1.5, 2.6] }); },
    voice: (p, at, s) => { swell(p, { at, dur: 1.1 * s.len, vol: 0.15, hz: sing([168, 285, 255, 196, 118], s), say: ["m", "i", "a", "u"], size: 0.72, rough: 0.28 + s.rough, rate: 31, hold: 0.6, dirt: 1.2, vib: [4, 5.5] }); p.tone({ at: at + 0.15, dur: 1.15 * s.len, vol: 0.075, a: 0.2, hold: 0.6, hz: sing([62, 66, 58], s), type: "sawtooth", cut: [260, 420, 220], trem: [0.95, 24, 21] }); } },
  // Gnasher: what comes up a drain. Bubbles, water, teeth.
  gatorking: { loud: [0.97, 1.48], root: 73.4, chord: [1, 1.059, 1.498], mark: (p, at, v) => { p.bubbles(at, 0.7, 12, 0.05 * v, 150, 420); p.air({ at, dur: 0.85, vol: 0.09 * v, a: 0.6, type: "lowpass", f: [220, 900], q: 1.5 }); },
    voice: (p, at, s) => { swell(p, { at, dur: 1.25 * s.len, vol: 0.2, hz: sing([84, 128, 112, 52], s), say: ["o", "a", "a", "u"], size: 0.6, rough: 0.9, rate: 31 + s.rough * 12, breath: 0.8, dirt: 2.2, hold: 0.5 }); p.air({ at, dur: 0.6, vol: 0.12, f: [2400, 500], q: 0.5 }); p.tone({ at, dur: 1.1 * s.len, vol: 0.1, a: 0.05, hz: sing([52, 60, 34], s), trem: [0.6, 15] }); } },
  // Duchess Coo: wings that beat faster and faster, and a coo from a throat as large as a chimney.
  pigeonqueen: { loud: [1, 1.45], root: 98, chord: [1, 1.26, 1.498], mark: (p, at, v) => { for (let i = 0, t = at; i < 9; i++, t += 0.135 * 0.88 ** i) p.air({ at: t, dur: 0.1, vol: (0.07 + i * 0.012) * v, a: 0.03, f: [1100, 420], q: 0.7 }); },
    voice: (p, at, s) => { const T = s.len; ([[0, 0.2, [250, 300]], [0.24, 0.24, [300, 360, 330]], [0.52, 0.75, [390, 350, 330, 235]]] as [number, number, number[]][]).forEach(([d, len, hz], i) => { p.tone({ at: at + d * T, dur: len * T, vol: 0.11, a: 0.03, hold: 0.55, hz: sing(hz, s), trem: [0.65 + s.rough * 0.3, 26 - i * 2] }); swell(p, { at: at + d * T, dur: len * T, vol: 0.1, hz: sing(hz.map((f) => f / 2), s), say: ["u", "o", "u"], size: 0.7, rough: 0.5 + s.rough, rate: 25 }); }); p.air({ at: at + 0.5 * T, dur: 0.8 * T, vol: 0.05, a: 0.2, f: [900, 380], q: 1.4 }); } },
  // Sergeant Silverback: fists on a chest, a shield on the street, an order without words.
  silverback: { loud: [0.88, 0.61], root: 55, chord: [1, 1.189, 1.498], mark: (p, at, v) => { for (let i = 0; i < 9; i++) p.drum(at + i * 0.088, (0.07 + i * 0.011) * v, 150 - (i & 1) * 22, 82, 0.11, 0.35); },
    voice: (p, at, s) => { [0, 0.2].forEach((d) => swell(p, { at: at + d * s.len, dur: 0.17, vol: 0.13, hz: sing([128, 158, 120], s), say: ["u", "o"], size: 0.72, rough: 0.3 + s.rough, rate: 30, breath: 0.4 })); swell(p, { at: at + 0.42 * s.len, dur: 0.85 * s.len, vol: 0.19, hz: sing([150, 238, 205, 96], s), say: ["o", "a", "a", "o"], size: 0.66, rough: 0.72, rate: 33, breath: 0.5, dirt: 2 }); clank(p, at + 0.02, 130, 0.09); } },
  // Madame Nine: nine small glasses, one for each life, and a cat that is mostly not there.
  madamenine: { loud: [0.86, 1.53], root: 116.5, chord: [1, 1.189, 1.414], mark: (p, at, v) => { [1760, 1568, 1480, 1319, 1175, 1047, 988, 880, 784].forEach((hz, i) => p.metal({ at: at + i * 0.088, dur: 0.7, vol: 0.018 * v, hz, parts: [1, 2.76], trem: [0.4, 6] })); },
    voice: (p, at, s) => { p.tone({ at, dur: 1.45 * s.len, vol: 0.06, a: 0.16, hold: 0.55, hz: sing([470, 940, 1010, 830, 410], s), type: "triangle", vib: [16 + s.rough * 40, 5.6] }); p.tone({ at: at + 0.06, dur: 1.45 * s.len, vol: 0.032, a: 0.2, hold: 0.5, hz: sing([476, 955, 1024, 842, 402], s), vib: [22, 6.3] }); swell(p, { at, dur: 1.2 * s.len, vol: 0.08, hz: sing([235, 470, 420, 205], s), say: ["m", "i", "a", "u"], size: 1.05, rough: s.rough, rate: 40, breath: 0.5 }); p.air({ at, dur: 1.4 * s.len, vol: 0.035, a: 0.6, f: [1800, 4200, 1500], q: 5 }); p.air({ at: at + 0.02, dur: 0.18, vol: 0.09, a: 0.04, f: [8200, 2600], q: 1.3 }); } },
  // Scrapjaw: it will not start, it will not start, it starts. Somewhere in there a tram still rings.
  scrapjaw: { loud: [0.49, 0.64], root: 77.8, chord: [1, 1.122, 1.414], mark: (p, at, v) => { [0, 0.24, 0.48].forEach((d) => { p.tone({ at: at + d, dur: 0.17, vol: 0.11 * v, a: 0.01, hold: 0.4, hz: [48, 66, 42], type: "sawtooth", cut: [420, 700, 260], q: 2, dirt: 2.4, trem: [0.8, 21, 13] }); p.air({ at: at + d, dur: 0.1, vol: 0.06 * v, f: [1500, 700], q: 0.8 }); }); p.grains(at + 0.1, 0.7, 9, 0.07 * v, 1400, 4200, 0.03, 3); },
    voice: (p, at, s) => { p.tone({ at, dur: 1.4 * s.len, vol: 0.15, a: 0.04, hold: 0.6, hz: sing([44, 92, 78, 128, 58], s), type: "sawtooth", cut: [380, 1500, 900, 2200, 300], q: 2.4, dirt: 3, trem: [0.75, 14, 34, 28, 42, 15] }); p.tone({ at, dur: 1.4 * s.len, vol: 0.09, a: 0.04, hold: 0.6, hz: sing([66, 139, 116, 193, 87], s), type: "square", cut: [300, 1200, 260] }); [0.34, 0.56].forEach((d) => p.metal({ at: at + d * s.len, dur: 0.8, vol: 0.022, hz: 1390 * s.k, parts: [1, 1.5, 2.44, 3.6] })); clank(p, at, 95, 0.14); } },
  // Mother Moth: a lamp that hums, wings that hum lower, and then the lamp is gone.
  mothmother: { loud: [1.35, 1.35], root: 92.5, chord: [1, 1.189, 1.335], mark: (p, at, v) => { p.tone({ at, dur: 0.88, vol: 0.03 * v, a: 0.1, hold: 0.85, hz: [100, 100], type: "sawtooth", cut: [900, 1300], trem: [0.35, 9, 17] }); p.tone({ at, dur: 0.88, vol: 0.012 * v, a: 0.2, hold: 0.85, hz: [3000, 3080], trem: [0.9, 13, 23] }); p.grains(at + 0.2, 0.6, 8, 0.06 * v, 3000, 7000, 0.012, 2); },
    voice: (p, at, s) => { p.tone({ at, dur: 1.45 * s.len, vol: 0.1, a: 0.14, hold: 0.55, hz: sing([104, 186, 162, 88], s), type: "sawtooth", cut: [600, 2400, 1500, 500], q: 2, trem: [0.85, 44, 58, 36] }); p.tone({ at: at + 0.05, dur: 1.4 * s.len, vol: 0.05, a: 0.2, hold: 0.5, hz: sing([211, 377, 322, 170], s), type: "triangle", trem: [0.85, 47, 61, 34] }); p.tone({ at: at + 0.1, dur: 1.1 * s.len, vol: 0.02, a: 0.3, hold: 0.4, hz: sing([2900, 3500, 2300], s), trem: [0.8, 18] }); p.air({ at, dur: 0.05, vol: 0.14, f: [5200, 3000], q: 0.7 }); for (let i = 0; i < 4; i++) p.metal({ at: at + 0.01 + i * 0.035, dur: 0.25, vol: 0.012, hz: p.r(3200, 5600), parts: [1, 1.6] }); } },
  // The Landlord: three knocks, the keys, and a sigh that means you.
  landlord: { loud: [0.78, 0.56], root: 49, chord: [1, 1.189, 1.414], mark: (p, at, v) => { [0, 0.19, 0.38].forEach((d) => { p.drum(at + d, 0.17 * v, 210, 92, 0.13, 0.5); p.tone({ at: at + d, dur: 0.07, vol: 0.05 * v, hz: [420, 300], type: "triangle" }); }); for (let i = 0; i < 9; i++) p.metal({ at: at + 0.55 + i * 0.034 + p.r(0, 0.015), dur: 0.12, vol: 0.013 * v, hz: p.r(2600, 5200), parts: [1, 1.8] }); },
    voice: (p, at, s) => { swell(p, { at, dur: 1.2 * s.len, vol: 0.2, hz: sing([70, 96, 84, 50], s), say: ["m", "o", "a", "m"], size: 0.62, rough: 0.55 + s.rough * 0.4, rate: 23, breath: 0.45, dirt: 1.6, hold: 0.5 }); [98, 98, 116.5, 87.3].forEach((hz, i) => p.tone({ at: at + 0.02 + i * 0.17 * s.len, dur: 0.3, vol: 0.06, hz: [hz * s.k, hz * s.k * s.bend ** 0.3], type: "square", cut: [1100, 260] })); } },
  // Mother Murk: she was there before the drain. Eggs, slime, and breath through both.
  broodmother: { loud: [0.98, 1.93], root: 69.3, chord: [1, 1.059, 1.414], mark: (p, at, v) => { for (let i = 0; i < 9; i++) { const f = p.r(500, 1100), t = at + i * 0.085 + p.r(0, 0.03); p.tone({ at: t, dur: 0.05, vol: 0.05 * v, hz: [f, f * 0.4], type: "triangle" }); p.air({ at: t, dur: 0.05, vol: 0.05 * v, f: [1500, 600], q: 1.2 }); } p.air({ at, dur: 0.88, vol: 0.09 * v, a: 0.6, type: "lowpass", f: [180, 520], q: 2 }); },
    voice: (p, at, s) => { swell(p, { at, dur: 1.4 * s.len, vol: 0.19, hz: sing([62, 90, 76, 46], s), say: ["u", "o", "a", "u"], size: 0.58, rough: 1, rate: 14 + s.rough * 8, breath: 0.6, dirt: 1.6 }); p.bubbles(at + 0.05, 1.1 * s.len, 14, 0.05, 130, 380); p.air({ at, dur: 1.1 * s.len, vol: 0.09, a: 0.1, type: "lowpass", f: [900, 1400, 260], q: 3, trem: [0.8, 14, 9] }); } },
  // Perpetua: a key in a spring, a comb with a few teeth left, and the large clock behind her.
  winder: { loud: [1.16, 2.8], root: 61.7, chord: [1, 1.189, 1.498], mark: (p, at, v) => { for (let i = 0, t = at; i < 14; i++, t += 0.1 * 0.925 ** i) { p.air({ at: t, dur: 0.018, vol: 0.13 * v, f: [2100 + i * 130, 1700], q: 3 }); p.tone({ at: t, dur: 0.03, vol: 0.03 * v, hz: [330 + i * 26, 280], type: "triangle" }); } },
    voice: (p, at, s) => { [1976, 2349, 2960, 2794, 2349, 1865].forEach((hz, i) => p.metal({ at: at + (i * 0.13 + (i > 3 ? (i - 3) * 0.05 : 0)) * s.len, dur: 0.75, vol: 0.03, hz: hz * s.k * s.bend ** (i / 5), parts: [1, 3.01, 6.2] })); p.bell(at, 123.5 * s.k, 0.06, 1.8, 0.7); [0.2, 0.7].forEach((d) => p.drum(at + d * s.len, 0.09, 300, 160, 0.06, 0.8)); swell(p, { at: at + 0.1, dur: 1.1 * s.len, vol: 0.075, hz: sing([185, 233, 175], s), say: ["u", "a", "u"], size: 0.95, rough: 0.2 + s.rough, rate: 13, vib: [4, 5] }); } },
};
const plain: Say = { k: 1, len: 1, bend: 1, rough: 0 };
/** The entrance on the screen: a shape in the dark, then at 0.9 s the light falls on it and it speaks. */
const LIGHT = 0.9;
const arrive = (K: Keeper): Make => (p) => {
  const R = K.root < 60 ? K.root * 2 : K.root;
  for (const d of [1, 1.006]) p.tone({ dur: 1.06, vol: 0.026, a: 0.84, hz: [R * d, R * d], type: "sawtooth", cut: [110, 240, 760], q: 1.5 }); p.air({ dur: 0.94, vol: 0.06, a: 0.88, f: [160, 900], q: 0.8 });
  K.mark(p.quiet(K.loud[1]), 0.06, 1);
  p.drum(LIGHT, 0.2, 140, 33, 0.9, 0.4); p.air({ at: LIGHT, dur: 0.6, vol: 0.08, f: [2600, 260], q: 0.4 });
  K.chord.forEach((c, i) => p.tone({ at: LIGHT, dur: 1.5, vol: 0.036 - i * 0.006, a: 0.006, hold: 0.15, hz: [R * 2 * c, R * 2 * c * 0.994], type: "sawtooth", cut: [2100, 420, 180], q: 0.9 }));
  p.tone({ at: LIGHT, dur: 1.9, vol: 0.04, hold: 0.2, hz: [R, R * 0.99] });
  K.voice(p.quiet(K.loud[0]), LIGHT + 0.05, plain);
};
/** Half its health gone: the same voice, higher, rougher, and a heart that runs. */
const turn = (K: Keeper): Make => (p) => {
  const R = K.root < 60 ? K.root * 2 : K.root;
  p.drum(0, 0.2, 160, 36, 0.6, 0.6); p.air({ dur: 0.5, vol: 0.12, f: [3600, 300], q: 0.4 }); p.grains(0.02, 0.3, 7, 0.1, 700, 3000, 0.04, 1);
  K.voice(p.quiet(K.loud[0]), 0.1, { k: 1.19, len: 0.82, bend: 1.12, rough: 0.35 });
  K.chord.forEach((c, i) => p.tone({ at: 0.5, dur: 1.1, vol: 0.034 - i * 0.005, a: 0.01, hold: 0.5, hz: [R * 2 * c, R * 2 * c * 1.059], type: "sawtooth", cut: [500, 2600, 900], q: 2, trem: [0.55, 9, 15] }));
  for (let i = 0, t = 0.62; i < 8; i++, t += 0.19 * 0.87 ** i) p.drum(t, 0.09 + i * 0.012, 120 + i * 9, 55, 0.12, 0.4);
  p.drum(1.62, 0.2, 150, 40, 0.5, 0.5);
};
/** A quarter left: from here on it strikes twice, and so does this. */
const stand = (K: Keeper): Make => (p) => {
  const R = K.root < 60 ? K.root * 2 : K.root;
  for (const at of [0, 0.15, 0.78, 0.93]) { p.drum(at, 0.2, 150, 44, 0.24, 0.7); p.tone({ at, dur: 0.3, vol: 0.035, hz: [R * 2, R * 1.9], type: "square", cut: [1700, 260] }); }
  K.voice(p.quiet(K.loud[0]), 0.24, { k: 0.84, len: 0.72, bend: 0.9, rough: 0.5 });
  for (const c of [1, 1.059]) p.tone({ at: 0.2, dur: 1.35, vol: 0.026, a: 0.5, hold: 0.6, hz: [R * 2 * c, R * 2.2 * c], type: "sawtooth", cut: [300, 1500, 400], q: 2 });
};
/** The scale of the bell; keeper number n of thirteen gives back stroke number n (data/lore). */
const STROKES = [146.8, 164.8, 174.6, 196, 220, 261.6, 293.7, 329.6, 349.2, 392, 440, 523.3, 587.3];
/** The fall, two seconds and a bit: the voice breaks and sinks through the blasts, the body lands with the white wave at
 *  1.05 s, and the stroke it held rings again. */
const fell = (K: Keeper, n: number): Make => (p) => {
  p.drum(0, 0.16, 130, 42, 0.4, 0.5); K.voice(p.quiet(K.loud[0]), 0.04, { k: 0.97, len: 0.95, bend: 0.42, rough: 0.3 }); K.mark(p.quiet(K.loud[1] * 0.7), 0.45, 1);
  p.tone({ at: 1.05, dur: 0.95, vol: 0.24, hz: [92, 30, 24] }); p.air({ at: 1.05, dur: 0.9, vol: 0.13, type: "lowpass", f: [1400, 170], q: 0.6 }); p.grains(1.12, 0.6, 9, 0.05, 300, 1500, 0.05);
  p.bell(1.16, STROKES[n - 1], 0.055, 2.1, 0.9);
};

// ---------------------------------------------------------------- moments
const MOMENT: Record<string, Def> = {
  // One stroke from the tower, and the street gives it back.
  wave: [0.89, (p) => { p.bell(0, 146.8, 0.05, 2.4, 0.8); p.quiet(0.2).later(0.34).bell(0, 146.2, 0.05, 1.5, 0.3); }],
  // The bar is full: a heart beats twice, a fifth opens over it.
  ready: [0.92, (p) => { p.drum(0, 0.13, 88, 48, 0.2, 0.1); p.drum(0.15, 0.1, 88, 48, 0.2, 0.1); ([[0.02, 440], [0.13, 659.3], [0.24, 987.8]] as const).forEach(([at, hz], i) => { p.tone({ at, dur: 0.75 - i * 0.08, vol: 0.032, a: 0.012, hold: 0.25, hz: [hz * 0.985, hz, hz], type: "triangle" }); p.tone({ at, dur: 0.5, vol: 0.01, hz: [hz * 2, hz * 2.003] }); }); p.air({ dur: 0.34, vol: 0.03, a: 0.28, f: [900, 5200], q: 1.4 }); }],
  // Ascension: a choir in D, a ladder of small bells, the large one under it.
  ascend: [0.89, (p) => { p.drum(0, 0.2, 110, 50, 0.8, 0.2); [146.8, 220, 293.7, 370, 440].forEach((hz, i) => p.throat({ at: 0.05 + i * 0.05, dur: 2.1, vol: 0.034, a: 0.4, hold: 0.45, hz: [hz, hz], say: ["o", "a", "a"], size: 1.05, vib: [hz * 0.008, 5 + i * 0.3] })); [587.3, 740, 880, 1174.7, 1480, 1760].forEach((hz, i) => p.metal({ at: 0.18 + i * 0.085, dur: 0.9, vol: 0.022, hz, parts: [1, 2, 3.01] })); p.bell(0.72, 293.7, 0.04, 1.9, 1); p.air({ dur: 0.75, vol: 0.05, a: 0.66, f: [500, 6000], q: 1 }); for (let i = 0; i < 12; i++) { const f = p.r(2600, 5600); p.tone({ at: 0.75 + i * 0.09, dur: 0.16, vol: 0.006, hz: [f, f] }); } }],
  // A rival: two of them slide in, steel meets steel, and nobody looks away.
  rival: [0.92, (p) => { p.air({ dur: 0.36, vol: 0.12, a: 0.28, f: [420, 3600], q: 1 }); p.air({ at: 0.03, dur: 0.34, vol: 0.08, a: 0.28, f: [5200, 1500], q: 1.4 }); p.drum(0.32, 0.2, 130, 45, 0.45, 0.6); [110, 155.6, 220].forEach((hz) => p.tone({ at: 0.32, dur: 0.5, vol: 0.034, hz: [hz, hz], type: "sawtooth", cut: [2400, 300] })); p.metal({ at: 0.42, dur: 1.2, vol: 0.032, hz: 1720, parts: [1, 1.38, 2.21, 3.16] }); p.air({ at: 0.42, dur: 0.12, vol: 0.12, f: [7000, 2500], q: 0.8 }); [82.4, 87.3].forEach((hz) => p.tone({ at: 0.5, dur: 1.4, vol: 0.036, a: 0.3, hold: 0.4, hz: [hz, hz], type: "sawtooth", cut: [260, 640, 180], q: 2 })); [0.95, 1.32].forEach((at) => p.drum(at, 0.1, 80, 46, 0.18, 0)); }],
  // And then the rival wakes up properly.
  awake: [0.78, (p) => { p.tone({ dur: 0.36, vol: 0.05, a: 0.28, hz: [98, 392], type: "sawtooth", cut: [300, 3200], q: 2 }); p.air({ dur: 0.36, vol: 0.09, a: 0.33, f: [500, 5200], q: 1 }); p.drum(0.36, 0.22, 150, 40, 0.55, 0.6); [196, 293.7, 392].forEach((hz) => p.tone({ at: 0.36, dur: 0.95, vol: 0.036, hold: 0.2, hz: [hz, hz], type: "sawtooth", cut: [4200, 500], q: 1.2 })); p.metal({ at: 0.36, dur: 1, vol: 0.026, hz: 2350, parts: [1, 1.41, 2.2] }); }],
  // Something for the wall: plucked, a cup set down, light on the rim.
  trophy: [0.95, (p) => { ([[0, 392], [0.1, 523.3], [0.2, 659.3]] as const).forEach(([at, hz]) => p.tone({ at, dur: 0.24, vol: 0.045, hz: [hz, hz], type: "triangle", cut: [5000, 900] })); [523.3, 659.3, 784, 1046.5].forEach((hz, i) => p.metal({ at: 0.34 + i * 0.012, dur: 1.15, vol: 0.026, hz, parts: [1, 2, 2.99] })); p.drum(0.34, 0.09, 190, 120, 0.16, 0.5); for (let i = 0; i < 5; i++) p.tone({ at: 0.5 + i * 0.09, dur: 0.2, vol: 0.007, hz: [2093 + i * 523, 2093 + i * 523] }); }],
  // A place nobody has written down yet: it opens slowly, there is wind in it.
  region: [0.6, (p) => { [146.8, 220, 329.6, 440].forEach((hz, i) => { p.tone({ at: i * 0.11, dur: 2.2 - i * 0.1, vol: 0.036, a: 0.45, hold: 0.3, hz: [hz, hz], vib: [hz * 0.004, 4.5] }); p.tone({ at: i * 0.11, dur: 1.9, vol: 0.007, a: 0.5, hz: [hz * 2.004, hz * 2] }); }); p.air({ dur: 1.9, vol: 0.05, a: 0.8, f: [380, 1100, 520], q: 1.6 }); [880, 987.8, 1318.5].forEach((hz, i) => p.metal({ at: 0.62 + i * 0.16, dur: 0.9, vol: 0.013, hz, parts: [1, 2.76] })); p.drum(0, 0.07, 90, 55, 0.5, 0); }],
  // A quarter of the city seen for the first time: the same door, only ajar.
  quarter: [0.6, (p) => { [220, 329.6].forEach((hz, i) => p.tone({ at: i * 0.1, dur: 1, vol: 0.03, a: 0.2, hold: 0.25, hz: [hz, hz], vib: [hz * 0.004, 4.5] })); p.metal({ at: 0.28, dur: 0.7, vol: 0.012, hz: 987.8, parts: [1, 2.76] }); }],
  // The next room below: stone settles, and the dark takes a breath.
  room: [0.71, (p) => { p.drum(0, 0.16, 95, 38, 0.6, 0.3); p.tone({ at: 0.05, dur: 1.2, vol: 0.06, a: 0.25, hold: 0.3, hz: [73.4, 69.3], type: "sawtooth", cut: [160, 420, 130], q: 2 }); p.air({ at: 0.15, dur: 1.1, vol: 0.06, a: 0.5, type: "lowpass", f: [200, 700, 160], q: 1.5 }); }],
  // A bargain: something is given, something is taken, and both of them sound pleased about it.
  pact: [0.7, (p) => { p.drum(0, 0.17, 88, 34, 0.7, 0.1); [110, 116.5, 164.8].forEach((hz, i) => p.throat({ at: 0.04 + i * 0.03, dur: 1.2, vol: 0.055, a: 0.25, hold: 0.35, hz: [hz, hz * 0.97], say: ["m", "o", "m"], size: 0.85, vib: [hz * 0.012, 4.6] })); p.air({ dur: 0.6, vol: 0.06, a: 0.52, f: [700, 3800], q: 2 }); p.metal({ at: 0.6, dur: 0.8, vol: 0.024, hz: 830, parts: [1, 1.41, 2.76] }); }],
  // Thirteen strokes for nothing: the clock counts them out in one breath and shuts its hand.
  due: [0.62, (p) => { for (let i = 0; i < 13; i++) p.metal({ at: i * 0.058, dur: 0.3, vol: 0.02 + i * 0.0012, hz: 740 * 0.925 ** i, parts: [1, 2.4, 4.1] }); p.drum(0.78, 0.26, 120, 27, 1, 0.5); p.bell(0.78, 73.4, 0.06, 1.7, 0.6); p.tone({ at: 0.8, dur: 0.9, vol: 0.05, hz: [98, 52], type: "sawtooth", cut: [900, 120] }); }],
  // A duck far larger than ducks are.
  duck: [0.71, (p, k) => { quack(p, 0, 138 * k, 0.12); quack(p, 0.21, 124 * k, 0.13); p.drum(0, 0.08, 110, 50, 0.2, 0.2); }],
};

// ---------------------------------------------------------------- the way home (game/getaway)
/** An engine: a dirty string under a lid, and the shake of the four pistons in it. */
const motor = (p: Pen, at: number, dur: number, vol: number, hz: number[], cut: number[], o: { a?: number; hold?: number } = {}) => { p.tone({ at, dur, vol, a: o.a ?? 0.05, hold: o.hold ?? 0.5, hz, type: "sawtooth", dirt: 2, cut: cut.map((f) => f * 1.7), q: 1.4, trem: [0.55, ...hz.map((f) => f / 3)] as [number, ...number[]] }); p.tone({ at, dur, vol: vol * 0.45, a: o.a ?? 0.05, hold: o.hold ?? 0.5, hz: hz.map((f) => f * 0.5), type: "triangle" }); };
/** A chain over a wheel, `n` links. `slow` over 1: it runs down. */
const chain = (p: Pen, at: number, n: number, gap: number, slow: number, vol: number) => { for (let i = 0; i < n; i++) { p.air({ at, dur: 0.018, vol: vol * p.r(0.7, 1), f: [p.r(2300, 3300), 1500], q: 2.4 }); p.metal({ at, dur: 0.05, vol: vol * 0.16, hz: p.r(1150, 1400), parts: [1, 2.31] }); at += gap; gap *= slow; } };
const RIDE: Record<string, Def> = {
  // It comes round the corner, the tyres hiss on the wet, it brakes and sits down.
  vancome: [0.6, (p) => { motor(p, 0, 1.55, 0.075, [128, 104, 82, 50], [420, 1100, 800, 320], { a: 0.85, hold: 0.2 }); p.air({ dur: 1.5, vol: 0.06, a: 1.05, hold: 0.2, f: [900, 1900, 1100], q: 0.8 }); p.tone({ at: 1.12, dur: 0.34, vol: 0.011, a: 0.08, hold: 0.4, hz: [2350, 2180, 2050], vib: [30, 23] }); p.drum(1.5, 0.09, 95, 48, 0.2, 0.3); p.grains(1.56, 0.12, 4, 0.045, 1600, 2600, 0.02, 3); }],
  // A side door on its rail, and the stop at the end of it.
  vandoor: [0.75, (p) => { p.air({ dur: 0.24, vol: 0.1, a: 0.05, hold: 0.6, f: [420, 900], q: 1.2 }); p.grains(0.02, 0.2, 7, 0.05, 1500, 2700, 0.02, 2); p.drum(0.23, 0.12, 190, 88, 0.12, 0.6); p.metal({ at: 0.23, dur: 0.2, vol: 0.014, hz: 640, parts: [1, 1.61, 2.7] }); }],
  vanshut: [0.6, (p) => { p.air({ dur: 0.13, vol: 0.08, a: 0.08, f: [900, 480], q: 1.2 }); p.drum(0.12, 0.2, 150, 54, 0.26, 0.8); p.metal({ at: 0.12, dur: 0.24, vol: 0.02, hz: 410, parts: [1, 1.61, 2.7, 4.4] }); p.air({ at: 0.15, dur: 0.04, vol: 0.07, f: [2600, 1700], q: 2 }); }],
  // Somebody puts a foot down: a chirp, first gear, second gear, and the street is quiet again.
  vango: [0.5, (p) => { p.tone({ dur: 0.2, vol: 0.02, a: 0.02, hold: 0.4, hz: [1750, 1500, 1250], type: "triangle", vib: [70, 31] }); p.air({ dur: 0.34, vol: 0.08, f: [2300, 1200], q: 1.6 }); motor(p, 0, 0.66, 0.1, [64, 110, 168], [500, 1500, 1900], { a: 0.06, hold: 0.8 }); motor(p, 0.62, 1.4, 0.085, [112, 150, 172], [1500, 1000, 260], { a: 0.05, hold: 0.15 }); p.air({ at: 0.3, dur: 1.5, vol: 0.05, a: 0.4, f: [1500, 700], q: 0.8 }); }],
  // Out of the dark on a rope: a winch, a chain that runs down, the floor, a small bell.
  liftcome: [0.58, (p) => { motor(p, 0, 1.5, 0.05, [66, 60, 42], [380, 520, 240], { a: 0.2, hold: 0.55 }); chain(p, 0.03, 17, 0.056, 1.055, 0.055); p.drum(1.56, 0.2, 105, 40, 0.4, 0.6); p.metal({ at: 1.56, dur: 0.6, vol: 0.022, hz: 233, parts: [1, 2.4, 3.9, 6.1] }); p.metal({ at: 1.72, dur: 0.8, vol: 0.026, hz: 1318.5, parts: [1, 2.01, 3.02] }); }],
  liftgate: [1.9, (p) => { chain(p, 0, 9, 0.034, 0.95, 0.07); p.air({ dur: 0.26, vol: 0.05, a: 0.05, hold: 0.5, f: [1300, 2200], q: 1.5 }); p.metal({ at: 0.27, dur: 0.22, vol: 0.022, hz: 720, parts: [1, 1.52, 2.61] }); }],
  liftshut: [0.95, (p) => { chain(p, 0, 7, 0.026, 0.94, 0.07); p.drum(0.19, 0.12, 210, 90, 0.14, 0.7); p.metal({ at: 0.19, dur: 0.34, vol: 0.03, hz: 520, parts: [1, 1.52, 2.61, 4.2] }); }],
  liftgo: [0.74, (p) => { p.metal({ dur: 0.7, vol: 0.028, hz: 1318.5, parts: [1, 2.01, 3.02] }); p.drum(0.1, 0.12, 90, 45, 0.25, 0.4); motor(p, 0.1, 1.85, 0.062, [40, 62, 84], [260, 620, 300], { a: 0.25, hold: 0.4 }); chain(p, 0.14, 24, 0.085, 0.965, 0.05); p.air({ at: 0.3, dur: 1.5, vol: 0.04, a: 0.7, f: [400, 1300], q: 1 }); }],
};

// ---------------------------------------------------------------- the street: nine families
/** `loud`: decibels this family is quieter than the others; its members come by the dozen. */
type Family = { wind: Make[]; fall: Make[]; loud?: number };
const thud = (p: Pen, k: number, vol = 0.05) => { p.tone({ dur: 0.085, vol, hz: [170 * k, 52 * k] }); p.air({ dur: 0.04, vol: vol * 0.7, f: [1700 * k, 700 * k], q: 0.7 }); };
const squeak = (p: Pen, at: number, dur: number, hz: number[], vol: number) => { p.tone({ at, dur, vol, a: 0.006, hold: 0.3, hz, type: "triangle", vib: [hz[0] * 0.05, 34] }); p.tone({ at, dur: dur * 0.8, vol: vol * 0.35, a: 0.006, hz: hz.map((f) => f * 2.01) }); };
const spark = (p: Pen, at: number, n: number, vol: number) => { p.grains(at, n * 0.028, n, vol, 3600, 8200, 0.012, 1.4); };
export const FAMILY: Record<string, Family> = {
  // Rats and their relations: small, high, offended.
  rat: { wind: [
      (p, k) => { for (let i = 0; i < 5; i++) squeak(p, i * 0.055, 0.045, [1250 * k * (1 + i * 0.09), 1700 * k * (1 + i * 0.09)], 0.026 + i * 0.004); },
      (p, k) => { for (let i = 0; i < 4; i++) squeak(p, i * 0.07, 0.055, [1700 * k * (1 + i * 0.07), 1350 * k * (1 + i * 0.12)], 0.028 + i * 0.004); }],
    fall: [
      (p, k) => { thud(p, 1.1); squeak(p, 0.012, 0.17, [1500 * k, 2050 * k, 820 * k], 0.05); },
      (p, k) => { thud(p, 1.1); squeak(p, 0.01, 0.07, [1900 * k, 1500 * k], 0.045); squeak(p, 0.09, 0.14, [1650 * k, 760 * k], 0.045); },
      (p, k) => { thud(p, 1.2); squeak(p, 0.012, 0.2, [1100 * k, 1750 * k, 1600 * k, 700 * k], 0.05); }] },
  // Everything with a shell: it cracks.
  bug: { loud: 3, wind: [
      (p, k) => { p.tone({ dur: 0.34, vol: 0.035, a: 0.2, hold: 0.6, hz: [230 * k, 420 * k], type: "sawtooth", cut: [1500, 4200], trem: [0.9, 40, 66] }); },
      (p, k) => { p.tone({ dur: 0.3, vol: 0.035, a: 0.16, hold: 0.6, hz: [260 * k, 380 * k], type: "square", cut: [1800, 5200], trem: [0.9, 52, 74] }); }],
    fall: [
      (p, k) => { p.grains(0, 0.05, 4, 0.13, 3000 * k, 6200 * k, 0.014, 1.2); p.tone({ dur: 0.04, vol: 0.05, hz: [2300 * k, 700 * k], type: "square" }); },
      (p, k) => { p.grains(0, 0.075, 5, 0.12, 2600 * k, 7000 * k, 0.013, 1.2); p.tone({ at: 0.03, dur: 0.035, vol: 0.05, hz: [2700 * k, 900 * k], type: "square" }); },
      (p, k) => { p.grains(0, 0.04, 3, 0.14, 3400 * k, 5600 * k, 0.016, 1.2); p.tone({ dur: 0.08, vol: 0.03, hz: [420 * k, 190 * k], type: "sawtooth", cut: [5000, 1500], trem: [0.9, 70] }); }] },
  // Birds: a throat that turns over, and feathers.
  bird: { wind: [
      (p, k) => { p.throat({ dur: 0.3, vol: 0.075, a: 0.03, hold: 0.7, hz: [620 * k, 800 * k, 1020 * k], say: ["o", "a", "e"], size: 1.3, rough: 0.6, rate: 66 }); p.air({ dur: 0.26, vol: 0.03, a: 0.2, f: [1200, 2600], q: 1 }); },
      (p, k) => { [0, 0.14].forEach((at, i) => p.throat({ at, dur: 0.13, vol: 0.075, a: 0.012, hz: [720 * k * (1 + i * 0.2), 900 * k * (1 + i * 0.2)], say: ["a", "e"], size: 1.3, rough: 0.55, rate: 70 })); }],
    fall: [
      (p, k) => { thud(p, 1, 0.035); p.throat({ dur: 0.17, vol: 0.1, a: 0.008, hz: [880 * k, 760 * k, 430 * k], say: ["a", "a", "o"], size: 1.25, rough: 0.7, rate: 62, breath: 0.3 }); flutter(p, 0.05, 4, 0.05); },
      (p, k) => { thud(p, 1, 0.035); p.throat({ dur: 0.09, vol: 0.095, a: 0.008, hz: [760 * k, 900 * k], say: ["a", "e"], size: 1.25, rough: 0.7, rate: 66, breath: 0.3 }); p.throat({ at: 0.1, dur: 0.13, vol: 0.085, a: 0.008, hz: [700 * k, 390 * k], say: ["a", "o"], size: 1.25, rough: 0.7, rate: 54, breath: 0.3 }); flutter(p, 0.12, 3, 0.05); },
      (p, k) => { thud(p, 1, 0.035); flutter(p, 0, 6, 0.06); p.throat({ at: 0.02, dur: 0.12, vol: 0.09, a: 0.01, hz: [640 * k, 520 * k], say: ["o", "u"], size: 1.2, rough: 0.6, rate: 40 }); }] },
  // Dogs: a growl one can step away from, and a yelp.
  dog: { wind: [
      (p, k) => { p.throat({ dur: 0.46, vol: 0.1, a: 0.12, hold: 0.7, hz: [92 * k, 108 * k, 128 * k], say: ["m", "o", "a"], size: 0.95 * k ** 0.4, rough: 0.95, rate: 27, breath: 0.35, dirt: 1.4 }); },
      (p, k) => { p.throat({ dur: 0.42, vol: 0.1, a: 0.08, hold: 0.7, hz: [116 * k, 98 * k, 124 * k], say: ["o", "m", "a"], size: 0.95 * k ** 0.4, rough: 0.95, rate: 31, breath: 0.35, dirt: 1.4 }); }],
    fall: [
      (p, k) => { thud(p, 0.9); p.throat({ at: 0.005, dur: 0.2, vol: 0.1, a: 0.01, hz: [520 * k, 760 * k, 420 * k, 300 * k], say: ["a", "e", "u"], size: 1.05 }); },
      (p, k) => { thud(p, 0.9); bark(p, 0.004, 300 * k, 0.085, 1); p.throat({ at: 0.13, dur: 0.17, vol: 0.075, a: 0.012, hz: [610 * k, 340 * k], say: ["e", "u"], size: 1.05 }); },
      (p, k) => { thud(p, 0.9); p.throat({ at: 0.005, dur: 0.11, vol: 0.09, a: 0.01, hz: [640 * k, 820 * k, 560 * k], say: ["e", "i"], size: 1.05 }); p.throat({ at: 0.125, dur: 0.13, vol: 0.07, a: 0.01, hz: [560 * k, 700 * k, 380 * k], say: ["e", "u"], size: 1.05 }); }] },
  // The people of the street, whatever they are under the jacket: a breath in, a grunt out.
  folk: { wind: [
      (p, k) => { p.air({ dur: 0.3, vol: 0.06, a: 0.24, f: [420, 1700], q: 1.4 }); p.throat({ at: 0.03, dur: 0.3, vol: 0.065, a: 0.07, hold: 0.7, hz: [118 * k, 134 * k, 176 * k], say: ["m", "o", "a"], breath: 0.4 }); },
      (p, k) => { p.throat({ dur: 0.12, vol: 0.075, a: 0.015, hz: [150 * k, 186 * k], say: ["o", "a"], breath: 0.4 }); p.air({ at: 0.09, dur: 0.24, vol: 0.06, a: 0.18, f: [700, 2600], q: 1.2 }); }],
    fall: [
      (p, k) => { thud(p, 0.7, 0.075); p.throat({ at: 0.004, dur: 0.19, vol: 0.1, a: 0.008, hz: [178 * k, 150 * k, 92 * k], say: ["a", "o", "u"], size: 0.95, rough: 0.35, rate: 40, breath: 0.6 }); },
      (p, k) => { thud(p, 0.7, 0.075); p.throat({ at: 0.004, dur: 0.11, vol: 0.1, a: 0.008, hz: [140 * k, 112 * k], say: ["o", "u"], size: 0.95, rough: 0.4, rate: 36, breath: 0.6 }); p.tone({ at: 0.12, dur: 0.12, vol: 0.06, hz: [105, 48] }); p.air({ at: 0.12, dur: 0.1, vol: 0.04, f: [900, 300] }); },
      (p, k) => { thud(p, 0.7, 0.075); p.throat({ at: 0.004, dur: 0.24, vol: 0.095, a: 0.01, hz: [205 * k, 240 * k, 120 * k], say: ["a", "e", "u"], size: 0.95, rough: 0.3, rate: 44, breath: 0.55 }); }] },
  // Drones, rigs, masts: a coil that sings itself up, and a fuse.
  wire: { wind: [
      (p, k) => { p.tone({ dur: 0.34, vol: 0.026, a: 0.2, hold: 0.8, hz: [420 * k, 1500 * k], type: "square", cut: [1600, 5200], q: 2 }); [0, 0.13, 0.24].forEach((at) => p.tone({ at, dur: 0.035, vol: 0.022, hz: [2500 * k, 2500 * k] })); },
      (p, k) => { p.tone({ dur: 0.32, vol: 0.026, a: 0.16, hold: 0.8, hz: [300 * k, 620 * k, 1750 * k], type: "sawtooth", cut: [1400, 5600], q: 2 }); }],
    fall: [
      (p, k) => { clank(p, 0, 300 * k, 0.07); p.tone({ at: 0.01, dur: 0.28, vol: 0.04, hz: [920 * k, 300 * k, 62], type: "square", cut: [4200, 400] }); spark(p, 0.03, 5, 0.08); },
      (p, k) => { clank(p, 0, 360 * k, 0.07); spark(p, 0, 8, 0.08); p.tone({ at: 0.05, dur: 0.2, vol: 0.04, hz: [1400 * k, 90], type: "sawtooth", cut: [5000, 400] }); },
      (p, k) => { clank(p, 0, 250 * k, 0.08); [0.02, 0.09, 0.15].forEach((at, i) => p.tone({ at, dur: 0.05, vol: 0.035, hz: [(1200 - i * 330) * k, (900 - i * 330) * k], type: "square", cut: [3600, 1200] })); spark(p, 0.18, 4, 0.06); }] },
  // Those who were already dead: nothing falls, something lets go.
  ghost: { wind: [
      (p, k) => { for (const d of [1, 1.013]) p.tone({ dur: 0.44, vol: 0.034, a: 0.3, hold: 0.8, hz: [310 * k * d, 420 * k * d, 700 * k * d], vib: [14, 7] }); p.air({ dur: 0.4, vol: 0.03, a: 0.32, f: [900, 2600], q: 6 }); },
      (p, k) => { for (const d of [1, 1.5]) p.tone({ dur: 0.42, vol: 0.028, a: 0.28, hold: 0.8, hz: [520 * k * d, 380 * k * d, 560 * k * d], vib: [18, 8] }); }],
    fall: [
      (p, k) => { p.tone({ dur: 0.5, vol: 0.05, a: 0.03, hold: 0.2, hz: [760 * k, 610 * k, 300 * k], vib: [20, 7] }); p.tone({ at: 0.02, dur: 0.46, vol: 0.025, a: 0.04, hz: [1140 * k, 915 * k, 440 * k], vib: [30, 6.3] }); p.air({ dur: 0.45, vol: 0.05, a: 0.06, f: [2600, 900], q: 5 }); },
      (p, k) => { p.tone({ dur: 0.46, vol: 0.05, a: 0.03, hold: 0.2, hz: [560 * k, 880 * k, 420 * k], vib: [16, 6] }); p.air({ dur: 0.5, vol: 0.055, a: 0.1, f: [1500, 3600, 800], q: 5 }); }] },
  // One of a hundred: a sleepy bleat, and a short one when it is counted out.
  flock: { wind: [
      (p, k) => { p.throat({ dur: 0.42, vol: 0.1, a: 0.04, hold: 0.6, hz: [250 * k, 300 * k, 270 * k], say: ["e", "a", "e"], size: 1.1, rough: 0.8, rate: 11, breath: 0.12 }); },
      (p, k) => { p.throat({ dur: 0.4, vol: 0.1, a: 0.03, hold: 0.6, hz: [310 * k, 280 * k, 240 * k], say: ["a", "e", "e"], size: 1.05, rough: 0.8, rate: 13, breath: 0.12 }); }],
    fall: [
      (p, k) => { thud(p, 1.1); p.throat({ at: 0.01, dur: 0.24, vol: 0.12, a: 0.015, hz: [340 * k, 380 * k, 210 * k], say: ["e", "a", "e"], size: 1.1, rough: 0.7, rate: 17, breath: 0.15 }); },
      (p, k) => { thud(p, 1.1); p.throat({ at: 0.01, dur: 0.28, vol: 0.12, a: 0.015, hz: [280 * k, 330 * k, 180 * k], say: ["a", "e", "o"], size: 1, rough: 0.8, rate: 14, breath: 0.15 }); },
      (p, k) => { thud(p, 1); p.throat({ at: 0.01, dur: 0.17, vol: 0.12, a: 0.012, hz: [420 * k, 300 * k], say: ["e", "e"], size: 1.15, rough: 0.6, rate: 20, breath: 0.12 }); }] },
  // From the drains: it bursts, and it goes on dripping for a moment.
  wet: { wind: [
      (p, k) => { p.throat({ dur: 0.42, vol: 0.09, a: 0.08, hold: 0.7, hz: [70 * k, 92 * k, 84 * k], say: ["u", "o", "u"], size: 0.8, rough: 1, rate: 17, breath: 0.3 }); p.bubbles(0.02, 0.36, 6, 0.045, 200 * k, 480 * k); },
      (p, k) => { p.bubbles(0, 0.4, 8, 0.06, 160 * k, 420 * k); p.air({ dur: 0.4, vol: 0.06, a: 0.3, type: "lowpass", f: [300, 1300], q: 3 }); }],
    fall: [
      (p, k) => { p.air({ dur: 0.13, vol: 0.15, f: [1500 * k, 380 * k], q: 0.7 }); p.tone({ dur: 0.13, vol: 0.08, hz: [250 * k, 70 * k] }); p.bubbles(0.08, 0.22, 4, 0.04, 380 * k, 800 * k); },
      (p, k) => { p.air({ dur: 0.09, vol: 0.15, f: [1100 * k, 320 * k], q: 0.7 }); p.air({ at: 0.08, dur: 0.12, vol: 0.09, f: [1900 * k, 600 * k], q: 0.8 }); p.tone({ dur: 0.16, vol: 0.08, hz: [180 * k, 340 * k, 80 * k] }); },
      (p, k) => { p.air({ dur: 0.16, vol: 0.13, type: "lowpass", f: [2100 * k, 260 * k], q: 2.5 }); p.tone({ dur: 0.1, vol: 0.07, hz: [300 * k, 90 * k] }); p.bubbles(0.05, 0.3, 6, 0.035, 260 * k, 620 * k); }] },
  // Out of the tower: a spring lets go, and the ticks get further and further apart.
  clock: { wind: [
      (p, k) => { for (let i = 0, t = 0; i < 9; i++, t += 0.062 * 0.92 ** i) p.tone({ at: t, dur: 0.022, vol: 0.05, hz: [(1500 + i * 150) * k, (1100 + i * 150) * k], type: "square", cut: [5200, 2600] }); },
      (p, k) => { for (let i = 0, t = 0; i < 7; i++, t += 0.075 * 0.9 ** i) { p.tone({ at: t, dur: 0.022, vol: 0.05, hz: [(1900 + i * 120) * k, (1300 + i * 120) * k], type: "square", cut: [5200, 2600] }); p.metal({ at: t, dur: 0.05, vol: 0.01, hz: 3100 * k, parts: [1, 1.6] }); } }],
    fall: [
      (p, k) => { thud(p, 1.3, 0.04); p.tone({ dur: 0.3, vol: 0.04, hz: [1250 * k, 480 * k, 300 * k], type: "triangle", trem: [0.9, 46, 14] }); let t = 0.02; for (let i = 0; i < 6; i++, t += 0.03 * 1.36 ** i) p.metal({ at: t, dur: 0.06, vol: 0.03 - i * 0.003, hz: (2700 - i * 120) * k, parts: [1, 1.53] }); },
      (p, k) => { thud(p, 1.3, 0.04); p.metal({ dur: 0.42, vol: 0.036, hz: 1480 * k, parts: [1, 1.52, 2.61] }); p.metal({ at: 0.11, dur: 0.3, vol: 0.024, hz: 1175 * k, parts: [1, 1.52] }); p.grains(0.04, 0.22, 5, 0.06, 2800, 5200, 0.012, 3); }] },
};
function flutter(p: Pen, at: number, n: number, vol: number) { for (let i = 0; i < n; i++) p.air({ at: at + i * 0.042, dur: 0.05, vol: vol * (1 - i / (n + 2)), a: 0.012, f: [1500, 620], q: 0.7 }); }

/** Who sings in which choir, and how high: 1 is the middle of the family, under it the larger ones. */
export const VOICE: Partial<Record<EnemyKind, [family: string, k: number]>> = {
  rat: ["rat", 1.05], plaguerat: ["rat", 0.86], goldrat: ["rat", 1.3], shaman: ["rat", 0.72], possum: ["rat", 0.68], bandit: ["rat", 0.76], skunk: ["rat", 0.8],
  roach: ["bug", 1.1], moth: ["bug", 1.3], nest: ["wet", 0.7],
  sheep: ["flock", 1.05], cart: ["wire", 0.66], tollman: ["bird", 0.56],
  pigeon: ["bird", 0.86], seagull: ["bird", 1.15], bomber: ["bird", 0.74], crow: ["bird", 0.66],
  chihuahua: ["dog", 1.5], hound: ["dog", 1], bulldog: ["dog", 0.68], mimic: ["dog", 0.6],
  slinger: ["folk", 1.12], skater: ["folk", 1.2], tagger: ["folk", 1.28], hypeman: ["folk", 0.96], catcher: ["folk", 0.86], officer: ["folk", 0.9], sniper: ["folk", 1.05], bruiser: ["folk", 0.64], conductor: ["folk", 0.8],
  drone: ["wire", 1.15], spotlight: ["wire", 0.9], k9: ["wire", 0.72], lookout: ["wire", 0.6], mortar: ["wire", 0.5], radio: ["wire", 0.66], stash: ["wire", 0.55],
  wisp: ["ghost", 1.3], ghostcat: ["ghost", 0.92],
  sludge: ["wet", 0.95], lamprey: ["wet", 1.2], gator: ["wet", 0.7], guest: ["wet", 0.88], kettle: ["wet", 1.05],
  windup: ["clock", 1.35], ticker: ["clock", 1], yesterhound: ["clock", 0.84], dancer: ["clock", 1.5], turnback: ["clock", 0.92], gnomon: ["clock", 0.6], secondhand: ["clock", 1.2], regulator: ["clock", 0.5],
};
const ELITE = 0.7, WIND = -36.6, FALL = -35.6;
/** What goes on the shelf (core/bake) before the first night: every family once, each variant. Size and mood are the speed it is played at. */
export const VOICES: Order[] = Object.entries(FAMILY).flatMap(([id, F]) => (["wind", "fall"] as const).flatMap((what) => F[what].map((make, v) => ({ name: `${what}:${id}:${v}`, dur: 1, loud: (what === "wind" ? WIND : FALL) - (F.loud ?? 0), make: (p: Pen) => make(p, 1, v) }))));
/** An elite: the same voice from a larger chest, with something heavy under it. */
const grand = (fall: boolean): Make => (p) => { if (fall) p.drum(0, 0.05, 105, 36, 0.36, 0.3); else p.tone({ dur: 0.4, vol: 0.022, a: 0.2, hold: 0.6, hz: [62, 78], type: "sawtooth", cut: [180, 420] }); };

// ---------------------------------------------------------------- steps
/** What a sole does on each ground, four times a little differently (`u` near 1). */
const SOLES: Record<string, (p: Pen, u: number) => void> = {
  stone: (p, u) => { p.air({ dur: 0.03, vol: 0.06, f: [1900 * u, 850], q: 1 }); p.tone({ dur: 0.055, vol: 0.035, hz: [150 * u, 68] }); p.air({ at: 0.04, dur: 0.045, vol: 0.012, a: 0.01, f: [3000 * u, 2100], q: 1.2 }); },
  wet: (p, u) => { p.tone({ dur: 0.05, vol: 0.025, hz: [140 * u, 66] }); p.air({ dur: 0.085, vol: 0.045, a: 0.012, f: [1100 * u, 2700, 1500], q: 1.3 }); p.bubbles(0.03, 0.07, 2, 0.012, 620 * u, 1200 * u); },
  grass: (p, u) => { p.air({ dur: 0.05, vol: 0.03, type: "lowpass", f: [480 * u, 180], q: 0.8 }); p.grains(0, 0.1, 6, 0.035, 2600 * u, 5200 * u, 0.018, 1.2); },
  wood: (p, u) => { p.tone({ dur: 0.085, vol: 0.05, hz: [235 * u, 142 * u], type: "triangle" }); p.tone({ dur: 0.06, vol: 0.018, hz: [410 * u, 385 * u] }); p.air({ dur: 0.022, vol: 0.05, f: [1500 * u, 700], q: 1 }); },
  metal: (p, u) => { p.metal({ dur: 0.17, vol: 0.014, hz: 560 * u, parts: [1, 1.93, 3.31, 5.2] }); p.tone({ dur: 0.05, vol: 0.03, hz: [170 * u, 90] }); p.air({ dur: 0.014, vol: 0.05, f: [3300 * u, 2000], q: 1.2 }); },
  gravel: (p, u) => { p.tone({ dur: 0.045, vol: 0.022, hz: [130 * u, 70] }); p.grains(0, 0.11, 9, 0.06, 1300 * u, 3600 * u, 0.013, 1.8); },
  sand: (p, u) => { p.air({ dur: 0.12, vol: 0.06, a: 0.025, type: "lowpass", f: [900 * u, 320], q: 0.7 }); p.air({ at: 0.03, dur: 0.08, vol: 0.012, a: 0.03, f: [3600 * u, 2500], q: 0.9 }); },
};
const TREAD = -52;
export const STEPS: Order[] = Object.entries(SOLES).flatMap(([id, make]) => [1, 0.92, 1.06, 0.97].map((u, v) => ({ name: `step:${id}:${v}`, dur: 0.3, loud: TREAD, make: (p: Pen) => make(p, u) })));

// ---------------------------------------------------------------- by name
export type Told = { make(p: Pen): void; /** cues of one group keep their distance to each other */ group: string; gap: number; small: boolean; /** seconds the song steps back for it */ duck: number; vol: number; /** a larger group it also belongs to, never two within 0.12 s */ with?: string;
  /** what to take from the shelf instead, and how fast to play it; `under` is painted live along with it */ shelf?: () => { name: string; rate: number }; under?: (p: Pen) => void };
const big = (name: string, [vol, make]: Def, duck = 0.7): Told => ({ make: (p) => make(p, p.r(0.97, 1.03), 0), group: name, gap: 0.2, small: false, duck, vol });
const known = new Map<string, Told | null>(), turnOf = new Map<string, number>();
/** Never the same variant twice in a row. */
export function next(key: string, n: number) { const last = turnOf.get(key) ?? -1, v = n < 2 ? 0 : (last + 1 + Math.floor(Math.random() * (n - (last < 0 ? 0 : 1)))) % n; turnOf.set(key, v); return v; }
function find(name: string): Told | null {
  const [what, who, more] = name.split(":"), K = KEEPERS[who as EnemyKind];
  if (what === "ult" && who in ULT) return big(name, ULT[who as ClassId], 1.1);
  if (K && what === "boss") return big(name, [0.7, arrive(K)], 2);
  if (K && what === "turn") return big(name, [0.76, turn(K)], 1.4);
  if (K && what === "stand") return big(name, [0.78, stand(K)], 1);
  if (K && what === "fell") return big(name, [0.78, fell(K, tollOf(who as EnemyKind)?.n ?? 13)], 1.7);
  if (what === "own" && who in OWN_CUES) return big(name, OWN_CUES[who], 0);
  if (what === "air" && who in AIR_CUES) return big(name, AIR_CUES[who], who.length > 5 || who in { horn: 1, swap: 1, tide: 1, hum: 1 } ? 0 : 0.8);
  if (K && what === "say") return big(name, [1, (p) => K.voice(p.quiet(K.loud[0]), 0, plain)]);
  if (K && what === "mark") return big(name, [1, (p) => K.mark(p.quiet(K.loud[1]), 0, 1)]);
  if (what === "wind" || what === "fall") {
    const V = VOICE[who as EnemyKind], F = V && FAMILY[V[0]]; if (!V || !F) return null;
    const list = F[what], up = more === "e", k = Math.max(0.55, V[1] * (up ? ELITE : 1)), under = grand(what === "fall"), key = `${what}:${V[0]}`;
    return { make: (p) => { const v = next(key, list.length); list[v](p, k * p.r(0.94, 1.06), v); }, shelf: () => ({ name: `${key}:${next(key, list.length)}`, rate: k * (0.94 + Math.random() * 0.12) }), under: up ? (p) => under(p, 1, 0) : undefined,
      group: what === "fall" ? "fall" : `wind:${V[0]}`, gap: what === "fall" ? 0.045 : 0.22, small: !up, duck: 0, with: what === "wind" ? "wind" : undefined, vol: up ? 1.3 : 1 };
  }
  if (what === "step" && who in SOLES) return { make: (p) => SOLES[who](p.quiet(0.3), p.r(0.94, 1.06)), shelf: () => ({ name: `${name}:${next(name, 4)}`, rate: 0.95 + Math.random() * 0.1 }), group: "step", gap: 0.12, small: true, duck: 0, vol: 1 };
  if (what in SPARE) return big(name, SPARE[what], 0);
  if (what in RIDE) return big(name, RIDE[what], what.endsWith("go") ? 0.9 : 0);
  return what in MOMENT ? big(name, MOMENT[what], what === "duck" || what === "quarter" ? 0 : what === "ascend" ? 1.6 : 0.6) : null;
}
/** The cue of that name (without its "c:"), or null for one nobody has written. */
export function told(name: string): Told | null { let t = known.get(name); if (t === undefined) known.set(name, (t = find(name))); return t; }
/** Every name there is, by group, for the tests and for tools/hear. */
export function names(of = ""): string[] {
  const k = Object.keys(KEEPERS), e = Object.keys(VOICE), all: Record<string, string[]> = { ult: Object.keys(ULT).map((c) => `ult:${c}`), boss: k.map((c) => `boss:${c}`), turn: k.map((c) => `turn:${c}`), stand: k.map((c) => `stand:${c}`), fell: k.map((c) => `fell:${c}`), wind: e.map((c) => `wind:${c}`), fall: e.map((c) => `fall:${c}`), moment: Object.keys(MOMENT), ride: Object.keys(RIDE), ability: Object.keys(SPARE), step: Object.keys(SOLES).map((c) => `step:${c}`), say: k.map((c) => `say:${c}`), mark: k.map((c) => `mark:${c}`), air: Object.keys(AIR_CUES).map((c) => `air:${c}`), own: Object.keys(OWN_CUES).map((c) => `own:${c}`) };
  return (of ? all[of] ?? [] : Object.values(all).flat()).map((n) => `c:${n}`);
}
