import { HGY } from "./hero";
import { backdrop } from "./cardart";
import { Pix, darken, lighten, rgba } from "./pixel";

// Full-card pixel art for level-up and arcana picks (owner 27.10.: "Hearthstone-style, really epic"): a bevelled
// metal frame with an arched art window, a name ribbon whose tails fold behind the card, a rarity gem, an inset text
// plate and a level crystal in the corner. Legendary cards wear a gold crest with wings on top. The art window is
// left transparent so the animated art layer shows through from behind. 128x196 px, shown at 2x (1x on small cards).
export type Rarity = "common" | "rare" | "epic" | "legendary";
export const CARD_W = 128, CARD_H = 196;
// Card body inside the canvas (margins leave room for the ribbon tails and the crest).
export const BODY = { x: 8, y: 14, w: 112, h: 178 };
export const WINDOW = { x: 18, y: 26, w: 92, h: 78 };
export const RIBBON = { y: 98, h: 16 };
export const PLATE = { x: 16, y: 124, w: 96, h: 56 };

const METAL: Record<Rarity, string[]> = {
  // ink, deep, base, light, glint
  common: ["#0e0f18", "#2e3042", "#575b74", "#9095ae", "#d6d9e8"],
  rare: ["#0b1020", "#1c3866", "#2f6ab8", "#6aaaf0", "#d8eeff"],
  epic: ["#120a1e", "#3e1a68", "#7434b8", "#b47cf0", "#f0dcff"],
  legendary: ["#1a0e04", "#6a3e0c", "#c08424", "#f4c85a", "#fff6c8"],
};
const RIBBON_COL: Record<Rarity, string> = { common: "#4a4458", rare: "#1e4a8a", epic: "#5a1e8a", legendary: "#8a1a24" };
const GEM: Record<Rarity, string> = { common: "#e8e8f0", rare: "#4aa8ff", epic: "#b86aff", legendary: "#ff9a2a" };

