import { Pix, darken, lighten } from "./pixel";

// Ornate 48x48 pixel frame used as a 9-slice CSS border-image for cards and panels.
const cache = new Map<string, string>();
export function cardFrame(accent: string, tier: "steel" | "element" | "gold"): string {
  const key = `${accent}:${tier}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix(48, 48);
  const metal = tier === "gold" ? "#c8902a" : tier === "element" ? darken(accent, 0.45) : "#4a4e68";
  const hi = tier === "gold" ? "#ffe08a" : tier === "element" ? lighten(accent, 0.2) : "#8a8eaa";
  const lo = tier === "gold" ? "#6a4a14" : "#1a1c2c";
  const fill = "#13152200";
  // Panel body.
  p.rect(4, 4, 40, 40, "#151726");
  for (let y = 6; y < 42; y += 4) p.hline(6, y, 36, "#181a2b");
  // Outer and inner bevel.
  p.rect(0, 0, 48, 48, fill);
  for (let i = 0; i < 48; i++) {
    p.set(i, 1, hi); p.set(1, i, hi); p.set(i, 46, lo); p.set(46, i, lo);
    p.set(i, 2, metal); p.set(2, i, metal); p.set(i, 45, metal); p.set(45, i, metal);
    p.set(i, 3, lo); p.set(3, i, lo); p.set(i, 44, hi); p.set(44, i, hi);
  }
  p.hline(0, 0, 48, "#0b0c16"); p.vline(0, 0, 48, "#0b0c16"); p.hline(0, 47, 48, "#0b0c16"); p.vline(47, 0, 48, "#0b0c16");
  // Corner ornaments with a gem.
  for (const [cx, cy] of [[6, 6], [41, 6], [6, 41], [41, 41]]) {
    p.disc(cx, cy, 5, lo);
    p.disc(cx, cy, 4, metal);
    p.disc(cx - 1, cy - 1, 2, hi);
    p.disc(cx, cy, 2, tier === "steel" ? "#8a8eaa" : accent);
    p.set(cx - 1, cy - 1, "#ffffff");
  }
  // Mid-edge rivets and filigree.
  for (const x of [16, 24, 32]) { p.rect(x - 1, 1, 2, 2, hi); p.rect(x - 1, 45, 2, 2, hi); }
  for (const y of [16, 24, 32]) { p.rect(1, y - 1, 2, 2, hi); p.rect(45, y - 1, 2, 2, hi); }
  if (tier !== "steel") { p.rect(20, 0, 8, 4, metal); p.rect(22, 0, 4, 3, accent); p.set(22, 0, "#ffffff"); }
  const url = p.canvas().toDataURL();
  cache.set(key, url);
  return url;
}
