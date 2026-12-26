// The van and the lift that take somebody home, in the states the street atlas has no picture of: a side door that slides, a
// grating that folds away, a light on the road. Painted once out of the pictures that are there, then only laid down.
import { lift } from "./diveart";
import { vanSprite } from "./fx";
import { pixLine } from "./pixline";
import { glowOf } from "./streetatlas";
import { pen, surface } from "./surface";

export type Ride = { img: HTMLCanvasElement; glow: HTMLCanvasElement | null; ax: number; ay: number };
export const STEPS = 3; // how many pictures a door has between shut (0) and open
const kept = new Map<string, Ride>(), copy = (img: HTMLCanvasElement) => { const o = surface(img.width, img.height); pen(o).drawImage(img, 0, 0); return o; };
/** Where the door of the van is in its picture. */
const DOOR = { x: 17, y: 23, w: 13, h: 14 };

/** The van with its door `door` steps open. `f` swaps the lamps on the roof. */
export function van(f: number, door: number): Ride {
  const id = `van${f % 2}:${door}`, hit = kept.get(id); if (hit) return hit;
  const s = vanSprite(f), g0 = glowOf(s.img), out: Ride = { img: s.img, glow: g0, ax: s.ax, ay: s.ay };
  if (!g0) return out; // still the painted one: the atlas is on its way
  if (door > 0) {
    const { x, y, w, h } = DOOR, img = (out.img = copy(s.img)), glow = (out.glow = copy(g0)), c = pen(img), g = pen(glow), slid = door * 4, put = (col: string, px: number, py: number, pw: number, ph: number) => { c.fillStyle = col; c.fillRect(px, py, pw, ph); };
    // Inside: a lamp, a warm wall, a bench, the step.
    put("#14111f", x, y, w, h); put("#7a4a30", x + 1, y + 1, w - 2, h - 5); put("#b87840", x + 2, y + 1, w - 4, 4); put("#e8b060", x + 3, y + 1, w - 6, 2); put("#fff4c8", x + 4, y + 1, w - 8, 1);
    put("#256a50", x + 1, y + h - 6, w - 2, 2); put("#3a9a72", x + 1, y + h - 7, w - 2, 1); put("#3a2c34", x + 1, y + h - 4, w - 2, 3); put("#a8acb8", x, y + h, w, 1);
    // The door itself, one pixel proud of the side it slides along.
    c.drawImage(s.img, x, y, w, h, x - slid, y - 1, w, h); put("#14111f", x - slid - 1, y - 1, 1, h + 1); put("#14111f", x - slid + w, y - 1, 1, h + 1); put("#14111f", x - slid, y + h - 1, w, 1); put("#e4e8f4", x - slid, y - 1, w, 1);
    put("#14111f", x - slid + w - 3, y + 6, 2, 1);
    g.fillStyle = "#8a5228"; g.fillRect(x - slid + w + 1, y + 1, slid - 2, h - 5); g.fillStyle = "#ffe0a0"; g.fillRect(Math.max(x + 3, x - slid + w + 1), y + 1, Math.min(w - 6, slid - 1), 2);
  }
  kept.set(id, out); return out;
}

/** What two headlights lay on a wet road, from the lamp to the right. */
let road: HTMLCanvasElement | null = null;
export const BEAM = 128;
export function beam(): HTMLCanvasElement {
  if (road) return road;
  const H = 46, o = surface(BEAM, H), c = pen(o), d = c.createImageData(BEAM, H), grid = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let x = 0; x < BEAM; x++) for (let y = 0; y < H; y++) {
    const half = 3 + x * 0.15, q = Math.abs(y - H / 2 + 0.5) / half; if (q >= 1) continue;
    const v = (1 - x / BEAM) ** 0.9 * (1 - q * q) * 4 + (grid[(y & 3) * 4 + (x & 3)] / 16 - 0.5), n = Math.max(0, Math.min(4, Math.round(v))); if (!n) continue;
    const i = (y * BEAM + x) * 4; d.data[i] = 255; d.data[i + 1] = 232; d.data[i + 2] = 178; d.data[i + 3] = [0, 22, 46, 74, 104][n];
  }
  c.putImageData(d, 0, 0); return (road = o);
}

/** The lift without anything in front of it, and the piece of it that is in front of whoever stands inside. */
export const cage = (f: number): Ride => { const s = lift(f); return { img: s.img, glow: glowOf(s.img), ax: s.ax, ay: s.ay }; };
export const LINTEL = 25;
/** The folding grate before it, `open` steps to the side. The same size and foot as the lift. */
export function grate(open: number): HTMLCanvasElement {
  const id = `grate${open}`, hit = kept.get(id); if (hit) return hit.img;
  const o = surface(60, 74), c = pen(o), w = 42 * (1 - (open / STEPS) * 0.8), n = 6, top = 24, foot = 63, at = (i: number) => Math.round(9 + (i * w) / (n - 1));
  for (let i = 0; i + 1 < n; i++) for (let y = top + 20; y + 9 <= foot; y += 9) { pixLine(c, at(i), y, at(i + 1), y + 8, 1, "#4a5266"); pixLine(c, at(i), y + 8, at(i + 1), y, 1, "#5e6880"); }
  for (let i = 0; i < n; i++) { c.fillStyle = "#0c0e1a"; c.fillRect(at(i) + 1, top, 1, foot - top); c.fillStyle = i === n - 1 ? "#d8a830" : "#a4aec6"; c.fillRect(at(i), top, 1, foot - top); }
  kept.set(id, { img: o, glow: null, ax: 30, ay: 68 }); return o;
}
