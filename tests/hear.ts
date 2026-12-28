// Ears for a computer: plays a cue of the game into memory instead of the speakers and says how loud, how long and how
// bright it is. Used by tests/sound.spec.ts and tools/hear.cjs; runs in the page of the dev server and never ships.
import { Sound, type Cue } from "../src/night/core/audio";
import { Shelf } from "../src/night/core/bake";
import { BODIES } from "../src/night/core/body";
import { STEPS, VOICES } from "../src/night/core/cues";
import { Echo, impulse, type RoomId } from "../src/night/core/room";
import { loudest } from "../src/night/core/loud";

export const RATE = 44100;
export type Heard = { peak: number; loud: number; short: number; length: number; first: number; last: number; centre: number; bands: number[] };

const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Everything the page rolls while a cue is made is the same on every run. */
function rolled<T>(seed: number, f: () => T): T { const was = Math.random; Math.random = dice(seed); try { return f(); } finally { Math.random = was; } }

let hiss: Float32Array | null = null, shelf: Shelf | null = null, bare: Shelf | null = null;
function noiseOf(c: BaseAudioContext) {
  if (!hiss) { const r = dice(7); hiss = new Float32Array(RATE); for (let i = 0; i < RATE; i++) hiss[i] = r() * 2 - 1; }
  const b = c.createBuffer(1, RATE, RATE); b.getChannelData(0).set(hiss); return b;
}
/** One cue as the engine builds it, before the volume of the settings and the compressor. */
/** `thin`: the frequent cues as they were before they had a body (core/body). */
export async function render(cue: string, seconds = 6, seed = 1, thin = false): Promise<Float32Array> {
  const { c, s } = await engine(seconds, thin);
  rolled(seed, () => s.make(cue as Cue, 0.92 + Math.random() * 0.16));
  return (await c.startRendering()).getChannelData(0);
}
/** A whole stretch of a night: `script` is called sixty times a second and plays what it likes, with every limit of the
 *  engine in force. Returns what came out and how many cues were let through. */
export async function night(seconds: number, script: (play: (cue: string) => void, t: number) => void, seed = 1, thin = false) {
  const { c, s } = await engine(seconds + 3, thin); let now = 0, made = 0; const make = s.make;
  Object.defineProperty(c, "state", { get: () => "running" }); Object.defineProperty(c, "currentTime", { get: () => now }); s.enabled = true; s.mus = null;
  s.make = function (cue, r) { made++; make.call(this, cue, r); };
  rolled(seed, () => { for (now = 0; now < seconds; now += 1 / 60) script((cue) => s.play(cue as Cue), now); });
  return { sound: (await c.startRendering()).getChannelData(0), made };
}
async function engine(seconds: number, thin = false) {
  const c = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE); if (!shelf) { const was = Math.random; Math.random = dice((globalThis as { bakeSeed?: number }).bakeSeed ?? 3); shelf = new Shelf(noiseOf(c)); await shelf.bake([...VOICES, ...STEPS, ...BODIES]); bare = new Shelf(noiseOf(c)); await bare.bake(VOICES); Math.random = was; }
  const s = new Sound() as unknown as { enabled: boolean; mus: GainNode | null; play(cue: Cue): void; shelf: Shelf; ctx: BaseAudioContext; noise: AudioBuffer; sfx: GainNode; sink: AudioNode | null; make(cue: Cue, r: number): void };
  s.ctx = c; s.shelf = thin ? bare! : shelf; s.noise = noiseOf(c); s.sfx = c.createGain(); s.sfx.connect(c.destination); s.sink = s.sfx;
  return { c, s };
}

/** A sound in one of the rooms (core/room), left ear: dry and echo together. */
export async function inRoom(id: RoomId, d: Float32Array, seconds = 4): Promise<Float32Array> {
  const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE), src = c.createBufferSource(), b = c.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); src.buffer = b; src.connect(c.destination);
  const was = Math.random; Math.random = dice(5); try { new Echo(c, src, c.destination).go(id); } finally { Math.random = was; } src.start(); return (await c.startRendering()).getChannelData(0);
}
export const ears = (id: RoomId) => impulse(id, RATE, dice(5));

