import { discoBall, scooter, pigeon, glitterBomb, slipper, hotSauce, pizzaSlice, flipflop, iceCube, fridge, peasBag, laserPen, hairball, tableJunk, salmon, honeyPot, carrot, bathtub, contract, hairspray, fly, clownCar, pin, daisy, cow, hydrant, rubberChicken, mic, bananaPeel, cardboardBox, goldCoin, dragonEgg, babyDragon, coffinCrew, zombieArm, zombieHead, china, cape, proteinShake } from "./fun";
import { duck } from "./vfx";
import { STRAY_ICONS } from "../strays";
import { ABILITY_ICONS } from "./abilityart";
import { Pix } from "./pixel";
import type { Element, Slot } from "../data/content";

const INK = "#16121f";
const cache = new Map<string, string>();

function done(p: Pix, key: string) {
  p.outline(INK);
  const url = p.url();
  cache.set(key, url);
  return url;
}

// 24x24 pixel icons for skills (0-12), passives (20-31) and elements.
// Street-junk skills (owner 27.10.) use their in-game sprites as icons, centred on the 24 px tile.
const FUN_ICONS: Record<number, () => [HTMLCanvasElement, number, number]> = {
  8: () => [discoBall(1), 1, -4],
  9: () => [scooter(0), 1, 1],
  10: () => [pigeon(0), 0, 2],
  11: () => [glitterBomb(1), 5, 4],
  12: () => [slipper(), 0, 5],
  58: () => [hotSauce(), 7, 4],
  59: () => [pizzaSlice(), 4, 6],
  60: () => [flipflop(true), 3, 5],
  61: () => [iceCube(), 8, 2],
  62: () => [fridge(0), 1, -1],
  63: () => [peasBag(), 6, 5],
  64: () => [laserPen(), 1, 3],
  65: () => [hairball(0), 6, 6],
  66: () => [tableJunk(1), 7, 4],
  67: () => [salmon(), 0, 7],
  68: () => [honeyPot(), 5, 5],
  69: () => [tableJunk(0), 3, 9],
  70: () => [carrot(), 3, 8],
  71: () => [duck(0, false), 2, 4],
  72: () => [bathtub(0), -3, 3],
  73: () => [hairball(1), 6, 6],
  74: () => [contract(), 6, 5],
  75: () => [hairspray(), 4, 3],
  76: () => [mic(), 0, 0],
  77: () => [fly(1), 8, 9],
  78: () => [mic(), 7, 3],
  79: () => [clownCar(0), -2, 1],
  80: () => [pin(), 9, 4],
  81: () => [daisy(), 6, 6],
  82: () => [cow(0), -1, 2],
  83: () => [fly(0), 0, 0],
  84: () => [fly(0), 0, 0],
  85: () => [hydrant(), 6, 3],
  86: () => [fly(0), 0, 0],
  87: () => [rubberChicken(1), 2, 6],
  88: () => [bananaPeel(), 5, 8],
  89: () => [cardboardBox(true), 1, 3],
  90: () => [goldCoin(0), 10, 10],
  91: () => [goldCoin(0), 6, 6],
  92: () => [babyDragon(0), 3, 4],
  93: () => [dragonEgg(1), 6, 5],
  94: () => [coffinCrew(0), -5, 1],
  95: () => [zombieArm(), 3, 8],
  96: () => [zombieHead(), 5, 5],
  97: () => [china(0), 1, 12],
  98: () => [cape(0), 1, 3],
  99: () => [proteinShake(), 6, 3],
};
// Every skill and passive icon gets the same finish (owner 28.10.: "make the icons better"): hard pixels only (the
// few drawn with canvas strokes are snapped), an ink outline where one is missing, a lit top-left edge and a shaded
// bottom-right edge so each reads as a solid little object, and a hard drop shadow.
const canv = new Map<number, HTMLCanvasElement>();
export function iconCanvas(index: number): HTMLCanvasElement {
  const hit = canv.get(index);
  if (hit) return hit;
  const cv = polish(rawIcon(index));
  canv.set(index, cv);
  return cv;
}
/** The icon as it was drawn, without the finish: for whoever paints it large and gives it a finish of its own. */
export const plainIcon = (index: number) => { let q = plain.get(index); if (!q) plain.set(index, (q = rawIcon(index))); return q; };
const plain = new Map<number, HTMLCanvasElement>();
export function icon(index: number): string {
  const key = `i${index}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const url = iconCanvas(index).toDataURL();
  cache.set(key, url);
  return url;
}
function polish(src: HTMLCanvasElement): HTMLCanvasElement {
  const W = src.width, H = src.height, d = src.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, W, H), a = d.data;
  const luma = (i: number) => a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 0;
  const inky = (x: number, y: number) => solid(x, y) && luma((y * W + x) * 4) < 45;
  const add: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (solid(x, y)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => solid(x + dx, y + dy) && !inky(x + dx, y + dy))) add.push(x, y);
  }
  for (let k = 0; k < add.length; k += 2) { const i = (add[k + 1] * W + add[k]) * 4; a[i] = 0x16; a[i + 1] = 0x12; a[i + 2] = 0x1f; a[i + 3] = 255; }
  const open = (x: number, y: number) => !solid(x, y) || inky(x, y);
  const out = new Uint8ClampedArray(a);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!solid(x, y) || inky(x, y)) continue;
    const i = (y * W + x) * 4, L = luma(i);
    if ((open(x, y - 1) || open(x - 1, y)) && L < 235) for (let c = 0; c < 3; c++) out[i + c] = a[i + c] + (255 - a[i + c]) * 0.32;
    else if (open(x, y + 1) || open(x + 1, y)) for (let c = 0; c < 3; c++) out[i + c] = a[i + c] * 0.7;
  }
  const res = document.createElement("canvas");
  res.width = W; res.height = H;
  const c = res.getContext("2d", { willReadFrequently: true })!, body = document.createElement("canvas");
  body.width = W; body.height = H;
  body.getContext("2d", { willReadFrequently: true })!.putImageData(new ImageData(out, W, H), 0, 0);
  // Drop shadow: the silhouette in deep ink, one pixel right and down.
  const sh = new Uint8ClampedArray(out.length);
  for (let i = 0; i < out.length; i += 4) if (out[i + 3]) { sh[i] = 5; sh[i + 1] = 6; sh[i + 2] = 12; sh[i + 3] = 150; }
  const shc = document.createElement("canvas");
  shc.width = W; shc.height = H; shc.getContext("2d", { willReadFrequently: true })!.putImageData(new ImageData(sh, W, H), 0, 0);
  c.drawImage(shc, 1, 1);
  c.drawImage(body, 0, 0);
  return res;
}
function rawIcon(index: number): HTMLCanvasElement {
  const fun = FUN_ICONS[index] ?? STRAY_ICONS[index] ?? ABILITY_ICONS[index];
  if (fun) {
    const [img, x, y] = fun(), cv = document.createElement("canvas");
    cv.width = cv.height = 24;
    const c = cv.getContext("2d", { willReadFrequently: true })!;
    c.imageSmoothingEnabled = false;
    c.drawImage(img, x, y);
    if (index === 60) c.drawImage(img, 12, 2);
    // Laser pointer: the red dot it throws. Hibernate: a sleeping Z over a mug of cocoa. Smoke rings: drawn rings.
    if (index === 64) { c.fillStyle = "#ff3a4a"; c.fillRect(17, 14, 4, 2); c.fillRect(18, 13, 2, 4); c.fillStyle = "#ffe0e0"; c.fillRect(18, 14, 1, 1); c.globalAlpha = 0.6; c.fillRect(16, 8, 1, 5); c.globalAlpha = 1; }
    if (index === 69) { c.clearRect(0, 0, 24, 24); c.drawImage(img, 3, 11); c.fillStyle = "#bfe8ff"; c.font = "bold 9px monospace"; c.fillText("Z", 13, 9); c.fillText("z", 18, 4); }
    if (index === 73) { c.clearRect(0, 0, 24, 24); c.strokeStyle = "#c8c8d4"; c.lineWidth = 3; c.beginPath(); c.ellipse(9, 14, 6, 4, 0, 0, Math.PI * 2); c.stroke(); c.lineWidth = 2; c.beginPath(); c.ellipse(17, 7, 4, 3, 0, 0, Math.PI * 2); c.stroke(); c.fillStyle = "#ff7a3a"; c.fillRect(2, 21, 4, 2); }
    if (index === 61) { c.drawImage(img, 2, 13); c.drawImage(img, 14, 12); }
    // Hand-drawn extras: the tongue, more flies, hypno spiral, a crop circle, water droplets.
    if (index === 76) { c.clearRect(0, 0, 24, 24); c.fillStyle = "#5ac85a"; c.fillRect(1, 8, 8, 8); c.fillStyle = "#16121f"; c.fillRect(3, 9, 2, 2); c.strokeStyle = "#ff7aa8"; c.lineWidth = 2; c.beginPath(); c.moveTo(8, 13); c.quadraticCurveTo(16, 18, 21, 8); c.stroke(); c.fillStyle = "#ff7aa8"; c.fillRect(19, 5, 4, 4); }
    if (index === 77) { c.drawImage(img, 2, 3); c.drawImage(img, 15, 15); }
    if (index === 78) { c.fillStyle = "#ffd25c"; c.font = "bold 8px monospace"; c.fillText("L", 1, 8); c.fillText("MID", 0, 22); }
    if (index === 83 || index === 84 || index === 86) c.clearRect(0, 0, 24, 24);
    if (index === 83) { c.strokeStyle = "#c39bff"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.45, d = i * 0.25; c.lineTo(12 + Math.cos(a) * d, 12 + Math.sin(a) * d); } c.stroke(); }
    if (index === 84) { c.fillStyle = "#3a5a1a"; c.fillRect(0, 0, 24, 24); c.strokeStyle = "#e8e070"; c.lineWidth = 2; for (const [x, y, rr] of [[12, 12, 8], [12, 12, 4], [5, 5, 3]]) { c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.stroke(); } }
    if (index === 86) { c.fillStyle = "#7ad8ff"; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.fillRect(Math.round(11 + Math.cos(a) * 9), Math.round(11 + Math.sin(a) * 9), 2, 3); } c.fillStyle = "#c8a070"; c.fillRect(8, 8, 8, 8); }
    if (index === 90) { c.fillStyle = "#16121f"; c.fillRect(2, 4, 9, 7); c.fillStyle = "#8a5a3a"; c.fillRect(3, 5, 7, 5); c.fillStyle = "#ffd25c"; c.fillRect(6, 3, 2, 2); }
    if (index === 91) { c.drawImage(goldCoin(1), 1, 1); c.drawImage(goldCoin(3), 13, 0); c.drawImage(goldCoin(0), 12, 12); }
    if (index === 92) { c.fillStyle = "#ffe08a"; c.font = "bold 7px monospace"; c.fillText("ACHOO", 0, 23); }
    if (index === 97) c.drawImage(china(1), 11, 2);
    if (index === 11) { c.fillStyle = "#ffe08a"; c.fillRect(2, 3, 1, 1); c.fillStyle = "#5ad8ff"; c.fillRect(20, 6, 1, 1); c.fillStyle = "#ff9ad8"; c.fillRect(19, 19, 1, 1); c.fillRect(3, 18, 1, 1); }
    return cv;
  }
  const p = new Pix(24, 24);
  switch (index) {
    case 0: // snapshot: camera with flash
      p.rect(3, 7, 18, 12, "#ece6d4"); p.rect(3, 15, 18, 4, "#3a3e4a"); p.disc(12, 12, 4, "#2a3040"); p.disc(12, 12, 2, "#7ab8d0");
      p.rect(5, 9, 3, 2, "#fffbe0"); for (let i = 0; i < 5; i++) p.rect(6 + i * 2, 17, 2, 1, ["#e04a3a", "#f09a2a", "#f0d040", "#40a060", "#3a6ad0"][i]);
      p.line(18, 2, 22, 0, "#fff6a0"); p.line(20, 5, 23, 4, "#fff6a0"); break;
    case 1: // molotov
      p.rect(9, 9, 6, 12, "#4a8a5a"); p.rect(10, 5, 4, 5, "#4a8a5a"); p.rect(10, 4, 4, 2, "#d8c8a0"); p.rect(10, 13, 4, 4, "#e0d8b0");
      p.ball(12, 3, 3, 3, "#ff8a3a", "#fff0a0", "#d8401a"); break;
    case 2: // fireworks rocket
      p.poly([[12, 1], [16, 8], [8, 8]], "#e84a4a"); p.rect(9, 8, 6, 9, "#f0e0c0"); p.rect(9, 11, 6, 2, "#e84a4a");
      p.poly([[9, 14], [5, 19], [9, 17]], "#3a6ad0"); p.poly([[15, 14], [19, 19], [15, 17]], "#3a6ad0");
      p.rect(10, 17, 4, 3, "#ffb04a"); p.rect(11, 20, 2, 3, "#fff0a0"); break;
    case 3: // hot trail: shoe with flames
      p.ball(6, 18, 4, 3, "#ff8a3a", "#fff0a0", "#d8401a"); p.ball(11, 16, 3, 4, "#ffb04a", "#fff0a0", "#e8601a");
      p.rect(10, 14, 11, 5, "#ece4d0"); p.rect(10, 18, 12, 2, "#c83a3a"); p.rect(14, 10, 5, 5, "#ece4d0"); break;
    case 4: // ice shards
      for (const [x, y] of [[6, 18], [12, 14], [18, 18]]) { p.poly([[x, y - 12], [x + 3, y], [x, y + 4], [x - 3, y]], "#9ae8ff"); p.line(x, y - 10, x, y + 2, "#e8faff"); } break;
    case 5: // cold shoulder aura
      p.disc(12, 12, 10, "#2a5a7a"); p.disc(12, 12, 8, "#4a9ac0"); p.disc(12, 12, 5, "#9ae8ff");
      for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; p.line(12, 12, 12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, "#ffffff"); } break;
    case 6: // snowglobe
      p.ball(12, 11, 8, 8, "#b8e8ff", "#ffffff", "#6ab0d8"); p.rect(6, 18, 12, 4, "#8a5a3a"); p.hline(6, 18, 12, "#b07a50");
      p.set(9, 8, "#ffffff"); p.set(14, 12, "#ffffff"); p.set(11, 14, "#ffffff"); break;
    case 7: // charger whip: a coiled white cable, a plug and a spark
      for (let i = 0; i < 26; i++) { const t = i / 25, x = 3 + t * 15 + Math.sin(t * 9) * 3, y = 20 - t * 14 + Math.cos(t * 9) * 2; p.set(x, y, "#f0f0f6"); p.set(x + 1, y + 1, "#a8acc0"); }
      p.rect(16, 3, 5, 3, "#f0f0f6"); p.rect(21, 3, 2, 3, "#a8acc0");
      p.poly([[20, 9], [17, 14], [20, 14], [18, 20], [23, 12], [20, 12], [22, 9]], "#c39bff"); p.line(20, 10, 19, 17, "#f0e0ff"); break;
    case 8: // neon beam
      p.line(2, 21, 21, 2, "#ff4fd8", 5); p.line(2, 21, 21, 2, "#ffd0f4", 2); p.disc(3, 20, 3, "#ffffff"); break;
    case 9: // tesla drone
      p.hline(2, 6, 7, "#c0c8d8"); p.hline(15, 6, 7, "#c0c8d8"); p.ball(12, 12, 7, 5, "#4a5468", "#7a86a0", "#2e3446"); p.disc(12, 12, 2, "#c39bff");
      p.line(8, 18, 5, 23, "#c39bff"); p.line(16, 18, 19, 23, "#c39bff"); break;
    case 10: // spray can
      p.rect(7, 8, 9, 14, "#8cf05a"); p.vline(7, 8, 14, "#c8ff9a"); p.rect(8, 5, 7, 3, "#d8dce4"); p.rect(10, 3, 3, 2, "#3a3e4a");
      p.rect(9, 12, 5, 5, "#2a4a1a"); p.disc(19, 4, 2, "#8cf05a"); p.disc(21, 8, 1, "#8cf05a"); break;
    case 11: // sewer bomb
      p.ball(11, 14, 8, 8, "#3a4a3a", "#6a8a5a", "#1a2a1a"); p.rect(9, 5, 4, 2, "#5a5a5a"); p.line(11, 5, 15, 1, "#c8a070"); p.set(16, 0, "#fff0a0");
      p.set(8, 13, "#8cf05a"); p.set(13, 16, "#8cf05a"); break;
    case 12: // acid frisbee
      p.ellipse(12, 12, 10, 5, "#4ad87a"); p.ellipse(12, 11, 8, 3, "#8cf05a"); p.ellipse(12, 11, 3, 1, "#c8ff9a"); break;
    case 13: // katana
      p.line(4, 20, 20, 4, "#e8eef8", 3); p.line(5, 19, 20, 4, "#9aa8c0"); p.set(20, 3, "#ffffff");
      p.rect(3, 17, 5, 5, "#2a2a34"); p.line(2, 16, 8, 22, "#d8b050", 2); p.line(1, 23, 4, 20, "#7a2a2a", 2); break;
    case 14: // hellfire orb
      p.ball(12, 13, 9, 9, "#e8501e", "#ffb03a", "#8a1a10"); p.ball(12, 13, 5, 5, "#fff2a0", "#ffffff", "#ffb03a");
      p.poly([[12, 0], [15, 6], [9, 6]], "#ff8a3a"); p.poly([[4, 4], [8, 8], [5, 9]], "#ff6a2a"); p.poly([[20, 4], [19, 9], [16, 8]], "#ff6a2a"); break;
    case 15: // bass drop: mic and sound rings
      for (const r of [11, 8]) { p.disc(12, 12, r, r === 11 ? "#2e9a3a" : "#8cf05a"); p.disc(12, 12, r - 2, "#16121f"); }
      p.ball(12, 9, 3, 3, "#9aa0ac", "#d8dce4", "#5a6070"); p.rect(11, 12, 2, 7, "#2a2a34"); break;
    case 16: // rubber duck
      p.ball(10, 15, 8, 6, "#ffd84a", "#fff4a8", "#d8a020"); p.ball(15, 8, 5, 5, "#ffd84a", "#fff4a8", "#d8a020");
      p.poly([[19, 8], [23, 9], [19, 11]], "#ff8a2a"); p.set(16, 7, "#16121f"); p.set(3, 20, "#9ae8ff"); p.set(21, 19, "#9ae8ff"); break;
    case 17: // seed gun: melon slice with seeds
      p.poly([[2, 8], [22, 8], [12, 22]], "#3a8a3a"); p.poly([[4, 8], [20, 8], [12, 19]], "#e8484a");
      for (const [x, y] of [[8, 11], [12, 10], [16, 11], [10, 14], [14, 14], [12, 17]]) p.set(x, y, "#16121f");
      p.line(14, 3, 22, 1, "#ffd25c"); p.line(16, 5, 23, 4, "#ffd25c"); break;
    case 20: p.poly([[4, 18], [16, 6], [20, 10], [8, 22]], "#d8dce8"); p.rect(3, 17, 5, 5, "#8a5a3a"); p.disc(18, 6, 3, "#ffb04a"); break; // power
    case 21: p.disc(12, 12, 9, "#e8d8a0"); p.disc(12, 12, 7, "#2a2e3a"); p.line(12, 12, 12, 6, "#ffffff"); p.line(12, 12, 16, 14, "#ffb04a"); break; // haste
    case 22: for (const r of [10, 7, 4]) p.disc(12, 12, r, r === 10 ? "#6a4ab0" : r === 7 ? "#9a7ad8" : "#e0d0ff"); break; // reach
    case 23: p.poly([[12, 21], [2, 10], [6, 4], [12, 8], [18, 4], [22, 10]], "#e84a5a"); p.set(7, 7, "#ffb0b8"); break; // nine lives
    case 24: p.rect(4, 12, 16, 6, "#ece4d0"); p.rect(4, 17, 17, 2, "#3a6ad0"); p.rect(10, 7, 6, 6, "#ece4d0"); p.line(0, 10, 3, 10, "#9ae8ff"); p.line(0, 14, 3, 14, "#9ae8ff"); break; // kicks
    case 25: p.rect(4, 4, 5, 12, "#e84a4a"); p.rect(15, 4, 5, 12, "#3a6ad0"); p.rect(4, 14, 16, 6, "#c8c8d0"); p.rect(9, 9, 6, 7, "#00000000"); p.rect(4, 2, 5, 3, "#f0f0f0"); p.rect(15, 2, 5, 3, "#f0f0f0"); break; // magnet
    case 26: p.disc(12, 14, 6, "#f0c040"); for (const [x, y] of [[6, 7], [10, 4], [14, 4], [18, 7]]) p.disc(x, y, 2, "#f0c040"); p.disc(12, 14, 3, "#ffe8a0"); break; // luck
    case 27: p.poly([[12, 2], [21, 6], [19, 16], [12, 22], [5, 16], [3, 6]], "#7a8aa8"); p.poly([[12, 5], [18, 8], [16, 15], [12, 19]], "#a8b8d0"); break; // armor
    case 28: p.ellipse(12, 15, 9, 5, "#7a6aa8"); p.disc(16, 11, 4, "#7a6aa8"); p.set(17, 10, "#2a2a3a"); p.line(2, 4, 6, 4, "#ffffff"); p.line(6, 4, 2, 8, "#ffffff"); p.line(2, 8, 6, 8, "#ffffff"); break; // catnap
    case 29: p.ball(8, 12, 5, 5, "#ffd25c", "#fff0a0", "#c89a2a"); p.ball(16, 12, 5, 5, "#ffd25c", "#fff0a0", "#c89a2a"); break; // multi
    case 30: p.rect(9, 3, 6, 18, "#e0d8c0"); p.ball(12, 4, 3, 3, "#ff8a3a", "#fff0a0", "#d8401a"); p.hline(9, 12, 6, "#c0b8a0"); break; // duration
    case 31: p.ellipse(12, 14, 9, 7, "#8a6a4a"); p.rect(8, 5, 8, 4, "#6a4a2a"); p.disc(12, 14, 3, "#f0c040"); break; // greed
    case 32: p.ellipse(12, 12, 10, 5, "#c8303a"); p.ellipse(12, 12, 8, 3, "#e84a5a"); for (const x of [4, 9, 15, 20]) p.poly([[x - 2, 10], [x, 3], [x + 2, 10]], "#d8dce8"); break; // spiked collar
    case 33: p.disc(8, 14, 6, "#ff6a2a"); p.disc(8, 14, 3, "#fff0a0"); p.line(13, 11, 20, 5, "#ffd25c", 2); p.disc(20, 5, 2, "#ff6a2a"); break; // overkill
    case 34: p.poly([[3, 12], [12, 4], [12, 9], [21, 9], [21, 15], [12, 15], [12, 20]], "#7ae0ff"); p.line(1, 18, 6, 18, "#ffffff"); break; // momentum
    case 35: p.disc(12, 12, 8, "#7ad8ff"); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; p.line(12 - Math.cos(a) * 9, 12 - Math.sin(a) * 9, 12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, "#ffffff"); } break; // frostbite
    case 36: p.rect(4, 6, 16, 14, "#e8dcc0"); p.rect(4, 6, 16, 3, "#c8303a"); p.disc(12, 14, 3, "#5a4038"); p.hline(7, 18, 10, "#5a4038"); break; // bounty poster
    case 37: p.poly([[12, 2], [20, 6], [18, 16], [12, 22], [6, 16], [4, 6]], "#8a2a2a"); p.poly([[12, 5], [17, 8], [12, 18]], "#e84a5a"); p.line(10, 8, 14, 15, "#16121f"); break; // last stand
    case 38: p.line(3, 21, 18, 6, "#ffffff", 2); p.poly([[16, 3], [22, 2], [21, 8]], "#ffd25c"); p.disc(6, 18, 2, "#ffd25c"); break; // first strike
    case 39: p.disc(12, 12, 9, "#ffd25c"); p.disc(12, 12, 6, "#16121f"); p.disc(12, 12, 3, "#e84a5a"); p.hline(1, 12, 6, "#ffffff"); p.hline(17, 12, 6, "#ffffff"); break; // sharp eye
    case 40: // singularity: black hole with an accretion ring
      p.ellipse(12, 12, 11, 5, "#8a4aff"); p.ellipse(12, 12, 9, 3, "#c8a0ff"); p.disc(12, 12, 6, "#0a0614"); p.disc(12, 12, 4, "#1a0a2e"); p.hline(2, 12, 4, "#e8d8ff"); p.set(11, 9, "#5af0ff"); break;
    case 41: // abduction beam: saucer and a tractor cone
      p.poly([[8, 9], [16, 9], [21, 23], [3, 23]], "#5af0ff"); p.poly([[10, 9], [14, 9], [17, 23], [7, 23]], "#c8ffff");
      p.ellipse(12, 7, 10, 3, "#b8c0d0"); p.ellipse(12, 5, 5, 3, "#5af0a0"); p.set(6, 8, "#ffd25c"); p.set(12, 9, "#ffd25c"); p.set(18, 8, "#ffd25c"); break;
    case 42: // wrecking fists: red boxing glove with impact lines
      p.ball(13, 12, 7, 6, "#d8303a", "#ff7a6a", "#8a1a22"); p.rect(4, 9, 5, 8, "#f0ece0"); p.hline(4, 12, 5, "#c8c0b0");
      p.line(20, 4, 23, 1, "#ffd25c"); p.line(21, 10, 23, 10, "#ffd25c"); p.line(20, 17, 23, 20, "#ffd25c"); break;
    case 43: // horn charge: horns over a dust burst
      p.ellipse(12, 19, 10, 3, "#a89070"); p.poly([[4, 14], [1, 4], [8, 10]], "#f0ece0"); p.poly([[20, 14], [23, 4], [16, 10]], "#f0ece0");
      p.ball(12, 13, 6, 5, "#5a4038", "#7e5e52", "#3a2822"); p.disc(12, 16, 2, "#e8c04a"); break;
    case 44: // soul lantern
      p.vline(12, 1, 4, "#3a3a44"); p.rect(6, 5, 13, 15, "#3a3a44"); p.rect(8, 7, 9, 11, "#8cf05a"); p.ball(12, 13, 3, 4, "#c8ff9a", "#ffffff", "#5ad83a"); p.hline(6, 19, 13, "#5a5a66"); break;
    case 45: // grave hands
      p.rect(2, 19, 20, 4, "#4a3a2a"); for (const x of [5, 12, 18]) { p.rect(x - 2, 9, 4, 11, "#8ab07a"); p.vline(x - 2, 5, 4, "#8ab07a"); p.vline(x, 4, 5, "#8ab07a"); p.vline(x + 1, 6, 3, "#8ab07a"); } break;
    case 46: // dragon breath: a cone in four element colours
      p.poly([[2, 12], [22, 2], [22, 22]], "#ff7a3a"); p.poly([[2, 12], [22, 7], [22, 17]], "#7ad8ff"); p.poly([[2, 12], [22, 10], [22, 14]], "#fff0a0"); p.disc(3, 12, 3, "#4ab0a0"); break;
    case 47: // wing gust: a bat wing and wind lines
      p.poly([[3, 20], [12, 4], [14, 12], [18, 6], [21, 20]], "#2a7a70"); p.line(12, 4, 12, 20, "#8ae0d0"); p.line(1, 22, 9, 22, "#d8f0ff"); p.line(14, 23, 23, 23, "#d8f0ff"); break;
    case 48: // shadow knives
      for (const [x, y] of [[4, 18], [9, 20], [14, 18]]) { p.line(x, y, x + 7, y - 14, "#d8dce8", 2); p.set(x + 7, y - 14, "#ffffff"); p.rect(x - 1, y, 3, 3, "#4a3a2a"); }
      p.disc(19, 6, 3, "#8a2ad8"); p.set(19, 6, "#e8d8ff"); break;
    case 49: // smoke bomb
      p.ball(9, 15, 6, 6, "#3a3a4a", "#6a6a7a", "#1a1a24"); p.line(12, 9, 15, 5, "#c8a070"); p.set(16, 4, "#ffd25c");
      p.disc(17, 15, 5, "#6a6a7a"); p.disc(20, 11, 3, "#8a8a9a"); p.disc(14, 19, 3, "#5a5a6a"); break;
    case 50: // fetch: tennis ball with motion lines
      p.ball(14, 12, 7, 7, "#d8f040", "#f8ffa0", "#9ab020"); p.line(9, 7, 18, 17, "#ffffff"); p.line(1, 9, 5, 9, "#ffffff"); p.line(0, 13, 5, 13, "#ffffff"); break;
    case 51: // big bark: open muzzle and sound arcs
      p.ball(8, 13, 6, 6, "#c8925a", "#f0c890", "#8a5a32"); p.rect(10, 13, 5, 3, "#16121f"); p.set(13, 12, "#ffffff");
      p.line(17, 6, 20, 12, "#ffe08a"); p.line(20, 12, 17, 18, "#ffe08a"); p.line(20, 4, 23, 12, "#ffe08a"); p.line(23, 12, 20, 20, "#ffe08a"); break;
    case 52: // fan the hammer: revolver with a spray of bolts
      p.rect(3, 12, 11, 4, "#3a3a44"); p.hline(3, 12, 11, "#8a8a9a"); p.rect(4, 15, 4, 6, "#6a4a2a"); p.disc(8, 14, 2, "#5a5a66");
      for (const [x, y] of [[17, 6], [20, 11], [17, 16]]) { p.line(x - 3, y, x + 3, y, "#c39bff"); p.set(x + 3, y, "#ffffff"); } break;
    case 53: // iaido: one long cut line over a hilt
      p.line(1, 20, 23, 3, "#ffffff", 2); p.line(2, 21, 22, 6, "#9ae8ff"); p.rect(3, 15, 5, 3, "#2a2a34"); p.rect(7, 14, 2, 5, "#d8b050"); break;
    case 54: // cement shoes: a shoe frozen in an ice block
      p.rect(3, 6, 18, 15, "#bff0ff"); p.rect(4, 7, 16, 13, "#7ad8ff"); p.rect(6, 13, 12, 5, "#3a3a44"); p.rect(14, 10, 4, 4, "#3a3a44"); p.line(5, 8, 9, 8, "#ffffff"); break;
    case 55: // hellmouth: a fiery pit with flames
      p.ellipse(12, 18, 10, 4, "#1a0a0a"); p.ellipse(12, 18, 8, 3, "#ff4fd8"); p.poly([[6, 18], [8, 6], [11, 14], [13, 3], [15, 14], [18, 8], [19, 18]], "#ff6a2a"); p.poly([[9, 18], [11, 10], [13, 18]], "#ffd25c"); break;
    case 56: // feedback loop: a speaker with green waves
      p.rect(5, 5, 11, 16, "#2a2a34"); p.disc(10, 15, 4, "#5a5a66"); p.disc(10, 15, 2, "#8cf05a"); p.disc(10, 8, 2, "#5a5a66");
      p.line(18, 8, 20, 13, "#8cf05a"); p.line(20, 13, 18, 18, "#8cf05a"); p.line(21, 6, 23, 13, "#8cf05a"); p.line(23, 13, 21, 20, "#8cf05a"); break;
    case 57: // pie launcher: a cream pie
      p.ellipse(12, 16, 10, 4, "#c88a4a"); p.ellipse(12, 13, 9, 4, "#fff6f0"); p.disc(12, 10, 2, "#e84a5a"); p.set(7, 13, "#ffd0e0"); p.set(16, 14, "#ffd0e0"); break;
    // Owner 28.10.: every skill and every Stray's own passive gets an icon of its own (they used to share).
    case 100: // balloon bombs
      p.ball(8, 8, 5, 6, "#e84a5a", "#ff9aa8", "#a81a2a"); p.ball(16, 10, 5, 6, "#ffd25c", "#fff3b0", "#c8901a"); p.line(8, 14, 11, 22, "#c8c0b0"); p.line(16, 16, 12, 22, "#c8c0b0"); p.set(6, 5, "#ffffff"); p.set(14, 7, "#ffffff"); break;
    case 101: // comet
      for (let i = 0; i < 12; i++) p.line(4 + i, 21 - i, 2 + i, 15 - i, i % 2 ? "#3ad0f0" : "#8af4ff"); p.ball(17, 7, 5, 5, "#e0fdff", "#ffffff", "#3ad0f0"); break;
    case 102: // ring of fire
      p.ellipse(12, 15, 10, 5, "#8a1e1a"); p.ellipse(12, 15, 7, 3, "#16121f");
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = 12 + Math.cos(a) * 9, y = 15 + Math.sin(a) * 4.5; p.poly([[x - 2, y], [x, y - 6 - (i % 2) * 2], [x + 2, y]], i % 2 ? "#ffd04a" : "#ff8a24"); } break;
    case 103: // war cry: a roaring burst
      p.poly([[12, 1], [14, 8], [22, 5], [16, 11], [23, 16], [15, 15], [13, 23], [10, 15], [2, 18], [8, 12], [1, 6], [9, 8]], "#e84a3a"); p.poly([[12, 6], [13, 10], [17, 9], [14, 12], [17, 15], [12, 14], [9, 16], [10, 12], [6, 10], [10, 9]], "#ffd04a"); break;
    case 104: // laser nose: a red clown nose firing a beam
      p.ball(7, 12, 5, 5, "#e84a5a", "#ff9aa8", "#a81a2a"); p.rect(11, 11, 12, 3, "#ff3a4a"); p.hline(11, 12, 12, "#ffe0e0"); p.set(5, 10, "#ffffff"); break;
    case 105: // mosh pit: heads in a swirl
      p.ellipse(12, 13, 10, 7, "#165a28"); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.ball(12 + Math.cos(a) * 6, 13 + Math.sin(a) * 4, 2.5, 2.5, "#6ad83a", "#b8f45a", "#2e9a30"); }
      p.line(3, 6, 8, 3, "#efffc0"); p.line(16, 3, 21, 6, "#efffc0"); break;
    case 106: // plague cloud: a sick green cloud with a skull
      for (const [x, y, r] of [[7, 12, 5], [13, 9, 6], [18, 13, 5], [12, 15, 6]]) p.disc(x, y, r, "#5aa83a");
      p.disc(12, 12, 4, "#efe6d0"); p.rect(10, 15, 5, 2, "#efe6d0"); p.set(10, 12, "#16121f"); p.set(14, 12, "#16121f"); p.set(12, 14, "#16121f"); break;
    case 107: // wind step: wind lines and a blade
      p.line(2, 8, 14, 8, "#d8f0ff"); p.line(5, 13, 20, 13, "#ffffff"); p.line(2, 18, 12, 18, "#d8f0ff"); p.line(14, 20, 22, 4, "#c8d4e0", 2); p.rect(12, 18, 3, 3, "#3a2a22"); break;
    case 108: // zoomies: a paw with speed lines
      p.ball(15, 14, 5, 4, "#c8925a", "#f0c890", "#8a5a32"); for (const [x, y] of [[11, 8], [14, 6], [18, 6], [21, 9]]) p.disc(x, y, 1.6, "#c8925a");
      p.hline(1, 11, 7, "#ffffff"); p.hline(3, 15, 6, "#d8f0ff"); p.hline(1, 19, 8, "#ffffff"); break;
    case 109: // wanted poster
      p.rect(4, 2, 16, 20, "#e8d8a8"); p.hline(4, 2, 16, "#fff3c8"); p.hline(7, 4, 10, "#5a3a1a"); p.disc(12, 11, 4, "#8a6a4a"); p.set(11, 10, "#16121f"); p.set(13, 10, "#16121f"); p.hline(7, 17, 10, "#5a3a1a"); p.rect(10, 19, 4, 2, "#c83a3a"); break;
    case 110: // ricochet coin: a spinning coin and the bullet's zigzag
      p.ellipse(8, 8, 5, 6, "#ffc83a"); p.ellipse(7, 7, 3, 4, "#fff0a0"); p.vline(8, 4, 8, "#c8901a"); p.line(13, 10, 17, 16, "#c39bff"); p.line(17, 16, 20, 10, "#c39bff"); p.line(20, 10, 23, 20, "#c39bff"); p.set(23, 20, "#ffffff"); break;
    case 111: // warp pulse: a violet vortex
      for (let i = 0; i < 30; i++) { const a = i * 0.45, d = 1 + i * 0.33; p.set(12 + Math.cos(a) * d, 12 + Math.sin(a) * d, i % 3 ? "#a77cff" : "#f4ecff"); p.set(12 + Math.cos(a + 3.14) * d, 12 + Math.sin(a + 3.14) * d, "#6a3ae0"); } p.disc(12, 12, 2, "#100a24"); break;
    case 112: // orbital strike: a beam down onto a target ring
      p.rect(10, 0, 5, 16, "#3ad0f0"); p.vline(12, 0, 16, "#e0fdff"); p.ellipse(12, 18, 9, 4, "#1e3a8a"); p.ellipse(12, 18, 6, 2, "#8af4ff"); p.set(3, 18, "#ffffff"); p.set(21, 18, "#ffffff"); break;
    case 113: // uppercut: a glove driving up
      p.ball(12, 9, 6, 6, "#d8303a", "#ff7a6a", "#8a1a22"); p.rect(9, 14, 7, 7, "#f0ece0"); p.hline(9, 17, 7, "#c8c0b0"); p.poly([[3, 6], [6, 1], [9, 6]], "#ffd25c"); p.poly([[15, 4], [18, 0], [21, 4]], "#ffd25c"); break;
    case 114: // ground pound: a cracked slab
      p.rect(1, 15, 22, 7, "#6a5038"); p.hline(1, 15, 22, "#9a7a54"); p.line(12, 15, 8, 22, "#16121f"); p.line(12, 15, 17, 22, "#16121f"); p.line(12, 15, 12, 10, "#16121f");
      for (const [x, y] of [[4, 10], [20, 9], [9, 6], [16, 5]]) p.rect(x, y, 2, 2, "#9a7a54"); break;
    case 115: // corpse blast: a green burst with bits
      p.poly([[12, 2], [15, 9], [22, 8], [17, 13], [21, 20], [13, 16], [8, 22], [8, 15], [2, 14], [8, 10], [5, 3]], "#6ad83a"); p.disc(12, 12, 4, "#efffc0"); p.set(3, 3, "#b8f45a"); p.set(21, 3, "#b8f45a"); break;
    case 116: // bone spears from the ground
      p.rect(1, 19, 22, 4, "#4a3a2a"); for (const [x, h] of [[5, 10], [11, 15], [17, 12]]) { p.poly([[x - 2, 19], [x, 19 - h], [x + 2, 19]], "#efe6d0"); p.line(x, 19 - h + 2, x, 18, "#ffffff"); } break;
    case 117: // fireball
      for (let i = 0; i < 9; i++) p.disc(5 + i, 19 - i, 1 + i * 0.25, i % 2 ? "#ff8a24" : "#e0441a"); p.ball(16, 8, 6, 6, "#ffd04a", "#fff3b0", "#e0441a"); p.disc(15, 7, 2, "#ffffff"); break;
    case 118: // dragon roar: open jaws and sound arcs
      p.poly([[2, 6], [12, 10], [2, 12]], "#2a7a70"); p.poly([[2, 18], [12, 13], [2, 14]], "#2a7a70"); p.set(4, 8, "#ffffff"); p.set(4, 16, "#ffffff");
      for (const r of [5, 9]) for (let a = -0.9; a <= 0.9; a += 0.12) p.set(12 + Math.cos(a) * r, 12 + Math.sin(a) * r, "#ff8a24"); break;
    case 119: // tail swipe: a curled tail
      for (let i = 0; i < 20; i++) { const a = i * 0.24, d = 9 - i * 0.3; p.disc(12 + Math.cos(a) * d, 12 + Math.sin(a) * d, 2 - i * 0.06, i % 2 ? "#2a9a8a" : "#4ab0a0"); } p.poly([[19, 9], [23, 6], [22, 12]], "#f0e0b0"); break;
    case 120: // garrote: a wire between two grips
      p.rect(2, 4, 4, 7, "#3a2a22"); p.rect(18, 4, 4, 7, "#3a2a22"); for (let x = 5; x <= 19; x++) p.set(x, 10 + Math.round(Math.sin(((x - 5) / 14) * Math.PI) * 9), "#d8dce8"); break;
    case 121: // shuriken
      p.poly([[12, 1], [14, 10], [23, 12], [14, 14], [12, 23], [10, 14], [1, 12], [10, 10]], "#a8b0c4"); p.line(12, 2, 12, 22, "#e8ecf8"); p.disc(12, 12, 2, "#16121f"); break;
    case 122: // shadow mirror: a violet shard with a twin
      p.poly([[6, 2], [16, 4], [14, 22], [4, 20]], "#541c9a"); p.poly([[8, 4], [14, 6], [12, 19], [6, 18]], "#c88aff"); p.line(9, 6, 8, 15, "#f0d8ff"); p.disc(19, 10, 2, "#8a3ad8"); p.disc(20, 16, 1, "#8a3ad8"); break;
    case 123: // bone toss: a big bone
      p.line(5, 18, 18, 5, "#efe6d0", 3); for (const [x, y] of [[4, 17], [6, 20], [17, 4], [20, 6]]) p.disc(x, y, 2.5, "#efe6d0"); p.line(7, 16, 16, 7, "#ffffff"); break;
    case 124: // big honk: a clown horn
      p.ball(5, 12, 4, 5, "#e84a5a", "#ff9aa8", "#a81a2a"); p.poly([[8, 10], [20, 4], [20, 20], [8, 14]], "#d8a03a"); p.vline(20, 4, 17, "#ffe08a"); p.line(9, 11, 19, 6, "#ffe08a"); break;
    case 125: // pack howl: a moon and howl arcs
      p.disc(15, 8, 6, "#fff3c8"); p.disc(17, 6, 5, "#16121f"); for (const r of [4, 7]) for (let a = 2.0; a <= 3.6; a += 0.15) p.set(10 + Math.cos(a) * r, 18 + Math.sin(a) * r, "#9ae8ff"); p.ball(9, 19, 3, 2, "#8a8ea8", "#c8ccd8", "#4a5064"); break;
    case 126: // quickdraw: one bullet streaking through a time ring
      p.ellipse(12, 12, 10, 10, "#341c8a"); p.ellipse(12, 12, 8, 8, "#16121f"); p.hline(1, 12, 20, "#c39bff"); p.hline(4, 11, 14, "#f4ecff"); p.rect(19, 10, 4, 4, "#ffd25c"); p.vline(12, 5, 3, "#a77cff"); break;
    case 127: // tommy gun: drum magazine and barrel
      p.rect(2, 9, 20, 4, "#2a2a34"); p.hline(2, 9, 20, "#5a5a66"); p.disc(10, 16, 5, "#3a3a44"); p.disc(10, 16, 2, "#5a5a66"); p.rect(2, 12, 5, 6, "#6a4a2a"); p.rect(16, 13, 3, 4, "#6a4a2a"); p.set(23, 10, "#ffd25c"); break;
    case 128: // blossom dance: petals in a spin
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = 12 + Math.cos(a) * 8, y = 12 + Math.sin(a) * 8; p.ellipse(x, y, 2.5, 1.6, i % 2 ? "#ff9ad8" : "#ffc8ec"); } p.disc(12, 12, 3, "#ffd25c"); p.set(11, 11, "#ffffff"); break;
    case 129: // cement shoes: a shoe stuck in a cement block
      p.rect(3, 10, 18, 12, "#8a8ea8"); p.hline(3, 10, 18, "#c8ccd8"); p.set(6, 14, "#5a5e70"); p.set(15, 18, "#5a5e70"); p.rect(7, 5, 6, 7, "#2a2a34"); p.rect(7, 9, 10, 4, "#2a2a34"); p.set(9, 6, "#5a5a66"); break;
    case 130: // brimstone rain: a burning rock falling
      for (let i = 0; i < 7; i++) p.line(4 + i, 2 + i, 7 + i, 2 + i, i % 2 ? "#ff8a24" : "#ffd04a"); p.ball(15, 14, 6, 5, "#5a3a40", "#8a5a50", "#2e2230"); p.set(13, 12, "#ff8a24"); p.set(17, 15, "#ff8a24"); p.set(15, 17, "#ffd04a"); break;
    case 131: // encore: three rising bass waves
      for (let k = 0; k < 3; k++) for (let a = -1.1; a <= 1.1; a += 0.1) p.set(5 + Math.cos(a) * (5 + k * 6), 12 + Math.sin(a) * (5 + k * 6), k === 1 ? "#efffc0" : "#6ad83a"); p.disc(4, 12, 3, "#2e9a30"); break;
    case 132: // stage dive: a frog diving onto the crowd
      p.ball(12, 7, 5, 4, "#5ac85a", "#9af07a", "#2a8a3a"); p.disc(10, 4, 1.5, "#f6f4ec"); p.disc(14, 4, 1.5, "#f6f4ec"); p.line(12, 12, 12, 17, "#efffc0"); p.poly([[9, 16], [12, 20], [15, 16]], "#efffc0");
      for (const x of [4, 9, 15, 20]) p.disc(x, 22, 2, "#4a4458"); break;
    case 133: // pitchfork: a burning trident
      p.vline(12, 8, 15, "#5a3a2a"); p.hline(6, 8, 13, "#8a8ea8"); for (const x of [6, 12, 18]) { p.vline(x, 2, 7, "#c8ccd8"); p.poly([[x - 1, 3], [x, 0], [x + 1, 3]], "#ff8a24"); } break;
    case 134: // moon crescent: a frost blade
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (Math.hypot(x - 12, y - 12) <= 10 && Math.hypot(x - 16, y - 9) > 9) p.set(x, y, Math.hypot(x - 12, y - 12) > 8.5 ? "#e8faff" : "#7ad8ff"); break;
    case 135: // ice rink: a frozen floor with a scratch
      p.poly([[1, 14], [12, 8], [23, 14], [12, 20]], "#7ad8ff"); p.poly([[4, 14], [12, 10], [20, 14], [12, 18]], "#bff0ff"); p.line(7, 15, 16, 12, "#ffffff"); p.ball(8, 6, 3, 3, "#ffffff", "#ffffff", "#bff0ff"); p.ball(16, 4, 2, 2, "#ffffff", "#ffffff", "#bff0ff"); break;
    // The Strays' own passives.
    case 136: // bass boost: a speaker cone
      p.rect(4, 3, 16, 18, "#2a2a34"); p.disc(12, 13, 6, "#5a5a66"); p.disc(12, 13, 3, "#8cf05a"); p.disc(12, 5, 1.5, "#5a5a66"); break;
    case 137: // loyal: a heart with a paw
      p.disc(8, 9, 5, "#e84a5a"); p.disc(16, 9, 5, "#e84a5a"); p.poly([[3, 11], [21, 11], [12, 21]], "#e84a5a"); p.disc(12, 12, 2.5, "#ffe8e8"); for (const [x, y] of [[9, 8], [12, 7], [15, 8]]) p.set(x, y, "#ffe8e8"); break;
    case 138: // undying: a gravestone with a hand
      p.ellipse(12, 9, 7, 6, "#8a8ea8"); p.rect(5, 9, 15, 12, "#8a8ea8"); p.hline(9, 12, 7, "#4a5064"); p.vline(12, 9, 7, "#4a5064"); p.rect(1, 20, 22, 3, "#4a3a2a"); p.rect(18, 15, 2, 5, "#8ab07a"); p.set(17, 15, "#8ab07a"); break;
    case 139: // spare parts: a gear and a bolt
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.rect(11 + Math.cos(a) * 8, 11 + Math.sin(a) * 8, 3, 3, "#a8acc0"); } p.disc(12, 12, 7, "#8a8ea8"); p.disc(12, 12, 3, "#16121f"); p.set(9, 9, "#e8ecf8"); break;
    case 140: // bushido: a rising sun behind a blade
      p.disc(12, 12, 9, "#e84a3a"); p.disc(12, 12, 6, "#ff8a6a"); p.line(3, 21, 21, 3, "#e8f4ff", 2); p.rect(3, 18, 4, 4, "#2a2a34"); break;
    case 141: // hoard: a pile of gold
      p.poly([[2, 21], [12, 8], [22, 21]], "#ffc83a"); for (const [x, y] of [[8, 16], [13, 13], [16, 18], [10, 19]]) p.ellipse(x, y, 2.5, 1.2, "#fff0a0"); p.set(12, 9, "#ffffff"); p.disc(17, 6, 2, "#5ac8ff"); break;
    case 142: // hellblood: a burning blood drop
      p.poly([[12, 2], [18, 12], [6, 12]], "#c81a2a"); p.disc(12, 15, 6, "#c81a2a"); p.disc(10, 14, 2, "#ff7a6a"); p.poly([[7, 5], [5, 1], [9, 4]], "#2a2028"); p.poly([[17, 5], [19, 1], [15, 4]], "#2a2028"); break;
    case 143: // event horizon: a black hole edge-on
      p.ellipse(12, 12, 11, 4, "#a77cff"); p.ellipse(12, 12, 8, 2, "#f4ecff"); p.disc(12, 12, 5, "#0a0614"); p.ellipse(12, 12, 11, 1, "#a77cff"); break;
    case 144: // made man: a fedora
      p.ellipse(12, 16, 11, 3, "#241c34"); p.rect(6, 7, 12, 9, "#2e2440"); p.hline(6, 12, 12, "#c8303a"); p.hline(7, 7, 10, "#4a3e60"); break;
    case 145: // seeing red: a red bull's eye
      p.ellipse(12, 12, 10, 6, "#f6f0e0"); p.disc(12, 12, 5, "#e84a3a"); p.disc(12, 12, 2, "#16121f"); p.set(10, 10, "#ffffff"); p.line(2, 4, 8, 7, "#16121f", 2); p.line(22, 4, 16, 7, "#16121f", 2); break;
    case 146: // high noon: the sun at its height over a horizon, a bullet glint
      p.disc(12, 8, 5, "#ffd25c"); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.set(12 + Math.cos(a) * 8, 8 + Math.sin(a) * 8, "#fff3b0"); } p.rect(0, 17, 24, 6, "#c8925a"); p.hline(0, 17, 24, "#f0c890"); p.rect(4, 19, 5, 2, "#a8acc0"); break;
    case 147: // death mark: a target over a skull
      p.disc(12, 12, 6, "#efe6d0"); p.set(10, 11, "#16121f"); p.set(14, 11, "#16121f"); p.hline(10, 15, 5, "#8a7a5a"); for (let a = 0; a < 6.28; a += 0.2) p.set(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10, "#8a3ad8"); p.hline(0, 12, 4, "#c88aff"); p.hline(20, 12, 4, "#c88aff"); break;
    // The twelve arcana get icons of their own too (they used to borrow skill icons).
    case 148: // I glass cannon: a cannon blown from pink glass, cracked
      p.ellipse(12, 19, 9, 3, "#4a3a44"); p.disc(7, 18, 4, "#5a4650"); p.disc(7, 18, 2, "#2a2028");
      p.poly([[5, 15], [19, 4], [22, 8], [9, 19]], "#ffb8d8"); p.line(6, 15, 19, 5, "#ffffff"); p.poly([[18, 3], [23, 8], [21, 10], [16, 5]], "#ff7ab8");
      p.line(11, 13, 13, 10, "#ff7ab8"); p.line(13, 10, 12, 8, "#ff7ab8"); p.line(14, 13, 16, 11, "#ff7ab8"); break;
    case 149: // II chain reaction: three links, the last one bursting
      for (const [x, y] of [[5, 18], [10, 13]]) { p.ellipse(x, y, 4, 3, "#c8ccd8"); p.ellipse(x, y, 2, 1, "#16121f"); p.set(x - 2, y - 2, "#ffffff"); }
      p.poly([[17, 2], [19, 6], [23, 5], [20, 9], [23, 12], [18, 11], [16, 15], [15, 10], [11, 9], [15, 7]], "#ff8a3a"); p.disc(17, 8, 2, "#ffe08a"); break;
    case 150: // III mini bombs: three little bombs, fuses lit
      for (const [x, y, r] of [[6, 16, 4], [14, 18, 3], [17, 10, 3]]) { p.ball(x, y, r, r, "#3a3a48", "#7a7a8e", "#16121f"); p.set(x - 1, y - r + 1, "#c8c8d8"); p.line(x + 1, y - r, x + 3, y - r - 2, "#c8a070"); p.set(x + 3, y - r - 3, "#ffd04a"); }
      p.set(20, 3, "#ffb04a"); p.set(10, 9, "#ffb04a"); break;
    case 151: // IV overclock: a gauge with the needle in the red
      p.disc(12, 14, 9, "#2a2e38"); p.disc(12, 14, 7, "#e8eef6"); p.poly([[12, 14], [19, 9], [19, 14]], "#ff5a4a"); p.poly([[12, 14], [5, 9], [5, 14]], "#5af0ff");
      p.line(12, 14, 18, 8, "#16121f", 2); p.disc(12, 14, 2, "#16121f"); p.rect(4, 21, 16, 2, "#2a2e38"); p.poly([[16, 0], [13, 5], [16, 5], [14, 9], [19, 3], [16, 3]], "#5af0ff"); break;
    case 152: // V static field: two prongs with an arc jumping between them
      p.rect(3, 12, 4, 10, "#5a5a66"); p.rect(17, 12, 4, 10, "#5a5a66"); p.disc(5, 11, 3, "#c39bff"); p.disc(19, 11, 3, "#c39bff");
      p.line(6, 10, 10, 6, "#f4ecff"); p.line(10, 6, 12, 11, "#f4ecff"); p.line(12, 11, 15, 5, "#f4ecff"); p.line(15, 5, 18, 10, "#f4ecff");
      p.set(9, 3, "#c39bff"); p.set(15, 2, "#c39bff"); break;
    case 153: // VI cold blood: a drop of blood with a frost crystal in it
      p.poly([[12, 1], [19, 13], [12, 22], [5, 13]], "#a81a2a"); p.disc(12, 15, 7, "#c8303a"); p.set(9, 11, "#ff9aa8"); p.set(9, 12, "#ff9aa8");
      p.vline(12, 10, 10, "#bff0ff"); p.hline(7, 15, 10, "#bff0ff"); p.line(9, 12, 15, 18, "#7ad8ff"); p.line(15, 12, 9, 18, "#7ad8ff"); p.set(12, 15, "#ffffff"); break;
    case 154: // VII night feeder: a bat across a blood moon
      p.ball(12, 11, 9, 9, "#c8303a", "#ff7a6a", "#7a1a22"); p.set(8, 6, "#ffb0a8"); p.set(15, 15, "#8a1e26"); p.set(10, 14, "#8a1e26");
      p.poly([[1, 9], [6, 7], [9, 10], [12, 8], [15, 10], [18, 7], [23, 9], [20, 11], [18, 10], [16, 13], [12, 11], [8, 13], [6, 10], [4, 11]], "#16121f");
      p.set(11, 7, "#16121f"); p.set(13, 7, "#16121f"); p.disc(12, 22, 1.5, "#e84a5a"); break;
    case 155: // VIII big game: crosshair over a crowned skull
      p.disc(12, 14, 6, "#efe6d0"); p.rect(9, 18, 7, 3, "#efe6d0"); p.rect(9, 13, 2, 2, "#16121f"); p.rect(14, 13, 2, 2, "#16121f");
      p.poly([[7, 9], [8, 4], [10, 7], [12, 3], [14, 7], [16, 4], [17, 9]], "#ffd25c"); p.hline(7, 9, 11, "#c8901a");
      for (let a = 0; a < 6.28; a += 0.25) p.set(12 + Math.cos(a) * 11, 13 + Math.sin(a) * 11, "#e84a3a"); p.hline(0, 13, 3, "#e84a3a"); p.hline(21, 13, 3, "#e84a3a"); break;
    case 156: // IX second wind: a heart with wings
      p.poly([[2, 8], [7, 6], [8, 12], [3, 13]], "#f0f6ff"); p.poly([[22, 8], [17, 6], [16, 12], [21, 13]], "#f0f6ff"); p.line(3, 9, 6, 8, "#b8c8d8"); p.line(21, 9, 18, 8, "#b8c8d8");
      p.disc(9, 10, 4, "#e84a5a"); p.disc(15, 10, 4, "#e84a5a"); p.poly([[5, 11], [19, 11], [12, 20]], "#e84a5a"); p.set(8, 8, "#ffb0b8"); p.set(9, 8, "#ffb0b8"); p.line(12, 22, 12, 23, "#7ee08a"); break;
    case 157: // X magnetar: a horseshoe magnet pulling gems in
      p.poly([[3, 3], [9, 3], [9, 13], [12, 16], [15, 13], [15, 3], [21, 3], [21, 14], [12, 22], [3, 14]], "#d8303a"); p.rect(3, 3, 6, 3, "#e8eef6"); p.rect(15, 3, 6, 3, "#e8eef6");
      p.poly([[12, 6], [14, 9], [12, 12], [10, 9]], "#9fe3ff"); p.set(11, 8, "#ffffff"); p.set(2, 18, "#5af0a0"); p.set(22, 19, "#ffd25c"); break;
    case 158: // XI rush hour: a stopwatch racing past midnight
      p.rect(10, 1, 4, 3, "#a8acc0"); p.disc(12, 13, 9, "#3a3a48"); p.disc(12, 13, 7, "#fff6f0"); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.set(12 + Math.cos(a) * 6, 13 + Math.sin(a) * 6, "#7a7a8e"); }
      p.line(12, 13, 12, 8, "#16121f"); p.line(12, 13, 16, 15, "#ff4fd8", 2); p.hline(0, 9, 3, "#ff4fd8"); p.hline(0, 14, 2, "#ff4fd8"); p.hline(0, 19, 3, "#ff4fd8"); break;
    case 159: // XII lucky seven: a four-leaf clover with a gold seven
      for (const [x, y] of [[8, 7], [16, 7], [8, 15], [16, 15]]) p.ball(x, y, 4, 4, "#3aa84a", "#7ee08a", "#1e6a2a"); p.line(12, 11, 18, 22, "#2a7a34", 2);
      p.poly([[8, 7], [16, 7], [16, 9], [12, 18], [10, 18], [13, 9], [8, 9]], "#ffe08a"); p.hline(8, 7, 8, "#fff6c8"); break;
    default: p.disc(12, 12, 8, "#ff00ff");
  }
  p.outline(INK);
  return p.canvas();
}

/** Small signs for the interface, in the game's own pixels instead of the system's emoji. */
export type Sign = "trophy" | "lock" | "key" | "star" | "bomb" | "dash" | "paw" | "spike" | "steam" | "swirl" | "wagon" | "card" | "gong" | "note" | "crow" | "crane" | "speaker" | "eye" | "pad" | "tape";
export function pixelSign(which: Sign): string {
  const key = `sign${which}`, hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(16, 16), G = "#ffc83a", L = "#fff2a8", D = "#b8741a";
  if (which === "trophy") {
    p.rect(1, 3, 14, 1, G); p.rect(1, 3, 1, 4, G); p.rect(14, 3, 1, 4, G); p.rect(2, 7, 2, 1, D); p.rect(12, 7, 2, 1, D);
    p.poly([[4, 1], [12, 1], [12, 6], [9, 10], [7, 10], [4, 6]], G); p.vline(5, 2, 4, L); p.vline(6, 2, 2, L); p.vline(11, 2, 5, D); p.hline(4, 1, 8, L);
    p.rect(7, 10, 2, 2, D); p.rect(5, 12, 6, 1, G); p.rect(4, 13, 8, 2, D); p.hline(4, 13, 8, G);
  } else if (which === "lock") {
    p.rect(4, 2, 8, 1, "#c8d0e4"); p.rect(4, 2, 2, 6, "#c8d0e4"); p.rect(10, 2, 2, 6, "#7a84a0"); p.rect(2, 7, 12, 7, G); p.hline(2, 7, 12, L); p.vline(2, 7, 7, L); p.hline(2, 13, 12, D); p.vline(13, 8, 6, D); p.rect(7, 9, 2, 2, "#3a2210"); p.vline(7, 10, 3, "#3a2210"); p.vline(8, 10, 3, "#3a2210");
  } else if (which === "star") {
    p.poly([[8, 0], [10, 6], [16, 6], [11, 9.5], [13, 16], [8, 12], [3, 16], [5, 9.5], [0, 6], [6, 6]], "#c39bff"); p.poly([[8, 3], [9, 7], [12, 7.4], [8, 10]], "#ffffff");
  } else if (which === "bomb") {
    p.ball(7, 10, 5.5, 5.5, "#4a5266", "#c8d8ff", "#1a1e30"); p.rect(8, 3, 3, 2, "#8a94ac"); p.line(10, 3, 13, 1, "#c89a5a", 1); p.set(13, 0, "#ffffff"); p.set(14, 1, "#ffb04a"); p.set(14, 2, "#ff5a3a"); p.set(15, 0, "#ffd86a");
  } else if (which === "dash") {
    for (const [x, c] of [[1, "#2a6a9a"], [5, "#4aa8d8"], [9, "#c8f4ff"]] as const) p.poly([[x, 2], [x + 2.5, 2], [x + 6, 8], [x + 2.5, 14], [x, 14], [x + 3.4, 8]], c);
  } else if (which === "paw") {
    p.ball(8, 11, 4.4, 3.6, "#ffb07a", "#fff0d8", "#c8683a"); for (const [x, y] of [[3, 6], [6.4, 3.4], [10, 3.4], [13, 6]] as const) p.ball(x, y, 1.7, 2.1, "#ffb07a", "#fff0d8", "#c8683a");
  } else if (which === "spike") {
    p.ellipse(8, 9, 6.6, 4.2, "#c8344a"); p.ellipse(8, 9, 4, 2, "#1a1424"); for (const [x, y] of [[2, 6], [6, 3], [10, 3], [14, 6]] as const) { p.poly([[x - 1.6, y + 3], [x + 1.6, y + 3], [x, y - 3]], "#dfe6f6"); }
  } else if (which === "steam") {
    p.rect(2, 13, 12, 2, "#c8683a"); p.hline(2, 13, 12, "#ffb07a"); for (const [x, y, r] of [[5, 10, 2.4], [10, 9, 2.8], [6, 5, 2.6], [11, 4, 2.2]] as const) p.ball(x, y, r, r, "#dce8f6", "#ffffff", "#8a9cbe");
  } else if (which === "swirl") {
    for (let i = 0; i < 44; i++) { const a = i * 0.3, r = 0.8 + i * 0.155; p.rect(Math.round(8 + Math.cos(a) * r) - 1, Math.round(8 + Math.sin(a) * r) - 1, 2, 2, i % 5 ? "#4ae8c8" : "#f0fff8"); } p.disc(8, 8, 1.4, "#0a2a30");
  } else if (which === "gong") {
    p.rect(1, 1, 14, 2, "#3a8a7a"); p.rect(2, 3, 2, 12, "#c8344a"); p.rect(12, 3, 2, 12, "#c8344a"); p.ball(8, 9, 4.4, 4.4, "#e8a83a", "#fff2a8", "#8a5414"); p.disc(8, 9, 1.4, "#fff2a8");
  } else if (which === "note") {
    p.rect(5, 2, 9, 3, "#ff5ad8"); p.hline(5, 2, 9, "#ffc0f0"); p.rect(5, 2, 2, 10, "#ff5ad8"); p.rect(12, 2, 2, 9, "#ff5ad8"); p.ball(4, 12, 2.8, 2.2, "#ff5ad8", "#ffd8f6", "#a02a8a"); p.ball(11, 11, 2.8, 2.2, "#5af0ff", "#ffffff", "#1a8aa8");
  } else if (which === "crow") {
    p.poly([[1, 13], [6, 6], [10, 4], [13, 6], [12, 10], [7, 13]], "#4a3f74"); p.poly([[3, 12], [6, 8], [10, 10], [7, 12]], "#8a7ac8"); p.poly([[13, 5], [16, 7], [12.6, 8]], "#ffd25c"); p.rect(11, 5, 1, 1, "#ffffff"); p.vline(8, 13, 2, "#ffd25c"); p.vline(10, 12, 3, "#ffd25c");
  } else if (which === "crane") {
    p.rect(3, 1, 2, 14, "#e8962a"); p.rect(1, 3, 14, 2, "#e8962a"); p.hline(1, 3, 14, "#ffd890"); p.vline(3, 1, 14, "#ffd890"); p.rect(1, 13, 6, 2, "#8a94ac"); p.vline(12, 5, 4, "#c8d0e4"); p.rect(9, 9, 6, 5, "#c8443a"); p.hline(9, 9, 6, "#ff9a8a");
  } else if (which === "wagon") {
    p.rect(0, 4, 16, 9, "#3a6ac8"); p.hline(0, 4, 16, "#c8e8ff"); p.hline(0, 12, 16, "#1a2a6a"); for (const x of [2, 6, 10]) p.rect(x, 6, 3, 3, "#e8f6ff"); p.rect(14, 8, 2, 2, "#fff6c8"); p.rect(2, 13, 3, 2, "#8a94ac"); p.rect(10, 13, 3, 2, "#8a94ac");
  } else if (which === "speaker") {
    p.poly([[1, 6], [4, 6], [8, 2], [8, 14], [4, 10], [1, 10]], G); p.vline(1, 6, 4, L); p.line(4, 6, 8, 2, L); p.vline(8, 3, 11, D); for (const [x, y, h] of [[10, 6, 4], [12, 4, 8], [14, 2, 12]]) { p.vline(x, y, h, x === 14 ? D : G); p.set(x - 1, y - 1, x === 14 ? D : G); p.set(x - 1, y + h, x === 14 ? D : G); }
  } else if (which === "eye") {
    p.poly([[0, 8], [4, 4], [8, 3], [12, 4], [15, 8], [12, 12], [8, 13], [4, 12]], "#f4ecd8"); p.poly([[3, 11], [8, 13], [12, 12], [15, 8], [11, 11], [8, 12]], "#b8a8c8"); p.disc(8, 8, 3.6, "#5a4ab8"); p.disc(8, 8, 2, "#1a1030"); p.rect(8, 6, 2, 2, "#ffffff"); p.line(0, 7, 4, 3, G); p.line(4, 3, 11, 3, G); p.line(11, 3, 15, 7, G);
  } else if (which === "pad") {
    p.rect(3, 4, 10, 6, "#8a94ac"); p.disc(3, 8, 3, "#8a94ac"); p.disc(12, 8, 3, "#8a94ac"); p.hline(3, 4, 10, "#e0e8f8"); p.hline(1, 11, 3, "#5a6480"); p.hline(11, 11, 3, "#5a6480"); p.rect(3, 7, 3, 1, "#2a2440"); p.rect(4, 6, 1, 3, "#2a2440"); p.set(11, 6, "#ff5a6a"); p.set(12, 8, G); p.set(10, 8, "#7ee08a"); p.rect(7, 6, 2, 1, "#2a2440");
  } else if (which === "tape") {
    p.rect(1, 3, 14, 10, "#c8443a"); p.hline(1, 3, 14, "#ff9a86"); p.hline(1, 12, 14, "#7a1e2a"); p.rect(3, 5, 10, 4, "#f4ecd8"); p.disc(5, 9, 2, "#2a2440"); p.disc(10, 9, 2, "#2a2440"); p.set(5, 9, "#f4ecd8"); p.set(10, 9, "#f4ecd8"); p.rect(4, 12, 8, 1, "#3a1424");
  } else if (which === "card") {
    p.poly([[1, 4], [9, 1], [12, 11], [4, 14]], "#5a4ab8"); p.rect(6, 3, 8, 12, "#f4ecd8"); p.rect(7, 4, 6, 10, "#8a5ae0"); p.poly([[10, 5], [12, 9], [10, 13], [8, 9]], "#ffd86a");
  } else {
    p.disc(5, 5, 4, G); p.disc(5, 5, 1.4, "#3a2210"); p.set(3, 3, L); p.set(4, 2, L); p.line(8, 8, 14, 14, G, 2); p.rect(11, 14, 2, 1, G); p.rect(14, 10, 1, 2, G); p.set(9, 8, L);
  }
  return done(p, key);
}

export function elementIcon(el: Element): string {
  const key = `e${el}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(16, 16);
  if (el === "fire") { p.ball(8, 9, 5, 6, "#ff7a3a", "#fff0a0", "#c8301a"); p.poly([[8, 0], [11, 6], [5, 6]], "#ffb04a"); }
  else if (el === "frost") { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; p.line(8 - Math.cos(a) * 7, 8 - Math.sin(a) * 7, 8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, "#9ae8ff", 2); } p.disc(8, 8, 2, "#ffffff"); }
  else if (el === "volt") { p.poly([[10, 0], [3, 9], [7, 9], [5, 16], [13, 6], [9, 6], [12, 0]], "#c39bff"); }
  else if (el === "cash") { p.ball(8, 8, 6.5, 6.5, "#ffd23a", "#fff3b0", "#b8801a"); p.disc(8, 8, 4, "#f0b028"); p.vline(8, 3, 11, "#7a4a10"); p.hline(6, 5, 4, "#7a4a10"); p.hline(6, 8, 4, "#7a4a10"); p.hline(6, 11, 4, "#7a4a10"); p.set(5, 6, "#7a4a10"); p.set(10, 9, "#7a4a10"); p.set(5, 4, "#ffffff"); }
  else { p.ball(8, 9, 6, 6, "#4ad87a", "#c8ff9a", "#1a8a3a"); p.disc(6, 8, 1, "#1a3a1a"); p.disc(10, 8, 1, "#1a3a1a"); p.hline(6, 12, 5, "#1a3a1a"); }
  return done(p, key);
}

