// Boss arena fire: a real pixel fire simulation (the classic "Doom fire" spread) running in polar space.
// Every slot around the ring holds a column of heat. The base row is fed every tick, modulated by slow waves
// along the ring so the wall licks up in tongues; heat climbs one row per tick, cools by a random step and
// drifts sideways like wind. The columns are then stood on the ring's rim in screen space, hottest pixel wins,
// so where the wall is seen edge-on it reads as one continuous blaze instead of stacked sprites.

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
  private seed = 12345;
  private rand() { this.seed = (this.seed * 1103515245 + 12345) >>> 0; return this.seed >>> 16; }

  // Advance the simulation; it runs at a fixed 40 ticks per second whatever the frame rate.
  update(dt: number) {
    this.t += dt;
    this.acc = Math.min(0.2, this.acc + dt);
    while (this.acc >= 1 / 40) {
      this.acc -= 1 / 40;
      this.tick();
    }
  }
  private tick() {
    const h = this.heat;
    // Feed the base: full heat with slow tongues travelling around the ring and random gaps that read as licks.
    for (let i = 0; i < SLOTS; i++) {
      const wave = Math.sin(i * 0.045 + this.t * 2.1) * 0.5 + Math.sin(i * 0.11 - this.t * 3.7) * 0.35 + Math.sin(i * 0.007 + this.t * 0.8) * 0.3;
      const base = wave > -0.25 ? MAX : MAX - 10;
      h[i * H] = (this.rand() & 15) === 0 ? base - 12 : base;
    }
    // Spread upward: each cell takes the one below, cooled by 0-2 and pushed one slot sideways at random.
    for (let i = 0; i < SLOTS; i++) {
      for (let y = 1; y < H; y++) {
        const r = this.rand();
        const src = h[i * H + y - 1];
        const cool = (r & 7) === 0 ? 2 : (r >> 3) & 1; // ~0.6 per row: tongues reach 40-54 px
        const dst = (i + SLOTS + ((r >> 3) % 3) - 1) % SLOTS;
        h[dst * H + y] = src > cool ? src - cool : 0;
      }
    }
  }

  // Draw the ring on the low-res buffer: centre (cx, cy) and radius rr in buffer pixels.
  // part: 0 all of it, 1 only the far half (behind whoever stands inside), 2 only the near half.
  draw(c: CanvasRenderingContext2D, cx: number, cy: number, rr: number, w: number, hgt: number, part = 0) {
    if (this.canvas.width !== w || this.canvas.height !== hgt || !this.img) {
      this.canvas.width = w; this.canvas.height = hgt;
      this.img = this.ctx.createImageData(w, hgt);
      this.px = new Uint32Array(this.img.data.buffer);
      this.top = new Uint8Array(w * hgt);
    }
    const px = this.px!, top = this.top!, heat = this.heat;
    px.fill(0); top.fill(0);
    // Skip the whole thing when the ring is entirely off screen.
    if (cx + rr < -4 || cx - rr > w + 4 || cy + rr < -4 || cy - rr - H > hgt + 4) return;
    for (let i = 0; i < SLOTS; i++) {
      const a = (i / SLOTS) * Math.PI * 2, bx = cx + Math.cos(a) * rr, by = cy + Math.sin(a) * rr;
      if (bx < -6 || bx > w + 6 || by < -2 || by - H > hgt || (part === 1 && by >= cy) || (part === 2 && by < cy)) continue;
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
