import { atlasCrop } from "./streetatlas";
import { Pix } from "./pixel";
import { hash2 } from "../core/rng";
import { STRAY_ART } from "../strays";
import { pen } from "./surface";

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
  const art = atlasCrop("disco", ((frame % 4) + 4) % 4);
  if (art) return art;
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
  const art = atlasCrop("scooter", frame & 1);
  if (art) return art;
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
  const c = pen(cv);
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
  const art = atlasCrop("fridge", frame & 1);
  if (art) return art;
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

// ---------------------------------------------------------------- character junk, part 1 (owner 28.10.: every Stray
// gets more skills of its own, unique and funny). Alley Cat, Ronin, The Don and Smoker.

// A laser pointer: a little metal pen with a red button, the dot it throws drawn by the renderer.
export function laserPen() {
  return make("laserpen", 16, 6, (p) => { p.rect(0, 1, 13, 4, "#8a90a4"); p.hline(0, 1, 13, "#c8ccd8"); p.rect(13, 2, 3, 2, "#3a3e50"); p.rect(5, 1, 2, 1, "#e84a3a"); p.set(15, 2, "#ff5a5a"); });
}
// A hairball: a wet grey-brown tangle with stray hairs sticking out (2 wobble frames).
export function hairball(frame: number) {
  const f = frame & 1;
  return make(`hairball:${f}`, 12, 11, (p) => {
    p.ball(6, 6, 4.5, 4, "#8a7a6a", "#c8b8a0", "#4a3e34");
    p.line(2, 4, 4, 6, "#5a4a3a"); p.line(7, 3, 9, 7, "#5a4a3a"); p.line(3, 8, 8, 8, "#a8987a");
    if (f) { p.line(10, 3, 11, 1, "#a8987a"); p.line(1, 9, 0, 10, "#a8987a"); } else { p.line(10, 8, 11, 10, "#a8987a"); p.line(2, 2, 1, 0, "#a8987a"); }
    p.set(5, 4, "#e8ffe0"); p.set(8, 5, "#8cf05a");
  });
}
// Things a cat knocks off the table: a coffee mug, a flower vase, a potted plant and (evolved) a whole TV.
export function tableJunk(kind: number) {
  const k = ((kind % 4) + 4) % 4;
  if (k === 0) return make("mug", 12, 11, (p) => { p.rect(1, 1, 8, 9, "#f6f0e0"); p.hline(1, 1, 8, "#ffffff"); p.vline(8, 2, 8, "#c8c0b0"); p.rect(9, 3, 2, 1, "#f6f0e0"); p.rect(10, 3, 1, 4, "#f6f0e0"); p.rect(9, 6, 2, 1, "#f6f0e0"); p.rect(2, 2, 6, 1, "#5a3a1a"); p.rect(3, 5, 4, 2, "#e84a5a"); });
  if (k === 1) return make("vase", 10, 16, (p) => { p.ball(5, 11, 4, 4, "#3a8ad8", "#8ac8ff", "#1a4a8a"); p.rect(4, 4, 3, 4, "#3a8ad8"); p.hline(3, 4, 5, "#8ac8ff"); p.line(5, 4, 3, 0, "#3aa84a"); p.line(5, 4, 7, 1, "#3aa84a"); p.disc(3, 1, 1.4, "#ff5ab8"); p.disc(7, 1, 1.4, "#ffe08a"); p.set(4, 11, "#ffffff"); });
  if (k === 2) return make("plant", 12, 15, (p) => { p.poly([[2, 8], [10, 8], [9, 14], [3, 14]], "#c8603a"); p.hline(2, 8, 9, "#f0905a"); p.ellipse(6, 4, 2, 4, "#3aa84a"); p.ellipse(3, 6, 3, 1.5, "#5ac85a"); p.ellipse(9, 5, 3, 1.5, "#2a8a3a"); p.set(6, 2, "#8af07a"); });
  return make("tv", 26, 22, (p) => { p.rect(1, 1, 24, 17, "#3a3e50"); p.hline(1, 1, 24, "#6a7086"); p.rect(3, 3, 17, 13, "#5ad8ff"); p.rect(3, 3, 17, 4, "#bff0ff"); p.line(4, 14, 18, 5, "#e8faff"); p.rect(21, 4, 3, 2, "#e84a3a"); p.rect(21, 8, 3, 1, "#8a90a4"); p.rect(21, 10, 3, 1, "#8a90a4"); p.line(6, 18, 3, 21, "#2a2e3a"); p.line(19, 18, 22, 21, "#2a2e3a"); });
}
// A fat silver salmon, head to the right, a pink stripe down its side.
export function salmon() {
  return make("salmon", 24, 10, (p) => {
    p.poly([[0, 1], [5, 5], [0, 9]], "#6a7a8a");
    p.ellipse(13, 5, 9, 4, "#9aa8b8"); p.ellipse(13, 4, 8, 2, "#c8d4e0"); p.hline(6, 6, 15, "#ff8a7a"); p.hline(7, 7, 13, "#e86a6a");
    p.set(19, 4, "#16121f"); p.set(19, 3, "#ffffff"); p.line(17, 2, 17, 7, "#6a7a8a"); p.set(22, 6, "#5a3a3a");
    p.poly([[11, 1], [14, 0], [15, 2]], "#6a7a8a");
  });
}
// A clay honey pot with dripping honey and a wooden dipper.
export function honeyPot() {
  return make("honeypot", 14, 14, (p) => {
    p.ball(7, 9, 6, 5, "#c8803a", "#f0b060", "#8a4a1a");
    p.rect(3, 3, 8, 3, "#c8803a"); p.hline(2, 3, 10, "#f0b060");
    p.rect(3, 3, 8, 2, "#ffc83a"); p.set(4, 6, "#ffc83a"); p.set(4, 7, "#ffc83a"); p.set(9, 6, "#ffc83a");
    p.line(9, 4, 12, 0, "#a86a3a"); p.rect(11, 0, 2, 2, "#d8a060");
    p.rect(4, 9, 6, 2, "#f6e8c0"); p.set(6, 9, "#16121f"); p.set(8, 10, "#ffd25c");
  });
}
// A carrot flying point first (to the right) with its green top fluttering behind.
export function carrot() {
  return make("carrot", 18, 8, (p) => {
    p.poly([[4, 1], [17, 4], [4, 7]], "#ff8a2a"); p.line(5, 2, 15, 4, "#ffc07a");
    p.set(8, 5, "#c85a1a"); p.set(11, 3, "#c85a1a"); p.set(13, 5, "#c85a1a");
    p.line(0, 1, 4, 3, "#3aa84a"); p.line(0, 4, 4, 4, "#5ac85a"); p.line(0, 7, 4, 5, "#2a8a3a");
  });
}
// A bathtub on clawed feet, full of foam, a rubber duck riding the bubbles.
export function bathtub(frame: number) {
  const art = atlasCrop("tub", frame & 1);
  if (art) return art;
  const f = frame & 1;
  return make(`tub:${f}`, 30, 18, (p) => {
    p.rect(2, 6, 26, 8, "#f0f0f6"); p.hline(1, 6, 28, "#ffffff"); p.hline(3, 13, 24, "#c8ccd8");
    for (let i = 0; i < 7; i++) p.disc(4 + i * 3.6, 5 - ((i + f) % 2), 2.4, i % 2 ? "#ffffff" : "#e8f6ff");
    p.rect(22, 0, 4, 3, "#ffd25c"); p.rect(25, 1, 2, 1, "#ff8a2a"); p.set(23, 1, "#16121f");
    for (const x of [4, 24]) { p.rect(x, 14, 2, 3, "#ffd25c"); p.set(x - 1, 16, "#ffd25c"); p.set(x + 2, 16, "#ffd25c"); }
    p.rect(1, 3, 2, 3, "#a8acc0");
  });
}
// A rolled contract with a red wax seal, signed in fire.
export function contract() {
  return make("contract", 12, 14, (p) => {
    p.rect(2, 1, 8, 12, "#f6e8c0"); p.rect(1, 0, 10, 2, "#d8c090"); p.rect(1, 12, 10, 2, "#d8c090");
    for (let y = 4; y <= 8; y += 2) p.hline(3, y, 6, "#8a7a5a");
    p.line(3, 10, 7, 10, "#e84a3a");
    p.disc(8, 10, 2, "#c81a2a"); p.set(8, 9, "#ff5a5a");
  });
}
// A can of hairspray with a lighter held in front of it: the worst idea in the alley.
export function hairspray() {
  return make("hairspray", 16, 18, (p) => {
    p.rect(1, 4, 7, 13, "#c39bff"); p.vline(1, 4, 13, "#e8d8ff"); p.vline(7, 5, 12, "#7a5ab8");
    p.rect(2, 1, 5, 3, "#e8ecf8"); p.rect(4, 0, 2, 1, "#3a3e50");
    p.rect(2, 8, 5, 5, "#ffe08a"); p.set(4, 10, "#ff5ab8");
    p.rect(10, 9, 5, 8, "#e84a3a"); p.rect(10, 7, 5, 2, "#a8acc0"); p.set(12, 6, "#ffd25c"); p.set(12, 5, "#ff8a2a"); p.set(13, 4, "#ffe08a");
  });
}
// ---------------------------------------------------------------- character junk, part 2: Mic Drop, Clown Bot,
// Graviton and Good Boy.