export function slotIcon(slot: Slot, color: string): string {
  const key = `s${slot}${color}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(24, 24);
  if (slot === "hat") { p.ball(12, 12, 8, 6, color, "#ffffff", "#2a2a3a"); p.rect(12, 14, 11, 3, color); }
  else if (slot === "shades") { p.rect(2, 9, 8, 6, "#1a1c2a"); p.rect(14, 9, 8, 6, "#1a1c2a"); p.hline(2, 9, 20, color); p.rect(3, 10, 3, 2, "#c8e0ff"); p.rect(15, 10, 3, 2, "#c8e0ff"); }
  else if (slot === "jacket") { p.poly([[6, 3], [18, 3], [22, 8], [20, 21], [4, 21], [2, 8]], color); p.vline(12, 4, 17, "#2a2a3a"); p.poly([[9, 3], [12, 8], [15, 3]], "#2a2a3a"); }
  else if (slot === "kicks") { p.rect(3, 12, 17, 6, color); p.rect(3, 17, 19, 3, "#ece4d0"); p.rect(10, 7, 7, 6, color); p.hline(11, 9, 5, "#ffffff"); }
  else if (slot === "charm") { p.disc(12, 13, 7, color); p.disc(12, 13, 4, "#fff6d0"); p.rect(11, 2, 2, 5, "#c0b8a0"); }
  else { p.rect(3, 6, 18, 13, color); p.disc(8, 12, 3, "#2a2a3a"); p.disc(16, 12, 3, "#2a2a3a"); p.hline(4, 6, 16, "#ffffff"); }
  return done(p, key);
}