const cache = new Map<string, string>();
export function epicCard(accent: string, rarity: Rarity): string {
  const key = `${accent}:${rarity}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(CARD_W, CARD_H), M = METAL[rarity];
  const { x: bx, y: by, w: bw, h: bh } = BODY;
  const inRound = (x: number, y: number, x0: number, y0: number, w: number, h: number, r: number) => {
    const cx = Math.min(Math.max(x, x0 + r), x0 + w - 1 - r), cy = Math.min(Math.max(y, y0 + r), y0 + h - 1 - r);
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5;
  };
  // Arched window: a rectangle whose top is an ellipse.
  const inWindow = (x: number, y: number, grow = 0) => {
    const { x: wx, y: wy, w: ww, h: wh } = WINDOW, x0 = wx - grow, y0 = wy - grow, w = ww + grow * 2, h = wh + grow * 2;
    if (x < x0 || x >= x0 + w || y >= y0 + h) return false;
    const archH = 22 + grow, cx = x0 + w / 2 - 0.5;
    if (y >= y0 + archH) return true;
    const dx = (x - cx) / (w / 2), dy = (y - (y0 + archH)) / archH;
    return dx * dx + dy * dy <= 1;
  };

  // 1. Body: frame metal with a bevel (light top-left, dark bottom-right), 7 px thick.
  for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) {
    if (!inRound(x, y, bx, by, bw, bh, 9)) continue;
    const edge = Math.min(x - bx, y - by, bx + bw - 1 - x, by + bh - 1 - y);
    let c = M[2];
    if (edge === 0) c = M[0];
    else if (edge === 1) c = x - bx === 1 || y - by === 1 ? M[4] : M[1];
    else if (edge === 2) c = x - bx === 2 || y - by === 2 ? M[3] : M[1];
    else if (edge >= 6) c = "#141625";
    else if (edge === 5) c = M[0];
    // Engraving down the sides: a chain of small diamonds cut into the metal (dark cut, lit lower edge).
    else {
      const side = x - bx < 7 || bx + bw - 1 - x < 7, along = side ? y - by : x - bx, across = side ? (x - bx < 7 ? x - bx : bx + bw - 1 - x) : (y - by < 7 ? y - by : by + bh - 1 - y);
      const dd = Math.abs((along % 10) - 5) + Math.abs(across - 4);
      if (dd === 2) c = M[1]; else if (dd === 1 && (along % 10) > 5) c = M[4]; else if (dd === 0) c = M[3];
    }
    p.set(x, y, c);
  }
  // Body interior: deep night with a soft accent wash toward the top.
  for (let y = by + 6; y < by + bh - 6; y++) for (let x = bx + 6; x < bx + bw - 6; x++) {
    if (!inRound(x, y, bx + 6, by + 6, bw - 12, bh - 12, 5)) continue;
    const t = (y - by) / bh;
    p.set(x, y, t < 0.5 ? darken(accent, 0.82) : "#151726");
  }
  // 2. Art window: a 3 px bevelled metal ring, the inside left transparent.
  for (let y = 0; y < CARD_H; y++) for (let x = 0; x < CARD_W; x++) {
    if (inWindow(x, y)) { p.data[y * CARD_W + x] = 0; continue; }
    if (inWindow(x, y, 1)) p.set(x, y, M[0]);
    else if (inWindow(x, y, 2)) p.set(x, y, y < WINDOW.y + 20 ? M[4] : M[3]);
    else if (inWindow(x, y, 4)) p.set(x, y, M[2]);
    else if (inWindow(x, y, 5)) p.set(x, y, M[0]);
  }
  // 3. Text plate: inset (dark top-left edge, light bottom-right), a shadow cast by the top edge, faint ruled lines,
  // and metal brackets in its corners.
  const { x: px0, y: py0, w: pw, h: ph } = PLATE;
  for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
    if (!inRound(x, y, px0, py0, pw, ph, 4)) continue;
    const e = Math.min(x - px0, y - py0, px0 + pw - 1 - x, py0 + ph - 1 - y);
    p.set(x, y, e === 0 ? (x - px0 === 0 || y - py0 === 0 ? M[0] : M[3]) : e === 1 ? "#0c0d16" : y - py0 < 5 && ((x + y) & 1 || y - py0 < 3) ? "#0f101c" : (y - py0) % 6 === 0 ? "#1c1e30" : "#191b2c");
  }
  for (const [cx0, cy0, sx, sy] of [[px0 + 2, py0 + 2, 1, 1], [px0 + pw - 3, py0 + 2, -1, 1], [px0 + 2, py0 + ph - 3, 1, -1], [px0 + pw - 3, py0 + ph - 3, -1, -1]]) {
    for (let k = 0; k < 6; k++) { p.set(cx0 + sx * k, cy0, k < 2 ? M[4] : M[3]); p.set(cx0, cy0 + sy * k, k < 2 ? M[4] : M[3]); }
    p.set(cx0 + sx, cy0 + sy, M[2]);
  }
  // 4. Ribbon: a banner across the card with folded tails behind it at both ends.
  const ry = RIBBON.y, rh = RIBBON.h, rc = RIBBON_COL[rarity];
  for (const side of [-1, 1]) {
    // Tail: a notched flag behind the frame, one shade darker.
    for (let y = ry + 3; y < ry + rh + 3; y++) for (let k = 0; k < 10; k++) {
      const x = side < 0 ? 1 + k : CARD_W - 2 - k;
      const notch = Math.abs(y - (ry + 3 + rh / 2)) < (10 - k) * 0.35 && k < 4;
      if (notch) continue;
      p.set(x, y, y === ry + 3 || y === ry + rh + 2 ? M[0] : darken(rc, 0.35));
    }
  }
  for (let y = ry; y < ry + rh; y++) for (let x = 6; x < CARD_W - 6; x++) {
    // A gentle arc: the banner bows down a little in the middle.
    const bow = Math.round(Math.sin(((x - 6) / (CARD_W - 12)) * Math.PI) * 2);
    const yy = y + bow;
    const e = y - ry;
    p.set(x, yy, e === 0 || e === rh - 1 ? M[0] : e === 1 ? M[4] : e === rh - 2 ? M[1] : e < 5 ? lighten(rc, 0.18) : rc);
  }
  // Stitching along both edges of the banner.
  for (let x = 9; x < CARD_W - 9; x++) if (x % 4 < 2) { const bow = Math.round(Math.sin(((x - 6) / (CARD_W - 12)) * Math.PI) * 2); p.set(x, ry + 3 + bow, lighten(rc, 0.45)); p.set(x, ry + rh - 4 + bow, darken(rc, 0.3)); }
  // Fold shading where the banner meets the tails.
  for (const x of [6, 7, CARD_W - 8, CARD_W - 7]) for (let y = ry + 1; y < ry + rh - 1; y++) p.set(x, y + 1, darken(rc, 0.5));
  // 5. Rarity gem under the ribbon, in a small metal socket.
  const gx = CARD_W / 2, gy = ry + rh + 5, G = GEM[rarity];
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    const d = Math.abs(x) + Math.abs(y);
    if (d > 6) continue;
    p.set(gx + x - 0.5, gy + y, d === 6 ? M[0] : d === 5 ? M[3] : d >= 4 ? M[2] : x + y < -1 ? lighten(G, 0.45) : x + y > 1 ? darken(G, 0.35) : G);
  }
  p.set(gx - 2, gy - 2, "#ffffff");
  // 6. Level crystal socket, top left (the number is set in HTML on top).
  const lx = bx + 9, ly = by + 9;
  for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
    const d = Math.hypot(x, y);
    if (d > 10.4) continue;
    p.set(lx + x, ly + y, d > 9.4 ? M[0] : d > 8 ? (x + y < 0 ? M[4] : M[2]) : d > 7 ? M[1] : x + y < -4 ? lighten(accent, 0.35) : x + y > 5 ? darken(accent, 0.45) : darken(accent, 0.12));
  }
  // 7. Gem studs in the other three corners: a metal collar and a faceted stone in the rarity colour.
  for (const [rx, ry2] of [[bx + bw - 10, by + 9], [bx + 9, by + bh - 9], [bx + bw - 10, by + bh - 9]]) {
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const d = Math.abs(x) + Math.abs(y);
      if (d > 4) continue;
      p.set(rx + x, ry2 + y, d === 4 ? M[0] : d === 3 ? (x + y < 0 ? M[4] : M[1]) : x + y < 0 ? lighten(G, 0.5) : x + y > 0 ? darken(G, 0.3) : G);
    }
    p.set(rx - 1, ry2 - 1, "#ffffff");
  }
  // 8. Crest: legendary gets wings and a crowned gem, epic a smaller tiara.
  if (rarity === "legendary" || rarity === "epic") {
    const cx = CARD_W / 2, top = 1, big = rarity === "legendary";
    // Wings: a fan of feathers, longest in the middle of the span, each with a lit and a shaded edge.
    const wing = (side: number) => {
      const n = big ? 9 : 5, step = big ? 5 : 5;
      for (let k = n - 1; k >= 0; k--) {
        const bxk = cx + side * (11 + k * step), h = (big ? 15 : 8) * Math.sin(((k + 1) / (n + 1)) * Math.PI * 0.9) + 3;
        const tipx = bxk + side * (big ? 7 : 5), tipy = by + 5 - h;
        p.poly([[bxk - 3, by + 6], [tipx, tipy], [bxk + 3, by + 6]], k % 2 ? M[2] : M[3]);
        p.line(bxk + side * -2, by + 5, tipx, tipy, M[4]);
        p.line(bxk + side * 2, by + 6, tipx, tipy + 1, M[1]);
      }
    };
    wing(-1); wing(1);
    // Crown with three points and a gem.
    p.poly([[cx - 12, by + 6], [cx - 12, top + 8], [cx - 6, top + 13], [cx, top], [cx + 6, top + 13], [cx + 12, top + 8], [cx + 12, by + 6]], M[2]);
    p.line(cx - 12, by + 6, cx + 12, by + 6, M[1], 2);
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.abs(x) + Math.abs(y) <= 4) p.set(cx + x - 0.5, top + 11 + y, Math.abs(x) + Math.abs(y) === 4 ? M[0] : x + y < 0 ? lighten(GEM[rarity], 0.4) : GEM[rarity]);
    p.set(cx - 2, top + 9, "#ffffff");
  }
  p.outline(M[0], false);
  const metal = new Set(M.slice(1).map((c) => rgba(c))), m = new Pix(CARD_W, CARD_H);
  for (let k = 0; k < p.data.length; k++) if (metal.has(p.data[k])) m.data[k] = rgba("#ffffff");
  maskCache.set(key, m.url());
  const url = p.url();
  cache.set(key, url);
  return url;
}

// The back of every card: deep navy with a gold-trimmed frame and the Stray Society star in the middle.
let back = "";
export function cardBack(): string {
  if (back) return back;
  const p = new Pix(CARD_W, CARD_H), M = METAL.legendary;
  const { x: bx, y: by, w: bw, h: bh } = BODY;
  for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) {
    const cx = Math.min(Math.max(x, bx + 9), bx + bw - 10), cy = Math.min(Math.max(y, by + 9), by + bh - 10);
    if ((x - cx) ** 2 + (y - cy) ** 2 > 81.5) continue;
    const edge = Math.min(x - bx, y - by, bx + bw - 1 - x, by + bh - 1 - y);
    p.set(x, y, edge === 0 ? M[0] : edge < 3 ? M[edge === 1 ? 3 : 2] : edge === 3 ? M[0] : ((x >> 3) + (y >> 3)) % 2 ? "#1a1c34" : "#151730");
  }
  // Inner diamond lattice and the star.
  // Diamond lattice, kept inside the inner panel.
  for (let y = by + 5; y < by + bh - 5; y++) for (let x = bx + 5; x < bx + bw - 5; x++) if (((x - bx) + (y - by)) % 12 === 0 || ((x - bx) - (y - by) + 1200) % 12 === 0) p.set(x, y, "#262a52");
  const cx = CARD_W / 2, cy = by + bh / 2;
  const star: number[][] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 11 : 26; star.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  p.poly(star, M[2]);
  const inner = star.map(([x, y]) => [cx + (x - cx) * 0.6, cy + (y - cy) * 0.6]);
  p.poly(inner, M[3]);
  p.set(cx - 3, cy - 4, M[4]); p.set(cx - 2, cy - 4, M[4]);
  p.outline(M[0], false);
  back = p.url();
  return back;
}

// ---------------------------------------------------------------- card art (owner 28.10.: "better icons and cards")
// The art window gets a painted scene instead of a small icon on rays: a sky that steps down through the element's
// colours to a lit horizon, a halo and rays behind the subject, scenery of its own per element (embers and flame
// tongues, icicles and snow, lightning, bubbles and drips, the city at night, a golden sunburst), a street the
// subject stands on and a dark vignette. The subject is the skill's icon at 2x with a hard shadow on the ground and a
// pixel aura in the card's colour. All hard pixels, dithered only at band seams.
export type Scene = "fire" | "frost" | "volt" | "toxic" | "none" | "gold";
const SKY: Record<Scene, string[]> = {
  // top .. horizon, then ground dark, ground light, scenery, scenery light, sparkle
  fire: ["#1a0a12", "#3a1018", "#6a1a1a", "#a8341a", "#e86a2a", "#1e1016", "#3a1e1e", "#ff8a2a", "#ffd25c", "#fff3b0"],
  frost: ["#0a1026", "#12204a", "#1e3e7a", "#2e6ab0", "#5ab0e8", "#0e1630", "#1e2e52", "#a8ecff", "#e8fbff", "#ffffff"],
  volt: ["#100a24", "#1e1048", "#341c7a", "#5a34b0", "#8a5ae0", "#120c26", "#241a44", "#c39bff", "#f0e0ff", "#ffffff"],
  toxic: ["#081410", "#0e2418", "#164020", "#22682a", "#3a9a32", "#0a1610", "#16301e", "#8cf05a", "#d8ffa0", "#ffffff"],
  none: ["#0a0c1c", "#121632", "#1c2450", "#2a3670", "#40508e", "#0e1020", "#1e2236", "#ffd25c", "#fff0b0", "#ffffff"],
  gold: ["#1a0e04", "#3a2008", "#6a3e0c", "#b8741a", "#f0b03a", "#1a1008", "#3a2610", "#ffd25c", "#fff3b0", "#ffffff"],
};
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const hsh = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export type SceneLayers = { sky: string; mid: string; vig: string };
const layerCache = new Map<string, SceneLayers>();
// Layers are painted 8 px larger than the window (4 px margin all round) so they can slide for parallax.
export const LAYER_PAD = 4;
let vigUrl = "";
const skyCache = new Map<Scene, string>();
function vignette() {
  if (vigUrl) return vigUrl;
  const vw = WINDOW.w, vh = WINDOW.h, vig = new Pix(vw, vh);
  for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
    const e = Math.max(Math.abs(x - vw / 2) / (vw / 2), Math.abs(y - vh / 2) / (vh / 2));
    if (e > 0.84 && bay(x, y) < (e - 0.84) * 5) vig.set(x, y, "#07080f");
  }
  return (vigUrl = vig.url());
}
export function cardScene(scene: Scene, rarity: Rarity): SceneLayers {
  const key = `${scene}:${rarity}`;
  const hit = layerCache.get(key);
  if (hit) return hit;
  const W = WINDOW.w + LAYER_PAD * 2, H = WINDOW.h + LAYER_PAD * 2, C = SKY[scene], sky = new Pix(W, H), cx = W / 2, cy = 50, ground = 70;
  let p = sky;
  const place = backdrop(scene);
  if (place) {
    // The rendered place is the far layer. In front of it only the light the subject stands in.
    const mid = new Pix(W, H);
    for (let y = ground - 2; y < ground + 9; y++) for (let x = cx - 26; x < cx + 26; x++) {
      const e = ((x - cx) / 26) ** 2 + ((y - ground - 3) / 5) ** 2;
      if (e < 1 && bay(x, y) < (1 - e) * 0.9) mid.set(x, y, C[3]);
    }
    if (rarity === "epic" || rarity === "legendary") for (let i = 0; i < (rarity === "legendary" ? 12 : 7); i++) {
      const x = Math.floor(hsh(i, 7, 13) * W), y = Math.floor(hsh(i, 8, 13) * ground);
      mid.set(x, y, "#ffffff"); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) mid.set(x + dx, y + dy, C[8]);
    }
    let far = skyCache.get(scene); // the same place behind every rarity
    if (!far) skyCache.set(scene, far = place.toDataURL());
    const out = { sky: far, mid: mid.url(), vig: vignette() };
    layerCache.set(key, out);
    return out;
  }
  // Sky: four stepped bands from the top down to the horizon, dithered at the seams.
  for (let y = 0; y < ground; y++) for (let x = 0; x < W; x++) {
    const v = (y / ground) * 4.2, i = Math.floor(v), f = v - i;
    p.set(x, y, C[Math.min(4, f > 0.75 && bay(x, y) < (f - 0.75) * 4 ? i + 1 : i)]);
  }
  // Halo behind the subject: stepped rings, brightest in the middle, and rays fanning out from it.
  const rays = rarity === "legendary" || scene === "gold" ? 16 : 10;
  for (let y = 0; y < ground; y++) for (let x = 0; x < W; x++) {
    const dx = x - cx, dy = (y - cy) * 1.15, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ray = Math.abs(((a / (Math.PI * 2)) * rays + 100) % 1 - 0.5) < 0.16 && d > 14 && d < 52;
    if (d < 13) p.set(x, y, d < 8 ? C[8] : bay(x, y) < (13 - d) / 5 ? C[7] : C[4]);
    else if (d < 20 && bay(x, y) < (20 - d) / 9) p.set(x, y, C[4]);
    else if (ray && bay(x + 1, y) < 0.55 - d / 120) p.set(x, y, C[Math.max(3, Math.min(4, Math.floor(4.6 - d / 30)))]);
  }
  // Scenery per element, on the middle layer.
  const mid = new Pix(W, H);
  p = mid;
  const S = C[7], SL = C[8];
  if (scene === "none") {
    // City at night: a row of blocks with lit windows, a moon.
    for (let k = 0, x = 0; x < W; k++) {
      const bw = 7 + Math.floor(hsh(k, 1, 3) * 8), bh = 8 + Math.floor(hsh(k, 2, 3) * 16);
      for (let y = ground - bh; y < ground; y++) for (let xx = x; xx < Math.min(W, x + bw); xx++) {
        if (Math.abs(xx - cx) < 16 && y < ground - 6) continue;
        p.set(xx, y, (xx - x) % 3 === 1 && (y - (ground - bh)) % 4 === 2 && hsh(xx, y, 7) > 0.55 ? (hsh(xx, y, 8) > 0.5 ? S : SL) : xx === x ? C[2] : C[1]);
      }
      x += bw + 1;
    }
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 16 && (x + 1.5) ** 2 + (y - 1) ** 2 > 10) p.set(12 + x, 9 + y, C[9]);
  } else if (scene === "fire") {
    // Flame tongues licking up at both sides and embers drifting.
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
      const bx = side < 0 ? 4 + k * 6 : W - 5 - k * 6, h = 10 + hsh(k, side + 2, 5) * 12;
      for (let y = 0; y < h; y++) { const wdt = Math.max(0, (1 - y / h) * 3.2 + Math.sin(y * 0.7 + k) * 0.8); for (let x = -wdt; x <= wdt; x++) p.set(bx + x + Math.sin(y * 0.4 + k) * 1.5, ground - 1 - y, y / h < 0.35 ? SL : x * x < wdt * 0.6 ? S : C[4]); }
    }
    for (let i = 0; i < 14; i++) p.set(hsh(i, 1, 9) * W, hsh(i, 2, 9) * (ground - 4), hsh(i, 3, 9) > 0.5 ? C[9] : SL);
  } else if (scene === "frost") {
    // Icicles from the top corners, snowflakes, a snowy ground line.
    for (const side of [0, 1]) for (let k = 0; k < 6; k++) { const x = side ? W - 2 - k * 4 : 1 + k * 4, l = 3 + hsh(k, side, 4) * 8; for (let y = 0; y < l; y++) p.set(x + (y > l * 0.6 ? 0 : (y & 1)), y, y < l - 1 ? S : C[9]); }
    for (let i = 0; i < 12; i++) { const x = Math.floor(hsh(i, 1, 6) * W), y = Math.floor(6 + hsh(i, 2, 6) * (ground - 10)); if (Math.abs(x - cx) < 14 && Math.abs(y - cy) < 14) continue; p.set(x, y, C[9]); if (i % 3 === 0) { p.set(x - 1, y, S); p.set(x + 1, y, S); p.set(x, y - 1, S); p.set(x, y + 1, S); } }
  } else if (scene === "volt") {
    // Two forked bolts in the background.
    for (const [x0, seed] of [[10, 1], [W - 12, 2]] as const) { let x = x0; for (let y = 0; y < ground - 2; y++) { x += (hsh(y, seed, 11) - 0.5) * 3; p.set(x, y, y % 7 === 0 ? C[9] : S); p.set(x + 1, y, SL); if (y === 14) for (let k = 0; k < 8; k++) p.set(x + k, y + k, S); } }
    for (let i = 0; i < 10; i++) p.set(hsh(i, 4, 2) * W, hsh(i, 5, 2) * ground, C[9]);
  } else if (scene === "toxic") {
    // Drips from the top and bubbles rising.
    for (let k = 0; k < 9; k++) { const x = 3 + k * 10 + Math.floor(hsh(k, 1, 7) * 4), l = 2 + hsh(k, 2, 7) * 7; for (let y = 0; y < l; y++) p.set(x, y, S); p.set(x, l, SL); p.set(x, l + 1, S); }
    for (let i = 0; i < 9; i++) { const x = Math.floor(hsh(i, 3, 7) * W), y = Math.floor(10 + hsh(i, 4, 7) * (ground - 14)), r = 1 + Math.floor(hsh(i, 5, 7) * 2); if (Math.abs(x - cx) < 14 && Math.abs(y - cy) < 14) continue; for (let a = 0; a < 12; a++) p.set(x + Math.round(Math.cos(a * 0.52) * r), y + Math.round(Math.sin(a * 0.52) * r), S); p.set(x - 1, y - 1, C[9]); }
  } else {
    // Gold: a crown of sparkles around the halo.
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, x = Math.round(cx + Math.cos(a) * 30), y = Math.round(cy + Math.sin(a) * 20); p.set(x, y, C[9]); if (i % 2 === 0) { p.set(x - 1, y, SL); p.set(x + 1, y, SL); p.set(x, y - 1, SL); p.set(x, y + 1, SL); } }
  }
  // Street: the ground plane with lines running to the horizon and a lit rim along the horizon.
  for (let y = ground; y < H; y++) for (let x = 0; x < W; x++) {
    const t = (y - ground) / (H - ground), lane = Math.abs(((x - cx) / (1 + t * 4)) % 8) < 0.6;
    p.set(x, y, y === ground ? C[4] : lane && y > ground + 1 ? C[6] : t < 0.4 ? C[6] : C[5]);
  }
  // Pool of light under the subject.
  for (let y = ground + 1; y < ground + 8; y++) for (let x = cx - 22; x < cx + 22; x++) {
    const e = ((x - cx) / 22) ** 2 + ((y - ground - 4) / 4) ** 2;
    if (e < 1 && bay(x, y) < (1 - e) * 1.2) p.set(x, y, C[3]);
  }
  // Rarity sparkles in the sky; the vignette is its own layer that stays put with the frame.
  if (rarity === "epic" || rarity === "legendary") for (let i = 0; i < (rarity === "legendary" ? 10 : 6); i++) { const x = Math.floor(hsh(i, 7, 13) * W), y = Math.floor(hsh(i, 8, 13) * ground); sky.set(x, y, "#ffffff"); sky.set(x - 1, y, C[8]); sky.set(x + 1, y, C[8]); sky.set(x, y - 1, C[8]); sky.set(x, y + 1, C[8]); }
  const out = { sky: sky.url(), mid: mid.url(), vig: vignette() };
  layerCache.set(key, out);
  return out;
}

// The subject: an icon at 2x on a 56x56 canvas, a hard ground shadow and a 1 px aura in the accent around it.
const subjectCache = new Map<string, string>();
export function cardSubject(icon: HTMLCanvasElement, key: string, accent: string): string {
  const k = `${key}:${accent}`;
  const hit = subjectCache.get(k);
  if (hit) return hit;
  const S = 56, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.imageSmoothingEnabled = false;
  c.fillStyle = "#05060ccc";
  for (let x = -16; x <= 16; x++) { const h = Math.round(3 * Math.sqrt(1 - (x / 17) ** 2)); c.fillRect(28 + x, 52 - h, 1, h * 2); }
  c.drawImage(icon, 4, 2, 48, 48);
  // Aura: every empty pixel next to the subject (but not the shadow) takes the accent colour.
  const d = c.getImageData(0, 0, S, S), a = d.data, src = new Uint8ClampedArray(a);
  const n = parseInt(accent.slice(1), 16), ar = n >> 16, ag = (n >> 8) & 255, ab = n & 255;
  const lit = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && src[(y * S + x) * 4 + 3] > 200 && y < 48;
  for (let y = 0; y < 48; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    if (src[i + 3] > 200) continue;
    if (lit(x + 1, y) || lit(x - 1, y) || lit(x, y + 1) || lit(x, y - 1)) { a[i] = ar; a[i + 1] = ag; a[i + 2] = ab; a[i + 3] = 255; }
    else if ((lit(x + 2, y) || lit(x - 2, y) || lit(x, y + 2) || lit(x, y - 2)) && ((x + y) & 1)) { a[i] = ar; a[i + 1] = ag; a[i + 2] = ab; a[i + 3] = 150; }
  }
  c.putImageData(d, 0, 0);
  const url = cv.toDataURL();
  subjectCache.set(k, url);
  return url;
}

// Action shot for the character's own skills, evolutions and fusions: your Stray on the left mid-attack, the skill
// flying out of its hand trailing speed lines, an enemy on the right taking the hit (white flash, knocked up) and an
// impact star; front layer for the burst and debris. Same padded size as the scene layers.
const actionCache = new Map<string, { actors: string; fx: string }>();
export function cardAction(hero: HTMLCanvasElement, foe: HTMLCanvasElement, foeFlash: HTMLCanvasElement, icon: HTMLCanvasElement, key: string, accent: string, scene: Scene = "none") {
  const hit = actionCache.get(key);
  if (hit) return hit;
  const W = WINDOW.w + LAYER_PAD * 2, H = WINDOW.h + LAYER_PAD * 2, ground = 70;
  const mk = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d", { willReadFrequently: true })!; c.imageSmoothingEnabled = false; return { cv, c }; };
  const A = mk(), F = mk(), c = A.c;
  const shadow = (cx: number, rw: number) => { c.fillStyle = "#05060ccc"; for (let x = -rw; x <= rw; x++) { const h = Math.max(1, Math.round(2.5 * Math.sqrt(1 - (x / (rw + 1)) ** 2))); c.fillRect(cx + x, ground - h + 1, 1, h * 2 - 1); } };
  // Enemy: flipped to face left, lifted off the ground by the hit, flashing white.
  const fx0 = W - foe.width - LAYER_PAD - 2, fy0 = ground - foe.height + 1 - 3;
  shadow(fx0 + foe.width / 2, Math.round(foe.width * 0.3));
  // The enemy in the card's element (owner 28.10.): burning, frozen in a block, crackling with volt or poisoned
  // green; neutral and gold cards keep the plain white hit flash.
  const TINT: Partial<Record<Scene, [string, number]>> = { fire: ["#3a1408", 0.35], frost: ["#5ab8ff", 0.45], volt: ["#c39bff", 0.4], toxic: ["#5ad83a", 0.4] };
  const body = document.createElement("canvas"); body.width = foe.width; body.height = foe.height;
  const bc = body.getContext("2d", { willReadFrequently: true })!; bc.imageSmoothingEnabled = false;
  bc.drawImage(foe, 0, 0);
  const tint = TINT[scene];
  if (tint) { bc.globalCompositeOperation = "source-atop"; bc.globalAlpha = tint[1]; bc.fillStyle = tint[0]; bc.fillRect(0, 0, foe.width, foe.height); bc.globalAlpha = 1; bc.globalCompositeOperation = "source-over"; }
  else { bc.globalAlpha = 0.22; bc.drawImage(foeFlash, 0, 0); bc.globalAlpha = 1; }
  c.save(); c.translate(fx0 + foe.width, fy0); c.scale(-1, 1); c.drawImage(body, 0, 0); c.restore();
  const ex0 = fx0 + 3, ex1 = fx0 + foe.width - 3, ey0 = fy0 + Math.round(foe.height * 0.25), ey1 = fy0 + foe.height - 2;
  const px = (x: number, y: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  if (scene === "fire") {
    // Flame tongues licking up off its back, smoke above.
    for (let k = 0; k < 5; k++) {
      const bx = ex0 + ((ex1 - ex0) * (k + 0.5)) / 5, h = 6 + ((k * 7) % 5);
      for (let y = 0; y < h; y++) { const w = Math.max(0, (1 - y / h) * 2.4); for (let x = -w; x <= w; x++) px(bx + x + Math.sin(y * 0.8 + k) * 0.8, ey0 - y + 3, y / h < 0.3 ? "#fff3b0" : x * x < w * 0.5 ? "#ffd04a" : "#ff6a2a"); }
    }
    for (let k = 0; k < 6; k++) px(ex0 + ((k * 13) % (ex1 - ex0)), ey0 - 12 - (k % 3) * 3, k % 2 ? "#5a4a4a" : "#3a3030");
  } else if (scene === "frost") {
    // A block of ice around it: pale translucent faces, a bright top edge, cracks and a glint.
    c.globalAlpha = 0.45; c.fillStyle = "#bfe8ff"; c.fillRect(ex0 - 3, ey0 - 4, ex1 - ex0 + 6, ey1 - ey0 + 6); c.globalAlpha = 1;
    c.fillStyle = "#e8faff"; c.fillRect(ex0 - 3, ey0 - 4, ex1 - ex0 + 6, 1); c.fillRect(ex0 - 3, ey0 - 4, 1, ey1 - ey0 + 6);
    c.fillStyle = "#4a9ac8"; c.fillRect(ex1 + 2, ey0 - 3, 1, ey1 - ey0 + 5); c.fillRect(ex0 - 2, ey1 + 1, ex1 - ex0 + 5, 1);
    for (let k = 0; k < 6; k++) px(ex0 + 2 + k, ey0 + 1 + k * 2, "#ffffff");
    px(ex0, ey0 - 2, "#ffffff"); px(ex0 + 1, ey0 - 2, "#ffffff"); px(ex0, ey0 - 1, "#ffffff");
  } else if (scene === "volt") {
    // Zigzag sparks around it and dizzy stars over its head.
    for (let k = 0; k < 4; k++) { let x = ex0 + k * ((ex1 - ex0) / 3), y = ey0 - 2; for (let i = 0; i < 6; i++) { px(x, y, i % 2 ? "#f0e0ff" : "#c39bff"); x += i % 2 ? 1 : -1; y += 1.5; } }
    for (let k = 0; k < 3; k++) { const sx = ex0 + 4 + k * 6, sy = ey0 - 7 - (k % 2) * 2; px(sx, sy, "#ffe08a"); px(sx - 1, sy, "#ffd25c"); px(sx + 1, sy, "#ffd25c"); px(sx, sy - 1, "#ffd25c"); px(sx, sy + 1, "#ffd25c"); }
  } else if (scene === "toxic") {
    // Poison bubbles rising off it and green drips.
    for (let k = 0; k < 5; k++) { const bx = ex0 + ((k * 11) % (ex1 - ex0)), by = ey0 - 3 - (k % 3) * 4, r = 1 + (k % 2); for (let a = 0; a < 8; a++) px(bx + Math.round(Math.cos(a * 0.785) * r), by + Math.round(Math.sin(a * 0.785) * r), "#8cf05a"); px(bx - 1, by - 1, "#efffc0"); }
    for (let k = 0; k < 4; k++) { const dx = ex0 + 3 + k * 5; px(dx, ey1 - 4, "#6ad83a"); px(dx, ey1 - 3, "#6ad83a"); px(dx, ey1 - 2, "#b8f45a"); }
  }
  // Hero.
  shadow(20, 11);
  c.drawImage(hero, 21 - (hero.width >> 1), ground + 1 - HGY);
  // Speed lines behind the flying subject, then the subject itself with its aura (cardSubject's look, inline).
  const sx = 41, sy = 9;
  const n = parseInt(accent.slice(1), 16), light = `rgb(${Math.min(255, (n >> 16) + 90)},${Math.min(255, ((n >> 8) & 255) + 90)},${Math.min(255, (n & 255) + 90)})`;
  for (let i = 0; i < 5; i++) { const y = sy + 14 + i * 6, len = 10 + ((i * 7) % 9); c.fillStyle = i % 2 ? light : "#ffffff"; for (let x = 0; x < len; x += 3) c.fillRect(sx - 4 - len + x, y, 2, 1); }
  const sub = document.createElement("canvas"); sub.width = sub.height = 48;
  const sc = sub.getContext("2d", { willReadFrequently: true })!; sc.imageSmoothingEnabled = false; sc.drawImage(icon, 0, 0, 48, 48);
  const d = sc.getImageData(0, 0, 48, 48), src = new Uint8ClampedArray(d.data), a = d.data;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < 48 && y < 48 && src[(y * 48 + x) * 4 + 3] > 200;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const i = (y * 48 + x) * 4; if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) { a[i] = n >> 16; a[i + 1] = (n >> 8) & 255; a[i + 2] = n & 255; a[i + 3] = 255; } }
  sc.putImageData(d, 0, 0);
  c.drawImage(sub, sx, sy);
  // Front: impact star on the enemy, shards flying off it.
  const ix = fx0 + foe.width * 0.45, iy = fy0 + foe.height * 0.4, f = F.c;
  const star = (r: number, col: string) => { f.fillStyle = col; for (let k = -r; k <= r; k++) { f.fillRect(ix + k, iy, 1, 1); f.fillRect(ix, iy + k, 1, 1); if (Math.abs(k) < r * 0.6) { f.fillRect(ix + k, iy + k, 1, 1); f.fillRect(ix + k, iy - k, 1, 1); } } };
  star(9, light); star(6, "#ffffff"); f.fillStyle = "#ffffff"; f.fillRect(ix - 1, iy - 1, 3, 3);
  for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2 + 0.3, r = 12 + (i % 3) * 3; f.fillStyle = i % 2 ? "#ffffff" : light; f.fillRect(Math.round(ix + Math.cos(ang) * r), Math.round(iy + Math.sin(ang) * r * 0.8), 2, 1); }
  const out = { actors: A.cv.toDataURL(), fx: F.cv.toDataURL() };
  actionCache.set(key, out);
  return out;
}

// Holo foil for epic and legendary cards: pastel rainbow bands with glints, tiled and swept across the frame metal.
let foil = "";
export function foilTile(): string {
  if (foil) return foil;
  const p = new Pix(64, 64), cols = ["#ff9ad8", "#ffe08a", "#9affc8", "#8ad8ff", "#c8a8ff"];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const band = ((x + y) % 64) / 64 * 20, b = Math.floor(band);
    if (b % 4 < 2) p.set(x, y, cols[Math.floor(b / 4) % cols.length]);
  }
  for (let i = 0; i < 10; i++) { const x = Math.floor(hsh(i, 1, 21) * 62) + 1, y = Math.floor(hsh(i, 2, 21) * 62) + 1; p.set(x, y, "#ffffff"); p.set(x - 1, y, "#ffffff"); p.set(x + 1, y, "#ffffff"); p.set(x, y - 1, "#ffffff"); p.set(x, y + 1, "#ffffff"); }
  foil = p.url();
  return foil;
}

// Where the foil may shine: only the frame's metal (its four metal tones), not the plate, ribbon or art. Built with
// the frame in epicCard.
const maskCache = new Map<string, string>();
export function foilMask(accent: string, rarity: Rarity): string {
  epicCard(accent, rarity);
  return maskCache.get(`${accent}:${rarity}`)!;
}

// Animated loop for the scene, 4 frames side by side: embers rising, snow falling, a lightning flash, bubbles,
// rain over the city, twinkling gold. Transparent, laid between the scenery and the actors.
const animCache = new Map<string, string>();
export function cardAnim(scene: Scene): string {
  const hit = animCache.get(scene);
  if (hit) return hit;
  const W = WINDOW.w + LAYER_PAD * 2, H = WINDOW.h + LAYER_PAD * 2, F = 4, p = new Pix(W * F, H), C = SKY[scene];
  for (let f = 0; f < F; f++) {
    const ox = f * W, set = (x: number, y: number, col: string) => { const xx = ((Math.round(x) % W) + W) % W, yy = ((Math.round(y) % H) + H) % H; p.set(ox + xx, yy, col); };
    for (let i = 0; i < 18; i++) {
      const x0 = hsh(i, 1, 31) * W, y0 = hsh(i, 2, 31) * H, ph = f / F;
      if (scene === "fire") { const y = y0 - ph * 14 - i % 3; set(x0 + Math.sin((y0 + f) * 0.5), y, i % 3 ? C[8] : C[9]); if (i % 4 === 0) set(x0 + 1, y, C[7]); }
      else if (scene === "frost") { const y = y0 + ph * 12, x = x0 + Math.sin(ph * 6.28 + i) * 1.5; set(x, y, "#ffffff"); if (i % 3 === 0) { set(x - 1, y, C[8]); set(x + 1, y, C[8]); set(x, y - 1, C[8]); set(x, y + 1, C[8]); } }
      else if (scene === "toxic") { const y = y0 - ph * 10; if (i % 2) { set(x0 - 1, y, C[7]); set(x0 + 1, y, C[7]); set(x0, y - 1, C[7]); set(x0, y + 1, C[7]); set(x0 - 1, y - 1, C[9]); } else set(x0, y, C[8]); }
      else if (scene === "none") { const y = y0 + ph * 20, x = x0 - ph * 4; set(x, y, "#5a6a9a"); set(x - 0.3, y - 1, "#8a9ac8"); set(x - 0.6, y - 2, "#5a6a9a"); }
      else if (scene === "gold") { if ((i + f) % 4 === 0) { set(x0, y0, "#ffffff"); set(x0 - 1, y0, C[8]); set(x0 + 1, y0, C[8]); set(x0, y0 - 1, C[8]); set(x0, y0 + 1, C[8]); } else if ((i + f) % 4 === 1) set(x0, y0, C[8]); }
      else if (scene === "volt" && i < 10) { const y = y0 - ph * 8; set(x0, y, (i + f) % 2 ? C[9] : C[8]); }
    }
    // Volt: one frame in four a bolt cracks down the sky.
    if (scene === "volt" && f === 2) { let x = W * 0.22; for (let y = 0; y < 44; y++) { x += (hsh(y, 9, 3) - 0.5) * 3; set(x, y, "#ffffff"); set(x + 1, y, C[8]); if (y === 18) for (let k = 0; k < 7; k++) set(x - k, y + k, C[8]); } }
  }
  const url = p.url();
  animCache.set(scene, url);
  return url;
}
