import { discoBall, scooter, pigeon, glitterBomb, slipper, hotSauce, pizzaSlice, flipflop, iceCube, fridge, peasBag, laserPen, hairball, tableJunk, salmon, honeyPot, carrot, bathtub, contract, hairspray, fly, clownCar, pin, daisy, cow, hydrant, rubberChicken, mic, bananaPeel, cardboardBox, goldCoin, dragonEgg, babyDragon, coffinCrew, zombieArm, zombieHead, china, cape, proteinShake } from "./fun";
import { duck } from "./vfx";
import { Pix } from "./pixel";
import type { Element, Slot } from "../data/content";

const INK = "#16121f";
const cache = new Map<string, string>();

function done(p: Pix, key: string) {
  p.outline(INK);
  const url = p.canvas().toDataURL();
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
export function icon(index: number): string {
  const key = `i${index}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const url = iconCanvas(index).toDataURL();
  cache.set(key, url);
  return url;
}
function polish(src: HTMLCanvasElement): HTMLCanvasElement {
  const W = src.width, H = src.height, d = src.getContext("2d")!.getImageData(0, 0, W, H), a = d.data;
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
  const c = res.getContext("2d")!, body = document.createElement("canvas");
  body.width = W; body.height = H;
  body.getContext("2d")!.putImageData(new ImageData(out, W, H), 0, 0);
  // Drop shadow: the silhouette in deep ink, one pixel right and down.
  const sh = new Uint8ClampedArray(out.length);
  for (let i = 0; i < out.length; i += 4) if (out[i + 3]) { sh[i] = 5; sh[i + 1] = 6; sh[i + 2] = 12; sh[i + 3] = 150; }
  const shc = document.createElement("canvas");
  shc.width = W; shc.height = H; shc.getContext("2d")!.putImageData(new ImageData(sh, W, H), 0, 0);
  c.drawImage(shc, 1, 1);
  c.drawImage(body, 0, 0);
  return res;
}
function rawIcon(index: number): HTMLCanvasElement {
  const fun = FUN_ICONS[index];
  if (fun) {
    const [img, x, y] = fun(), cv = document.createElement("canvas");
    cv.width = cv.height = 24;
    const c = cv.getContext("2d")!;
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
    default: p.disc(12, 12, 8, "#ff00ff");
  }
  p.outline(INK);
  return p.canvas();
}

export function elementIcon(el: Element): string {
  const key = `e${el}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(16, 16);
  if (el === "fire") { p.ball(8, 9, 5, 6, "#ff7a3a", "#fff0a0", "#c8301a"); p.poly([[8, 0], [11, 6], [5, 6]], "#ffb04a"); }
  else if (el === "frost") { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; p.line(8 - Math.cos(a) * 7, 8 - Math.sin(a) * 7, 8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, "#9ae8ff", 2); } p.disc(8, 8, 2, "#ffffff"); }
  else if (el === "volt") { p.poly([[10, 0], [3, 9], [7, 9], [5, 16], [13, 6], [9, 6], [12, 0]], "#c39bff"); }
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
