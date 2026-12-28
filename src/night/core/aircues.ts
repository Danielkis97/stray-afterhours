// What the five borders of a keeper's ring sound like (game/airs), painted with the instruments of core/pen like every
// other big cue. `c:air:<kind>` when the ring stands, the rest when one of its rules does something.
import type { Pen } from "./pen";

type Def = [vol: number, make: (p: Pen, k: number, v: number) => void];
const spark = (p: Pen, at: number, vol: number, hz = 2600) => { p.air({ at, dur: 0.05, vol, f: [hz * 1.4, hz * 0.6], q: 1.4 }); p.tone({ at, dur: 0.06, vol: vol * 0.35, hz: [hz * 0.5, hz * 0.12], type: "square", cut: [3200, 700] }); };
const horn = (p: Pen, at: number, dur: number, vol: number, hz = 58) => { p.tone({ at, dur, vol, a: 0.18, hold: 0.75, hz: [hz * 0.96, hz, hz, hz * 0.9], type: "sawtooth", cut: [180, 520, 460, 160], q: 1.5, dirt: 1.2 }); p.tone({ at, dur, vol: vol * 0.45, a: 0.22, hold: 0.7, hz: [hz * 1.5, hz * 1.5, hz * 1.38], type: "sawtooth", cut: [260, 620, 200] }); p.air({ at, dur, vol: vol * 0.35, a: 0.2, hold: 0.6, type: "lowpass", f: [240, 500, 180], q: 0.8 }); };
export const AIR_CUES: Record<string, Def> = {
  // A match, and the whole street catches.
  fire: [0.8, (p) => { p.air({ dur: 0.1, vol: 0.08, f: [5200, 2600], q: 1.2 }); p.air({ at: 0.09, dur: 1.1, vol: 0.2, a: 0.22, type: "lowpass", f: [260, 1500, 420], q: 0.8 }); p.drum(0.12, 0.12, 95, 40, 0.5, 0.1); p.grains(0.25, 0.9, 16, 0.05, 1400, 4200, 0.018, 2); }],
  // The harbour, from a long way off, twice.
  fog: [0.85, (p) => { horn(p, 0, 1.05, 0.085); horn(p, 1.15, 0.8, 0.045, 55); p.air({ dur: 1.9, vol: 0.035, a: 0.7, hold: 0.3, f: [900, 500, 1200], q: 0.4 }); }],
  // The breaker falls and the street winds down.
  dark: [0.85, (p) => { p.drum(0, 0.18, 180, 48, 0.22, 0.6); p.metal({ dur: 0.18, vol: 0.03, hz: 260, parts: [1, 2.3, 3.9] }); p.tone({ at: 0.03, dur: 1.1, vol: 0.055, hold: 0.35, hz: [230, 110, 30], type: "sawtooth", cut: [2000, 480, 90], q: 2 }); [0.62, 0.74, 1.1].forEach((d, i) => spark(p, d, 0.07 - i * 0.015)); }],
  // The drains give up, and the water comes round the corner.
  flood: [0.85, (p) => { p.bubbles(0, 0.5, 12, 0.045, 160, 460); p.air({ at: 0.2, dur: 1.5, vol: 0.17, a: 0.55, hold: 0.2, type: "lowpass", f: [220, 1300, 380], q: 0.9 }); p.air({ at: 0.5, dur: 1.2, vol: 0.05, a: 0.4, f: [1800, 3200, 1200], q: 0.5 }); }],
  // Two whoops of a siren, and a long pull of tape.
  cordon: [0.7, (p) => { [0, 0.36].forEach((at) => p.tone({ at, dur: 0.32, vol: 0.045, a: 0.02, hold: 0.7, hz: [420, 980, 620], type: "sawtooth", cut: [1400, 2600, 1200], q: 1.4 })); p.air({ at: 0.72, dur: 0.6, vol: 0.09, a: 0.03, hold: 0.7, f: [2400, 3600, 5200], q: 1.6, trem: [0.7, 46, 74] }); p.drum(1.34, 0.08, 220, 120, 0.08, 0.7); }],
  // The horn that lifts the fog.
  horn: [0.6, (p) => horn(p, 0, 0.95, 0.075, 65)],
  // In here, out there.
  swap: [0.7, (p) => { p.air({ dur: 0.3, vol: 0.12, a: 0.18, f: [600, 2600], q: 0.8 }); p.air({ at: 0.26, dur: 0.4, vol: 0.09, f: [2600, 420], q: 0.7 }); p.tone({ at: 0.24, dur: 0.4, vol: 0.03, hz: [330, 494, 440] }); }],
  // A buoy, and water that has made up its mind.
  tide: [0.6, (p) => { p.bell(0, 392, 0.03, 1.1, 0.6); p.bell(0.42, 370, 0.022, 1, 0.6); p.air({ at: 0.3, dur: 1.1, vol: 0.09, a: 0.6, type: "lowpass", f: [260, 900, 500], q: 0.8 }); }],
  // A lamp that has not given up yet.
  hum: [0.5, (p) => { p.tone({ dur: 0.9, vol: 0.03, a: 0.3, hold: 0.8, hz: [98, 104, 122], type: "sawtooth", cut: [300, 900, 1800], q: 2, trem: [0.4, 25, 50] }); spark(p, 0.02, 0.035, 3000); }],
  flare: [0.85, (p) => { spark(p, 0, 0.14, 2200); p.air({ dur: 0.5, vol: 0.15, f: [7000, 900], q: 0.4 }); p.drum(0, 0.13, 170, 52, 0.3, 0.3); [660, 990, 1320].forEach((hz, i) => p.tone({ at: 0.01 * i, dur: 0.8, vol: 0.022 - i * 0.005, hz: [hz, hz * 0.98] })); }],
  // Tape can take more than one thinks.
  twang: [0.75, (p) => { p.tone({ dur: 0.45, vol: 0.075, hz: [150, 310, 190, 230], type: "triangle", vib: [34, 17] }); p.air({ dur: 0.09, vol: 0.08, f: [2600, 1200], q: 1 }); p.tone({ at: 0.02, dur: 0.3, vol: 0.03, hz: [600, 1240, 760], type: "sawtooth", cut: [2600, 900], q: 3 }); }],
  // Who is on the way: a needle that searches, a bit of a voice, gone.
  radio: [0.55, (p) => { p.air({ dur: 0.55, vol: 0.05, a: 0.03, hold: 0.7, f: [1400, 3000, 900, 2100], q: 1.4, trem: [0.5, 13, 31] }); p.throat({ at: 0.18, dur: 0.3, vol: 0.05, hz: [190, 230, 180], say: ["o", "a", "u"], size: 1.1, rough: 0.3, breath: 0.5 }); p.tone({ at: 0.55, dur: 0.12, vol: 0.02, hz: [880, 660], type: "square", cut: [1800, 900] }); }],
};
/** The games of the keepers (game/mechanics): `c:own:<what>`. */
export const OWN_CUES: Record<string, Def> = {
  // Something of his own begins: two notes that ask a question.
  start: [0.6, (p) => { p.bell(0, 330, 0.04, 0.5, 0.5); p.bell(0.14, 494, 0.045, 0.7, 0.5); p.air({ dur: 0.25, vol: 0.05, a: 0.1, f: [900, 2400], q: 0.9 }); }],
  // He was fooled: a bonk, and the answer to the question.
  win: [0.85, (p) => { p.drum(0, 0.12, 240, 70, 0.3, 0.3); p.metal({ dur: 0.35, vol: 0.05, hz: 520, parts: [1, 1.5, 2.7] }); [494, 659, 988].forEach((hz, i) => p.bell(0.08 + i * 0.09, hz, 0.045, 0.7, 0.5)); }],
  // It went his way.
  lose: [0.7, (p) => { p.tone({ dur: 0.5, vol: 0.06, hz: [220, 165, 104], type: "triangle", vib: [8, 7] }); p.drum(0, 0.1, 120, 45, 0.25, 0.2); }],
  // Something heavy comes down.
  drop: [0.85, (p) => { p.drum(0, 0.2, 130, 34, 0.45, 0.4); p.metal({ at: 0.01, dur: 0.5, vol: 0.06, hz: 180, parts: [1, 1.9, 3.3, 4.7] }); p.air({ dur: 0.3, vol: 0.12, type: "lowpass", f: [1400, 200], q: 0.7 }); }],
  // A rope that has found somebody.
  tie: [0.7, (p) => { p.air({ dur: 0.22, vol: 0.09, f: [700, 3200, 1200], q: 1.2 }); p.tone({ at: 0.14, dur: 0.22, vol: 0.05, hz: [180, 260], type: "triangle" }); }],
  // A card on a table.
  card: [0.55, (p) => { p.air({ dur: 0.09, vol: 0.1, f: [3200, 1400], q: 1 }); p.drum(0.06, 0.05, 300, 140, 0.12, 0.5); }],
};
