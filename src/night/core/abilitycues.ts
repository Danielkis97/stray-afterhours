import type { Pen } from "./pen";

// The sounds of the twelve abilities (game/abilities) and of the moment one is learned. Names without their "c:"; short
// and dry, because a hand that presses a key wants an answer and not a song.
export const SPARE: Record<string, [vol: number, make: (p: Pen, k: number) => void]> = {
  learn: [0.9, (p) => { p.bell(0, 440, 0.06, 1, 0.8); p.bell(0.14, 660, 0.05, 1.1, 0.8); p.air({ dur: 0.5, vol: 0.05, a: 0.3, f: [900, 5200], q: 1.4 }); }],
  shutter: [1, (p) => { p.air({ dur: 0.02, vol: 0.16, f: [5200, 3800], q: 1.2 }); p.tone({ dur: 0.03, vol: 0.06, hz: [1900, 900], type: "square" }); p.air({ at: 0.06, dur: 0.03, vol: 0.12, f: [3600, 2400], q: 1.2 }); p.tone({ at: 0.08, dur: 0.5, vol: 0.02, a: 0.1, hz: [900, 3400] }); }],
  stance: [1, (p) => { p.air({ dur: 0.22, vol: 0.1, a: 0.12, f: [2200, 8200], q: 1.8 }); p.metal({ at: 0.1, dur: 0.6, vol: 0.03, hz: 1840, parts: [1, 1.51, 2.12] }); p.drum(0, 0.12, 110, 55, 0.3, 0.3); }],
  parry: [1, (p, k) => { p.metal({ dur: 0.42, vol: 0.05, hz: 2350 * k, parts: [1, 1.43, 2.3, 3.6] }); p.air({ dur: 0.05, vol: 0.14, f: [7200, 3000], q: 0.8 }); p.drum(0, 0.08, 220, 90, 0.12, 0.2); }],
  door: [1, (p) => { p.air({ dur: 0.42, vol: 0.14, a: 0.05, type: "lowpass", f: [300, 1900, 240], q: 0.9 }); p.tone({ dur: 0.34, vol: 0.05, hz: [70, 150, 60], type: "sawtooth", cut: [300, 1100, 200], dirt: 1.6 }); p.grains(0.05, 0.35, 8, 0.06, 1200, 4200); }],
  stack: [1, (p) => { [0, 0.09, 0.18].forEach((at, i) => { p.drum(at, 0.13, 190 - i * 30, 70, 0.16, 0.6); p.air({ at, dur: 0.04, vol: 0.07, f: [1600, 700], q: 0.8 }); }); p.tone({ at: 0.26, dur: 0.3, vol: 0.012, a: 0.1, hz: [2400, 2900], vib: [30, 12] }); }],
  windup: [1, (p) => { for (let i = 0; i < 9; i++) p.air({ at: i * 0.042, dur: 0.014, vol: 0.12, f: [2600 + i * 220, 1800], q: 2.4 }); p.metal({ at: 0.4, dur: 0.4, vol: 0.04, hz: 880, parts: [1, 2.32, 3.87] }); }],
  spring: [1, (p, k) => { p.tone({ dur: 0.36, vol: 0.09, hz: [190 * k, 620 * k, 420 * k], type: "triangle", vib: [55, 24] }); p.air({ dur: 0.05, vol: 0.08, f: [2400, 1200], q: 1 }); }],
  vanish: [1, (p) => { p.air({ dur: 0.34, vol: 0.12, a: 0.03, f: [3200, 380], q: 1.2 }); p.tone({ dur: 0.3, vol: 0.05, hz: [320, 70], type: "sine" }); }],
  clockout: [1, (p) => { p.metal({ dur: 0.1, vol: 0.05, hz: 620, parts: [1, 2.3] }); p.drum(0.02, 0.1, 160, 60, 0.14, 0.7); p.throat({ at: 0.08, dur: 0.6, vol: 0.05, a: 0.1, hold: 0.5, hz: [150, 230, 120], say: ["u", "o", "u"], size: 0.9, breath: 0.8 }); }],
  heave: [1, (p) => { p.throat({ dur: 0.3, vol: 0.13, a: 0.03, hold: 0.5, hz: [105, 160, 130], say: ["o", "a", "o"], size: 0.72, rough: 0.4, rate: 40 }); p.air({ at: 0.05, dur: 0.2, vol: 0.06, f: [500, 1500], q: 1 }); }],
  orbit: [1, (p) => { p.tone({ dur: 0.62, vol: 0.05, a: 0.1, hold: 0.4, hz: [180, 420, 300], trem: [0.6, 7, 15] }); p.tone({ at: 0.03, dur: 0.6, vol: 0.02, a: 0.1, hz: [900, 1500, 1200], trem: [0.6, 11, 19] }); p.air({ dur: 0.4, vol: 0.04, a: 0.2, f: [600, 3000], q: 2.5 }); }],
};
