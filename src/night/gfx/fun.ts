import { Pix } from "./pixel";
import { hash2 } from "../core/rng";

// Sprites for the street-junk skill pool (owner 27.10.: "the game shouldn't take itself seriously"): city pigeons,
// glitter grenades, grandma's slipper, a disco ball, rental e-scooters and a phone charger. Hand-pixelled with an
// ink outline like the Strays, animated frame by frame, cached once.
const cache = new Map<string, HTMLCanvasElement>();
function make(key: string, w: number, h: number, paint: (p: Pix) => void, outline = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(w, h);
  paint(p);
  if (outline) p.outline("#14111f");
  const cv = p.canvas();
  cache.set(key, cv);
  return cv;
}

// ---------------------------------------------------------------- pigeon
// A fat city pigeon in flight, facing right: grey body, dark wing bars, the green-purple sheen on the neck, orange
// eye and pink feet tucked in. Four wing frames (up, mid, down, mid) and a head bob.
export function pigeon(frame: number) {
  const f = ((frame % 4) + 4) % 4;
  return make(`pigeon:${f}`, 24, 20, (p) => {
    const bob = f === 2 ? 1 : 0;
    // Tail fan.
    p.poly([[3, 11 + bob], [8, 9 + bob], [8, 13 + bob]], "#5a6070");
    p.hline(3, 11 + bob, 2, "#2a2e3a");
    // Body.
    p.ball(11, 11 + bob, 6, 4, "#9aa0b4", "#c8ccd8", "#6a7086");
    p.hline(8, 14 + bob, 6, "#7a8096");
    // Neck sheen and head.
    p.ball(16, 8 + bob, 3, 3, "#6a5a8a", "#8ad8a0", "#4a3a6a");
    p.ball(18, 6 + bob, 3, 3, "#8a90a4", "#b8bccc", "#5a6074");
    p.set(19, 5 + bob, "#ff9a2a"); p.set(19, 4 + bob, "#14111f");
    p.rect(21, 6 + bob, 2, 1, "#3a3a44"); p.set(21, 7 + bob, "#e8d8c8");
    // Feet.
    p.rect(10, 15 + bob, 2, 1, "#ff8a9a"); p.rect(13, 15 + bob, 2, 1, "#ff8a9a");
    // Wing by frame.
    const wing: number[][][] = [
      [[9, 9], [13, 9], [16, 1], [11, 2]],
      [[9, 9], [14, 9], [17, 6], [10, 6]],
      [[9, 10], [14, 10], [16, 16], [10, 15]],
      [[9, 9], [14, 9], [17, 6], [10, 6]],
    ];
    const w = wing[f].map(([x, y]) => [x, y + bob]);
    p.poly(w, "#7a8098");
    p.line(w[0][0], w[0][1], w[2][0], w[2][1], "#b8bccc");
    p.line(w[0][0] + 1, w[0][1], w[3][0] + 1, w[3][1], "#3a3e50");
  });
}
// The falling payload and what it leaves on the street.
export function dropping() {
  return make("dropping", 5, 6, (p) => { p.disc(2, 3, 2, "#f4f4ec"); p.set(2, 1, "#ffffff"); p.set(3, 4, "#a8b0a0"); });
}
export function splat(r: number) {
  const R = Math.max(4, Math.round(r / 2) * 2);
  return make(`splat:${R}`, R * 2 + 6, R + 6, (p) => {
    const cx = R + 3, cy = R / 2 + 3;
    for (let i = 0; i < 9; i++) { const a = hash2(i, R, 1) * Math.PI * 2, d = R * (0.2 + hash2(i, R, 2) * 0.7); p.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.5, 1 + hash2(i, R, 3) * 2, "#e8eadc"); }
    p.ellipse(cx, cy, R * 0.6, R * 0.32, "#f4f4ec");
    p.ellipse(cx - 1, cy - 1, R * 0.3, R * 0.14, "#ffffff");
    for (let i = 0; i < 4; i++) p.set(cx + (hash2(i, R, 5) - 0.5) * R, cy + (hash2(i, R, 6) - 0.5) * R * 0.4, i % 2 ? "#8ac85a" : "#6a7a5a");
  });
}