// A house fly: dark body, red eyes, flickering wings (2 frames).
export function fly(frame: number) {
  const f = frame & 1;
  return make(`fly:${f}`, 7, 6, (p) => {
    p.rect(2, 3, 3, 2, "#2a2e3a"); p.set(5, 3, "#c83a3a"); p.set(5, 4, "#c83a3a");
    if (f) { p.rect(1, 1, 2, 2, "#d8e8ff"); p.rect(3, 1, 2, 2, "#b8c8e8"); } else { p.rect(1, 2, 2, 1, "#d8e8ff"); p.rect(3, 2, 2, 1, "#b8c8e8"); }
  }, false);
}
// A tiny clown car rolling right: red body with polka dots, a clown head poking out, wobbling wheels (2 frames).
export function clownCar(frame: number) {
  const art = atlasCrop("clowncar", frame & 1);
  if (art) return art;
  const f = frame & 1;
  return make(`clowncar:${f}`, 28, 22, (p) => {
    p.ball(13, 14, 11, 5, "#e84a5a", "#ff9aa8", "#a81a2a");
    p.rect(4, 13, 20, 4, "#e84a5a"); p.hline(4, 13, 20, "#ff9aa8");
    for (const [x, y] of [[7, 14], [13, 16], [19, 14]]) { p.set(x, y, "#ffe08a"); p.set(x + 1, y, "#ffe08a"); }
    p.rect(14, 8, 7, 4, "#bff0ff"); p.hline(14, 8, 7, "#ffffff");
    p.ball(10, 7 - f, 3, 3, "#f6f0e0", "#ffffff", "#c8c0b0"); p.set(11, 7 - f, "#e84a3a"); p.set(9, 6 - f, "#16121f"); p.set(11, 6 - f, "#16121f");
    p.disc(8, 3 - f, 2, "#5ad8ff"); p.disc(12, 3 - f, 2, "#8cf05a");
    for (const x of [7, 20]) { p.disc(x, 19, 3, "#2a2a34"); p.disc(x, 19, 1.4, "#ffd25c"); p.set(x + (f ? 1 : -1), 18, "#c8ccd8"); }
    p.rect(24, 12, 3, 2, "#fff6a0");
  });
}
// A juggling pin: white body, red stripes, a bulb at the top.
export function pin() {
  return make("pin", 6, 16, (p) => {
    p.ellipse(3, 11, 2.5, 4, "#f6f0e0"); p.rect(2, 3, 2, 6, "#f6f0e0"); p.disc(3, 2, 1.6, "#f6f0e0");
    p.hline(1, 8, 4, "#e84a5a"); p.hline(1, 10, 4, "#3a6ad0"); p.set(2, 11, "#ffffff"); p.vline(4, 9, 5, "#c8c0b0");
  });
}
// A lapel daisy that squirts water.
export function daisy() {
  return make("daisy", 12, 12, (p) => {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.disc(6 + Math.cos(a) * 3.5, 6 + Math.sin(a) * 3.5, 1.8, "#ffffff"); }
    p.disc(6, 6, 2, "#ffd25c"); p.set(5, 5, "#fff6a0"); p.set(7, 7, "#e8a03a");
  });
}
// A falling cow: black and white, pink nose, legs out in panic, little horns.
export function cow(frame: number) {
  const art = atlasCrop("cow", frame & 1);
  if (art) return art;
  const f = frame & 1;
  return make(`cow:${f}`, 26, 20, (p) => {
    for (const [x, y] of [[6, 14], [10, 15], [17, 15], [21, 14]]) p.line(x, y, x + (f ? -2 : 2), y + 4, "#f6f0e0", 2);
    p.ball(13, 10, 9, 5, "#f6f0e0", "#ffffff", "#c8c0b0");
    p.disc(9, 9, 2.5, "#2a2a34"); p.disc(16, 12, 2, "#2a2a34"); p.disc(18, 7, 1.5, "#2a2a34");
    p.ball(22, 7, 3.5, 3.5, "#f6f0e0", "#ffffff", "#c8c0b0"); p.rect(23, 9, 3, 2, "#ff9ab0"); p.set(22, 6, "#16121f");
    p.set(20, 3, "#d8c8a0"); p.set(24, 3, "#d8c8a0"); p.line(3, 9, 1, 6 + f, "#f6f0e0"); p.set(1, 5 + f, "#2a2a34");
    p.rect(11, 15, 3, 2, "#ff9ab0");
  });
}
// A red fire hydrant with a brass cap.
export function hydrant() {
  return make("hydrant", 12, 18, (p) => {
    p.rect(3, 5, 6, 12, "#e84a3a"); p.vline(3, 5, 12, "#ff8a7a"); p.vline(8, 6, 11, "#a81a1a");
    p.ellipse(6, 4, 3.5, 2, "#e84a3a"); p.rect(5, 0, 2, 3, "#d8a03a");
    p.rect(0, 8, 3, 3, "#e84a3a"); p.rect(9, 8, 3, 3, "#e84a3a"); p.set(0, 9, "#d8a03a"); p.set(11, 9, "#d8a03a");
    p.rect(2, 16, 8, 2, "#a81a1a");
  });
}
// A rubber chicken: yellow, floppy, red comb, mouth open mid-squeak (2 frames).
export function rubberChicken(frame: number) {
  const f = frame & 1;
  return make(`chicken:${f}`, 20, 12, (p) => {
    p.ellipse(9, 7, 7, 3, "#ffd25c"); p.hline(3, 6, 12, "#fff0a0"); p.hline(4, 9, 10, "#d8a01a");
    p.ellipse(16, 5, 2.5, 2.5, "#ffd25c"); p.set(16, 4, "#16121f");
    p.rect(15, 1, 3, 2, "#e84a3a"); p.set(19, 5, "#ff8a2a"); p.set(19, 6 + f, "#ff8a2a"); p.set(18, 6, "#ff8a2a");
    p.line(2, 7, 0, 5 + f * 3, "#ffd25c"); p.line(7, 10, 6, 11, "#ff8a2a"); p.line(11, 10, 12, 11, "#ff8a2a");
  });
}
// A microphone on a gold chain: the Diss Track icon.
export function mic() {
  return make("mic", 10, 18, (p) => { p.ball(5, 4, 4, 4, "#8a90a4", "#c8ccd8", "#4a5064"); for (let y = 1; y < 8; y += 2) p.hline(2, y, 6, "#5a6074"); p.rect(4, 8, 3, 9, "#2a2e3a"); p.set(5, 9, "#5a6074"); });
}
// ---------------------------------------------------------------- character junk, part 3: Alley Shade, Wyrm, Grave
// Shift and Brawler.

