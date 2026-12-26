// The room around the sounds: one small echo per place, worked out from noise instead of a recording. A blow between two
// houses comes back short and dry, in the sewer it hangs in the pipe, in the tower the stone answers.
export type RoomId = "street" | "depths" | "tower" | "town";
/** `sec`: until nothing is left of it; `wet`: how much of it is heard; `lid`: how bright it starts and ends (Hz); `walls`: the first answers, [seconds, how strong]. */
type Room = { sec: number; wet: number; lid: [number, number]; walls: [number, number][] };
export const ROOMS: Record<RoomId, Room> = {
  street: { sec: 0.62, wet: 0.17, lid: [4200, 900], walls: [[0.034, 0.9], [0.052, 0.65], [0.091, 0.5], [0.13, 0.3]] },
  depths: { sec: 1.9, wet: 0.29, lid: [2600, 420], walls: [[0.013, 0.7], [0.024, 0.7], [0.043, 0.55], [0.067, 0.45], [0.19, 0.4], [0.38, 0.22]] },
  tower: { sec: 1.35, wet: 0.26, lid: [5600, 1300], walls: [[0.019, 0.8], [0.041, 0.6], [0.058, 0.5], [0.104, 0.35]] },
  town: { sec: 0.4, wet: 0.1, lid: [3600, 1200], walls: [[0.027, 0.8], [0.061, 0.5]] },
};
/** The two ears of a room. Each holds the same energy as a single dry click, so `wet` alone says how much there is. */
export function impulse(id: RoomId, rate: number, roll: () => number = Math.random): [Float32Array, Float32Array] {
  const R = ROOMS[id], n = Math.ceil(R.sec * rate), ear = (side: number) => {
    const d = new Float32Array(n); let low = 0, dc = 0;
    for (const [at, v] of R.walls) { const s = Math.floor((at + side * 0.0007 * (1 + roll())) * rate); for (let i = 0; i < 40 && s + i < n; i++) d[s + i] += (roll() * 2 - 1) * v * 1.6 * (1 - i / 40); }
    for (let i = 0; i < n; i++) {
      const t = i / rate, k = i / n; d[i] += (roll() * 2 - 1) * Math.min(1, t / 0.02) * 0.6; d[i] *= Math.exp(-6.2 * k);
      // The high notes die first, and the lowest never get into the room: that is mud, not space.
      const f = R.lid[0] * (R.lid[1] / R.lid[0]) ** k, a = 1 - Math.exp((-2 * Math.PI * f) / rate); low += (d[i] - low) * a; dc += (low - dc) * 0.022; d[i] = (low - dc) * (k > 0.9 ? (1 - k) * 10 : 1);
    }
    let e = 0; for (const v of d) e += v * v; const g = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) d[i] *= g; return d;
  };
  return [ear(-1), ear(1)];
}
/** The echo between `from` and `to`. `go` leads into another room; it falls silent for a moment instead of jumping. */
export class Echo {
  id: RoomId | null = null;
  private conv: ConvolverNode; private wet: GainNode; private t: ReturnType<typeof setTimeout> | undefined; private made = new Map<RoomId, AudioBuffer>();
  constructor(private ctx: BaseAudioContext, from: AudioNode, to: AudioNode) { this.conv = ctx.createConvolver(); this.conv.normalize = false; this.wet = ctx.createGain(); this.wet.gain.value = 0; from.connect(this.conv); this.conv.connect(this.wet); this.wet.connect(to); }
  private buffer(id: RoomId) { let b = this.made.get(id); if (!b) { const [l, r] = impulse(id, this.ctx.sampleRate); b = this.ctx.createBuffer(2, l.length, this.ctx.sampleRate); b.getChannelData(0).set(l); b.getChannelData(1).set(r); this.made.set(id, b); } return b; }
  go(id: RoomId) {
    if (this.id === id) return; const first = this.id === null; this.id = id; clearTimeout(this.t); const g = this.wet.gain, into = () => { this.conv.buffer = this.buffer(id); g.setTargetAtTime(ROOMS[id].wet, this.ctx.currentTime, 0.08); };
    if (first) { this.conv.buffer = this.buffer(id); g.value = ROOMS[id].wet; } else { g.setTargetAtTime(0, this.ctx.currentTime, 0.04); this.t = setTimeout(into, 240); }
  }
}
