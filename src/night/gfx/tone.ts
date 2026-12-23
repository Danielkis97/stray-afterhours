// Every part of the city has its own night: amber brown at the market, violet under the neon, green in the park, teal at
// the water, rust in the yards. Same brightness everywhere; only the colour of the dark, of the light and how rich it is.
import type { Sky } from "./weather";

/** dark, bright: what is added to shadows and to lit places. rich: 1 = colours as painted. figures: how far whoever stands
 *  in the street keeps his own colours instead of taking those of the night. */
export type Grade = { dark: [number, number, number]; bright: [number, number, number]; rich: number; figures: number };
export const PLAIN: Grade = { dark: [-0.006, 0, 0.014], bright: [0.018, 0.008, -0.008], rich: 1.09, figures: 0 };
type Night = Omit<Grade, "figures"> & { amb: string };
const CITY: Night[] = [
  { amb: "#746587", dark: [0.002, -0.005, 0.018], bright: [0.03, 0.006, -0.026], rich: 1.12 }, // The Market
  { amb: "#5d56a5", dark: [0.004, -0.009, 0.034], bright: [0.012, -0.006, 0.014], rich: 1.18 }, // Neon Row
  { amb: "#4d7676", dark: [-0.011, 0.004, 0.012], bright: [0.004, 0.012, -0.016], rich: 1.1 }, // Moon Park
  { amb: "#40789a", dark: [-0.015, 0.005, 0.016], bright: [-0.004, 0.012, 0], rich: 1.12 }, // The Spillway
  { amb: "#7b636c", dark: [0.006, -0.004, 0.008], bright: [0.026, 0.002, -0.02], rich: 1.06 }, // The Train Yard
];
const n = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16), of = (q: Night, wet: number, haze: number) => [n(q.amb, 1), n(q.amb, 3), n(q.amb, 5), ...q.dark, ...q.bright, q.rich + wet * 0.05 - haze * 0.04];

/** Goes over from one night to the next when the player crosses into another part of the city. */
export class Tone {
  private now: number[] | null = null;
  readonly grade: Grade = { ...PLAIN, dark: [...PLAIN.dark], bright: [...PLAIN.bright], figures: 0.65 };
  constructor(private sky: Sky) {}
  step(dt: number, district: number) {
    const to = of(CITY[district] ?? CITY[0], this.sky === "rain" ? 1 : 0, this.sky === "mist" ? 1 : 0), k = 1 - Math.exp(-dt * 2.2);
    const v = this.now ??= to; for (let i = 0; i < v.length; i++) v[i] += (to[i] - v[i]) * k;
    for (let i = 0; i < 3; i++) { this.grade.dark[i] = v[3 + i]; this.grade.bright[i] = v[6 + i]; } this.grade.rich = v[9];
    return "#" + v.slice(0, 3).map((q) => Math.round(q).toString(16).padStart(2, "0")).join("");
  }
}