// A banana peel lying on the street, three floppy arms of skin.
export function bananaPeel() {
  return make("peel", 14, 9, (p) => {
    p.ellipse(7, 6, 2.5, 2, "#ffe060"); p.rect(6, 1, 2, 4, "#c8a030"); p.set(6, 0, "#5a4a1a");
    p.poly([[5, 5], [0, 8], [2, 8], [6, 7]], "#ffd23a"); p.poly([[9, 5], [14, 8], [12, 8], [8, 7]], "#ffd23a"); p.poly([[7, 7], [6, 9], [8, 9]], "#e8b820");
    p.set(1, 8, "#5a4a1a"); p.set(13, 8, "#5a4a1a"); p.set(6, 5, "#fff6c0");
  });
}
// A cardboard box with a taped flap and an eye slit (the eyes show when you peek).
// "big" is the one the player hides in.
export function cardboardBox(peek: boolean, big = false) {
  const art = atlasCrop("cardbox", (big ? 2 : 0) + (peek ? 1 : 0), big ? 2 : 0, 2);
  if (art) return art;
  return make(`box:${peek ? 1 : 0}`, 22, 18, (p) => {
    p.rect(1, 4, 20, 13, "#c8904a"); p.hline(1, 4, 20, "#e8b070"); p.vline(20, 5, 12, "#9a6a2a");
    p.poly([[1, 4], [5, 0], [17, 0], [21, 4]], "#d8a060"); p.hline(5, 0, 12, "#f0c890");
    p.rect(9, 1, 4, 16, "#e8d8a0"); p.rect(4, 8, 5, 3, "#9a6a2a");
    if (peek) { p.set(5, 9, "#ffffff"); p.set(7, 9, "#ffffff"); p.set(5, 10, "#16121f"); p.set(7, 10, "#16121f"); }
    p.set(15, 12, "#5a3a1a"); p.set(16, 12, "#5a3a1a"); p.hline(14, 13, 4, "#5a3a1a");
  });
}
// A gold coin from the dragon's hoard, turning (4 frames).
export function goldCoin(frame: number) {
  const f = ((frame % 4) + 4) % 4, w = [5, 3, 1, 3][f];
  return make(`gcoin:${f}`, 12, 12, (p) => {
    p.ellipse(6, 6, w, 5, "#ffc83a"); if (w > 1) p.ellipse(6 - (w > 3 ? 1 : 0), 5, Math.max(1, w - 2), 3, "#fff0a0"); p.vline(6, 2, 8, f === 2 ? "#c8901a" : "#ffd25c");
    if (f === 0) p.set(6, 6, "#c8901a");
  });
}
// A speckled dragon egg; it cracks before hatching (frame 0 whole, 1 cracked).
export function dragonEgg(frame: number) {
  const f = frame & 1;
  return make(`egg:${f}`, 12, 14, (p) => {
    p.ball(6, 8, 5, 6, "#e86a3a", "#ffb07a", "#a83a1a");
    p.set(4, 6, "#ffd25c"); p.set(8, 9, "#ffd25c"); p.set(5, 11, "#ffd25c"); p.set(7, 4, "#ffd25c");
    if (f) { p.line(2, 7, 5, 8, "#16121f"); p.line(5, 8, 7, 6, "#16121f"); p.line(7, 6, 10, 8, "#16121f"); }
  });
}
// A baby dragon flapping, round belly, tiny horns (2 frames).
export function babyDragon(frame: number) {
  const f = frame & 1;
  return make(`babydragon:${f}`, 18, 16, (p) => {
    p.poly(f ? [[6, 6], [1, 1], [4, 8]] : [[6, 7], [0, 9], [5, 10]], "#c83a2a");
    p.ball(9, 10, 5, 4, "#e84a3a", "#ff8a6a", "#a81a1a"); p.ellipse(9, 11, 3, 2, "#ffd28a");
    p.ball(13, 6, 3.5, 3, "#e84a3a", "#ff8a6a", "#a81a1a"); p.set(14, 5, "#16121f"); p.set(14, 4, "#ffffff"); p.set(17, 7, "#ff8a2a");
    p.set(12, 2, "#ffd28a"); p.set(14, 2, "#ffd28a"); p.line(4, 12, 1, 14, "#a81a1a");
    p.set(8, 14, "#a81a1a"); p.set(11, 14, "#a81a1a");
  });
}
// Four tiny pallbearers in suits carrying a coffin on their shoulders, dancing (2 frames).
export function coffinCrew(frame: number) {
  const art = atlasCrop("coffin", frame & 1);
  if (art) return art;
  const f = frame & 1;
  return make(`coffin:${f}`, 34, 22, (p) => {
    p.poly([[2, 4], [8, 1], [30, 1], [33, 4], [30, 8], [8, 8]], "#6a3a2a"); p.hline(8, 1, 22, "#9a5a3a"); p.hline(8, 8, 22, "#3a1a10");
    p.rect(18, 3, 1, 4, "#d8b070"); p.rect(16, 4, 5, 1, "#d8b070");
    for (let i = 0; i < 4; i++) {
      const x = 5 + i * 7, up = (i + f) % 2;
      p.rect(x, 10 - up, 4, 6, "#16121f"); p.set(x + 1, 11 - up, "#ffffff"); p.set(x + 2, 11 - up, "#ffffff");
      p.disc(x + 2, 8 - up, 1.6, "#5a3a2a"); p.rect(x, 7 - up, 4, 1, "#16121f");
      p.line(x, 16 - up, x - (up ? 1 : 0), 20, "#16121f"); p.line(x + 3, 16 - up, x + 3 + (up ? 0 : 1), 20, "#16121f");
    }
  });
}
// A green zombie arm, hand open, a bit of bone at the shoulder end.
export function zombieArm() {
  return make("zarm", 18, 8, (p) => {
    p.rect(3, 2, 10, 4, "#7aa85a"); p.hline(3, 2, 10, "#a8d07a"); p.hline(3, 5, 10, "#4a7a3a");
    p.rect(0, 3, 3, 2, "#efe6d0"); p.disc(14, 4, 2.5, "#7aa85a");
    p.line(15, 2, 17, 0, "#7aa85a"); p.line(16, 3, 17, 2, "#7aa85a"); p.line(16, 5, 17, 6, "#7aa85a"); p.set(8, 4, "#5a3a5a");
  });
}
// The zombie's own head, rolling like a bowling ball (spun by the renderer).
export function zombieHead() {
  return make("zhead", 14, 14, (p) => {
    p.ball(7, 7, 6, 6, "#7aa85a", "#a8d07a", "#4a7a3a");
    p.set(5, 5, "#ffffff"); p.set(9, 5, "#ff3a3a"); p.set(5, 6, "#16121f"); p.line(4, 9, 9, 10, "#3a1a1a"); p.set(6, 10, "#efe6d0");
    p.line(9, 2, 11, 4, "#4a3a2a"); p.set(3, 3, "#5a3a5a");
  });
}
// Fine china: a plate with a blue rim and a teacup.
export function china(kind: number) {
  if ((kind & 1) === 0) return make("plate", 14, 8, (p) => { p.ellipse(7, 4, 6.5, 3.5, "#f6f6fa"); p.ellipse(7, 4, 4.5, 2, "#e8eaf4"); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.set(7 + Math.cos(a) * 5.5, 4 + Math.sin(a) * 3, "#3a6ad0"); } p.set(5, 3, "#ffffff"); });
  return make("teacup", 12, 9, (p) => { p.poly([[1, 1], [9, 1], [8, 7], [2, 7]], "#f6f6fa"); p.hline(1, 1, 9, "#ffffff"); p.hline(2, 3, 7, "#3a6ad0"); p.rect(9, 2, 2, 1, "#f6f6fa"); p.rect(10, 2, 1, 3, "#f6f6fa"); p.set(9, 4, "#f6f6fa"); p.ellipse(5, 8, 5, 1, "#e8eaf4"); p.set(4, 2, "#c86a3a"); });
}
// A matador's red cape on its stick, swirling (2 frames).
export function cape(frame: number) {
  const f = frame & 1;
  return make(`cape:${f}`, 22, 18, (p) => {
    p.line(1, 2, 20, 1, "#c8a070", 2);
    p.poly(f ? [[2, 3], [19, 2], [21, 16], [12, 13], [4, 17]] : [[2, 3], [19, 2], [17, 17], [9, 14], [1, 15]], "#d81a2a");
    p.poly(f ? [[4, 4], [17, 3], [15, 9], [6, 9]] : [[4, 4], [16, 3], [14, 10], [5, 9]], "#ff4a4a");
    p.hline(3, 3, 16, "#ffd25c");
  });
}
// A protein shake: a big shaker bottle, chocolate inside, a bulky lid.
export function proteinShake() {
  return make("shake", 12, 18, (p) => {
    p.rect(2, 5, 8, 12, "#e8ecf4"); p.rect(3, 9, 6, 7, "#8a5a3a"); p.hline(3, 9, 6, "#b88a5a");
    p.rect(1, 2, 10, 3, "#3a6ad0"); p.rect(4, 0, 4, 2, "#3a6ad0"); p.hline(1, 2, 10, "#8ab8ff");
    p.rect(3, 12, 6, 2, "#f6f0e0"); p.set(5, 12, "#e84a3a"); p.set(6, 12, "#e84a3a");
  });
}
// The art registry for "junk" shots: anything the renderer can draw by name with a frame number.
const BASE_ART: Record<string, (frame: number) => HTMLCanvasElement> = {
  hairball, salmon: () => salmon(), honeypot: () => honeyPot(), carrot: () => carrot(), tub: bathtub, contract: () => contract(),
  mug: () => tableJunk(0), vase: () => tableJunk(1), plant: () => tableJunk(2), tv: () => tableJunk(3),
  fly, clowncar: clownCar, pin: () => pin(), cow, hydrant: () => hydrant(), chicken: rubberChicken,
  peel: () => bananaPeel(), gcoin: goldCoin, egg: () => dragonEgg(0), eggcrack: () => dragonEgg(1), coffin: coffinCrew, arm: () => zombieArm(),
  head: () => zombieHead(), plate: () => china(0), teacup: () => china(1), shake: () => proteinShake(), babydragon: babyDragon,
};
// Stray pack sprites (src/night/strays) are looked up live: the packs fill STRAY_ART while the module graph loads.
export const ART = new Proxy(BASE_ART, { get: (t, k: string) => t[k] ?? STRAY_ART[k] });
