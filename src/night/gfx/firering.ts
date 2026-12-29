// Boss arena fire: a real pixel fire simulation (the classic "Doom fire" spread) running in polar space.
// Every slot around the ring holds a column of heat. The base row is fed every tick, modulated by slow waves
// along the ring so the wall licks up in tongues; heat climbs one row per tick, cools by a random step and
// drifts sideways like wind. The columns are then stood on the ring's rim in screen space, hottest pixel wins,
// so where the wall is seen edge-on it reads as one continuous blaze instead of stacked sprites.

import { ringGl } from "./ringgl";
import { pen, surface } from "./surface";

const SLOTS = 1536; // columns around the ring, about one per pixel of rim at the largest radius
const H = 54; // tallest flame in px
const MAX = 36;
// Black-red-orange-yellow-white ramp (after the Doom PSX fire palette), alpha fading in at the cold end.
const RAMP: [number, number, number][] = [
  [7, 7, 7], [31, 7, 7], [47, 15, 7], [71, 15, 7], [87, 23, 7], [103, 31, 7], [119, 31, 7], [143, 39, 7], [159, 47, 7],
  [175, 63, 7], [191, 71, 7], [199, 71, 7], [223, 79, 7], [223, 87, 7], [223, 87, 7], [215, 95, 7], [215, 95, 7],
  [215, 103, 15], [207, 111, 15], [207, 119, 15], [207, 127, 15], [207, 135, 23], [199, 135, 23], [199, 143, 23],
  [199, 151, 31], [191, 159, 31], [191, 159, 31], [191, 167, 39], [191, 167, 39], [191, 175, 47], [183, 175, 47],
  [183, 183, 47], [183, 183, 55], [207, 207, 111], [223, 223, 159], [239, 239, 199], [255, 255, 255],
];
const COLOR = new Uint32Array(MAX + 1);
for (let i = 1; i <= MAX; i++) {
  const [r, g, b] = RAMP[i];
  const a = i < 4 ? 70 + i * 40 : 255;
  COLOR[i] = (a << 24) | (b << 16) | (g << 8) | r; // little-endian RGBA
}

// The dice of the fire come round again after 6063 throws (1261 come once before that), so they are thrown once and written
// down for a whole tick: how much a cell cools, which way it drifts, and where the base leaves a gap.
const THROWS = SLOTS * H, FIRST = 1261, ROUND = 6063; let COOL: Uint8Array | null = null, SIDE: Int8Array, GAP: Uint8Array;
function dice() {
  if (COOL) return COOL; const n = FIRST + ROUND + THROWS; COOL = new Uint8Array(n); SIDE = new Int8Array(n); GAP = new Uint8Array(n);
  for (let k = 0, s = 12345; k < n; k++) { s = (s * 1103515245 + 12345) >>> 0; const r = s >>> 16; COOL[k] = (r & 7) === 0 ? 2 : (r >> 3) & 1; SIDE[k] = (((r >> 3) % 3) - 1) * H; GAP[k] = (r & 15) === 0 ? 12 : 0; } // cools ~0.6 per row: tongues reach 40-54 px
  return COOL;
}
const COS = Float64Array.from({ length: SLOTS }, (_, i) => Math.cos((i / SLOTS) * Math.PI * 2)), SIN = Float64Array.from({ length: SLOTS }, (_, i) => Math.sin((i / SLOTS) * Math.PI * 2));

let fires = 0; // several rings may burn (gfx/warm, one per night): each names its own heat
export class FireRing {
  private heat = new Uint8Array(SLOTS * H);
  // In main memory although it changes every frame: the pixels come from there, and the first `putImageData` onto a canvas
  // on the card held up a frame by 21 ms.
  private canvas = surface(1, 1);
  private ctx = pen(this.canvas);
  private img: ImageData | null = null;
  private px: Uint32Array | null = null;
  private top: Uint8Array | null = null;
  private acc = 0;
  private t = 0;
  private at = 0; private ticks = 0; private id = (fires += 1e9);
  private feet = new Int16Array(SLOTS * 2);

