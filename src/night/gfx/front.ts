// What shines (lamp glass, a mushroom, crystals, a stall full of bulbs) is laid over the finished night a second time. Whoever
// stands in front of it hides it: without that a face before a lamp burned out to white. Drawing only.
type Body = { foot: number; img: HTMLCanvasElement; x: number; y: number; w: number; h: number; flip: boolean };

export class Front {
  private n = 0; private list: Body[] = []; private sheet: HTMLCanvasElement | null = null;
  begin() { this.n = 0; }
  /** Somebody stands here: the picture with its upper left corner (whole pixels on the screen), mirrored about its own middle or not, how far down the feet are and how large it is drawn. */
  stand(img: HTMLCanvasElement, x: number, y: number, foot: number, flip = false, size = 1) {
    const b = (this.list[this.n] ??= { foot: 0, img, x: 0, y: 0, w: 0, h: 0, flip: false }); this.n++; b.img = img; b.w = img.width * size; b.h = img.height * size; b.x = x; b.y = y; b.foot = foot; b.flip = flip;
  }
  /** The part of a glow that is still to be seen; the same picture where nobody is in the way. Good until the next call. */
  seen(img: HTMLCanvasElement, x: number, y: number, foot: number): HTMLCanvasElement {
    let c: CanvasRenderingContext2D | null = null, out = img;
    for (let i = 0; i < this.n; i++) {
      const b = this.list[i]; if (b.foot <= foot || b.x >= x + img.width || b.y >= y + img.height || b.x + b.w <= x || b.y + b.h <= y) continue;
      if (!c) {
        const s = (this.sheet ??= document.createElement("canvas")); s.width = img.width; s.height = img.height; // empties it as well
        c = s.getContext("2d")!; c.imageSmoothingEnabled = false; c.drawImage(img, 0, 0); c.globalCompositeOperation = "destination-out"; out = s;
      }
      c.save(); c.translate(b.x - x + (b.flip ? b.w : 0), b.y - y); if (b.flip) c.scale(-1, 1); c.drawImage(b.img, 0, 0, b.w, b.h); c.restore();
    }
    return out;
  }
}