// ---------------------------------------------------------------- glitter grenade
// A hot-pink ball with a star sticker and a sparkling fuse. Two fuse frames.
export function glitterBomb(frame: number) {
  const f = frame & 1;
  return make(`glitter:${f}`, 14, 16, (p) => {
    p.ball(7, 10, 5, 5, "#ff5ab8", "#ffc8ec", "#b81a7a");
    p.poly([[7, 7], [8, 9], [10, 9], [8.5, 10.5], [9, 12.5], [7, 11.3], [5, 12.5], [5.5, 10.5], [4, 9], [6, 9]], "#ffe08a");
    p.rect(6, 4, 3, 2, "#c8c8d8");
    p.line(8, 4, 10, 1, "#c8a070");
    if (f) { p.set(11, 0, "#ffffff"); p.set(10, 0, "#ffd25c"); p.set(12, 1, "#ff9ad8"); } else { p.set(11, 1, "#ffffff"); p.set(12, 0, "#5ad8ff"); }
  });
}
// Glitter that never really goes away: a pink-violet sheen on the floor with a few tiles of mirror flake.
export function glitterPatch(r: number) {
  const R = Math.max(6, Math.round(r / 3) * 3);
  return make(`gpatch:${R}`, R * 2 + 4, Math.ceil(R * 1.4) + 4, (p) => {
    const cx = R + 2, cy = Math.ceil(R * 0.7) + 2;
    const cols = ["#ff5ab8", "#c39bff", "#5ad8ff", "#ffe08a", "#ffffff"];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const dx = (x - cx) / R, dy = (y - cy) / (R * 0.7), d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const h = hash2(x, y, R);
      if (h < 0.22 * (1 - d * 0.6)) p.set(x, y, cols[Math.floor(hash2(y, x, 7) * cols.length)]);
      else if (h < 0.5 && d < 0.85) p.set(x, y, "#4a1a4a");
    }
  }, false);
}

// ---------------------------------------------------------------- grandma's slipper
// A fuzzy pink house slipper with a white pom-pom, seen from above, toe to the right.
export function slipper(stink = false) {
  const C = stink ? { sole: "#5a6a3a", in: "#8a9a52", up: "#a8bc6a", hi: "#d8e8a0", fluff: "#eef6c8" } : { sole: "#8a2a52", in: "#d8608a", up: "#ff8ab4", hi: "#ffc0d8", fluff: "#ffe8f2" };
  return make(`slipper:${stink ? 1 : 0}`, 24, 14, (p) => {
    // Sole: a foot shape, round heel on the left, broad toe on the right.
    p.ellipse(6, 7, 4, 3.5, C.sole); p.ellipse(16, 7, 6, 5, C.sole); p.rect(6, 4, 10, 7, C.sole);
    // Insole showing at the open heel.
    p.ellipse(6, 7, 3, 2.5, C.in); p.rect(6, 5, 5, 5, C.in);
    // Fluffy upper over the front, lit from the top-left, with a fuzzy dithered rim.
    p.ellipse(16, 7, 5.5, 4.5, C.up); p.rect(11, 3, 5, 9, C.up);
    p.ellipse(15, 5, 3.5, 2, C.hi);
    for (let y = 2; y <= 12; y++) if ((y & 1) === 0) p.set(11, y, C.fluff);
    for (let x = 12; x <= 20; x += 2) { p.set(x, 2, C.fluff); p.set(x + 1, 12, C.up); }
    // Pom-pom.
    p.disc(17, 7, 2.5, "#ffffff"); p.set(16, 6, "#ffffff"); p.set(18, 8, "#d8d8e8"); p.set(19, 7, "#e8e8f4");
    if (stink) { p.set(6, 6, "#4a5a2a"); p.set(8, 8, "#4a5a2a"); }
  });
}

// ---------------------------------------------------------------- disco ball
// A mirror ball on a short chain: facets in a grid whose highlights travel around it (4 frames).
export function discoBall(frame: number) {
  const f = ((frame % 4) + 4) % 4;
  return make(`disco:${f}`, 22, 28, (p) => {
    p.vline(11, 0, 6, "#8a8ea8");
    p.rect(9, 5, 5, 2, "#c8ccd8");
    const cx = 11, cy = 16, R = 9;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      if (x * x + y * y > R * R) continue;
      const fx = Math.floor((x + R + f * 2) / 3), fy = Math.floor((y + R) / 3);
      const lit = -x - y + (((fx + fy) % 3) - 1) * 4;
      const seam = (x + R + f * 2) % 3 === 0 || (y + R) % 3 === 0;
      p.set(cx + x, cy + y, seam ? "#3a3e58" : lit > 6 ? "#ffffff" : lit > 0 ? "#c8d8f0" : lit > -6 ? "#8a9ab8" : "#5a6280");
    }
    // Coloured glints that move with the frame.
    const glints = [["#ff5ab8", -4, -4], ["#5ad8ff", 3, -2], ["#ffe08a", -1, 4], ["#8cf05a", 5, 4]];
    for (let i = 0; i < glints.length; i++) { const [c, gx, gy] = glints[(i + f) % glints.length] as [string, number, number]; p.set(cx + gx, cy + gy, c); }
    p.set(cx - 5, cy - 5, "#ffffff"); p.set(cx - 4, cy - 6, "#ffffff");
  });
}