  // Advance the simulation; it runs at a fixed 40 ticks per second whatever the frame rate. After a hitch it does not make up
  // for more than two of them: eight at once were the next hitch.
  update(dt: number) {
    this.t += dt;
    this.acc = Math.min(2.9 / 40, this.acc + dt);
    while (this.acc >= 1 / 40) {
      this.acc -= 1 / 40;
      this.tick();
    }
  }
  private tick() {
    const h = this.heat, cool = dice(), t = this.t; let k = this.at; this.ticks++;
    // Feed the base: full heat with slow tongues travelling around the ring and random gaps that read as licks.
    for (let i = 0; i < SLOTS; i++) {
      const wave = Math.sin(i * 0.045 + t * 2.1) * 0.5 + Math.sin(i * 0.11 - t * 3.7) * 0.35 + Math.sin(i * 0.007 + t * 0.8) * 0.3;
      h[i * H] = (wave > -0.25 ? MAX : MAX - 10) - GAP[k++];
    }
    // Spread upward: each cell takes the one below, cooled by 0-2 and pushed one slot sideways at random.
    for (let i = 0, own = 0; i < SLOTS; i++, own += H) {
      const seam = i === 0 || i === SLOTS - 1; let v = h[own];
      for (let y = 1; y < H; y++, k++) { const d = v - cool[k]; let o = own + y + SIDE[k]; if (seam) o = (o + THROWS) % THROWS; h[o] = d & ~(d >> 31); v = h[own + y]; }
    }
    this.at = FIRST + ((k - FIRST) % ROUND);
  }

  // Draw the ring on the low-res buffer: centre (cx, cy) and radius rr in buffer pixels.
  // part: 0 all of it, 1 only the far half (behind whoever stands inside), 2 only the near half.
  draw(c: CanvasRenderingContext2D, cx: number, cy: number, rr: number, w: number, hgt: number, part = 0) {
    // Skip the whole thing when the ring is entirely off screen.
    if (cx + rr < -4 || cx - rr > w + 4 || cy + rr < -4 || cy - rr - H > hgt + 4) return;
    const feet = this.feet, gl = ringGl();
    if (gl) { for (let i = 0, o = 0; i < SLOTS; i++, o += 2) { const by = cy + SIN[i] * rr, on = !part || by < cy === (part === 1); feet[o] = on ? Math.round(cx + COS[i] * rr) : -9999; feet[o + 1] = on ? Math.round(by) : -9999; } if (gl.fire(c, this.heat, SLOTS, H, this.id + this.ticks, feet, COLOR, w, hgt)) return; }
    if (this.canvas.width !== w || this.canvas.height !== hgt || !this.img) {
      this.canvas.width = w; this.canvas.height = hgt;
      this.img = this.ctx.createImageData(w, hgt);
      this.px = new Uint32Array(this.img.data.buffer);
      this.top = new Uint8Array(w * hgt);
    }
    const px = this.px!, top = this.top!, heat = this.heat;
    px.fill(0); top.fill(0);
    for (let i = 0; i < SLOTS; i++) {
      const bx = cx + COS[i] * rr, by = cy + SIN[i] * rr;
      if (bx < -6 || bx > w + 6 || by < -2 || by - H > hgt || (part && by < cy !== (part === 1))) continue;
      for (let y = 0; y < H; y++) {
        const v = heat[i * H + y];
        if (!v) continue;
        const X = Math.round(bx), Y = Math.round(by) - y;
        if (Y < 0 || Y >= hgt) continue;
        for (let k = 0; k < 2; k++) {
          const xx = X + k;
          if (xx < 0 || xx >= w) continue;
          const o = Y * w + xx;
          if (v > top[o]) { top[o] = v; px[o] = COLOR[v]; }
        }
      }
    }
    this.ctx.putImageData(this.img!, 0, 0);
    c.drawImage(this.canvas, 0, 0);
  }
}
