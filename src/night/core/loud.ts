// How loud something is to an ear, not to a meter: the weighting of BS.1770 (deep notes count less, bright ones more), then
// the loudest stretch of a given length. The shelf of baked cues levels itself with it, and so do the tests.
type Bq = [number, number, number, number, number];
function run(d: Float32Array, [b0, b1, b2, a1, a2]: Bq) { const o = new Float32Array(d.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; }
const highpass = (f: number, q: number, rate: number): Bq => { const w = (2 * Math.PI * f) / rate, a = Math.sin(w) / (2 * q), c = Math.cos(w), n = 1 + a; return [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, (-2 * c) / n, (1 - a) / n]; };
const shelf = (f: number, db: number, rate: number): Bq => { const A = 10 ** (db / 40), w = (2 * Math.PI * f) / rate, c = Math.cos(w), k = 2 * Math.sqrt(A) * (Math.sin(w) / 2) * Math.SQRT2, n = A + 1 - (A - 1) * c + k; return [(A * (A + 1 + (A - 1) * c + k)) / n, (-2 * A * (A - 1 + (A + 1) * c)) / n, (A * (A + 1 + (A - 1) * c - k)) / n, (2 * (A - 1 - (A + 1) * c)) / n, (A + 1 - (A - 1) * c - k) / n]; };
/** The loudest `sec` seconds of `d` in dB, full scale being 0. */
export function loudest(d: Float32Array, rate: number, sec: number) {
  const k = run(run(d, shelf(1682, 4, rate)), highpass(38, 0.5, rate)), n = Math.floor(sec * rate); let s = 0, m = 0;
  for (let i = 0; i < k.length; i++) { s += k[i] * k[i]; if (i >= n) s -= k[i - n] * k[i - n]; if (s > m) m = s; }
  return 10 * Math.log10(m / n + 1e-12) - 0.69;
}