// ---------------------------------------------------------------- e-scooter
// A rental e-scooter rolling to the right: green deck, grey stem, handlebar, glowing headlight and spinning wheels.
export function scooter(frame: number) {
  const f = frame & 1;
  return make(`scooter:${f}`, 22, 22, (p) => {
    // Stem and handlebar.
    p.line(16, 17, 15, 3, "#8a90a4", 2);
    p.rect(12, 2, 7, 2, "#3a3e50");
    p.set(18, 6, "#fff6a0"); p.set(19, 6, "#ffffff"); p.set(19, 7, "#fff6a0");
    // Deck with the rental-company stripe.
    p.rect(4, 16, 13, 3, "#3ad08a"); p.hline(4, 16, 13, "#8af0c0"); p.hline(5, 18, 11, "#1a8a5a");
    p.rect(8, 17, 4, 1, "#ffffff");
    // Wheels with spokes that turn.
    for (const wx of [5, 16]) {
      p.disc(wx, 19, 3, "#2a2a34"); p.disc(wx, 19, 1.6, "#8a8ea8");
      if (f) { p.set(wx, 17, "#c8ccd8"); p.set(wx, 21, "#c8ccd8"); } else { p.set(wx - 2, 19, "#c8ccd8"); p.set(wx + 2, 19, "#c8ccd8"); }
    }
    // Kick stand and a little spark trail at the back.
    p.line(3, 18, 1, 20, "#5a5e70");
  });
}

// ---------------------------------------------------------------- charger plug
// The end of a phone cable: white USB-C plug with a metal tip.
export function plug() {
  return make("plug", 9, 5, (p) => { p.rect(0, 1, 6, 3, "#f0f0f6"); p.hline(0, 1, 6, "#ffffff"); p.rect(6, 1, 3, 3, "#a8acc0"); p.set(8, 2, "#e8ecf8"); });
}

// Rotated copies (nearest-neighbour, 16 steps) for things that spin in flight, like the slipper.
const rot = new Map<string, HTMLCanvasElement>();
export function rotated(img: HTMLCanvasElement, key: string, angle: number) {
  const step = ((Math.round((angle / (Math.PI * 2)) * 16) % 16) + 16) % 16, k = `${key}:${step}`;
  const hit = rot.get(k);
  if (hit) return hit;
  const s = Math.ceil(Math.hypot(img.width, img.height)) + 2, cv = document.createElement("canvas");
  cv.width = cv.height = s;
  const c = cv.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  c.translate(s / 2, s / 2); c.rotate((step / 16) * Math.PI * 2); c.drawImage(img, -img.width / 2, -img.height / 2);
  // Snap partial alpha from the rotation back to hard pixels.
  const d = c.getImageData(0, 0, s, s);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
  c.putImageData(d, 0, 0);
  rot.set(k, cv);
  return cv;
}

// ---------------------------------------------------------------- kitchen-raid pool (owner 28.10.: the last generic
// skills become street junk too): extra-hot sauce, pizza slices, ice cubes, an open fridge, frozen peas, flip-flops.

