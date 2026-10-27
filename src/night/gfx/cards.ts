import { Pix, darken, lighten } from "./pixel";

// Full-card pixel art for level-up and arcana picks (owner 27.10.: "Hearthstone-style, really epic"): a bevelled
// metal frame with an arched art window, a name ribbon whose tails fold behind the card, a rarity gem, an inset text
// plate and a level crystal in the corner. Legendary cards wear a gold crest with wings on top. The art window is
// left transparent so the animated art layer shows through from behind. 128x176 px, shown at 2x (1x on small cards).
export type Rarity = "common" | "rare" | "epic" | "legendary";
export const CARD_W = 128, CARD_H = 176;
// Card body inside the canvas (margins leave room for the ribbon tails and the crest).
export const BODY = { x: 8, y: 14, w: 112, h: 158 };
export const WINDOW = { x: 18, y: 26, w: 92, h: 58 };
export const RIBBON = { y: 78, h: 16 };
export const PLATE = { x: 16, y: 104, w: 96, h: 56 };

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
    // Brushed metal: a faint diagonal sheen across the frame.
    else if (((x + y) >> 2) % 7 === 0) c = M[3];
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
  // 3. Text plate: inset (dark top-left edge, light bottom-right), faint ruled lines.
  const { x: px0, y: py0, w: pw, h: ph } = PLATE;
  for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
    if (!inRound(x, y, px0, py0, pw, ph, 4)) continue;
    const e = Math.min(x - px0, y - py0, px0 + pw - 1 - x, py0 + ph - 1 - y);
    p.set(x, y, e === 0 ? (x - px0 === 0 || y - py0 === 0 ? M[0] : M[3]) : e === 1 ? "#0c0d16" : (y - py0) % 6 === 0 ? "#1c1e30" : "#191b2c");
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
  // 7. Rivets around the frame.
  for (const [rx, ry2] of [[bx + bw - 10, by + 9], [bx + 9, by + bh - 9], [bx + bw - 10, by + bh - 9]]) { p.disc(rx, ry2, 2.5, M[0]); p.disc(rx, ry2, 1.6, M[3]); p.set(rx - 0.5, ry2 - 0.5, M[4]); }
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
  const url = p.canvas().toDataURL();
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
  back = p.canvas().toDataURL();
  return back;
}
