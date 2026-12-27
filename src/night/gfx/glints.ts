// What one sees of picking something up: the stone opens in its own colour beside the figure, two sparks rise from it, and the
// edge of whoever took it lights up for a blink. Drawing only: it watches the pickups that fly in and never touches them.
import type { Pickup } from "../game/types";
import { GEM_COLORS } from "./fx";

const COLOR: Partial<Record<Pickup["kind"], string>> = { caps: "#ffd25c", heal: "#7ee08a", key: "#ffe08a", mat: "#c8d0e8" };
const colorOf = (p: Pickup) => (p.kind === "xp" ? GEM_COLORS[p.v >= 50 ? 3 : p.v >= 12 ? 2 : p.v >= 4 ? 1 : 0] : COLOR[p.kind]);
const LIFE = 0.34, MOST = 12;

export class Glints {
  private flying: Pickup[] = []; private list: { t: number; col: string; x: number; y: number; big: boolean }[] = []; private side = 1;
  /** The edge of the figure: its colour and how strong it still is, 0 to 1. */
  rim = { col: "#ffffff", k: 0 };
  step(pickups: readonly Pickup[], dt: number) {
    for (const p of this.flying) if (p.age < 0) this.take(p); // the rules mark what was taken with an age below zero
    this.flying.length = 0; for (const p of pickups) if (p.pulled) this.flying.push(p);
    this.rim.k = Math.max(0, this.rim.k - dt * 7); let n = 0; for (const g of this.list) if ((g.t += dt) < LIFE) this.list[n++] = g; this.list.length = n;
  }
  private take(p: Pickup) {
    const col = colorOf(p); if (!col) return; const big = p.kind === "xp" ? p.v >= 12 : p.kind !== "caps"; this.side = -this.side;
    if (this.rim.k < 0.35 || big) this.rim = { col, k: 1 }; if (this.list.length >= MOST) this.list.shift();
    this.list.push({ t: 0, col, big, x: this.side * (9 + Math.floor(Math.random() * 7)), y: -4 - Math.floor(Math.random() * 20) });
  }
  /** x, y: the feet of the figure on the screen. */
  draw(c: CanvasRenderingContext2D, x: number, y: number) {
    for (const g of this.list) {
      const k = g.t / LIFE, R = (g.big ? 6 : 4) * (1 - (1 - k) ** 2), r = Math.max(1, Math.round(R)), px = x + g.x, py = y + g.y - Math.round(k * 5); c.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4;
      c.fillStyle = g.col; for (let i = 0; i < r; i++) { c.fillRect(px + i, py - r + i, 1, 1); c.fillRect(px + r - i, py + i, 1, 1); c.fillRect(px - i, py + r - i, 1, 1); c.fillRect(px - r + i, py - i, 1, 1); }
      if (k < 0.45) { c.fillStyle = "#ffffff"; c.fillRect(px, py - 1, 1, 3); c.fillRect(px - 1, py, 3, 1); }
      c.fillStyle = g.col; for (const s of [-1, 1]) { const up = Math.round(k * (g.big ? 15 : 10)); c.fillRect(px + s * (2 + Math.round(k * 4)), py - 2 - up, 1, k < 0.5 ? 2 : 1); }
    }
    c.globalAlpha = 1;
  }
}