// A squat bottle of extra-hot sauce: red body, green screw cap, a white label with a chili on it.
export function hotSauce() {
  return make("hotsauce", 9, 16, (p) => {
    p.rect(3, 0, 3, 3, "#3ac85a"); p.hline(3, 0, 3, "#8af0a0");
    p.rect(3, 3, 3, 2, "#e8402a");
    p.ball(4.5, 10, 4, 5.5, "#e8402a", "#ff9a7a", "#a81a1a");
    p.rect(1, 8, 7, 5, "#f6f0e0"); p.hline(1, 8, 7, "#ffffff");
    p.line(3, 11, 6, 9, "#e8402a"); p.set(6, 9, "#3ac85a");
    p.set(2, 5, "#ffd0c0");
  });
}
// A slice of pepperoni pizza flying tip first (to the right): golden crust, molten cheese, pepperoni, a drip.
export function pizzaSlice() {
  return make("pizza", 16, 12, (p) => {
    p.poly([[1, 1], [15, 6], [1, 11]], "#ffd25c");
    p.poly([[3, 2], [14, 6], [3, 10]], "#ffe890");
    p.rect(0, 1, 3, 11, "#d88a3a"); p.vline(0, 2, 9, "#f0b060"); p.vline(2, 2, 9, "#a85a1a");
    p.disc(6, 4, 1.5, "#d83a3a"); p.disc(9, 7, 1.5, "#d83a3a"); p.disc(5, 8, 1.4, "#d83a3a");
    p.set(6, 3, "#ff7a6a"); p.set(9, 6, "#ff7a6a");
    p.set(11, 8, "#ffe890"); p.set(11, 9, "#ffd25c");
  });
}
// A slushie ice cube: a pale blue block with a bright top face and a crack.
export function iceCube() {
  return make("icecube", 8, 8, (p) => {
    p.rect(0, 0, 8, 8, "#7ad0f0");
    p.poly([[0, 0], [7, 0], [5, 2], [0, 2]], "#e8faff");
    p.rect(5, 2, 3, 6, "#4a9ac8");
    p.set(2, 4, "#ffffff"); p.set(3, 5, "#bff0ff"); p.line(1, 6, 3, 4, "#bff0ff");
  });
}
// A fridge carried along with its door hanging open: cold light spilling out, shelves, a milk carton (2 frames of mist).
export function fridge(frame: number) {
  const f = frame & 1;
  return make(`fridge:${f}`, 22, 26, (p) => {
    p.rect(1, 1, 13, 24, "#e8ecf4"); p.vline(1, 1, 24, "#ffffff"); p.vline(13, 1, 24, "#b8c0d0");
    p.rect(3, 3, 9, 20, "#d8f6ff");
    p.hline(3, 10, 9, "#9ac8e0"); p.hline(3, 16, 9, "#9ac8e0");
    p.rect(4, 5, 3, 5, "#ffffff"); p.rect(4, 5, 3, 1, "#5a8ad8");
    p.rect(8, 12, 3, 4, "#ffe08a"); p.disc(6, 19, 1.5, "#8cf05a"); p.rect(8, 18, 3, 4, "#ff9a7a");
    p.poly([[14, 1], [21, 4], [21, 23], [14, 25]], "#d0d6e4"); p.vline(20, 5, 17, "#a8b0c4");
    p.rect(16, 11, 1, 5, "#8a90a4");
    const m = f ? 1 : 0;
    p.set(5, 2 - m, "#ffffff"); p.set(9, 1 + m, "#e8faff");
  });
}
// A bag of frozen peas: crinkled green plastic, a pea picture, frost on the corners.
export function peasBag() {
  return make("peas", 12, 13, (p) => {
    p.rect(1, 2, 10, 10, "#3aa84a"); p.hline(1, 2, 10, "#8af07a"); p.vline(10, 3, 9, "#1a6a2a");
    p.rect(2, 0, 8, 2, "#2a8a3a"); p.hline(3, 0, 6, "#5ac85a");
    p.rect(2, 5, 8, 5, "#f6f0e0");
    for (const [x, y] of [[3, 6], [5, 7], [7, 6]]) { p.rect(x, y, 2, 2, "#5ad84a"); p.set(x, y, "#b8ff9a"); }
    p.set(1, 11, "#e8faff"); p.set(10, 2, "#e8faff"); p.set(2, 11, "#bff0ff"); p.set(9, 11, "#e8faff");
  });
}
// A red flip-flop seen from above, toe up, with a thong strap; on fire when it's hot.
export function flipflop(hot: boolean) {
  return make(`flipflop:${hot ? 1 : 0}`, 9, 16, (p) => {
    p.ellipse(4, 4, 3.5, 3.5, "#e84a3a"); p.ellipse(4, 11, 3, 4, "#e84a3a"); p.rect(1, 4, 7, 7, "#e84a3a");
    p.ellipse(4, 5, 2.4, 2.4, "#ff8a6a"); p.rect(2, 6, 5, 6, "#ff8a6a");
    p.line(4, 3, 1, 8, "#3a6ad0"); p.line(4, 3, 7, 8, "#3a6ad0"); p.set(4, 3, "#ffe08a"); p.set(3, 4, "#8ab8ff"); p.set(5, 4, "#8ab8ff");
    if (hot) { p.set(1, 13, "#ffd25c"); p.set(7, 13, "#ffd25c"); p.set(4, 15, "#ff7a3a"); }
  });
}
