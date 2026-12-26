// The shelf: cues that are heard by the dozen are painted once into memory (off the main thread) and played from there.
// That costs one node instead of ten, lets each have a body and a tail, and brings all of them to the loudness that was
// asked for. Until something is on the shelf the engine paints it live.
import { loudest } from "./loud";
import { Pen } from "./pen";

export type Baked = { buf: AudioBuffer; gain: number };
export type Order = { name: string; dur: number; /** dB of its loudest 50 ms, as core/loud counts */ loud: number; make(p: Pen): void };

export class Shelf {
  private got = new Map<string, Baked>(); private busy: Promise<void> | null = null; private todo: Order[] = [];
  constructor(private noise: AudioBuffer) {}
  get(name: string) { return this.got.get(name) ?? null; }
  /** Puts more on the list; one after the other, so that no step of the game waits for it. */
  bake(list: Order[]) { this.todo.push(...list.filter((o) => !this.got.has(o.name))); return (this.busy ??= this.work().finally(() => { this.busy = null; })); }
  private async work() { for (let o = this.todo.shift(); o; o = this.todo.shift()) { try { this.got.set(o.name, await this.one(o)); } catch { /* it is painted live, as before */ } } }
  private async one(o: Order): Promise<Baked> {
    const rate = this.noise.sampleRate, c = new OfflineAudioContext(1, Math.ceil(o.dur * rate), rate); o.make(new Pen({ ctx: c, out: c.destination, noise: this.noise }, 0));
    const all = (await c.startRendering()).getChannelData(0); let end = all.length; while (end > 256 && Math.abs(all[end - 1]) < 0.0002) end--;
    const buf = c.createBuffer(1, end, rate), d = buf.getChannelData(0), fade = Math.min(end, Math.floor(rate * 0.004)); d.set(all.subarray(0, end)); for (let i = 0; i < fade; i++) d[end - 1 - i] *= i / fade;
    return { buf, gain: Math.min(8, 10 ** ((o.loud - loudest(d, rate, 0.05)) / 20)) };
  }
}
