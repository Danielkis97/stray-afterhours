// Every part of the city has its own night: amber brown at the market, violet under the neon, green in the park, teal at
// the water, rust in the yards. Same brightness everywhere; only the colour of the dark, of the light and how rich it is.
import type { Sky } from "./weather";

/** dark, bright: what is added to shadows and to lit places. rich: 1 = colours as painted. figures: how far whoever stands
 *  in the street keeps his own colours instead of taking those of the night. */
export type Grade = { dark: [number, number, number]; bright: [number, number, number]; rich: number; figures: number };
export const PLAIN: Grade = { dark: [-0.006, 0, 0.014], bright: [0.018, 0.008, -0.008], rich: 1.09, figures: 0 };
type Night = Omit<Grade, "figures"> & { amb: string };
const CITY: Night[] = [
  { amb: "#7a5f8c", dark: [0.01, -0.006, 0.022], bright: [0.044, 0.008, -0.04], rich: 1.2 }, // The Market: plum shade, lantern gold
  { amb: "#5a4cb2", dark: [0.012, -0.014, 0.05], bright: [0.03, -0.014, 0.02], rich: 1.27 }, // Neon Row: violet and pink
  { amb: "#3f7a78", dark: [-0.02, 0.01, 0.012], bright: [0.004, 0.02, -0.022], rich: 1.18 }, // Moon Park: deep green under silver
  { amb: "#41718f", dark: [-0.02, 0.004, 0.022], bright: [0.006, 0.014, -0.006], rich: 1.08 }, // The Spillway: cold water blue
  { amb: "#86606a", dark: [0.014, -0.004, 0.006], bright: [0.042, 0, -0.034], rich: 1.14 }, // The Train Yard: rust and soot
];
/** The five floors of the Depths, about as bright as each other: who goes down sees that he has come somewhere else. */
export const BELOW: Night[] = [
  { amb: "#4c7690", dark: [-0.014, 0.004, 0.022], bright: [0.024, 0.012, -0.02], rich: 1.14 }, // The Cistern: cold tiles under old water
  { amb: "#86644e", dark: [0.014, 0, -0.006], bright: [0.046, 0.006, -0.04], rich: 1.18 }, // Rat Warrens: earth and stolen candles
  { amb: "#825a72", dark: [0.014, -0.008, 0.014], bright: [0.044, 0.002, -0.032], rich: 1.18 }, // Old Mains: copper, rust and steam
  { amb: "#4a7c62", dark: [-0.018, 0.01, 0.004], bright: [0.008, 0.022, -0.022], rich: 1.18 }, // The Outfall: what the city lets go
  { amb: "#5c58a8", dark: [0.008, -0.012, 0.044], bright: [0.03, -0.008, 0.012], rich: 1.22 }, // Lost Line: a train that still has its lights on
];
/** The four quarters of The Tower, as bright as they always were (they are lit by their own dial, see gfx/towerart). */
export const CLIMBS: Night[] = [
  { amb: "#7a6a70", dark: [0.012, -0.002, 0.002], bright: [0.044, 0.014, -0.036], rich: 1.15 }, // The Works: brass and dust
  { amb: "#5c7690", dark: [-0.014, 0.004, 0.026], bright: [0.012, 0.014, 0.01], rich: 1.12 }, // The Belfry: cold steel
  { amb: "#8a8694", dark: [0, -0.004, 0.022], bright: [0.03, 0.018, -0.012], rich: 1.09 }, // The Four Faces: pale enamel
  { amb: "#6660a4", dark: [0.006, -0.012, 0.044], bright: [0.032, -0.004, 0.014], rich: 1.22 }, // The Last Stroke: the open sky
];
/** The town and the eight lands round it, in the order of gfx/skies AIR: what the dark and the light lean towards out there. */
export const LANDS: Omit<Grade, "figures">[] = [
  { dark: [0.006, -0.004, 0.018], bright: [0.032, 0.008, -0.024], rich: 1.14 }, // Lowbell: lamps and wet stone
  { dark: [-0.012, 0.002, 0.03], bright: [0.008, 0.014, 0.022], rich: 1.08 }, // frost: blue shade, clean light
  { dark: [0.012, -0.008, 0.02], bright: [0.044, 0.004, -0.014], rich: 1.2 }, // hot springs: rose and copper
  { dark: [-0.014, 0.006, 0.016], bright: [0.004, 0.02, -0.004], rich: 1.05 }, // graves: pale and green
  { dark: [-0.016, 0.008, 0.006], bright: [0.022, 0.018, -0.026], rich: 1.17 }, // woods: moss, and gold where a lamp hangs
  { dark: [0.008, -0.008, 0.03], bright: [0.036, -0.002, -0.006], rich: 1.14 }, // heights: violet rock
  { dark: [-0.006, -0.002, 0.03], bright: [0.034, 0.016, -0.024], rich: 1.2 }, // meadow: a summer night
  { dark: [-0.012, 0.002, 0.026], bright: [0.042, 0.014, -0.03], rich: 1.17 }, // beach: sea and fires
  { dark: [-0.012, 0.01, -0.004], bright: [0.018, 0.022, -0.03], rich: 1.13 }, // marsh: brown water, green lights
];
/** How much mist lies on the ground of each land. On pale ground its flat banks look like puddles, so snow and sand have none; graves, springs and marsh have a mist of their own on top (gfx/skies). */
export const BANKS = [0.12, 0, 0.14, 0.2, 0.22, 0, 0.08, 0, 0.2];
export function landMist(w: ArrayLike<number>): number { let s = 0, q = 0; for (let a = 0; a < BANKS.length; a++) { const k = w[a] ?? 0; s += k; q += BANKS[a] * k; } return s ? q / s : 0; }
const land: Grade = { dark: [0, 0, 0], bright: [0, 0, 0], rich: 1, figures: 0.4 };
/** Between two lands the colours are mixed by how much of each lies in the air (`w`, one number for every land). */
export function landGrade(w: ArrayLike<number>): Grade {
  let s = 0, rich = 0; for (let i = 0; i < 3; i++) land.dark[i] = land.bright[i] = 0;
  for (let a = 0; a < LANDS.length; a++) { const k = w[a] ?? 0; if (k < 0.004) continue; const q = LANDS[a]; s += k; rich += q.rich * k; for (let i = 0; i < 3; i++) { land.dark[i] += q.dark[i] * k; land.bright[i] += q.bright[i] * k; } }
  if (!s) return PLAIN; for (let i = 0; i < 3; i++) { land.dark[i] /= s; land.bright[i] /= s; } land.rich = rich / s; return land;
}
const n = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16), of = (q: Night, wet: number, haze: number) => [n(q.amb, 1), n(q.amb, 3), n(q.amb, 5), ...q.dark, ...q.bright, q.rich + wet * 0.05 - haze * 0.04];

/** Goes over from one night to the next when the player crosses into another part of the city. */
export class Tone {
  private now: number[] | null = null;
  readonly grade: Grade = { ...PLAIN, dark: [...PLAIN.dark], bright: [...PLAIN.bright], figures: 0.65 };
  constructor(private sky: Sky, private nights: Night[] = CITY) {}
  step(dt: number, district: number) {
    const to = of(this.nights[district] ?? this.nights[0], this.sky === "rain" ? 1 : 0, this.sky === "mist" ? 1 : 0), k = 1 - Math.exp(-dt * 2.2);
    const v = this.now ??= to; for (let i = 0; i < v.length; i++) v[i] += (to[i] - v[i]) * k;
    for (let i = 0; i < 3; i++) { this.grade.dark[i] = v[3 + i]; this.grade.bright[i] = v[6 + i]; } this.grade.rich = v[9];
    return "#" + v.slice(0, 3).map((q) => Math.round(q).toString(16).padStart(2, "0")).join("");
  }
}