function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = (-2 * Math.PI) / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const p = i + k, q = p + l / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
export const BANDS = 20, LOW = 40, HIGH = 14000;
const N = 2048, WIN = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
/** Power per window and frequency, `hop` samples apart. */
export function stft(d: Float32Array, hop = 512) { const out: Float32Array[] = []; for (let s = -N / 2; s < d.length; s += hop) { const re = new Float32Array(N), im = new Float32Array(N); for (let i = 0; i < N; i++) re[i] = (d[s + i] ?? 0) * WIN[i]; fft(re, im); const p = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) p[i] = (re[i] ** 2 + im[i] ** 2) / (N * N * 0.09375); out.push(p); } return out; }

const db = (v: number) => 10 * Math.log10(v + 1e-12);
export function gauge(d: Float32Array): Heard {
  let peak = 0, end = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; if (a > 0.001) end = i; }
  const bands = new Array<number>(BANDS).fill(0); let sum = 0, mid = 0;
  for (const p of stft(d)) for (let i = 1; i < p.length; i++) { const f = (i * RATE) / N; if (f < LOW || f > HIGH) continue; bands[Math.min(BANDS - 1, Math.floor((Math.log(f / LOW) / Math.log(HIGH / LOW)) * BANDS))] += p[i]; sum += p[i]; mid += p[i] * Math.log2(f); }
  let first = 0, last = 0; for (let i = 0; i < 12; i++) first = Math.max(first, Math.abs(d[i])); const stop = Math.min(d.length - 1, end + 1); for (let i = Math.max(0, stop - 30); i <= stop; i++) last = Math.max(last, Math.abs(d[i]));
  return { peak, loud: loudest(d, RATE, 0.4), short: loudest(d, RATE, 0.05), length: end / RATE, first, last, centre: 2 ** (mid / (sum || 1)), bands: bands.map((b) => Math.sqrt(b / (sum || 1))) };
}
/** How far apart two sounds are: 0 the same, about 1 nothing in common. Colour, length and brightness count. */
export function apart(a: Heard, b: Heard) { let dot = 0, na = 0, nb = 0; for (let i = 0; i < BANDS; i++) { dot += a.bands[i] * b.bands[i]; na += a.bands[i] ** 2; nb += b.bands[i] ** 2; } return (1 - dot / Math.sqrt(na * nb || 1)) * 0.6 + Math.min(1, Math.abs(Math.log2(a.length / b.length)) / 2) * 0.2 + Math.min(1, Math.abs(Math.log2(a.centre / b.centre)) / 3) * 0.2; }

/** The sound as a picture: time to the right, pitch upwards, the wave under it. */
export function picture(name: string, d: Float32Array, h: Heard, w = 300, tall = 150) {
  const c = document.createElement("canvas"); c.width = w; c.height = tall + 46; const g = c.getContext("2d")!; g.fillStyle = "#07080f"; g.fillRect(0, 0, c.width, c.height);
  const sec = Math.max(0.25, h.length + 0.05), part = d.subarray(0, Math.floor(sec * RATE)), hop = Math.max(64, Math.floor(part.length / w)), S = stft(part, hop), im = g.createImageData(w, tall);
  for (let x = 0; x < w; x++) for (let y = 0; y < tall; y++) { const f = LOW * (HIGH / LOW) ** (1 - y / tall), p = S[Math.min(S.length - 1, Math.floor((x / w) * S.length))], v = Math.max(0, Math.min(1, (db(p[Math.min(N / 2 - 1, Math.round((f * N) / RATE))]) + 90) / 62)), i = (y * w + x) * 4; im.data[i] = 255 * Math.min(1, v * 1.7); im.data[i + 1] = 255 * v * v; im.data[i + 2] = 255 * Math.min(1, 0.09 + v * (1 - v) * 1.9); im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); g.fillStyle = "#5af0c8"; for (let x = 0; x < w; x++) { let m = 0; for (let i = Math.floor((x / w) * part.length), e = Math.floor(((x + 1) / w) * part.length); i < e; i++) m = Math.max(m, Math.abs(part[i])); const q = Math.max(1, Math.round(m * 40)); g.fillRect(x, tall + 16 - q / 2, 1, q); }
  g.fillStyle = "#fff"; g.font = "11px monospace"; g.fillText(name, 4, 12); g.fillStyle = "#a8b0c8"; g.fillText(`${h.length.toFixed(2)}s pk ${h.peak.toFixed(2)} ${h.loud.toFixed(0)}/${h.short.toFixed(0)}dB ${Math.round(h.centre)}Hz`, 4, tall + 42); return c;
}
