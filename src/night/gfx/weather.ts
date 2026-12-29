// The night's weather (owner 21.11.: "das Maximum rausholen"): each run draws its sky from its seed. Rain falls in
// slanted streaks and splashes on the street; every street light and sign throws a shivering reflection on the wet
// asphalt beneath it, the trick that makes pixel cities at night read as wet; mist drifts across the screen. Drawing
// only: nothing here touches the simulation, so replays stay exact.
import { hash2 } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx, type CityMap } from "../world/map";
import type { Renderer } from "./renderer";
import { pen } from "./surface";

export type Sky = "rain" | "mist" | "clear";
export const skyOf = (seed: number): Sky => { const h = hash2(seed | 0, 7, 3); return h < 0.45 ? "rain" : h < 0.75 ? "mist" : "clear"; };
type Light = { x: number; y: number; r: number; color: string; a?: number };
const WET = new Set<number>([T.Road, T.Parking, T.Sidewalk, T.Plaza, T.Alley, T.Yard, T.Quay, T.Bridge]);

let mistTex: HTMLCanvasElement | null = null;
function mist() {
  if (mistTex) return mistTex;
  const S = 256, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = pen(cv);
  // Soft blobs drawn with wrap-around so the texture tiles without a seam.
  for (let i = 0; i < 26; i++) {
    const x = hash2(i, 1, 9) * S, y = hash2(i, 2, 9) * S, r = 30 + hash2(i, 3, 9) * 60;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, "#c8d0ff30"); g.addColorStop(1, "#c8d0ff00");
      c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  return (mistTex = cv);
}

export class Weather {
  private drops: { x: number; y: number; v: number; l: number }[] = [];
  private splash: { x: number; y: number; t: number }[] = [];
  constructor(readonly sky: Sky) {}

  // Every light standing over wet ground paints a narrow, broken streak on the street below it.
  reflections(c: CanvasRenderingContext2D, r: Renderer, map: CityMap, lights: Light[], t: number) {
    const k = this.sky === "rain" ? 1 : this.sky === "mist" ? 0.7 : 0.45;
    c.globalCompositeOperation = "lighter";
    for (const l of lights) {
      if (l.r < 24) continue;
      const gx = l.x, gy = l.y + 22, tx = Math.floor(gx / TILE), ty = Math.floor((gy + 8) / TILE);
      if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H || !WET.has(map.tiles[idx(tx, ty)])) continue;
      const sx = Math.round(gx - r.ox), sy = Math.round(gy - r.oy), len = Math.round(l.r * 0.6);
      if (sx < -20 || sx > r.w + 20 || sy < -len || sy > r.h + 10) continue;
      const a = (l.a ?? 1) * 0.3 * k;
      c.globalAlpha = a; c.drawImage(r.glow(l.color, 16), sx - 3, sy, 6, len);
      c.fillStyle = l.color;
      for (let q = 0; q < 6; q++) {
        const yy = sy + 2 + q * Math.round(len / 7), ww = Math.max(1, Math.round((6 - q) * 1.1 + Math.sin(t * 4 + q * 1.7 + l.x * 0.1) * 1.4));
        c.globalAlpha = a * (1.3 - q / 5); c.fillRect(sx - ww + Math.round(Math.sin(t * 2.3 + q + l.y) * 1), yy, ww * 2, 1);
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }

  overlay(c: CanvasRenderingContext2D, r: Renderer, map: CityMap | null, dt: number, t: number, lowFx: boolean) {
    const W = r.w, H = r.h;
    if (this.sky === "rain") {
      const n = lowFx ? 70 : 170;
      while (this.drops.length < n) this.drops.push({ x: Math.random() * 4000, y: Math.random() * 4000, v: 260 + Math.random() * 140, l: 4 + Math.random() * 5 });
      this.drops.length = n;
      c.fillStyle = "#a8bcff";
      c.globalAlpha = r.full && !lowFx ? 0.2 : 0.32; // there the drops in front of a lamp are bright, the others hardly to be seen
      c.beginPath();
      for (const d of this.drops) {
        d.y += d.v * dt; d.x -= d.v * 0.22 * dt;
        const x = (((d.x - r.ox) % W) + W) % W, y = (((d.y - r.oy) % H) + H) % H;
        const rx = Math.round(x), ry = Math.round(y), h = Math.round(d.l / 2); c.rect(rx, ry - h, 1, h); c.rect(rx + 1, ry - h * 2, 1, h); // two whole-pixel steps, one path
      }
      c.fill();
      // Splashes on the street. On the graphics card every drop draws its ring there itself, on wet ground only (gfx/gpu).
      const rings = r.full && !lowFx; for (let i = 0; i < (rings ? 0 : lowFx ? 2 : 5); i++) {
        const x = Math.random() * W, y = Math.random() * H, wx = Math.floor((x + r.ox) / TILE), wy = Math.floor((y + r.oy) / TILE);
        if (map && wx >= 0 && wy >= 0 && wx < MAP_W && wy < MAP_H && !WET.has(map.tiles[idx(wx, wy)])) continue;
        this.splash.push({ x: x + r.ox, y: y + r.oy, t: 0 });
      }
      c.fillStyle = "#c8d8ff";
      for (const s of this.splash) {
        s.t += dt;
        const k = s.t / 0.22, sx = Math.round(s.x - r.ox), sy = Math.round(s.y - r.oy), rr = 1 + Math.round(k * 2);
        c.globalAlpha = 0.45 * (1 - k);
        c.fillRect(sx - rr, sy, 1, 1); c.fillRect(sx + rr, sy, 1, 1); if (k < 0.4) c.fillRect(sx, sy - 1, 1, 1);
      }
      this.splash = this.splash.filter((s) => s.t < 0.22);
    }
    if (this.sky !== "clear" && !lowFx && !r.full) { // on the graphics card the mist lies on the ground and the lamps shine into it (gfx/gpu)
      const m = mist(), ox = Math.round(((-(r.ox * 0.6 + t * 7) % 256) + 256) % 256) - 256, oy = Math.round(((-(r.oy * 0.6 + t * 2) % 256) + 256) % 256) - 256;
      c.globalCompositeOperation = "screen"; c.globalAlpha = this.sky === "mist" ? 0.32 : 0.2;
      for (let y = oy; y < H; y += 256) for (let x = ox; x < W; x += 256) c.drawImage(m, x, y);
      c.globalCompositeOperation = "source-over";
    }
    c.globalAlpha = 1;
  }
}
